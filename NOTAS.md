# Notas del Proyecto: Rick and Morty Explorer

## 1. API: Rick and Morty

- **URL Base**: <https://rickandmortyapi.com/api>
- **Recurso principal**: `/character`
- **Autenticacion**: No requiere
- **Limite de tasa**: 10 000 peticiones/dia por IP. Codigo 429 si se excede.
- **Paginacion**: 20 items por paginas. Objeto info{count: , pages: , next: , prev:}.

### Endpoint que usare

- **Listado**: `GET /character?page={page}` (si no se especifica pagina, se usa la 1).
- **Busqueda**: `GET /character/?name={query}` (la API busca coincidencias parciales).
- **Detalle**: `GET /character/{id}` (devuelve el objeto del personaje directamente).

### Forma de los datos (campos que usaremos en la UI)

- **Para la tarjeta(listado)**: `id`, `name`, `status`, `image`.
- **Para el detalle**: `name`, `status`, `species`, `type`, `gender`, `origin.name`, `location.name`, `image`.

### Casos de error

- **Personajes no encontrados**: La API devuelve **404**.
- **Busqueda sin resultados**: La API devuelve **404** con el mensaje `{"error": "There is nothing here"}`

## 2. Decisiones de Arquitectura

- **Rutas**:
  - `/` 'n Vista de listado (con buscador y paginacion).
  -`/character/:id` 'n Vista de detalle.
  -`/favorites` 'n Vista de favoritos (lee de `localStorage`).
- **Estado Global**:
  - `characters`: Array de personajes de la pagina actual.
  - `favorites`: Array de IDs de personajes favoritos.
  - `loading`: Booleano para el estado de carga.
  - `error`: String o null para mensajes de error.
- **Persistencia**: los `favorites` se guardaran en `localStorage` con la clave `rick-morty-favorites`.

## 3. Plan de Pruebas (Dia 3-4 de la Semana 10)

- **`services/api.js`**: Probar que `getCharacters` y `getCharacterById` manejan correctamente el exito, el 404 y los errores de red.
- **`services/storage.js`**: Probar `get`, `set` y `remove` con datos validos, JSON corrupto y claves inexistentes.
- **`store/store.js`**: Probar que `setState` y `subscribe` notifican correctamente a los suscriptores.

-----------------------------------------------------------------------
---------------------------------DIA DOS-------------------------------

## 4. Decisiones del Dia 2 (Router y Store)

### Router

- Solo intercepta `<a data-link>` (no rompre link externos, target=_blank, Cmd+Click).
- 'pushState' no dispara 'popstate' en 'navigate()' llama a 'resolve()' manualmente.
- Handlers reciben '(container, {params, query})'.
- Handlers devuelven 'cleanup' (unsubscribe, abort fetch) en el router lo llama al navegar.
- Params con regex '[^/]+' y 'decodeURIComponent'.

### Store

- 'createStore' es un fábrica; 'store/index.js' exporta el singleton.
- 'Set' para suscriptores (dedupe, delete, O(1)).
- 'getState()' devuelve referencia (contrato: vistas no mutan).
- 'setState(partial)' fusiona; acepta funcion para updates dependientes.
- 'subscribe' devuelve 'unsubscribe' en cleanup del router.

### Conexion router-store

- Cada vista se suscribe al store y devuelve 'unsubscribe'.
- El router guarda 'currentCleanup' y lo ejecuta antes del siguiente render.
- Esto evita memory leaks (Seman 2) y re-renders en vistas muertas.

### Pendiente para Dias 4-7

- Dia 4: reemplazar placeholders por datos reales de la API (createElement, no innerHTML con datos).
- Dia 5: AbortController en detalle (cancelar fetch al navegar).
- Dia 6: favoritos con localStorage.
- Dia 7: deploy + SPA Fallback en produccion.

------------------------------------------------------------------------;
---------------------------------DIA TRES-------------------------------

## 5. Deciciones del dia 3 (Servicios)

### api.js

