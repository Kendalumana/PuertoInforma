import { esRutaApkLocal, esSha256Valido } from './apkRelease.js';

// Descarga desde el propio sitio y comprueba los bytes antes de ofrecer el archivo.
export async function descargarApkVerificada(info, {
    signal,
    onProgreso = () => {},
    onVerificar = () => {},
    fetchImpl = globalThis.fetch,
    cryptoImpl = globalThis.crypto,
    esperaInactivaMs = 30000,
    esperaTotalMs = 300000,
} = {}) {
    if (!esRutaApkLocal(info?.downloadUrl) || !esSha256Valido(info?.sha256) ||
        !Number.isSafeInteger(info?.sizeBytes) || info.sizeBytes <= 0) {
        throw new Error('La descarga oficial todavía no está configurada.');
    }
    if (!cryptoImpl?.subtle) {
        throw new Error('Para verificar la APK, abrí la web de Meaple con HTTPS.');
    }

    const controller = new AbortController();
    let tiempoAgotado = false;
    let inactividad;
    const abortarPorTiempo = () => {
        tiempoAgotado = true;
        controller.abort();
    };
    const reiniciarEspera = () => {
        clearTimeout(inactividad);
        inactividad = setTimeout(abortarPorTiempo, esperaInactivaMs);
    };
    const cancelar = () => controller.abort();
    if (signal?.aborted) cancelar();
    else signal?.addEventListener('abort', cancelar, { once: true });
    const limiteTotal = setTimeout(abortarPorTiempo, esperaTotalMs);
    reiniciarEspera();

    try {
        const response = await fetchImpl(info.downloadUrl, {
            cache: 'no-store',
            credentials: 'same-origin',
            redirect: 'error',
            signal: controller.signal,
        });
        if (!response.ok || response.headers.get('content-type')?.includes('text/html')) {
            throw new Error('El servidor no entregó la APK. Intentá de nuevo o usá la descarga alternativa.');
        }
        const bytes = new Uint8Array(info.sizeBytes);
        let recibidos = 0;
        const agregar = (chunk) => {
            if (recibidos + chunk.byteLength > bytes.byteLength) {
                throw new Error('El tamaño de la APK no coincide con la versión publicada.');
            }
            bytes.set(chunk, recibidos);
            recibidos += chunk.byteLength;
            reiniciarEspera();
            onProgreso(recibidos, bytes.byteLength);
        };
        if (response.body?.getReader) {
            const reader = response.body.getReader();
            try {
                for (;;) {
                    const { value, done } = await reader.read();
                    if (done) break;
                    if (value?.byteLength) agregar(value);
                }
            } finally {
                await reader.cancel().catch(() => {});
                reader.releaseLock();
            }
        } else {
            agregar(new Uint8Array(await response.arrayBuffer()));
        }
        if (recibidos !== bytes.byteLength || bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
            throw new Error('La APK llegó incompleta o tiene un formato incorrecto. Volvé a intentar.');
        }
        clearTimeout(inactividad);
        onVerificar();
        const digest = await cryptoImpl.subtle.digest('SHA-256', bytes);
        if (controller.signal.aborted) throw new Error('Descarga cancelada.');
        const hash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
        if (hash !== info.sha256.toLowerCase()) {
            throw new Error('La verificación SHA-256 falló. La APK no se guardó.');
        }
        return new Blob([bytes], { type: 'application/vnd.android.package-archive' });
    } catch (error) {
        if (tiempoAgotado) throw new Error('La descarga dejó de responder. Revisá tu conexión e intentá de nuevo.');
        if (signal?.aborted) throw new Error('Descarga cancelada.');
        if (error instanceof TypeError) throw new Error('No se pudo conectar con la descarga. Revisá tu conexión e intentá de nuevo.');
        throw error;
    } finally {
        clearTimeout(inactividad);
        clearTimeout(limiteTotal);
        signal?.removeEventListener('abort', cancelar);
        controller.abort();
    }
}
