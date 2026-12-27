import test from 'node:test';
import { Buffer } from 'node:buffer';
import assert from 'node:assert/strict';
import { iniciarSesionCorreo, guardarSesionCorreo, limpiarSesion, renovarSesion } from './sesionCorreo.js';

test('al ingresar cambia la identidad anterior por el sub de Supabase', () => {
    const datos = { usuarioId: 'anterior' };
    const storage = { setItem: (k, v) => { datos[k] = v; } };
    const payload = Buffer.from(JSON.stringify({ sub: 'actual', user_metadata: { nombre: 'José' } })).toString('base64url');
    const token = `test.${payload}.test`;
    guardarSesionCorreo(token, 'actual@example.invalid', storage);
    assert.deepEqual(datos, { usuarioId: 'actual', email: 'actual@example.invalid', token });
});

test('sin identidad no escribe una sesión parcial', () => {
    let escrituras = 0;
    assert.throws(() => guardarSesionCorreo('test.e30.test', '', { setItem: () => escrituras++ }));
    assert.equal(escrituras, 0);
});

function entorno() {
    const anterior = 'test.' + Buffer.from(JSON.stringify({ sub: 'a', exp: 1 })).toString('base64url') + '.test';
    const nuevo = 'test.' + Buffer.from(JSON.stringify({ sub: 'a', exp: 4102444800 })).toString('base64url') + '.test';
    const datos = new Map(Object.entries({ token: anterior, email: 'a@example.invalid', usuarioId: 'a', nombreUsuario: 'A', favoritos: '[]' }));
    const storage = { getItem: k => datos.get(k), setItem: (k,v) => datos.set(k,v), removeItem: k => datos.delete(k) };
    const auth = {
        getSession: async () => ({ data: { session: { access_token: anterior, user: { id: 'a' } } } }),
        refreshSession: async () => ({ data: { session: { access_token: nuevo } } }),
    };
    return { storage, datos, auth, anterior, nuevo };
}

test('renueva la misma sesión sin cambiar de cuenta', async () => {
    const { storage, auth, anterior, nuevo } = entorno();
    assert.equal(await renovarSesion(auth, anterior, storage), nuevo);
    assert.equal(storage.getItem('token'), nuevo);
});

test('otra cuenta de Supabase no sustituye la sesión', async () => {
    const { storage, auth, anterior } = entorno();
    auth.getSession = async () => ({ data: { session: { user: { id: 'b' } } } });
    assert.equal(await renovarSesion(auth, anterior, storage), null);
    assert.equal(storage.getItem('token'), anterior);
});

test('cerrar durante la renovación elimina la identidad y conserva favoritos', async () => {
    const { storage, datos, auth, anterior, nuevo } = entorno();
    auth.refreshSession = async () => {
        limpiarSesion(storage);
        return { data: { session: { access_token: nuevo } } };
    };
    assert.equal(await renovarSesion(auth, anterior, storage), null);
    assert.deepEqual([...datos.keys()], ['favoritos']);
});

test('entrega la renovación al cliente sin duplicarla en el almacenamiento de Meaple', async () => {
    const { storage, datos, auth, anterior, nuevo } = entorno();
    auth.setSession = async pair => {
        assert.deepEqual(pair, { access_token: anterior, refresh_token: 'test-renovacion' });
        return { data: { session: { access_token: nuevo, user: { id: 'a' } } } };
    };
    await iniciarSesionCorreo(auth, anterior, 'a@example.invalid', 'test-renovacion', storage);
    assert.equal(storage.getItem('token'), nuevo);
    assert.equal([...datos.values()].includes('test-renovacion'), false);
});

test('no guarda una respuesta de otra cuenta durante el ingreso', async () => {
    const { storage, auth, anterior, nuevo } = entorno();
    auth.setSession = async () => ({ data: { session: { access_token: nuevo, user: { id: 'b' } } } });
    await assert.rejects(iniciarSesionCorreo(auth, nuevo, 'a@example.invalid', 'test', storage));
    assert.equal(storage.getItem('token'), anterior);
});
