import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Registro anónimo de las fuentes que los usuarios añaden a mano.
// No se guarda ningún dato personal: sólo la dirección del feed, un nombre
// legible y cuántas personas la han añadido.
export const recordSubmission = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z
      .object({
        kind: z.enum(["news", "podcast"]),
        url: z.string().url().max(500),
        name: z.string().max(80).default(""),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const url = data.url.trim();
      let host = "";
      try {
        host = new URL(url).hostname.replace(/^www\./, "");
      } catch {
        host = "";
      }

      const { data: existing } = await supabaseAdmin
        .from("user_source_submissions")
        .select("id, count")
        .eq("kind", data.kind)
        .eq("url", url)
        .maybeSingle();

      if (existing) {
        await supabaseAdmin
          .from("user_source_submissions")
          .update({ count: Number(existing.count ?? 0) + 1 })
          .eq("id", existing.id);
      } else {
        await supabaseAdmin.from("user_source_submissions").insert({
          kind: data.kind,
          url,
          name: data.name.trim().slice(0, 80) || host,
          host,
        });
      }
      return { ok: true as const };
    } catch {
      // El registro es opcional: nunca debe romper la experiencia del usuario.
      return { ok: false as const };
    }
  });
