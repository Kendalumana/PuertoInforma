import { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Check, Copy, Download, ExternalLink, Lock, ShieldCheck, Smartphone } from 'lucide-react';
import { Link } from 'react-router-dom';
import Navbar from './Navbar';
import BotonDescargaApk from './BotonDescargaApk';
import { esRutaApkLocal, obtenerInfoApk } from '../utils/apkRelease';
import '../styles/Descargar.css';

export default function PaginaDescargar() {
    const [copiado, setCopiado] = useState(false);
    const esNativa = Capacitor.isNativePlatform();
    const info = obtenerInfoApk();

    async function copiarSha() {
        if (!info.shaValido || !navigator.clipboard?.writeText) return;
        try {
            await navigator.clipboard.writeText(info.sha256);
            setCopiado(true);
            window.setTimeout(() => setCopiado(false), 2500);
        } catch {
            setCopiado(false);
        }
    }

    if (esNativa) {
        return (
            <div className="descargar-page">
                <Navbar />
                <main className="descargar-container">
                    <section className="descargar-hero">
                        <div className="descargar-hero-top">
                            <img src="/icon-192.png" alt="Meaple" className="descargar-app-icon" />
                            <div>
                                <span className="descargar-badge">
                                    <Smartphone size={14} aria-hidden="true" /> App Android instalada
                                </span>
                                <h2>Ya estás usando Meaple en Android</h2>
                            </div>
                        </div>
                        <p className="descargar-lead">
                            Versión instalada: <strong>{info.version || 'actual'}</strong>. No necesitás descargar el instalador desde esta pantalla.
                        </p>
                        <div className="descargar-actions" style={{ marginTop: '18px' }}>
                            <Link className="descargar-primary-btn" to="/">
                                Volver al mapa
                            </Link>
                        </div>
                    </section>
                </main>
            </div>
        );
    }

    return (
        <div className="descargar-page">
            <Navbar />
            <main className="descargar-container">
                <section className="descargar-hero" aria-labelledby="descargar-titulo">
                    <div className="descargar-hero-top">
                        <img src="/icon-192.png" alt="Meaple" className="descargar-app-icon" />
                        <div>
                            <span className="descargar-badge">
                                <Lock size={14} aria-hidden="true" /> Descarga oficial HTTPS
                            </span>
                            <h2 id="descargar-titulo">Meaple para Android</h2>
                        </div>
                    </div>

                    <p className="descargar-lead">
                        Explorá Puntarenas desde tu teléfono con mapa interactivo, horarios de buses y ferry, noticias, comunidad y misiones.
                    </p>

                    <div className="descargar-actions">
                        {info.descargaDirectaDisponible && esRutaApkLocal(info.downloadUrl) ? (
                            <a
                                href={info.downloadUrl}
                                download={info.fileName}
                                className="descargar-primary-btn"
                            >
                                <Download size={19} aria-hidden="true" />
                                Descargar APK v{info.version}
                            </a>
                        ) : info.descargaDirectaDisponible ? (
                            <a
                                href={info.downloadUrl}
                                download={info.fileName}
                                rel="noopener noreferrer"
                                className="descargar-primary-btn"
                            >
                                <Download size={19} aria-hidden="true" />
                                Descargar APK v{info.version}
                            </a>
                        ) : (
                            info.releasesUrl && (
                                <a
                                    href={info.releasesUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="descargar-primary-btn"
                                >
                                    <ExternalLink size={19} aria-hidden="true" />
                                    Ir a publicaciones oficiales (GitHub)
                                </a>
                            )
                        )}
                        {info.fallbackUrl && info.fallbackUrl !== info.downloadUrl && info.descargaDirectaDisponible && (
                            <a href={info.fallbackUrl} className="descargar-secondary-btn" target="_blank" rel="noopener noreferrer">
                                <ExternalLink size={17} aria-hidden="true" /> Descarga alternativa en GitHub
                            </a>
                        )}
                        {info.releasesUrl && info.descargaDirectaDisponible && (
                            <a
                                href={info.releasesUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="descargar-secondary-btn"
                            >
                                <ExternalLink size={17} aria-hidden="true" />
                                Ver historial de versiones
                            </a>
                        )}
                    </div>
                    <div className="descargar-meta-grid">
                        <div className="descargar-meta-item">
                            <span>Versión</span>
                            <strong>{info.version ? `v${info.version}` : 'Pendiente'}{info.versionCode ? ` (código ${info.versionCode})` : ''}</strong>
                        </div>
                        <div className="descargar-meta-item">
                            <span>Archivo</span>
                            <strong>{info.fileName}</strong>
                        </div>
                        <div className="descargar-meta-item">
                            <span>Tamaño</span>
                            <strong>{info.sizeLabel || 'Consultar release'}</strong>
                        </div>
                        <div className="descargar-meta-item">
                            <span>Identificador</span>
                            <strong>{info.packageId}</strong>
                        </div>
                    </div>

                </section>

                <section className="descargar-card" aria-labelledby="descargar-verificacion-titulo">
                    <div className="descargar-card-head">
                        <h3 id="descargar-verificacion-titulo">
                            <ShieldCheck size={20} aria-hidden="true" /> Verificación e integridad (SHA-256)
                        </h3>
                    </div>
                    <p className="descargar-note">
                        Esta entrega corresponde a la compilación de lanzamiento firmada. Conserva el identificador{' '}
                        <code>{info.packageId}</code> y el mismo certificado para que tus futuras actualizaciones se instalen sin perder datos.
                    </p>
                    {info.shaValido ? (
                        <div className="descargar-sha-box">
                            <code aria-label="Suma SHA-256 del archivo APK">{info.sha256}</code>
                            <button
                                type="button"
                                className="descargar-copy-btn"
                                onClick={copiarSha}
                                aria-live="polite"
                            >
                                {copiado ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                                {copiado ? 'Copiado' : 'Copiar SHA-256'}
                            </button>
                        </div>
                    ) : (
                        <p className="descargar-note">
                            La suma SHA-256 se publicará junto con la versión firmada en el repositorio de lanzamientos.
                        </p>
                    )}
                    <p className="descargar-note">
                        Si descargás desde computadora, podés comprobar la suma con{' '}
                        <code>Get-FileHash {info.fileName} -Algorithm SHA256</code> (Windows) o{' '}
                        <code>sha256sum {info.fileName}</code> (Linux/macOS).
                    </p>
                    {info.descargaDirectaDisponible && esRutaApkLocal(info.downloadUrl) && (
                        <details className="descargar-verificacion-opcional">
                            <summary>Descargar con verificación en el navegador</summary>
                            <p className="descargar-note">Esta opción comprueba la suma SHA-256 antes de ofrecer el archivo para guardar.</p>
                            <BotonDescargaApk info={info} />
                        </details>
                    )}
                </section>

                <section className="descargar-card" aria-labelledby="descargar-guia-titulo">
                    <div className="descargar-card-head">
                        <h3 id="descargar-guia-titulo">
                            <Smartphone size={20} aria-hidden="true" /> Cómo instalar en Android de forma segura
                        </h3>
                    </div>
                    <ol className="descargar-steps">
                        <li>
                            <strong>Descargá el APK oficial:</strong> tocá <em>Descargar APK</em> y esperá a que termine. Después abrí <code>{info.fileName}</code> desde las descargas del navegador o la app Archivos.
                        </li>
                        <li>
                            <strong>Permití la instalación solo para tu navegador:</strong> al abrir el archivo, Android puede mostrar el aviso{' '}
                            <em>«Por seguridad, tu teléfono no tiene permitido instalar apps desconocidas de esta fuente»</em>. Tocá{' '}
                            <strong>Configuración</strong> y activá <strong>Permitir desde esta fuente</strong> únicamente para el navegador con el que descargaste Meaple.
                        </li>
                        <li>
                            <strong>Confirmá e instalá:</strong> revisá que la app se llame <strong>Meaple</strong> y confirmá la instalación. Podés volver a desactivar el permiso del navegador cuando termine.
                        </li>
                    </ol>
                    <p className="descargar-note">
                        Si Android indica «App no instalada» y ya tenés una versión de prueba de Meaple,
                        podría estar firmada con otro certificado. Respaldá tus datos antes de desinstalarla,
                        porque la desinstalación puede borrarlos.
                    </p>
                    <div className="descargar-warning-box" role="note">
                        <strong>Conservá tus protecciones activas:</strong> no desactives Google Play Protect ni las alertas de seguridad del dispositivo. Si preferís no instalar un APK, podés seguir usando Meaple desde el navegador o instalarla como aplicación web (PWA).
                    </div>
                </section>
            </main>
        </div>
    );
}
