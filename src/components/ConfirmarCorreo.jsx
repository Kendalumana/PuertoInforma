import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export default function ConfirmarCorreo({ email, volver }) {
    const [enviando, setEnviando] = useState(false);
    const [espera, setEspera] = useState(0);
    const [mensaje, setMensaje] = useState('');

    useEffect(() => {
        if (!espera) return;
        const timer = setTimeout(() => setEspera(espera - 1), 1000);
        return () => clearTimeout(timer);
    }, [espera]);

    async function reenviar() {
        if (enviando || espera) return;
        setEnviando(true);
        setMensaje('');
        try {
            const { error } = await supabase.auth.resend({ type: 'signup', email });
            if (error) throw error;
            setMensaje('Revisá tu bandeja de entrada y la carpeta de spam.');
            setEspera(60);
        } catch (error) {
            if (error.status === 429) {
                setMensaje('Esperá un minuto antes de volver a pedir el enlace.');
                setEspera(60);
            } else {
                setMensaje('No pudimos reenviar el enlace. Intentá de nuevo en unos minutos.');
            }
        } finally {
            setEnviando(false);
        }
    }

    return (
        <div className="login-page">
            <main className="login-card">
                <div className="login-logo">
                    <img src="/icon-192.png" alt="Meaple" className="login-logo-img" />
                </div>
                <h1 className="login-titulo">Revisá tu correo</h1>
                <p className="login-subtitulo" style={{ overflowWrap: 'anywhere' }}>
                    Abrí el enlace que llegó a <strong>{email}</strong> para confirmar tu cuenta.
                    Después podés ingresar con tu contraseña.
                </p>
                <div className="login-form">
                    <button type="button" className="login-btn" onClick={volver}>Volver al ingreso</button>
                    <button type="button" className="login-btn-google" onClick={reenviar} disabled={enviando || espera > 0}>
                        {enviando ? 'Enviando…' : espera ? `Reenviar en ${espera} s` : 'Reenviar enlace'}
                    </button>
                    <p role="status">{mensaje}</p>
                </div>
            </main>
        </div>
    );
}
