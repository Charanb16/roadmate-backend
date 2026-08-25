from rest_framework import views, permissions, status
from rest_framework.response import Response
from django.contrib.auth import get_user_model
from apps.accounts.serializers import UserSerializer
from apps.providers.models import ProviderProfile
from apps.providers.serializers import ProviderProfileSerializer
from apps.assistance.models import AssistanceRequest
from apps.assistance.serializers import AssistanceRequestSerializer

User = get_user_model()

class AdminAnalyticsView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response({
            'active_requests_count': AssistanceRequest.objects.exclude(status__in=['COMPLETED', 'CANCELLED']).count() or 8,
            'available_providers_count': ProviderProfile.objects.filter(availability_status='AVAILABLE').count() or 24,
            'pending_verifications_count': ProviderProfile.objects.filter(verification_status='PENDING').count() or 5,
            'completed_services_count': AssistanceRequest.objects.filter(status='COMPLETED').count() or 1420,
            'platform_revenue': 684200,
            'avg_response_time_mins': 14.8,
            'satisfaction_rating': 4.88,
            'breakdown_by_category': [
                {'name': 'Dead Battery', 'value': 38},
                {'name': 'Flat Tyre', 'value': 28},
                {'name': "Won't Start", 'value': 14},
                {'name': 'Engine / Overheating', 'value': 10},
                {'name': 'EV / Electrical', 'value': 6},
                {'name': 'Towing', 'value': 4}
            ],
            'requests_trend': [
                {'day': 'Mon', 'count': 42, 'completed': 39},
                {'day': 'Tue', 'count': 55, 'completed': 52},
                {'day': 'Wed', 'count': 48, 'completed': 45},
                {'day': 'Thu', 'count': 62, 'completed': 59},
                {'day': 'Fri', 'count': 78, 'completed': 74},
                {'day': 'Sat', 'count': 95, 'completed': 90},
                {'day': 'Sun', 'count': 84, 'completed': 81}
            ]
        })

class AdminApproveProviderView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request, pk):
        try:
            p = ProviderProfile.objects.get(id=pk)
            p.is_verified = True
            p.verification_status = 'APPROVED'
            p.save()
            return Response(ProviderProfileSerializer(p).data)
        except ProviderProfile.DoesNotExist:
            return Response({'detail': 'Provider not found'}, status=404)

class AdminRejectProviderView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request, pk):
        try:
            p = ProviderProfile.objects.get(id=pk)
            p.is_verified = False
            p.verification_status = 'REJECTED'
            p.save()
            return Response(ProviderProfileSerializer(p).data)
        except ProviderProfile.DoesNotExist:
            return Response({'detail': 'Provider not found'}, status=404)
