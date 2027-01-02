import { reportarEvento } from '../hooks/useEventoMision';
import { useCallback, useEffect, useMemo, useState, useRef, useLayoutEffect } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
    ArrowLeft,
    Camera,
    Flag,
    Heart,
    MapPin,
    MessageCircle,
    Plus,
    RefreshCw,
    Send,
    Share2,
    ShieldAlert,
    Trash2,
    Users,
    X,
} from 'lucide-react';
import axios, { axiosPrivate } from '../api/axios';
import { subirImagenStorage } from '../utils/subirImagen';
import Navbar from './Navbar';
import LazyImage from './LazyImage';
import '../styles/Comunidad.css';

const EMOJIS_AVATAR = {
    1: '🧑‍✈️',
    2: '🏄',
    3: '🎣',
    4: '🌴',
    5: '⚓',
    6: '🦀',
};

function renderAvatar(tipo, valor, nombre) {
    if (tipo === 'imagen' && valor) {
        return <img src={valor} alt={nombre || 'Avatar'} className="com-avatar-img" />;
    }
    const emoji = EMOJIS_AVATAR[Number(valor)] || '🧭';
    return <span className="com-avatar-emoji" aria-hidden="true">{emoji}</span>;
}

function tiempoRelativo(iso) {
    if (!iso) return '';
    const diffMs = Date.now() - new Date(iso).getTime();
    const min = Math.floor(diffMs / 60000);
    if (min < 1) return 'Ahora';
    if (min < 60) return `Hace ${min} min`;
    const h = Math.floor(min / 60);
    if (h < 24) return `Hace ${h} h`;
    const d = Math.floor(h / 24);
    if (d < 7) return `Hace ${d} d`;
    return new Date(iso).toLocaleDateString('es-CR', { day: '2-digit', month: 'short' });
}

