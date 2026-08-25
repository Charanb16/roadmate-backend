from django.urls import path
from .views import AdminAnalyticsView, AdminApproveProviderView, AdminRejectProviderView

urlpatterns = [
    path('analytics/', AdminAnalyticsView.as_view(), name='admin_analytics'),
    path('providers/<int:pk>/approve/', AdminApproveProviderView.as_view(), name='admin_approve_provider'),
    path('providers/<int:pk>/reject/', AdminRejectProviderView.as_view(), name='admin_reject_provider'),
]
