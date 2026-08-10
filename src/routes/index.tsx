import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Settings2,
  ExternalLink,
  X,
  Check,
  ChevronDown,
  Share2,
  ArrowUp,
  Flame,
} from "lucide-react";
import {
  SOURCES,
  CATEGORIES,
  sourcesByCategory,
  findSource,
  timeAgo,
  type Category,
  type Article,
} from "@/lib/news";
import {
  getArticles,
  getCustomArticles,
} from "@/lib/feeds.functions";
import {
  CUSTOM_CATEGORY_LABEL,
  CUSTOM_NEWS_KEY,
  loadCustom,
  saveCustom,
  type CustomSource,
} from "@/lib/custom-sources";
import { CustomSourcesPanel } from "@/components/custom-sources-panel";
import { useSelectedOfflineData } from "@/lib/offline";
import { fetchWeather, cachedWeather, type Weather } from "@/lib/weather";
import { AppMenu } from "@/components/app-menu";
import { WeatherWidget } from "@/components/weather-widget";
import { NativeAdCard, NATIVE_AD_EVERY } from "@/components/native-ad";
import { rankByConsensus } from "@/lib/highlights";

import { SecretAdmin, SECRET_PHRASE } from "@/components/secret-admin";
import { useTranslatedArticles } from "@/lib/translate";
import { rememberSection } from "@/lib/section";
import { useCriticalAlerts } from "@/lib/alerts";
import { useAppSettings } from "@/lib/settings";
import { useScrollMemory } from "@/lib/scroll-memory";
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

const STORAGE_KEY = "infofiltro.sources.v5";
const LEGACY_KEYS = [
  "infofiltro.sources",
  "infofiltro.sources.v1",
  "infofiltro.sources.v2",
  "infofiltro.sources.v3",
  "infofiltro.sources.v4",
  "infofiltro.articles",
  "infofiltro.cache",
  "infofiltro.feeds.cache",
];
function useSelectedSources() {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      // Reset: purga cachés/estados antiguos de versiones previas.
      for (const k of LEGACY_KEYS) {
        try { localStorage.removeItem(k); } catch {}
      }

      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Descarta ids de fuentes eliminadas (las propias del usuario se
        // reconocen por el prefijo "custom:").
        const valid = (Array.isArray(parsed) ? parsed : []).filter((id: unknown) =>
          typeof id === "string" &&
          (id.startsWith("custom:") || SOURCES.some((s) => s.id === id)),
        );
        setSelected(new Set(valid as string[]));
      }
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...selected])); } catch {}
  }, [selected, ready]);

  return { selected, setSelected, ready };
}

