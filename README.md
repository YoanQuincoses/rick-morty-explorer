Rick & Morty Explorer

Aplicación web que consume la API pública de Rick and Morty para explorar personajes, buscar por nombre, ver detalles y guardar favoritos. Construida con JavaScript vanilla, sin frameworks.

🔗 Demo en vivo: https://TU-APP.netlify.app

![Home desktop](./docs/screenshots/home-desktop.png)

---

Tabla de contenidos
Contexto
Features
Stack
Arquitectura
Decisiones técnicas
Cómo ejecutar
Tests
Capturas
Limitaciones conocidas
Qué haría con más tiempo
Qué aprendí
Licencia

---

Contexto
Este proyecto forma parte de mi roadmap personal de estudio para consolidar JavaScript a nivel avanzado. El objetivo no era construir "otro clon de una API" — era aplicar de forma integrada los conceptos que dominan los Senior: asincronía robusta, gestión de estado sin dependencias, routing con History API, persistencia, accesibilidad, testing y deployment en producción.
Deliberadamente sin frameworks: cada pieza de infraestructura (router, store, servicios) está implementada desde cero para demostrar dominio del lenguaje y de las decisiones arquitectónicas que un framework abstrae.

---

Features
Funcionalidades de usuario
📋 Listado paginado de personajes (20 por página) con carga incremental
🔍 Búsqueda por nombre con debounce visual (via ?q= en la URL)
🎭 Vista de detalle por personaje con ruta real (/character/:id)
⭐ Favoritos persistidos en localStorage, sincronizados entre vistas
📱 Diseño responsive (mobile-first) para móvil, tablet y escritorio
♿ Accesibilidad básica: navegación por teclado, skip link, aria-live, foco gestionado, contraste WCAG AA
Cualidades técnicas
⚡ SPA sin frameworks — router con History API y event delegation
🔄 Cancelación de peticiones con AbortController + AbortSignal.timeout (sin race conditions)
🗃️ Estado global con pub/sub (patrón Observer implementado desde cero)
💾 Persistencia segura con try/catch defensivo y namespace
🧪 76 tests unitarios con Vitest (cobertura ≥ 93% en lógica)
🚀 Deploy en Netlify con SPA fallback configurado
🛡️ Renderizado seguro — createElement + textContent (sin innerHTML con datos de API)

---

Stack
Sin dependencias de runtime. Las únicas dependencias son de desarrollo (vite, vitest, jsdom, @vitest/coverage-v8).


---

Arquitectura
src/
├── components/       # Piezas de UI reutilizables (CharacterCard)
├── router/           # History API router con params y cleanup
├── services/         # api.js (fetch), storage.js (localStorage)
├── store/            # Estado global pub/sub (factory + singleton)
├── styles/           # main.css (design tokens + layout)
├── utils/            # a11y.js (announce), helpers
├── views/            # home, detail, favorites, notFound
└── main.js           # Wiring: crea router con las 3 rutas
Flujo de datos:
graph LR
    A[Vista] -->|acción| B[Store]
    B -->|setState| C[Suscriptores]
    C -->|re-render| A
    A -->|fetch| D[services/api]
    D -->|datos| B
    A -->|persist| E[services/storage]
Ciclo de vida de una vista:
El router resuelve la ruta y llama handler(container, { params, query })
El handler se suscribe al store y devuelve unsubscribe como cleanup
El handler carga datos con services/api (con AbortController)
Al recibir datos, actualiza el store → store notifica → la vista se re-renderiza
Al navegar fuera, el router llama al cleanup → desuscribe + aborta fetch en vuelo

---

