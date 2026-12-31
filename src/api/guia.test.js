import test from 'node:test';
import assert from 'node:assert/strict';
import { activarGuia, accionGuia, claveGuia, crearRegistro, siguientePaso, rutaPasoGuia } from './guia.js';

function entorno() {
    const datos = new Map();
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
        getItem: key => datos.get(key), setItem: (key, value) => datos.set(key, value),
    } });
    globalThis.window = new EventTarget();
    return datos;
}

test('el recorrido empieza en el mapa y omite misiones completadas', () => {
    const datos = entorno();
    assert.equal(siguientePaso('a'), 'mapa_filtro_categoria');
    assert.equal(rutaPasoGuia(siguientePaso('a')), '/');
    datos.set(claveGuia('a') + ':mapa_filtro_categoria', '1');
    assert.equal(siguientePaso('a'), 'perfil_ver');
    assert.equal(rutaPasoGuia(siguientePaso('a')), '/perfil');
    datos.set(claveGuia('a') + ':perfil_ver', '1');
    assert.equal(siguientePaso('a'), 'perfil_avatar');
    datos.set(claveGuia('a') + ':perfil_avatar', '1');
    assert.equal(siguientePaso('a'), 'fin');

    datos.set(claveGuia('b') + ':perfil_ver', '1');
    datos.set(claveGuia('b') + ':perfil_avatar', '1');
    assert.equal(siguientePaso('b'), 'mapa_filtro_categoria');
});

test('cuenta acciones sin guía, con otro paso activo y tras omitirla', () => {
    const datos = entorno();
    const eventos = [];
    window.addEventListener('meaple:accion', e => eventos.push(e.detail.evento));
    activarGuia();
    accionGuia('perfil_ver');
    assert.equal(datos.size, 0);
    datos.set('usuarioId', 'a');
    datos.set('token', 'sesion');
    accionGuia('perfil_ver');
    activarGuia();
    assert.equal(datos.get(claveGuia('a')), 'bienvenida');
    datos.set(claveGuia('a'), 'mapa_filtro_categoria');
    accionGuia('perfil_avatar');
    datos.set(claveGuia('a'), 'cerrada');
    activarGuia();
    accionGuia('mapa_filtro_categoria', 8);
    assert.equal(datos.get(claveGuia('a')), 'cerrada');
    datos.set('usuarioId', 'b');
    accionGuia('perfil_avatar', undefined, 'a');
    activarGuia();
    assert.equal(datos.get(claveGuia('b')), 'bienvenida');
    assert.deepEqual(eventos, ['perfil_ver', 'perfil_avatar', 'mapa_filtro_categoria']);
});

test('registra una vez, permite reintentar y conserva el orden de los saldos', async () => {
    const datos = entorno();
    datos.set('usuarioId', 'a');
    datos.set('token', 'sesion');
    const resultados = [];
    let peticiones = 0;
    const registrar = crearRegistro(async () => {
        if (++peticiones === 1) throw new Error('sin red');
        return { xp: peticiones === 2 ? 30 : 0, experienciaXp: 30, puntosTotales: 0 };
    }, (tipo, { codigo, xp }) => resultados.push([tipo, codigo, xp]));
    const perfil = { evento: 'perfil_ver', id: 'a' };
    await registrar(perfil);
    assert.equal(siguientePaso('a'), 'mapa_filtro_categoria');
    await Promise.all([registrar(perfil), registrar(perfil), registrar({ evento: 'mapa_filtro_categoria', categoriaId: 5, id: 'a' })]);
    assert.equal(peticiones, 3);
    assert.deepEqual(resultados.filter(([tipo]) => tipo === 'confirmada'), [
        ['confirmada', 'N1-01', 30], ['confirmada', 'N1-06', 0],
    ]);
    assert.equal(siguientePaso('a'), 'perfil_avatar');
    assert.equal(siguientePaso('b'), 'mapa_filtro_categoria');
});

test('ignora respuestas tardías de otra cuenta', async () => {
    const datos = entorno();
    datos.set('usuarioId', 'a');
    datos.set('token', 'sesion');
    const estados = [];
    const registrar = crearRegistro(async () => {
        datos.set('usuarioId', 'b');
        return { xp: 30, experienciaXp: 30, puntosTotales: 0 };
    }, tipo => estados.push(tipo));
    await registrar({ evento: 'perfil_ver', id: 'a' });
    assert.deepEqual(estados, ['guardando']);
});
