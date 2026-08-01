export type Category = "Nacionales" | "Internacionales" | "Agencias";

export const CATEGORIES: Category[] = [
  "Nacionales",
  "Internacionales",
  "Agencias",
];

export interface Source {
  id: string;
  name: string;
  category: Category;
  feed: string;
  site: string;
}

const GN = "https://news.google.com";

export const SOURCES: Source[] = [
  // Nacionales
  { id: "espana", name: "España", category: "Nacionales", feed: `${GN}/rss/search?q=españa&hl=es&gl=ES&ceid=ES:es`, site: GN },
  { id: "politica", name: "Política", category: "Nacionales", feed: `${GN}/rss/search?q=política+españa&hl=es&gl=ES&ceid=ES:es`, site: GN },
  { id: "economia", name: "Economía", category: "Nacionales", feed: `${GN}/rss/search?q=economía+españa&hl=es&gl=ES&ceid=ES:es`, site: GN },

  // Internacionales
  { id: "internacional", name: "Internacional", category: "Internacionales", feed: `${GN}/rss/search?q=noticias+internacionales&hl=es&gl=ES&ceid=ES:es`, site: GN },
  { id: "deportes", name: "Deportes", category: "Internacionales", feed: `${GN}/rss/search?q=deportes&hl=es&gl=ES&ceid=ES:es`, site: GN },
  { id: "tecnologia", name: "Tecnología", category: "Internacionales", feed: `${GN}/rss/search?q=tecnología&hl=es&gl=ES&ceid=ES:es`, site: GN },

  // Agencias
  { id: "ciencia", name: "Ciencia", category: "Agencias", feed: `${GN}/rss/search?q=ciencia&hl=es&gl=ES&ceid=ES:es`, site: GN },
  { id: "cultura", name: "Cultura", category: "Agencias", feed: `${GN}/rss/search?q=cultura+arte&hl=es&gl=ES&ceid=ES:es`, site: GN },
];



export function sourcesByCategory(cat: Category): Source[] {
  return SOURCES.filter((s) => s.category === cat).sort((a, b) =>
    a.name.localeCompare(b.name, "es"),
  );
}

export function findSource(id: string): Source | undefined {
  return SOURCES.find((s) => s.id === id);
}

export interface Article {
  id: string;
  sourceId: string;
  title: string;
  summary: string;
  publishedAt: number;
  url: string;
  image?: string;
}

export function timeAgo(ts: number): string {
  const diff = Math.max(0, Date.now() - ts);
  const m = Math.floor(diff / 60_000);
  if (m < 1) return "Ahora mismo";
  if (m < 60) return `Hace ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `Hace ${h} h`;
  const d = Math.floor(h / 24);
  return `Hace ${d} d`;
}
