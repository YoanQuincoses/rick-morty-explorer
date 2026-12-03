console.log('App inicializada. Listo para el Dia 2 (Router y Store).');
console.log("*********************************************************");

// src/main.js

import { createRouter } from './router/router.js';
import { store } from './store/index.js';
import { renderHome } from './views/home.js';
import { renderDetail } from './views/detail.js';
import { renderFavorites } from './views/favorites.js';
import { renderNotFound } from './views/notFound.js';
// Exponer el store en dev para inspeccionarlo desde la consola
if (import.meta.env.DEV) {
    window.__store = store;
}
console.log("main.js");
console.log("*********************************************************");
createRouter(
    [
        { path: '/', handler: renderHome },
        { path: '/character/:id', handler: renderDetail },
        { path: '/favorites', handler: renderFavorites },
    ],
    {
        container: document.querySelector('#app'),
        notFound: renderNotFound,
    }
);