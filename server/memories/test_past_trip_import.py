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


@pytest.mark.django_db
def test_direct_upload_keys_make_photos(setup, settings):
    phil, chloe, circle = setup
    import uuid
    from django.core.files.base import ContentFile
    from django.core.files.storage import default_storage
    key = f'memories/photos/u{phil.id}-{uuid.uuid4().hex}.jpg'
    default_storage.save(key, ContentFile(jpeg().read()))
    key2 = f'memories/photos/u{phil.id}-{uuid.uuid4().hex}.jpg'
    default_storage.save(key2, ContentFile(jpeg().read()))
    r = client_for(phil).post('/api/memories/', {
        'circle': circle.id, 'trip': None, 'title': 'Day 1', 'description': 'With Toppy.', 'memory_date': '2025-06-06',
        'location_name': 'Bowen Island, Canada', 'latitude': '49.380000', 'longitude': '-123.370000',
        'photo_keys': [key], 'quiet': 'true',
    }, format='json')
    assert r.status_code == 201, r.data
    m = Memory.objects.get(id=r.data['id'])
    assert [p.image.name for p in m.photos.all()] == [key]
    assert m.photo.name == key
    r = client_for(phil).post(f'/api/memories/{m.id}/photos/', {'photo_keys': [key2]}, format='json')
    assert r.status_code == 201 and m.photos.count() == 2

    # Someone else's key, a made-up key, or a file that never arrived: refused.
    other = f'memories/photos/u{chloe.id}-{uuid.uuid4().hex}.jpg'
    default_storage.save(other, ContentFile(b'x'))
    for bad in [other, 'memories/photos/../../secret.jpg', f'memories/photos/u{phil.id}-{uuid.uuid4().hex}.jpg']:
        r = client_for(phil).post('/api/memories/', {
            'circle': circle.id, 'title': 'x', 'memory_date': '2025-06-06', 'latitude': None, 'longitude': None, 'photo_keys': [bad],
        }, format='json')
        assert r.status_code == 400, bad
    assert Memory.objects.count() == 1


@pytest.mark.django_db
def test_presign_gives_signed_links(setup, monkeypatch):
    phil, chloe, circle = setup
    assert client_for(phil).post('/api/uploads/presign/', {'count': 2}, format='json').data == {'direct': False}

    from memories import uploads

    class Client:
        def generate_presigned_url(self, op, Params, ExpiresIn):
            return f'https://r2.example/{Params["Key"]}?sig=1'

    class Store:
        bucket_name = 'timeline-photos'
        connection = type('C', (), {'meta': type('M', (), {'client': Client()})()})()

    monkeypatch.setattr(uploads, 'direct_uploads_on', lambda: True)
    monkeypatch.setattr(uploads, 'default_storage', Store())
    r = client_for(phil).post('/api/uploads/presign/', {'count': 3}, format='json')
    assert r.data['direct'] is True and len(r.data['uploads']) == 3
    assert all(uploads.key_pattern(phil).match(u['key']) for u in r.data['uploads'])
    assert client_for(phil).post('/api/uploads/presign/', {'count': 500}, format='json').status_code == 400
