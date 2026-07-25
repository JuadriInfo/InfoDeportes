export type Category =
  | "Agencias"
  | "Nacional"
  | "Local"
  | "Deportes"
  | "Internacional";

export interface Source {
  id: string;
  name: string;
  category: Category;
  url: string;
  /** Comunidad autónoma para fuentes locales (coincide con admin1 del reverse geocoding). */
  region?: string;
  /** Ciudad principal cubierta por la fuente local. */
  city?: string;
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

  // Prensa autonómica y local
  { id: "correoand", name: "El Correo de Andalucía", category: "Local", url: "https://elcorreoweb.es", region: "Andalucía", city: "Sevilla" },
  { id: "diariosev", name: "Diario de Sevilla", category: "Local", url: "https://www.diariodesevilla.es", region: "Andalucía", city: "Sevilla" },
  { id: "ideal", name: "Ideal (Granada)", category: "Local", url: "https://www.ideal.es", region: "Andalucía", city: "Granada" },
  { id: "sur", name: "Diario Sur (Málaga)", category: "Local", url: "https://www.diariosur.es", region: "Andalucía", city: "Málaga" },
  { id: "20minutosmad", name: "20minutos Madrid", category: "Local", url: "https://www.20minutos.es/madrid", region: "Comunidad de Madrid", city: "Madrid" },
  { id: "madridiario", name: "Madridiario", category: "Local", url: "https://www.madridiario.es", region: "Comunidad de Madrid", city: "Madrid" },
  { id: "somosmalasana", name: "Somos Malasaña", category: "Local", url: "https://www.somosmalasana.eldiario.es", region: "Comunidad de Madrid", city: "Madrid" },
  { id: "elcorreo", name: "El Correo (País Vasco)", category: "Local", url: "https://www.elcorreo.com", region: "País Vasco", city: "Bilbao" },
  { id: "deia", name: "Deia", category: "Local", url: "https://www.deia.eus", region: "País Vasco", city: "Bilbao" },
  { id: "lavozgalicia", name: "La Voz de Galicia", category: "Local", url: "https://www.lavozdegalicia.es", region: "Galicia", city: "A Coruña" },
  { id: "faro", name: "Faro de Vigo", category: "Local", url: "https://www.farodevigo.es", region: "Galicia", city: "Vigo" },
  { id: "heraldo", name: "Heraldo de Aragón", category: "Local", url: "https://www.heraldo.es", region: "Aragón", city: "Zaragoza" },
  { id: "levante", name: "Levante-EMV", category: "Local", url: "https://www.levante-emv.com", region: "Comunidad Valenciana", city: "Valencia" },
  { id: "lasprovincias", name: "Las Provincias", category: "Local", url: "https://www.lasprovincias.es", region: "Comunidad Valenciana", city: "Valencia" },
  { id: "elperiodico", name: "El Periódico de Catalunya", category: "Local", url: "https://www.elperiodico.com", region: "Cataluña", city: "Barcelona" },
  { id: "diariovasco", name: "El Diario Vasco", category: "Local", url: "https://www.diariovasco.com", region: "País Vasco", city: "San Sebastián" },
  { id: "lanuevaespana", name: "La Nueva España", category: "Local", url: "https://www.lne.es", region: "Principado de Asturias", city: "Oviedo" },
  { id: "diariomallorca", name: "Diario de Mallorca", category: "Local", url: "https://www.diariodemallorca.es", region: "Islas Baleares", city: "Palma" },
  { id: "canarias7", name: "Canarias7", category: "Local", url: "https://www.canarias7.es", region: "Canarias", city: "Las Palmas" },
  { id: "laopinionmurcia", name: "La Opinión de Murcia", category: "Local", url: "https://www.laopiniondemurcia.es", region: "Región de Murcia", city: "Murcia" },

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
  /** URL de imagen destacada (Unsplash). Opcional: hay fallback elegante. */
  image?: string;
}

