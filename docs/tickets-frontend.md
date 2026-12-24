# Meaple · Panel Kanban Front

**24/12/2026 · 25 tarjetas.** PI-01 y PI-03 están en validación. Las 9 pruebas locales de la API web pasaron. La compilación y ESLint también pasaron en la última revisión.

**Siguiente paso de Kendall** · probar el correo real y el regreso de Google. El próximo desarrollo es PI-07, rutas y horarios de buses. Para integrarlo, coordiná PI-06 con Kervin y usá los catálogos de PI-05 del backend.

Copiá el título de la primera columna y la descripción del mismo código en Teams. Las fechas y los responsables son propuestas. Las casillas marcadas indican avances comprobados. «Por revisar» conserva el plan anterior sin dar por cerrado el ticket.

## Primeras cuatro tarjetas del tablero

| Título de la tarjeta | Responsable | Entrega propuesta | Estado técnico |
|---|---|---|---|
| PI-01 · Registro y acceso por rol | Kendall | 22/01/2027 | En validación |
| PI-02 · Navegación y regreso a la app | Kervin | 22/01/2027 | Por revisar |
| PI-03 · Recuperación de contraseña y sesión | Kendall | 19/02/2027 | En validación |
| PI-04 · Enlaces, permisos y estados de pantalla | Kervin | 19/02/2027 | Por revisar |

## Otras 21 tarjetas en orden de trabajo

| Título de la tarjeta | Responsable | Entrega propuesta | Estado técnico |
|---|---|---|---|
| PI-06 · Mapa, lugares y favoritos | Kervin | 19/03/2027 | Por revisar |
| PI-07 · Rutas y horarios de buses | Kendall | 23/04/2027 | Próximo de Kendall |
| PI-08 · Horarios y reservas de ferry | Kervin | 23/04/2027 | Por revisar |
| PI-09 · Seguimiento de sugerencias | Kendall | 21/05/2027 | Por revisar |
| PI-10 · Noticias y eventos | Kervin | 21/05/2027 | Por revisar |
| PI-12 · Revisión de correcciones | Kervin | 18/06/2027 | Por revisar |
| PI-14 · Perfil, rangos y misiones | Kervin | 16/07/2027 | Por revisar |
| PI-16 · Check-in, QR y fotos privadas | Kervin | 13/08/2027 | Por revisar |
| PI-17 · Actividad e historial de XP | Kendall | 10/09/2027 | Por revisar |
| PI-18 · Misiones diarias y por nivel | Kervin | 10/09/2027 | Por revisar |
| PI-20 · Pruebas de la web | Kervin | 08/10/2027 | Por revisar |
| SOC-02 · Crear publicaciones | Kendall | 05/11/2027 | Por revisar |
| SOC-03 · Muro de la comunidad | Kervin | 05/11/2027 | Por revisar |
| SOC-04 · Me gusta | Kendall | 03/12/2027 | Por revisar |
| SOC-05 · Comentarios | Kervin | 03/12/2027 | Por revisar |
| SOC-06 · Compartir publicaciones | Kervin | 14/01/2028 | Por revisar |
| SOC-07 · Denuncias y moderación | Kendall | 14/01/2028 | Por revisar |
| MOV-01 · Probar la web en celulares | Kervin | 11/02/2028 | Por revisar |
| MOV-02 · Revisar avisos del APK | Kendall | 11/02/2028 | Por revisar |
| MOV-03 · Elegir la tecnología móvil | Kervin | 10/03/2028 | Por revisar |
| MOV-04 · Probar la instalación en Android | Kendall | 07/04/2028 | Por revisar |

SOC-01 está incluido en PI-16. La publicación voluntaria empieza en SOC-02. Las pruebas móviles quedan al final.

## Descripciones para Teams

### PI-01 · Registro y acceso por rol

El registro ya muestra «Revisá tu correo» y permite reenviar el enlace. El perfil distingue el tipo de cuenta del rango por XP. Falta validar el correo real y las opciones que corresponden a cada rol.

### PI-02 · Navegación y regreso a la app

Pasar del mapa al perfil y volver sin recargar la página ni perder la búsqueda. Probar el botón Atrás, los enlaces directos y el regreso desde otras aplicaciones en PC y celular.

### PI-03 · Recuperación de contraseña y sesión

