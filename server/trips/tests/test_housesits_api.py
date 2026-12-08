import pytest
from datetime import date

from django.contrib.auth.models import User
from django.core.management import call_command
from rest_framework.test import APIClient

from circles.models import Circle, CircleMember
from notifications import push
from notifications.models import PushToken
from trips.models import Trip, TripPet
from trips.sits import plan_sits


def client_for(user):
    c = APIClient()
    c.force_authenticate(user=user)
    return c


@pytest.fixture
def people():
    return {n: User.objects.create_user(username=n, password='pw12345678') for n in ['phil', 'gf', 'stranger']}


@pytest.fixture
def circle(people):
    c = Circle.objects.create(name='Us', circle_type='couple', start_date='2020-01-01', created_by=people['phil'])
    for n in ['phil', 'gf']:
        CircleMember.objects.create(circle=c, user=people[n], role='owner' if n == 'phil' else 'member')
    return c


def make_sit(people, circle, **extra):
    data = {'circle': circle.id, 'kind': 'housesit', 'title': 'Seattle sit', 'destination_name': 'Seattle, WA',
            'start_date': '2026-12-12', 'end_date': '2026-12-18', 'pet_parent_name': 'Kirsten'} | extra
    r = client_for(people['phil']).post('/api/trips/', data, format='json')
    assert r.status_code == 201, r.data
    return Trip.objects.get(id=r.data['id'])


@pytest.mark.django_db
def test_create_sit_with_pets_notes_and_times(people, circle):
    sit = make_sit(people, circle)
    assert sit.sit_status == 'confirmed'
    gf = client_for(people['gf'])
    r = gf.post('/api/trip-pets/', {'trip': sit.id, 'name': 'Toppy', 'species': 'dog', 'details': 'Pointer · 8 years old'}, format='json')
    assert r.status_code == 201, r.data
    note = client_for(people['phil']).post('/api/trip-notes/', {'trip': sit.id, 'text': 'Lockbox 4417'}, format='json')
    assert note.status_code == 201
    # Either of you can edit any note; it records who edited it.
    r = gf.patch(f"/api/trip-notes/{note.data['id']}/", {'text': 'Lockbox 4418'}, format='json')
    assert r.status_code == 200 and r.data['edited_by_username'] == 'gf'
    r = gf.patch(f'/api/trips/{sit.id}/', {'arrival_time': '15:00', 'end_date': '2026-12-19'}, format='json')
    assert r.status_code == 200, r.data
    trip = client_for(people['phil']).get(f'/api/trips/{sit.id}/').data
    assert trip['arrival_time'] == '15:00:00' and trip['end_date'] == '2026-12-19'
    assert [p['name'] for p in trip['pets']] == ['Toppy']


@pytest.mark.django_db
def test_strangers_cannot_touch_a_sit(people, circle):
    sit = make_sit(people, circle)
    s = client_for(people['stranger'])
    assert s.post('/api/trip-notes/', {'trip': sit.id, 'text': 'hi'}, format='json').status_code == 400
    assert s.get(f'/api/trip-notes/?trip={sit.id}').data in ([], {'count': 0, 'next': None, 'previous': None, 'results': []})


@pytest.mark.django_db
def test_end_before_start_is_refused(people, circle):
    r = client_for(people['phil']).post('/api/trips/', {
        'circle': circle.id, 'kind': 'housesit', 'title': 'x', 'start_date': '2026-12-12', 'end_date': '2026-12-10'}, format='json')
    assert r.status_code == 400


@pytest.mark.django_db
def test_changing_times_pushes_the_other_person(people, circle, settings):
    settings.PUSH_DRY_RUN = True
    PushToken.objects.create(user=people['phil'], token='ExponentPushToken[phil]')
    PushToken.objects.create(user=people['gf'], token='ExponentPushToken[gf]')
    sit = make_sit(people, circle)
    push.OUTBOX.clear()
    client_for(people['gf']).patch(f'/api/trips/{sit.id}/', {'departure_time': '11:00'}, format='json')
    assert [m['to'] for m in push.OUTBOX] == ['ExponentPushToken[phil]']
    assert 'gf changed departure to Fri Dec 18 · 11 am' in push.OUTBOX[0]['body']


@pytest.mark.django_db
def test_daily_pushes_for_sits(people, circle, settings):
    settings.PUSH_DRY_RUN = True
    PushToken.objects.create(user=people['phil'], token='ExponentPushToken[phil]')
    sit = make_sit(people, circle)
    TripPet.objects.create(trip=sit, name='Toppy')
    TripPet.objects.create(trip=sit, name='Turtle')
    make_sit(people, circle, title='Applied one', sit_status='applied')
    push.OUTBOX.clear()
    call_command('send_daily_pushes', today='2026-12-11')
    bodies = [m['body'] for m in push.OUTBOX]
    assert any('starts tomorrow. Arrival time is still to be agreed with Kirsten' in b for b in bodies)
    assert len([b for b in bodies if 'starts tomorrow' in b]) == 1  # not the applied one
    push.OUTBOX.clear()
    call_command('send_daily_pushes', today='2026-12-18')
    assert 'Last day with Toppy and Turtle' in [m['body'] for m in push.OUTBOX]


@pytest.mark.django_db
def test_planner_picks_most_nights_and_finds_open_dates(people, circle):
    me = client_for(people['phil'])
    make_sit(people, circle)  # confirmed Dec 12-18
    me.post('/api/trips/', {'circle': circle.id, 'title': 'Lisbon', 'start_date': '2027-01-20', 'end_date': '2027-01-30'}, format='json')
    a = make_sit(people, circle, title='Bath', start_date='2026-12-18', end_date='2026-12-28', sit_status='applied')  # 10 nights, handover day ok
    b = make_sit(people, circle, title='Ghent', start_date='2026-12-20', end_date='2027-01-02', sit_status='applied')  # 13, overlaps Bath
    c = make_sit(people, circle, title='Kyoto', start_date='2027-01-02', end_date='2027-01-12', sit_status='applied')  # 10, fits after either
    d = make_sit(people, circle, title='Porto', start_date='2027-01-25', end_date='2027-02-01', sit_status='applied')  # clashes Lisbon
    out = plan_sits(Trip.objects.all(), today=date(2026, 12, 8))
    assert [s['title'] for s in out['best']] == ['Ghent', 'Kyoto']
    assert out['best_nights'] == 23
    reasons = {s['title']: s['reason'] for s in out['left_out']}
    assert reasons == {'Bath': 'Overlaps Ghent', 'Porto': 'Clashes with Lisbon'}
    assert out['open_dates'][0] == {'start_date': '2026-12-08', 'end_date': '2026-12-12', 'nights': 4}
    r = me.get('/api/trips/sit-planner/')
    assert r.status_code == 200 and 'best' in r.data
