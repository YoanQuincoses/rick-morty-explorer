// src/services/storage.js

const NAMESPACE = 'rick-morty-explorer:';

/**
Guarda un valor en localStorage de forma segura.
    * @param {string} key - Clave (se le añadirá el namespace).
    * @param {any} value - Valor a guardar (se serializa a JSON).
    * @returns {boolean} - true si se guardó, false si falló.
    */

export function save(key, value) {
    try {
        const serialized = JSON.stringify(value);
        window.localStorage.setItem(`${NAMESPACE}${key}`, serialized);
        return true;
    } catch (error) {
        console.error(`[storage] Failed to save "${key}":`, error);
        return false;
    }
}
/**
Recupera un valor de localStorage.
    * @param {string} key - Clave a recuperar.
    * @param {any} [fallback=null] - Valor a devolver si no existe o hay error.
    * @returns {any} - El valor parseado o el fallback.
    */

export function load(key, fallback = null) {
    try {
        const raw = window.localStorage.getItem(`${NAMESPACE}${key}`);
        return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
        console.error(`[storage] Failed to load "${key}":`, error);
        return fallback;
    }
}
/**
    Elimina un valor de localStorage.
    * @param {string} key - Clave a eliminar.
    * @returns {boolean} - true si se eliminó, false si falló.
    */

export function remove(key) {
    try {
        window.localStorage.removeItem(`${NAMESPACE}${key}`);
        return true;
    } catch (error) {
        console.error(`[storage] Failed to remove "${key}":`, error);
        return false;
    }
}