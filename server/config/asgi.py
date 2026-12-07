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