# Empaquetar InfoFiltro con Capacitor (Android / iOS)

La app nativa **no** genera un build estático: envuelve el sitio publicado
`https://infofiltro.lovable.app`. Así se conservan la ingesta de noticias y
podcasts, el proxy de audio, el lector de artículos y la traducción, que
necesitan servidor y no pueden ejecutarse dentro de un WebView aislado.

## Pasos (en tu ordenador, con el repo exportado a GitHub)

```bash
npm install                       # o bun install
npm i -D @capacitor/cli
npm i @capacitor/core @capacitor/android @capacitor/ios

npx cap add android
npx cap add ios                   # solo en macOS con Xcode

npx cap sync
npx cap open android              # abre Android Studio
npx cap open ios                  # abre Xcode
```

`capacitor.config.ts` ya está configurado:

- `appId`: `app.lovable.infofiltro` (cámbialo si usas otro identificador en Play Console / App Store).
- `server.url`: el sitio publicado. Cada vez que pulses **Publish** en Lovable, la app nativa se actualiza sola, sin reenviar binarios a las tiendas.
- `webDir`: `capacitor-www`, una pantalla mínima de respaldo si el móvil arranca sin conexión.

## Antes de publicar en las tiendas

1. Publica la web en Lovable para que `server.url` sirva la versión actual.
2. Sustituye los iconos y splash nativos (`android/app/src/main/res`, `ios/App/App/Assets.xcassets`).
3. Sustituye los IDs de prueba de AdMob por los reales antes de la revisión.
4. En iOS, las tiendas rechazan apps que sean solo un enlace al web; ayuda destacar clima geolocalizado, favoritos, reproductor de audio persistente y modo oscuro.

## Desarrollo apuntando al preview

Cambia temporalmente `server.url` a la URL de preview y ejecuta `npx cap sync`.
