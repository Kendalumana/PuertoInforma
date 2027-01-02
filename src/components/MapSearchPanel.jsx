import { reportarEvento } from '../hooks/useEventoMision';
import { useRef, useState } from 'react';
import { AlertCircle, ChevronDown, Heart, MapPin, Search, X } from 'lucide-react';
import LazyImage from './LazyImage';
import { SkeletonList } from './Skeleton';

function MapSearchPanel({
    activeChip,
    categories,
    categoryColors,
    error,
    onRetry,
    favorites,
    filteredPlaces,
    loading,
    onCategoryToggle,
    onClearFilters,
    onFavoritesToggle,
    onLoadMore,
    onPlaceClick,
    onSearchChange,
    onSuggestionClick,
    onToggleFavorite,
    onCerrarVistaPrevia,
    resultadosVisibles,
    searchQuery,
    selectedPlace,
    showFavorites,
    suggestions,
    vistaPrevia,
}) {
    const [exploring, setExploring] = useState(false);
    const [suggesting, setSuggesting] = useState(false);
    const [resultsExpanded, setResultsExpanded] = useState(false);
    const results = useRef(null);
    const hasFilters = Boolean(searchQuery || activeChip || showFavorites);

    function explore(event) {
        event.preventDefault();
        if (searchQuery.trim()) reportarEvento('lugar_buscar');
        onCerrarVistaPrevia();
        setSuggesting(false);
        setExploring(true);
        setResultsExpanded(true);
        requestAnimationFrame(() => results.current?.focus({ preventScroll: true }));
    }

    function toggleCategory(id) {
        setExploring(false);
        setResultsExpanded(false);
        onCategoryToggle(id);
    }

    function toggleFavorites() {
        setExploring(false);
        setResultsExpanded(false);
        onFavoritesToggle();
    }

    function clearFilters() {
        setExploring(false);
        setSuggesting(false);
        setResultsExpanded(false);
        onClearFilters();
    }

    return (
        <div className="immersive-left-panel">
            {!hasFilters && !exploring && !selectedPlace && !vistaPrevia && (
                <section className="mapa-bienvenida" aria-labelledby="mapa-bienvenida-titulo">
                    <h2 id="mapa-bienvenida-titulo">Explorá Puntarenas</h2>
                    <p>Conocé su cultura, encontrá cómo moverte y ganá XP mientras descubrís tu comunidad.</p>
                </section>
            )}
            <form className="immersive-search-wrapper" role="search" onSubmit={explore}
                onBlur={event => {
                    if (!event.currentTarget.contains(event.relatedTarget)) setSuggesting(false);
                }}
                onKeyDown={event => {
                    if (event.key === 'Escape') setSuggesting(false);
                }}>
                <Search className="search-icon" size={19} aria-hidden="true" />
                <input
                    type="text"
                    aria-label="Buscar lugares"
                    placeholder="Buscar lugares"
                    className="immersive-search-input"
                    value={searchQuery}
                    onFocus={() => setSuggesting(true)}
                    onChange={(event) => {
                        setSuggesting(true);
                        setExploring(false);
                        setResultsExpanded(false);
                        onSearchChange(event.target.value);
                    }}
                />
                <button type="submit" className="immersive-search-btn">Explorar</button>

                {suggesting && searchQuery.trim().length > 0 && suggestions.length > 0 && (
                    <div className="immersive-suggestions" role="group" aria-label="Sugerencias de búsqueda">
                        {suggestions.map((suggestion, index) => (
                            <button
                                key={index}
                                type="button"
                                className="suggestion-item"
                                onMouseDown={event => event.preventDefault()}
                                onClick={() => {
                                    setSuggesting(false);
                                    setExploring(true);
                                    setResultsExpanded(true);
                                    reportarEvento('lugar_buscar');
                                    onSuggestionClick(suggestion);
                                    results.current?.focus({ preventScroll: true });
                                }}
                            >
                                🔍 {suggestion}
                            </button>
                        ))}
                    </div>
                )}
            </form>

            <div className="immersive-categories">
                <button
                    className={`immersive-chip ${!activeChip ? 'active' : ''}`}
                    onClick={clearFilters}
                >
                    Todos
                </button>
                {categories.map(category => (
                    <button
                        key={category.id}
                        className={`immersive-chip ${activeChip === category.id ? 'active' : ''}`}
                        onClick={() => toggleCategory(category.id)}
                        style={{ display: 'inline-flex', alignItems: 'center' }}
                    >
                        <span
                            style={{
                                display: 'inline-block',
                                width: '10px',
                                height: '10px',
                                borderRadius: '50%',
                                backgroundColor: categoryColors[category.id] || '#ccc',
                                marginRight: '6px',
                                boxShadow: '0 0 4px rgba(0,0,0,0.3)'
                            }}
                        />
                        {category.nombre}
                    </button>
                ))}
                <button
                    className={`immersive-chip ${showFavorites ? 'active' : ''}`}
                    onClick={toggleFavorites}
                >
                    Favoritos
                </button>
            </div>

            {error && (
                <div className="mapa-error" role="status">
                    <AlertCircle size={20} aria-hidden="true" />
                    <span>{error}</span>
                    {onRetry && <button type="button" onClick={onRetry}>Reintentar</button>}
                </div>
            )}

            {vistaPrevia}

            {(hasFilters || exploring) && !selectedPlace && !vistaPrevia && (
                <section className={`immersive-results-panel${resultsExpanded ? ' is-expanded' : ''}`} ref={results} tabIndex={-1} aria-label="Lugares encontrados">
                    <div className="results-header">
                        <h2 className="results-title">Lugares</h2>
                        <span className="results-count" aria-live="polite">{filteredPlaces.length}</span>
                        <button type="button" className="results-toggle" aria-expanded={resultsExpanded}
                            aria-controls="mapa-resultados-lista" onClick={() => setResultsExpanded(prev => !prev)}>
                            {resultsExpanded ? 'Ocultar' : 'Ver lista'}
                            <ChevronDown size={16} aria-hidden="true" />
                        </button>
                        <button type="button" className="close-results" aria-label="Cerrar resultados y limpiar filtros"
                            onClick={clearFilters}><X size={18} aria-hidden="true" /></button>
                    </div>
                    <div id="mapa-resultados-lista" className="results-body" hidden={!resultsExpanded}>
                    {resultsExpanded && loading && (
                        <div className="results-list" style={{ padding: '1rem' }}>
                            <SkeletonList count={5} />
                        </div>
                    )}
                    {resultsExpanded && !loading && !onRetry && (
                        <div className="results-list">
                            {filteredPlaces.length > 0 ? (
                                <>
                                    {filteredPlaces.slice(0, resultadosVisibles).map(place => (
                                        <div
                                            key={place.id}
                                            className="result-card"
                                        >
                                            <button type="button" className="place-details"
                                            onClick={() => onPlaceClick(place)}
                                            aria-label={`Ver detalles de ${place.nombre}`}
                                            />
                                            <button
                                                className={`favorite-icon ${favorites.includes(place.id) ? 'active' : ''}`}
                                                onClick={(event) => { event.stopPropagation(); onToggleFavorite(place.id, event); }}
                                                aria-label={favorites.includes(place.id) ? `Quitar ${place.nombre} de favoritos` : `Agregar ${place.nombre} a favoritos`}
                                                aria-pressed={favorites.includes(place.id)}
                                            >
                                                <Heart size={19} fill={favorites.includes(place.id) ? 'currentColor' : 'none'} aria-hidden="true" />
                                            </button>
                                            {place.urlImagen ? (
                                                <LazyImage src={place.urlImagen} alt={place.nombre} className="result-card-img" />
                                            ) : (
                                                <div className="result-card-img-placeholder"><MapPin size={24} aria-hidden="true" /></div>
                                            )}
                                            <div className="result-card-body">
                                                <div className="result-card-top">
                                                    <span className="result-name">{place.nombre}</span>
                                                    {place.categoria && <span className="result-category">{place.categoria.nombre}</span>}
                                                </div>
                                                {place.descripcion && <p className="result-description">{place.descripcion}</p>}
                                                <div className="result-footer">
                                                    <span className="result-points">🏆 {place.puntosQueOtorga} pts</span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                    {filteredPlaces.length > resultadosVisibles && (
                                        <button className="results-ver-mas" onClick={onLoadMore}>
                                            Ver más ({filteredPlaces.length - resultadosVisibles} restantes)
                                        </button>
                                    )}
                                </>
                            ) : (
                                <p style={{ color: 'rgba(255,255,255,0.5)', padding: '1rem' }}>No se encontraron lugares.</p>
                            )}
                        </div>
                    )}
                    </div>
                </section>
            )}
        </div>
    );
}

export default MapSearchPanel;