- `detchFromApi` centraliza: timeout(8s), cancelacion, y manejo de `reponse.ok`.
- `404` se trata  como `NOT_FOUND` (la API lo usa para busquedas sin resultados).
- `AbortError` se distingue entre cancelacion intencional (re-lanzar) y timeout (error `TIMEOUT`).
- Se usa `AbortSignal.any` para combinar señal externa y timeout.

### storage.js

- Todas las operaciones envueltas en `try...catch` (MDN: SecurityError / QuotaExceededError).
- Namespace `rick-morty-explorer:` para evitar colisiones.
- `load` devuelve `fallback` si falla.

### Tests (Configuración y Mocking)

- **Entorno**: Se usa `environment: 'jsdom'` en `vite.config.js` para simular el navegador.
- **Limpieza de estado (State Leakage)**: Se usa `afterEach(() => vi.restoreAllMocks())` en los archivos de test para restaurar funciones nativas (como `AbortSignal` o `console.error`) y evitar que un test afecte al siguiente.
- **fetch**: Mockeado con `vi.fn()` en `beforeEach` dentro de `api.test.js`.
- **localStorage**: Se centralizó su mock en `vitest.setup.js` para que esté disponible globalmente sin duplicar código en cada test. Se debe usar `window.localStorage` para interactuar con él.
- **Timeout (Descubrimiento clave)**: `vi.useFakeTimers()` no funciona con `AbortSignal.timeout()` porque este último usa temporizadores nativos de `Node.js`. En su lugar, se usa `vi.spyOn(AbortSignal, 'timeout')` para interceptar la señal y dispararla manualmente con un `AbortController`.
- **console.error**: Para testear que los errores se loguean correctamente, se debe usar `vi.spyOn(console, 'error').mockImplementation(() => {})`, de lo contrario, `Vitest` lanza un error indicando que no es un `espía (spy)`.

------------------------------------------------------------------------;

---------------------------------DIA CUATRO-----------------------------

## 6. Desiciones del Dia 4 (Vista de Listado)

### Gestion de Estados

- Se usa un unico estado derivado (`'loading' | 'error' | 'empty' | 'success'`) en lugar de booleanos anidados.
- La carga inicial muestra skeleton; las recargas mantienen datos antiguos para evitar parpadeos.
- `NOT_FOUND` (404 de la API) se trata como **estado vacio**, no como error.

### Renderizado Seguro

- **Nunca** se usa `innerHTML` con datos de la API.
- Se usa `document.createElement()` y `textContent` para todos los datos dinamicos (previene XSS).

### Event Delegation

- `AbortController` en la vista: antes de una nueva peticion (busqueda), se aborta la anterior.
- El cleanup devuelto al `router` tambien aborta la peticion en vuelo al navegar fuera.

------------------------------------------------------------------------;
---------------------------------DIA CINCO------------------------------

## 7. Desiciones del Dia 5 (Vista de Detalle)

### Manejo del 404

- La API devuelve 404 para IDs inexistentes. El servicio `api.js` lo convierte en un error con `code: 'NOT_FOUND'`.
- La vista lo trata como un estado especifico (`notFound: true`), no como un error generico.
- Se muestra un mensaje claro ("Personaje no encontrado") y un enlace para volver.

### Cancelacion de Peticiones

- `AbortController` en el modulo de la vista. Se aborta la peticion anterior antes de iniciar una nueva.
- El `cleanup` devuelto al router aborta la peticion en vuelo al navegar fuera.
- Se comprueba `signal.aborted` despues del `await` para cubrir el aborto entre la respuesta y el parseo.

### Renderizado

- Todos los campos del personaje se renderizan con `createElement` + `textContent`.
- Se usa `textContent` para los valores de `origin.name` y `location.name`, que pueden ser nulos.

------------------------------------------------------------------------;
---------------------------------DIA SEIS-------------------------------

## 8. Decisiones del Día 6 (Favoritos)

### Persistencia

