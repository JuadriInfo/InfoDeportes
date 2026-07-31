import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const getArticles = createServerFn({ method: "GET" })
  .inputValidator((data) =>
    z.object({ sourceIds: z.array(z.string()).min(1).max(40) }).parse(data),
  )
  .handler(async ({ data }) => {
    const { fetchFeed, validIds } = await import("./feeds.server");
    const valid = validIds(data.sourceIds);
    const results = await Promise.allSettled(valid.map((id) => fetchFeed(id)));
    return results
      .flatMap((r) => (r.status === "fulfilled" ? r.value.articles : []))
      .sort((a, b) => b.publishedAt - a.publishedAt);
  });

export const getSourcesStatus = createServerFn({ method: "GET" })
  .inputValidator((data) =>
    z.object({ sourceIds: z.array(z.string()).min(1).max(40) }).parse(data),
  )
  .handler(async ({ data }) => {
    const { fetchFeed, validIds } = await import("./feeds.server");
    const valid = validIds(data.sourceIds);
    const results = await Promise.allSettled(valid.map((id) => fetchFeed(id)));
    return results.map((r, i) =>
      r.status === "fulfilled"
        ? {
            sourceId: r.value.sourceId,
            ok: r.value.ok,
            count: r.value.articles.length,
            strategy: r.value.strategy,
            error: r.value.error,
            fetchedAt: r.value.fetchedAt,
          }
        : {
            sourceId: valid[i],
            ok: false,
            count: 0,
            strategy: null,
            error: "Fallo inesperado",
            fetchedAt: Date.now(),
          },
    );
  });

export const retrySource = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ sourceId: z.string() }).parse(data))
  .handler(async ({ data }) => {
    const { fetchFeed } = await import("./feeds.server");
    const r = await fetchFeed(data.sourceId, true);
    return {
      sourceId: r.sourceId,
      ok: r.ok,
      count: r.articles.length,
      strategy: r.strategy,
      error: r.error,
      fetchedAt: r.fetchedAt,
    };
  });

export const getReadable = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({ url: z.string().url() }).parse(data))
  .handler(async ({ data }) => {
    try {
      const res = await fetch(`https://r.jina.ai/${data.url}`, {
        headers: {
          "user-agent": "Mozilla/5.0 InfoFiltro/1.0",
          "x-return-format": "markdown",
        },
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) return { markdown: "", error: `No se pudo leer (${res.status})` };
      const markdown = await res.text();
      return { markdown, error: null as string | null };
    } catch {
      return { markdown: "", error: "No se pudo leer el artículo." };
    }
  });