La web permite recuperar la contraseña, renovar la sesión y cerrar sesión desde Perfil. Falta probar el recorrido completo con correo y Google, incluido el regreso a una pantalla privada después de salir.

### PI-04 · Enlaces, permisos y estados de pantalla

Abrir desde el correo la pantalla correcta y gestionar el regreso de Google. Mostrar qué hacer si faltan permisos de ubicación, cámara o galería. Incluir estados de carga, error y reintento.

### PI-06 · Mapa, lugares y favoritos

Migrar el mapa, las fichas, los filtros y la paginación. Verificar ocho categorías, hasta cinco sugerencias, lotes de veinte, permisos de ubicación y favoritos coherentes desde tarjeta y ficha.

### PI-07 · Rutas y horarios de buses

Integrar horarios, filtros de origen/destino y día y mapa con paradas por sentido. Usar al menos un servicio real y distinguir un trayecto aproximado del confirmado.

### PI-08 · Horarios y reservas de ferry

Mostrar duración, días, próxima salida y compra externa por operador y sentido, con retorno a la web. Verificar el reloj de Costa Rica y el caso sin conexión.

### PI-09 · Seguimiento de sugerencias

Consultar una sugerencia por número de caso y agregar aclaraciones. Probar con dos cuentas que cada persona solo pueda ver sus propios casos.

### PI-10 · Noticias y eventos

Migrar noticias, categorías, destacado y detalle. Buscar la destacada por título y probar descripción vacía, fechas es-CR y un evento publicado una sola vez.

### PI-12 · Revisión de correcciones

Ofrecer «Reportar un error» y «Sugerencias» en la web, precargar el registro, adjuntar referencias y habilitar la revisión por estado, decisión y motivo.

### PI-14 · Perfil, rangos y misiones

Conservar los iconos de animales, cargar el perfil autenticado y conectar avatares e imágenes. Probar 499, 500 y 550 XP y fallos parciales. Usar el catálogo por nivel acordado.

### PI-16 · Check-in, QR y fotos privadas

Escanear un QR real o elegir una foto para la misión. Mostrar una vista previa, permitir reintentos y confirmar la XP con el servidor. La foto queda privada salvo que la persona decida publicarla.

### PI-17 · Actividad e historial de XP

Registrar las acciones del perfil, mapa, transporte y noticias. Mostrar en el historial la XP que confirmó el servidor. Si falla el registro de una actividad, permitir que la persona siga navegando.

### PI-18 · Misiones diarias y por nivel

Mostrar cinco diarias del servidor, reloj, meta, recompensa, filtros y avisos de XP o nivel confirmado. Probar medianoche, retorno del segundo plano y error parcial con reintento.

### PI-20 · Pruebas de la web

Recorrer las pantallas de autenticación, mapa, transporte, noticias, perfil, misiones y sugerencias en las plataformas acordadas. Probar retorno externo y cierre de sesión. Registrar evidencia por flujo y corregir regresiones de navegación.

### SOC-02 · Crear publicaciones

Ofrecer «Publicar en Comunidad» después de confirmar la misión. Mostrar alias, avatar, rango, misión, lugar y audiencia antes de enviar. Desde la ficha admitir texto o foto sin recompensa.

### SOC-03 · Muro de la comunidad

Agregar Comunidad a Navbar y rutas /comunidad y /comunidad/:id. Abrir desde PlaceModal con el lugar seleccionado. En PC ubicar filtros, muro y misiones en columnas. En ancho reducido usar una columna.

### SOC-04 · Me gusta

Incorporar botón accesible de Me gusta y contador sincronizado entre muro y detalle.

### SOC-05 · Comentarios

Mostrar y paginar comentarios. Agregar texto plano y permitir eliminar el propio con confirmación.

### SOC-06 · Compartir publicaciones

Compartir /comunidad/{id} mediante el menú del dispositivo o copiar el enlace HTTPS. Recuperar el destino tras iniciar sesión.

### SOC-07 · Denuncias y moderación

Permitir denunciar publicaciones y comentarios. Mostrar la bandeja de revisión solo a moderadores. Probar ocultar y restaurar contenido antes de abrir Comunidad.

### MOV-01 · Probar la web en celulares

Probar en 1440, 1024, 768, 390 y 360 px. Revisar cámara, galería, permisos, teclado, rotación y regreso desde segundo plano.

