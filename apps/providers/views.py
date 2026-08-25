from rest_framework import viewsets, views, permissions, status
from rest_framework.response import Response
from .models import ProviderProfile
from .serializers import ProviderProfileSerializer

class ProviderViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = ProviderProfile.objects.all()
    serializer_class = ProviderProfileSerializer
    permission_classes = [permissions.AllowAny]

class ProviderAvailabilityView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def patch(self, request):
        status_val = request.data.get('status', 'AVAILABLE')
        profile = None
        if request.user.is_authenticated and hasattr(request.user, 'provider_profile'):
            profile = request.user.provider_profile
        else:
            profile = ProviderProfile.objects.first()

        if profile:
            profile.availability_status = status_val
            profile.save()
            return Response({'status': profile.availability_status})
        return Response({'status': status_val})
