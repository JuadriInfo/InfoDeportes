export type Category =
  | "Agencias"
  | "Nacional"
  | "Local"
  | "Deportes"
  | "Internacional";

export type Topic =
  | "Política"
  | "Economía"
  | "Sociedad"
  | "Cultura"
  | "Deportes"
  | "Internacional"
  | "Sucesos"
  | "Tecnología";

export const TOPICS: Topic[] = [
  "Política",
  "Economía",
  "Sociedad",
  "Cultura",
  "Deportes",
  "Internacional",
  "Sucesos",
  "Tecnología",
];

export interface Source {
  id: string;
  name: string;
  category: Category;
  url: string;
  region?: string;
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
  topic: Topic;
  title: string;
  summary: string;
  publishedAt: number;
  url: string;
  image?: string;
}

const IMG = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=800&q=70`;

const IMAGE_POOL: Record<Topic, string[]> = {
  "Política": [
    IMG("1529107386315-e1a2ed48a620"),
    IMG("1555848962-6e79363ec58f"),
    IMG("1541872703-74c5e44368f9"),
    IMG("1575517111478-7f6afd0973db"),
  ],
  "Economía": [
    IMG("1611974789855-9c2a0a7236a3"),
    IMG("1590283603385-17ffb3a7f29f"),
    IMG("1600880292203-757bb62b4baf"),
    IMG("1554224155-6726b3ff858f"),
  ],
  "Sociedad": [
    IMG("1523240795612-9a054b0db644"),
    IMG("1494526585095-c41746248156"),
    IMG("1517457373958-b7bdd4587205"),
  ],
  "Cultura": [
    IMG("1499750310107-5fef28a66643"),
    IMG("1470229722913-7c0e2dbbafd3"),
    IMG("1513127070-15c8ea6f6def"),
    IMG("1465847899084-d164df4dedc6"),
  ],
  "Deportes": [
    IMG("1521412644187-c49fa049e84d"),
    IMG("1543326727-cf6c39e8f84c"),
    IMG("1461896836934-ffe607ba8211"),
    IMG("1508098682722-e99c43a406b2"),
    IMG("1517649763962-0c623066013b"),
  ],
  "Internacional": [
    IMG("1526304640581-d334cdbbf45e"),
    IMG("1451187580459-43490279c0fa"),
    IMG("1526470303634-2c391721a835"),
    IMG("1519389950473-47ba0277781c"),
  ],
  "Sucesos": [
    IMG("1495020689067-958852a7765e"),
    IMG("1504711434969-e33886168f5c"),
    IMG("1585282263861-f55e341878f8"),
  ],
  "Tecnología": [
    IMG("1518770660439-4636190af475"),
    IMG("1526374965328-7f61d4dc18c5"),
    IMG("1517430816045-df4b7de11d1d"),
  ],
};

export function imageForArticle(a: Article): string {
  if (a.image) return a.image;
  const pool = IMAGE_POOL[a.topic] ?? IMAGE_POOL["Sociedad"];
  let h = 0;
  for (let i = 0; i < a.id.length; i++) h = (h * 31 + a.id.charCodeAt(i)) >>> 0;
  return pool[h % pool.length];
}

// ---------- Plantillas por tema ----------
type Tpl = { title: string; summary: string };
const T: Record<Topic, Tpl[]> = {
  "Política": [
    { title: "El Congreso aprueba la reforma de la ley de vivienda con enmiendas de última hora", summary: "El texto sale adelante con el apoyo de los grupos de investidura tras una jornada maratoniana de negociaciones." },
    { title: "Moncloa acelera la negociación de los presupuestos ante la presión de sus socios", summary: "El Gobierno busca cerrar antes de fin de mes un acuerdo que garantice la estabilidad hasta 2027." },
    { title: "El PP registra una batería de recursos ante el Constitucional por la ley de amnistía", summary: "Los populares consideran que la norma vulnera el principio de igualdad y solicitan medidas cautelares." },
    { title: "Sumar exige un giro social a los presupuestos y amenaza con no apoyar el techo de gasto", summary: "La formación pide reforzar sanidad, dependencia y ayudas al alquiler para dar su respaldo definitivo." },
    { title: "Los barones autonómicos reclaman un nuevo modelo de financiación antes del verano", summary: "Las comunidades gobernadas por diferentes partidos coinciden en exigir un reparto más equitativo." },
    { title: "La oposición fuerza una comisión de investigación sobre los contratos de la pandemia", summary: "El pleno aprueba abrir el expediente pese al rechazo del Gobierno y de sus habituales aliados." },
  ],
  "Economía": [
    { title: "El BCE mantiene los tipos y advierte sobre la inflación subyacente en la eurozona", summary: "La institución opta por la cautela ante la desaceleración del consumo y la presión de precios en servicios." },
    { title: "La AIReF rebaja al 1,7% la previsión de crecimiento para 2026 por el frenazo industrial", summary: "El organismo alerta de que el gasto público mantendrá el déficit por encima del objetivo pactado." },
    { title: "El paro baja en 38.700 personas y la afiliación marca récord histórico en octubre", summary: "El sector servicios impulsa la creación de empleo, aunque la temporalidad sigue en aumento." },
    { title: "El Ibex 35 cierra en máximos anuales impulsado por la banca y las energéticas", summary: "El selectivo español supera los 12.000 puntos por primera vez desde 2015 tras las cuentas trimestrales." },
    { title: "Hacienda ingresa un 9% más gracias a la subida del IRPF a las rentas más altas", summary: "El impacto de la reforma fiscal se refleja ya en la recaudación acumulada de los tres primeros trimestres." },
    { title: "Bruselas aprueba un paquete de 12.000 millones para la transición energética del sur", summary: "El plan financiará redes eléctricas, hidrógeno verde y sistemas de almacenamiento de renovables." },
  ],
  "Sociedad": [
    { title: "Sindicatos convocan huelga en la sanidad pública para exigir refuerzo de plantillas", summary: "Los profesionales denuncian saturación en urgencias y listas de espera en máximos históricos." },
    { title: "Aumentan un 12% las matriculaciones en FP, con récord de plazas en sanidad e informática", summary: "Educación destaca el interés creciente por los ciclos duales, aunque la oferta sigue sin cubrir la demanda." },
    { title: "Los pediatras alertan del uso masivo de pantallas entre menores de tres años", summary: "El informe recomienda restringir el móvil hasta los seis años y reforzar la lectura compartida." },
    { title: "La tasa de emancipación juvenil cae al mínimo histórico por el precio del alquiler", summary: "Solo el 15% de los menores de 30 años vive de forma independiente, según el último informe del Observatorio." },
    { title: "El voluntariado se dispara tras las últimas emergencias climáticas en el litoral", summary: "Las ONG registran un 40% más de altas y piden más coordinación con las administraciones." },
  ],
  "Cultura": [
    { title: "El Museo del Prado bate su récord anual de visitantes gracias a la exposición sobre Sorolla", summary: "La pinacoteca supera los 3,4 millones de entradas y prolonga el horario los fines de semana." },
    { title: "Almodóvar prepara su primer largometraje íntegramente en inglés con Cate Blanchett", summary: "El rodaje comenzará en primavera entre Madrid, Nueva York y Lisboa, según la productora." },
    { title: "El Festival de San Sebastián premia a una directora española por primera vez en una década", summary: "La Concha de Oro recae en un drama rural rodado íntegramente en la comarca del Bierzo." },
    { title: "Rosalía anuncia gira mundial con parada en cuatro ciudades españolas la próxima primavera", summary: "La artista catalana presentará su nuevo álbum con una puesta en escena inspirada en el flamenco." },
    { title: "La Feria del Libro amplía su recinto y suma más de 400 firmas de autores", summary: "La organización estima superar el millón de visitantes durante los diecisiete días de la cita." },
  ],
  "Deportes": [
    { title: "Bellingham vuelve a los entrenamientos y apunta al clásico del Bernabéu", summary: "El técnico recupera al inglés tras tres semanas de baja y planea rotaciones en el centro del campo." },
    { title: "Alcaraz remonta en Shanghái y se coloca a un paso del número uno del ranking ATP", summary: "El murciano firmó una final épica de tres horas y confirma su gran estado antes de las Finales ATP." },
    { title: "El Barça cierra la renovación de Pedri hasta 2030 con una cláusula de mil millones", summary: "El club blindará al canario, considerado eje del proyecto deportivo por Deco y Flick." },
    { title: "Lamine Yamal, elegido mejor jugador joven del mes por segunda vez consecutiva", summary: "El extremo azulgrana suma cinco goles y cuatro asistencias en las últimas seis jornadas ligueras." },
    { title: "Fernando Alonso renueva con Aston Martin hasta 2027 en busca de su tercer mundial", summary: "El asturiano confía en el nuevo motor Honda para volver a pelear por victorias la próxima temporada." },
    { title: "La Selección femenina asegura el liderato de grupo tras golear en Wembley", summary: "Las de Montse Tomé firman una goleada histórica y jugarán la Final Four como cabezas de serie." },
    { title: "El Atlético cae en el descuento y se aleja de la lucha por la Liga", summary: "Simeone lamenta la falta de puntería en un partido dominado durante la primera parte." },
    { title: "Nadal confirma que jugará una última exhibición benéfica en Manacor antes de retirarse", summary: "El manacorí reunirá a leyendas del circuito en un torneo destinado a su fundación." },
  ],
  "Internacional": [
    { title: "México aprueba una reforma judicial histórica que elegirá jueces por voto popular", summary: "La medida divide al país y genera preocupación entre inversores extranjeros." },
    { title: "Corea del Norte prueba un nuevo misil hipersónico frente a las maniobras de EE.UU. y Seúl", summary: "Pyongyang asegura que la prueba refuerza su capacidad de disuasión ante una escalada regional." },
    { title: "Sudán entra en su segundo año de guerra con 10 millones de desplazados internos", summary: "Las agencias humanitarias advierten del mayor colapso alimentario del continente en dos décadas." },
    { title: "El frente de Kursk se estabiliza tras semanas de avances rusos en el noreste ucraniano", summary: "Los mapas OSINT muestran una línea defensiva ucraniana reforzada con brigadas de la reserva." },
    { title: "La UE cierra un acuerdo migratorio con Túnez pese a las críticas de las ONG", summary: "El pacto contempla ayudas por 900 millones a cambio de reforzar los controles fronterizos." },
    { title: "Bruselas activa un mecanismo para reducir la dependencia energética del gas argelino", summary: "La Comisión Europea prevé diversificar el suministro con nuevos contratos en Noruega y Catar." },
  ],
  "Sucesos": [
    { title: "La Guardia Civil desmantela una red que estafó 8 millones con criptomonedas falsas", summary: "Los investigadores detienen a 14 personas en cinco provincias tras un año de seguimiento." },
    { title: "Los incendios forestales arrasan 1.200 hectáreas y obligan a desalojar dos municipios", summary: "Los servicios de emergencia trabajan con 30 medios aéreos mientras la ola de calor complica la extinción." },
    { title: "Un temporal atlántico deja rachas de 130 km/h y cortes de tráfico en varias autonomías", summary: "Protección Civil mantiene el aviso naranja en cinco comunidades y suspende conexiones marítimas." },
    { title: "Un juez abre diligencias por el contrato de mascarillas adjudicado sin concurso en 2020", summary: "La investigación se centra en el sobrecoste y en la relación previa entre intermediario y administración." },
    { title: "Detenidas ocho personas en una operación contra la ciberestafa del CEO en la banca online", summary: "Los arrestados operaban desde varios pisos francos y habrían defraudado más de 3 millones de euros." },
  ],
  "Tecnología": [
    { title: "OpenAI presenta un nuevo modelo multimodal capaz de razonar sobre vídeo en tiempo real", summary: "La empresa afirma haber reducido a la mitad los errores de comprensión respecto a la versión anterior." },
    { title: "España aprueba la primera ley europea para regular los agentes de IA autónomos", summary: "El texto obliga a auditorías independientes y a un registro público de sistemas de alto riesgo." },
    { title: "Apple confirma la fabricación en la UE de una nueva generación de chips de bajo consumo", summary: "La compañía diversifica su cadena de suministro con una planta piloto en Alemania." },
    { title: "Wall Street cierra en máximos históricos impulsada por las tecnológicas y la IA", summary: "El Nasdaq sube un 1,4% tras los resultados trimestrales que superaron las previsiones." },
    { title: "Un fallo global de un proveedor de nube deja fuera de servicio a decenas de webs bancarias", summary: "La incidencia se prolongó cerca de cuatro horas y afectó también a servicios de mensajería." },
  ],
};

// Plantillas locales personalizadas por ciudad (categoría "Local")
const LOCAL_TPL: Tpl[] = [
  { title: "El Ayuntamiento de {city} aprueba peatonalizar tres calles del casco histórico", summary: "El plan contempla nuevo mobiliario, arbolado y pavimento con una inversión de 2,3 millones." },
  { title: "{city} registra la noche más cálida del mes desde 1975 con mínimas de 24 grados", summary: "La AEMET vincula el episodio a un río atmosférico que persistirá durante 48 horas." },
  { title: "Éxito del programa de vivienda joven en {city}: 4.200 solicitudes en dos semanas", summary: "La administración amplía el plazo tras colapsarse la sede electrónica el primer día." },
  { title: "El transporte público de {city} alcanza un récord de viajeros en el último trimestre", summary: "El consistorio estudia ampliar frecuencias en las líneas de mayor demanda a partir de enero." },
  { title: "Vecinos de {city} recogen 6.000 firmas contra la apertura de un nuevo hotel en el centro", summary: "La plataforma pide una moratoria hotelera similar a la aprobada en otros barrios turísticos." },
  { title: "{city} activa un plan especial de limpieza y refuerza las brigadas nocturnas", summary: "La actuación se centrará en distritos con mayor densidad de ocio y afluencia de fin de semana." },
  { title: "Cultura invertirá 12 millones en la rehabilitación de tres teatros históricos de {city}", summary: "Las obras se ejecutarán por fases sin interrumpir la programación habitual de la temporada." },
  { title: "La Universidad de {city} lidera un proyecto europeo sobre energías renovables marinas", summary: "El consorcio recibirá 18 millones del programa Horizonte Europa para desarrollar el prototipo." },
];

// Temas preferidos por categoría
const CATEGORY_TOPICS: Record<Category, Topic[]> = {
  Agencias: ["Política", "Economía", "Internacional", "Sucesos", "Sociedad", "Tecnología"],
  Nacional: ["Política", "Economía", "Sociedad", "Sucesos", "Cultura", "Tecnología"],
  Local: ["Sociedad", "Política", "Cultura", "Sucesos", "Economía"],
  Deportes: ["Deportes"],
  Internacional: ["Internacional", "Política", "Economía"],
};

// PRNG determinista por sourceId
function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NOW = Date.now();

function buildArticlesForSource(s: Source): Article[] {
  const rand = seeded(s.id);
  const count = 6 + Math.floor(rand() * 5); // 6-10 noticias por medio
  const items: Article[] = [];
  const usedTitles = new Set<string>();

  for (let i = 0; i < count; i++) {
    let topic: Topic;
    let tpl: Tpl;

    // Para locales, mezclar plantillas locales y de sociedad/política
    if (s.category === "Local" && rand() < 0.55) {
      topic = "Sociedad";
      const base = LOCAL_TPL[Math.floor(rand() * LOCAL_TPL.length)];
      tpl = {
        title: base.title.replace(/\{city\}/g, s.city ?? "la ciudad"),
        summary: base.summary,
      };
    } else {
      const pool = CATEGORY_TOPICS[s.category];
      topic = pool[Math.floor(rand() * pool.length)];
      const topicTpls = T[topic];
      tpl = topicTpls[Math.floor(rand() * topicTpls.length)];
    }

    // Evita duplicados dentro de la misma fuente
    let key = tpl.title;
    let attempts = 0;
    while (usedTitles.has(key) && attempts < 6) {
      const pool = CATEGORY_TOPICS[s.category];
      topic = pool[Math.floor(rand() * pool.length)];
      const topicTpls = T[topic];
      tpl = topicTpls[Math.floor(rand() * topicTpls.length)];
      key = tpl.title;
      attempts++;
    }
    usedTitles.add(key);

    const minutesAgo = Math.floor(5 + rand() * 60 * 24); // hasta 24h
    items.push({
      id: `${s.id}-${i}`,
      sourceId: s.id,
      topic,
      title: tpl.title,
      summary: tpl.summary,
      publishedAt: NOW - minutesAgo * 60_000,
      url: s.url,
    });
  }
  return items;
}

export const ARTICLES: Article[] = SOURCES.flatMap(buildArticlesForSource);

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
