from rest_framework import serializers
from .models import AssistanceRequest
from apps.vehicles.serializers import VehicleSerializer

class AssistanceRequestSerializer(serializers.ModelSerializer):
    vehicle_details = VehicleSerializer(source='vehicle', read_only=True)
    has_review = serializers.SerializerMethodField()
    rating = serializers.SerializerMethodField()
    review_tags = serializers.SerializerMethodField()
    review_comment = serializers.SerializerMethodField()

    class Meta:
        model = AssistanceRequest
        fields = '__all__'

    def get_has_review(self, obj):
        return hasattr(obj, 'review') and obj.review is not None

    def get_rating(self, obj):
        if hasattr(obj, 'review') and obj.review:
            return obj.review.rating
        return None

    def get_review_tags(self, obj):
        if hasattr(obj, 'review') and obj.review:
            return [t.strip() for t in obj.review.tags.split(',') if t.strip()]
        return []

    def get_review_comment(self, obj):
        if hasattr(obj, 'review') and obj.review:
            return obj.review.comment
        return ''
