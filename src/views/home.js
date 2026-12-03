// src/views/home.js

import { store } from '../store/index.js';

console.log("Home");
console.log("*********************************************************");

export function renderHome(container, { query }) {
    console.log("renderHome(container, {query}) : ", container, " | ", query);
    console.log("*********************************************************");
    const unsubscribe = store.subscribe(render);  // suscripción al store

    function render() {
        
        console.log("Home.render():");
        console.log("*********************************************************");
        
        const state = store.getState();        
        container.innerHTML = `
        <h1>Rick & Morty Explorer</h1>
        <p><strong>Query:</strong> ${query.q ?? '(sin búsqueda)'}</p>
        <p><strong>Favoritos:</strong> ${state.favorites.length}</p>
        <p><strong>Loading:</strong> ${state.loading}</p>
        <nav>
            <a href="/character/1" data-link>Personaje 1</a>
            <a href="/character/2" data-link>Personaje 2</a>
            <a href="/favorites" data-link>Ver favoritos</a>
        </nav>
        <button id="debug-toggle-loading">Toggle loading (debug)</button>
        `;

        container.querySelector('#debug-toggle-loading').addEventListener('click', () => {
            store.setState({ loading: !store.getState().loading });
        });
    }
    
    render();
    return unsubscribe;  // cleanup: el router lo llama al navegar fuera
}