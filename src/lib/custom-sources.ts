// Fuentes añadidas manualmente por el usuario. Se guardan SÓLO en el
// dispositivo (localStorage); nunca se envían ni se comparten con nadie.
export interface CustomSource {
  id: string;
  name: string;
  url: string;
}

export const CUSTOM_NEWS_KEY = "infofiltro.custom.news.v1";
export const CUSTOM_PODCAST_KEY = "infofiltro.custom.podcasts.v1";

export const CUSTOM_CATEGORY_LABEL = "Añadidas por mí";

export const CUSTOM_WARNING =
  "Aviso: según las restricciones de seguridad, políticas CORS o protecciones del propio periódico o podcast, la fuente que añadas podrá funcionar o no. Si no carga, prueba con la dirección exacta de su feed RSS.";

export function loadCustom(key: string): CustomSource[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (s): s is CustomSource =>
        !!s &&
        typeof (s as CustomSource).id === "string" &&
        typeof (s as CustomSource).name === "string" &&
        typeof (s as CustomSource).url === "string",
    );
  } catch {
    return [];
  }
}

export function saveCustom(key: string, list: CustomSource[]) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {}
}

export function normalizeUrl(input: string): string | null {
  let value = input.trim();
  if (!value) return null;
  if (!/^https?:\/\//i.test(value)) value = `https://${value}`;
  try {
    const u = new URL(value);
    if (!/^https?:$/.test(u.protocol)) return null;
    return u.toString();
  } catch {
    return null;
  }
}

export function nameFromUrl(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function makeCustom(rawUrl: string, rawName: string): CustomSource | null {
  const url = normalizeUrl(rawUrl);
  if (!url) return null;
  const name = rawName.trim().slice(0, 60) || nameFromUrl(url);
  return { id: `custom:${url}`, name, url };
}