### MOV-02 · Revisar avisos del APK

Localizar el proyecto que genera el APK y documentar versión, origen, identificador, firma y aviso exacto en un dispositivo de prueba.

### MOV-03 · Elegir la tecnología móvil

Comparar la PWA con React y Capacitor, valorar Ionic para la interfaz y Kotlin para necesidades nativas comprobadas. Reutilizar el código fuente disponible.

### MOV-04 · Probar la instalación en Android

Preparar una compilación de prueba firmada con identificador estable y versionCode superior. Mantener las claves fuera de Git. Documentar requisitos pendientes de Google Play.

## Criterios de cierre

<details>
<summary>Ver las comprobaciones de cada tarjeta y sus dependencias</summary>

### PI-01 · Registro y acceso por rol

Puede comenzar al inicio del proyecto.

- [x] **RF-AUT-01 y RF-AUT-02** · Mostrar la confirmación pendiente en registro e ingreso, permitir reenvío y esperar 60 segundos tras un envío o límite del proveedor.
- [x] **RF-ACC-01** · Mostrar en Perfil el rol devuelto por el servidor, separado del rango de misiones.
- [ ] Confirmar una cuenta Local y otra Turista desde el buzón de prueba. Volver a ingresar sin otro código y comprobar el mismo perfil y rol.
- [ ] **ENV-01** · Verificar la marca Meaple, iconos, manifiesto y .env.example. Probar VITE_API_URL, VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_WHATSAPP_NUMBER y VITE_MIBUS_URL en pruebas. Revisar el paquete generado y excluir secretos.
- [ ] Comprobar las opciones por rol desde el menú y por enlace directo. Adjuntar evidencia al ticket.
- [ ] Verificar el contrato con la otra parte de la entrega (RF-AUT-01, RF-AUT-02, RF-ACC-01).

### PI-02 · Navegación y regreso a la app

Puede comenzar al inicio del proyecto.

- [ ] **RF-ION-02** — Mantener la navegación como aplicación de una página. Desde Mapa abrir Perfil y volver conserva la búsqueda y la posición. Atrás cierra primero el detalle abierto y después vuelve a la pantalla anterior. El acceso directo por URL reconstruye la pantalla correspondiente.
- [ ] **RF-ION-05** — Conservar la experiencia al volver de una reserva, del correo o del segundo plano. El usuario regresa a la pantalla prevista con su sesión y selección vigentes. La versión web sigue permitiendo instalación como PWA.

### PI-03 · Recuperación de contraseña y sesión

Depende de PI-01, PI-02.

- [x] **RF-AUT-03 y RF-AUT-04** · Mostrar una respuesta genérica, esperar un minuto para reenviar y ofrecer otro enlace si el anterior venció o se usó.
- [x] **RF-SES-01** · Probar localmente la renovación de la misma cuenta, el rechazo de otra identidad y el cierre durante una renovación. Se conservan los favoritos.
- [ ] **ENV-02** · Comprobar el dominio web, retorno de Google y enlace de recuperación tras cambiar la marca. Conservar el dominio actual hasta validar el nuevo.
- [ ] **RF-SES-01** — Mantener la sesión de la misma cuenta al renovarla. Con correo/clave y con Google, probar renovación a menos de 60 s del vencimiento, un solo reintento ante 401, expiración definitiva y cierre de sesión desde Perfil. Volver atrás tras cerrar sesión protege los datos privados.
- [ ] Verificar el contrato con la otra parte de la entrega (RF-AUT-03, RF-AUT-04, RF-AUT-05).

### PI-04 · Enlaces, permisos y estados de pantalla

Depende de PI-01, PI-02.

- [ ] **RF-ION-03** — Abrir en el destino correcto los enlaces de confirmación, recuperación y retorno de Google. Probar con la aplicación abierta y cerrada, y con el sitio web cuando la app esté ausente. Un enlace vencido ofrece solicitar otro.
- [ ] **RF-ION-04** — Adaptar GPS, cámara, galería y lectura QR a las plataformas elegidas. Probar conceder permiso, denegarlo, cancelarlo y reactivarlo. El usuario conserva acceso a las funciones que puede usar sin ese permiso.
- [ ] **RF-ION-06** — Distinguir carga, lista vacía, desconexión y error en cada pantalla que consulta el servidor. «Reintentar» recupera solo la sección afectada. Un horario o una misión de ejemplo jamás se presenta como dato vigente.

