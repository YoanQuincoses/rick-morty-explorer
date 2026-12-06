// src/services/api.js

const BASE_URL = 'https://rickandmortyapi.com/api';

/**
    Realiza una petición fetch con manejo de errores y cancelación.
    * @param {string} endpoint - La ruta a consultar (ej. '/character').
    * @param {object} options - Opciones adicionales.
    * @param {AbortSignal} [options.signal] - Señal externa para cancelar la petición.
    * @returns {Promise<any>} - Los datos en formato JSON.
    * @throws {Error} - Lanza un error con un mensaje descriptivo.
    */

async function fetchFromApi(endpoint, { signal } = {}) {
    // 1. Combinar señal externa con un timeout de 8 segundos
    const timeoutSignal = AbortSignal.timeout(8000);
    const combinedSignal = signal
        ? AbortSignal.any([signal, timeoutSignal])
        : timeoutSignal;
    try {
        const response = await fetch(`${BASE_URL}${endpoint}`, {signal: combinedSignal,});
        // 2. fetch NO rechaza en errores HTTP (404, 500). Hay que comprobarlo.
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            // La API de Rick & Morty devuelve un 404 para búsquedas sin resultados.
            // Lo tratamos como un caso especial para que la UI muestre "vacío".
            if (response.status === 404) {
                const err = new Error('No results');
                err.code = 'NOT_FOUND';
                err.data = errorData;
                throw err;
            }
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        return await response.json();
    } catch (error) {
        // 3. Manejo específico de errores de cancelación y timeout.
        if (error.name === 'AbortError') {
            // Si la señal externa ya estaba abortada, es una cancelación intencional.
            if (signal?.aborted) {
                throw error; // Re-lanzar para que la vista lo ignore.
            }
            // Si no, fue nuestro timeout.
            const timeoutError = new Error('Request timed out');
            timeoutError.code = 'TIMEOUT';
            throw timeoutError;
        }
        // 4. Re-lanzar otros errores (red, parseo, etc.) para que la vista los muestre.
        throw error;
    }
}

/**
    Obtiene una lista paginada de personajes.
    * @param {object} params - Parámetros de la consulta.
    * @param {number} [params.page=1] - Número de página.
    * @param {string} [params.name] - Filtro por nombre.
    * @param {AbortSignal} [params.signal] - Señal para cancelar.
    */
export async function getCharacters({ page = 1, name, signal } = {}) {
    const params = new URLSearchParams({ page });
    if (name) params.append('name', name);
    return fetchFromApi(`/character?${params.toString()}`, { signal });
}

/**
    Obtiene un personaje por su ID.
    * @param {number|string} id - El ID del personaje.
    * @param {AbortSignal} [signal] - Señal para cancelar.
    */
export async function getCharacterById(id, { signal } = {}) {
    return fetchFromApi(`/character/${id}`, { signal });
}