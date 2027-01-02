import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { leerApkPublica } from './vite-apk-download.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const info = JSON.parse(readFileSync(new URL('../src/data/apkRelease.json', import.meta.url), 'utf8'));

test('la APK publicada coincide con los metadatos y tiene formato ZIP', () => {
    const apk = leerApkPublica(root, info);
    assert.equal(apk.length, info.sizeBytes);
    assert.equal(apk.subarray(0, 4).toString('hex'), '504b0304');
});

test('rechaza metadatos alterados y rutas fuera de downloads', () => {
    assert.throws(() => leerApkPublica(root, { ...info, sha256: '0'.repeat(64) }));
    assert.throws(() => leerApkPublica(root, { ...info, sizeBytes: info.sizeBytes + 1 }));
    assert.throws(() => leerApkPublica(root, { ...info, fileName: '../secreto.apk' }));
    assert.throws(() => leerApkPublica(root, { ...info, downloadUrl: '//otro.test/app.apk' }));
});
