import { createFileRoute } from "@tanstack/react-router";

// Endpoint público invocado periódicamente (cron) para refrescar la base de
// datos interna de noticias. No devuelve datos sensibles.
async function run() {
  const { ingestAll, pruneOldArticles } = await import("@/lib/ingest.server");
  const { checkAllPodcasts } = await import("@/lib/podcast-status.server");
  const results = await ingestAll();
  await pruneOldArticles();
  // Monitor de estado de los podcasts (visible sólo en el panel privado).
  const podcasts = await checkAllPodcasts().catch(() => []);
  return Response.json({
    ok: true,
    sources: results.length,
    okCount: results.filter((r) => r.ok).length,
    articles: results.reduce((n, r) => n + r.count, 0),
    podcasts: podcasts.length,
    podcastsFailing: podcasts.filter((p) => !p.ok).length,
    at: new Date().toISOString(),
  });
}


export const Route = createFileRoute("/api/public/hooks/ingest-feeds")({
  server: {
    handlers: {
      POST: async () => run(),
      GET: async () => run(),
    },
  },
});
