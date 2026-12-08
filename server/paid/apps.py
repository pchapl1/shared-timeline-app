from django.apps import AppConfig


class PaidConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'paid'
    verbose_name = 'Paid extras (parked)'
