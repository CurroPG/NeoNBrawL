# Neon Brawl — resumen completo del juego (para generar arte)

> Pega este documento entero en ChatGPT antes de pedir imágenes. Al final hay reglas técnicas para que las imágenes sirvan directamente en el juego y una lista de las que faltan.

---

## 1. Qué es

**Neon Brawl** es un juego web *survivor-like* de disparos con **vista cenital (desde arriba)**. El jugador controla a un héroe que dispara y sobrevive a oleadas de enemigos, sube de nivel eligiendo cartas de habilidad y, entre partidas, gasta monedas en mejoras permanentes y equipamiento.

- **Plataforma:** navegador (PC primero, también móvil). Se quiere publicar en **CrazyGames**.
- **Referencia de diseño:** Archero 2 (mundos, habilidades por partida, equipo, mascotas, skins). **No se copia nada**: todo el contenido debe ser original, sin personajes, logos ni nombres con copyright.
- **Tecnología:** JavaScript puro con Canvas 2D. Hoy casi todo se dibuja con formas geométricas brillantes; el plan es ir sustituyéndolas por **sprites** (imágenes).
- **Tono:** arcade, rápido, retador (no debe poder completarse en un día), colorido y legible.

---

## 2. Estilo visual

### Lo que hay ahora en partida
- Fondo muy oscuro con rejilla tenue y un **suelo en mosaico** propio de cada mundo.
- Personajes y enemigos son **formas neón** (círculos, triángulos, hexágonos…) con resplandor (*glow*).
- Efectos: temblor de cámara, números de daño flotantes, partículas, retroceso al golpear.
- Interfaz oscura azul-noche con acentos índigo; tipografía **Inter**.

### Estilo del arte que ya existe (hay que mantenerlo)
Las imágenes que Curro ya ha generado comparten este estilo:
- **Ilustración cartoon de juego móvil**, colores saturados, **contorno negro grueso**, sombreado suave con brillos.
- **Iconos de mundo:** escena en miniatura dentro de un **círculo** con borde de neón (p. ej. Neon City: rascacielos cilíndricos con ventanas rosas y cian, antenas, fondo de ciudad morada).
- **Iconos del HUD:** moneda dorada con estrella, estrella, medalla de bronce con cinta roja y blanca, mapa del tesoro en pergamino, trofeo dorado y corazón roto rojo. Estilo pegatina con contorno negro.
- **Arte de cartas:** icono grande centrado (p. ej. un rayo amarillo con contorno oscuro) sobre fondo gris liso con una sombra larga en diagonal (*long shadow*).

**Frase de estilo para los prompts:**
> «Cartoon mobile-game style, bold black outline, saturated colors, soft shading with highlights, neon accents, clean readable silhouette, top-down view, transparent background.»

### Paleta de la interfaz
| Uso | Color |
|---|---|
| Fondo | `#080c14` |
| Superficie / tarjetas | `#0f1520` / `#141d2e` |
| Bordes | `#1e2d47` |
| Acento principal (índigo) | `#6366f1` / `#818cf8` |
| Verde (positivo) | `#22c55e` |
| Rojo (peligro) | `#ef4444` |
| Texto / texto apagado | `#e2e8f0` / `#64748b` |

### Colores de rareza (equipo y cartas)
| Rareza | Color |
|---|---|
| Común | gris `#94a3b8` |
| Rara | azul `#3b82f6` |
| Épica | morado `#a855f7` |
| Legendaria | dorado `#f59e0b` |

---

## 3. El héroe

- **Forma actual:** un **círculo brillante visto desde arriba** con **dos ojos** blancos (pupila negra) que miran hacia donde apunta. Radio de 18 px en partida.
- **Orientación:** el ángulo 0 mira **a la derecha**. Todo sprite de personaje debe dibujarse **mirando a la derecha** (el juego lo rota).
- **Skins (aparcadas por ahora, pero existen):**
  | Skin | Color | Detalle |
  |---|---|---|
  | Standard | verde `#22c55e` | ojos normales |
  | Deep Blue | azul `#3b82f6` | ojos normales |
  | Fire Red | rojo `#ef4444` | ojos normales |
  | Circuit | cian `#06b6d4` | pistas de circuito oscuras y un visor luminoso en vez de ojos |
  | Golden | dorado `#fbbf24` | ojos normales |
