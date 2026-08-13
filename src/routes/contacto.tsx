import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { sendContactMessage } from "@/lib/contact.functions";

export const Route = createFileRoute("/contacto")({
  head: () => ({
    meta: [
      { title: "Contacto — InfoFiltro" },
      {
        name: "description",
        content:
          "Escríbenos: sugerencias, fuentes nuevas o incidencias de la app InfoFiltro.",
      },
      { property: "og:title", content: "Contacto — InfoFiltro" },
      {
        property: "og:description",
        content:
          "Escríbenos: sugerencias, fuentes nuevas o incidencias de la app InfoFiltro.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ContactPage,
});

const schema = z.object({
  name: z.string().trim().min(1, "Escribe tu nombre").max(80),
  email: z.string().trim().email("Correo electrónico no válido").max(160),
  message: z.string().trim().min(5, "Escribe tu mensaje").max(2000),
});

function ContactPage() {
  const send = useServerFn(sendContactMessage);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse({ name, email, message });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revisa los datos");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const r = (await send({ data: parsed.data })) as { ok: boolean };
      if (r.ok) {

        setSent(true);
        setName("");
        setEmail("");
        setMessage("");
      } else {
        setError("No se pudo enviar. Inténtalo de nuevo en unos minutos.");
      }
    } catch {
      setError("No se pudo enviar. Inténtalo de nuevo en unos minutos.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-2xl px-4 pb-20 pt-8">
        <Link to="/" className="text-xs font-semibold text-accent-brand">
          ← Volver a InfoFiltro
        </Link>
        <h1 className="mt-4 text-2xl font-black tracking-tight">Contacto</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Cuéntanos qué mejorarías, qué fuente echas en falta o qué no te funciona. Te
          responderemos al correo que nos indiques.
        </p>
        <p className="mt-3 rounded-2xl border border-border bg-card p-3 text-sm">
          También puedes escribirnos directamente a:{" "}
          <a
            href="mailto:appinfofiltro@gmail.com"
            className="font-semibold text-accent-brand underline underline-offset-2"
          >
            appinfofiltro@gmail.com
          </a>
        </p>

        {sent ? (
          <div className="mt-6 rounded-2xl border border-accent-brand/40 bg-card p-6 text-center">
            <p className="text-sm font-semibold">¡Mensaje enviado!</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Gracias por escribirnos. Te contestaremos lo antes posible.
            </p>
            <Button onClick={() => setSent(false)} className="mt-4 rounded-full">
              Enviar otro mensaje
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-3">
            <div>
              <label htmlFor="c-name" className="mb-1 block text-xs font-semibold">
                Nombre
              </label>
              <Input
                id="c-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={80}
                autoComplete="name"
                className="h-11 rounded-2xl border-border bg-card"
              />
            </div>
            <div>
              <label htmlFor="c-email" className="mb-1 block text-xs font-semibold">
                Correo electrónico
              </label>
              <Input
                id="c-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                maxLength={160}
                autoComplete="email"
                className="h-11 rounded-2xl border-border bg-card"
              />
            </div>
            <div>
              <label htmlFor="c-msg" className="mb-1 block text-xs font-semibold">
                Mensaje
              </label>
              <textarea
                id="c-msg"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={2000}
                rows={7}
                className="w-full rounded-2xl border border-border bg-card p-3 text-sm outline-none focus:border-accent-brand/60"
              />
            </div>

            {error && <p className="text-xs font-semibold text-destructive">{error}</p>}

            <Button
              type="submit"
              disabled={busy}
              className="h-11 w-full rounded-full text-sm font-bold"
            >
              {busy ? "Enviando…" : "Enviar"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
