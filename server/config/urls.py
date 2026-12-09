from django.contrib import admin
from django.http import JsonResponse
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from sharing.views import public_page
from circles.join_page import join_page
from rest_framework_simplejwt.views import TokenRefreshView
from accounts.login import LoginView

urlpatterns = [
    path('health/', lambda request: JsonResponse({'ok': True}), name='health'),

    path('admin/', admin.site.urls),

    path('api/auth/token/', LoginView.as_view(), name='token_obtain_pair'), #login
    path('api/auth/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'), # refresh jwt token

    path('api/auth/', include('accounts.urls')), 

    path('api/', include('circles.urls')),
    path('api/', include('memories.urls')),
    path('api/', include('activities.urls')),
    path('api/', include('notifications.urls')),
    path('api/', include('trips.urls')),
    path('api/', include('travel.urls')),
    path('api/', include('weather.urls')),
    path('api/', include('goals.urls')),
    path('api/', include('accounts.me_urls')),
    path('api/', include('sharing.urls')),
    path('api/', include('paid.urls')),
    path('j/<str:code>/', join_page, name='join-page'),
    path('s/<str:token>/', public_page, name='share-page'),
]

urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)