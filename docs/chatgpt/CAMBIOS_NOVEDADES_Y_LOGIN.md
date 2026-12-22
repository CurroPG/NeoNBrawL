# Neon Brawl — Novedades por versión

Actualización acumulativa sobre Chaos Update. Incluye las mejoras previas y no implementa ni sustituye la autenticación que Claude está desarrollando.

## Experiencia de usuario
- Al autenticar una cuenta, si no ha visto la última versión, se abre el popup en el menú principal. Si inicia sesión fuera de él, se muestra al regresar.
- Popup visual y breve: portada con sprites del juego, nombre/versión, tres tarjetas de cambios y dos tarjetas «Coming soon». El selector permite consultar las últimas cinco actualizaciones.
- Cierra con X, «¡A jugar!», Escape o clic fuera. El cierre marca la versión como leída para esa cuenta y navegador. Abrir el historial manualmente sigue siendo posible.
- Botón «Actualizaciones» antes del control de sonido, con punto de novedad si la cuenta está autenticada y aún no ha leído la versión.
- El invitado recibe un indicador con flecha animada junto al botón «Iniciar sesión». No bloquea el juego. La animación respeta movimiento reducido.
- La rama local no inventa cuentas: si se pulsa iniciar sesión sin conectar un proveedor real, muestra un aviso discreto de que el login todavía no está conectado. El popup puede verse manualmente aun como invitado.
- Contenido en español e inglés, coherente con la interfaz previa; sin recursos de red ni dependencias runtime.

## Integración con la rama del login de Claude

**No sobrescribir tu versión actual con el ZIP.** El sistema de login real no figura en esta rama. Mantén tu autenticación, sesiones, backend, guardado por usuario y controles de cuenta. Incorpora el sistema como UI independiente:

1. Copiar `updates.css` y `js/ui/updates.js`. En el HTML, cargar el CSS después de `chaos.css`, insertar el nuevo botón de actualizaciones en `.menu-audio` antes de sonido, el control invitado `#guest-access` y el overlay `#updates-overlay`.
2. Cargar `js/ui/updates.js` **después** de `js/main.js` y de los módulos de traducción, assets y audio. Integrar las claves `updates.*` EN/ES de `js/i18n.js`.
3. Llamar a `NB.Updates.bindLogin` con la acción de apertura del cuadro de autenticación ya existente. Si ya hay otro botón de inicio de sesión, utilizar el nuevo control visual como entrada hacia el mismo login para no duplicar botones. No cambiar usuarios, contraseñas ni tokens.

   Ejemplo conceptual (sustituye los nombres por los de tu implementación real):

   ```js
   NB.Updates.bindLogin(() => abrirDialogoLoginExistente());
   
   // Dentro del evento real de sesión autenticada / restaurada,
   // DESPUÉS de cerrar el diálogo de autenticación:
   NB.Updates.setSession(String(usuario.id)); // ID opaco, nunca contraseña ni token
   // Cuando el usuario cierra sesión o cambia a invitado:
   NB.Updates.setSession(null);
   ```

   No llamar a setSession con un ID ficticio en producción: este método controla la **presentación**, no autentica ni valida credenciales. Si el proveedor aún está cargando, llama a setSession al resolver el estado de sesión. El invitado puede seguir usando las notas manualmente.
4. Si tu navegación difiere del archivo de referencia, llamar a `NB.Updates.onScreen('menu')` una vez mostrado el menú y `NB.Updates.onScreen(nombre)` al salir. Esta llamada difiere el popup hasta que pueda verse correctamente. `NB.Updates.refresh()` actualiza textos al cambiar de idioma.

### Versiones y próximas actualizaciones
En `js/ui/updates.js`, el array `RELEASES` ordenado de más reciente a más antigua es la fuente de contenido. Se propone la numeración v0.1.0–v0.5.0 para las cinco entregas de diseño (no había numeración oficial confirmada). Si tu rama ya tiene SemVer, ajusta los números a sus releases reales. En cada entrega nueva añade una entrada al principio con **ID único y versión nueva**, nombre, dos claves de arte y hasta tres tarjetas visuales. Añade claves i18n. El mecanismo utiliza el ID único para decidir si el visitante ya vio esa entrega. El array `SOON` mantiene un máximo recomendado de dos próximas novedades (roadmap, no cronograma ni promesas de fecha).

El estado de lectura es una preferencia local por ID de usuario, bajo `nb_updates_seen_v1:` + ID codificado. Si localStorage está bloqueado, funciona en memoria durante esa sesión. No guarda datos sensibles ni reemplaza el guardado real. Si quieres una sola visualización sincronizada entre dispositivos, lleva ese dato al perfil autenticado del backend y adapta getSeen/markSeen. Distintas cuentas en el mismo navegador no comparten la lectura.

## Validación
`node tools/ui-smoke-test.cjs` prueba historial, botón, estado invitado, integración por callback simulado, visualización por versión y usuario, logout, navegación, almacenamiento bloqueado y reapertura manual. `node tools/ui-smoke-test.cjs --visual prueba.png` comprueba además toda la batería de combate, incluidos los tres mundos, dificultad y assets. La prueba visual usa Canvas y un DOM simulado; falta comprobar CSS en navegador real y probar con el login real de Claude.
