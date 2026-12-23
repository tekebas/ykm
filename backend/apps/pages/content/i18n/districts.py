"""İlçe rehberlerinin İngilizce/Arapça çevirisi: şablon metinler koddan üretilir.

39 rehberin metninin çoğu guides.py'deki şablonlardan gelir (başlık, SEO, süreç adımları, başvuru
adresleri, ortak SSS, kaynaklar). Bunları 39 kez elle çevirmek yerine aynı şablonun İngilizce/Arapça
karşılığı burada yazılır; ilçeye özgü parçalar (focus, summary, notlar, ek SSS) ``districts_text.py``
içindeki çevirilerden gelir.

``district_segments(lang)`` Türkçe metni guides.py fonksiyonlarıyla üretir, aynı yapıdaki çeviriyle
eşleştirir ve {segment_id: çeviri} döner; i18n_sync bunu JSON sözlüklerine ekler. Türkçe şablon
değişirse kimlik değişir ve sayfa "eksik çeviri" olarak taslakta kalır (eski çeviri yayında kalmaz).
"""

from __future__ import annotations

from .. import guides as G
from .districts_text import DISTRICT_TEXT

# Arapça ilçe adları (arayüz sözlüğüyle aynı: frontend/src/i18n/messages/ar.ts)
AR_NAMES = {
    "Adalar": "أضالار", "Arnavutköy": "أرناؤوط كوي", "Ataşehir": "أتاشهير", "Avcılar": "أفجيلار",
    "Bağcılar": "باغجلار", "Bahçelievler": "باهتشلي إيفلر", "Bakırköy": "باكركوي", "Başakşehir": "باشاك شهير",
    "Bayrampaşa": "بايرام باشا", "Beşiktaş": "بشكتاش", "Beykoz": "بيكوز", "Beylikdüzü": "بيليك دوزو",
    "Beyoğlu": "بيوغلو", "Büyükçekmece": "بويوك تشكمجة", "Çatalca": "تشاتالجا", "Çekmeköy": "تشكمكوي",
    "Esenler": "أسنلر", "Esenyurt": "أسنيورت", "Eyüpsultan": "أيوب سلطان", "Fatih": "الفاتح",
    "Gaziosmanpaşa": "غازي عثمان باشا", "Güngören": "غونغورن", "Kadıköy": "كاديكوي", "Kağıthane": "كاغيتهانة",
    "Kartal": "كارتال", "Küçükçekmece": "كوتشوك تشكمجة", "Maltepe": "مالتبه", "Pendik": "بنديك",
    "Sancaktepe": "سنجق تبه", "Sarıyer": "ساريير", "Silivri": "سيليفري", "Sultanbeyli": "سلطان بيلي",
    "Sultangazi": "سلطان غازي", "Şile": "شيلي", "Şişli": "شيشلي", "Tuzla": "توزلا", "Ümraniye": "عمرانية",
    "Üsküdar": "أسكدار", "Zeytinburnu": "زيتين بورنو",
}  # fmt: skip

