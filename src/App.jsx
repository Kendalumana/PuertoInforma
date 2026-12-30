import { renovarSesion, limpiarSesion } from './api/sesionCorreo';
import { supabase } from './lib/supabase';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Component, lazy, Suspense, useEffect, useState } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import './styles/Index.css';

// ── Carga inmediata: Login y Registro son las rutas de entrada ──
import Login from './components/Login';
import Navbar from './components/Navbar';
import FloatingNav from './components/FloatingNav';
import Registro from './components/Registro';
import AuthCallback from './components/AuthCallback';
import ForgotPassword from './components/ForgotPassword';
import ResetPassword from './components/ResetPassword';

// ── Carga diferida: rutas protegidas solo se descargan cuando el usuario las visita ──
// Esto reduce el bundle inicial de ~700kB a ~150kB
const MapaView       = lazy(() => import('./components/MapaView'));
import PaginaPerfil from './components/PaginaPerfil';
const PaginaBuses    = lazy(() => import('./components/PaginaBuses'));
const PaginaFerry     = lazy(() => import('./components/PaginaFerry'));
const PaginaNoticias  = lazy(() => import('./components/PaginaNoticias'));
const PaginaComunidad = lazy(() => import('./components/PaginaComunidad'));

// ── Pantalla de carga mientras el chunk se descarga ──
function PantallaCarga() {
    return (
        <div style={{
            minHeight: '100vh',
            background: 'radial-gradient(circle at 50% 50%, #2A1A10 0%, #0D0D0D 80%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '1rem',
        }}>
            <div style={{
                width: '48px',
                height: '48px',
                border: '4px solid rgba(232, 98, 26, 0.2)',
                borderTopColor: '#E8621A',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite',
            }} />
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.85rem', fontFamily: 'Inter, sans-serif' }}>
                Cargando...
            </p>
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
                background: '#1A1A1A',
                color: '#fff',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '2rem',
                textAlign: 'center',
                gap: '1rem',
            }}>
                <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Algo salió mal al cargar esta pantalla</h2>
                <p style={{ margin: 0, color: '#aaa', maxWidth: 320, fontSize: '0.9rem' }}>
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
                    <Route path="/buses"    element={<PaginaBuses />} />
                    <Route path="/ferry"    element={<PaginaFerry />} />
                    <Route path="/noticias" element={<PaginaNoticias />} />
                    <Route path="/comunidad" element={<PaginaComunidad />} />
                    <Route path="/comunidad/:id" element={<PaginaComunidad />} />

                    {/* Rutas protegidas — requieren sesión obligatoria */}
                    <Route path="/perfil"   element={<RutaProtegida><PaginaPerfil /></RutaProtegida>} />

                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </Suspense>
            <FloatingNav />
        </ErrorBoundary>
    );
}

export default App;
