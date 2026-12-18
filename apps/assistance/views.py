from rest_framework import viewsets, views, permissions, status
from rest_framework.response import Response
from rest_framework.decorators import action
from django.utils import timezone
from django.contrib.auth import get_user_model
from .models import AssistanceRequest
from .serializers import AssistanceRequestSerializer
from apps.services.models import ServiceCategories
from apps.vehicles.models import Vehicle

User = get_user_model()

class AssistanceRequestViewSet(viewsets.ModelViewSet):
    queryset = AssistanceRequest.objects.all().order_by('-created_at')
    serializer_class = AssistanceRequestSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        data = request.data.copy()
        
        # Resolve vehicle
        vehicle_id = data.get('vehicle')
        vehicle_obj = None
        if vehicle_id:
            try:
                vehicle_obj = Vehicle.objects.get(id=vehicle_id)
            except Vehicle.DoesNotExist:
                pass

        # Resolve service
        service_id = data.get('service')
        service_obj = None
        if service_id:
            try:
                service_obj = ServiceCategories.objects.get(id=service_id)
            except ServiceCategories.DoesNotExist:
                pass

        # Resolve user
        user = request.user if request.user.is_authenticated else User.objects.filter(role='COMMUTER').first()
        provider = User.objects.filter(role='PROVIDER').first()

        new_req = AssistanceRequest.objects.create(
            user=user,
            user_name=user.full_name if user else 'Charan Reddy',
            user_phone=user.phone if user else '+91 98480 22338',
            vehicle=vehicle_obj,
            service=service_obj,
            service_name=service_obj.name if service_obj else 'Roadside Breakdown',
            category=service_obj.category if service_obj else 'General',
            description=data.get('description', 'Roadside assistance requested.'),
            latitude=float(data.get('latitude', 17.6868)),
            longitude=float(data.get('longitude', 83.2185)),
            address=data.get('address', 'NH-16 Corridor, Visakhapatnam'),
            status='ACCEPTED',
            amount=service_obj.base_price if service_obj else 450.00,
            provider=provider,
            provider_name=provider.full_name if provider else 'Rajesh Kumar',
            provider_phone=provider.phone if provider else '+91 98765 43210',
            provider_vehicle='Mahindra Bolero Mobile Van (AP 31 TV 4410)',
            provider_rating=4.9,
            accepted_at=timezone.now()
        )

        return Response(AssistanceRequestSerializer(new_req).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def cancel(self, request, pk=None):
        req_obj = self.get_object()
        req_obj.status = 'CANCELLED'
        req_obj.cancel_reason = request.data.get('reason', 'Cancelled by user')
        req_obj.cancelled_at = timezone.now()
        req_obj.save()
        return Response(AssistanceRequestSerializer(req_obj).data)

    @action(detail=True, methods=['post'])
    def complete(self, request, pk=None):
        req_obj = self.get_object()
        req_obj.status = 'COMPLETED'
        req_obj.completed_at = timezone.now()
        if 'amount' in request.data:
            req_obj.amount = request.data['amount']
        req_obj.save()
        return Response(AssistanceRequestSerializer(req_obj).data)
