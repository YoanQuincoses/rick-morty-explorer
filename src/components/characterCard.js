// src/components/characterCard.js

import { isFavorite } from '../store/index.js';

/**
Crea una tarjeta de personaje de forma segura (createElement + textContent).
@param {object} character - Objeto con id, name, image, status, species.
@returns {HTMLElement}
*/

export function createCharacterCard(character) {
    const card = document.createElement('article');
    card.className = 'character-card';
    card.setAttribute('role', 'listitem');
    card.dataset.id = character.id;
    card.dataset.action = 'navigate';  // para event delegation
    
    const img = document.createElement('img');
    img.src = character.image;
    img.alt = `Imagen de ${character.name}`;
    img.loading = 'lazy';
    card.appendChild(img);
    
    const info = document.createElement('div');
    info.className = 'character-info';
    
    const name = document.createElement('h2');
    name.textContent = character.name;
    info.appendChild(name);
    
    const status = document.createElement('p');
    status.textContent = `${character.status} - ${character.species}`;
    info.appendChild(status);
    card.appendChild(info);

    // Botón de favorito
    const favBtn = document.createElement('button');
    favBtn.className = 'favorite-btn';
    favBtn.dataset.action = 'toggle-favorite';
    favBtn.dataset.id = character.id;
    favBtn.setAttribute('aria-pressed', String(isFavorite(character.id)));
    favBtn.setAttribute('aria-label', `Marcar ${character.name} como favorito`);
    favBtn.textContent = isFavorite(character.id) ? '★' : '☆';
    card.appendChild(favBtn);
    return card;
}