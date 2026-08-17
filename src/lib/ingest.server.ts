import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { fetchFeed } from "./feeds.server";
import { SOURCES, findSource } from "./news";

export interface IngestResult {
  sourceId: string;
  ok: boolean;
  count: number;
  strategy: string | null;
  error: string | null;
  fetchedAt: number;
}

// Caché: no se vuelve a descargar una fuente que se refrescó con éxito hace
// menos de este tiempo (evita ráfagas y bloqueos por parte de los medios).
const FRESH_MS = 20 * 60 * 1000;
// Medios que bloquean con HTTP 429 (Público, AP, AFP, Kyodo, France 24…):
// se refrescan mucho más despacio y entre medias se sirve la copia guardada.
const FRESH_SLOW_MS = 45 * 60 * 1000;
// Agencias internacionales (AP, Reuters, AFP): sus cortafuegos penalizan las
// consultas frecuentes, así que arrancan directamente cada 4 h en lugar de 15 min.
export const SLOW_AGENCY_IDS = new Set(["ap", "reuters", "afp"]);
const AGENCY_BASE_MS = 4 * 3600_000;

// Reintentos inteligentes: la espera crece con los fallos consecutivos.
// 0-1 fallos → 15 min · 2-4 → 1 h · 5-9 → 3 h · 10 o más → 12 h.
export function retryDelayMs(failStreak: number, sourceId?: string): number {
  const base = sourceId && SLOW_AGENCY_IDS.has(sourceId) ? AGENCY_BASE_MS : 0;
  let ms = 15 * 60_000;
  if (failStreak >= 10) ms = 12 * 3600_000;
  else if (failStreak >= 5) ms = 3 * 3600_000;
  else if (failStreak >= 2) ms = 3600_000;
  return Math.min(12 * 3600_000, Math.max(base, ms));
}

export function retryLabel(failStreak: number, sourceId?: string): string {
  const ms = retryDelayMs(failStreak, sourceId);
  return ms >= 3600_000 ? `cada ${Math.round(ms / 3600_000)} h` : `cada ${Math.round(ms / 60_000)} min`;
}



// Día natural (AAAA-MM-DD) en la zona horaria española.
function madridDay(ts: number): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Madrid",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(ts));
}


interface StatusRow {
  ok: boolean;
  count: number;
  strategy: string | null;
  error: string | null;
  etag: string | null;
  lastModified: string | null;
  fetchedAt: number;
  failStreak: number;
}

async function readStatus(sourceId: string): Promise<StatusRow | null> {
  const { data } = await supabaseAdmin
    .from("feed_sources_status")
    .select("ok, count, strategy, error, etag, last_modified, fetched_at, fail_streak")
    .eq("source_id", sourceId)
    .maybeSingle();
  if (!data) return null;
  const row = data as Record<string, unknown>;
  return {
    ok: Boolean(row["ok"]),
    count: Number(row["count"] ?? 0),
    strategy: (row["strategy"] as string | null) ?? null,
    error: (row["error"] as string | null) ?? null,
    etag: (row["etag"] as string | null) ?? null,
    lastModified: (row["last_modified"] as string | null) ?? null,
    fetchedAt: new Date(String(row["fetched_at"])).getTime(),
    failStreak: Number(row["fail_streak"] ?? 0),
  };
}


