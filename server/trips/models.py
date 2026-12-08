from django.db import models
from django.contrib.auth.models import User

from circles.models import Circle


class Trip(models.Model):
    circle = models.ForeignKey(
        Circle,
        on_delete=models.CASCADE,
        related_name='trips'
    )

    title = models.CharField(max_length=255)

    description = models.TextField(blank=True)

    start_date = models.DateField()

    end_date = models.DateField(
        null=True,
        blank=True
    )

    destination_name = models.CharField(
        max_length=255,
        blank=True
    )

    latitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True
    )

    longitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True
    )

    created_by = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='created_trips'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-start_date', '-created_at']

    def __str__(self):
        return self.title

class TripIdea(models.Model):
    """A place or thing to try on a trip. Members heart the ones they like."""

    CATEGORY_CHOICES = [
        ('food', 'Food'),
        ('drink', 'Drinks'),
        ('sight', 'Sight'),
        ('activity', 'Activity'),
        ('stay', 'Stay'),
        ('other', 'Other'),
    ]

    trip = models.ForeignKey(
        Trip,
        on_delete=models.CASCADE,
        related_name='ideas'
    )

    title = models.CharField(max_length=255)

    category = models.CharField(
        max_length=20,
        choices=CATEGORY_CHOICES,
        default='other'
    )

    place_name = models.CharField(max_length=255, blank=True)

    note = models.TextField(blank=True)

    link = models.URLField(max_length=500, blank=True)

    # Place details, filled in from place search.
    address = models.CharField(max_length=255, blank=True)
    latitude = models.DecimalField(
        max_digits=9, decimal_places=6, null=True, blank=True
    )
    longitude = models.DecimalField(
        max_digits=9, decimal_places=6, null=True, blank=True
    )
    phone = models.CharField(max_length=50, blank=True)
    website = models.URLField(max_length=500, blank=True)

    # A chain with several locations: "near you" finds the closest one.
    any_location = models.BooleanField(default=False)

    # Tags: price 1-4 ($ to $$$$), needs booking, open late.
    price_level = models.PositiveSmallIntegerField(null=True, blank=True)
    needs_booking = models.BooleanField(default=False)
    open_late = models.BooleanField(default=False)

    # Itinerary: a day, an optional time, and its place in the day.
    scheduled_date = models.DateField(null=True, blank=True)
    scheduled_time = models.TimeField(null=True, blank=True)
    day_order = models.PositiveIntegerField(null=True, blank=True)

    # Checked off once it's been done.
    done_at = models.DateTimeField(null=True, blank=True)
    done_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='done_trip_ideas'
    )

    created_by = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='trip_ideas'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.title


class TripIdeaHeart(models.Model):
    idea = models.ForeignKey(
        TripIdea,
        on_delete=models.CASCADE,
        related_name='hearts'
    )

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='trip_idea_hearts'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['idea', 'user'],
                name='unique_heart_per_user'
            )
        ]


class TripIdeaComment(models.Model):
    idea = models.ForeignKey(
        TripIdea,
        on_delete=models.CASCADE,
        related_name='comments'
    )

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='trip_idea_comments'
    )

    text = models.TextField()

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']


class TripBooking(models.Model):
    """Something already booked for a trip: a flight, a stay, a table."""

    KIND_CHOICES = [
        ('flight', 'Flight'),
        ('lodging', 'Lodging'),
        ('car', 'Car'),
        ('event', 'Event'),
        ('other', 'Other'),
    ]

    trip = models.ForeignKey(
        Trip,
        on_delete=models.CASCADE,
        related_name='bookings'
    )

    kind = models.CharField(
        max_length=20,
        choices=KIND_CHOICES,
        default='other'
    )

    title = models.CharField(max_length=255)

    date = models.DateField(null=True, blank=True)

    # Last day, for things that span days (a hotel stay, a car rental).
    end_date = models.DateField(null=True, blank=True)

    time = models.TimeField(null=True, blank=True)

    confirmation = models.CharField(max_length=100, blank=True)

    note = models.TextField(blank=True)

    # Place in the itinerary day, once someone has reordered it.
    day_order = models.PositiveIntegerField(null=True, blank=True)

    created_by = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='trip_bookings'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['date', 'time', 'created_at']

    def __str__(self):
        return self.title
