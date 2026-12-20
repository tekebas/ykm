"use client";

import Link from "next/link";
import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { RevealOnScroll } from "@/components/layout/RevealOnScroll";
import { useLang, useLocalize, useT } from "@/i18n/client";
import { track } from "@/lib/analytics";
import { ASSISTANT_API, LIMITS, type AssistantMode, type ChatMessage } from "@/lib/assistant/shared";
import { withBase } from "@/lib/site";

/**
 * Site asistanı: sağ altta "Soru sorun" düğmesi + sohbet paneli (mobilde tam ekran).
 * İki mod (GET /api/asistan/ → mode): "search" ücretsiz, yapay zekâsız; sorular sitedeki hazır yanıtlarla
 * eşleştirilir. "ai" Claude ile yanıtlar (API anahtarı gerekir) ve KVKK açık rıza kutusu gösterir.
 * Konuşma yalnız bu sekmede (sessionStorage) tutulur; sunucuda kaydedilmez.
 * Başka bileşenler paneli `openAssistant(soru?)` ile açar (AssistantBand).
 */
const OPEN_EVENT = "kanca:asistan-ac";
const STORE_KEY = "kanca-asistan";
const CONSENT_KEY = "kanca-asistan-onay";

export const SUGGESTIONS = [
  "Kentsel dönüşüm ne kadar sürer?",
  "Kentsel dönüşümde para öder miyim?",
  "Kiracı olarak haklarım neler?",
  "Hangi projeleriniz var?",
];

function readStore<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const v = sessionStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function openAssistant(question?: string) {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: { question } }));
}

let modePromise: Promise<AssistantMode | null> | null = null;
/** Asistan modu; kapalıysa null (tek istek, sayfalar arası paylaşılır). */
export function useAssistantMode() {
  const [mode, setMode] = useState<AssistantMode | null>(null);
  useEffect(() => {
    modePromise ??= fetch(withBase(ASSISTANT_API))
      .then((r) => (r.ok ? r.json() : {}))
      .then((d: { enabled?: boolean; mode?: AssistantMode }) => (d.enabled && (d.mode === "ai" || d.mode === "search") ? d.mode : null))
      .catch(() => null);
    let live = true;
    modePromise.then((v) => live && setMode(v));
    return () => {
      live = false;
    };
  }, []);
  return mode;
}

