function errorConexion(message, cause) {
  const error = new Error(message, { cause });
  error.esEsperaServidor = true;
  return error;
}

export async function enviarFormulario(client, path, data, onStatus) {
  // Nginx sirve la API privada en el mismo origen. Solo Render necesita despertar.
  if (client.defaults?.baseURL !== '/api/v1') {
    onStatus('Estamos conectando con Meaple. El servidor puede tardar hasta dos minutos en responder.');
    try {
      await client.options(path, { timeout: 120000 });
    } catch (cause) {
      const status = cause.response?.status;
      const motivo = status ? `El servidor respondió con HTTP ${status}.`
        : ['ECONNABORTED', 'ETIMEDOUT'].includes(cause.code)
          ? 'El servidor no respondió a tiempo.' : 'No se pudo conectar con el servidor.';
      throw errorConexion(`${motivo} Tus datos no se enviaron.`, cause);
    }
  }

  onStatus('Estamos procesando tu solicitud.');
  try {
    return await client.post(path, data, { timeout: 60000 });
  } catch (cause) {
    if (cause.response && ![502, 503, 504].includes(cause.response.status)) throw cause;
    const detalle = cause.response ? ` (HTTP ${cause.response.status})` : '';
    const accion = path === '/usuario/registro'
      ? 'Revisá la conexión y probá iniciar sesión antes de volver a registrarte.'
      : 'Revisá la conexión e intentá de nuevo.';
    throw errorConexion(`No pudimos confirmar la solicitud${detalle}. ${accion}`, cause);
  }
}
