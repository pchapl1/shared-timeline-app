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
