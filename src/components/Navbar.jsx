import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, EllipsisVertical, Info, LogIn, Settings, X } from 'lucide-react';
import AboutModal from './AboutModal';

const enlaces = [
    ['/comunidad', 'Comunidad'],
    ['/noticias', 'Noticias y Eventos'],
    ['/ferry', 'Ferry'],
    ['/buses', 'Buses'],
    ['/perfil', 'Perfil'],
];

function Navbar({ onOpenAbout }) {
    const [menuAbierto, setMenuAbierto] = useState(false);
    const [acerca, setAcerca] = useState(false);
    const menu = useRef(null);
    const boton = useRef(null);
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const esMapa = pathname === '/';
    const esNativa = Capacitor.isNativePlatform();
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
                <nav className="navbar-links" aria-label="Principal">
                    {enlaces.map(([ruta, texto]) => (
                        <NavLink key={ruta} to={ruta} className="nav-link">{texto}</NavLink>
                    ))}
                </nav>
            </div>
            <div className="header-right">
                {!esNativa && pathname !== '/descargar' && (
                    <Link className="nav-apk-btn" to="/descargar" aria-label="Descargar app para Android" title="Descargar app para Android">
                        <Download size={17} aria-hidden="true" /><span>App Android</span>
                    </Link>
                )}
                {!estaAutenticado && (
                    <Link className="nav-cuenta" to="/login" aria-label="Iniciar sesión" title="Iniciar sesión">
                        <LogIn size={19} /><span>Iniciar sesión</span>
                    </Link>
                )}
                <div className="menu-container" ref={menu}>
                    <button type="button" ref={boton} className="icon-btn profile-btn"
                        onClick={() => setMenuAbierto(!menuAbierto)}
                        aria-label={menuAbierto ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
                        aria-expanded={menuAbierto}>
                        {menuAbierto ? <X size={23} /> : <EllipsisVertical size={23} />}
                    </button>
                    {menuAbierto && (
                        <nav className="dropdown-menu dropdown-menu-right" aria-label="Más opciones">
                            <div className="dropdown-mobile-links">
                                {enlaces.map(([ruta, texto]) => (
                                    <NavLink key={ruta} to={ruta} className="dropdown-item" onClick={cerrar}>{texto}</NavLink>
                                ))}
                            </div>
                            {!esNativa && (
                                <NavLink to="/descargar" className="dropdown-item" onClick={cerrar}>
                                    <Download size={19} aria-hidden="true" />Descargar app (APK)
                                </NavLink>
                            )}
                            <button type="button" className="dropdown-item" onClick={() => {
                                cerrar();
                                if (onOpenAbout) onOpenAbout();
                                else setAcerca(true);
                            }}>
                                <Info size={19} aria-hidden="true" />Sobre nosotros
                            </button>
                            <NavLink to="/opciones" className="dropdown-item" onClick={cerrar}>
                                <Settings size={19} aria-hidden="true" />Opciones
                            </NavLink>
                        </nav>
                    )}
                </div>
            </div>
        </header>
        {acerca && <AboutModal onClose={() => setAcerca(false)} />}
    </>;
}

export default Navbar;
