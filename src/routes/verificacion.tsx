import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState, useEffect } from "react";
import { Search, X, ExternalLink, ShieldCheck, ArrowUp } from "lucide-react";
import { SOURCES, findSource, timeAgo, type Article } from "@/lib/news";
import { getArticles } from "@/lib/feeds.functions";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/verificacion")({
  head: () => ({
    meta: [
      { title: "Verificación y fact-checking — InfoFiltro" },
      {
        name: "description",
        content:
          "Desmentidos y verificaciones de Maldita.es, Newtral y EFE Verifica contra la desinformación.",
      },
      { property: "og:title", content: "Verificación y fact-checking — InfoFiltro" },
      {
        property: "og:description",
        content:
          "Desmentidos y verificaciones de Maldita.es, Newtral y EFE Verifica contra la desinformación.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "theme-color", content: "#0b0d10" },
    ],
    links: [{ rel: "manifest", href: "/manifest.webmanifest" }],
  }),
  component: FactCheckPage,
});

const FACT_IDS = SOURCES.filter((s) => s.category === "Verificación").map((s) => s.id);

function FactCheckPage() {
  const [query, setQuery] = useState("");
  const fetchFn = useServerFn(getArticles);
  const q = useQuery({
    queryKey: ["articles", FACT_IDS],
    queryFn: () => fetchFn({ data: { sourceIds: FACT_IDS } }) as Promise<Article[]>,
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });

  const [showTop, setShowTop] = useState(false);
  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 240);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const items = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return (q.data ?? [])
      .filter((a) => {
        if (!needle) return true;
        const src = findSource(a.sourceId);
        return `${a.title} ${a.summary} ${src?.name ?? ""}`.toLowerCase().includes(needle);
      })
      .sort((a, b) => b.publishedAt - a.publishedAt);
  }, [q.data, query]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-2xl px-4 pb-24">
        <div className="sticky top-0 z-30 -mx-4 border-b border-border/60 bg-background/85 px-4 pb-3 pt-4 backdrop-blur-md">
          <header className="mb-3 flex items-center justify-between gap-3">
            <h1 className="flex items-center gap-2 truncate text-2xl font-black tracking-tight">
              <ShieldCheck className="h-6 w-6 text-accent-brand" />
              Verificación
            </h1>
            <Link
              to="/"
              className="flex h-11 shrink-0 items-center rounded-2xl border border-border bg-card px-3 text-xs font-bold hover:border-accent-brand/40"
            >
              Ir a Periódicos
            </Link>
          </header>

          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setQuery("");
                  e.currentTarget.blur();
                }
              }}
              placeholder=""
              aria-label="Buscar verificaciones"
              enterKeyHint="search"
              className="h-11 rounded-2xl border-border bg-card pl-9 pr-10 text-sm"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-muted-foreground hover:bg-muted"
                aria-label="Limpiar"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <p className="pt-4 text-xs leading-relaxed text-muted-foreground">
          Desmentidos y contrastes publicados por Maldita.es, Newtral y EFE Verifica.
        </p>

        <div className="pt-3">
          {q.isLoading ? (
            <ul className="space-y-3">
              {[0, 1, 2].map((i) => (
                <li
                  key={i}
                  className="h-28 animate-pulse rounded-2xl border border-border bg-card"
                />
              ))}
            </ul>
          ) : items.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
              {q.isError ? "No se pudieron cargar las verificaciones." : "Sin resultados."}
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((a) => {
                const src = findSource(a.sourceId);
                return (
                  <li
                    key={a.id}
                    className="overflow-hidden rounded-2xl border border-border bg-card p-4 transition-colors hover:border-accent-brand/40"
                  >
                    <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      <span className="text-accent-brand">{src?.name}</span>
                      <span aria-hidden="true">·</span>
                      <span>{timeAgo(a.publishedAt)}</span>
                    </div>
                    <h2 className="text-base font-semibold leading-snug">{a.title}</h2>
                    {a.summary && (
                      <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                        {a.summary}
                      </p>
                    )}
                    <a
                      href={a.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-accent-brand px-3 py-1.5 text-xs font-semibold text-accent-brand-foreground hover:opacity-90"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Ver verificación
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {showTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Ir a inicio"
          className="fixed bottom-6 right-5 z-40 flex items-center gap-1.5 rounded-full bg-accent-brand px-4 py-3 text-xs font-bold text-accent-brand-foreground shadow-lg"
        >
          <ArrowUp className="h-4 w-4" />
          Ir a inicio
        </button>
      )}
    </div>
  );
}
