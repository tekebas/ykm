"use client";

import { useRef, useState } from "react";

import { useT } from "@/i18n/client";
import { track } from "@/lib/analytics";
import { withBase } from "@/lib/site";

import { ATTACHMENT_KINDS } from "./options";
import { uuid } from "@/lib/uuid";

// Backend apps/leads/serializers.py (ALLOWED_MIME, MAX_FILE_BYTES) ve services.MAX_FILES_PER_REQUEST ile aynı
const MAX_BYTES = 15 * 1024 * 1024;
const MAX_FILES = 10;
const EXT_MIME: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  heif: "image/heic",
};
const ALLOWED = new Set(Object.values(EXT_MIME));
const ACCEPT = [...Object.keys(EXT_MIME).map((e) => `.${e}`), ...ALLOWED].join(",");

type Item = {
  id: string;
  file: File;
  kind: string;
  mime: string;
  state: "queued" | "uploading" | "done" | "error";
  progress: number;
  error?: string;
};

function mimeOf(file: File): string {
  const t = file.type === "image/heif" ? "image/heic" : file.type;
  if (ALLOWED.has(t)) return t;
  // Bazı tarayıcılar HEIC için boş tür bildirir; uzantıya bak (sunucu yine de içerikten doğrular)
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return EXT_MIME[ext] ?? "";
}

