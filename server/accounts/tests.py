from django.test import TestCase

# Create your tests here.


import pytest
from django.contrib.auth.models import User
from django.test import override_settings
from rest_framework.test import APIClient


@pytest.mark.django_db
@override_settings(REGISTRATION_OPEN=False)
def test_registration_can_be_closed():
    response = APIClient().post(
        '/api/auth/register/',
        {'username': 'new', 'email': 'new@example.com', 'password': 'pass12345!'},
        format='json',
    )
    assert response.status_code == 403
    assert not User.objects.filter(username='new').exists()


@pytest.mark.django_db
def test_user_search_matches_exact_username_only_and_hides_email():
    me = User.objects.create_user('me', 'me@example.com', 'pass12345!')
    User.objects.create_user('emma', 'emma@example.com', 'pass12345!')
    client = APIClient()
    client.force_authenticate(me)

    partial = client.get('/api/auth/search/', {'q': 'emm'})
    by_email = client.get('/api/auth/search/', {'q': 'emma@example.com'})
    exact = client.get('/api/auth/search/', {'q': 'Emma'})

    def results(response):
        data = response.json()
        return data['results'] if isinstance(data, dict) else data

    assert results(partial) == []
    assert results(by_email) == []
    assert [u['username'] for u in results(exact)] == ['emma']
    assert 'email' not in results(exact)[0]
