import pytest
from django.contrib.auth.models import User
from rest_framework.test import APIClient


@pytest.mark.django_db
def test_just_me_circle_is_made_once():
    u = User.objects.create_user('solo', password='x')
    api = APIClient(); api.force_authenticate(u)
    a = api.post('/api/circles/just-me/')
    b = api.post('/api/circles/just-me/')
    assert a.status_code == 200 and a.data['id'] == b.data['id']
    assert a.data['name'] == 'Just me'


@pytest.mark.django_db
def test_circle_list_has_latest_memory_and_people():
    from datetime import date
    from memories.models import Memory
    u = User.objects.create_user('pp', password='x')
    api = APIClient(); api.force_authenticate(u)
    c = api.post('/api/circles/just-me/').data
    Memory.objects.create(circle_id=c['id'], title='Lisbon sunset', memory_date=date(2026, 12, 1), created_by=u)
    row = api.get('/api/circles/').data['results'][0]
    assert row['latest_memory']['title'] == 'Lisbon sunset'
    assert row['people'][0]['name'] == 'pp'


@pytest.mark.django_db
def test_join_with_invite_link():
    owner = User.objects.create_user('owner', password='x')
    friend = User.objects.create_user('friend', password='x')
    a = APIClient(); a.force_authenticate(owner)
    c = a.post('/api/circles/', {'name': 'Ski crew', 'circle_type': 'friends', 'start_date': '2026-01-01'}, format='json').data
    link = a.post(f"/api/circles/{c['id']}/join-code/").data
    assert link['url'].endswith(f"/j/{link['code']}/")
    b = APIClient(); b.force_authenticate(friend)
    assert b.get(f"/api/circles/join/{link['code'].lower()}/").data['name'] == 'Ski crew'
    assert b.post(f"/api/circles/join/{link['code']}/").data['joined'] is True
    assert b.get(f"/api/circles/{c['id']}/").status_code == 200
    assert a.delete(f"/api/circles/{c['id']}/join-code/").status_code == 204
    assert b.get(f"/api/circles/join/{link['code']}/").status_code == 404
    assert APIClient().get(f"/j/{link['code']}/").status_code == 200


@pytest.mark.django_db
def test_trip_invite_link_adds_a_guest():
    from datetime import date
    from trips.models import Trip
    owner = User.objects.create_user('o2', password='x')
    friend = User.objects.create_user('f2', password='x')
    a = APIClient(); a.force_authenticate(owner)
    c = a.post('/api/circles/just-me/').data
    t = Trip.objects.create(circle_id=c['id'], title='Lisbon', start_date=date(2027, 3, 12), end_date=date(2027, 3, 19), created_by=owner)
    link = a.post(f'/api/trips/{t.id}/join-code/').data
    b = APIClient(); b.force_authenticate(friend)
    info = b.get(f"/api/circles/join/{link['code']}/").data
    assert info['trip'] == t.id and info['name'] == 'Lisbon' and info['already_member'] is False
    assert b.post(f"/api/circles/join/{link['code']}/").data['joined'] is True
    assert b.get(f'/api/trips/{t.id}/').status_code == 200
    assert b.get(f"/api/circles/{c['id']}/").status_code == 404
    assert 'Lisbon' in APIClient().get(f"/j/{link['code']}/").content.decode()
