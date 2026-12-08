from datetime import date

import pytest
from django.contrib.auth.models import User

from circles.models import Circle, CircleMember
from travel.alerts import add_months, alerts_for
from travel.models import Passport
from trips.models import Trip


@pytest.fixture
def setup(db):
    phil = User.objects.create_user(username='phil', password='password123')
    c = Circle.objects.create(name='Us', circle_type='couple', start_date='2024-01-01', created_by=phil)
    CircleMember.objects.create(circle=c, user=phil, role='owner')
    return phil, c


def test_add_months_handles_month_ends():
    assert add_months(date(2027, 1, 31), 1) == date(2027, 2, 28)
    assert add_months(date(2027, 11, 15), 3) == date(2028, 2, 15)


def test_visa_and_expiry_alerts(setup):
    phil, c = setup
    today = date(2027, 1, 1)
    # India (eVisa for US passports), Lisbon (Schengen, 3 months after leaving).
    Trip.objects.create(circle=c, title='India', start_date='2027-02-01', end_date='2027-02-14',
                        latitude='28.613900', longitude='77.209000', created_by=phil)
    Trip.objects.create(circle=c, title='Lisbon', start_date='2027-03-01', end_date='2027-03-10',
                        latitude='38.722200', longitude='-9.139300', created_by=phil)
    # Past trip: ignored.
    Trip.objects.create(circle=c, title='Old', start_date='2026-03-01', end_date='2026-03-10',
                        latitude='28.6', longitude='77.2', created_by=phil)

    assert {a['kind'] for a in alerts_for(phil, today)} == {'no_passport'}

    Passport.objects.create(user=phil, country='US', expires='2027-05-01')
    alerts = alerts_for(phil, today)
    kinds = [(a['kind'], a.get('country')) for a in alerts]
    assert ('visa', 'IN') in kinds
    india_visa = next(a for a in alerts if a['kind'] == 'visa')
    assert india_visa['status'] == 'e_visa' and india_visa['apply_url']
    # Expires May 1: India needs 6 months after Feb 14, Portugal 3 after Mar 10.
    assert ('passport_expiry', 'IN') in kinds and ('passport_expiry', 'PT') in kinds
    assert any(a['kind'] == 'renew_passport' for a in alerts)

    Passport.objects.filter(user=phil).update(expires='2030-01-01')
    alerts = alerts_for(phil, today)
    assert [a['kind'] for a in alerts] == ['visa']
