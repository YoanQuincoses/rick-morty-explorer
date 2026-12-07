// tests/services/storage.test.js
import { describe, it, expect, vi, afterEach } from 'vitest';
import { save, load, remove } from '../../src/services/storage.js';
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
});