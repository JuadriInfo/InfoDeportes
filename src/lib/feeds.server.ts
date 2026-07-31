import { XMLParser } from "fast-xml-parser";
import { SOURCES, findSource, type Article } from "./news";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  trimValues: true,
});

function stripHtml(input: string): string {
  return input
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function firstImage(html: string | undefined): string | undefined {
  if (!html) return undefined;
  const m = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  return m?.[1];
}

function asArray<T>(v: T | T[] | undefined): T[] {
  if (v == null) return [];
  return Array.isArray(v) ? v : [v];
}

function textOf(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "string") return v;
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    if (typeof o["#text"] === "string") return o["#text"] as string;
    if (typeof o["@_url"] === "string") return o["@_url"] as string;
  }
  return String(v);
}

function parseDate(v: unknown): number {
  const s = textOf(v);
  const t = Date.parse(s);
  return isNaN(t) ? Date.now() : t;
}

export function extractItems(sourceId: string, xml: string): Article[] {
  const doc = parser.parse(xml) as Record<string, any>;
  const items: any[] = [];
  const channel = doc?.rss?.channel;
  if (channel) items.push(...asArray(channel.item));
  const feed = doc?.feed;
  if (feed) items.push(...asArray(feed.entry));

  const out: Article[] = [];
  for (let idx = 0; idx < Math.min(items.length, 20); idx++) {
    const it = items[idx];
    try {
      const rawTitle = textOf(it.title);
      if (!rawTitle) continue;
      const desc = textOf(it.description ?? it.summary ?? it["content:encoded"] ?? it.content);
      const link =
        textOf(it.link?.["@_href"] ? it.link["@_href"] : it.link) ||
        textOf(it.guid) ||
        "";
      const enc = it.enclosure?.["@_url"];
      const media = it["media:content"]?.["@_url"] ?? it["media:thumbnail"]?.["@_url"];
      const image = enc || media || firstImage(desc);
      const publishedAt = parseDate(it.pubDate ?? it.published ?? it.updated);
      out.push({
        id: `${sourceId}-${idx}-${publishedAt}`,
        sourceId,
        title: stripHtml(rawTitle),
        summary: stripHtml(desc).slice(0, 320),
        publishedAt,
        url: typeof link === "string" ? link : String(link),
        image: typeof image === "string" ? image : undefined,
      });
    } catch {
      // Ítem corrupto: se ignora sin romper el resto del feed.
      continue;
    }
  }
  return out;
}

export type Strategy = "directo" | "proxy-allorigins" | "proxy-corsproxy" | "proxy-jina";

// Cadena de estrategias: descarga directa desde el servidor y, si falla
// (bloqueo por user-agent, TLS, 403, HTML en vez de XML...), se reintenta
// automáticamente a través de proxies intermediarios. Todo ocurre en el
// servidor, así que móviles y escritorio reciben siempre el mismo resultado.
const STRATEGIES: { id: Strategy; url: (feed: string) => string }[] = [
  { id: "directo", url: (f) => f },
  { id: "proxy-allorigins", url: (f) => `https://api.allorigins.win/raw?url=${encodeURIComponent(f)}` },
  { id: "proxy-corsproxy", url: (f) => `https://corsproxy.io/?url=${encodeURIComponent(f)}` },
  { id: "proxy-jina", url: (f) => `https://r.jina.ai/${f}` },
];

export interface FeedResult {
  sourceId: string;
  ok: boolean;
  articles: Article[];
  strategy: Strategy | null;
  error: string | null;
  fetchedAt: number;
}

function looksLikeFeed(body: string): boolean {
  const head = body.slice(0, 2000).toLowerCase();
  return head.includes("<rss") || head.includes("<feed") || head.includes("<rdf");
}

export async function fetchFeed(sourceId: string, force = false): Promise<FeedResult> {
  const src = findSource(sourceId);
  const base: FeedResult = {
    sourceId,
    ok: false,
    articles: [],
    strategy: null,
    error: null,
    fetchedAt: Date.now(),
  };
  if (!src) return { ...base, error: "Fuente desconocida" };

  let lastError = "Sin respuesta";
  for (const strategy of STRATEGIES) {
    try {
      const res = await fetch(strategy.url(src.feed), {
        headers: {
          "user-agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
          accept:
            "application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.9, */*;q=0.8",
        },
        cache: force ? "no-store" : "no-store",
        redirect: "follow",
        signal: AbortSignal.timeout(12_000),
      });
      if (!res.ok) {
        lastError = `HTTP ${res.status}`;
        console.warn(`[InfoFiltro] "${src.name}" (${strategy.id}) → ${lastError}`);
        continue;
      }
      const body = await res.text();
      if (!looksLikeFeed(body)) {
        lastError = "Respuesta no es un feed XML válido";
        console.warn(`[InfoFiltro] "${src.name}" (${strategy.id}) → ${lastError}`);
        continue;
      }
      const articles = extractItems(sourceId, body);
      if (articles.length === 0) {
        lastError = "Feed sin artículos";
        console.warn(`[InfoFiltro] "${src.name}" (${strategy.id}) → ${lastError}`);
        continue;
      }
      return {
        sourceId,
        ok: true,
        articles,
        strategy: strategy.id,
        error: null,
        fetchedAt: Date.now(),
      };
    } catch (e) {
      lastError =
        e instanceof Error
          ? e.name === "TimeoutError"
            ? "Tiempo de espera agotado"
            : e.message
          : "Error desconocido";
      console.warn(`[InfoFiltro] "${src.name}" (${strategy.id}) falló:`, lastError);
    }
  }
  return { ...base, error: lastError, fetchedAt: Date.now() };
}

export function validIds(ids: string[]): string[] {
  return [...new Set(ids)].filter((id) => SOURCES.some((s) => s.id === id));
}
