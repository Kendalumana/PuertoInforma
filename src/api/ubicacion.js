// La primera visita puede explorar el mapa sin un permiso de ubicación.
export const iniciarUbicacionAutomatica = (permiso, consentimiento) =>
    permiso === 'granted' || (permiso !== 'denied' && consentimiento === 'accepted');
