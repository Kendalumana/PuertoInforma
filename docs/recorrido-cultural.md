# Recorrido cultural de Meaple

## Primera etapa: descubrir antes de personalizar

**Objetivo:** la primera experiencia presenta el patrimonio y la vida local de Puntarenas, sin reemplazar el mapa ni obligar a los usuarios a completar una guía.

- El mapa sigue siendo la pantalla inicial, con una propuesta de valor cultural y un buscador accesible.
- La guía opcional comienza por descubrir categorías del mapa (N1-06), después conocer el perfil (N1-01) y personalizar el avatar (N1-02).
- Al empezar la guía se abre el destino del primer objetivo incompleto. Las misiones completadas no se reinician.
- No se modifica la API, los puntos, los requisitos de misiones ni el permiso de ubicación.

**Verificación:** `node --test src/api/guia.test.js`, suite completa, `npm run lint`, `npm run build`. En Android, probar una cuenta nueva y una cuenta que ya completó parte de la guía.

**Después:** conectar mejor las fichas con Comunidad y transporte, y reforzar la validación de visitas del servidor antes de ofrecer recompensas canjeables. Las promociones comerciales todavía no están disponibles.
