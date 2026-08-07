import { useEffect, useRef } from "react";
import { findSource, type Article } from "./news";

const SENT_KEY = "infofiltro.alerts.sent.v1";

// Palabras que identifican un aviso de máxima urgencia. Sólo se notifica si
// el titular contiene alguna de ellas y la noticia es muy reciente.
const CRITICAL = [
  "terremoto",
  "seísmo",
  "sismo",
  "tsunami",
  "alerta roja",
  "aviso rojo",
  "alerta máxima",
  "emergencia nacional",
  "estado de alarma",
  "estado de emergencia",
  "evacuación",
  "evacuan",
  "atentado",
  "explosión",
  "catástrofe",
  "temporal extremo",
  "dana",
  "huracán",
  "erupción",
  "incendio descontrolado",
  "alerta sanitaria",
  "última hora",
];

const MAX_AGE_MS = 3 * 60 * 60 * 1000;

function loadSent(): Set<string> {
  try {
    const raw = localStorage.getItem(SENT_KEY);
    const arr = raw ? (JSON.parse(raw) as unknown) : [];
    return new Set(Array.isArray(arr) ? (arr as string[]) : []);
  } catch {
    return new Set();
  }
}

function saveSent(s: Set<string>) {
  try {
    localStorage.setItem(SENT_KEY, JSON.stringify([...s].slice(-200)));
  } catch {}
}

export function isCritical(a: Article): boolean {
  if (Date.now() - a.publishedAt > MAX_AGE_MS) return false;
  const src = findSource(a.sourceId);
  // Prioridad: agencias y grandes cabeceras.
  if (src && src.category !== "Agencias" && src.category !== "Nacionales") return false;
  const text = `${a.title} ${a.summary}`.toLowerCase();
  return CRITICAL.some((k) => text.includes(k));
}

/** Pide permiso al navegador para mostrar notificaciones emergentes. */
export async function requestAlertPermission(): Promise<boolean> {
  try {
    if (typeof window === "undefined" || !("Notification" in window)) return false;
    if (Notification.permission === "granted") return true;
    if (Notification.permission === "denied") return false;
    const res = await Notification.requestPermission();
    return res === "granted";
  } catch {
    return false;
  }
}

/**
 * Vigila en segundo plano las noticias cargadas y lanza una notificación
 * emergente en el móvil cuando detecta un aviso crítico nuevo.
 */
export function useCriticalAlerts(articles: Article[], enabled: boolean) {
  const sentRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!enabled) return;
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission !== "granted") return;
    if (!sentRef.current) sentRef.current = loadSent();
    const sent = sentRef.current;

    const pending = articles.filter((a) => isCritical(a) && !sent.has(a.url));
    if (pending.length === 0) return;

    for (const a of pending.slice(0, 3)) {
      sent.add(a.url);
      try {
        const src = findSource(a.sourceId);
        const n = new Notification(`⚠️ ${src?.name ?? "InfoFiltro"}`, {
          body: a.title,
          icon: "/icon-192.png",
          tag: a.url,
        });
        n.onclick = () => {
          window.open(a.url, "_blank", "noopener,noreferrer");
          n.close();
        };
      } catch {}
    }
    saveSent(sent);
  }, [articles, enabled]);
}
