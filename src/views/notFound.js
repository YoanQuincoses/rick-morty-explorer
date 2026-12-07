// src/views/notFound.js

export function renderNotFound(container) {
    container.innerHTML = `
        <h1>404 - Página no encontrada</h1>
        <p>La ruta que buscas no existe.</p>
        <a href="/" data-link>Ir al inicio</a>
        `;
}