# Meaple · Requisitos funcionales pendientes

**Inventario del 3 de diciembre de 2026.** Alcance revisado: aplicación actual, migración completa del cliente a Ionic y ciclo de corrección de la información pública. Esta es una propuesta de trabajo para el equipo. La evidencia corresponde al código local y a las especificaciones. La configuración productiva de Supabase, el contenido real de la base, la entrega de correo y los dispositivos de destino quedan por comprobar.

**62 entradas de trabajo** · 22 nuevas · 34 parciales · 5 de paridad · 1 decisión de acceso.

## Cómo leer el inventario

- **Nuevo** indica una función solicitada para la que no se identificó un flujo completo en los dos repositorios. **Parcial** indica que hay piezas aprovechables y una brecha concreta. **Paridad** identifica una función actual que debe seguir disponible en Ionic y probarse allí. **Decisión** indica que el alcance o dos fuentes se contradicen.
- Los códigos originales se conservan en la sección de trazabilidad. Los códigos nuevos son identificadores de trabajo. Las decisiones de diseño propuestas, como el formato del archivo de importación, el umbral para priorizar sugerencias y el canal del revisor, quedan abiertas.
- Se toma Ionic React como punto de partida para migrar las pantallas existentes. Spring Boot, PostgreSQL/Supabase y n8n mantienen sus responsabilidades. La versión web y PWA figura en la especificación vigente. Android e iOS deben acordarse por separado para efectos de distribución y pruebas físicas.

## 1. Aplicación completa en Ionic

| ID | Estado | Requisito y prueba de aceptación |
|---|---|---|
| RF-ION-01 | Nuevo | Migrar todos los recorridos del usuario. Desde la versión Ionic se puede abrir registro, ingreso, retorno de Google, recuperación, mapa, detalle de lugar, buses, ferry, noticias, perfil, misiones y sugerencias. Cada recorrido termina dentro de la nueva aplicación salvo el trámite previsto con un proveedor externo. |
| RF-ION-02 | Parcial | Mantener la navegación como aplicación de una página. Desde Mapa abrir Perfil y volver conserva la búsqueda y la posición. Atrás cierra primero el detalle abierto y después vuelve a la pantalla anterior. El acceso directo por URL reconstruye la pantalla correspondiente. |
| RF-ION-03 | Nuevo | Abrir en el destino correcto los enlaces de confirmación, recuperación y retorno de Google. Probar con la aplicación abierta y cerrada, y con el sitio web cuando la app esté ausente. Un enlace vencido ofrece solicitar otro. |
| RF-ION-04 | Nuevo | Adaptar GPS, cámara, galería y lectura QR a las plataformas elegidas. Probar conceder permiso, denegarlo, cancelarlo y reactivarlo. El usuario conserva acceso a las funciones que puede usar sin ese permiso. |
| RF-ION-05 | Paridad | Conservar la experiencia al volver de una reserva, del correo o del segundo plano. El usuario regresa a la pantalla prevista con su sesión y selección vigentes. La versión web sigue permitiendo instalación como PWA. |
| RF-ION-06 | Paridad | Distinguir carga, lista vacía, desconexión y error en cada pantalla que consulta el servidor. «Reintentar» recupera solo la sección afectada. Un horario o una misión de ejemplo jamás se presenta como dato vigente. |

## 2. Registro, verificación, recuperación y sesiones

