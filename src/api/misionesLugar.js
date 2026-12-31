export function misionesLugar(lugar, catalogo, avances, nivel, favorito, visitado) {
    const hechas = new Map(avances.map(a => [a.mision?.id, a]));
    const eventos = ['lugar_ver_detalle', 'favorito_agregar', 'checkin', 'lugar_resena', 'lugar_compartir'];
    return catalogo.filter(m => {
        if (!m.activa && m.activa !== undefined) return false;
        const avance = hechas.get(m.id);
        if (m.bloqueada || m.completada || avance?.completada || (m.nivelRequerido ?? 1) > nivel) return false;
        if (!(Number(m.xp ?? m.xpRecompensa) > 0)) return false;
        if (m.lugarId != null) return String(m.lugarId) === String(lugar.id);
        if (m.codigo === 'N1-09') return Number(lugar.id) === 3;
        if (m.evento === 'favorito_agregar' && favorito) return false;
        if (m.evento === 'checkin' && visitado) return false;
        return eventos.includes(m.evento) && !avance?.lugaresContados?.includes(lugar.id);
    }).sort((a,b) => Number(b.codigo === 'N1-09') - Number(a.codigo === 'N1-09')
        || eventos.indexOf(a.evento) - eventos.indexOf(b.evento));
}
