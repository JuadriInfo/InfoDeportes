import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Settings2,
  ExternalLink,
  MapPin,
  X,
  Check,
  ChevronDown,
  Share2,
  Sun,
  Moon,
  Type,
  Bell,
  ArrowUp,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Activity,
  Languages,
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
  getSourcesStatus,
  retrySource,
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
import { useOfflineData } from "@/lib/offline";
import { fetchWeather, cachedWeather, type Weather } from "@/lib/weather";
import { WeatherWidget } from "@/components/weather-widget";
import { useTranslatedArticles } from "@/lib/translate";
import { lastSection, rememberSection } from "@/lib/section";
import { requestAlertPermission, useCriticalAlerts } from "@/lib/alerts";
import { OnOffSwitch } from "@/components/ui/onoff-switch";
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
const THEME_KEY = "infofiltro.theme.v1";
const FONT_KEY = "infofiltro.font.v1";
const NOTIF_KEY = "infofiltro.notif.v1";
const TRANSLATE_KEY = "infofiltro.translate.v1";

type Theme = "light" | "dark";
type FontSize = "sm" | "md" | "lg";

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === "dark") root.classList.add("dark");
  else root.classList.remove("dark");
}
function applyFont(size: FontSize) {
  const root = document.documentElement;
  root.classList.remove("fs-sm", "fs-md", "fs-lg");
  root.classList.add(`fs-${size}`);
}

function useSettings() {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [theme, setTheme] = useState<Theme>("dark");
  const [font, setFont] = useState<FontSize>("md");
  const [translate, setTranslate] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      // Reset: purga cachés/estados antiguos de versiones previas.
      for (const k of LEGACY_KEYS) {
        try { localStorage.removeItem(k); } catch {}
      }
      try { sessionStorage.clear(); } catch {}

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

      const t = (localStorage.getItem(THEME_KEY) as Theme | null) ?? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      setTheme(t);
      applyTheme(t);
      const f = (localStorage.getItem(FONT_KEY) as FontSize | null) ?? "md";
      setFont(f);
      applyFont(f);
      const tr = localStorage.getItem(TRANSLATE_KEY);
      if (tr != null) setTranslate(tr === "1");
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...selected])); } catch {}
  }, [selected, ready]);
  useEffect(() => {
    if (!ready) return;
    applyTheme(theme);
    try { localStorage.setItem(THEME_KEY, theme); } catch {}
  }, [theme, ready]);
  useEffect(() => {
    if (!ready) return;
    applyFont(font);
    try { localStorage.setItem(FONT_KEY, font); } catch {}
  }, [font, ready]);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(TRANSLATE_KEY, translate ? "1" : "0"); } catch {}
  }, [translate, ready]);

  return { selected, setSelected, theme, setTheme, font, setFont, translate, setTranslate, ready };
}

