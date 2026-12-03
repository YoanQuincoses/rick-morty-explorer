// src/store/store.js
console.log("Store");
console.log("*********************************************************");

export function createStore(initialState = {}) {
    console.log("createStore(initialState): ", initialState);
    console.log("*********************************************************");
    let state = { ...initialState };       // estado privado (closure)
    const subscribers = new Set();         // observadores

    function getState() {
        console.log("Store.getState()");
        console.log("*********************************************************");
        return state;                        // referencia — las vistas NO deben mutar
    }

    function setState(partial) {
        console.log("Store.setState(partial) : ", partial);
        console.log("*********************************************************");
        const next = typeof partial === 'function' ? partial(state) : partial;
        state = { ...state, ...next };       // fusión superficial
        subscribers.forEach((subscriber) => subscriber(state));
    }

    function subscribe(subscriber) {
        console.log("Store.subscribe (subscriber) : ", subscriber);
        console.log("*********************************************************");
        subscribers.add(subscriber);
        return function unsubscribe() {      // cleanup para el router
            subscribers.delete(subscriber);
        };
    }

    return { getState, setState, subscribe };
}