//src/utils/a11y.js
export function announce(message) {
    const el = document.getElementById('sr-announcer');
    if (!el) return;
    // Limpiar y reescribir en el siguiente frame para que el lector re-anuncie
    // Incluso si el mensaje es identico al anterior.
    el.textContent = '';
    requestAnimationFrame(() => {el.textContent = message});
}