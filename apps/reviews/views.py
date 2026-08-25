from rest_framework import viewsets, permissions, status
from rest_framework.response import Response
from .models import Review
from .serializers import ReviewSerializer
from apps.assistance.models import AssistanceRequest

class ReviewViewSet(viewsets.ModelViewSet):
    queryset = Review.objects.all().order_by('-created_at')
    serializer_class = ReviewSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        req_id = request.data.get('request_id') or request.data.get('request')
        rating = request.data.get('rating', 5)
        tags = request.data.get('tags', ['Fast Arrival', 'Professional'])
        comment = request.data.get('comment', '')

        if isinstance(tags, list):
            tags_str = ", ".join(tags)
        else:
            tags_str = str(tags)

        req_obj = None
        if req_id:
            try:
                req_obj = AssistanceRequest.objects.get(id=req_id)
            except AssistanceRequest.DoesNotExist:
                pass

        if not req_obj:
            req_obj = AssistanceRequest.objects.first()

        review_obj, created = Review.objects.update_or_create(
            request=req_obj,
            defaults={
                'rating': int(rating),
                'tags': tags_str,
                'comment': comment
            }
        )

        return Response(ReviewSerializer(review_obj).data, status=status.HTTP_201_CREATED)
