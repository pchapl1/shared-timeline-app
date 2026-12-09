import pytest
from datetime import date

from django.contrib.auth.models import User
from rest_framework.test import APIClient

from circles.models import Circle, CircleMember
from memories.models import Memory
from trips.hikes import hike_line, pick_hike
from trips.models import Trip, TripIdea, TripPet


def client_for(user):
    c = APIClient()
    c.force_authenticate(user=user)
    return c


@pytest.fixture
def setup():
    phil = User.objects.create_user(username='phil', password='pw12345678')
    maya = User.objects.create_user(username='maya', password='pw12345678')
    c = Circle.objects.create(name='Us', circle_type='couple', start_date='2020-01-01', created_by=phil)
    for u in (phil, maya):
        CircleMember.objects.create(circle=c, user=u, role='member')
    sit = Trip.objects.create(circle=c, kind='housesit', title='Seattle sit', start_date=date(2026, 12, 12),
                              end_date=date(2026, 12, 18), latitude=47.66, longitude=-122.40, created_by=phil)
    toppy = TripPet.objects.create(trip=sit, name='Toppy', species='dog')
    return phil, maya, c, sit, toppy


@pytest.mark.django_db
def test_add_a_hike_with_details(setup):
    phil, maya, c, sit, toppy = setup
    r = client_for(phil).post('/api/trip-ideas/', {
        'trip': sit.id, 'title': 'Discovery Park Loop', 'category': 'hike', 'distance_km': '4.51',
        'elevation_m': 43, 'duration_min': 75, 'difficulty': 'easy', 'dogs_ok': True,
        'link': 'https://www.alltrails.com/trail/us/washington/discovery-park-loop-trail',
        'latitude': '47.6573', 'longitude': '-122.4055'}, format='json')
    assert r.status_code == 201, r.data
    assert r.data['category'] == 'hike' and r.data['dogs_ok'] is True and r.data['difficulty'] == 'easy'


@pytest.mark.django_db
def test_todays_hike_prefers_dog_friendly_and_dry(setup):
    phil, maya, c, sit, toppy = setup
    TripIdea.objects.create(trip=sit, title='Rattlesnake Ledge', category='hike', dogs_ok=False, duration_min=150,
                            latitude=47.43, longitude=-121.77, created_by=phil)
    TripIdea.objects.create(trip=sit, title='Discovery Park Loop', category='hike', dogs_ok=True, duration_min=75,
                            distance_km=4.51, latitude=47.6573, longitude=-122.4055, created_by=phil)
    TripIdea.objects.create(trip=sit, title='Pike Place', category='food', created_by=phil)
    pick = pick_hike(sit, today=date(2026, 12, 14), rain_from=14)
    assert pick['hike']['title'] == 'Discovery Park Loop'
    assert pick['reasons'] == ['dogs OK', 'dry until 2pm'] and pick['left'] == 1
    assert hike_line(sit, today=date(2026, 12, 14), rain_from=14) == \
        'Today’s hike: Discovery Park Loop (2.8 mi, dogs OK). Go before 2pm.'
    other = client_for(maya).get(f'/api/trips/{sit.id}/todays-hike/?skip={pick["hike"]["id"]}').data
    assert other['hike']['title'] == 'Rattlesnake Ledge'


@pytest.mark.django_db
def test_hiked_records_pets_memory_and_stats(setup):
    phil, maya, c, sit, toppy = setup
    idea = TripIdea.objects.create(trip=sit, title='Discovery Park Loop', category='hike', distance_km=4.51,
                                   elevation_m=43, created_by=phil)
    memory = Memory.objects.create(circle=c, trip=sit, title='Discovery Park', memory_date='2026-12-14', created_by=maya)
    r = client_for(maya).post(f'/api/trip-ideas/{idea.id}/hiked/', {'pets': [toppy.id], 'memory': memory.id}, format='json')
    assert r.status_code == 200, r.data
    assert r.data['done_at'] and r.data['pets_along'] == [toppy.id] and r.data['memory'] == memory.id
    stats = client_for(phil).get(f'/api/trips/{sit.id}/hike-stats/').data
    assert stats['hikes'] == 1 and stats['elevation_m'] == 43 and stats['pets'][0]['name'] == 'Toppy'
    year = client_for(phil).get('/api/me/year/?year=' + str(date.today().year)).data
    assert year['hikes']['hikes'] == 1
