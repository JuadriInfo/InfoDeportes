import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { createPortal } from "react-dom";
import { Menu, X, Shield, Info, Mail, ShieldCheck } from "lucide-react";

import { checkAdmin } from "@/lib/admin.functions";

/**
 * Menú lateral de InfoFiltro (icono de tres rayas a la izquierda del logo).
 * El acceso al panel de administración sólo aparece si la sesión activa
 * tiene permisos: se comprueba en el servidor, nunca en el navegador.
 */
export function AppMenu() {
  const [open, setOpen] = useState(false);
  const checkFn = useServerFn(checkAdmin);

  const access = useQuery({
    queryKey: ["admin-access"],
    queryFn: async (): Promise<{ admin: boolean }> => {
      // Sin sesión activa no llamamos al servidor: evitaría un error 401.
      const { supabase } = await import("@/integrations/supabase/client");
      const { data } = await supabase.auth.getSession();
      if (!data.session) return { admin: false };
      try {
        return (await checkFn({})) as { admin: boolean };
      } catch {
        return { admin: false };
      }
    },
    staleTime: 5 * 60_000,
    retry: false,
    enabled: open,
  });


  const items = [
    { to: "/privacy", label: "Política de privacidad", icon: Shield },
    { to: "/about", label: "Sobre InfoFiltro", icon: Info },
    { to: "/contacto", label: "Contacto", icon: Mail },
  ] as const;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Abrir menú"
        className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-border bg-card text-foreground hover:border-accent-brand/40"
      >
        <Menu className="h-5 w-5" />
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <nav className="relative flex h-full w-72 max-w-[85vw] flex-col border-r border-border bg-background">
            <div className="flex items-center justify-between border-b border-border px-4 py-4">
              <span className="text-xl font-black tracking-tight">
                <span className="text-foreground">Info</span>
                <span className="text-accent-brand">Filtro</span>
              </span>
              <button
                onClick={() => setOpen(false)}
                aria-label="Cerrar menú"
                className="rounded-full p-2 text-muted-foreground hover:bg-muted"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <ul className="flex-1 overflow-y-auto p-3">
              {items.map((it) => (
                <li key={it.to}>
                  <Link
                    to={it.to}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-semibold hover:bg-muted"
                  >
                    <it.icon className="h-4 w-4 text-accent-brand" />
                    {it.label}
                  </Link>
                </li>
              ))}
              {access.data?.admin && (
                <li>
                  <Link
                    to="/admin"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-semibold hover:bg-muted"
                  >
                    <ShieldCheck className="h-4 w-4 text-accent-brand" />
                    Panel de administración
                  </Link>
                </li>
              )}
            </ul>
          </nav>
          </div>,
          document.body,
        )}
    </>
  );
}
