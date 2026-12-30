import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Compass, UserRound, MapPin, CheckCircle2 } from 'lucide-react';
import { axiosPrivate } from '../api/axios';
import { claveGuia, accionGuia } from '../api/guia';
import '../styles/GuiaInicial.css';

const pasos = {
    bienvenida: { icono: Compass, titulo: '¡Te damos la bienvenida a Meaple!', texto: 'Conocé tu perfil, elegí tu avatar y explorá el mapa. Ganá XP con tus primeras tres misiones.' },
    perfil_ver: { icono: UserRound, titulo: 'Primer vistazo', texto: 'Abrí tu perfil para conocer tu rango y tus puntos.', ruta: '/perfil', siguiente: 'perfil_avatar', numero: 1 },
    perfil_avatar: { icono: UserRound, titulo: 'Mi cara', texto: 'Tocá tu avatar en el perfil y elegí un emoji o subí una foto.', ruta: '/perfil', siguiente: 'mapa_filtro_categoria', numero: 2 },
    mapa_filtro_categoria: { icono: MapPin, titulo: 'Categorías', texto: 'En el mapa, tocá una categoría debajo del buscador para filtrar los lugares.', ruta: '/', siguiente: 'fin', numero: 3 },
    fin: { icono: CheckCircle2, titulo: '¡Completaste las tres misiones!', texto: 'En tu perfil podés ver tus recompensas y elegir otra misión.' },
};

export default function GuiaInicial() {
    const { pathname } = useLocation();
    const id = localStorage.getItem('usuarioId');
    if (!id || !localStorage.getItem('token') || !['/', '/perfil', '/buses', '/ferry', '/noticias', '/comunidad'].includes(pathname)) return null;
    return <Recorrido key={id} id={id} ruta={pathname} />;
}

function Recorrido({ id, ruta }) {
    const navigate = useNavigate();
    const clave = claveGuia(id);
    const [paso, setPaso] = useState(() => localStorage.getItem(clave));
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState(null);
    const [xp, setXp] = useState(0);
    const dialogo = useRef(null);
    const info = pasos[paso];
    const inicio = paso === 'bienvenida';
    const fin = paso === 'fin';

    useEffect(() => {
        if (inicio) dialogo.current?.showModal();
    }, [inicio]);

    useEffect(() => {
        if (!info?.siguiente) return;
        let activo = true;
        let ocupado = false;
        async function registrar({ detail }) {
            if (ocupado || detail.id !== id || detail.evento !== paso || localStorage.getItem('usuarioId') !== id) return;
            ocupado = true;
            setGuardando(true);
            setError(null);
            try {
                const { data } = await axiosPrivate.post('/mision/induccion', {
                    evento: paso, categoriaId: detail.categoriaId,
                });
                if (!activo || localStorage.getItem(clave) !== paso || localStorage.getItem('usuarioId') !== id) return;
                if (!Number.isFinite(data?.xp)) throw new Error();
                window.dispatchEvent(new CustomEvent('meaple:premio', { detail: { ...data, id } }));
                setXp(data.xp);
                localStorage.setItem(clave, info.siguiente);
                setPaso(info.siguiente);
            } catch {
                if (activo) setError(detail);
            } finally {
                ocupado = false;
                if (activo) setGuardando(false);
            }
        }
        window.addEventListener('meaple:accion', registrar);
        return () => {
            activo = false;
            window.removeEventListener('meaple:accion', registrar);
        };
    }, [clave, id, info, paso]);

    if (!info) return null;
    const Icono = info.icono;
    function cambiar(valor) {
        localStorage.setItem(clave, valor);
        setPaso(valor);
    }
    function empezar() {
        cambiar('perfil_ver');
        navigate('/perfil', { replace: ruta === '/perfil' });
    }
    const cerrar = () => cambiar('cerrada');
    const Panel = inicio ? 'dialog' : 'aside';
    return (
        <Panel ref={dialogo} className="guia-inicial" aria-labelledby="guia-titulo" onCancel={cerrar}>
            <header>
                <Icono size={20} aria-hidden="true" />
                <span>{inicio ? 'Primeros pasos' : fin ? '3 de 3' : `Misión ${info.numero} de 3`}</span>
                {xp > 0 && <strong>+{xp} XP</strong>}
                {!fin && <button type="button" onClick={cerrar}>Omitir guía</button>}
            </header>
            <div className="guia-progreso" aria-hidden="true">
                {[1, 2, 3].map(n => <i key={n} className={fin || n < info.numero ? 'lista' : n === info.numero ? 'actual' : ''} />)}
            </div>
            <div aria-live="polite">
                <h2 id="guia-titulo">{info.titulo}</h2>
                <p>{error ? 'No pudimos confirmar la misión. Podés reintentar sin repetir la acción.' : guardando ? 'Guardando tu progreso…' : info.texto}</p>
            </div>
            {inicio && <button className="guia-accion" onClick={empezar}>Empezar en mi perfil</button>}
            {error && <button className="guia-accion" onClick={() => accionGuia(paso, error.categoriaId, id)}>Reintentar</button>}
            {!error && !guardando && info.ruta && ruta !== info.ruta && (
                <button className="guia-accion" onClick={() => navigate(info.ruta)}>{info.ruta === '/' ? 'Ir al mapa' : 'Ir a mi perfil'}</button>
            )}
            {fin && <button className="guia-accion" onClick={cerrar}>Terminar</button>}
        </Panel>
    );
}
