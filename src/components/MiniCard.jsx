import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, Heart, MapPin, Target, X } from 'lucide-react';
import axios, { axiosPrivate } from '../api/axios';
import { misionesLugar } from '../api/misionesLugar';
import '../styles/MiniCard.css';
import LazyImage from './LazyImage';

function MiniCard({ place, favorito, onVerMas, onClose, onToggleFavorito }) {
    const navigate = useNavigate();
    const [datos, setDatos] = useState(null);
    const usuario = localStorage.getItem('usuarioId');
    const abierta = Boolean(place);
    useEffect(() => {
        if (!abierta || !usuario || !localStorage.getItem('token')) return;
        const controller = new AbortController();
        const config = { signal: controller.signal };
        async function cargar() {
            const { data: perfil } = await axiosPrivate.get('/perfil/usuario/' + usuario, config);
            const [catalogo, avances, visitas, diarias] = await Promise.all([
                axios.get('/mision', config),
                axiosPrivate.get('/mision/perfil/' + perfil.id, config),
                axiosPrivate.get('/mision/visitados/' + perfil.id, config),
                axiosPrivate.get('/mision/diarias', config).catch(() => null),
            ]);
            if (!controller.signal.aborted && [catalogo, avances, visitas].every(r => Array.isArray(r.data))) {
                setDatos({ usuario, nivel: 1 + Math.floor(perfil.experienciaXp / 500),
                    catalogo: [...catalogo.data, ...(diarias?.data?.misiones ?? [])], avances: avances.data, visitas: visitas.data });
            }
        }
        const actualizar = () => cargar().catch(() => {
            if (!controller.signal.aborted) setDatos(null);
        });
        actualizar();
        window.addEventListener('meaple:avance', actualizar);
        return () => {
            controller.abort();
            window.removeEventListener('meaple:avance', actualizar);
        };
    }, [abierta, usuario]);
    if (!place) return null;
    const misiones = datos?.usuario === usuario ? misionesLugar(place, datos.catalogo, datos.avances, datos.nivel,
        favorito, datos.visitas.some(v => v.lugar?.id === place.id)) : [];
    return (
        <aside className="minicard-wrapper" aria-label="Vista previa del lugar">
            <button className="minicard-close" onClick={onClose} aria-label="Cerrar vista previa"><X size={18} /></button>
            <button className="minicard-abrir" onClick={onVerMas}>
                {place.urlImagen
                    ? <LazyImage key={place.urlImagen} src={place.urlImagen} alt="" className="minicard-img" />
                    : <span className="minicard-img"><MapPin /></span>}
                <span className="minicard-info">
                    <small>{place.categoria?.nombre}</small>
                    <strong>{place.nombre}</strong>
                    <span className="minicard-descripcion">{place.descripcion}</span>
                    <span className="minicard-link">Ver lugar <ChevronRight size={15} /></span>
                </span>
            </button>
            {onToggleFavorito && <button type="button" className={`minicard-favorito${favorito ? ' active' : ''}`}
                onClick={onToggleFavorito} aria-pressed={Boolean(favorito)}
                aria-label={favorito ? 'Quitar de favoritos' : 'Agregar a favoritos'}>
                <Heart size={18} fill={favorito ? 'currentColor' : 'none'} />
            </button>}
            {misiones.length > 0 && <div className="minicard-misiones" aria-label="Misiones disponibles">
                {misiones.map(m => (
                    <button key={m.id} onClick={() => navigate('/perfil', { state: {
                        misionId: m.id, diaria: m.codigo?.startsWith('D-'), lugarId: place.id, lugarNombre: place.nombre
                    } })}>
                        <Target size={16} /><span>{m.titulo}</span>
                        <b>+{m.xp ?? m.xpRecompensa} XP</b><ChevronRight size={16} />
                    </button>
                ))}
            </div>}
        </aside>
    );
}

export default MiniCard;
