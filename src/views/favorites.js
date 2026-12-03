// src/views/favorites.js

import { store } from '../store/index.js';

console.log("Favorites");
console.log("*********************************************************");

export function renderFavorites(container) {
    console.log("renderFavorites(container): ", container);
    console.log("*********************************************************");

    const unsubscribe = store.subscribe(render);
    
    function render() {
        console.log("Favorite.render():");
        console.log("*********************************************************");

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