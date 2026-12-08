from django.urls import path

from .views import FlightStatusView, ForwardingAddressView, InboundEmailView, PaidSwitchesView, PlanDayView

urlpatterns = [
    path('paid-features/', PaidSwitchesView.as_view()),
    path('plan-day/', PlanDayView.as_view()),
    path('forwarding-address/', ForwardingAddressView.as_view()),
    path('inbound-email/', InboundEmailView.as_view()),
    path('flight-status/', FlightStatusView.as_view()),
]
