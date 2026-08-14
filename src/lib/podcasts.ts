export type PodcastCategory =
  | "Nacionales"
  | "Internacionales"
  | "Agencias"
  | "Radio"
  | "Análisis y opinión"
  | "Independientes";

export const PODCAST_CATEGORIES: PodcastCategory[] = [
  "Nacionales",
  "Internacionales",
  "Agencias",
  "Radio",
  "Análisis y opinión",
  "Independientes",
];


export interface Podcast {
  id: string;
  name: string;
  publisher: string;
  category: PodcastCategory;
  feed: string;
}

export const PODCASTS: Podcast[] = [
  {
    id: "hoy-en-el-pais",
    name: "Hoy en EL PAÍS",
    publisher: "EL PAÍS",
    category: "Nacionales",
    feed: "https://www.omnycontent.com/d/playlist/26708dff-8243-49e4-a5b6-adb700ec9cae/a7906eb0-d14b-4bc1-a048-ae30009a0e51/3ec1b1fa-5520-4b11-b8f2-ae30009a0e77/podcast.rss",
  },
  {
    id: "gmt-efe",
    name: "GMT",
    publisher: "Agencia EFE",
    category: "Internacionales",
    feed: "https://www.spreaker.com/show/5015137/episodes/feed",
  },
  {
    id: "el-mundo-al-dia",
    name: "EL MUNDO al día",
    publisher: "EL MUNDO",
    category: "Internacionales",
    feed: "https://feeds.acast.com/public/shows/69e1e5256e5b90839adefeaf",
  },
  {
    id: "servimedia",
    name: "Servimedia Podcast",
    publisher: "Servimedia",
    category: "Agencias",
    feed: "https://anchor.fm/s/50f8c1b8/podcast/rss",
  },
  {
    id: "efe-noticias-paralelas",
    name: "Noticias Paralelas",
    publisher: "Agencia EFE",
    category: "Agencias",
    feed: "https://www.spreaker.com/show/5141276/episodes/feed",
  },
  {
    id: "europapress-informa",
    name: "Europa Press Informa",
    publisher: "Europa Press",
    category: "Agencias",
    feed: "https://feedpress.me/EPandalucia-informa",
  },
  {
    id: "rne-mananas",
    name: "Las mañanas de RNE",
    publisher: "RNE · RTVE",
    category: "Radio",
    feed: "https://api.rtve.es/api/adapter/programas/119312/audios.rss",
  },
  {
    id: "onu-en-minutos",
    name: "La Gaceta de la ONU (ONU en minutos)",
    publisher: "Naciones Unidas",
    category: "Internacionales",
    feed: "https://news.un.org/es/audio-product/onu-en-minutos/audio-rss.xml",
  },
  {
    id: "canal-red-agitpop",
    name: "AGITPOP (Canal Red)",
    publisher: "Canal Red",
    category: "Independientes",
    feed: "https://feeds.ivoox.com/feed_fg_f12852488_filtro_1.xml",
  },
  {
    id: "un-tema-al-dia",
    name: "Un tema al día",
    publisher: "elDiario.es",
    category: "Nacionales",
    feed: "https://www.omnycontent.com/d/playlist/554539c9-b3b2-431a-9f3a-ada4006d04a0/fdb7ac24-1c3a-4a0d-b03b-ada400b2e7a1/161b26db-5f85-42a9-abc8-ada6008a528b/podcast.rss",
  },
  {
    id: "pausa-elconfidencial",
    name: "Pausa",
    publisher: "El Confidencial",
    category: "Nacionales",
    feed: "https://feeds.ivoox.com/feed_fg_f11651720_filtro_1.xml",
  },
  {
    id: "el-orden-mundial",
    name: "El Orden Mundial (No es el fin del mundo)",
    publisher: "El Orden Mundial",
    category: "Nacionales",
    feed: "https://feeds.megaphone.fm/EOM2256929256",
  },
  {
    id: "el-hilo",
    name: "El hilo",
    publisher: "Radio Ambulante Studios",
    category: "Internacionales",
    feed: "https://www.omnycontent.com/d/playlist/e73c998e-6e60-432f-8610-ae210140c5b1/b9075595-43ce-4bdd-9a4c-b1ea01352a3d/e4eb1040-260e-4556-a9c7-b1ea01352a67/podcast.rss",
  },
  {
    id: "bbc-mundo-improbable",
    name: "BBC Mundo · Improbable",
    publisher: "BBC Mundo (Reino Unido)",
    category: "Internacionales",
    feed: "https://podcasts.files.bbci.co.uk/p0mhhr0q.rss",
  },
  {
    id: "rfi-noticieros",
    name: "Noticieros RFI en Español",
    publisher: "RFI (Francia)",
    category: "Internacionales",
    feed: "https://apis.rfi.fr/products/get_product/fov-rfi-es-get-journaux-podcast-v2?token_application=975d23b8-7a07-11e8-9f62-005056a90194",
  },
  {
    id: "voa-conversando",
    name: "Conversando con la VOA",
    publisher: "Voz de América (EE. UU.)",
    category: "Internacionales",
    feed: "https://www.vozdeamerica.com/podcast/?zoneId=4559",
  },
  {
    id: "dw-actualidad",
    name: "DW Actualidad en análisis",
    publisher: "Deutsche Welle (Alemania)",
    category: "Internacionales",
    feed: "https://rss.dw.com/xml/podcast_actualidad_en_analisis",
  },
  // Radio de actualidad en castellano
  {
    id: "ser-hoy-por-hoy",
    name: "Hoy por Hoy",
    publisher: "Cadena SER · Àngels Barceló",
    category: "Radio",
    feed: "https://fapi-top.prisasd.com/podcast/playser/hoy_por_hoy/itunestfp/podcast.xml",
  },
  {
    id: "ser-la-ventana",
    name: "La Ventana",
    publisher: "Cadena SER · Carles Francino",
    category: "Radio",
    feed: "https://fapi-top.prisasd.com/podcast/playser/la_ventana/itunestfp/podcast.xml",
  },
  {
    id: "ser-hora-25",
    name: "Hora 25",
    publisher: "Cadena SER · Aimar Bretos",
    category: "Radio",
    feed: "https://fapi-top.prisasd.com/podcast/playser/hora_25/itunestfp/podcast.xml",
  },
  {
    id: "ondacero-mas-de-uno",
    name: "Más de uno",
    publisher: "Onda Cero · Carlos Alsina",
    category: "Radio",
    feed: "https://www.ondacero.es/rss/podcast/mount/ATRESMEDIA_MAS_DE_UNO_P/fastly",
  },
  {
    id: "ondacero-julia-en-la-onda",
    name: "Julia en la Onda",
    publisher: "Onda Cero · Julia Otero",
    category: "Radio",
    feed: "https://www.ondacero.es/rss/podcast/mount/ATRESMEDIA_JULIA_EN_LA_ONDA_P/fastly",
  },
  {
    id: "ondacero-la-brujula",
    name: "La Brújula",
    publisher: "Onda Cero",
    category: "Radio",
    feed: "https://www.ondacero.es/rss/podcast/mount/ATRESMEDIA_LA_BRUJULA_P/fastly",
  },
  // Análisis y opinión
  {
    id: "ser-opinion-francino",
    name: "La opinión de Carles Francino",
    publisher: "Cadena SER",
    category: "Análisis y opinión",
    feed: "https://fapi-top.prisasd.com/podcast/playser/la_ventana_la_opinion_de_carles_francino/itunestfp/podcast.xml",
  },
  {
    id: "la-contracronica",
    name: "La ContraCrónica",
    publisher: "Fernando Díaz Villanueva",
    category: "Análisis y opinión",
    feed: "https://feeds.ivoox.com/feed_fg_f1267769_filtro_1.xml",
  },
  // Internacional en español
  {
    id: "bbc-mundo",
    name: "BBC Mundo (boletín diario)",
    publisher: "BBC World Service",
    category: "Internacionales",
    feed: "https://feeds.transistor.fm/bbc-mundo",
  },
  {
    id: "cnn-5-cosas",
    name: "CNN 5 Cosas",
    publisher: "CNN en Español",
    category: "Internacionales",
    feed: "https://feeds.megaphone.fm/WMHY5696831164",
  },
];



export function podcastsByCategory(cat: PodcastCategory): Podcast[] {
  return PODCASTS.filter((p) => p.category === cat).sort((a, b) =>
    a.name.localeCompare(b.name, "es"),
  );
}

export function findPodcast(id: string): Podcast | undefined {
  return PODCASTS.find((p) => p.id === id);
}

export interface Episode {
  id: string;
  podcastId: string;
  title: string;
  description: string;
  publishedAt: number;
  audio: string;
  image?: string;
  duration?: string;
}

export function formatDuration(raw: string | undefined): string {
  if (!raw) return "";
  if (raw.includes(":")) return raw;
  const total = Number(raw);
  if (!Number.isFinite(total) || total <= 0) return "";
  const m = Math.round(total / 60);
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
}
