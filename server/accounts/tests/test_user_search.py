import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from accounts.models import Profile
from circles.models import Circle, CircleInvite, CircleMember

User = get_user_model()


@pytest.fixture
def people(db):
    me = User.objects.create_user(username='phil', email='p@x.com', password='x')
    chloe = User.objects.create_user(username='chloe_m', email='chloe@secret.com', password='x')
    Profile.objects.update_or_create(user=chloe, defaults={'display_name': 'Chloe Martin'})
    other = User.objects.create_user(username='chloe99', email='c99@x.com', password='x')
    sam = User.objects.create_user(username='sam', email='sam@x.com', password='x')
    Profile.objects.update_or_create(user=sam, defaults={'display_name': 'Sam Rivers'})
    return me, chloe, other, sam


def search(user, q, **extra):
    c = APIClient()
    c.force_authenticate(user)
    r = c.get('/api/auth/search/', {'q': q, **extra})
    assert r.status_code == 200
    return r.data


def test_prefix_and_name_matches(people):
    me, chloe, other, sam = people
    assert {u['username'] for u in search(me, 'chl')} == {'chloe_m', 'chloe99'}
    assert [u['username'] for u in search(me, 'rivers')] == ['sam']
    assert [u['username'] for u in search(me, '@sam')] == ['sam']
    row = search(me, 'sam')[0]
    assert row['name'] == 'Sam Rivers' and 'photo_url' in row


def test_never_matches_email_or_self_or_one_letter(people):
    me, *_ = people
    assert search(me, 'secret') == []
    assert search(me, 'phil') == []
    assert search(me, 'c') == []


def test_people_you_know_first_and_circle_status(people):
    me, chloe, other, sam = people
    circle = Circle.objects.create(name='Us', created_by=me, start_date='2024-03-01')
    CircleMember.objects.create(circle=circle, user=me, role='owner')
    CircleMember.objects.create(circle=circle, user=other, role='member')
    CircleInvite.objects.create(circle=circle, invited_by=me, invited_user=chloe)
    rows = search(me, 'chloe', circle=circle.id)
    assert rows[0]['username'] == 'chloe99'
    status = {r['username']: r['status'] for r in rows}
    assert status == {'chloe99': 'member', 'chloe_m': 'invited'}
