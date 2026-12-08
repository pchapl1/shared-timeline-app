from datetime import date, timedelta

import pytest
from django.contrib.auth.models import User
from rest_framework.test import APIClient

from circles.models import Circle, CircleMember
from trips.models import Trip


@pytest.mark.django_db
def test_journal_records_points_on_trip_days_only():
    u = User.objects.create_user('j', password='x')
    today = date.today()
    c = Circle.objects.create(name='Us', circle_type='couple', start_date=today, created_by=u)
    CircleMember.objects.create(circle=c, user=u, role='owner')
    today = date.today()
    t = Trip.objects.create(circle=c, title='Rome', start_date=today, end_date=today + timedelta(days=2), created_by=u)
    api = APIClient(); api.force_authenticate(u)
    pts = [
        {'at': f'{today}T09:00:00Z', 'latitude': 41.9028, 'longitude': 12.4964, 'place': 'Rome'},
        {'at': f'{today}T10:00:00Z', 'latitude': 41.9030, 'longitude': 12.4970},
        {'at': f'{today}T15:00:00Z', 'latitude': 43.7696, 'longitude': 11.2558, 'place': 'Florence'},
        {'at': f'{today - timedelta(days=30)}T09:00:00Z', 'latitude': 1, 'longitude': 1},
    ]
    r = api.post('/api/journal/points/', {'points': pts}, format='json')
    assert r.status_code == 201 and r.data['saved'] == 3
    r = api.get(f'/api/journal/?trip={t.id}')
    assert r.status_code == 200
    day = r.data['days'][0]
    assert [s['place'] for s in day['stops']] == ['Rome', 'Florence']
    assert day['km'] > 200
    assert api.delete(f'/api/journal/?trip={t.id}').status_code == 204
    assert api.get(f'/api/journal/?trip={t.id}').data['days'] == []
