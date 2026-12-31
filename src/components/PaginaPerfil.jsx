import { reportarEvento } from '../hooks/useEventoMision';
import { accionGuia } from '../api/guia';
import { reconciliarPerfil } from '../api/saldoMisiones.js';
import { jwtDecode } from 'jwt-decode';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import axios, { axiosPrivate } from '../api/axios';
import { subirImagenStorage } from '../utils/subirImagen';
import Navbar from './Navbar';
import MisionDiarias from './MisionDiarias';
import MissionList from './MissionList';
import ProfileSidebar from './ProfileSidebar';
import '../styles/Perfil.css';

const AVATARES = [
  { id: 1, emoji: '🧑‍✈️', label: 'Capitán' },
  { id: 2, emoji: '🏄', label: 'Surfista' },
  { id: 3, emoji: '🎣', label: 'Pescador' },
  { id: 4, emoji: '🌴', label: 'Explorador' },
  { id: 5, emoji: '⚓', label: 'Marinero' },
  { id: 6, emoji: '🦀', label: 'Cangrejo' },
];

const XP_SIGUIENTE_NIVEL = 500;

const RANGOS_FALLBACK = [
  {
    id: 1,
    nivel: 1,
    nombre: 'Recién Llegado (Cangrejo)',
    animal: 'Cangrejo',
    puntosRequeridos: 0,
    urlIcono: 'https://bikhrlcljursgwuqereh.supabase.co/storage/v1/object/public/rangos/cangrejo-removebg-preview.png',
    descripcion: 'Iniciando en las aguas del puerto como un ágil cangrejo.'
  },
  {
    id: 2,
    nivel: 2,
    nombre: 'Explorador (Lapa)',
    animal: 'Lapa',
    puntosRequeridos: 100,
    urlIcono: 'https://bikhrlcljursgwuqereh.supabase.co/storage/v1/object/public/rangos/lapa-removebg-preview.png',
    descripcion: 'Sobrevuelas el Paseo de los Turistas conociendo cada rincón.'
  },
  {
    id: 3,
    nivel: 3,
    nombre: 'Conocedor (Iguana)',
    animal: 'Iguana',
    puntosRequeridos: 250,
    urlIcono: 'https://bikhrlcljursgwuqereh.supabase.co/storage/v1/object/public/rangos/iguana-removebg-preview.png',
    descripcion: 'Explorador constante del Golfo de Nicoya y sus playas.'
  },
  {
    id: 4,
    nivel: 4,
    nombre: 'Guía Local (Zanate)',
    animal: 'Zanate',
    puntosRequeridos: 500,
    urlIcono: 'https://bikhrlcljursgwuqereh.supabase.co/storage/v1/object/public/rangos/zanate-removebg-preview.png',
    descripcion: 'Audaz, ágil y conocedor de cada secreto y ruta porteña.'
  },
  {
    id: 5,
    nivel: 5,
    nombre: 'Embajador (Cocodrilo)',
    animal: 'Cocodrilo',
    puntosRequeridos: 1000,
    urlIcono: 'https://bikhrlcljursgwuqereh.supabase.co/storage/v1/object/public/rangos/cocodrilo-removebg-preview.png',
    descripcion: 'El coloso y protector absoluto del Estero y Puntarenas.'
  }
];

async function guardarAvatar(tipo, valor, usuarioId) {
  try {
    const response = await axiosPrivate.put('/perfil/avatar', { tipo, valor, usuarioId });
    return response.data;
  } catch (error) {
    console.error('❌ Error al guardar avatar:', error);
    throw new Error('No se pudo guardar el avatar');
  }
}

async function guardarNombreUsuario(nombreUsuario, usuarioId) {
  const response = await axiosPrivate.put('/perfil/nombre', { nombreUsuario, usuarioId });
  return response.data;
}

// Distingue timeout de otros errores
function mensajeError(err) {
  const esTimeout = err?.code === 'ECONNABORTED' || err?.message?.includes('timeout');
  const es500 = err?.response?.status >= 500;
  if (esTimeout) return 'El servidor tardó en responder. Reintentá en unos segundos.';
  if (es500) return 'Error en el servidor (500). Reintentá en un momento.';
  return 'No se pudo cargar. Reintentá.';
}

