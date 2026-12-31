import { encolarActividad } from './saldoMisiones.js';

export const claveGuia = id => 'meaple:guia:' + id;
export const iniciales = {
    perfil_ver: { codigo: 'N1-01', titulo: 'Primer Vistazo' },
    perfil_avatar: { codigo: 'N1-02', titulo: 'Mi Cara' },
    mapa_filtro_categoria: { codigo: 'N1-06', titulo: 'Categorías' },
};

export function activarGuia() {
    const id = localStorage.getItem('usuarioId');
    if (id && !localStorage.getItem(claveGuia(id))) localStorage.setItem(claveGuia(id), 'bienvenida');
}

export function siguientePaso(id) {
    return Object.keys(iniciales).find(evento => !localStorage.getItem(claveGuia(id) + ':' + evento)) ?? 'fin';
}

export function accionGuia(evento, categoriaId, id = localStorage.getItem('usuarioId')) {
    if (id && id === localStorage.getItem('usuarioId') && localStorage.getItem('token') && Object.hasOwn(iniciales, evento)) {
        window.dispatchEvent(new CustomEvent('meaple:accion', { detail: { evento, categoriaId, id } }));
    }
}

// Serializar las acciones para que un saldo anterior no sobreescriba uno más reciente.
export function crearRegistro(enviar, avisar) {
    let cola = Promise.resolve();
    const vigentes = new Set();
    return function registrar({ evento, categoriaId, id }) {
        const clave = claveGuia(id) + ':' + evento;
        const vigente = () => id === localStorage.getItem('usuarioId') && localStorage.getItem('token');
        if (!vigente() || !Object.hasOwn(iniciales, evento) || vigentes.has(clave)) return cola;
        vigentes.add(clave);
        cola = encolarActividad(async () => {
            if (!vigente()) {
                vigentes.delete(clave);
                return;
            }
            const accion = { evento, categoriaId, id };
            avisar('guardando', accion);
            let data;
            try {
                data = await enviar({ evento, categoriaId });
                if (![data?.xp, data?.experienciaXp, data?.puntosTotales].every(Number.isFinite)) throw new Error();
            } catch {
                vigentes.delete(clave);
                if (vigente()) avisar('fallo', accion);
                return;
            }
            if (!vigente()) {
                vigentes.delete(clave);
                return;
            }
            localStorage.setItem(clave, '1');
            avisar('confirmada', { ...accion, ...iniciales[evento], ...data });
        });
        return cola;
    };
}
