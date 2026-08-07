import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Settings2,
  X,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  Play,
  Pause,
  ArrowUp,
  Headphones,
} from "lucide-react";

import {
  PODCASTS,
  PODCAST_CATEGORIES,
  podcastsByCategory,
  findPodcast,
  formatDuration,
  type Episode,
  type PodcastCategory,
} from "@/lib/podcasts";
import { getEpisodes, getCustomEpisodes, getPodcastShow } from "@/lib/podcasts.functions";
import { timeAgo } from "@/lib/news";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { rememberSection } from "@/lib/section";
import { useAppSettings } from "@/lib/settings";
import { useScrollMemory } from "@/lib/scroll-memory";

import { fetchWeather, cachedWeather, type Weather } from "@/lib/weather";
import { useSelectedOfflineData } from "@/lib/offline";
import { AppMenu } from "@/components/app-menu";
import { WeatherWidget } from "@/components/weather-widget";
import { BannerSlot } from "@/components/banner-slot";

import { CustomSourcesPanel } from "@/components/custom-sources-panel";
import {
  CUSTOM_CATEGORY_LABEL,
  CUSTOM_PODCAST_KEY,
  loadCustom,
  saveCustom,
  type CustomSource,
} from "@/lib/custom-sources";


export const Route = createFileRoute("/podcasts")({
  head: () => ({
    meta: [
      { title: "Podcasts — InfoFiltro" },
      {
        name: "description",
        content:
          "Escucha los informativos en audio de EL PAÍS, EFE, EL MUNDO y Servimedia dentro de InfoFiltro.",
      },
      { property: "og:title", content: "Podcasts — InfoFiltro" },
      {
        property: "og:description",
        content:
          "Escucha los informativos en audio de EL PAÍS, EFE, EL MUNDO y Servimedia dentro de InfoFiltro.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "theme-color", content: "#0b0d10" },
    ],
    links: [{ rel: "manifest", href: "/manifest.webmanifest" }],
  }),
  component: PodcastsPage,
});

const PODCAST_KEY = "infofiltro.podcasts.v1";

function PodcastsPage() {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [ready, setReady] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  const [playing, setPlaying] = useState<Episode | null>(null);
  const [query, setQuery] = useState("");
  const [detail, setDetail] = useState<
    { id: string; name: string; feedUrl?: string; openList?: boolean } | null
  >(null);


  const [weather, setWeather] = useState<Weather | null>(null);
  const [custom, setCustom] = useState<CustomSource[]>([]);
  const [customReady, setCustomReady] = useState(false);

  // Ajustes globales (tema, tamaño de letra, alertas y traducción).
  useAppSettings();
  // Memoria de posición al volver de un episodio o de la sección de noticias.
  useScrollMemory("podcasts", !detail);



  useEffect(() => {
    rememberSection("podcasts");
    const last = cachedWeather();
    if (last) setWeather(last);
    fetchWeather()
      .then((w) => setWeather(w ?? last ?? null))
      .catch(() => setWeather(last ?? null));
    setCustom(loadCustom(CUSTOM_PODCAST_KEY));
    setCustomReady(true);
    try {
      const raw = localStorage.getItem(PODCAST_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const valid = (Array.isArray(parsed) ? parsed : []).filter(
          (id: unknown) =>
            typeof id === "string" &&
            (id.startsWith("custom:") || PODCASTS.some((p) => p.id === id)),
        );
        setSelected(new Set(valid as string[]));
      }
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(PODCAST_KEY, JSON.stringify([...selected]));
    } catch {}
  }, [selected, ready]);

  useEffect(() => {
    if (!customReady) return;
    saveCustom(CUSTOM_PODCAST_KEY, custom);
  }, [custom, customReady]);

  // Primera vez: se abre la configuración para elegir programas.
  useEffect(() => {
    if (ready && selected.size === 0) setShowConfig(true);
  }, [ready, selected.size]);

  useEffect(() => {
    if (playing && !selected.has(playing.podcastId)) setPlaying(null);
  }, [selected, playing]);
  const ids = useMemo(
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
  const customName = useMemo(() => new Map(custom.map((c) => [c.id, c.name])), [custom]);
  const nameOf = (podcastId: string) =>
    findPodcast(podcastId)?.name ?? customName.get(podcastId) ?? "Podcast";

  const fetchFn = useServerFn(getEpisodes);
  const episodesQuery = useQuery({
    queryKey: ["episodes", ids],
    queryFn: () => fetchFn({ data: { podcastIds: ids } }) as Promise<Episode[]>,
    enabled: ready && ids.length > 0,
    staleTime: 10 * 60_000,
    refetchOnWindowFocus: false,
  });

  const customFn = useServerFn(getCustomEpisodes);
  const customQuery = useQuery({
    queryKey: ["custom-episodes", customFeeds.map((f) => f.id)],
    queryFn: () => customFn({ data: { feeds: customFeeds } }) as Promise<Episode[]>,
    enabled: ready && customFeeds.length > 0,
    staleTime: 15 * 60_000,
    refetchOnWindowFocus: false,
  });

  const liveEpisodes = useMemo(
    () =>
      [...(episodesQuery.data ?? []), ...(customQuery.data ?? [])].sort(
        (a, b) => b.publishedAt - a.publishedAt,
      ),
    [episodesQuery.data, customQuery.data],
  );
  // Copia local: los últimos episodios siguen visibles sin conexión.
  const episodeIsSelected = useCallback(
    (episode: Episode) => selected.has(episode.podcastId),
    [selected],
  );
  const allEpisodes = useSelectedOfflineData<Episode>(
    "episodes",
    liveEpisodes,
    episodeIsSelected,
  );

  // Por defecto sólo los capítulos más recientes (últimas 48 h). El buscador
  // permite recuperar episodios anteriores.
  const episodes = useMemo(() => {
    // Sólo programas marcados ahora mismo (incluida la copia sin conexión).
    const pool = allEpisodes.filter((ep) => selected.has(ep.podcastId));
    const needle = query.trim().toLowerCase();
    if (needle) {
      return pool.filter((ep) => {
        const pod = findPodcast(ep.podcastId);
        return `${ep.title} ${ep.description} ${nameOf(ep.podcastId)} ${pod?.publisher ?? ""}`
          .toLowerCase()
          .includes(needle);
      });
    }
    const cutoff = Date.now() - 48 * 3600_000;
    const recent = pool.filter((ep) => ep.publishedAt >= cutoff);
    // Si ningún programa ha publicado hoy, se muestran los últimos disponibles.
    return recent.length > 0 ? recent : pool.slice(0, 12);
  }, [allEpisodes, query, customName, selected]);


  const [showTop, setShowTop] = useState(false);
  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 240);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-2xl px-4 pb-40">
        <div className="sticky top-0 z-30 -mx-4 border-b border-border/60 bg-background/85 px-4 pb-3 pt-4 backdrop-blur-md">
          <header className="mb-3 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <AppMenu />
              <h1 className="pointer-events-none select-none truncate text-3xl font-black tracking-tight [-webkit-touch-callout:none]">
                <span className="text-foreground">Info</span>
                <span className="text-accent-brand">Filtro</span>
              </h1>

            </div>
            <WeatherWidget weather={weather} />
          </header>

          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                  if (e.key === "Escape") {
                    setQuery("");
                    e.currentTarget.blur();
                  }
                }}
                placeholder=""
                aria-label="Buscar episodios"
                enterKeyHint="search"
                className="h-11 rounded-2xl border-border bg-card pl-9 pr-9 text-sm"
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
            <Link
              to="/"
              onClick={() => rememberSection("news")}
              className="flex h-11 shrink-0 items-center rounded-2xl border border-border bg-card px-3 text-xs font-semibold text-foreground hover:border-accent-brand/40"
            >
              Ir a periódico
            </Link>
            <button
              onClick={() => setShowConfig(true)}
              aria-label="Seleccionar fuente"
              className="flex h-11 shrink-0 items-center gap-1.5 rounded-2xl border border-border bg-card px-3 text-xs font-semibold text-foreground hover:border-accent-brand/40"
            >
              <Settings2 className="h-4 w-4" />
              <span className="hidden sm:inline">Seleccionar fuente</span>
            </button>
          </div>

          <BannerSlot />
        </div>



        <div className="pt-4">

          {selected.size === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
              <h2 className="text-base font-semibold">Elige tus podcasts</h2>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
                Selecciona los programas de audio que quieres seguir. Se guardarán en tu
                dispositivo.
              </p>
              <Button onClick={() => setShowConfig(true)} className="mt-4 rounded-full">
                Configurar podcasts
              </Button>
            </div>
          ) : episodesQuery.isLoading ? (
            <ul className="space-y-3">
              {[0, 1, 2].map((i) => (
                <li
                  key={i}
                  className="h-28 animate-pulse rounded-2xl border border-border bg-card"
                />
              ))}
            </ul>
          ) : episodes.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
              {query
                ? "Sin resultados para tu búsqueda."
                : "No se pudieron cargar los episodios. Inténtalo de nuevo en unos minutos."}
            </div>
          ) : (
            <ul className="space-y-3">
              {episodes.map((ep) => (
                <EpisodeCard
                  key={ep.id}
                  episode={ep}
                  sourceName={nameOf(ep.podcastId)}
                  active={playing?.id === ep.id}
                  onPlay={() => {
                    // No se reinicia si ya está sonando: el reproductor conserva
                    // la posición exacta al pausar y reanudar.
                    if (playing?.id !== ep.id) setPlaying(ep);
                  }}
                />
              ))}
            </ul>
          )}
        </div>
      </div>

      {showTop && !playing && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Ir a inicio"
          className="fixed bottom-6 right-5 z-40 flex items-center gap-1.5 rounded-full bg-accent-brand px-4 py-3 text-xs font-bold text-accent-brand-foreground shadow-lg"
        >
          <ArrowUp className="h-4 w-4" />
          Ir a inicio
        </button>
      )}


      {playing && (
        <AudioPlayer
          episode={playing}
          sourceName={nameOf(playing.podcastId)}
          onClose={() => setPlaying(null)}
          onShowEpisodes={() => {
            const c = custom.find((x) => x.id === playing.podcastId);
            setDetail({
              id: playing.podcastId,
              name: nameOf(playing.podcastId),
              openList: true,
              ...(c ? { feedUrl: c.url } : {}),
            });
          }}
        />
      )}

      {detail && (
        <PodcastDetail
          podcastId={detail.id}
          name={detail.name}
          {...(detail.feedUrl ? { feedUrl: detail.feedUrl } : {})}
          onClose={() => setDetail(null)}
          onPlay={(ep) => {
            if (playing?.id !== ep.id) setPlaying(ep);
          }}
          activeId={playing?.id ?? null}
          openList={detail.openList ?? false}
        />
      )}

      {showConfig && (
        <PodcastConfig
          selected={selected}
          setSelected={setSelected}
          custom={custom}
          setCustom={setCustom}
          onClose={() => setShowConfig(false)}
        />
      )}
    </div>
  );
}