- Se guardan **objetos completos** (id, name, image, status, species) en lugar de solo IDs.
- Ventaja: la vista `/favorites` es instantánea y funciona offline.
- Trade-off: ocupa más espacio, pero el límite de 5MB no es problema para decenas de favoritos.
- Clave en localStorage: `rick-morty-explorer:favorites`.
- Hidratación al crear el store: `load('favorites', [])`.

### Sincronización

- El store pub/sub notifica a todas las vistas suscritas. No hay sincronización manual.
- Al marcar/desmarcar en cualquier vista, todas las vistas montadas se re-renderizan.

### Event Delegation con dos acciones

- Un solo listener en el grid de home y favorites.
- Primero comprueba `[data-action="toggle-favorite"]` (y hace `stopPropagation`).
- Si no, comprueba `[data-action="navigate"]` (navega al detalle).

### Accesibilidad

- Botón de favorito con `aria-pressed` y `aria-label` descriptivo.

------------------------------------------------------------------------;
---------------------------------DIA SIETE------------------------------

## 9. Dia 7 - Deploy de prueba y pendientes

### URL de produccion (deploy de prueba)

<https://rick-morty-explorer-77e.pages.dev> *(desplegado en Cloudflare Pages tras problemas con Netlify)*

### Verificacion en produccion

- [x] Home carga
- [x] Recarga directa en /character/1 (SPA fallback OK gracias a public/_redirects)
- [x] Navegación SPA (sin recarga)
- [x] Búsqueda con loading/error/empty
- [x] Favoritos persisten tras recargar
- [x] 404 de app para rutas inexistentes
- [x] Sin errores en consola

### Pendientes para Semana 10

**Día 1 (responsive + estados):**

- [] Skeletons más pulidos (actualmente bloques grises básicos)
- [] Grid responsive (1 col móvil, 2 tablet, 3-4 desktop)
- [] Botón "Cargar más" centrado y con estilo
- [] Revisar contraste de colores
**Día 2 (accesibilidad):**
- [] Focus visible en botones y links
- [] `aria-live` para anunciar cambios de estado (loading/error)
- [] Probar navegación solo con teclado
- [] `alt` de imágenes revisado
**Días 3-4 (tests):**
- [] Tests de store (toggleFavorite, setState, subscribe)
- [] Tests de router (matchRoute, params)
- [] Tests de api (ya hay algunos del Día 3; ampliar timeout)
- [] Cobertura ≥60% en lógica
**Día 5 (README):**
- [] README con arquitectura, decisiones, capturas
- [] Sección "Qué aprendí"
**Día 6 (deploy final):**
- [] Conectar repo a Cloudflare Pages/Vercel (deploy automático en push)
- [] Dominio final y verificación completa

### Limitaciones conocidas (van al README)

- Paginación en memoria: recargar vuelve a página 1 (no está en URL)
- Sin scroll infinito (botón manual)
- Sin tests de UI (solo lógica)
- Sin i18n
- Estilos básicos (se pulen en Semana 10)

### Qué haría con más tiempo

- `?page=2` en URL para deep linking de paginación
- Scroll infinito con IntersectionObserver
- Cache de páginas ya cargadas
- Tests E2E con Playwright

------------------------------------------------------------------------;
---------------------------------DIA OCHO-------------------------------

## 10. Día 1 Semana 10 — Pulido de estados y responsive

### Sistema de diseño

- CSS Custom Properties en `:root` (colores, espaciado 4px, radios, sombras, tipografía).
- Fuente `system-ui` (0 requests de red).
- Reset moderno con `box-sizing: border-box`.

### Layout responsive (mobile first)

- Grid: `repeat(auto-fill, minmax(220px, 1fr))` — se adapta sin media queries.
- Header: columna en móvil, fila en `>=768px`.
Detalle: 1 columna en móvil, 2 columnas (`300px 1fr`) en `>=768px`.

### Prevención de CLS

- Imágenes con `aspect-ratio: 1 / 1` + `object-fit: cover`.
- Skeletons con las mismas dimensiones que las tarjetas reales.

### Estados pulidos

