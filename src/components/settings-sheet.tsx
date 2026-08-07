import { X, Sun, Moon, Type, Bell, Languages } from "lucide-react";
import { createPortal } from "react-dom";
import { useState } from "react";

import { OnOffSwitch } from "@/components/ui/onoff-switch";
import { requestAlertPermission } from "@/lib/alerts";
import {
  updateSettings,
  useAppSettings,
  type FontSize,
} from "@/lib/settings";

/** Configuración general: apariencia, alertas y traducción. */
export function SettingsSheet({ onClose }: { onClose: () => void }) {
  const { theme, font, notif, translate } = useAppSettings();
  const [denied, setDenied] = useState(false);

  const body = (
    <div className="fixed inset-0 z-[110] flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-t-3xl border border-border bg-background sm:rounded-3xl">
        <header className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-lg font-bold">Configuración</h2>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-full p-2 text-muted-foreground hover:bg-muted"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {/* Apariencia */}
          <section className="mb-6">
            <h3 className="mb-2 text-xs font-black uppercase tracking-wider text-muted-foreground">
              Apariencia
            </h3>
            <div className="space-y-3 rounded-2xl border border-border bg-card p-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium">Modo</span>
                <div className="flex overflow-hidden rounded-full border border-border">
                  <button
                    onClick={() => updateSettings({ theme: "light" })}
                    className={
                      "flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold " +
                      (theme === "light"
                        ? "bg-accent-brand text-accent-brand-foreground"
                        : "text-muted-foreground hover:text-foreground")
                    }
                  >
                    <Sun className="h-3.5 w-3.5" /> Claro
                  </button>
                  <button
                    onClick={() => updateSettings({ theme: "dark" })}
                    className={
                      "flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold " +
                      (theme === "dark"
                        ? "bg-accent-brand text-accent-brand-foreground"
                        : "text-muted-foreground hover:text-foreground")
                    }
                  >
                    <Moon className="h-3.5 w-3.5" /> Oscuro
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-sm font-medium">
                  <Type className="h-4 w-4" /> Tamaño de fuente
                </span>
                <div className="flex overflow-hidden rounded-full border border-border">
                  {(["sm", "md", "lg"] as FontSize[]).map((f) => (
                    <button
                      key={f}
                      onClick={() => updateSettings({ font: f })}
                      className={
                        "px-3 py-1.5 text-xs font-semibold " +
                        (font === f
                          ? "bg-accent-brand text-accent-brand-foreground"
                          : "text-muted-foreground hover:text-foreground")
                      }
                    >
                      {f === "sm" ? "Pequeña" : f === "md" ? "Mediana" : "Grande"}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Alertas */}
          <section className="mb-6">
            <h3 className="mb-2 text-xs font-black uppercase tracking-wider text-muted-foreground">
              Alertas
            </h3>
            <div className="rounded-2xl border border-border bg-card p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Bell className="h-4 w-4" />
                    Avisos urgentes
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                    Recibe notificaciones en tu móvil sólo para avisos de máxima urgencia.
                  </p>
                  {denied && (
                    <p className="mt-1 text-[11px] font-semibold text-destructive">
                      Tu navegador tiene bloqueadas las notificaciones para esta app.
                    </p>
                  )}
                </div>
                <OnOffSwitch
                  checked={notif}
                  onChange={async (v) => {
                    if (!v) {
                      updateSettings({ notif: false });
                      return;
                    }
                    const ok = await requestAlertPermission();
                    setDenied(!ok);
                    updateSettings({ notif: ok });
                  }}
                  label="Alertas críticas"
                />
              </div>
            </div>
          </section>

          {/* Traducción */}
          <section>
            <h3 className="mb-2 text-xs font-black uppercase tracking-wider text-muted-foreground">
              Traducción
            </h3>
            <div className="rounded-2xl border border-border bg-card p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Languages className="h-4 w-4" />
                    Traducir al español
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                    Traduce titulares y resúmenes de medios que no publican en español.
                  </p>
                </div>
                <OnOffSwitch
                  checked={translate}
                  onChange={(v) => updateSettings({ translate: v })}
                  label="Traducción"
                />
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(body, document.body);
}
