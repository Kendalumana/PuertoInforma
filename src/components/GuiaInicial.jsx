import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Compass, UserRound, MapPin, CheckCircle2 } from 'lucide-react';
import { claveGuia, accionGuia, siguientePaso, iniciales, rutaPasoGuia } from '../api/guia';
import '../styles/GuiaInicial.css';

const pasos = {
    bienvenida: { icono: Compass, titulo: 'Descubrí y viví Puntarenas', texto: 'Conocé su cultura, encontrá cómo moverte y compartí tus experiencias. Empezá ganando XP con tres misiones.' },
    mapa_filtro_categoria: { icono: MapPin, titulo: 'Descubrí lugares', texto: 'Elegí una categoría del mapa y encontrá un lugar de Puntarenas que te interese conocer.' },
    perfil_ver: { icono: UserRound, titulo: 'Conocé tu progreso', texto: 'Abrí tu perfil para ver tus primeros XP, tu rango y las misiones pendientes.' },
    perfil_avatar: { icono: UserRound, titulo: 'Hacé tu perfil único', texto: 'Tocá tu avatar en el perfil y elegí un emoji o subí una foto.' },
    fin: { icono: CheckCircle2, titulo: '¡Completaste las tres misiones!', texto: 'Seguí explorando lugares, consultá cómo llegar y compartí tus experiencias con la comunidad.' },
};
const orden = Object.keys(iniciales);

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
        return Object.hasOwn(iniciales, guardado) ? siguientePaso(id) : guardado;
    });
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState(null);
    const [xp, setXp] = useState(0);
    const dialogo = useRef(null);
    const info = pasos[paso];
    const inicio = paso === 'bienvenida';
    const fin = paso === 'fin';
    const numero = orden.indexOf(paso) + 1;
    const destino = numero ? rutaPasoGuia(paso) : null;

    useEffect(() => {
        if (inicio) dialogo.current?.showModal();
    }, [inicio]);

    useEffect(() => {
        if (!numero) return;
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
    }, [clave, id, numero, paso]);

    if (!info) return null;
    const Icono = info.icono;
    function cambiar(valor) {
        localStorage.setItem(clave, valor);
        setPaso(valor);
    }
    function empezar() {
        const siguiente = siguientePaso(id);
        cambiar(siguiente);
        const siguienteRuta = rutaPasoGuia(siguiente);
        if (ruta !== siguienteRuta) navigate(siguienteRuta);
    }
    const cerrar = () => cambiar('cerrada');
    const Panel = inicio ? 'dialog' : 'aside';
    return (
        <Panel ref={dialogo} className="guia-inicial" aria-labelledby="guia-titulo" onCancel={cerrar}>
            <header>
                <Icono size={20} aria-hidden="true" />
                <span>{inicio ? 'Primeros pasos' : fin ? '3 de 3' : `Misión ${numero} de 3`}</span>
                {xp > 0 && <strong>+{xp} XP</strong>}
                {!fin && <button type="button" onClick={cerrar}>Omitir guía</button>}
            </header>
            <div className="guia-progreso" aria-hidden="true">
                {orden.map(evento => <i key={evento} className={fin || localStorage.getItem(clave + ':' + evento) ? 'lista' : evento === paso ? 'actual' : ''} />)}
            </div>
            <div aria-live="polite">
                <h2 id="guia-titulo">{info.titulo}</h2>
                <p>{error ? 'No pudimos confirmar la misión. Podés reintentar sin repetir la acción.' : guardando ? 'Guardando tu progreso…' : info.texto}</p>
            </div>
            {inicio && <button className="guia-accion" onClick={empezar}>Iniciar mi recorrido</button>}
            {error && <button className="guia-accion" onClick={() => accionGuia(paso, error.categoriaId, id)}>Reintentar</button>}
            {!error && !guardando && destino && ruta !== destino && (
                <button className="guia-accion" onClick={() => navigate(destino)}>{destino === '/' ? 'Explorar el mapa' : 'Ver mi progreso'}</button>
            )}
            {fin && <button className="guia-accion" onClick={cerrar}>Terminar</button>}
        </Panel>
    );
}
