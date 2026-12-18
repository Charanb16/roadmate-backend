from django.db import models
from django.conf import settings
import random

class AssistanceRequest(models.Model):
    STATUS_CHOICES = (
        ('REQUESTED', 'Requested'),
        ('SEARCHING', 'Searching'),
        ('PROVIDER_FOUND', 'Provider Found'),
        ('ACCEPTED', 'Accepted'),
        ('TRAVELLING', 'Travelling'),
        ('ARRIVED', 'Arrived'),
        ('IN_SERVICE', 'In Service'),
        ('COMPLETED', 'Completed'),
        ('CANCELLED', 'Cancelled'),
    )

    request_number = models.CharField(max_length=40, unique=True, blank=True)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='assistance_requests', null=True, blank=True)
    user_name = models.CharField(max_length=150, blank=True, null=True)
    user_phone = models.CharField(max_length=30, blank=True, null=True)
    
    vehicle = models.ForeignKey('vehicles.Vehicle', on_delete=models.SET_NULL, null=True, blank=True)
    service = models.ForeignKey('services.ServiceCategories', on_delete=models.SET_NULL, null=True, blank=True)
    
    service_name = models.CharField(max_length=120, blank=True, null=True)
    category = models.CharField(max_length=60, default='General Breakdown')
    description = models.TextField()
    
    latitude = models.FloatField(default=17.6868)
    longitude = models.FloatField(default=83.2185)
    address = models.CharField(max_length=255, default='NH-16 Corridor, Visakhapatnam')
    
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='ACCEPTED')
    amount = models.DecimalField(max_digits=10, decimal_places=2, default=450.00)
    
    provider = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='provider_jobs')
    provider_name = models.CharField(max_length=150, blank=True, null=True)
    provider_phone = models.CharField(max_length=30, blank=True, null=True)
    provider_vehicle = models.CharField(max_length=150, blank=True, null=True)
    provider_rating = models.FloatField(default=4.9)
    
    cancel_reason = models.TextField(blank=True, null=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    accepted_at = models.DateTimeField(null=True, blank=True)
    arrived_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    cancelled_at = models.DateTimeField(null=True, blank=True)

    def save(self, *args, **kwargs):
        if not self.request_number:
            self.request_number = f"RM-2026-{random.randint(1000, 9999)}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.request_number} - {self.category} ({self.status})"
