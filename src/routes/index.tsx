import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Search, Settings2, ExternalLink, MapPin, X, Check } from "lucide-react";
import {
  ARTICLES,
  SOURCES,
  TOPICS,
  timeAgo,
  imageForArticle,
  type Category,
  type Topic,
} from "@/lib/mock-news";
import { fetchWeather, weatherIcon, type Weather } from "@/lib/weather";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "InfoFiltro — Tu agregador de noticias" },
      {
        name: "description",
        content:
          "Agregador de noticias personalizado en español. Elige tus fuentes y lee lo que importa, sin ruido.",
      },
      { property: "og:title", content: "InfoFiltro — Tu agregador de noticias" },
      {
        property: "og:description",
        content:
          "Agregador de noticias personalizado en español. Elige tus fuentes y lee lo que importa, sin ruido.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "theme-color", content: "#0b0d10" },
    ],
    links: [{ rel: "manifest", href: "/manifest.webmanifest" }],
  }),
  component: InfoFiltro,
});

const STORAGE_KEY = "infofiltro.sources.v1";
const CATEGORIES: Category[] = [
  "Agencias",
  "Nacional",
  "Local",
  "Deportes",
  "Internacional",
];

function useSelectedSources() {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setSelected(new Set(JSON.parse(raw)));
    } catch {
      /* ignore */
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...selected]));
    } catch {
      /* ignore */
    }
  }, [selected, ready]);
  return { selected, setSelected, ready };
}

