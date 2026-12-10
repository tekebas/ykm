import re
import uuid

from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.db.models import F
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from . import legal, services
from .legal import LegalTextChanged
from .models import Attachment, QuoteRequest
from .permissions import IsFrontendService, client_ip
from .serializers import (
    MAX_FILE_BYTES,
    AttachmentOutSerializer,
    CompleteSerializer,
    PresignSerializer,
    QuoteRequestCreatedSerializer,
    QuoteRequestCreateSerializer,
)
from .storage import StorageNotConfigured, head, presigned_post
from .throttles import QuoteCreateThrottle, QuoteUploadThrottle

IDEMPOTENCY_RE = re.compile(r"^[A-Za-z0-9_-]{16,64}$")


class QuoteRequestCreateView(APIView):
    permission_classes = [IsFrontendService]
    throttle_classes = [QuoteCreateThrottle]

    def post(self, request):
        key = request.headers.get("Idempotency-Key", "")
        if not IDEMPOTENCY_RE.match(key):
            raise ValidationError({"detail": "Idempotency-Key başlığı zorunlu (16-64 karakter)."})
        ser = QuoteRequestCreateSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        try:
            qr, raw_token, created = services.create_quote_request(
                data=ser.validated_data,
                idempotency_key=key,
                client_ip=client_ip(request),
                user_agent=request.headers.get("X-Client-UA", ""),
            )
        except DjangoValidationError as e:
            return Response({"detail": e.messages}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        except LegalTextChanged as e:
            # Kullanıcı eski bir metni onayladı: güncel sürümleri dön, istemci yeniden onay ister.
            return Response(
                {
                    "code": "legal_text_changed",
                    "kind": str(e.kind),
                    "detail": "Aydınlatma veya onay metni güncellendi. Lütfen güncel metni okuyup yeniden onaylayın.",
                    "legal": legal.current_versions(),
                },
                status=status.HTTP_409_CONFLICT,
            )
        out = QuoteRequestCreatedSerializer({"public_ref": qr.public_ref, "upload_token": raw_token}).data
        return Response(out, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


class _UploadBase(APIView):
    permission_classes = [IsFrontendService]
    throttle_classes = [QuoteUploadThrottle]

    def _get_request_and_token(self, ref: str, raw_token: str):
        qr = get_object_or_404(QuoteRequest, public_ref=ref)
        tok = services.get_valid_upload_token(qr, raw_token)
        if tok is None:
            raise ValidationError({"detail": "Yükleme süresi dolmuş veya geçersiz."})
        return qr, tok


class AttachmentPresignView(_UploadBase):
    def post(self, request, ref):
        ser = PresignSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        qr, tok = self._get_request_and_token(ref, ser.validated_data["upload_token"])
        key = f"quote-requests/{qr.pk}/{uuid.uuid4().hex}"  # kullanıcı dosya adı yolda kullanılmaz
        try:
            post = presigned_post(key, ser.validated_data["content_type"], MAX_FILE_BYTES)
        except StorageNotConfigured as e:
            return Response({"detail": str(e)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        with transaction.atomic():
            updated = (
                type(tok)
                .objects.filter(pk=tok.pk, remaining_files__gt=0)
                .update(remaining_files=F("remaining_files") - 1)
            )
            if not updated:
                raise ValidationError({"detail": "Dosya sınırına ulaşıldı."})
            att = Attachment.objects.create(
                request=qr,
                kind=ser.validated_data["kind"],
                storage_key=key,
                original_name=ser.validated_data["file_name"][:200],
                declared_mime=ser.validated_data["content_type"],
            )
        return Response({"attachment_id": str(att.pk), "upload": post}, status=status.HTTP_201_CREATED)


class AttachmentCompleteView(_UploadBase):
    def post(self, request, ref, attachment_id):
        ser = CompleteSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        qr, _ = self._get_request_and_token(ref, ser.validated_data["upload_token"])
        att = get_object_or_404(Attachment, pk=attachment_id, request=qr, uploaded_at__isnull=True)
        try:
            meta = head(att.storage_key)
        except StorageNotConfigured as e:
            return Response({"detail": str(e)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        except Exception:
            raise ValidationError({"detail": "Dosya depoda bulunamadı."}) from None
        size = meta.get("ContentLength") or 0
        if size > MAX_FILE_BYTES or meta.get("ContentType", "") != att.declared_mime:
            raise ValidationError({"detail": "Dosya beklenen türde veya boyutta değil."})
        att.size = size
        att.uploaded_at = timezone.now()
        att.save(update_fields=["size", "uploaded_at"])

        from .tasks import scan_attachment

        transaction.on_commit(lambda: scan_attachment(str(att.pk)))
        return Response(AttachmentOutSerializer(att).data)


class LegalCurrentView(APIView):
    """Herkese açık: yayındaki aydınlatma/onay metni sürümleri ve parmak izleri (sihirbaz bunları gönderir)."""

    authentication_classes = []
    permission_classes = []

    def get(self, request):
        resp = Response(legal.current_versions())
        resp["Cache-Control"] = "public, max-age=60"
        return resp
