// src/views/detail.js

import { store } from '../store/index.js';
export function renderDetail(container, { params }) {
    const unsubscribe = store.subscribe(render);
    
    function render() {
        
        const state = store.getState();
        container.innerHTML = `
        <h1>Detalle del personaje</h1>
        <p><strong>ID:</strong> ${params.id}</p>
        <p><strong>Favoritos:</strong> ${state.favorites.length}</p>
        <a href="/" data-link>Volver al listado</a>
        `;
    }

    render();
    return unsubscribe;
}