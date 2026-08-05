import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Traducción de respaldo: se usa sólo cuando el dispositivo no dispone del
// traductor integrado del navegador.
export const translateBatch = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z
      .object({ texts: z.array(z.string().max(1200)).max(60) })
      .parse(data),
  )
  .handler(async ({ data }): Promise<{ texts: string[] }> => {
    if (data.texts.length === 0) return { texts: [] };
    const key = process.env["LOVABLE_API_KEY"];
    if (!key) return { texts: data.texts };

    try {
      const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          authorization: `Bearer ${key}`,
          "content-type": "application/json",
        },
        signal: AbortSignal.timeout(25_000),
        body: JSON.stringify({
          model: "google/gemini-2.5-flash-lite",
          messages: [
            {
              role: "system",
              content:
                "Traduce al español de España cada elemento del array JSON recibido. No resumas, no interpretes, no añadas nada. Responde únicamente con un array JSON de cadenas del mismo tamaño y en el mismo orden.",
            },
            { role: "user", content: JSON.stringify(data.texts) },
          ],
        }),
      });
      if (!res.ok) return { texts: data.texts };
      const json = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const raw = json.choices?.[0]?.message?.content ?? "";
      const match = raw.match(/\[[\s\S]*\]/);
      if (!match) return { texts: data.texts };
      const parsed = JSON.parse(match[0]) as unknown;
      if (!Array.isArray(parsed) || parsed.length !== data.texts.length) {
        return { texts: data.texts };
      }
      return {
        texts: parsed.map((t, i) =>
          typeof t === "string" && t.trim() ? t : data.texts[i]!,
        ),
      };
    } catch {
      return { texts: data.texts };
    }
  });