# Ortak kaynak bağlantılarının etiketleri (adresler aynı kalır)
SOURCE_LABELS = {
    "en": {
        G.SRC_LAW[
            0
        ]: "Law No. 6306 on the Transformation of Areas under Disaster Risk (Legislation Information System)",
        G.SRC_7471[0]: "Amendments made by Law No. 7471, Official Gazette, 9 November 2023",
        G.SRC_MEVZUAT[0]: "Implementing Regulation of Law No. 6306 (searchable in the Legislation Information System)",
        G.SRC_CSB[0]: "Ministry of Environment, Urbanisation and Climate Change of the Republic of Türkiye",
        G.SRC_CSB_IST[0]: "Istanbul Provincial Directorate of Environment, Urbanisation and Climate Change",
        G.SRC_EDEVLET[0]: "e-Government (e-Devlet): Ministry services (including the risky building query)",
        G.SRC_IBB[0]: "Istanbul Metropolitan Municipality (İBB)",
        G.SRC_IPA[0]: "Istanbul Planning Agency (earthquake and city reports)",
    },
    "ar": {
        G.SRC_LAW[0]: "القانون رقم 6306 بشأن تحويل المناطق المعرّضة لخطر الكوارث (نظام معلومات التشريعات)",
        G.SRC_7471[0]: "التعديلات التي أدخلها القانون رقم 7471، الجريدة الرسمية، 9 نوفمبر 2023",
        G.SRC_MEVZUAT[0]: "اللائحة التنفيذية للقانون رقم 6306 (يمكن البحث عنها في نظام معلومات التشريعات)",
        G.SRC_CSB[0]: "وزارة البيئة والتحضر وتغير المناخ في الجمهورية التركية",
        G.SRC_CSB_IST[0]: "مديرية البيئة والتحضر وتغير المناخ في ولاية إسطنبول",
        G.SRC_EDEVLET[0]: "بوابة الحكومة الإلكترونية (e-Devlet): خدمات الوزارة (ومنها الاستعلام عن المبنى الخطر)",
        G.SRC_IBB[0]: "بلدية إسطنبول الكبرى (İBB)",
        G.SRC_IPA[0]: "وكالة التخطيط في إسطنبول (تقارير الزلازل والمدينة)",
    },
}

DISCLAIMER = {
    "en": "<p><em>This page is for general information and does not replace legal advice. Legislation and practice "
    "may change; for decisions specific to your building, rely on the current legislation, the relevant authority "
    "and, if necessary, a lawyer.</em></p>",
    "ar": "<p><em>هذه الصفحة للمعلومات العامة ولا تغني عن الاستشارة القانونية. قد تتغير التشريعات والممارسات، "
    "فاعتمد في القرارات الخاصة بمبناك على التشريعات السارية والجهة الإدارية المختصة، وعند الحاجة على محامٍ.</em></p>",
}


def _name(name: str, lang: str) -> str:
    return AR_NAMES.get(name, name) if lang == "ar" else name


def _municipality(name: str, lang: str) -> str:
    return f"بلدية {AR_NAMES.get(name, name)}" if lang == "ar" else f"{name} Municipality"


def _sources_html(items, lang: str) -> str:
    labels = SOURCE_LABELS[lang]
    lis = "".join(f'<li><a href="{url}">{labels.get(label, label)}</a></li>' for label, url in items)
    return f"<ul>{lis}</ul>"


def _localized(d: dict, lang: str) -> dict:
    """İlçenin dil sürümündeki metinleri: ad, belediye ve districts_text çevirileri."""
    text = DISTRICT_TEXT[lang][d["slug"]]
    return {
        "name": _name(d["name"], lang),
        "mun": _municipality(d["name"], lang),
        "mun_url": d["municipality"][1],
        "focus": text.get("focus"),
        "summary": text["summary"],
        "notes": text["notes"],
        "extra_faq": text["extra_faq"],
    }


