
import time

from rest_framework.decorators import api_view
from rest_framework.response import Response

from .serializers import ProbeSerializer
from .services import get_servers, probe_domain


@api_view(['GET'])
def server_list(request):
    servers = get_servers()
    return Response(servers)


@api_view(['GET'])
def ping(request):

    # Simulate delay
    delay = request.query_params.get('delay')

    if delay:
        try:
            delay = int(delay)
            delay = max(0, min(delay, 5000))
            time.sleep(delay / 1000)
        except ValueError:
            return Response(
                {"error": "Invalid delay"},
                status=400
            )

    # Simulate server error
    error = request.query_params.get('error')

    if error == 'true':
        response = Response(
            {"error": "Simulated server error"},
            status=503
        )
        response["Cache-Control"] = "no-store"
        return response

    response = Response({"ok": True})
    response["Cache-Control"] = "no-store"

    return response


@api_view(['POST'])
def probe(request):

    serializer = ProbeSerializer(data=request.data)

    if not serializer.is_valid():
        return Response(
            serializer.errors,
            status=400
        )

    url = serializer.validated_data['url']

    result = probe_domain(url)

    return Response(result)
