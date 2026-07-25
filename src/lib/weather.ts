export interface Weather {
  temp: number;
  code: number;
  city: string;
  region?: string;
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

export async function fetchWeather(): Promise<Weather | null> {
  if (typeof navigator === "undefined" || !navigator.geolocation) return null;
  const pos = await new Promise<GeolocationPosition | null>((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (p) => resolve(p),
      () => resolve(null),
      { timeout: 6000, maximumAge: 600_000 },
    );
  });
  if (!pos) return null;
  const { latitude, longitude } = pos.coords;
  const [w, geo] = await Promise.all([
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code`,
    ).then((r) => r.json()),
    fetch(
      `https://geocoding-api.open-meteo.com/v1/reverse?latitude=${latitude}&longitude=${longitude}&language=es&count=1`,
    ).then((r) => r.json()).catch(() => null),
  ]);
  const city =
    geo?.results?.[0]?.city ||
    geo?.results?.[0]?.name ||
    geo?.results?.[0]?.admin1 ||
    "Tu ubicación";
  const region: string | undefined = geo?.results?.[0]?.admin1;
  return {
    temp: Math.round(w.current.temperature_2m),
    code: w.current.weather_code,
    city,
    region,
  };
}
