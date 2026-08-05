import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { translateBatch } from "./translate.functions";
import { findSource, type Article } from "./news";

const CACHE_KEY = "infofiltro.translations.v1";
const memCache = new Map<string, string>();
let loaded = false;

function loadCache() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) {
      for (const [k, v] of Object.entries(JSON.parse(raw) as Record<string, string>)) {
        memCache.set(k, v);
      }
    }
  } catch {}
}

function persist() {
  try {
    // Se guardan como mucho 600 entradas para no llenar el almacenamiento.
    const entries = [...memCache.entries()].slice(-600);
    localStorage.setItem(CACHE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {}
}

// Traductor integrado del dispositivo (API Translator de Chrome/Android).
async function deviceTranslator(source: string): Promise<{
  translate: (t: string) => Promise<string>;
} | null> {
  try {
    const T = (globalThis as unknown as Record<string, any>)["Translator"];
    if (!T?.create) return null;
    if (T.availability) {
      const state = await T.availability({
        sourceLanguage: source,
        targetLanguage: "es",
      });
      if (state === "unavailable") return null;
    }
    return await T.create({ sourceLanguage: source, targetLanguage: "es" });
  } catch {
    return null;
  }
}

/**
 * Traduce al español los titulares y resúmenes de las fuentes extranjeras.
 * Prioriza el traductor del propio dispositivo y, si no está disponible,
 * recurre al servidor. Los resultados se cachean en el navegador.
 */
export function useTranslatedArticles(articles: Article[], enabled: boolean): Article[] {
  const serverTranslate = useServerFn(translateBatch);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!enabled || articles.length === 0) return;
    loadCache();
    let cancelled = false;

    const byLang = new Map<string, Set<string>>();
    for (const a of articles) {
      const lang = findSource(a.sourceId)?.lang ?? "es";
      if (lang === "es") continue;
      for (const text of [a.title, a.summary]) {
        if (!text || memCache.has(`${lang}:${text}`)) continue;
        if (!byLang.has(lang)) byLang.set(lang, new Set());
        byLang.get(lang)!.add(text);
      }
    }
    if (byLang.size === 0) return;

    (async () => {
      for (const [lang, set] of byLang) {
        const texts = [...set].slice(0, 60);
        let results: string[] | null = null;

        const device = await deviceTranslator(lang);
        if (device) {
          try {
            results = [];
            for (const t of texts) results.push(await device.translate(t));
          } catch {
            results = null;
          }
        }
        if (!results) {
          try {
            const r = await serverTranslate({ data: { texts } });
            results = r.texts;
          } catch {
            results = null;
          }
        }
        if (cancelled || !results) continue;
        texts.forEach((t, i) => memCache.set(`${lang}:${t}`, results![i] ?? t));
        persist();
        setVersion((v) => v + 1);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [articles, enabled, serverTranslate]);

  if (!enabled) return articles;
  void version;
  return articles.map((a) => {
    const lang = findSource(a.sourceId)?.lang ?? "es";
    if (lang === "es") return a;
    return {
      ...a,
      title: memCache.get(`${lang}:${a.title}`) ?? a.title,
      summary: memCache.get(`${lang}:${a.summary}`) ?? a.summary,
    };
  });
}
