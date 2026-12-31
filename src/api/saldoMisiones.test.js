import test from 'node:test';
import assert from 'node:assert/strict';
import { encolarActividad, publicarResultadoMision, reconciliarPerfil, duracionAvisoMision } from './saldoMisiones.js';
import { crearRegistro } from './guia.js';

test('confirma el saldo de un evento reintentado aunque no vuelva a entregar premios', () => {
    const estados = [];
    publicarResultadoMision('a', { experienciaXp: 100, puntosTotales: 80 }, [],
        (tipo, detalle) => estados.push([tipo, detalle]));
    assert.deepEqual(estados, [['avance', { id: 'a', experienciaXp: 100, puntosTotales: 80 }]]);
});

test('la confirmación de varias misiones entrega objetivos consecutivos de XP', () => {
    const premios = [];
    publicarResultadoMision('a', { experienciaXp: 100, puntosTotales: 80 }, [
        { codigo: 'N1-01', xp: 20 }, { codigo: 'D-01', xp: 30 },
    ], (tipo, detalle) => { if (tipo === 'premio') premios.push(detalle); });
    assert.deepEqual(premios.map(p => [p.codigo, p.experienciaXp, p.xpDestino]), [
        ['N1-01', 100, 70], ['D-01', 100, 100],
    ]);
});

test('el aviso de error queda disponible hasta cerrar o cambiar de cuenta', () => {
    assert.equal(duracionAvisoMision({ id: 'a', fallo: true }, 'a'), null);
    assert.equal(duracionAvisoMision({ id: 'a', fallo: false }, 'a'), 6500);
    assert.equal(duracionAvisoMision({ id: 'a', fallo: true }, 'b'), 0);
    assert.equal(duracionAvisoMision({ id: 'a', fallo: true }, null), 0);
});

test('la inducción y las misiones normales comparten el orden de confirmación', async () => {
    const datos = new Map([['usuarioId', 'a'], ['token', 't']]);
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
        getItem: clave => datos.get(clave), setItem: (clave, valor) => datos.set(clave, valor),
    } });
    const orden = [];
    let liberar;
    const actividad = encolarActividad(async () => {
        orden.push('evento');
        await new Promise(resolve => { liberar = resolve; });
        orden.push('evento-confirmado');
    });
    const registrar = crearRegistro(async () => {
        orden.push('induccion');
        return { xp: 30, experienciaXp: 130, puntosTotales: 110 };
    }, () => {});
    const induccion = registrar({ evento: 'perfil_ver', id: 'a' });
    await Promise.resolve();
    assert.deepEqual(orden, ['evento']);
    liberar();
    await Promise.all([actividad, induccion]);
    assert.deepEqual(orden, ['evento', 'evento-confirmado', 'induccion']);
});

test('un GET en curso no pisa el saldo confirmado de la misma cuenta', () => {
    const anterior = { id: 'a', experienciaXp: 100, puntosTotales: 50 };
    const nuevo = { id: 'a', experienciaXp: 140, puntosTotales: 60 };
    const perfil = { experienciaXp: 100, puntosTotales: 50, nombreUsuario: 'Meaple' };
    assert.deepEqual(reconciliarPerfil(perfil, 'a', anterior, nuevo), {
        experienciaXp: 140, puntosTotales: 60, nombreUsuario: 'Meaple',
    });
    // Una lectura posterior puede reflejar un canje legítimo de puntos.
    const lecturaPosterior = { ...perfil, experienciaXp: 140, puntosTotales: 10 };
    assert.deepEqual(reconciliarPerfil(lecturaPosterior, 'a', nuevo, nuevo), lecturaPosterior);
    assert.deepEqual(reconciliarPerfil(perfil, 'b', anterior, nuevo), perfil);
});
