import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Compass, UserRound, MapPin, CheckCircle2 } from 'lucide-react';
import { claveGuia, accionGuia, siguientePaso } from '../api/guia';
import '../styles/GuiaInicial.css';

const pasos = {
    bienvenida: { icono: Compass, titulo: 'Explorá Puntarenas con Meaple', texto: 'Descubrí lugares, consultá buses y ferry, y ganá XP al explorar. Empezá con tres misiones rápidas.' },
    perfil_ver: { icono: UserRound, titulo: 'Primer vistazo', texto: 'Abrí tu perfil para conocer tu rango y tus puntos.', ruta: '/perfil', numero: 1 },
    perfil_avatar: { icono: UserRound, titulo: 'Mi cara', texto: 'Tocá tu avatar en el perfil y elegí un emoji o subí una foto.', ruta: '/perfil', numero: 2 },
    mapa_filtro_categoria: { icono: MapPin, titulo: 'Categorías', texto: 'En el mapa, tocá una categoría debajo del buscador para filtrar los lugares.', ruta: '/', numero: 3 },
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
    const [paso, setPaso] = useState(() => {
        const guardado = localStorage.getItem(clave);
        return pasos[guardado]?.numero ? siguientePaso(id) : guardado;
    });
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
        if (!info?.numero) return;
        const escuchar = (tipo, fn) => {
            const handler = ({ detail }) => {
                if (detail.id === id && detail.evento === paso) fn(detail);
            };
            window.addEventListener(tipo, handler);
            return () => window.removeEventListener(tipo, handler);
        };
        const quitar = [
            escuchar('meaple:guardando', () => {
                setGuardando(true);
                setError(null);
            }),
            escuchar('meaple:fallo', detail => {
                setGuardando(false);
                setError(detail);
            }),
            escuchar('meaple:confirmada', detail => {
                if (localStorage.getItem(clave) === 'cerrada') return;
                setGuardando(false);
                setXp(detail.xp);
                const siguiente = siguientePaso(id);
                localStorage.setItem(clave, siguiente);
                setPaso(siguiente);
            }),
        ];
        return () => quitar.forEach(fn => fn());
    }, [clave, id, info, paso]);

    if (!info) return null;
    const Icono = info.icono;
    function cambiar(valor) {
        localStorage.setItem(clave, valor);
        setPaso(valor);
    }
    function empezar() {
        cambiar(siguientePaso(id));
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
            {inicio && <button className="guia-accion" onClick={empezar}>Empezar misiones</button>}
            {error && <button className="guia-accion" onClick={() => accionGuia(paso, error.categoriaId, id)}>Reintentar</button>}
            {!error && !guardando && info.ruta && ruta !== info.ruta && (
                <button className="guia-accion" onClick={() => navigate(info.ruta)}>{info.ruta === '/' ? 'Ir al mapa' : 'Ir a mi perfil'}</button>
            )}
            {fin && <button className="guia-accion" onClick={cerrar}>Terminar</button>}
        </Panel>
    );
}
