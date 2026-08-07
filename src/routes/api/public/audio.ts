import { createFileRoute } from "@tanstack/react-router";

// Proxy de audio ("antiseguro"): algunos servidores de podcast bloquean la
// reproducción directa desde el navegador (CORS, hotlinking o cabeceras).
// Este puente descarga el audio desde el servidor y lo reenvía al reproductor
// conservando el soporte de saltos (Range) para que suene sin cortes.

const BLOCKED_HOSTS =
  /^(localhost|127\.|0\.|10\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?)/i;

const HEADERS: Record<string, string> = {
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  accept: "audio/*,*/*;q=0.8",
  "accept-language": "es-ES,es;q=0.9",
};

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Range, Content-Type",
  "Access-Control-Expose-Headers": "Content-Length, Content-Range, Accept-Ranges",
};

async function proxy(request: Request): Promise<Response> {
  const target = new URL(request.url).searchParams.get("url") ?? "";
  let src: URL;
  try {
    src = new URL(target);
  } catch {
    return new Response("URL no válida", { status: 400, headers: CORS });
  }
  if (!/^https?:$/.test(src.protocol) || BLOCKED_HOSTS.test(src.hostname)) {
    return new Response("Origen no permitido", { status: 403, headers: CORS });
  }

  const range = request.headers.get("range");
  const upstream = await fetch(src.toString(), {
    method: request.method === "HEAD" ? "HEAD" : "GET",
    headers: { ...HEADERS, ...(range ? { range } : {}), referer: src.origin + "/" },
    redirect: "follow",
  });

  const headers = new Headers(CORS);
  for (const key of [
    "content-type",
    "content-length",
    "content-range",
    "accept-ranges",
    "cache-control",
  ]) {
    const v = upstream.headers.get(key);
    if (v) headers.set(key, v);
  }
  if (!headers.has("cache-control")) headers.set("cache-control", "public, max-age=300");

  return new Response(upstream.body, { status: upstream.status, headers });
}

export const Route = createFileRoute("/api/public/audio")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      HEAD: async ({ request }) => proxy(request),
      GET: async ({ request }) => proxy(request),
    },
  },
});
