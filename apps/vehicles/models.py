from django.db import models
from django.conf import settings

class Vehicle(models.Model):
    VEHICLE_TYPE_CHOICES = (
        ('hatchback', 'Hatchback'),
        ('sedan', 'Sedan'),
        ('suv', 'SUV / Crossover'),
        ('motorcycle', 'Motorcycle / Scooter'),
        ('ev', 'Electric Vehicle (EV)'),
        ('commercial', 'Commercial Van / Pickup'),
    )
    FUEL_TYPE_CHOICES = (
        ('PETROL', 'Petrol'),
        ('DIESEL', 'Diesel'),
        ('CNG', 'CNG / Hybrid'),
        ('ELECTRIC', 'Electric'),
        ('HYBRID', 'Strong Hybrid'),
    )

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='vehicles', null=True, blank=True)
    make = models.CharField(max_length=60)
    model = models.CharField(max_length=60)
    year = models.PositiveIntegerField(default=2023)
    registration_number = models.CharField(max_length=30)
    vehicle_type = models.CharField(max_length=30, choices=VEHICLE_TYPE_CHOICES, default='hatchback')
    fuel_type = models.CharField(max_length=30, choices=FUEL_TYPE_CHOICES, default='PETROL')
    color = models.CharField(max_length=40, blank=True, null=True)
    is_primary = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        self.registration_number = self.registration_number.upper().strip()
        if self.is_primary and self.user:
            Vehicle.objects.filter(user=self.user).exclude(id=self.id).update(is_primary=False)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.make} {self.model} ({self.registration_number})"
