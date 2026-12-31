/** Comparte la misma promesa entre la precarga y React.lazy. */
export function cargaCompartida(importar) {
    let pendiente;
    return () => {
        if (!pendiente) pendiente = Promise.resolve().then(importar).catch(error => {
            pendiente = undefined;
            throw error;
        });
        return pendiente;
    };
}

const rutas = {
    '/': cargaCompartida(() => import('../components/MapaView.jsx')),
    '/buses': cargaCompartida(() => import('../components/PaginaBuses.jsx')),
    '/ferry': cargaCompartida(() => import('../components/PaginaFerry.jsx')),
    '/noticias': cargaCompartida(() => import('../components/PaginaNoticias.jsx')),
    '/comunidad': cargaCompartida(() => import('../components/PaginaComunidad.jsx')),
    '/descargar': cargaCompartida(() => import('../components/PaginaDescargar.jsx')),
};

export function obtenerCarga(ruta) {
    return rutas[ruta.startsWith('/comunidad/') ? '/comunidad' : ruta];
}

export function permitePrecarga(conexion) {
    return !conexion?.saveData && !['slow-2g', '2g'].includes(conexion?.effectiveType);
}

export function precargarRuta(ruta) {
    return obtenerCarga(ruta)?.().catch(() => {});
}

// Una descarga a la vez, solo cuando el navegador está libre.
export function precargarEnReposo(actual) {
    if (!permitePrecarga(navigator.connection)) return () => {};
    const orden = ['/','/buses','/ferry','/comunidad','/noticias'].filter(ruta => ruta !== actual);
    let cancelada = false;
    let temporizador;
    let idle;
    const siguiente = () => {
        if (cancelada || !orden.length) return;
        if (document.visibilityState === 'hidden') return;
        const cargar = async () => {
            if (cancelada || document.visibilityState === 'hidden') return;
            await precargarRuta(orden.shift());
            if (!cancelada) temporizador = window.setTimeout(siguiente, 250);
        };
        if (window.requestIdleCallback) idle = window.requestIdleCallback(cargar, { timeout: 2000 });
        else temporizador = window.setTimeout(cargar, 300);
    };
    temporizador = window.setTimeout(siguiente, 900);
    return () => {
        cancelada = true;
        window.clearTimeout(temporizador);
        if (idle !== undefined) window.cancelIdleCallback?.(idle);
    };
}
