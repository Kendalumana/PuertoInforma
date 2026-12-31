import { useEffect } from 'react';
import { axiosPrivate } from '../api/axios';
import { encolarActividad, publicarResultadoMision } from '../api/saldoMisiones.js';

const recientes = new Map();
let apiPendiente = 0;

function nuevoIntento() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    return Array.from(bytes, (b,i) => ([4,6,8,10].includes(i) ? '-' : '') + b.toString(16).padStart(2,'0')).join('');
}

export function reportarEvento(evento, referencia = null, intento = null) {
    const id = localStorage.getItem('usuarioId');
    const vigente = () => id && id === localStorage.getItem('usuarioId') && localStorage.getItem('token');
    if (!vigente()) return;
    const clave = [id, evento, referencia].join(':');
    const ahora = Date.now();
    if (!intento && ahora - (recientes.get(clave) ?? 0) < 500) return;
    recientes.set(clave, ahora);
    const body = { evento, referencia, intento: intento || nuevoIntento() };
    const avisar = (tipo, detail) => window.dispatchEvent(new CustomEvent('meaple:' + tipo, { detail }));
    return encolarActividad(async () => {
        if (!vigente()) return;
        try {
            const { data } = await axiosPrivate.post('/mision/evento', body, { timeout: 12000 });
            if (!vigente()) return;
            if (!Array.isArray(data.premios)) throw new Error('Respuesta inválida');
            publicarResultadoMision(id, data, data.premios.map(premio => ({ ...premio, evento })), avisar);
        } catch (error) {
            if (error.response?.status === 404) {
                if (Date.now() < apiPendiente && !intento) return;
                apiPendiente = Date.now() + 60000;
            }
            if (vigente()) avisar('reintentar', { ...body, id, fallo: true });
        }
    });
}

// Solo se cuenta una consulta cuando se llegó a presentar contenido.
export function useConsulta(evento, referencia, dia) {
    useEffect(() => {
        if (!referencia) return;
        const timer = setTimeout(() => reportarEvento(evento, referencia), 350);
        return () => clearTimeout(timer);
    }, [evento, referencia, dia]);
}
