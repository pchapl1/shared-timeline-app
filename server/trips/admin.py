from django.contrib import admin

from .models import (
    Trip,
    TripAttendee,
    TripBooking,
    TripBringItem,
    TripBringSlot,
    TripIdea,
    TripIdeaComment,
    TripIdeaHeart,
    TripPoll,
)

for model in [
    Trip,
    TripIdea,
    TripIdeaHeart,
    TripIdeaComment,
    TripBooking,
    TripAttendee,
    TripBringSlot,
    TripBringItem,
    TripPoll,
]:
    admin.site.register(model)
