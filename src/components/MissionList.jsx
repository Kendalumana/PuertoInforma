import { useState, useMemo, useEffect, useRef } from 'react';
import { Camera, CheckCircle2, ChevronRight, MapPin, QrCode, Target } from 'lucide-react';
import MisionModal from './MisionModal';

const DIFICULTADES = [
    { id: 'facil', nombre: 'Fáciles', rango: 'Hasta 30 XP', max: 30 },
    { id: 'media', nombre: 'Intermedias', rango: '31–60 XP', max: 60 },
    { id: 'dificil', nombre: 'Difíciles', rango: '61–100 XP', max: 100 },
    { id: 'experta', nombre: 'Expertas', rango: 'Más de 100 XP', max: Infinity }
];

function obtenerXp(mision) {
    return Number(mision.xp ?? mision.xpRecompensa ?? mision.xp_recompensa ?? 10);
}

function MissionList({ origen, confirmada, destacada, rangos = [], misiones = [], perfilMisiones = [], tabActiva = 'todas', niveles = null, nivelActual = 1 }) {
    const [nivelSeleccionado, setNivelSeleccionado] = useState('todos');
    const [seleccion, setMisionParaModal] = useState(undefined);

    // Normalizar lista de misiones — ESCONDER completamente las misiones bloqueadas por rango
    const listaCompleta = useMemo(() => {
        if (niveles && Array.isArray(niveles) && niveles.length > 0) {
            const disponibles = [];
            niveles.forEach(g => {
                // Si el nivel está bloqueado o supera el nivel actual del usuario, no se muestra
                if (g.bloqueado || (nivelActual && g.nivel > nivelActual)) return;
                (g.misiones || []).forEach(m => {
                    if (m.bloqueada) return;
                    disponibles.push({
                        ...m,
                        xp: obtenerXp(m),
                        nivelGrupo: g.nivel,
                        completada: Boolean(m.completada || (confirmada && (m.codigo || m.id) === confirmada)),
                        bloqueada: false
                    });
                });
            });
            return disponibles;
        }

        // Formato legado o plano — filtrar cualquier misión bloqueada o de nivel superior
        return misiones
            .filter(m => {
                const req = m.nivelRequerido ?? m.nivel_requerido ?? m.nivelGrupo ?? 1;
                if (m.bloqueada) return false;
                if (nivelActual && req > nivelActual) return false;
                return true;
            })
            .map(m => {
                const perfilM = (perfilMisiones || []).find(item => item.mision?.id === m.id);
                const completada = Boolean(m.completada || perfilM?.completada || (confirmada && (m.codigo || m.id) === confirmada));
                const progreso = m.progreso ?? perfilM?.progreso ?? perfilM?.contadorVisitas ?? 0;
                const meta = m.meta ?? perfilM?.meta ?? 1;
                const xp = obtenerXp(m);
                return {
                    ...m,
                    nivelGrupo: m.nivelRequerido ?? m.nivel_requerido ?? m.nivelGrupo ?? 1,
                    xp,
                    meta,
                    progreso,
                    completada,
                    instrucciones: m.instrucciones || m.descripcion || 'Completa esta misión para ganar recompensas.'
                };
            });
    }, [misiones, perfilMisiones, niveles, nivelActual, confirmada]);

    const misionParaModal = seleccion === undefined
        ? listaCompleta.find(m => m.id === origen?.misionId)
        : seleccion;

    // Filtrar por tab (todas / pendientes) y por nivel
    const misionesFiltradas = useMemo(() => {
        return listaCompleta.filter(m => {
            const matchEstado = tabActiva === 'todas' ||
                (tabActiva === 'completadas' ? m.completada : !m.completada);
            const matchNivel = nivelSeleccionado === 'todos'
                ? true
                : (m.nivel_requerido || m.nivelGrupo) === Number(nivelSeleccionado);
            return matchEstado && matchNivel;
        });
    }, [listaCompleta, tabActiva, nivelSeleccionado]);

    // Niveles disponibles para los chips de filtro
    const nivelesDisponibles = useMemo(() => {
        const setNiveles = new Set();
        listaCompleta.forEach(m => {
            const n = m.nivel_requerido || m.nivelGrupo;
            if (n) setNiveles.add(n);
        });
        return Array.from(setNiveles).sort((a, b) => a - b);
    }, [listaCompleta]);

    return (
        <div className="mission-list-wrapper">
            {/* Selector de Niveles (si hay más de 1 nivel) */}
            {nivelesDisponibles.length > 1 && (
                <div style={{
                    display: 'flex',
                    gap: '0.5rem',
                    marginBottom: '1.25rem',
                    flexWrap: 'wrap'
                }}>
                    <button
                        onClick={() => setNivelSeleccionado('todos')}
                        className={`filter-btn ${nivelSeleccionado === 'todos' ? 'active' : ''}`}
                        style={{ fontSize: '0.82rem', padding: '0.4rem 0.9rem' }}
                    >
                        Todos los niveles
                    </button>
                    {nivelesDisponibles.map(n => {
                        const rango = rangos.find(r => Number(r.nivel) === Number(n));
                        const animal = rango?.animal || rango?.nombre?.match(/\(([^)]+)\)/)?.[1];
                        return (
                            <button
                                key={n}
                                onClick={() => setNivelSeleccionado(n)}
                                className={`filter-btn ${nivelSeleccionado === n ? 'active' : ''}`}
                                style={{ fontSize: '0.82rem', padding: '0.4rem 0.9rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                            >
                                {rango?.urlIcono && <img src={rango.urlIcono} alt="" width="24" height="24" />}
                                <span>Nivel {n}{animal && ` (${animal})`}</span>
                            </button>
                        );
                    })}
                </div>
            )}

            {misionesFiltradas.length === 0 && <p className="mission-empty">No hay misiones disponibles para este filtro.</p>}
            {DIFICULTADES.map(({ id, nombre, rango }) => {
                const grupo = misionesFiltradas.filter(m => DIFICULTADES.find(d => m.xp <= d.max)?.id === id);
                if (!grupo.length) return null;
                return (
                    <section key={id} className={`mission-group mission-group--${id}`}>
                        <h3 className="mission-group-heading">
                            {nombre}
                            <span>{rango}</span>
                        </h3>
                        <div className="missions-minimal-list">
                            {grupo.map((mision, index) => (
                                <MissionCard
                                    key={mision.id ?? mision.codigo ?? index}
                                    destacar={Boolean(destacada && destacada === (mision.codigo || mision.id) && tabActiva === 'completadas')}
                                    mision={mision}
                                    onSelect={setMisionParaModal}
                                />
                            ))}
                        </div>
                    </section>
                );
            })}

            {/* Modal de Detalle de Misión (con Foto y QR) */}
            {misionParaModal && (
                <MisionModal
                    mision={misionParaModal}
                    lugar={misionParaModal.id === origen?.misionId ? origen : null}
                    onClose={() => setMisionParaModal(null)}
                />
            )}
        </div>
    );
}

function MissionCard({ mision, onSelect, destacar }) {
    const tarjeta = useRef(null);
    useEffect(() => {
        if (!destacar) return;
        const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        tarjeta.current.focus({ preventScroll: true });
        tarjeta.current.scrollIntoView({ block: 'center', behavior: reducir ? 'instant' : 'smooth' });
    }, [destacar]);
    const completada = Boolean(mision.completada);
    const meta = mision.meta || 1;
    const progreso = mision.progreso ?? 0;
    const porcentaje = completada
        ? 100
        : Math.min(100, Math.round((progreso / meta) * 100));

    const requiereFoto = Boolean(
        mision.requiereFoto ||
        mision.tipo === 'FOTO' ||
        /foto|fotograf|selfie|captur/i.test(mision.titulo || '') ||
        /foto|fotograf|selfie|captur/i.test(mision.instrucciones || mision.descripcion || '')
    );

    const requiereQR = Boolean(
        mision.requiereQR ||
        mision.tipo === 'QR' ||
        /qr|código\s*qr|escan/i.test(mision.titulo || '') ||
        /qr|código\s*qr|escan/i.test(mision.instrucciones || mision.descripcion || '')
    );

    const esCheckin = Boolean(
        mision.tipo === 'VISITA' ||
        /check-?in|gps/i.test(mision.titulo || '') ||
        /check-?in|gps/i.test(mision.instrucciones || mision.descripcion || '')
    );

    const etiquetaTipo = requiereFoto
        ? 'Foto'
        : requiereQR
            ? 'QR'
            : esCheckin
                ? 'Ubicación'
                : null;

    const Icono = completada
        ? CheckCircle2
        : requiereFoto
            ? Camera
            : requiereQR
                ? QrCode
                : esCheckin
                    ? MapPin
                    : Target;

    return (
        <button
            type="button"
            className={`mission-min-card${completada ? ' is-done' : ''}`}
            ref={tarjeta}
            data-destacada={destacar || undefined}
            onClick={() => onSelect(mision)}
        >
            <span className={`mission-min-icon${completada ? ' is-done' : ''}`} aria-hidden="true">
                <Icono size={18} strokeWidth={2.1} />
            </span>

            <span className="mission-min-body">
                <span className="mission-min-top">
                    <span className="mission-min-title">{mision.titulo}</span>
                </span>
                <span className="mission-min-desc">
                    {mision.instrucciones || mision.descripcion || 'Completá esta misión para ganar XP.'}
                </span>
                <span className="mission-min-meta">
                    {etiquetaTipo && <span className="mission-min-tag">{etiquetaTipo}</span>}
                    {meta > 1 && <span className="mission-min-count">{completada ? `${meta}/${meta}` : `${progreso}/${meta}`}</span>}
                    {completada && <span className="mission-min-done-label">Completada</span>}
                </span>
                {meta > 1 && (
                    <span className="mission-min-bar">
                        <span className="mission-min-bar-fill" style={{ width: `${porcentaje}%` }} />
                    </span>
                )}
            </span>

            <span className="mission-min-right">
                <span className="mission-min-xp">+{mision.xp} XP</span>
                <ChevronRight size={15} className="mission-min-chevron" aria-hidden="true" />
            </span>
        </button>
    );
}

export default MissionList;
