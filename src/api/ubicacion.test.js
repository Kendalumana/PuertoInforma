import test from 'node:test';
import assert from 'node:assert/strict';
import { iniciarUbicacionAutomatica } from './ubicacion.js';

test('una primera visita no solicita ubicación automáticamente', () => {
    assert.equal(iniciarUbicacionAutomatica('prompt', null), false);
    assert.equal(iniciarUbicacionAutomatica(undefined, null), false);
    assert.equal(iniciarUbicacionAutomatica('denied', null), false);
});

test('conserva la ubicación previamente autorizada sin insistir ante un rechazo', () => {
    assert.equal(iniciarUbicacionAutomatica('granted', null), true);
    assert.equal(iniciarUbicacionAutomatica('prompt', 'accepted'), true);
    assert.equal(iniciarUbicacionAutomatica(undefined, 'accepted'), true);
    assert.equal(iniciarUbicacionAutomatica('prompt', 'denied'), false);
    assert.equal(iniciarUbicacionAutomatica('denied', 'accepted'), false);
});
