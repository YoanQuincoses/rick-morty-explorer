// tests/utils/a11y.test.js
import { describe, it, expect, beforeEach } from 'vitest';
import { announce } from '../../src/utils/a11y.js';

describe('announce', () => {
    beforeEach(() => {
        document.body.innerHTML = `
            <div id="sr-announcer" role="status" aria-live="polite" aria-atomic="true"></div>
        `;
    });
    it('escribe el mensaje en el announcer tras el siguiente frame', async () => {
        announce('Hola mundo');
        // Sincrónicamente limpia el contenido (para re-anunciar)
        expect(document.getElementById('sr-announcer').textContent).toBe('');
        // Esperar al requestAnimationFrame
        await new Promise((resolve) => requestAnimationFrame(resolve));
        expect(document.getElementById('sr-announcer').textContent).toBe('Hola mundo');
    });
    it('limpia el contenido antes de escribir (permite re-anunciar el mismo mensaje)', async () => {
        const el = document.getElementById('sr-announcer');
        el.textContent = 'Mensaje previo';
        announce('Nuevo mensaje');
        expect(el.textContent).toBe('');
        await new Promise((resolve) => requestAnimationFrame(resolve));
        expect(el.textContent).toBe('Nuevo mensaje');
    });
    it('no lanza si el elemento announcer no existe en el DOM', () => {
        document.body.innerHTML = '';
        expect(() => announce('Hola')).not.toThrow();
    });
});