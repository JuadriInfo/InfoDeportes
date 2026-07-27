export type Category = "Nacionales" | "Internacionales" | "Agencias" | "Deportes";

export const CATEGORIES: Category[] = [
  "Nacionales",
  "Internacionales",
  "Agencias",
  "Deportes",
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
  { id: "ap", name: "Associated Press (AP)", category: "Agencias", feed: "https://rsshub.app/apnews/topics/apf-topnews", site: "https://apnews.com" },
  { id: "ansa", name: "ANSA", category: "Agencias", feed: "https://www.ansa.it/sito/ansait_rss.xml", site: "https://www.ansa.it" },

  // Nacionales
  { id: "elpais", name: "El País", category: "Nacionales", feed: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/portada", site: "https://elpais.com" },
  { id: "elmundo", name: "El Mundo", category: "Nacionales", feed: "https://e00-elmundo.uecdn.es/elmundo/rss/portada.xml", site: "https://www.elmundo.es" },
  { id: "abc", name: "ABC", category: "Nacionales", feed: "https://www.abc.es/rss/feeds/abc_Portada.xml", site: "https://www.abc.es" },
  { id: "eldiario", name: "elDiario.es", category: "Nacionales", feed: "https://www.eldiario.es/rss/", site: "https://www.eldiario.es" },
  { id: "infolibre", name: "InfoLibre", category: "Nacionales", feed: "https://www.infolibre.es/feeds/rss/", site: "https://www.infolibre.es" },
  { id: "larazon", name: "La Razón", category: "Nacionales", feed: "https://www.larazon.es/rss/portada.xml", site: "https://www.larazon.es" },
  { id: "lavanguardia", name: "La Vanguardia", category: "Nacionales", feed: "https://www.lavanguardia.com/rss/home.xml", site: "https://www.lavanguardia.com" },
  { id: "publico", name: "Público", category: "Nacionales", feed: "https://www.publico.es/rss/", site: "https://www.publico.es" },

  // Internacionales
  { id: "aljazeera", name: "Al Jazeera", category: "Internacionales", feed: "https://www.aljazeera.com/xml/rss/all.xml", site: "https://www.aljazeera.com" },
  { id: "bbc", name: "BBC News", category: "Internacionales", feed: "https://feeds.bbci.co.uk/mundo/rss.xml", site: "https://www.bbc.com/mundo" },
  { id: "cnnes", name: "CNN en Español", category: "Internacionales", feed: "https://cnnespanol.cnn.com/feed/", site: "https://cnnespanol.cnn.com" },
  { id: "descifrando", name: "Descifrando la Guerra", category: "Internacionales", feed: "https://www.descifrandolaguerra.es/feed/", site: "https://www.descifrandolaguerra.es" },
  { id: "elsalto", name: "El Salto (Internacional)", category: "Internacionales", feed: "https://www.elsaltodiario.com/general/rss", site: "https://www.elsaltodiario.com/internacional" },
  { id: "euronews", name: "Euronews", category: "Internacionales", feed: "https://www.euronews.com/rss?level=vertical&name=news", site: "https://www.euronews.com" },
  { id: "guardian", name: "The Guardian", category: "Internacionales", feed: "https://www.theguardian.com/world/rss", site: "https://www.theguardian.com" },
  { id: "lemonde", name: "Le Monde", category: "Internacionales", feed: "https://www.lemonde.fr/rss/une.xml", site: "https://www.lemonde.fr" },
  { id: "nytes", name: "The New York Times (Español)", category: "Internacionales", feed: "https://www.nytimes.com/es/rss", site: "https://www.nytimes.com/es" },
  { id: "spiegel", name: "Der Spiegel", category: "Internacionales", feed: "https://www.spiegel.de/international/index.rss", site: "https://www.spiegel.de/international" },
  { id: "telegraph", name: "The Telegraph", category: "Internacionales", feed: "https://www.telegraph.co.uk/rss.xml", site: "https://www.telegraph.co.uk" },
  { id: "wapo", name: "The Washington Post", category: "Internacionales", feed: "https://feeds.washingtonpost.com/rss/world", site: "https://www.washingtonpost.com" },

  // Deportes
  { id: "as", name: "Diario AS", category: "Deportes", feed: "https://as.com/rss/portada.xml", site: "https://as.com" },
  { id: "marca", name: "Marca", category: "Deportes", feed: "https://e00-marca.uecdn.es/rss/portada.xml", site: "https://www.marca.com" },
  { id: "mundodeportivo", name: "Mundo Deportivo", category: "Deportes", feed: "https://www.mundodeportivo.com/rss/home.xml", site: "https://www.mundodeportivo.com" },
  { id: "sport", name: "Sport", category: "Deportes", feed: "https://www.sport.es/es/rss/rss_portada.xml", site: "https://www.sport.es" },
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
