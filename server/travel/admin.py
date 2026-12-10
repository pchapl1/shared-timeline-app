from django.contrib import admin

from .models import Passport, Residence, Stay

admin.site.register(Passport)
admin.site.register(Residence)
admin.site.register(Stay)
