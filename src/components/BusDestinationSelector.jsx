import { Bus, Bookmark, BookmarkCheck, MapPin } from 'lucide-react';
import { acortarNombreLugar } from '../utils/busHelpers';

function BusDestinationSelector({
    activeRouteId,
    destinoSeleccionado,
    destinos,
    formatHora,
    getNextDeparture,
    loading,
    onDestinoChange,
    onRouteChange,
    onToggleSaved,
    routes,
    savedRoutes,
}) {
    const rutasDelDestino = routes.filter(route => route.destino === destinoSeleccionado);
    const activeRoute = rutasDelDestino.find(route => route.id === activeRouteId) || rutasDelDestino[0] || null;

    return (
        <div className="bus-selector-stack">
            <div className="bus-step-block">
                <p className="bus-step-label">1. ¿Para dónde vas?</p>
                {loading ? (
                    <div className="bus-dest-row">
                        {[1, 2, 3].map(index => (
                            <div key={index} className="buses-chip-skeleton" style={{ width: 148, height: 58, borderRadius: 14 }} />
                        ))}
                    </div>
                ) : (
                    <div className="bus-dest-row">
                        {destinos.map(destino => {
                            const activo = destinoSeleccionado === destino;
                            const numeroRutas = routes.filter(route => route.destino === destino).length;
                            const proximaSalida = getNextDeparture(destino);

                            return (
                                <button
                                    key={destino}
                                    type="button"
                                    onClick={() => onDestinoChange(destino)}
                                    className={`bus-dest-card${activo ? ' active' : ''}`}
                                >
                                    <div className="bus-dest-title">
                                        <MapPin size={14} />
                                        <span>{acortarNombreLugar(destino)}</span>
                                    </div>
                                    <div className="bus-dest-meta">
                                        {proximaSalida ? `Próximo: ${formatHora(proximaSalida.horaSalida)}` : 'Sin salidas hoy'}
                                        {numeroRutas > 1 ? ` · ${numeroRutas} rutas` : ''}
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            {!loading && rutasDelDestino.length > 0 && (
                <div className="bus-step-block">
                    <div className="bus-step-header">
                        <p className="bus-step-label">
                            {rutasDelDestino.length > 1 ? '2. Elegí el tipo de ruta' : '2. Ruta seleccionada'}
                        </p>
                        {activeRoute && (
                            <button
                                type="button"
                                className={`bus-save-chip${savedRoutes.includes(activeRoute.id) ? ' saved' : ''}`}
                                onClick={() => onToggleSaved(activeRoute.id)}
                                aria-label={savedRoutes.includes(activeRoute.id) ? 'Quitar ruta de favoritos' : 'Guardar ruta en favoritos'}
                            >
                                {savedRoutes.includes(activeRoute.id)
                                    ? <><BookmarkCheck size={14} /> Guardada</>
                                    : <><Bookmark size={14} /> Guardar</>}
                            </button>
                        )}
                    </div>
                    <div className="bus-route-pills">
                        {rutasDelDestino.map(route => {
                            const activo = activeRouteId === route.id;
                            return (
                                <button
                                    key={route.id}
                                    type="button"
                                    onClick={() => onRouteChange(route.id)}
                                    className={`bus-route-pill${activo ? ' active' : ''}`}
                                >
                                    <Bus size={14} />
                                    <span className="bus-route-pill-main">
                                        {route.serviceLabel} · {route.shortLabel}
                                    </span>
                                    <span className="bus-route-pill-code">{route.routeCode}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}

export default BusDestinationSelector;