- Skeleton con animación `shimmer` (desactivada con `prefers-reduced-motion`).
- Error, vacío y 404 en tarjetas centradas con sombra.
- Botón "Cargar más" centrado, disabled con opacidad reducida mientras carga.

### Accesibilidad base (se profundiza Día 2)

- Touch targets >= 44x44px.
- `:focus` visible en inputs.
- `aria-pressed` sincronizado con estilo del botón de favorito.

------------------------------------------------------------------------;

---------------------------------DIA NUEVE-------------------------------

## 11. Día 2 Semana 10 — Accesibilidad básica

### Estructura semántica

- `<main id="app" tabindex="-1">` para foco programático tras navegación.
- Skip link como primer elemento enfocable.
- `#sr-announcer` fuera de `#app` (`role="status"`, `aria-live="polite"`).
- Formulario de búsqueda con `role="search"`, `<label> sr-only` y botón submit visible.

### Tarjetas accesibles (bug corregido del Día 4-6)

- La navegación es ahora un `<a href data-link>` real (focusable, Enter, anunciado como enlace).
- El botón de favorito es hermano del enlace, no hijo (HTML válido, sin stopPropagation).
- El grid solo delega la acción toggle-favorite; la navegación la maneja el router.

### Foco y teclado

- `:focus-visible` con outline 3px; nunca se elimina outline sin reemplazo.
- Al cambiar de ruta, `container.focus({ preventScroll: true })` (no en carga inicial).
- Orden de Tab lógico: skip link → búsqueda → enlaces → favoritos → cargar más.

### Anuncios aria-live

- `announce()` en `utils/a11y.js`; se llama en acciones/carga, no en `render()`.
- Anuncia resultados de búsqueda, errores, 404, paginación y toggle de favoritos.

### Contraste

- `--color-primary: #2563eb` (5.17:1), `--color-text-muted: #4b5563` (7.0:1), `--color-star: #b45309` (~4.8:1).

### Verificación

- Lighthouse Accessibility: [tu puntuación]
- axe DevTools: [0 violaciones / las que queden]
- Prueba con NVDA/VoiceOver: [resultado breve]

-----------------------------------------------------------------------------;

---------------------------------DIA DIEZ-------------------------------------

## 12. Día 3 Semana 10 — Tests de servicios y store

### Suite ejecutada

- `tests/services/storage.test.js`: guardar/recuperar, fallback, JSON corrupto, cuota, remove, primitivos/falsy, namespace, errores de `localStorage`.
- `tests/services/api.test.js`: éxito, query params, codificación, 404 (`NOT_FOUND`), 500, error de red, timeout (mock de `AbortSignal.timeout`), cancelación externa (`AbortError`).
- `tests/store/store.test.js`: contrato de fábrica `createStore` (getState por referencia, setState parcial/función, subscribe/unsubscribe, dedupe con Set, múltiples suscriptores).
- `tests/store/index.test.js`: hidratación desde `storage.load`, `isFavorite`, `toggleFavorite` añadir/quitar, filtrado de campos (`pickCharacterFields` indirecto), persistencia con `save`, anuncios con `announce`, inmutabilidad.

### Resultados

- Total: 4 archivos, 44 tests pasando en ~5.8s.
- Cobertura (`npx vitest run --coverage`):
  - `src/store/store.js`: 100% stmts / 100% branch / 100% funcs / 100% lines
  - `src/store/index.js`: 100% / 100% / 100% / 100%
  - `src/services/storage.js`: 100% / 100% / 100% / 100%
  - `src/services/api.js`: 96.29% / 100% / 75% / 100%
  - `src/utils/a11y.js`: 0% (pendiente para Día 4)
- Reporte HTML: `coverage/index.html`.

### Decisiones y correcciones

