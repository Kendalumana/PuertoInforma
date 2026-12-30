import { activarGuia } from '../api/guia';
// ============================================================
// Registro.jsx — Meaple
// FLUJO: email + password + nombreUsuario + rol
//        → POST /usuario/registro
//        → guarda token → redirige a '/'
// ============================================================

import { useState } from 'react';
import { iniciarSesionCorreo } from '../api/sesionCorreo';
import ConfirmarCorreo from './ConfirmarCorreo';
import { useNavigate } from 'react-router-dom';
import { enviarFormulario } from '../api/enviarFormulario';
import axios from '../api/axios';
import { supabase } from '../lib/supabase';
import '../styles/Login.css';
// [MODIFICACIÓN] Importación de íconos para el formulario y decoración
import { User, Mail, Lock, Eye, EyeOff, BadgeCent, Sailboat, ArrowLeft } from 'lucide-react';

function extraerMensajeError(err, fallback) {
    const data = err?.response?.data;
    if (typeof data === 'string' && data.trim()) return data;
    if (data && typeof data === 'object') {
        if (data.errors && typeof data.errors === 'object') {
            const detalles = Object.values(data.errors).filter(v => typeof v === 'string' && v.trim());
            if (detalles.length > 0) return detalles[0];
        }
        if (typeof data.message === 'string' && data.message.trim()) return data.message;
        if (typeof data.mensaje === 'string' && data.mensaje.trim()) return data.mensaje;
    }
    return fallback;
}

