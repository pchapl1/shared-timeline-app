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
def phil(db):
    return User.objects.create_user(username='phil', password='password123', email='p@example.com')


@pytest.fixture
def partner(db):
    return User.objects.create_user(username='partner', password='password123')


@pytest.fixture
def circle(phil, partner):
    c = Circle.objects.create(name='Us', circle_type='couple', start_date='2024-01-01', created_by=phil)
    CircleMember.objects.create(circle=c, user=phil, role='owner')
    CircleMember.objects.create(circle=c, user=partner, role='member')
    return c


def test_profile_read_and_edit(phil, circle):
    c = client_for(phil)
    r = c.get('/api/me/')
    assert r.status_code == 200 and r.data['username'] == 'phil' and r.data['circle_count'] == 1
    assert r.data['notifications']['new_memories'] is True
    r = c.patch('/api/me/', {'display_name': 'Phillip', 'bio': 'Maps and sunsets', 'home_city': 'Seattle',
                             'notifications': {'on_this_day': False, 'muted_circles': [circle.id], 'junk': 1}}, format='json')
    assert r.status_code == 200, r.data
    assert r.data['display_name'] == 'Phillip' and r.data['home_city'] == 'Seattle'
    assert r.data['notifications']['on_this_day'] is False and r.data['notifications']['muted_circles'] == [circle.id]
    assert 'junk' not in r.data['notifications']
    assert c.patch('/api/me/', {'bio': 'x' * 200}, format='json').status_code == 400


def test_cover_must_be_visible(phil, partner, circle):
    other = User.objects.create_user(username='other', password='password123')
    oc = Circle.objects.create(name='Other', circle_type='friends', start_date='2024-01-01', created_by=other)
    theirs = Memory.objects.create(circle=oc, title='x', memory_date='2026-01-01', created_by=other)
    mine = Memory.objects.create(circle=circle, title='Lisbon', memory_date='2026-01-01', created_by=partner)
    c = client_for(phil)
    assert c.patch('/api/me/', {'cover_memory': theirs.id}, format='json').status_code == 400
    assert c.patch('/api/me/', {'cover_memory': mine.id}, format='json').data['cover_memory'] == mine.id


def test_year(phil, partner, circle):
    Memory.objects.create(circle=circle, title='a', memory_date='2026-03-01', location_name='Lisbon, Portugal',
                          latitude='38.72', longitude='-9.14', created_by=phil)
    Memory.objects.create(circle=circle, title='b', memory_date='2026-03-02', location_name='Lisbon, Portugal',
                          latitude='38.72', longitude='-9.14', created_by=partner)
    Memory.objects.create(circle=circle, title='c', memory_date='2025-03-02', location_name='Paris',
                          latitude='48.85', longitude='2.35', created_by=partner)
    Trip.objects.create(circle=circle, title='Japan', start_date='2026-04-01', end_date='2026-04-16', created_by=phil)
    r = client_for(phil).get('/api/me/year/?year=2026')
    assert r.data['memories'] == 2 and r.data['trips'] == 1
    assert r.data['countries'] == ['PT'] and r.data['new_countries'] == ['PT']
    assert r.data['most_visited'] == {'name': 'Lisbon', 'memories': 2}
    assert r.data['longest_trip']['days'] == 16 and r.data['busiest_month'] == 3


def test_export_has_my_things_only(phil, partner, circle):
    Memory.objects.create(circle=circle, title='mine', memory_date='2026-03-01', created_by=phil)
    Memory.objects.create(circle=circle, title='theirs', memory_date='2026-03-01', created_by=partner)
    r = client_for(phil).get('/api/me/export/')
    assert [m['title'] for m in r.data['memories']] == ['mine'] and r.data['account']['email'] == 'p@example.com'


def test_delete_hands_over_shared_circles(phil, partner, circle):
    solo = Circle.objects.create(name='Just me', circle_type='friends', start_date='2024-01-01', created_by=phil)
    CircleMember.objects.create(circle=solo, user=phil, role='owner')
    trip = Trip.objects.create(circle=circle, title='Japan', start_date='2026-04-01', created_by=phil)
    Memory.objects.create(circle=circle, title='mine', memory_date='2026-03-01', created_by=phil)
    kept = Memory.objects.create(circle=circle, title='theirs', memory_date='2026-03-01', created_by=partner)
    c = client_for(phil)
    assert c.delete('/api/me/', {'confirm': 'nope'}, format='json').status_code == 400
    assert c.delete('/api/me/', {'confirm': 'phil'}, format='json').status_code == 204
    assert not User.objects.filter(username='phil').exists()
    circle.refresh_from_db(); trip.refresh_from_db()
    assert circle.created_by == partner and trip.created_by == partner
    assert CircleMember.objects.get(circle=circle, user=partner).role == 'owner'
    assert Memory.objects.filter(id=kept.id).exists() and not Memory.objects.filter(title='mine').exists()
    assert not Circle.objects.filter(id=solo.id).exists()
