import { test } from 'node:test';
import assert from 'node:assert/strict';
import { esRutaApkLocal, esSha256Valido, esUrlDescargaSegura, formatearTamanoApk, obtenerInfoApk } from './apkRelease.js';

const SHA_VALIDO = 'a'.repeat(64);

test('acepta la ruta local de la APK sin permitir destinos externos o rutas arbitrarias', () => {
    assert.equal(esRutaApkLocal('/downloads/Meaple-1.13.apk'), true);
    for (const url of ['//otro.test/Meaple-1.13.apk', '/downloads/../Meaple-1.13.apk', '/index.html', '/downloads/Meaple-1.13.apk?x=1']) {
        assert.equal(esRutaApkLocal(url), false);
    }
    assert.equal(obtenerInfoApk({}, { version: '1.13', downloadUrl: '/downloads/Meaple-1.13.apk', sha256: SHA_VALIDO }).descargaDirectaDisponible, true);
});

test('acepta únicamente URLs HTTPS válidas para descarga de APK', () => {
    assert.equal(esUrlDescargaSegura('https://github.com/Kendalumana/PuertoInforma/releases/download/v1.13/Meaple-1.13.apk'), true);
    assert.equal(esUrlDescargaSegura('http://example.com/Meaple.apk'), false);
    assert.equal(esUrlDescargaSegura('javascript:alert(1)'), false);
    assert.equal(esUrlDescargaSegura('https://usuario:clave@example.com/app.apk'), false);
    assert.equal(esUrlDescargaSegura(''), false);
});

test('valida formato de suma SHA-256 de 64 hexadecimales', () => {
    assert.equal(esSha256Valido(SHA_VALIDO), true);
    assert.equal(esSha256Valido(SHA_VALIDO.toUpperCase()), true);
    assert.equal(esSha256Valido('1234'), false);
    assert.equal(esSha256Valido('z'.repeat(64)), false);
});

test('formatea tamaño del APK en megabytes', () => {
    assert.equal(formatearTamanoApk(1635633), '1.64 MB');
    assert.equal(formatearTamanoApk(5242880), '5.24 MB');
    assert.equal(formatearTamanoApk(0), null);
    assert.equal(formatearTamanoApk(null), null);
});

test('habilita descarga directa solo con versión, HTTPS y SHA-256 válido', () => {
    const base = {
        version: '1.13',
        versionCode: 14,
        packageId: 'com.meaple.app',
        fileName: 'Meaple-1.13.apk',
        downloadUrl: 'https://github.com/Kendalumana/PuertoInforma/releases/download/v1.13/Meaple-1.13.apk',
        releasesUrl: 'https://github.com/Kendalumana/PuertoInforma/releases',
        sha256: SHA_VALIDO,
        sizeBytes: 4194304,
    };

    const lista = obtenerInfoApk({}, base);
    assert.equal(lista.descargaDirectaDisponible, true);
    assert.equal(lista.sizeLabel, '4.19 MB');

    const sinHash = obtenerInfoApk({}, { ...base, sha256: '' });
    assert.equal(sinHash.descargaDirectaDisponible, false);

    const conHttp = obtenerInfoApk({ VITE_APK_URL: 'http://inseguro.test/app.apk' }, base);
    assert.equal(conHttp.descargaDirectaDisponible, false);

    const conOverride = obtenerInfoApk({
        VITE_APK_VERSION: '1.14',
        VITE_APK_URL: 'https://cdn.meaple.app/Meaple-1.14.apk',
        VITE_APK_SHA256: 'b'.repeat(64),
    }, base);
    assert.equal(conOverride.version, '1.14');
    assert.equal(conOverride.sha256, 'b'.repeat(64));
    assert.equal(conOverride.descargaDirectaDisponible, true);
});
