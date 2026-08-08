import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { PODCASTS } from "./podcasts";
import { loadShow } from "./podcasts.server";
import { PODCAST_STATUS_PREFIX, type PodcastStatus } from "./podcast-status.server";

// Descarga los episodios de un programa EN EL SERVIDOR y los guarda en la
// tabla interna. La app nunca descarga feeds: sólo lee esta caché.
export async function ingestPodcast(
  podcastId: string,
  feedUrl: string,
  name: string,
  limit = 30,
): Promise<PodcastStatus> {
  let ok = false;
  let count = 0;
  let error: string | null = null;

  try {
    const { episodes } = await loadShow(podcastId, feedUrl, name, limit);
    count = episodes.length;
    ok = count > 0;
    if (!ok) error = "El feed no devolvió episodios";

    if (episodes.length > 0) {
      const rows = episodes.map((e) => ({
        podcast_id: podcastId,
        episode_key: `${podcastId}|${e.audio}`,
        title: e.title,
        description: e.description ?? "",
        audio: e.audio,
        image: e.image ?? null,
        duration: e.duration ?? null,
        published_at: new Date(e.publishedAt).toISOString(),
      }));
      const unique = Array.from(new Map(rows.map((r) => [r.episode_key, r])).values());
      const { error: dbError } = await supabaseAdmin
        .from("podcast_episodes")
        .upsert(unique, { onConflict: "episode_key" });
      if (dbError) console.warn(`[InfoFiltro] episodios "${podcastId}":`, dbError.message);
    }
  } catch (e) {
    error = e instanceof Error ? e.message : "Error desconocido";
  }

  const fetchedAt = Date.now();
  await supabaseAdmin.from("feed_sources_status").upsert(
    {
      source_id: PODCAST_STATUS_PREFIX + podcastId,
      ok,
      count,
      strategy: "podcast",
      error,
      fetched_at: new Date(fetchedAt).toISOString(),
    },
    { onConflict: "source_id" },
  );

  return { podcastId, ok, count, error, fetchedAt };
}

// Ingesta completa en tandas pequeñas: un feed caído no bloquea al resto y no
// se lanzan ráfagas de peticiones (evita bloqueos 429).
export async function ingestAllPodcasts(): Promise<PodcastStatus[]> {
  const out: PodcastStatus[] = [];
  const BATCH = 3;
  for (let i = 0; i < PODCASTS.length; i += BATCH) {
    const batch = PODCASTS.slice(i, i + BATCH);
    const settled = await Promise.allSettled(
      batch.map((p) => ingestPodcast(p.id, p.feed, p.name)),
    );
    settled.forEach((r, j) =>
      out.push(
        r.status === "fulfilled"
          ? r.value
          : {
              podcastId: batch[j]!.id,
              ok: false,
              count: 0,
              error: "Fallo inesperado",
              fetchedAt: Date.now(),
            },
      ),
    );
  }
  return out;
}

// Limpieza: se conserva sólo el histórico reciente.
export async function prunePodcastEpisodes(days = 30): Promise<void> {
  const cutoff = new Date(Date.now() - days * 86_400_000).toISOString();
  await supabaseAdmin.from("podcast_episodes").delete().lt("published_at", cutoff);
}
