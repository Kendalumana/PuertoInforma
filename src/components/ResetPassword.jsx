import { limpiarSesion } from '../api/sesionCorreo';
import { supabase } from '../lib/supabase';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import { Eye, EyeOff, KeyRound } from 'lucide-react';
import axios from '../api/axios';
import '../styles/Login.css';

function getTokenStatus(token) {
    if (!token) return { valid: false, message: 'El enlace no incluye un token de recuperación.' };

    try {
        const { exp, purpose, sub } = jwtDecode(token);
        if (!sub || purpose !== 'PASSWORD_RESET' || !Number.isFinite(exp)) {
            return { valid: false, message: 'Enlace inválido. Solicitá uno nuevo.' };
        }
        if (exp && exp * 1000 <= Date.now()) {
            return { valid: false, message: 'El enlace de recuperación ya venció. Solicitá uno nuevo.' };
        }
        return { valid: true, message: '', sub };
    } catch {
        return { valid: false, message: 'El token de recuperación no es válido.' };
    }
}

function ResetPassword() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const token = searchParams.get('token') || '';
    const tokenStatus = useMemo(() => getTokenStatus(token), [token]);

    const [password, setPassword] = useState('');
    const [confirmar, setConfirmar] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [cargando, setCargando] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        if (!success) return;
        const timer = setTimeout(() => navigate('/login', { replace: true }), 1600);
        return () => clearTimeout(timer);
    }, [navigate, success]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (cargando || success) return;
        setError('');
        setSuccess('');

        if (!tokenStatus.valid) {
            setError(tokenStatus.message);
            return;
        }
        if (password.length < 6) {
            setError('La contraseña debe tener al menos 6 caracteres.');
            return;
        }
        if (password !== confirmar) {
            setError('Las contraseñas no coinciden.');
            return;
        }

        setCargando(true);
        try {
            await axios.post('/usuario/password/reset', { token, password });
            setPassword('');
            setConfirmar('');
            if (localStorage.getItem('usuarioId') === tokenStatus.sub) {
                limpiarSesion();
                try { await supabase.auth.signOut({ scope: 'local' }); } catch { /* sesión local eliminada */ }
            }
            setSuccess('Contraseña actualizada. Ya podés iniciar sesión.');
        } catch (err) {
            if (err.response?.data?.mensaje) {
                setError(err.response.data.mensaje);
            } else {
                setError('No se pudo actualizar la contraseña. Solicitá un enlace nuevo.');
            }
        } finally {
            setCargando(false);
        }
    };

    return (
        <div className="login-page">
            <div className="login-card">
                <div className="login-logo">
                    <img src="/icon-192.png" alt="Meaple" className="login-logo-img" />
                </div>

                <h1 className="login-titulo">Nueva contraseña</h1>
                <p className="login-subtitulo">
                    Creá una contraseña segura para volver a entrar.
                </p>

                {!tokenStatus.valid && (
                    <div className="login-error" role="alert">
                        ⚠️ {tokenStatus.message}
                    </div>
                )}

                <form className="login-form" onSubmit={handleSubmit}>
                    <div className="login-campo">
                        <label className="login-label" htmlFor="password">
                            Nueva contraseña
                        </label>
                        <div className="input-icon-wrapper">
                            <KeyRound size={18} className="input-icon" />
                            <input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                className="login-input with-icon with-icon-right"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                autoComplete="new-password"
                                disabled={!tokenStatus.valid}
                            />
                            <button
                                type="button"
                                className="input-icon-right-btn"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                                disabled={!tokenStatus.valid}
                            >
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>

                    <div className="login-campo">
                        <label className="login-label" htmlFor="confirmar">
                            Confirmar contraseña
                        </label>
                        <div className="input-icon-wrapper">
                            <KeyRound size={18} className="input-icon" />
                            <input
                                id="confirmar"
                                type="password"
                                className="login-input with-icon"
                                placeholder="••••••••"
                                value={confirmar}
                                onChange={(e) => setConfirmar(e.target.value)}
                                required
                                autoComplete="new-password"
                                disabled={!tokenStatus.valid}
                            />
                        </div>
                    </div>

                    {error && (
                        <div className="login-error" role="alert" aria-live="assertive">
                            ⚠️ {error}
                        </div>
                    )}

                    {success && (
                        <div className="login-success" role="status" aria-live="polite">
                            {success}
                        </div>
                    )}

                    <button type="submit" className="login-btn" disabled={cargando || Boolean(success) || !tokenStatus.valid}>
                        {cargando ? 'Actualizando...' : 'Actualizar contraseña'}
                    </button>
                </form>

                <p className="login-registro">
                    <Link to="/recuperar-clave" className="login-link">
                        Solicitar otro enlace
                    </Link>
                </p>
            </div>
        </div>
    );
}

export default ResetPassword;
