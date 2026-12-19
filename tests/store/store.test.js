// tests/store/store.test.js
import { describe, it, expect, vi } from 'vitest';
import { createStore } from '../../src/store/store.js';

describe('createStore (factory)', () => {
    it('devuelve el estado inicial', () => {
        const store = createStore({ count: 0, name: 'test' });
        expect(store.getState()).toEqual({ count: 0, name: 'test' });
    });
    it('getState devuelve la misma referencia (contrato documentado)', () => {
        const store = createStore({ count: 0 });
        expect(store.getState()).toBe(store.getState());
    });
    it('setState fusiona parcialmente sin tocar el resto', () => {
        const store = createStore({ count: 0, name: 'test' });
        store.setState({ count: 1 });
        expect(store.getState()).toEqual({ count: 1, name: 'test' });
    });
    it('setState acepta una función actualizadora', () => {
        const store = createStore({ count: 0 });
        store.setState((prev) => ({ count: prev.count + 1 }));
        expect(store.getState().count).toBe(1);
    });
    it('setState notifica a los suscriptores con el estado nuevo', () => {
        const store = createStore({ count: 0 });
        const listener = vi.fn();
        store.subscribe(listener);
        store.setState({ count: 1 });
        expect(listener).toHaveBeenCalledTimes(1);
        expect(listener).toHaveBeenCalledWith({ count: 1 });
    });
    it('subscribe devuelve un unsubscribe que elimina al suscriptor', () => {
        const store = createStore({ count: 0 });
        const listener = vi.fn();
        const unsubscribe = store.subscribe(listener);
        unsubscribe();
        store.setState({ count: 1 });
        expect(listener).not.toHaveBeenCalled();
    });
    it('suscriptores duplicados se deduplican (Set)', () => {
        const store = createStore({ count: 0 });
        const listener = vi.fn();
        store.subscribe(listener);
        store.subscribe(listener); // misma función dos veces
        store.setState({ count: 1 });
        expect(listener).toHaveBeenCalledTimes(1);
    });
    it('múltiples suscriptores distintos reciben la notificación', () => {
        const store = createStore({ count: 0 });
        const a = vi.fn();
        const b = vi.fn();
        store.subscribe(a);
        store.subscribe(b);
        store.setState({ count: 1 });
        expect(a).toHaveBeenCalledTimes(1);
        expect(b).toHaveBeenCalledTimes(1);
    });
    it('setState sin cambios no rompe (llama a suscriptores igualmente)', () => {
        // Este es el comportamiento actual (documentado). Si en el futuro
        // se optimiza para no notificar cuando no hay cambios, este test
        // se actualizará para reflejar el nuevo contrato.
        const store = createStore({ count: 0 });
        const listener = vi.fn();
        store.subscribe(listener);
        store.setState({}); // parcial vacío
        expect(listener).toHaveBeenCalledTimes(1);
    });
});