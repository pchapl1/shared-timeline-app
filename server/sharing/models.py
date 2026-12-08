import secrets

from django.contrib.auth.models import User
from django.db import models


def new_token():
    return secrets.token_urlsafe(12)


class ShareLink(models.Model):
    """A private web page for family: a trip with its photos, or your year.
    Anyone with the link can look; nobody can find it otherwise. Turn it
    off any time."""

    KIND_CHOICES = [('trip', 'Trip'), ('year', 'Year')]

    token = models.CharField(max_length=32, unique=True, default=new_token)
    kind = models.CharField(max_length=10, choices=KIND_CHOICES)
    trip = models.ForeignKey('trips.Trip', on_delete=models.CASCADE, null=True, blank=True, related_name='share_links')
    year = models.PositiveIntegerField(null=True, blank=True)
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='share_links')
    created_at = models.DateTimeField(auto_now_add=True)
    views = models.PositiveIntegerField(default=0)
    active = models.BooleanField(default=True)

    class Meta:
        ordering = ['-created_at']
