import { reportarEvento } from '../hooks/useEventoMision';
// ============================================================
// PaginaNoticias.jsx — Meaple
// B-I4: UI completa lista para conectar al backend
// Por ahora carga noticias de ejemplo; cuando el backend
// tenga GET /noticia, solo hay que descomentar el fetch.
// ============================================================

import { useState, useMemo, useEffect } from 'react';
import {
    Search, CalendarDays,
    Megaphone, Waves, Ship, Star, Clock
} from 'lucide-react';
import '../styles/Noticias.css';
import Navbar from './Navbar';

// ── Fetch desde backend ──
import axios from '../api/axios';

const CATEGORIAS = ['Todas', 'Eventos', 'Noticias', 'Ferry', 'Turismo'];

const CATEGORIA_ICONOS = {
    Eventos: <CalendarDays size={14} />,
    Noticias: <Megaphone size={14} />,
    Ferry: <Ship size={14} />,
    Turismo: <Waves size={14} />,
};

function formatearFecha(isoStr) {
    if (!isoStr) return '';
    const parsed = new Date(isoStr);
    if (Number.isNaN(parsed.getTime())) return '';
    return parsed.toLocaleDateString('es-CR', {
        day: '2-digit', month: 'short', year: 'numeric'
    });
}

// ── Card grande (destacada) ──────────────────────────────
function NoticiasHeroCard({ noticia }) {
    const color = noticia.color || '#E8621A';
    return (
        <div className="noticias-hero-card" style={{ '--card-color': color }} role="button" tabIndex={0}
            onClick={() => reportarEvento('noticia_abrir', noticia.id)}
            onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.click(); }}>
            <div className="nhc-emoji">{noticia.icono || '📰'}</div>
            <div className="nhc-body">
                <span className="nhc-categoria">{noticia.categoria || 'Noticias'}</span>
                <h2 className="nhc-titulo">{noticia.titulo || 'Sin título'}</h2>
                {noticia.descripcion && <p className="nhc-desc">{noticia.descripcion}</p>}
                <div className="nhc-footer">
                    <span className="nhc-fecha">
                        <Clock size={12} /> {formatearFecha(noticia.fecha)}
                    </span>
                    <span className="nhc-badge">
                        <Star size={12} /> Destacado
                    </span>
                </div>
            </div>
        </div>
    );
}

// ── Card normal ──────────────────────────────────────────
function NoticiaCard({ noticia }) {
    const color = noticia.color || '#E8621A';
    return (
        <div className="noticia-card" style={{ '--card-color': color }} role="button" tabIndex={0}
            onClick={() => reportarEvento('noticia_abrir', noticia.id)}
            onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.click(); }}>
            <div className="nc-icono">{noticia.icono || '📰'}</div>
            <div className="nc-body">
                <div className="nc-header">
                    <span className="nc-cat">{noticia.categoria || 'Noticias'}</span>
                    <span className="nc-fecha">
                        <Clock size={11} /> {formatearFecha(noticia.fecha)}
                    </span>
                </div>
                <h3 className="nc-titulo">{noticia.titulo || 'Sin título'}</h3>
                {noticia.descripcion && <p className="nc-desc">{noticia.descripcion}</p>}
            </div>
        </div>
    );
}

// ── Skeleton ─────────────────────────────────────────────
function NoticiaSkeleton() {
    return (
        <div className="noticia-card skeleton-noticia">
            <div className="nc-sk-icono" />
            <div className="nc-body" style={{ gap: '0.5rem' }}>
                <div className="nc-sk-line short" />
                <div className="nc-sk-line wide" />
                <div className="nc-sk-line medium" />
            </div>
        </div>
    );
}

