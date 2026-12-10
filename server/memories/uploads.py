"""Photos go straight from the phone to photo storage (Cloudflare R2), not
through this small server (Phillip, Dec 10: a day of full-size photos ran
the 512 MB server out of memory). The phone asks for signed upload links,
PUTs each photo to R2, then makes the memory with the photos' keys."""

import re
import uuid

from django.conf import settings
from django.core.files.storage import default_storage
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import MemoryPhoto

PREFIX = 'memories/photos/'
TYPES = {'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic'}


def direct_uploads_on():
    return bool(getattr(settings, 'R2_BUCKET', ''))


def key_pattern(user):
    return re.compile(rf'^{re.escape(PREFIX)}u{user.id}-[0-9a-f]{{32}}\.(jpg|png|webp|heic)$')


def clean_keys(user, keys):
    """Only keys this person was given, for files that really arrived."""
    pattern = key_pattern(user)
    keys = [k for k in (keys or []) if isinstance(k, str)]
    bad = [k for k in keys if not pattern.match(k) or not default_storage.exists(k)]
    if bad:
        raise ValueError('Some photos didn’t finish uploading. Please try again.')
    return keys


def photo_keys_from(request):
    data = request.data
    if hasattr(data, 'getlist'):
        return data.getlist('photo_keys')
    keys = data.get('photo_keys') or []
    return keys if isinstance(keys, list) else [keys]


def attach_keys(memory, keys):
    for key in keys:
        photo = MemoryPhoto(memory=memory)
        photo.image.name = key
        photo.save()
    if keys and not memory.photo:
        memory.photo.name = keys[0]
        memory.save(update_fields=['photo'])


class PresignUploadsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        if not direct_uploads_on():
            return Response({'direct': False})
        try:
            count = int(request.data.get('count', 1))
        except (TypeError, ValueError):
            count = 0
        if not 1 <= count <= 50:
            return Response({'count': 'Ask for 1 to 50 uploads at a time.'}, status=status.HTTP_400_BAD_REQUEST)
        content_type = request.data.get('content_type') or 'image/jpeg'
        if content_type not in TYPES:
            content_type = 'image/jpeg'
        client = default_storage.connection.meta.client
        uploads = []
        for _ in range(count):
            key = f'{PREFIX}u{request.user.id}-{uuid.uuid4().hex}.{TYPES[content_type]}'
            url = client.generate_presigned_url(
                'put_object',
                Params={'Bucket': default_storage.bucket_name, 'Key': key, 'ContentType': content_type},
                ExpiresIn=60 * 60,
            )
            uploads.append({'key': key, 'url': url, 'content_type': content_type})
        return Response({'direct': True, 'uploads': uploads})
