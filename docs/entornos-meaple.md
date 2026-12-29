# Meaple en esta computadora

Los comandos se ejecutan desde la carpeta del frontend, FrontendMeaple/PuertoInforma.

| Entorno | Comando | Dirección | Datos |
| --- | --- | --- | --- |
| Desarrollo local | `npm run dev` | http://localhost:5173 | Spring Boot y PostgreSQL locales |
| Supabase en línea | `npm run dev:supabase` | http://localhost:5174 | API publicada en lacasablanca y autenticación de Meaple en Supabase |

## Desarrollo local

En otra terminal, desde BackendMeaple/puertoInforma-backend, ejecutá `./scripts/local.ps1 Up` con PowerShell 7. El archivo local `.env.development.local` apunta a `http://127.0.0.1:8080/api/v1`. Si la terminal ya tiene VITE_API_URL definida, esa variable tiene prioridad. Para detener Spring usá Ctrl+C y luego `./scripts/local.ps1 Stop`.

El 24/12/2026 se cargó una copia de los catálogos públicos de categorías, operadores, lugares, rutas y horarios de Meaple desde el proyecto de Supabase registrado como PuertoInforma. Se conservaron las filas de demostración. Los QR de esa copia son locales. Los perfiles y los avances de producción quedan fuera de la copia. Las misiones siguen el catálogo de desarrollo. No hay sincronización automática en ninguna dirección. El arranque básico no habilita la autenticación local.

## Supabase en línea

No requiere Docker ni Spring local. Usá Node 24 y abrí exactamente http://localhost:5174. El proxy usa https://lacasablanca.tail808e8e.ts.net:8443/api/v1. Las operaciones de escritura, incluidos los registros de cuentas, afectan el proyecto real. Para ensayar ediciones usá el modo local.

En otra instalación, creá `.env.supabase.local` junto a package.json con VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY. La segunda variable usa una clave publicable de Supabase con prefijo sb_publishable_. Nunca pongás claves de servicio ni la contraseña de PostgreSQL en Vite.

La URL de retorno de Google para este modo es `http://localhost:5174/auth/callback`. Debe estar autorizada en Supabase. Los enlaces de recuperación dependen de FRONTEND_URL en lacasablanca. La versión de la API publicada puede diferir de la rama local. Para detener Vite usá Ctrl+C en su terminal.
