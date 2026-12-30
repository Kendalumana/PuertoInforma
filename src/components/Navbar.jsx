import { limpiarSesion } from '../api/sesionCorreo';
import { createElement, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Bus, Info, LogIn, LogOut, Menu, Newspaper, Ship, UserRound, Users, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import AboutModal from './AboutModal';

const enlaces = [
    ['/comunidad', 'Comunidad', Users],
    ['/noticias', 'Noticias y Eventos', Newspaper],
    ['/ferry', 'Ferry', Ship],
    ['/buses', 'Buses', Bus],
    ['/perfil', 'Perfil', UserRound],
];

function Navbar({ onOpenAbout }) {
    const [menuAbierto, setMenuAbierto] = useState(false);
    const [acerca, setAcerca] = useState(false);
    const menu = useRef(null);
    const boton = useRef(null);
    const navigate = useNavigate();
    const esMapa = useLocation().pathname === '/';
    const estaAutenticado = Boolean(localStorage.getItem('token'));
    const cerrar = () => setMenuAbierto(false);

    useEffect(() => {
        if (!menuAbierto) return;
        function fuera(event) {
            if (!menu.current?.contains(event.target)) setMenuAbierto(false);
        }
        function teclado(event) {
            if (event.key === 'Escape') {
                setMenuAbierto(false);
                boton.current?.focus();
            }
        }
        document.addEventListener('pointerdown', fuera);
        document.addEventListener('focusin', fuera);
        document.addEventListener('keydown', teclado);
        return () => {
            document.removeEventListener('pointerdown', fuera);
            document.removeEventListener('focusin', fuera);
            document.removeEventListener('keydown', teclado);
        };
    }, [menuAbierto]);

    const handleLogout = async () => {
        cerrar();
        limpiarSesion();
        try { await supabase.auth.signOut({ scope: 'local' }); } catch { /* sesión local eliminada */ }
        navigate('/login', { replace: true });
    };

    function opciones(compacto) {
        const clase = compacto ? 'dropdown-item' : 'nav-link';
        return <>
            {enlaces.map(([ruta, texto, Icono]) => (
                <NavLink key={ruta} to={ruta} className={clase} onClick={cerrar}>
                    {compacto && createElement(Icono, { size: 19, 'aria-hidden': true })}{texto}
                </NavLink>
            ))}
            {compacto && <>
                <button type="button" className="dropdown-item" onClick={() => {
                    cerrar();
                    if (onOpenAbout) onOpenAbout();
                    else setAcerca(true);
                }}>
                    <Info size={19} aria-hidden="true" />Acerca de
                </button>
                <div className="dropdown-divider" />
            </>}
            {estaAutenticado ? (
                <button type="button" className={clase + ' dropdown-logout'} onClick={handleLogout}>
                    {compacto && <LogOut size={19} aria-hidden="true" />}Cerrar sesión
                </button>
            ) : (
                <Link to="/login" className={clase + ' nav-login'} onClick={cerrar}>
                    {compacto && <LogIn size={19} aria-hidden="true" />}Iniciar sesión
                </Link>
            )}
        </>;
    }

    return <>
        <header className="navbar-header">
            <div className="header-left">
                {!esMapa && (
                    <button className="nav-back-map-btn" onClick={() => navigate('/')} aria-label="Volver al mapa">
                        <ArrowLeft size={20} /><span className="hide-on-mobile">Mapa</span>
                    </button>
                )}
                <Link to="/" style={{ textDecoration: 'none' }}>
                    <h1 className="navbar-logo-text"><span className="logo-brand">Meaple</span></h1>
                </Link>
                <nav className="navbar-links" aria-label="Principal">{opciones(false)}</nav>
            </div>
            <div className="header-right">
                <div className="menu-container" ref={menu}>
                    <button type="button" ref={boton} className="icon-btn profile-btn"
                        onClick={() => setMenuAbierto(!menuAbierto)}
                        aria-label={menuAbierto ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
                        aria-expanded={menuAbierto}>
                        {menuAbierto ? <X size={23} /> : <Menu size={23} />}
                    </button>
                    {menuAbierto && (
                        <nav className="dropdown-menu dropdown-menu-right" aria-label="Más opciones">
                            {opciones(true)}
                        </nav>
                    )}
                </div>
            </div>
        </header>
        {acerca && <AboutModal onClose={() => setAcerca(false)} />}
    </>;
}

export default Navbar;
