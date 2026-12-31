import { useEffect, useRef, useState } from 'react';

export default function ProgresoXP({ experiencia, tramo, premio, alTerminar }) {
    const caja = useRef(null);
    const [avance, setAvance] = useState(premio ? 0 : 1);
    const destino = premio?.xpDestino ?? experiencia;
    const [inicio] = useState(() => Math.max(0, destino - (premio?.xp ?? 0)));
    const valor = avance === 1 ? destino : inicio + Math.round(premio.xp * avance);
    const base = Math.floor(valor / tramo) * tramo;
    const porcentaje = (valor - base) * 100 / tramo;

    useEffect(() => {
        if (!premio) return;
        const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const el = caja.current;
        if (!reducir) el.scrollIntoView({ block: 'center', behavior: 'instant' });
        const tiempo = performance.now();
        let frame;
        let pausa;
        function actualizar(ahora) {
            const t = reducir ? 1 : Math.max(0, Math.min(1, (ahora - tiempo - 1050) / 850));
            setAvance(1 - (1 - t) ** 3);
            if (t < 1) frame = requestAnimationFrame(actualizar);
            else pausa = setTimeout(alTerminar, reducir ? 0 : 450);
        }
        frame = requestAnimationFrame(actualizar);
        return () => {
            cancelAnimationFrame(frame);
            clearTimeout(pausa);
        };
    }, [premio, alTerminar]);

    return (
        <div ref={caja} className={premio ? 'xp-container xp-premiada' : 'xp-container'}>
            {premio && <div className="xp-conversion" aria-hidden="true">
                <span className="xp-origen">{premio.titulo}</span>
                {Array.from({ length: 14 }, (_, i) => (
                    <i key={i} style={{
                        '--origen': (i - 6.5) * 16 + 'px',
                        '--arco': Math.sin(i * 7) * 98 + 'px',
                        '--espera': 480 + (i % 5) * 42 + 'ms'
                    }} />
                ))}
                <span className="xp-vuelo">+{premio.xp} XP</span>
            </div>}
            <div className="xp-header">
                <span className="xp-title">Nivel {1 + base / tramo}</span>
                <span className="xp-numbers">{valor} / {base + tramo} XP</span>
            </div>
            <div className="xp-barra" role="progressbar" aria-label="Experiencia de nivel"
                aria-valuemin={base} aria-valuenow={valor} aria-valuemax={base + tramo}>
                <div className="xp-relleno" style={{ width: porcentaje + '%' }} />
            </div>
        </div>
    );
}
