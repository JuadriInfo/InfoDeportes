import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Episode } from "./podcasts";

// Descarga en tandas pequeñas: así no se lanzan decenas de peticiones a la vez
// (causa de bloqueos) y un programa que falle nunca tumba a los demás.
async function inBatches(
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

export const getEpisodes = createServerFn({ method: "GET" })
  .inputValidator((data) =>
    z.object({ podcastIds: z.array(z.string()).max(100) }).parse(data),
  )
  .handler(async ({ data }): Promise<Episode[]> => {
    const { PODCASTS } = await import("./podcasts");
    const valid = [...new Set(data.podcastIds)].filter((id) =>
      PODCASTS.some((p) => p.id === id),
    );
    if (valid.length === 0) return [];

    const { fetchEpisodes } = await import("./podcasts.server");
    return inBatches(valid.map((id) => () => fetchEpisodes(id, 15)));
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
          .max(20),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<Episode[]> => {
    if (data.feeds.length === 0) return [];
    const { fetchEpisodesFrom } = await import("./podcasts.server");
    const settled = await Promise.allSettled(
      data.feeds.map((f) => fetchEpisodesFrom(f.id, f.url, f.name, 15)),
    );
    return settled
      .flatMap((r) => (r.status === "fulfilled" ? r.value : []))
      .sort((a, b) => b.publishedAt - a.publishedAt);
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
