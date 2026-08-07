// Memoria de posición: al volver de una noticia, una fuente externa o un
// podcast, la lista se queda exactamente donde estaba el usuario.
import { useEffect } from "react";

const PREFIX = "infofiltro.scroll.";

export function useScrollMemory(key: string, enabled = true) {
  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    const storeKey = PREFIX + key;

    let raf = 0;
    const restore = () => {
      const raw = sessionStorage.getItem(storeKey);
      const y = raw ? Number(raw) : 0;
      if (!y) return;
      // Se reintenta unos instantes mientras el contenido termina de pintarse.
      let tries = 0;
      const tick = () => {
        window.scrollTo(0, y);
        if (++tries < 40 && Math.abs(window.scrollY - y) > 4) {
          raf = requestAnimationFrame(tick);
        }
      };
      raf = requestAnimationFrame(tick);
    };

    const save = () => {
      try {
        sessionStorage.setItem(storeKey, String(window.scrollY));
      } catch {}
    };

    restore();
    window.addEventListener("scroll", save, { passive: true });
    window.addEventListener("pagehide", save);
    return () => {
      save();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", save);
      window.removeEventListener("pagehide", save);
    };
  }, [key, enabled]);
}
