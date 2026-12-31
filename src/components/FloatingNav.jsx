import { useEffect, useRef, useState } from 'react';
import { precargarEnReposo, precargarRuta } from '../api/cargaRutas';
import { NavLink, useLocation } from 'react-router-dom';
import { Bus, Home, Newspaper, Ship, UserRound, Users } from 'lucide-react';

const RUTAS_CON_DOCK = ['/', '/buses', '/ferry', '/noticias', '/comunidad', '/perfil', '/opciones'];

const ITEMS = [
    { to: '/', label: 'Inicio', Icon: Home },
    { to: '/buses', label: 'Buses', Icon: Bus },
    { to: '/ferry', label: 'Ferry', Icon: Ship },
    { to: '/comunidad', label: 'Comunidad', Icon: Users },
    { to: '/noticias', label: 'Noticias', Icon: Newspaper },
    { to: '/perfil', label: 'Perfil', Icon: UserRound },
];

function FloatingNav() {
    const { pathname } = useLocation();
    const [tecladoActivo, setTecladoActivo] = useState(false);
    const [ocultoScroll, setOcultoScroll] = useState(false);
    const ultimoScroll = useRef(0);

    useEffect(() => {
        if (!RUTAS_CON_DOCK.includes(pathname) && !pathname.startsWith('/comunidad/')) return;
        return precargarEnReposo(pathname);
    }, [pathname]);

    useEffect(() => {
        ultimoScroll.current = window.scrollY || 0;
        const frame = requestAnimationFrame(() => setOcultoScroll(false));
        return () => cancelAnimationFrame(frame);
    }, [pathname]);

    useEffect(() => {
        const esCampoTexto = (el) =>
            el instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);

        const alEnfocar = (e) => {
            if (esCampoTexto(e.target)) setTecladoActivo(true);
        };
        const alDesenfocar = () => {
            setTimeout(() => {
                setTecladoActivo(esCampoTexto(document.activeElement));
            }, 80);
        };

        const alDesplazar = (e) => {
            const target = e.target;
            const actual = target === document || target === window
                ? window.scrollY
                : (target?.scrollTop ?? window.scrollY);
            const delta = actual - ultimoScroll.current;

            if (actual <= 24) {
                setOcultoScroll(false);
            } else if (delta > 8) {
                setOcultoScroll(true);
            } else if (delta < -8) {
                setOcultoScroll(false);
            }
            ultimoScroll.current = actual;
        };

        document.addEventListener('focusin', alEnfocar);
        document.addEventListener('focusout', alDesenfocar);
        window.addEventListener('scroll', alDesplazar, { passive: true });
        document.addEventListener('scroll', alDesplazar, { passive: true, capture: true });
        return () => {
            document.removeEventListener('focusin', alEnfocar);
            document.removeEventListener('focusout', alDesenfocar);
            window.removeEventListener('scroll', alDesplazar);
            document.removeEventListener('scroll', alDesplazar, true);
        };
    }, []);

    const rutaConDock = RUTAS_CON_DOCK.includes(pathname) || pathname.startsWith('/comunidad/');
    if (!rutaConDock || tecladoActivo) {
        return null;
    }

    return (
        <nav
            className={`floating-bottom-dock${ocultoScroll ? ' is-hidden' : ''}`}
            aria-label="Navegación principal móvil"
        >
            {ITEMS.map((item) => {
                const Icono = item.Icon;
                return (
                    <NavLink
                        key={item.to}
                        to={item.to}
                        onPointerEnter={() => precargarRuta(item.to)}
                        onPointerDown={() => precargarRuta(item.to)}
                        onFocus={() => precargarRuta(item.to)}
                        end={item.to === '/'}
                        className={({ isActive }) =>
                            `floating-dock-item${isActive ? ' active' : ''}`
                        }
                    >
                        <Icono size={18} strokeWidth={2.1} />
                        <span>{item.label}</span>
                    </NavLink>
                );
            })}
        </nav>
    );
}

export default FloatingNav;