- **Superpoderes** (uno equipado, tecla Espacio o botón ⚡):
  - **Dash (Impulso):** acometida rápida, enfriamiento 2 s.
  - **Super Ball:** bola gigante que hace ×5 de daño, enfriamiento 5 s.

---

## 4. Flujo de pantallas

1. **Menú** (con un fondo animado de enemigos de neón moviéndose).
2. **Tienda:** previsualización del héroe flotando, mejoras permanentes, cofres, poderes y pestaña **Equipo** (inventario, ficha de cada pieza, fusión, tienda diaria).
3. **Selección de mundo:** tarjetas con el icono de cada mundo y una de *The Rift*.
4. **Partida:** HUD con vida, XP, nivel, monedas, oleada/fase, botón de pausa y botón ⚡ en móvil.
5. **Overlays:** subida de nivel (elegir 1 de 3 cartas), pausa, muerte (con monedas ganadas), victoria, recompensas de cofre.
6. **Leaderboard:** de momento solo el récord local.

---

## 5. Mundos

Cada mundo tiene fases fijas: miniboss en la fase central, élites en fases múltiplos de 3 y **jefe final** en la última. Completarlo da monedas, un cofre y desbloquea el siguiente.

| Mundo | Fases | Colores (fondo / rejilla / borde) | Temática | Jefe final |
|---|---|---|---|---|
| 🌃 **Neon City** | 10 | `#080c14` / `#111827` / `#6366f1` | Ciudad cyberpunk, drones y fallos de sistema, **cian y magenta** | Mainframe |
| ☣️ **Toxic Sewers** | 12 | `#04100a` / `#0b2316` / `#22c55e` | Alcantarillas, mutaciones, **verde ácido y amarillo** | Sludge King |
| 🔥 **Crimson Core** | 15 | `#12050a` / `#2a0c14` / `#f43f5e` | Interior orgánico/volcánico, **rojo y naranja**, enemigos que se coordinan | The Core (superjefe) |
| 🌀 **The Rift** (infinito) | ∞ | `#0b0614` / `#1e1033` / `#c084fc` | Grieta dimensional, **violeta**, mezcla de todo | The Fracture |

**Idea de diseño de cada mundo:**
- Neon City enseña a **leer avisos y moverse**.
- Toxic Sewers obliga a **controlar el espacio** (el suelo se vuelve peligroso).
- Crimson Core exige **elegir prioridades** (enemigos que se potencian entre sí y patrones de balas).

**The Rift (modo infinito):** cada 10 oleadas cambia de bioma (Neon City → Toxic Sewers → Crimson Core) y desde la 31 es *The Rift*, con los tres mezclados. Desde la oleada 16 el mapa es más grande y la cámara sigue al jugador.

---

## 6. Enemigos

Regla visual: **cada enemigo tiene silueta y color únicos**, reconocible de un vistazo con 40 en pantalla. Las versiones **élite** son más grandes y llevan **borde dorado**. Todo ataque fuerte se **avisa** antes (línea, círculo o parpadeo).

### 🌃 Neon City
| Enemigo | Aspecto actual | Comportamiento |
|---|---|---|
| **Zapper Drone** | Triángulo pequeño cian `#22d3ee` que parpadea en blanco | Orbita a media distancia y dispara ráfagas de 3 balas |
| **Glitch** | Cuadrado magenta `#e879f9` con separación de color cian/magenta que tiembla y una franja oscura «rota» | Se teletransporta; su «fantasma» aparece en el destino antes del salto |
| **Brick** | Bloque rectangular grueso índigo `#4338ca` con un lado frontal brillante cian claro y detalle rosa | Escudo frontal que bloquea balas; hay que rodearlo |
| **Traffic Light** (miniboss) | Semáforo alto oscuro con 3 luces (verde, ámbar, rojo) y halo del color activo | Verde: corre hacia ti. Ámbar: frena. Rojo: se para y dispara un anillo de balas |
| **Mainframe** (jefe) | Octógono grande azul noche con borde cian (rosa cuando se enfada) y una **pantalla** morada con líneas de escaneo | Invoca Glitches y hace barridos láser giratorios rosas |