export function Assistant() {
  const mode = useAssistantMode();
  const ai = mode === "ai";
  const t = useT();
  const L = useLocalize();
  const lang = useLang();
  const [open, setOpen] = useState(false);
  // Sunucuda panel hiç çizilmez (enabled ilk çizimde false), bu yüzden sekme deposundan okumak güvenli
  const [messages, setMessages] = useState<ChatMessage[]>(() => readStore<ChatMessage[]>(STORE_KEY, []));
  const [input, setInput] = useState("");
  const [consent, setConsent] = useState(() => readStore(CONSENT_KEY, false));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [needConsent, setNeedConsent] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const pending = useRef<string | null>(null);

  // Sekme içi kalıcılık: sayfa yenilense de konuşma ve onay kalsın
  useEffect(() => {
    try {
      if (!busy) sessionStorage.setItem(STORE_KEY, JSON.stringify(messages));
    } catch {}
  }, [messages, busy]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages, open]);

  const userTurns = messages.filter((m) => m.role === "user").length;
  const limitReached = ai && userTurns >= LIMITS.userTurns;

  const send = useCallback(
    async (text: string) => {
      const q = text.trim();
      if (!q || busy || limitReached) return;
      if (ai && !consent) {
        setNeedConsent(true);
        setInput(q);
        return;
      }
      setError("");
      const history: ChatMessage[] = [...messages, { role: "user", content: q.slice(0, LIMITS.userChars) }];
      setMessages([...history, { role: "assistant", content: "" }]);
      setInput("");
      setBusy(true);
      track("assistant_message", { turn: history.filter((m) => m.role === "user").length });
      try {
        const res = await fetch(withBase(ASSISTANT_API), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          // Arama modunda yalnız son soru gider (geçmiş gerekmez)
          body: JSON.stringify(ai ? { consent: true, messages: history, lang } : { messages: history.slice(-1), lang }),
        });
        if (!res.ok || !res.body) {
          const data = await res.json().catch(() => ({}));
          throw new Error(t((data as { error?: string }).error || "Asistan şu anda yanıt veremiyor."));
        }
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let answer = "";
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          answer += dec.decode(value, { stream: true });
          if (ai) setMessages([...history, { role: "assistant", content: answer }]);
        }
        if (!answer.trim()) throw new Error(t("Asistan şu anda yanıt veremiyor."));
        // Arama modunda yanıt tek parça gelir: kısa bir "yazıyor" beklemesinden sonra kelime kelime yazılır
        if (!ai) await typeOut(answer, (text) => setMessages([...history, { role: "assistant", content: text }]));
      } catch (e) {
        setMessages(history.slice(0, -1));
        setInput(q);
        setError(e instanceof Error ? e.message : t("Asistan şu anda yanıt veremiyor."));
      } finally {
        setBusy(false);
      }
    },
    [ai, busy, consent, limitReached, messages, lang, t],
  );

  // Dışarıdan açma (bant, öneri soruları)
  useEffect(() => {
    const on = (e: Event) => {
      const q = (e as CustomEvent<{ question?: string }>).detail?.question;
      setOpen(true);
      track("assistant_open", { source: "band" });
      if (q) pending.current = q;
    };
    window.addEventListener(OPEN_EVENT, on);
    return () => window.removeEventListener(OPEN_EVENT, on);
  }, []);
  useEffect(() => {
    if (open && pending.current) {
      const q = pending.current;
      pending.current = null;
      void send(q);
    }
  }, [open, send]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    // Mobilde panel tam ekran: arkadaki sayfa kaymasın
    const mq = window.matchMedia("(max-width: 639px)");
    const prev = document.body.style.overflow;
    if (mq.matches) document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!mode) return null;

  const acceptConsent = (v: boolean) => {
    setConsent(v);
    setNeedConsent(false);
    try {
      sessionStorage.setItem(CONSENT_KEY, JSON.stringify(v));
    } catch {}
  };

  const reset = () => {
    setMessages([]);
    setError("");
    setInput("");
  };

  return (
    <>
      {!open && (
        <RevealOnScroll>
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            track("assistant_open", { source: "launcher" });
          }}
          className="ai-neon ai-neon-soft fixed bottom-5 end-[5.5rem] z-40 flex h-14 w-14 items-center justify-center transition-[opacity,transform,box-shadow] duration-300 group-data-[hidden]/reveal:pointer-events-none group-data-[hidden]/reveal:translate-y-4 group-data-[hidden]/reveal:opacity-0 sm:end-[12rem] md:bottom-8 md:end-[12.75rem] md:group-data-[hidden]/reveal:pointer-events-auto md:group-data-[hidden]/reveal:translate-y-0 md:group-data-[hidden]/reveal:opacity-100"
          aria-haspopup="dialog"
          aria-label={ai ? t("Yapay zekâya sorun") : t("Akıllı asistana sorun")}
          title={ai ? t("Yapay zekâya sorun") : t("Akıllı asistana sorun")}
        >
          <span className="ai-orb h-5 w-5" aria-hidden="true" />
        </button>
        </RevealOnScroll>
      )}

      {open && (
        <div
          role="dialog"
          aria-label={t("Kanca İnşaat soru-cevap asistanı")}
          className="bg-night ai-grid fixed inset-0 z-50 flex flex-col shadow-[0_0_60px_-12px_var(--neon-violet)] sm:inset-auto sm:bottom-6 sm:end-6 sm:h-[min(40rem,calc(100dvh-3rem))] sm:w-[25rem] sm:border sm:border-[var(--neon-cyan)]/40"
        >
          {/* Başlık */}
          <div className="flex items-center gap-3 border-b border-[var(--neon-cyan)]/30 px-4 py-3 shadow-[0_6px_24px_-12px_var(--neon-cyan)]">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center" aria-hidden="true">
              <span className="ai-orb h-7 w-7" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-serif text-xl font-semibold leading-tight">{t("Kanca Asistan")}</p>
              <p className="ai-glow text-xs uppercase tracking-[0.14em]">{ai ? t("Yapay zekâ · çevrimiçi") : t("Çevrimiçi")}</p>
            </div>
            {messages.length > 0 && (
              <button type="button" onClick={reset} disabled={busy} className="min-h-11 px-2 text-sm text-stone-600 underline-offset-4 hover:text-gilt hover:underline disabled:opacity-50">
                {t("Yeni sohbet")}
              </button>
            )}
            <button type="button" onClick={() => setOpen(false)} className="flex h-11 w-11 items-center justify-center text-fg hover:text-gilt" aria-label={t("Asistanı kapat")}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>

          {/* Mesajlar */}
          <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-5" aria-live="polite">
            <Bubble role="assistant">
              {ai
                ? t("Merhaba, Kanca İnşaat'ın yapay zekâ asistanıyım. Kentsel dönüşüm süreci, haklarınız, destekler ve projelerimiz hakkında sitedeki bilgilerle yanıt veririm.")
                : t("Merhaba! Kentsel dönüşüm süreci, haklarınız, destekler ya da projelerimiz hakkında sorunuzu yazın; bilgi bankamızdaki yanıtı hemen getireyim.")}
            </Bubble>
            {messages.length === 0 && (
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <button key={s} type="button" onClick={() => void send(t(s))} className="min-h-11 border border-[var(--neon-cyan)]/30 bg-surface/70 px-3 py-2 text-start text-[15px] leading-snug text-fg transition-[border-color,box-shadow] hover:border-[var(--neon-cyan)] hover:shadow-[0_0_16px_-6px_var(--neon-cyan)]">
                    {t(s)}
                  </button>
                ))}
              </div>
            )}
            {messages.map((m, i) => (
              <Bubble key={i} role={m.role}>
                {m.role === "assistant" ? (
                  m.content ? <Markdown text={m.content} onNavigate={() => window.matchMedia("(max-width: 639px)").matches && setOpen(false)} /> : <Typing />
                ) : (
                  m.content
                )}
              </Bubble>
            ))}
            {limitReached && !busy && (
              <p className="text-[15px] text-stone-600">
                {t("Bu sohbette soru sınırına ulaşıldı.")}{" "}
                <Link href={L("/teklif-al/")} className="text-accent underline">{t("Ücretsiz ön analiz isteyin")}</Link>
                {" · "}
                <Link href={L("/iletisim/")} className="text-accent underline">{t("Bizi arayın")}</Link>
              </p>
            )}
            {error && <p className="text-[15px] text-stone-700" role="alert">{error}</p>}
          </div>

          {/* Giriş */}
          <form
            className="border-t border-[var(--neon-cyan)]/25 bg-night/90 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3"
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
          >
            {ai && !consent && (
              <label className={`mb-3 flex items-start gap-3 text-[13px] leading-snug text-stone-600 ${needConsent ? "outline outline-1 outline-offset-4 outline-[var(--color-gilt)]" : ""}`}>
                <input type="checkbox" checked={consent} onChange={(e) => acceptConsent(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--navy-800)]" />
                <span>
                  {t("Mesajlarımın yanıtlanması için yurt dışındaki yapay zekâ hizmet sağlayıcısına aktarılmasına KVKK kapsamında açık rıza veriyorum.")}{" "}
                  <Link href={L("/kvkk/")} className="text-accent underline">KVKK</Link>
                </span>
              </label>
            )}
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    void send(input);
                  }
                }}
                rows={1}
                maxLength={LIMITS.userChars}
                disabled={limitReached}
                placeholder={t("Sorunuzu yazın…")}
                aria-label={t("Sorunuz")}
                className="max-h-32 min-h-12 flex-1 resize-none border border-[var(--neon-cyan)]/30 bg-surface px-3 py-3 text-[17px] leading-snug text-fg placeholder:text-stone-500 focus:border-[var(--neon-cyan)] focus:shadow-[0_0_18px_-6px_var(--neon-cyan)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy || !input.trim() || limitReached}
                className="btn ai-neon !min-h-12 !px-4 !py-3 disabled:opacity-50"
                aria-label={t("Gönder")}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="dir-arrow">
                  <path d="M4 12h15M13 6l6 6-6 6" />
                </svg>
              </button>
            </div>
            <p className="mt-2 text-xs leading-snug text-stone-600">
              {ai
                ? t("Yanıtlar yapay zekâ ile üretilir, hatalı olabilir; kesin bilgi için ekibimizle görüşün. Kimlik no, sağlık gibi kişisel bilgilerinizi yazmayın.")
                : t("Yanıtlar sitemizdeki genel bilgilerdir; binanıza özel değerlendirme için ekibimizle görüşün. Kişisel bilgilerinizi yazmayın.")}
            </p>
          </form>
        </div>
      )}
    </>
  );
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Yanıtı yazılıyormuş gibi kelime kelime gösterir; hareket azaltma tercihinde hemen tamamını. */
async function typeOut(answer: string, show: (text: string) => void) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    show(answer);
    return;
  }
  await sleep(500 + Math.random() * 400);
  // Bağlantı ve kalın yazı bütün parça olarak eklenir: yarım "[metin](/yo" görünmesin
  const parts = answer.match(/\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\)|\s+|[^\s*[]+|./g) ?? [answer];
  // Uzun yanıtlar da en çok ~4 saniyede biter
  const step = Math.max(1, Math.ceil(parts.length / 220));
  for (let i = step; i < parts.length; i += step) {
    show(parts.slice(0, i).join(""));
    await sleep(14 + Math.random() * 22);
  }
  show(answer);
}

