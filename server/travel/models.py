"""Visas & days: your passports, residence permits and stays abroad.

Everything here belongs to one person and is never shared with a circle.
"""

from django.contrib.auth.models import User
from django.db import models


class Passport(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='passports')
    country = models.CharField(max_length=2)  # ISO 3166-1 alpha-2, upper case
    expires = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']
        constraints = [
            models.UniqueConstraint(fields=['user', 'country'], name='unique_passport_per_country'),
        ]


class Residence(models.Model):
    """A residence permit or long-stay visa. Days in that country don't count."""

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='residences')
    country = models.CharField(max_length=2)
    label = models.CharField(max_length=120, blank=True)
    starts = models.DateField(null=True, blank=True)
    ends = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']


class Stay(models.Model):
    """Days spent in one country, from entered to left (both count)."""

    SOURCE_CHOICES = [
        ('manual', 'Typed in'),
        ('trip', 'From a trip'),
        ('memory', 'From a memory'),
        ('location', 'From location'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='stays')
    country = models.CharField(max_length=2)
    entered = models.DateField()
    left = models.DateField()
    source = models.CharField(max_length=20, choices=SOURCE_CHOICES, default='manual')
    note = models.CharField(max_length=255, blank=True)
    # Just changing planes airside: no passport control, so no days count.
    # None means we haven't asked yet (only asked for one-day stays).
    transit = models.BooleanField(null=True, default=None)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-entered', '-left']


class JournalPoint(models.Model):
    """Where you were during a trip, roughly (a mile or two), for your own
    travel journal. Only recorded while a trip is on, only seen by you."""

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='journal_points')
    trip = models.ForeignKey('trips.Trip', on_delete=models.CASCADE, related_name='journal_points')
    at = models.DateTimeField()
    day = models.DateField()
    latitude = models.DecimalField(max_digits=7, decimal_places=3)
    longitude = models.DecimalField(max_digits=8, decimal_places=3)
    place = models.CharField(max_length=120, blank=True)
    country = models.CharField(max_length=2, blank=True)

    class Meta:
        ordering = ['at']
        indexes = [models.Index(fields=['user', 'trip', 'day'])]
