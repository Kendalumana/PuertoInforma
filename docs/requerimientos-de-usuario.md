# Meaple · Requerimientos de usuario

| ID | Historia de usuario | Criterio de aceptación |
|---|---|---|
| RF-PER-01 | Como usuario quiero ver mi propio perfil y recuperar la pantalla si falla la consulta. | Con una sesión válida se consulta la identidad autenticada. Ante un error aparece Reintentar. Al recuperar la conexión se muestra el perfil real y recién entonces se consulta su progreso. |
| RF-MIS-01 | Como usuario quiero consultar el catálogo de misiones disponible para mi nivel. | Una instalación limpia del backend carga 40 misiones de nivel (10 en cada uno de los tres primeros niveles y 5 en cada nivel adicional) y 15 diarias y una segunda ejecución conserva registros únicos. El perfil muestra el nivel alcanzado cada 500 XP y los anteriores. Las diarias se reservan para RF-MIS-02. |
| RF-MIS-02 | Como usuario quiero saber cuáles son mis cinco misiones del día. | Dos cuentas ven la misma selección diaria. A medianoche de Costa Rica se actualiza. Una falla de carga ofrece reintento y mantiene disponible el perfil. |
| RF-MIS-03 | Como usuario quiero que una acción válida registre mi progreso y acredite XP una sola vez. | La API confirma la acción y devuelve el progreso. Dos solicitudes simultáneas generan una recompensa. Tras recargar se conserva el saldo. Una acción rechazada muestra su resultado real. |
| RF-VIS-01 | Como visitante de un lugar quiero registrar mi presencia. | El servidor comprueba el límite de 50 metros de la especificación de misiones y el historial refleja la visita confirmada. El escaneo de QR utiliza el código leído. |
| RF-SES-01 | Como usuario quiero continuar usando mi cuenta cuando se renueva mi sesión. | Al renovar el token, la petición se reintenta una vez con el nuevo token. Si vence definitivamente, puedo volver a iniciar sesión. |
| RF-NOT-01 | Como lector quiero buscar noticias incluso cuando una noticia carece de descripción. | Buscar por texto devuelve las coincidencias y admite descripciones nulas. |
| RF-ACC-01 | Como visitante quiero saber qué secciones puedo consultar sin cuenta. | Pendiente de decisión de producto: conciliar RF-AU-04 con el modo visitante vigente y verificar el acceso directo a cada ruta según el acuerdo. |

## Requerimientos registrados el 31 de diciembre de 2026

### Comunidad y perfiles públicos

| ID | Estado | Historia de usuario y criterio de aceptación |
|---|---|---|
| RF-SOC-01 | Futuro | Como usuario de Comunidad quiero abrir el perfil de quien publicó. Al tocar su nombre o avatar se muestra su perfil público con su nombre visible, avatar y rango actual. La vista excluye correo, ubicación precisa y otros datos privados. Puedo volver a la publicación. |
| RF-SOC-02 | Futuro | Como usuario quiero enviar una solicitud de amistad desde el perfil público. La otra persona puede aceptarla o rechazarla. La interfaz muestra el estado confirmado y evita solicitudes duplicadas o a la propia cuenta. El servidor verifica quién realiza cada acción. |

### Mapa principal

| ID | Estado | Historia de usuario y criterio de aceptación |
|---|---|---|
| RF-MAP-05 | Implementado, pendiente prueba con datos reales | Como usuario quiero que la tarjeta del lugar sea compacta al preseleccionar o aplicar un filtro. Al elegir una categoría o un resultado, la tarjeta y el corazón de favoritos quedan visibles y accesibles sin tapar los controles del mapa. El corazón refleja y cambia el estado del favorito. La descripción extensa se consulta en la ficha del lugar. Probar en móvil y escritorio con filtros activos. |
| RF-MAP-06 | Implementado, pendiente prueba en dispositivo | Como usuario quiero seguir viendo el mapa al elegir una categoría o filtrar favoritos. La lista de resultados permanece contraída y muestra el número de lugares. Puedo abrirla, recorrerla y cerrarla sin perder el filtro. Al cambiar el filtro vuelve a contraerse. |

### Descarga de Android desde la web

| ID | Estado | Historia de usuario y criterio de aceptación |
|---|---|---|
| RF-DIS-01 | Implementado, pendiente publicación y prueba en Android | Como usuario quiero descargar Meaple desde un botón claro en la web oficial. El botón usa HTTPS y entrega la versión de lanzamiento firmada, con versión visible y suma SHA-256 consultable para verificar el archivo. Las actualizaciones conservan la identidad y la firma de la app. Se informa cualquier permiso de instalación que Android solicite. Probar la descarga y la instalación en un dispositivo Android. |

La clave privada de firma se custodia fuera del repositorio y del sitio público. Android puede pedir autorización para instalar desde la web. El flujo debe explicar ese aviso y conservar las protecciones del dispositivo.

Referencia para distribución y firma [Android Developers](https://developer.android.com/distribute/marketing-tools/alternative-distribution).

## Diseño móvil

| ID | Estado | Historia de usuario y criterio de aceptación |
|---|---|---|
| RF-WEB-01 | Implementado, pendiente publicación | Como visitante desde un teléfono quiero acceder al menú, al mapa, al muro y a la descarga sin desplazamiento horizontal. Los controles principales permanecen visibles y pueden usarse con el dedo. Verificar a 320 y 360 píxeles y en tableta. |

La descarga se sirve desde `/downloads/` en el sitio de Meaple. La compilación web verifica el tamaño y SHA-256 del archivo guardado en `release-assets/`. La versión de GitHub queda disponible como alternativa. La compilación Android excluye ese archivo para evitar incorporarlo a la propia APK. Android puede rechazar una actualización si la instalación anterior usa otra firma. Respaldar los datos antes de desinstalar una versión de prueba.
