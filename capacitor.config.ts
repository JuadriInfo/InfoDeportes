import type { CapacitorConfig } from "@capacitor/cli";

// InfoFiltro se empaqueta como app nativa apuntando al sitio publicado.
// El servidor sigue haciendo la ingesta de RSS/podcasts, el proxy de audio y
// la traducción, así que la app nativa mantiene todas las funciones.
const config: CapacitorConfig = {
  appId: "app.lovable.infofiltro",
  appName: "InfoFiltro",
  // Carpeta con el index.html de respaldo (se usa si no hay conexión al arrancar).
  webDir: "capacitor-www",
  server: {
    url: "https://infofiltro.lovable.app",
    cleartext: false,
    androidScheme: "https",
  },
  android: {
    allowMixedContent: false,
  },
  ios: {
    contentInset: "always",
    limitsNavigationsToAppBoundDomains: false,
  },
  plugins: {
    SplashScreen: {
      backgroundColor: "#0b0d10",
      showSpinner: false,
      launchAutoHide: true,
    },
  },
};

export default config;
