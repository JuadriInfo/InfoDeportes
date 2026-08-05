import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Episode } from "./podcasts";

export const getEpisodes = createServerFn({ method: "GET" })
  .inputValidator((data) =>
    z.object({ podcastIds: z.array(z.string()).max(20) }).parse(data),
  )
  .handler(async ({ data }): Promise<Episode[]> => {
    const { PODCASTS } = await import("./podcasts");
    const valid = [...new Set(data.podcastIds)].filter((id) =>
      PODCASTS.some((p) => p.id === id),
    );
    if (valid.length === 0) return [];

    const { fetchEpisodes } = await import("./podcasts.server");
    const settled = await Promise.allSettled(
      valid.map((id) => fetchEpisodes(id, 15)),
    );
    return settled
      .flatMap((r) => (r.status === "fulfilled" ? r.value : []))
      .sort((a, b) => b.publishedAt - a.publishedAt);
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
