# Neon Brawl · Movimiento, sonido y combate

Descomprime el proyecto y abre index.html o utiliza Live Server. Para recuperar las partidas del navegador, usa el mismo origen habitual (protocolo, dominio y puerto). Si normalmente abres index.html directamente, cambiar de ruta puede mostrar un guardado distinto. Haz una copia de tu carpeta antes de sustituirla.

## Cómo comprobar los cambios

- Activa o silencia el sonido en el menú o en pausa. Ambos controles comparten una preferencia local guardada en nb_audio. Se mantiene la clave survival_meta para la partida.
- Al moverte, los propulsores siguen el desplazamiento aunque apuntes en otra dirección. El impulso deja una estela. Durante la invulnerabilidad, el robot sigue visible.
- El bláster emite un pulso corto. La escopeta tiene un golpe grave y fogonazo en abanico. El cañón de riel deja una estela penetrante. El bumerán avisa al regresar. El retroceso solo desplaza la representación del personaje.
- La entrada a una pantalla es inmediata y la transición dura entre 140 y 190 ms. El combate comienza sin interrumpir el control.
- El indicador de jefe aparece con retrato y porcentaje, se recoge y permanece hasta la derrota. Las zonas de daño, los proyectiles y los enemigos se dibujan encima del indicador. Los núcleos gemelos comparten una barra que recupera la parte correspondiente al revivir.
- Al abrir un cofre, el juego concede el botín y guarda el resultado antes de animar la tapa. El botón permite saltar la animación. Esc también sirve para saltar y cerrar. La preferencia del sistema para reducir el movimiento evita la espera.
- Se han mantenido el fondo animado, las probabilidades de botín, la cadencia, las colisiones y los valores de daño. Los proyectiles enemigos usan ahora el dibujo de rombo que en la entrega anterior no se estaba invocando.

## Archivos y pruebas

El código nuevo está en js/game/audio.js, js/game/feedback.js, js/ui/treasure.js y feedback.css. La integración usa index.html, js/main.js, js/i18n.js y js/game/visuals.js. Los sonidos son originales y se sintetizan con Web Audio. No hacen falta descargas externas para jugar.

Desde la carpeta del juego, ejecuta `node tools/ui-smoke-test.cjs`. Para probar el renderizado instala @napi-rs/canvas en el entorno de desarrollo y usa `node tools/ui-smoke-test.cjs --visual`. Las pruebas ejecutan el código del juego con un DOM simulado y almacenamiento aislado. La prueba visual usa Canvas nativo. La de progreso fuerza las bajas de enemigos para comprobar las 37 fases y las tres victorias. No evalúa la dificultad.

Pendiente de validar en un navegador de escritorio y otro móvil el ajuste visual del CSS, la reproducción en altavoces reales y el manejo táctil. Los textos nuevos están en inglés y español. Se conserva el idioma predeterminado del proyecto y algunos textos anteriores siguen solo en inglés.
