import { useEffect, useRef, useState } from 'react';
import { X, Navigation, MapPin, AlertCircle, Loader } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet default icon paths (Vite no los copia automáticamente)
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
    iconUrl:       'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
    shadowUrl:     'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

function createPopup(title, text) {
    const wrapper = document.createElement('div');
    const strong = document.createElement('strong');
    strong.textContent = title;
    const lineBreak = document.createElement('br');
    const content = document.createTextNode(text || '');
    wrapper.append(strong, lineBreak, content);
    return wrapper;
}

// Punto de color limpio para origen/destino de la ruta (sin texto flotante sobre el mapa)
function createBusDotIcon(color = '#E8621A') {
    return L.divIcon({
        className: '',
        html: `
            <div style="
                width:18px; height:18px;
                background:${color};
                border:3px solid #ffffff;
                border-radius:50%;
                box-shadow:0 2px 10px rgba(0,0,0,0.55);
            "></div>
        `,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
        popupAnchor: [0, -12],
    });
}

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
        `,
        iconSize: [20, 20],
        iconAnchor: [10, 10],
    });
}

// Llama a OSRM (gratuito, no necesita API key) para obtener la polilínea de la ruta
async function fetchRoute(from, to) {
    const url = `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('OSRM no disponible');
    const data = await res.json();
    if (data.code !== 'Ok' || !data.routes?.length) throw new Error('Sin ruta disponible');
    const route = data.routes[0];
    // GeoJSON coords son [lng, lat], Leaflet necesita [lat, lng]
    const coords = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
    const distKm = (route.distance / 1000).toFixed(1);
    const durMin = Math.round(route.duration / 60);
    return { coords, distKm, durMin };
}

