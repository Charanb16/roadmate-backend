from django.db import models
from django.conf import settings

class Review(models.Model):
    request = models.OneToOneField('assistance.AssistanceRequest', on_delete=models.CASCADE, related_name='review')
    rating = models.PositiveIntegerField(default=5)
    tags = models.CharField(max_length=255, default='Fast Arrival, Professional')
    comment = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Review for {self.request.request_number} ({self.rating}★)"
