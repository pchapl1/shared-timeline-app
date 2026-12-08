from datetime import date

import pytest
from django.contrib.auth.models import User
from django.core.management import call_command
from rest_framework.test import APIClient

from circles.models import Circle, CircleMember
from memories.models import Memory
from notifications import push
from trips.models import Trip

TOKEN_A = 'ExponentPushToken[aaaa]'
TOKEN_B = 'ExponentPushToken[bbbb]'


def couple():
    a = User.objects.create_user('ann', password='x')
    b = User.objects.create_user('ben', password='x')
    c = Circle.objects.create(name='Us', circle_type='couple', start_date=date(2020, 1, 1), created_by=a)
    CircleMember.objects.create(circle=c, user=a, role='owner')
    CircleMember.objects.create(circle=c, user=b, role='member')
    for user, token in ((a, TOKEN_A), (b, TOKEN_B)):
        api = APIClient(); api.force_authenticate(user)
        assert api.post('/api/push-tokens/', {'token': token}, format='json').status_code == 200
    return a, b, c


@pytest.mark.django_db
def test_new_memory_pushes_the_other_person_unless_muted():
    a, b, c = couple()
    api = APIClient(); api.force_authenticate(a)
    r = api.post('/api/memories/', {'circle': c.id, 'title': 'Lisbon', 'memory_date': '2026-12-01'}, format='json')
    assert r.status_code == 201, r.data
    assert [m['to'] for m in push.OUTBOX] == [TOKEN_B]
    assert 'Lisbon' in push.OUTBOX[0]['body']

    push.OUTBOX.clear()
    bb = APIClient(); bb.force_authenticate(b)
    bb.patch('/api/me/', {'notifications': {'muted_circles': [c.id]}}, format='json')
    api.post('/api/memories/', {'circle': c.id, 'title': 'Porto', 'memory_date': '2026-12-02'}, format='json')
    assert push.OUTBOX == []


@pytest.mark.django_db
def test_reaction_pushes_only_the_poster():
    a, b, c = couple()
    m = Memory.objects.create(circle=c, title='Beach', memory_date=date(2026, 6, 1), created_by=a)
    bb = APIClient(); bb.force_authenticate(b)
    bb.post(f'/api/memories/{m.id}/toggle_reaction/')
    assert [x['to'] for x in push.OUTBOX] == [TOKEN_A]


@pytest.mark.django_db
def test_switching_off_a_moment_stops_it():
    a, b, c = couple()
    bb = APIClient(); bb.force_authenticate(b)
    bb.patch('/api/me/', {'notifications': {'new_memories': False}}, format='json')
    api = APIClient(); api.force_authenticate(a)
    api.post('/api/memories/', {'circle': c.id, 'title': 'Rome', 'memory_date': '2026-12-01'}, format='json')
    assert push.OUTBOX == []


@pytest.mark.django_db
def test_daily_countdown_and_on_this_day_send_once():
    a, b, c = couple()
    Trip.objects.create(circle=c, title='Japan', destination_name='Tokyo', start_date=date(2026, 12, 15), created_by=a)
    Memory.objects.create(circle=c, title='First date', memory_date=date(2023, 12, 8), created_by=a)
    call_command('send_daily_pushes', today='2026-12-08')
    bodies = sorted(m['body'] for m in push.OUTBOX)
    assert bodies.count('Tokyo is in a week') == 2
    assert bodies.count('3 years ago: First date') == 2
    push.OUTBOX.clear()
    call_command('send_daily_pushes', today='2026-12-08')
    assert push.OUTBOX == []


@pytest.mark.django_db
def test_bad_token_is_refused():
    u = User.objects.create_user('x', password='x')
    api = APIClient(); api.force_authenticate(u)
    assert api.post('/api/push-tokens/', {'token': 'nope'}, format='json').status_code == 400
