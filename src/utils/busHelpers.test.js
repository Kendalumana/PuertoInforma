import test from 'node:test';
import assert from 'node:assert/strict';
import {
    obtenerAhoraCostaRica,
    correEnDia,
    minutosHasta,
    parsearParadas,
    resumirRuta,
    formatHora,
    formatearRestante,
    registrarDestinoReciente,
    acortarNombreLugar,
} from './busHelpers.js';

test('obtenerAhoraCostaRica convierte UTC a hora oficial de Costa Rica (UTC-6)', () => {
    // 2026-12-28 23:30 UTC -> 17:30 en Costa Rica (lunes = 1)
    const fecha = new Date('2026-12-28T23:30:00Z');
    const ahora = obtenerAhoraCostaRica(fecha);
    assert.equal(ahora.diaNum, 1);
    assert.equal(ahora.minutosDesdeMedianoche, 17 * 60 + 30);

    // 2026-12-29 02:15 UTC -> sigue siendo lunes 28 a las 20:15 en Costa Rica
    const nocheCR = obtenerAhoraCostaRica(new Date('2026-12-29T02:15:00Z'));
    assert.equal(nocheCR.diaNum, 1);
    assert.equal(nocheCR.minutosDesdeMedianoche, 20 * 60 + 15);
});

test('correEnDia valida rangos de lunes a viernes, sábado, domingo y cruce de semana', () => {
    const habil = { diaInicio: 'LUNES', diaFin: 'VIERNES' };
    assert.equal(correEnDia(habil, 1), true);
    assert.equal(correEnDia(habil, 5), true);
    assert.equal(correEnDia(habil, 6), false);
    assert.equal(correEnDia(habil, 0), false);

    const finde = { diaInicio: 'SABADO', diaFin: 'DOMINGO' };
    assert.equal(correEnDia(finde, 6), true);
    assert.equal(correEnDia(finde, 0), true);
    assert.equal(correEnDia(finde, 3), false);
});

test('minutosHasta calcula diferencia respecto al reloj de Costa Rica', () => {
    const ahora = { diaNum: 1, minutosDesdeMedianoche: 14 * 60 };
    assert.equal(minutosHasta('14:30:00', ahora), 30);
    assert.equal(minutosHasta('13:45:00', ahora), -15);
    assert.equal(formatHora('06:15:00'), '06:15');
    assert.equal(formatearRestante(75), 'En 1h 15m');
});

test('parsearParadas distingue recorrido exacto de solo origen y destino', () => {
    const soloExtremos = parsearParadas('["Puntarenas","San José"]', 'Puntarenas', 'San José');
    assert.deepEqual(soloExtremos.lista, ['Puntarenas', 'San José']);
    assert.equal(soloExtremos.tieneParadasIntermedias, false);

    const conIntermedias = parsearParadas('["Puntarenas","Barranca","Esparza","San José"]');
    assert.equal(conIntermedias.lista.length, 4);
    assert.equal(conIntermedias.tieneParadasIntermedias, true);

    const vacio = parsearParadas(null, 'Terminal Puntarenas', 'San José');
    assert.deepEqual(vacio.lista, ['Terminal Puntarenas', 'San José']);
    assert.equal(vacio.tieneParadasIntermedias, false);
});

test('resumirRuta distingue directo, con paradas y por la costa', () => {
    assert.deepEqual(resumirRuta('Ruta 27 (Directo San José-Puntarenas)', 'DIRECTO'), {
        codigo: 'Ruta 27',
        servicio: 'Directo',
    });
    assert.deepEqual(resumirRuta('Ruta 23', 'REGULAR', 'POR_LA_COSTA'), {
        codigo: 'Ruta 23',
        servicio: 'Por la costa',
    });
});

test('registrarDestinoReciente conserva solo los últimos 2 destinos sin duplicar', () => {
    let lista = [];
    lista = registrarDestinoReciente(lista, { tipo: 'destino', titulo: 'San José', subtitulo: 'Desde Puntarenas' });
    lista = registrarDestinoReciente(lista, { tipo: 'parada', titulo: 'Barranca', subtitulo: 'Parada en ruta' });
    lista = registrarDestinoReciente(lista, { tipo: 'destino', titulo: 'Esparza', subtitulo: 'Desde Puntarenas' });
    assert.equal(lista.length, 2);
    assert.equal(lista[0].titulo, 'Esparza');
    assert.equal(lista[1].titulo, 'Barranca');

    lista = registrarDestinoReciente(lista, { tipo: 'parada', titulo: 'Barranca', subtitulo: 'Parada en ruta' });
    assert.equal(lista.length, 2);
    assert.equal(lista[0].titulo, 'Barranca');
    assert.equal(lista[1].titulo, 'Esparza');
});

test('acortarNombreLugar reduce prefijos largos y nombres compuestos', () => {
    assert.equal(acortarNombreLugar('Terminal de buses de Puntarenas'), 'Puntarenas');
    assert.equal(acortarNombreLugar('Terminal Buses San Jose - Puntarenas /San Ramon'), 'San José');
    assert.equal(acortarNombreLugar('Terminal de Esparza (Centro)'), 'Esparza');
    assert.equal(acortarNombreLugar('Barranca'), 'Barranca');
});
