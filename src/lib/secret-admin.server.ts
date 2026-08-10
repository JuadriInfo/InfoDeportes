// Lógica privada del panel oculto de InfoFiltro.
// No se expone ninguna ruta ni enlace: sólo se llega escribiendo la frase
// secreta en el buscador e introduciendo la clave correcta.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { SOURCES } from "./news";
import { PODCASTS } from "./podcasts";
import { PODCAST_STATUS_PREFIX } from "./podcast-status.server";

const PASSCODE = "280214";

export function checkPass(pass: string): boolean {
  return pass.trim() === PASSCODE;
}

export interface SecretStatus {
  id: string;
  name: string;
  kind: "news" | "podcast";
  category: string;
  ok: boolean;
  count: number;
  error: string | null;
  /** Código HTTP detectado en el mensaje de error (429, 403, 500…). */
  code: number | null;
  /** Vía usada en la última descarga (directa, proxy, caché…). */
  strategy: string | null;
  /** URL del feed, útil para diagnosticar a mano. */
  feed: string | null;
  fetchedAt: number | null;
  /** Fallos consecutivos acumulados (0 = funciona). */
  failStreak: number;
  /** Frecuencia actual de reintento en texto ("cada 15 min"). */
  retryEvery: string;
  /** Próximo reintento previsto. */
  nextRetryAt: number | null;
}


export interface SecretSubmission {
  name: string;
  url: string;
  kind: "news" | "podcast";
}

export interface SecretAdminData {
  statuses: SecretStatus[];
  submissions: SecretSubmission[];
}

// Extrae el código HTTP exacto del mensaje técnico ("HTTP 429", "429 Too Many…").
function httpCode(error: string | null): number | null {
  if (!error) return null;
  const m = error.match(/\b([1-5]\d{2})\b/);
  if (!m) return null;
  const n = Number(m[1]);
  return n >= 100 && n <= 599 ? n : null;
}

export async function loadSecretAdminData(): Promise<SecretAdminData> {
  const { retryDelayMs, retryLabel } = await import("./ingest.server");
  const { data: statusRows } = await supabaseAdmin
    .from("feed_sources_status")
    .select("source_id, ok, count, error, strategy, fetched_at, fail_streak, next_retry_at");
  const byId = new Map((statusRows ?? []).map((r) => [String(r.source_id), r]));

  const build = (
    key: string,
    id: string,
    name: string,
    kind: "news" | "podcast",
    category: string,
    feed: string | null,
  ): SecretStatus => {
    const r = byId.get(key) as Record<string, unknown> | undefined;
    const error = r ? ((r["error"] as string | null) ?? null) : "Sin comprobar todavía";
    const failStreak = Number(r?.["fail_streak"] ?? 0);
    const fetchedAt = r ? new Date(String(r["fetched_at"])).getTime() : null;
    const nextRaw = r?.["next_retry_at"];
    return {
      id,
      name,
      kind,
      category,
      ok: Boolean(r?.["ok"]),
      count: Number(r?.["count"] ?? 0),
      error,
      code: httpCode(error),
      strategy: r ? ((r["strategy"] as string | null) ?? null) : null,
      feed,
      fetchedAt,
      failStreak,
      retryEvery: retryLabel(failStreak, kind === "news" ? id : undefined),
      nextRetryAt: nextRaw
        ? new Date(String(nextRaw)).getTime()
        : fetchedAt
          ? fetchedAt + retryDelayMs(failStreak, kind === "news" ? id : undefined)
          : null,
    };
  };


  const statuses: SecretStatus[] = [
    ...SOURCES.map((s) => build(s.id, s.id, s.name, "news", s.category, s.feed)),
    ...PODCASTS.map((p) =>
      build(
        PODCAST_STATUS_PREFIX + p.id,
        p.id,
        p.name,
        "podcast",
        p.category,
        (p as { feed?: string }).feed ?? null,
      ),
    ),
  ];

  // Sólo la dirección y el nombre de la fuente: ningún dato personal.
  const { data: subs } = await supabaseAdmin
    .from("user_source_submissions")
    .select("kind, url, name, host")
    .order("created_at", { ascending: false })
    .limit(300);

  const submissions: SecretSubmission[] = (subs ?? []).map((r) => ({
    name: String(r.name || r.host || r.url),
    url: String(r.url),
    kind: (r.kind === "podcast" ? "podcast" : "news") as "news" | "podcast",
  }));

  return { statuses, submissions };
}

export interface RepairResult {
  id: string;
  kind: "news" | "podcast";
  ok: boolean;
  error: string | null;
  code: number | null;
  attempts: number;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Reintento con solución automática: hasta 3 intentos con espera creciente.
// Ante un 429 la espera es mayor, porque el medio pide reducir el ritmo.
export async function repairOne(
  kind: "news" | "podcast",
  id: string,
  maxAttempts = 3,
): Promise<RepairResult> {
  let last: { ok: boolean; error: string | null } = { ok: false, error: null };
  let attempts = 0;

  for (let i = 0; i < maxAttempts; i++) {
    attempts++;
    try {
      if (kind === "podcast") {
        const { checkPodcast } = await import("./podcast-status.server");
        const r = await checkPodcast(id);
        last = { ok: r.ok, error: r.error };
      } else {
        const { ingestSource } = await import("./ingest.server");
        const r = await ingestSource(id, true);
        last = { ok: r.ok, error: r.error };
      }
    } catch (e) {
      last = { ok: false, error: e instanceof Error ? e.message : "Error desconocido" };
    }
    if (last.ok) break;
    if (i < maxAttempts - 1) {
      const code = httpCode(last.error);
      await wait(code === 429 ? 4000 * (i + 1) : 1500 * (i + 1));
    }
  }

  return { id, kind, ok: last.ok, error: last.error, code: httpCode(last.error), attempts };
}

// Repara automáticamente todas las fuentes en rojo, en tandas pequeñas.
export async function repairAllFailing(): Promise<RepairResult[]> {
  const { statuses } = await loadSecretAdminData();
  const failing = statuses.filter((s) => !s.ok);
  const out: RepairResult[] = [];
  const BATCH = 2;
  for (let i = 0; i < failing.length; i += BATCH) {
    const batch = failing.slice(i, i + BATCH);
    const settled = await Promise.allSettled(batch.map((s) => repairOne(s.kind, s.id, 2)));
    settled.forEach((r, j) =>
      out.push(
        r.status === "fulfilled"
          ? r.value
          : {
              id: batch[j]!.id,
              kind: batch[j]!.kind,
              ok: false,
              error: "Fallo inesperado",
              code: null,
              attempts: 1,
            },
      ),
    );
  }
  return out;
}

export async function recheckOne(kind: "news" | "podcast", id: string) {
  const r = await repairOne(kind, id);
  return { ok: r.ok, error: r.error, code: r.code, attempts: r.attempts };
}
