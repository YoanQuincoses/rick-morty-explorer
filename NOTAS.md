# Notas del Proyecto: Rick and Morty Explorer

## 1. API: Rick and Morty
- **URL Base**: https://rickandmortyapi.com/api
- **Recurso principal**: `/character`
- **Autenticacion**: No requiere
- **Limite de tasa**: 10 000 peticiones/dia por IP. Codigo 429 si se excede.
- **Paginacion**: 20 items por paginas. Objeto info{count: , pages: , next: , prev: }.

### Endpoint que usare:
- **Listado**: `GET /character?page={page}` (si no se especifica pagina, se usa la 1).
- **Busqueda**: `GET /character/?name={query}` (la API busca coincidencias parciales).
- **Detalle**: `GET /character/{id}` (devuelve el objeto del personaje directamente).

### Forma de los datos (campos que usaremos en la UI):
- **Para la tarjeta(listado)**: `id`, `name`, `status`, `image`.
- **Para el detalle**: `name`, `status`, `species`, `type`, `gender`, `origin.name`, `location.name`, `image`.

### Casos de error:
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

--------------------------------------------------------------------------------
-------------------------------------DIA DOS------------------------------------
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