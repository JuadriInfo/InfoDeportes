import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, XCircle, RefreshCw, LogOut, Lock, Wrench } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  secretAdminData,
  secretAdminRecheck,
  secretAdminRepairAll,
} from "@/lib/secret-admin.functions";

// Frase secreta que abre la pantalla de bloqueo desde el buscador.
export const SECRET_PHRASE = "Juadri_Info_Filtro_2026_Admin";

interface StatusRow {
  id: string;
  name: string;
  kind: "news" | "podcast";
  category: string;
  ok: boolean;
  count: number;
  error: string | null;
  code: number | null;
  strategy: string | null;
  feed: string | null;
  fetchedAt: number | null;
  failStreak: number;
  retryEvery: string;
  nextRetryAt: number | null;
}
interface SubmissionRow {
  name: string;
  url: string;
  kind: "news" | "podcast";
}
interface Payload {
  ok: boolean;
  statuses?: StatusRow[];
  submissions?: SubmissionRow[];
}

/**
 * Panel oculto. No existe ruta ni enlace: se monta sobre la app y al salir
 * desaparece por completo, dejando la aplicación en su estado público.
 */
export function SecretAdmin({ onExit }: { onExit: () => void }) {
  const load = useServerFn(secretAdminData);
  const recheck = useServerFn(secretAdminRecheck);
  const repairAll = useServerFn(secretAdminRepairAll);

  const [pass, setPass] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Payload | null>(null);
  const [tab, setTab] = useState<"status" | "urls">("status");
  const [filter, setFilter] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [repairing, setRepairing] = useState(false);
  const [repairInfo, setRepairInfo] = useState("");
  const [attempt, setAttempt] = useState<Record<string, string>>({});

  const unlock = async () => {
    setLoading(true);
    setError("");
    try {
      const res = (await load({ data: { pass } })) as Payload;
      if (!res.ok) {
        setError("Clave incorrecta.");
        return;
      }
      setData(res);
      setUnlocked(true);
    } catch {
      setError("No se pudo abrir el panel.");
    } finally {
      setLoading(false);
    }
  };

  const refresh = async () => {
    try {
      const res = (await load({ data: { pass } })) as Payload;
      if (res.ok) setData(res);
    } catch {}
  };

  const statuses = useMemo(() => {
    const needle = filter.trim().toLowerCase();
    const all = data?.statuses ?? [];
    const list = needle
      ? all.filter((r) => `${r.name} ${r.category}`.toLowerCase().includes(needle))
      : all;
    return [...list].sort(
      (a, b) => Number(a.ok) - Number(b.ok) || a.name.localeCompare(b.name, "es"),
    );
  }, [data, filter]);

  const failing = statuses.filter((r) => !r.ok).length;
  const submissions = data?.submissions ?? [];

  const body = !unlocked ? (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-background px-6">
      <div className="w-full max-w-xs text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-card">
          <Lock className="h-6 w-6 text-accent-brand" />
        </div>
        <h1 className="text-lg font-bold">Acceso restringido</h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Introduce la contraseña para continuar.
        </p>
        <Input
          type="password"
          inputMode="numeric"
          autoFocus
          value={pass}
          onChange={(e) => setPass(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") void unlock();
            if (e.key === "Escape") onExit();
          }}
          aria-label="Contraseña"
          className="mt-4 h-12 rounded-2xl text-center text-lg tracking-widest"
        />
        {error && <p className="mt-2 text-xs font-semibold text-destructive">{error}</p>}
        <Button
          onClick={() => void unlock()}
          disabled={loading || pass.length === 0}
          className="mt-4 h-11 w-full rounded-2xl font-bold"
        >
          {loading ? "Comprobando…" : "Entrar"}
        </Button>
        <button
          onClick={onExit}
          className="mt-3 text-xs text-muted-foreground underline"
        >
          Volver
        </button>
      </div>
    </div>
  ) : (
    <div className="fixed inset-0 z-[200] overflow-y-auto bg-background text-foreground">
      <div className="mx-auto max-w-2xl px-4 pb-24 pt-6">
        <header className="mb-4 flex items-center justify-between gap-3">
          <h1 className="text-xl font-black tracking-tight">Panel técnico</h1>
          <button
            onClick={onExit}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-border bg-card px-3 py-2 text-xs font-bold"
          >
            <LogOut className="h-4 w-4" />
            Salir
          </button>
        </header>

        <div className="mb-4 flex gap-2">
          {(
            [
              ["status", "Estado de fuentes"],
              ["urls", "URLs de usuarios"],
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

        {tab === "status" ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filtrar"
                className="h-10 w-40 rounded-2xl"
              />
              <span className="text-xs text-muted-foreground">
                {failing} con problemas de {statuses.length}
              </span>
              <button
                disabled={repairing || failing === 0}
                onClick={async () => {
                  setRepairing(true);
                  setRepairInfo("Reparando…");
                  try {
                    const res = (await repairAll({ data: { pass } })) as {
                      ok: boolean;
                      results: { ok: boolean }[];
                    };
                    const fixed = (res.results ?? []).filter((x) => x.ok).length;
                    setRepairInfo(`${fixed} de ${res.results?.length ?? 0} recuperadas`);
                    await refresh();
                  } catch {
                    setRepairInfo("No se pudo completar la reparación");
                  } finally {
                    setRepairing(false);
                  }
                }}
                className="ml-auto inline-flex items-center gap-1.5 rounded-2xl border border-border bg-card px-3 py-2 text-xs font-bold disabled:opacity-50"
              >
                <Wrench className={"h-4 w-4 " + (repairing ? "animate-pulse" : "")} />
                Reparar fallos
              </button>
              {repairInfo && (
                <span className="w-full text-[11px] text-muted-foreground">{repairInfo}</span>
              )}
            </div>
            <ul className="space-y-2">
              {statuses.map((r) => (
                <li
                  key={`${r.kind}-${r.id}`}
                  className="flex items-start gap-3 rounded-2xl border border-border bg-card p-3"
                >
                  {r.ok ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent-brand" />
                  ) : (
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{r.name}</p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {r.kind === "podcast" ? "Podcast" : "Periódico"} · {r.category} ·{" "}
                      {r.ok ? "Funciona correctamente" : "Con fallos"} · {r.count} elementos
                    </p>
                    {!r.ok && (
                      <details className="mt-1">
                        <summary className="cursor-pointer list-none text-[11px] font-semibold text-destructive">
                          {r.code ? `Error ${r.code}` : "Detalle técnico"}
                          {attempt[`${r.kind}-${r.id}`]
                            ? ` · ${attempt[`${r.kind}-${r.id}`]}`
                            : ""}
                        </summary>
                        <div className="mt-1 space-y-0.5 break-all rounded-xl bg-muted/60 p-2 font-mono text-[10px] leading-relaxed text-muted-foreground">
                          <p>id: {r.id}</p>
                          <p>mensaje: {r.error ?? "sin mensaje"}</p>
                          {r.code !== null && <p>código: {r.code}</p>}
                          <p>fallos consecutivos: {r.failStreak}</p>
                          <p>reintento actual: {r.retryEvery}</p>
                          <p>
                            próximo reintento:{" "}
                            {r.nextRetryAt
                              ? new Date(r.nextRetryAt).toLocaleString("es-ES")
                              : "—"}
                          </p>
                          <p>vía: {r.strategy ?? "—"}</p>
                          {r.feed && <p>feed: {r.feed}</p>}
                          <p>
                            último intento:{" "}
                            {r.fetchedAt ? new Date(r.fetchedAt).toLocaleString("es-ES") : "nunca"}
                          </p>

                        </div>
                      </details>
                    )}
                  </div>
                  <button
                    aria-label="Reintentar"
                    disabled={busy === r.id}
                    onClick={async () => {
                      setBusy(r.id);
                      try {
                        const res = (await recheck({
                          data: { pass, kind: r.kind, id: r.id },
                        })) as { ok: boolean; attempts?: number };
                        setAttempt((prev) => ({
                          ...prev,
                          [`${r.kind}-${r.id}`]: res.ok
                            ? "recuperada"
                            : `${res.attempts ?? 1} intentos`,
                        }));
                        await refresh();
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
          </div>
        ) : submissions.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            Todavía no hay URLs añadidas por usuarios.
          </p>
        ) : (
          <ul className="space-y-2">
            {submissions.map((s) => (
              <li key={`${s.kind}-${s.url}`} className="rounded-2xl border border-border bg-card p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-accent-brand">
                  {s.kind === "podcast" ? "Podcast" : "Periódico"}
                </p>
                <p className="mt-0.5 truncate text-sm font-semibold">{s.name}</p>
                <p className="truncate text-xs text-muted-foreground">{s.url}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(body, document.body);
}
