// tests/components/characterCard.test.js
import { describe, it, expect, vi, beforeEach } from 'vitest';
// Mock del store: solo necesitamos isFavorite
vi.mock('../../src/store/index.js', () => ({
    isFavorite: vi.fn(),
}));
import { createCharacterCard } from '../../src/components/characterCard.js';
import { isFavorite } from '../../src/store/index.js';
describe('createCharacterCard', () => {
    const RICK = {
        id: 1,
        name: 'Rick Sanchez',
        image: 'https://rickandmortyapi.com/api/character/avatar/1.jpeg',
        status: 'Alive',
        species: 'Human',
    };
    beforeEach(() => {
        vi.clearAllMocks();
        isFavorite.mockReturnValue(false);
    });
    // --- Estructura ---
    it('crea un <article> con clases y atributos de role', () => {
        const card = createCharacterCard(RICK);
        expect(card.tagName).toBe('ARTICLE');
        expect(card.className).toBe('character-card');
        expect(card.dataset.id).toBe('1');
        expect(card.getAttribute('role')).toBe('listitem');
    });
    it('la navegación es un <a data-link> real (no article clickeable)', () => {
        const card = createCharacterCard(RICK);
        const link = card.querySelector('a.character-card-link');
        expect(link).not.toBeNull();
        expect(link.getAttribute('href')).toBe('/character/1');
        expect(link.hasAttribute('data-link')).toBe(true);
        expect(link.textContent).toContain('Rick Sanchez');
        expect(link.querySelector('h2').textContent).toBe('Rick Sanchez');
        // Sin aria-label a propósito: el texto visible es el nombre accesible (WCAG 2.5.3)
        expect(link.hasAttribute('aria-label')).toBe(false);
    });
    it('la imagen tiene src, alt y loading="lazy"', () => {
        const card = createCharacterCard(RICK);
        const img = card.querySelector('img');
        expect(img.src).toBe(RICK.image);
        expect(img.alt).toBe('Imagen de Rick Sanchez');
        expect(img.loading).toBe('lazy');
    });
    it('renderiza nombre y status con textContent', () => {
        const card = createCharacterCard(RICK);
        const name = card.querySelector('h2');
        const status = card.querySelector('p');
        expect(name.textContent).toBe('Rick Sanchez');
        expect(status.textContent).toBe('Alive - Human');
    });
    // --- Accesibilidad estructural (Día 2 Semana 10) ---
    it('el botón de favorito es hermano del enlace, no hijo', () => {
        const card = createCharacterCard(RICK);
        const link = card.querySelector('a.character-card-link');
        const btn = card.querySelector('button.favorite-btn');
        expect(btn).not.toBeNull();
        expect(link.contains(btn)).toBe(false);
        expect(btn.parentElement).toBe(card);
    });
    // --- Estado del botón de favorito ---
    it('muestra ☆ y aria-pressed=false cuando no es favorito', () => {
        isFavorite.mockReturnValue(false);
        const card = createCharacterCard(RICK);
        const btn = card.querySelector('button.favorite-btn');
        expect(btn.textContent).toBe('☆');
        expect(btn.getAttribute('aria-pressed')).toBe('false');
        expect(btn.getAttribute('aria-label')).toBe('☆ Marcar Rick Sanchez como favorito');
    });
    it('muestra ★ y aria-pressed=true cuando es favorito', () => {
        isFavorite.mockReturnValue(true);
        const card = createCharacterCard(RICK);
        const btn = card.querySelector('button.favorite-btn');
        expect(btn.textContent).toBe('★');
        expect(btn.getAttribute('aria-pressed')).toBe('true');
        expect(btn.getAttribute('aria-label')).toBe('★ Marcar Rick Sanchez como favorito');
    });
    it('el botón tiene aria-label con el nombre del personaje y el símbolo visible', () => {
        const card = createCharacterCard(RICK);
        const btn = card.querySelector('button.favorite-btn');
        expect(btn.getAttribute('aria-label')).toBe('☆ Marcar Rick Sanchez como favorito');
    });
    it('el botón tiene data-action y data-id para event delegation', () => {
        const card = createCharacterCard(RICK);
        const btn = card.querySelector('button.favorite-btn');
        expect(btn.dataset.action).toBe('toggle-favorite');
        expect(btn.dataset.id).toBe('1');
    });
    // --- Seguridad (XSS) ---
    it('escapa el nombre del personaje (no parsea HTML)', () => {
        const malicious = { ...RICK, name: '<img src=x onerror=alert(1)>' };
        const card = createCharacterCard(malicious);
        const name = card.querySelector('h2');
        expect(name.textContent).toBe('<img src=x onerror=alert(1)>');
        expect(name.children.length).toBe(0); // no hay <img> real dentro
    });
    it('escapa el status y species también', () => {
        const malicious = { ...RICK, status: '<script>x</script>', species: '<b>bold</b>' };
        const card = createCharacterCard(malicious);
        const status = card.querySelector('p');
        expect(status.textContent).toBe('<script>x</script> - <b>bold</b>');
        expect(status.querySelector('script')).toBeNull();
        expect(status.querySelector('b')).toBeNull();
    });
});