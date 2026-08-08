export interface Weather {
  temp: number;
  code: number;
  city: string;
  region?: string;
  latitude: number;
  longitude: number;
}

const WMO: Record<number, { label: string; icon: string }> = {
  0: { label: "Despejado", icon: "☀️" },
  1: { label: "Poco nuboso", icon: "🌤️" },
  2: { label: "Parcialmente nuboso", icon: "⛅" },
  3: { label: "Nublado", icon: "☁️" },
  45: { label: "Niebla", icon: "🌫️" },
  48: { label: "Niebla", icon: "🌫️" },
  51: { label: "Llovizna", icon: "🌦️" },
  53: { label: "Llovizna", icon: "🌦️" },
  55: { label: "Llovizna", icon: "🌦️" },
  61: { label: "Lluvia", icon: "🌧️" },
  63: { label: "Lluvia", icon: "🌧️" },
  65: { label: "Lluvia fuerte", icon: "🌧️" },
  71: { label: "Nieve", icon: "🌨️" },
  73: { label: "Nieve", icon: "🌨️" },
  75: { label: "Nieve", icon: "❄️" },
  80: { label: "Chubascos", icon: "🌦️" },
  81: { label: "Chubascos", icon: "🌦️" },
  82: { label: "Chubascos", icon: "⛈️" },
  95: { label: "Tormenta", icon: "⛈️" },
  96: { label: "Tormenta", icon: "⛈️" },
  99: { label: "Tormenta", icon: "⛈️" },
};

export function weatherIcon(code: number): string {
  return WMO[code]?.icon ?? "🌡️";
}

// Sevilla por defecto (fallback si no hay geolocalización o falla).
const SEVILLA = { latitude: 37.3891, longitude: -5.9845, city: "Sevilla", region: "Andalucía" };

const CACHE_KEY = "infofiltro:weather:v1";

// Última lectura conocida: permite mostrar siempre una localidad concreta
// (nunca textos genéricos) mientras se resuelve la nueva, y funcionar sin red.
export function cachedWeather(): Weather | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { at: number; weather: Weather };
    return parsed?.weather?.city ? parsed.weather : null;
  } catch {
    return null;
  }
}

function saveWeather(w: Weather) {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), weather: w }));
  } catch {
    // Almacenamiento lleno o bloqueado: no es crítico.
  }
}

const timeout = (ms: number) => AbortSignal.timeout(ms);

// Resolución del nombre de la localidad con varios servicios de respaldo:
// si el primero falla o no devuelve ciudad, se prueba el siguiente.
async function resolveCity(
  latitude: number,
  longitude: number,
): Promise<{ city: string; region?: string } | null> {
  // 1) Open-Meteo (reverse)
  try {
    const r = await fetch(
      `https://geocoding-api.open-meteo.com/v1/reverse?latitude=${latitude}&longitude=${longitude}&language=es&count=1`,
      { signal: timeout(6000) },
    );
    const j = await r.json();
    const hit = j?.results?.[0];
    const city = hit?.city || hit?.name || hit?.admin3 || hit?.admin2;
    if (city) return { city: String(city), region: hit?.admin1 ?? undefined };
  } catch {
    // Se prueba el siguiente proveedor.
  }
  // 2) BigDataCloud (sin clave, muy fiable para nombre de localidad)
  try {
    const r = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=es`,
      { signal: timeout(6000) },
    );
    const j = await r.json();
    const city = j?.city || j?.locality || j?.localityInfo?.administrative?.[3]?.name;
    if (city) return { city: String(city), region: j?.principalSubdivision ?? undefined };
  } catch {
    // Se prueba el siguiente proveedor.
  }
  // 3) Nominatim (OpenStreetMap)
  try {
    const r = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&accept-language=es&zoom=12`,
      { signal: timeout(6000) },
    );
    const j = await r.json();
    const a = j?.address ?? {};
    const city = a.city || a.town || a.village || a.municipality || a.county;
    if (city) return { city: String(city), region: a.state ?? undefined };
  } catch {
    // Sin resultado.
  }
  return null;
}

async function fetchAt(
  latitude: number,
  longitude: number,
  fallbackCity: string,
  fallbackRegion?: string,
): Promise<Weather | null> {
  try {
    const [w, place] = await Promise.all([
      fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code`,
        { signal: timeout(8000) },
      ).then((r) => r.json()),
      resolveCity(latitude, longitude),
    ]);
    const out: Weather = {
      temp: Math.round(w.current.temperature_2m),
      code: w.current.weather_code,
      city: place?.city ?? fallbackCity,
      region: place?.region ?? fallbackRegion,
      latitude,
      longitude,
    };
    saveWeather(out);
    return out;
  } catch {
    return null;
  }
}

export async function fetchWeather(): Promise<Weather | null> {
  const pos = await new Promise<GeolocationPosition | null>((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (p) => resolve(p),
      () => resolve(null),
      { timeout: 6000, maximumAge: 600_000 },
    );
  });
  const previous = cachedWeather();
  if (pos) {
    // Si no se resuelve el nombre exacto, se reutiliza el último conocido en
    // lugar de mostrar un texto genérico como "Tu ubicación".
    const w = await fetchAt(
      pos.coords.latitude,
      pos.coords.longitude,
      previous?.city ?? SEVILLA.city,
      previous?.region ?? SEVILLA.region,
    );
    if (w) return w;
  }

  // Sin geolocalización disponible en este momento (permiso denegado
  // temporalmente, app en reposo, sin red…): NUNCA se sobrescribe la ubicación
  // ya conocida del usuario. Se refresca la temperatura de SU localidad.
  if (previous) {
    const refreshed = await fetchAt(
      previous.latitude,
      previous.longitude,
      previous.city,
      previous.region,
    );
    return refreshed ?? previous;
  }

  // Primer uso sin ubicación: Sevilla por defecto.
  return await fetchAt(SEVILLA.latitude, SEVILLA.longitude, SEVILLA.city, SEVILLA.region);
}

