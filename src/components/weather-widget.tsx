import { MapPin } from "lucide-react";
import { weatherIcon, type Weather } from "@/lib/weather";
import { aemetUrl } from "@/lib/aemet";

export function WeatherWidget({ weather }: { weather: Weather | null }) {
  if (!weather) {
    return (
      <div className="flex h-8 shrink-0 items-center gap-1 rounded-xl border border-border bg-card px-2 text-[11px] text-muted-foreground">
        <MapPin className="h-3.5 w-3.5" />
      </div>
    );
  }
  return (
    <a
      href={aemetUrl(weather)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Ver la predicción de AEMET para ${weather.city}`}
      title={weather.city}
      className="flex h-8 shrink-0 items-center gap-1 rounded-xl border border-border bg-card px-2 transition-colors hover:border-accent-brand/40"
    >
      <span className="text-base leading-none">{weatherIcon(weather.code)}</span>
      <span className="text-xs font-bold leading-none">{weather.temp}°</span>
    </a>
  );
}