| ID | Estado | Requisito y prueba de aceptación |
|---|---|---|
| RF-AUT-01 | Parcial | Registrar con nombre, correo y contraseña y mostrar «Revisá tu correo» y permitir reenvío. Antes de confirmar, el perfil permanece protegido. Después, el usuario entra a la misma cuenta y se crea un único perfil, incluso si reintenta. Definir cómo tratar cuentas existentes. |
| RF-AUT-02 | Parcial | Al ingresar con correo y contraseña, exigir que el correo ya esté confirmado. Una cuenta pendiente ve el aviso y el reenvío. Una confirmada entra directamente con su contraseña en ingresos posteriores, incluido un dispositivo nuevo. La confirmación se pide una sola vez al registrar la cuenta. Verificar por separado el retorno de Google y la correspondencia de su identidad con el perfil. |
| RF-AUT-03 | Parcial | Solicitar recuperación desde «Olvidé mi contraseña». La app muestra la misma respuesta para un correo registrado y uno desconocido. En una cuenta de prueba registrada llega al buzón el enlace correcto y se abre en web o en Ionic. Permitir nueva solicitud con límite de frecuencia. |
| RF-AUT-04 | Parcial | Exigir prueba de control del correo antes de guardar la clave nueva. El backend ya genera y comprueba un token firmado con vencimiento y marca su uso. Probar enlace válido, ausente, vencido, reutilizado y dos confirmaciones simultáneas. Solo un cambio debe aplicarse y el usuario debe poder pedir otro enlace si falla. |
| RF-AUT-05 | Parcial | Completar el cambio de credencial en la cuenta correcta. La nueva clave permite entrar, la anterior deja de servir y se aplica la política acordada para las sesiones abiertas. Un fallo de entrega o actualización proporciona una vía de recuperación. |
| RF-SES-01 | Parcial | Mantener la sesión de la misma cuenta al renovarla. Con correo/clave y con Google, probar renovación a menos de 60 s del vencimiento, un solo reintento ante 401, expiración definitiva y cierre de sesión desde Perfil. Volver atrás tras cerrar sesión protege los datos privados. |
| RF-ACC-01 | Decisión | Acordar y aplicar la matriz de acceso de visitante, usuario y revisor. La especificación original protege casi todas las rutas y la interfaz actual abre varias al público. Probar ingreso por menú, enlace directo y API. La decisión también debe indicar si el visitante puede reportar errores y qué correo se le solicita. |

**Por qué son tres flujos distintos.** Hoy el registro intenta iniciar sesión inmediatamente y el proveedor de desarrollo autoconfirma el correo. La recuperación tiene pantallas, servicio de correo y token en el backend. La presencia de ese código deja pendiente verificar que el mensaje llegue y que el enlace abra correctamente. La decisión del equipo en esta revisión es confirmar el correo una vez al registrarse. El ingreso habitual de una cuenta confirmada usa correo y contraseña. Recuperar la clave inicia una verificación separada por correo.

## 3. Inserción y mantenimiento de datos reales

| ID | Estado | Requisito y prueba de aceptación |
|---|---|---|
| RF-DAT-01 | Parcial | Permitir a una persona autorizada cargar, corregir y retirar registros de catálogo. Cubrir categorías, lugares, operadores, rutas, horarios, noticias y eventos. Existen operaciones parciales de API. El equipo puede elegir API, importador o interfaz para la edición según su operación. |
| RF-DAT-02 | Nuevo | Hacer repetible la carga inicial y las actualizaciones en lote. Proponer archivo tabular o carga equivalente. Validar campos, relaciones, coordenadas, sentidos, fechas, horas y enlaces antes de publicar. El resultado identifica filas creadas, actualizadas y rechazadas con motivo. Repetir la entrada mantiene los mismos registros. |
| RF-DAT-03 | Nuevo | Registrar fuente, referencia consultable, fecha de comprobación y vigencia al publicar un dato. Una corrección futura entra en vigor en la fecha indicada y se puede identificar la versión anterior y a quien aprobó la nueva. |
| RF-DAT-04 | Parcial | Poblar el directorio de Puntarenas con categorías reales, nombres, descripción, coordenadas, horario de atención, fotos e indicaciones disponibles. Una ficha importada se encuentra en el buscador y el marcador y muestra los mismos datos en ambas vistas. |
| RF-DAT-05 | Parcial | Cargar operadores, terminales, rutas de bus en ambos sentidos, paradas, salidas, llegadas y excepciones de calendario verificadas. Un horario queda asociado a la ruta, sentido, servicio y día correctos. Un trayecto sin servicio se identifica como tal. |
| RF-DAT-06 | Parcial | Cargar los servicios de ferry con origen, destino, terminal, operador, salidas, duración, días, excepciones y enlace de compra o tarifas cuando exista. Se verifican por separado los dos sentidos de Paquera y Playa Naranjo contra sus fuentes. |
| RF-DAT-07 | Parcial | Cargar noticias y eventos con título, categoría, fecha, contenido y fuente, e imagen, vigencia y destacado cuando correspondan. Una noticia publicada aparece en la app y un evento contiene la fecha en que ocurre. |
| RF-DAT-08 | Parcial | Cargar rangos, umbrales, iconos de animales, misiones, relaciones con lugares y códigos QR válidos. Una instalación limpia y otra actualizada producen los mismos códigos únicos. Los lugares de una misión existen antes de activarla. |
| RF-DAT-09 | Nuevo | Verificar la cobertura del lanzamiento por zona, operador y sentido. El equipo puede distinguir datos verificados, pendientes y retirados y ver qué secciones todavía carecen de datos. La cantidad de registros y las fuentes reales se acuerdan con el equipo. |

