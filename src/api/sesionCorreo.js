import { jwtDecode } from 'jwt-decode';

export function guardarSesionCorreo(token, correo, storage = localStorage) {
    const { sub } = jwtDecode(token);
    if (!sub) throw new Error('La sesión no incluye una identidad.');
    storage.setItem('usuarioId', sub);
    storage.setItem('email', correo);
    storage.setItem('token', token);
}

export function limpiarSesion(storage = localStorage) {
    for (const clave of ['token', 'email', 'usuarioId', 'nombreUsuario']) storage.removeItem(clave);
}

export async function renovarSesion(auth, anterior, storage = localStorage) {
    if (!anterior || storage.getItem('token') !== anterior) return null;
    const { sub } = jwtDecode(anterior);
    const { data: { session } } = await auth.getSession();
    if (!sub || session?.user?.id !== sub || storage.getItem('token') !== anterior) return null;
    const actual = session.access_token !== anterior && jwtDecode(session.access_token).exp * 1000 > Date.now()
        ? session : (await auth.refreshSession()).data.session;
    if (!actual?.access_token || storage.getItem('token') !== anterior) return null;
    const claims = jwtDecode(actual.access_token);
    if (claims.sub !== sub || !(claims.exp * 1000 > Date.now())) return null;
    storage.setItem('token', actual.access_token);
    return actual.access_token;
}

export async function iniciarSesionCorreo(auth, token, correo, refreshToken, storage = localStorage) {
    const { sub } = jwtDecode(token);
    if (!sub) throw new Error('Sesión sin identidad.');
    if (refreshToken && auth.setSession) {
        const { data, error } = await auth.setSession({ access_token: token, refresh_token: refreshToken });
        if (error || data?.session?.user?.id !== sub || jwtDecode(data.session.access_token).sub !== sub) {
            throw new Error('No se pudo sincronizar la sesión.');
        }
        guardarSesionCorreo(data.session.access_token, correo, storage);
    } else {
        try { await auth.signOut?.({ scope: 'local' }); } catch { /* sin sesión previa */ }
        guardarSesionCorreo(token, correo, storage);
    }
}
