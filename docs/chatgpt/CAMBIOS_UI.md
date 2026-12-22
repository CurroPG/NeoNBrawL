# Neon Brawl — revisión de UI arcade

## Cómo probar

1. Descomprime esta versión en una carpeta nueva.
2. Abre `index.html` en Chrome, Edge o Firefox. No se requiere npm ni servidor.
3. Recorre menú → armería → mundos → partida; prueba las pestañas de la armería y la ficha de equipo.

Si quieres conservar el mismo progreso del navegador, sustituye los archivos de tu repositorio de trabajo (con una copia de seguridad previa) en la misma ubicación/origen desde la que lo sueles ejecutar. Abrir la copia en otra ruta puede mostrar un progreso nuevo, porque el guardado depende del almacenamiento del navegador. Se conservan las claves y el formato de localStorage.

## Archivos de esta revisión

| Archivo | Cambio |
|---|---|
| `ui-arcade.css` (nuevo) | Estilo arcade, tipografías, jerarquía, tarjetas, estados, responsive y ajustes de overlays. Se carga después del CSS original. |
| `index.html` | Menú con botones nativos, wordmark, armería, cofres y récord local. |
| `js/main.js` | Presentación dinámica de mundos, contador de cofres, preview del héroe y fondo animado en pantallas de navegación. |
| `js/ui/gear.js` | Tarjetas de inventario con nombre y rareza visibles. |
| `js/i18n.js` | Textos de las interfaces en los dos idiomas existentes, con mensajes más breves. |
| `tools/ui-smoke-test.cjs` (nuevo) | Prueba de humo reproducible con Node.js. |
| `public/fonts/` (nuevo) | Barlow Condensed y DM Sans, fuentes locales con licencias SIL OFL incluidas. |

Se han conservado `style.css`, los assets del juego, el equilibrio, las estadísticas internas, los enemigos, los controles y las reglas de progresión. No se incluye la carpeta .git: la copia se entrega como proyecto independiente; integra los archivos cambiados en tu repositorio si quieres mantener su historial.

## Comprobaciones

- Sintaxis de todos los archivos JavaScript con Node.js.
- Revisión de IDs HTML, dependencias locales e imágenes/fuentes.
- Prueba de humo mediante una simulación del DOM (ejecutar `node tools/ui-smoke-test.cjs` desde la raíz): entrada en armería, pestañas, ficha de equipo, compra de mejoras y tienda diaria, recompensa, selección y desbloqueo de mundo, inicialización de partida, pausa, récord local, traducciones y contador de cofres.
- Pendiente: prueba visual real en navegadores de escritorio y móvil. El navegador de pruebas no pudo conectarse al servidor local; la simulación del DOM no sustituye una prueba de renderizado.

## Qué falta después de esta revisión

Sustituir los emojis de piezas de equipo, poderes y cofres por iconos originales consistentes con los assets ya existentes; después unificar el arte de las cartas y diseñar sprites de enemigos y héroe sin perder legibilidad en partida.
