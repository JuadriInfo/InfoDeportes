import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Acceso privado — InfoFiltro" },
      {
        name: "description",
        content: "Acceso reservado a la administración de InfoFiltro.",
      },
      { property: "og:title", content: "Acceso privado — InfoFiltro" },
      {
        property: "og:description",
        content: "Acceso reservado a la administración de InfoFiltro.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/admin", replace: true });
    });
  }, [navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      if (mode === "up") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/admin` },
        });
        if (error) throw error;
        setMsg("Cuenta creada. Revisa tu correo para confirmarla y vuelve a entrar aquí.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: "/admin", replace: true });
      }
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "No se pudo completar la operación.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background px-4 py-16 text-foreground">
      <div className="mx-auto w-full max-w-sm">
        <h1 className="text-3xl font-black tracking-tight">
          <span className="text-foreground">Info</span>
          <span className="text-accent-brand">Filtro</span>
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">Acceso privado de administración.</p>

        <form onSubmit={submit} className="mt-6 space-y-3">
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Correo electrónico"
            autoComplete="email"
            required
            className="h-11 rounded-2xl"
          />
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Contraseña"
            autoComplete={mode === "up" ? "new-password" : "current-password"}
            required
            minLength={8}
            className="h-11 rounded-2xl"
          />
          <Button type="submit" disabled={busy} className="h-11 w-full rounded-2xl">
            {mode === "up" ? "Crear cuenta" : "Entrar"}
          </Button>
        </form>

        {msg && <p className="mt-3 text-sm text-muted-foreground">{msg}</p>}

        <button
          onClick={() => setMode(mode === "in" ? "up" : "in")}
          className="mt-4 text-xs font-semibold text-accent-brand"
        >
          {mode === "in" ? "Crear cuenta de administrador" : "Ya tengo cuenta"}
        </button>

        <div className="mt-8">
          <Link to="/" className="text-xs text-muted-foreground underline">
            Volver a InfoFiltro
          </Link>
        </div>
      </div>
    </div>
  );
}
