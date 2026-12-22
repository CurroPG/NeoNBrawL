# Neon Brawl — dirección artística y combate
Esta revisión acumula el rediseño de interfaz de CAMBIOS_UI.md. Es una copia completa del juego, no un parche. No requiere instalar paquetes para jugar: extrae la carpeta y abre index.html (o usa Live Server).

## Cambios
- Sistema gráfico arcade consistente: paneles legibles, hero robot verde reconocible, HUD con HP numérica y estado de vida por color.
- 93 PNG originales transparentes diseñados para este proyecto: equipamiento, cofres, mejoras, poderes, 24 habilidades, sinergias, 5 skins, 22 tipos de enemigo definidos, variantes del infinito y símbolos del HUD. El generador conserva el código de dibujo para iterar.
- Se preservan los suelos, las ilustraciones de mundos y el fondo animado que ya tenía el juego.
- Cartas de habilidades con ilustración, rareza, nivel, descripción, sinergia y acción seleccionable. Adaptadas mediante CSS para pantallas estrechas y horizontal baja.
- Sprites de juego orientados según el enemigo: estados del semáforo, escudo frontal del Brick, carga y aturdimiento del Lancer, estados del Core, etc. Los telegráficos y auras que existen en la lógica se conservan; los enemigos sumergidos mantienen su representación anterior. Hay dibujos de respaldo para assets aún sin cargar.
- Proyectiles aliados con estela y enemigos con silueta de rombo; impactos, estallidos y disparos con mini-efectos visuales; XP como cristal; números de daño contorneados; flash de daño en los bordes. Límite de efectos y partículas. El ajuste de movimiento reducido desactiva el temblor de cámara y reduce ciertos efectos.
- No se han cambiado daño, azar de las cartas, economía, radios, tiempos de ataque, hitboxes, progresión ni claves de guardado de forma intencionada.

## Archivos
- ui-arcade.css, ui-art.css: diseño visual.
- public/art/ y js/art-manifest.js: recursos originales y registro.
- js/game/visuals.js: render de sprites y efectos visuales.
- tools/generate-arcade-art.cjs: fuente del arte, para regenerar desde la raíz con Node.js y @napi-rs/canvas (solo desarrollo).
- tools/ui-smoke-test.cjs: prueba de humo, sin navegador. Ejecutar node tools/ui-smoke-test.cjs. Para comprobar PNG y Canvas real, instalar @napi-rs/canvas y ejecutar node tools/ui-smoke-test.cjs --visual captura.png. Esa captura es una escena de prueba con todos los enemigos, no una partida normal.

## Comprobaciones y límites
- JS: sintaxis verificada.
- Navegación, armory, compra, recompensas, progreso/bloqueos, arranque de combate, pausa, récords y español: prueba de humo superada.
- Canvas real: 109 imágenes decodificadas, 22 tipos de enemigo dibujados, selección de cartas y 20 frames de actualización/render. Visualmente se revisó el atlas y un render del combate.
- El ejecutable de Chromium del entorno no estaba instalado; no se ha verificado el CSS en un navegador real ni completado una partida de principio a fin. Recomendable probar el juego en resolución nativa y móvil, verificar todos los jefes y ajustar tamaños y animación según sensaciones reales.
