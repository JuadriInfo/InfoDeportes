import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Política de privacidad — InfoFiltro" },
      {
        name: "description",
        content:
          "Cómo trata InfoFiltro tus datos: app de noticias y podcasts sin cuentas de usuario ni seguimiento personal.",
      },
      { property: "og:title", content: "Política de privacidad — InfoFiltro" },
      {
        property: "og:description",
        content:
          "Cómo trata InfoFiltro tus datos: app de noticias y podcasts sin cuentas de usuario ni seguimiento personal.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PrivacyPage,
});

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="text-base font-bold">{title}</h2>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-muted-foreground">
        {children}
      </div>
    </section>
  );
}

function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-2xl px-4 pb-20 pt-8">
        <Link to="/" className="text-xs font-semibold text-accent-brand">
          ← Volver a InfoFiltro
        </Link>
        <h1 className="mt-4 text-2xl font-black tracking-tight">Política de privacidad</h1>
        <p className="mt-2 text-xs uppercase tracking-wide text-muted-foreground">
          Última actualización: agosto de 2026
        </p>

        <Section title="Qué es InfoFiltro">
          <p>
            InfoFiltro es una aplicación gratuita que reúne titulares de periódicos y episodios
            de podcasts informativos publicados por los propios medios en sus canales RSS. No
            producimos contenido propio: al abrir una noticia, se accede a la web original del
            medio.
          </p>
        </Section>

        <Section title="No necesitas cuenta">
          <p>
            Para usar la app no hace falta registrarse ni facilitar nombre, correo o teléfono.
            No creamos perfiles publicitarios ni vendemos información a terceros.
          </p>
        </Section>

        <Section title="Qué se guarda en tu dispositivo">
          <p>
            Tus preferencias (medios y podcasts elegidos, tema claro u oscuro, tamaño de letra,
            última sección visitada y una copia local de las últimas noticias para el modo sin
            conexión) se guardan únicamente en el almacenamiento local de tu móvil. Puedes
            borrarlas en cualquier momento eliminando los datos de la app o del navegador.
          </p>
        </Section>

        <Section title="Fuentes añadidas por ti">
          <p>
            Cuando añades manualmente un periódico o un podcast, guardamos de forma anónima
            únicamente la dirección del feed y su nombre, junto con el número de veces que otras
            personas han añadido esa misma dirección. Sirve para detectar qué medios son más
            demandados y poder incorporarlos oficialmente a la app. No se asocia a ninguna
            persona, dispositivo, cuenta ni dirección IP.
          </p>
        </Section>

        <Section title="Dónde se alojan los datos">
          <p>
            La app utiliza Supabase como base de datos y servicio de alojamiento para almacenar
            los titulares descargados de los medios y el listado anónimo de fuentes añadidas.
            La conexión es siempre cifrada (HTTPS) y el acceso administrativo está restringido y
            protegido con contraseña.
          </p>
        </Section>

        <Section title="Ubicación y clima">
          <p>
            Si concedes permiso, usamos tu ubicación aproximada solo en el momento de consultar
            el tiempo para mostrar la temperatura de tu localidad. Esa ubicación no se envía a
            nuestros servidores ni se almacena de forma permanente: se consulta directamente a un
            servicio meteorológico público y se guarda como último valor conocido en tu propio
            dispositivo. Puedes denegar el permiso y la app seguirá funcionando.
          </p>
        </Section>

        <Section title="Enlaces a terceros">
          <p>
            Al pulsar en una noticia o reproducir un podcast, el contenido procede de los
            servidores del medio correspondiente, que aplica sus propias políticas de privacidad
            y cookies. InfoFiltro no controla esos tratamientos.
          </p>
        </Section>

        <Section title="Publicidad">
          <p>
            La app puede mostrar publicidad proporcionada por Google AdMob y otros servicios
            publicitarios de terceros. Estos servicios pueden utilizar identificadores anónimos
            del dispositivo para mostrar anuncios relevantes. No se asocia ningún anuncio a datos
            personales identificables. Puedes consultar la política de privacidad de Google en{" "}
            <a
              className="text-accent-brand underline"
              href="https://policies.google.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
            >
              policies.google.com/privacy
            </a>
            .
          </p>
        </Section>

        <Section title="Menores">
          <p>
            InfoFiltro es una app informativa de carácter general y no está dirigida
            específicamente a menores de 13 años.
          </p>
        </Section>

        <Section title="Cumplimiento del RGPD">
          <p>
            InfoFiltro cumple con el Reglamento General de Protección de Datos de la Unión
            Europea (RGPD / GDPR). Dado que no recopilamos datos personales identificables, no
            existe base de tratamiento que declarar más allá de las preferencias locales
            guardadas en tu propio dispositivo, que permanecen bajo tu control en todo momento.
          </p>
        </Section>

        <Section title="Jurisdicción">
          <p>
            Esta aplicación es desarrollada por un particular con residencia en España y se rige
            por la legislación española y europea en materia de protección de datos.
          </p>
        </Section>

        <Section title="Tus derechos y contacto">
          <p>
            Como no tratamos datos personales identificables, no existe un perfil que consultar o
            eliminar. Aun así, si quieres solicitar la retirada de una fuente añadida o hacer
            cualquier consulta sobre privacidad, puedes escribir a{" "}
            <a className="text-accent-brand underline" href="mailto:appinfofiltro@gmail.com">
              appinfofiltro@gmail.com
            </a>
            .
          </p>
        </Section>

        <Section title="Cambios en esta política">
          <p>
            Si cambiamos la forma de tratar la información, actualizaremos esta página y la fecha
            que aparece arriba.
          </p>
        </Section>
      </div>
    </div>
  );
}
