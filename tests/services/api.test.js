// tests/services/api.test.js
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getCharacters, getCharacterById } from '../../src/services/api.js';

beforeEach(() => {
    global.fetch = vi.fn();
});
// Limpia los mocks (como AbortSignal.timeout) después de cada test
afterEach(() => {
    vi.restoreAllMocks();
});
describe('getCharacters', () => {
    it('Test#1: devuelve datos en una petición exitosa', async () => {
        const mockData = { info: { count: 1, pages: 1 }, results: [{ id: 1, name: 'Rick' }] };
        global.fetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: () => Promise.resolve(mockData),
        });
        const data = await getCharacters({ page: 1 });
        expect(data).toEqual(mockData);
        expect(fetch).toHaveBeenCalledTimes(1);
        expect(fetch).toHaveBeenCalledWith(
            expect.stringContaining('/character?page=1'),
            expect.any(Object)
        );
    });
    it('Test#2: lanza un error con code "NOT_FOUND" en un 404 (búsqueda sin resultados)', async () => {
        global.fetch.mockResolvedValue({
            ok: false,
            status: 404,
            json: () => Promise.resolve({ error: 'There is nothing here' }),
        });
        await expect(getCharacters({ name: 'ZZZZ' })).rejects.toMatchObject({
            code: 'NOT_FOUND',
        });
    });
    it('Test#3: lanza un error genérico en un 500', async () => {
        global.fetch.mockResolvedValue({
            ok: false,
            status: 500,
            statusText: 'Internal Server Error',
            json: () => Promise.resolve({}), // Evita error de json
        });
        await expect(getCharacters()).rejects.toThrow('HTTP 500: Internal Server Error');
    });
    it('Test#4: lanza un error de timeout si la petición excede el tiempo', async () => {
        const mockController = new AbortController();
        vi.spyOn(AbortSignal, 'timeout').mockReturnValue(mockController.signal);
        global.fetch.mockImplementation((url, { signal }) => {
            return new Promise((_, reject) => {
                signal.addEventListener('abort', () => {
                    const error = new Error('The operation was aborted');
                    error.name = 'AbortError';
                    reject(error);
                });
            });
        });
        const promise = getCharacters();
        mockController.abort();
        await expect(promise).rejects.toMatchObject({ code: 'TIMEOUT' });
    });
});
describe('getCharacterById', () => {
    it('Test#5: devuelve un personaje por ID', async () => {
        const mockCharacter = { id: 42, name: 'Mr. Meeseeks' };
        global.fetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: () => Promise.resolve(mockCharacter),
        });
        const data = await getCharacterById(42);
        expect(data).toEqual(mockCharacter);
        expect(fetch).toHaveBeenCalledWith(
            expect.stringContaining('/character/42'),
            expect.any(Object)
        );
    });
    it('Test#6: respeta una señal de cancelación externa', async () => {
        const controller = new AbortController();
        global.fetch.mockImplementation((url, { signal }) => {
            return new Promise((_, reject) => {
                // Si la señal ya está abortada, rechazamos de inmediato
                if (signal.aborted) {
                    const error = new Error('The operation was aborted');
                    error.name = 'AbortError';
                    return reject(error);
                }
                // Si no, escuchamos el evento
                signal.addEventListener('abort', () => {
                    const error = new Error('The operation was aborted');
                    error.name = 'AbortError';
                    reject(error);
                });
            });
        });
        const promise = getCharacterById(1, { signal: controller.signal });
        controller.abort(); // Cancelamos inmediatamente
        await expect(promise).rejects.toThrow('The operation was aborted');
    });
});


import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getCharacters, getCharacterById } from '../../src/services/api.js';

