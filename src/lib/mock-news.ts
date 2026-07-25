export type Category =
  | "Agencias"
  | "Nacional"
  | "Deportes"
  | "Internacional";

export interface Source {
  id: string;
  name: string;
  category: Category;
  url: string;
}

export const SOURCES: Source[] = [
  { id: "reuters", name: "Reuters", category: "Agencias", url: "https://www.reuters.com" },
  { id: "efe", name: "EFE", category: "Agencias", url: "https://www.efe.com" },
  { id: "europapress", name: "Europa Press", category: "Agencias", url: "https://www.europapress.es" },

  { id: "elpais", name: "El País", category: "Nacional", url: "https://elpais.com" },
  { id: "elmundo", name: "El Mundo", category: "Nacional", url: "https://www.elmundo.es" },
  { id: "abc", name: "ABC", category: "Nacional", url: "https://www.abc.es" },
  { id: "larazon", name: "La Razón", category: "Nacional", url: "https://www.larazon.es" },
  { id: "eldiario", name: "elDiario.es", category: "Nacional", url: "https://www.eldiario.es" },
  { id: "publico", name: "Público", category: "Nacional", url: "https://www.publico.es" },
  { id: "infolibre", name: "InfoLibre", category: "Nacional", url: "https://www.infolibre.es" },
  { id: "lavanguardia", name: "La Vanguardia", category: "Nacional", url: "https://www.lavanguardia.com" },
  { id: "elcorreo", name: "El Correo", category: "Nacional", url: "https://www.elcorreo.com" },

  { id: "as", name: "Diario AS", category: "Deportes", url: "https://as.com" },
  { id: "marca", name: "Marca", category: "Deportes", url: "https://www.marca.com" },
  { id: "mundodeportivo", name: "Mundo Deportivo", category: "Deportes", url: "https://www.mundodeportivo.com" },
  { id: "sport", name: "Sport", category: "Deportes", url: "https://www.sport.es" },

  { id: "nytes", name: "The New York Times (Español)", category: "Internacional", url: "https://www.nytimes.com/es" },
  { id: "bbc", name: "BBC News", category: "Internacional", url: "https://www.bbc.com/mundo" },
  { id: "elsalto", name: "El Salto (Internacional)", category: "Internacional", url: "https://www.elsaltodiario.com/internacional" },
  { id: "descifrando", name: "Descifrando la Guerra", category: "Internacional", url: "https://www.descifrandolaguerra.es" },
  { id: "ovacion", name: "Ovación (Uruguay)", category: "Internacional", url: "https://www.ovaciondigital.com.uy" },
];

export interface Article {
  id: string;
  sourceId: string;
  title: string;
  summary: string;
  publishedAt: number; // ms timestamp
  url: string;
}

const now = Date.now();
const min = (m: number) => now - m * 60_000;

