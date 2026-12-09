import hmac

from django.conf import settings
from rest_framework.permissions import BasePermission


class IsFrontendService(BasePermission):
    """Yalnız Next.js Route Handler (sunucu) çağırabilir: `Authorization: Service <token>`."""

    message = "Geçersiz servis anahtarı."

    def has_permission(self, request, view):
        header = request.headers.get("Authorization", "")
        scheme, _, token = header.partition(" ")
        expected = settings.LEADS_SERVICE_TOKEN
        return bool(expected) and scheme == "Service" and hmac.compare_digest(token.encode(), expected.encode())


def client_ip(request) -> str:
    """Next.js, Turnstile doğrulaması sonrası gerçek istemci IP'sini X-Client-IP ile iletir.
    Bu başlık yalnız servis anahtarıyla gelen isteklerde güvenilirdir."""
    return request.headers.get("X-Client-IP", "")[:45] or request.META.get("REMOTE_ADDR", "")
