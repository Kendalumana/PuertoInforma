import { renovarSesion, limpiarSesion } from './api/sesionCorreo';
import { supabase } from './lib/supabase';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Component, lazy, Suspense, useEffect, useState } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import './styles/Index.css';
import { obtenerCarga } from './api/cargaRutas';

// ── Carga inmediata: Login y Registro son las rutas de entrada ──
import ObjetivoMision from './components/ObjetivoMision';
import AvisosMisiones from './components/AvisosMisiones';
import GuiaInicial from './components/GuiaInicial';
import Login from './components/Login';
import Opciones from './components/Opciones';
import Navbar from './components/Navbar';
import FloatingNav from './components/FloatingNav';
import Registro from './components/Registro';
import AuthCallback from './components/AuthCallback';
import ForgotPassword from './components/ForgotPassword';
import ResetPassword from './components/ResetPassword';

// ── Carga diferida: rutas protegidas solo se descargan cuando el usuario las visita ──
// Esto reduce el bundle inicial de ~700kB a ~150kB
const MapaView       = lazy(obtenerCarga('/'));
import PaginaPerfil from './components/PaginaPerfil';
const PaginaBuses    = lazy(obtenerCarga('/buses'));
const PaginaFerry     = lazy(obtenerCarga('/ferry'));
const PaginaNoticias  = lazy(obtenerCarga('/noticias'));
const PaginaComunidad = lazy(obtenerCarga('/comunidad'));
const PaginaDescargar = lazy(obtenerCarga('/descargar'));

// ── Pantalla de carga fluida estilo ola mientras el chunk se descarga ──
function PantallaCarga() {
    const wavePath = 'M0,38 C120,10 240,66 360,38 C480,10 600,66 720,38 L720,80 L0,80 Z';
    return (
        <div className="wave-screen-loader" role="status" aria-live="polite" aria-label="Cargando">
            <div className="wave-bars" aria-hidden="true">
                <span className="wave-bar" />
                <span className="wave-bar" />
                <span className="wave-bar" />
                <span className="wave-bar" />
                <span className="wave-bar" />
            </div>
            <p className="wave-brand-text">Cargando Meaple...</p>
            <div className="wave-horizon" aria-hidden="true">
                <div className="wave-track">
                    <svg viewBox="0 0 720 80" preserveAspectRatio="none">
                        <path d={wavePath} fill="rgba(232, 98, 26, 0.2)" />
                    </svg>
                    <svg viewBox="0 0 720 80" preserveAspectRatio="none">
                        <path d={wavePath} fill="rgba(232, 98, 26, 0.2)" />
                    </svg>
                </div>
            </div>
        </div>
    );
}

function RutaProtegida({ children }) {
    const token = localStorage.getItem('token');
    const [isAllowed, setIsAllowed] = useState(null);

    useEffect(() => {
        let activo = true;
        async function verificar() {
            let valido = false;
            try {
                const { exp, sub } = jwtDecode(token);
                valido = Boolean(sub && exp * 1000 > Date.now());
                if (!valido) valido = Boolean(await renovarSesion(supabase.auth, token));
            } catch { /* sesión ausente o vencida */ }
            if (!activo) return;
            if (!valido && localStorage.getItem('token') === token) limpiarSesion();
            setIsAllowed(valido);
        }
        verificar();
        return () => { activo = false; };
    }, [token]);

    if (isAllowed === null) return <><Navbar /><PantallaCarga /></>;
    if (!isAllowed) return <Navigate to="/login?from=perfil" replace />;

    return children;
}

class ErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidCatch(error) {
        console.error('[App ErrorBoundary]', error);
    }

    render() {
        if (!this.state.hasError) return this.props.children;
        return (
            <div style={{
                minHeight: '100vh',
                background: 'var(--negro)',
                color: 'var(--blanco)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '2rem',
                textAlign: 'center',
                gap: '1rem',
            }}>
                <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Algo salió mal al cargar esta pantalla</h2>
                <p style={{ margin: 0, color: 'var(--blanco-suave)', maxWidth: 320, fontSize: '0.9rem' }}>
                    Intentá recargar o volvé al mapa principal.
                </p>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                    <button
                        type="button"
                        onClick={() => {
                            this.setState({ hasError: false });
                            window.location.href = '/';
                        }}
                        style={{
                            background: '#E8621A',
                            color: '#fff',
                            border: 'none',
                            padding: '0.7rem 1.25rem',
                            borderRadius: '12px',
                            fontWeight: 700,
                            cursor: 'pointer',
                        }}
                    >
                        Volver al mapa
                    </button>
                </div>
            </div>
        );
    }
}

function App() {
    const navigate = useNavigate();

    useEffect(() => {
        const volverAlLogin = (event) => navigate(event.detail || '/login', { replace: true });
        window.addEventListener('sesion-expirada', volverAlLogin);
        return () => window.removeEventListener('sesion-expirada', volverAlLogin);
    }, [navigate]);

    useEffect(() => {
        if (!Capacitor.isNativePlatform()) return undefined;
        const listenerPromise = CapApp.addListener('appUrlOpen', async ({ url }) => {
            if (!url || !url.startsWith('com.meaple.app://auth')) return;
            await Browser.close().catch(() => {});

            try {
                const parsed = new URL(url);
                const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ''));
                const errorOAuth = parsed.searchParams.get('error_description')
                    || parsed.searchParams.get('error')
                    || hashParams.get('error_description')
                    || hashParams.get('error');

                if (errorOAuth) {
                    navigate('/login?googleError=1', { replace: true });
                    return;
                }

                const code = parsed.searchParams.get('code');
                const accessToken = hashParams.get('access_token');
                const refreshToken = hashParams.get('refresh_token');

                if (code) {
                    await supabase.auth.exchangeCodeForSession(code);
                } else if (accessToken && refreshToken) {
                    await supabase.auth.setSession({
                        access_token: accessToken,
                        refresh_token: refreshToken,
                    });
                }
                navigate('/auth/callback', { replace: true });
            } catch {
                navigate('/login?googleError=1', { replace: true });
            }
        });

        return () => {
            listenerPromise.then((handle) => handle.remove()).catch(() => {});
        };
    }, [navigate]);

    return (
        <ErrorBoundary>
            <Suspense fallback={<PantallaCarga />}>
                <Routes>
                    {/* Rutas públicas — sin lazy, carga inmediata */}
                    <Route path="/login"         element={<Login />} />
                    <Route path="/registro"      element={<Registro />} />
                    <Route path="/auth/callback" element={<AuthCallback />} />
                    <Route path="/recuperar-clave" element={<ForgotPassword />} />
                    <Route path="/restablecer-clave" element={<ResetPassword />} />

                    {/* Rutas de consulta pública — abiertas para visitantes y turistas */}
                    <Route path="/"         element={<MapaView />} />
                    <Route path="/opciones" element={<Opciones />} />
                    <Route path="/buses"    element={<PaginaBuses />} />
                    <Route path="/ferry"    element={<PaginaFerry />} />
                    <Route path="/noticias" element={<PaginaNoticias />} />
                    <Route path="/comunidad" element={<PaginaComunidad />} />
                    <Route path="/comunidad/:id" element={<PaginaComunidad />} />
                    <Route path="/descargar" element={<PaginaDescargar />} />

                    {/* Rutas protegidas — requieren sesión obligatoria */}
                    <Route path="/perfil"   element={<RutaProtegida><PaginaPerfil /></RutaProtegida>} />

                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </Suspense>
            <FloatingNav />
            <GuiaInicial />
            <ObjetivoMision />
            <AvisosMisiones />
        </ErrorBoundary>
    );
}

export default App;
