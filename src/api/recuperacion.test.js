import test from 'node:test';
import assert from 'node:assert/strict';
import axios from 'axios';
import { instalarRecuperacion } from './recuperacion.js';

function clienteDePrueba(status) {
    const llamadas = [];
    const cliente = axios.create({
        timeout: 60000,
        adapter: async config => {
            llamadas.push(config.timeout);
            if (llamadas.length === 1) {
                throw new axios.AxiosError('fallo', status ? 'ERR_BAD_RESPONSE' : 'ERR_NETWORK',
                    config, null, status ? { status } : undefined);
            }
            return { data: [], status: 200, config };
        }
    });
    instalarRecuperacion(cliente);
    return { cliente, llamadas };
}

for (const status of [503, undefined]) {
    test('recupera GET tras ' + (status || 'corte de red'), async () => {
        const { cliente, llamadas } = clienteDePrueba(status);
        assert.equal((await cliente.get('/lugar')).status, 200);
        assert.deepEqual(llamadas, [10000, 10000]);
    });
}

test('no repite ubicacion ni errores de autenticacion', async () => {
    const gps = clienteDePrueba(503);
    await assert.rejects(gps.cliente.put('/ubicacion', {}, { timeout: 8000 }));
    assert.deepEqual(gps.llamadas, [8000]);
    const perfil = clienteDePrueba(401);
    await assert.rejects(perfil.cliente.get('/perfil'));
    assert.deepEqual(perfil.llamadas, [10000]);
});
