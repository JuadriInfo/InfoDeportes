// Compartir: usa el plugin nativo de Capacitor dentro de la app empaquetada
// y la Web Share API (o el portapapeles) en el navegador.

export type ShareData = {
  title?: string;
  text?: string;
  url: string;
};

export async function shareContent({ title, text, url }: ShareData): Promise<void> {
  if (typeof window === "undefined") return;

  try {
    const { Capacitor } = await import("@capacitor/core");
    if (Capacitor.isNativePlatform()) {
      const { Share } = await import("@capacitor/share");
      // Sólo la URL: si se envían title/text, Android muestra una vista previa
      // intermedia con "Editar"/"Compartir" antes del selector de apps.
      await Share.share({ url });
      return;
    }
  } catch {
    // Si el plugin no está disponible, seguimos con el comportamiento web.
  }


  try {
    if (navigator.share) {
      await navigator.share({ title, text, url });
      return;
    }
  } catch {
    return; // el usuario canceló
  }

  try {
    await navigator.clipboard?.writeText(url);
  } catch {}
}
