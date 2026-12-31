import { reportarEvento } from '../hooks/useEventoMision';
import { useState } from 'react';
import { latLng } from 'leaflet';
import { axiosPrivate } from '../api/axios';

export default function RegistrarVisita({ lugar }) {
    const [estado, setEstado] = useState('');
    const [mensaje, setMensaje] = useState('');
    async function registrar() {
        const usuario = localStorage.getItem('usuarioId');
        if (!usuario || !navigator.geolocation) {
            setMensaje('Necesitás una sesión y acceso a tu ubicación.');
            return;
        }
        setEstado('consultando');
        setMensaje('Comprobando tu posición…');
        try {
            const { coords } = await new Promise((resolve, reject) =>
                navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 12000 }));
            const distancia = latLng(coords.latitude, coords.longitude).distanceTo([lugar.latitud, lugar.longitud]);
            if (coords.accuracy > 100 || distancia > 100) {
                setMensaje(coords.accuracy > 100 ? 'Esperá una señal GPS más precisa.' : 'Acercate a menos de 100 m del lugar.');
                setEstado('');
                return;
            }
            if (usuario !== localStorage.getItem('usuarioId')) return;
            const { data } = await axiosPrivate.get('/perfil/usuario/' + usuario);
            if (usuario !== localStorage.getItem('usuarioId') || !data.id) return;
            await axiosPrivate.post('/mision/visitar/' + data.id + '/' + lugar.id);
            reportarEvento('checkin', lugar.id);
            setEstado('registrada');
            setMensaje('Visita registrada. Podés revisar el saldo en tu perfil.');
        } catch (error) {
            setEstado('');
            setMensaje(error.response?.data === 'Ya visitaste este lugar' ? 'Ya registraste este lugar.' :
                'No se pudo registrar la visita. Revisá el permiso de ubicación y tu conexión.');
        }
    }
    return <div className="mision-destino">
        <button type="button" disabled={Boolean(estado)} onClick={registrar}>Registrar visita con GPS</button>
        <small role="status">{mensaje || 'Acercate a menos de 100 m. Se registra una visita por lugar.'}</small>
    </div>;
}
