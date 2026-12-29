# Meaple · Comunidad

Ampliación propuesta para PI-16 y PI-18. Se mantiene el inventario de 62 requisitos como referencia. La marca y las plantillas de entorno ya están en el código local. Los tickets sociales quedan pendientes. Ver también docs/meaple-comunidad-api.md en el repositorio del backend.

## Experiencia en PC

En el mapa, Laura abre la ficha de un lugar y consulta fotos recientes de la comunidad. Desde Perfil completa una misión fotográfica. Al recibir la confirmación de sus puntos puede elegir «Publicar en Comunidad», agregar «El atardecer se ve mejor desde el muelle» y revisar qué lugar y alias se mostrarán. Si cierra el diálogo, la evidencia permanece privada.

En la barra principal, Comunidad abre /comunidad sin recargar la aplicación. Para escritorio se propone una columna de filtros por lugar, un muro central de hasta 680 px y una columna con las misiones disponibles. En pantallas estrechas los filtros pasan arriba y las misiones quedan accesibles desde Perfil. El mapa y Noticias mantienen sus funciones.

## Orden de trabajo y aceptación

| Ticket | Cambio en React | Cómo comprobarlo |
|---|---|---|
| SOC-01 | Integrar Perfil → MissionList → MisionModal con la subida privada. Hoy el código de misión puede activar soloConsulta y la previsualización no se envía. Distinguir acción disponible de consulta según el servidor. | Elegir, reemplazar y previsualizar una foto. Mostrar progreso, rechazo o reintento. Al recargar se conserva la XP confirmada una sola vez. |
| SOC-02 | Tras la aceptación, ofrecer «Guardar como privada» por defecto y «Publicar en Comunidad». Desde PlaceModal admitir también una publicación del lugar con texto o foto independiente, sin XP. | Mostrar vista previa con alias, lugar y audiencia de usuarios registrados. Cancelar nunca publica. Reintentar una publicación no vuelve a enviar la misión. |
| SOC-03 | Agregar rutas protegidas /comunidad y /comunidad/:id en App, acceso en Navbar y «Ver publicaciones» en cada ficha. | Dos cuentas ven el mismo contenido publicado. Filtrar por lugar, cargar más sin duplicar, volver al mapa conservando selección. Mostrar carga, vacío, error y reintento. |
| SOC-04 | Botón Me gusta con estado accesible y contador por publicación. | Doble clic o mala conexión no duplica votos. Revertir el cambio visual ante error y sincronizar al recargar. |
| SOC-05 | Abrir comentarios, paginar, agregar texto y eliminar el propio. | Impedir envíos vacíos o de más de 500 caracteres. Mostrar texto como texto plano y conservar borrador si falla. |
| SOC-06 | Compartir el enlace permanente mediante el menú del dispositivo o copiar enlace por HTTPS. | Otra persona inicia sesión y vuelve al post. Si se retiró, mostrar «Publicación no disponible». Nunca copiar el enlace temporal de la imagen. |
| SOC-07 | Menú para retirar contenido propio, denunciar publicaciones o comentarios y revisar denuncias según rol. | La segunda cuenta deja de ver el contenido oculto. El autor conserva su progreso. Exigir moderación antes del lanzamiento. |

Probar a 1440, 1024, 768, 390 y 360 px, con teclado y zoom. Evitar desplazamiento horizontal, recorte de fotos y botones superpuestos. Reservar espacio para imágenes y cargar miniaturas bajo demanda. Excluir respuestas privadas y fotos firmadas de la caché persistente de la PWA. Vaciar el estado privado al cerrar sesión.

## Configuración y cambio de nombre

1. En desarrollo copiar .env.example a .env.local. Configurar VITE_API_URL con la raíz de la API terminada en /api/v1. El valor predeterminado del código apunta a la API de producción en lacasablanca. Usar una API de pruebas durante el desarrollo.
2. Configurar VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY del mismo proyecto que usa Java. VITE_WHATSAPP_NUMBER y VITE_MIBUS_URL corresponden a los enlaces de contacto y buses. Todo valor VITE_ es visible en el navegador. La subida propuesta pasa por Java y no requiere una clave privilegiada en React.
3. Reiniciar Vite con npm run dev. Para Vercel definir los valores por entorno y recompilar. Verificar npm run build, el título, el manifiesto, el ícono instalado, el registro, la recuperación y el texto del contacto.
4. Si se cambia de dominio, provisionar primero el nuevo destino HTTPS. Agregarlo a CORS, FRONTEND_URL, Site URL y redirecciones de Supabase, incluida /auth/callback. Revisar OAuth, correo, enlaces compartidos y reglas SPA. Probar ambos dominios antes de retirar el anterior. Un cambio de origen puede requerir volver a iniciar sesión e instalar la PWA.
5. Conservar por ahora rutas locales, repositorios, paquete Java, migraciones históricas y dominios operativos. Coordinar después los cambios de remotos, CI, alojamiento y enlaces de tickets. No hay valores de producción verificados en esta copia.

## Futuro · Chat privado

Separar del muro. Antes de implementarlo, definir quién puede iniciar una conversación, solicitudes de contacto, bloqueo, denuncias, conservación y borrado. Modelar conversaciones, participantes y mensajes con autorización por participante en cada lectura, envío y suscripción. Probar acceso cruzado, reconexión, spam y notificaciones sin contenido sensible. No requiere introducir WebSocket para el muro.

## Última prioridad · Móvil y APK

1. **MOV-01** Validar primero el diseño responsive en la PWA. Probar galería y cámara, cancelación de permisos, teclado, rotación, segundo plano y reintento sin duplicar XP.
2. **MOV-02** Localizar el proyecto que genera el APK y registrar el mensaje exacto. Esta rama contiene React/Vite y una PWA. No se encontró configuración de Capacitor ni proyecto Gradle. Distinguir instalación desde otra fuente, Play Protect, firma incompatible y permisos durante el uso.
3. **MOV-03** Mantener React y evaluar Capacitor para empaquetar la web cuando se necesite Android. Ionic puede aportar componentes si se mantiene PI-02. Reservar Kotlin para una integración nativa que lo justifique. No hace falta reconstruir la app desde el APK.
4. **MOV-04** Antes de distribuir, comprobar identificador de aplicación, firma de lanzamiento, custodia de la clave y aumento de versionCode. Probar actualización sobre la instalación previa, enlaces, compartir y permisos mínimos. Para Google Play preparar la distribución y revisar requisitos vigentes de verificación, privacidad y contenido generado por usuarios. Cambiar de lenguaje no elimina avisos por la fuente de instalación.

[Distribución Android](https://developer.android.com/distribute/marketing-tools/alternative-distribution) · [Verificación de desarrolladores](https://developer.android.com/developer-verification/guides)
