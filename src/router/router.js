//src/router/router.js
//Funcion del bloque:
//1-Prepara cajas privadas para guardar el estado(routes, container, etc.).
//2-Recibe la configuracion de main.js.
//3-Guarda el contenedor HTML(#app) y la funcion de 404.
//4-Traduce las rutas de texto a Regex para que el navegador las entienda rapido.
//5-Pone los listeners para click y botones del navegador.
//6-Mira en que URL esta el usuario ahora mismo y pinta la vista correspondiente.
console.log("Router");
console.log("*********************************************************");
//Estado interno del modulo (Closure - Seman 2)
let routes = [];                 //Lista de las rutas traducidas a RegExp por normalizeRoute
let notFoundHandler = null;      //Guarda la funcion que dibuja la pantalla de error 404 pasada desde main.js
let container = null;            //Guarda el elemento del DOM donde se pinta todo(<div id="app">).
let currentCleanup = null;       //Evita Memory Leaks; 

export function createRouter(routeConfig, options = {}) {
    console.log("createRoute(routeConfig, options):", routeConfig ,"|", options);
    console.log("*********************************************************");
    // 1.Guardar configuracion
    container = options.container ?? document.querySelector('#app');
    notFoundHandler = options.notFound ?? ((el) => {
        el.textContent = '404 - Pagina no encontrada';
    });
    routes = routeConfig.map(normalizeRoute);

    // 2. Registrar listeners globales (una sola vez)
    document.addEventListener("click", handleDocumentClick);
    window.addEventListener("popstate", handlePopState);

    // 3. Resolver la ruta inicial (recarga o primer acceso)
    resolve(window.location.pathname, window.location.search);
    //pathname es un string que contiene la ruta de la URL (ej. /character/2)
    //search es un string que contiene los parametros de filtrado o busqueda de la URL (ej. ?q=rick&page=2)
}

//--------------------------------------------------------------------------------------

function normalizeRoute(route) {
    console.log("normalizeRoute:", `route: ${route}`);
    console.log("*********************************************************");
    //route = {path: '/character/:id', handler: renderDetail}
    const keys = [];
    const pattern = (route.path
        .replace(/\/+$/, '') || '/')             //quitar trailing slash (/character/1/ 'n /character/1)
        .replace(/:([^/]+)/g, (_, key) => {     //convertir :id en grupo de captura
            keys.push(key);                     //guardar el nombre del param
            return '([^/]+)';                    //captura cualquier cosa excepto /
        });       
    const regex = new RegExp(`^${pattern}$`);   //anclar inicio y fin
    console.log("normalizeRoute: return : ", { ...route, regex, keys });
    console.log("*********************************************************");
    return { ...route, regex, keys };
}

//-------------------------------------------------------------------------------------

function matchRoute(pathname) {
    console.log("matchRoute(pathname) :", pathname);
    console.log("*********************************************************");
    const path = pathname.replace(/\/+$/, '') || '/';
    
    for (const route of routes){
        const result = path.match(route.regex);
        if(!result) continue;
        const params = {};
        route.keys.forEach((key, index) => {
            params[key] = decodeURIComponent(result[index + 1]);
        });
        console.log("return (matchRoute): ", {route, params});
        console.log("*********************************************************");
        return {route, params};
    }
    console.log("return (matchRoute): NULL");
    console.log("*********************************************************");
    return null;
}

//--------------------------------------------------------------------------------------

function parseQuery(search) {
    console.log("parseQuery (search) : ", search);
    console.log("*********************************************************");
    return Object.fromEntries(new URLSearchParams(search));
}

//--------------------------------------------------------------------------------------

function resolve(pathname, search) {
    console.log("resolve (pathname, search) : ", pathname," | ", search);
    console.log("*********************************************************");
    // 1. Limpiar la vista anterior (desuscripciones, listeners, fetch en vuelo)
    if (typeof currentCleanup === 'function') {
        currentCleanup();
        currentCleanup = null;
    }
    container.innerHTML = '';
    const query = parseQuery(search);
    const found = matchRoute(pathname);
    
    // 2. Ejecutar el handler correspondiente
    const result = found
    ? found.route.handler(container, { params: found.params, query })
    : notFoundHandler(container, { params: {}, query });
    
    // 3. Guardar cleanup para la próxima navegación
    if (typeof result === 'function') {
        currentCleanup = result;
    }
}

//-------------------------------------------------------------------------------------

function handlePopState() {
    console.log("handlePopState ()");
    console.log("*********************************************************");
    resolve(window.location.pathname, window.location.search);
}

//-------------------------------------------------------------------------------------

function handleDocumentClick(event) {
    console.log("handleDocumentClick (event) : ", event);
    console.log("*********************************************************");
    // Ignorar clicks que no son navegación SPA
    if (event.defaultPrevented) return;                    // otro handler ya lo manejó
    if (event.button !== 0) return;                        // solo click izquierdo
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; // permitir abrir en nueva pestaña
    const link = event.target.closest('a[data-link]');
    if (!link) return;                                     // no es un link SPA
    if (link.target && link.target !== '_self') return;    // target="_blank" → no interceptar
    if (link.origin !== window.location.origin) return;    // link externo → no interceptar
    event.preventDefault();                                // evitar recarga de página
    navigate(link.pathname + link.search);
}

//-------------------------------------------------------------------------------------

export function navigate(path) {
    console.log("navigate(path) : ", path);
    console.log("*********************************************************");

    const url = new URL(path, window.location.origin);
    // No navegar si ya estamos ahí (evita renders innecesarios)
    if (url.pathname === window.location.pathname && url.search === window.location.search) {
        return;
    }
    history.pushState({}, '', url.pathname + url.search);
    resolve(url.pathname, url.search); // pushState NO dispara popstate
}
//-------------------------------------------------------------------------------------