function Bubble({ role, children }: { role: ChatMessage["role"]; children: ReactNode }) {
  return role === "user" ? (
    <div className="ms-10 border border-[var(--neon-violet)]/40 bg-raised px-4 py-3 text-[17px] leading-[1.6] text-fg">{children}</div>
  ) : (
    <div className="me-4 border-s-2 border-[var(--neon-cyan)] bg-surface/90 px-4 py-3 text-[17px] leading-[1.65] text-stone-800 shadow-[-6px_0_18px_-10px_var(--neon-cyan)]">{children}</div>
  );
}

function Typing() {
  const t = useT();
  return (
    <span className="inline-flex gap-1 py-2" aria-label={t("Yanıt yazılıyor")}>
      {[0, 1, 2].map((i) => (
        <span key={i} className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--neon-cyan)] shadow-[0_0_8px_var(--neon-cyan)]" style={{ animationDelay: `${i * 150}ms` }} />
      ))}
    </span>
  );
}


/* ---- Yanıt biçimi: yalnız **kalın**, "- " maddeler ve [metin](bağlantı). HTML yorumlanmaz. ---- */

const SITE_HOST = /^https?:\/\/(www\.)?kancainsaat\.com\.tr(?=\/|$)/i;

function Inline({ text, onNavigate }: { text: string; onNavigate: () => void }) {
  const parts: ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[1] !== undefined) {
      parts.push(<strong key={m.index} className="font-medium text-fg">{m[1]}</strong>);
    } else {
      const label = m[2];
      const href = m[3].replace(SITE_HOST, "") || "/";
      const cls = "text-accent underline underline-offset-[3px] decoration-1";
      if (href.startsWith("/") && !href.startsWith("//")) {
        parts.push(<Link key={m.index} href={href} onClick={onNavigate} className={cls}>{label}</Link>);
      } else if (/^(https:\/\/|tel:|mailto:)/i.test(href)) {
        parts.push(<a key={m.index} href={href} target="_blank" rel="noopener nofollow" className={cls}>{label}</a>);
      } else {
        parts.push(label);
      }
    }
    last = re.lastIndex;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

