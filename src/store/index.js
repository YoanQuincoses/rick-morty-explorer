// src/store/index.js

import { createStore } from './store.js';
console.log("Index.js");
console.log("*********************************************************");
export const store = createStore({
    characters: [],   // personajes de la página actual (Día 4)
    favorites: [],    // IDs de favoritos (Día 6)
    loading: false,   // estado de carga (Día 4)
    error: null,      // mensaje de error (Día 4)
    query: '',        // búsqueda actual (Día 4)
    page: 1,          // página actual (Día 4)
    totalPages: 0,    // total de páginas (Día 4)
});