// src/views/favorites.js

import { store, toggleFavorite } from '../store/index.js';
import { createCharacterCard } from '../components/characterCard.js';

export function renderFavorites(container) {
    const unsubscribe = store.subscribe(render);

    function render() {
    const { favorites } = store.getState();
    container.innerHTML = '';
    const wrapper = document.createElement('div');
    wrapper.className = 'favorites-view';
    container.appendChild(wrapper);
    const header = document.createElement('header');
    header.className = 'favorites-header';
    const title = document.createElement('h1');
    title.textContent = 'Mis favoritos';
    header.appendChild(title);
    wrapper.appendChild(header);
    
    if (favorites.length === 0) {
        wrapper.appendChild(createEmptyFavorites());
    } else {
        wrapper.appendChild(createFavoritesList(favorites));
    }   
}
render();
return unsubscribe;  // cleanup
}
function createEmptyFavorites() {
    const container = document.createElement('div');
    container.className = 'empty-state';
    const p = document.createElement('p');
    p.textContent = 'Aún no tienes personajes favoritos.';
    container.appendChild(p);
    const link = document.createElement('a');
    link.href = '/';
    link.setAttribute('data-link', '');
    link.textContent = 'Explorar personajes';
    container.appendChild(link);
    return container;
}
function createFavoritesList(favorites) {
    const grid = document.createElement('div');
    grid.className = 'character-grid';
    grid.setAttribute('role', 'list');
    favorites.forEach((character) => {
        grid.appendChild(createCharacterCard(character));
    });
    // Mismo listener que en home: favoritos + navegación
    grid.addEventListener('click', (event) => {
        const favBtn = event.target.closest('[data-action="toggle-favorite"]');
        if (favBtn) {
            event.stopPropagation();
            const id = Number(favBtn.dataset.id);
            const character = favorites.find((c) => c.id === id);
            if (character) toggleFavorite(character);  // al quitar, la vista se re-renderiza
            return;
        }
        const card = event.target.closest('[data-action="navigate"]');
        if (!card) return;
        const id = card.dataset.id;
        if (!id) return;
        import('../router/router.js').then(({ navigate }) => {
            navigate(`/character/${id}`);
        });
    });
    return grid;
}