### PI-06 · Mapa, lugares y favoritos

Depende de PI-01, PI-02, PI-04.

- [ ] **RF-MAP-01** — Abrir el mapa en Puntarenas (9.976, −84.833, zoom 14), con marcador personalizado y color consistente para al menos ocho categorías. Tocar marcador centra el mapa y abre la tarjeta. «Ver más» abre la ficha con fotos, horario e indicaciones disponibles.
- [ ] **RF-MAP-02** — Buscar por nombre sin distinguir mayúsculas, mostrar hasta cinco sugerencias, filtrar por una categoría, activar favoritos y limpiar filtros. Lista y mapa deben coincidir, incluso con cero resultados. La lista arranca con 20 sitios y agrega 20 por pulsación.
- [ ] **RF-MAP-03** — Mostrar y recentrar la posición real del usuario cuando concede permiso, actualizar su ubicación con la identidad correcta cuando corresponda, recordar una denegación y ofrecer reactivación voluntaria. Un visitante puede explorar conforme a la matriz de acceso.
- [ ] **RF-MAP-04** — Mantener los favoritos coherentes al marcar desde tarjeta o ficha y descartar sitios retirados. Conservarlos entre sesiones con el alcance acordado. Hoy hay almacenamiento local. Acordar si los favoritos de lugares, buses y ferry también acompañan a la cuenta entre dispositivos.
- [ ] Verificar el contrato con la otra parte de la entrega (RF-DAT-04).

### PI-07 · Rutas y horarios de buses

Depende de PI-05, PI-06.

- [ ] **RF-BUS-01** — Entregar rutas con sus horarios en el formato consumido por la web. La pantalla actual pide la ruta general y el servidor también ofrece una consulta específica con horarios. Probar origen, destino, servicio, salida, llegada, día hábil, sábado y domingo/feriado con datos reales.
- [ ] **RF-BUS-02** — Abrir el trayecto geográfico de la ruta seleccionada, sus paradas ordenadas y el sentido. La pantalla principal presenta un esquema de paradas. Si solo se dispone de origen y destino, el usuario debe saber que el recorrido exacto está pendiente.
- [ ] Verificar el contrato con la otra parte de la entrega (RF-DAT-05).

### PI-08 · Horarios y reservas de ferry

Depende de PI-05, PI-06.

- [ ] **RF-FER-01** — Mostrar por sentido y día la salida, duración y días de operación reales. Revisar el contrato de la lista de ferry, que omite campos necesarios, y las horas fijas de respaldo. Un cambio aprobado se refleja tanto en la lista como en «Próxima salida».
- [ ] **RF-FER-02** — Abrir la reserva o la tarifa oficial de la ruta elegida cuando exista y poder volver a la app. Las próximas salidas de buses y ferry se calculan en la hora de Costa Rica, incluidos cambio de día y feriados.
- [ ] Verificar el contrato con la otra parte de la entrega (RF-DAT-06).

### PI-09 · Seguimiento de sugerencias

Depende de PI-01, PI-03, PI-05, PI-07, PI-08.

- [ ] **RF-SUG-07** — Permitir seguimiento privado con número de caso. El remitente puede aportar una aclaración y conocer el resultado. El correo de los informantes queda fuera de las pantallas públicas y de los mensajes grupales.
- [ ] Verificar el contrato con la otra parte de la entrega (RF-SUG-03, RF-SUG-04).

### PI-10 · Noticias y eventos

Depende de PI-05.

- [ ] **RF-NOT-01** — Consultar y buscar noticias por título o descripción, incluyendo destacadas y descripciones vacías. La corrección de descripciones nulas está en cambios locales y la búsqueda actual excluye las destacadas. Una búsqueda por el título de la destacada debe encontrarla.
- [ ] **RF-NOT-02** — Conservar las categorías Todas, Eventos, Noticias, Ferry y Turismo, la tarjeta destacada y las fechas en español de Costa Rica. Abrir o expandir una noticia mediante una acción identificable. Acordar cómo se muestran los eventos registrados por separado para que aparezcan una sola vez.
- [ ] Verificar el contrato con la otra parte de la entrega (RF-DAT-07).

### PI-12 · Revisión de correcciones

