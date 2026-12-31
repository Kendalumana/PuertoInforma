import { reportarEvento } from '../hooks/useEventoMision';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronRight, Trophy, X } from 'lucide-react';
import { axiosPrivate } from '../api/axios';
import { accionGuia, crearRegistro, claveGuia } from '../api/guia';
import { duracionAvisoMision, publicarResultadoMision } from '../api/saldoMisiones.js';
import '../styles/Premios.css';

export default function AvisosMisiones() {
    const [cola, setCola] = useState([]);
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const actual = cola[0];
    const id = localStorage.getItem('token') ? localStorage.getItem('usuarioId') : null;

    useEffect(() => {
        const registrar = crearRegistro(
            async body => (await axiosPrivate.post('/mision/induccion', body, { timeout: 12000 })).data,
            (estado, detail) => {
                window.dispatchEvent(new CustomEvent('meaple:' + estado, { detail }));
                if (estado === 'confirmada') {
                    publicarResultadoMision(detail.id, detail, detail.xp > 0 ? [detail] : [], (tipo, detail) =>
                        window.dispatchEvent(new CustomEvent('meaple:' + tipo, { detail })));
                }
                if (estado === 'fallo' && localStorage.getItem(claveGuia(detail.id)) !== detail.evento) {
                    setCola(prev => [...prev, { ...detail, fallo: true }]);
                }
            }
        );
        const recibir = e => registrar(e.detail);
        const encolar = ({ detail }) => setCola(prev => [...prev, detail]);
        window.addEventListener('meaple:accion', recibir);
        window.addEventListener('meaple:premio', encolar);
        window.addEventListener('meaple:reintentar', encolar);
        return () => {
            window.removeEventListener('meaple:accion', recibir);
            window.removeEventListener('meaple:premio', encolar);
            window.removeEventListener('meaple:reintentar', encolar);
        };
    }, []);

    useEffect(() => {
        if (!actual) return;
        const duracion = duracionAvisoMision(actual, id);
        if (duracion === null) return;
        const timer = setTimeout(() => setCola(prev => prev.filter(item => item !== actual)), duracion);
        return () => clearTimeout(timer);
    }, [actual, id]);

    if (!actual || actual.id !== id || !localStorage.getItem('token')) return null;
    const cerrar = () => setCola(prev => prev.filter(item => item !== actual));
    function abrir() {
        cerrar();
        if (actual.fallo) {
            if (actual.intento) return reportarEvento(actual.evento, actual.referencia, actual.intento);
            accionGuia(actual.evento, actual.categoriaId, id);
            return;
        }
        navigate('/perfil', { replace: pathname === '/perfil', state: { premio: actual, instante: Date.now() } });
    }

    return (
        <div className="aviso-mision" key={actual.misionId ?? actual.evento} role="status">
            <button className="aviso-abrir" onClick={abrir} type="button">
                <Trophy size={22} aria-hidden="true" />
                <span><small>{actual.fallo ? 'No se pudo guardar' : '¡Misión completada!'}</small>
                    {actual.fallo ? 'Tocá para reintentar' : actual.titulo}</span>
                {!actual.fallo && <strong>+{actual.xp} XP</strong>}
                <ChevronRight size={16} aria-hidden="true" />
            </button>
            <button type="button" aria-label="Cerrar aviso" onClick={cerrar}><X size={16} /></button>
        </div>
    );
}
