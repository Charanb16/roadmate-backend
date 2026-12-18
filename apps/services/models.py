from django.db import models

class ServiceCategories(models.Model):
    name = models.CharField(max_length=120)
    category = models.CharField(max_length=60)
    base_price = models.DecimalField(max_digits=10, decimal_places=2, default=450.00)
    estimated_duration_mins = models.PositiveIntegerField(default=30)
    description = models.TextField(blank=True, null=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.name} (₹{self.base_price})"