function InfoFiltro() {
  const { selected, setSelected, ready } = useSelectedSources();
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<string>("all"); // 'all' | category | source id
  const [showConfig, setShowConfig] = useState(false);
  const [weather, setWeather] = useState<Weather | null>(null);

  useEffect(() => {
    if (!ready) return;
    if (selected.size === 0) setShowConfig(true);
  }, [ready, selected.size]);

  useEffect(() => {
    fetchWeather().then(setWeather).catch(() => setWeather(null));
  }, []);

  const activeSources = useMemo(
    () => SOURCES.filter((s) => selected.has(s.id)),
    [selected],
  );

  const userRegion = weather?.region;
  const localRegionSources = useMemo(
    () =>
      userRegion
        ? SOURCES.filter(
            (s) => s.category === "Local" && s.region === userRegion,
          )
        : [],
    [userRegion],
  );
  const hasLocalMatch = localRegionSources.length > 0;

  // Sugerencia automática: la primera vez que detectamos región, pre-seleccionamos
  // las cabeceras locales de esa comunidad si el usuario aún no tiene ninguna local.
  useEffect(() => {
    if (!ready || !hasLocalMatch) return;
    const hasAnyLocal = SOURCES.some(
      (s) => s.category === "Local" && selected.has(s.id),
    );
    if (hasAnyLocal) return;
    const next = new Set(selected);
    localRegionSources.forEach((s) => next.add(s.id));
    setSelected(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, hasLocalMatch, userRegion]);

  const visibleArticles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ARTICLES.filter((a) => {
      if (!selected.has(a.sourceId)) return false;
      if (activeFilter === "local-region") {
        const src = SOURCES.find((s) => s.id === a.sourceId);
        if (!src || src.region !== userRegion) return false;
      } else if (activeFilter.startsWith("topic:")) {
        const topic = activeFilter.slice(6) as Topic;
        if (a.topic !== topic) return false;
      } else if (activeFilter.startsWith("src:")) {
        if (a.sourceId !== activeFilter.slice(4)) return false;
      } else if (activeFilter !== "all") {
        // legacy: filtro por categoría (por si acaso)
        const src = SOURCES.find((s) => s.id === a.sourceId);
        if (!src || src.category !== activeFilter) return false;
      }
      if (q) {
        const src = SOURCES.find((s) => s.id === a.sourceId);
        const hay = `${a.title} ${a.summary} ${src?.name ?? ""} ${a.topic}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => b.publishedAt - a.publishedAt);
  }, [selected, activeFilter, query, userRegion]);

  const activeTopics = useMemo(() => {
    const set = new Set<Topic>();
    ARTICLES.forEach((a) => {
      if (selected.has(a.sourceId)) set.add(a.topic);
    });
    return TOPICS.filter((t) => set.has(t));
  }, [selected]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-2xl px-4 pb-24 pt-4">
        {/* Header */}
        <header className="mb-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-black tracking-tight">
              Info<span className="text-accent-brand">Filtro</span>
            </h1>
            <p className="truncate text-xs text-muted-foreground">
              Tu prensa, sin ruido
            </p>
          </div>
          <WeatherWidget weather={weather} />
        </header>

        {/* Search */}
        <div className="relative mb-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Buscar (ej. "incendios Madrid", "fútbol"...)'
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

        {/* Filter chips */}
        <div className="mb-4 flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Chip
            active={activeFilter === "all"}
            onClick={() => setActiveFilter("all")}
          >
            Todo
          </Chip>
          {hasLocalMatch && (
            <Chip
              active={activeFilter === "local-region"}
              onClick={() => setActiveFilter("local-region")}
            >
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {userRegion}
              </span>
            </Chip>
          )}
          {activeTopics.map((t) => (
            <Chip
              key={t}
              active={activeFilter === `topic:${t}`}
              onClick={() => setActiveFilter(`topic:${t}`)}
            >
              {t}
            </Chip>
          ))}
          {activeSources.map((s) => (
            <Chip
              key={s.id}
              active={activeFilter === `src:${s.id}`}
              onClick={() => setActiveFilter(`src:${s.id}`)}
              subtle
            >
              {s.name}
            </Chip>
          ))}
          <button
            onClick={() => setShowConfig(true)}
            className="ml-auto flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <Settings2 className="h-3.5 w-3.5" />
            Fuentes
          </button>
        </div>

        {/* Feed */}
        {selected.size === 0 ? (
          <EmptyState onConfigure={() => setShowConfig(true)} />
        ) : visibleArticles.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            Sin resultados para tu búsqueda.
          </div>
        ) : (
          <ul className="space-y-3">
            {visibleArticles.map((a) => {
              const src = SOURCES.find((s) => s.id === a.sourceId)!;
              return (
                <li
                  key={a.id}
                  className="group overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-accent-brand/40"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-gradient-to-br from-accent-brand/25 via-accent-brand/10 to-muted">
                    <img
                      src={imageForArticle(a)}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = "none";
                      }}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-card/80 via-card/0 to-card/0" />
                    <span className="absolute left-3 top-3 rounded-md bg-background/85 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent-brand backdrop-blur">
                      {src.name}
                    </span>
                  </div>
                  <div className="p-4">
                    <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      <span>{timeAgo(a.publishedAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-accent-brand">{a.topic}</span>
                    </div>
                    <h2 className="text-base font-semibold leading-snug text-foreground">
                      {a.title}
                    </h2>
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                      {a.summary}
                    </p>
                    <a
                      href={a.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-accent-brand hover:underline"
                    >
                      Leer noticia completa en {src.name}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {showConfig && (
        <ConfigSheet
          selected={selected}
          setSelected={setSelected}
          onClose={() => setShowConfig(false)}
        />
      )}
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
  subtle,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  subtle?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={
        "shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors " +
        (active
          ? "bg-accent-brand text-accent-brand-foreground"
          : subtle
            ? "border border-border bg-transparent text-muted-foreground hover:text-foreground"
            : "border border-border bg-card text-foreground hover:border-accent-brand/40")
      }
    >
      {children}
    </button>
  );
}

function WeatherWidget({ weather }: { weather: Weather | null }) {
  if (!weather) {
    return (
      <div className="flex shrink-0 items-center gap-2 rounded-2xl border border-border bg-card px-3 py-2 text-xs text-muted-foreground">
        <MapPin className="h-3.5 w-3.5" />
        <span>Ubicación…</span>
      </div>
    );
  }
  return (
    <div className="flex shrink-0 items-center gap-2 rounded-2xl border border-border bg-card px-3 py-2">
      <span className="text-xl leading-none">{weatherIcon(weather.code)}</span>
      <div className="min-w-0 leading-tight">
        <div className="text-sm font-bold">{weather.temp}°</div>
        <div className="max-w-[110px] truncate text-[10px] uppercase tracking-wide text-muted-foreground">
          {weather.city}
        </div>
      </div>
    </div>
  );
}

function EmptyState({ onConfigure }: { onConfigure: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
      <h3 className="text-base font-semibold">Elige tus fuentes</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
        Selecciona los medios que quieres seguir. Se guardarán en tu dispositivo.
      </p>
      <Button onClick={onConfigure} className="mt-4 rounded-full">
        Configurar fuentes
      </Button>
    </div>
  );
}

function ConfigSheet({
  selected,
  setSelected,
  onClose,
}: {
  selected: Set<string>;
  setSelected: (s: Set<string>) => void;
  onClose: () => void;
}) {
  const [local, setLocal] = useState<Set<string>>(new Set(selected));
  const toggle = (id: string) => {
    const next = new Set(local);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setLocal(next);
  };
  const toggleAll = (cat: Category) => {
    const ids = SOURCES.filter((s) => s.category === cat).map((s) => s.id);
    const allOn = ids.every((id) => local.has(id));
    const next = new Set(local);
    ids.forEach((id) => (allOn ? next.delete(id) : next.add(id)));
    setLocal(next);
  };
  const save = () => {
    setSelected(local);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-t-3xl border border-border bg-background sm:rounded-3xl">
        <header className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <h2 className="text-lg font-bold">Configurar fuentes</h2>
            <p className="text-xs text-muted-foreground">
              {local.size} de {SOURCES.length} seleccionadas
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-muted-foreground hover:bg-muted"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {CATEGORIES.map((cat) => {
            const inCat = SOURCES.filter((s) => s.category === cat);
            const allOn = inCat.every((s) => local.has(s.id));
            return (
              <section key={cat} className="mb-6 last:mb-0">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                    {cat}
                  </h3>
                  <button
                    onClick={() => toggleAll(cat)}
                    className="text-xs font-semibold text-accent-brand hover:underline"
                  >
                    {allOn ? "Quitar todo" : "Seleccionar todo"}
                  </button>
                </div>
                <ul className="overflow-hidden rounded-2xl border border-border bg-card">
                  {inCat.map((s, i) => {
                    const on = local.has(s.id);
                    return (
                      <li
                        key={s.id}
                        className={
                          "flex items-center gap-3 px-4 py-3 " +
                          (i > 0 ? "border-t border-border" : "")
                        }
                      >
                        <Checkbox
                          id={`src-${s.id}`}
                          checked={on}
                          onCheckedChange={() => toggle(s.id)}
                        />
                        <label
                          htmlFor={`src-${s.id}`}
                          className="flex-1 cursor-pointer text-sm font-medium"
                        >
                          {s.name}
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
        <footer className="sticky bottom-0 border-t border-border bg-background px-5 py-3">
          <Button
            onClick={save}
            className="h-11 w-full rounded-full text-sm font-bold"
          >
            <Check className="mr-2 h-4 w-4" />
            Guardar selección
          </Button>
        </footer>
      </div>
    </div>
  );
}
