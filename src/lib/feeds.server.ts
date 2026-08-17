import { XMLParser } from "fast-xml-parser";
import { SOURCES, findSource, type Article } from "./news";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  trimValues: true,
});

// Entidades HTML con nombre más frecuentes en feeds españoles/árabes.
const NAMED_ENTITIES: Record<string, string> = {
  nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'",
  hellip: "…", mdash: "—", ndash: "–", laquo: "«", raquo: "»",
  lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", bull: "•",
  deg: "°", euro: "€", pound: "£", middot: "·", eacute: "é",
  aacute: "á", iacute: "í", oacute: "ó", uacute: "ú", ntilde: "ñ",
  Ntilde: "Ñ", uuml: "ü", Aacute: "Á", Eacute: "É", Iacute: "Í",
  Oacute: "Ó", Uacute: "Ú", ccedil: "ç", iquest: "¿", iexcl: "¡",
  trade: "™", copy: "©", reg: "®", shy: "", zwnj: "", lrm: "", rlm: "",
};

// Decodifica entidades numéricas (&#233; / &#xE9;) y con nombre. Se aplica
// varias veces porque algunos medios (Al Jazeera, agencias) doble-codifican.
export function decodeEntities(input: string): string {
  let out = input;
  for (let i = 0; i < 3; i++) {
    const before = out;
    out = out
      .replace(/&#x([0-9a-f]+);?/gi, (_m, h: string) =>
        String.fromCodePoint(parseInt(h, 16)),
      )
      .replace(/&#(\d+);?/g, (_m, d: string) => String.fromCodePoint(Number(d)))
      .replace(/&([a-z][a-z0-9]{1,10});/gi, (m, name: string) =>
        name in NAMED_ENTITIES ? NAMED_ENTITIES[name]! : m,
      );
    if (out === before) break;
  }
  return out
    // Restos de mojibake y caracteres de control invisibles.
    .replace(/\u00a0/g, " ")
    .replace(/[\u200b-\u200f\u202a-\u202e\ufeff]/g, "")
    .replace(/â€™/g, "’")
    .replace(/â€œ/g, "“")
    .replace(/â€\u009d/g, "”")
    .replace(/â€“/g, "–")
    .replace(/â€”/g, "—")
    .replace(/Â/g, "");
}

function stripHtml(input: string): string {
  return decodeEntities(
    input
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim();
}

function firstImage(html: string | undefined): string | undefined {
  if (!html) return undefined;
  const m =
    html.match(/<img[^>]+(?:data-src|data-original|src)=["']([^"']+)["']/i) ??
    html.match(/https?:\/\/[^\s"'<>]+\.(?:jpe?g|png|webp|avif)/i);
  return m ? (m[1] ?? m[0]) : undefined;
}

// Hosts que sólo sirven píxeles de seguimiento o vídeos: nunca son la foto.
const NOT_AN_IMAGE =
  /(imrworldwide\.com|scorecardresearch\.com|doubleclick\.net|google-analytics\.com|youtube\.com|youtu\.be|feedburner|feeds\.feedburner|pixel\.|\/beacon)/i;

// Normaliza la imagen del RSS. IMPORTANTE: se toca lo mínimo imprescindible.
// Reescribir los recortes del CDN (por ejemplo /640x360/ → /1200x675/) o volver
// a codificar la query rompía las URLs firmadas de varios medios (respuestas
// 400/404): ésa era la causa de que muchas fotos no se vieran en las tarjetas.
export function upgradeImage(url: string | undefined): string | undefined {
  if (!url) return undefined;
  // Los feeds suelen escapar los & como &amp; dentro de los atributos.
  let out = decodeEntities(url.trim()).replace(/^http:\/\//i, "https://");
  if (!/^https:\/\/\S+$/i.test(out)) return undefined;
  if (NOT_AN_IMAGE.test(out)) return undefined;

  let path = "";
  try {
    path = new URL(out).pathname;
  } catch {
    return undefined;
  }
  // Se exige que parezca una imagen: extensión conocida o ruta de CDN de fotos.
  const looksLikeImage =
    /\.(jpe?g|png|webp|avif|gif)($|[?#])/i.test(out) ||
    /(img|image|imagen|foto|media|photo|clip|thumb|multimedia|files|uploads)/i.test(path);
  if (!looksLikeImage) return undefined;

  // Europa Press: fotonoticia_..._120.jpg → _1200.jpg (versión original).
  // Se hace sobre la cadena, sin reconstruir la URL, para no re-codificarla.
  out = out.replace(
    /(fotonoticia_\d+)(?:_\d+)*(\.(?:jpe?g|png|webp))/i,
    "$1_1200$2",
  );
  return out;
}




function asArray<T>(v: T | T[] | undefined): T[] {
  if (v == null) return [];
  return Array.isArray(v) ? v : [v];
}

function textOf(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "string") return v;
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    if (typeof o["#text"] === "string") return o["#text"] as string;
    if (typeof o["@_url"] === "string") return o["@_url"] as string;
  }
  return String(v);
}

function parseDate(v: unknown): number {
  const s = textOf(v);
  const t = Date.parse(s);
  return isNaN(t) ? Date.now() : t;
}

// Selecciona la mejor imagen disponible del ítem: se recorren todos los
// candidatos (media:content, media:group, enclosure, thumbnails, HTML) y se
// escoge el de mayor anchura declarada; después se sube su calidad.
function pickImage(it: any, desc: string): string | undefined {
  const candidates: Array<{ url: string; width: number }> = [];
  const push = (node: any) => {
    if (!node) return;
    if (typeof node === "string") {
      candidates.push({ url: node, width: 0 });
      return;
    }
    const url = node["@_url"] ?? node["@_href"] ?? node["#text"];
    if (typeof url !== "string" || !url.startsWith("http")) return;
    const type = String(node["@_type"] ?? node["@_medium"] ?? "");
    if (type && !/image|photo/i.test(type)) return;
    candidates.push({ url, width: Number(node["@_width"] ?? 0) || 0 });
  };

  const group = it["media:group"];
  for (const g of asArray(group)) {
    asArray(g?.["media:content"]).forEach(push);
    asArray(g?.["media:thumbnail"]).forEach(push);
  }
  asArray(it["media:content"]).forEach(push);
  asArray(it["media:thumbnail"]).forEach(push);
  asArray(it.enclosure).forEach(push);
  asArray(it["itunes:image"]).forEach(push);
  asArray(it["image"]).forEach(push);
  asArray(it["content"]).forEach((c: any) => {
    if (c && typeof c === "object" && /image/i.test(String(c["@_type"] ?? ""))) push(c);
  });

  const valid = candidates.filter(
    (c) => c.url.startsWith("http") && !/\.(mp4|mp3|m4a|pdf)(\?|$)/i.test(c.url),
  );
  valid.sort((a, b) => b.width - a.width);
  const best = valid[0]?.url ?? firstImage(desc) ?? firstImage(textOf(it["content:encoded"]));
  return upgradeImage(best);
}

// Descarta ítems que no son noticias reales: pantallas de acceso, muros de
// pago, promociones de suscripción o entradas vacías (típico de Público).
const JUNK_URL = /\/(login|iniciar-sesion|registro|register|signin|sign-in|suscr[ií]bete|suscripcion|suscripciones|subscribe|subscription|paywall|newsletter|aviso-legal|politica-de-privacidad|cookies)(\/|\?|$)/i;
const JUNK_TITLE =
  /^(inicia(r)? sesi[oó]n|acceso|reg[ií]strate|suscr[ií]bete|hazte socio|hazte suscriptor|newsletter|suscripci[oó]n)\b/i;

export function isJunkItem(title: string, url: string): boolean {
  const t = title.trim();
  if (t.length < 12) return true;
  if (!url || !/^https?:\/\//i.test(url)) return true;
  if (JUNK_URL.test(url)) return true;
  if (JUNK_TITLE.test(t)) return true;
  if (/suscr[ií]|inicia sesi[oó]n|reg[ií]strate gratis/i.test(t) && t.length < 60) return true;
  return false;
}

// Marcas explícitas de portada/principal que algunos medios incluyen en su RSS
// (categorías, etiquetas o atributos). Si no existen, se aplica el respaldo.
const FEATURED_TAG =
  /^(portada|destacad[oa]s?|principal(es)?|apertura|featured|top\s?stor(y|ies)|home|primera)$/i;

function isFeaturedItem(it: any, idx: number): boolean {
  const tags: string[] = [];
  for (const key of ["category", "categories", "tag", "dc:subject", "media:keywords"]) {
    for (const c of asArray(it?.[key])) tags.push(stripHtml(textOf(c)));
  }
  if (tags.some((t) => FEATURED_TAG.test(t.trim()))) return true;
  const flag = String(it?.["@_featured"] ?? it?.["@_type"] ?? it?.["@_class"] ?? "");
  if (/portada|featured|destacad/i.test(flag)) return true;
  // Algunos feeds ordenan por relevancia y marcan la apertura con "sticky".
  if (idx === 0 && /true|yes|1/i.test(String(it?.["@_sticky"] ?? ""))) return true;
  return false;
}

export function extractItems(sourceId: string, xml: string): Article[] {
  const doc = parser.parse(xml) as Record<string, any>;
  const items: any[] = [];
  const channel = doc?.rss?.channel;
  if (channel) items.push(...asArray(channel.item));
  const feed = doc?.feed;
  if (feed) items.push(...asArray(feed.entry));
  // Feeds RDF/RSS 1.0 (p. ej. DW): los <item> cuelgan de la raíz rdf:RDF.
  const rdf = doc?.["rdf:RDF"] ?? doc?.RDF;
  if (rdf) items.push(...asArray(rdf.item));


  const out: Article[] = [];
  for (let idx = 0; idx < Math.min(items.length, 20); idx++) {
    const it = items[idx];
    try {
      const rawTitle = textOf(it.title);
      if (!rawTitle) continue;
      const desc = textOf(it.description ?? it.summary ?? it["content:encoded"] ?? it.content);
      // Atom (El Confidencial y otros) trae varios <link>: hay que quedarse con
      // el rel="alternate" en HTML, no con el enclosure de la imagen.
      const links = asArray(it.link);
      const alternate =
        links.find(
          (l: any) =>
            typeof l === "object" &&
            (l["@_rel"] ?? "alternate") === "alternate" &&
            typeof l["@_href"] === "string",
        ) ?? links.find((l: any) => typeof l === "object" && typeof l["@_href"] === "string");
      const link =
        (alternate ? String((alternate as any)["@_href"]) : "") ||
        (typeof links[0] === "string" ? String(links[0]) : "") ||
        textOf(it.guid) ||
        "";

      const image = pickImage(it, desc);
      const publishedAt = parseDate(it.pubDate ?? it.published ?? it.updated);
      const title = stripHtml(rawTitle);
      const url = typeof link === "string" ? link : String(link);
      if (isJunkItem(title, url)) continue;
      out.push({
        id: `${sourceId}-${idx}-${publishedAt}`,
        sourceId,
        title,
        summary: stripHtml(desc).slice(0, 320),
        publishedAt,
        url,
        image,
        featured: isFeaturedItem(it, idx),
      });
    } catch {
      // Ítem corrupto: se ignora sin romper el resto del feed.
      continue;
    }
  }
  // Respaldo (punto 2): si el feed no marca portada de ninguna forma, se toman
  // como principales las 5 primeras posiciones del feed (prioridad editorial).
  // La deduplicación por URL frente a rondas anteriores se hace en la ingesta.
  if (out.length > 0 && !out.some((a) => a.featured)) {
    for (const a of out.slice(0, 5)) a.featured = true;

    // Aviso: si el orden del feed coincide exactamente con el cronológico, ese
    // medio no aporta criterio editorial y su respaldo equivale a "más reciente".
    const top = out.slice(0, 5);
    const chronological = top.every(
      (a, i) => i === 0 || top[i - 1]!.publishedAt >= a.publishedAt,
    );
    if (chronological && top.length >= 3) {
      console.info(
        `[InfoFiltro] "${sourceId}": feed puramente cronológico (sin orden editorial).`,
      );
    }
  }
  return out;
}


export type Strategy =
  | "direct"
  | "rss2json"
  | "proxy-allorigins"
  | "proxy-corsproxy"
  | "proxy-codetabs"
  | "proxy-thingproxy";

// Cadena anti-bloqueo genérica: se aplica igual a TODAS las fuentes (actuales
// y futuras). Primero la descarga directa; si el medio bloquea (403/429/WAF),
// se reintenta a través de varios intermediarios públicos de confianza hasta
// obtener un feed válido.
interface StrategyDef {
  id: Strategy;
  kind: "json" | "xml";
  url: (feed: string) => string;
}

const STRATEGIES: StrategyDef[] = [
  { id: "direct", kind: "xml", url: (f) => f },
  {
    id: "proxy-allorigins",
    kind: "xml",
    url: (f) => `https://api.allorigins.win/raw?url=${encodeURIComponent(f)}`,
  },
  {
    id: "proxy-corsproxy",
    kind: "xml",
    url: (f) => `https://corsproxy.io/?url=${encodeURIComponent(f)}`,
  },
  {
    id: "rss2json",
    kind: "json",
    url: (f) => `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(f)}`,
  },
  {
    id: "proxy-codetabs",
    kind: "xml",
    url: (f) => `https://api.codetabs.com/v1/proxy/?quest=${encodeURIComponent(f)}`,
  },
  {
    id: "proxy-thingproxy",
    kind: "xml",
    url: (f) => `https://api.cors.lol/?url=${encodeURIComponent(f)}`,
  },
];



// Cabeceras de navegador real reutilizadas en todas las peticiones: sin un
// User-Agent creíble varios medios (El Español, Público, DW...) rechazan la
// petición automática con 403 o devuelven una página de bloqueo.
// Se rota entre varias identidades de navegador para que las descargas
// periódicas no parezcan un único cliente automatizado (causa de los 429).
const USER_AGENTS: Array<{ ua: string; chua: string; platform: string; mobile: string }> = [
  {
    ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    chua: '"Chromium";v="124", "Google Chrome";v="124", "Not-A.Brand";v="99"',
    platform: '"Windows"',
    mobile: "?0",
  },
  {
    ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15",
    chua: '"Safari";v="17", "Not-A.Brand";v="99"',
    platform: '"macOS"',
    mobile: "?0",
  },
  {
    ua: "Mozilla/5.0 (X11; Linux x86_64; rv:126.0) Gecko/20100101 Firefox/126.0",
    chua: '"Firefox";v="126", "Not-A.Brand";v="99"',
    platform: '"Linux"',
    mobile: "?0",
  },
  {
    ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
    chua: '"Safari";v="17", "Not-A.Brand";v="99"',
    platform: '"iOS"',
    mobile: "?1",
  },
];

let uaCursor = 0;

export function browserHeaders(): Record<string, string> {
  const id = USER_AGENTS[uaCursor++ % USER_AGENTS.length]!;
  return {
    "user-agent": id.ua,
    accept: "application/rss+xml, application/xml;q=0.9, text/html;q=0.8, */*;q=0.7",
    "accept-language": "es-ES,es;q=0.9",
    "cache-control": "no-cache",
    pragma: "no-cache",
    "sec-ch-ua": id.chua,
    "sec-ch-ua-mobile": id.mobile,
    "sec-ch-ua-platform": id.platform,
    "sec-fetch-dest": "document",
    "sec-fetch-mode": "navigate",
    "sec-fetch-site": "same-origin",
    "sec-fetch-user": "?1",
    "upgrade-insecure-requests": "1",
  };
}

// Agencias internacionales: sus cortafuegos rechazan cualquier petición que no
// parezca un navegador real, así que reciben cabeceras completas (con referer)
// también cuando se descargan a través de un proxy.
export const AGENCY_IDS = new Set(["ap", "reuters", "afp"]);

// Referer del propio medio: varios WAF exigen que la petición parezca venir de
// la portada del sitio. Sólo se envía en la descarga directa (no en proxies).
function headersFor(
  strategy: Strategy,
  site: string,
  forceBrowser = false,
): Record<string, string> {
  const base = browserHeaders();
  if (strategy !== "direct" && !forceBrowser) return base;
  let origin = site;
  try {
    origin = new URL(site).origin + "/";
  } catch {
    // Si el sitio no es una URL válida, se usa tal cual.
  }
  return { ...base, referer: origin, origin: origin.replace(/\/$/, "") };
}


export interface FeedResult {
  sourceId: string;
  ok: boolean;
  articles: Article[];
  strategy: Strategy | null;
  error: string | null;
  fetchedAt: number;
  notModified?: boolean;
  etag?: string | null;
  lastModified?: string | null;
}

export interface ConditionalInfo {
  etag?: string | null;
  lastModified?: string | null;
}

// --- Control de ritmo por dominio -------------------------------------------
// Cada medio se consulta como mucho una vez cada MIN_GAP_MS; si llegan varias
// peticiones seguidas al mismo dominio, se espacian en cola. Varias fuentes
// (AP, AFP, Kyodo, Público) comparten host (news.google.com), así que este
// espaciado es lo que evita los HTTP 429 por exceso de peticiones.
const MIN_GAP_MS = 4000;
// Hosts que han venido devolviendo 429: se consultan mucho más despacio.
const SLOW_HOSTS: Array<{ match: RegExp; gap: number }> = [
  { match: /(^|\.)news\.google\.com$/i, gap: 15_000 },
  { match: /(^|\.)france24\.com$/i, gap: 10_000 },
  { match: /(^|\.)publico\.es$/i, gap: 10_000 },
  { match: /(^|\.)kyodonews\.net$/i, gap: 10_000 },
  { match: /(^|\.)apnews\.com$/i, gap: 10_000 },
  { match: /(^|\.)afp\.com$/i, gap: 10_000 },
];

function gapFor(host: string): number {
  return SLOW_HOSTS.find((h) => h.match.test(host))?.gap ?? MIN_GAP_MS;
}

// Fuentes propensas a bloqueo: se refrescan con menos frecuencia y se sirven
// desde la caché interna durante más tiempo (ver ingest.server.ts).
export function isRateLimitProne(feedUrl: string): boolean {
  return SLOW_HOSTS.some((h) => h.match.test(hostOf(feedUrl)));
}

const lastHitByHost = new Map<string, number>();
// Penalización tras un 429: ese host queda en cuarentena un buen rato para que
// el medio no vuelva a vernos como un cliente abusivo.
const cooldownUntil = new Map<string, number>();
const COOLDOWN_MS = 30 * 60_000;


function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function isCoolingDown(url: string): boolean {
  return (cooldownUntil.get(hostOf(url)) ?? 0) > Date.now();
}

// Separación mínima entre CUALQUIER par de peticiones externas (globalmente),
// no sólo por dominio: 2 s. Se encadenan en cola para que las descargas en
// paralelo también queden espaciadas.
const GLOBAL_GAP_MS = 2000;
let globalQueue: Promise<void> = Promise.resolve();

function globalGate(): Promise<void> {
  const next: Promise<void> = globalQueue.then(async () => {
    await sleep(GLOBAL_GAP_MS);
  });
  globalQueue = next.catch(() => {});
  return next;
}

async function throttle(url: string): Promise<void> {
  const host = hostOf(url);
  const gap = gapFor(host);
  const now = Date.now();
  const last = lastHitByHost.get(host) ?? 0;
  const wait = last + gap - now;
  lastHitByHost.set(host, Math.max(now, last + gap));
  if (wait > 0) await sleep(wait);
  // Retraso global de 2 s entre peticiones a fuentes externas.
  await globalGate();
}

// Reintentos con espera exponencial (2s → 4s → 8s) ante fallos temporales.
// Ante un 429 se espera 5 s y se reintenta UNA sola vez; si vuelve a fallar,
// el host queda en cuarentena y se devuelve la respuesta para que el llamante
// use la vía alternativa (proxy) o sirva la copia guardada.
const RETRY_429_DELAY_MS = 5000;

export async function fetchWithBackoff(
  url: string,
  init: RequestInit,
  attempts = 3,
): Promise<Response> {
  let lastErr: unknown = null;
  let retried429 = false;
  for (let i = 0; i < attempts; i++) {
    if (i > 0) await sleep(2000 * 2 ** (i - 1));
    await throttle(url);
    try {
      const res = await fetch(url, init);
      if (res.status === 429) {
        if (!retried429) {
          retried429 = true;
          console.warn(`[InfoFiltro] HTTP 429 en ${hostOf(url)} → reintento en 5 s`);
          await sleep(RETRY_429_DELAY_MS);
          await throttle(url);
          const retry = await fetch(url, init);
          if (retry.status !== 429) {
            if (retry.status >= 500 && i < attempts - 1) continue;
            return retry;
          }
        }
        const retryAfter = Number(res.headers.get("retry-after"));
        const penalty =
          Number.isFinite(retryAfter) && retryAfter > 0
            ? Math.max(retryAfter * 1000, COOLDOWN_MS)
            : COOLDOWN_MS;
        cooldownUntil.set(hostOf(url), Date.now() + penalty);
        console.warn(`[InfoFiltro] HTTP 429 en ${hostOf(url)} → pausa ${Math.round(penalty / 60000)} min`);
        return res;
      }
      // Sólo los errores de servidor (5xx) merecen otro intento.
      if (res.status >= 500 && i < attempts - 1) continue;
      return res;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr ?? new Error("Sin respuesta");
}



function looksLikeFeed(body: string): boolean {
  const head = body.slice(0, 2000).toLowerCase();
  return head.includes("<rss") || head.includes("<feed") || head.includes("<rdf");
}

// Conversión de la respuesta JSON de rss2json al formato interno Article.
function extractFromJson(sourceId: string, raw: string): Article[] {
  const data = JSON.parse(raw) as {
    status?: string;
    items?: Array<Record<string, any>>;
  };
  if (data.status !== "ok" || !Array.isArray(data.items)) return [];
  const out: Article[] = [];
  data.items.slice(0, 20).forEach((it, idx) => {
    try {
      const title = stripHtml(String(it.title ?? ""));
      if (!title) return;
      const desc = String(it.description ?? it.content ?? "");
      const publishedAt = parseDate(it.pubDate);
      const url = String(it.link ?? "");
      if (isJunkItem(title, url)) return;
      out.push({
        id: `${sourceId}-${idx}-${publishedAt}`,
        sourceId,
        title,
        summary: stripHtml(desc).slice(0, 320),
        publishedAt,
        url,
        image: upgradeImage(
          (typeof it.thumbnail === "string" && it.thumbnail) ||
            (typeof it.enclosure?.link === "string" && it.enclosure.link) ||
            firstImage(desc),
        ),
      });
    } catch {
      // Ítem corrupto: se ignora sin romper el resto del feed.
    }
  });
  return out;
}

export async function fetchFeed(
  sourceId: string,
  force = false,
  conditional: ConditionalInfo = {},
): Promise<FeedResult> {
  const src = findSource(sourceId);
  if (!src) {
    return {
      sourceId,
      ok: false,
      articles: [],
      strategy: null,
      error: "Fuente desconocida",
      fetchedAt: Date.now(),
    };
  }
  return fetchFeedFrom(sourceId, src.feed, src.site, src.name, force, conditional);
}

// Motor genérico: sirve tanto para las fuentes base como para las que el
// usuario añade manualmente desde su móvil.
export async function fetchFeedFrom(
  sourceId: string,
  feedUrl: string,
  site: string,
  name: string,
  force = false,
  conditional: ConditionalInfo = {},
): Promise<FeedResult> {
  const src = { feed: feedUrl, site, name };
  const base: FeedResult = {
    sourceId,
    ok: false,
    articles: [],
    strategy: null,
    error: null,
    fetchedAt: Date.now(),
  };

  let lastError = "Sin respuesta";
  let lastHttpError: string | null = null;
  for (const strategy of STRATEGIES) {
    // Si el host acaba de devolver 429, se salta la vía directa y se usa proxy.
    if (strategy.id === "direct" && isCoolingDown(src.feed) && !force) continue;
    try {
      const headers: Record<string, string> = headersFor(strategy.id, src.site, AGENCY_IDS.has(sourceId));
      // Petición condicional: si el feed no cambió, el medio responde 304.
      if (strategy.id === "direct" && !force) {
        if (conditional.etag) headers["if-none-match"] = conditional.etag;
        if (conditional.lastModified)
          headers["if-modified-since"] = conditional.lastModified;
      }
      const res = await fetchWithBackoff(strategy.url(src.feed), {
        headers,
        cache: "no-store",
        redirect: "follow",
        signal: AbortSignal.timeout(force ? 15_000 : 12_000),
      });
      if (res.status === 304) {
        return {
          ...base,
          ok: true,
          strategy: strategy.id,
          notModified: true,
          etag: conditional.etag ?? null,
          lastModified: conditional.lastModified ?? null,
          fetchedAt: Date.now(),
        };
      }
      if (!res.ok) {
        lastError = `HTTP ${res.status}${res.statusText ? " " + res.statusText : ""}`;
        lastHttpError = lastError;
        console.warn(`[InfoFiltro] "${src.name}" (${strategy.id}) → ${lastError}`);
        continue;
      }
      const body = await res.text();
      let articles: Article[] = [];
      if (strategy.kind === "json") {
        articles = extractFromJson(sourceId, body);
      } else {
        if (!looksLikeFeed(body)) {
          lastError = "Respuesta no es un feed XML válido";
          console.warn(`[InfoFiltro] "${src.name}" (${strategy.id}) → ${lastError}`);
          continue;
        }
        articles = extractItems(sourceId, body);
      }
      if (articles.length === 0) {
        lastError = "Feed sin artículos";
        console.warn(`[InfoFiltro] "${src.name}" (${strategy.id}) → ${lastError}`);
        continue;
      }
      return {
        sourceId,
        ok: true,
        articles,
        strategy: strategy.id,
        error: null,
        fetchedAt: Date.now(),
        etag: res.headers.get("etag"),
        lastModified: res.headers.get("last-modified"),
      };
    } catch (e) {
      lastError =
        e instanceof Error
          ? e.name === "TimeoutError"
            ? "Tiempo de espera agotado"
            : e.message
          : "Error desconocido";
      console.warn(`[InfoFiltro] "${src.name}" (${strategy.id}) falló:`, lastError);
    }
  }
  return { ...base, error: lastHttpError ?? lastError, fetchedAt: Date.now() };
}


export function validIds(ids: string[]): string[] {
  return [...new Set(ids)].filter((id) => SOURCES.some((s) => s.id === id));
}
