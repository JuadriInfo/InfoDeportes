/**
 * Bloque de anuncio nativo avanzado (AdMob) intercalado en el listado.
 * Usa los identificadores de PRUEBA estándar de Google para desarrollo:
 *  - App ID:  ca-app-pub-3940256099942544~3347511713
 *  - Nativo avanzado: ca-app-pub-3940256099942544/2247696110
 * Ocupa aproximadamente la mitad de alto que una tarjeta de noticia.
 */
export const ADMOB_TEST_APP_ID = "ca-app-pub-3940256099942544~3347511713";
export const ADMOB_TEST_NATIVE_UNIT_ID = "ca-app-pub-3940256099942544/2247696110";

/** Cada cuántas noticias se intercala un anuncio nativo. */
export const NATIVE_AD_EVERY = 15;

export function NativeAdCard() {
  return (
    <li
      aria-label="Anuncio"
      data-ad-unit={ADMOB_TEST_NATIVE_UNIT_ID}
      className="flex min-h-[92px] items-center gap-3 overflow-hidden rounded-2xl border border-dashed border-border bg-card/60 px-3 py-2.5"
    >
      <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-muted text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
        Ad
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
          Publicidad
        </p>
        <p className="truncate text-sm font-semibold text-foreground">
          Anuncio nativo
        </p>
        <p className="truncate text-[11px] text-muted-foreground">
          Espacio reservado (IDs de prueba de Google)
        </p>
      </div>
    </li>
  );
}