/** Fotos Unsplash curadas por temática. IDs estables servidos vía images.unsplash.com. */
const IMG = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=800&q=70`;

const IMAGE_POOL: Record<string, string[]> = {
  economia: [
    IMG("1611974789855-9c2a0a7236a3"),
    IMG("1590283603385-17ffb3a7f29f"),
    IMG("1600880292203-757bb62b4baf"),
  ],
  politica: [
    IMG("1529107386315-e1a2ed48a620"),
    IMG("1555848962-6e79363ec58f"),
    IMG("1541872703-74c5e44368f9"),
  ],
  agencias: [
    IMG("1495020689067-958852a7765e"),
    IMG("1504711434969-e33886168f5c"),
    IMG("1585282263861-f55e341878f8"),
  ],
  sevilla: [
    IMG("1558102822-da570eb113ea"),
    IMG("1591792833871-6f00b93b0d9b"),
  ],
  granada: [IMG("1591792833871-6f00b93b0d9b")],
  malaga: [IMG("1562184552-997c461abbe6")],
  madrid: [
    IMG("1543783207-ec64e4d95325"),
    IMG("1539037116277-4db20889f2d4"),
  ],
  bilbao: [IMG("1568454537842-d933259bb258")],
  galicia: [IMG("1596484552834-6a58f850e0a5")],
  aragon: [IMG("1594736797933-d0d3085cf46c")],
  valencia: [IMG("1599661046289-e31897846e41")],
  barcelona: [IMG("1583422409516-2895a77efded")],
  asturias: [IMG("1591792833871-6f00b93b0d9b")],
  baleares: [IMG("1552340347-27a3b7c62057")],
  canarias: [IMG("1512100356356-de1b84283e18")],
  murcia: [IMG("1571244823024-7c1d0d3f80cf")],
  paisvasco: [IMG("1568454537842-d933259bb258")],
  clima: [
    IMG("1523867904774-2e73a3ba1d3b"),
    IMG("1527482797697-8795b05a13fe"),
    IMG("1561484930-998b6a7b22e8"),
  ],
  deportes: [
    IMG("1521412644187-c49fa049e84d"),
    IMG("1543326727-cf6c39e8f84c"),
    IMG("1461896836934-ffe607ba8211"),
    IMG("1508098682722-e99c43a406b2"),
  ],
  internacional: [
    IMG("1526304640581-d334cdbbf45e"),
    IMG("1451187580459-43490279c0fa"),
    IMG("1526470303634-2c391721a835"),
    IMG("1519389950473-47ba0277781c"),
  ],
};

/** Mapa por ID de artículo → tema para fotos coherentes con la noticia. */
const ARTICLE_TOPIC: Record<string, string> = {
  "1": "economia", "2": "politica", "3": "politica",
  "4": "politica", "5": "economia", "6": "agencias",
  "7": "internacional", "8": "clima", "9": "politica",
  "10": "politica", "11": "clima",
  L1: "sevilla", L2: "sevilla", L3: "sevilla",
  L4: "granada", L5: "malaga",
  L6: "madrid", L7: "madrid", L8: "madrid",
  L9: "bilbao", L10: "paisvasco",
  L11: "galicia", L12: "galicia",
  L13: "aragon",
  L14: "valencia", L15: "valencia",
  L16: "barcelona",
  L17: "paisvasco",
  L18: "asturias",
  L19: "baleares",
  L20: "canarias",
  L21: "murcia",
  "13": "deportes", "14": "deportes", "15": "deportes", "16": "deportes",
  "17": "internacional", "18": "internacional", "19": "internacional",
  "20": "internacional", "21": "deportes",
  "22": "economia", "23": "agencias", "24": "deportes",
};

export function imageForArticle(a: Article): string {
  if (a.image) return a.image;
  const topic = ARTICLE_TOPIC[a.id] ?? "agencias";
  const pool = IMAGE_POOL[topic] ?? IMAGE_POOL.agencias;
  let h = 0;
  for (let i = 0; i < a.id.length; i++) h = (h * 31 + a.id.charCodeAt(i)) >>> 0;
  return pool[h % pool.length];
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

  // Local / autonómica
  { id: "L1", sourceId: "correoand", title: "El Ayuntamiento de Sevilla aprueba peatonalizar tres calles del casco histórico antes de la Feria", summary: "El plan afecta a un tramo de la calle Feria y a dos vías anexas, con inversión de 2,3 millones para mobiliario y pavimento.", publishedAt: min(14), url: "https://elcorreoweb.es" },
  { id: "L2", sourceId: "diariosev", title: "Sevilla registra la noche más cálida de octubre desde 1975 con mínimas de 24 grados", summary: "La AEMET vincula el episodio a un río atmosférico procedente del norte de África que persistirá 48 horas.", publishedAt: min(30), url: "https://www.diariodesevilla.es" },
  { id: "L3", sourceId: "correoand", title: "Éxito del programa de vivienda joven en Sevilla: 4.200 solicitudes en dos semanas", summary: "La Junta amplía el plazo tras colapsarse la sede electrónica el primer día de convocatoria.", publishedAt: min(120), url: "https://elcorreoweb.es" },
  { id: "L4", sourceId: "ideal", title: "La Alhambra bate récord de visitas en octubre con 380.000 accesos únicos", summary: "El Patronato estudia ampliar las visitas nocturnas guiadas para descongestionar las mañanas.", publishedAt: min(160), url: "https://www.ideal.es" },
  { id: "L5", sourceId: "sur", title: "El metro de Málaga alcanza los 8 millones de viajeros y estudia una nueva línea al hospital", summary: "El proyecto se sometería a información pública en el primer trimestre del próximo año.", publishedAt: min(200), url: "https://www.diariosur.es" },
  { id: "L6", sourceId: "20minutosmad", title: "Madrid activa el protocolo por alta contaminación y limita la M-30 a residentes", summary: "La medida se extenderá hasta que se registren dos jornadas consecutivas por debajo del umbral de NO2.", publishedAt: min(22), url: "https://www.20minutos.es/madrid" },
  { id: "L7", sourceId: "madridiario", title: "El Ayuntamiento de Madrid destinará 45 millones a renovar el alumbrado LED de 90 barrios", summary: "La actuación prevé reducir el consumo eléctrico municipal en un 38% durante los próximos cuatro años.", publishedAt: min(65), url: "https://www.madridiario.es" },
  { id: "L8", sourceId: "somosmalasana", title: "Vecinos de Malasaña recogen 6.000 firmas contra la apertura de un nuevo hotel en Corredera Baja", summary: "La plataforma pide una moratoria hotelera similar a la aprobada en Chueca y Lavapiés.", publishedAt: min(110), url: "https://www.somosmalasana.eldiario.es" },
  { id: "L9", sourceId: "elcorreo", title: "Bilbao pone en marcha el nuevo tranvía a Rekalde tras dos años de obras", summary: "La línea añade 3,7 kilómetros y cinco paradas, conectando el sur de la villa con la Ría en 12 minutos.", publishedAt: min(48), url: "https://www.elcorreo.com" },
  { id: "L10", sourceId: "deia", title: "La UPV lidera un proyecto europeo para reciclar palas eólicas marinas", summary: "El consorcio recibirá 18 millones del programa Horizonte Europa para desarrollar el prototipo industrial.", publishedAt: min(155), url: "https://www.deia.eus" },
  { id: "L11", sourceId: "lavozgalicia", title: "Un temporal atlántico deja rachas de 130 km/h en la costa de A Coruña", summary: "Meteogalicia mantiene el aviso naranja y cancela decenas de conexiones marítimas con las Rías Baixas.", publishedAt: min(20), url: "https://www.lavozdegalicia.es" },
  { id: "L12", sourceId: "faro", title: "El puerto de Vigo cierra el mejor octubre de su historia en tráfico de contenedores", summary: "La Autoridad Portuaria atribuye el crecimiento al desvío de rutas por el mar Rojo.", publishedAt: min(175), url: "https://www.farodevigo.es" },
  { id: "L13", sourceId: "heraldo", title: "Zaragoza estrena el primer carril bici solar de España en la avenida de Cataluña", summary: "La superficie fotovoltaica generará energía para 40 farolas y varios puntos de recarga de bicis eléctricas.", publishedAt: min(85), url: "https://www.heraldo.es" },
  { id: "L14", sourceId: "levante", title: "La Comunitat Valenciana aprueba un plan de reconstrucción de 3.200 millones para zonas de la DANA", summary: "El decreto incluye ayudas directas para autónomos, comercios y explotaciones agrarias afectadas.", publishedAt: min(38), url: "https://www.levante-emv.com" },
  { id: "L15", sourceId: "lasprovincias", title: "Valencia limitará los pisos turísticos en Ciutat Vella a partir de enero", summary: "El pleno aprueba una ordenanza que exige licencia específica y establece un cupo por manzana.", publishedAt: min(125), url: "https://www.lasprovincias.es" },
  { id: "L16", sourceId: "elperiodico", title: "Barcelona destina 90 millones a rehabilitar 200 bloques de vivienda pública en Nou Barris", summary: "La actuación se ejecutará por fases hasta 2028 y priorizará envolventes térmicas y ascensores.", publishedAt: min(58), url: "https://www.elperiodico.com" },
  { id: "L17", sourceId: "diariovasco", title: "San Sebastián estrena su nuevo Kursaal digital durante el Festival de Jazz", summary: "La renovación incorpora pantallas 8K y un sistema de sonido inmersivo de 96 canales.", publishedAt: min(210), url: "https://www.diariovasco.com" },
  { id: "L18", sourceId: "lanuevaespana", title: "Asturias aprueba la reapertura del pozo minero de Sotón como museo tecnológico", summary: "El proyecto recibirá fondos europeos para conservar la memoria industrial de la cuenca del Nalón.", publishedAt: min(230), url: "https://www.lne.es" },
  { id: "L19", sourceId: "diariomallorca", title: "Palma cierra el trimestre turístico con récord de pernoctaciones pese al descenso alemán", summary: "El sector destaca el auge del turismo nacional y del mercado escandinavo durante septiembre y octubre.", publishedAt: min(190), url: "https://www.diariodemallorca.es" },
  { id: "L20", sourceId: "canarias7", title: "Gran Canaria activa el plan especial por calima con visibilidad reducida en el aeropuerto", summary: "AENA cancela seis vuelos y desvía otros tres a Tenerife Sur mientras persiste el episodio sahariano.", publishedAt: min(72), url: "https://www.canarias7.es" },
  { id: "L21", sourceId: "laopinionmurcia", title: "Murcia estrena la primera comisaría inteligente de España con IA para atestados", summary: "El sistema permite reducir el tiempo medio de tramitación de denuncias en un 40%.", publishedAt: min(240), url: "https://www.laopiniondemurcia.es" },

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