// ═══════════════════════════════════════════════════════════
// COMPONENTE PRINCIPAL
// ═══════════════════════════════════════════════════════════
function PaginaNoticias() {
    const [categoriaActiva, setCategoriaActiva] = useState('Todas');
    const [busqueda, setBusqueda] = useState('');
    const [noticias, setNoticias] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [reintento, setReintento] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        queueMicrotask(() => {
            setLoading(true);
            setError(null);
        });
        axios.get('/noticia')
            .then(res => {
                if (controller.signal.aborted) return;
                setNoticias(Array.isArray(res.data) ? res.data : []);
            })
            .catch(err => {
                if (controller.signal.aborted) return;
                console.error("Error cargando noticias:", err);
                const esTimeout = err.code === 'ECONNABORTED' || err.message?.includes('timeout');
                setError(esTimeout
                    ? 'El servidor tardó en responder. El servicio puede estar iniciando, reintentá en unos segundos.'
                    : 'No se pudieron cargar las noticias. Reintentá más tarde.'
                );
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });
        return () => controller.abort();
    }, [reintento]);

    useEffect(() => {
        if (!busqueda.trim()) return;
        const timer = setTimeout(() => reportarEvento('noticias_buscar'), 700);
        return () => clearTimeout(timer);
    }, [busqueda]);
    const listaSegura = useMemo(() => (Array.isArray(noticias) ? noticias : []), [noticias]);
    const destacada = listaSegura.find(n => n?.destacado);

    const noticiasFiltradas = useMemo(() => {
        const q = busqueda.trim().toLowerCase();
        return listaSegura.filter(n => {
            if (!n) return false;
            if (n.destacado && !q) return false; // la destacada va aparte salvo al buscar
            const matchCat = categoriaActiva === 'Todas' || n.categoria === categoriaActiva;
            const matchQ   = !q ||
                (n.titulo ?? '').toLowerCase().includes(q) ||
                (n.descripcion ?? '').toLowerCase().includes(q);
            return matchCat && matchQ;
        });
    }, [listaSegura, categoriaActiva, busqueda]);

    return (
        <div className="app-wrapper immersive-layout noticias-page">

            <Navbar />



            {/* Buscador */}
            <div className="noticias-search-wrapper">
                <Search size={16} className="noticias-search-icon" />
                <input
                    type="text"
                    className="noticias-search-input"
                    placeholder="Buscar noticias o eventos..."
                    value={busqueda}
                    onChange={e => setBusqueda(e.target.value)}
                />
                {busqueda && (
                    <button
                        className="noticias-search-clear"
                        onClick={() => setBusqueda('')}
                    >✕</button>
                )}
            </div>

            {/* Tabs de categoría */}
            <div className="noticias-cats">
                {CATEGORIAS.map(cat => (
                    <button
                        key={cat}
                        className={`noticias-cat-btn ${categoriaActiva === cat ? 'active' : ''}`}
                        onClick={() => {
                            if (cat !== categoriaActiva && cat !== 'Todas') reportarEvento('noticias_filtro_categoria');
                            setCategoriaActiva(cat);
                        }}
                    >
                        {cat !== 'Todas' && CATEGORIA_ICONOS[cat]}
                        {cat}
                    </button>
                ))}
            </div>

            <div className="noticias-body">

                {/* ── Estado de error con reintento ── */}
                {!loading && error && (
                    <div style={{
                        display: 'flex', flexDirection: 'column', alignItems: 'center',
                        justifyContent: 'center', gap: '1rem', padding: '3rem 1rem',
                        textAlign: 'center'
                    }}>
                        <span style={{ fontSize: '3rem' }}>📡</span>
                        <p style={{ color: '#ef9090', maxWidth: '320px', fontSize: '0.95rem', lineHeight: 1.5 }}>
                            {error}
                        </p>
                        <button
                            onClick={() => setReintento(r => r + 1)}
                            style={{
                                background: 'linear-gradient(to right, #FF9B6A, #E85D04)',
                                color: '#fff', border: 'none', padding: '0.7rem 2rem',
                                borderRadius: '12px', fontWeight: 700, cursor: 'pointer',
                                fontSize: '0.95rem'
                            }}
                        >
                            🔄 Reintentar
                        </button>
                    </div>
                )}

                {/* Noticia destacada */}
                {!error && (loading ? (
                    <div className="noticia-card skeleton-noticia hero-skeleton">
                        <div className="nc-sk-icono large" />
                        <div className="nc-body" style={{ gap: '0.7rem' }}>
                            <div className="nc-sk-line short" />
                            <div className="nc-sk-line wide" />
                            <div className="nc-sk-line medium" />
                            <div className="nc-sk-line short" />
                        </div>
                    </div>
                ) : destacada && (categoriaActiva === 'Todas' || categoriaActiva === destacada.categoria) && !busqueda ? (
                    <NoticiasHeroCard noticia={destacada} />
                ) : null)}

                {/* Lista de noticias */}
                {!error && (
                    <div className="noticias-lista">
                        {loading ? (
                            [1, 2, 3, 4].map(i => <NoticiaSkeleton key={i} />)
                        ) : noticiasFiltradas.length === 0 ? (
                            <div className="noticias-empty">
                                <span style={{ fontSize: '2.5rem' }}>🔍</span>
                                <p>No se encontraron noticias{categoriaActiva !== 'Todas' ? ` en "${categoriaActiva}"` : ''}.</p>
                            </div>
                        ) : (
                            noticiasFiltradas.map(n => (
                                <NoticiaCard key={n.id} noticia={n} />
                            ))
                        )}
                    </div>
                )}

            </div>
        </div>
    );
}

export default PaginaNoticias;