Depende de PI-07, PI-08, PI-09, PI-10.

- [ ] **RF-SUG-01** — Incorporar «Reportar un error» junto al horario de bus o ferry y en la ficha de lugar o noticia. Añadir «Sugerencias» para información faltante, lugares nuevos u otra observación. El formulario actual de registro de negocios abre WhatsApp.
- [ ] **RF-SUG-02** — Precargar el registro y el valor publicado. Para horarios, identificar operador, ruta, sentido, parada o terminal, día y hora. Pedir qué debería decir, desde cuándo si se sabe y una explicación. Aceptar referencia, enlace o evidencia opcionales.
- [ ] **RF-SUG-05** — Permitir a un responsable consultar reportes por elemento, estado y fecha, ver originales y referencias, pedir aclaraciones y registrar decisión y motivo. Estados propuestos: recibido, en revisión, pendiente de información, aprobado, publicado, descartado y duplicado vinculado.
- [ ] Verificar el contrato con la otra parte de la entrega (RF-SUG-06).

### PI-14 · Perfil, rangos y misiones

Depende de DB-01, PI-01, PI-05, PI-06.

- [ ] Verificar que los datos reales de V3 y V4 se distingan de las misiones antiguas sin código. No presentar ejemplos fijos como progreso real.
- [ ] **RF-PER-01** — Mostrar datos del perfil propio con identidad autenticada tanto por Google como por correo. Permitir reintento y carga independiente de perfil, misiones, historial y sitios. Un fallo en una sección debe distinguirse de una cuenta con cero registros.
- [ ] **RF-PER-02** — Guardar y recuperar el avatar prediseñado y mostrar una imagen de perfil existente. La interfaz anuncia como futura la opción de subir foto. Completar selección, envío y persistencia si el usuario debe cargarla desde la web.
- [ ] **RF-PER-03** — Mostrar XP total, rango, icono animal y avance dentro del nivel. Con 499 XP mostrar nivel 1 y 499/500. Con 500, nivel 2 y 0/500. Con 550, nivel 2 y 50/500. Definir presentación del último rango. El cálculo actual de la barra se satura tras los primeros 500 XP.
- [ ] Verificar el contrato con la otra parte de la entrega (RF-DAT-08, RF-MIS-01).

### PI-16 · Check-in, QR y fotos privadas

Depende de DB-01, PI-04, PI-06, PI-14.

- [ ] **SOC-01** · Completar RF-VIS-03 en MissionList y MisionModal. Ofrecer vista previa, reemplazo y reintento con la misma clave. Mostrar solo XP confirmada. Una evidencia aceptada sigue privada hasta SOC-02.
- [ ] **RF-VIS-02** — Escanear el QR físico, identificar el lugar en el servidor y mostrar resultado y recompensa confirmados. Actualmente el modal puede generar un código aleatorio y el backend ya tiene un servicio de escaneo con espera entre recompensas. Acordar cómo se combinan QR y GPS en una misma visita.
- [ ] **RF-VIS-03** — Para misiones de foto vigentes, tomar o elegir una imagen, enviarla y asociarla a la misión y al lugar si aplica. Definir el criterio de aceptación de la evidencia. Previsualizar una foto en el teléfono no debe bastar para acreditar XP.
- [ ] Verificar el contrato con la otra parte de la entrega (RF-VIS-01).

### PI-17 · Actividad e historial de XP

Depende de PI-07, PI-08, PI-10, PI-14, PI-15, PI-16.

- [ ] **RF-MIS-04** — Conectar en las pantallas reales los eventos de avatar y perfil, favoritos, búsqueda de lugar desde tres caracteres, apertura de ficha, filtros y recentrado de mapa, consulta y mapa de bus, ferry, apertura, filtro y búsqueda de noticias. Añadir foto o QR si el catálogo elegido los usa. El servidor valida acción y referencia y genera el evento de check-in tras aceptarlo.
- [ ] Verificar el contrato con la otra parte de la entrega (RF-PER-04).

### PI-18 · Misiones diarias y por nivel

Depende de PI-02, PI-14, PI-15, PI-16.

