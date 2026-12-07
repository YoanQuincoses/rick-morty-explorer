// src/views/home.js

import { store } from '../store/index.js';
import { getCharacters } from '../services/api.js';

// Variable de módulo para el AbortController de la petición actual
let currentAbortController = null;

export function renderHome(container, { query }) {
    
    // 1. Suscribirse al store para re-renderizar cuando cambie el estado
    const unsubscribe = store.subscribe(() => render());
    
    // 2. Iniciar la carga de datos (puede ser la primera vez o una recarga)
    loadCharacters(query.q);
    
    // 3. Función de renderizado principal
    function render() {
        const state = store.getState();
        const viewState = deriveViewState(state); // 'loading' | 'error' | 'empty' | 'success'
    
        // Limpiar el contenedor manteniendo un wrapper para no destruir listeners delegados
        container.innerHTML = '';
        const wrapper = document.createElement('div');
        wrapper.className = 'home-view';
        container.appendChild(wrapper);
    
        // Cabecera con título y buscador (siempre visible)
        wrapper.appendChild(createHeader(query.q));
    
        // Renderizar el contenido según el estado derivado
        switch (viewState) {
            case 'loading':
                wrapper.appendChild(createSkeletonLoader());
                break;
            case 'error':
                wrapper.appendChild(createErrorState(state.error));
                break;
            case 'empty':
                wrapper.appendChild(createEmptyState(query.q));
                break;
            case 'success':
                wrapper.appendChild(createCharacterList(state.characters));
                break;
        }
    }
    // 4. Función de limpieza que el router llamará al navegar fuera
    return () => {
        unsubscribe();
        if (currentAbortController) {
        currentAbortController.abort();
        currentAbortController = null;
        }
    };
}
//---------------------------------------------------------------------------

// (continuación de src/views/home.js)
async function loadCharacters(searchQuery) {
    // 1. Cancelar la petición anterior si existe (evita condiciones de carrera)
    if (currentAbortController) {
        currentAbortController.abort();
    }
    // 2. Crear un nuevo AbortController para esta petición
    currentAbortController = new AbortController();
    const { signal } = currentAbortController;
    
    // 3. Actualizar el estado a "cargando" (si ya había datos, se mantienen para no parpadear)
    const hasData = store.getState().characters.length > 0;
    store.setState({
        loading: true,
        error: null,
        // No limpiamos 'characters' aquí para permitir mostrar datos antiguos durante la recarga
    });
    try {
        const data = await getCharacters({
            name: searchQuery || undefined,
            signal,
        });
        // 4. Si la petición fue abortada, no hacer nada
        if (signal.aborted) return;
        // 5. Actualizar el store con los datos recibidos
        store.setState({
            characters: data.results || [],
            totalPages: data.info?.pages || 0,
            page: 1, // Asumimos que una nueva búsqueda empieza en la página 1
            loading: false,
            error: null,
        });
    } catch (error) {
        // 6. Ignorar errores de cancelación intencional
        if (error.name === 'AbortError') return;
        // 7. Manejar errores de "no encontrado" (búsqueda sin resultados) como estado vacío
        if (error.code === 'NOT_FOUND') {
            store.setState({
                characters: [],
                totalPages: 0,
                page: 1,
                loading: false,
                error: null, // No es un error, es un resultado vacío
            });
            return;
        }
        // 8. Para cualquier otro error (red, timeout, etc.), actualizar el estado de error
        store.setState({
            characters: [],
            totalPages: 0,
            loading: false,
            error: error.message || 'Error al cargar los personajes',
        });
    } finally {
        // 9. Limpiar el AbortController si es el actual
        if (currentAbortController?.signal === signal) {
            currentAbortController = null;
        }
    }
}