function PaginaPerfil() {
  const navigate = useNavigate();
  const { key: visita, state } = useLocation();
  const [premios, setPremios] = useState([]);
  const premio = premios[0] ?? null;
  const [confirmada, setConfirmada] = useState(null);
  const [destacada, setDestacada] = useState(null);
  const alTerminar = useCallback(() => {
    setDestacada(premio?.codigo || premio?.misionId);
    setPremios(prev => prev[0] === premio ? prev.slice(1) : prev);
  }, [premio]);

  const [avatarTipo, setAvatarTipo] = useState('prediseñado');
  const [avatarSeleccionado, setAvatarSeleccionado] = useState(1);
  const [avatarImagen, setAvatarImagen] = useState(null);
  const [mostrarSelector, setMostrarSelector] = useState(false);
  const [tabActiva, setTabActiva] = useState('todas');
  const [guardandoAvatar, setGuardandoAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState(null);

  const [perfil, setPerfil] = useState(null);
  const saldoRecibido = useRef(null);
  const [misiones, setMisiones] = useState([]);
  const [nivelesMisiones, setNivelesMisiones] = useState(null);
  const [perfilMisiones, setPerfilMisiones] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [rangos, setRangos] = useState(RANGOS_FALLBACK);
  const [sitiosVisitados, setSitiosVisitados] = useState([]);

  // Estados separados para carga/error del perfil completo vs. solo misiones
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);           // error total (sesión/perfil)
  const [errorMisiones, setErrorMisiones] = useState(null); // error parcial: solo misiones
  const [cargandoMisiones, setCargandoMisiones] = useState(true);
  const [catalogoCargado, setCatalogoCargado] = useState(false);

  const [reintento, setReintento] = useState(0);

  const [intentoPerfil, setIntentoPerfil] = useState(0);
  const [session, setSession] = useState(null);
  const [userId, setUserId] = useState(null);
  const [perfilId, setPerfilId] = useState(null);

  // ── Carga del perfil y sesión ──────────────────────────────
  useEffect(() => {
    let vigente = true;
    async function cargarPerfil() {
      setCargando(true);
      setError(null);
      try {
        const { data: { session: s } } = await supabase.auth.getSession();
        if (s) {
          setSession(s);
        }

        const localToken = localStorage.getItem('token');
        if (!localToken && !s) {
          navigate('/login');
          return;
        }

        const resolvedUserId = localToken ? jwtDecode(localToken).sub : s.user.id;
        if (!resolvedUserId) throw new Error('No se pudo identificar la cuenta.');

        setUserId(resolvedUserId);

        const recibido = state?.premio;
        const abrirPremio = recibido?.id === resolvedUserId && Date.now() - state.instante < 30000;
        setPremios(prev => {
          const vigentes = prev.filter(p => p.id === resolvedUserId);
          if (abrirPremio && !vigentes.some(p => p.codigo === recibido.codigo && p.misionId === recibido.misionId
            && p.experienciaXp === recibido.experienciaXp)) return [...vigentes, recibido];
          return vigentes;
        });
        setConfirmada(abrirPremio ? recibido.codigo || recibido.misionId : null);
        setDestacada(null);
        if (abrirPremio) setTabActiva(recibido.diaria ? 'diarias' : 'completadas');
        if (state?.misionId) setTabActiva(state.diaria ? 'diarias' : 'todas');
        setMostrarSelector(state?.objetivo === 'perfil_avatar');
        // Cargar datos del perfil sin pisar un saldo confirmado durante esta lectura.
        const saldoAnterior = saldoRecibido.current;
        const resPerfil = await axiosPrivate.get(`/perfil/usuario/${resolvedUserId}`);
        if (!vigente) return;
        const datosPerfil = reconciliarPerfil(resPerfil.data, resolvedUserId, saldoAnterior, saldoRecibido.current);
        setPerfil(datosPerfil);
        setPerfilId(datosPerfil.id);
        accionGuia('perfil_ver', undefined, resolvedUserId);

        if (datosPerfil.avatarTipo && datosPerfil.avatarValor) {
          if (datosPerfil.avatarTipo === 'emoji') {
            const emojiId = parseInt(datosPerfil.avatarValor, 10);
            if (!isNaN(emojiId)) {
              setAvatarTipo('prediseñado');
              setAvatarSeleccionado(emojiId);
            }
          } else if (datosPerfil.avatarTipo === 'imagen') {
            setAvatarTipo('subido');
            setAvatarImagen(datosPerfil.avatarValor);
          }
        }

      } catch (err) {
        if (!vigente) return;
        console.error(err);
        setError(mensajeError(err));
      } finally {
        if (vigente) setCargando(false);
      }
    }

    cargarPerfil();
    return () => { vigente = false; };
  }, [navigate, intentoPerfil, visita, state]);

  // ── Carga de misiones — separada del perfil para poder reintentar ──
  const cargarMisiones = useCallback(async (pid, signal) => {
    if (!pid) return;
    setCargandoMisiones(true);
    setErrorMisiones(null);
    try {
      // Rangos y misiones globales se consultan en la API pública
      const [resMisiones, resRangos, resPerfilMisiones, resHistorial, resVisitados] =
        await Promise.allSettled([
          axios.get('/mision'),
          axios.get('/rango'),
          axiosPrivate.get(`/mision/perfil/${pid}`),
          axiosPrivate.get(`/mision/historial/${pid}`),
          axiosPrivate.get(`/mision/visitados/${pid}`),
        ]);

      if (signal.aborted) return;
      const catalogo = resMisiones.value?.data;
      if (Array.isArray(catalogo) || Array.isArray(catalogo?.niveles)) {
        setNivelesMisiones(Array.isArray(catalogo?.niveles) ? catalogo.niveles : null);
        setMisiones(Array.isArray(catalogo) ? catalogo : []);
        setCatalogoCargado(true);
      } else {
        setErrorMisiones(mensajeError(resMisiones.reason));
      }

      if (resRangos.status === 'fulfilled' && (resRangos.value.data || []).length > 0) {
        setRangos(resRangos.value.data.map(rango => {
          if (rango.urlIcono) return rango;
          const nombre = (rango.animal || rango.nombre || '').toLowerCase();
          const pin = RANGOS_FALLBACK.find(r => nombre.includes(r.animal.toLowerCase()))
            ?? RANGOS_FALLBACK.find(r => r.nivel === rango.nivel);
          return { ...rango, urlIcono: pin?.urlIcono };
        }));
      }

      if (resPerfilMisiones.status === 'fulfilled') setPerfilMisiones(resPerfilMisiones.value.data || []);
      if (resHistorial.status === 'fulfilled')      setHistorial(resHistorial.value.data || []);
      if (resVisitados.status === 'fulfilled')      setSitiosVisitados(resVisitados.value.data || []);


    } catch (err) {
      if (!signal.aborted) setErrorMisiones(mensajeError(err));
    } finally {
      if (!signal.aborted) setCargandoMisiones(false);
    }
  }, []);

  // Disparar carga de misiones cuando tengamos el perfilId (o al reintentar)
  useEffect(() => {
    if (perfilId) {
      const control = new AbortController();
      cargarMisiones(perfilId, control.signal);
      return () => control.abort();
    }
  }, [perfilId, reintento, cargarMisiones, visita]);

  useEffect(() => {
    function actualizar({ detail }) {
      if (detail.id !== localStorage.getItem('usuarioId')) return;
      setPremios(prev => [...prev, detail]);
      setConfirmada(detail.codigo || detail.misionId);
      setDestacada(null);
    }
    function avance({ detail }) {
      if (detail.id !== localStorage.getItem('usuarioId')) return;
      saldoRecibido.current = detail;
      const { experienciaXp, puntosTotales } = detail;
      setPerfil(prev => prev?.usuario?.id === detail.id ? { ...prev, experienciaXp, puntosTotales } : prev);
      setReintento(n => n + 1);
    }
    window.addEventListener('meaple:premio', actualizar);
    window.addEventListener('meaple:avance', avance);
    return () => {
      window.removeEventListener('meaple:premio', actualizar);
      window.removeEventListener('meaple:avance', avance);
    };
  }, []);

  const xpActual = perfil?.experienciaXp ?? 0;
  const rangoActual = [...rangos]
    .filter(r => xpActual >= r.puntosRequeridos)
    .sort((a, b) => b.puntosRequeridos - a.puntosRequeridos)[0];

  const handleSeleccionarEmoji = async (id) => {
    setAvatarSeleccionado(id);
    setAvatarTipo('prediseñado');
    setMostrarSelector(false);
    setGuardandoAvatar(true);
    setAvatarError(null);
    const resolvedId = userId || session?.user?.id;
    if (!resolvedId) {
      setAvatarError('No hay sesión activa. Iniciá sesión nuevamente.');
      setGuardandoAvatar(false);
      return;
    }
    try {
      await guardarAvatar('emoji', id.toString(), resolvedId);
      accionGuia('perfil_avatar', undefined, resolvedId);
    } catch {
      setAvatarError('No se pudo guardar el avatar. Reintentá.');
    } finally {
      setGuardandoAvatar(false);
    }
  };

  const handleSubirAvatar = async (file) => {
    if (!file) return;
    const resolvedId = userId || session?.user?.id;
    if (!resolvedId) {
      setAvatarError('No hay sesión activa. Iniciá sesión nuevamente.');
      return;
    }
    setGuardandoAvatar(true);
    setAvatarError(null);
    try {
      const publicUrl = await subirImagenStorage(file, {
        bucket: 'avatars',
        folder: `perfil-${resolvedId}`,
        maxDim: 512,
      });
      await guardarAvatar('imagen', publicUrl, resolvedId);
      accionGuia('perfil_avatar', undefined, resolvedId);
      reportarEvento('perfil_completar');
      setAvatarImagen(publicUrl);
      setAvatarTipo('subido');
      setMostrarSelector(false);
    } catch (err) {
      setAvatarError(err?.message || 'No se pudo subir tu foto. Reintentá.');
    } finally {
      setGuardandoAvatar(false);
    }
  };

  const handleActualizarNombre = async (nuevoNombre) => {
    const resolvedId = userId || session?.user?.id;
    if (!resolvedId) {
      throw new Error('No hay sesión activa. Iniciá sesión nuevamente.');
    }
    try {
      const data = await guardarNombreUsuario(nuevoNombre, resolvedId);
      const finalName = data?.nombreUsuario || nuevoNombre.trim();
      setPerfil((prev) => (prev ? { ...prev, nombreUsuario: finalName } : prev));
      localStorage.setItem('nombreUsuario', finalName);
      reportarEvento('perfil_completar');
      return finalName;
    } catch (err) {
      const msg = err?.response?.data?.message || 'No se pudo guardar tu nombre. Intentá otro.';
      throw new Error(msg);
    }
  };

  const formatearFecha = (isoString) => {
    if (!isoString) return '—';
    return new Date(isoString).toLocaleDateString('es-CR', {
      day: '2-digit', month: 'short', year: 'numeric'
    });
  };

  // ── Skeleton de carga inicial ──
  if (cargando) return (
    <div className="profile-page">
      <Navbar />
      <div className="profile-layout">
        <aside className="profile-sidebar">
          <div className="skeleton-card">
            <div className="skeleton-avatar"></div>
            <div className="skeleton-line wide"></div>
            <div className="skeleton-line medium"></div>
            <div className="skeleton-stats">
              <div className="skeleton-stat-box"></div>
              <div className="skeleton-stat-box"></div>
            </div>
            <div className="skeleton-bar"></div>
          </div>
        </aside>
        <main className="profile-main-content">
          <div className="skeleton-line wide" style={{ height: '2rem', marginBottom: '1.5rem', maxWidth: '250px' }}></div>
          <div className="missions-grid">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="skeleton-mission-card">
                <div className="skeleton-mission-img"></div>
                <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  <div className="skeleton-line wide"></div>
                  <div className="skeleton-line medium"></div>
                  <div className="skeleton-line short"></div>
                </div>
              </div>
            ))}
          </div>
        </main>
      </div>
    </div>
  );

  // ── Error crítico (sesión / red) ──
  if (error) return (
    <div className="profile-page">
      <Navbar />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '1.5rem', minHeight: '100vh' }}>
      <div style={{ fontSize: '3rem' }}>⚠️</div>
      <p style={{ color: '#ef5350', fontWeight: 700, fontSize: '1rem', textAlign: 'center', maxWidth: '300px' }}>
        {error}
      </p>
      <button
        onClick={() => setIntentoPerfil(r => r + 1)}
        style={{ background: 'linear-gradient(to right,#FF9B6A,#E85D04)', color: '#fff', border: 'none', padding: '0.7rem 2rem', borderRadius: '12px', fontWeight: 700, cursor: 'pointer', fontSize: '0.95rem' }}
      >
        🔄 Reintentar
      </button>
      </div>
    </div>
  );

  return (
    <div className="profile-page">
      <Navbar />

      <div className="profile-layout">

        <ProfileSidebar
          avatarError={avatarError}
          avatarImage={avatarImagen}
          avatarSelected={avatarSeleccionado}
          avatarType={avatarTipo}
          avatares={AVATARES}
          experiencia={xpActual}
          formatDate={formatearFecha}
          historial={historial}
          isAvatarSaving={guardandoAvatar}
          onSelectAvatar={handleSeleccionarEmoji}
          onUploadAvatar={handleSubirAvatar}
          onUpdateNombre={handleActualizarNombre}
          onToggleAvatarSelector={() => setMostrarSelector(valor => !valor)}
          perfil={perfil}
          rangoActual={rangoActual}
          rangos={rangos}
          session={session}
          showAvatarSelector={mostrarSelector}
          sitiosVisitados={sitiosVisitados}
          xpMaximo={XP_SIGUIENTE_NIVEL}
          premio={premio}
          alTerminar={alTerminar}
        />

        <main className="profile-main-content" aria-busy={cargandoMisiones}>
          <div className="main-header">
            <div className="main-title">
              <h2>{tabActiva === 'completadas' ? 'Misiones completadas' : 'Misiones disponibles'}</h2>
              <p>Explora la ciudad, completa desafíos y sube de nivel.</p>
            </div>
            <div className="main-filters">
              <button
                className={`filter-btn ${tabActiva === 'todas' ? 'active' : ''}`}
                onClick={() => setTabActiva('todas')}
              >
                Todas
              </button>
              <button
                className={`filter-btn ${tabActiva === 'pendientes' ? 'active' : ''}`}
                onClick={() => setTabActiva('pendientes')}
              >
                Pendientes
              </button>
              <button
                className={`filter-btn ${tabActiva === 'completadas' ? 'active' : ''}`}
                onClick={() => setTabActiva('completadas')}
              >
                Completadas
              </button>
              <button className={tabActiva === 'diarias' ? 'filter-btn active' : 'filter-btn'}
                onClick={() => setTabActiva('diarias')}>
                Diarias
              </button>
            </div>
          </div>

          {/* ── Banner de error de misiones (sin bloquear el resto del perfil) ── */}
          {errorMisiones && !cargandoMisiones && (
            <div className="misiones-error-banner" role="alert">
              <span className="misiones-error-icon">📡</span>
              <div className="misiones-error-texto">
                <strong>No se pudieron cargar las misiones</strong>
                <p>{errorMisiones}</p>
              </div>
              <button
                className="misiones-retry-btn"
                onClick={() => setReintento(r => r + 1)}
              >
                🔄 Reintentar
              </button>
            </div>
          )}

          {/* ── Skeleton de misiones cargando ── */}
          {cargandoMisiones && !catalogoCargado && tabActiva !== 'diarias' && (
            <div className="missions-grid">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="skeleton-mission-card">
                  <div className="skeleton-mission-img"></div>
                  <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    <div className="skeleton-line wide"></div>
                    <div className="skeleton-line medium"></div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ── Lista de misiones ── */}
          {tabActiva === 'diarias' ? <MisionDiarias key={visita} origen={state} perfilMisiones={perfilMisiones} destacada={destacada} /> : catalogoCargado && (
            <MissionList
              key={visita}
              origen={state}
              confirmada={confirmada}
              destacada={destacada}
              rangos={rangos}
              misiones={misiones}
              perfilMisiones={perfilMisiones}
              tabActiva={tabActiva}
              niveles={nivelesMisiones}
              nivelActual={Math.floor(xpActual / XP_SIGUIENTE_NIVEL) + 1}
            />
          )}
        </main>

      </div>
    </div>
  );
}

export default PaginaPerfil;
