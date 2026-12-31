// Inducción y actividad normal modifican el mismo saldo: confirmar en una sola cola.
let cola = Promise.resolve();

export function encolarActividad(accion) {
    const siguiente = cola.then(accion);
    cola = siguiente.catch(() => {});
    return siguiente;
}

export function publicarResultadoMision(id, data, premios, avisar) {
    const { experienciaXp, puntosTotales } = data;
    if (![experienciaXp, puntosTotales].every(Number.isFinite)) throw new Error('Saldo inválido');
    const saldo = { id, experienciaXp, puntosTotales };
    avisar('avance', saldo);
    let xpDestino = experienciaXp - premios.reduce((total, premio) => total + premio.xp, 0);
    for (const premio of premios) {
        xpDestino += premio.xp;
        avisar('premio', { ...premio, ...saldo, xpDestino });
    }
}

export function duracionAvisoMision(aviso, id) {
    return aviso.id !== id ? 0 : aviso.fallo ? null : 6500;
}

// Una lectura que comenzó antes del aviso puede devolver un saldo anterior.
// No aplicar máximos a puntos: podrían gastarse y una lectura posterior debe reflejarlo.
export function reconciliarPerfil(perfil, id, anterior, reciente) {
    if (reciente === anterior || reciente?.id !== id || perfil.experienciaXp > reciente.experienciaXp) return perfil;
    const { experienciaXp, puntosTotales } = reciente;
    return { ...perfil, experienciaXp, puntosTotales };
}
