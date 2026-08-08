import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react";

import { formatDuration, type Episode } from "@/lib/podcasts";
import { timeAgo } from "@/lib/news";

interface AudioContextValue {
  episode: Episode | null;
  sourceName: string;
  play: (episode: Episode, sourceName: string) => void;
  stop: () => void;
  /** La pantalla de podcasts registra aquí cómo abrir el listado del programa. */
  registerShowEpisodes: (fn: ((episode: Episode) => void) | null) => void;
}

const AudioCtx = createContext<AudioContextValue | null>(null);

export function useAudio(): AudioContextValue {
  const ctx = useContext(AudioCtx);
  if (!ctx) {
    return {
      episode: null,
      sourceName: "",
      play: () => {},
      stop: () => {},
      registerShowEpisodes: () => {},
    };
  }
  return ctx;
}

function fmtTime(s: number): string {
  if (!Number.isFinite(s) || s < 0) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, "0")}`;
}

/**
 * Capa de audio global: vive fuera de las pantallas, de modo que el episodio
 * sigue sonando al cambiar entre Podcasts y Periódicos. Sólo se detiene si el
 * usuario lo cierra o cierra la aplicación.
 */
export function AudioProvider({ children }: { children: ReactNode }) {
  const [episode, setEpisode] = useState<Episode | null>(null);
  const [sourceName, setSourceName] = useState("");
  const showEpisodesRef = useRef<((episode: Episode) => void) | null>(null);
  const [hasList, setHasList] = useState(false);

  const play = useCallback((next: Episode, name: string) => {
    setEpisode((prev) => (prev?.id === next.id ? prev : next));
    setSourceName(name);
  }, []);

  const stop = useCallback(() => setEpisode(null), []);

  const registerShowEpisodes = useCallback((fn: ((episode: Episode) => void) | null) => {
    showEpisodesRef.current = fn;
    setHasList(Boolean(fn));
  }, []);

  const value = useMemo<AudioContextValue>(
    () => ({ episode, sourceName, play, stop, registerShowEpisodes }),
    [episode, sourceName, play, stop, registerShowEpisodes],
  );

  return (
    <AudioCtx.Provider value={value}>
      {children}
      {episode && (
        <GlobalPlayer
          episode={episode}
          sourceName={sourceName}
          onClose={stop}
          {...(hasList
            ? { onShowEpisodes: () => showEpisodesRef.current?.(episode) }
            : {})}
        />
      )}
    </AudioCtx.Provider>
  );
}

function GlobalPlayer({
  episode,
  sourceName,
  onClose,
  onShowEpisodes,
}: {
  episode: Episode;
  sourceName: string;
  onClose: () => void;
  onShowEpisodes?: () => void;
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

        {onShowEpisodes && (
          <div className="mb-3 flex justify-center">
            <button
              onClick={onShowEpisodes}
              className="rounded-full border border-border bg-card px-4 py-2 text-xs font-bold hover:border-accent-brand/50"
            >
              Episodios anteriores
            </button>
          </div>
        )}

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
          if (!viaProxy) setViaProxy(true);
        }}
      />
    </div>
  );
}
