import pytest
from django.contrib.auth.models import User
from rest_framework.test import APIClient

from circles.models import Circle, CircleMember
from memories.models import Memory
from trips.models import Trip


def client_for(user):
    c = APIClient()
    c.force_authenticate(user=user)
    return c


@pytest.fixture
def world(db):
    phil = User.objects.create_user(username='phil', password='password123')
    other = User.objects.create_user(username='other', password='password123')
    c = Circle.objects.create(name='Us', circle_type='couple', start_date='2024-01-01', created_by=phil)
    CircleMember.objects.create(circle=c, user=phil, role='owner')
    trip = Trip.objects.create(circle=c, title='Japan', start_date='2026-04-01', end_date='2026-04-16',
                               destination_name='Tokyo', created_by=phil)
    Memory.objects.create(circle=c, trip=trip, title='Ramen night', description='Best bowl ever',
                          memory_date='2026-04-02', location_name='Tokyo, Japan', created_by=phil)
    Memory.objects.create(circle=c, title='Not on the trip', memory_date='2026-05-02', created_by=phil)
    return phil, other, trip


def test_trip_link_page_and_turning_off(world):
    phil, other, trip = world
    c = client_for(phil)
    r = c.post('/api/share-links/', {'kind': 'trip', 'trip': trip.id}, format='json')
    assert r.status_code == 201, r.data
    token, url = r.data['token'], r.data['url']
    assert url.endswith(f'/s/{token}/')
    # Same trip again gives the same link.
    assert c.post('/api/share-links/', {'kind': 'trip', 'trip': trip.id}, format='json').data['token'] == token

    page = APIClient().get(f'/s/{token}/')
    html = page.content.decode()
    assert page.status_code == 200 and 'Ramen night' in html and 'Not on the trip' not in html
    assert page['X-Robots-Tag'] == 'noindex, nofollow'

    link_id = r.data['id']
    assert c.patch(f'/api/share-links/{link_id}/', {'active': False}, format='json').status_code == 200
    assert APIClient().get(f'/s/{token}/').status_code == 404


def test_only_members_share_a_trip(world):
    phil, other, trip = world
    r = client_for(other).post('/api/share-links/', {'kind': 'trip', 'trip': trip.id}, format='json')
    assert r.status_code == 400
    assert client_for(other).get('/api/share-links/').data == []


def test_year_link_has_only_my_memories(world):
    phil, other, trip = world
    r = client_for(phil).post('/api/share-links/', {'kind': 'year', 'year': 2026}, format='json')
    html = APIClient().get(f"/s/{r.data['token']}/").content.decode()
    assert 'Ramen night' in html and 'Not on the trip' in html and 'phil’s 2026' in html
