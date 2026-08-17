export type Category =
  | "Nacionales"
  | "Internacionales"
  | "Agencias"
  | "Verificación"
  | "Deportes";

/** Categorías que se muestran en la configuración de Periódicos. */
export const CATEGORIES: Category[] = [
  "Nacionales",
  "Internacionales",
  "Agencias",
  "Verificación",
  "Deportes",
];


/** Categorías de la sección independiente de Verificación. */
export const FACTCHECK_CATEGORY: Category = "Verificación";

export interface Source {
  id: string;
  name: string;
  category: Category;
  feed: string;
  site: string;
  /** Idioma original del medio. Si no es "es", puede traducirse. */
  lang?: string;
  /** Sólo se guardan noticias del día en curso (evita arrastrar atrasadas). */
  todayOnly?: boolean;
}


export const SOURCES: Source[] = [
  // Nacionales
  { id: "elpais", name: "El País", category: "Nacionales", feed: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/portada", site: "https://elpais.com" },
  { id: "elmundo", name: "El Mundo", category: "Nacionales", feed: "https://e00-elmundo.uecdn.es/elmundo/rss/portada.xml", site: "https://www.elmundo.es" },
  { id: "abc", name: "ABC", category: "Nacionales", feed: "https://www.abc.es/rss/feeds/abc_EspanaEspana.xml", site: "https://www.abc.es" },
  
  { id: "elespanol", name: "El Español", category: "Nacionales", feed: "https://www.elespanol.com/rss/", site: "https://www.elespanol.com" },
  
  { id: "20minutos", name: "20 Minutos", category: "Nacionales", feed: "https://www.20minutos.es/rss/", site: "https://www.20minutos.es" },
  { id: "elconfidencial", name: "El Confidencial", category: "Nacionales", feed: "https://rss.elconfidencial.com/espana/", site: "https://www.elconfidencial.com", todayOnly: true },
  { id: "elperiodico", name: "El Periódico", category: "Nacionales", feed: "https://news.google.com/rss/search?q=site%3Aelperiodico.com&hl=es&gl=ES&ceid=ES%3Aes", site: "https://www.elperiodico.com" },
  { id: "lavanguardia", name: "La Vanguardia", category: "Nacionales", feed: "https://www.lavanguardia.com/rss/home.xml", site: "https://www.lavanguardia.com" },
  { id: "eldiario", name: "elDiario.es", category: "Nacionales", feed: "https://www.eldiario.es/rss/", site: "https://www.eldiario.es" },
  { id: "publico", name: "Público", category: "Nacionales", feed: "https://news.google.com/rss/search?q=site%3Apublico.es+when%3A1d&hl=es&gl=ES&ceid=ES%3Aes", site: "https://www.publico.es", todayOnly: true },
  { id: "lamarea", name: "La Marea", category: "Nacionales", feed: "https://www.lamarea.com/feed/", site: "https://www.lamarea.com" },
  { id: "elplural", name: "El Plural", category: "Nacionales", feed: "https://www.elplural.com/uploads/feeds/feed_elplural_es.xml", site: "https://www.elplural.com" },
  { id: "infolibre", name: "infoLibre", category: "Nacionales", feed: "https://www.infolibre.es/rss/", site: "https://www.infolibre.es" },
  { id: "elsalto", name: "El Salto", category: "Nacionales", feed: "https://www.elsaltodiario.com/general/feed", site: "https://www.elsaltodiario.com" },
  { id: "huffpost", name: "El HuffPost", category: "Nacionales", feed: "https://www.huffingtonpost.es/feeds/index.xml", site: "https://www.huffingtonpost.es" },

  // Internacionales
  { id: "bbc", name: "BBC Mundo", category: "Internacionales", feed: "https://feeds.bbci.co.uk/mundo/rss.xml", site: "https://www.bbc.com/mundo" },
  { id: "aljazeera", name: "Al Jazeera", category: "Internacionales", feed: "https://www.aljazeera.com/xml/rss/all.xml", site: "https://www.aljazeera.com", lang: "en" },
  { id: "france24", name: "France 24", category: "Internacionales", feed: "https://www.france24.com/es/rss", site: "https://www.france24.com/es" },
  { id: "dw", name: "DW Español", category: "Internacionales", feed: "https://rss.dw.com/rdf/rss-sp-all", site: "https://www.dw.com/es" },
  { id: "euronews", name: "Euronews", category: "Internacionales", feed: "https://es.euronews.com/rss", site: "https://es.euronews.com" },
  { id: "onu", name: "Noticias ONU", category: "Internacionales", feed: "https://news.un.org/feed/subscribe/es/news/all/rss.xml", site: "https://news.un.org/es" },
  { id: "descifrando", name: "Descifrando la Guerra", category: "Internacionales", feed: "https://www.descifrandolaguerra.es/feed/", site: "https://www.descifrandolaguerra.es" },
  { id: "rt", name: "RT en Español", category: "Internacionales", feed: "https://actualidad.rt.com/rss", site: "https://actualidad.rt.com" },
  { id: "sputnik", name: "Sputnik", category: "Internacionales", feed: "https://sputniknews.lat/export/rss2/archive/index.xml", site: "https://sputniknews.lat" },
  { id: "cnn", name: "CNN", category: "Internacionales", feed: "https://news.google.com/rss/search?q=site%3Acnnespanol.cnn.com&hl=es&gl=ES&ceid=ES%3Aes", site: "https://cnnespanol.cnn.com" },
  { id: "nyt", name: "The New York Times", category: "Internacionales", feed: "https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml", site: "https://www.nytimes.com", lang: "en" },
  // Agencias
  { id: "europapress", name: "Europa Press", category: "Agencias", feed: "https://www.europapress.es/rss/rss.aspx", site: "https://www.europapress.es" },
  { id: "ap", name: "Associated Press (AP)", category: "Agencias", feed: "https://rsshub.app/apnews/topics/apf-topnews", site: "https://apnews.com" },
  { id: "afp", name: "Agence France-Presse (AFP)", category: "Agencias", feed: "https://news.google.com/rss/search?q=AFP+when%3A1d&hl=es&gl=ES&ceid=ES%3Aes", site: "https://www.afp.com/es", todayOnly: true },
  { id: "kyodo", name: "Kyodo News", category: "Agencias", feed: "https://news.google.com/rss/search?q=site%3Akyodonews.net&hl=es&gl=ES&ceid=ES%3Aes", site: "https://english.kyodonews.net" },
  { id: "yonhap", name: "Yonhap News Agency", category: "Agencias", feed: "https://sp.yna.co.kr/RSS/news.xml", site: "https://sp.yna.co.kr" },
  { id: "agenciabrasil", name: "Agencia Brasil", category: "Agencias", feed: "https://agenciabrasil.ebc.com.br/rss/ultimasnoticias/feed.xml", site: "https://agenciabrasil.ebc.com.br", lang: "pt" },
  { id: "reuters", name: "Reuters", category: "Agencias", feed: "https://news.google.com/rss/search?q=site%3Areuters.com+when%3A1d&hl=es&gl=ES&ceid=ES%3Aes", site: "https://www.reuters.com", lang: "en", todayOnly: true },
  { id: "efe", name: "Agencia EFE", category: "Agencias", feed: "https://news.google.com/rss/search?q=site%3Aefe.com&hl=es&gl=ES&ceid=ES%3Aes", site: "https://efe.com" },
  { id: "anadolu", name: "Anadolu Agency", category: "Agencias", feed: "https://www.aa.com.tr/es/rss/default?cat=guncel", site: "https://www.aa.com.tr/es" },
  { id: "prensalatina", name: "Prensa Latina", category: "Agencias", feed: "https://www.prensa-latina.cu/feed/", site: "https://www.prensa-latina.cu" },


  // Verificación / Fact-checking
  { id: "maldita", name: "Maldita.es", category: "Verificación", feed: "https://maldita.es/feed", site: "https://maldita.es" },
  { id: "newtral", name: "Newtral", category: "Verificación", feed: "https://www.newtral.es/feed/", site: "https://www.newtral.es" },
  { id: "efeverifica", name: "EFE Verifica", category: "Verificación", feed: "https://verifica.efe.com/feed/", site: "https://verifica.efe.com" },

  // Deportes
  { id: "marca", name: "Marca", category: "Deportes", feed: "https://www.marca.com/rss/portada.xml", site: "https://www.marca.com" },
  { id: "as", name: "AS", category: "Deportes", feed: "https://feeds.as.com/mrss-s/pages/as/site/as.com/portada/", site: "https://as.com" },
];

/** Fuentes de máxima prioridad para alertas críticas. */
export const ALERT_SOURCE_IDS = ["europapress", "elpais", "rtve", "onu", "elmundo"];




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
  /** Portada/principal del medio en la ronda de ingesta en la que se capturó. */
  featured?: boolean;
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