beforeEach(() => {
    global.fetch = vi.fn();
});
afterEach(() => {
    vi.restoreAllMocks();
});
describe('getCharacters', () => {
    it('devuelve datos en una petición exitosa', async () => {
        const mockData = { info: { count: 1, pages: 1 }, results: [{ id: 1, name: 'Rick' }] };
        global.fetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: () => Promise.resolve(mockData),
        });
        const data = await getCharacters({ page: 1 });
        expect(data).toEqual(mockData);
        expect(fetch).toHaveBeenCalledTimes(1);
        const [url] = fetch.mock.calls[0];
        expect(url).toContain('/character?page=1');
        expect(url).not.toContain('name=');
    });
    it('incluye name en la query cuando se filtra', async () => {
        global.fetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: () => Promise.resolve({ info: {}, results: [] }),
        });
        await getCharacters({ page: 2, name: 'rick' });
        const [url] = fetch.mock.calls[0];
        expect(url).toContain('page=2');
        expect(url).toContain('name=rick');
    });
    it('codifica caracteres especiales en el name', async () => {
        global.fetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: () => Promise.resolve({ info: {}, results: [] }),
        });
        await getCharacters({ name: 'rick & morty' });
        const [url] = fetch.mock.calls[0];
        expect(url).toContain('name=rick+%26+morty');
    });
    it('lanza NOT_FOUND en 404 (búsqueda sin resultados)', async () => {
        global.fetch.mockResolvedValue({
            ok: false,
            status: 404,
            json: () => Promise.resolve({ error: 'There is nothing here' }),
        });
        await expect(getCharacters({ name: 'ZZZZ' })).rejects.toMatchObject({
            code: 'NOT_FOUND',
        });
    });
    it('lanza error genérico en 500', async () => {
        global.fetch.mockResolvedValue({
            ok: false,
            status: 500,
            statusText: 'Internal Server Error',
            json: async () => ({}),
        });
        await expect(getCharacters()).rejects.toThrow('HTTP 500');
    });
    it('propaga errores de red (fetch rechaza)', async () => {
        global.fetch.mockRejectedValue(new TypeError('Failed to fetch'));
        await expect(getCharacters()).rejects.toThrow('Failed to fetch');
    });
    it('lanza TIMEOUT si AbortSignal.timeout dispara', async () => {
        // Mockear AbortSignal.timeout para devolver un signal controlable
        const timeoutController = new AbortController();
        const timeoutSpy = vi
            .spyOn(AbortSignal, 'timeout')
            .mockReturnValue(timeoutController.signal);
        global.fetch.mockImplementation((_url, { signal }) => {
            return new Promise((_, reject) => {
                signal.addEventListener('abort', () => {
                    const err = new Error('The operation was aborted');
                    err.name = 'AbortError';
                    reject(err);
                });
            });
        });
        const promise = getCharacters();
        timeoutController.abort(); // simular que el timeout vence
        await expect(promise).rejects.toMatchObject({ code: 'TIMEOUT' });
        timeoutSpy.mockRestore();
    });
    it('respeta una señal de cancelación externa (re-lanza AbortError)', async () => {
        const controller = new AbortController();
        global.fetch.mockImplementation((_url, { signal }) => {
            return new Promise((_, reject) => {
                signal.addEventListener('abort', () => {
                    const err = new Error('The operation was aborted');
                    err.name = 'AbortError';
                    reject(err);
                });
            });
        });
        const promise = getCharacters({ signal: controller.signal });
        controller.abort();
        // Al ser cancelación externa, fetchFromApi re-lanza el AbortError original
        await expect(promise).rejects.toMatchObject({ name: 'AbortError' });
    });
});
describe('getCharacterById', () => {
    it('devuelve un personaje por ID', async () => {
        const mockCharacter = { id: 42, name: 'Mr. Meeseeks' };
        global.fetch.mockResolvedValue({
            ok: true,
            status: 200,
            json: () => Promise.resolve(mockCharacter),
        });
        const data = await getCharacterById(42);
        expect(data).toEqual(mockCharacter);
        const [url] = fetch.mock.calls[0];
        expect(url).toContain('/character/42');
    });
    it('lanza NOT_FOUND en 404 (ID inexistente)', async () => {
        global.fetch.mockResolvedValue({
            ok: false,
            status: 404,
            json: () => Promise.resolve({ error: 'Character not found' }),
        });
        await expect(getCharacterById(99999)).rejects.toMatchObject({
            code: 'NOT_FOUND',
        });
    });
    it('respeta cancelación externa', async () => {
        const controller = new AbortController();
        global.fetch.mockImplementation((_url, { signal }) => {
            return new Promise((_, reject) => {
                signal.addEventListener('abort', () => {
                    const err = new Error('The operation was aborted');
                    err.name = 'AbortError';
                    reject(err);
                });
            });
        });
        const promise = getCharacterById(1, { signal: controller.signal });
        controller.abort();
        await expect(promise).rejects.toMatchObject({ name: 'AbortError' });
    });
});