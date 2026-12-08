from django.contrib.auth.models import User
from django.db import models

from circles.models import Circle


class SomedayItem(models.Model):
    """Something a circle wants to do one day: a place, a meal, a goal."""

    CATEGORY_CHOICES = [
        ('place', 'Place'),
        ('food', 'Food'),
        ('drink', 'Drinks'),
        ('sight', 'Sight'),
        ('activity', 'Activity'),
        ('other', 'Other'),
    ]

    circle = models.ForeignKey(
        Circle, on_delete=models.CASCADE, related_name='someday_items'
    )
    title = models.CharField(max_length=255)
    category = models.CharField(
        max_length=20, choices=CATEGORY_CHOICES, default='other'
    )
    note = models.TextField(blank=True)
    link = models.URLField(max_length=500, blank=True)

    # Place details from place search (blank for "Learn to surf").
    place_name = models.CharField(max_length=255, blank=True)
    address = models.CharField(max_length=255, blank=True)
    latitude = models.DecimalField(
        max_digits=9, decimal_places=6, null=True, blank=True
    )
    longitude = models.DecimalField(
        max_digits=9, decimal_places=6, null=True, blank=True
    )
    photo_url = models.URLField(max_length=500, blank=True)

    # Hand-made order. Null until someone drags; then the order sticks.
    position = models.PositiveIntegerField(null=True, blank=True)

    done_at = models.DateTimeField(null=True, blank=True)
    done_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='done_someday_items'
    )
    memory = models.ForeignKey(
        'memories.Memory', on_delete=models.SET_NULL, null=True, blank=True,
        related_name='someday_items'
    )
    # Unused trip ideas move here after a trip ("Next time").
    from_trip = models.ForeignKey(
        'trips.Trip', on_delete=models.SET_NULL, null=True, blank=True,
        related_name='someday_items'
    )

    created_by = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name='someday_items'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.title


class SomedayHeart(models.Model):
    item = models.ForeignKey(
        SomedayItem, on_delete=models.CASCADE, related_name='hearts'
    )
    user = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name='someday_hearts'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['item', 'user'], name='unique_someday_heart'
            )
        ]


class SomedayComment(models.Model):
    item = models.ForeignKey(
        SomedayItem, on_delete=models.CASCADE, related_name='comments'
    )
    user = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name='someday_comments'
    )
    text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']
