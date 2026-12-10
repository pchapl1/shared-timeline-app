"""
ASGI configuration for the Shared Timeline app.

ASGI lets Django handle both:
- normal HTTP requests
- WebSocket connections
"""

import os

from django.core.asgi import get_asgi_application

os.environ.setdefault(
    'DJANGO_SETTINGS_MODULE',
    'config.settings'
)

# This handles normal Django/DRF HTTP requests. It must run before importing
# anything that loads models (the middleware and routing below), because it
# sets Django up.
django_asgi_app = get_asgi_application()

from channels.routing import ProtocolTypeRouter, URLRouter  # noqa: E402

from config.middleware import JWTAuthMiddleware  # noqa: E402
from notifications.routing import websocket_urlpatterns  # noqa: E402

application = ProtocolTypeRouter({
    # Normal API/browser requests go here.
    'http': django_asgi_app,

    # WebSocket requests go here.
    # JWTAuthMiddleware reads the token from the URL
    # and adds the logged-in user to scope['user'].
    'websocket': JWTAuthMiddleware(
        URLRouter(websocket_urlpatterns)
    ),
})

# Watchdog (Dec 10): twice the server froze and stayed frozen for an hour,
# because a stuck process is never restarted. When WATCHDOG=1, a thread checks
# /health/ on this machine every 15 seconds. After 3 misses in a row it prints
# what every thread was doing (so the cause shows in the logs) and exits, and
# Fly starts a fresh process.
if os.environ.get('WATCHDOG') == '1':
    from config.watchdog import start as _start_watchdog  # noqa: E402

    _start_watchdog()