function EpisodeCard({
  episode,
  sourceName,
  active,
  onPlay,
}: {
  episode: Episode;
  sourceName: string;
  active: boolean;
  onPlay: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const duration = formatDuration(episode.duration);

  return (
    <li
      className={
        "overflow-hidden rounded-2xl border bg-card transition-colors " +
        (active ? "border-accent-brand" : "border-border hover:border-accent-brand/40")
      }
    >
      <div className="flex gap-3 p-3">
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-muted">
          {episode.image && !imgFailed ? (
            <img
              src={episode.image}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-accent-brand">
              <Headphones className="h-7 w-7" />
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-x-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            <span className="text-accent-brand">{sourceName}</span>
            <span aria-hidden="true">·</span>
            <span>{timeAgo(episode.publishedAt)}</span>
            {duration && (
              <>
                <span aria-hidden="true">·</span>
                <span>{duration}</span>
              </>
            )}
          </div>
          <h2 className="line-clamp-2 text-sm font-semibold leading-snug">
            {episode.title}
          </h2>
          {episode.description && (
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
              {episode.description}
            </p>
          )}
          <button
            onClick={onPlay}
            className="mt-2 inline-flex items-center rounded-full bg-accent-brand px-4 py-1.5 text-xs font-semibold text-accent-brand-foreground hover:opacity-90"
          >
            {active ? "En reproducción" : "Escuchar"}
          </button>

        </div>
      </div>
    </li>
  );
}

function fmtTime(s: number): string {
  if (!Number.isFinite(s) || s < 0) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, "0")}`;
}

function AudioPlayer({
  episode,
  sourceName,
  onClose,
  onShowEpisodes,
}: {
  episode: Episode;
  sourceName: string;
  onClose: () => void;
  onShowEpisodes: () => void;
}) {
  const ref = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [viaProxy, setViaProxy] = useState(false);

  useEffect(() => {
    setCurrent(0);
    setDuration(0);
    setViaProxy(false);
  }, [episode.audio]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.play().then(
      () => setPlaying(true),
      () => setPlaying(false),
    );
  }, [episode.audio, viaProxy]);


  const toggle = () => {
    const el = ref.current;
    if (!el) return;
    if (el.paused) el.play().then(() => setPlaying(true), () => {});
    else {
      el.pause();
      setPlaying(false);
    }
  };

  // Saltos acumulativos de 10 s en ambos sentidos.
  const skip = (delta: number) => {
    const el = ref.current;
    if (!el) return;
    const max = el.duration || duration || 0;
    const next = Math.min(Math.max(0, el.currentTime + delta), max || el.currentTime + delta);
    el.currentTime = next;
    setCurrent(next);
  };

  const pct = duration > 0 ? (current / duration) * 100 : 0;


  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background/97 backdrop-blur-md">
      <div className="mx-auto max-w-2xl px-5 pb-6 pt-4">
        <div className="mb-3 flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-bold uppercase tracking-wide text-accent-brand">
              {sourceName}
            </div>
            <h3 className="mt-1 line-clamp-3 text-base font-bold leading-snug">
              {episode.title}
            </h3>
            <div className="mt-1 text-[11px] uppercase tracking-wide text-muted-foreground">
              {timeAgo(episode.publishedAt)}
              {formatDuration(episode.duration) && ` · ${formatDuration(episode.duration)}`}
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar reproductor"
            className="shrink-0 rounded-full p-2 text-muted-foreground hover:bg-muted"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-3 flex items-center justify-center gap-6">
          <button
            onClick={() => skip(-10)}
            aria-label="Retroceder 10 segundos"
            className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-card text-foreground"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button
            onClick={toggle}
            aria-label={playing ? "Pausar" : "Reproducir"}
            className="flex h-16 w-16 items-center justify-center rounded-full bg-accent-brand text-accent-brand-foreground"
          >
            {playing ? <Pause className="h-7 w-7" /> : <Play className="h-7 w-7" />}
          </button>
          <button
            onClick={() => skip(10)}
            aria-label="Avanzar 10 segundos"
            className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-card text-foreground"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </div>

        <div className="mb-3 flex justify-center">
          <button
            onClick={onShowEpisodes}
            className="rounded-full border border-border bg-card px-4 py-2 text-xs font-bold hover:border-accent-brand/50"
          >
            Episodios anteriores
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="w-10 shrink-0 text-[11px] tabular-nums text-muted-foreground">
            {fmtTime(current)}
          </span>
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={0.5}
            value={current}
            aria-label="Progreso"
            onInput={(e) => {
              const v = Number(e.currentTarget.value);
              setCurrent(v);
              if (ref.current) ref.current.currentTime = v;
            }}
            onChange={(e) => {
              const v = Number(e.target.value);
              setCurrent(v);
              if (ref.current) ref.current.currentTime = v;
            }}
            className="h-2.5 flex-1 cursor-pointer touch-none appearance-none rounded-full bg-muted [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-[var(--accent-brand)] [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[var(--accent-brand)] [&::-webkit-slider-thumb]:shadow"
            style={{
              background: `linear-gradient(to right, var(--accent-brand) ${pct}%, var(--muted) ${pct}%)`,
            }}
          />
          <span className="w-10 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground">
            {fmtTime(duration)}
          </span>
        </div>
      </div>
      <audio
        ref={ref}
        src={viaProxy ? `/api/public/audio?url=${encodeURIComponent(episode.audio)}` : episode.audio}
        preload="metadata"
        crossOrigin={viaProxy ? undefined : "anonymous"}
        onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => {
          // "Antiseguro": si el servidor del podcast bloquea la reproducción
          // directa, se reintenta a través del puente interno.
          if (!viaProxy) setViaProxy(true);
        }}
      />

    </div>
  );
}

function PodcastConfig({
  selected,
  setSelected,
  custom,
  setCustom,
  onClose,
}: {
  selected: Set<string>;
  setSelected: (s: Set<string>) => void;
  custom: CustomSource[];
  setCustom: (list: CustomSource[]) => void;
  onClose: () => void;
}) {
  const [localOfficial, setLocalOfficial] = useState<Set<string>>(
    () => new Set([...selected].filter((id) => !id.startsWith("custom:"))),
  );
  const [localCustom, setLocalCustom] = useState<Set<string>>(
    () => new Set([...selected].filter((id) => id.startsWith("custom:"))),
  );
  const [openCat, setOpenCat] = useState<PodcastCategory | "custom" | null>(null);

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

  const toggleAll = (cat: PodcastCategory) => {
    const ids = podcastsByCategory(cat).map((p) => p.id);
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
            Selecciona o deselecciona cada podcast que desees ver en tu pantalla de inicio
            y dale al botón guardar.
          </p>

          {PODCAST_CATEGORIES.map((cat) => {
            const inCat = podcastsByCategory(cat);
            const open = openCat === cat;
            const activeCount = inCat.filter((p) => localOfficial.has(p.id)).length;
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
                        {inCat.every((p) => localOfficial.has(p.id))
                          ? "Quitar todo"
                          : "Seleccionar todo"}
                      </button>
                    </div>
                    <ul>
                      {inCat.map((p, i) => (
                        <li
                          key={p.id}
                          className={
                            "flex items-center gap-3 px-4 py-3 " +
                            (i > 0 ? "border-t border-border" : "")
                          }
                        >
                          <Checkbox
                            id={`pod-${p.id}`}
                            checked={localOfficial.has(p.id)}
                            onCheckedChange={() => toggleOfficial(p.id)}
                          />
                          <label
                            htmlFor={`pod-${p.id}`}
                            className="flex-1 cursor-pointer text-sm font-medium"
                          >
                            {p.name}
                            <span className="ml-2 text-[11px] text-muted-foreground">
                              {p.publisher}
                            </span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}

          {/* Podcasts añadidos por el usuario */}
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
                kind="podcast"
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


// Ficha de un programa: cabecera limpia (portada, título y descripción) y, bajo
// demanda, el listado completo y compacto de episodios anteriores.
function PodcastDetail({
  podcastId,
  name,
  feedUrl,
  onClose,
  onPlay,
  activeId,
  openList = false,
}: {
  podcastId: string;
  name: string;
  feedUrl?: string;
  onClose: () => void;
  onPlay: (ep: Episode) => void;
  activeId: string | null;
  openList?: boolean;
}) {
  const load = useServerFn(getPodcastShow);
  const [showList, setShowList] = useState(openList);
  const [visible, setVisible] = useState(20);

  const query = useQuery({
    queryKey: ["podcast-show", podcastId],
    queryFn: () =>
      load({ data: { podcastId, ...(feedUrl ? { feedUrl, name } : {}), limit: 150 } }),
    staleTime: 5 * 60_000,
  });

  const show = query.data?.show;
  const episodes = query.data?.episodes ?? [];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-background">
      <div className="mx-auto max-w-2xl px-4 pb-24 pt-5">
        <div className="mb-4 flex items-center justify-between">
          <button
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-2 text-xs font-semibold"
          >
            <ChevronLeft className="h-4 w-4" />
            Volver
          </button>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-full p-2 text-muted-foreground hover:bg-muted"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="rounded-3xl border border-border bg-card p-5 text-center">
          <div className="mx-auto h-32 w-32 overflow-hidden rounded-2xl bg-muted">
            {show?.image ? (
              <img
                src={show.image}
                alt=""
                loading="lazy"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Headphones className="h-10 w-10 text-muted-foreground" />
              </div>
            )}
          </div>
          <h1 className="mt-4 text-xl font-bold">{show?.title ?? name}</h1>
          {show?.publisher && (
            <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-accent-brand">
              {show.publisher}
            </p>
          )}
          {show?.description && (
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {show.description}
            </p>
          )}
          {query.isLoading && (
            <p className="mt-3 text-sm text-muted-foreground">Cargando programa…</p>
          )}
        </div>

        {!showList ? (
          <Button
            onClick={() => setShowList(true)}
            disabled={query.isLoading || episodes.length === 0}
            className="mt-5 w-full rounded-full"
          >
            Ver lista de episodios anteriores
          </Button>
        ) : (
          <div className="mt-5">
            <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">
              Episodios anteriores
            </h2>
            <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
              {episodes.slice(0, visible).map((ep, i) => (
                <li key={ep.id} className="flex items-center gap-3 px-3 py-3">
                  <span className="w-6 shrink-0 text-right text-xs font-bold text-muted-foreground">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-semibold">{ep.title}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {timeAgo(ep.publishedAt)}
                      {formatDuration(ep.duration) ? ` · ${formatDuration(ep.duration)}` : ""}
                    </p>
                  </div>
                  <button
                    onClick={() => onPlay(ep)}
                    aria-label={`Reproducir ${ep.title}`}
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                      activeId === ep.id
                        ? "bg-accent-brand text-accent-brand-foreground"
                        : "border border-border bg-background"
                    }`}
                  >
                    <Play className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
            {visible < episodes.length && (
              <Button
                variant="outline"
                onClick={() => setVisible((v) => v + 30)}
                className="mt-3 w-full rounded-full"
              >
                Cargar más episodios
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
