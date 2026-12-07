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