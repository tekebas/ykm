from rest_framework.throttling import SimpleRateThrottle

from .permissions import client_ip


class ClientIPThrottle(SimpleRateThrottle):
    """Tüm istekler aynı Next.js sunucusundan geldiği için gerçek istemci IP'sine göre sınırla."""

    def get_cache_key(self, request, view):
        return self.cache_format % {"scope": self.scope, "ident": client_ip(request) or "anon"}


class QuoteCreateThrottle(ClientIPThrottle):
    scope = "quote_create"


class QuoteUploadThrottle(ClientIPThrottle):
    scope = "quote_upload"


class PreQuoteThrottle(ClientIPThrottle):
    scope = "prequote"
