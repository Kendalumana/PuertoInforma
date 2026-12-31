import { reportarEvento, useConsulta } from '../hooks/useEventoMision';
import { useState, useEffect, useMemo, useRef } from 'react';
import {
    Search, Clock, ChevronRight,
    Info, Bus, Bookmark, MapPin,
    Map, Navigation, Zap, GitBranch, X
} from 'lucide-react';
import axios from '../api/axios';
import '../styles/Transporte.css';
import Navbar from './Navbar';
import BusDestinationSelector from './BusDestinationSelector';
import BusMapModal from './BusMapModal';
import ReservationLink from './ReservationLink';
import TransportDayTabs from './TransportDayTabs';
import {
    obtenerAhoraCostaRica,
    resumirRuta,
    obtenerEnlaceReservaExterno,
    correEnDia,
    horaEnMinutos,
    minutosHasta,
    formatHora,
    formatearRestante,
    parsearParadas,
    normalizarRuta,
    registrarDestinoReciente,
    acortarNombreLugar,
} from '../utils/busHelpers';

// ═══════════════════════════════════════════════════════════
// SKELETON LOADER
// ═══════════════════════════════════════════════════════════
function BusesSkeletonGrid() {
    return (
        <div className="transporte-grid">
            <div className="transporte-card big-card skeleton-card">
                <div className="sk-line sk-label" />
                <div className="sk-time" />
                <div className="sk-line sk-sub" />
                <div className="sk-boarding">
                    <div className="sk-box" />
                    <div className="sk-texts">
                        <div className="sk-line sk-t1" />
                        <div className="sk-line sk-t2" />
                    </div>
                </div>
            </div>
            <div className="transporte-card right-card skeleton-card">
                <div className="sk-line sk-label" />
                <div className="sk-line sk-title" />
                <div className="sk-line sk-sub" />
                <div className="sk-bar" />
                <div className="sk-line sk-btn" />
            </div>
            <div className="transporte-card bottom-left-card skeleton-card">
                <div className="sk-line sk-label" />
                <div className="sk-line sk-title" />
                <div className="sk-line sk-sub" />
            </div>
            <div className="transporte-card info-card skeleton-card" style={{ flexDirection: 'row', gap: '1rem' }}>
                <div className="sk-box" style={{ flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                    <div className="sk-line sk-t1" />
                    <div className="sk-line sk-t2" />
                    <div className="sk-line sk-t2" style={{ width: '60%' }} />
                </div>
            </div>
        </div>
    );
}

// ═══════════════════════════════════════════════════════════
// MINI MAPA SVG
// ═══════════════════════════════════════════════════════════
function MiniMapaSVG({ ruta }) {
    let paradas = [];
    if (ruta.paradas) {
        try {
            paradas = typeof ruta.paradas === 'string' ? JSON.parse(ruta.paradas) : ruta.paradas;
        } catch {
            paradas = [ruta.origen || 'Origen', ruta.destino || 'Destino'];
        }
    } else {
        paradas = [ruta.origen || 'Origen', ruta.destino || 'Destino'];
    }

    const total = paradas.length;
    const W = 320;
    const H = 80;
    const margen = 40;
    const paso = (W - margen * 2) / (total > 1 ? total - 1 : 1);

    const puntos = paradas.map((_, i) => ({
        x: margen + i * paso,
        y: i % 2 === 0 ? H / 2 - 10 : H / 2 + 10,
    }));

    const buildPath = () => {
        if (puntos.length === 0) return '';
        let d = `M ${puntos[0].x} ${puntos[0].y} `;
        for (let i = 0; i < puntos.length - 1; i++) {
            const p1 = puntos[i];
            const p2 = puntos[i + 1];
            const cx = (p1.x + p2.x) / 2;
            d += `C ${cx} ${p1.y}, ${cx} ${p2.y}, ${p2.x} ${p2.y} `;
        }
        return d;
    };

    return (
        <div style={{ marginTop: '1rem', width: '100%', position: 'relative', zIndex: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', marginBottom: '0.5rem', color: '#E8621A', fontSize: '0.75rem', fontWeight: 700 }}>
                <MapPin size={12} />
                <span>Ruta del bus</span>
            </div>
            
            <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', overflow: 'visible' }} preserveAspectRatio="xMidYMid meet">
                <path d={buildPath()} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="4" strokeLinecap="round" />
                <path d={buildPath()} fill="none" stroke="#E8621A" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />

                {puntos.map((p, i) => (
                    <g key={i}>
                        <circle cx={p.x} cy={p.y} r={i === 0 || i === total - 1 ? "5" : "3.5"} fill="#1c1c1e" stroke={i === 0 ? '#E8621A' : '#ffffff'} strokeWidth="1.5" />
                        {(i === 0 || i === total - 1) && <circle cx={p.x} cy={p.y} r="3" fill="#fff" />}
                    </g>
                ))}

                {puntos.map((p, i) => (
                    <text
                        key={`label-${i}`}
                        x={p.x}
                        y={i % 2 === 0 ? p.y - 14 : p.y + 20}
                        textAnchor="middle"
                        fontSize="8"
                        fill={i === 0 ? '#E8621A' : 'rgba(255,255,255,0.7)'}
                        fontWeight={i === 0 || i === total - 1 ? '700' : '400'}
                    >
                        {paradas[i]}
                    </text>
                ))}
            </svg>
        </div>
    );
}

// ═══════════════════════════════════════════════════════════
// MAPA DE PUNTITOS (TRACK DE PARADAS)
// ═══════════════════════════════════════════════════════════
function RouteStopsTrack({ paradas, origen, destino, paradaBuscada, onOpenMap, puedeAbrirMapa }) {
    const { lista: parsed, tieneParadasIntermedias } = parsearParadas(paradas, origen, destino);
    if (parsed.length < 2) return null;

    // Normaliza para comparar sin importar mayúsculas ni acentos
    const normalizar = (s) => s?.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') ?? '';
    const qBuscada = normalizar(paradaBuscada);

    return (
        <div style={{ padding: '0 1rem' }}>
            <div className="bus-stops-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', color: '#E8621A', fontSize: '0.85rem', fontWeight: 700 }}>
                    <MapPin size={14} />
                    <span>Ruta del Bus</span>
                    {!tieneParadasIntermedias && (
                        <span className="bus-approx-badge">
                            Recorrido exacto pendiente · solo origen y destino
                        </span>
                    )}
                    {paradaBuscada && (
                        <span style={{ fontSize: '0.7rem', fontWeight: 600, color: '#aaa' }}>
                            — marcando <strong style={{ color: '#fff' }}>{paradaBuscada}</strong>
                        </span>
                    )}
                </div>
                {puedeAbrirMapa && onOpenMap && (
                    <button
                        type="button"
                        className="bus-map-trigger-btn"
                        onClick={onOpenMap}
                    >
                        <Map size={14} />
                        Ver mapa
                    </button>
                )}
            </div>
            <div className="transporte-stops-track">
                {parsed.map((p, i) => {
                    const esMatch = qBuscada && normalizar(p).includes(qBuscada);
                    const clasesDot = [
                        'transporte-stop-dot',
                        i === 0 ? 'origin' : i === parsed.length - 1 ? 'dest' : '',
                        esMatch ? 'match' : '',
                    ].filter(Boolean).join(' ');
                    return (
                        <div key={i} className="transporte-stop-item">
                            <div className={clasesDot} />
                            {i < parsed.length - 1 && <div className="transporte-stop-connector active" />}
                            <span className={`transporte-stop-label${esMatch ? ' match' : ''}`}>{p}</span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// ═══════════════════════════════════════════════════════════
// BUSCADOR ESTILO UBER ("¿A dónde vas?" + últimos 2 destinos)
// ═══════════════════════════════════════════════════════════
function BusQuickSearch({
    destinos,
    paradasUnicas,
    routes,
    paradaBuscada,
    recientes,
    onSelectDestino,
    onSelectParada,
    onClearParada,
}) {
    const [open, setOpen] = useState(false);
    const [busquedaActiva, setBusquedaActiva] = useState(false);
    const [avisoDobleToque, setAvisoDobleToque] = useState(false);
    const [query, setQuery] = useState('');
    const wrapperRef = useRef(null);
    const inputRef = useRef(null);
    const avisoTimerRef = useRef(null);

    useEffect(() => {
        const handlePointerDown = (e) => {
            if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
                setOpen(false);
                setBusquedaActiva(false);
                setAvisoDobleToque(false);
            }
        };
        document.addEventListener('pointerdown', handlePointerDown);
        return () => {
            document.removeEventListener('pointerdown', handlePointerDown);
            clearTimeout(avisoTimerRef.current);
        };
    }, []);

    useEffect(() => {
        if (!open) return undefined;
        const prevOverflow = document.body.style.overflow;
        const prevOverscroll = document.body.style.overscrollBehavior;
        document.body.style.overflow = 'hidden';
        document.body.style.overscrollBehavior = 'contain';
        return () => {
            document.body.style.overflow = prevOverflow;
            document.body.style.overscrollBehavior = prevOverscroll;
        };
    }, [open]);

    const cerrarLista = () => {
        setOpen(false);
        setBusquedaActiva(false);
        setAvisoDobleToque(false);
        clearTimeout(avisoTimerRef.current);
    };

    const activarBusqueda = () => {
        if (!open) {
            setOpen(true);
            setBusquedaActiva(false);
            setAvisoDobleToque(true);
            clearTimeout(avisoTimerRef.current);
            avisoTimerRef.current = setTimeout(() => setAvisoDobleToque(false), 3500);
            return;
        }
        if (!busquedaActiva) {
            setAvisoDobleToque(false);
            clearTimeout(avisoTimerRef.current);
            setBusquedaActiva(true);
            requestAnimationFrame(() => inputRef.current?.focus());
        }
    };

    const sugerencias = useMemo(() => {
        const q = normalizarRuta(query);
        const lista = [];
        const vistos = new Set();

        destinos.forEach((destino) => {
            const ruta = routes.find((r) => r.destino === destino);
            const tituloCorto = acortarNombreLugar(destino);
            const origenCorto = ruta ? acortarNombreLugar(ruta.origen) : '';
            const subtitulo = ruta ? `Desde ${origenCorto} · ${ruta.routeCode}` : 'Destino principal';
            if (
                !q
                || normalizarRuta(destino).includes(q)
                || normalizarRuta(tituloCorto).includes(q)
                || normalizarRuta(subtitulo).includes(q)
            ) {
                vistos.add(`d:${normalizarRuta(destino)}`);
                lista.push({ tipo: 'destino', valor: destino, titulo: tituloCorto, subtitulo });
            }
        });

        paradasUnicas.forEach((parada) => {
            const clave = normalizarRuta(parada);
            if (vistos.has(`d:${clave}`)) return;
            const tituloCorto = acortarNombreLugar(parada);
            if (!q || clave.includes(q) || normalizarRuta(tituloCorto).includes(q)) {
                lista.push({ tipo: 'parada', valor: parada, titulo: tituloCorto, subtitulo: 'Parada en ruta' });
            }
        });

        return lista.slice(0, 20);
    }, [query, destinos, paradasUnicas, routes]);

    const itemsRecientes = useMemo(() => {
        if (recientes.length >= 2) {
            return recientes.slice(0, 2).map((item) => ({
                ...item,
                valor: item.valor || item.titulo,
                titulo: acortarNombreLugar(item.titulo),
            }));
        }
        const base = recientes.map((item) => ({
            ...item,
            valor: item.valor || item.titulo,
            titulo: acortarNombreLugar(item.titulo),
        }));
        for (const destino of destinos) {
            if (base.length >= 2) break;
            if (base.some((r) => normalizarRuta(r.valor || r.titulo) === normalizarRuta(destino))) continue;
            const ruta = routes.find((r) => r.destino === destino);
            base.push({
                tipo: 'destino',
                valor: destino,
                titulo: acortarNombreLugar(destino),
                subtitulo: ruta ? `Desde ${acortarNombreLugar(ruta.origen)} · ${ruta.routeCode}` : 'Destino disponible',
            });
        }
        return base.slice(0, 2);
    }, [recientes, destinos, routes]);

    const elegir = (item) => {
        const valorReal = item.valor || item.titulo;
        setQuery('');
        cerrarLista();
        if (item.tipo === 'parada') {
            onSelectParada(valorReal, item.subtitulo);
        } else {
            onSelectDestino(valorReal, item.subtitulo);
        }
    };

    return (
        <div className={`uber-bus-top${open ? ' is-open' : ''}`} ref={wrapperRef}>
            {open && (
                <div
                    className="uber-search-backdrop"
                    onClick={cerrarLista}
                    aria-hidden="true"
                />
            )}
            <div className="uber-search-panel">
                <div className="uber-search-sticky">
                    <div
                        className={`uber-search-pill${open ? ' focused' : ''}${avisoDobleToque ? ' primed' : ''}`}
                        onClick={activarBusqueda}
                    >
                        <Search size={20} className="uber-search-icon" />
                        <input
                            ref={inputRef}
                            type="text"
                            readOnly={!busquedaActiva}
                            className="uber-search-input"
                            placeholder="¿A dónde vas?"
                            aria-label="¿A dónde vas?"
                            value={query}
                            onChange={(e) => {
                                if (!busquedaActiva) return;
                                setQuery(e.target.value);
                                setOpen(true);
                            }}
                        />
                        {(query || paradaBuscada) && (
                            <button
                                type="button"
                                className="uber-search-clear"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setQuery('');
                                    if (paradaBuscada) onClearParada();
                                    cerrarLista();
                                }}
                                aria-label="Limpiar búsqueda"
                            >
                                <X size={15} />
                            </button>
                        )}
                    </div>

                    {avisoDobleToque && !busquedaActiva && (
                        <div className="uber-doubletap-hint" role="status" aria-live="polite">
                            Tocá 2 veces el buscador para escribir manualmente.
                        </div>
                    )}
                </div>

                {open && (
                    <div className="uber-search-dropdown" role="listbox" aria-label="Destinos y paradas">
                        {sugerencias.length === 0 ? (
                            <div className="uber-search-empty">No encontramos ese destino o parada.</div>
                        ) : (
                            sugerencias.map((item) => (
                                <button
                                    key={`${item.tipo}-${item.titulo}`}
                                    type="button"
                                    className="uber-recent-row"
                                    onClick={() => elegir(item)}
                                >
                                    <span className="uber-recent-icon">
                                        {item.tipo === 'parada' ? <Navigation size={15} /> : <MapPin size={15} />}
                                    </span>
                                    <span className="uber-recent-text">
                                        <span className="uber-recent-title">{item.titulo}</span>
                                        <span className="uber-recent-sub">{item.subtitulo}</span>
                                    </span>
                                    <ChevronRight size={16} className="uber-recent-arrow" />
                                </button>
                            ))
                        )}
                    </div>
                )}
            </div>

            {paradaBuscada && !open && (
                <div className="stop-combobox-badge-row">
                    <span className="stop-combobox-active-badge">
                        <MapPin size={11} /> Parada activa: <strong>{paradaBuscada}</strong>
                    </span>
                </div>
            )}

            {!open && itemsRecientes.length > 0 && (
                <div className="uber-recents-card" aria-label="Últimos destinos buscados">
                    {itemsRecientes.map((item) => (
                        <button
                            key={`${item.tipo}-${item.titulo}`}
                            type="button"
                            className="uber-recent-row"
                            onClick={() => elegir(item)}
                        >
                            <span className="uber-recent-icon">
                                <Clock size={15} />
                            </span>
                            <span className="uber-recent-text">
                                <span className="uber-recent-title">{item.titulo}</span>
                                <span className="uber-recent-sub">{item.subtitulo}</span>
                            </span>
                            <ChevronRight size={16} className="uber-recent-arrow" />
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

// ═══════════════════════════════════════════════════════════
// COMPONENTE PRINCIPAL
// ═══════════════════════════════════════════════════════════

function PaginaBuses() {
    const [mostrarGuardados, setMostrarGuardados] = useState(false);
    const [activeRoute, setActiveRoute] = useState('');
    const [destinoSeleccionado, setDestinoSeleccionado] = useState(''); // destino elegido por el usuario
    const [paradaBuscada, setParadaBuscada] = useState(''); // parada intermedia buscada
    const [filtroServicio, setFiltroServicio] = useState('TODOS'); // 'TODOS', 'DIRECTO', 'REGULAR'
    const [tabDia, setTabDia] = useState('hoy');
    const [autoFiltroMsg, setAutoFiltroMsg] = useState(null); // mensaje de auto-cambio de filtro
    const autoFiltroTimer = useRef(null);
    const [busesSaved, setBusesSaved] = useState(() => {
        try { return JSON.parse(localStorage.getItem('busesGuardados') || '[]').map(String); }
        catch { return []; }
    });
    const [recientes, setRecientes] = useState(() => {
        try {
            const parsed = JSON.parse(localStorage.getItem('busesRecientes') || '[]');
            return Array.isArray(parsed) ? parsed.slice(0, 2) : [];
        } catch {
            return [];
        }
    });

    // Estado de datos
    const [horarios, setHorarios] = useState([]);
    const [rutasCatalogo, setRutasCatalogo] = useState([]);
    const [rutaMapa, setRutaMapa] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [reintento, setReintento] = useState(0);

    // Reloj vivo en hora oficial de Costa Rica
    const [ahora, setAhora] = useState(() => obtenerAhoraCostaRica());
    useEffect(() => {
        const t = setInterval(() => setAhora(obtenerAhoraCostaRica()), 30000);
        return () => clearInterval(t);
    }, []);

    // Persistir rutas guardadas
    useEffect(() => {
        localStorage.setItem('busesGuardados', JSON.stringify(busesSaved));
    }, [busesSaved]);

    const toggleBusesSaved = (routeId) =>
        setBusesSaved(prev =>
            prev.includes(String(routeId))
                ? prev.filter(id => id !== String(routeId))
                : [...prev, String(routeId)]
        );

    // ── Fetch de rutas ──────────────────────────────────
    useEffect(() => {
        const controller = new AbortController();
        queueMicrotask(() => {
            setLoading(true);
            setError(null);
        });
        axios.get('/ruta-transporte')
            .then(res => {
                if (controller.signal.aborted) return;
                const data = Array.isArray(res.data) ? res.data : [];
                setRutasCatalogo(data);
                const flattenedHorarios = data.flatMap(ruta => {
                    const orig = ruta.lugarOrigen?.nombre || 'Origen Desconocido';
                    const dest = ruta.lugarDestino?.nombre || 'Destino Desconocido';
                    return (ruta.horarios || []).map(h => {
                        const resumen = resumirRuta(ruta.nombre, h.tipo, ruta.tipoServicio);
                        return {
                        id: h.id,
                        rutaId: String(ruta.id),
                        rutaNombre: ruta.nombre || '',
                        rutaCodigo: resumen.codigo,
                        servicioRuta: resumen.servicio,
                        rutaCorta: `${acortarNombreLugar(orig)} \u2192 ${acortarNombreLugar(dest)}`,
                        horaSalida: h.horaSalida,
                        horaLlegada: h.horaLlegada,
                        duracion: ruta.duracion || '',
                        origen: orig,
                        destino: dest,
                        diaInicio: h.diaInicio,
                        diaFin: h.diaFin,
                        operadorNombre: ruta.operador?.nombre || 'Operador Desconocido',
                        terminalNombre: orig,
                        tipo: h.tipo || 'REGULAR',
                        esNocturno: parseInt((h.horaSalida||'0').split(':')[0]) >= 18,
                        enlaceReserva: h.enlaceReserva
                            || h.enlace_reserva
                            || ruta.enlaceReserva
                            || ruta.enlace_reserva
                            || obtenerEnlaceReservaExterno({ origen: orig, destino: dest, tipo: h.tipo }),
                        paradas: ruta.paradas || [orig, dest]
                        };
                    });
                });
                setHorarios(flattenedHorarios);

                const destinosDisponibles = [...new Set(flattenedHorarios.map(h => h.destino).filter(Boolean))].sort();
                const primerDestino = destinosDisponibles[0] || '';
                const primeraRuta = flattenedHorarios.find(h => h.destino === primerDestino);

                setDestinoSeleccionado(primerDestino);
                setActiveRoute(primeraRuta?.rutaId || '');

                setBusesSaved(prev => [...new Set(prev
                    .map(saved => {
                        if (flattenedHorarios.some(h => h.rutaId === saved)) return saved;
                        return flattenedHorarios.find(h => `${h.origen} \u2192 ${h.destino}` === saved)?.rutaId;
                    })
                    .filter(Boolean))]);
            })
            .catch(err => {
                if (controller.signal.aborted) return;
                console.error('[PaginaBuses] Error cargando horarios:', err);
                const esTimeout = err.code === 'ECONNABORTED' || err.message?.includes('timeout');
                setError(esTimeout
                    ? 'El servidor tard\u00f3 en responder. Puede estar iniciando, reintent\u00e1 en unos segundos.'
                    : 'No se pudieron cargar los horarios. Intenta de nuevo.'
                );
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });
        return () => controller.abort();
    }, [reintento]);

    // ── Destinos únicos disponibles ──
    const destinos = useMemo(() => {
        const set = new Set();
        horarios.forEach(h => { if (h.destino) set.add(h.destino); });
        return [...set].sort();
    }, [horarios]);

    // ── Paradas únicas de TODAS las rutas (para el combobox) ──
    const paradasUnicas = useMemo(() => {
        const set = new Set();
        horarios.forEach(h => {
            let paradas = h.paradas;
            if (typeof paradas === 'string') {
                try { paradas = JSON.parse(paradas); } catch { paradas = [paradas]; }
            }
            if (Array.isArray(paradas)) {
                paradas.forEach(p => { if (p && typeof p === 'string') set.add(p.trim()); });
            }
        });
        return [...set].sort((a, b) => a.localeCompare(b, 'es'));
    }, [horarios]);

    // ── IDs de rutas que pasan por la parada buscada ──
    const rutasConParada = useMemo(() => {
        if (!paradaBuscada) return null; // null = sin filtro activo
        const q = paradaBuscada.trim().toLowerCase();
        const ids = new Set();
        horarios.forEach(h => {
            // EXCEPCIÓN SOLICITADA:
            // Si el usuario está buscando una parada intermedia específica (ej. Barranca),
            // excluimos los buses DIRECTOS del filtro.
            // ¿Por qué?: Porque los buses directos no recogen ni bajan pasajeros a medio camino,
            // por lo tanto, no sirve mostrarle un bus directo a alguien que espera en Barranca.
            if (h.tipo === 'DIRECTO') return;

            let paradas = h.paradas;
            if (typeof paradas === 'string') {
                try { paradas = JSON.parse(paradas); } catch { paradas = [paradas]; }
            }
            if (Array.isArray(paradas) && paradas.some(p => p?.toLowerCase().includes(q))) {
                ids.add(h.rutaId);
            }
        });
        return ids;
    }, [horarios, paradaBuscada]);

    // Cada opción conserva su ruta real: rutas directas e indirectas ya no se mezclan.
    const routes = useMemo(() => {
        const routeMap = new globalThis.Map();
        horarios.forEach(h => {
            if (h.origen && h.destino && !routeMap.has(h.rutaId)) {
                // Si hay filtro por parada, solo incluimos rutas que pasen por ella
                if (rutasConParada && !rutasConParada.has(h.rutaId)) return;
                routeMap.set(h.rutaId, {
                    id: h.rutaId,
                    origen: h.origen,
                    destino: h.destino,
                    routeCode: h.rutaCodigo,
                    serviceLabel: h.servicioRuta,
                    shortLabel: `${acortarNombreLugar(h.origen)} → ${acortarNombreLugar(h.destino)}`,
                });
            }
        });
        return [...routeMap.values()];
    }, [horarios, rutasConParada]);

    const activeRouteData = useMemo(
        () => routes.find(route => route.id === activeRoute) || null,
        [routes, activeRoute]
    );

    const activeRawRoute = useMemo(
        () => rutasCatalogo.find(r => String(r.id) === activeRoute) || null,
        [rutasCatalogo, activeRoute]
    );

    // Persistir últimos 2 destinos buscados
    useEffect(() => {
        localStorage.setItem('busesRecientes', JSON.stringify(recientes));
    }, [recientes]);

    const guardarReciente = (item) => {
        setRecientes((prev) => registrarDestinoReciente(prev, item, 2));
    };

    const handleDestinoChange = (destino, subtitulo) => {
        setParadaBuscada('');
        setDestinoSeleccionado(destino);
        const route = routes.find(item => item.destino === destino);
        if (route) setActiveRoute(route.id);
        guardarReciente({
            tipo: 'destino',
            valor: destino,
            titulo: acortarNombreLugar(destino),
            subtitulo: subtitulo || (route ? `Desde ${acortarNombreLugar(route.origen)} · ${route.routeCode}` : 'Destino de bus'),
        });
    };

    // Cuando se selecciona una parada, auto-seleccionamos la primera ruta que pase por ella
    const handleParadaChange = (parada, subtitulo) => {
        setParadaBuscada(parada);
        if (parada) {
            guardarReciente({
                tipo: 'parada',
                titulo: parada,
                subtitulo: subtitulo || 'Parada intermedia en ruta',
            });
            // Si busca una parada intermedia, el filtro "Directo" pierde sentido. Forzamos a "Con Paradas" (REGULAR)
            if (filtroServicio === 'DIRECTO') {
                setFiltroServicio('REGULAR');
                // Notificar al usuario del auto-cambio
                clearTimeout(autoFiltroTimer.current);
                setAutoFiltroMsg('Se cambió a "Con Paradas" porque los buses directos no tienen paradas intermedias.');
                autoFiltroTimer.current = setTimeout(() => setAutoFiltroMsg(null), 4500);
            }

            // Buscar la primera ruta que pase por esta parada
            const q = parada.trim().toLowerCase();
            const primerHorario = horarios.find(h => {
                if (h.tipo === 'DIRECTO') return false; // Los directos no cuentan para paradas intermedias
                let paradas = h.paradas;
                if (typeof paradas === 'string') {
                    try { paradas = JSON.parse(paradas); } catch { paradas = [paradas]; }
                }
                return Array.isArray(paradas) && paradas.some(p => p?.toLowerCase().includes(q));
            });
            if (primerHorario) {
                setDestinoSeleccionado(primerHorario.destino);
                setActiveRoute(primerHorario.rutaId);
            }
        }
    };

    const getNextDeparture = (destino) => {
        const diaObjetivo = tabDia === 'hoy' ? ahora.diaNum : (ahora.diaNum + 1) % 7;
        return horarios
            .filter(horario =>
                horario.destino === destino
                && correEnDia(horario, diaObjetivo)
                && (tabDia === 'manana' || minutosHasta(horario.horaSalida, ahora) >= 0)
            )
            .sort((a, b) => horaEnMinutos(a.horaSalida) - horaEnMinutos(b.horaSalida))[0];
    };

    // ── Conteo de horarios por tipo (para badges en los tabs) ──
    const conteoServicios = useMemo(() => {
        if (!activeRoute) return { TODOS: 0, DIRECTO: 0, REGULAR: 0 };
        const diaObjetivo = tabDia === 'hoy' ? ahora.diaNum : (ahora.diaNum + 1) % 7;
        const deRuta = horarios.filter(h => h.rutaId === activeRoute && correEnDia(h, diaObjetivo));
        return {
            TODOS: deRuta.length,
            DIRECTO: deRuta.filter(h => h.tipo === 'DIRECTO').length,
            REGULAR: deRuta.filter(h => h.tipo !== 'DIRECTO').length,
        };
    }, [horarios, activeRoute, tabDia, ahora]);

    // ── Horarios filtrados por ruta activa ─────────────────
    const horariosFiltradosRuta = useMemo(() => {
        if (!activeRoute) return [];
        return horarios
            .filter(h => h.rutaId === activeRoute)
            .filter(h => {
                // Filtro visual (Pestañota "Todos / Directo / Con Paradas")
                if (filtroServicio === 'DIRECTO' && h.tipo !== 'DIRECTO') return false;
                if (filtroServicio === 'REGULAR' && h.tipo === 'DIRECTO') return false;

                // Doble validación de la excepción solicitada:
                // Si hay un filtro de parada buscada, NUNCA mostrar buses directos,
                // ya que no pueden abordarse en esa parada intermedia.
                if (paradaBuscada && h.tipo === 'DIRECTO') return false;

                return true;
            })
            .sort((a, b) => horaEnMinutos(a.horaSalida) - horaEnMinutos(b.horaSalida));
    }, [horarios, activeRoute, filtroServicio, paradaBuscada]);

    // Paradas de la ruta activa para el mapa de puntitos
    const paradasRutaActiva = horariosFiltradosRuta.length > 0 ? horariosFiltradosRuta[0].paradas : [];

    // ── Próximas salidas (según día y hora de Costa Rica) ──
    const diaNum = tabDia === 'hoy' ? ahora.diaNum : (ahora.diaNum + 1) % 7;

    // Filtrar primero por el día
    const horariosDelDia = useMemo(() => {
        return horariosFiltradosRuta.filter(h => correEnDia(h, diaNum));
    }, [horariosFiltradosRuta, diaNum]);

    const proximasSalidas = useMemo(() => {
        if (tabDia === 'manana') return horariosDelDia;
        return horariosDelDia.filter(h => minutosHasta(h.horaSalida, ahora) >= 0);
    }, [horariosDelDia, tabDia, ahora]);

    // Siguiente salida (big card)
    const siguiente = proximasSalidas[0] || null;
    const ultima = horariosDelDia[horariosDelDia.length - 1] || null;

    // Minutos restantes para la siguiente salida
    const minsRestantes = siguiente && tabDia === 'hoy' ? minutosHasta(siguiente.horaSalida, ahora) : null;
    const textoRestante = minsRestantes !== null ? formatearRestante(minsRestantes) : null;

    // ── Estado vivo de la big card ─────────────────────────
    const estadoBigCard = (() => {
        if (!siguiente) return { badge: 'SIN SALIDAS', badgeClass: 'badge-gray' };
        if (tabDia === 'manana') return { badge: 'MAÑANA', badgeClass: 'badge-green' };
        if (minsRestantes <= 10) return { badge: 'ABORDANDO', badgeClass: 'badge-orange' };
        return { badge: 'EN HORARIO', badgeClass: 'badge-green' };
    })();

    // ── Abordaje estimado ──────────────────────────────────
    const abordajeMin = minsRestantes !== null ? Math.max(0, minsRestantes - 10) : null;
    const tieneAmbosServicios = conteoServicios.DIRECTO > 0 && conteoServicios.REGULAR > 0;
    useConsulta('bus_consultar', !loading && !error && activeRawRoute?.id, tabDia);
    const abrirMapaRuta = () => {
        if (!activeRawRoute) return;
        setRutaMapa(activeRawRoute);
        reportarEvento('bus_ver_mapa', activeRawRoute.id);
    };
    const puedeAbrirMapa = Boolean(activeRawRoute?.lugarOrigen?.latitud && activeRawRoute?.lugarDestino?.latitud);

    return (
        <div className="app-wrapper immersive-layout transporte-layout">
            <Navbar />

            <main className="transporte-main">

                {/* Hero Title */}
                <h1 className="transporte-hero-title">
                    Horarios de <span className="text-orange">Buses</span>
                </h1>

                {/* ─── Buscador estilo Uber: ¿A dónde vas? + últimos 2 destinos ── */}
                {!loading && !error && (
                    <BusQuickSearch
                        destinos={destinos}
                        paradasUnicas={paradasUnicas}
                        routes={routes}
                        paradaBuscada={paradaBuscada}
                        recientes={recientes}
                        onSelectDestino={handleDestinoChange}
                        onSelectParada={handleParadaChange}
                        onClearParada={() => setParadaBuscada('')}
                    />
                )}

                {/* ─── Paso 1 y 2: Destino y Ruta ─────────────────── */}
                <BusDestinationSelector
                    activeRouteId={activeRoute}
                    destinoSeleccionado={destinoSeleccionado}
                    destinos={destinos}
                    formatHora={formatHora}
                    getNextDeparture={getNextDeparture}
                    loading={loading}
                    onDestinoChange={handleDestinoChange}
                    onRouteChange={setActiveRoute}
                    onToggleSaved={toggleBusesSaved}
                    routes={routes}
                    savedRoutes={busesSaved}
                />

                {/* ── Tabs HOY / MAÑANA y Filtros de Servicio ── */}
                {!loading && !error && (
                    <>
                    <div className="transporte-filtros-row">
                        <TransportDayTabs
                            className="transporte-dia-tabs"
                            day={tabDia}
                            onDayChange={setTabDia}
                            style={{ marginBottom: 0 }}
                        />

                        {busesSaved.length > 0 && (
                            <button
                                type="button"
                                className={`bus-save-chip${mostrarGuardados ? ' saved' : ''}`}
                                onClick={() => setMostrarGuardados(v => !v)}
                            >
                                <Bookmark size={14} /> Guardadas ({busesSaved.length})
                            </button>
                        )}

                        {tieneAmbosServicios && (
                            <div className="servicio-filter-group" role="group" aria-label="Filtrar por tipo de servicio">
                                <button
                                    id="filtro-todos"
                                    className={`servicio-filter-btn todos ${filtroServicio === 'TODOS' ? 'active' : ''}`}
                                    onClick={() => setFiltroServicio('TODOS')}
                                    aria-pressed={filtroServicio === 'TODOS'}
                                >
                                    <span className="sfb-label">Todos</span>
                                    <span className="sfb-badge">{conteoServicios.TODOS}</span>
                                </button>

                                <button
                                    id="filtro-directo"
                                    className={`servicio-filter-btn directo ${filtroServicio === 'DIRECTO' ? 'active' : ''}`}
                                    onClick={() => {
                                        setFiltroServicio('DIRECTO');
                                        if (paradaBuscada) {
                                            setParadaBuscada('');
                                            clearTimeout(autoFiltroTimer.current);
                                            setAutoFiltroMsg('Se quitó la parada intermedia. Los buses directos no tienen paradas en ruta.');
                                            autoFiltroTimer.current = setTimeout(() => setAutoFiltroMsg(null), 4500);
                                        }
                                    }}
                                    aria-pressed={filtroServicio === 'DIRECTO'}
                                >
                                    <Zap size={13} className="sfb-icon-svg" />
                                    <span className="sfb-label">Directo</span>
                                    <span className="sfb-badge directo">{conteoServicios.DIRECTO}</span>
                                </button>

                                <button
                                    id="filtro-con-paradas"
                                    className={`servicio-filter-btn paradas ${filtroServicio === 'REGULAR' ? 'active' : ''}`}
                                    onClick={() => setFiltroServicio('REGULAR')}
                                    aria-pressed={filtroServicio === 'REGULAR'}
                                >
                                    <GitBranch size={13} className="sfb-icon-svg" />
                                    <span className="sfb-label">Con Paradas</span>
                                    <span className="sfb-badge paradas">{conteoServicios.REGULAR}</span>
                                </button>
                            </div>
                        )}
                    </div>

                    {autoFiltroMsg && (
                        <div className="filtro-auto-toast" role="status" aria-live="polite">
                            <Info size={14} />
                            <span>{autoFiltroMsg}</span>
                            <button onClick={() => setAutoFiltroMsg(null)} aria-label="Cerrar"><X size={11} /></button>
                        </div>
                    )}

                    {mostrarGuardados && busesSaved.length > 0 && (
                        <div className="transporte-saved-panel" style={{ padding: 0, marginBottom: '1rem' }}>
                            <div className="transporte-saved-list">
                                {busesSaved.map(routeId => {
                                    const route = routes.find(item => item.id === routeId);
                                    if (!route) return null;
                                    const hsFiltrados = horarios
                                        .filter(h => h.rutaId === route.id && correEnDia(h, diaNum))
                                        .sort((a, b) => horaEnMinutos(a.horaSalida) - horaEnMinutos(b.horaSalida));
                                    const proxima = hsFiltrados.find(h => tabDia === 'manana' || minutosHasta(h.horaSalida, ahora) >= 0);
                                    return (
                                        <div key={route.id} className="transporte-saved-item" onClick={() => { setDestinoSeleccionado(route.destino); setActiveRoute(route.id); setMostrarGuardados(false); }}>
                                            <div className="transporte-saved-route">{route.shortLabel} · {route.routeCode} · {route.serviceLabel}</div>
                                            <div className="transporte-saved-next">
                                                {proxima
                                                    ? <><span className="transporte-row-restante">{formatHora(proxima.horaSalida)}</span><span style={{ color: '#888', fontSize: '0.8rem', marginLeft: '6px' }}>{tabDia === 'manana' ? 'Mañana' : formatearRestante(minutosHasta(proxima.horaSalida, ahora))}</span></>
                                                    : <span style={{ color: '#555', fontSize: '0.85rem' }}>Sin salidas hoy</span>
                                                }
                                            </div>
                                            <button className="transporte-saved-remove" onClick={e => { e.stopPropagation(); toggleBusesSaved(route.id); }}>✕</button>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                    </>
                )}

                {/* ── Estado de carga / error ── */}
                {loading && <BusesSkeletonGrid />}

                {!loading && error && (
                    <div className="transporte-error-state">
                        <Bus size={48} className="text-orange" style={{ opacity: 0.4 }} />
                        <p>{error}</p>
                        <button
                            className="transporte-btn-outline"
                            style={{ width: 'auto', marginTop: '1rem' }}
                            onClick={() => setReintento(r => r + 1)}
                        >
                            🔄 Reintentar
                        </button>
                    </div>
                )}

                {/* ── Próximo bus (simple y directo) ── */}
                {!loading && !error && (
                    <div className="bus-summary-section">
                        <div className="transporte-card big-card bus-next-card">
                            <div className="card-top">
                                <span className="siguiente-label">
                                    {tabDia === 'manana' ? 'PRIMERA SALIDA DE MAÑANA' : 'PRÓXIMO BUS'}
                                </span>
                                <span className={estadoBigCard.badgeClass}>{estadoBigCard.badge}</span>
                            </div>

                            {siguiente ? (
                                <>
                                    {paradaBuscada && (
                                        <div className="stop-filter-banner">
                                            <Navigation size={13} />
                                            Pasa por <strong>{paradaBuscada}</strong>
                                        </div>
                                    )}

                                    <div className="card-time">{formatHora(siguiente.horaSalida)}</div>
                                    <div className="card-subtitle">
                                        {siguiente.operadorNombre} · {siguiente.servicioRuta}
                                        {siguiente.horaLlegada && ` · Llega ${formatHora(siguiente.horaLlegada)}`}
                                        {siguiente.duracion ? ` (${siguiente.duracion})` : ''}
                                    </div>

                                    <div className="boarding-info">
                                        {textoRestante && (
                                            <div className="mins-box">
                                                <span className="mins-num">{minsRestantes}</span>
                                                <span className="mins-label">MINS</span>
                                            </div>
                                        )}
                                        <div className="boarding-text">
                                            <h4>Sale de: {siguiente.terminalNombre}</h4>
                                            <p>
                                                {abordajeMin !== null && abordajeMin > 0
                                                    ? `Llegá antes de ${abordajeMin} min · ${textoRestante}`
                                                    : minsRestantes !== null && minsRestantes <= 10
                                                        ? '🚌 Abordaje en curso'
                                                        : tabDia === 'manana'
                                                            ? `Destino: ${siguiente.destino}`
                                                            : 'Sin información'}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="big-card-actions">
                                        {puedeAbrirMapa && (
                                            <button
                                                type="button"
                                                className="transporte-btn-outline bus-action-btn"
                                                onClick={abrirMapaRuta}
                                            >
                                                <Map size={15} /> Ver ruta en el mapa
                                            </button>
                                        )}
                                        <ReservationLink
                                            className="transporte-btn-outline transporte-reserve-link"
                                            href={siguiente.enlaceReserva}
                                            label="Comprar boleto"
                                        />
                                    </div>
                                </>
                            ) : (
                                <div className="transporte-no-salidas">
                                    <p>No hay más salidas para esta ruta {tabDia === 'manana' ? 'mañana' : 'hoy'}.</p>
                                    {ultima && (
                                        <p className="transporte-ultima-hint">
                                            Última salida del día: {formatHora(ultima.horaSalida)}
                                        </p>
                                    )}
                                </div>
                            )}

                            <Bus className="watermark-bus" size={200} />
                        </div>
                    </div>
                )}

                {/* ── Paradas de la ruta actual ── */}
                {!loading && !error && activeRouteData && (
                    <RouteStopsTrack
                        paradas={paradasRutaActiva}
                        origen={activeRouteData.origen}
                        destino={activeRouteData.destino}
                        paradaBuscada={paradaBuscada}
                        puedeAbrirMapa={puedeAbrirMapa}
                        onOpenMap={abrirMapaRuta}
                    />
                )}

                {/* ── Lista completa de horarios del día ── */}
                {!loading && !error && horariosDelDia.length === 0 && (
                    <div className="transporte-empty-state">
                        <Bus size={36} className="text-orange" style={{ opacity: 0.45 }} />
                        <p>
                            {horarios.length === 0
                                ? 'Todavía no hay rutas de bus disponibles.'
                                : `Sin salidas programadas para ${tabDia === 'manana' ? 'mañana' : 'hoy'} con los filtros actuales.`}
                        </p>
                    </div>
                )}

                {!loading && !error && horariosDelDia.length > 0 && (
                    <div className="transporte-horarios-full">
                        <h3 className="transporte-horarios-title">
                            Todos los horarios — {activeRouteData ? `${activeRouteData.shortLabel} · ${activeRouteData.routeCode}` : 'Ruta'}
                        </h3>
                        <div className="bus-table-wrapper">
                            <table className="bus-schedule-table">
                                <thead>
                                    <tr>
                                        <th>Salida</th>
                                        <th>Llegada</th>
                                        <th>Servicio</th>
                                        <th>Estado</th>
                                        {horariosDelDia.some(h => h.enlaceReserva) && <th>Boleto</th>}
                                    </tr>
                                </thead>
                                <tbody>
                                    {horariosDelDia.map((h, idx) => {
                                        const min = minutosHasta(h.horaSalida, ahora);
                                        const pasado = tabDia === 'hoy' && min < 0;
                                        const esProximo = !pasado && proximasSalidas[0] === h;
                                        const mostrarColumnaBoleto = horariosDelDia.some(item => item.enlaceReserva);
                                        return (
                                            <tr
                                                key={h.id || idx}
                                                className={`${pasado ? 'is-past' : ''} ${esProximo ? 'is-next' : ''}`}
                                            >
                                                <td className="bus-td-time">
                                                    <span>{formatHora(h.horaSalida)}</span>
                                                    {esProximo && <span className="badge-orange bus-table-badge">Próximo</span>}
                                                </td>
                                                <td className="bus-td-arrival">
                                                    {h.horaLlegada ? formatHora(h.horaLlegada) : '—'}
                                                </td>
                                                <td>
                                                    <span className="bus-td-service">{h.servicioRuta}</span>
                                                    <span className="bus-td-operator">{h.operadorNombre}</span>
                                                </td>
                                                <td className="bus-td-status">
                                                    {pasado ? (
                                                        <span className="transporte-row-salido">Salió</span>
                                                    ) : tabDia === 'manana' ? (
                                                        <span className="transporte-row-restante">Mañana</span>
                                                    ) : (
                                                        <span className="transporte-row-restante">{formatearRestante(min)}</span>
                                                    )}
                                                </td>
                                                {mostrarColumnaBoleto && (
                                                    <td>
                                                        {!pasado && h.enlaceReserva ? (
                                                            <ReservationLink
                                                                className="transporte-row-link"
                                                                href={h.enlaceReserva}
                                                                label="Comprar"
                                                            />
                                                        ) : (
                                                            <span className="bus-td-muted">—</span>
                                                        )}
                                                    </td>
                                                )}
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

            </main>

            {rutaMapa && (
                <BusMapModal
                    ruta={rutaMapa}
                    onClose={() => setRutaMapa(null)}
                />
            )}
        </div>
    );
}

export default PaginaBuses;
