export type PodcastCategory = "Nacionales" | "Internacionales" | "Agencias";

export const PODCAST_CATEGORIES: PodcastCategory[] = [
  "Nacionales",
  "Internacionales",
  "Agencias",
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
];

export function podcastsByCategory(cat: PodcastCategory): Podcast[] {
  return PODCASTS.filter((p) => p.category === cat);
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
