// src/store/index.js

import { createStore } from './store.js';
import { load, save } from '../services/storage.js';
import { announce } from '../utils/a11y.js';

const FAVORITES_KEY = 'favorites';

// Hidratar desde localStorage al arrancar (una sola vez)
const initialFavorites = load(FAVORITES_KEY, []);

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
    favorites: initialFavorites,  // Array de objetos { id, name, image, status, species }
});
// --- Acciones de favoritos (fuera del store para no acoplarlo) ---
export function isFavorite(id) {
    return store.getState().favorites.some((fav) => fav.id === id);
}
export function toggleFavorite(character) {
    const { favorites } = store.getState();
    const exists = favorites.some((fav) => fav.id === character.id);
    const nextFavorites = exists
        ? favorites.filter((fav) => fav.id !== character.id)
        : [...favorites, pickCharacterFields(character)];
    store.setState({ favorites: nextFavorites });
    save(FAVORITES_KEY, nextFavorites);  // persistir en cada cambio

    announce(exists 
        ? `${character.name} eliminado de favoritos.` 
        : `${character.name} añadido a favoritos.`);
}
// Guardamos solo los campos necesarios (no todo el objeto de la API)
function pickCharacterFields(character) {
    return {
        id: character.id,
        name: character.name,
        image: character.image,
        status: character.status,
        species: character.species,
    };
}