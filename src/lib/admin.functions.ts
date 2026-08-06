import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Único correo autorizado a administrar InfoFiltro.
const ADMIN_EMAIL = "juadristudio@gmail.com";

async function assertAdmin(context: {
  supabase: {
    from: (t: string) => {
      select: (c: string) => {
        eq: (
          c: string,
          v: string,
        ) => {
          eq: (c: string, v: string) => { maybeSingle: () => Promise<{ data: unknown }> };
        };
      };
    };
  };
  userId: string;
  claims: Record<string, unknown>;
}): Promise<void> {
  // Comprobación del rol con el cliente autenticado: las reglas de acceso solo
  // dejan ver al usuario sus propios roles, así que nadie puede suplantar a otro.
  const { data } = await context.supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", context.userId)
    .eq("role", "admin")
    .maybeSingle();
  if (data) return;

  // Alta inicial: el correo del propietario recibe el rol la primera vez.
  const email = String(context.claims["email"] ?? "").toLowerCase();
  if (email === ADMIN_EMAIL) {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin
      .from("user_roles")
      .upsert({ user_id: context.userId, role: "admin" }, { onConflict: "user_id,role" });
    return;
  }
  throw new Error("Acceso restringido");
}


export const checkAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    try {
      await assertAdmin(context as never);
      return { admin: true as const };
    } catch {
      return { admin: false as const };
    }
  });

export interface SubmissionRow {
  id: string;
  kind: "news" | "podcast";
  url: string;
  name: string;
  host: string;
  count: number;
  approved: boolean;
  createdAt: number;
}

export const listSubmissions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<SubmissionRow[]> => {
    await assertAdmin(context as never);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin
      .from("user_source_submissions")
      .select("id, kind, url, name, host, count, approved, created_at")
      .order("count", { ascending: false })
      .limit(300);
    return (data ?? []).map((r) => ({
      id: String(r.id),
      kind: (r.kind === "podcast" ? "podcast" : "news") as "news" | "podcast",
      url: String(r.url),
      name: String(r.name ?? ""),
      host: String(r.host ?? ""),
      count: Number(r.count ?? 0),
      approved: Boolean(r.approved),
      createdAt: new Date(String(r.created_at)).getTime(),
    }));
  });

export const approveSubmission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as never);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("user_source_submissions")
      .select("id, kind, url, name, host")
      .eq("id", data.id)
      .maybeSingle();
    if (!row) return { ok: false as const };

    await supabaseAdmin.from("official_sources").upsert(
      {
        kind: row.kind,
        url: row.url,
        name: String(row.name || row.host || row.url),
      },
      { onConflict: "kind,url" },
    );
    await supabaseAdmin
      .from("user_source_submissions")
      .update({ approved: true })
      .eq("id", data.id);
    return { ok: true as const };
  });

export const deleteSubmission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as never);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("user_source_submissions").delete().eq("id", data.id);
    return { ok: true as const };
  });

export interface ContactRow {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: number;
}

export const listContactMessages = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ContactRow[]> => {
    await assertAdmin(context as never);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin
      .from("contact_messages")
      .select("id, name, email, message, created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    return (data ?? []).map((r) => ({
      id: String(r.id),
      name: String(r.name ?? ""),
      email: String(r.email ?? ""),
      message: String(r.message ?? ""),
      createdAt: new Date(String(r.created_at)).getTime(),
    }));
  });

export const deleteContactMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as never);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("contact_messages").delete().eq("id", data.id);
    return { ok: true as const };
  });

export interface UnifiedStatus {
  id: string;
  name: string;
  kind: "news" | "podcast";
  category: string;
  ok: boolean;
  count: number;
  strategy: string | null;
  error: string | null;
  fetchedAt: number | null;
}

// Estado unificado de periódicos y podcasts (sólo visible en el panel privado).
export const adminStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<UnifiedStatus[]> => {
    await assertAdmin(context as never);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { SOURCES } = await import("./news");
    const { PODCASTS } = await import("./podcasts");
    const { PODCAST_STATUS_PREFIX } = await import("./podcast-status.server");

    const { data } = await supabaseAdmin
      .from("feed_sources_status")
      .select("source_id, ok, count, strategy, error, fetched_at");
    const byId = new Map((data ?? []).map((r) => [String(r.source_id), r]));

    const build = (
      key: string,
      id: string,
      name: string,
      kind: "news" | "podcast",
      category: string,
    ): UnifiedStatus => {
      const r = byId.get(key);
      return {
        id,
        name,
        kind,
        category,
        ok: Boolean(r?.ok),
        count: Number(r?.count ?? 0),
        strategy: (r?.strategy as string | null) ?? null,
        error: r ? ((r.error as string | null) ?? null) : "Sin comprobar todavía",
        fetchedAt: r ? new Date(String(r.fetched_at)).getTime() : null,
      };
    };

    return [
      ...SOURCES.map((s) => build(s.id, s.id, s.name, "news", s.category)),
      ...PODCASTS.map((p) =>
        build(PODCAST_STATUS_PREFIX + p.id, p.id, p.name, "podcast", p.category),
      ),
    ];
  });

export const adminRecheck = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({ kind: z.enum(["news", "podcast"]), id: z.string().max(100) }).parse(data),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context as never);
    if (data.kind === "podcast") {
      const { checkPodcast } = await import("./podcast-status.server");
      const r = await checkPodcast(data.id);
      return { ok: r.ok, error: r.error };
    }
    const { ingestSource } = await import("./ingest.server");
    const r = await ingestSource(data.id, true);
    return { ok: r.ok, error: r.error };
  });

export const adminRecheckAllPodcasts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context as never);
    const { checkAllPodcasts } = await import("./podcast-status.server");
    const results = await checkAllPodcasts();
    return { checked: results.length, failing: results.filter((r) => !r.ok).length };
  });
