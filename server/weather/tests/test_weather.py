from datetime import date, time, timedelta

import pytest
from django.contrib.auth.models import User
from rest_framework.test import APIClient

from circles.models import Circle, CircleMember
from memories.models import Memory
from trips.models import Trip, TripIdea
from weather import kit, service
from weather.models import MemoryWeather, WeatherCache
from weather.tz import tz_for

pytestmark = pytest.mark.django_db

LISBON = (38.7223, -9.1393)


def client_for(user):
    c = APIClient()
    c.force_authenticate(user=user)
    return c


@pytest.fixture(autouse=True)
def fake_weather(settings):
    settings.WEATHER_FAKE = True


@pytest.fixture
def people():
    return {n: User.objects.create_user(username=n, password='pw12345678') for n in ['phil', 'jess', 'stranger']}


@pytest.fixture
def circle(people):
    c = Circle.objects.create(name='Us', circle_type='couple', start_date='2020-01-01', created_by=people['phil'])
    for n in ['phil', 'jess']:
        CircleMember.objects.create(circle=c, user=people[n], role='member')
    return c


def make_trip(circle, user, start, days=5, **kw):
    return Trip.objects.create(circle=circle, created_by=user, title='Lisbon', destination_name='Lisbon',
                               start_date=start, end_date=start + timedelta(days=days - 1),
                               latitude=LISBON[0], longitude=LISBON[1], **kw)


def test_time_zones():
    assert tz_for(*LISBON) == 'Europe/Lisbon'
    assert tz_for(37.77, -122.42) == 'America/Los_Angeles'
    assert tz_for(40.71, -74.0) == 'America/New_York'
    assert tz_for(None, None) == 'UTC'


def test_not_set_up_says_so(settings, people, circle):
    settings.WEATHER_FAKE = False
    trip = make_trip(circle, people['phil'], date.today() + timedelta(days=3))
    r = client_for(people['phil']).get(f'/api/weather/plans/{trip.id}/')
    assert r.status_code == 200 and r.data['available'] is False and r.data['reason'] == 'not_set_up'


def test_soon_trip_gets_forecast_days(people, circle):
    trip = make_trip(circle, people['phil'], service.today_at(*LISBON) + timedelta(days=2))
    r = client_for(people['jess']).get(f'/api/weather/plans/{trip.id}/')
    assert r.data['available'] and len(r.data['days']) == 5
    assert {d['kind'] for d in r.data['days']} == {'forecast'}
    # Each forecast day carries its own hours for the tap-a-day view.
    first = r.data['days'][0]
    assert len(first['hours']) == 24 and set(first['hours'][0]) == {'hour', 'temp', 'rain', 'code'}
    assert r.data['typical'] is None and r.data['forecast_from'] is None
    # The forecast is cached: one row for the place and day.
    assert WeatherCache.objects.filter(key__startswith='f:').count() == 1


def test_far_trip_gets_typical_weather(people, circle):
    start = service.today_at(*LISBON) + timedelta(days=60)
    trip = make_trip(circle, people['phil'], start)
    r = client_for(people['phil']).get(f'/api/weather/plans/{trip.id}/')
    t = r.data['typical']
    assert t and t['years'] == 3 and t['lo'] <= t['hi'] and 0 <= t['rainy_days'] <= 5
    assert t['period'].endswith(start.strftime('%B'))
    assert r.data['forecast_from'] == (start - timedelta(days=9)).isoformat()
    assert {d['kind'] for d in r.data['days']} == {'typical'}


def test_strangers_cant_see(people, circle):
    trip = make_trip(circle, people['phil'], date.today())
    assert client_for(people['stranger']).get(f'/api/weather/plans/{trip.id}/').status_code == 404