### ☣️ Toxic Sewers
| Enemigo | Aspecto actual | Comportamiento |
|---|---|---|
| **Slime** | Gota verde `#22c55e` con brillo, en 3 tamaños | Al morir se divide en 2 más pequeños, y estos en 2 minis |
| **Spitter** | Círculo verde lima con boca | Se queda lejos y escupe ácido: círculo de aviso y luego charco tóxico 3 s |
| **Rat Pack** | 5 rombos amarillos pequeños en fila (cabeza más clara, ojo rojo) | Se mueven juntos como una serpiente, rápidos |
| **Bloater** | Círculo hinchado amarillo-mostaza con manchas verdes | Lento; al morir se hincha y suelta una nube tóxica |
| **Mother Slime** (miniboss) | Slime gigante | Se divide en 4 medianos y suelta charcos al recibir mucho daño |
| **Sludge King** (jefe) | Gran círculo verde oliva con corona amarilla y ojos claros | Deja un rastro tóxico, se **sumerge** (solo se ve su sombra con burbujas) y emerge bajo el jugador con un anillo de ácido |

### 🔥 Crimson Core
| Enemigo | Aspecto actual | Comportamiento |
|---|---|---|
| **Lancer** | Punta de flecha roja `#ef4444` (estrellitas amarillas al quedar aturdido) | Apunta (línea roja de aviso) y carga en línea recta; luego queda aturdido |
| **Pulse Node** | Hexágono naranja fijo con núcleo oscuro que se ilumina | No se mueve; emite anillos expansivos de balas con huecos |
| **Warden** | Círculo ámbar con anillo interior y un **aura** | Los enemigos dentro de su aura reciben 50% menos de daño |
| **Mender** | Cruz pequeña verde y blanca | Huye del jugador y cura a los enemigos cercanos |
| **Twin Cores** (miniboss) | Dos núcleos rojo oscuro con centro rosa, que laten, unidos por un **rayo** | El rayo daña al cruzarlo; si uno muere, el otro lo revive a los 3 s |
| **The Core** (superjefe) | Gran corazón rojo oscuro fijo en el centro, con anillos rojos y núcleo rosa | 3 fases: espirales de balas → invoca Lancers → fuego en el borde y la arena se estrecha |

### 🌀 The Rift (solo en el infinito)
| Enemigo | Aspecto actual | Comportamiento |
|---|---|---|
| **Phase Wraith** | Fantasma lila claro: cabeza redonda y bajo ondulado, ojos morados | 2 s visible y 2 s intangible (te persigue más rápido) |
| **Gravity Well** | Orbe morado muy oscuro con remolino violeta alrededor | Fijo; te atrae y su contacto hace mucho daño |
| **Prism** | Cristal/diamante cian translúcido con facetas | Al recibir balazos a veces refracta una bala hacia ti |
| **Mimic** | **Copia del héroe** en violeta con contorno oscuro | Copia tu patrón de disparo y te lo devuelve cada 3 s |
| **The Fracture** (jefe) | Forma grande violeta que cambia de color según el ataque | Usa al azar los ataques de los tres jefes de los mundos |

### Enemigos originales (solo salen en The Rift como relleno)
| Enemigo | Color |
|---|---|
| Normal (círculo) | rojo `#ef4444` |
| Runner (pequeño y rápido) | naranja `#f97316` |
| Shooter (dispara) | azul cielo `#0ea5e9` |
| Élites de los tres | rojo oscuro, azul oscuro, naranja oscuro |
| Miniboss genérico | amarillo `#eab308` |
| Boss genérico | morado `#a855f7` |
| Superboss genérico | rosa-rojo `#f43f5e` |

---

## 7. Habilidades de partida (cartas al subir de nivel)

Al subir de nivel se eligen 1 de 3 cartas. Tienen rareza (común, rara, épica) y un máximo de veces. Hoy se muestran con emoji, salvo **Agility** y **Piercing**, que ya tienen arte.

