from django.db import models


class RequestType(models.TextChoices):
    KAT_KARSILIGI = "kat_karsiligi", "Kat karşılığı"
    ANAHTAR_TESLIM = "anahtar_teslim", "Anahtar teslim / müteahhitlik"
    RISKLI_YAPI = "riskli_yapi_tespiti", "Riskli yapı tespiti"
    DANISMANLIK = "kira_destek_danismanlik", "Kira / devlet desteği danışmanlığı"
    EMIN_DEGIL = "emin_degilim", "Emin değilim"


class BuildingType(models.TextChoices):
    APARTMAN = "apartman", "Apartman"
    MUSTAKIL = "mustakil", "Müstakil"
    SITE = "site", "Site / çok bloklu"
    TICARI = "ticari", "Ticari / karma"
    ARSA = "arsa", "Boş arsa"


class ConstructionYear(models.TextChoices):
    BEFORE_2000 = "before_2000", "2000 öncesi"
    Y2000_2007 = "2000_2007", "2000–2007"
    AFTER_2007 = "after_2007", "2007 sonrası"
    UNKNOWN = "unknown", "Bilmiyorum"


class RiskReportStatus(models.TextChoices):
    VAR = "var", "Var"
    BASVURULDU = "basvuruldu", "Başvuruldu"
    YOK = "yok", "Yok"
    UNKNOWN = "unknown", "Bilmiyorum"


class OccupancyPermit(models.TextChoices):
    ISKANLI = "iskanli", "İskanlı"
    ISKANSIZ = "iskansiz", "İskansız"
    UNKNOWN = "unknown", "Bilmiyorum"


class ApplicantRole(models.TextChoices):
    MALIK = "malik", "Malik"
    YONETICI = "yonetici", "Yönetici / temsilci"
    KIRACI = "kiraci", "Kiracı"
    DIGER = "diger", "Diğer"


class AgreementLevel(models.TextChoices):
    NONE = "none", "Görüşme yok"
    LESS_HALF = "less_half", "Yarıdan az"
    MORE_HALF = "more_half", "Yarıdan fazla (salt çoğunluk)"
    ALL = "all", "Tamamı"
    UNKNOWN = "unknown", "Bilmiyorum"


class Channel(models.TextChoices):
    PHONE = "phone", "Telefon"
    WHATSAPP = "whatsapp", "WhatsApp"
    EMAIL = "email", "E-posta"


class TimeSlot(models.TextChoices):
    MORNING = "morning", "Sabah"
    NOON = "noon", "Öğle"
    EVENING = "evening", "Akşam"


class Status(models.TextChoices):
    NEW = "new", "Yeni"
    CONTACTED = "contacted", "İletişime geçildi"
    QUALIFIED = "qualified", "Uygun"
    SITE_VISIT = "site_visit", "Saha ziyareti"
    PROPOSAL = "proposal", "Teklif sunuldu"
    WON = "won", "Kazanıldı"
    LOST = "lost", "Kaybedildi"
    DISQUALIFIED = "disqualified", "Uygun değil"
    SPAM = "spam", "Spam"
    DUPLICATE = "duplicate", "Mükerrer"


class AttachmentKind(models.TextChoices):
    TAPU = "tapu", "Tapu"
    RISK_REPORT = "risk_report", "Riskli yapı raporu"
    PERMIT = "permit", "Ruhsat / proje"
    PHOTO = "photo", "Fotoğraf"
    OTHER = "other", "Diğer"


class ScanStatus(models.TextChoices):
    PENDING = "pending", "Bekliyor"
    CLEAN = "clean", "Temiz"
    INFECTED = "infected", "Zararlı"
    REJECTED = "rejected", "Reddedildi"


class LegalTextKind(models.TextChoices):
    AYDINLATMA = "aydinlatma", "Aydınlatma metni"
    ACIK_RIZA_PAZARLAMA = "acik_riza_pazarlama", "Ticari ileti açık rızası"


class ActivityType(models.TextChoices):
    CALL = "call", "Arama"
    NOTE = "note", "Not"
    SITE_VISIT = "site_visit", "Saha ziyareti"
    DOWNLOAD = "download", "Belge indirildi"
    PREQUOTE = "prequote", "Ön teklif"


class PreQuoteStatus(models.TextChoices):
    DRAFT = "draft", "Taslak"
    SENT = "sent", "Gönderildi"
    VIEWED = "viewed", "Müşteri açtı"
    ACCEPTED = "accepted", "Müşteri olumlu"
    REJECTED = "rejected", "Müşteri olumsuz"
    EXPIRED = "expired", "Süresi doldu"
    WITHDRAWN = "withdrawn", "Geri çekildi"


class SendChannel(models.TextChoices):
    EMAIL = "email", "E-posta (PDF ekli)"
    WHATSAPP = "whatsapp", "WhatsApp (link)"
    PHONE = "phone", "Telefon / SMS (link)"
    IN_PERSON = "in_person", "Elden / yüz yüze"