// Descarga un feed y guarda sus artículos en la tabla interna.
export async function ingestSource(sourceId: string, force = false): Promise<IngestResult> {
  const src = findSource(sourceId);
  const prev = await readStatus(sourceId);
  const { isRateLimitProne, isCoolingDown } = await import("./feeds.server");
  const slow = src ? isRateLimitProne(src.feed) : false;
  const freshMs = SLOW_AGENCY_IDS.has(sourceId)
    ? AGENCY_BASE_MS
    : slow
      ? FRESH_SLOW_MS
      : FRESH_MS;
  const coolingDown = src ? isCoolingDown(src.feed) : false;
  const age = prev ? Date.now() - prev.fetchedAt : Infinity;
  // Copia guardada todavía válida (o host en cuarentena tras un 429): se sirve
  // desde la caché interna sin volver a molestar al medio.
  if (
    !force &&
    prev?.ok &&
    (age <= freshMs || (coolingDown && age <= 6 * 3600_000))
  ) {
    return {
      sourceId,
      ok: true,
      count: prev.count,
      strategy: prev.strategy,
      error: null,
      fetchedAt: prev.fetchedAt,
    };
  }

  // Espera tras un fallo: crece con los fallos consecutivos (15 min → 12 h).
  if (!force && prev && !prev.ok) {
    const wait = retryDelayMs(prev.failStreak, sourceId);
    if (age <= wait) {

      return {
        sourceId,
        ok: false,
        count: prev.count,
        strategy: prev.strategy ?? "cache",
        error: prev.error,
        fetchedAt: prev.fetchedAt,
      };
    }
  }


  const result = await fetchFeed(sourceId, force, {
    etag: prev?.etag ?? null,
    lastModified: prev?.lastModified ?? null,
  });

  // Fuentes marcadas como "sólo hoy" (El Confidencial, Público): se descartan
  // los artículos que no sean del día en curso en España, para que no
  // arrastren contenido desfasado desde el propio feed.
  if (src?.todayOnly && result.articles.length > 0) {
    const today = madridDay(Date.now());
    let fresh = result.articles.filter((a) => madridDay(a.publishedAt) === today);
    if (fresh.length === 0) {
      // Madrugada o feed lento: se admite lo publicado en las últimas 24 h.
      const cutoff = Date.now() - 86_400_000;
      fresh = result.articles.filter((a) => a.publishedAt >= cutoff);
    }
    result.articles = fresh;
  }

  let stored = result.notModified ? (prev?.count ?? 0) : result.articles.length;

  if (result.ok && !result.notModified && result.articles.length > 0) {

    const rows = result.articles
      .filter((a) => a.url)
      .map((a) => ({
        source_id: sourceId,
        source_name: src?.name ?? sourceId,
        category: src?.category ?? "Nacionales",
        title: a.title,
        summary: a.summary,
        url: a.url,
        image: a.image ?? null,
        featured: a.featured ?? false,
        published_at: new Date(a.publishedAt).toISOString(),
      }));
    // Deduplicado 1: por URL dentro del propio lote.
    let unique = Array.from(new Map(rows.map((r) => [r.url, r])).values());

    // Deduplicado 2: descarta las URLs ya guardadas en la base de datos.
    const { data: existing } = await supabaseAdmin
      .from("articles")
      .select("url")
      .in(
        "url",
        unique.map((r) => r.url),
      );
    const known = new Set((existing ?? []).map((r) => String(r.url)));
    // Si una noticia ya guardada pasa ahora a ser la principal del medio, se
    // marca como destacada (los destacados se acumulan, nunca se borran).
    const promote = unique.filter((r) => known.has(r.url) && r.featured).map((r) => r.url);
    if (promote.length > 0) {
      await supabaseAdmin.from("articles").update({ featured: true }).in("url", promote);
    }
    unique = unique.filter((r) => !known.has(r.url));

    if (unique.length > 0) {
      const { error } = await supabaseAdmin
        .from("articles")
        .upsert(unique, { onConflict: "url", ignoreDuplicates: true });
      if (error) console.warn(`[InfoFiltro] guardado "${sourceId}" falló:`, error.message);
    }
    stored = result.articles.length;
  }

  // Si la descarga falla pero quedan noticias guardadas, la portada puede
  // servir esa copia. El monitor conserva el fallo y su código HTTP exacto.
  const servedFromCache = !result.ok && Boolean(prev?.ok) && (prev?.count ?? 0) > 0;
  if (servedFromCache) stored = prev?.count ?? 0;

  const status: IngestResult = {
    sourceId,
    ok: result.ok,
    count: stored,
    strategy: servedFromCache ? (prev?.strategy ?? "cache") : result.strategy,
    error: result.error,
    fetchedAt: Date.now(),
  };

  // Contador de fallos consecutivos: se reinicia a 0 en cuanto la fuente se recupera.
  const failStreak = status.ok ? 0 : (prev?.failStreak ?? 0) + 1;

  await supabaseAdmin.from("feed_sources_status").upsert(
    {
      source_id: sourceId,
      ok: status.ok,
      count: status.count,
      strategy: status.strategy,
      error: status.error,
      etag: result.etag ?? prev?.etag ?? null,
      last_modified: result.lastModified ?? prev?.lastModified ?? null,
      fetched_at: new Date(status.fetchedAt).toISOString(),
      fail_streak: failStreak,
      next_retry_at: new Date(status.fetchedAt + retryDelayMs(failStreak, sourceId)).toISOString(),
    },
    { onConflict: "source_id" },
  );


  return status;
}

// Descarga todas las fuentes de forma aislada: un fallo no bloquea al resto.
// Se procesan en tandas pequeñas para no lanzar ráfagas simultáneas (causa
// habitual de los HTTP 429 en Google News, Público, AP, AFP, Kyodo…).
export async function ingestAll(force = false): Promise<IngestResult[]> {
  const out: IngestResult[] = [];
  const BATCH = 2;
  for (let i = 0; i < SOURCES.length; i += BATCH) {
    const batch = SOURCES.slice(i, i + BATCH);
    const settled = await Promise.allSettled(batch.map((s) => ingestSource(s.id, force)));
    settled.forEach((r, j) =>
      out.push(
        r.status === "fulfilled"
          ? r.value
          : {
              sourceId: batch[j]!.id,
              ok: false,
              count: 0,
              strategy: null,
              error: "Fallo inesperado",
              fetchedAt: Date.now(),
            },
      ),
    );
  }
  return out;
}

// Limpieza: conserva sólo las noticias recientes para no crecer sin límite.
export async function pruneOldArticles(days = 7): Promise<void> {
  const cutoff = new Date(Date.now() - days * 86_400_000).toISOString();
  await supabaseAdmin.from("articles").delete().lt("published_at", cutoff);
}
