const antiguas = new Map([
    [1, 'checkin'], [2, 'lugar_ver_detalle'], [3, 'lugar_resena'],
    [4, 'perfil_completar'], [5, 'lugar_compartir'],
]);

export const destinos = {
    perfil_completar: ['/perfil', 'Completar mi perfil', '.avatar-display', 'Cambiá tu foto y usá el lápiz junto al nombre para editarlo.'],
    lugar_resena: ['/', 'Elegir lugar para reseñar', '.immersive-search-btn', 'Abrí la ficha de un lugar y tocá Escribir reseña para publicar en Comunidad.'],
    lugar_compartir: ['/', 'Elegir lugar para compartir', '.immersive-search-btn', 'Abrí la ficha de un lugar y tocá Compartir lugar.'],
    perfil_ver: ['/perfil', 'Ver mi progreso', '.xp-container', 'Revisá tu nivel y la barra de experiencia.'],
    perfil_avatar: ['/perfil', 'Elegir mi avatar', '.avatar-selector', 'Elegí un avatar o subí una imagen.'],
    lugar_ver_detalle: ['/', 'Explorar lugares', '.immersive-search-btn', 'Tocá Explorar y abrí la ficha de un lugar.'],
    favorito_agregar: ['/', 'Buscar lugares para guardar', '.immersive-search-btn', 'Tocá Explorar y después el corazón de un lugar.'],
    lugar_buscar: ['/', 'Buscar en el mapa', '.immersive-search-input', 'Escribí un nombre y tocá Explorar.'],
    mapa_filtro_categoria: ['/', 'Ver categorías del mapa', '.immersive-chip:nth-child(2)', 'Elegí una categoría para filtrar el mapa.'],
    favoritos_filtrar: ['/', 'Ver filtro de favoritos', '.immersive-chip:last-of-type', 'Activá Favoritos para ver tus lugares guardados.'],
    mapa_recentrar: ['/', 'Ubicarme en el mapa', '.immersive-recenter-btn', 'Tocá la mira para centrar el mapa en tu posición.'],
    checkin: ['/', 'Buscar lugar de visita', '.immersive-search-btn', 'Abrí la ficha de un lugar cercano y tocá Registrar visita con GPS.'],
    bus_consultar: ['/buses', 'Consultar buses', '.uber-search-pill', 'Elegí un destino para consultar las salidas.'],
    bus_ver_mapa: ['/buses', 'Buscar un recorrido', '.uber-search-pill', 'Elegí un destino y abrí el mapa de la ruta.'],
    ferry_ver_horarios: ['/ferry', 'Ver horarios de ferry', '.ferry-selector-section', 'Elegí la ruta y el día de viaje.'],
    noticia_abrir: ['/noticias', 'Leer noticias', '.noticias-body', 'Revisá los artículos del puerto.'],
    noticias_buscar: ['/noticias', 'Buscar noticias', '.noticias-search-input', 'Escribí un tema en el buscador de noticias.'],
    noticias_filtro_categoria: ['/noticias', 'Filtrar noticias', '.noticias-cats', 'Elegí una categoría para ver sus noticias.'],
    foto_subir: ['/comunidad?publicar=1', 'Preparar una foto en Comunidad', '.com-modal-form', 'Adjuntá una foto. Solo se comparte si tocás Publicar.'],
    qr_escanear: ['/', 'Abrir lector QR', null, 'Capturá el código del lugar para registrar tu visita.'],
};

export function destinoMision(mision) {
    const evento = mision.evento ?? (!mision.codigo && antiguas.get(Number(mision.id)));
    const destino = Object.hasOwn(destinos, evento) && destinos[evento];
    if (!destino) return null;
    const [ruta, boton, selector, ayuda] = destino;
    return { ruta, boton, selector, ayuda, evento };
}
