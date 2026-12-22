# Neon Brawl — Identidad, agentes y progresión

Actualización acumulativa sobre la versión **Game Feel**. No sustituir automáticamente el proyecto que incorpora el login. Este ZIP conserva las mejoras anteriores (UI, sprites, efectos, sonidos, animaciones de cofres y combate).

## Cambios visibles

- Logotipo original raster con placa asimétrica, tipografía Barlow e identidad lima/hielo; favicon NB. El fondo animado original permanece.
- El menú ofrece acceso a Agentes y Misiones. Selección de agente con preview animada, estado de bloqueo y selección desde la armería.
- 4 agentes: CORE (base), VECTOR (Neon City; +12% velocidad, −10% vida inicial), BASTION (Toxic Sewers; absorbe el primer golpe sin el escudo de habilidad en cada intento, −8% velocidad), ECHO (Crimson Core; +20% multiplicador base de XP, −8% daño). Valores iniciales a ajustar tras jugar. Los efectos de equipamiento y habilidades permanecen. CORE conserva las skins antiguas.
- 16 representaciones de armas: 4 comunes originales y 12 variantes nuevas, con piezas y detalles crecientes. Los proyectiles de mayor rareza tienen una estela de color adicional y el arma equipada acompaña al agente. La rareza y los atributos de equipo no se modifican por el arte.
- 3 misiones diarias: 50 bajas (40 monedas), 5 fases (45), 1000 de daño (35). 6 logros permanentes: 100 y 500 bajas, un jefe, Neon City, los tres mundos, oleada 15 de Rift. Se reclaman manualmente y una sola vez. Las bajas de Twin Core revividos (points=0) no incrementan las bajas ni jefes.
- Estadísticas de fin de partida: tiempo activo (no cuenta pausa, elección de habilidades ni espera de oleada), eliminaciones, fases completadas, daño real limitado a HP restante, HP perdido, habilidades escogidas. Se registra también XP, disparos, victorias y récord de oleadas Rift, aunque no todos aparecen en el panel. El abandono aporta las estadísticas ya ganadas, sin convertirlo en victoria.
- Música electrónica original: 9 bucles Ogg (menú, 4 ambientes y 4 versiones de jefe). Cambio automático según mundo y fase; pausa al pausar, terminar o esconder la pestaña; control separado de música y control general que la silencia también. Sin streaming, CDN ni assets musicales externos. Inicio tras la primera interacción.
- Interfaz nueva en inglés y español, como el resto del proyecto. Soporte para preferencia de movimiento reducido.

## Para Claude: integración con login
**No sobrescribir tu rama actual.** El ZIP es una referencia funcional y acumulativa. Para cada fichero compartido, compara con tu base de login y aplica los cambios por función/selector. Conserva tus rutas, autenticación, sesión, almacenamiento de usuarios, validaciones de servidor y backend completos. No migres contraseñas ni tokens al navegador.

### Ficheros nuevos (copiar)
- `identity.css`, `js/game/progression.js`, `js/ui/progression.js`, `js/game/music.js`.
- `public/art/brand/`, `public/art/hero/{vector,bastion,echo}.png`, `public/art/weapon/`, `public/music/`.
- Generadores reproducibles: `tools/generate-arcade-art.cjs` actualizado y `tools/generate-music.py`. No son dependencias en runtime.
- `tools/ui-smoke-test.cjs` ampliado (prueba local, no se sirve como runtime).

### Ficheros compartidos (merge, no reemplazar por defecto)
- `index.html`: nuevos accesos y pantallas #heroes y #missions; logotipo; selector en armería; estadísticas en muerte/victoria; controles de audio. Cargar nuevas hojas y scripts; módulos de progresión y música antes de `main.js`. Mantener login y registro.
- `js/art-manifest.js`: incorporar las nuevas entradas sin eliminar assets que ya hayas añadido. `js/assets.js` ya lee NB.ART_PATHS.
- `js/i18n.js`: nuevas claves `agent.*`, `agents.*`, `mission.*`, `run.*`, `music.*`, `menu.agents`, `menu.missions`, `nav.back` en EN/ES.
- `js/game/equipment.js`: `totals` devuelve también `weaponRarity`.
- `js/ui/gear.js`, `js/ui/daily-shop.js`: icono dinámico con `NB.WeaponArt.icon(item, cls)`.
- `js/game/audio.js`: `isEnabled()` y notificación a Music cuando cambia el audio general.
- `js/main.js`: navegar a #heroes/#missions, actualizar armería y preview, añadir campos a meta, aplicar las pasivas por `NB.Heroes.stats`, inicializar el agente y sus cargas mediante `arcadeInit`, contabilizar en addXp/shootAngle/damageEnemy/killEnemy/damagePlayer/arcadeUpdate/triggerLevelUp, terminar una sola vez en handlePlayerDeath/handleVictory/abandonRun, representar la rareza en drawBullet y arcadeRender, y gestionar música en spawnWave/togglePause/showScreen. Comparar sección por sección.

### Datos y guardado
El archivo de referencia aún usa `survival_meta` localStorage, sin login. **El ZIP no incluye la rama nueva de autenticación**. Se añaden `currentHero` (por defecto core) y `progression` (daily, lifetime, claimed y last). El desbloqueo se deriva de `worldsCleared`, no hay que migrar una lista de héroes. `NB.Progression.sync(meta)` normaliza partidas existentes y reinicia el día según reloj local; no borra el historial permanente. Las claves de preferencias `nb_audio` y `nb_music` no contienen credenciales. Si trabajas con cuenta iniciada, utiliza el sistema de guardado por usuario que ya has construido y guarda los premios y el progreso juntos. Si es multijugador/competitivo o hay moneda comprada, validar fechas, bajas, recompensas y claims en servidor de forma transaccional: el modelo local puede manipularse desde DevTools. El login no debería reutilizar datos de otro usuario por defecto. 

Para comprobar: ejecutar `node tools/ui-smoke-test.cjs` desde la raíz. Con `@napi-rs/canvas`, `node tools/ui-smoke-test.cjs --visual prueba.png` verifica sprites, render de combate y simula las 37 fases (bajas forzadas, no prueba de equilibrio). Arranque desde index.html sin compilación. Probar posteriormente en el navegador de usuario tamaños de pantalla, sonido real, cambio de cuenta, preservación de partidas antiguas, ausencia de cobros repetidos y login/logout. Probar especialmente en dispositivos móviles la compatibilidad Ogg y política de reproducción automática.
