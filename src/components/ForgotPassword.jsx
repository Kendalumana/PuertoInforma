import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Send } from 'lucide-react';
import axios from '../api/axios';
import '../styles/Login.css';

function ForgotPassword() {
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [cargando, setCargando] = useState(false);

    const [espera, setEspera] = useState(0);
    useEffect(() => {
        if (!espera) return;
        const timer = setTimeout(() => setEspera(espera - 1), 1000);
        return () => clearTimeout(timer);
    }, [espera]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (espera || cargando) return;
        setError('');
        setSuccess('');
        setCargando(true);

        try {
            await axios.post('/usuario/password/forgot', { email });
            setEspera(60);
            setSuccess('Si la cuenta existe, revisá tu correo y usá el enlace más reciente. Si no llega, podés volver a solicitarlo en un minuto.');
        } catch (err) {
            if (err.response?.data?.message) {
                setError(err.response.data.message);
            } else {
                setError('No se pudo enviar el correo. Intentá de nuevo más tarde.');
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

                <h1 className="login-titulo">Recuperar contraseña</h1>
                <p className="login-subtitulo">
                    Ingresá tu correo y te enviaremos un enlace seguro.
                </p>

                <form className="login-form" onSubmit={handleSubmit}>
                    <div className="login-campo">
                        <label className="login-label" htmlFor="email">
                            Correo electrónico
                        </label>
                        <div className="input-icon-wrapper">
                            <Mail size={18} className="input-icon" />
                            <input
                                id="email"
                                type="email"
                                className="login-input with-icon"
                                placeholder="tu@email.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                autoComplete="email"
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

                    <button type="submit" className="login-btn" disabled={cargando || espera > 0}>
                        {cargando ? 'Enviando...' : espera ? 'Reenviar en ' + espera + ' s' : (
                            <>
                                Enviar enlace <Send size={18} className="login-btn-icon" />
                            </>
                        )}
                    </button>
                </form>

                <p className="login-registro">
                    <Link to="/login" className="login-link">
                        Volver al inicio de sesión
                    </Link>
                </p>
            </div>
        </div>
    );
}

export default ForgotPassword;
