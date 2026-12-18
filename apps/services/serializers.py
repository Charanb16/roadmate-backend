from rest_framework import serializers
from .models import ServiceCategories

class ServiceCategoriesSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceCategories
        fields = '__all__'
