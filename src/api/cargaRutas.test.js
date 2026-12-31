import test from 'node:test';
import assert from 'node:assert/strict';
import { cargaCompartida, permitePrecarga, obtenerCarga } from './cargaRutas.js';

test('La precarga y la navegación comparten una única descarga', async () => {
    let llamadas = 0;
    const cargar = cargaCompartida(async () => { llamadas++; return { default: 'pantalla' }; });
    const a = cargar(), b = cargar();
    assert.equal(a, b);
    assert.deepEqual(await a, { default: 'pantalla' });
    assert.equal(await cargar(), await a);
    assert.equal(llamadas, 1);
});

test('Una precarga fallida permite reintentar al navegar', async () => {
    let llamadas = 0;
    const cargar = cargaCompartida(async () => {
        if (++llamadas === 1) throw Error('red');
        return 'ok';
    });
    await assert.rejects(cargar());
    assert.equal(await cargar(), 'ok');
});

test('Se respeta el ahorro de datos y la conexión lenta', () => {
    assert.equal(permitePrecarga({ saveData: true }), false);
    assert.equal(permitePrecarga({ effectiveType: '2g' }), false);
    assert.equal(permitePrecarga({ effectiveType: '4g' }), true);
    assert.equal(permitePrecarga(undefined), true);
});

test('La vista de una publicación comparte su módulo con Comunidad', () => {
    assert.equal(obtenerCarga('/comunidad/42'), obtenerCarga('/comunidad'));
    assert.equal(obtenerCarga('/login'), undefined);
});
