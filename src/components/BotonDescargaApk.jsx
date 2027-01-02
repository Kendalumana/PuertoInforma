import { useEffect, useRef, useState } from 'react';
import { Download, LoaderCircle } from 'lucide-react';
import { descargarApkVerificada } from '../utils/descargarApk';

export default function BotonDescargaApk({ info }) {
    const [estado, setEstado] = useState('inactivo');
    const [recibidos, setRecibidos] = useState(0);
    const [archivoUrl, setArchivoUrl] = useState('');
    const [error, setError] = useState('');
    const solicitud = useRef(null);

    useEffect(() => () => solicitud.current?.abort(), []);
    useEffect(() => () => {
        if (archivoUrl) URL.revokeObjectURL(archivoUrl);
    }, [archivoUrl]);

    async function prepararDescarga() {
        if (solicitud.current) return;
        const controller = new AbortController();
        solicitud.current = controller;
        setError('');
        setRecibidos(0);
        setEstado('descargando');
        try {
            const apk = await descargarApkVerificada(info, {
                signal: controller.signal,
                onProgreso: setRecibidos,
                onVerificar: () => setEstado('verificando'),
            });
            if (controller.signal.aborted) return;
            const url = URL.createObjectURL(apk);
            setArchivoUrl(url);
            setEstado('listo');
            // Algunos navegadores requieren otro toque. El enlace visible queda disponible.
            const enlace = document.createElement('a');
            enlace.href = url;
            enlace.download = info.fileName;
            document.body.appendChild(enlace);
            try { enlace.click(); } catch {
                // El enlace Guardar APK permite continuar si el navegador bloquea el clic automático.
            } finally { enlace.remove(); }
        } catch (fallo) {
            if (controller.signal.aborted) return;
            setError(fallo.message || 'No se pudo preparar la descarga.');
            setEstado('error');
        } finally {
            if (solicitud.current === controller) solicitud.current = null;
        }
    }

    function cancelar() {
        solicitud.current?.abort();
        solicitud.current = null;
        setEstado('inactivo');
        setRecibidos(0);
    }

    const enCurso = estado === 'descargando' || estado === 'verificando';
    if (estado === 'listo' && archivoUrl) {
        return (
            <div className="descargar-control">
                <a className="descargar-primary-btn" href={archivoUrl} download={info.fileName}>
                    <Download size={19} aria-hidden="true" /> Guardar APK v{info.version}
                </a>
                <p className="descargar-note" role="status">
                    Archivo verificado. Si la descarga no comenzó, tocá Guardar APK.
                </p>
            </div>
        );
    }

    return (
        <div className="descargar-control">
            <button type="button" className="descargar-primary-btn" onClick={prepararDescarga} disabled={enCurso}>
                {enCurso ? <LoaderCircle className="descargar-spinner" size={19} aria-hidden="true" /> : <Download size={19} aria-hidden="true" />}
                {estado === 'verificando' ? 'Verificando APK…' : estado === 'descargando' ? 'Descargando APK…' : 'Descargar APK v' + info.version}
            </button>
            {enCurso && (
                <div className="descargar-progreso">
                    <progress aria-label="Progreso de descarga" max={info.sizeBytes} value={recibidos} />
                    <span>{Math.min(100, Math.floor(recibidos / info.sizeBytes * 100))}%</span>
                    <button type="button" className="descargar-copy-btn" onClick={cancelar}>Cancelar</button>
                </div>
            )}
            {error && <p className="descargar-error" role="alert">{error}</p>}
        </div>
    );
}
