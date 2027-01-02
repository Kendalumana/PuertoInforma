import apkReleaseData from '../data/apkRelease.json' with { type: 'json' };

const RE_SHA256 = /^[a-f0-9]{64}$/i;
const RE_APK_LOCAL = /^\/downloads\/Meaple-\d+(?:\.\d+)*(?:-[a-zA-Z0-9]+(?:[.-][a-zA-Z0-9]+)*)?\.apk$/;

export function esRutaApkLocal(url) {
    return typeof url === 'string' && RE_APK_LOCAL.test(url);
}

/** Verifica que una URL de descarga externa use HTTPS estricto. */
export function esUrlDescargaSegura(url) {
    if (typeof url !== 'string' || !url.trim()) return false;
    try {
        const parsed = new URL(url.trim());
        return parsed.protocol === 'https:' && !parsed.username && !parsed.password;
    } catch {
        return false;
    }
}

/** Verifica que una suma SHA-256 tenga exactamente 64 caracteres hexadecimales. */
export function esSha256Valido(sha256) {
    return typeof sha256 === 'string' && RE_SHA256.test(sha256.trim());
}

/** Formatea el tamaño del archivo APK en megabytes legibles. */
export function formatearTamanoApk(bytes) {
    if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) {
        return null;
    }
    return `${(bytes / 1_000_000).toFixed(2)} MB`;
}

/** Combina los metadatos compilados de la APK con posibles variables de entorno Vite. */
export function obtenerInfoApk(env = import.meta.env, base = apkReleaseData) {
    const version = (env?.VITE_APK_VERSION || base?.version || '').trim();
    const downloadUrl = (env?.VITE_APK_URL || base?.downloadUrl || '').trim();
    const releasesUrl = (env?.VITE_APK_RELEASES_URL || base?.releasesUrl || '').trim();
    const fallbackUrl = (base?.fallbackUrl || '').trim();
    const sha256 = (env?.VITE_APK_SHA256 || base?.sha256 || '').trim().toLowerCase();
    const versionCode = Number(base?.versionCode) || null;
    const packageId = base?.packageId || 'com.meaple.app';
    const fileName = base?.fileName || (version ? `Meaple-${version}.apk` : 'Meaple.apk');
    const sizeLabel = formatearTamanoApk(base?.sizeBytes);
    const builtAt = base?.builtAt || '';

    const urlSegura = esRutaApkLocal(downloadUrl) || esUrlDescargaSegura(downloadUrl);
    const shaValido = esSha256Valido(sha256);

    return {
        version,
        versionCode,
        packageId,
        fileName,
        downloadUrl,
        fallbackUrl: esUrlDescargaSegura(fallbackUrl) ? fallbackUrl : '',
        releasesUrl: esUrlDescargaSegura(releasesUrl) ? releasesUrl : '',
        sha256,
        sizeLabel,
        sizeBytes: Number.isSafeInteger(base?.sizeBytes) && base.sizeBytes > 0 ? base.sizeBytes : null,
        builtAt,
        urlSegura,
        shaValido,
        descargaDirectaDisponible: Boolean(version && urlSegura && shaValido),
    };
}