function InfoFiltro() {
  const { selected, setSelected, ready } = useSelectedSources();
  const { translate, notif } = useAppSettings();
  const [query, setQuery] = useState("");
  const [activeSource] = useState<string>("all");
  const [showConfig, setShowConfig] = useState(false);
  const [weather, setWeather] = useState<Weather | null>(null);
  const [secret, setSecret] = useState(false);
  // Destacados: ordena por consenso informativo entre los medios elegidos.
  const [highlights, setHighlights] = useState(false);

  // Memoria de posición al volver de una noticia o de otra sección.
  useScrollMemory("news", ready);

  useEffect(() => {
    if (!ready) return;
    if (selected.size === 0) setShowConfig(true);
  }, [ready, selected.size]);

  useEffect(() => {
    rememberSection("news");
  }, []);


  useEffect(() => {
    const last = cachedWeather();
    if (last) setWeather(last);
    fetchWeather()
      .then((w) => setWeather(w ?? last ?? null))
      .catch(() => setWeather(last ?? null));
  }, []);

  // Fuentes que el usuario ha añadido a mano (sólo en este dispositivo).
  const [custom, setCustom] = useState<CustomSource[]>([]);
  const [customReady, setCustomReady] = useState(false);
  useEffect(() => {
    setCustom(loadCustom(CUSTOM_NEWS_KEY));
    setCustomReady(true);
  }, []);
  useEffect(() => {
    if (!customReady) return;
    saveCustom(CUSTOM_NEWS_KEY, custom);
  }, [custom, customReady]);

  const sourceIds = useMemo(
    () => [...selected].filter((id) => !id.startsWith("custom:")).sort(),
    [selected],
  );
  const customFeeds = useMemo(
    () =>
      custom
        .filter((c) => selected.has(c.id))
        .map((c) => ({ id: c.id, name: c.name, url: c.url })),
    [custom, selected],
  );
  const customName = useMemo(
    () => new Map(custom.map((c) => [c.id, c.name])),
    [custom],
  );
  const nameOf = (sourceId: string) =>
    findSource(sourceId)?.name ?? customName.get(sourceId) ?? "Fuente";

  const fetchFn = useServerFn(getArticles);
  const articlesQuery = useQuery({
    queryKey: ["articles", sourceIds],
    queryFn: () => fetchFn({ data: { sourceIds } }),
    enabled: ready && sourceIds.length > 0,
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });

  const customFn = useServerFn(getCustomArticles);
  const customQuery = useQuery({
    queryKey: ["custom-articles", customFeeds.map((f) => f.id)],
    queryFn: () => customFn({ data: { feeds: customFeeds } }) as Promise<Article[]>,
    enabled: ready && customFeeds.length > 0,
    staleTime: 10 * 60_000,
    refetchOnWindowFocus: false,
  });

  const liveArticles: Article[] = useMemo(
    () => [...(articlesQuery.data ?? []), ...(customQuery.data ?? [])],
    [articlesQuery.data, customQuery.data],
  );

  const articleIsSelected = useCallback((a: Article) => selected.has(a.sourceId), [selected]);

  // Copia local: la portada sigue disponible sin conexión.
  const rawArticles = useSelectedOfflineData<Article>("articles", liveArticles, articleIsSelected);
  const articles = useTranslatedArticles(rawArticles, translate);

  // Vigilancia en segundo plano de avisos de máxima urgencia.
  useCriticalAlerts(rawArticles, notif);



  const visibleArticles = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = articles
      .filter((a) => {
        // Regla estricta: sólo se muestran las fuentes marcadas ahora mismo
        if (!selected.has(a.sourceId)) return false;
        if (activeSource !== "all" && a.sourceId !== activeSource) return false;
        if (q) {
          const hay = `${a.title} ${a.summary} ${nameOf(a.sourceId)}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      // Mezcla total de medios, orden estricto por fecha real (más reciente primero).
      .sort((a, b) => b.publishedAt - a.publishedAt);
    // Destacados: una entrada por noticia, ordenadas por número de periódicos
    // seleccionados que la publican (mayor consenso primero).
    return highlights ? rankByConsensus(filtered).map((h) => h.article) : filtered;
  }, [articles, activeSource, query, customName, selected, highlights]);


  const goTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  const [showTop, setShowTop] = useState(false);
  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 240);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);


  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-2xl px-4 pb-24">
        {/* Cabecera compacta: máximo espacio libre para el scroll de noticias */}
        <div className="sticky top-0 z-30 -mx-4 border-b border-border/60 bg-background/85 px-4 pb-2 pt-2 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <AppMenu />
            <h1 className="pointer-events-none select-none truncate text-lg font-black tracking-tight [-webkit-touch-callout:none]">
              <span className="text-foreground">Info</span>
              <span className="text-accent-brand">Filtro</span>
            </h1>
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.currentTarget.blur();
                    if (query.trim() === SECRET_PHRASE) {
                      setQuery("");
                      setSecret(true);
                      return;
                    }
                    document.getElementById("feed")?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }
                  if (e.key === "Escape") {
                    setQuery("");
                    e.currentTarget.blur();
                  }
                }}
                placeholder=""
                aria-label="Buscar"
                enterKeyHint="search"
                className="h-8 rounded-xl border-border bg-card pl-7 pr-7 text-sm"
              />
              {query && (
                <button
                  onClick={() => setQuery("")}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted"
                  aria-label="Limpiar"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <WeatherWidget weather={weather} />
          </div>

          <div className="mt-1.5 flex items-center gap-1.5">
            <Link
              to="/podcasts"
              onClick={() => rememberSection("podcasts")}
              className="flex h-8 shrink-0 items-center rounded-xl border border-border bg-card px-2.5 text-[11px] font-semibold text-foreground hover:border-accent-brand/40"
            >
              Ir a podcast
            </Link>
            <button
              onClick={() => {
                setHighlights((v) => !v);
                // Al alternar entre destacados y listado general se reinicia la vista arriba.
                try {
                  sessionStorage.setItem("infofiltro.scroll.news", "0");
                } catch {}
                window.scrollTo({ top: 0, behavior: "auto" });
                requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "auto" }));
              }}
              aria-pressed={highlights}
              className={`flex h-8 shrink-0 items-center gap-1 rounded-xl border px-2.5 text-[11px] font-semibold transition-colors ${
                highlights
                  ? "border-accent-brand bg-accent-brand text-accent-brand-foreground"
                  : "border-border bg-card text-foreground hover:border-accent-brand/40"
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              Destacados
            </button>
            <button
              onClick={() => setShowConfig(true)}
              aria-label="Filtros"
              className="ml-auto flex h-8 shrink-0 items-center gap-1 rounded-xl border border-border bg-card px-2.5 text-[11px] font-semibold text-foreground hover:border-accent-brand/40"
            >
              <Settings2 className="h-3.5 w-3.5" />
              Filtros
            </button>
          </div>
        </div>



        {/* Feed */}
        <div id="feed" className="pt-3">

        {selected.size === 0 ? (
          <EmptyState onConfigure={() => setShowConfig(true)} />
        ) : articlesQuery.isLoading ? (
          <LoadingState />
        ) : visibleArticles.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            {articlesQuery.isError
              ? "No se pudieron cargar las noticias."
              : "Sin resultados."}
          </div>
        ) : (
          <ul className="space-y-3">
            {visibleArticles.map((a, i) => (
              <Fragment key={a.id}>
                <ArticleCard article={a} sourceName={nameOf(a.sourceId)} />
                {(i + 1) % NATIVE_AD_EVERY === 0 && <NativeAdCard />}
              </Fragment>
            ))}
          </ul>
        )}
        </div>
      </div>


      {showConfig && (
        <ConfigSheet
          selected={selected}
          setSelected={setSelected}
          custom={custom}
          setCustom={setCustom}
          onClose={() => setShowConfig(false)}
        />
      )}

      {secret && <SecretAdmin onExit={() => setSecret(false)} />}

      {showTop && (
        <button
          onClick={goTop}
          aria-label="Ir a inicio"
          className="fixed bottom-6 right-5 z-40 flex items-center gap-1.5 rounded-full bg-accent-brand px-4 py-3 text-xs font-bold text-accent-brand-foreground shadow-lg transition-opacity hover:opacity-90"
        >
          <ArrowUp className="h-4 w-4" />
          Ir a inicio
        </button>
      )}


    </div>
  );
}

function ArticleCard({
  article,
  sourceName,
}: {
  article: Article;
  sourceName: string;
}) {
  const hasImage = !!article.image;
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = hasImage && !imgFailed;

  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: article.title,
          text: article.summary,
          url: article.url,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(article.url);
      }
    } catch {}
  };

  return (
    <li className="group overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-accent-brand/40">
      {showImage && (
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
          <img
            src={article.image}
            alt=""
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
          <span className="absolute left-3 top-3 rounded-md bg-background/85 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent-brand backdrop-blur">
            {sourceName}
          </span>
        </div>
      )}
      <div className="p-4">
        {!showImage && (
          <div className="mb-2 inline-flex rounded-md bg-accent-brand/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent-brand">
            {sourceName}
          </div>
        )}
        <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          <span>{timeAgo(article.publishedAt)}</span>
          {showImage && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-accent-brand">{sourceName}</span>
            </>
          )}
        </div>
        <h2 className="text-base font-semibold leading-snug text-foreground">
          {article.title}
        </h2>
        {article.summary && (
          <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
            {article.summary}
          </p>
        )}
        <div className="mt-3 flex items-center gap-2">
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-accent-brand px-3 py-1.5 text-xs font-semibold text-accent-brand-foreground hover:opacity-90"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Ir a noticia
          </a>
          <button
            onClick={share}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:border-accent-brand/40"
            aria-label="Compartir"
          >
            <Share2 className="h-3.5 w-3.5" />
            Compartir
          </button>
        </div>
      </div>
    </li>
  );
}