const fmtSize = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(n / 1024)} KB`);

async function postJson(url: string, body: unknown) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Yükleme başlatılamadı.");
  return data;
}

/** İmzalı POST ile doğrudan depoya; ilerleme için XHR (fetch yükleme ilerlemesi vermez). */
function postToStorage(url: string, fields: Record<string, string>, file: File, onProgress: (p: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const fd = new FormData();
    for (const [k, v] of Object.entries(fields)) fd.append(k, v);
    fd.append("file", file); // S3 kuralı: dosya alanı en sonda olmalı
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error("Dosya depoya yüklenemedi.")));
    xhr.onerror = () => reject(new Error("Bağlantı hatası, tekrar deneyin."));
    xhr.send(fd);
  });
}


export function AttachmentUploader({ publicRef, uploadToken }: { publicRef: string; uploadToken: string | null }) {
  const t = useT();
  const [kind, setKind] = useState("photo");
  const [items, setItems] = useState<Item[]>([]);
  const [notice, setNotice] = useState("");
  const busy = useRef(false);
  const queue = useRef<Item[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  if (!uploadToken) {
    return (
      <p className="mt-4 text-[15px] text-stone-600">
        {t("Belge yükleme bağlantısının süresi doldu. Belgelerinizi ekibimiz sizinle iletişime geçtiğinde iletebilirsiniz.")}
      </p>
    );
  }
  const token = uploadToken;
  const patch = (id: string, p: Partial<Item>) => setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...p } : x)));

  async function uploadOne(item: Item) {
    patch(item.id, { state: "uploading", progress: 0, error: undefined });
    try {
      const base = withBase(`/api/quote/${encodeURIComponent(publicRef)}/attachments`);
      const pre = await postJson(`${base}/presign/`, {
        upload_token: token,
        kind: item.kind,
        file_name: item.file.name.slice(0, 200),
        content_type: item.mime,
        size: item.file.size,
      });
      await postToStorage(pre.upload.url, pre.upload.fields, item.file, (p) => patch(item.id, { progress: p }));
      await postJson(`${base}/${pre.attachment_id}/complete/`, { upload_token: token });
      patch(item.id, { state: "done", progress: 100 });
      track("attachment_upload", { kind: item.kind });
    } catch (e) {
      patch(item.id, { state: "error", error: t(e instanceof Error ? e.message : "Yükleme başarısız.") });
    }
  }

  // Sıralı yükleme: mobil bağlantıda paralel yükleme hepsini yavaşlatır
  async function drain() {
    if (busy.current) return;
    busy.current = true;
    while (queue.current.length) await uploadOne(queue.current.shift()!);
    busy.current = false;
  }

  function addFiles(list: FileList | null) {
    if (!list?.length) return;
    setNotice("");
    const room = MAX_FILES - items.filter((i) => i.state !== "error").length;
    const accepted: Item[] = [];
    const problems: string[] = [];
    for (const file of Array.from(list)) {
      const mime = mimeOf(file);
      if (!mime) problems.push(`${file.name}: ${t("yalnız PDF, JPG, PNG, WEBP veya HEIC")}`);
      else if (file.size > MAX_BYTES) problems.push(`${file.name}: ${t("15 MB'tan büyük")}`);
      else if (file.size === 0) problems.push(`${file.name}: ${t("dosya boş")}`);
      else if (accepted.length >= room) problems.push(`${file.name}: ${t("en fazla {n} dosya", { n: MAX_FILES })}`);
      else accepted.push({ id: uuid(), file, kind, mime, state: "queued", progress: 0 });
    }
    if (problems.length) setNotice(problems.join(" · "));
    if (inputRef.current) inputRef.current.value = "";
    if (!accepted.length) return;
    setItems((xs) => [...xs, ...accepted]);
    queue.current.push(...accepted);
    void drain();
  }

  function retry(item: Item) {
    queue.current.push(item);
    void drain();
  }

  const kindLabel = Object.fromEntries(ATTACHMENT_KINDS);

  return (
    <section className="mt-8 border-t border-stone-200 pt-8" aria-labelledby="belge-baslik">
      <h3 id="belge-baslik" className="display text-2xl">{t("Belge veya fotoğraf ekleyin (isteğe bağlı)")}</h3>
      <p className="mt-1 text-[15px] text-stone-600">
        {t("Tapu, riskli yapı raporu, ruhsat veya bina fotoğrafları ön analizi hızlandırır. PDF, JPG, PNG, WEBP, HEIC · en fazla 15 MB · 10 dosya. Bu bağlantı 24 saat geçerlidir.")}
      </p>

      <fieldset className="mt-3">
        <legend className="mb-2 text-[15px] font-medium">{t("Ne yüklüyorsunuz?")}</legend>
        <div className="flex flex-wrap gap-2">
          {ATTACHMENT_KINDS.map(([v, label]) => (
            <label key={v} className={`cursor-pointer rounded-full border px-3 py-1 text-[15px] ${kind === v ? "border-accent bg-accent/10" : "border-stone-300 bg-surface"}`}>
              <input type="radio" name="attachment_kind" value={v} checked={kind === v} onChange={() => setKind(v)} className="sr-only" />
              {t(label)}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-stone-300 bg-surface p-6 text-center hover:border-accent focus-within:border-accent">
        <span className="font-medium text-accent">{t("Dosya seçin")}</span>
        <span className="text-[15px] text-stone-500">{t("veya telefonunuzla fotoğraf çekin")}</span>
        <input ref={inputRef} type="file" multiple accept={ACCEPT} onChange={(e) => addFiles(e.target.files)} className="sr-only" />
      </label>

      {notice ? <p role="alert" className="mt-2 text-[15px] text-red-700">{notice}</p> : null}

      {items.length > 0 && (
        <ul className="mt-4 space-y-2" aria-live="polite">
          {items.map((it) => (
            <li key={it.id} className="rounded-md border border-stone-200 bg-surface p-3 text-[15px]">
              <div className="flex items-center justify-between gap-3">
                <span className="truncate">
                  <span className="font-medium">{it.file.name}</span>{" "}
                  <span className="text-stone-500">· {t(kindLabel[it.kind] ?? "")} · {fmtSize(it.file.size)}</span>
                </span>
                <span className="shrink-0">
                  {it.state === "queued" && <span className="text-stone-500">{t("Sırada")}</span>}
                  {it.state === "uploading" && <span className="text-stone-700">%{it.progress}</span>}
                  {it.state === "done" && <span className="text-green-700">{t("Yüklendi")} ✓</span>}
                  {it.state === "error" && (
                    <button type="button" onClick={() => retry(it)} className="text-accent underline">{t("Tekrar dene")}</button>
                  )}
                </span>
              </div>
              {it.state === "uploading" && (
                <div className="mt-2 h-1.5 overflow-hidden rounded bg-stone-200" role="progressbar" aria-valuenow={it.progress} aria-valuemin={0} aria-valuemax={100} aria-label={t("{name} yükleniyor", { name: it.file.name })}>
                  <div className="h-full bg-accent transition-[width]" style={{ width: `${it.progress}%` }} />
                </div>
              )}
              {it.state === "error" && it.error ? <p className="mt-1 text-red-700">{it.error}</p> : null}
            </li>
          ))}
        </ul>
      )}
      {items.some((i) => i.state === "done") && (
        <p className="mt-3 text-[15px] text-stone-600">
          {t("Dosyalarınız güvenlik taramasından geçtikten sonra yalnız yetkili ekibimiz tarafından görüntülenir.")}
        </p>
      )}
    </section>
  );
}
