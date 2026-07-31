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

export const SOURCES: Source[] = [
  // Agencias
  { id: "reuters", name: "Reuters", category: "Agencias", feed: "https://www.reutersagency.com/feed/?best-topics=world&post_type=best", site: "https://www.reuters.com" },
  { id: "efe", name: "EFE", category: "Agencias", feed: "https://efe.com/rss/?feed=espana", site: "https://www.efe.com" },
  { id: "europapress", name: "Europa Press", category: "Agencias", feed: "https://www.europapress.es/rss/rss.aspx", site: "https://www.europapress.es" },

  // Nacionales
  { id: "elpais", name: "El País", category: "Nacionales", feed: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/portada", site: "https://elpais.com" },
  { id: "elmundo", name: "El Mundo", category: "Nacionales", feed: "https://e00-elmundo.uecdn.es/elmundo/rss/portada.xml", site: "https://www.elmundo.es" },
  { id: "elconfidencial", name: "El Confidencial", category: "Nacionales", feed: "https://rss.elconfidencial.com/espana/", site: "https://www.elconfidencial.com" },
  { id: "eldiario", name: "elDiario.es", category: "Nacionales", feed: "https://www.eldiario.es/rss/", site: "https://www.eldiario.es" },
  { id: "infolibre", name: "InfoLibre", category: "Nacionales", feed: "https://www.infolibre.es/feeds/rss/", site: "https://www.infolibre.es" },
  { id: "lavanguardia", name: "La Vanguardia", category: "Nacionales", feed: "https://www.lavanguardia.com/rss/home.xml", site: "https://www.lavanguardia.com" },
  { id: "publico", name: "Público", category: "Nacionales", feed: "https://www.publico.es/rss/", site: "https://www.publico.es" },

  // Internacionales
  { id: "aljazeera", name: "Al Jazeera", category: "Internacionales", feed: "https://www.aljazeera.com/xml/rss/all.xml", site: "https://www.aljazeera.com" },
  { id: "bbc", name: "BBC News", category: "Internacionales", feed: "https://feeds.bbci.co.uk/mundo/rss.xml", site: "https://www.bbc.com/mundo" },
  { id: "descifrando", name: "Descifrando la Guerra", category: "Internacionales", feed: "https://www.descifrandolaguerra.es/feed/", site: "https://www.descifrandolaguerra.es" },
  { id: "euronews", name: "Euronews", category: "Internacionales", feed: "https://www.euronews.com/rss?level=vertical&name=news", site: "https://www.euronews.com" },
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
