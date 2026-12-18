---
name: kentsel-donusum-ingest
description: Ham hukuki anlatımı (avukat videosu dökümü, Instagram başlığı, mevzuat özeti, ÇŞB / Dünya Bankası 3 milyon TL kredi şartları) Kanca bilgi deposunun JSON şemasına çevirir. Kentsel dönüşüm içeriği eklerken veya güncellerken kullan.
---
# Kentsel dönüşüm içeriğini bilgi deposuna alma

Amaç: dağınık bir anlatımı, sitede yayımlanabilecek, kaynağı belli ve editör onayından geçen bir kayda çevirmek.
Şema `frontend/src/lib/kb/types.ts`, dosyalar `frontend/content/kentsel-donusum/` altındadır.

## 1. Girdiyi sınıflandır
| Girdi | Hedef |
|---|---|
| Kalıcı bilgi (süreç, hak, oran, süre, tutar) | `bilgi-bankasi/<slug>.json` (KbEntry) |
| Bir uzmanın tek paylaşımı (reel, gönderi) | `kaynaklar/<kaynak>.json` içinde bir `items[]` kaydı (ExpertNote) |
| Kredi/destek rakamı değişikliği | ilgili madde + `src/lib/support-loan.ts` + `backend/apps/pages/content/support.py` + `src/lib/geo.ts` |

Kategori anahtarları: `surec`, `riskli-yapi`, `hak-sahipleri`, `paylasim`, `sozlesme`, `tahliye`, `kira-yardimi`, `kredi-destek`.

## 2. Bilgi bankası maddesi (KbEntry)
```json
{
  "slug": "kucuk-harf-tireli-turkce-karaktersiz",
  "title": "Kullanıcının soracağı biçimde başlık",
  "category": "kredi-destek",
  "order": 10,
  "summary": "Sorunun 1-3 cümlelik doğrudan cevabı. Rakam varsa burada da geçer.",
  "updated": "2026-12-18",
  "tags": ["kredi", "dünya bankası"],
  "legal_basis": ["6306 sayılı Kanun m.6"],
  "body": [
    { "type": "p", "text": "Paragraf. Yalnız **kalın** ve [bağlantı](/yol/) kullanılabilir." },
    { "type": "h", "text": "Ara başlık" },
    { "type": "list", "items": ["madde"], "ordered": false },
    { "type": "table", "head": ["Koşul", "Değer"], "rows": [["Üst sınır", "3.000.000 TL"]] },
    { "type": "note", "text": "Uyarı ya da istisna." }
  ],
  "faq": [{ "q": "Soru?", "a": "Kısa cevap." }],
  "sources": [{ "title": "Belge adı", "url": "https://…", "publisher": "ÇŞİDB", "date": "2026-06-08", "kind": "resmi" }],
  "review": { "status": "taslak" }
}
```

## 3. Uzman notu (ExpertNote)
```json
{
  "id": "paylasim-kimligi",
  "url": "https://www.instagram.com/reel/…/",
  "date": "2026-12-01",
  "format": "reel",
  "topic": "Konu başlığı",
  "category": "sozlesme",
  "summary": "Anlatımın KENDİ cümlelerimizle 1-3 cümlelik özeti.",
  "key_points": ["en çok 5 kısa madde"],
  "related_entries": ["muteahhit-sozlesmesinde-dikkat-edilecekler"],
  "review": { "status": "taslak" }
}
```
Toplu ekleme: `node frontend/scripts/kb-ingest.mjs --source <anahtar> --file notlar.json` (var olan kayda dokunmaz, hepsini taslak ekler).

## 4. Kurallar
1. **Kopyalama yok.** Başkasının metni ya da video dökümü aynen yayımlanmaz; özetlenir ve paylaşımın bağlantısı verilir. Ham döküm yalnız `review.note` içinde, editöre yardımcı olarak durabilir.
2. **Rakam resmi kaynaktan.** Tutar, oran, süre, tarih bir uzman anlatımından alınmışsa resmi kaynakla (csb.gov.tr, resmigazete.gov.tr, mevzuat.gov.tr) doğrulanır ve o kaynak `sources` içine `kind: "resmi"` olarak yazılır. Doğrulanamayan rakam yazılmaz.
3. **Her şey taslak girer.** `review.status` yalnız bir insan tarafından `yayinda` yapılır; `checked_on` ve `checked_by` zorunludur.
4. **Hukuki tavsiye değildir.** Kesin hüküm cümlesi kurma ("kesinlikle alırsınız"); koşula bağla ("şu koşulları sağlayan hak sahibi başvurabilir").
5. Kişisel veri, müvekkil hikâyesi, dosya ayrıntısı alınmaz.
6. Konu dışı paylaşım (kişisel, başka hukuk alanı) alınmaz.
7. `summary` tek başına okunduğunda soruyu cevaplamalıdır (arama ve yapay zekâ motorları bu paragrafı alıntılar).

## 5. Kredi/destek şartı gelirse çıkarılacak alanlar
Programın adı ve finansörü, üst sınır (bağımsız bölüm başına), faiz/kâr payı (aylık), ödemesiz dönem, azami vade, taksit/gelir oranı, teminat, kimler başvuramaz, indirimler, geçerli iller, başvuru kanalı ve süreleri, başka destekle birleşip birleşmediği, kaynağın tarihi. Tablo olarak yaz; hesaplama sabitlerini `support-loan.ts` ile eşitle.

## 6. Bitirirken
```
cd frontend && npm run kb          # doğrular, kayıt dosyasını üretir
KB_SHOW_DRAFTS=1 npm run dev       # taslakları yalnız yerelde gör
```
Kullanıcıya şunu bildir: hangi kayıtlar taslak eklendi, hangi rakam hangi resmi kaynakla doğrulandı, neyi doğrulayamadığın için dışarıda bıraktın.

## Tarayıcı yoksa (yedek akış)
Instagram oturum açmadan yalnız son paylaşımları ve başlıklarını gösterir; video anlatımı okunamaz. Bu durumda kullanıcıdan dışa aktarılmış metin ister ya da başlıkları "özet bekliyor" taslağı olarak kaydedersin: `kb-ingest.mjs --url … --topic … --category … [--text dokum.txt]`.
