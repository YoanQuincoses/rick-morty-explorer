// src/views/favorites.js

import { store } from '../store/index.js';

export function renderFavorites(container) {

    const unsubscribe = store.subscribe(render);
    
    function render() {
        const state = store.getState();
        container.innerHTML = `
        <h1>Favoritos</h1>
        <p><strong>Total:</strong> ${state.favorites.length}</p>
        <a href="/" data-link>Volver al listado</a>
        `;
    }
    render();
    return unsubscribe;
}