export const ARTICLES: Article[] = [
  { id: "1", sourceId: "reuters", title: "El BCE mantiene los tipos y advierte sobre la inflación subyacente en la eurozona", summary: "La institución monetaria opta por la cautela ante la desaceleración del consumo y la persistente presión de precios en servicios.", publishedAt: min(12), url: "https://www.reuters.com" },
  { id: "2", sourceId: "efe", title: "Bruselas aprueba un nuevo paquete de ayudas para la transición energética en el sur de Europa", summary: "El plan movilizará 12.000 millones destinados a redes eléctricas, hidrógeno verde y almacenamiento de renovables.", publishedAt: min(28), url: "https://www.efe.com" },
  { id: "3", sourceId: "europapress", title: "El Congreso convalida el decreto anticrisis con el apoyo ajustado de los socios de investidura", summary: "La votación reabre el debate sobre la estabilidad parlamentaria a las puertas del debate de presupuestos.", publishedAt: min(45), url: "https://www.europapress.es" },

  { id: "4", sourceId: "elpais", title: "Sánchez y Feijóo se citan en Moncloa para intentar desbloquear la renovación del CGPJ", summary: "Ambos líderes acuden con posiciones alejadas, aunque admiten margen para un acuerdo técnico antes de fin de mes.", publishedAt: min(18), url: "https://elpais.com" },
  { id: "5", sourceId: "elmundo", title: "La AIReF rebaja al 1,7% la previsión de crecimiento para 2026 por el frenazo industrial", summary: "El organismo alerta de que el gasto público mantendrá el déficit por encima del objetivo pactado con Bruselas.", publishedAt: min(35), url: "https://www.elmundo.es" },
  { id: "6", sourceId: "abc", title: "La Guardia Civil desmantela una red que estafó 8 millones con criptomonedas falsas", summary: "Los investigadores detienen a 14 personas en cinco provincias tras un año de seguimiento digital y bancario.", publishedAt: min(52), url: "https://www.abc.es" },
  { id: "7", sourceId: "larazon", title: "Defensa acelera la compra de drones tras la reunión de ministros de la OTAN en Bruselas", summary: "España se suma a la iniciativa europea para reforzar la vigilancia del flanco este ante nuevas incursiones.", publishedAt: min(70), url: "https://www.larazon.es" },
  { id: "8", sourceId: "eldiario", title: "Los incendios forestales en Madrid arrasan 1.200 hectáreas y obligan a desalojar dos municipios", summary: "Los servicios de emergencia trabajan con 30 medios aéreos mientras la ola de calor complica la extinción.", publishedAt: min(8), url: "https://www.eldiario.es" },
  { id: "9", sourceId: "publico", title: "Sindicatos convocan huelga en la sanidad pública madrileña para el 12 de noviembre", summary: "Denuncian la falta de personal y exigen recuperar las plantillas anteriores a los recortes de la pandemia.", publishedAt: min(95), url: "https://www.publico.es" },
  { id: "10", sourceId: "infolibre", title: "Una jueza abre diligencias por el contrato de mascarillas adjudicado sin concurso en 2020", summary: "La investigación se centra en el sobrecoste y en la relación previa entre el intermediario y la administración.", publishedAt: min(140), url: "https://www.infolibre.es" },
  { id: "11", sourceId: "lavanguardia", title: "Cataluña presenta un plan hídrico de emergencia ante la sequía persistente en el Ter-Llobregat", summary: "Incluye restricciones al riego agrícola y nuevas plantas desaladoras móviles en la costa central.", publishedAt: min(60), url: "https://www.lavanguardia.com" },
  { id: "12", sourceId: "elcorreo", title: "El Athletic estrena su nuevo centro de entrenamiento en Lezama con inversión récord", summary: "Las instalaciones incluyen laboratorio biomecánico y residencia para la cantera femenina y masculina.", publishedAt: min(180), url: "https://www.elcorreo.com" },

  { id: "13", sourceId: "as", title: "Bellingham vuelve a los entrenamientos y apunta al clásico del Bernabéu", summary: "El técnico recupera al inglés tras tres semanas de baja y planea rotaciones en el centro del campo.", publishedAt: min(22), url: "https://as.com" },
  { id: "14", sourceId: "marca", title: "Alcaraz remonta en Shanghái y se coloca a un paso del número uno del ranking ATP", summary: "El murciano firmó una final épica de tres horas y confirma su gran estado antes de las Finales ATP.", publishedAt: min(40), url: "https://www.marca.com" },
  { id: "15", sourceId: "mundodeportivo", title: "El Barça cierra la renovación de Pedri hasta 2030 con una cláusula de mil millones", summary: "El club blindará al canario, considerado eje del proyecto deportivo por Deco y Flick.", publishedAt: min(75), url: "https://www.mundodeportivo.com" },
  { id: "16", sourceId: "sport", title: "Lamine Yamal, elegido mejor jugador joven del mes por segunda vez consecutiva", summary: "El extremo azulgrana suma cinco goles y cuatro asistencias en las últimas seis jornadas ligueras.", publishedAt: min(150), url: "https://www.sport.es" },

  { id: "17", sourceId: "nytes", title: "México aprueba una reforma judicial histórica que elegirá jueces por voto popular", summary: "La medida, impulsada por Morena, divide al país y genera preocupación entre inversores extranjeros.", publishedAt: min(33), url: "https://www.nytimes.com/es" },
  { id: "18", sourceId: "bbc", title: "Corea del Norte prueba un nuevo misil hipersónico frente a las maniobras conjuntas de EE.UU. y Seúl", summary: "Pyongyang asegura que la prueba refuerza su capacidad de disuasión ante una escalada regional.", publishedAt: min(55), url: "https://www.bbc.com/mundo" },
  { id: "19", sourceId: "elsalto", title: "Sudán entra en su segundo año de guerra con 10 millones de desplazados internos", summary: "Las agencias humanitarias advierten del mayor colapso alimentario del continente en dos décadas.", publishedAt: min(120), url: "https://www.elsaltodiario.com/internacional" },
  { id: "20", sourceId: "descifrando", title: "Análisis: el frente de Kursk se estabiliza tras semanas de avances rusos en el noreste", summary: "Los mapas OSINT muestran una línea defensiva ucraniana reforzada con brigadas mecanizadas de la reserva.", publishedAt: min(90), url: "https://www.descifrandolaguerra.es" },
  { id: "21", sourceId: "ovacion", title: "Uruguay confirma amistoso ante Brasil en Montevideo antes del Mundial 2026", summary: "La Celeste ultima su calendario de preparación con Bielsa al frente y una lista de 30 preseleccionados.", publishedAt: min(200), url: "https://www.ovaciondigital.com.uy" },
  { id: "22", sourceId: "reuters", title: "Wall Street cierra en máximos históricos impulsada por las tecnológicas y la IA", summary: "El Nasdaq sube un 1,4% tras los resultados trimestrales que superaron las previsiones de los analistas.", publishedAt: min(5), url: "https://www.reuters.com" },
  { id: "23", sourceId: "elpais", title: "La DGT lanza una campaña especial de control de velocidad en carreteras secundarias", summary: "El operativo se extenderá una semana en vías donde se concentran siete de cada diez accidentes mortales.", publishedAt: min(210), url: "https://elpais.com" },
  { id: "24", sourceId: "marca", title: "Fernando Alonso renueva con Aston Martin hasta 2027 en busca de su tercer mundial", summary: "El asturiano confía en el nuevo motor Honda para volver a pelear por victorias la próxima temporada.", publishedAt: min(260), url: "https://www.marca.com" },
];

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
