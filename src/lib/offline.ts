import { useEffect, useMemo } from "react";

// Copia local del último contenido descargado. Permite que la app abra al
// instante y siga mostrando las noticias y podcasts recientes sin conexión.
const PREFIX = "infofiltro:offline:";
const MAX_AGE_MS = 24 * 3600_000;

export function readSnapshot<T>(key: string): T[] | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { at: number; items: T[] };
    if (!parsed?.items || Date.now() - parsed.at > MAX_AGE_MS) return null;
    return parsed.items;
  } catch {
    return null;
  }
}

export function writeSnapshot<T>(key: string, items: T[]): void {
  if (typeof localStorage === "undefined" || items.length === 0) return;
  try {
    localStorage.setItem(
      PREFIX + key,
      JSON.stringify({ at: Date.now(), items: items.slice(0, 200) }),
    );
  } catch {
    // Sin espacio: la copia offline es opcional.
  }
}

/**
 * Devuelve los datos en vivo cuando existen y, mientras tanto (o sin
 * conexión), la última copia guardada en el dispositivo.
 */
export function useOfflineData<T>(key: string, live: T[] | undefined): T[] {
  useEffect(() => {
    if (live && live.length > 0) writeSnapshot(key, live);
  }, [key, live]);

  return useMemo(() => {
    if (live && live.length > 0) return live;
    return readSnapshot<T>(key) ?? [];
  }, [key, live]);
}

/** Evita que un snapshot antiguo reintroduzca fuentes desmarcadas. */
export function useSelectedOfflineData<T>(
  key: string,
  live: T[] | undefined,
  isSelected: (item: T) => boolean,
): T[] {
  const items = useOfflineData(key, live);
  return useMemo(() => items.filter(isSelected), [items, isSelected]);
}
