import { reportarEvento } from '../hooks/useEventoMision';
import { accionGuia } from '../api/guia';
import { iniciarUbicacionAutomatica } from '../api/ubicacion';
import { useEffect, useState, useRef, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

import axios, { axiosPrivate } from '../api/axios';

import MiniCard from './MiniCard';
import Navbar from './Navbar';
import PlaceModal from './PlaceModal';
import LocationPermissionModal from './LocationPermissionModal';
import MapSearchPanel from './MapSearchPanel';
import AboutModal from './AboutModal';

const CENTER = { lat: 9.976, lng: -84.833 };

// Clave de localStorage para la preferencia de consentimiento de ubicación.
const LOCATION_CONSENT_KEY = 'location_consent';

function createUserIcon() {
    return L.divIcon({
        className: '',
        html: `
            <div style="
                width:20px; height:20px;
                background:#4A90E2;
                border:3px solid white;
                border-radius:50%;
                box-shadow:0 0 0 4px rgba(74,144,226,0.3);
                animation: pulseUser 2s infinite;
            "></div>
            <style>
                @keyframes pulseUser {
                    0% { box-shadow: 0 0 0 0 rgba(74,144,226, 0.7); }
                    70% { box-shadow: 0 0 0 15px rgba(74,144,226, 0); }
                    100% { box-shadow: 0 0 0 0 rgba(74,144,226, 0); }
                }
            </style>
        `,
        iconSize: [20, 20],
        iconAnchor: [10, 10],
    });
}

const categoryColors = {
    1: '#9C27B0', 2: '#4CAF50', 3: '#FFB300',
    4: '#795548', 5: '#FF5722', 6: '#2196F3',
    7: '#F44336', 8: '#b49e84',
};

function MapaView() {
    const location = useLocation();
    const [map, setMap] = useState(null);
    const [allPlaces, setAllPlaces] = useState([]);
    const [categories, setCategories] = useState([]);
    const [selectedPlace, setSelectedPlace] = useState(null);
    const [activeChip, setActiveChip] = useState(() => location.state?.flyTo ? 7 : "");
    const [searchQuery, setSearchQuery] = useState(() => location.state?.label || "");
    const [falloCatalogo, setFalloCatalogo] = useState(false);
    const [intento, setIntento] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [previewPlace, setPreviewPlace] = useState(null);
    const [showAboutModal, setShowAboutModal] = useState(false);
    // El modal de reactivación solo se muestra si el usuario rechazó anteriormente
    // y elige voluntariamente volver a intentarlo (nunca al inicio automáticamente).
    const [showLocationModal, setShowLocationModal] = useState(false);
    // Ref para poder llamar startWatching desde el JSX del modal (fuera del useEffect).
    const startWatchingRef = useRef(null);
    const centrarAlUbicar = useRef(false);
    const [favorites, setFavorites] = useState(() => {
        try {
            const saved = localStorage.getItem('favoritos');
            return saved
                ? JSON.parse(saved).map(favorite => typeof favorite === 'object' ? favorite.id : favorite)
                : [];
        } catch (e) {
            console.error(e);
            return [];
        }
    });
    const [showFavorites, setShowFavorites] = useState(false);
    const [resultadosVisibles, setResultadosVisibles] = useState(20); // A-N1

    const mapRef = useRef(null);
    const markersLayer = useRef(L.layerGroup());
    const userMarkerLayer = useRef(L.layerGroup());
    const lastLocationSyncRef = useRef(0);
    const locationSyncActiveRef = useRef(false);
    // Capturamos el state UNA VEZ al montar para no usarlo como dependency
    const flyToStateRef = useRef(location.state);

    useEffect(() => {
        localStorage.setItem('favoritos', JSON.stringify(favorites));
    }, [favorites]);

    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        setFalloCatalogo(false);
        axios.get('/lugar', { signal: controller.signal })
            .then(res => {
                if (controller.signal.aborted) return;
                const lugares = Array.isArray(res.data) ? res.data : [];
                setAllPlaces(lugares);
                const validIds = new Set(lugares.map(l => l.id));
                setFavorites(prev => prev.filter(id => validIds.has(id)));
                const cats = [];
                const seen = new Set();
                lugares.forEach(l => {
                    if (l.categoria && !seen.has(l.categoria.id)) {
                        seen.add(l.categoria.id);
                        cats.push(l.categoria);
                    }
                });
                setCategories(cats);
            })
            .catch(err => {
                if (controller.signal.aborted || err?.code === 'ERR_CANCELED') return;
                setFalloCatalogo(true);
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });
        return () => controller.abort();
    }, [intento]);

    useEffect(() => {
        if (!falloCatalogo) return;
        const reintentar = () => {
            if (navigator.onLine && !document.hidden) setIntento(n => n + 1);
        };
        const timer = setInterval(reintentar, 30000);
        window.addEventListener('online', reintentar);
        document.addEventListener('visibilitychange', reintentar);
        return () => {
            clearInterval(timer);
            window.removeEventListener('online', reintentar);
            document.removeEventListener('visibilitychange', reintentar);
        };
    }, [falloCatalogo]);

    useEffect(() => {
        const mapElement = mapRef.current;
        if (!mapElement) return;

        // Limpiar instancia previa si existe (fix robusto para StrictMode)
        if (mapElement._leaflet_id) {
            try {
                const old = mapElement._leaflet;
                if (old && typeof old.remove === 'function') old.remove();
            } catch { /* La instancia anterior puede no existir. */ }
            mapElement._leaflet_id = null;
        }

        const instance = L.map(mapElement, { zoomControl: false }).setView([CENTER.lat, CENTER.lng], 14);
        // Use OpenStreetMap free tiles (no API key required)
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            maxZoom: 19
        }).addTo(instance);
        markersLayer.current.addTo(instance);
        userMarkerLayer.current.addTo(instance);
        setMap(instance);

        // Forzar a Leaflet a recalcular el tamaño una vez que el DOM está listo
        setTimeout(() => {
            instance.invalidateSize();
        }, 100);

        return () => {
            instance.remove();
            setMap(null);
            mapElement._leaflet_id = null;
        };
    }, []);

    // Leer el state de "VER EN MAPA" — solo se ejecuta cuando el mapa está listo
    // Usamos ref en vez de location.state como dependency para evitar re-renders infinitos
    useEffect(() => {
        if (!map || !flyToStateRef.current?.flyTo) return;
        const { lat, lng } = flyToStateRef.current.flyTo;
        flyToStateRef.current = null; // consumimos el state una sola vez
        map.flyTo([lat, lng], 17, { animate: true, duration: 1.2 });
    }, [map]); // solo depende del mapa, no de location.state

    // Obtener y actualizar en tiempo real la ubicación del usuario
    useEffect(() => {
        if (!map) return;

        let watchId;
        let isWatching = false;
        let activo = true;
        let permisoConsultado;

        const startWatching = (highAccuracy = true) => {
            if (!activo || isWatching || !navigator.geolocation) return;
            isWatching = true;
            watchId = navigator.geolocation.watchPosition(
                async (pos) => {
                    if (!activo) return;
                    // El browser concedió el permiso → guardarlo para visitas futuras.
                    localStorage.setItem(LOCATION_CONSENT_KEY, 'accepted');
                    setError(null);

                    const lat = pos.coords.latitude;
                    const lng = pos.coords.longitude;
                    if (centrarAlUbicar.current) {
                        centrarAlUbicar.current = false;
                        map.setView([lat, lng], 17);
                        reportarEvento('mapa_recentrar');
                    }

                    userMarkerLayer.current.clearLayers();
                    const userMarker = L.marker([lat, lng], { icon: createUserIcon() });
                    userMarker.bindPopup('<b>📍 Tu ubicación actual</b><br/>En tiempo real');
                    userMarkerLayer.current.addLayer(userMarker);

                    // Enviar ubicación al backend (máximo cada 30s, sin saturar si el token venció)
                    const ahora = Date.now();
                    if (!locationSyncActiveRef.current && ahora - lastLocationSyncRef.current >= 30000) {
                        try {
                            const localToken = localStorage.getItem('token');
                            if (localToken && localToken.includes('.')) {
                                const payload = JSON.parse(atob(localToken.split('.')[1]));
                                const tokenVigente = !payload.exp || payload.exp * 1000 > ahora;
                                const userId = payload.id || payload.sub || payload.usuarioId || payload.userId;
                                if (userId && tokenVigente) {
                                    lastLocationSyncRef.current = ahora;
                                    locationSyncActiveRef.current = true;
                                    await axiosPrivate.put(`/usuario/${userId}/ubicacion`, { latitud: lat, longitud: lng }, { timeout: 8000 });
                                }
                            }
                        } catch (e) {
                            console.warn("No se pudo actualizar la ubicación en el backend", e);
                        } finally {
                            locationSyncActiveRef.current = false;
                        }
                    }
                },
                (err) => {
                    if (!activo) return;
                    if (highAccuracy) {
                        // Alta precisión falló → reintentar con baja precisión
                        console.warn("Alta precisión falló, usando baja precisión:", err.message);
                        if (watchId != null) navigator.geolocation.clearWatch(watchId);
                        isWatching = false;
                        startWatching(false);
                    } else {
                        if (watchId != null) navigator.geolocation.clearWatch(watchId);
                        centrarAlUbicar.current = false;
                        isWatching = false;
                        // El usuario denegó el permiso en el browser → guardar y mostrar aviso.
                        console.warn("No se pudo obtener la ubicación:", err);
                        localStorage.setItem(LOCATION_CONSENT_KEY, 'denied');
                        setError("Permiso de ubicación denegado. Actívalo en los ajustes de tu navegador.");
                    }
                },
                highAccuracy
                    ? { enableHighAccuracy: true,  maximumAge: 10000, timeout: 8000 }
                    : { enableHighAccuracy: false, maximumAge: 30000, timeout: 15000 }
            );
        };

        // Exponemos startWatching en un ref para usarla fuera del useEffect.
        startWatchingRef.current = startWatching;

        if (!navigator.geolocation) return;

        // En la primera visita, la ubicación se pide solo al tocar el botón de ubicación.
        const consent = localStorage.getItem(LOCATION_CONSENT_KEY);
        if (navigator.permissions) {
            navigator.permissions.query({ name: 'geolocation' }).then(result => {
                if (!activo) return;
                permisoConsultado = result;
                if (iniciarUbicacionAutomatica(result.state, consent)) startWatching();

                result.onchange = () => {
                    if (result.state === 'granted') {
                        startWatching();
                        setError(null);
                    } else if (result.state === 'denied') {
                        localStorage.setItem(LOCATION_CONSENT_KEY, 'denied');
                        setError("Permiso de ubicación denegado. Activalo en los ajustes de tu navegador.");
                    }
                };
            }).catch(() => {
                if (iniciarUbicacionAutomatica(undefined, consent)) startWatching();
            });
        } else if (iniciarUbicacionAutomatica(undefined, consent)) {
            startWatching();
        }

        return () => {
            activo = false;
            if (watchId != null) navigator.geolocation.clearWatch(watchId);
            if (permisoConsultado) permisoConsultado.onchange = null;
            startWatchingRef.current = null;
        };
    }, [map]);

    const suggestions = useMemo(() => {
        if (!searchQuery.trim() || allPlaces.length === 0) return [];
        const queryLower = searchQuery.toLowerCase();
        return allPlaces
            .filter(p => p.nombre.toLowerCase().includes(queryLower))
            .slice(0, 5)
            .map(p => p.nombre);
    }, [allPlaces, searchQuery]);

    const filteredPlaces = useMemo(() => {
        if (allPlaces.length === 0) return [];
        let result = allPlaces.filter(p => {
            const matchesSearch = p.nombre.toLowerCase().includes(searchQuery.toLowerCase());
            const matchesChip = activeChip ? p.categoria?.id === activeChip : true;
            return matchesSearch && matchesChip;
        });
        if (showFavorites) {
            result = result.filter(p => favorites.includes(p.id));
        }
        return result;
    }, [allPlaces, searchQuery, activeChip, favorites, showFavorites]);

    useEffect(() => {
        if (!map) return;
        markersLayer.current.clearLayers();
        filteredPlaces.forEach(p => {
            const color = categoryColors[p.categoria?.id] || '#E8621A';
            const icon = L.divIcon({
                className: '',
                html: `<div style="width:28px;height:28px;background:${color};border:3px solid #ffffff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 2px 8px ${color}99;"></div>`,
                iconSize: [28, 28],
                iconAnchor: [14, 28],
                popupAnchor: [0, -32]
            });
            const m = L.marker([p.latitud, p.longitud], { icon });
            m.addTo(markersLayer.current);
            m.on('click', () => {
                map.flyTo([p.latitud, p.longitud], 16);
                setPreviewPlace(p);
                setSelectedPlace(null);
            });
        });
    }, [map, filteredPlaces]);

    const destinoAplicado = useRef(null);
    useEffect(() => {
        if (!map || !location.state?.lugarId || destinoAplicado.current === location.key) return;
        const lugar = allPlaces.find(p => p.id === location.state.lugarId);
        if (!lugar) return;
        destinoAplicado.current = location.key;
        map.setView([lugar.latitud, lugar.longitud], 16);
        if (location.state.objetivo !== 'qr_escanear') {
            queueMicrotask(() => setSelectedPlace(lugar));
        }
    }, [map, location, allPlaces]);

    const handlePlaceClick = (p) => {
        if (map) map.flyTo([p.latitud, p.longitud], 16);
        setPreviewPlace(null);
        setSelectedPlace(p);
    };

    const handleClearFilters = () => {
        setPreviewPlace(null);
        setActiveChip("");
        setShowFavorites(false);
        setSearchQuery("");
        setResultadosVisibles(20);
    };

    const handleSearchChange = (value) => {
        setPreviewPlace(null);
        setSearchQuery(value);
        setResultadosVisibles(20);
    };

    const handleSuggestionClick = (suggestion) => handleSearchChange(suggestion);

    const handleCategoryToggle = (categoryId) => {
        setPreviewPlace(null);
        if (activeChip !== categoryId) {
            accionGuia('mapa_filtro_categoria', categoryId);
            reportarEvento('mapa_filtro_categoria', categoryId);
        }
        setActiveChip(activeChip === categoryId ? "" : categoryId);
        setResultadosVisibles(20);
    };

    const handleFavoritesToggle = () => {
        setPreviewPlace(null);
        if (!showFavorites) reportarEvento('favoritos_filtrar');
        setShowFavorites(!showFavorites);
        setResultadosVisibles(20);
    };

    const toggleFavorite = (placeId, e) => {
        e.stopPropagation();
        if (!favorites.includes(placeId)) reportarEvento('favorito_agregar', placeId);
        setFavorites(prev =>
            prev.includes(placeId)
                ? prev.filter(id => id !== placeId)
                : [...prev, placeId]
        );
    };

    return (
        <div className="app-wrapper immersive-layout">
            {/* [MODIFICACIÓN] El mapa ocupa todo el fondo ahora */}
            <div className="immersive-map-bg">
                <div id="map" ref={mapRef}></div>
            </div>

            <Navbar onOpenAbout={() => setShowAboutModal(true)} />

            <MapSearchPanel
                activeChip={activeChip}
                categories={categories}
                categoryColors={categoryColors}
                error={falloCatalogo ? 'No se pudieron cargar los lugares.' : error}
                onRetry={falloCatalogo ? () => setIntento(n => n + 1) : undefined}
                favorites={favorites}
                filteredPlaces={filteredPlaces}
                loading={loading}
                onCategoryToggle={handleCategoryToggle}
                onClearFilters={handleClearFilters}
                onFavoritesToggle={handleFavoritesToggle}
                onLoadMore={() => setResultadosVisibles(visible => visible + 20)}
                onPlaceClick={handlePlaceClick}
                onSearchChange={handleSearchChange}
                onSuggestionClick={handleSuggestionClick}
                onToggleFavorite={toggleFavorite}
                onCerrarVistaPrevia={() => setPreviewPlace(null)}
                resultadosVisibles={resultadosVisibles}
                searchQuery={searchQuery}
                selectedPlace={selectedPlace}
                showFavorites={showFavorites}
                suggestions={suggestions}
                vistaPrevia={previewPlace && !selectedPlace && (
                    <MiniCard
                        place={previewPlace}
                        favorito={favorites.includes(previewPlace.id)}
                        onToggleFavorito={event => toggleFavorite(previewPlace.id, event)}
                        onVerMas={() => {
                            setSelectedPlace(previewPlace);
                            setPreviewPlace(null);
                        }}
                        onClose={() => setPreviewPlace(null)}
                    />
                )}
            />

            {/* [MODIFICACIÓN] Botón de centrar mapa (ahora flotante abajo a la derecha) */}
            <button
                className="immersive-recenter-btn"
                onClick={() => {
                    if (localStorage.getItem(LOCATION_CONSENT_KEY) === 'denied') {
                        setShowLocationModal(true);
                    } else {
                        const punto = userMarkerLayer.current.getLayers()[0]?.getLatLng();
                        if (!punto && navigator.geolocation && startWatchingRef.current) {
                            centrarAlUbicar.current = true;
                            startWatchingRef.current();
                            return;
                        }
                        if (map) reportarEvento('mapa_recentrar');
                        map?.setView(punto ?? [CENTER.lat, CENTER.lng], punto ? 17 : 14);
                    }
                }}
                aria-label="Centrar mapa o reactivar ubicación"
                title="Centrar mapa o reactivar ubicación"
            >
                📍
            </button>

            {/* Panel lateral de detalles del lugar */}
            <PlaceModal
                key={selectedPlace?.id}
                place={selectedPlace}
                favorito={favorites.includes(selectedPlace?.id)}
                onFavorito={toggleFavorite}
                objetivo={location.state?.objetivo}
                onClose={() => setSelectedPlace(null)}
            />

            {showAboutModal && <AboutModal onClose={() => setShowAboutModal(false)} />}

            {/* Modal de reactivación de ubicación — solo aparece cuando el usuario
                elige voluntariamente volver a activar su ubicación (nunca al inicio). */}
            {showLocationModal && (
                <LocationPermissionModal
                    onAllow={(accuracy) => {
                        // Limpiar el rechazo previo y volver a intentar.
                        localStorage.removeItem(LOCATION_CONSENT_KEY);
                        setShowLocationModal(false);
                        setError(null);
                        if (startWatchingRef.current) {
                            centrarAlUbicar.current = true;
                            startWatchingRef.current(accuracy === 'precisa');
                        }
                    }}
                    onDeny={() => {
                        setShowLocationModal(false);
                    }}
                />
            )}
        </div>
    );
}

export default MapaView;
