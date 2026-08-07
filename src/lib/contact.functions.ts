import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Buzón interno de InfoFiltro. La dirección nunca se expone en la interfaz.
const CONTACT_INBOX = "appinfofiltro@gmail.com";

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
    if (error) return { ok: false as const };

    // Aviso por correo al buzón interno si hay servicio configurado.
    const apiKey = process.env["RESEND_API_KEY"];
    if (apiKey) {
      try {
        await fetch("https://api.resend.com/emails", {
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
      } catch {
        // El correo es un extra: el mensaje ya queda guardado.
      }
    }
    return { ok: true as const };
  });
