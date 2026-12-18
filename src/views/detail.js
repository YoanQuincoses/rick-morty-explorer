// src/views/detail.js

import { store } from '../store/index.js';
import { getCharacterById } from '../services/api.js';
import { isFavorite, toggleFavorite } from '../store/index.js';// Referencia al AbortController de la petición actual (scope del módulo)
import { announce } from '../utils/a11y.js';

let currentAbortController = null;

export function renderDetail(container, { params }) {
    const characterId = params.id;
    // 1. Suscribirse al store para re-renderizar cuando cambie el estado
    const unsubscribe = store.subscribe(() => render());
    // 2. Iniciar la carga del personaje
    loadCharacter(characterId);
    // 3. Función de renderizado
    function render() {
        const state = store.getState();
        const viewState = deriveDetailViewState(state);
        container.innerHTML = '';
        const wrapper = document.createElement('div');
        wrapper.className = 'detail-view';
        container.appendChild(wrapper);
        
        document.title = state.character
        ? `${state.character.name} - Rick & Morty Explorer`
        : 'Rick & Morty Explorer';
        
        // Botón "Volver" siempre visible (excepto en estado de carga inicial quizá)
        wrapper.appendChild(createBackButton());
        switch (viewState) {
            case 'loading':
                wrapper.appendChild(createSkeletonLoader());
                break;
            case 'not_found':
                wrapper.appendChild(createNotFoundState());
                break;
            case 'error':
                wrapper.appendChild(createErrorState(state.error, characterId));
                break;
            case 'success':
                wrapper.appendChild(createCharacterDetail(state.character));
                break;
        }
    } 
    // 4. Cleanup: desuscribirse y abortar cualquier petición en vuelo
    return () => {
        unsubscribe();
        if (currentAbortController) {
            currentAbortController.abort();
            currentAbortController = null;
        }
    };
}
// --- Lógica de carga de datos ---
async function loadCharacter(id) {
    // Cancelar la petición anterior si existe (evita respuestas tardías)
    if (currentAbortController) {
        currentAbortController.abort();
    }
    currentAbortController = new AbortController();
    const { signal } = currentAbortController;
    // Estado de carga: limpiamos el personaje anterior para no mostrar datos obsoletos
    store.setState({
        character: null,
        loading: true,
        error: null,
        notFound: false,
    });
    try {
        const character = await getCharacterById(id, { signal });
        
        // Si la petición fue abortada justo después de la respuesta, no hacer nada
        if (signal.aborted) return;

        // Actualizar el store con el personaje cargado
        announce(`${character.name} cargado.`);
        store.setState({
            character,
            loading: false,
            error: null,
            notFound: false,
        });
    } catch (error) {
        // Ignorar errores de cancelación intencional
        if (error.name === 'AbortError') return;
        // Manejar el 404 como un estado específico, no como un error genérico
        if (error.code === 'NOT_FOUND') {
            announce('Personaje no encontrado.');
            store.setState({
                character: null,
                loading: false,
                error: null,
                notFound: true,
            });
            return;
        }
        // Cualquier otro error (red, timeout, 500) es un error real
        announce('Error al cargar el personaje. Puedes reintentarlo.');
        store.setState({
            character: null,
            loading: false,
            error: error.message || 'Error al cargar el personaje',
            notFound: false,
        });
    } finally {
        // Limpiar la referencia solo si este controller sigue siendo el activo
        if (currentAbortController?.signal === signal) {
            currentAbortController = null;
        }
    }
}
// --- Derivación del estado de la vista ---
function deriveDetailViewState(state) {
    if (state.loading) return 'loading';
    if (state.notFound) return 'not_found';
    if (state.error) return 'error';
    if (state.character) return 'success';
    return 'loading'; // Estado inicial por defecto
}
// --- Funciones de renderizado (seguras) ---
function createBackButton() {
    const backLink = document.createElement('a');
    backLink.href = '/';
    backLink.setAttribute('data-link', '');
    backLink.className = 'back-button';
    backLink.textContent = '← Volver al listado';
    return backLink;
}
function createSkeletonLoader() {
    const skeleton = document.createElement('div');
    skeleton.className = 'detail-skeleton';
    // Esqueleto simple: imagen y algunas líneas de texto
    skeleton.innerHTML = `
        <div class="skeleton-image"></div>
        <div class="skeleton-line"></div>
        <div class="skeleton-line short"></div>
    `;
    return skeleton;
}

function createNotFoundState() {
    const container = document.createElement('div');
    container.className = 'not-found-state';
    const heading = document.createElement('h1');
    heading.textContent = 'Personaje no encontrado';
    container.appendChild(heading);
    const message = document.createElement('p');
    message.textContent = 'El personaje que buscas no existe o el ID no es válido.';
    container.appendChild(message);
    return container;
}
function createErrorState(message, characterId) {
    const container = document.createElement('div');
    container.className = 'error-state';
    const p = document.createElement('p');
    p.textContent = `Error al cargar el personaje: ${message}`;
    container.appendChild(p);
    const retryBtn = document.createElement('button');
    retryBtn.textContent = 'Reintentar';
    retryBtn.addEventListener('click', () => loadCharacter(characterId));
    container.appendChild(retryBtn);
    return container;
}
function createCharacterDetail(character) {
    const container = document.createElement('div');
    container.className = 'character-detail';
    
    // Imagen
    const img = document.createElement('img');
    img.src = character.image;
    img.alt = `Imagen de ${character.name}`;
    img.className = 'character-image';
    container.appendChild(img);
    
    // Información
    const info = document.createElement('div');
    info.className = 'character-detail-info';
    
    // Nombre + botón de favorito en una fila
    const titleRow = document.createElement('div');
    titleRow.className = 'detail-title-row';
    
    const name = document.createElement('h1');
    name.textContent = character.name;
    titleRow.appendChild(name);
    
    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    favBtn.className = 'favorite-btn detail-favorite-btn';
    
    const fav = isFavorite(character.id);
    favBtn.setAttribute('aria-pressed', String(fav));
    favBtn.setAttribute('aria-label', `Marcar ${character.name} como favorito`);
    favBtn.textContent = fav ? '★ Favorito' : '☆ Favorito';
    
    favBtn.addEventListener('click', () => toggleFavorite(character));
    titleRow.appendChild(favBtn);
    info.appendChild(titleRow);

    // Campos de detalle (todos con textContent)
    const fields = [
        { label: 'Estado', value: character.status },
        { label: 'Especie', value: character.species },
        { label: 'Género', value: character.gender },
        { label: 'Origen', value: character.origin?.name || 'Desconocido' },
        { label: 'Ubicación actual', value: character.location?.name || 'Desconocida' },
    ];
    fields.forEach(({ label, value }) => {
        const p = document.createElement('p');
        const strong = document.createElement('strong');
        strong.textContent = `${label}: `;
        p.appendChild(strong);
        p.appendChild(document.createTextNode(value));
        info.appendChild(p);
    });
    
    container.appendChild(info);
    return container;
}