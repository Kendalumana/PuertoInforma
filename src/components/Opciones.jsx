import { createElement, useState } from 'react';
import { Check, Clock3, LogOut, Moon, Settings, Sun } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { limpiarSesion } from '../api/sesionCorreo';
import { supabase } from '../lib/supabase';
import { aplicarTema, leerTema } from '../tema';
import Navbar from './Navbar';
import '../styles/Opciones.css';

const temas = [
    { valor: 'oscuro', nombre: 'Oscuro', Icono: Moon },
    { valor: 'claro', nombre: 'Claro', Icono: Sun },
];

export default function Opciones() {
    const [tema, setTema] = useState(leerTema);
    const [cerrandoSesion, setCerrandoSesion] = useState(false);
    const navigate = useNavigate();
    const estaAutenticado = Boolean(localStorage.getItem('token'));

    async function cerrarSesion() {
        if (cerrandoSesion) return;
        setCerrandoSesion(true);
        limpiarSesion();
        try { await supabase.auth.signOut({ scope: 'local' }); } catch { /* sesión local eliminada */ }
        navigate('/login', { replace: true });
    }

    function elegir(valor) {
        localStorage.setItem('meaple:tema', valor);
        aplicarTema(valor);
        setTema(valor);
    }

    return (
        <div className="opciones-page">
            <Navbar />
            <main className="opciones-panel">
                <h2><Settings aria-hidden="true" />Opciones</h2>
                <fieldset>
                    <legend>Apariencia</legend>
                    <p>Elegí cómo ver Meaple en este dispositivo.</p>
                    <div className="opciones-temas">
                        {temas.map(({ valor, nombre, Icono }) => (
                            <label key={valor} className="opcion-tema">
                                <input type="radio" name="tema" value={valor}
                                    checked={tema === valor} onChange={() => elegir(valor)} />
                                <span className={'tema-muestra muestra-' + valor} aria-hidden="true">
                                    {createElement(Icono, { size: 25 })}
                                    <span className="muestra-tarjeta"><i /><i /></span>
                                </span>
                                <span className="tema-nombre">{nombre}
                                    <span className="tema-check">{tema === valor && <Check size={15} strokeWidth={3} />}</span>
                                </span>
                            </label>
                        ))}
                    </div>
                </fieldset>
                <section className="opciones-proximas">
                    <Clock3 size={21} aria-hidden="true" />
                    <div><h3>Próximamente</h3><p>Más opciones para personalizar Meaple.</p></div>
                </section>
                {(estaAutenticado || cerrandoSesion) && (
                    <section className="opciones-cuenta" aria-labelledby="opciones-cuenta-titulo">
                        <h3 id="opciones-cuenta-titulo">Cuenta</h3>
                        <button type="button" className="opciones-salir" onClick={cerrarSesion} disabled={cerrandoSesion}>
                            <LogOut size={20} aria-hidden="true" />
                            {cerrandoSesion ? 'Cerrando sesión…' : 'Cerrar sesión'}
                        </button>
                    </section>
                )}
            </main>
        </div>
    );
}
