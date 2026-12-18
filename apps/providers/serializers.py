from rest_framework import serializers
from .models import ProviderProfile

class ProviderProfileSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source='user.full_name', read_only=True)
    phone = serializers.CharField(source='user.phone', read_only=True)
    avatar = serializers.CharField(source='user.avatar_url', read_only=True)
    provider_type_display = serializers.CharField(source='get_provider_type_display', read_only=True)
    skills = serializers.SerializerMethodField()
    distance_km = serializers.SerializerMethodField()
    eta_mins = serializers.SerializerMethodField()

    class Meta:
        model = ProviderProfile
        fields = '__all__'

    def get_skills(self, obj):
        return [s.strip() for s in obj.skills.split(',') if s.strip()]

    def get_distance_km(self, obj):
        return 4.2

    def get_eta_mins(self, obj):
        return 14
