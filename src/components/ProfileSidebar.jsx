import { useState } from 'react';
import { Check, Lock, Pencil, X } from 'lucide-react';
import { ObtenerLogoRango } from './AnimalLogos';

const roles = {
    TURISTA: 'Turista',
    LOCAL: 'Local',
    ADMINISTRADOR: 'Administrador',
    SOCIO_COMERCIAL: 'Socio comercial',
};

function ProfileSidebar({
    avatarError,
    avatarImage,
    avatarSelected,
    avatarType,
    avatares,
    experiencia,
    formatDate,
    historial,
    isAvatarSaving,
    onSelectAvatar,
    onUploadAvatar,
    onUpdateNombre,
    onToggleAvatarSelector,
    perfil,
    rangoActual,
    rangos,
    session,
    showAvatarSelector,
    sitiosVisitados,
    xpMaximo,
    xpPorcentaje,
}) {
    const [monedaAbierta, setMonedaAbierta] = useState(false);
    const [rangoDetalle, setRangoDetalle] = useState(null);
    const [editandoNombre, setEditandoNombre] = useState(false);
    const [nombreBorrador, setNombreBorrador] = useState('');
    const [guardandoNombre, setGuardandoNombre] = useState(false);
    const [errorNombre, setErrorNombre] = useState(null);

    const puntosActuales = perfil?.puntosTotales ?? perfil?.puntos ?? experiencia ?? 0;

    const rangosOrdenados = [...rangos].sort((a, b) => a.puntosRequeridos - b.puntosRequeridos);
    const siguienteRango = rangosOrdenados.find(r => r.puntosRequeridos > experiencia) || null;

    const nombreUsuario = perfil?.nombreUsuario
        ?? perfil?.nombre
        ?? localStorage.getItem('nombreUsuario')
        ?? session?.user?.user_metadata?.full_name
        ?? session?.user?.user_metadata?.name
        ?? localStorage.getItem('email')?.split('@')[0]
        ?? session?.user?.email?.split('@')[0]
        ?? 'Mi perfil';

    const esNombreGenerado = /^(?:user|usuario)[_-]?[a-f0-9-]{8,}$/i.test(nombreUsuario)
        || /^[a-f0-9-]{16,}$/i.test(nombreUsuario);

    const abrirEdicionNombre = () => {
        const sugerido = esNombreGenerado
            ? (session?.user?.user_metadata?.full_name || session?.user?.user_metadata?.name || '')
            : nombreUsuario;
        setNombreBorrador(sugerido);
        setErrorNombre(null);
        setEditandoNombre(true);
    };

    const guardarNombre = async (e) => {
        e.preventDefault();
        const limpio = nombreBorrador.trim().replace(/\s+/g, ' ');
        if (limpio.length < 3 || limpio.length > 30) {
            setErrorNombre('Debe tener entre 3 y 30 caracteres.');
            return;
        }
        setGuardandoNombre(true);
        setErrorNombre(null);
        try {
            if (onUpdateNombre) await onUpdateNombre(limpio);
            setEditandoNombre(false);
        } catch (err) {
            setErrorNombre(err?.message || 'No se pudo guardar el nombre.');
        } finally {
            setGuardandoNombre(false);
        }
    };

    const rol = roles[perfil?.usuario?.rol];

    const nombreRangoBadge = rangoActual?.nombre
        ? (rangoActual.nombre.includes('(')
            ? rangoActual.nombre.toUpperCase()
            : `${rangoActual.nombre.toUpperCase()} (${(rangoActual.animal || 'CANGREJO').toUpperCase()})`)
        : 'RECIEN LLEGADO (CANGREJO)';

    return (
        <aside className="profile-sidebar">
            <div className="profile-card profile-card--highlight">
                <div className="avatar-wrapper">
                    <button className="avatar-display" onClick={onToggleAvatarSelector} aria-label="Cambiar avatar">
                        {isAvatarSaving ? (
                            <span className="avatar-emoji">⏳</span>
                        ) : avatarType === 'subido' && avatarImage ? (
                            <img src={avatarImage} alt="Avatar" className="avatar-img" />
                        ) : (
                            <span className="avatar-emoji">
                                {avatares.find(avatar => avatar.id === avatarSelected)?.emoji || '🧭'}
                            </span>
                        )}
                    </button>

                    {showAvatarSelector && (
                        <div className="avatar-selector" style={{ top: '130px' }}>
                            <p className="avatar-selector-titulo">Elegí tu avatar</p>
                            <div className="avatares-grid">
                                {avatares.map(avatar => (
                                    <button
                                        key={avatar.id}
                                        className={`avatar-opcion ${avatarSelected === avatar.id && avatarType === 'prediseñado' ? 'activo' : ''}`}
                                        onClick={() => onSelectAvatar(avatar.id)}
                                        aria-label={`Elegir avatar ${avatar.label}`}
                                    >
                                        {avatar.emoji}
                                    </button>
                                ))}
                            </div>
                            <div className="avatar-upload-section">
                                <label className="avatar-upload-btn" style={{ cursor: isAvatarSaving ? 'wait' : 'pointer' }}>
                                    {isAvatarSaving ? '⏳ Subiendo foto...' : '📷 Subir mi foto'}
                                    <input
                                        type="file"
                                        accept="image/*"
                                        disabled={isAvatarSaving}
                                        style={{ display: 'none' }}
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            e.target.value = '';
                                            if (file && onUploadAvatar) onUploadAvatar(file);
                                        }}
                                    />
                                </label>
                                <p className="avatar-upload-hint">Elegí una foto de tu galería o cámara (máx. 5 MB).</p>
                            </div>
                            {avatarError && <p className="avatar-error-msg">⚠️ {avatarError}</p>}
                        </div>
                    )}
                </div>

                {editandoNombre ? (
                    <form className="profile-name-form" onSubmit={guardarNombre}>
                        <input
                            type="text"
                            maxLength={30}
                            autoFocus
                            value={nombreBorrador}
                            onChange={(e) => setNombreBorrador(e.target.value)}
                            placeholder="Tu nombre o alias"
                            aria-label="Nuevo nombre de perfil"
                            disabled={guardandoNombre}
                        />
                        <button type="submit" className="profile-name-save" disabled={guardandoNombre} aria-label="Guardar nombre">
                            <Check size={16} />
                        </button>
                        <button
                            type="button"
                            className="profile-name-cancel"
                            onClick={() => { setEditandoNombre(false); setErrorNombre(null); }}
                            aria-label="Cancelar"
                        >
                            <X size={16} />
                        </button>
                    </form>
                ) : (
                    <div className="profile-name-row">
                        <h2 className="profile-name">{nombreUsuario}</h2>
                        {onUpdateNombre && (
                            <button
                                type="button"
                                className="profile-name-edit-btn"
                                onClick={abrirEdicionNombre}
                                aria-label="Cambiar nombre de perfil"
                                title="Cambiar nombre"
                            >
                                <Pencil size={15} />
                            </button>
                        )}
                    </div>
                )}
                {errorNombre && <p className="profile-name-error">{errorNombre}</p>}
                {!editandoNombre && esNombreGenerado && onUpdateNombre && (
                    <button type="button" className="profile-name-prompt" onClick={abrirEdicionNombre}>
                        ✨ Tocá acá para elegir tu nombre de usuario
                    </button>
                )}
                {rol && <p className="profile-account-role">Cuenta · {rol}</p>}
                <div className="profile-rank-badge">
                    {nombreRangoBadge}
                </div>

                <div className="profile-stats-grid">
                    <button
                        type="button"
                        className="stat-box puntos-box stat-box-interactive"
                        onClick={() => setMonedaAbierta(true)}
                        aria-label="Ver moneda de Puntarenas en grande"
                    >
                        <span className="stat-label">PUNTOS</span>
                        <div className="puntos-stat-value-wrap">
                            <span className="puntos-coin-ring">
                                <img
                                    src="/moneda-faro.png"
                                    alt="Moneda de Puntarenas"
                                    className="puntos-stat-icon"
                                />
                            </span>
                            <span className="stat-value">{puntosActuales}</span>
                        </div>
                        <span className="stat-tap-hint">Tocá para ver</span>
                    </button>
                    <button
                        type="button"
                        className="stat-box rango-box stat-box-interactive"
                        onClick={() => rangoActual && setRangoDetalle(rangoActual)}
                        aria-label="Ver detalle de tu rango actual"
                    >
                        <span className="stat-label">RANGO</span>
                        {rangoActual?.urlIcono ? (
                            <span className="rango-coin-ring">
                                <img src={rangoActual.urlIcono} alt={rangoActual.nombre} className="rango-stat-icon" />
                            </span>
                        ) : (
                            <div className="rango-coin-ring">
                                <ObtenerLogoRango animal={rangoActual?.animal || rangoActual?.nombre || 'cangrejo'} size={44} />
                            </div>
                        )}
                        <span className="rango-stat-name">{rangoActual?.nombre?.split('(')[0]?.trim() ?? 'Recién Llegado'}</span>
                        <span className="stat-tap-hint">Tocá para ver</span>
                    </button>
                </div>

                <div className="xp-container">
                    <div className="xp-header">
                        <span className="xp-title">Progreso de Nivel</span>
                        <span className="xp-numbers">{experiencia} / {xpMaximo} XP</span>
                    </div>
                    <div className="xp-barra">
                        <div className="xp-relleno" style={{ width: `${xpPorcentaje}%` }} />
                    </div>
                </div>
            </div>

            <div className="badges-card">
                <h3 className="badges-title">🏆 Tu Progreso de Rango</h3>
                {siguienteRango && (
                    <p className="badges-next-hint">
                        Te faltan <strong>{Math.max(0, siguienteRango.puntosRequeridos - experiencia)} XP</strong> para alcanzar{' '}
                        <span>{siguienteRango.nombre.split('(')[0].trim()}</span>.
                    </p>
                )}
                <div className="rangos-showcase-grid">
                    {rangosOrdenados.map(rango => {
                        const desbloqueado = experiencia >= rango.puntosRequeridos;
                        const esActual = rangoActual?.id === rango.id;
                        const faltan = Math.max(0, rango.puntosRequeridos - experiencia);
                        const nombreCorto = rango.nombre?.split('(')[0]?.trim() || 'Rango';
                        const progresoRango = rango.puntosRequeridos > 0
                            ? Math.min(100, Math.round((experiencia / rango.puntosRequeridos) * 100))
                            : 100;

                        return (
                            <button
                                key={rango.id}
                                type="button"
                                className={`rango-showcase-card ${desbloqueado ? 'unlocked' : 'locked'}${esActual ? ' current' : ''}`}
                                onClick={() => setRangoDetalle(rango)}
                                aria-label={`${nombreCorto} — ${rango.puntosRequeridos} XP`}
                            >
                                {esActual && <span className="rango-current-pill">ACTUAL</span>}
                                {!desbloqueado && (
                                    <span className="rango-lock-badge" aria-hidden="true">
                                        <Lock size={12} />
                                    </span>
                                )}
                                <div className="rango-medal-wrap">
                                    {rango.urlIcono ? (
                                        <img src={rango.urlIcono} alt={rango.nombre} />
                                    ) : (
                                        <ObtenerLogoRango animal={rango.animal || rango.nombre} size={52} />
                                    )}
                                </div>
                                <span className="rango-card-name">{nombreCorto}</span>
                                {rango.animal && <span className="rango-card-animal">{rango.animal}</span>}
                                <span className="rango-card-xp">
                                    {desbloqueado ? `${rango.puntosRequeridos} XP` : `Faltan ${faltan} XP`}
                                </span>
                                {!desbloqueado && (
                                    <div className="rango-mini-bar">
                                        <div className="rango-mini-bar-fill" style={{ width: `${progresoRango}%` }} />
                                    </div>
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            {historial.length > 0 && (
                <div className="perfil-historial-card">
                    <h3 className="badges-title">📍 Historial de Actividad</h3>
                    <div className="perfil-historial-list">
                        {historial.slice(0, 5).map((item, index) => (
                            <div key={index} className="perfil-historial-item">
                                <span className="perfil-historial-icon">✓</span>
                                <div className="perfil-historial-info">
                                    <span className="perfil-historial-nombre">{item.mision?.titulo || item.titulo || 'Actividad'}</span>
                                    <span className="perfil-historial-fecha">{formatDate(item.fechaCompletado || item.fecha)}</span>
                                </div>
                                {(item.xpGanado || item.mision?.xpRecompensa) && (
                                    <span className="perfil-historial-xp">+{item.xpGanado || item.mision?.xpRecompensa} XP</span>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {sitiosVisitados.length > 0 && (
                <div className="perfil-historial-card">
                    <h3 className="badges-title">🏖️ Sitios Visitados ({sitiosVisitados.length})</h3>
                    <div className="perfil-sitios-grid">
                        {sitiosVisitados.slice(0, 6).map((sitio, index) => (
                            <div key={index} className="perfil-sitio-chip">
                                <span className="perfil-sitio-icono">📍</span>
                                <span className="perfil-sitio-nombre">{sitio.lugar?.nombre || sitio.nombre || 'Lugar'}</span>
                            </div>
                        ))}
                    </div>
                    {sitiosVisitados.length > 6 && <p className="perfil-sitios-mas">+{sitiosVisitados.length - 6} más</p>}
                </div>
            )}

            {monedaAbierta && (
                <div className="perfil-collectible-backdrop" role="dialog" aria-modal="true" aria-label="Moneda El Faro" onClick={() => setMonedaAbierta(false)}>
                    <div className="perfil-collectible-modal" onClick={e => e.stopPropagation()}>
                        <button type="button" className="perfil-collectible-close" onClick={() => setMonedaAbierta(false)} aria-label="Cerrar">
                            <X size={18} />
                        </button>
                        <div className="perfil-collectible-stage coin">
                            <img src="/moneda-faro.png" alt="Moneda El Faro — Provincia de Puntarenas" className="perfil-collectible-img" />
                        </div>
                        <span className="perfil-collectible-tag">MONEDA OFICIAL</span>
                        <h3 className="perfil-collectible-title">El Faro · Puntarenas</h3>
                        <p className="perfil-collectible-balance">{puntosActuales} puntos</p>
                        <p className="perfil-collectible-desc">
                            Completá misiones y explorá lugares del puerto para acumular puntos y desbloquear nuevos rangos.
                        </p>
                    </div>
                </div>
            )}

            {rangoDetalle && (() => {
                const desbloqueado = experiencia >= rangoDetalle.puntosRequeridos;
                const faltan = Math.max(0, rangoDetalle.puntosRequeridos - experiencia);
                const pct = rangoDetalle.puntosRequeridos > 0
                    ? Math.min(100, Math.round((experiencia / rangoDetalle.puntosRequeridos) * 100))
                    : 100;
                return (
                    <div className="perfil-collectible-backdrop" role="dialog" aria-modal="true" aria-label={rangoDetalle.nombre} onClick={() => setRangoDetalle(null)}>
                        <div className="perfil-collectible-modal" onClick={e => e.stopPropagation()}>
                            <button type="button" className="perfil-collectible-close" onClick={() => setRangoDetalle(null)} aria-label="Cerrar">
                                <X size={18} />
                            </button>
                            <div className={`perfil-collectible-stage rango${desbloqueado ? ' unlocked' : ' locked'}`}>
                                {rangoDetalle.urlIcono ? (
                                    <img src={rangoDetalle.urlIcono} alt={rangoDetalle.nombre} className="perfil-collectible-img" />
                                ) : (
                                    <ObtenerLogoRango animal={rangoDetalle.animal || rangoDetalle.nombre} size={130} />
                                )}
                            </div>
                            <span className="perfil-collectible-tag">
                                {desbloqueado ? 'RANGO DESBLOQUEADO' : `META · ${rangoDetalle.puntosRequeridos} XP`}
                            </span>
                            <h3 className="perfil-collectible-title">{rangoDetalle.nombre?.split('(')[0]?.trim() || rangoDetalle.nombre}</h3>
                            {rangoDetalle.animal && <p className="perfil-collectible-animal">{rangoDetalle.animal}</p>}
                            {rangoDetalle.descripcion && <p className="perfil-collectible-desc">{rangoDetalle.descripcion}</p>}
                            <div className="xp-container" style={{ marginTop: '0.75rem' }}>
                                <div className="xp-header">
                                    <span className="xp-title">{desbloqueado ? 'Completado' : `Te faltan ${faltan} XP`}</span>
                                    <span className="xp-numbers">{pct}%</span>
                                </div>
                                <div className="xp-barra">
                                    <div className="xp-relleno" style={{ width: `${pct}%` }} />
                                </div>
                            </div>
                        </div>
                    </div>
                );
            })()}
        </aside>
    );
}

export default ProfileSidebar;