| Carta (EN / ES) | Rareza | Efecto | Icono actual |
|---|---|---|---|
| Heavy Ammo / Munición pesada | común | +20% daño | 💥 |
| Agility / Agilidad | común | +10% velocidad | ⚡ (**ya tiene arte**) |
| Rapid Fire / Fuego rápido | común | dispara más rápido | 🔫 |
| Vitality / Vitalidad | común | más vida máxima | ❤️ |
| Piercing / Perforación | común | las balas atraviesan | 👻 (**ya tiene arte**) |
| Vampirism / Vampirismo | común | cura al matar | 🧛 |
| Magnetism / Magnetismo | común | más radio de imán | 🧲 |
| Stone Skin / Piel de piedra | común | armadura | 🛡️ |
| Wisdom / Sabiduría | común | +20% XP | 🧠 |
| Patch Up / Parche | común (relleno) | cura 35% | 🩹 |
| Diagonal Shot / Disparo diagonal | rara | disparos en diagonal | ↗️ |
| Rear Shot / Disparo trasero | rara | disparo hacia atrás | ↩️ |
| Side Shot / Disparos laterales | rara | disparos a los lados | ↔️ |
| Bouncy Walls / Paredes elásticas | rara | balas rebotan en paredes | 🧱 |
| Critical Eye / Ojo crítico | rara | +15% crítico | 🎯 |
| Second Wind / Segundo aire | rara | cura al subir de nivel | 💚 |
| Fire Rounds / Balas de fuego | rara | quemadura | 🔥 |
| Frost Rounds / Balas de hielo | rara | ralentiza | ❄️ |
| Venom Rounds / Balas de veneno | rara | veneno | ☠️ |
| Front Arrow +1 / Flecha frontal +1 | épica | una bala frontal más | 🏹 |
| Ricochet / Rebote | épica | la bala salta a otro enemigo | 🎱 |
| Chain Lightning / Rayo en cadena | épica | rayo que salta entre enemigos | 🌩️ |
| Orbit Blades / Cuchillas orbitales | épica | cuchillas giran a tu alrededor | 🌀 |
| Energy Shield / Escudo de energía | épica | escudo temporal | 🔰 |

**Sinergias** (al tener dos cartas concretas, aparece un efecto extra):
| Sinergia | Requiere |
|---|---|
| Plague / Plaga ☣️ | Fuego + Veneno |
| Superconductor ⚡ | Hielo + Rayo |
| Thermal Shock / Choque térmico 💥 | Fuego + Hielo |
| Pinball 🎱 | Rebote + Paredes elásticas |
| Sniper / Francotirador 🎯 | Crítico + Perforación |
| Bulwark / Baluarte 🏰 | Cuchillas + Escudo |

---

## 8. Equipamiento

Tres huecos: **arma, armadura y anillo**. Cuatro rarezas (común → legendaria), se suben de nivel con monedas y **3 piezas iguales se fusionan** en 1 de la rareza siguiente. Salen de cofres y de una **tienda diaria** de 6 objetos. Cada pieza **legendaria** tiene un efecto especial.

### Armas (cambian cómo disparas)
| Arma | Icono actual | Color de bala | Cómo dispara | Efecto legendario |
|---|---|---|---|---|
| **Blaster** | 🔫 | lavanda `#a5b4fc` | bala estándar | *Charged Shot*: cada 5.º disparo, bala grande ×2 |
| **Shotgun / Escopeta** | 💥 | naranja `#fdba74` | 3 perdigones en cono, corto alcance | *Shrapnel*: 4 perdigones extra |
| **Railgun / Cañón de riel** | 🔱 | celeste `#7dd3fc` | lento, muy potente, atraviesa a todos | *Overcharge*: el enemigo recibe +20% daño 2 s |
| **Boomerang / Bumerán** | 🪃 | rosa `#f9a8d4` | va y vuelve atravesando | *Twin*: 2 bumeranes en V |

### Armaduras
| Armadura | Icono | Da | Legendario |
|---|---|---|---|
| **Light Vest** | 🦺 | vida y velocidad | *Getaway*: +30% velocidad tras recibir golpe |
| **Heavy Plate** | 🛡️ | vida y armadura | *Bastion*: armadura ×2 con poca vida |
| **Thorn Mail** | 🌵 | vida y espinas | *Repulse*: empuja y aturde a quien te toca |

### Anillos
| Anillo | Icono | Da | Legendario |
|---|---|---|---|
| **Ruby Ring** | 🔺 | % de daño | *Fury* |
| **Sapphire Ring** | 💎 | crítico | *Lethal*: críticos ×2,5 |
| **Emerald Ring** | 🍀 | XP e imán | *Sage*: cura al subir de nivel |
| **Onyx Ring** | 🖤 | daño a jefes | *Executioner*: también contra élites |

