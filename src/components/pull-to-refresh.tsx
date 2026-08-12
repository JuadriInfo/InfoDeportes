import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { RefreshCw } from "lucide-react";

const MAX_PULL = 90;
const TRIGGER = 70;

/**
 * "Deslizar hacia abajo para actualizar" hecho a mano: dentro del WebView
 * nativo (Capacitor) el gesto del navegador no existe, así que lo replicamos.
 */
export function PullToRefresh() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);
  const state = useRef({ startY: 0, active: false });

  useEffect(() => {
    // No se activa si el dedo empieza dentro de un panel con scroll propio
    // (configuración, listados de episodios, menú lateral…).
    const insideScrollable = (target: EventTarget | null) => {
      let el = target as HTMLElement | null;
      while (el && el !== document.body) {
        const style = getComputedStyle(el);
        if (/(auto|scroll)/.test(style.overflowY) && el.scrollTop > 0) return true;
        el = el.parentElement;
      }
      return false;
    };

    const onStart = (e: TouchEvent) => {
      if (busy || e.touches.length !== 1) return;
      if (window.scrollY > 0) return;
      if (insideScrollable(e.target)) return;
      state.current.startY = e.touches[0]!.clientY;
      state.current.active = true;
    };

    const onMove = (e: TouchEvent) => {
      if (!state.current.active) return;
      const delta = e.touches[0]!.clientY - state.current.startY;
      if (delta <= 0 || window.scrollY > 0) {
        state.current.active = false;
        setPull(0);
        return;
      }
      // Resistencia: el arrastre se va frenando.
      setPull(Math.min(MAX_PULL, delta * 0.5));
    };

    const onEnd = async () => {
      if (!state.current.active) return;
      state.current.active = false;
      const reached = pullRef.current >= TRIGGER;
      setPull(0);
      if (!reached || busy) return;
      setBusy(true);
      try {
        await Promise.all([
          queryClient.refetchQueries({ type: "active" }),
          router.invalidate(),
        ]);
      } catch {
        /* silencioso: si falla, se mantiene lo que ya había */
      } finally {
        setBusy(false);
      }
    };

    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", onEnd, { passive: true });
    window.addEventListener("touchcancel", onEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", onEnd);
    };
  }, [busy, queryClient, router]);

  // Valor siempre fresco dentro de los escuchadores.
  const pullRef = useRef(0);
  pullRef.current = pull;

  const visible = pull > 0 || busy;
  if (!visible) return null;

  const offset = busy ? TRIGGER : pull;

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[300] flex justify-center"
      style={{ transform: `translateY(${Math.max(8, offset - 30)}px)` }}
    >
      <div className="rounded-full border border-border bg-card/95 p-2 shadow-lg backdrop-blur">
        <RefreshCw
          className={"h-5 w-5 text-accent-brand " + (busy ? "animate-spin" : "")}
          style={busy ? undefined : { transform: `rotate(${pull * 3}deg)` }}
        />
      </div>
    </div>
  );
}
