// tests/services/storage.test.js
import { describe, it, expect, vi, afterEach } from 'vitest';
import { save, load, remove } from '../../src/services/storage.js';

const localStorageMock = globalThis.localStorage;

// Limpia los mocks (como setItem o console.error) después de cada test
afterEach(() => {
    vi.restoreAllMocks();
});

describe('storage', () => {
    it('Test#1: guarda y recupera un valor correctamente', () => {
        const testValue = { favorites: [1, 2, 3] };
        const saved = save('test-key', testValue);
        expect(saved).toBe(true);
        expect(load('test-key')).toEqual(testValue);
    });
    it('Test#2: devuelve el fallback si la clave no existe', () => {
        expect(load('non-existent', 'default')).toBe('default');
    });
    it('Test#3: devuelve el fallback si el JSON está corrupto', () => {
        window.localStorage.setItem('rick-morty-explorer:corrupt', '{invalid-json}');
        expect(load('corrupt', 'fallback')).toBe('fallback');
    });
    it('Test#4: devuelve false y no lanza error si setItem falla (QuotaExceededError)', () => {
        // Espiamos setItem para que lance error
        vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
            throw new Error('QuotaExceededError');
        });
        // Espiamos console.error para poder verificar si fue llamado
        const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        expect(save('key', 'value')).toBe(false);
        expect(consoleSpy).toHaveBeenCalled();
    });
    it('Test#5: elimina un valor correctamente', () => {
        save('to-remove', 'value');
        expect(load('to-remove')).toBe('value');
        const removed = remove('to-remove');
        expect(removed).toBe(true);
        expect(load('to-remove')).toBeNull();
    });
    it('guarda y recupera valores primitivos (string, number, boolean)', () => {
        save('str', 'hola');
        save('num', 42);
        save('bool', false);
        expect(load('str')).toBe('hola');
        expect(load('num')).toBe(42);
        expect(load('bool')).toBe(false);
    });
    it('guarda null y arrays vacíos correctamente (no confunde con fallback)', () => {
        save('nulo', null);
        save('vacio', []);
        expect(load('nulo', 'fallback')).toBeNull();
        expect(load('vacio', 'fallback')).toEqual([]);
    });
    it('usa el namespace en la clave real de localStorage', () => {
        save('mi-clave', { a: 1 });
        // La clave física debe llevar el prefijo
        expect(localStorageMock.getItem('rick-morty-explorer:mi-clave')).toBe('{"a":1}');
        // Y no debe existir sin prefijo
        expect(localStorageMock.getItem('mi-clave')).toBeNull();
    });
    it('load no lanza si localStorage.getItem lanza (SecurityError)', () => {
        vi.spyOn(localStorageMock, 'getItem').mockImplementation(() => {
            throw new Error('SecurityError');
        });
        expect(load('clave', 'fallback')).toBe('fallback');
    });
    it('remove devuelve false si removeItem lanza', () => {
        vi.spyOn(localStorageMock, 'removeItem').mockImplementation(() => {
            throw new Error('SecurityError');
        });
        expect(remove('clave')).toBe(false);
    });
});