from django.urls import path

from .me import ExportView, MeView, YearView

urlpatterns = [
    path('me/', MeView.as_view(), name='me'),
    path('me/year/', YearView.as_view(), name='me-year'),
    path('me/export/', ExportView.as_view(), name='me-export'),
]
