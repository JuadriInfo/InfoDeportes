// Registro del service worker generado por vite-plugin-pwa.
// Sólo se activa en la app publicada: nunca en desarrollo ni en las vistas
// previas de Lovable (dentro de iframe), donde rompería la recarga en caliente.
function blockedHost(hostname: string): boolean {
  return (
    hostname.startsWith("id-preview--") ||
    hostname.startsWith("preview--") ||
    hostname === "lovableproject.com" ||
    hostname.endsWith(".lovableproject.com") ||
    hostname === "lovableproject-dev.com" ||
    hostname.endsWith(".lovableproject-dev.com") ||
    hostname === "beta.lovable.dev" ||
    hostname.endsWith(".beta.lovable.dev")
  );
}

export function registerOfflineSupport(): void {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

  const inIframe = window.self !== window.top;
  const killSwitch = new URL(window.location.href).searchParams.get("sw") === "off";
  const refuse =
    !import.meta.env.PROD || inIframe || blockedHost(window.location.hostname) || killSwitch;

  if (refuse) {
    void navigator.serviceWorker.getRegistrations().then((regs) => {
      regs
        .filter((r) => (r.active?.scriptURL ?? "").endsWith("/sw.js"))
        .forEach((r) => void r.unregister());
    });
    return;
  }

  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // Sin modo offline: la app sigue funcionando con conexión.
    });
  });
}