def _render(d: dict, lang: str) -> dict:
    """guides.py'deki district_* fonksiyonlarıyla aynı yapıda çeviri değerleri."""
    x = _localized(d, lang)
    name, mun, mun_url = x["name"], x["mun"], x["mun_url"]
    notes = "".join(f"<li>{n}</li>" for n in x["notes"])
    csb_label = SOURCE_LABELS[lang][G.SRC_CSB_IST[0]]
    if lang == "en":
        desc = (
            f"Urban transformation in {name}: {x['focus']}. Risky building assessment, owner majority and where to apply."
            if x["focus"]
            else f"How does urban transformation work in {name}? Risky building assessment, owner majority, where to "
            "apply and district-specific points to note."
        )
        steps = (
            "<ol>"
            "<li><strong>Preliminary review:</strong> the building's zoning and ownership situation is established from "
            "the title deed and, if available, the permit and design documents.</li>"
            "<li><strong>Risky building assessment:</strong> an application is made to a Ministry-licensed firm; once "
            "the authority approves the report, it is annotated on the title deed.</li>"
            "<li><strong>Owners' decision:</strong> the implementation model and sharing are decided by a simple "
            "majority of shares.</li>"
            f"<li><strong>Permit:</strong> the design is submitted to {mun} and a building permit is obtained.</li>"
            "<li><strong>Construction and occupancy permit:</strong> construction is completed under building "
            "inspection supervision, and the occupancy permit and title deed procedures are carried out.</li>"
            "</ol>"
            '<p>For details of each step and the statutory periods, see our <a href="/kentsel-donusum/">Urban '
            "Transformation Process</a> page.</p>"
        )
        offices = (
            "<ul>"
            f'<li><strong>Zoning status, permit and occupancy permit:</strong> <a href="{mun_url}">{mun}</a></li>'
            "<li><strong>Approval of the risky building assessment, objections and risky area information:</strong> "
            f'<a href="{G.SRC_CSB_IST[1]}">{csb_label}</a></li>'
            f'<li><strong>Risky building query:</strong> <a href="{G.SRC_EDEVLET[1]}">e-Government (e-Devlet)</a></li>'
            f"<li><strong>Title deed procedures:</strong> the land registry office responsible for {name} district "
            "(appointments: Web Tapu / e-Devlet)</li>"
            "</ul>"
        )
        faq = [
            (
                f"Where do you apply for a risky building assessment in {name}?",
                "<p>An owner or their legal representative applies directly to one of the Ministry-licensed firms. "
                "The firm's report becomes final with the approval of the Istanbul Provincial Directorate of "
                "Environment, Urbanisation and Climate Change and is annotated on the title deed.</p>",
            ),
            (
                f"How many owners must consent to a transformation decision in {name}?",
                "<p>In buildings with a risky building assessment, decisions are taken by a simple majority of "
                "co-owners in proportion to their shares. This rule is the same in all districts of Istanbul and is "
                "calculated by land share, not by the number of people.</p>",
            ),
            (
                f"What does {mun} do in urban transformation?",
                f"<p>{mun} is responsible for procedures such as the zoning status, building permit and occupancy "
                "permit. Municipalities may also run information, preliminary assessment or support programmes; "
                "follow the municipality's announcements for current programmes.</p>",
            ),
        ]
        return {
            "title": f"{name} Urban Transformation Guide",
            "seo_title": f"{name} Urban Transformation Guide: Process and Applications | Kanca İnşaat",
            "search_description": desc,
            "summary": x["summary"],
            "h_steps": f"How does urban transformation progress in {name}?",
            "steps": steps,
            "h_notes": f"Points to note for {name}",
            "notes": f"<ul>{notes}</ul><p>These notes are general; information on your parcel should always be "
            "confirmed with the zoning status document and a ground survey.</p>",
            "h_offices": "Where to apply?",
            "offices": offices,
            "h_faq": f"{name} urban transformation: frequently asked questions",
            "faq": faq + [tuple(f) for f in x["extra_faq"]],
            "sources": _sources_html([(mun, mun_url), *G.COMMON_SOURCES, G.SRC_IBB, G.SRC_IPA], lang)
            + DISCLAIMER[lang],
        }
    # ar
    desc = (
        f"التحول الحضاري في {name}: {x['focus']}. تحديد المبنى الخطر، وأغلبية المالكين، وجهات التقديم."
        if x["focus"]
        else f"كيف يعمل التحول الحضاري في {name}؟ تحديد المبنى الخطر، وأغلبية المالكين، وجهات التقديم، والنقاط "
        "الخاصة بالمنطقة."
    )
    steps = (
        "<ol>"
        "<li><strong>المراجعة الأولية:</strong> يُحدَّد الوضع التنظيمي للمبنى ووضع ملكيته من سند الطابو، ومن الرخصة "
        "ووثائق المشروع إن وُجدت.</li>"
        "<li><strong>تحديد المبنى الخطر:</strong> يُقدَّم الطلب إلى مؤسسة مرخّصة من الوزارة، وبعد موافقة الجهة "
        "الإدارية على التقرير يُدوَّن في سجل الطابو.</li>"
        "<li><strong>قرار المالكين:</strong> يُتفق على نموذج التنفيذ والتقاسم بالأغلبية البسيطة وفق نسب الحصص.</li>"
        f"<li><strong>الترخيص:</strong> يُقدَّم المشروع إلى {mun} وتُستخرج رخصة البناء.</li>"
        "<li><strong>البناء ورخصة الإسكان:</strong> يُستكمل البناء تحت إشراف مؤسسة الرقابة على البناء، وتُنجز "
        "إجراءات رخصة الإسكان والطابو.</li>"
        "</ol>"
        '<p>لتفاصيل كل خطوة والمدد القانونية راجع صفحة <a href="/kentsel-donusum/">عملية التحول الحضاري</a>.</p>'
    )
    offices = (
        "<ul>"
        f'<li><strong>الوضع التنظيمي والرخصة ورخصة الإسكان:</strong> <a href="{mun_url}">{mun}</a></li>'
        "<li><strong>اعتماد تقرير المبنى الخطر والاعتراض ومعلومات المناطق الخطرة:</strong> "
        f'<a href="{G.SRC_CSB_IST[1]}">{csb_label}</a></li>'
        f'<li><strong>الاستعلام عن المبنى الخطر:</strong> <a href="{G.SRC_EDEVLET[1]}">بوابة الحكومة الإلكترونية '
        "(e-Devlet)</a></li>"
        f"<li><strong>معاملات الطابو:</strong> مديرية الطابو التي تتبع لها منطقة {name} (المواعيد: Web Tapu / "
        "e-Devlet)</li>"
        "</ul>"
    )
    faq = [
        (
            f"أين يُقدَّم طلب تحديد المبنى الخطر في {name}؟",
            "<p>يتقدم المالك أو ممثله القانوني مباشرةً إلى إحدى المؤسسات المرخّصة من الوزارة، ويصبح التقرير الذي "
            "تُعدّه المؤسسة نهائيًا بموافقة مديرية البيئة والتحضر وتغير المناخ في ولاية إسطنبول، ثم يُدوَّن في سجل "
            "الطابو.</p>",
        ),
        (
            f"كم مالكًا يجب أن يوافق على قرار التحول في {name}؟",
            "<p>في المباني التي صدر بشأنها تقرير المبنى الخطر تُتخذ القرارات بالأغلبية البسيطة للشركاء وفق نسب "
            "حصصهم. وهذه القاعدة واحدة في جميع مناطق إسطنبول، وتُحتسب بحصة الأرض لا بعدد الأشخاص.</p>",
        ),
        (
            f"ما دور {mun} في التحول الحضاري؟",
            f"<p>{mun} مسؤولة عن إجراءات مثل الوضع التنظيمي ورخصة البناء ورخصة استخدام المبنى (الإسكان). وقد تنفّذ "
            "البلديات أيضًا برامج توعية أو تقييم أولي أو دعم، فتابع إعلانات البلدية لمعرفة البرامج الحالية.</p>",
        ),
    ]
    return {
        "title": f"دليل التحول الحضاري في {name}",
        "seo_title": f"دليل التحول الحضاري في {name}: الإجراءات والتقديم | Kanca İnşaat",
        "search_description": desc,
        "summary": x["summary"],
        "h_steps": f"ما خطوات التحول الحضاري في {name}؟",
        "steps": steps,
        "h_notes": f"نقاط يجب الانتباه إليها في {name}",
        "notes": f"<ul>{notes}</ul><p>هذه الملاحظات عامة، ويجب دائمًا التحقق من المعلومات الخاصة بقطعتك من وثيقة "
        "الوضع التنظيمي ودراسة التربة.</p>",
        "h_offices": "أين يُقدَّم الطلب؟",
        "offices": offices,
        "h_faq": f"التحول الحضاري في {name}: الأسئلة الشائعة",
        "faq": faq + [tuple(f) for f in x["extra_faq"]],
        "sources": _sources_html([(mun, mun_url), *G.COMMON_SOURCES, G.SRC_IBB, G.SRC_IPA], lang) + DISCLAIMER[lang],
    }


