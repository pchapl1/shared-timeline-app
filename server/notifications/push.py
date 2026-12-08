"""Phone push notifications through Expo's free push service.

Expo hands the message to Apple. No account or key is needed on our side:
the app gets its token from Expo, and Apple delivery uses the push key that
EAS stores with the app's credentials.

Every push checks the person's notification choices (Settings >
Notifications) and their muted circles first.
"""

import json
import logging
import threading
import urllib.request

from django.conf import settings

from accounts.me import NOTIFICATION_DEFAULTS
from accounts.models import profile_for

from .models import PushToken

log = logging.getLogger(__name__)

EXPO_URL = 'https://exp.host/--/api/v2/push/send'

# While PUSH_DRY_RUN is on (tests), messages land here instead of Expo.
OUTBOX = []

# Requests send in the background; the daily job sets this so it waits.
SEND_NOW = False


def wants(user, pref, circle_id=None):
    prefs = NOTIFICATION_DEFAULTS | (profile_for(user).notifications or {})
    if pref and not prefs.get(pref, True):
        return False
    if circle_id and circle_id in (prefs.get('muted_circles') or []):
        return False
    return True


def send(user, *, pref, title, body, data=None, circle_id=None):
    """Push to every phone the person is signed in on, if they want it."""
    if not wants(user, pref, circle_id):
        return 0
    tokens = list(PushToken.objects.filter(user=user).values_list('token', flat=True))
    if not tokens:
        return 0
    messages = [
        {'to': t, 'title': title, 'body': body[:180], 'data': data or {}, 'sound': 'default'}
        for t in tokens
    ]
    if getattr(settings, 'PUSH_DRY_RUN', False):
        OUTBOX.extend(messages)
        return len(messages)
    if SEND_NOW:
        _post(messages)
    else:
        threading.Thread(target=_post, args=(messages,), daemon=True).start()
    return len(messages)


def _post(messages):
    try:
        req = urllib.request.Request(
            EXPO_URL,
            data=json.dumps(messages).encode(),
            headers={'Content-Type': 'application/json', 'Accept': 'application/json'},
        )
        with urllib.request.urlopen(req, timeout=15) as resp:
            result = json.loads(resp.read() or b'{}')
    except Exception:  # a failed push must never break the request
        log.exception('Expo push failed')
        return
    # Phones that uninstalled the app: forget their tokens.
    for message, ticket in zip(messages, result.get('data') or []):
        if ticket.get('details', {}).get('error') == 'DeviceNotRegistered':
            PushToken.objects.filter(token=message['to']).delete()