Decisiones técnicas
Router propio (History API) en vez de una librería
Alternativa: React Router, Vue Router, Page.js.
Por qué: para este alcance, la History API (pushState, popstate) cubre el 100% de los casos. Una librería añade dependencia y abstracción para 100 líneas de código. Además, implementarlo a mano me obligó a entender la diferencia entre pushState (no dispara popstate) y navegación con back/forward (sí lo dispara), y a gestionar el cleanup de vistas, que es donde están los bugs reales.
Store pub/sub propio en vez de Redux/Zustand
Alternativa: Redux, Zustand, MobX.
Por qué: el store del proyecto cabe en ~30 líneas y expone tres funciones (getState, setState, subscribe). Un Set de suscriptores y un objeto de estado plano cubren el caso. Añadir Redux sería pagar 15KB de bundle y un modelo mental complejo por un problema que no tengo (middlewares, time-travel, devtools con decenas de acciones).
Favoritos guardan objetos completos, no solo IDs
Alternativa: guardar [1, 42, 87] y hacer fetch al entrar a /favorites.
Por qué: /favorites es instantánea y funciona offline. Guardar solo los 5 campos necesarios (id, name, image, status, species) ocupa ~200 bytes por favorito. Con 5MB de cuota de localStorage, caben ~25.000 favoritos antes de preocuparse. Si en algún momento se requiere información completa del personaje en favoritos, se haría fetch por ID en background con cache.
AbortController en cada vista que fetchea
Alternativa: dejar que las peticiones resuelvan y filtrar respuestas tardías con un ID de secuencia.
Por qué: cancelar libera recursos de red y del servidor. Si el usuario escribe "r", "ri", "ric", "rick" en 500ms, se lanzan 4 peticiones. Sin cancelar, las 4 consumen ancho de banda y 4 slots del servidor. Con cancelar, solo la última llega a completarse. La complejidad es una línea extra (abortController.abort()).
createElement + textContent en vez de innerHTML
Alternativa: template strings con innerHTML +=.
Por qué: cualquier dato de la API se renderiza con textContent → imposible XSS desde datos externos. El coste en legibilidad es moderado (más líneas que un template string), pero la ganancia en seguridad es total. Como bonus, innerHTML += en bucles destruye listeners y es mucho más lento que createElement + appendChild en un DocumentFragment.
localStorage con try/catch defensivo
Alternativa: usar localStorage directo.
Por qué: localStorage puede lanzar SecurityError (modo incógnito estricto, iframes sandbox) y QuotaExceededError (5MB llenos). Sin try/catch, la app se rompe. Con try/catch, devuelve fallback (e.g., [] para favoritos) y la app sigue funcionando en modo degradado. La lógica está en services/storage.js, no dispersa en las vistas.
role="list" + <a href data-link> + botón hermano
Alternativa: <article onclick> + listener + tabindex="0".
Por qué: un <a href> real es focusable, activable con Enter, anunciado por lectores de pantalla como "enlace", permite abrir en nueva pestaña, y el router lo intercepta para navegación SPA sin recargar. Un <article onclick> reimplementa todo eso mal. El botón de favorito no va dentro del enlace (HTML inválido, mal anunciado) sino como hermano con position: absolute sobre la esquina.
Vitest con vi.hoisted para el store singleton
Alternativa: mocks de storage.js con vi.fn() dentro del factory + vi.resetModules().
Por qué: al resetear módulos entre tests, los vi.fn() creados dentro del factory se recrean. vi.hoisted crea referencias antes del hoisting de vi.mock → los spies sobreviven al reset. Es el único modo de testear la hidratación de store/index.js desde localStorage de forma aislada.

---

Cómo ejecutar
Requisitos
Node.js 18+ (recomendado 20 LTS)
npm 9+
Desarrollo
git clone https://github.com/YoanQuincoses/rick-morty-explorer.git
cd rick-morty-explorer
npm install
npm run dev
Abre http://localhost:5173.
Tests
npm run test          # modo watch
npx vitest run        # una pasada
npx vitest run --coverage   # con reporte HTML en coverage/index.html
Build de producción
npm run build
npm run preview       # sirve dist/ localmente
Deploy
El deploy es en Netlify Drop (arrastrar `dist/` o conectado al repo de Github). El archivo `netlify.toml` en la raiz condigura el redirect `/* ->   /index.html` con estado `200` configura el SPA fallback para que rutas profundas funcionen en producción.

---

Tests
Suite: 76 tests en 7 archivos.
Cobertura: 97.64% en lógica (store, services, router, utils, components). Las vistas (views/) no se testean con unit tests — su lógica es mayoritariamente DOM y se verifica manualmente.
Estrategia: Testing Trophy — muchos unit tests para lógica pura, cero E2E. El retorno de E2E vs coste de mantenimiento no se justifica para un proyecto de este alcance (ver "Limitaciones conocidas").