def test_rain_on_outdoor_stop_offers_a_swap(people, circle, monkeypatch):
    today = service.today_at(*LISBON)
    trip = make_trip(circle, people['phil'], today + timedelta(days=1), days=3)
    d1, d2 = trip.start_date, trip.start_date + timedelta(days=1)
    picnic = TripIdea.objects.create(trip=trip, title='Picnic', place_name='Jardim da Estrela', category='activity',
                                     scheduled_date=d1, scheduled_time=time(14, 30), created_by=people['phil'])
    museum = TripIdea.objects.create(trip=trip, title='Gulbenkian Museum', category='sight',
                                     scheduled_date=d2, scheduled_time=time(11), created_by=people['phil'])
    beach = TripIdea.objects.create(trip=trip, title='Cascais beach', category='activity', created_by=people['jess'])

    def fake_forecast(lat, lng):
        days = {}
        for i in range(10):
            d = (today + timedelta(days=i)).isoformat()
            wet = d == d1.isoformat()
            days[d] = {'code': 'rain' if wet else 'sun', 'label': 'rain' if wet else 'clear', 'hi': 22, 'lo': 14,
                       'rain': 0.8 if wet else 0.05, 'precip_mm': 5 if wet else 0}
        hours = [{'date': d1.isoformat(), 'hour': h, 'temp': 18, 'rain': 0.8 if h >= 13 else 0.1,
                  'code': 'rain' if h >= 13 else 'cloud'} for h in range(24)]
        return {'days': days, 'hours': hours}

    monkeypatch.setattr(service, 'forecast', fake_forecast)
    r = client_for(people['phil']).get(f'/api/weather/plans/{trip.id}/').data
    assert r['stops'][picnic.id]['outdoor'] and r['stops'][picnic.id]['rain'] == 0.8
    assert not r['stops'][museum.id]['outdoor']
    s = r['suggestions'][0]
    assert s['kind'] == 'swap' and s['idea'] == picnic.id and s['other'] == museum.id
    assert 'Rain is likely at 2:30pm' in s['text']
    day1 = next(d for d in r['days'] if d['date'] == d1.isoformat())
    assert day1['rain_from'] == 13
    # Dry days suggest the unscheduled beach.
    assert r['good_for'][d2.isoformat()]['ideas'] == [beach.id]
    # The rainy day has no indoor ideas left, so it offers to search nearby.
    assert d1.isoformat() in r['rainy_spots']


def test_gathering_outdoors_warns_about_rain(people, circle, monkeypatch):
    today = service.today_at(*LISBON)
    g = make_trip(circle, people['phil'], today + timedelta(days=3), days=1, kind='gathering', start_time=time(16))

    def wet(lat, lng):
        d = g.start_date.isoformat()
        return {'days': {d: {'code': 'rain', 'label': 'rain', 'hi': 17, 'lo': 11, 'rain': 0.6, 'precip_mm': 3}},
                'hours': [{'date': d, 'hour': 16, 'temp': 17, 'rain': 0.6, 'code': 'rain'}]}

    monkeypatch.setattr(service, 'forecast', wet)
    c = client_for(people['jess'])
    assert c.get(f'/api/weather/plans/{g.id}/').data['gathering']['warn'] is False
    r = c.patch(f'/api/weather/plans/{g.id}/settings/', {'outdoors': True, 'rain_plan': 'Our place'}, format='json')
    assert r.data['outdoors'] and r.data['rain_plan'] == 'Our place'
    assert r.data['gathering']['warn'] is True and r.data['gathering']['temp'] == 17


def test_memory_weather_is_saved_once(people, circle):
    m = Memory.objects.create(circle=circle, created_by=people['phil'], title='Sunset', memory_date=date(2024, 6, 12),
                              latitude=LISBON[0], longitude=LISBON[1], location_name='Lisbon')
    r = client_for(people['jess']).get(f'/api/weather/memories/{m.id}/')
    w = r.data['weather']
    assert w and w['code'] in service.LABELS and w['lo'] <= w['hi']
    assert MemoryWeather.objects.get(memory=m).data == w
    old = Memory.objects.create(circle=circle, created_by=people['phil'], title='Old', memory_date=date(2019, 1, 1),
                                latitude=LISBON[0], longitude=LISBON[1])
    assert client_for(people['phil']).get(f'/api/weather/memories/{old.id}/').data['weather'] is None
    assert client_for(people['stranger']).get(f'/api/weather/memories/{m.id}/').status_code == 404


def test_year_stats(people, circle):
    for i, (lat, lng, place) in enumerate([(37.39, -5.98, 'Seville'), (64.15, -21.94, 'Reykjavík')]):
        Memory.objects.create(circle=circle, created_by=people['phil'], title=place, memory_date=date(2024, 7 - i * 5, 21),
                              latitude=lat, longitude=lng, location_name=place)
    make_trip(circle, people['phil'], date(2024, 5, 14), days=6)
    r = client_for(people['phil']).get('/api/weather/year/2024/').data
    assert r['hottest']['place'] == 'Seville' and r['coldest']['place'] == 'Reykjavík'
    assert r['trip_days'] == 6 and 0 <= r['rainy_days'] <= 6
    assert r['sunniest_trip']['name'] == 'Lisbon'


