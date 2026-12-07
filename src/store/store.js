// src/store/store.js

export function createStore(initialState = {}) {
    let state = { ...initialState };       // estado privado (closure)
    const subscribers = new Set();         // observadores

    function getState() {
        return state;                        // referencia — las vistas NO deben mutar
    }

    function setState(partial) {
        const next = typeof partial === 'function' ? partial(state) : partial;
        state = { ...state, ...next };       // fusión superficial
        subscribers.forEach((subscriber) => subscriber(state));
    }

    function subscribe(subscriber) {
        subscribers.add(subscriber);
        return function unsubscribe() {      // cleanup para el router
            subscribers.delete(subscriber);
        };
    }

    return { getState, setState, subscribe };
}