import { createFileRoute } from "@tanstack/react-router";

// Endpoint público invocado periódicamente (cron) para refrescar la base de
// datos interna de noticias. No devuelve datos sensibles.
async function run() {
  const { ingestAll, pruneOldArticles } = await import("@/lib/ingest.server");
  const results = await ingestAll();
  await pruneOldArticles();
  return Response.json({
    ok: true,
    sources: results.length,
    okCount: results.filter((r) => r.ok).length,
    articles: results.reduce((n, r) => n + r.count, 0),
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
