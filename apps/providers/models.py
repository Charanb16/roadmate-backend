from django.db import models
from django.conf import settings

class ProviderProfile(models.Model):
    TYPE_CHOICES = (
        ('ITI_GRADUATE', 'ITI Certified Automobile Technician'),
        ('FIELD_TESTED', 'Field-Tested Recovery Specialist'),
    )
    STATUS_CHOICES = (
        ('AVAILABLE', 'Available'),
        ('BUSY', 'Busy'),
        ('OFFLINE', 'Offline'),
    )
    VERIFICATION_CHOICES = (
        ('PENDING', 'Pending'),
        ('APPROVED', 'Approved'),
        ('REJECTED', 'Rejected'),
    )

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='provider_profile')
    provider_type = models.CharField(max_length=40, choices=TYPE_CHOICES, default='ITI_GRADUATE')
    experience_years = models.PositiveIntegerField(default=5)
    rating = models.FloatField(default=4.9)
    reviews_count = models.PositiveIntegerField(default=140)
    completed_jobs = models.PositiveIntegerField(default=340)
    
    is_verified = models.BooleanField(default=True)
    verification_status = models.CharField(max_length=20, choices=VERIFICATION_CHOICES, default='APPROVED')
    availability_status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='AVAILABLE')
    
    service_vehicle = models.CharField(max_length=150, default='Mahindra Bolero Mobile Van (AP 31 TV 4410)')
    skills = models.TextField(default='Battery Jumpstart, OBD-II Diagnosis, Tyre Service, Fuel Delivery, Engine Diagnostics')
    coverage_radius_km = models.PositiveIntegerField(default=35)
    callout_fee = models.DecimalField(max_digits=10, decimal_places=2, default=450.00)
    
    latitude = models.FloatField(default=17.7215)
    longitude = models.FloatField(default=83.2985)

    def __str__(self):
        return f"{self.user.full_name or self.user.username} - {self.provider_type}"
