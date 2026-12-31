import test from 'node:test';
import assert from 'node:assert/strict';
import { misionesLugar } from './misionesLugar.js';

const catalogo = ['lugar_ver_detalle','checkin','favorito_agregar','bus_consultar','qr_escanear','lugar_ver_detalle']
    .map((evento, i) => ({ id:i+1, evento, xpRecompensa: 15+i, codigo:i===4?'N1-09':'', nivelRequerido:i===5?2:1 }));

test('El QR específico solo se ofrece en la Capitanía y usa XP de catálogo', () => {
    const resultado = misionesLugar({id:3}, catalogo, [], 1, false, false);
    assert.deepEqual(resultado.map(m => m.id), [5,1,3,2]);
    assert.equal(resultado[0].xpRecompensa,19);
    assert.deepEqual(misionesLugar({id:1},catalogo,[],1,true,true).map(m => m.id), [1]);
});
test('Omite completadas y lugares ya contados sin ocultar otro lugar disponible', () => {
    const avances = [{mision:{id:1},lugaresContados:[4]}, {mision:{id:6},completada:true}];
    assert.equal(misionesLugar({id:4}, catalogo, avances, 2, true, true).length,0);
    assert.equal(misionesLugar({id:2}, catalogo, avances, 2, true, true)[0].id,1);
});