function Markdown({ text, onNavigate }: { text: string; onNavigate: () => void }) {
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  let para: string[] = [];
  const flushPara = () => {
    if (para.length) blocks.push(<p key={blocks.length}><Inline text={para.join(" ")} onNavigate={onNavigate} /></p>);
    para = [];
  };
  const flushList = () => {
    if (list.length)
      blocks.push(
        <ul key={blocks.length} className="space-y-1">
          {list.map((li, i) => (
            <li key={i} className="relative ps-4 before:absolute before:start-0 before:top-[0.8em] before:h-px before:w-2 before:bg-[var(--color-accent)]">
              <Inline text={li} onNavigate={onNavigate} />
            </li>
          ))}
        </ul>,
      );
    list = [];
  };
  for (const raw of text.split("\n")) {
    const line = raw.trim().replace(/^#{1,6}\s+/, "");
    const item = /^(?:[-*•]|\d+[.)])\s+(.*)$/.exec(line);
    if (item) {
      flushPara();
      list.push(item[1]);
    } else if (!line) {
      flushPara();
      flushList();
    } else {
      flushList();
      para.push(line);
    }
  }
  flushPara();
  flushList();
  return <div className="space-y-3">{blocks.map((b, i) => <Fragment key={i}>{b}</Fragment>)}</div>;
}