def test_jwt_is_es256_with_apple_headers(settings):
    from cryptography.hazmat.primitives import serialization
    from cryptography.hazmat.primitives.asymmetric import ec
    import jwt
    key = ec.generate_private_key(ec.SECP256R1())
    pem = key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8,
                            serialization.NoEncryption()).decode()
    settings.WEATHER_FAKE = False
    settings.WEATHERKIT_TEAM_ID, settings.WEATHERKIT_SERVICE_ID = 'TEAM123456', 'com.example.weather'
    settings.WEATHERKIT_KEY_ID, settings.WEATHERKIT_KEY = 'KEY1234567', pem.replace('\n', '\\n')
    kit._token.update(value=None, exp=0)
    token = kit._jwt()
    head = jwt.get_unverified_header(token)
    assert head['alg'] == 'ES256' and head['kid'] == 'KEY1234567' and head['id'] == 'TEAM123456.com.example.weather'
    claims = jwt.decode(token, key.public_key(), algorithms=['ES256'])
    assert claims['iss'] == 'TEAM123456' and claims['sub'] == 'com.example.weather'
    kit._token.update(value=None, exp=0)


def test_weather_pushes(people, circle, monkeypatch):
    from django.core.management import call_command
    from notifications import push
    from notifications.models import PushToken
    for n in ['phil', 'jess']:
        PushToken.objects.create(user=people[n], token=f'ExponentPushToken[{n}]')
    today = service.today_at(*LISBON)
    trip = make_trip(circle, people['phil'], today + timedelta(days=3), days=4)
    g = make_trip(circle, people['jess'], today + timedelta(days=3), days=1, kind='gathering', start_time=time(16))
    from weather.models import PlanWeather
    PlanWeather.objects.create(trip=g, outdoors=True)

    def wet(lat, lng):
        days = {(today + timedelta(days=i)).isoformat(): {'code': 'rain', 'label': 'rain', 'hi': 19, 'lo': 12,
                                                          'rain': 0.7, 'precip_mm': 4} for i in range(10)}
        return {'days': days, 'hours': [{'date': g.start_date.isoformat(), 'hour': 16, 'temp': 17, 'rain': 0.6,
                                         'code': 'rain'}]}

    monkeypatch.setattr(service, 'forecast', wet)
    call_command('send_weather_pushes', '--any-hour')
    titles = sorted(m['title'] for m in push.OUTBOX)
    assert titles.count('Lisbon: pack for 12–19°') == 2          # both people on the trip
    assert titles.count('Rain likely for Lisbon') == 1           # just the gathering's host
    push.OUTBOX.clear()
    call_command('send_weather_pushes', '--any-hour')
    assert push.OUTBOX == []                                     # never twice


def test_house_sit_pushes(people, circle, monkeypatch):
    from django.core.management import call_command
    from notifications import push
    from notifications.models import PushToken
    PushToken.objects.create(user=people['phil'], token='ExponentPushToken[phil]')
    today = service.today_at(*LISBON)
    sit = make_trip(circle, people['phil'], today, days=5, kind='housesit')

    def wet(lat, lng):
        d = today.isoformat()
        return {'days': {d: {'code': 'rain', 'label': 'rain', 'hi': 15, 'lo': 9, 'rain': 0.8, 'precip_mm': 6}},
                'hours': [{'date': d, 'hour': h, 'temp': 12, 'rain': 0.8 if h >= 14 else 0.1, 'code': 'rain'}
                          for h in range(24)]}

    monkeypatch.setattr(service, 'forecast', wet)
    call_command('send_weather_pushes', '--any-hour')
    assert [(m['title'], m['body']) for m in push.OUTBOX] == [('Rain from 2pm in Lisbon', 'Walk the dog before 2pm to stay dry.')]


def test_one_morning_push_with_a_hike(people, circle, monkeypatch):
    import sys, types
    from django.core.management import call_command
    from notifications import push
    from notifications.models import PushToken
    PushToken.objects.create(user=people['phil'], token='ExponentPushToken[phil]')
    today = service.today_at(*LISBON)
    make_trip(circle, people['phil'], today, days=3, kind='housesit')
    fake = types.ModuleType('trips.hikes')
    fake.hike_line = lambda trip, today, rain_from='unknown': 'Today’s hike: Monsanto Loop (3.1 mi, dogs OK).'
    monkeypatch.setitem(sys.modules, 'trips.hikes', fake)

    def dry(lat, lng):
        d = today.isoformat()
        return {'days': {d: {'code': 'sun', 'label': 'clear', 'hi': 18, 'lo': 9, 'rain': 0.05, 'precip_mm': 0}},
                'hours': []}

    monkeypatch.setattr(service, 'forecast', dry)
    call_command('send_weather_pushes', '--any-hour')
    call_command('send_weather_pushes', '--any-hour')
    assert [(m['title'], m['body']) for m in push.OUTBOX] == [
        ('Dry all day in Lisbon', 'Today’s hike: Monsanto Loop (3.1 mi, dogs OK).')]
