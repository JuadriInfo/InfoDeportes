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
  fetchedAt: number | null;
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

export async function loadSecretAdminData(): Promise<SecretAdminData> {
  const { data: statusRows } = await supabaseAdmin
    .from("feed_sources_status")
    .select("source_id, ok, count, error, fetched_at");
  const byId = new Map((statusRows ?? []).map((r) => [String(r.source_id), r]));

  const build = (
    key: string,
    id: string,
    name: string,
    kind: "news" | "podcast",
    category: string,
  ): SecretStatus => {
    const r = byId.get(key);
    return {
      id,
      name,
      kind,
      category,
      ok: Boolean(r?.ok),
      count: Number(r?.count ?? 0),
      error: r ? ((r.error as string | null) ?? null) : "Sin comprobar todavía",
      fetchedAt: r ? new Date(String(r.fetched_at)).getTime() : null,
    };
  };

  const statuses: SecretStatus[] = [
    ...SOURCES.map((s) => build(s.id, s.id, s.name, "news", s.category)),
    ...PODCASTS.map((p) =>
      build(PODCAST_STATUS_PREFIX + p.id, p.id, p.name, "podcast", p.category),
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

export async function recheckOne(kind: "news" | "podcast", id: string) {
  if (kind === "podcast") {
    const { checkPodcast } = await import("./podcast-status.server");
    const r = await checkPodcast(id);
    return { ok: r.ok, error: r.error };
  }
  const { ingestSource } = await import("./ingest.server");
  const r = await ingestSource(id, true);
  return { ok: r.ok, error: r.error };
}
