import { useRef, useState } from 'react';

function MonedaFaro({ interactiva = false, children, nombre }) {
    const [angulo, setAngulo] = useState(0);
    const arrastre = useRef(null);

    function iniciar(event) {
        if (!event.isPrimary || event.button !== 0) return;
        event.currentTarget.dataset.manual = "true";
        event.currentTarget.setPointerCapture(event.pointerId);
        arrastre.current = { x: event.clientX, angulo };
    }

    function mover(event) {
        if (!event.isPrimary || !arrastre.current) return;
        const delta = event.clientX - arrastre.current.x;
        if (Math.abs(delta) < 4 && !arrastre.current.movido) return;
        arrastre.current.movido = true;
        setAngulo(arrastre.current.angulo + delta * 180 / event.currentTarget.clientWidth);
    }

    const moneda = (
        <span className="faro-modelo" style={{ transform: `rotateY(${angulo}deg)` }} aria-hidden="true">
            {children ? <>
                {Array.from({ length: 9 }, (_, i) => (
                    <span key={i} className="pin-espesor" style={{ transform: `translateZ(${(i - 4) * 1.4}px)` }}>
                        {children}
                    </span>
                ))}
                <span className="pin-frente">{children}</span>
                <span className="pin-dorso">{children}</span>
            </> : <>
            {Array.from({ length: 13 }, (_, i) => (
                <span key={i} className="faro-canto" style={{ transform: `translateZ(${(i - 6) / 160}em)` }} />
            ))}
            <span className="faro-cara" />
            <span className="faro-cara faro-reverso" />
            </>}
        </span>
    );

    if (!interactiva) return <span className="faro-vista">{moneda}</span>;

    return (
        <button
            type="button"
            className="faro-vista faro-ampliada"
            aria-label={nombre ? `Girar rango ${nombre}` : "Girar moneda El Faro de Puntarenas"}
            onPointerDown={iniciar}
            onPointerMove={mover}
            onPointerUp={() => {
                if (arrastre.current?.movido) setAngulo(a => Math.round(a / 180) * 180);
            }}
            onPointerCancel={() => {
                arrastre.current = null;
                setAngulo(a => Math.round(a / 180) * 180);
            }}
            onClick={event => {
                event.currentTarget.dataset.manual = "true";
                if (event.detail === 0 || !arrastre.current?.movido) setAngulo(a => a + 360);
                arrastre.current = null;
            }}
        >
            {moneda}
        </button>
    );
}

export default MonedaFaro;
