import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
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

function extractItems(sourceId: string, xml: string): Article[] {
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


async function fetchOne(sourceId: string): Promise<Article[]> {
  const src = findSource(sourceId);
  if (!src) return [];
  try {
    const res = await fetch(src.feed, {
      headers: {
        "user-agent": "Mozilla/5.0 InfoFiltro/1.0",
        accept: "application/rss+xml, application/atom+xml, application/xml;q=0.9, */*;q=0.8",
      },
      cache: "no-store",
      redirect: "follow",
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.warn(`[InfoFiltro] Feed "${src.name}" respondió ${res.status}`);
      return [];
    }
    const xml = await res.text();
    try {
      return extractItems(sourceId, xml);
    } catch (e) {
      console.warn(`[InfoFiltro] Error parseando "${src.name}":`, e);
      return [];
    }
  } catch (e) {
    console.warn(`[InfoFiltro] Feed "${src.name}" falló:`, e);
    return [];
  }
}

export const getArticles = createServerFn({ method: "GET" })
  .inputValidator((data) =>
    z.object({ sourceIds: z.array(z.string()).min(1).max(40) }).parse(data),
  )
  .handler(async ({ data }) => {
    // Solo ids que siguen existiendo en la lista actual (descarta fuentes eliminadas).
    const valid = [...new Set(data.sourceIds)].filter((id) => SOURCES.some((s) => s.id === id));
    // Cada fuente se resuelve de forma independiente: un fallo nunca bloquea al resto.
    const results = await Promise.allSettled(valid.map((id) => fetchOne(id)));
    const all = results
      .flatMap((r, i) => {
        if (r.status === "fulfilled") return r.value;
        console.warn(`[InfoFiltro] Fuente "${findSource(valid[i])?.name ?? valid[i]}" falló:`, r.reason);
        return [] as Article[];
      })
      .sort((a, b) => b.publishedAt - a.publishedAt);
    return all;

  });

export const getReadable = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({ url: z.string().url() }).parse(data))
  .handler(async ({ data }) => {
    // Use r.jina.ai reader — returns clean markdown of any article.
    try {
      const target = `https://r.jina.ai/${data.url}`;
      const res = await fetch(target, {
        headers: {
          "user-agent": "Mozilla/5.0 InfoFiltro/1.0",
          "x-return-format": "markdown",
        },
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) return { markdown: "", error: `No se pudo leer (${res.status})` };
      const markdown = await res.text();
      return { markdown, error: null as string | null };
    } catch (e) {
      return { markdown: "", error: "No se pudo leer el artículo." };
    }
  });
