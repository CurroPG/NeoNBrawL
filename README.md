# ⚔️ Neon Brawl

> Survivor-like arcade de oleadas con metaprogresión, hecho en JavaScript puro (sin dependencias).

![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![Sin dependencias](https://img.shields.io/badge/dependencias-ninguna-22c55e?style=flat)

## 📖 Descripción

Neon Brawl nació como práctica de programación orientada a objetos en Java (patrón Strategy para el movimiento de agentes) y evolucionó a un juego web completo.

Sobrevive a oleadas de enemigos, gana experiencia, elige mejoras al subir de nivel y gasta lo que ganas en mejoras permanentes.

## ✨ Características

- 🧬 **Metaprogresión** — Cada partida da monedas (10% de la puntuación) para mejorar Vitalidad, Fuerza, Rapidez y Atracción.
- 🎁 **Cofres** — Se ganan al completar mundos (y cada 5 oleadas en el infinito) y se abren al momento en la tienda.
- 🌍 **Mundos** — Neon City (10 fases), Toxic Sewers (12) y Crimson Core (15). Cada uno termina con un jefe, da un cofre y desbloquea el siguiente.
- ♾️ **Modo infinito** — Se desbloquea al superar el primer mundo. Jefes cada 5/10/15 oleadas y mapa grande desde la 16.
- 🃏 **Cartas con límite** — Las mejoras al subir de nivel son porcentuales y tienen un máximo, para que ninguna partida se rompa.
- 📱 **Móvil** — Joystick táctil visible, auto-apuntado y botón de superpoder.
- 💾 **Guardado local** — El progreso se guarda en el navegador.

## 🕹️ Controles

| Acción | Teclado / Ratón | Móvil |
|--------|----------------|-------|
| Mover | `WASD` o flechas | Arrastrar en cualquier punto |
| Disparar | Mantener click izquierdo | Automático |
| Superpoder | `Espacio` | Botón ⚡ |
| Pausa | `Esc` o `P` | Botón Pause |

## 🚀 Ejecución

Abre `index.html` en cualquier navegador moderno. No necesita servidor ni instalación.

## 🗂️ Estructura

```
NeoNBrawL/
├── index.html      # Pantallas y overlays
├── style.css       # Estilos
├── js/main.js      # Lógica del juego, tienda y cofres
└── README.md
```

## 🧪 Próximos pasos

- [ ] Armas automáticas y mejoras por niveles
- [ ] Música de fondo
- [ ] Separar `main.js` en módulos y enemigos basados en datos
- [ ] Textos en inglés y español
- [ ] Ranking global con una base de datos nueva (validada en servidor)
- [ ] Publicación en CrazyGames

## 👤 Autor

Desarrollado por **CurroPG** — [github.com/CurroPG/NeoNBrawL](https://github.com/CurroPG/NeoNBrawL)

## Actualización: identidad y progresión

Consulta [CAMBIOS_IDENTIDAD_Y_PROGRESION.md](CAMBIOS_IDENTIDAD_Y_PROGRESION.md) para los nuevos agentes, arte, misiones, estadísticas, música y la guía de integración con la rama del login.