---

## 9. Metaprogresión

- **Monedas:** 10% de la puntuación + recompensa por mundo.
- **Mejoras de tienda** (6 niveles cada una): ❤️ Vitalidad (HP), 💥 Fuerza (daño), ⚡ Rapidez (velocidad), 🧲 Atracción (imán).
- **Cofres** (3 huecos, se abren al instante; dan monedas, poderes, mejoras pequeñas y equipo):
  | Cofre | Color | Icono actual |
  |---|---|---|
  | Wooden / Madera | marrón `#8b4513` | 📦 |
  | Silver / Plata | plata `#c0c0c0` | 🥈 |
  | Golden / Oro | dorado `#ffd700` | 🥇 |
  | Epic / Épico | morado `#a855f7` | 💎 |
  | Legendary / Legendario | rojo `#ef4444` | ⭐ |

---

## 10. Planes futuros (también necesitarán arte)

1. **Mascotas:** compañero que sigue al jugador y ataca, cura o ralentiza; con rarezas y niveles.
2. **Textos EN/ES completos** y selector de idioma.
3. **Skins con pequeños bonus**, misiones diarias, logros, música.
4. **Publicación en CrazyGames** (necesita portada/miniatura y capturas).
5. Ranking global.

---

## 11. Arte que ya existe

| Archivo | Contenido |
|---|---|
| `iconos/IconoNeon.png` | icono circular de Neon City |
| `iconos/IconoToxic.png` | icono circular de Toxic Sewers |
| `iconos/IconoLava.png` | icono circular de Crimson Core |
| `iconos/IconoEndless.jpg` | icono de The Rift |
| `suelos/*.png` | suelo en mosaico de cada mundo y del infinito |
| `HUD/HUDyPantallas.jpg` | hoja 3×2: moneda, estrella, medalla, mapa, trofeo, corazón roto |
| `MejorasDeNivel/Agility.jpg`, `Perforacion.jpg` | arte de 2 cartas |

---

## 12. Arte que falta (ideas de lo siguiente que pedir)

Por orden de impacto:
1. **Arte de las 22 cartas restantes** (mismo estilo que Agility: icono centrado, fondo gris liso, sombra larga en diagonal). Quizá con el fondo teñido según la rareza.
2. **Iconos de las 11 piezas de equipo** (y si se quiere, variantes por rareza).
3. **Iconos de los 5 cofres** y de los 2 superpoderes.
4. **Iconos de las 4 mejoras de tienda** (corazón, puño/explosión, rayo, imán).
5. **Sprites de enemigos** vistos desde arriba, uno por enemigo (sección 6), respetando sus colores y siluetas.
6. **Sprite del héroe** visto desde arriba, mirando a la derecha, y sus skins.
7. **Logo del juego** «NEON BRAWL» y **portada** para CrazyGames.
8. **Mascotas** (cuando se diseñen).

---

## 13. Reglas técnicas para que las imágenes sirvan

- **Fondo transparente de verdad (PNG con canal alfa).** Las imágenes anteriores venían con el fondo blanco o de cuadros *pintado*, y hubo que quitarlo con un script. Si ChatGPT no puede dar transparencia real, pedir **fondo blanco liso y uniforme** (sin cuadros), para que el script lo elimine bien.
- **Una imagen por objeto** o, si es una hoja, **en cuadrícula regular** (p. ej. 3×2) con mucho espacio entre elementos.
- **Formato cuadrado** (1024×1024 está bien; el juego las reduce).
- **Sprites de partida:** vista **cenital (desde arriba)**, **mirando a la derecha**, centrados, sin sombra proyectada en el suelo, silueta muy clara. Deben leerse bien a 24–90 px de tamaño y sobre fondo oscuro.
- **Suelos:** mosaico **repetible sin costuras** (*seamless tileable*), oscuro y poco recargado para que los enemigos destaquen.
- **Sin texto dentro de las imágenes** (los textos van en el juego y se traducen), salvo el logo.
- **Nada con copyright:** ni personajes, ni logos, ni parecidos a juegos existentes.
