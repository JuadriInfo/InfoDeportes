import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Article } from "./news";

// Lectura pública desde la tabla interna: el navegador ya no descarga feeds.
async function publicClient() {
  const { createClient } = await import("@supabase/supabase-js");
  const url = process.env["SUPABASE_URL"]!;
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input: RequestInfo | URL, init?: RequestInit) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) {
          h.delete("Authorization");
        }
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

export const getArticles = createServerFn({ method: "GET" })
  .inputValidator((data) =>
    z.object({ sourceIds: z.array(z.string()).max(40) }).parse(data),
  )
  .handler(async ({ data }): Promise<Article[]> => {
    const { validIds } = await import("./feeds.server");
    const valid = validIds(data.sourceIds);
    if (valid.length === 0) return [];

    const supabase = await publicClient();
    const read = async () =>
      supabase
        .from("articles")
        .select("id, source_id, title, summary, url, image, featured, published_at")
        .in("source_id", valid)
        .order("published_at", { ascending: false })
        .limit(400);

    let { data: rows, error } = await read();
    if (error) {
      console.warn("[InfoFiltro] lectura de artículos falló:", error.message);
      return [];
    }

    // Arranque en frío: si aún no hay nada guardado, se rellena al vuelo.
    if (!rows || rows.length === 0) {
      const { ingestAll } = await import("./ingest.server");
      await ingestAll();
      ({ data: rows } = await read());
    }

    const { decodeEntities, upgradeImage } = await import("./feeds.server");
    return (rows ?? [])
      .map((r) => ({
        id: String(r.id),
        sourceId: String(r.source_id),
        title: decodeEntities(String(r.title)),
        summary: decodeEntities(String(r.summary ?? "")),
        publishedAt: new Date(String(r.published_at)).getTime(),
        url: String(r.url),
        image: upgradeImage((r.image as string | null) ?? undefined),
        featured: Boolean((r as Record<string, unknown>)["featured"]),
      }))
      // Orden cronológico estricto global: sin bloques por periódico.
      .sort((a, b) => b.publishedAt - a.publishedAt);
  });

export const getSourcesStatus = createServerFn({ method: "GET" })
  .inputValidator((data) =>
    z.object({ sourceIds: z.array(z.string()).max(40) }).parse(data),
  )
  .handler(async ({ data }) => {
    const { validIds } = await import("./feeds.server");
    const valid = validIds(data.sourceIds);
    // La tabla de estado es interna (solo el panel de administración la ve al
    // completo). Aquí se lee en el servidor y se devuelve una versión reducida:
    // sin estrategias de descarga, cachés ni mensajes de error internos.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows } = await supabaseAdmin
      .from("feed_sources_status")
      .select("source_id, ok, count, fetched_at")
      .in("source_id", valid);

    const byId = new Map((rows ?? []).map((r) => [String(r.source_id), r]));
    return valid.map((id) => {
      const r = byId.get(id);
      return {
        sourceId: id,
        ok: Boolean(r?.ok),
        count: Number(r?.count ?? 0),
        strategy: null as string | null,
        error: r
          ? r.ok
            ? null
            : "No disponible ahora mismo"
          : "Sin datos todavía",
        fetchedAt: r ? new Date(String(r.fetched_at)).getTime() : Date.now(),
      };
    });
  });


export const retrySource = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ sourceId: z.string() }).parse(data))
  .handler(async ({ data }) => {
    const { validIds } = await import("./feeds.server");
    const [valid] = validIds([data.sourceId]);
    if (!valid) throw new Error("Fuente desconocida");
    const { ingestSource } = await import("./ingest.server");
    const r = await ingestSource(valid, true);
    // Respuesta sin detalles internos (estrategia de descarga o error técnico).
    return {
      sourceId: r.sourceId,
      ok: r.ok,
      count: r.count,
      strategy: null as string | null,
      error: r.ok ? null : "No disponible ahora mismo",
      fetchedAt: r.fetchedAt,
    };
  });


// Fuentes que el usuario añade a mano: no se guardan en la base de datos,
// se descargan al vuelo con el mismo motor anti-bloqueo.
export const getCustomArticles = createServerFn({ method: "POST" })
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
  .handler(async ({ data }): Promise<Article[]> => {
    if (data.feeds.length === 0) return [];
    const { fetchFeedFrom } = await import("./feeds.server");
    const settled = await Promise.allSettled(
      data.feeds.map((f) => fetchFeedFrom(f.id, f.url, f.url, f.name, false)),
    );
    return settled
      .flatMap((r) => (r.status === "fulfilled" && r.value.ok ? r.value.articles : []))
      .sort((a, b) => b.publishedAt - a.publishedAt);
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
