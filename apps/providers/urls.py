from django.urls import path
from rest_framework.routers import DefaultRouter
from .views import ProviderViewSet, ProviderAvailabilityView

router = DefaultRouter()
router.register(r'', ProviderViewSet, basename='provider')

urlpatterns = [
    path('availability/', ProviderAvailabilityView.as_view(), name='provider_availability'),
] + router.urls