function PaginaComunidad() {
    const { id: postIdParam } = useParams();
    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();

    const estaAutenticado = Boolean(localStorage.getItem('token'));
    const lugarIdFiltro = searchParams.get('lugar') || '';
    const abrirPublicarParam = searchParams.get('publicar') === '1';
    const misionIdParam = searchParams.get('mision') || '';
    const misionTituloParam = searchParams.get('titulo') || '';

    const [lugares, setLugares] = useState([]);
    const [posts, setPosts] = useState([]);
    const [detallePost, setDetallePost] = useState(null);
    const [pagina, setPagina] = useState(0);
    const [hayMas, setHayMas] = useState(false);

    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState(null);
    const [aviso, setAviso] = useState(null);

    // Modal crear publicación (SOC-02)
    const [modalCrear, setModalCrear] = useState(false);
    const editor = useRef(null);
    useLayoutEffect(() => {
        if (!modalCrear) return;
        const fondo = editor.current;
        const viewport = window.visualViewport;
        const ajustar = () => {
            fondo.style.height = (viewport?.height ?? window.innerHeight) + 'px';
            fondo.style.top = (viewport?.offsetTop ?? 0) + 'px';
            if (document.activeElement?.tagName === 'TEXTAREA') {
                fondo.querySelector('.com-modal-form').scrollTop = 0;
            }
        };
        const previo = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        ajustar();
        viewport?.addEventListener('resize', ajustar);
        viewport?.addEventListener('scroll', ajustar);
        window.addEventListener('resize', ajustar);
        return () => {
            document.body.style.overflow = previo;
            viewport?.removeEventListener('resize', ajustar);
            viewport?.removeEventListener('scroll', ajustar);
            window.removeEventListener('resize', ajustar);
        };
    }, [modalCrear]);
    const [textoNuevo, setTextoNuevo] = useState('');
    const [lugarNuevo, setLugarNuevo] = useState(lugarIdFiltro);
    const [misionNueva, setMisionNueva] = useState(misionIdParam);
    const [imagenNueva, setImagenNueva] = useState('');
    const [subiendoFoto, setSubiendoFoto] = useState(false);
    const [audienciaNueva, setAudienciaNueva] = useState('PUBLICA');
    const [enviandoPost, setEnviandoPost] = useState(false);
    const [errorPost, setErrorPost] = useState(null);

    // Comentarios del post abierto (SOC-05)
    const [comentarios, setComentarios] = useState([]);
    const [cargandoComentarios, setCargandoComentarios] = useState(false);
    const [textoComentario, setTextoComentario] = useState('');
    const [enviandoComentario, setEnviandoComentario] = useState(false);

    // Denuncias y moderación (SOC-07)
    const [denunciaTarget, setDenunciaTarget] = useState(null); // { tipo: 'publicacion'|'comentario', id }
    const [motivoDenuncia, setMotivoDenuncia] = useState('SPAM');
    const [detalleDenuncia, setDetalleDenuncia] = useState('');
    const [enviandoDenuncia, setEnviandoDenuncia] = useState(false);
    const [modalModeracion, setModalModeracion] = useState(false);
    const [esModerador, setEsModerador] = useState(false);
    const [denunciasPendientes, setDenunciasPendientes] = useState([]);
    const [cargandoModeracion, setCargandoModeracion] = useState(false);

    const mostrarAviso = useCallback((mensaje) => {
        setAviso(mensaje);
        setTimeout(() => setAviso(null), 2800);
    }, []);

    // Cargar catálogo de lugares para filtros y selector
    useEffect(() => {
        let activo = true;
        axios.get('/lugar')
            .then((res) => {
                if (!activo) return;
                setLugares(Array.isArray(res.data) ? res.data : []);
            })
            .catch(() => { /* filtro opcional */ });
        return () => { activo = false; };
    }, []);

    // Cargar muro o detalle según URL
    const cargarContenido = useCallback(async (pageToLoad = 0, append = false) => {
        if (!append) setCargando(true);
        setError(null);
        const client = estaAutenticado ? axiosPrivate : axios;

        try {
            if (postIdParam) {
                const res = await client.get(`/comunidad/${postIdParam}`);
                setDetallePost(res.data);
                setCargandoComentarios(true);
                try {
                    const resCom = await client.get(`/comunidad/${postIdParam}/comentarios?page=0&size=30`);
                    setComentarios(Array.isArray(resCom.data?.content) ? resCom.data.content : []);
                } finally {
                    setCargandoComentarios(false);
                }
            } else {
                setDetallePost(null);
                const params = new URLSearchParams({ page: String(pageToLoad), size: '20' });
                if (lugarIdFiltro) params.set('lugarId', lugarIdFiltro);
                const res = await client.get(`/comunidad?${params.toString()}`);
                const items = Array.isArray(res.data?.content) ? res.data.content : [];
                setPosts((prev) => (append ? [...prev, ...items] : items));
                setPagina(res.data?.number ?? pageToLoad);
                setHayMas(Boolean(res.data && res.data.last === false));
            }
        } catch (err) {
            if (postIdParam && err?.response?.status === 404) {
                setError('Esta publicación no está disponible o fue retirada.');
            } else {
                setError('No se pudo cargar Comunidad. Reintentá en unos segundos.');
            }
        } finally {
            setCargando(false);
        }
    }, [estaAutenticado, lugarIdFiltro, postIdParam]);

    useEffect(() => {
        cargarContenido(0, false);
    }, [cargarContenido]);

    useEffect(() => {
        if (!abrirPublicarParam || postIdParam) return;
        if (!estaAutenticado) {
            navigate('/login?from=comunidad');
            return;
        }
        setLugarNuevo(lugarIdFiltro);
        setMisionNueva(misionIdParam);
        if (misionTituloParam) {
            setTextoNuevo((prev) => prev || `¡Completé la misión "${misionTituloParam}" en Meaple!`);
        }
        setErrorPost(null);
        setModalCrear(true);
    }, [abrirPublicarParam, estaAutenticado, lugarIdFiltro, misionIdParam, misionTituloParam, navigate, postIdParam]);

    const irALogin = () => {
        navigate('/login?from=comunidad');
    };

    const abrirModalPublicar = () => {
        if (!estaAutenticado) {
            irALogin();
            return;
        }
        setLugarNuevo(lugarIdFiltro);
        setErrorPost(null);
        setModalCrear(true);
    };

    const handleSeleccionarFotoPost = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        setSubiendoFoto(true);
        setErrorPost(null);
        try {
            const url = await subirImagenStorage(file, {
                bucket: 'comunidad',
                folder: 'posts',
                maxDim: 1200,
            });
            setImagenNueva(url);
        } catch (err) {
            setErrorPost(err?.message || 'No se pudo subir la foto.');
        } finally {
            setSubiendoFoto(false);
        }
    };

    const handleCrearPublicacion = async (e) => {
        e.preventDefault();
        if (!textoNuevo.trim()) {
            setErrorPost('Escribí un mensaje antes de publicar.');
            return;
        }
        setEnviandoPost(true);
        setErrorPost(null);
        try {
            const payload = {
                texto: textoNuevo.trim(),
                lugarId: lugarNuevo ? Number(lugarNuevo) : null,
                misionId: misionNueva ? Number(misionNueva) : null,
                imagenUrl: imagenNueva.trim() || null,
                audiencia: audienciaNueva,
            };
            const res = await axiosPrivate.post('/comunidad', payload);
            if (payload.imagenUrl) reportarEvento('foto_subir', res.data.id);
            if (payload.lugarId) reportarEvento('lugar_resena', res.data.id);
            setPosts((prev) => [res.data, ...prev]);
            setTextoNuevo('');
            setImagenNueva('');
            setMisionNueva('');
            setModalCrear(false);
            mostrarAviso('Publicación creada en Comunidad.');
        } catch (err) {
            setErrorPost(err?.response?.data?.message || 'No se pudo publicar. Revisá tu conexión e intentá de nuevo.');
        } finally {
            setEnviandoPost(false);
        }
    };

    const handleToggleLike = async (post) => {
        if (!estaAutenticado) {
            irALogin();
            return;
        }
        const prevLiked = post.likedByMe;
        const prevCount = post.likesCount;
        const aplicarCambio = (liked, count) => {
            setPosts((lista) => lista.map((item) => (
                item.id === post.id ? { ...item, likedByMe: liked, likesCount: count } : item
            )));
            if (detallePost?.id === post.id) {
                setDetallePost((actual) => (actual ? { ...actual, likedByMe: liked, likesCount: count } : actual));
            }
        };

        aplicarCambio(!prevLiked, Math.max(0, prevCount + (prevLiked ? -1 : 1)));
        try {
            const res = await axiosPrivate.post(`/comunidad/${post.id}/like`);
            aplicarCambio(Boolean(res.data.liked), Number(res.data.likesCount ?? prevCount));
        } catch {
            aplicarCambio(prevLiked, prevCount);
            mostrarAviso('No se pudo actualizar Me gusta.');
        }
    };

    const handleRetirarPost = async (post) => {
        if (!window.confirm('¿Querés retirar esta publicación? Tus puntos y XP se conservan.')) return;
        try {
            await axiosPrivate.delete(`/comunidad/${post.id}`);
            setPosts((lista) => lista.filter((item) => item.id !== post.id));
            mostrarAviso('Publicación retirada.');
            if (postIdParam) navigate('/comunidad');
        } catch {
            mostrarAviso('No se pudo retirar la publicación.');
        }
    };

    const handleCompartir = async (post) => {
        const url = `${window.location.origin}/comunidad/${post.id}`;
        try {
            if (navigator.share) {
                await navigator.share({
                    title: `Meaple · ${post.autorNombre}`,
                    text: post.texto.slice(0, 120),
                    url,
                });
                return;
            }
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(url);
                mostrarAviso('Enlace copiado al portapapeles.');
                return;
            }
        } catch { /* cancelado o no disponible */ }
        mostrarAviso(url);
    };

    const handleEnviarComentario = async (e) => {
        e.preventDefault();
        if (!estaAutenticado) {
            irALogin();
            return;
        }
        const texto = textoComentario.trim();
        if (!texto || !detallePost) return;
        setEnviandoComentario(true);
        try {
            const res = await axiosPrivate.post(`/comunidad/${detallePost.id}/comentarios`, { texto });
            setComentarios((prev) => [...prev, res.data]);
            setTextoComentario('');
            setDetallePost((prev) => (prev ? { ...prev, comentariosCount: (prev.comentariosCount || 0) + 1 } : prev));
        } catch {
            mostrarAviso('No se pudo enviar el comentario.');
        } finally {
            setEnviandoComentario(false);
        }
    };

    const handleEliminarComentario = async (comentarioId) => {
        if (!window.confirm('¿Eliminar este comentario?')) return;
        try {
            await axiosPrivate.delete(`/comunidad/comentarios/${comentarioId}`);
            setComentarios((prev) => prev.filter((c) => c.id !== comentarioId));
            setDetallePost((prev) => (prev ? { ...prev, comentariosCount: Math.max(0, (prev.comentariosCount || 1) - 1) } : prev));
        } catch {
            mostrarAviso('No se pudo eliminar el comentario.');
        }
    };

    const cargarDenunciasModeracion = useCallback(async () => {
        if (!estaAutenticado) return;
        setCargandoModeracion(true);
        try {
            const res = await axiosPrivate.get('/comunidad/moderacion/denuncias');
            setEsModerador(true);
            setDenunciasPendientes(Array.isArray(res.data) ? res.data : []);
        } catch {
            setEsModerador(false);
        } finally {
            setCargandoModeracion(false);
        }
    }, [estaAutenticado]);

    useEffect(() => {
        if (estaAutenticado) cargarDenunciasModeracion();
    }, [estaAutenticado, cargarDenunciasModeracion]);

    const handleEnviarDenuncia = async (e) => {
        e.preventDefault();
        if (!denunciaTarget) return;
        setEnviandoDenuncia(true);
        try {
            await axiosPrivate.post('/comunidad/denuncias', {
                publicacionId: denunciaTarget.tipo === 'publicacion' ? denunciaTarget.id : null,
                comentarioId: denunciaTarget.tipo === 'comentario' ? denunciaTarget.id : null,
                motivo: motivoDenuncia,
                detalle: detalleDenuncia.trim() || null,
            });
            setDenunciaTarget(null);
            setDetalleDenuncia('');
            mostrarAviso('Denuncia enviada para revisión.');
            if (esModerador) cargarDenunciasModeracion();
        } catch (err) {
            if (err?.response?.status === 409) {
                mostrarAviso('Ya denunciaste este contenido.');
            } else {
                mostrarAviso('No se pudo enviar la denuncia.');
            }
        } finally {
            setEnviandoDenuncia(false);
        }
    };

    const handleResolverDenuncia = async (denunciaId, accion) => {
        try {
            await axiosPrivate.patch(`/comunidad/moderacion/denuncias/${denunciaId}`, { accion });
            setDenunciasPendientes((prev) => prev.filter((d) => d.id !== denunciaId));
            mostrarAviso(accion === 'OCULTAR' ? 'Contenido ocultado.' : 'Denuncia descartada.');
            if (accion === 'OCULTAR') cargarContenido(0, false);
        } catch {
            mostrarAviso('No se pudo resolver la denuncia.');
        }
    };

    const lugarActivoNombre = useMemo(
        () => lugares.find((l) => String(l.id) === String(lugarIdFiltro))?.nombre || '',
        [lugares, lugarIdFiltro]
    );

    const seleccionarFiltroLugar = (id) => {
        const next = new URLSearchParams(searchParams);
        if (id) next.set('lugar', String(id));
        else next.delete('lugar');
        setSearchParams(next);
    };

    const renderCard = (post, esDetalle = false) => (
        <article key={post.id} className="com-post-card">
            <header className="com-post-header">
                <div className="com-post-author">
                    <div className="com-avatar">
                        {renderAvatar(post.autorAvatarTipo, post.autorAvatarValor, post.autorNombre)}
                    </div>
                    <div className="com-author-meta">
                        <div className="com-author-line">
                            <span className="com-author-name">{post.autorNombre}</span>
                            {post.autorRangoNombre && (
                                <span className="com-rank-pill">{post.autorRangoNombre.split('(')[0].trim()}</span>
                            )}
                        </div>
                        <div className="com-author-sub">
                            {post.lugarNombre && (
                                <span className="com-place-tag">
                                    <MapPin size={12} /> {post.lugarNombre}
                                </span>
                            )}
                            <span>{tiempoRelativo(post.fechaCreacion)}</span>
                        </div>
                    </div>
                </div>
                {post.esMia ? (
                    <button
                        type="button"
                        className="com-icon-btn"
                        onClick={() => handleRetirarPost(post)}
                        aria-label="Retirar publicación"
                        title="Retirar publicación"
                    >
                        <Trash2 size={16} />
                    </button>
                ) : (
                    <button
                        type="button"
                        className="com-icon-btn"
                        onClick={() => {
                            if (!estaAutenticado) return irALogin();
                            setMotivoDenuncia('SPAM');
                            setDetalleDenuncia('');
                            setDenunciaTarget({ tipo: 'publicacion', id: post.id });
                        }}
                        aria-label="Denunciar publicación"
                        title="Denunciar publicación"
                    >
                        <Flag size={15} />
                    </button>
                )}
            </header>

            <p className="com-post-text">{post.texto}</p>

            {post.imagenUrl && (
                <LazyImage className="com-post-media" src={post.imagenUrl} alt={`Foto compartida por ${post.autorNombre}`} />
            )}

            <footer className="com-post-actions">
                <button
                    type="button"
                    className={`com-action-btn${post.likedByMe ? ' liked' : ''}`}
                    onClick={() => handleToggleLike(post)}
                    aria-pressed={post.likedByMe}
                    aria-label="Me gusta"
                >
                    <Heart size={16} fill={post.likedByMe ? 'currentColor' : 'none'} />
                    <span>{post.likesCount ?? 0}</span>
                </button>

                {esDetalle ? (
                    <span className="com-action-btn static">
                        <MessageCircle size={16} />
                        <span>{post.comentariosCount ?? 0}</span>
                    </span>
                ) : (
                    <Link to={`/comunidad/${post.id}`} className="com-action-btn">
                        <MessageCircle size={16} />
                        <span>{post.comentariosCount ?? 0}</span>
                    </Link>
                )}

                <button
                    type="button"
                    className="com-action-btn"
                    onClick={() => handleCompartir(post)}
                    aria-label="Compartir publicación"
                >
                    <Share2 size={16} />
                    <span>Compartir</span>
                </button>
            </footer>
        </article>
    );

    return (
        <div className="comunidad-page">
            <Navbar />

            {aviso && (
                <div className="com-toast" role="status" aria-live="polite">{aviso}</div>
            )}

            <div className="com-layout">
                {/* Columna izquierda: filtros */}
                <aside className="com-sidebar-left">
                    <div className="com-panel">
                        <div className="com-panel-title">
                            <Users size={16} />
                            <span>Comunidad</span>
                        </div>
                        <p className="com-panel-desc">
                            Compartí fotos, datos útiles y experiencias de Puntarenas.
                        </p>
                        <button type="button" className="com-primary-btn" onClick={abrirModalPublicar}>
                            <Plus size={16} /> Publicar
                        </button>
                        {esModerador && (
                            <button
                                type="button"
                                className="com-secondary-btn com-mod-btn"
                                onClick={() => {
                                    cargarDenunciasModeracion();
                                    setModalModeracion(true);
                                }}
                            >
                                <ShieldAlert size={15} /> Moderación ({denunciasPendientes.length})
                            </button>
                        )}
                    </div>
                </aside>

                {/* Columna central: muro o detalle */}
                <main className="com-feed">
                    <header className="com-feed-header">
                        {postIdParam ? (
                            <Link to="/comunidad" className="com-back-link">
                                <ArrowLeft size={16} /> Volver al muro
                            </Link>
                        ) : (
                            <div>
                                <h2>
                                    Muro de la <span className="text-orange">Comunidad</span>
                                </h2>
                                {lugarActivoNombre && (
                                    <p className="com-active-filter">
                                        {lugarActivoNombre}{' '}
                                        <button
                                            type="button"
                                            className="com-chip"
                                            style={{ marginLeft: '0.35rem', padding: '0.15rem 0.5rem' }}
                                            onClick={() => seleccionarFiltroLugar('')}
                                            aria-label="Quitar filtro de lugar"
                                        >
                                            × Quitar
                                        </button>
                                    </p>
                                )}
                            </div>
                        )}
                        {!postIdParam && (
                            <button type="button" className="com-mobile-publish-btn" onClick={abrirModalPublicar}>
                                <Plus size={16} /> Publicar
                            </button>
                        )}
                        {esModerador && <button type="button" className="com-mobile-moderation com-secondary-btn" onClick={() => {
                            cargarDenunciasModeracion();
                            setModalModeracion(true);
                        }}><ShieldAlert size={16} /> Moderación</button>}
                    </header>

                    {cargando && (
                        <div className="com-skeleton-stack">
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="com-skeleton-card" />
                            ))}
                        </div>
                    )}

                    {!cargando && error && (
                        <div className="com-state-box">
                            <p>{error}</p>
                            <button type="button" className="com-secondary-btn" onClick={() => cargarContenido(0, false)}>
                                <RefreshCw size={15} /> Reintentar
                            </button>
                        </div>
                    )}

                    {!cargando && !error && postIdParam && detallePost && (
                        <>
                            {renderCard(detallePost, true)}

                            <section className="com-comments-section" aria-label="Comentarios">
                                <h3>Comentarios ({detallePost.comentariosCount ?? comentarios.length})</h3>

                                <form className="com-comment-form" onSubmit={handleEnviarComentario}>
                                    <input
                                        type="text"
                                        maxLength={500}
                                        placeholder={estaAutenticado ? 'Escribí un comentario...' : 'Iniciá sesión para comentar'}
                                        value={textoComentario}
                                        onChange={(e) => setTextoComentario(e.target.value)}
                                        disabled={enviandoComentario}
                                    />
                                    <button type="submit" disabled={enviandoComentario || (estaAutenticado && !textoComentario.trim())}>
                                        <Send size={15} />
                                    </button>
                                </form>

                                {cargandoComentarios ? (
                                    <p className="com-muted">Cargando comentarios...</p>
                                ) : comentarios.length === 0 ? (
                                    <p className="com-muted">Todavía no hay comentarios. ¡Sé el primero!</p>
                                ) : (
                                    <ul className="com-comments-list">
                                        {comentarios.map((c) => (
                                            <li key={c.id} className="com-comment-item">
                                                <div className="com-avatar sm">
                                                    {renderAvatar(c.autorAvatarTipo, c.autorAvatarValor, c.autorNombre)}
                                                </div>
                                                <div className="com-comment-body">
                                                    <div className="com-comment-head">
                                                        <strong>{c.autorNombre}</strong>
                                                        <span>{tiempoRelativo(c.fechaCreacion)}</span>
                                                    </div>
                                                    <p>{c.texto}</p>
                                                </div>
                                                {c.esMio ? (
                                                    <button
                                                        type="button"
                                                        className="com-icon-btn"
                                                        onClick={() => handleEliminarComentario(c.id)}
                                                        aria-label="Eliminar comentario"
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        className="com-icon-btn"
                                                        onClick={() => {
                                                            if (!estaAutenticado) return irALogin();
                                                            setMotivoDenuncia('SPAM');
                                                            setDetalleDenuncia('');
                                                            setDenunciaTarget({ tipo: 'comentario', id: c.id });
                                                        }}
                                                        aria-label="Denunciar comentario"
                                                    >
                                                        <Flag size={13} />
                                                    </button>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </section>
                        </>
                    )}

                    {!cargando && !error && !postIdParam && posts.length === 0 && (
                        <div className="com-state-box">
                            <Users size={34} className="text-orange" style={{ opacity: 0.6 }} />
                            <p>Aún no hay publicaciones{lugarActivoNombre ? ` en ${lugarActivoNombre}` : ''}.</p>
                            <button type="button" className="com-primary-btn" onClick={abrirModalPublicar}>
                                <Plus size={16} /> Crear la primera publicación
                            </button>
                        </div>
                    )}

                    {!cargando && !error && !postIdParam && posts.length > 0 && (
                        <div className="com-posts-stack">
                            {posts.map((post) => renderCard(post, false))}
                            {hayMas && (
                                <button
                                    type="button"
                                    className="com-secondary-btn com-load-more"
                                    onClick={() => cargarContenido(pagina + 1, true)}
                                >
                                    Cargar más publicaciones
                                </button>
                            )}
                        </div>
                    )}
                </main>

                {/* Columna derecha: accesos rápidos */}
                <aside className="com-sidebar-right">
                    <div className="com-panel">
                        <h3 className="com-panel-subtitle">Explorá el puerto</h3>
                        <div className="com-quick-links">
                            <Link to="/" className="com-quick-link">Ir al mapa interactivo</Link>
                            <Link to="/perfil" className="com-quick-link">Ver mis misiones y XP</Link>
                            <Link to="/buses" className="com-quick-link">Horarios de buses</Link>
                            <Link to="/ferry" className="com-quick-link">Horarios de ferry</Link>
                        </div>
                    </div>
                </aside>
            </div>

            {modalCrear && (
                <div ref={editor} className="com-modal-backdrop com-editor" role="dialog" aria-modal="true" aria-label="Nueva publicación">
                    <div className="com-modal">
                        <div className="com-modal-head">
                            <h3>Publicar en Comunidad</h3>
                            <button type="button" className="com-icon-btn" onClick={() => setModalCrear(false)} aria-label="Cerrar">
                                <X size={18} />
                            </button>
                        </div>
                        <form onSubmit={handleCrearPublicacion} className="com-modal-form">
                            <label>
                                <span>Mensaje</span>
                                <textarea
                                    onFocus={e => { e.currentTarget.form.scrollTop = 0; }}
                                    rows={4}
                                    maxLength={1000}
                                    placeholder="Contanos qué descubriste en el puerto..."
                                    value={textoNuevo}
                                    onChange={(e) => setTextoNuevo(e.target.value)}
                                />
                            </label>

                            <label>
                                <span>Lugar (opcional)</span>
                                <select value={lugarNuevo} onChange={(e) => setLugarNuevo(e.target.value)}>
                                    <option value="">Sin lugar específico</option>
                                    {lugares.map((lugar) => (
                                        <option key={lugar.id} value={lugar.id}>{lugar.nombre}</option>
                                    ))}
                                </select>
                            </label>

                            <div className="com-photo-picker">
                                <span>Foto (opcional)</span>
                                <div className="com-photo-actions">
                                    <label className="com-secondary-btn com-photo-btn">
                                        <Camera size={15} />
                                        {subiendoFoto ? 'Subiendo...' : 'Elegir foto o cámara'}
                                        <input
                                            type="file"
                                            accept="image/*"
                                            disabled={subiendoFoto || enviandoPost}
                                            style={{ display: 'none' }}
                                            onChange={handleSeleccionarFotoPost}
                                        />
                                    </label>
                                    {imagenNueva && (
                                        <button
                                            type="button"
                                            className="com-icon-btn"
                                            onClick={() => setImagenNueva('')}
                                            aria-label="Quitar foto"
                                        >
                                            <X size={16} />
                                        </button>
                                    )}
                                </div>
                                {imagenNueva && (
                                    <div className="com-photo-preview">
                                        <img src={imagenNueva} alt="Vista previa" />
                                    </div>
                                )}
                                <input
                                    type="url"
                                    placeholder="O pegá una URL de imagen (https://...)"
                                    value={imagenNueva}
                                    onChange={(e) => setImagenNueva(e.target.value)}
                                />
                            </div>

                            <label>
                                <span>Audiencia</span>
                                <select value={audienciaNueva} onChange={(e) => setAudienciaNueva(e.target.value)}>
                                    <option value="PUBLICA">Pública (visible para todos)</option>
                                    <option value="COMUNIDAD">Solo comunidad Meaple</option>
                                </select>
                            </label>

                            {errorPost && <p className="com-error-text">{errorPost}</p>}

                            <div className="com-modal-actions">
                                <button type="button" className="com-secondary-btn" onClick={() => setModalCrear(false)}>
                                    Cancelar
                                </button>
                                <button type="submit" className="com-primary-btn" disabled={enviandoPost}>
                                    {enviandoPost ? 'Publicando...' : 'Publicar'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
            {denunciaTarget && (
                <div className="com-modal-backdrop" role="dialog" aria-modal="true" aria-label="Denunciar contenido">
                    <div className="com-modal">
                        <div className="com-modal-head">
                            <h3>Denunciar {denunciaTarget.tipo === 'comentario' ? 'comentario' : 'publicación'}</h3>
                            <button type="button" className="com-icon-btn" onClick={() => setDenunciaTarget(null)} aria-label="Cerrar">
                                <X size={18} />
                            </button>
                        </div>
                        <form onSubmit={handleEnviarDenuncia} className="com-modal-form">
                            <label>
                                <span>Motivo</span>
                                <select value={motivoDenuncia} onChange={(e) => setMotivoDenuncia(e.target.value)}>
                                    <option value="SPAM">Spam o publicidad</option>
                                    <option value="CONTENIDO_INAPROPIADO">Contenido inapropiado</option>
                                    <option value="INFORMACION_FALSA">Información falsa</option>
                                    <option value="ACOSO">Acoso o falta de respeto</option>
                                    <option value="OTRO">Otro</option>
                                </select>
                            </label>
                            <label>
                                <span>Detalle (opcional)</span>
                                <textarea
                                    rows={3}
                                    maxLength={500}
                                    placeholder="Contanos brevemente qué ocurrió..."
                                    value={detalleDenuncia}
                                    onChange={(e) => setDetalleDenuncia(e.target.value)}
                                />
                            </label>
                            <div className="com-modal-actions">
                                <button type="button" className="com-secondary-btn" onClick={() => setDenunciaTarget(null)}>
                                    Cancelar
                                </button>
                                <button type="submit" className="com-primary-btn" disabled={enviandoDenuncia}>
                                    {enviandoDenuncia ? 'Enviando...' : 'Enviar denuncia'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {modalModeracion && (
                <div className="com-modal-backdrop" role="dialog" aria-modal="true" aria-label="Bandeja de moderación">
                    <div className="com-modal com-mod-modal">
                        <div className="com-modal-head">
                            <h3>Moderación de Comunidad</h3>
                            <button type="button" className="com-icon-btn" onClick={() => setModalModeracion(false)} aria-label="Cerrar">
                                <X size={18} />
                            </button>
                        </div>
                        {cargandoModeracion ? (
                            <p className="com-muted">Cargando denuncias...</p>
                        ) : denunciasPendientes.length === 0 ? (
                            <p className="com-muted">No hay denuncias pendientes.</p>
                        ) : (
                            <div className="com-mod-list">
                                {denunciasPendientes.map((d) => (
                                    <div key={d.id} className="com-mod-item">
                                        <div className="com-mod-meta">
                                            <strong>{d.motivo.replace(/_/g, ' ')}</strong>
                                            <span>{d.comentarioId ? 'Comentario' : 'Publicación'} · por {d.denuncianteNombre}</span>
                                        </div>
                                        <p className="com-mod-text">“{d.textoReportado}”</p>
                                        {d.detalle && <p className="com-muted">{d.detalle}</p>}
                                        <div className="com-mod-actions">
                                            <button
                                                type="button"
                                                className="com-secondary-btn"
                                                onClick={() => handleResolverDenuncia(d.id, 'DESCARTAR')}
                                            >
                                                Descartar
                                            </button>
                                            <button
                                                type="button"
                                                className="com-primary-btn"
                                                onClick={() => handleResolverDenuncia(d.id, 'OCULTAR')}
                                            >
                                                Ocultar
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export default PaginaComunidad;
