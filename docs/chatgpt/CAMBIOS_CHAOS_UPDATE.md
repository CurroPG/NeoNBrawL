# Chaos Update — Neon Brawl

Actualización acumulativa sobre Identidad y Progresión. Enfocada en mejorar las partidas sin rehacer el juego ni interferir con el trabajo de login.

## Qué se ha implementado

### Pactos del Rift
En la transición hacia la fase 4, 8, 12, etc., aparece una decisión. La partida se congela mientras eliges. Los dos pactos de combate duran dos oleadas completadas, no se acumulan y no se pueden cobrar/seleccionar dos veces:
- Sobrecarga: +25% daño y +20% daño recibido.
- Recompensa: 2 enemigos normales adicionales por oleada y +12 monedas por cada oleada completada mientras esté activo.
- Reparación: cura inmediatamente el 25% de la vida máxima (sin exceder el límite); no concede bonus posterior.

### Incidentes
La fase 2 tiene un evento garantizado si no es de jefe; más adelante, evento aleatorio en las fases normales (32% en Normal, 65% en Difícil, 100% en Pesadilla), sin repetir el último incidente. No aparecen incidentes nuevos durante encuentros con jefes o minijefes.
- Suministro: baliza verde localizable durante 14 segundos, cura 15% de vida máxima y aporta 8 monedas.
- Objetivo de caza: enemigo con borde dorado, +17% velocidad y +18% vida, recompensa de 10 monedas al derrotarlo.
- Campo peligroso: 3 pulsos en posiciones de la arena, cada uno avisado durante 1,4 segundos, daño al activarse si se permanece dentro. Se diferencia visualmente por bioma: eléctrico, tóxico, ígneo o dimensional. Los tres comparten el mismo comportamiento de colisión, por ahora; no son escenarios enteramente nuevos.

Las monedas extra se incluyen en muerte, victoria y abandono. Los eventos se limpian al finalizar una oleada.

### Dificultad
Selector Normal / Difícil / Pesadilla en la selección de mundos.
- Difícil se desbloquea para cada mundo al completarlo en Normal. +10% velocidad de enemigos no jefes, +15% daño recibido y +50% monedas de repetición por terminar el mundo.
- Pesadilla se desbloquea al completar ese mundo en Difícil. +18% velocidad, +28% daño recibido y doble recompensa de repetición.
- Primer clear de Difícil: cofre de plata; primer clear de Pesadilla: cofre de oro; sujetos al espacio disponible. Repeticiones posteriores: cofre de madera.
- Rift mantiene reglas estándar; también recibe pactos e incidentes. Sus récords no se mezclan con dificultades de mundo.
- No se infla la vida de los jefes ni se cambia su patrón. Los multiplicadores son iniciales y requieren pruebas de juego real.

## Integración con Claude
No reemplazar la rama que contiene login. Copiar nuevos módulos y combinar cambios de los archivos compartidos conservando autenticación, sesión y guardado por usuario.
- Nuevos: `js/game/chaos.js` (módulo puro, sin localStorage ni login), `chaos.css`.
- Compartidos: `index.html` (selector, overlay de pactos, indicador, carga de script y CSS), `js/i18n.js` (claves chaos.*), `js/main.js` (worlds, estado de partida, eventos, daño, recompensas, render y fin de partida), `tools/ui-smoke-test.cjs` (pruebas ampliadas).
- Nuevo campo de meta: `chaos.worlds[id][mode] = {best,cleared}` para progresión de dificultades. No se toca bestStage normal ni worldsCleared en victorias avanzadas; derivar autorización de dificultad de la progresión de la cuenta. Guardar de forma atómica recompensas y registro junto a los anteriores datos de usuario. Para partidas competitivas o moneda comprada, validar esas operaciones en servidor.
- Las mejoras anteriores están completas en este paquete; consulta sus respectivos CAMBIOS_*.md.

## Verificación y límites
`node tools/ui-smoke-test.cjs` y `node tools/ui-smoke-test.cjs --visual prueba.png` (el segundo requiere @napi-rs/canvas). Pruebas de bloqueo de dificultades, récords independientes, cobro único, reinicio de pactos, temporizador de peligro, bonificaciones, 37 fases con bajas forzadas y victoria en Difícil que habilita Pesadilla. No se ha probado la maquetación en navegador real ni equilibrio en una partida humana.

Pendiente para siguiente actualización: evoluciones avanzadas de habilidades, nuevas mecánicas específicas de arena (no solo colores), combos y animaciones de desbloqueo adicionales. Priorizado por margen restante de sesión.