El repositorio incluye una semilla local de demostración y una migración de misiones. El volumen de datos productivos no se puede inferir de esos archivos.

## 4. Mapa, directorio, transporte y noticias

| ID | Estado | Requisito y prueba de aceptación |
|---|---|---|
| RF-MAP-01 | Paridad | Abrir el mapa en Puntarenas (9.976, −84.833, zoom 14), con marcador personalizado y color consistente para al menos ocho categorías. Tocar marcador centra el mapa y abre la tarjeta. «Ver más» abre la ficha con fotos, horario e indicaciones disponibles. |
| RF-MAP-02 | Paridad | Buscar por nombre sin distinguir mayúsculas, mostrar hasta cinco sugerencias, filtrar por una categoría, activar favoritos y limpiar filtros. Lista y mapa deben coincidir, incluso con cero resultados. La lista arranca con 20 sitios y agrega 20 por pulsación. |
| RF-MAP-03 | Parcial | Mostrar y recentrar la posición real del usuario cuando concede permiso, actualizar su ubicación con la identidad correcta cuando corresponda, recordar una denegación y ofrecer reactivación voluntaria. Un visitante puede explorar conforme a la matriz de acceso. |
| RF-MAP-04 | Parcial | Mantener los favoritos coherentes al marcar desde tarjeta o ficha y descartar sitios retirados. Conservarlos entre sesiones con el alcance acordado. Hoy hay almacenamiento local. Acordar si los favoritos de lugares, buses y ferry también acompañan a la cuenta entre dispositivos. |
| RF-BUS-01 | Parcial | Entregar rutas con sus horarios en el formato consumido por Ionic. La pantalla actual pide la ruta general y el servidor también ofrece una consulta específica con horarios. Probar origen, destino, servicio, salida, llegada, día hábil, sábado y domingo/feriado con datos reales. |
| RF-BUS-02 | Parcial | Abrir el trayecto geográfico de la ruta seleccionada, sus paradas ordenadas y el sentido. La pantalla principal presenta un esquema de paradas. Si solo se dispone de origen y destino, el usuario debe saber que el recorrido exacto está pendiente. |
| RF-FER-01 | Parcial | Mostrar por sentido y día la salida, duración y días de operación reales. Revisar el contrato de la lista de ferry, que omite campos necesarios, y las horas fijas de respaldo. Un cambio aprobado se refleja tanto en la lista como en «Próxima salida». |
| RF-FER-02 | Paridad | Abrir la reserva o la tarifa oficial de la ruta elegida cuando exista y poder volver a la app. Las próximas salidas de buses y ferry se calculan en la hora de Costa Rica, incluidos cambio de día y feriados. |
| RF-NOT-01 | Parcial | Consultar y buscar noticias por título o descripción, incluyendo destacadas y descripciones vacías. La corrección de descripciones nulas está en cambios locales y la búsqueda actual excluye las destacadas. Una búsqueda por el título de la destacada debe encontrarla. |
| RF-NOT-02 | Parcial | Conservar las categorías Todas, Eventos, Noticias, Ferry y Turismo, la tarjeta destacada y las fechas en español de Costa Rica. Abrir o expandir una noticia mediante una acción identificable. Acordar cómo se muestran los eventos registrados por separado para que aparezcan una sola vez. |

## 5. Perfil, misiones, visitas y recompensas

