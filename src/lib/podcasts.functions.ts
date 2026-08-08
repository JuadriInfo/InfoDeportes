import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Episode } from "./podcasts";

// Lectura desde la caché interna: el móvil nunca descarga feeds de podcast.
export const getEpisodes = createServerFn({ method: "GET" })
  .inputValidator((data) =>
    z
      .object({
        podcastIds: z.array(z.string()).max(100),
        limit: z.number().int().min(1).max(400).default(200),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<Episode[]> => {
    const { PODCASTS } = await import("./podcasts");
    const valid = [...new Set(data.podcastIds)].filter((id) =>
      PODCASTS.some((p) => p.id === id),
    );
    if (valid.length === 0) return [];

    const { publicClient } = await import("./supabase-public.server");
    const supabase = publicClient();
    const read = async () =>
      supabase
        .from("podcast_episodes")
        .select("episode_key, podcast_id, title, description, audio, image, duration, published_at")
        .in("podcast_id", valid)
        .order("published_at", { ascending: false })
        .limit(data.limit);

    let { data: rows, error } = await read();
    if (error) {
      console.warn("[InfoFiltro] lectura de episodios falló:", error.message);
      return [];
    }

    // Arranque en frío: si la caché aún está vacía, se rellena al vuelo.
    if (!rows || rows.length === 0) {
      const { ingestPodcast } = await import("./podcast-ingest.server");
      const pending = PODCASTS.filter((p) => valid.includes(p.id)).slice(0, 12);
      await Promise.allSettled(
        pending.map((p) => ingestPodcast(p.id, p.feed, p.name, 15)),
      );
      ({ data: rows } = await read());
    }

    return (rows ?? []).map((r) => ({
      id: String(r.episode_key),
      podcastId: String(r.podcast_id),
      title: String(r.title),
      description: String(r.description ?? ""),
      publishedAt: new Date(String(r.published_at)).getTime(),
      audio: String(r.audio),
      ...(r.image ? { image: String(r.image) } : {}),
      ...(r.duration ? { duration: String(r.duration) } : {}),
    }));
  });




// Podcasts añadidos manualmente por el usuario (guardados sólo en su móvil).
export const getCustomEpisodes = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z
      .object({
        feeds: z
          .array(
            z.object({
              id: z.string().max(300),
              name: z.string().max(80),
              url: z.string().url().max(300),
            }),
          )
          .max(60),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<Episode[]> => {
    if (data.feeds.length === 0) return [];
    const { fetchEpisodesFrom, episodesInBatches } = await import("./podcasts.server");
    return episodesInBatches(
      data.feeds.map((f) => () => fetchEpisodesFrom(f.id, f.url, f.name, 15)),
    );

  });


// Ficha de un programa concreto: portada, título, descripción y su histórico
// de episodios (para la lista "episodios anteriores").
export const getPodcastShow = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z
      .object({
        podcastId: z.string().max(300),
        feedUrl: z.string().url().max(500).optional(),
        name: z.string().max(80).optional(),
        limit: z.number().int().min(1).max(300).default(150),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { PODCASTS } = await import("./podcasts");
    const known = PODCASTS.find((p) => p.id === data.podcastId);
    const feed = known?.feed ?? data.feedUrl;
    if (!feed) return null;
    const { loadShow } = await import("./podcasts.server");
    const result = await loadShow(
      data.podcastId,
      feed,
      known?.name ?? data.name ?? "Podcast",
      data.limit,
    );
    return {
      show: {
        ...result.show,
        publisher: known?.publisher ?? result.show.publisher ?? "",
      },
      episodes: result.episodes,
    };
  });