function LoadingState() {
  return (
    <ul className="space-y-3">
      {[0, 1, 2].map((i) => (
        <li key={i} className="animate-pulse overflow-hidden rounded-2xl border border-border bg-card">
          <div className="aspect-[16/9] w-full bg-muted" />
          <div className="space-y-2 p-4">
            <div className="h-3 w-24 rounded bg-muted" />
            <div className="h-4 w-full rounded bg-muted" />
            <div className="h-4 w-3/4 rounded bg-muted" />
          </div>
        </li>
      ))}
    </ul>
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
  custom,
  setCustom,
  onClose,
}: {
  selected: Set<string>;
  setSelected: (s: Set<string>) => void;
  custom: CustomSource[];
  setCustom: (c: CustomSource[]) => void;
  onClose: () => void;
}) {
  // Las fuentes oficiales y las añadidas por el usuario se editan en estados
  // independientes. Así, activar una URL propia nunca puede alterar la
  // selección global de Nacionales, Internacionales, Agencias, etc.
  const [localOfficial, setLocalOfficial] = useState<Set<string>>(
    () => new Set([...selected].filter((id) => !id.startsWith("custom:"))),
  );
  const [localCustom, setLocalCustom] = useState<Set<string>>(
    () => new Set([...selected].filter((id) => id.startsWith("custom:"))),
  );
  const [openCat, setOpenCat] = useState<Category | "custom" | null>(null);

  const toggleOfficial = (id: string) => {
    const next = new Set(localOfficial);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setLocalOfficial(next);
  };

  const toggleCustom = (id: string) => {
    const next = new Set(localCustom);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setLocalCustom(next);
  };

  const toggleAll = (cat: Category) => {
    const ids = sourcesByCategory(cat).map((s) => s.id);
    const allOn = ids.every((id) => localOfficial.has(id));
    const next = new Set(localOfficial);
    ids.forEach((id) => (allOn ? next.delete(id) : next.add(id)));
    setLocalOfficial(next);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-t-3xl border border-border bg-background sm:rounded-3xl">
        <header className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <h2 className="text-lg font-bold">Seleccionar fuente</h2>
            <p className="text-xs text-muted-foreground">
              {localOfficial.size + localCustom.size} fuentes seleccionadas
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

        <div className="flex-1 space-y-2 overflow-y-auto px-5 py-4">
          <p className="rounded-2xl border border-border bg-card p-3 text-xs leading-relaxed text-muted-foreground">
            Selecciona o deselecciona cada medio que desees ver en tu pantalla de inicio y dale al botón guardar.
          </p>

          {CATEGORIES.map((cat) => {
            const inCat = sourcesByCategory(cat);
            const open = openCat === cat;
            const activeCount = inCat.filter((s) => localOfficial.has(s.id)).length;
            return (
              <div
                key={cat}
                className="overflow-hidden rounded-2xl border border-border bg-card"
              >
                <button
                  onClick={() => setOpenCat(open ? null : cat)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between px-4 py-3 text-left"
                >
                  <div>
                    <div className="text-sm font-bold">{cat}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {activeCount} de {inCat.length} activados
                    </div>
                  </div>
                  <ChevronDown
                    className={
                      "h-4 w-4 text-muted-foreground transition-transform " +
                      (open ? "rotate-180" : "")
                    }
                  />
                </button>
                {open && (
                  <div className="border-t border-border">
                    <div className="flex justify-end border-b border-border px-4 py-2">
                      <button
                        onClick={() => toggleAll(cat)}
                        className="text-xs font-semibold text-accent-brand hover:underline"
                      >
                        {inCat.every((s) => localOfficial.has(s.id))
                          ? "Quitar todo"
                          : "Seleccionar todo"}
                      </button>
                    </div>
                    <ul>
                      {inCat.map((s, i) => (
                        <li
                          key={s.id}
                          className={
                            "flex items-center gap-3 px-4 py-3 " +
                            (i > 0 ? "border-t border-border" : "")
                          }
                        >
                          <Checkbox
                            id={s.id}
                            checked={localOfficial.has(s.id)}
                            onCheckedChange={() => toggleOfficial(s.id)}
                          />
                          <label
                            htmlFor={s.id}
                            className="flex-1 cursor-pointer text-sm font-medium"
                          >
                            {s.name}
                          </label>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}

          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <button
              onClick={() => setOpenCat(openCat === "custom" ? null : "custom")}
              aria-expanded={openCat === "custom"}
              className="flex w-full items-center justify-between px-4 py-3 text-left"
            >
              <div>
                <div className="text-sm font-bold">{CUSTOM_CATEGORY_LABEL}</div>
                <div className="text-[11px] text-muted-foreground">
                  {custom.filter((c) => localCustom.has(c.id)).length} de {custom.length} activados
                </div>
              </div>
              <ChevronDown
                className={
                  "h-4 w-4 text-muted-foreground transition-transform " +
                  (openCat === "custom" ? "rotate-180" : "")
                }
              />
            </button>
            {openCat === "custom" && (
              <CustomSourcesPanel
                items={custom}
                setItems={setCustom}
                selectedIds={localCustom}
                onToggle={toggleCustom}
                kind="news"
              />
            )}
          </div>
        </div>

        <footer className="sticky bottom-0 border-t border-border bg-background px-5 py-3">
          <Button
            onClick={() => {
              setSelected(new Set([...localOfficial, ...localCustom]));
              onClose();
            }}
            className="h-11 w-full rounded-full text-sm font-bold"
          >
            <Check className="mr-2 h-4 w-4" />
            Guardar
          </Button>
        </footer>
      </div>
    </div>
  );
}
