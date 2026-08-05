import { MapPin } from "lucide-react";
import { weatherIcon, type Weather } from "@/lib/weather";

export function WeatherWidget({ weather }: { weather: Weather | null }) {
  if (!weather) {
    return (
      <div className="flex shrink-0 items-center gap-2 rounded-2xl border border-border bg-card px-3 py-2 text-xs text-muted-foreground">
        <MapPin className="h-3.5 w-3.5" />
        <span>Ubicación…</span>
      </div>
    );
  }
  return (
    <div className="flex shrink-0 items-center gap-2 rounded-2xl border border-border bg-card px-3 py-2">
      <span className="text-xl leading-none">{weatherIcon(weather.code)}</span>
      <div className="min-w-0 leading-tight">
        <div className="text-sm font-bold">{weather.temp}°</div>
        <div className="max-w-[110px] truncate text-[10px] uppercase tracking-wide text-muted-foreground">
          {weather.city}
        </div>
      </div>
    </div>
  );
}
