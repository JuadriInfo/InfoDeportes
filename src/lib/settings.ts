// Ajustes globales de InfoFiltro (apariencia, alertas y traducción).
// Se guardan en el dispositivo y se comparten entre Periódicos y Podcasts.
import { useEffect, useState } from "react";

export type Theme = "light" | "dark";
export type FontSize = "sm" | "md" | "lg";

export const THEME_KEY = "infofiltro.theme.v1";
export const FONT_KEY = "infofiltro.font.v1";
export const NOTIF_KEY = "infofiltro.notif.v1";
export const TRANSLATE_KEY = "infofiltro.translate.v1";

export interface AppSettings {
  theme: Theme;
  font: FontSize;
  notif: boolean;
  translate: boolean;
}

const DEFAULTS: AppSettings = {
  theme: "dark",
  font: "md",
  notif: false,
  translate: true,
};

let current: AppSettings = { ...DEFAULTS };
let loaded = false;
const listeners = new Set<(s: AppSettings) => void>();

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === "dark") root.classList.add("dark");
  else root.classList.remove("dark");
  root.style.colorScheme = theme;
}

export function applyFont(size: FontSize) {
  const root = document.documentElement;
  root.classList.remove("fs-sm", "fs-md", "fs-lg");
  root.classList.add(`fs-${size}`);
}

function load(): AppSettings {
  if (loaded || typeof window === "undefined") return current;
  loaded = true;
  try {
    const theme =
      (localStorage.getItem(THEME_KEY) as Theme | null) ??
      (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const font = (localStorage.getItem(FONT_KEY) as FontSize | null) ?? "md";
    const granted =
      "Notification" in window && Notification.permission === "granted";
    const notif = localStorage.getItem(NOTIF_KEY) === "1" && granted;
    const tr = localStorage.getItem(TRANSLATE_KEY);
    current = { theme, font, notif, translate: tr == null ? true : tr === "1" };
    applyTheme(theme);
    applyFont(font);
  } catch {}
  return current;
}

export function updateSettings(patch: Partial<AppSettings>) {
  current = { ...current, ...patch };
  try {
    if (patch.theme) {
      localStorage.setItem(THEME_KEY, current.theme);
      applyTheme(current.theme);
    }
    if (patch.font) {
      localStorage.setItem(FONT_KEY, current.font);
      applyFont(current.font);
    }
    if (patch.notif !== undefined) {
      localStorage.setItem(NOTIF_KEY, current.notif ? "1" : "0");
    }
    if (patch.translate !== undefined) {
      localStorage.setItem(TRANSLATE_KEY, current.translate ? "1" : "0");
    }
  } catch {}
  listeners.forEach((fn) => fn(current));
}

export function useAppSettings(): AppSettings {
  const [state, setState] = useState<AppSettings>(current);

  useEffect(() => {
    setState(load());
    const fn = (s: AppSettings) => setState({ ...s });
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);

  return state;
}