| ID | Estado | Requisito y prueba de aceptación |
|---|---|---|
| RF-PER-01 | Parcial | Mostrar datos del perfil propio con identidad autenticada tanto por Google como por correo. Permitir reintento y carga independiente de perfil, misiones, historial y sitios. Un fallo en una sección debe distinguirse de una cuenta con cero registros. |
| RF-PER-02 | Parcial | Guardar y recuperar el avatar prediseñado y mostrar una imagen de perfil existente. La interfaz anuncia como futura la opción de subir foto. Completar selección, envío y persistencia si el usuario debe cargarla desde Ionic. |
| RF-PER-03 | Parcial | Mostrar XP total, rango, icono animal y avance dentro del nivel. Con 499 XP mostrar nivel 1 y 499/500. Con 500, nivel 2 y 0/500. Con 550, nivel 2 y 50/500. Definir presentación del último rango. El cálculo actual de la barra se satura tras los primeros 500 XP. |
| RF-MIS-01 | Parcial | Consolidar el catálogo por nivel en servidor y cliente. Una cuenta nueva ve el nivel 1. Al subir conserva las pendientes anteriores. La base y la UI coinciden en título, instrucciones, código, evento, meta y XP. Resolver la divergencia de catálogos que se detalla abajo. |
| RF-MIS-02 | Parcial | Seleccionar y guardar cinco diarias del grupo de 15, iguales para todos los niveles y cuentas. Cambian a medianoche de Costa Rica, excluyen las cinco de ayer y admiten como máximo una de tipo visita según el catálogo aprobado. Dos solicitudes iniciales simultáneas deben obtener el mismo conjunto. |
| RF-MIS-03 | Parcial | Validar la acción en el servidor, actualizar el progreso y acreditar XP una sola vez. Una misión de nivel paga una vez por usuario y una diaria una vez por usuario y fecha. Dos peticiones simultáneas producen un solo abono y el saldo persiste al volver a abrir el perfil. |
| RF-MIS-04 | Parcial | Conectar en las pantallas reales los eventos de avatar y perfil, favoritos, búsqueda de lugar desde tres caracteres, apertura de ficha, filtros y recentrado de mapa, consulta y mapa de bus, ferry, apertura, filtro y búsqueda de noticias. Añadir foto o QR si el catálogo elegido los usa. El servidor valida acción y referencia y genera el evento de check-in tras aceptarlo. |
| RF-MIS-05 | Parcial | Contar solo acciones desde el desbloqueo. Aplicar meta, referencia distinta, categoría, fecha o lista de lugares según cada misión. Una referencia repetida no suma dos veces cuando se piden sitios distintos. Conservar el límite documentado de 60 eventos por usuario por minuto. |
| RF-MIS-06 | Nuevo | Calcular la racha con la primera diaria completada de cada día y los acumulados definidos por el catálogo. Al perder un día se interrumpe la racha. La renovación descarta progreso diario pendiente y conserva XP e historial ganados. |
| RF-MIS-07 | Parcial | Integrar las cinco diarias en el perfil con barra, valor actual/meta, recompensa y cuenta regresiva. Al llegar a cero o volver del segundo plano se solicita el día correcto. Si falla, aparece «Reintentar» y el resto del perfil sigue disponible. Hoy el componente contiene cinco ejemplos fijos y no está montado en el perfil revisado. |
| RF-MIS-08 | Parcial | Mostrar por nivel detalle, filtros «Todas/Pendientes», progreso y estado. Avisar XP o subida de nivel solo al confirmarlos el servidor. Un fallo al registrar actividad pasiva permite seguir navegando. Una acción explícita, como enviar evidencia, muestra el resultado real. |
| RF-VIS-01 | Parcial | Ofrecer «Hacer check-in» desde la ficha. El servidor acepta a 50 m o menos con precisión de 100 m o mejor y permite uno por usuario, lugar y día de Costa Rica. Probar los límites y el día siguiente. Una visita aceptada aparece en historial y sitios visitados. |
| RF-VIS-02 | Parcial | Escanear el QR físico, identificar el lugar en el servidor y mostrar resultado y recompensa confirmados. Actualmente el modal puede generar un código aleatorio y el backend ya tiene un servicio de escaneo con espera entre recompensas. Acordar cómo se combinan QR y GPS en una misma visita. |
| RF-VIS-03 | Parcial | Para misiones de foto vigentes, tomar o elegir una imagen, enviarla y asociarla a la misión y al lugar si aplica. Definir el criterio de aceptación de la evidencia. Previsualizar una foto en el teléfono no debe bastar para acreditar XP. |
| RF-PER-04 | Parcial | Mostrar en el historial misión o visita, fecha y XP acreditado. En «Sitios visitados» mostrar los lugares efectivamente confirmados. Una recompensa acreditada desde Ionic debe coincidir en historial, XP total y rango tras recargar. |

