import { reportarEvento, useConsulta } from '../hooks/useEventoMision';
import RegistrarVisita from './RegistrarVisita';
import { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Phone, MessageCircle, Map, Award, ArrowLeft, Heart, Clock, Users } from 'lucide-react';

import GaleriaLugar from './GaleriaLugar';

function PlaceModal({ place, onClose, objetivo, favorito, onFavorito }) {
    const navigate = useNavigate();
    const [avisoCompartir, setAvisoCompartir] = useState('');
    async function compartirLugar() {
        const url = `https://www.google.com/maps?q=${place.latitud},${place.longitud}`;
        try {
            if (navigator.share) {
                await navigator.share({ title: place.nombre, text: place.nombre, url });
            } else {
                await navigator.clipboard.writeText(place.nombre + ' ' + url);
                setAvisoCompartir('Enlace copiado para compartir.');
            }
            reportarEvento('lugar_compartir', place.id);
        } catch (error) {
            if (error.name !== 'AbortError') setAvisoCompartir('No se pudo compartir el enlace.');
        }
    }
    useConsulta('lugar_ver_detalle', place?.id);

    // ── Drag refs (refs para evitar closures viejos en touch handlers) ──
    const modalRef = useRef(null);
    const dragStartY = useRef(0);
    const currentOffset = useRef(0);
    const dragging = useRef(false);

    // ── Touch handlers: manipulación directa del DOM via refs ──
    // No usamos useCallback aquí porque estas funciones usan refs, no estado
    const handleTouchStart = (e) => {
        dragging.current = true;
        dragStartY.current = e.touches[0].clientY;
        if (modalRef.current) {
            modalRef.current.style.transition = 'none';
        }
    };

    const handleTouchMove = (e) => {
        if (!dragging.current) return;
        const diff = e.touches[0].clientY - dragStartY.current;
        if (diff > 0) {
            currentOffset.current = diff;
            if (modalRef.current) {
                modalRef.current.style.transform = `translateY(${diff}px)`;
            }
        }
    };

    const handleTouchEnd = () => {
        dragging.current = false;
        const offset = currentOffset.current;

        if (modalRef.current) {
            modalRef.current.style.transition = 'transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)';
        }

        if (offset > 120) {
            if (modalRef.current) {
                modalRef.current.style.transform = 'translateY(100vh)';
            }
            setTimeout(() => {
                onClose();
                currentOffset.current = 0;
                if (modalRef.current) {
                    modalRef.current.style.transform = '';
                    modalRef.current.style.transition = '';
                }
            }, 300);
        } else {
            currentOffset.current = 0;
            if (modalRef.current) {
                modalRef.current.style.transform = 'translateY(0)';
            }
        }
    };

    // ── Funciones con useCallback para evitar re-renders innecesarios ──


    const callPhone = useCallback((phone) => {
        window.open(`tel:${phone}`);
    }, []);

    const sendWhatsApp = useCallback((phone, name) => {
        const msg = encodeURIComponent(
            `Hola, vi a ${name} en Meaple y me gustaría consultar sobre sus servicios.`
        );
        window.open(`https://wa.me/${phone.replace('+', '')}?text=${msg}`);
    }, []);

    const openInMaps = useCallback((lat, lng) => {
        window.open(`https://www.google.com/maps?q=${lat},${lng}`);
    }, []);

    if (!place) return null;

    return (
        <>
            <div className="aesthetic-modal-overlay" onClick={onClose}>
                <div
                    ref={modalRef}
                    className="aesthetic-modal"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="modal-drag-handle"
                        onTouchStart={handleTouchStart}
                        onTouchMove={handleTouchMove}
                        onTouchEnd={handleTouchEnd}
                        onTouchCancel={() => {
                            currentOffset.current = 0;
                            handleTouchEnd();
                        }}>
                        <div className="drag-bar" />
                    </div>
                    <div className="aesthetic-modal-left">
                        <button className="aesthetic-back-btn" onClick={onClose} aria-label="Volver">
                            <ArrowLeft size={20} />
                        </button>
                        <GaleriaLugar key={place.id} place={place} />
                    </div>

                    <div className="aesthetic-modal-right">
                        <div className="aesthetic-modal-content">
                            <div className="aesthetic-top-row">
                                <div className="aesthetic-category-badge">
                                    {place.categoria?.nombre?.toUpperCase() || 'PUNTO DE INTERÉS'}
                                </div>
                                {place.puntosQueOtorga > 0 && (
                                    <div className="aesthetic-xp-badge">
                                        <Award size={16} color="#E8621A" />
                                        <span>{place.puntosQueOtorga} XP</span>
                                    </div>
                                )}
                            </div>
                            
                            <h2 className="aesthetic-title">{place.nombre}</h2>

                            {place.descripcion && (
                                <p className="aesthetic-description">
                                    {place.descripcion}
                                </p>
                            )}

                            <div className="aesthetic-info-grid">
                                {place.horario && (
                                    <div className="info-item">
                                        <Clock size={16} color="#E8621A" />
                                        <span>{place.horario}</span>
                                    </div>
                                )}
                                {place.direccion && (
                                    <div className="info-item">
                                        <MapPin size={16} color="#E8621A" />
                                        <span>{place.direccion}</span>
                                    </div>
                                )}
                                {place.telefono && (
                                    <button
                                        className="info-item clickable"
                                        onClick={() => callPhone(place.telefono)}
                                        aria-label={`Llamar al ${place.telefono}`}
                                    >
                                        <Phone size={16} color="#E8621A" />
                                        <span>{place.telefono}</span>
                                    </button>
                                )}
                            </div>
                        </div>

                        {objetivo === 'checkin' && <RegistrarVisita lugar={place} />}
                        {objetivo === 'lugar_compartir' && <div className="mision-destino">
                            <button type="button" onClick={compartirLugar}>Compartir lugar</button>
                            <small role="status">{avisoCompartir}</small>
                        </div>}
                        {objetivo === 'lugar_resena' && <div className="mision-destino">
                            <button type="button" onClick={() => navigate('/comunidad?publicar=1&lugar=' + place.id)}>
                                Escribir reseña
                            </button>
                        </div>}
                        <div className="aesthetic-actions">
                            <button 
                                className="aesthetic-btn-primary"
                                onClick={() => openInMaps(place.latitud, place.longitud)}
                            >
                                CÓMO LLEGAR
                            </button>
                            <button
                                className="aesthetic-btn-secondary"
                                aria-label="Ver en Comunidad"
                                title="Ver o publicar en Comunidad"
                                onClick={() => {
                                    onClose?.();
                                    navigate(`/comunidad?lugar=${place.id}`);
                                }}
                            >
                                <Users size={20} />
                            </button>
                            {place.telefono ? (
                                <button className="aesthetic-btn-secondary" onClick={() => sendWhatsApp(place.telefono, place.nombre)} aria-label="WhatsApp">
                                    <MessageCircle size={20} />
                                </button>
                            ) : (
                                <button 
                                    className="aesthetic-btn-secondary" 
                                    aria-label="Favorito"
                                    onClick={e => onFavorito(place.id, e)}
                                >
                                    <Heart 
                                        size={20} 
                                        fill={favorito ? "#E8621A" : "transparent"}
                                        color={favorito ? "#E8621A" : "rgba(255, 255, 255, 0.6)"}
                                    />
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

export default PlaceModal;
