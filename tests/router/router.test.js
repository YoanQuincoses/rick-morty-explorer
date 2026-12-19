// tests/router/router.test.js
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRouter, navigate } from '../../src/router/router.js';
// NOTA: El módulo del router tiene estado interno (routes, container,
// currentCleanup) y registra listeners en document y window. Cargamos
// el módulo UNA sola vez (import arriba) y en cada test sobreescribimos
// el estado con createRouter. Los listeners globales son las mismas
// referencias de función en cada createRouter (addEventListener con
// la misma función es no-op), así que no se acumulan.

describe('router', () => {
    let container;
    let homeHandler;
    let detailHandler;
    let notFoundHandler;
    function setupRouter(routes, options = {}) {
        document.body.innerHTML = '<div id="app" tabindex="-1"></div>';
        container = document.getElementById('app');
        createRouter(routes, { container, ...options });
        return container;
    }
    beforeEach(() => {
        window.history.replaceState(null, '', '/');
        homeHandler = vi.fn();
        detailHandler = vi.fn();
        notFoundHandler = vi.fn();
    });
    afterEach(() => {
        vi.restoreAllMocks();
    });
    // --- Resolución inicial ---
    it('resuelve la ruta inicial al llamar createRouter', () => {
        window.history.replaceState(null, '', '/character/42');
        setupRouter([{ path: '/character/:id', handler: detailHandler }]);
        expect(detailHandler).toHaveBeenCalledTimes(1);
        expect(detailHandler).toHaveBeenCalledWith(
        expect.any(HTMLElement),
        { params: { id: '42' }, query: {} }
        );
    });
    it('llama al notFound si la ruta inicial no coincide', () => {
        window.history.replaceState(null, '', '/ruta-inexistente');
        setupRouter([{ path: '/', handler: homeHandler }], { notFound: notFoundHandler });
        expect(notFoundHandler).toHaveBeenCalledTimes(1);
    });
    // --- navigate() ---
    it('navigate() actualiza la URL y llama al handler correspondiente', () => {
        setupRouter([
            { path: '/', handler: homeHandler },
            { path: '/character/:id', handler: detailHandler },
        ]);
        homeHandler.mockClear();
        detailHandler.mockClear();
        navigate('/character/7');
        expect(window.location.pathname).toBe('/character/7');
        expect(detailHandler).toHaveBeenCalledTimes(1);
        expect(detailHandler).toHaveBeenCalledWith(
            expect.any(HTMLElement),
            { params: { id: '7' }, query: {} }
        );
    });
    it('navigate() no re-renderiza si ya estamos en la misma ruta', () => {
        setupRouter([{ path: '/', handler: homeHandler }]);
        homeHandler.mockClear();
        navigate('/');
        expect(homeHandler).not.toHaveBeenCalled();
    });
    it('navigate() normaliza rutas relativas sin slash inicial', () => {
        setupRouter([
            { path: '/', handler: homeHandler },
            { path: '/character/:id', handler: detailHandler },
        ]);
        detailHandler.mockClear();
        navigate('character/3'); // sin leading slash
        expect(window.location.pathname).toBe('/character/3');
        expect(detailHandler).toHaveBeenCalledWith(
            expect.any(HTMLElement),
            { params: { id: '3' }, query: {} }
        );
    });
    // --- Query strings ---
    it('extrae query params del search en el handler', () => {
        setupRouter([{ path: '/', handler: homeHandler }]);
        homeHandler.mockClear();
        navigate('/?q=rick&page=2');
        expect(homeHandler).toHaveBeenCalledWith(
            expect.any(HTMLElement),
            { params: {}, query: { q: 'rick', page: '2' } }
        );
    });
    // --- Params y regex ---
    it('normaliza trailing slash en la ruta', () => {
        window.history.replaceState(null, '', '/character/42/');
        setupRouter([{ path: '/character/:id', handler: detailHandler }]);
        expect(detailHandler).toHaveBeenCalledWith(
            expect.any(HTMLElement),
            { params: { id: '42' }, query: {} }
        );
    });
    it('decodifica URI components en los params', () => {
        window.history.replaceState(null, '', '/character/hello%20world');
        setupRouter([{ path: '/character/:id', handler: detailHandler }]);
        expect(detailHandler).toHaveBeenCalledWith(
            expect.any(HTMLElement),
            { params: { id: 'hello world' }, query: {} }
        );
    });
    it('el regex de params no captura segmentos múltiples', () => {
        // /character/1/extra no debe coincidir con /character/:id
        window.history.replaceState(null, '', '/character/1/extra');
        setupRouter(
            [{ path: '/character/:id', handler: detailHandler }],
            { notFound: notFoundHandler }
        );
        expect(detailHandler).not.toHaveBeenCalled();
        expect(notFoundHandler).toHaveBeenCalledTimes(1);
    });
    // --- Cleanup ---
    it('llama al cleanup del handler anterior al navegar', () => {
        const cleanupHome = vi.fn(() => {});
        const homeWithCleanup = vi.fn(() => cleanupHome);
        const detailWithCleanup = vi.fn(() => () => {});
        setupRouter([
            { path: '/', handler: homeWithCleanup },
            { path: '/character/:id', handler: detailWithCleanup },
        ]);
        cleanupHome.mockClear();
        navigate('/character/1');
        expect(cleanupHome).toHaveBeenCalledTimes(1);
    });
    // --- Foco ---
    it('enfoca el container tras navegación programática', () => {
        setupRouter([
            { path: '/', handler: homeHandler },
            { path: '/character/:id', handler: detailHandler },
        ]);
        navigate('/character/1');
        expect(document.activeElement).toBe(container);
    });
    // --- Click delegation ---
    it('intercepta clicks en <a data-link> y navega', () => {
        setupRouter([
            { path: '/', handler: homeHandler },
            { path: '/character/:id', handler: detailHandler },
        ]);
        detailHandler.mockClear();
        const link = document.createElement('a');
        link.href = '/character/5';
        link.setAttribute('data-link', '');
        document.body.appendChild(link);
        const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
        link.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(true);
        expect(detailHandler).toHaveBeenCalledWith(
            expect.any(HTMLElement),
            { params: { id: '5' }, query: {} }
        );
    });
    it('intercepta clicks en hijos dentro de <a data-link> (delegación)', () => {
        setupRouter([
            { path: '/', handler: homeHandler },
            { path: '/character/:id', handler: detailHandler },
        ]);
        detailHandler.mockClear();
        const link = document.createElement('a');
        link.href = '/character/5';
        link.setAttribute('data-link', '');
        const span = document.createElement('span');
        span.textContent = 'go';
        link.appendChild(span);
        document.body.appendChild(link);
        const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
        span.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(true);
        expect(detailHandler).toHaveBeenCalledTimes(1);
    });
    it('NO intercepta clicks con Ctrl/Cmd/Shift/Alt (permite abrir en nueva pestaña)', () => {
        setupRouter([
            { path: '/', handler: homeHandler },
            { path: '/character/:id', handler: detailHandler },
        ]);
        detailHandler.mockClear();
        const link = document.createElement('a');
        link.href = '/character/5';
        link.setAttribute('data-link', '');
        document.body.appendChild(link);
        for (const modifier of ['ctrlKey', 'metaKey', 'shiftKey', 'altKey']) {
            const event = new MouseEvent('click', {
                bubbles: true, cancelable: true, button: 0, [modifier]: true,
            });
            link.dispatchEvent(event);
            expect(event.defaultPrevented).toBe(false);
        }
        expect(detailHandler).not.toHaveBeenCalled();
    });
    it('NO intercepta clicks con botón no primario (click derecho/medio)', () => {
        setupRouter([
            { path: '/', handler: homeHandler },
            { path: '/character/:id', handler: detailHandler },
        ]);
        detailHandler.mockClear();
        const link = document.createElement('a');
        link.href = '/character/5';
        link.setAttribute('data-link', '');
        document.body.appendChild(link);
        const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 2 });
        link.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(false);
        expect(detailHandler).not.toHaveBeenCalled();
    });
    it('NO intercepta links sin data-link', () => {
        setupRouter([
            { path: '/', handler: homeHandler },
            { path: '/character/:id', handler: detailHandler },
        ]);
        detailHandler.mockClear();
        const link = document.createElement('a');
        link.href = '/character/5'; // sin data-link
        document.body.appendChild(link);
        const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
        link.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(false);
        expect(detailHandler).not.toHaveBeenCalled();
    });
    it('NO intercepta links externos aunque tengan data-link', () => {
        setupRouter([
            { path: '/', handler: homeHandler },
            { path: '/character/:id', handler: detailHandler },
        ]);
        detailHandler.mockClear();
        const link = document.createElement('a');
        link.href = 'https://example.com/character/5';
        link.setAttribute('data-link', '');
        document.body.appendChild(link);
        const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
        link.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(false);
        expect(detailHandler).not.toHaveBeenCalled();
    });
    // --- popstate ---
    it('re-resuelve la ruta al recibir popstate', () => {
        setupRouter([
            { path: '/', handler: homeHandler },
            { path: '/character/:id', handler: detailHandler },
        ]);
        homeHandler.mockClear();
        detailHandler.mockClear();
        // Simula back/forward: el navegador ya cambió la URL
        window.history.replaceState(null, '', '/character/99');
        window.dispatchEvent(new PopStateEvent('popstate'));
        expect(detailHandler).toHaveBeenCalledTimes(1);
        expect(detailHandler).toHaveBeenCalledWith(
            expect.any(HTMLElement),
            { params: { id: '99' }, query: {} }
        );
    });
});