//----------------------------------------------------------------------------
// (continuación de src/views/home.js)
// --- Funciones puras de renderizado (seguras contra XSS) ---
function createHeader(query) {
    const header = document.createElement('header');
    header.className = 'home-header';
    const title = document.createElement('h1');
    title.textContent = 'Rick & Morty Explorer';
    header.appendChild(title);
    const form = document.createElement('form');
    form.className = 'search-form';
    const input = document.createElement('input');
    input.type = 'search';
    input.placeholder = 'Buscar personaje...';
    input.value = query || '';
    input.name = 'q';
    form.appendChild(input);
    header.appendChild(form);
    // Event delegation para el formulario de búsqueda
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const newQuery = input.value.trim();
        // Actualizar la URL y disparar la navegación
        const url = newQuery ? `/?q=${encodeURIComponent(newQuery)}` : '/';
        // Importamos navigate dinámicamente para evitar dependencia circular
        import('../router/router.js').then(({ navigate }) => navigate(url));
    });
    return header;
}
function createSkeletonLoader() {
    const container = document.createElement('div');
    container.className = 'skeleton-grid';
    // Crear 8 tarjetas de esqueleto simples
    for (let i = 0; i < 8; i++) {
        const card = document.createElement('div');
        card.className = 'skeleton-card';
        container.appendChild(card);
    }
    return container;
}
function createErrorState(message) {
    const container = document.createElement('div');
    container.className = 'error-state';
    const p = document.createElement('p');
    p.textContent = `Error: ${message}`;
    container.appendChild(p);
    const retryBtn = document.createElement('button');
    retryBtn.textContent = 'Reintentar';
    retryBtn.addEventListener('click', () => {
        // Volver a cargar usando el query actual de la URL
        const urlParams = new URLSearchParams(window.location.search);
        loadCharacters(urlParams.get('q'));
    });
    container.appendChild(retryBtn);
    return container;
}
function createEmptyState(query) {
    const container = document.createElement('div');
    container.className = 'empty-state';
    const p = document.createElement('p');
    p.textContent = query
        ? `No se encontraron personajes para "${query}".`
        : 'No hay personajes para mostrar.';
    container.appendChild(p);
    return container;
}
function createCharacterList(characters) {
    const listContainer = document.createElement('div');
    listContainer.className = 'character-list';
    
    // 1. Crear la cuadrícula (grid)
    const grid = document.createElement('div');
    grid.className = 'character-grid';
    grid.setAttribute('role', 'list'); // Accesibilidad
    
    // 2. Crear cada tarjeta de forma segura
    characters.forEach((character) => {
        const card = document.createElement('article');
        card.className = 'character-card';
        card.setAttribute('role', 'listitem');
        card.dataset.id = character.id; // Para event delegation
        const img = document.createElement('img');
        img.src = character.image;
        img.alt = `Imagen de ${character.name}`; // Texto alternativo accesible
        img.loading = 'lazy'; // Carga diferida de imágenes
        card.appendChild(img);
        const info = document.createElement('div');
        info.className = 'character-info';
        const name = document.createElement('h2');
        name.textContent = character.name; // SEGURO: textContent, no innerHTML
        info.appendChild(name);
        const status = document.createElement('p');
        status.textContent = `${character.status} - ${character.species}`;
        info.appendChild(status);
        card.appendChild(info);
        grid.appendChild(card);
    });
    // 3. Event delegation: un solo listener para todos los clicks en tarjetas
    grid.addEventListener('click', (event) => {
        const card = event.target.closest('.character-card');
        if (!card) return;
        const characterId = card.dataset.id;
        if (!characterId) return;
        // Navegar al detalle del personaje
        import('../router/router.js').then(({ navigate }) => {
            navigate(`/character/${characterId}`);
        });
    });
    listContainer.appendChild(grid);
    // 4. Botón "Cargar más" (paginación simple)
    if (characters.length > 0) {
        const loadMoreBtn = document.createElement('button');
        loadMoreBtn.textContent = 'Cargar más personajes';
        loadMoreBtn.className = 'load-more-btn';
        loadMoreBtn.addEventListener('click', () => {
            // Implementación de paginación (se puede completar en el Día 5 o 6)
            // Por ahora, un placeholder.
            alert('Funcionalidad de paginación pendiente para el Día 5.');
        });
        listContainer.appendChild(loadMoreBtn);
    }
    return listContainer;
}
// Añade esto al final de tu archivo home.js
function deriveViewState(state) {
    // 1. Si está cargando, mostramos el skeleton (incluso si ya había datos)
    if (state.loading) return 'loading';
    // 2. Si hay un error real (ej. fallo de red), mostramos el error
    if (state.error) return 'error';
    // 3. Si no hay error ni carga, pero el array está vacío, mostramos el estado vacío
    if (state.characters.length === 0) return 'empty';
    // 4. Si llegamos aquí, es que hay personajes y no hay errores
    return 'success';
}