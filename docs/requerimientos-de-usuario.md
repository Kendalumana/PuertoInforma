# PuertoInforma · Requerimientos de usuario

| ID | Historia de usuario | Criterio de aceptación |
|---|---|---|
| RF-PER-01 | Como usuario quiero ver mi propio perfil y recuperar la pantalla si falla la consulta. | Con una sesión válida se consulta la identidad autenticada. Ante un error aparece Reintentar. Al recuperar la conexión se muestra el perfil real y recién entonces se consulta su progreso. |
| RF-MIS-01 | Como usuario quiero consultar el catálogo de misiones disponible para mi nivel. | Una instalación limpia del backend carga las 30 misiones de nivel y 15 diarias y una segunda ejecución conserva registros únicos. |
| RF-MIS-02 | Como usuario quiero saber cuáles son mis cinco misiones del día. | Dos cuentas ven la misma selección diaria. A medianoche de Costa Rica se actualiza. Una falla de carga ofrece reintento y mantiene disponible el perfil. |
| RF-MIS-03 | Como usuario quiero que una acción válida registre mi progreso y acredite XP una sola vez. | La API confirma la acción y devuelve el progreso. Dos solicitudes simultáneas generan una recompensa. Tras recargar se conserva el saldo. Una acción rechazada muestra su resultado real. |
| RF-VIS-01 | Como visitante de un lugar quiero registrar mi presencia. | El servidor comprueba el límite de 50 metros de la especificación de misiones y el historial refleja la visita confirmada. El escaneo de QR utiliza el código leído. |
| RF-SES-01 | Como usuario quiero continuar usando mi cuenta cuando se renueva mi sesión. | Al renovar el token, la petición se reintenta una vez con el nuevo token. Si vence definitivamente, puedo volver a iniciar sesión. |
| RF-NOT-01 | Como lector quiero buscar noticias incluso cuando una noticia carece de descripción. | Buscar por texto devuelve las coincidencias y admite descripciones nulas. |
| RF-ACC-01 | Como visitante quiero saber qué secciones puedo consultar sin cuenta. | Pendiente de decisión de producto: conciliar RF-AU-04 con el modo visitante vigente y verificar el acceso directo a cada ruta según el acuerdo. |
