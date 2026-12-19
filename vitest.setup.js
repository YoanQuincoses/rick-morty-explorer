// vitest.setup.js
import { beforeEach, afterEach, vi } from 'vitest';

// Mock de localStorage en Memoria (evita el problema de Node >=23)
const store = new Map();

const localStorageMock = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => {store.set(key,String(value));},
    removeItem: (key) => {store.delete(key);},
    clear: () => {store.clear();},
    key: (index) => Array.from(store.keys())[index] ?? null,
    get length() {return store.size;},
};

Object.defineProperty(globalThis, 'localStorage', {
    value: localStorageMock,
    writable: true,
    configurable: true,
});

if (typeof window !== 'undefined' && window !== globalThis) {
    Object.defineProperty(window, 'localStorage', {
        value: localStorageMock,
        writable: true,
        configurable: true,
    });
}

globalThis.localStorageMock = localStorageMock;

beforeEach(() => {
    store.clear(); // Limpia el almacenamiento antes de cada test
});
afterEach(() => { vi.restoreAllMocks();});

//Polyfill defensivo: jsdom puede no incluir AbortSignal.any segun version.
if(typeof AbortSignal.any !== 'function') {
    AbortSignal.any = function (signals) {
        const controller = new AbortController();
        for(const signal of signals){
            if(signal.aborted) {
                controller.abort(signal.reason);
                break;
            }
            signal.addEventListener('abort', () => 
                controller.abort(signal.reason), {once: true});
        }
        return controller.signal;
    };
}
