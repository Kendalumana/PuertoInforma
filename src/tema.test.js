import test from 'node:test';
import assert from 'node:assert/strict';
import { aplicarTema, leerTema } from './tema.js';

test('el tema se recupera al abrir Meaple y un valor inválido mantiene el modo oscuro', () => {
    const datos = new Map();
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
        getItem: key => datos.get(key),
    } });
    globalThis.document = { documentElement: { dataset: {} }, querySelector: () => null };
    assert.equal(leerTema(), 'oscuro');
    for (const valor of ['claro', 'oscuro', 'claro', 'desconocido']) {
        datos.set('meaple:tema', valor);
        aplicarTema(leerTema());
        assert.equal(document.documentElement.dataset.tema, valor === 'claro' ? 'claro' : 'oscuro');
    }
});
