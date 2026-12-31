import { reportarEvento } from '../hooks/useEventoMision';
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { destinoMision } from '../api/destinos';
import { axiosPrivate } from '../api/axios';

function LectorQR() {
    const [mensaje, setMensaje] = useState('');
    const [ocupado, setOcupado] = useState(false);
    const [listo, setListo] = useState(false);

    async function leer(event) {
        const archivo = event.target.files?.[0];
        event.target.value = '';
        if (!archivo || ocupado) return;
        const usuarioId = localStorage.getItem('usuarioId');
        setOcupado(true);
        setMensaje('Leyendo código…');
        let imagen;
        try {
            imagen = await createImageBitmap(archivo);
            const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
            const [codigo] = await detector.detect(imagen);
            if (!codigo?.rawValue || codigo.rawValue.length > 255) {
                setMensaje('No se reconoce el QR. Acercate e intentá otra vez.');
                return;
            }
            if (usuarioId !== localStorage.getItem('usuarioId')) return;
            await axiosPrivate.post('/visita/escanear', { usuarioId, tokenQr: codigo.rawValue });
            reportarEvento('qr_escanear');
            setListo(true);
            setMensaje('Visita registrada. Revisá tu saldo en el perfil.');
        } catch (error) {
            setMensaje(error.response?.status === 429 ? 'Este QR ya se registró recientemente.' :
                'No se pudo validar el QR. Comprobá el código y tu conexión.');
        } finally {
            imagen?.close();
            setOcupado(false);
        }
    }

    if (!window.BarcodeDetector) return <p>Este dispositivo no admite el lector QR.</p>;
    return <>
        {!listo && <label>Tomá una foto del QR
            <input type="file" capture="environment" accept="image/*" disabled={ocupado} onChange={leer} />
        </label>}
        <span role="status">{mensaje}</span>
    </>;
}

function Indicacion({ destino, titulo }) {
    const [visible, setVisible] = useState(true);
    const { selector, evento, ayuda } = destino;
    useEffect(() => {
        if (!visible || !selector) return;
        let elemento;
        const buscar = () => {
            elemento = document.querySelector(selector);
            if (!elemento) return;
            observer.disconnect();
            elemento.classList.add('objetivo-mision');
            elemento.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            if (elemento.matches('input')) elemento.focus({ preventScroll: true });
        };
        const observer = new MutationObserver(buscar);
        observer.observe(document.body, { childList: true, subtree: true });
        buscar();
        const timer = setTimeout(() => setVisible(false), 8500);
        const terminar = e => {
            if (e.detail.evento === evento) setVisible(false);
        };
        const ocultar = () => setVisible(false);
        elemento?.addEventListener('click', ocultar);
        window.addEventListener('meaple:confirmada', terminar);
        return () => {
            clearTimeout(timer);
            observer.disconnect();
            elemento?.removeEventListener('click', ocultar);
            elemento?.classList.remove('objetivo-mision');
            window.removeEventListener('meaple:confirmada', terminar);
        };
    }, [selector, visible, evento]);

    if (!visible || evento === 'foto_subir') return null;
    return <aside className="indicacion-mision">
        <button type="button" aria-label="Cerrar ayuda" onClick={() => setVisible(false)}><X size={18} /></button>
        <strong>{titulo}</strong>
        {evento === 'qr_escanear' ? <LectorQR /> : <p>{ayuda}</p>}
    </aside>;
}

export default function ObjetivoMision() {
    const { key, state } = useLocation();
    const destino = destinoMision({ evento: state?.objetivo });
    if (state?.lugarId && state.objetivo !== 'qr_escanear') return null;
    return destino && <Indicacion key={key} destino={destino} titulo={state.titulo} />;
}
