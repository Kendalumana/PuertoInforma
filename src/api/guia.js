export const claveGuia = id => 'meaple:guia:' + id;

export function activarGuia() {
    const id = localStorage.getItem('usuarioId');
    if (id && !localStorage.getItem(claveGuia(id))) localStorage.setItem(claveGuia(id), 'bienvenida');
}

export function accionGuia(evento, categoriaId, id = localStorage.getItem('usuarioId')) {
    if (id && localStorage.getItem(claveGuia(id)) === evento) {
        window.dispatchEvent(new CustomEvent('meaple:accion', { detail: { evento, categoriaId, id } }));
    }
}
