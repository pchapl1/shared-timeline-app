from datetime import date, timedelta
from unittest import mock

import pytest
from django.contrib.auth.models import User
from rest_framework.test import APIClient

from circles.models import Circle, CircleMember
from trips.models import Trip, TripBooking


@pytest.fixture
def setup():
    u = User.objects.create_user('p', password='x')
    c = Circle.objects.create(name='Us', circle_type='couple', start_date=date.today(), created_by=u)
    CircleMember.objects.create(circle=c, user=u, role='owner')
    t = Trip.objects.create(circle=c, title='Lisbon', start_date=date(2027, 3, 12), end_date=date(2027, 3, 19), created_by=u)
    api = APIClient(); api.force_authenticate(u)
    return u, t, api


@pytest.mark.django_db
def test_everything_is_off_by_default(setup, monkeypatch):
    monkeypatch.delenv('PAID_FEATURES', raising=False)
    u, t, api = setup
    assert api.get('/api/paid-features/').data == {'ai_day_planner': False, 'email_bookings': False, 'flight_alerts': False}
    assert api.post('/api/plan-day/', {'trip': t.id, 'date': '2027-03-13'}, format='json').status_code == 403
    assert api.get('/api/forwarding-address/').status_code == 403
    assert APIClient().post('/api/inbound-email/', {}, format='json').status_code == 403


@pytest.mark.django_db
def test_forwarded_email_becomes_booking_when_on(setup, monkeypatch):
    monkeypatch.setenv('PAID_FEATURES', 'email_bookings')
    monkeypatch.setenv('ANTHROPIC_API_KEY', 'k')
    monkeypatch.setenv('INBOUND_EMAIL_SECRET', 's')
    monkeypatch.setenv('INBOUND_EMAIL_DOMAIN', 'in.example.com')
    u, t, api = setup
    address = api.get('/api/forwarding-address/').data['address']
    parsed = {'is_booking': True, 'kind': 'flight', 'title': 'TAP TP204 Seattle to Lisbon', 'date': '2027-03-12',
              'end_date': '', 'time': '17:05', 'confirmation': 'X7K2LM', 'flight_number': 'TP204',
              'place': 'Lisbon', 'note': ''}
    with mock.patch('paid.ai.read_booking_email', return_value=parsed):
        r = APIClient().post('/api/inbound-email/', {'to': address, 'subject': 'Your trip', 'text': '...'},
                             format='json', HTTP_X_INBOUND_SECRET='s')
    assert r.status_code == 201
    b = TripBooking.objects.get(id=r.data['booking'])
    assert b.trip == t and b.confirmation == 'X7K2LM' and b.flight_watch.flight_number == 'TP204'
    bad = APIClient().post('/api/inbound-email/', {'to': address}, format='json', HTTP_X_INBOUND_SECRET='nope')
    assert bad.status_code == 403
