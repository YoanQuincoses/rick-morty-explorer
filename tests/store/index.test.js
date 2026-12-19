// tests/store/index.test.js

import { describe, it, expect, vi, beforeEach } from 'vitest';

// Referencias estables antes de los vi.mock factories.
// Sobreviven a vi.resetModules().

const { mockLoad, mockSave, mockAnnounce } = vi.hoisted(() => ({
    mockLoad: vi.fn(),
    mockSave: vi.fn(),
    mockAnnounce: vi.fn(),
}));
vi.mock('../../src/services/storage.js', () => ({
    load: mockLoad,
    save: mockSave,
}));
vi.mock('../../src/utils/a11y.js', () => ({
    announce: mockAnnounce,
}));
const RICK = {
    id: 1,
    name: 'Rick Sanchez',
    image: 'https://rick.jpg',
    status: 'Alive',
    species: 'Human',
    // Campos extra que NO deben guardarse en favoritos:
    origin: { name: 'Earth' },
    location: { name: 'Citadel' },
    episode: ['https://ep1', 'https://ep2'],
};
describe('store/index.js (singleton + acciones)', () => {
    beforeEach(() => {
        vi.resetModules();
        mockLoad.mockReset();
        mockSave.mockReset();
        mockAnnounce.mockReset();
        // Por defecto, load devuelve el fallback (estado vacío)
        mockLoad.mockImplementation((_key, fallback) => fallback);
    });
    it('hidrata favorites desde localStorage al importar', async () => {
        const savedFavorites = [{ id: 99, name: 'Morty', image: 'm.jpg', status: 'Alive', species: 'Human' }];
        mockLoad.mockReturnValueOnce(savedFavorites);
        const { store } = await import('../../src/store/index.js');
        expect(store.getState().favorites).toEqual(savedFavorites);
        expect(mockLoad).toHaveBeenCalledWith('favorites', []);
    });
    it('arranca con favorites vacío si localStorage falla (fallback)', async () => {
        // mockLoad por defecto devuelve fallback ([])
        const { store } = await import('../../src/store/index.js');
        expect(store.getState().favorites).toEqual([]);
    });
    it('isFavorite devuelve true si el id está en favoritos', async () => {
        mockLoad.mockReturnValueOnce([
            { id: 1, name: 'Rick', image: 'r.jpg', status: 'Alive', species: 'Human' },
        ]);
        const { isFavorite } = await import('../../src/store/index.js');
        expect(isFavorite(1)).toBe(true);
        expect(isFavorite(999)).toBe(false);
    });
    it('toggleFavorite añade un personaje nuevo, persiste y anuncia', async () => {
        const { store, toggleFavorite } = await import('../../src/store/index.js');
        toggleFavorite(RICK);
        const favorites = store.getState().favorites;
        expect(favorites).toHaveLength(1);
        // Solo los 5 campos esperados: sin origin, location ni episode
        expect(favorites[0]).toEqual({
            id: 1,
            name: 'Rick Sanchez',
            image: 'https://rick.jpg',
            status: 'Alive',
            species: 'Human',
        });
        expect(favorites[0]).not.toHaveProperty('origin');
        expect(favorites[0]).not.toHaveProperty('location');
        expect(favorites[0]).not.toHaveProperty('episode');
        expect(mockSave).toHaveBeenCalledWith('favorites', favorites);
        expect(mockAnnounce).toHaveBeenCalledWith('Rick Sanchez añadido a favoritos.');
    });
    it('toggleFavorite elimina un personaje existente, persiste y anuncia', async () => {
        mockLoad.mockReturnValueOnce([
            { id: 1, name: 'Rick Sanchez', image: 'https://rick.jpg', status: 'Alive', species: 'Human' },
        ]);
        const { store, toggleFavorite } = await import('../../src/store/index.js');
        toggleFavorite(RICK);
        expect(store.getState().favorites).toEqual([]);
        expect(mockSave).toHaveBeenCalledWith('favorites', []);
        expect(mockAnnounce).toHaveBeenCalledWith('Rick Sanchez eliminado de favoritos.');
    });
    it('toggleFavorite notifica a los suscriptores del store', async () => {
        const { store, toggleFavorite } = await import('../../src/store/index.js');
        const listener = vi.fn();
        store.subscribe(listener);
        toggleFavorite(RICK);
        expect(listener).toHaveBeenCalledTimes(1);
        expect(listener).toHaveBeenCalledWith(
            expect.objectContaining({ favorites: expect.any(Array) })
        );
    });
    it('toggleFavorite no muta el array anterior (inmutabilidad)', async () => {
        const { store, toggleFavorite } = await import('../../src/store/index.js');
        const before = store.getState().favorites;
        toggleFavorite(RICK);
        const after = store.getState().favorites;
        expect(after).not.toBe(before); // nuevo array
        expect(before).toEqual([]);     // el anterior intacto
    });
    it('dos toggles seguidos sobre el mismo personaje dejan el estado vacío', async () => {
        const { store, toggleFavorite } = await import('../../src/store/index.js');
        toggleFavorite(RICK); // añade
        toggleFavorite(RICK); // quita
        expect(store.getState().favorites).toEqual([]);
        expect(mockSave).toHaveBeenCalledTimes(2);
        expect(mockAnnounce).toHaveBeenNthCalledWith(1, 'Rick Sanchez añadido a favoritos.');
        expect(mockAnnounce).toHaveBeenNthCalledWith(2, 'Rick Sanchez eliminado de favoritos.');
    });
});