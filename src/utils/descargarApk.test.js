import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, webcrypto } from 'node:crypto';
import { descargarApkVerificada } from './descargarApk.js';

const archivo = Uint8Array.from([0x50, 0x4b, 0x03, 0x04, 1, 2, 3, 4]);
const info = {
    downloadUrl: '/downloads/Meaple-1.13.apk',
    sizeBytes: archivo.length,
    sha256: createHash('sha256').update(archivo).digest('hex'),
};
const respuesta = (bytes = archivo) => new Response(bytes, {
    headers: { 'content-type': 'application/vnd.android.package-archive' },
});

test('descarga por partes, informa el progreso y entrega solo el archivo verificado', async () => {
    const progreso = [];
    let verificando = false;
    const blob = await descargarApkVerificada(info, {
        cryptoImpl: webcrypto,
        fetchImpl: async (url, options) => {
            assert.equal(url, info.downloadUrl);
            assert.equal(options.redirect, 'error');
            return new Response(new ReadableStream({
                start(c) {
                    c.enqueue(archivo.slice(0, 4));
                    c.enqueue(archivo.slice(4));
                    c.close();
                },
            }));
        },
        onProgreso: n => progreso.push(n),
        onVerificar: () => { verificando = true; },
    });
    assert.deepEqual(progreso, [4, 8]);
    assert.equal(verificando, true);
    assert.deepEqual(new Uint8Array(await blob.arrayBuffer()), archivo);
});

test('rechaza HTML, descargas incompletas y sumas distintas', async () => {
    const opciones = { cryptoImpl: webcrypto };
    await assert.rejects(descargarApkVerificada(info, {
        ...opciones, fetchImpl: async () => new Response('<html></html>', { headers: { 'content-type': 'text/html' } }),
    }), /no entregó la APK/);
    await assert.rejects(descargarApkVerificada(info, {
        ...opciones, fetchImpl: async () => respuesta(archivo.slice(0, 4)),
    }), /incompleta/);
    await assert.rejects(descargarApkVerificada({ ...info, sha256: '0'.repeat(64) }, {
        ...opciones, fetchImpl: async () => respuesta(),
    }), /SHA-256/);
});

test('termina con un error recuperable cuando la conexión se queda esperando', async () => {
    await assert.rejects(descargarApkVerificada(info, {
        cryptoImpl: webcrypto,
        esperaInactivaMs: 20,
        esperaTotalMs: 1000,
        fetchImpl: (_url, { signal }) => new Promise((_resolve, reject) => {
            signal.addEventListener('abort', () => reject(new Error('abortado')), { once: true });
        }),
    }), /dejó de responder/);
});

test('rechaza destinos externos y la cancelación del usuario', async () => {
    await assert.rejects(descargarApkVerificada({ ...info, downloadUrl: 'https://otro.test/app.apk' }, {
        cryptoImpl: webcrypto,
    }), /configurada/);
    const controller = new AbortController();
    controller.abort();
    await assert.rejects(descargarApkVerificada(info, {
        cryptoImpl: webcrypto,
        signal: controller.signal,
        fetchImpl: async (_url, { signal }) => {
            assert.equal(signal.aborted, true);
            throw new Error('abortado');
        },
    }), /cancelada/);
});
