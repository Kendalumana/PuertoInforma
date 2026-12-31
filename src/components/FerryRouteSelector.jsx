import { Anchor, Bookmark, BookmarkCheck } from 'lucide-react';

function FerryRouteSelector({
    activeRoute,
    formatHora,
    getNextDeparture,
    loading,
    onRouteChange,
    onToggleSaved,
    routes,
    savedRoutes,
}) {
    return (
        <div className="bus-step-block">
            <p className="bus-step-label">Elegí tu ruta de ferry</p>
            {loading ? (
                <div className="ferry-routes-grid">
                    {[1, 2].map(index => (
                        <div key={index} className="buses-chip-skeleton" style={{ height: 64, borderRadius: 14 }} />
                    ))}
                </div>
            ) : routes.length === 0 ? (
                <div className="ferry-routes-empty">Sin rutas disponibles</div>
            ) : (
                <div className="ferry-routes-grid">
                    {routes.map(route => {
                        const activo = activeRoute === route;
                        const guardada = savedRoutes.includes(route);
                        const proxima = getNextDeparture ? getNextDeparture(route) : null;
                        return (
                            <div
                                key={route}
                                className={`bus-dest-card ferry-route-card${activo ? ' active' : ''}`}
                            >
                                <button
                                    type="button"
                                    className="ferry-route-select"
                                    onClick={() => onRouteChange(route)}
                                >
                                    <div className="bus-dest-title">
                                        <Anchor size={14} />
                                        <span>{route}</span>
                                    </div>
                                    <div className="bus-dest-meta">
                                        {proxima ? `Próximo: ${formatHora(proxima.horaSalida)}` : 'Sin salidas hoy'}
                                    </div>
                                </button>
                                <button
                                    type="button"
                                    className={`ferry-route-bookmark${guardada ? ' saved' : ''}`}
                                    onClick={() => onToggleSaved(route)}
                                    aria-label={guardada ? `Quitar ${route} de favoritos` : `Guardar ${route} en favoritos`}
                                >
                                    {guardada ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export default FerryRouteSelector;
