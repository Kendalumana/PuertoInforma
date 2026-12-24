import { renovarSesion, limpiarSesion } from './sesionCorreo';
import axios from 'axios';
import { supabase } from '../lib/supabase';
import { jwtDecode } from 'jwt-decode';

// Descomentar la línea correspondiente según el entorno a utilizar:
//const BASE_URL = 'http://localhost:8080/api/v1'; // Local (IntelliJ)
const envUrl = import.meta.env.VITE_API_URL || 'https://puertoinforma-backend.onrender.com/api/v1';
// Nos aseguramos de que siempre tenga /api/v1 al final, por si en Vercel lo configuraron sin esa parte
const BASE_URL = envUrl.endsWith('/api/v1') ? envUrl : `${envUrl.replace(/\/$/, '')}/api/v1`;
// Instancia pública (sin token)
export default axios.create({
    baseURL: BASE_URL,
    headers: { 'Content-Type': 'application/json' },
    timeout: 60000, // 60s para tolerar arranques de Render
});

// Instancia privada (con token automático)
export const axiosPrivate = axios.create({
    baseURL: BASE_URL,
    headers: { 'Content-Type': 'application/json' },
    timeout: 60000,
});

// ── Función auxiliar: obtiene el token más fresco posible ──
async function obtenerToken() {
    // 1. Priorizamos el token del backend guardado en localStorage
    // (generado tanto por login con usuario/clave como por Google en /usuario/login-google)
    const tokenLocal = localStorage.getItem('token');
    if (tokenLocal && tokenLocal !== 'undefined' && tokenLocal !== 'null') {
        return tokenLocal;
    }

    // 2. Si no hay token local pero hay sesión de Supabase
    try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.access_token) {
            // Si el token vence en menos de 60 segundos, refrescarlo proactivamente
            const ahora = Math.floor(Date.now() / 1000);
            if (session.expires_at && session.expires_at - ahora < 60) {
                const { data: { session: newSession } } = await supabase.auth.refreshSession();
                if (newSession?.access_token) return newSession.access_token;
            }
            return session.access_token;
        }
    } catch (err) {
        console.warn('[axiosPrivate] No se pudo obtener sesión de Supabase:', err?.message);
    }

    return null;
}

// ── Interceptor de REQUEST: adjunta el token ──
axiosPrivate.interceptors.request.use(
    async (config) => {
        const token = await obtenerToken();
        if (token && !config._retry) {
            config.headers.Authorization = `Bearer ${token}`;
        } else {
            console.warn('[axiosPrivate] Sin token disponible');
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// ── Interceptor de RESPONSE: maneja 401 y 403 ──
axiosPrivate.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;
        const status = error.response?.status;

        // Si es 401 y no hemos reintentado ya
        if (status === 401 && originalRequest && !originalRequest._retry) {
            originalRequest._retry = true;

            try {
                const anterior = originalRequest.headers.Authorization?.replace(/^Bearer /, '');
                const nuevo = await renovarSesion(supabase.auth, anterior);
                if (nuevo) {
                    originalRequest.headers.Authorization = 'Bearer ' + nuevo;
                    return axiosPrivate(originalRequest);
                }
            } catch (refreshErr) {
                console.warn('[axiosPrivate] No se pudo refrescar el token:', refreshErr?.message);
            }

            // Si el refresh falló → verificar si el token realmente venció antes de expulsar al usuario
            const tokenGuardado = localStorage.getItem('token');
            if (tokenGuardado) {
                try {
                    // Decodificamos para ver si expiró de verdad
                    const payload = jwtDecode(tokenGuardado);
                    if (payload?.exp && payload.exp * 1000 <= Date.now()) {
                        limpiarSesion();
                        const rutasPublicas = ['/', '/buses', '/ferry', '/noticias', '/login', '/registro', '/recuperar-clave', '/restablecer-clave'];
                        if (!rutasPublicas.includes(window.location.pathname)) {
                            window.dispatchEvent(new CustomEvent('sesion-expirada', { detail: '/login?from=perfil' }));
                        }
                    } else {
                        console.warn('[axiosPrivate] Petición devolvió 401 pero el token local sigue vigente. No se cerrará la sesión:', originalRequest.url);
                    }
                } catch {
                    limpiarSesion();
                    window.dispatchEvent(new CustomEvent('sesion-expirada', { detail: '/login' }));
                }
            }
        }

        // Si es 403 (autenticado pero sin permisos)
        if (status === 403) {
            console.warn('[axiosPrivate] Acceso denegado (403)');
            // Opcional: mostrar un toast o alerta aquí
            // alert('No tienes permisos para realizar esta acción');
        }

        return Promise.reject(error);
    }
);