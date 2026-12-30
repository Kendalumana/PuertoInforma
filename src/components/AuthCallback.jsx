import { activarGuia } from '../api/guia';
import { guardarSesionCorreo } from '../api/sesionCorreo';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import axios from '../api/axios';

function AuthCallback() {
    const navigate = useNavigate();
    const [mensaje, setMensaje] = useState('Verificando sesión...');
    const [error, setError] = useState(false);

    useEffect(() => {
        // Timeout: si en 15 segundos no hay sesión, redirige a login
        let procesando = false;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => {
            navigate('/login');
        }, 15000);

        const sincronizarSesion = async (session) => {
            if (controller.signal.aborted || procesando || !session) return;
            procesando = true;
            clearTimeout(timeoutId);
            const { email, user_metadata } = session.user;
            const nombre = user_metadata?.full_name || email.split('@')[0];
            try {
                setMensaje('Sincronizando sesión con el servidor...');
                const response = await axios.post('/usuario/login-google', {
                    email,
                    nombre,
                    googleId: session.user.id,
                    supabaseToken: session.access_token
                }, { timeout: 60000, signal: controller.signal });

                const backendToken = response.data?.token || response.data;
                const tokenStr = typeof backendToken === 'string' ? backendToken : backendToken?.token;
                if (controller.signal.aborted) return;
                guardarSesionCorreo(tokenStr, email);
                if (response.data?.primerIngreso) activarGuia();
                navigate('/', { replace: true });
            } catch (err) {
                if (controller.signal.aborted) return;
                clearTimeout(timeoutId);
                setError(true);

                if (err.code === 'ECONNABORTED' || err.message?.includes('timeout')) {
                    setMensaje('El servidor tardó en responder mientras despertaba. Por favor volvé a intentar.');
                } else {
                    const msg = err.response?.data?.message || err.response?.data;
                    setMensaje(typeof msg === 'string' && msg ? `❌ ${msg}` : '❌ Error al conectar con el servidor.');
                }
            }
        };

        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            async (event, session) => {
                if (controller.signal.aborted || procesando) return;
                if (['SIGNED_IN', 'INITIAL_SESSION'].includes(event) && session) {
                    await sincronizarSesion(session);
                } else if (event === 'SIGNED_OUT') {
                    clearTimeout(timeoutId);
                    navigate('/login');
                }
            }
        );

        supabase.auth.getSession().then(({ data: { session } }) => {
            if (session) sincronizarSesion(session);
        }).catch(() => {});

        return () => {
            controller.abort();
            subscription.unsubscribe();
            clearTimeout(timeoutId);
        };
    }, [navigate]);

    return (
        <div style={{
            display: 'flex', flexDirection: 'column',
            justifyContent: 'center', alignItems: 'center',
            height: '100vh', gap: '1rem'
        }}>
            <p style={{ fontSize: '1.1rem', color: '#555' }}>{mensaje}</p>
            {error && (
                <button
                    onClick={() => navigate('/login')}
                    style={{ background: '#E8621A', color: '#fff', border: 'none', padding: '0.5rem 1.25rem', borderRadius: '20px', cursor: 'pointer', fontWeight: '600' }}
                >
                    Volver al login
                </button>
            )}
        </div>
    );
}

export default AuthCallback;
