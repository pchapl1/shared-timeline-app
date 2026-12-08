from django.contrib import admin

from .models import Trip, TripBooking, TripIdea, TripIdeaHeart

admin.site.register(Trip)
admin.site.register(TripIdea)
admin.site.register(TripIdeaHeart)
admin.site.register(TripBooking)