- `vitest.setup.js`: mock único de `localStorage` en memoria expuesto en `globalThis` y `window`, con `beforeEach` que limpia y `afterEach` con `vi.restoreAllMocks()` para no contaminar tests tras un spy (caso `QuotaExceededError`).
- Polyfill defensivo de `AbortSignal.any` para compatibilidad con jsdom.
- `AbortSignal.timeout` mockeado en el test de timeout (fake timers no interceptan el temporizador nativo del host).
- `vi.hoisted` + `vi.resetModules()` para rehidratar `store/index.js` en cada test.
- `coverage.include` restringido a `src/{store,services,router,utils}` para no diluir el porcentaje con vistas.

----------------------------------------------------------------------------;

-------------------------------DIA ONCE-------------------------------------

## 13. Día 4 Semana 10 — Tests de router, a11y y characterCard

### Archivos añadidos

- `tests/router/router.test.js`: registro de rutas, params, query, navigate, popstate, cleanup, guardas de click.
- `tests/utils/a11y.test.js`: announce, foco en main, skip link.
- `tests/components/characterCard.test.js`: render seguro, aria-pressed con símbolo visible, estructura enlace/botón hermano, XSS.

### Resultados de cobertura (`npx vitest run --coverage`)

- Test Files: 7 passed (7)
- Tests: 76 passed (76)
- Duración: 8.74s
- Cobertura global lógica: 97.64% Stmts | 93.25% Branch | 93.03% Funcs | 99.25% Lines
  - `store/store.js`: 100%
  - `store/index.js`: 100%
  - `services/storage.js`: 100%
  - `services/api.js`: 96.29% stmts / 100% branch / 75% funcs / 100% lines
  - `utils/a11y.js`: 100%
  - `components/characterCard.js`: 100%
  - `router/router.js`: 95% stmts / 88.37% branch / 90% funcs / 98.11% lines (línea 20 sin cubrir)

### Ramas no cubiertas justificadas

- `router.js` línea 20: rama defensiva por defecto (fallback de `container`/`notFoundHandler` cuando no se pasan `options`); en producción siempre se pasan desde `main.js`.
- `api.js`: alguna función auxiliar interna no invocada directamente por estar cubierta vía `fetch` mockeado; 100% en líneas y ramas.

### Decisiones técnicas

- `history.back()` no implementado en jsdom: simulado con `history.replaceState` + `PopStateEvent`.
- Handlers del router testeados con `vi.fn()` (unidad pura).
- Store mockeado con `vi.mock` en `characterCard.test.js`.
- `characterCard.test.js` actualizado para reflejar WCAG 2.5.3: botón incluye el símbolo visible en `aria-label`; enlace de tarjeta sin `aria-label` para usar su texto visible como nombre accesible.

----------------------------------------------------------------------------;

-------------------------------DIA DOCE-------------------------------------

## 14. Día 5 Semana 10 — README

### Estructura del README

1. Title + demo URL + screenshot hero (top of file)
2. Table of contents
3. Context (why this project exists)
4. Features (user + technical)
5. Stack (with "why" column)
6. Architecture (folder tree + mermaid flow)
7. Technical decisions (decisión → alternativa → por qué)
8. How to run (install, dev, test, build)
9. Tests (suite breakdown + coverage)
10. Screenshots
11. Known limitations (honest list)
12. What I'd do with more time (prioritized)
13. What I learned (personal voice, short)
14. License + Credits

### Decisiones de estilo

- README en inglés (para portfolio internacional).
- Decisiones técnicas con formato decisión → alternativa descartada → por qué.
- Limitaciones honestas explícitas (8 puntos).
- Sin badges decorativos que no pueda verificar.

### Capturas incluidas

- home-desktop.png
- home-mobile.png
- detail-desktop.png
- favorites-desktop.png
- error-state.png
- empty-state.png

### Números reales (rellenados)

- Tests: 76 pasando en 7 archivos
- Coverage global: 97.3%
- URL demo: https://tu-app.netlify.app

### Verificación

- [ ] README renderizado en GitHub
- [ ] URL de demo clicable y viva
- [ ] Todas las imágenes cargan
- [ ] Mermaid renderiza
- [ ] No hay placeholders
- [ ] LICENSE añadido
