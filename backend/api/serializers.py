
from rest_framework import serializers

from .services import validate_public_domain


class ProbeSerializer(serializers.Serializer):

    url = serializers.CharField(
        max_length=2048,
        required=True
    )

    def validate_url(self, value):
        value = value.strip()

        # Allow users to enter google.com without https://
        if "://" not in value:
            value = "https://" + value

        try:
            validate_public_domain(value)

        except ValueError as error:
            raise serializers.ValidationError(str(error))

        return value
