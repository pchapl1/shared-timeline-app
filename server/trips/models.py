from django.db import models
from django.contrib.auth.models import User

from circles.models import Circle


class Trip(models.Model):
    """A plan: a trip, or a gathering like Friendsgiving."""

    KIND_CHOICES = [
        ('trip', 'Trip'),
        ('gathering', 'Gathering'),
        ('housesit', 'House-sit'),
    ]

    kind = models.CharField(max_length=20, choices=KIND_CHOICES, default='trip')

    # House-sits: arrival and departure times (blank = "time to be agreed"),
    # the pet parent, the listing link, and where the application stands.
    SIT_STATUS_CHOICES = [
        ('applied', 'Applied'),
        ('confirmed', 'Confirmed'),
        ('declined', 'Declined'),
    ]
    arrival_time = models.TimeField(null=True, blank=True)
    departure_time = models.TimeField(null=True, blank=True)
    pet_parent_name = models.CharField(max_length=120, blank=True)
    sit_link = models.URLField(max_length=500, blank=True)
    sit_status = models.CharField(max_length=10, choices=SIT_STATUS_CHOICES, blank=True)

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

    # Gatherings: when it starts, and the street address.
    start_time = models.TimeField(null=True, blank=True)
    address = models.CharField(max_length=255, blank=True)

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
        ('hike', 'Hike'),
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

    # Hikes: trail numbers (stored metric; the app shows miles and feet
    # where people use them), difficulty and whether dogs can come.
    DIFFICULTY_CHOICES = [('easy', 'Easy'), ('moderate', 'Moderate'), ('hard', 'Hard')]
    distance_km = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    elevation_m = models.PositiveIntegerField(null=True, blank=True)
    duration_min = models.PositiveIntegerField(null=True, blank=True)
    difficulty = models.CharField(max_length=10, choices=DIFFICULTY_CHOICES, blank=True)
    dogs_ok = models.BooleanField(null=True, blank=True)
    # After a hike: who came along (pets on a sit) and the memory it became.
    pets_along = models.ManyToManyField('TripPet', blank=True, related_name='hikes')
    memory = models.ForeignKey(
        'memories.Memory', on_delete=models.SET_NULL, null=True, blank=True, related_name='trip_ideas'
    )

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


class TripAttendee(models.Model):
    """Someone invited to a gathering, and their RSVP.

    Members come from the circle. Guests aren't in the circle and can see
    only this gathering, not the circle's memories.
    """

    ROLE_CHOICES = [('member', 'Member'), ('guest', 'Guest')]
    RSVP_CHOICES = [('going', 'Going'), ('maybe', 'Maybe'), ('cant', "Can't")]

    trip = models.ForeignKey(Trip, on_delete=models.CASCADE, related_name='attendees')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='trip_attendance')
    role = models.CharField(max_length=10, choices=ROLE_CHOICES, default='member')
    rsvp = models.CharField(max_length=10, choices=RSVP_CHOICES, blank=True)
    invited_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='trip_invites_sent'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']
        constraints = [
            models.UniqueConstraint(fields=['trip', 'user'], name='unique_attendee')
        ]


class TripBringSlot(models.Model):
    """A potluck category, e.g. Sides, with how many are needed."""

    trip = models.ForeignKey(Trip, on_delete=models.CASCADE, related_name='bring_slots')
    name = models.CharField(max_length=60)
    needed = models.PositiveSmallIntegerField(default=1)
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ['order', 'id']


class TripBringItem(models.Model):
    """What someone is bringing, in a category."""

    slot = models.ForeignKey(TripBringSlot, on_delete=models.CASCADE, related_name='items')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='trip_bring_items')
    text = models.CharField(max_length=120)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']


class TripPoll(models.Model):
    """A quick poll on a trip or gathering: 2 to 6 options, one vote each."""

    trip = models.ForeignKey(Trip, on_delete=models.CASCADE, related_name='polls')
    question = models.CharField(max_length=200)
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='trip_polls')
    closed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']


class TripPollOption(models.Model):
    poll = models.ForeignKey(TripPoll, on_delete=models.CASCADE, related_name='options')
    text = models.CharField(max_length=100)
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ['order', 'id']


class TripPollVote(models.Model):
    poll = models.ForeignKey(TripPoll, on_delete=models.CASCADE, related_name='votes')
    option = models.ForeignKey(TripPollOption, on_delete=models.CASCADE, related_name='votes')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='trip_poll_votes')

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['poll', 'user'], name='one_vote_per_poll')
        ]


class TripPet(models.Model):
    """A pet looked after on a house-sit."""

    SPECIES_CHOICES = [
        ('dog', 'Dog'),
        ('cat', 'Cat'),
        ('other', 'Other'),
    ]

    trip = models.ForeignKey(Trip, on_delete=models.CASCADE, related_name='pets')
    name = models.CharField(max_length=80)
    species = models.CharField(max_length=10, choices=SPECIES_CHOICES, default='other')
    # "Pointer · 8 years old", as the listing says it.
    details = models.CharField(max_length=120, blank=True)
    photo = models.ImageField(upload_to='trips/pets/', null=True, blank=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', 'id']

    def __str__(self):
        return self.name


class TripPhoto(models.Model):
    """A planning photo on a plan: listing photos and screenshots of a sit.
    Photos taken during it are memories, as on any trip."""

    trip = models.ForeignKey(Trip, on_delete=models.CASCADE, related_name='photos')
    image = models.ImageField(upload_to='trips/photos/')
    uploaded_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='trip_photos')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at', 'id']


class TripNote(models.Model):
    """A short signed note on a plan. Anyone on it can add, edit or delete."""

    trip = models.ForeignKey(Trip, on_delete=models.CASCADE, related_name='notes')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='trip_notes')
    text = models.TextField()
    edited_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True, related_name='edited_trip_notes'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['created_at', 'id']