def _turkish(d: dict) -> dict:
    """Seed komutunun yazdığı Türkçe değerler (seed_guide_content._guide ile aynı)."""
    body = {b[1]["anchor"]: b[1] for b in G.district_body(d)}
    faq = G.district_faq(d)[0][1]
    return {
        "title": f"{d['name']} Kentsel Dönüşüm Rehberi",
        "seo_title": f"{d['name']} Kentsel Dönüşüm Rehberi: Süreç ve Başvuru | Kanca İnşaat",
        "search_description": G.district_search_description(d),
        "summary": d["summary"],
        "h_steps": body["surec"]["heading"],
        "steps": body["surec"]["body"],
        "h_notes": body["dikkat"]["heading"],
        "notes": body["dikkat"]["body"],
        "h_offices": body["basvuru"]["heading"],
        "offices": body["basvuru"]["body"],
        "h_faq": faq["heading"],
        "faq": [(i["question"], i["answer"]) for i in faq["items"]],
        "sources": G.district_sources(d),
    }


def district_pairs(lang: str):
    """(Türkçe, çeviri) çiftleri; çevirisi yazılmamış ilçe atlanır."""
    for d in G.DISTRICTS:
        if d["slug"] not in DISTRICT_TEXT.get(lang, {}):
            continue
        tr, tx = _turkish(d), _render(d, lang)
        for key, value in tr.items():
            if key == "faq":
                assert len(value) == len(tx["faq"]), f"{d['slug']}: SSS sayısı uyuşmuyor"
                for (q, a), (tq, ta) in zip(value, tx["faq"], strict=True):
                    yield q, tq
                    yield a, ta
            else:
                yield value, tx[key]
    # İlçe rehberleri listesi sayfası
    if lang in DISTRICT_INDEX:
        for key, value in G.DISTRICT_INDEX.items():
            yield value, DISTRICT_INDEX[lang][key]