function Registro() {
    const [pendiente, setPendiente] = useState('');

    const [email,         setEmail        ] = useState('');
    const [password,      setPassword     ] = useState('');
    const [confirmar,     setConfirmar    ] = useState('');
    const [nombreUsuario, setNombreUsuario] = useState('');
    const [rol,           setRol          ] = useState('TURISTA');
    const [error,         setError        ] = useState('');
    const [cargando,      setCargando     ] = useState(false);
    // [MODIFICACIÓN] Estados para mostrar contraseñas
    const [showPassword,  setShowPassword ] = useState(false);

    const [estadoConexion, setEstadoConexion] = useState('');
    const navigate = useNavigate();

    const handleRegistro = async (e) => {
        e.preventDefault();
        setError('');

        if (password !== confirmar) {
            setError('Las contraseñas no coinciden.');
            return;
        }
        if (password.length < 6) {
            setError('La contraseña debe tener al menos 6 caracteres.');
            return;
        }
        if (nombreUsuario.trim().length < 3) {
            setError('El nombre de usuario debe tener al menos 3 caracteres.');
            return;
        }

        setCargando(true);

        try {
            const response = await enviarFormulario(axios, '/usuario/registro', {
                email,
                password,
                nombreUsuario: nombreUsuario.trim(),
                rol
            }, setEstadoConexion);

            const data = response.data;
            if (response.status === 202 && data?.code === 'email_not_confirmed') {
                setPassword('');
                setConfirmar('');
                setPendiente(email.trim());
                return;
            }
            const tokenRecibido = typeof data === 'string'
                ? data.trim()
                : (data?.token || data?.jwt || data?.accessToken || data?.access_token || data?.id_token);

            if (!tokenRecibido) {
                setError('No recibimos una sesión. Probá iniciar sesión con tu correo.');
                return;
            }
            await iniciarSesionCorreo(supabase.auth, tokenRecibido, data?.correo || email.trim(), data?.refreshToken);
            activarGuia();
            navigate('/');

        } catch (err) {
            if (err.esEsperaServidor) {
                setError(err.message);
            } else if (err.response?.status === 400) {
                setError(extraerMensajeError(err, 'Datos inválidos. Revisá el formulario.'));
            } else {
                setError(extraerMensajeError(err, 'No se pudo crear la cuenta. Intentá de nuevo.'));
            }
        } finally {
            setCargando(false);
        }
    };

    if (pendiente) {
        return <ConfirmarCorreo email={pendiente} volver={() => navigate('/login')} />;
    }

    return (
        // [MODIFICACIÓN] Envoltura adicional para las dos columnas
        <div className="login-page">
            <div className="registro-layout">
                {/* Formulario (Columna Izquierda) */}
                <div className="login-card">
                    <div className="login-card-top-nav">
                        <button
                            type="button"
                            className="login-back-link"
                            onClick={() => navigate('/')}
                        >
                            <ArrowLeft size={14} /> Volver al mapa
                        </button>
                    </div>

                    <div className="login-logo">
                        <img src="/icon-192.png" alt="Meaple" className="login-logo-img" />
                    </div>

                    <h1 className="login-titulo">Crear cuenta</h1>
                    {/* [MODIFICACIÓN] Subtítulo actualizado */}
                    <p className="login-subtitulo">Unite a la comunidad digital del puerto</p>

                    <form className="login-form" onSubmit={handleRegistro}>

                    {/* Nombre de usuario */}
                    <div className="login-campo">
                        <label className="login-label" htmlFor="nombreUsuario">
                            Nombre de usuario
                        </label>
                        {/* [MODIFICACIÓN] Input con ícono integrado */}
                        <div className="input-icon-wrapper">
                            <User size={18} className="input-icon" />
                            <input
                                id="nombreUsuario"
                                type="text"
                                className="login-input with-icon"
                                placeholder="Tu apodo"
                                value={nombreUsuario}
                                onChange={(e) => setNombreUsuario(e.target.value)}
                                required
                                autoComplete="username"
                            />
                        </div>
                    </div>

                    {/* Email */}
                    <div className="login-campo">
                        <label className="login-label" htmlFor="email">
                            Correo electrónico
                        </label>
                        {/* [MODIFICACIÓN] Input con ícono integrado */}
                        <div className="input-icon-wrapper">
                            <Mail size={18} className="input-icon" />
                            <input
                                id="email"
                                type="email"
                                className="login-input with-icon"
                                placeholder="ejemplo@correo.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                autoComplete="email"
                            />
                        </div>
                    </div>

                    {/* Contraseña */}
                    <div className="login-campo">
                        <label className="login-label" htmlFor="password">
                            Contraseña
                        </label>
                        {/* [MODIFICACIÓN] Input con ícono y botón para ver contraseña */}
                        <div className="input-icon-wrapper">
                            <Lock size={18} className="input-icon" />
                            <input
                                id="password"
                                type={showPassword ? "text" : "password"}
                                className="login-input with-icon with-icon-right"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                autoComplete="new-password"
                                aria-describedby={error ? 'registro-error-msg' : undefined}
                            />
                            <button 
                                type="button" 
                                className="input-icon-right-btn"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                            >
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>

                    {/* Confirmar contraseña */}
                    <div className="login-campo">
                        <label className="login-label" htmlFor="confirmar">
                            Confirmá tu contraseña
                        </label>
                        <div className="input-icon-wrapper">
                            <Lock size={18} className="input-icon" />
                            <input
                                id="confirmar"
                                type="password"
                                className="login-input with-icon"
                                placeholder="••••••••"
                                value={confirmar}
                                onChange={(e) => setConfirmar(e.target.value)}
                                required
                                autoComplete="new-password"
                            />
                        </div>
                    </div>

                    {/* Rol */}
                    <div className="login-campo">
                        <label className="login-label" htmlFor="rol">
                            ¿Cómo vas a usar la app?
                        </label>
                        <div className="input-icon-wrapper">
                            <BadgeCent size={18} className="input-icon" />
                            <select
                                id="rol"
                                className="login-input with-icon"
                                value={rol}
                                onChange={(e) => setRol(e.target.value)}
                                required
                            >
                                <option value="TURISTA">Turista</option>
                                <option value="LOCAL">Local</option>
                            </select>
                        </div>
                    </div>

                    {/* Error */}
                    {cargando && <p className="login-espera" role="status" aria-live="polite">{estadoConexion}</p>}
                    {error && (
                        <div
                            id="registro-error-msg"
                            className="login-error"
                            role="alert"
                            aria-live="assertive"
                        >
                            ⚠️ {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        className="login-btn"
                        disabled={cargando}
                    >
                        {cargando ? 'Creando cuenta...' : 'Registrarme'}
                    </button>

                </form>

                <p className="login-registro">
                    ¿Ya tenés cuenta?{' '}
                    <button
                        type="button"
                        className="login-link"
                        onClick={() => navigate('/login')}
                    >
                        Iniciá sesión
                    </button>
                </p>

                {/* Fin de login-card */}
                </div>

                {/* [MODIFICACIÓN] Tarjeta Decorativa (Columna Derecha) */}
                <div className="registro-side-card">
                    <div className="registro-side-content">
                        <Sailboat size={64} className="registro-side-icon" strokeWidth={1.5} color="#E8621A" />
                        <h2 className="registro-side-title">MEAPLE</h2>
                        <p className="registro-side-subtitle">LIVE THE SCENE</p>
                    </div>
                </div>
            {/* Fin de registro-layout */}
            </div>
        </div>
    );
}

export default Registro;
