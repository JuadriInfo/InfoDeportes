import type { Article } from "./news";

// Destacados: agrupa noticias que hablan de lo mismo en distintos periódicos y
// las ordena por consenso informativo (cuántos medios seleccionados la cubren).

const STOPWORDS = new Set([
  "de","la","el","los","las","un","una","unos","unas","y","o","que","en","a","al","del",
  "por","para","con","sin","sobre","tras","entre","su","sus","se","lo","le","les","es",
  "son","ser","fue","han","ha","he","hay","como","más","mas","pero","ya","no","si","este",
  "esta","estos","estas","ese","esa","the","of","to","in","and","for","on","at","from",
]);

function tokens(title: string): Set<string> {
  return new Set(
    title
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9ñ\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 3 && !STOPWORDS.has(w)),
  );
}

function similarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let shared = 0;
  for (const w of a) if (b.has(w)) shared++;
  return shared / Math.min(a.size, b.size);
}

export interface Highlight {
  article: Article;
  /** Número de periódicos distintos que publican la misma noticia. */
  sources: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

// Destacados acumulados: todas las noticias marcadas como principales/portada
// de cada medio en cualquier ronda de ingesta de las últimas 24 horas.
// No depende de coincidencias entre medios: la lista crece a lo largo del día
// y sólo se retira lo que supera las 24 h.
export function pickFeatured(articles: Article[]): Article[] {
  const since = Date.now() - DAY_MS;
  const seen = new Set<string>();
  return articles
    .filter((a) => a.featured && a.publishedAt >= since)
    .filter((a) => (seen.has(a.url) ? false : (seen.add(a.url), true)))
    .sort((a, b) => b.publishedAt - a.publishedAt);
}

export function rankByConsensus(articles: Article[]): Highlight[] {
  // Ventana estricta: sólo lo publicado en las últimas 24 horas.
  const since = Date.now() - DAY_MS;
  const recent = articles.filter((a) => a.publishedAt >= since);

  const items = recent.map((a) => ({ a, t: tokens(a.title) }));
  const clusters: Array<{ lead: Article; toks: Set<string>; sources: Set<string> }> = [];

  for (const it of items) {
    const found = clusters.find((c) => similarity(c.toks, it.t) >= 0.5);
    if (found) {
      found.sources.add(it.a.sourceId);
      if (it.a.publishedAt > found.lead.publishedAt) found.lead = it.a;
    } else {
      clusters.push({ lead: it.a, toks: it.t, sources: new Set([it.a.sourceId]) });
    }
  }

  return clusters
    .map((c) => ({ article: c.lead, sources: c.sources.size }))
    // Sólo lo que se repite: cubierto por 2 o más medios distintos.
    .filter((h) => h.sources > 1)
    .sort(
      (x, y) =>
        y.sources - x.sources || y.article.publishedAt - x.article.publishedAt,
    );
}

