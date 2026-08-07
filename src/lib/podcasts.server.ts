import { XMLParser } from "fast-xml-parser";
import { decodeEntities, upgradeImage, browserHeaders, fetchWithBackoff } from "./feeds.server";
import { findPodcast, type Episode } from "./podcasts";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  trimValues: true,
});

// Misma cadena anti-bloqueo que los feeds de texto: directo y, si falla,
// intermediarios públicos.
const STRATEGIES: Array<{ id: string; direct: boolean; build: (f: string) => string }> = [
  { id: "direct", direct: true, build: (f) => f },
  {
    id: "allorigins",
    direct: false,
    build: (f) => `https://api.allorigins.win/raw?url=${encodeURIComponent(f)}`,
  },
  {
    id: "corsproxy",
    direct: false,
    build: (f) => `https://corsproxy.io/?url=${encodeURIComponent(f)}`,
  },
  {
    id: "cors-lol",
    direct: false,
    build: (f) => `https://api.cors.lol/?url=${encodeURIComponent(f)}`,
  },
];

function asArray<T>(v: T | T[] | undefined): T[] {
  if (v == null) return [];
  return Array.isArray(v) ? v : [v];
}

function textOf(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "string") return v;
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    if (typeof o["#text"] === "string") return o["#text"];
  }
  return String(v);
}

function clean(input: string): string {
  return decodeEntities(input.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

export interface ShowInfo {
  podcastId: string;
  title: string;
  description: string;
  image?: string;
  publisher?: string;
}

export interface ShowResult {
  show: ShowInfo;
  episodes: Episode[];
}

export async function fetchEpisodes(podcastId: string, limit = 20): Promise<Episode[]> {
  const pod = findPodcast(podcastId);
  if (!pod) return [];
  return fetchEpisodesFrom(podcastId, pod.feed, pod.name, limit);
}

export async function fetchEpisodesFrom(
  podcastId: string,
  feedUrl: string,
  name: string,
  limit = 20,
): Promise<Episode[]> {
  return (await loadShow(podcastId, feedUrl, name, limit)).episodes;
}

// Descarga el feed y devuelve tanto la ficha del programa (portada, título y
// descripción) como su lista de episodios.
export async function loadShow(
  podcastId: string,
  feedUrl: string,
  name: string,
  limit = 20,
): Promise<ShowResult> {
  const empty: ShowResult = {
    show: { podcastId, title: name, description: "" },
    episodes: [],
  };

  let xml = "";
  let lastError = "";
  let lastHttpError: string | null = null;

  for (const strategy of STRATEGIES) {
    try {
      const headers = browserHeaders();
      if (strategy.direct) {
        try {
          const origin = new URL(feedUrl).origin;
          headers.referer = `${origin}/`;
          headers.origin = origin;
        } catch {}
      }
      const res = await fetchWithBackoff(strategy.build(feedUrl), {
        headers,
        cache: "no-store",
        redirect: "follow",
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) {
        lastError = `HTTP ${res.status} ${res.statusText}`.trim();
        lastHttpError = lastError;
        console.warn(`[InfoFiltro] podcast "${name}" (${strategy.id}) → ${lastError}`);
        continue;
      }
      const body = await res.text();
      if (!/<rss|<feed|<rdf/i.test(body.slice(0, 2000))) {
        lastError = "Respuesta no es un feed válido";
        console.warn(`[InfoFiltro] podcast "${name}" (${strategy.id}) → ${lastError}`);
        continue;
      }
      xml = body;
      break;
    } catch (e) {
      lastError = e instanceof Error ? e.message : "Error desconocido";
      console.warn(`[InfoFiltro] podcast "${name}" (${strategy.id}) falló:`, lastError);
    }
  }

  if (!xml) {
    if (lastError) throw new Error(lastHttpError ?? lastError);
    return empty;
  }

  const doc = parser.parse(xml) as Record<string, any>;
  const channel = doc?.rss?.channel ?? doc?.feed ?? doc?.["rdf:RDF"];
  const items: any[] = asArray(channel?.item ?? channel?.entry);
  const showImage =
    upgradeImage(
      channel?.["itunes:image"]?.["@_href"] ?? textOf(channel?.image?.url),
    ) ?? undefined;

  const show: ShowInfo = {
    podcastId,
    title: clean(textOf(channel?.title)) || name,
    description: clean(
      textOf(channel?.["itunes:summary"] ?? channel?.description ?? ""),
    ).slice(0, 900),
    image: showImage,
    publisher: clean(textOf(channel?.["itunes:author"] ?? "")) || undefined,
  };

  const out: Episode[] = [];
  for (let i = 0; i < items.length && out.length < limit; i++) {
    const it = items[i];
    try {
      const enclosure = asArray(it.enclosure).find((e: any) =>
        /audio|mpeg|mp3|m4a/i.test(String(e?.["@_type"] ?? e?.["@_url"] ?? "")),
      );
      const audio = String(enclosure?.["@_url"] ?? "");
      if (!audio.startsWith("http")) continue;
      const published = Date.parse(textOf(it.pubDate));
      out.push({
        id: `${podcastId}-${i}`,
        podcastId,
        title: clean(textOf(it.title)) || name,
        description: clean(
          textOf(it["itunes:summary"] ?? it.description ?? ""),
        ).slice(0, 400),
        publishedAt: isNaN(published) ? Date.now() : published,
        audio,
        image: upgradeImage(it["itunes:image"]?.["@_href"]) ?? showImage,
        duration: textOf(it["itunes:duration"]) || undefined,
      });
    } catch {
      continue;
    }
  }

  return { show, episodes: out.sort((a, b) => b.publishedAt - a.publishedAt) };
}

// Descarga en tandas pequeñas: evita ráfagas de peticiones y aísla los fallos,
// de modo que un programa caído nunca deja sin episodios a los demás.
export async function episodesInBatches(
  tasks: Array<() => Promise<Episode[]>>,
  size = 4,
): Promise<Episode[]> {
  const out: Episode[] = [];
  for (let i = 0; i < tasks.length; i += size) {
    const settled = await Promise.allSettled(tasks.slice(i, i + size).map((t) => t()));
    for (const r of settled) {
      if (r.status === "fulfilled") out.push(...r.value);
      else console.warn("[InfoFiltro] podcast sin episodios:", r.reason);
    }
  }
  return out.sort((a, b) => b.publishedAt - a.publishedAt);
}
