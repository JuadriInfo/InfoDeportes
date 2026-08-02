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

// Descarga un feed y guarda sus artículos en la tabla interna.
export async function ingestSource(sourceId: string, force = false): Promise<IngestResult> {
  const src = findSource(sourceId);
  const result = await fetchFeed(sourceId, force);

  if (result.ok && result.articles.length > 0) {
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
        published_at: new Date(a.publishedAt).toISOString(),
      }));
    // Deduplicado por URL dentro del propio lote.
    const unique = Array.from(new Map(rows.map((r) => [r.url, r])).values());
    const { error } = await supabaseAdmin
      .from("articles")
      .upsert(unique, { onConflict: "url" });
    if (error) console.warn(`[InfoFiltro] guardado "${sourceId}" falló:`, error.message);
  }

  const status: IngestResult = {
    sourceId,
    ok: result.ok,
    count: result.articles.length,
    strategy: result.strategy,
    error: result.error,
    fetchedAt: Date.now(),
  };

  await supabaseAdmin.from("feed_sources_status").upsert(
    {
      source_id: sourceId,
      ok: status.ok,
      count: status.count,
      strategy: status.strategy,
      error: status.error,
      fetched_at: new Date(status.fetchedAt).toISOString(),
    },
    { onConflict: "source_id" },
  );

  return status;
}

// Descarga todas las fuentes de forma aislada: un fallo no bloquea al resto.
export async function ingestAll(force = false): Promise<IngestResult[]> {
  const settled = await Promise.allSettled(
    SOURCES.map((s) => ingestSource(s.id, force)),
  );
  return settled.map((r, i) =>
    r.status === "fulfilled"
      ? r.value
      : {
          sourceId: SOURCES[i]!.id,
          ok: false,
          count: 0,
          strategy: null,
          error: "Fallo inesperado",
          fetchedAt: Date.now(),
        },
  );
}

// Limpieza: conserva sólo las noticias recientes para no crecer sin límite.
export async function pruneOldArticles(days = 7): Promise<void> {
  const cutoff = new Date(Date.now() - days * 86_400_000).toISOString();
  await supabaseAdmin.from("articles").delete().lt("published_at", cutoff);
}
