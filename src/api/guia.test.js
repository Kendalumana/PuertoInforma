import test from 'node:test';
import assert from 'node:assert/strict';
import { activarGuia, accionGuia, claveGuia } from './guia.js';

test('la guía se inicia una vez por cuenta y solo registra la acción solicitada', () => {
    const datos = new Map();
    const eventos = [];
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
        getItem: key => datos.get(key), setItem: (key, value) => datos.set(key, value),
    } });
    globalThis.window = new EventTarget();
    window.addEventListener('meaple:accion', e => eventos.push(e.detail));
    activarGuia();
    assert.equal(datos.size, 0);
    datos.set('usuarioId', 'a');
    activarGuia();
    assert.equal(datos.get(claveGuia('a')), 'bienvenida');
    datos.set(claveGuia('a'), 'mapa_filtro_categoria');
    activarGuia();
    accionGuia('perfil_ver');
    accionGuia('mapa_filtro_categoria', 7);
    datos.set(claveGuia('a'), 'cerrada');
    activarGuia();
    accionGuia('mapa_filtro_categoria', 8);
    assert.equal(datos.get(claveGuia('a')), 'cerrada');
    datos.set('usuarioId', 'b');
    activarGuia();
    assert.equal(datos.get(claveGuia('b')), 'bienvenida');
    assert.deepEqual(eventos, [{ id: 'a', evento: 'mapa_filtro_categoria', categoriaId: 7 }]);
});