---

Capturas

Home (desktop):
![Home desktop](./docs/screenshots/home-desktop.png)
Home (mobile):
![Home mobile](./docs/screenshots/home-mobile.png)
Detalle:
![Detail](./docs/screenshots/detail-desktop.png)
Favoritos:
![Favorites](./docs/screenshots/favorites-desktop.png)
Estado vacio:
![Empty state](./docs/screenshots/empty-state.png)
Error carga:
![Error state](./docs/screenshots/error-state.png)
Skeleton Load:
![Skeleton](./docs/screenshots/skeleton.png)

---

Limitaciones conocidas
Paginación en memoria. Recargar la página vuelve a la página 1 del listado. La paginación no está en la URL (/?page=2). Aceptable para el MVP; documentado como mejora.
Sin scroll infinito. El botón "Cargar más" es manual. IntersectionObserver está fuera de alcance.
Sin tests E2E. Playwright no está configurado. Los flujos end-to-end se verifican manualmente en deploy (checklist documentado en NOTAS.md).
Sin tests de integración para vistas. Los unit tests cubren lógica pura y el componente CharacterCard, pero no views/home.js, views/detail.js ni views/favorites.js en interacción real con el router/store/api.
Estilos en un solo archivo. Todo el CSS está en src/styles/main.css (~400 líneas). Un proyecto más grande necesitaría dividir por componente (CharacterCard.module.css o similar).
Búsqueda por nombre únicamente. La API permite filtrar por estado, especie y género; no están expuestos en la UI.
Sin i18n. Todo en español (el README está en inglés por motivos de portfolio). Si el proyecto se internacionalizara, habría que extraer strings.
Sin licencia de contenido. Los datos de personajes son de la API pública de rickandmortyapi.com, que no es afiliada a Adult Swim. Uso educativo.
localStorage por origen. Los favoritos no se sincronizan entre dispositivos ni navegadores distintos. Requeriría backend con auth.

---

Qué haría con más tiempo
Priorizado:
Paginación en URL (?page=2) para deep linking, back/forward y refresh que conserven la página.
Scroll infinito con IntersectionObserver (reemplaza el botón "Cargar más").
Tests E2E con Playwright: 3 flujos críticos (buscar, marcar favorito, navegar a detalle y volver).
Tests de integración para views/ con Testing Library + MSW (mock del fetch).
Filtros avanzados (status, species) con combinación de query params.
Cache de páginas ya cargadas en memoria para no refetch al volver atrás.
Tema oscuro con prefers-color-scheme y toggle persistente.
Tipar con TypeScript (migración incremental — el proyecto es el candidato perfecto para practicar lo aprendido en Fase 2).
CI con GitHub Actions (lint + typecheck + test + build en PR).
Migrar a TanStack Query (en Fase 2) para comparar la experiencia con el fetching manual que implementé aquí.

---

Qué aprendí

Escribir un router a mano me enseñó que history.pushState no dispara popstate — y esa asimetría es la fuente del 90% de los bugs de routing en SPAs. Gestionar el cleanup de vistas (desuscribirse del store, abortar fetch en vuelo) me hizo ver por qué los frameworks modernos insisten en él: sin él, hay memory leaks y race conditions difíciles de debuggear.

Implementar el patrón pub/sub desde cero con Set + closures me dio el modelo mental para entender Redux, Zustand y Context API sin leer sus docs "por encima". Y escribir los tests con vi.hoisted + vi.resetModules (por el singleton del store) fue la primera vez que entendí de verdad el hoisting de vi.mock y los riesgos de estado compartido en tests.

Lo que más me sorprendió: lo que separa a un MVP "funciona en mi máquina" de una app en producción no es código nuevo — es manejo de errores (404 de la API como estado vacío, AbortError como cancelación intencional), accesibilidad (los <a> reales no estaban, eran <article onclick>), y SPA fallback (un archivo _redirects que sin él habría roto el deploy en silencio).

---

MIT License

Copyright (c) 2026 Yoan Quincoses Ramos

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

---

Créditos

Datos: Rick and Morty API (API pública, no afiliada a Adult Swim)
Inspiración de patrones: You Don't Know JS Yet, JavaScript.info
