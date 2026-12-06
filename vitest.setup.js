// vitest.setup.js
import { beforeEach } from 'vitest';

// Mock de localStorage
const localStorageMock = (() => {
    let store = {};
    return {
        getItem: (key) => store[key] ?? null,
        setItem: (key, value) => { store[key] = value; },
        removeItem: (key) => { delete store[key]; },
        clear: () => { store = {}; },
    };
})();

Object.defineProperty(window, 'localStorage', {
    value: localStorageMock,
    writable: true,
});

beforeEach(() => {
    localStorageMock.clear(); // Limpia el almacenamiento antes de cada test
});