DISTRICT_INDEX = {
    "en": {
        "seo_title": "Istanbul Urban Transformation Guide, District by District | Kanca İnşaat",
        "search_description": "Urban transformation in Istanbul's 39 districts: differences in ground conditions, "
        "zoning and protected areas, where to apply and frequently asked questions for each district.",
        "intro": "The legal framework for urban transformation is the same in every district of Istanbul; however, "
        "zoning plans, ground conditions, protected areas and municipal practices differ from district to district. "
        "In our guides we have compiled these differences and where to apply for each district.",
    },
    "ar": {
        "seo_title": "دليل التحول الحضاري في إسطنبول منطقةً منطقة | Kanca İnşaat",
        "search_description": "التحول الحضاري في مناطق إسطنبول الـ39: الفروق في طبيعة التربة والتنظيم والمناطق "
        "المحمية، وجهات التقديم، والأسئلة الشائعة لكل منطقة.",
        "intro": "الإطار القانوني للتحول الحضاري واحد في جميع مناطق إسطنبول، غير أن المخططات التنظيمية وطبيعة التربة "
        "والمناطق المحمية وممارسات البلديات تختلف من منطقة إلى أخرى. وقد جمعنا في أدلتنا هذه الفروق وجهات التقديم "
        "لكل منطقة.",
    },
}


def district_segments(lang: str) -> dict[str, str]:
    from ...i18n_sync import segment_id  # döngüsel içe aktarmayı önler

    return {segment_id(tr): tx for tr, tx in district_pairs(lang) if tr and tr.strip()}