// ─────────────────────────────────────────────
// COMPONENTE PRINCIPAL
// ─────────────────────────────────────────────
function BusMapModal({ ruta, onClose }) {
    const mapRef     = useRef(null);
    const mapInstRef = useRef(null);
    const [estado, setEstado] = useState('loading'); // 'loading' | 'ok' | 'noGeo' | 'noCoords' | 'error'
    const [info, setInfo]     = useState(null); // { distKm, durMin }

    const origenCoords  = ruta?.lugarOrigen?.latitud  ? { lat: ruta.lugarOrigen.latitud,  lng: ruta.lugarOrigen.longitud  } : null;
    const destinoCoords = ruta?.lugarDestino?.latitud ? { lat: ruta.lugarDestino.latitud, lng: ruta.lugarDestino.longitud } : null;

    useEffect(() => {
        if (!mapRef.current) return;
        // Evitar doble init
        if (mapInstRef.current) return;

        // Necesitamos al menos las coords de origen y destino de la ruta
        if (!origenCoords || !destinoCoords) {
            setEstado('noCoords');
            return;
        }

        // Crear el mapa centrado en el origen del bus
        const map = L.map(mapRef.current, {
            center: [origenCoords.lat, origenCoords.lng],
            zoom: 14,
            zoomControl: false,
        });
        mapInstRef.current = map;

        // Tiles gratuitas sin API key
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            maxZoom: 19,
        }).addTo(map);

        L.control.zoom({ position: 'bottomright' }).addTo(map);

        // Marcadores simples de color para origen y destino (al tocarlos muestran qué lugar es)
        const mOrigen  = L.marker([origenCoords.lat,  origenCoords.lng],  { icon: createBusDotIcon('#E8621A') }).addTo(map);
        const mDestino = L.marker([destinoCoords.lat, destinoCoords.lng], { icon: createBusDotIcon('#22C55E') }).addTo(map);

        mOrigen.bindPopup(createPopup('Origen', ruta.lugarOrigen?.nombre || 'Origen'));
        mDestino.bindPopup(createPopup('Destino', ruta.lugarDestino?.nombre || 'Destino'));

        // Intentar obtener ubicación del usuario y trazar ruta desde ahí
        const dibujarRuta = async (userPos) => {
            if (userPos) {
                L.marker([userPos.lat, userPos.lng], { icon: createUserIcon() })
                    .addTo(map)
                    .bindPopup('📍 Tu ubicación');
            }

            try {
                // Ruta: usuario → origen del bus → destino del bus
                const segmento1 = userPos
                    ? await fetchRoute(userPos, origenCoords)
                    : null;
                const segmento2 = await fetchRoute(origenCoords, destinoCoords);

                // Dibujar segmento usuario → parada (azul punteado)
                if (segmento1) {
                    L.polyline(segmento1.coords, {
                        color: '#4A90E2',
                        weight: 4,
                        opacity: 0.8,
                        dashArray: '8, 8',
                    }).addTo(map);
                }

                // Dibujar ruta del bus (naranja)
                L.polyline(segmento2.coords, {
                    color: '#E8621A',
                    weight: 5,
                    opacity: 0.95,
                    lineJoin: 'round',
                    lineCap: 'round',
                }).addTo(map);

                // Ajustar vista para mostrar todo
                const allCoords = [
                    ...(segmento1?.coords || []),
                    ...segmento2.coords,
                    ...(userPos ? [[userPos.lat, userPos.lng]] : []),
                ];
                const bounds = L.latLngBounds(allCoords);
                map.fitBounds(bounds, { padding: [50, 50] });

                setInfo({
                    distKm:  segmento2.distKm,
                    durMin:  segmento2.durMin,
                    userDist: segmento1 ? segmento1.distKm : null,
                    userDur:  segmento1 ? segmento1.durMin  : null,
                });
                setEstado('ok');
            } catch (err) {
                console.error('Error trazando ruta:', err);
                // Sin ruta OSRM — dibujamos línea recta como fallback
                const pts = userPos
                    ? [[userPos.lat, userPos.lng], [origenCoords.lat, origenCoords.lng], [destinoCoords.lat, destinoCoords.lng]]
                    : [[origenCoords.lat, origenCoords.lng], [destinoCoords.lat, destinoCoords.lng]];
                L.polyline(pts, { color: '#E8621A', weight: 4, dashArray: '6,6' }).addTo(map);
                map.fitBounds(L.latLngBounds(pts), { padding: [50, 50] });
                setEstado('ok');
            }
        };

        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (pos) => dibujarRuta({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
                ()    => dibujarRuta(null), // sin permiso → mostrar igual sin ubicación del user
                { timeout: 6000, maximumAge: 60000 }
            );
        } else {
            dibujarRuta(null);
        }

        return () => {
            map.remove();
            mapInstRef.current = null;
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (!ruta) return null;

    const origen  = ruta.lugarOrigen?.nombre  || 'Origen';
    const destino = ruta.lugarDestino?.nombre || 'Destino';

    return (
        <div className="busmap-overlay" onClick={onClose}>
            <div className="busmap-modal" onClick={e => e.stopPropagation()}>

                {/* ── Header compacto ── */}
                <div className="busmap-header">
                    <span className="busmap-title">Mapa de la ruta</span>
                    <button className="busmap-close" onClick={onClose} aria-label="Cerrar mapa">
                        <X size={20} />
                    </button>
                </div>

                {/* ── Mapa ── */}
                <div className="busmap-map-wrapper">
                    {estado === 'loading' && (
                        <div className="busmap-state">
                            <Loader size={32} className="busmap-spin" />
                            <p>Trazando ruta...</p>
                        </div>
                    )}
                    {estado === 'noCoords' && (
                        <div className="busmap-state error">
                            <AlertCircle size={32} />
                            <p>Esta ruta no tiene coordenadas disponibles.</p>
                        </div>
                    )}
                    <div
                        ref={mapRef}
                        style={{ width: '100%', height: '100%', opacity: estado === 'loading' ? 0 : 1, transition: 'opacity 0.4s' }}
                    />
                </div>

                {/* ── Leyenda de puntos por color e info ── */}
                <div className="busmap-footer">
                    <div className="busmap-points-legend">
                        <span className="busmap-point-item" title={origen}>
                            <span className="busmap-dot origin"></span>
                            <span className="busmap-point-name">{origen}</span>
                        </span>
                        <span className="busmap-point-item" title={destino}>
                            <span className="busmap-dot dest"></span>
                            <span className="busmap-point-name">{destino}</span>
                        </span>
                    </div>
                    {estado === 'ok' && info && (
                        <div className="busmap-stats">
                            {info.userDist && (
                                <span className="busmap-stat blue">
                                    <Navigation size={13} />
                                    {info.userDur} min · {info.userDist} km hasta parada
                                </span>
                            )}
                            <span className="busmap-stat orange">
                                <MapPin size={13} />
                                {info.durMin} min · {info.distKm} km
                            </span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default BusMapModal;