function InfoFiltro() {
  const { selected, setSelected, theme, setTheme, font, setFont, translate, setTranslate, ready } =
    useSettings();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [activeSource] = useState<string>("all");
  const [showConfig, setShowConfig] = useState(false);
  const [weather, setWeather] = useState<Weather | null>(null);
  const [notif, setNotif] = useState<boolean>(false);

  const [notifDenied, setNotifDenied] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(NOTIF_KEY);
      const granted =
        typeof window !== "undefined" &&
        "Notification" in window &&
        Notification.permission === "granted";
      if (raw != null) setNotif(raw === "1" && granted);
    } catch {}
  }, []);
  useEffect(() => {
    try { localStorage.setItem(NOTIF_KEY, notif ? "1" : "0"); } catch {}
  }, [notif]);



  useEffect(() => {
    if (!ready) return;
    if (selected.size === 0) setShowConfig(true);
  }, [ready, selected.size]);

  // Memoria de sección: si la app se cerró en Podcasts, se abre allí.
  useEffect(() => {
    if (lastSection() === "podcasts") {
      navigate({ to: "/podcasts" });
      return;
    }
    rememberSection("news");
  }, [navigate]);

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
  // Copia local: la portada sigue disponible sin conexión.
  const rawArticles = useOfflineData<Article>("articles", liveArticles);
  const articles = useTranslatedArticles(rawArticles, translate);

  // Vigilancia en segundo plano de avisos de máxima urgencia.
  useCriticalAlerts(rawArticles, notif);



  const visibleArticles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles
      .filter((a) => {
        if (activeSource !== "all" && a.sourceId !== activeSource) return false;
        if (q) {
          const hay = `${a.title} ${a.summary} ${nameOf(a.sourceId)}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      // Mezcla total de medios, orden estricto por fecha real (más reciente primero).
      .sort((a, b) => b.publishedAt - a.publishedAt);
  }, [articles, activeSource, query, customName]);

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
        {/* Sticky header */}
        <div className="sticky top-0 z-30 -mx-4 border-b border-border/60 bg-background/85 px-4 pb-3 pt-4 backdrop-blur-md">
          <header className="mb-3 flex items-start justify-between gap-2">
            <h1 className="truncate pt-1 text-3xl font-black tracking-tight">
              <span className="text-white">Info</span>
              <span className="text-accent-brand">Filtro</span>
            </h1>
            <div className="flex shrink-0 flex-col items-end gap-2">
              <WeatherWidget weather={weather} />
              <div className="flex shrink-0 items-center gap-2">
                <Link
                  to="/podcasts"
                  onClick={() => rememberSection("podcasts")}
                  className="flex h-11 shrink-0 items-center rounded-2xl border border-border bg-card px-3 text-xs font-semibold text-foreground hover:border-accent-brand/40"
                >
                  Ir a Podcasts
                </Link>
                <button
                  onClick={() => setShowConfig(true)}
                  aria-label="Configuración"
                  className="flex h-11 shrink-0 items-center gap-1.5 rounded-2xl border border-border bg-card px-3 text-xs font-semibold text-foreground hover:border-accent-brand/40"
                >
                  <Settings2 className="h-4 w-4" />
                  <span className="hidden sm:inline">Configuración</span>
                </button>
              </div>
            </div>
          </header>

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.currentTarget.blur();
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

        </div>

        {/* Feed */}
        <div id="feed" className="pt-4">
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
            {visibleArticles.map((a) => (
              <ArticleCard key={a.id} article={a} sourceName={nameOf(a.sourceId)} />
            ))}
          </ul>
        )}
        </div>
      </div>

      {showConfig && (
        <ConfigSheet
          selected={selected}
          setSelected={setSelected}
          theme={theme}
          setTheme={setTheme}
          font={font}
          setFont={setFont}
          notif={notif}
          setNotif={setNotif}
          notifDenied={notifDenied}
          setNotifDenied={setNotifDenied}
          custom={custom}
          setCustom={setCustom}
          translate={translate}
          setTranslate={setTranslate}
          onClose={() => setShowConfig(false)}
        />
      )}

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
  theme,
  setTheme,
  font,
  setFont,
  notif,
  setNotif,
  notifDenied,
  setNotifDenied,
  custom,
  setCustom,
  translate,
  setTranslate,
  onClose,
}: {
  selected: Set<string>;
  setSelected: (s: Set<string>) => void;
  theme: Theme;
  setTheme: (t: Theme) => void;
  font: FontSize;
  setFont: (f: FontSize) => void;
  notif: boolean;
  setNotif: (v: boolean) => void;
  notifDenied: boolean;
  setNotifDenied: (v: boolean) => void;
  custom: CustomSource[];
  setCustom: (list: CustomSource[]) => void;
  translate: boolean;
  setTranslate: (v: boolean) => void;
  onClose: () => void;
}) {

  const [local, setLocal] = useState<Set<string>>(new Set(selected));
  const [openCat, setOpenCat] = useState<Category | "custom" | null>(null);

  const toggle = (id: string) => {
    const next = new Set(local);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setLocal(next);
  };
  const toggleAll = (cat: Category) => {
    const ids = sourcesByCategory(cat).map((s) => s.id);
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
            <h2 className="text-lg font-bold">Configuración</h2>
            <p className="text-xs text-muted-foreground">
              {local.size} de {SOURCES.length} fuentes seleccionadas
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
          {/* Traducción */}
          <section className="mb-6">
            <h3 className="mb-2 text-xs font-black uppercase tracking-wider text-muted-foreground">
              Idioma
            </h3>
            <div className="rounded-2xl border border-border bg-card p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Languages className="h-4 w-4" />
                    Traducción
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                    Traduce al español los titulares y resúmenes de medios que no publican en español.
                  </p>
                </div>
                <OnOffSwitch checked={translate} onChange={setTranslate} label="Traducción" />
              </div>
            </div>
          </section>

          {/* Notificaciones */}
          <section className="mb-6">
            <h3 className="mb-2 text-xs font-black uppercase tracking-wider text-muted-foreground">
              Notificaciones
            </h3>
            <div className="rounded-2xl border border-border bg-card p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Bell className="h-4 w-4" />
                    Alertas
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                    Recibe notificaciones emergentes en tu móvil solo para avisos de máxima urgencia y alertas críticas.
                  </p>
                  {notifDenied && (
                    <p className="mt-1 text-[11px] font-semibold text-destructive">
                      Tu navegador tiene bloqueadas las notificaciones para esta app.
                    </p>
                  )}
                </div>
                <OnOffSwitch
                  checked={notif}
                  onChange={async (v) => {
                    if (!v) {
                      setNotif(false);
                      return;
                    }
                    const ok = await requestAlertPermission();
                    setNotifDenied(!ok);
                    setNotif(ok);
                  }}
                  label="Alertas críticas"
                />
              </div>
            </div>
          </section>


          {/* Apariencia */}
          <section className="mb-6">
            <h3 className="mb-2 text-xs font-black uppercase tracking-wider text-muted-foreground">
              Apariencia
            </h3>
            <div className="space-y-3 rounded-2xl border border-border bg-card p-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium">Modo</span>
                <div className="flex overflow-hidden rounded-full border border-border">
                  <button
                    onClick={() => setTheme("light")}
                    className={
                      "flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold " +
                      (theme === "light"
                        ? "bg-accent-brand text-accent-brand-foreground"
                        : "text-muted-foreground hover:text-foreground")
                    }
                  >
                    <Sun className="h-3.5 w-3.5" /> Claro
                  </button>
                  <button
                    onClick={() => setTheme("dark")}
                    className={
                      "flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold " +
                      (theme === "dark"
                        ? "bg-accent-brand text-accent-brand-foreground"
                        : "text-muted-foreground hover:text-foreground")
                    }
                  >
                    <Moon className="h-3.5 w-3.5" /> Oscuro
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-sm font-medium">
                  <Type className="h-4 w-4" /> Tamaño de fuente
                </span>
                <div className="flex overflow-hidden rounded-full border border-border">
                  {(["sm", "md", "lg"] as FontSize[]).map((f) => (
                    <button
                      key={f}
                      onClick={() => setFont(f)}
                      className={
                        "px-3 py-1.5 text-xs font-semibold " +
                        (font === f
                          ? "bg-accent-brand text-accent-brand-foreground"
                          : "text-muted-foreground hover:text-foreground")
                      }
                    >
                      {f === "sm" ? "Pequeña" : f === "md" ? "Mediana" : "Grande"}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Estado y diagnóstico */}
          <SourceDiagnostics ids={[...local].filter((id) => !id.startsWith("custom:"))} />

          {/* Fuentes */}
          <section>
            <h3 className="mb-2 text-xs font-black uppercase tracking-wider text-muted-foreground">
              Fuentes
            </h3>
            <div className="space-y-2">
              {CATEGORIES.map((cat) => {
                const inCat = sourcesByCategory(cat);
                const allOn = inCat.every((s) => local.has(s.id));
                const open = openCat === cat;
                const activeCount = inCat.filter((s) => local.has(s.id)).length;
                return (
                  <div key={cat} className="overflow-hidden rounded-2xl border border-border bg-card">
                    <button
                      onClick={() => setOpenCat(open ? null : cat)}
                      className="flex w-full items-center justify-between px-4 py-3 text-left"
                      aria-expanded={open}
                    >
                      <div>
                        <div className="text-sm font-bold">{cat}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {activeCount} de {inCat.length} activadas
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
                            {allOn ? "Quitar todo" : "Seleccionar todo"}
                          </button>
                        </div>
                        <ul>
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
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Fuentes propias del usuario */}
              <div className="overflow-hidden rounded-2xl border border-border bg-card">
                <button
                  onClick={() => setOpenCat(openCat === "custom" ? null : "custom")}
                  className="flex w-full items-center justify-between px-4 py-3 text-left"
                  aria-expanded={openCat === "custom"}
                >
                  <div>
                    <div className="text-sm font-bold">{CUSTOM_CATEGORY_LABEL}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {custom.filter((c) => local.has(c.id)).length} de {custom.length} activadas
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
                    selectedIds={local}
                    onToggle={toggle}
                    kind="news"
                  />
                )}
              </div>
            </div>
          </section>
        </div>

        <footer className="sticky bottom-0 border-t border-border bg-background px-5 py-3">
          <Button
            onClick={save}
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


interface SourceStatus {
  sourceId: string;
  ok: boolean;
  count: number;
  strategy: string | null;
  error: string | null;
  fetchedAt: number;
}

function SourceDiagnostics({ ids }: { ids: string[] }) {
  const qc = useQueryClient();
  const statusFn = useServerFn(getSourcesStatus);
  const retryFn = useServerFn(retrySource);
  const [overrides, setOverrides] = useState<Record<string, SourceStatus>>({});
  const [retrying, setRetrying] = useState<string | null>(null);

  const sorted = useMemo(() => [...ids].sort(), [ids]);
  const statusQuery = useQuery({
    queryKey: ["sources-status", sorted],
    queryFn: () => statusFn({ data: { sourceIds: sorted } }) as Promise<SourceStatus[]>,
    enabled: sorted.length > 0,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });

  const rows: SourceStatus[] = (statusQuery.data ?? []).map(
    (r) => overrides[r.sourceId] ?? r,
  );

  const retry = async (id: string) => {
    setRetrying(id);
    try {
      const r = (await retryFn({ data: { sourceId: id } })) as SourceStatus;
      setOverrides((o) => ({ ...o, [id]: r }));
      if (r.ok) qc.invalidateQueries({ queryKey: ["articles"] });
    } catch {
      setOverrides((o) => ({
        ...o,
        [id]: {
          sourceId: id,
          ok: false,
          count: 0,
          strategy: null,
          error: "No se pudo contactar con el servidor",
          fetchedAt: Date.now(),
        },
      }));
    } finally {
      setRetrying(null);
    }
  };

  const okCount = rows.filter((r) => r.ok).length;

  return (
    <section className="mb-6">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
          Estado de las fuentes
        </h3>
        <button
          onClick={() => statusQuery.refetch()}
          className="flex items-center gap-1 text-xs font-semibold text-accent-brand hover:underline"
        >
          <RefreshCw className={"h-3.5 w-3.5 " + (statusQuery.isFetching ? "animate-spin" : "")} />
          Comprobar
        </button>
      </div>

      <div className="rounded-2xl border border-border bg-card">
        <div className="flex items-center gap-2 border-b border-border px-4 py-2.5 text-[11px] text-muted-foreground">
          <Activity className="h-3.5 w-3.5" />
          {sorted.length === 0
            ? "Selecciona fuentes para diagnosticarlas."
            : statusQuery.isLoading
              ? "Comprobando fuentes…"
              : `${okCount} de ${rows.length} fuentes cargando correctamente`}
        </div>

        {sorted.length > 0 && (
          <ul>
            {sorted.map((id, i) => {
              const src = findSource(id);
              const st = rows.find((r) => r.sourceId === id);
              const loading = statusQuery.isLoading || retrying === id;
              return (
                <li
                  key={id}
                  className={
                    "flex items-center gap-3 px-4 py-3 " +
                    (i > 0 ? "border-t border-border" : "")
                  }
                >
                  <span className="shrink-0">
                    {loading ? (
                      <RefreshCw className="h-4 w-4 animate-spin text-muted-foreground" />
                    ) : st?.ok ? (
                      <CheckCircle2 className="h-4 w-4 text-accent-brand" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-destructive" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{src?.name ?? id}</div>
                    <div className="truncate text-[11px] text-muted-foreground">
                      {loading
                        ? "Comprobando…"
                        : st
                          ? st.ok
                            ? `OK · ${st.count} noticias${st.strategy && st.strategy !== "directo" ? ` · vía ${st.strategy}` : ""} · ${timeAgo(st.fetchedAt)}`
                            : `Fallando · ${st.error ?? "error desconocido"} · ${timeAgo(st.fetchedAt)}`
                          : "Sin datos"}
                    </div>
                  </div>
                  <button
                    onClick={() => retry(id)}
                    disabled={retrying === id}
                    className="shrink-0 rounded-full border border-border px-3 py-1.5 text-[11px] font-semibold hover:border-accent-brand/50 disabled:opacity-50"
                  >
                    Reintentar
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