### Discrepancia que afecta al catálogo y a la progresión

La especificación del 6 de noviembre detalla 30 misiones en los tres primeros niveles más 15 diarias, pide de 8 a 15 misiones y al menos 600 XP por nivel, y deja abiertos los niveles posteriores. El requisito local del 27 de noviembre adopta 40 de nivel más 15 diarias. Además, algunas misiones con el mismo código cambiaron de acción. Por ejemplo, N1-01 es elegir avatar en el documento y abrir el perfil en la migración. La composición del grupo diario también cambió.

| Nivel | Misiones en la migración | XP que suman sus filas | Diferencia respecto de la regla original |
|---|---:|---:|---|
| 1 | 10 | 450 | Faltan 150 XP para el mínimo de 600. Sus misiones de nivel, por sí solas, tampoco alcanzan el primer salto de 500. |
| 2 | 10 | 570 | Faltan 30 XP. |
| 3 | 10 | 980 | Cumple cantidad y mínimo de XP. |
| 4 | 5 | 470 | Está bajo el mínimo de 8 misiones y de 600 XP. |
| 5 | 5 | 870 | Está bajo el mínimo de 8 misiones. |

Antes de cambiar recompensas hay que elegir catálogo y política para las cuentas con progreso previo. Si se conserva la «Ruta del puerto» del documento, faltan los cuatro lugares concretos. Si se conserva el catálogo de la migración, sus misiones de foto, QR y racha necesitan reglas propias verificables.

## 6. Sugerencias, correcciones y comunicación por correo

| ID | Estado | Requisito y prueba de aceptación |
|---|---|---|
| RF-SUG-01 | Nuevo | Incorporar «Reportar un error» junto al horario de bus o ferry y en la ficha de lugar o noticia. Añadir «Sugerencias» para información faltante, lugares nuevos u otra observación. El formulario actual de registro de negocios abre WhatsApp. |
| RF-SUG-02 | Nuevo | Precargar el registro y el valor publicado. Para horarios, identificar operador, ruta, sentido, parada o terminal, día y hora. Pedir qué debería decir, desde cuándo si se sabe y una explicación. Aceptar referencia, enlace o evidencia opcionales. |
| RF-SUG-03 | Nuevo | Guardar cada reporte con identificador, fecha, origen, contacto según política y estado. Confirmar recepción en la app. Dos pulsaciones o un reintento del mismo envío crean un caso. Los testimonios de personas distintas se conservan individualmente. |
| RF-SUG-04 | Nuevo | Notificar al buzón responsable por correo con número de caso, registro y enlace de revisión. Enviar acuse y resolución al remitente cuando deje un correo para seguimiento. Si falla el correo, conservar el reporte y reintentar la entrega. |
| RF-SUG-05 | Nuevo | Permitir a un responsable consultar reportes por elemento, estado y fecha, ver originales y referencias, pedir aclaraciones y registrar decisión y motivo. Estados propuestos: recibido, en revisión, pendiente de información, aprobado, publicado, descartado y duplicado vinculado. |
| RF-SUG-06 | Nuevo | Aplicar una corrección aprobada solo al registro, sentido y vigencia que correspondan. Mostrar el cambio en la app, conservar la versión anterior y vincular las sugerencias. Permitir al responsable corregir o retirar una publicación equivocada. |
| RF-SUG-07 | Nuevo | Permitir seguimiento privado con número de caso. El remitente puede aportar una aclaración y conocer el resultado. El correo de los informantes queda fuera de las pantallas públicas y de los mensajes grupales. |

## 7. Flujo n8n para interpretar peticiones similares

