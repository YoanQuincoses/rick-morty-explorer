// src/store/index.js

import { createStore } from './store.js';

export const store = createStore({
    characters: [],   // personajes de la página actual (Día 4)
    favorites: [],    // IDs de favoritos (Día 6)
    loading: false,   // estado de carga (Día 4)
    error: null,      // mensaje de error (Día 4)
    query: '',        // búsqueda actual (Día 4)
    page: 1,          // página actual (Día 4)
    totalPages: 0,    // total de páginas (Día 4)
    character: null,  // Personaje individual para la vista de detalle
    notFound: false,  // Flag especifica para el 404 de la API
});