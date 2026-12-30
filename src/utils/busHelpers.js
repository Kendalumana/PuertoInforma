const DIA_ORDEN = ['DOMINGO', 'LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO'];
const DIA_NUM = Object.fromEntries(DIA_ORDEN.map((d, i) => [d, i]));
const WEEKDAY_EN_TO_NUM = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
};

const CR_FORMATTER = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Costa_Rica',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
});

const MIBUS_RESERVATION_URL =
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_MIBUS_URL) || 'https://mibus.cr/';

const EXTERNAL_RESERVATION_RULES = [
    {
        tipo: 'directo',
        paradas: ['puntarenas', 'san jose'],
        url: MIBUS_RESERVATION_URL,
    },
];

export function obtenerAhoraCostaRica(fecha = new Date()) {
    const parts = CR_FORMATTER.formatToParts(fecha);
    const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
    const hour = Number(map.hour === '24' ? 0 : map.hour);
    const minute = Number(map.minute || 0);
    return {
        diaNum: WEEKDAY_EN_TO_NUM[map.weekday] ?? fecha.getDay(),
        minutosDesdeMedianoche: hour * 60 + minute,
    };
}

export function normalizarRuta(nombre) {
    return (nombre || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
}

export function acortarNombreLugar(nombre) {
    if (!nombre || typeof nombre !== 'string') return '';
    let limpio = nombre
        .replace(/\s+/g, ' ')
        .replace(/\s*\/\s*[^-]+$/i, '')
        .replace(/^terminal\s+de\s+buses\s+(de\s+)?/i, '')
        .replace(/^terminal\s+buses\s+/i, '')
        .replace(/^terminal\s+(de\s+)?/i, '')
        .replace(/^estaci[oó]n\s+de\s+buses\s+(de\s+)?/i, '')
        .replace(/^estaci[oó]n\s+(de\s+)?/i, '')
        .replace(/^parada\s+de\s+buses\s+(de\s+)?/i, '')
        .replace(/^parada\s+(de\s+)?/i, '')
        .replace(/\s*\([^)]*\)\s*/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    if (/^san\s+jose\s*-\s*puntarenas$/i.test(normalizarRuta(limpio))) {
        return 'San José';
    }
    if (/^puntarenas\s*-\s*san\s+jose$/i.test(normalizarRuta(limpio))) {
        return 'Puntarenas';
    }
    return limpio || nombre.trim();
}

export function resumirRuta(nombre, tipoHorario, tipoServicioRuta) {
    const texto = (nombre || '').replace(/\s+/g, ' ').trim();
    const codigo = texto.match(/ruta\s*\d+/i)?.[0]
        .replace(/\s+/g, ' ')
        .replace(/^ruta/i, 'Ruta') || 'Ruta';
    const textoNormalizado = normalizarRuta(texto);
    const tipoNorm = normalizarRuta(tipoServicioRuta || tipoHorario);

    let servicio = tipoNorm === 'directo' ? 'Directo' : 'Con paradas';
    if (tipoNorm === 'por_la_costa' || textoNormalizado.includes('costa')) servicio = 'Por la costa';
    else if (tipoNorm === 'directo' || textoNormalizado.includes('directo')) servicio = 'Directo';
    else if (tipoNorm === 'con_paradas' || tipoNorm === 'indirecto' || textoNormalizado.includes('indirecto')) servicio = 'Con paradas';

    return { codigo, servicio };
}

export function obtenerEnlaceReservaExterno({ origen, destino, tipo }) {
    const paradasRuta = [normalizarRuta(origen), normalizarRuta(destino)];
    const regla = EXTERNAL_RESERVATION_RULES.find(({ tipo: tipoRegla, paradas }) =>
        normalizarRuta(tipo) === tipoRegla
        && paradas.every(parada => paradasRuta.some(nombre => nombre.includes(parada)))
    );

    return regla?.url || '';
}

export function normalizarDia(dia) {
    if (!dia) return '';
    return dia.toUpperCase().trim()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function correEnDia(horario, diaNum) {
    const inicio = DIA_NUM[normalizarDia(horario.diaInicio)] ?? 1;
    const fin = DIA_NUM[normalizarDia(horario.diaFin)] ?? 5;
    if (inicio <= fin) return diaNum >= inicio && diaNum <= fin;
    return diaNum >= inicio || diaNum <= fin;
}

export function horaEnMinutos(hora) {
    if (!hora) return -1;
    const [h, m] = hora.split(':').map(Number);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return -1;
    return h * 60 + m;
}

export function minutosHasta(horaSalida, ahoraCR = obtenerAhoraCostaRica()) {
    const salidaMin = horaEnMinutos(horaSalida);
    if (salidaMin < 0) return -1;
    const ahoraMin = typeof ahoraCR?.minutosDesdeMedianoche === 'number'
        ? ahoraCR.minutosDesdeMedianoche
        : obtenerAhoraCostaRica().minutosDesdeMedianoche;
    return salidaMin - ahoraMin;
}

export function formatHora(hora) {
    if (!hora) return '--:--';
    return hora.substring(0, 5);
}

export function formatearRestante(min) {
    if (min < 0) return null;
    if (min === 0) return 'Ahora';
    if (min < 60) return `En ${min} min`;
    const h = Math.floor(min / 60);
    const m = min % 60;
    return m > 0 ? `En ${h}h ${m}m` : `En ${h}h`;
}

export function parsearParadas(paradas, origen = 'Origen', destino = 'Destino') {
    let lista = [];
    if (Array.isArray(paradas)) {
        lista = paradas;
    } else if (typeof paradas === 'string' && paradas.trim()) {
        try {
            const parsed = JSON.parse(paradas);
            lista = Array.isArray(parsed) ? parsed : [paradas];
        } catch {
            lista = [paradas];
        }
    }

    const limpias = lista
        .map(p => (typeof p === 'string' ? p.trim() : ''))
        .filter(Boolean);

    const resultado = limpias.length >= 2
        ? limpias
        : [origen || 'Origen', destino || 'Destino'];

    return {
        lista: resultado,
        tieneParadasIntermedias: limpias.length > 2,
    };
}

export function registrarDestinoReciente(actuales, nuevo, max = 2) {
    if (!nuevo || !nuevo.titulo) return Array.isArray(actuales) ? actuales.slice(0, max) : [];
    const lista = Array.isArray(actuales) ? actuales : [];
    const claveNueva = `${nuevo.tipo || 'destino'}:${normalizarRuta(nuevo.titulo)}`;
    const filtrados = lista.filter(
        item => item && `${item.tipo || 'destino'}:${normalizarRuta(item.titulo)}` !== claveNueva
    );
    return [nuevo, ...filtrados].slice(0, max);
}
