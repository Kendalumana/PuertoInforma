import { useNavigate } from 'react-router-dom';
import { X, Award, Target, Users, ArrowRight } from 'lucide-react';
import { destinoMision } from '../api/destinos';

function MisionModal({ mision, onClose, lugar }) {
    const navigate = useNavigate();
    if (!mision) return null;
    const destino = destinoMision(mision);
    function ir() {
        onClose();
        const ruta = destino.evento === 'foto_subir' ? destino.ruta + '&mision=' + mision.id : destino.ruta;
        navigate(ruta, { state: { objetivo: destino.evento, titulo: mision.titulo, lugarId: lugar?.lugarId } });
    }
    const progreso = mision.progreso ?? 0;
    const meta = mision.meta ?? 1;
    const completada = Boolean(mision.completada);
    const porcentaje = completada ? 100 : Math.min(100, Math.round((progreso / meta) * 100));
    return (
        <>
            <style>{`
                .mision-modal-overlay {
                    position: fixed;
                    inset: 0;
                    background: rgba(0, 0, 0, 0.8);
                    backdrop-filter: blur(8px);
                    -webkit-backdrop-filter: blur(8px);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 9999;
                    padding: 1rem;
                    animation: fadeIn 0.25s ease;
                }
                .mision-modal-box {
                    background: linear-gradient(180deg, #1C1C1C 0%, #121212 100%);
                    border: 1px solid rgba(232, 98, 26, 0.35);
                    box-shadow: 0 16px 48px rgba(0, 0, 0, 0.7), 0 0 24px rgba(232, 98, 26, 0.15);
                    border-radius: 24px;
                    max-width: 480px;
                    width: 100%;
                    padding: 3rem 1.75rem 1.75rem;
                    position: relative;
                    color: #fff;
                    max-height: 90vh;
                    overflow-y: auto;
                }
                .mision-close-btn {
                    top: 0.9rem !important;
                    right: 0.9rem !important;
                }
                @media (max-width: 640px) {
                    .mision-modal-overlay {
                        align-items: flex-end;
                        padding: 0;
                    }
                    .mision-modal-box {
                        border-radius: 24px 24px 0 0;
                        max-width: 100%;
                        max-height: 92vh;
                        padding: 3rem 1.25rem 2rem;
                        border-top: 3px solid rgba(232, 98, 26, 0.5);
                    }
                    .mision-close-btn {
                        width: 32px !important;
                        height: 32px !important;
                    }
                    /* Modal header: stack icon+title above XP badge */
                    .mision-modal-header {
                        flex-wrap: wrap;
                        gap: 0.5rem !important;
                    }
                    .mision-modal-title-block {
                        flex: 1;
                        min-width: 0;
                    }
                    .mision-modal-title-block h3 {
                        font-size: 1.05rem !important;
                        word-break: break-word;
                    }
                    .mision-xp-badge {
                        flex-shrink: 0;
                        font-size: 0.78rem !important;
                        padding: 0.25rem 0.55rem !important;
                    }
                }
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
            `}</style>
            <div
                className="mision-modal-overlay"
                onClick={onClose}
                role="dialog"
                aria-modal="true"
            >
            <div
                className="mision-modal-box"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Botón cerrar */}
                <button
                    className="mision-close-btn"
                    onClick={onClose}
                    style={{
                        position: 'absolute',
                        top: '1.25rem',
                        right: '1.25rem',
                        background: 'rgba(255, 255, 255, 0.08)',
                        border: 'none',
                        color: 'rgba(255, 255, 255, 0.6)',
                        width: '36px',
                        height: '36px',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        transition: 'all 0.15s'
                    }}
                    aria-label="Cerrar modal"
                >
                    <X size={18} />
                </button>

                {/* Cabecera de la misión */}
                <div className="mision-modal-header" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                    <div style={{
                        background: 'linear-gradient(135deg, rgba(232, 98, 26, 0.25) 0%, rgba(255, 155, 106, 0.15) 100%)',
                        border: '1px solid rgba(232, 98, 26, 0.5)',
                        width: '46px',
                        height: '46px',
                        borderRadius: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.4rem',
                        flexShrink: 0
                    }}>
                        <Target />
                    </div>
                    <div className="mision-modal-title-block" style={{ flex: 1, minWidth: 0 }}>
                        <span style={{ fontSize: '0.75rem', color: '#FF9B6A', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                            {mision.codigo || 'MISIÓN'}
                        </span>
                        <h3 style={{ margin: '0.1rem 0 0 0', fontSize: '1.25rem', fontWeight: 800, color: '#fff', wordBreak: 'break-word' }}>
                            {mision.titulo}
                        </h3>
                    </div>
                    <div className="mision-xp-badge" style={{
                        marginLeft: 'auto',
                        background: 'rgba(232, 98, 26, 0.15)',
                        border: '1px solid #E8621A',
                        borderRadius: '10px',
                        padding: '0.35rem 0.75rem',
                        color: '#FF9B6A',
                        fontWeight: 800,
                        fontSize: '0.85rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        flexShrink: 0,
                        whiteSpace: 'nowrap'
                    }}>
                        <Award size={14} /> +{mision.xp} XP
                    </div>
                </div>

                {/* Instrucciones */}
                <div style={{
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    borderRadius: '14px',
                    padding: '1rem',
                    marginBottom: '1.25rem',
                    lineHeight: 1.5,
                    fontSize: '0.9rem',
                    color: 'rgba(255, 255, 255, 0.85)'
                }}>
                    <strong style={{ color: '#fff', display: 'block', marginBottom: '0.3rem' }}>Instrucciones del Desafío:</strong>
                    {mision.instrucciones || mision.descripcion || 'Completa los requerimientos para ganar tu recompensa en XP.'}
                </div>

                {/* Barra de Progreso */}
                <div style={{ marginBottom: '1.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                        <span style={{ color: completada ? '#81c784' : 'rgba(255,255,255,0.6)' }}>
                            {completada ? '✅ Misión Cumplida' : 'Progreso Actual'}
                        </span>
                        <span style={{ color: '#fff' }}>{progreso} / {meta}</span>
                    </div>
                    <div style={{ height: '8px', background: 'rgba(255,255,255,0.08)', borderRadius: '999px', overflow: 'hidden' }}>
                        <div style={{
                            height: '100%',
                            width: `${porcentaje}%`,
                            background: completada ? 'linear-gradient(90deg, #4CAF50, #81c784)' : 'linear-gradient(90deg, #E8621A, #FF9B6A)',
                            borderRadius: '999px',
                            transition: 'width 0.4s ease'
                        }} />
                    </div>
                </div>

                {completada && (
                    <button
                        type="button"
                        onClick={() => {
                            const params = new URLSearchParams({ publicar: '1' });
                            if (mision.id) params.set('mision', String(mision.id));
                            if (mision.titulo) params.set('titulo', mision.titulo);
                            onClose?.();
                            navigate(`/comunidad?${params.toString()}`);
                        }}
                        style={{
                            width: '100%',
                            padding: '0.8rem',
                            marginBottom: '0.75rem',
                            background: 'rgba(232, 98, 26, 0.16)',
                            border: '1px solid rgba(232, 98, 26, 0.5)',
                            borderRadius: '14px',
                            color: '#ffb88c',
                            fontWeight: 700,
                            fontSize: '0.9rem',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.45rem'
                        }}
                    >
                        <Users size={16} /> Publicar en Comunidad
                    </button>
                )}

                {!completada && destino && (
                    <div className="mision-destino">
                        <p>{lugar?.lugarNombre || destino.ayuda}</p>
                        <button type="button" onClick={ir}>{lugar && destino.evento !== 'qr_escanear' ? 'Abrir este lugar' : destino.boton} <ArrowRight size={18} /></button>
                    </div>
                )}
            </div>
        </div>
        </>
    );
}

export default MisionModal;