| ID | Estado | Requisito y prueba de aceptación |
|---|---|---|
| RF-N8N-01 | Nuevo | Procesar cada reporte guardado con identificador estable. Si n8n se detiene, el formulario sigue recibiendo reportes. Al volver, el flujo procesa los pendientes una vez. El formulario es el canal de entrada propuesto. Leer también un buzón de entrada requeriría acordarlo. |
| RF-N8N-02 | Nuevo | Interpretar texto libre y extraer tipo de problema, operador, ruta, sentido, día, hora publicada, hora propuesta, vigencia y referencias. Conservar el original. Si falta un dato o hay dos rutas compatibles, señalar exactamente qué hace falta aclarar. |
| RF-N8N-03 | Nuevo | Normalizar nombres, fechas y horas y buscar coincidencias con el catálogo. Reconocer variantes de nombres, distinguir a. m./p. m. e ida/regreso. Mantener las opciones separadas cuando la evidencia admite más de una coincidencia. |
| RF-N8N-04 | Nuevo | Agrupar por entidad, sentido, día, franja, vigencia y cambio propuesto. Conservar autores y evidencias de forma privada. Contabilizar por separado reportes independientes y reenvíos. Permitir que el revisor una o separe grupos y vea reportes contradictorios. |
| RF-N8N-05 | Nuevo | Reunir el dato actualmente publicado, enlaces aportados y fuentes autorizadas disponibles del operador. Guardar referencia, fecha de consulta y qué respalda o contradice cada fuente. Identificar fuentes inaccesibles y valores sin evidencia. |
| RF-N8N-06 | Nuevo | Preparar para revisión un resumen con número de reportes independientes, coincidencias, contradicciones, valor actual y cambio sugerido. Priorizar recurrencias según una regla acordada. Propuesta: una persona autorizada decide qué se publica, incluso cuando todos los mensajes coinciden. |
| RF-N8N-07 | Nuevo | Enviar al revisor un aviso por grupo o un resumen según la regla elegida. Un testimonio nuevo actualiza el expediente. Registrar a quién se avisó y qué versión revisó. |
| RF-N8N-08 | Nuevo | Registrar fallos de interpretación, consulta de fuentes o envío de correo. Permitir reintento y revisión manual. Reprocesar un lote conserva un expediente por incidencia y una publicación por decisión. |

**Caso de aceptación con datos ficticios.** Tres personas dicen que el sábado el bus de Puntarenas a Esparza pasó de las 6:00 a las 6:30 a. m. Una cuarta reporta esa hora para Esparza a Puntarenas. El sistema debe guardar cuatro reportes y formar dos expedientes por sentido. El primer expediente reúne los tres testimonios, el valor publicado y la referencia del operador. Si otro mensaje propone las 6:45, el revisor ve el desacuerdo. Si aprueba las 6:30 con vigencia el próximo sábado, solo cambia esa salida desde esa fecha. Las personas que dejaron contacto reciben el resultado. Reejecutar el flujo conserva una sola corrección.

## Trazabilidad con los requisitos originales

La especificación general contiene **49 RF**. La de misiones añade **8 RF de interfaz** y reglas de negocio. Los requisitos con implementación web aparecen como paridad o cierre parcial. El índice preserva la numeración original.

| Requisitos de origen | Dónde se cierran o comprueban |
|---|---|
| RF-AU-01 a RF-AU-03 | AUT-01/02, ION-01/03 y SES-01 cubren registro, ingreso y Google. |
| RF-AU-04 a RF-AU-08 | ACC-01, AUT-03/04/05 y SES-01 cubren acceso, vigencia, recuperación, salida y renovación. |
| RF-NV-01 | ION-01/02/05 cubren el logo, los cinco accesos de la barra, la navegación y el retorno. |
| RF-MA-01 a RF-MA-09 | MAP-01/03 y DAT-04 cubren centro, marcadores, colores, detalles, ubicación y recentrado. |
| RF-DL-01 a RF-DL-08 | MAP-01/02/04 y DAT-04 cubren la carga desde el servidor, búsqueda, sugerencias, filtros, favoritos y paginación. |
| RF-BU-01 a RF-BU-04 | BUS-01/02 y DAT-05 cubren horarios, origen/destino, mapa del recorrido y calendario. |
| RF-FE-01 a RF-FE-05 | FER-01/02 y DAT-06 cubren ruta, horarios, duración, días y compra. |
| RF-NO-01 a RF-NO-05 | NOT-01/02 y DAT-07 cubren consulta, destacadas, categoría, búsqueda y fechas. |
| RF-PE-01 a RF-PE-04 | PER-01/02/03 cubren identidad, avatares y barra de experiencia. |
| RF-PE-05 a RF-PE-09 | MIS-01/03/08, VIS-01, PER-04 y SES-01 cubren catálogo, filtros, historial, visitas y salida desde perfil. |
| RF-MI-01 a RF-MI-04 | MIS-01/02/03/07/08 y PER-03 cubren diarias, detalle, pendientes y avisos. |
| RF-MI-05 a RF-MI-08 | VIS-01, MIS-04/07/08 y PER-01 cubren check-in, eventos, medianoche y fallos parciales. |
| RN-01 a RN-03, RN-10 a RN-15, RN-20 a RN-26 y RN-30 a RN-34 | PER-03, MIS-01 a MIS-08 y VIS-01 recogen reglas de nivel, dificultad creciente, XP, selección diaria, rachas y visitas. |

