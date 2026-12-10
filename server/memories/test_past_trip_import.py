# Adding a past trip from photos: quiet memories and photos added in batches.
import io

import pytest
from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image
from rest_framework.test import APIClient

from circles.models import Circle, CircleMember
from memories.models import Memory
from notifications.models import Notification


def jpeg(name='p.jpg'):
    buf = io.BytesIO()
    Image.new('RGB', (4, 4), (200, 120, 60)).save(buf, 'JPEG')
    return SimpleUploadedFile(name, buf.getvalue(), content_type='image/jpeg')


def client_for(user):
    c = APIClient()
    c.force_authenticate(user=user)
    return c


@pytest.fixture
def setup(settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path
    phil = User.objects.create_user(username='phil', password='x')
    chloe = User.objects.create_user(username='chloe', password='x')
    circle = Circle.objects.create(name='Phloe', circle_type='partner', start_date='2020-01-01', created_by=phil)
    for u in (phil, chloe):
        CircleMember.objects.create(circle=circle, user=u, role='owner' if u == phil else 'member')
    return phil, chloe, circle


@pytest.mark.django_db
def test_quiet_memory_sends_no_notifications(setup):
    phil, chloe, circle = setup
    r = client_for(phil).post('/api/memories/', {
        'circle': circle.id, 'title': 'Day 2', 'memory_date': '2025-06-07', 'quiet': 'true',
    }, format='multipart')
    assert r.status_code == 201, r.data
    assert not Notification.objects.filter(recipient=chloe).exists()

    r = client_for(phil).post('/api/memories/', {
        'circle': circle.id, 'title': 'Day 1', 'memory_date': '2025-06-06',
    }, format='multipart')
    assert r.status_code == 201
    assert Notification.objects.filter(recipient=chloe).count() == 1


@pytest.mark.django_db
def test_add_photos_in_batches(setup):
    phil, chloe, circle = setup
    r = client_for(phil).post('/api/memories/', {
        'circle': circle.id, 'title': 'Big day', 'memory_date': '2025-06-07', 'photos': [jpeg('a.jpg')],
    }, format='multipart')
    memory_id = r.data['id']
    r = client_for(phil).post(f'/api/memories/{memory_id}/photos/', {'photos': [jpeg('b.jpg'), jpeg('c.jpg')]}, format='multipart')
    assert r.status_code == 201, r.data
    assert Memory.objects.get(id=memory_id).photos.count() == 3

    # Only the poster adds photos.
    r = client_for(chloe).post(f'/api/memories/{memory_id}/photos/', {'photos': [jpeg()]}, format='multipart')
    assert r.status_code == 403
    r = client_for(phil).post(f'/api/memories/{memory_id}/photos/', {}, format='multipart')
    assert r.status_code == 400
