import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enviarFormulario } from './enviarFormulario.js';

test('espera al servidor antes de enviar una sola vez', async () => {
  const events = [];
  let ready;
  const client = {
    options: (_, config) => { assert.equal(config.timeout, 120000); return new Promise(resolve => { ready = resolve; }); },
    post: async () => { events.push('post'); return { data: 'ok' }; },
  };
  const pending = enviarFormulario(client, '/usuario/registro', {}, message => events.push(message));
  assert.equal(events.includes('post'), false);
  ready();
  assert.deepEqual(await pending, { data: 'ok' });
  assert.equal(events.filter(event => event === 'post').length, 1);
});

test('no envía datos si el servidor no despierta', async () => {
  let sent = false;
  const client = { options: async () => { throw new Error('timeout'); }, post: async () => { sent = true; } };
  await assert.rejects(enviarFormulario(client, '/usuario/login', {}, () => {}), /servidor/);
  assert.equal(sent, false);
});

for (const path of ['/usuario/registro', '/usuario/login']) {
  test(`API privada: ${path} envía un único POST sin OPTIONS`, async () => {
    const body = { email: 'demo@example.com' };
    const calls = [];
    const client = {
      defaults: { baseURL: '/api/v1' },
      post: async (...args) => { calls.push(args); return { data: 'ok' }; },
    };
    assert.deepEqual(await enviarFormulario(client, path, body, () => {}), { data: 'ok' });
    assert.deepEqual(calls, [[path, body, { timeout: 60000 }]]);
  });
}

test('un registro sin respuesta no se reintenta ni se asegura que falló', async () => {
  let calls = 0;
  const client = {
    defaults: { baseURL: '/api/v1' },
    post: async () => { calls++; throw new Error('Network Error'); },
  };
  await assert.rejects(enviarFormulario(client, '/usuario/registro', {}, () => {}), /iniciar sesión/);
  assert.equal(calls, 1);
});

test('se conserva el rechazo de credenciales de la API', async () => {
  const error = { response: { status: 401 } };
  const client = { defaults: { baseURL: '/api/v1' }, post: async () => { throw error; } };
  await assert.rejects(enviarFormulario(client, '/usuario/login', {}, () => {}), e => e === error);
});

test('un OPTIONS rechazado muestra el estado HTTP', async () => {
  const client = { options: async () => { throw { response: { status: 403 } }; } };
  await assert.rejects(enviarFormulario(client, '/usuario/login', {}, () => {}), /HTTP 403/);
});
