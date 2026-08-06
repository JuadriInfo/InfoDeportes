import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { CheckCircle2, XCircle, RefreshCw, Trash2, ShieldCheck } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  checkAdmin,
  listSubmissions,
  approveSubmission,
  deleteSubmission,
  adminStatus,
  adminRecheck,
  adminRecheckAllPodcasts,
  listContactMessages,
  deleteContactMessage,
  type SubmissionRow,
  type UnifiedStatus,
  type ContactRow,
} from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Panel privado — InfoFiltro" },
      { name: "description", content: "Administración interna de fuentes de InfoFiltro." },
      { property: "og:title", content: "Panel privado — InfoFiltro" },
      {
        property: "og:description",
        content: "Administración interna de fuentes de InfoFiltro.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"sources" | "status" | "contact">("sources");

  const checkFn = useServerFn(checkAdmin);
  const access = useQuery({
    queryKey: ["admin-access"],
    queryFn: () => checkFn({}) as Promise<{ admin: boolean }>,
    staleTime: 60_000,
  });

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  if (access.isLoading) {
    return <div className="p-8 text-sm text-muted-foreground">Comprobando acceso…</div>;
  }

  if (!access.data?.admin) {
    return (
      <div className="mx-auto max-w-md p-8 text-center">
        <h1 className="text-lg font-bold">Acceso restringido</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Esta sección es privada. Tu cuenta no tiene permisos de administración.
        </p>
        <Button onClick={signOut} className="mt-4 rounded-2xl">
          Cerrar sesión
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-3xl px-4 pb-24 pt-6">
        <header className="mb-5 flex items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight">
              <ShieldCheck className="h-6 w-6 text-accent-brand" />
              Panel privado
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Sólo visible para la administración de InfoFiltro.
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-2">
            <Link
              to="/"
              className="rounded-2xl border border-border bg-card px-3 py-2 text-xs font-semibold"
            >
              Ir a la app
            </Link>
            <button onClick={signOut} className="text-xs text-muted-foreground underline">
              Cerrar sesión
            </button>
          </div>
        </header>

        <div className="mb-5 flex gap-2">
          {(
            [
              ["sources", "Fuentes de usuarios"],
              ["status", "Estado de fuentes"],
              ["contact", "Mensajes"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={
                "rounded-2xl border px-3 py-2 text-xs font-semibold " +
                (tab === key
                  ? "border-accent-brand bg-accent-brand/10 text-accent-brand"
                  : "border-border bg-card text-muted-foreground")
              }
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "sources" ? (
          <SubmissionsPanel />
        ) : tab === "status" ? (
          <StatusPanel />
        ) : (
          <ContactPanel />
        )}
      </div>
    </div>
  );
}

function SubmissionsPanel() {
  const listFn = useServerFn(listSubmissions);
  const approveFn = useServerFn(approveSubmission);
  const deleteFn = useServerFn(deleteSubmission);
  const [busy, setBusy] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<SubmissionRow | null>(null);

  const q = useQuery({
    queryKey: ["admin-submissions"],
    queryFn: () => listFn({}) as Promise<SubmissionRow[]>,
  });

  const rows = q.data ?? [];

  const act = async (fn: () => Promise<unknown>, id: string) => {
    setBusy(id);
    try {
      await fn();
      await q.refetch();
    } finally {
      setBusy(null);
    }
  };

  if (q.isLoading) return <p className="text-sm text-muted-foreground">Cargando…</p>;

  if (rows.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
        Todavía no hay fuentes añadidas por usuarios.
      </p>
    );
  }

  return (
    <>
      <ul className="space-y-2">
        {rows.map((r) => (
          <li key={r.id} className="rounded-2xl border border-border bg-card p-3">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  <span className="text-accent-brand">
                    {r.kind === "podcast" ? "Podcast" : "Periódico"}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{r.count} usuario(s)</span>
                  {r.approved && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-accent-brand">Oficial</span>
                    </>
                  )}
                </div>
                <p className="mt-0.5 truncate text-sm font-semibold">{r.name || r.host}</p>
                <p className="truncate text-xs text-muted-foreground">{r.url}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {!r.approved && (
                  <Button
                    size="sm"
                    disabled={busy === r.id}
                    onClick={() => act(() => approveFn({ data: { id: r.id } }), r.id)}
                    className="rounded-full text-xs"
                  >
                    Aprobar
                  </Button>
                )}
                <button
                  onClick={() => setPendingDelete(r)}
                  aria-label="Eliminar"
                  className="rounded-full p-2 text-muted-foreground hover:bg-muted"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {pendingDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6">
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-5">
            <h3 className="text-sm font-bold">¿Eliminar esta fuente enviada?</h3>
            <p className="mt-1 text-xs text-muted-foreground">{pendingDelete.url}</p>
            <div className="mt-4 flex gap-2">
              <Button
                variant="secondary"
                className="flex-1 rounded-2xl"
                onClick={() => setPendingDelete(null)}
              >
                No
              </Button>
              <Button
                className="flex-1 rounded-2xl"
                onClick={() => {
                  const id = pendingDelete.id;
                  setPendingDelete(null);
                  void act(() => deleteFn({ data: { id } }), id);
                }}
              >
                Sí, eliminar
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function StatusPanel() {
  const statusFn = useServerFn(adminStatus);
  const recheckFn = useServerFn(adminRecheck);
  const recheckPodcastsFn = useServerFn(adminRecheckAllPodcasts);
  const [busy, setBusy] = useState<string | null>(null);
  const [filter, setFilter] = useState("");

  const q = useQuery({
    queryKey: ["admin-status"],
    queryFn: () => statusFn({}) as Promise<UnifiedStatus[]>,
  });

  const rows = useMemo(() => {
    const needle = filter.trim().toLowerCase();
    const all = q.data ?? [];
    const filtered = needle
      ? all.filter((r) => `${r.name} ${r.id} ${r.category}`.toLowerCase().includes(needle))
      : all;
    // Primero lo que falla.
    return [...filtered].sort((a, b) => Number(a.ok) - Number(b.ok) || a.name.localeCompare(b.name, "es"));
  }, [q.data, filter]);

  const failing = rows.filter((r) => !r.ok).length;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filtrar fuentes"
          className="h-10 w-48 rounded-2xl"
        />
        <Button
          variant="secondary"
          className="h-10 rounded-2xl text-xs"
          disabled={busy === "all"}
          onClick={async () => {
            setBusy("all");
            try {
              await recheckPodcastsFn({});
              await q.refetch();
            } finally {
              setBusy(null);
            }
          }}
        >
          Comprobar todos los podcasts
        </Button>
        <span className="text-xs text-muted-foreground">{failing} con problemas</span>
      </div>

      {q.isLoading ? (
        <p className="text-sm text-muted-foreground">Cargando estado…</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((r) => (
            <li
              key={`${r.kind}-${r.id}`}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3"
            >
              {r.ok ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-accent-brand" />
              ) : (
                <XCircle className="h-5 w-5 shrink-0 text-destructive" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{r.name}</p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {r.kind === "podcast" ? "Podcast" : "Periódico"} · {r.category} ·{" "}
                  {r.count} elementos
                  {r.strategy ? ` · ${r.strategy}` : ""}
                  {r.error ? ` · ${r.error}` : ""}
                </p>
              </div>
              <button
                aria-label="Reintentar"
                disabled={busy === r.id}
                onClick={async () => {
                  setBusy(r.id);
                  try {
                    await recheckFn({ data: { kind: r.kind, id: r.id } });
                    await q.refetch();
                  } finally {
                    setBusy(null);
                  }
                }}
                className="shrink-0 rounded-full p-2 text-muted-foreground hover:bg-muted"
              >
                <RefreshCw className={"h-4 w-4 " + (busy === r.id ? "animate-spin" : "")} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ContactPanel() {
  const listFn = useServerFn(listContactMessages);
  const deleteFn = useServerFn(deleteContactMessage);
  const [busy, setBusy] = useState<string | null>(null);

  const q = useQuery({
    queryKey: ["admin-contact"],
    queryFn: () => listFn({}) as Promise<ContactRow[]>,
  });

  const rows = q.data ?? [];

  if (q.isLoading) return <p className="text-sm text-muted-foreground">Cargando…</p>;

  if (rows.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
        Todavía no hay mensajes del formulario de contacto.
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.id} className="rounded-2xl border border-border bg-card p-3">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{r.name}</p>
              <a
                href={`mailto:${r.email}`}
                className="truncate text-xs text-accent-brand underline"
              >
                {r.email}
              </a>
              <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">
                {r.message}
              </p>
              <p className="mt-1 text-[11px] uppercase tracking-wide text-muted-foreground">
                {new Date(r.createdAt).toLocaleString("es-ES")}
              </p>
            </div>
            <button
              aria-label="Eliminar mensaje"
              disabled={busy === r.id}
              onClick={async () => {
                setBusy(r.id);
                try {
                  await deleteFn({ data: { id: r.id } });
                  await q.refetch();
                } finally {
                  setBusy(null);
                }
              }}
              className="shrink-0 rounded-full p-2 text-muted-foreground hover:bg-muted"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
