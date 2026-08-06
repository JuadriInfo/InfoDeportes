import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { PODCASTS } from "./podcasts";
import { fetchEpisodes } from "./podcasts.server";

// Los podcasts comparten la tabla de estado con los periódicos usando el
// prefijo "pod:" en el identificador, de modo que el panel privado puede
// mostrar ambos tipos de fuente de forma unificada.
export const PODCAST_STATUS_PREFIX = "pod:";

export interface PodcastStatus {
  podcastId: string;
  ok: boolean;
  count: number;
  error: string | null;
  fetchedAt: number;
}

export async function checkPodcast(podcastId: string): Promise<PodcastStatus> {
  let ok = false;
  let count = 0;
  let error: string | null = null;
  try {
    const episodes = await fetchEpisodes(podcastId, 5);
    count = episodes.length;
    ok = count > 0;
    if (!ok) error = "El feed no devolvió episodios";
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

// Comprobación completa en tandas pequeñas: un feed caído no bloquea al resto.
export async function checkAllPodcasts(): Promise<PodcastStatus[]> {
  const out: PodcastStatus[] = [];
  const BATCH = 3;
  for (let i = 0; i < PODCASTS.length; i += BATCH) {
    const batch = PODCASTS.slice(i, i + BATCH);
    const settled = await Promise.allSettled(batch.map((p) => checkPodcast(p.id)));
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
