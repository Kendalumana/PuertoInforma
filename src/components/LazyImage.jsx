import { useState } from 'react';
import { ImageOff } from 'lucide-react';

function Imagen({ src, alt, className }) {
    const [estado, setEstado] = useState(src ? 'cargando' : 'error');
    return (
        <div className={`${className || ''} lazy-image-container`} data-carga-imagen={estado}>
            {estado !== 'error' ? (
                <img
                    src={src}
                    alt={alt}
                    className={`lazy-image ${estado === 'lista' ? 'loaded' : ''}`}
                    onLoad={() => setEstado('lista')}
                    onError={() => setEstado('error')}
                    loading="lazy"
                    decoding="async"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
            ) : (
                <span className="lazy-image-error" role="img" aria-label={alt ? alt + ' (imagen no disponible)' : 'Imagen no disponible'}>
                    <ImageOff size={22} aria-hidden="true" />
                </span>
            )}
        </div>
    );
}
export default function LazyImage(props) {
    return <Imagen key={props.src} {...props} />;
}
