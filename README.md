# InfoFeed Pro

Crea una aplicación web móvil (PWA optimizada para smartphone) llamada "InfoFiltro" que funcione como un agregador de noticias personalizado, completo y limpio. La aplicación debe tener un diseño moderno, minimalista, con soporte para modo oscuro y adaptada para abrirse como acceso directo en la pantalla de inicio del móvil.

La estructura y características de la aplicación deben ser las siguientes:

1. Cabecera y Widget de Clima:

   - En la parte superior de la pantalla, incluye el título de la app junto a un widget meteorológico que muestre el icono del tiempo actual, la temperatura en grados y la localidad del usuario (detectada por la geolocalización del navegador).

2. Buscador Instantáneo:

   - Una barra de búsqueda integrada en la parte superior que permita filtrar las noticias en tiempo real escribiendo cualquier término (por ejemplo, "incendios Madrid", "fútbol", o el nombre de un tema), mostrando al instante solo los resultados coincidentes.

3. Pantalla de Configuración / Selección de Fuentes (Categorizada y Amplia):

   - Al entrar por primera vez (o al pulsar en "Configurar fuentes"), el usuario se encuentra con un listado organizado por categorías con casillas (checkboxes) para marcar qué fuentes quiere seguir para siempre (guardando la selección en el localStorage del navegador).

   - Categorías y medios a incluir:

     * Agencias de Noticias: Reuters, EFE, Europa Press.

     * Prensa Nacional (España): El País, El Mundo, ABC, La Razón, elDiario.es, Público, InfoLibre, La Vanguardia, El Correo.

     * Prensa Deportiva: Diario AS, Marca, Mundo Deportivo, Sport.

     * Internacional y Global (incluyendo referencias de América Latina): The New York Times (Español), BBC News, El Salto (Internacional), Descifrando la Guerra, Ovación (Uruguay - Fútbol y deportes).

4. Interfaz Principal (El Feed de Noticias):

   - Un selector rápido para filtrar entre "Todo" o las categorías/medios específicos seleccionados por el usuario.

   - Un listado de tarjetas de noticias minimalistas. Cada tarjeta debe mostrar claramente:

     * La fuente de origen (con una etiqueta identificativa).

     * El titular de la noticia.

     * Un resumen claro y conciso de dos líneas.

     * El tiempo transcurrido (ej. "Hace 30 min").

     * Un botón o enlace directo para leer la noticia completa en la web original.

5. Datos de prueba (Mock Data):

   - Genera datos de ejemplo muy realistas, variados y en español para cada una de estas nuevas fuentes (actualidad, política, deportes, internacional) para que la aplicación luzca completamente funcional y fluida desde el primer segundo.

Diseña una interfaz limpia, sin anuncios falsos ni elementos recargados, enfocada 100% en una lectura rápida y cómoda desde el móvil.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://infofiltro.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/c42405ff-9a4e-4c0d-a59e-b50628a1e612).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
