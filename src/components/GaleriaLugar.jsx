import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export default function GaleriaLugar({ place }) {
    const [indice, setIndice] = useState(0);
    const [fallidas, setFallidas] = useState([]);
    const ficha = useRef(null);
    const visor = useRef(null);
    const dialogo = useRef(null);
    const fotos = [...new Set([place.urlImagen, place.urlImagen2, place.urlImagen3]
        .map(url => url?.trim()).filter(url => url && !fallidas.includes(url)))];
    const total = fotos.length;
    const actual = Math.min(indice, total - 1);

    if (!total) return <div className="galeria-vacia" />;

    function situar(ref, i, animar = false) {
        const pista = ref.current;
        const suave = animar && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        pista.scrollTo({ left: i * pista.clientWidth, behavior: suave ? 'smooth' : 'instant' });
        setIndice(i);
    }

    function ampliar(i) {
        dialogo.current.showModal();
        situar(visor, i);
    }

    function carrusel(ampliado) {
        const ref = ampliado ? visor : ficha;
        const pasar = paso => situar(ref, (actual + paso + total) % total, true);
        return (
            <div className="galeria-lugar" role="group" aria-label={`Fotos de ${place.nombre}`}
                onKeyDown={e => {
                    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
                    e.preventDefault();
                    pasar(e.key === 'ArrowLeft' ? -1 : 1);
                }}>
                <div className="galeria-pista" ref={ref} onScroll={({ currentTarget: pista }) => {
                    if (pista.clientWidth && dialogo.current?.open === ampliado) {
                        setIndice(Math.max(0, Math.round(pista.scrollLeft / pista.clientWidth)));
                    }
                }}>
                    {fotos.map((url, i) => (
                        <button key={url} type="button" tabIndex={actual === i ? 0 : -1}
                            aria-label={ampliado ? 'Cerrar imagen' : `Ampliar foto ${i + 1} de ${place.nombre}`}
                            onClick={() => ampliado ? dialogo.current.close() : ampliar(i)}>
                            <img src={url} draggable="false" alt={`${place.nombre}, foto ${i + 1}`}
                                onError={() => setFallidas(prev => prev.includes(url) ? prev : [...prev, url])} />
                        </button>
                    ))}
                </div>
                {total > 1 && <>
                    <span className="galeria-contador" aria-live="polite">{actual + 1} / {total}</span>
                    <button type="button" className="galeria-anterior" aria-label="Foto anterior" onClick={() => pasar(-1)}>
                        <ChevronLeft />
                    </button>
                    <button type="button" className="galeria-siguiente" aria-label="Foto siguiente" onClick={() => pasar(1)}>
                        <ChevronRight />
                    </button>
                </>}
                {ampliado && <button type="button" className="galeria-cerrar" aria-label="Cerrar visor"
                    onClick={() => dialogo.current.close()}><X /></button>}
            </div>
        );
    }

    return <>
        {carrusel(false)}
        <dialog className="galeria-visor" ref={dialogo} aria-label={place.nombre}
            onClose={() => situar(ficha, actual)}>
            {carrusel(true)}
        </dialog>
    </>;
}
