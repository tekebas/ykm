"""Başvuru sahibine giden onay e-postasının metinleri (Türkçe, İngilizce, Arapça).

Dil, formun gönderildiği sayfadan gelir (`QuoteRequest.language`). Ekibe giden ileti her zaman Türkçedir.
Terimler sitenin arayüz sözlükleriyle aynıdır (frontend/src/i18n/messages/{en,ar}.ts);
"tagline" üst menüde logonun altındaki satırdır (frontend/src/lib/brands.ts LOGO_TAGLINE).
"""

TEXTS = {
    "tr": {
        "subject": "Ön analiz talebiniz alındı",
        "preheader": "Talep numaranız {ref}. Uzmanımız en kısa sürede sizi arayacak.",
        "tagline": "YKM Yapı, Kanca İnşaat kuruluşudur",
        "ref_label": "TALEP NO",
        "eyebrow": "ÜCRETSİZ ÖN ANALİZ",
        "heading": "Sayın {name}, talebiniz bize ulaştı.",
        "intro": "Binanız için ücretsiz ön analiz talebiniz kaydedildi. Uzmanımız bilgilerinizi inceleyip en kısa "
        "sürede sizi arayacak. Bilgilerinizin özetini kayıtlarınız için aşağıda bulabilirsiniz.",
        "correction": "Bilgilerde düzeltmek istediğiniz bir şey varsa bu e-postayı yanıtlamanız veya bizi aramanız "
        "yeterli.",
        "call": "BİZİ ARAYIN",
        "why": "Bu e-posta, sitemizdeki ön analiz formunu doldurduğunuz için gönderildi. Formu siz doldurmadıysanız "
        "bu e-postayı dikkate almayın.",
        "privacy_before": "Kişisel verileriniz ",
        "privacy": "KVKK Aydınlatma Metni",
        "privacy_after": " kapsamında işlenir.",
    },
    "en": {
        "subject": "We have received your preliminary assessment request",
        "preheader": "Your request number is {ref}. Our specialist will call you as soon as possible.",
        "tagline": "YKM Yapı is an organisation of Kanca İnşaat",
        "ref_label": "REQUEST NO",
        "eyebrow": "FREE PRELIMINARY ASSESSMENT",
        "heading": "Dear {name}, we have received your request.",
        "intro": "Your request for a free preliminary assessment of your building has been registered. Our specialist "
        "will review your details and call you as soon as possible. A summary of your details is below for your "
        "records.",
        "correction": "If you would like to correct any of these details, simply reply to this email or call us.",
        "call": "CALL US",
        "why": "You are receiving this email because the preliminary assessment form on our website was filled in with "
        "this address. If you did not fill in the form, please ignore this email.",
        "privacy_before": "Your personal data is processed under the ",
        "privacy": "KVKK Privacy Notice",
        "privacy_after": ".",
    },
    "ar": {
        "subject": "تم استلام طلب التحليل الأولي",
        "preheader": "رقم طلبك {ref}. سيتصل بك خبيرنا في أقرب وقت ممكن.",
        "tagline": "YKM Yapı إحدى مؤسسات Kanca İnşaat",
        "ref_label": "رقم الطلب",
        "eyebrow": "تحليل أولي مجاني",
        "heading": "مرحبًا {name}، لقد استلمنا طلبك.",
        "intro": "تم تسجيل طلبك للحصول على تحليل أولي مجاني لمبناك. سيراجع خبيرنا معلوماتك ويتصل بك في أقرب وقت ممكن. "
        "تجد أدناه ملخصًا لمعلوماتك للاحتفاظ به.",
        "correction": "إذا أردت تصحيح أي من هذه المعلومات، فيكفي الرد على هذه الرسالة أو الاتصال بنا.",
        "call": "اتصل بنا",
        "why": "وصلتك هذه الرسالة لأن نموذج التحليل الأولي في موقعنا مُلئ بهذا العنوان. إذا لم تملأ النموذج بنفسك، "
        "فيرجى تجاهل هذه الرسالة.",
        "privacy_before": "تُعالَج بياناتك الشخصية بموجب ",
        "privacy": "نص الإفصاح وفق KVKK",
        "privacy_after": ".",
    },
}

# Özet tablosu: Türkçe etiket → çeviri. Burada olmayan satır (panelden girilen yapı/malik bilgisi) ve "Yapı ve
# malikler" bölümü çeviri iletisine konmaz.
LABELS = {
    "en": {
        "Binanın konumu": "Building location",
        "İletişim": "Contact",
        "Talep": "Request",
        "İlçe": "District",
        "Mahalle": "Neighbourhood",
        "Ada / parsel": "Block / parcel",
        "Adres": "Address",
        "Ad soyad": "Full name",
        "Telefon": "Phone",
        "E-posta": "Email",
        "Tercih edilen kanal": "Preferred channel",
        "Uygun zaman": "Convenient time",
        "Talep türü": "Request type",
        "Ek talepler": "Additional requests",
    },
    "ar": {
        "Binanın konumu": "موقع المبنى",
        "İletişim": "معلومات الاتصال",
        "Talep": "الطلب",
        "İlçe": "المنطقة",
        "Mahalle": "الحي",
        "Ada / parsel": "البلوك / القطعة",
        "Adres": "العنوان",
        "Ad soyad": "الاسم الكامل",
        "Telefon": "الهاتف",
        "E-posta": "البريد الإلكتروني",
        "Tercih edilen kanal": "وسيلة الاتصال المفضلة",
        "Uygun zaman": "الوقت المناسب",
        "Talep türü": "نوع الطلب",
        "Ek talepler": "طلبات إضافية",
    },
}

# Seçenek değerleri (choices.py etiketleri) → çeviri
CHOICES = {
    "en": {
        "Kat karşılığı": "Flat-for-land",
        "Anahtar teslim / müteahhitlik": "Turnkey / contracting",
        "Riskli yapı tespiti": "Risky building assessment",
        "Kira / devlet desteği danışmanlığı": "Rent / state support advice",
        "Emin değilim": "I'm not sure",
        "Telefon": "Phone",
        "WhatsApp": "WhatsApp",
        "E-posta": "Email",
        "Sabah": "Morning",
        "Öğle": "Midday",
        "Akşam": "Evening",
    },
    "ar": {
        "Kat karşılığı": "الشقق مقابل الأرض",
        "Anahtar teslim / müteahhitlik": "تسليم مفتاح / مقاولات",
        "Riskli yapı tespiti": "تحديد المبنى الخطر",
        "Kira / devlet desteği danışmanlığı": "استشارات الإيجار / الدعم الحكومي",
        "Emin değilim": "لست متأكدًا",
        "Telefon": "الهاتف",
        "WhatsApp": "WhatsApp",
        "E-posta": "البريد الإلكتروني",
        "Sabah": "صباحًا",
        "Öğle": "ظهرًا",
        "Akşam": "مساءً",
    },
}

PARCEL = {"tr": ("Ada", "Parsel"), "en": ("Block", "Parcel"), "ar": ("البلوك", "القطعة")}
