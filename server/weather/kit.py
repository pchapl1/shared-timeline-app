"""Apple Weather (WeatherKit REST API).

Free: 500,000 calls a month come with the Apple Developer Program, and the
server caches every answer (see weather.cache), so a couple of people use a
few thousand a month at most. Past 500,000 it's $49.99/month per million.

Needs four Fly secrets, made once in the Apple Developer account
(Certificates, IDs & Profiles):
  WEATHERKIT_TEAM_ID     the 10-character team id
  WEATHERKIT_SERVICE_ID  a Services ID, e.g. com.openpassagestudios.timelines.weather
  WEATHERKIT_KEY_ID      the id of a key with WeatherKit ticked
  WEATHERKIT_KEY         the contents of that key's .p8 file

Apple's rules: wherever the app shows this data it shows the Apple Weather
mark and a link to https://developer.apple.com/weatherkit/data-source-attribution/

WEATHER_FAKE=1 makes up believable weather instead (local runs, screenshots
and tests), so nothing here needs the keys to be developed.
"""

import hashlib
import json
import logging
import math
import time
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta, timezone

import jwt
from django.conf import settings

log = logging.getLogger(__name__)

BASE = 'https://weatherkit.apple.com/api/v1/weather/en'
ATTRIBUTION_URL = 'https://developer.apple.com/weatherkit/data-source-attribution/'
# Apple keeps past weather from August 2021.
HISTORY_FROM = date(2021, 8, 1)

_token = {'value': None, 'exp': 0}


def _setting(name):
    return getattr(settings, name, '') or ''


def fake():
    return bool(getattr(settings, 'WEATHER_FAKE', False))


def configured():
    return fake() or all(_setting(n) for n in
                         ('WEATHERKIT_TEAM_ID', 'WEATHERKIT_SERVICE_ID', 'WEATHERKIT_KEY_ID', 'WEATHERKIT_KEY'))


def _jwt():
    now = int(time.time())
    if _token['value'] and _token['exp'] - 60 > now:
        return _token['value']
    team, service = _setting('WEATHERKIT_TEAM_ID'), _setting('WEATHERKIT_SERVICE_ID')
    key = _setting('WEATHERKIT_KEY').replace('\\n', '\n')
    exp = now + 3600
    token = jwt.encode(
        {'iss': team, 'iat': now, 'exp': exp, 'sub': service},
        key, algorithm='ES256',
        headers={'kid': _setting('WEATHERKIT_KEY_ID'), 'id': f'{team}.{service}'},
    )
    _token.update(value=token, exp=exp)
    return token


def _iso(d):
    if isinstance(d, datetime):
        return d.astimezone(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    return f'{d.isoformat()}T00:00:00Z'


def fetch(lat, lng, tz, *, daily=None, hourly=None):
    """Raw WeatherKit answer for a place. daily/hourly are (start, end)
    pairs (dates or UTC datetimes); past ranges return observed weather.
    None when it isn't set up or Apple doesn't answer."""
    if not configured():
        return None
    if fake():
        return _fake(lat, lng, tz, daily, hourly)
    sets, params = [], {'timezone': tz}
    if daily:
        sets.append('forecastDaily')
        params.update(dailyStart=_iso(daily[0]), dailyEnd=_iso(daily[1]))
    if hourly:
        sets.append('forecastHourly')
        params.update(hourlyStart=_iso(hourly[0]), hourlyEnd=_iso(hourly[1]))
    params['dataSets'] = ','.join(sets)
    url = f'{BASE}/{float(lat):.4f}/{float(lng):.4f}?{urllib.parse.urlencode(params)}'
    req = urllib.request.Request(url, headers={'Authorization': f'Bearer {_jwt()}'})
    try:
        with urllib.request.urlopen(req, timeout=10) as res:
            return json.loads(res.read())
    except Exception as e:  # network, 401, 404 (no data there)
        log.warning('WeatherKit %s failed: %s', url.split('?')[0], e)
        return None


# ----- Made-up weather for local runs and tests -------------------------

def _noise(*parts):
    h = hashlib.md5('|'.join(str(p) for p in parts).encode()).hexdigest()
    return int(h[:8], 16) / 0xFFFFFFFF


def _fake_day(lat, lng, d):
    lat = float(lat)
    # Warmest mid-July in the north, mid-January in the south.
    season = math.cos((d.timetuple().tm_yday - 196) / 365 * 2 * math.pi) * (1 if lat >= 0 else -1)
    base = 27 - abs(lat) * 0.35 + season * (6 + abs(lat) * 0.12)
    r = _noise(round(lat, 1), round(float(lng), 1), d)
    hi = round(base + (r - 0.5) * 6, 1)
    rain = round(max(0.0, min(1.0, (r * 1.6 - 0.55))), 2)
    code = 'Rain' if rain >= 0.5 else 'MostlyCloudy' if rain >= 0.3 else 'PartlyCloudy' if r > 0.3 else 'Clear'
    return hi, hi - 7 - r * 3, rain, code


def _fake(lat, lng, tz, daily, hourly):
    out = {}
    if daily:
        days, d = [], daily[0] if isinstance(daily[0], date) else daily[0].date()
        end = daily[1] if isinstance(daily[1], date) else daily[1].date()
        while d < end:
            hi, lo, rain, code = _fake_day(lat, lng, d)
            days.append({'forecastStart': _iso(d), 'conditionCode': code, 'temperatureMax': hi,
                         'temperatureMin': round(lo, 1), 'precipitationChance': rain,
                         'precipitationAmount': round(rain * 9, 1)})
            d += timedelta(days=1)
        out['forecastDaily'] = {'days': days}
    if hourly:
        from zoneinfo import ZoneInfo
        zone = ZoneInfo(tz)
        hours, t = [], hourly[0].replace(minute=0, second=0, microsecond=0)
        while t < hourly[1]:
            local = t.astimezone(zone)
            hi, lo, rain, code = _fake_day(lat, lng, local.date())
            curve = (math.sin((local.hour - 9) / 24 * 2 * math.pi) + 1) / 2
            # Rainy days get their rain in the afternoon.
            chance = round(rain * (1.2 if 13 <= local.hour <= 20 else 0.4), 2) if rain >= 0.3 else rain * 0.5
            hours.append({'forecastStart': _iso(t), 'temperature': round(lo + (hi - lo) * curve, 1),
                          'precipitationChance': min(1.0, chance),
                          'conditionCode': 'Rain' if chance >= 0.5 else code if code != 'Rain' else 'Cloudy'})
            t += timedelta(hours=1)
        out['forecastHourly'] = {'hours': hours}
    return out
