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
