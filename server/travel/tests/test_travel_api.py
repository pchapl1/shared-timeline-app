import pytest
from django.contrib.auth.models import User
from rest_framework.test import APIClient

from circles.models import Circle, CircleMember
from memories.models import Memory
from travel.models import Stay
from travel.rules import rule_for
from trips.models import Trip


def client_for(user):
    c = APIClient()
    c.force_authenticate(user=user)
    return c


@pytest.fixture
def phil(db):
    return User.objects.create_user(username='phil', password='password123')


@pytest.fixture
def other(db):
    return User.objects.create_user(username='other', password='password123')


def test_passports_are_private_and_unique(phil, other):
    c = client_for(phil)
    r = c.post('/api/passports/', {'country': 'us'})
    assert r.status_code == 201 and r.data['country'] == 'US'
    assert c.post('/api/passports/', {'country': 'US'}).status_code == 400
    assert c.post('/api/passports/', {'country': 'USA'}).status_code == 400
    assert client_for(other).get('/api/passports/').data == []


def test_stay_validation(phil):
    c = client_for(phil)
    bad = c.post('/api/stays/', {'country': 'ES', 'entered': '2026-10-19', 'left': '2026-10-02'})
    assert bad.status_code == 400
    ok = c.post('/api/stays/', {'country': 'es', 'entered': '2026-10-02', 'left': '2026-10-19'})
    assert ok.status_code == 201 and ok.data['days'] == 18 and ok.data['source'] == 'manual'


def test_checkin_extends_and_handles_travel_days(phil):
    c = client_for(phil)
    assert c.post('/api/stays/checkin/', {'country': 'PT', 'date': '2026-12-01'}).status_code == 201
    # Same day again: no change.
    assert c.post('/api/stays/checkin/', {'country': 'PT', 'date': '2026-12-01'}).status_code == 200
    # Next day extends.
    r = c.post('/api/stays/checkin/', {'country': 'PT', 'date': '2026-12-02'})
    assert r.data['left'] == '2026-12-02' and r.data['days'] == 2
    # Fly to London the same day: a second stay that day.
    assert c.post('/api/stays/checkin/', {'country': 'GB', 'date': '2026-12-02'}).status_code == 201
    assert Stay.objects.filter(user=phil).count() == 2
    # A gap starts a new stay.
    assert c.post('/api/stays/checkin/', {'country': 'PT', 'date': '2026-12-10'}).status_code == 201
    assert Stay.objects.filter(user=phil, country='PT').count() == 2


def test_stays_are_private(phil, other):
    Stay.objects.create(user=phil, country='FR', entered='2026-09-12', left='2026-09-16')
    r = client_for(other).get('/api/stays/')
    assert r.data == []
    stay = Stay.objects.get(user=phil)
    assert client_for(other).delete(f'/api/stays/{stay.id}/').status_code == 404


def test_candidates_from_trips_and_memories(phil, other):
    circle = Circle.objects.create(name='Us', circle_type='couple', start_date='2020-01-01', created_by=phil)
    CircleMember.objects.create(circle=circle, user=phil, role='owner')
    from datetime import date, timedelta
    start = date.today() - timedelta(days=30)
    trip = Trip.objects.create(
        circle=circle, title='Barcelona', start_date=start, end_date=start + timedelta(days=5),
        destination_name='Barcelona', latitude=41.39, longitude=2.17, created_by=phil,
    )
    Trip.objects.create(circle=circle, title='Old', start_date='2020-01-01', latitude=1, longitude=1, created_by=phil)
    Memory.objects.create(circle=circle, title='Tapas', memory_date=start, latitude=41.4, longitude=2.1, created_by=phil, trip=trip)
    r = client_for(phil).get('/api/stays/candidates/')
    assert [t['title'] for t in r.data['trips']] == ['Barcelona']
    assert [m['title'] for m in r.data['memories']] == ['Tapas']
    assert client_for(other).get('/api/stays/candidates/').data == {'trips': [], 'memories': []}


def test_visa_rules(phil):
    c = client_for(phil)
    assert c.get('/api/visa-rules/?to=IN').data['rules'] == []
    c.post('/api/passports/', {'country': 'US'})
    r = c.get('/api/visa-rules/?to=IN,FR,US')
    by = {x['country']: x for x in r.data['rules']}
    assert by['IN']['status'] == 'e_visa' and by['IN']['apply_url'].startswith('https://indianvisaonline')
    assert by['FR']['status'] == 'visa_free' and by['FR']['days'] == 90 and by['FR']['schengen']
    assert 'ETIAS' in by['FR']['note'] and by['FR']['apply_url'] is None
    assert by['US']['status'] == 'home' and by['US']['unlimited']
    assert c.get('/api/visa-rules/').status_code == 400


def test_best_passport_wins():
    # An Irish passport has free movement in France, beating a US one.
    r = rule_for(['US', 'IE'], 'FR')
    assert r['passport'] == 'IE' and r['unlimited'] and r['note'] == ''


def test_transit_flag(phil):
    c = client_for(phil)
    r = c.post('/api/stays/checkin/', {'country': 'PT', 'date': '2026-12-03'})
    assert r.data['transit'] is None
    r = c.patch(f"/api/stays/{r.data['id']}/", {'transit': True}, format='json')
    assert r.data['transit'] is True
    # Back the next day: a real stay after all.
    r = c.post('/api/stays/checkin/', {'country': 'PT', 'date': '2026-12-04'})
    assert r.data['transit'] is False and r.data['days'] == 2


def test_places_been(phil, other):
    us = Circle.objects.create(name='Us', circle_type='couple', start_date='2020-01-01', created_by=phil)
    crew = Circle.objects.create(name='Crew', circle_type='friends', start_date='2020-01-01', created_by=other)
    CircleMember.objects.create(circle=us, user=phil, role='owner')
    CircleMember.objects.create(circle=us, user=other, role='member')
    CircleMember.objects.create(circle=crew, user=other, role='owner')
    m = Memory.objects.create(circle=us, title='Tram 28', memory_date='2026-10-03', latitude=38.71, longitude=-9.14, created_by=phil)
    assert m.country_code == 'PT'
    Memory.objects.create(circle=us, title='Tapas', memory_date='2026-10-10', latitude=41.39, longitude=2.17, created_by=other)
    Memory.objects.create(circle=crew, title='Secret', memory_date='2026-10-10', latitude=35.68, longitude=139.69, created_by=other)
    Stay.objects.create(user=phil, country='DE', entered='2026-06-20', left='2026-07-03')
    Stay.objects.create(user=phil, country='NL', entered='2026-08-01', left='2026-08-01', transit=True)
    c = client_for(phil)

    everyone = c.get('/api/places-been/?scope=all').data
    assert sorted(x['code'] for x in everyone['countries']) == ['ES', 'PT']  # not Japan: not his circle

    me = c.get('/api/places-been/?scope=me').data
    codes = {x['code']: x for x in me['countries']}
    assert set(codes) == {'PT', 'DE'}  # his memory + his stay, not the layover
    assert codes['DE']['days'] == 14 and me['place_count'] == 1

    circle = c.get(f'/api/places-been/?scope={us.id}').data
    assert circle['country_count'] == 2 and circle['newest']['code'] == 'ES'
    assert c.get(f'/api/places-been/?scope={crew.id}').data['country_count'] == 0
    # Others never see your stays.
    assert 'DE' not in {x['code'] for x in client_for(other).get('/api/places-been/?scope=me').data['countries']}
