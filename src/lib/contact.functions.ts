import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Buzón interno de InfoFiltro. La dirección nunca se expone en la interfaz.
const CONTACT_INBOX = "juadristudio@gmail.com";

export const sendContactMessage = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z
      .object({
        name: z.string().trim().min(1).max(80),
        email: z.string().trim().email().max(160),
        message: z.string().trim().min(5).max(2000),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("contact_messages").insert({
      name: data.name,
      email: data.email,
      message: data.message,
    });
    // El guardado es el respaldo: si falla, seguimos intentando el envío.
    const stored = !error;

    let delivered = false;

    // 1) Formspree (entrega garantizada a la bandeja de correo indicada).
    const formspree = process.env["FORMSPREE_ENDPOINT"];
    if (formspree) {
      try {
        const r = await fetch(formspree, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            name: data.name,
            email: data.email,
            message: data.message,
            _subject: `Contacto InfoFiltro — ${data.name}`,
            _replyto: data.email,
          }),
        });
        delivered = r.ok;
      } catch {
        // Se prueba el siguiente método.
      }
    }

    // 2) Resend, si hay clave configurada.
    const apiKey = process.env["RESEND_API_KEY"];
    if (!delivered && apiKey) {
      try {
        const r = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: "InfoFiltro <onboarding@resend.dev>",
            to: [CONTACT_INBOX],
            reply_to: data.email,
            subject: `Contacto InfoFiltro — ${data.name}`,
            text: `${data.name} <${data.email}>\n\n${data.message}`,
          }),
        });
        delivered = r.ok;
      } catch {
        // Sin entrega por correo.
      }
    }

    if (!stored && !delivered) return { ok: false as const, delivered: false };
    return { ok: true as const, delivered };
  });

