from django.contrib import admin

from .models import Trip, TripBooking, TripIdea, TripIdeaComment, TripIdeaHeart

admin.site.register(Trip)
admin.site.register(TripIdea)
admin.site.register(TripIdeaHeart)
admin.site.register(TripBooking)
admin.site.register(TripIdeaComment)