## Orden propuesto para trabajar uno por uno

| Entrega | Resultado que se puede demostrar | Depende de |
|---|---|---|
| 1. Ionic y cuenta | Registrar el correo, confirmarlo una vez, entrar y recuperar la clave desde un enlace recibido. Abrir Mapa y Perfil sin recargar. | Plataformas, acceso del visitante y tratamiento de cuentas existentes. |
| 2. Datos y primera ruta | Cargar un operador, una ruta con sus dos sentidos y horarios respaldados por una fuente. Consultarla en Ionic y corregirla sin duplicados. | Identificadores y fuente del operador. La preparación de datos puede empezar a la vez que la entrega 1. |
| 3. Sugerencia y correo | Reportar esa salida, recibir el correo de revisión, resolverla y ver en la app el dato correcto para su fecha de vigencia. | Primera ruta real, destinatario y responsable de revisión. |
| 4. n8n | Agrupar varios testimonios con sus referencias. Probar viaje de regreso, datos contradictorios y recuperación tras una caída temporal. | Reportes guardados y fuentes elegidas. |
| 5. Resto de pantallas y datos | Mapa, directorio, buses, ferry, noticias, eventos, favoritos y perfil pasan sus casos de uso con datos reales en las plataformas acordadas. | Contratos de datos y navegación. Puede avanzarse por módulo desde la entrega 2. |
| 6. Misiones | El usuario ve las cinco diarias, completa una acción real, recibe XP una vez y conserva su progreso. | Catálogo conciliado, identidad, lugares y acciones reales. |

**Decisiones abiertas.** Plataformas de distribución, acceso del visitante, cuentas previas, sincronización de favoritos entre dispositivos, cobertura y fuentes de cada catálogo, responsable y buzón de revisión, catálogo de misiones y reglas para fotos y QR. La confirmación única del correo al registrar ya quedó decidida. El formato de importación, la técnica de clasificación de n8n y una interfaz administrativa específica son opciones de implementación. La especificación mantiene fuera de alcance el ranking entre usuarios, las recompensas distintas de XP, las notificaciones push de misiones y el editor visual de misiones.

## Evidencia consultada

- Especificación de Requerimientos — Meaple, v1.1 de noviembre de 2026, y Especificación del sistema de misiones — Meaple, 6 de noviembre de 2026, en FrontendMeaple.
- Frontend local en 882b047 y cambios de trabajo posteriores. [Historias del proyecto](requerimientos-de-usuario.md) · [Flujo de recuperación](password-reset-flow.md) · [Perfil](../src/components/PaginaPerfil.jsx) · [Modal de misión](../src/components/MisionModal.jsx) · [Diarias](../src/components/MisionDiarias.jsx) · [Mapa](../src/components/MapaView.jsx) · [Buses](../src/components/PaginaBuses.jsx) · [Ferry](../src/components/PaginaFerry.jsx) · [Noticias](../src/components/PaginaNoticias.jsx) · [Contacto para negocios](../src/components/AboutModal.jsx).
- Backend local en c9587db. Se contrastaron los servicios y controladores de autenticación, recuperación, correo, transporte, misiones, perfil y visitas, el proveedor local de autenticación, la semilla de demostración y las migraciones V3 y V4. Los totales de XP se calcularon sobre los valores de V4.
- Referencia para la configuración de confirmación de correo: [Supabase · Password-based Auth](https://supabase.com/docs/guides/auth/passwords). La configuración de producción de Meaple queda pendiente de verificación.
