import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "Sobre InfoFiltro — Qué es la app" },
      {
        name: "description",
        content:
          "InfoFiltro reúne titulares de periódicos y podcasts informativos en una sola app limpia, sin cuentas ni ruido.",
      },
      { property: "og:title", content: "Sobre InfoFiltro — Qué es la app" },
      {
        property: "og:description",
        content:
          "InfoFiltro reúne titulares de periódicos y podcasts informativos en una sola app limpia, sin cuentas ni ruido.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-2xl px-4 pb-20 pt-8">
        <Link to="/" className="text-xs font-semibold text-accent-brand">
          ← Volver a InfoFiltro
        </Link>
        <h1 className="mt-4 text-2xl font-black tracking-tight">Sobre InfoFiltro</h1>

        <div className="mt-4 space-y-4 text-sm leading-relaxed text-muted-foreground">
          <p>
            <span className="font-semibold text-foreground">InfoFiltro</span> es una aplicación
            gratuita que reúne en un solo lugar los titulares de los periódicos, agencias y
            medios de verificación que tú elijas, junto con los principales podcasts
            informativos en español.
          </p>
          <p>
            No producimos contenido propio ni reescribimos titulares: mostramos la información
            tal y como la publican los medios en sus canales oficiales y, al pulsar en una
            noticia, se abre la web original del medio.
          </p>
          <p>
            Tú decides qué leer: puedes activar y desactivar fuentes por categorías, añadir tus
            propios canales, buscar entre las noticias y los episodios, ajustar el modo claro u
            oscuro y el tamaño del texto. Todas tus preferencias se guardan en tu dispositivo,
            sin cuentas ni registros.
          </p>
          <p>
            InfoFiltro funciona como aplicación instalable en el móvil y conserva una copia de
            los últimos contenidos para poder consultarlos aunque te quedes sin conexión.
          </p>
        </div>

        <div className="mt-8 flex flex-wrap gap-2">
          <Link
            to="/privacy"
            className="rounded-2xl border border-border bg-card px-4 py-2 text-xs font-semibold"
          >
            Política de privacidad
          </Link>
          <Link
            to="/contacto"
            className="rounded-2xl border border-border bg-card px-4 py-2 text-xs font-semibold"
          >
            Contacto
          </Link>
        </div>
      </div>
    </div>
  );
}