- [ ] **RF-MIS-07** — Integrar las cinco diarias en el perfil con barra, valor actual/meta, recompensa y cuenta regresiva. Al llegar a cero o volver del segundo plano se solicita el día correcto. Si falla, aparece «Reintentar» y el resto del perfil sigue disponible. Hoy el componente contiene cinco ejemplos fijos y no está montado en el perfil revisado.
- [ ] **RF-MIS-08** — Mostrar por nivel detalle, filtros «Todas/Pendientes», progreso y estado. Avisar XP o subida de nivel solo al confirmarlos el servidor. Un fallo al registrar actividad pasiva permite seguir navegando. Una acción explícita, como enviar evidencia, muestra el resultado real.

### PI-20 · Pruebas de la web

Depende de PI-03, PI-04, PI-06, PI-07, PI-08, PI-10, PI-12, PI-14, PI-16, PI-17, PI-18.

- [ ] Aceptar la base web responsive con los datos validados por PI-19. Probar evidencia privada antes de iniciar Comunidad. Repetir el recorrido social en SOC-07 y la validación móvil al final.
- [ ] **RF-ION-01** — Migrar todos los recorridos del usuario. Desde la versión web se puede abrir registro, ingreso, retorno de Google, recuperación, mapa, detalle de lugar, buses, ferry, noticias, perfil, misiones y sugerencias. Cada recorrido termina dentro de la nueva aplicación salvo el trámite previsto con un proveedor externo.

### SOC-02 · Crear publicaciones

Depende de PI-06, PI-14, PI-16 (SOC-01), PI-17, PI-18, PI-20.

- [ ] Cerrar conserva la evidencia privada. Confirmar, cancelar y reintentar sin reenviar la misión. Permitir al autor retirar su post y comprobar que conserva los puntos.

### SOC-03 · Muro de la comunidad

Depende de PI-06, PI-14, PI-20. Acordar el modelo con SOC-02 al inicio e integrar después de su migración.

- [ ] Probar con dos cuentas, carga, vacío, reintento, paginación y regreso al mapa. Conservar filtros y posición. Excluir fotos privadas de la caché PWA y limpiar estado al salir.

### SOC-04 · Me gusta

Depende de SOC-02, SOC-03.

- [ ] Probar doble clic, teclado, fallo de red y recarga. Restaurar el valor confirmado ante error.

### SOC-05 · Comentarios

Depende de SOC-02, SOC-03.

- [ ] Conservar borrador ante fallo, evitar envíos duplicados, actualizar contador y comprobar límites de longitud.

### SOC-06 · Compartir publicaciones

Depende de SOC-03, PI-03, PI-04.

- [ ] Probar desde otra cuenta, sesión cerrada, cancelación, portapapeles denegado y post retirado. Nunca compartir una URL temporal.

### SOC-07 · Denuncias y moderación

Depende de SOC-02, SOC-03, SOC-04, SOC-05.

- [ ] Permitir denunciar publicaciones o comentarios por motivo. Mostrar confirmación y bandeja de revisión solo al rol autorizado.
- [ ] Probar con autor, denunciante y moderador. Verificar retiro y restauración en muro, detalle y enlace. Adjuntar recorrido completo SOC-01 a SOC-07 antes del lanzamiento web.

### MOV-01 · Probar la web en celulares

Depende de PI-20, SOC-06, SOC-07.

- [ ] Adjuntar evidencias por tamaño. Sin desbordes, controles tapados ni XP repetida al interrumpir una carga.

### MOV-02 · Revisar avisos del APK

Depende de PI-20, SOC-06, SOC-07.

- [ ] Distinguir instalación externa, Play Protect, firma y permisos de ejecución. Registrar si falta el proyecto. Mantener protecciones habilitadas.

### MOV-03 · Elegir la tecnología móvil

Depende de MOV-01, MOV-02.

- [ ] Documentar costo y decisión con pruebas de cámara, enlaces, compartir y sesión. Si se elige Ionic, comprobar paridad de los recorridos RF-ION antes de empaquetar.

### MOV-04 · Probar la instalación en Android

Depende de MOV-03 · condicionado a distribuir APK.

- [ ] Probar instalación limpia y actualización cuando exista una versión anterior compatible. Registrar verificación, permisos y enlaces sin publicar en la tienda. Si se conserva solo PWA, registrar la decisión y aplazar el APK.

</details>

## Para más adelante

El chat privado queda fuera del tablero actual. Antes de programarlo hay que definir consentimiento, bloqueo, denuncias, privacidad y borrado de mensajes.
