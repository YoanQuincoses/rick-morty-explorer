// src/views/notFound.js
console.log("NotFound");
console.log("*********************************************************");

export function renderNotFound(container) {
    console.log("renderNotFound(container): ", container);
    console.log("*********************************************************");
    container.innerHTML = `
        <h1>404 - Página no encontrada</h1>
        <p>La ruta que buscas no existe.</p>
        <a href="/" data-link>Ir al inicio</a>
        `;
}