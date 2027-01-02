import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const APK_NAME = /^Meaple-\d+(?:\.\d+)*(?:-[a-zA-Z0-9]+(?:[.-][a-zA-Z0-9]+)*)?\.apk$/;

// Solo se publica el archivo que coincide con los metadatos de la entrega.
export function leerApkPublica(root, info) {
    if (!APK_NAME.test(info?.fileName || '') || info.downloadUrl !== `/downloads/${info.fileName}` ||
        !/^[a-f0-9]{64}$/i.test(info.sha256 || '') || !Number.isSafeInteger(info.sizeBytes) || info.sizeBytes <= 0) {
        throw new Error('Los metadatos de la APK pública son inválidos.');
    }
    const bytes = readFileSync(resolve(root, 'release-assets', info.fileName));
    const hash = createHash('sha256').update(bytes).digest('hex');
    if (bytes.length !== info.sizeBytes || hash !== info.sha256.toLowerCase() ||
        bytes.subarray(0, 4).toString('hex') !== '504b0304') {
        throw new Error('La APK pública no coincide con su tamaño, SHA-256 o formato esperado.');
    }
    return bytes;
}

export function apkDownloadPlugin(info) {
    let root;
    let bytes;
    const cargar = () => bytes ??= leerApkPublica(root, info);
    const middleware = (req, res, next) => {
        if (req.url?.split('?')[0] !== info.downloadUrl || !['GET', 'HEAD'].includes(req.method)) return next();
        const archivo = cargar();
        res.setHeader('Content-Type', 'application/vnd.android.package-archive');
        res.setHeader('Content-Disposition', `attachment; filename="${info.fileName}"`);
        res.setHeader('Content-Length', archivo.length);
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.end(req.method === 'HEAD' ? undefined : archivo);
    };
    return {
        name: 'meaple-apk-download',
        configResolved(config) { root = config.root; },
        buildStart() { cargar(); },
        configureServer(server) { server.middlewares.use(middleware); },
        configurePreviewServer(server) { server.middlewares.use(middleware); },
        generateBundle() {
            this.emitFile({ type: 'asset', fileName: `downloads/${info.fileName}`, source: cargar() });
        },
    };
}
