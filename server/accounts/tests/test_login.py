import pytest
from django.contrib.auth.models import User
from rest_framework.test import APIClient

pytestmark = pytest.mark.django_db


def login(name, pw='pass12345'):
    return APIClient().post('/api/auth/token/', {'username': name, 'password': pw}, format='json')


def test_username_email_and_capitals_all_work():
    User.objects.create_user('phil', email='Phil@Example.com', password='pass12345')
    assert login('phil').status_code == 200
    assert login('Phil').status_code == 200
    assert login('phil@example.com').status_code == 200
    assert login(' PHIL@example.com ').status_code == 200
    assert login('phil', 'wrong').status_code == 401
    assert login('nobody@example.com').status_code == 401


def test_shared_email_logs_into_the_account_whose_password_fits():
    from circles.models import Circle, CircleMember
    old = User.objects.create_user('phil2', email='p@example.com', password='other-pass')
    real = User.objects.create_user('phil', email='p@example.com', password='pass12345')
    c = Circle.objects.create(name='Phloe', circle_type='partner', start_date='2020-01-01', created_by=real)
    CircleMember.objects.create(circle=c, user=real, role='owner')
    r = login('p@example.com')
    assert r.status_code == 200
    from rest_framework_simplejwt.tokens import AccessToken
    assert AccessToken(r.data['access'])['user_id'] in (real.id, str(real.id))
    # Same password on both: the one with circles wins.
    old.set_password('pass12345'); old.save()
    r = login('p@example.com')
    assert AccessToken(r.data['access'])['user_id'] in (real.id, str(real.id))
    assert login('p@example.com', 'nope').status_code == 401


def test_sign_up_refuses_an_email_already_used():
    User.objects.create_user('phil', email='p@example.com', password='pass12345')
    r = APIClient().post('/api/auth/register/', {'username': 'phil2', 'email': 'P@example.com', 'password': 'pass12345'}, format='json')
    assert r.status_code == 400
    assert 'email' in r.data
