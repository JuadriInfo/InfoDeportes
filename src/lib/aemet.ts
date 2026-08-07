// Acceso directo a la predicción oficial de AEMET para la localidad detectada.
// AEMET necesita el código de municipio (INE) en la propia dirección, así que
// se mantiene un listado de los municipios y capitales más habituales.
import type { Weather } from "./weather";

const BASE = "https://www.aemet.es/es/eltiempo/prediccion/municipios/";

function norm(v: string): string {
  return v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** nombre normalizado -> ruta de AEMET (slug + idINE) */
const MUNICIPIOS: Record<string, string> = {
  madrid: "madrid-id28079",
  barcelona: "barcelona-id08019",
  valencia: "valencia-id46250",
  sevilla: "sevilla-id41091",
  zaragoza: "zaragoza-id50297",
  malaga: "malaga-id29067",
  murcia: "murcia-id30030",
  "palma de mallorca": "palma-id07040",
  palma: "palma-id07040",
  "las palmas de gran canaria": "palmas-de-gran-canaria-las-id35016",
  "las palmas": "palmas-de-gran-canaria-las-id35016",
  bilbao: "bilbao-id48020",
  bilbo: "bilbao-id48020",
  alicante: "alicante-alacant-id03014",
  alacant: "alicante-alacant-id03014",
  cordoba: "cordoba-id14021",
  valladolid: "valladolid-id47186",
  vigo: "vigo-id36057",
  gijon: "gijon-xixon-id33024",
  "l hospitalet de llobregat": "hospitalet-de-llobregat-l-id08101",
  "hospitalet de llobregat": "hospitalet-de-llobregat-l-id08101",
  "vitoria gasteiz": "vitoria-gasteiz-id01059",
  vitoria: "vitoria-gasteiz-id01059",
  "a coruna": "coruna-a-id15030",
  "la coruna": "coruna-a-id15030",
  coruna: "coruna-a-id15030",
  granada: "granada-id18087",
  elche: "elche-elx-id03065",
  elx: "elche-elx-id03065",
  oviedo: "oviedo-id33044",
  badalona: "badalona-id08015",
  cartagena: "cartagena-id30016",
  terrassa: "terrassa-id08279",
  "jerez de la frontera": "jerez-de-la-frontera-id11020",
  sabadell: "sabadell-id08187",
  mostoles: "mostoles-id28092",
  "alcala de henares": "alcala-de-henares-id28005",
  pamplona: "pamplona-iruna-id31201",
  iruna: "pamplona-iruna-id31201",
  fuenlabrada: "fuenlabrada-id28058",
  almeria: "almeria-id04013",
  leganes: "leganes-id28074",
  "san sebastian": "donostia-san-sebastian-id20069",
  "donostia san sebastian": "donostia-san-sebastian-id20069",
  donostia: "donostia-san-sebastian-id20069",
  santander: "santander-id39075",
  "castellon de la plana": "castello-de-la-plana-id12040",
  castellon: "castello-de-la-plana-id12040",
  burgos: "burgos-id09059",
  albacete: "albacete-id02003",
  getafe: "getafe-id28065",
  salamanca: "salamanca-id37274",
  logrono: "logrono-id26089",
  huelva: "huelva-id21041",
  marbella: "marbella-id29069",
  lleida: "lleida-id25120",
  tarragona: "tarragona-id43148",
  leon: "leon-id24089",
  cadiz: "cadiz-id11012",
  jaen: "jaen-id23050",
  ourense: "ourense-id32054",
  girona: "girona-id17079",
  lugo: "lugo-id27028",
  caceres: "caceres-id10037",
  badajoz: "badajoz-id06015",
  merida: "merida-id06083",
  toledo: "toledo-id45168",
  "ciudad real": "ciudad-real-id13034",
  cuenca: "cuenca-id16078",
  guadalajara: "guadalajara-id19130",
  segovia: "segovia-id40194",
  avila: "avila-id05019",
  soria: "soria-id42173",
  zamora: "zamora-id49275",
  palencia: "palencia-id34120",
  teruel: "teruel-id44216",
  huesca: "huesca-id22125",
  "santa cruz de tenerife": "santa-cruz-de-tenerife-id38038",
  "san cristobal de la laguna": "san-cristobal-de-la-laguna-id38023",
  pontevedra: "pontevedra-id36038",
  "santiago de compostela": "santiago-de-compostela-id15078",
  melilla: "melilla-id52001",
  ceuta: "ceuta-id51001",
};

/** Comunidad o provincia -> municipio de referencia (capital). */
const REGIONES: Record<string, string> = {
  andalucia: "sevilla",
  aragon: "zaragoza",
  asturias: "oviedo",
  "principado de asturias": "oviedo",
  cantabria: "santander",
  "castilla la mancha": "toledo",
  "castilla y leon": "valladolid",
  cataluna: "barcelona",
  catalunya: "barcelona",
  "comunidad valenciana": "valencia",
  "comunitat valenciana": "valencia",
  extremadura: "merida",
  galicia: "santiago de compostela",
  "islas baleares": "palma",
  "illes balears": "palma",
  canarias: "las palmas de gran canaria",
  "islas canarias": "las palmas de gran canaria",
  "la rioja": "logrono",
  "comunidad de madrid": "madrid",
  madrid: "madrid",
  "region de murcia": "murcia",
  murcia: "murcia",
  "comunidad foral de navarra": "pamplona",
  navarra: "pamplona",
  "pais vasco": "bilbao",
  euskadi: "bilbao",
  "melilla": "melilla",
  "ceuta": "ceuta",
};

/**
 * Devuelve la dirección de AEMET con la predicción de la localidad detectada.
 * Si no se reconoce el municipio, usa la capital de su comunidad y, en último
 * caso, la portada de predicciones de AEMET.
 */
export function aemetUrl(weather: Weather | null): string {
  if (!weather) return BASE;
  const city = MUNICIPIOS[norm(weather.city)];
  if (city) return BASE + city;
  const viaRegion = weather.region ? REGIONES[norm(weather.region)] : undefined;
  if (viaRegion && MUNICIPIOS[viaRegion]) return BASE + MUNICIPIOS[viaRegion];
  return BASE;
}
