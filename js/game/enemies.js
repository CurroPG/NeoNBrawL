// ── Enemigos por mundo (basados en datos) ────────────────────────────────────
// Cada tipo de NB.ENEMY_TYPES es un objeto con:
//   cost        → cuánto gasta del «presupuesto» de la oleada (los grandes cuestan más)
//   rank        → 'normal' | 'miniboss' | 'boss' (los grandes casi no retroceden y tiemblan al morir)
//   speedCap    → tope de velocidad respecto a la del jugador (ver capSpeed en main.js)
//   stats(w)    → vida, velocidad, daño, XP y puntos según la oleada efectiva w
//   init(e, game)                → estado inicial de su comportamiento
//   update(e, game, dt, mv)      → comportamiento (patrón Strategy). mv = factor de movimiento
//                                  del frame, ya multiplicado por la ralentización del hielo
//   draw(ctx, e)                 → su dibujo (única función de dibujo del enemigo)
//   blocksBullet(e, bullet)      → opcional: true si la bala no le hace daño (escudos)
//   onDeath(e, game)             → opcional: al morir (dividirse, explotar, revivir a su pareja...)
//   onBulletHit(e, bullet, game) → opcional: al recibir un balazo (Prism refracta)
//   damageTakenMult(e)           → opcional: multiplicador del daño que recibe (aturdido = más daño)
//   spawnGroup(game, x, y, opts) → opcional: aparece en grupo (Rat Pack, Twin Cores)
//   spawnInside / spawnAt        → opcional: aparece dentro del mapa (torretas) o en el centro (The Core)
//   maxPerWave                   → opcional: máximo por oleada
//   aura                         → opcional: { kind: 'shield' | 'heal', radius, ... } (ver auras.js)
// Si un enemigo pone e.untargetable = true (Sludge King sumergido), nada le golpea ni le apunta.
// `game` lo crea main.js: player, enemies, map, capSpeed, spawnEnemy, spawnEnemyBullet,
//   addParticle, shake...
// Los enemigos originales (normal, runner, shooter...) siguen en main.js para el modo infinito.
window.NB = window.NB || {};

(function () {
    const NORMAL_HP = w => 30 + 12 * w;           // vida de un enemigo normal en la oleada w
    const ENEMY_BULLET_SPEED = 5;                  // velocidad de las balas enemigas «normales»

    // Ángulo normalizado a (-π, π]
    const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
    const toPlayer = (e, game) => {
        const p = game.player, dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
        return { dx, dy, d, ux: dx / d, uy: dy / d, angle: Math.atan2(dy, dx) };
    };
    const moveToward = (e, ux, uy, speed, mv) => { e.x += ux * speed * mv; e.y += uy * speed * mv; };

    // Silueta base reutilizable: un polígono regular
    function polygon(ctx, x, y, r, sides, rot) {
        ctx.beginPath();
        for (let k = 0; k < sides; k++) {
            const a = rot + k * Math.PI * 2 / sides;
            if (k === 0) ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
            else ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        }
        ctx.closePath();
    }

    const TYPES = {
        // ═══ 🌃 Mundo 1 — Neon City ════════════════════════════════════════════

        // Zapper Drone: orbita a media distancia; parpadea 0,5 s y dispara una ráfaga de 3
        zapper: {
            cost: 1, rank: 'normal', speedCap: 0.85, r: 12, color: '#22d3ee',
            stats: w => ({ hp: NORMAL_HP(w) * 0.8, speed: 1.4 + w * 0.12, dmg: 15 + w, xp: 8 + w, points: 25 + w * 2 }),
            ORBIT: 200,
            init(e) {
                e.orbitDir = Math.random() < 0.5 ? 1 : -1;
                e.cooldown = 1500 + Math.random() * 1500;
                e.flash = 0;
            },
            update(e, game, dt, mv) {
                const tp = toPlayer(e, game);
                e.angle = tp.angle;
                if (e.flash > 0) { // aviso: quieto y parpadeando
                    e.flash -= dt;
                    if (e.flash <= 0) {
                        NB.Patterns.burst(game, e.x, e.y, tp.angle, e.elite ? 5 : 3, 0.18, ENEMY_BULLET_SPEED, 5, Math.floor(e.dmg * 0.6));
                        e.cooldown = 2400 + Math.random() * 1200;
                    }
                    return;
                }
                // Mezcla de acercarse/alejarse hasta la órbita y girar alrededor del jugador
                const radial = Math.max(-1, Math.min(1, (tp.d - this.ORBIT) / 60));
                const mx = tp.ux * radial - tp.uy * e.orbitDir * 0.9;
                const my = tp.uy * radial + tp.ux * e.orbitDir * 0.9;
                const ml = Math.hypot(mx, my) || 1;
                moveToward(e, mx / ml, my / ml, e.speed, mv);
                e.cooldown -= dt;
                if (e.cooldown <= 0 && tp.d < 450) e.flash = 500;
            },
            draw(ctx, e) {
                const blink = e.flash > 0 && Math.floor(e.flash / 70) % 2 === 0;
                ctx.save();
                ctx.translate(e.x, e.y);
                ctx.rotate(e.angle);
                ctx.shadowColor = '#22d3ee'; ctx.shadowBlur = blink ? 22 : 12;
                ctx.fillStyle = blink ? '#ffffff' : '#22d3ee';
                ctx.beginPath();
                ctx.moveTo(e.r * 1.3, 0);
                ctx.lineTo(-e.r * 0.9, e.r * 0.95);
                ctx.lineTo(-e.r * 0.5, 0);
                ctx.lineTo(-e.r * 0.9, -e.r * 0.95);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            }
        },

        // Glitch: persigue un rato y se teletransporta cerca del jugador.
        // Su «fantasma» aparece en el destino 0,7 s antes del salto.
        glitch: {
            cost: 1, rank: 'normal', speedCap: 0.85, r: 12, color: '#e879f9',
            stats: w => ({ hp: NORMAL_HP(w) * 0.7, speed: 1.1 + w * 0.15, dmg: 15 + w, xp: 8 + w, points: 25 + w * 2 }),
            WARP_TIME: 700,
            init(e) {
                e.state = 'chase';
                e.timer = 1000 + Math.random() * 2000;
            },
            update(e, game, dt, mv) {
                const tp = toPlayer(e, game);
                e.angle = tp.angle;
                e.timer -= dt;
                if (e.state === 'warp') {
                    if (e.timer <= 0) {
                        for (let k = 0; k < 6; k++) game.addParticle(e.x, e.y, '#e879f9');
                        e.x = e.tx; e.y = e.ty;
                        for (let k = 0; k < 6; k++) game.addParticle(e.x, e.y, '#e879f9');
                        e.state = 'chase';
                        e.timer = 2500;
                    }
                    return;
                }
                moveToward(e, tp.ux, tp.uy, e.speed, mv);
                if (e.timer <= 0) {
                    // Destino: a 90-130 px del jugador, dentro del mapa
                    const a = Math.random() * Math.PI * 2, dist = 90 + Math.random() * 40;
                    const map = game.map, pad = e.r + 4;
                    e.tx = Math.max(pad, Math.min(map.w - pad, game.player.x + Math.cos(a) * dist));
                    e.ty = Math.max(pad, Math.min(map.h - pad, game.player.y + Math.sin(a) * dist));
                    e.state = 'warp';
                    e.timer = this.WARP_TIME;
                    const self = this;
                    NB.Telegraphs.add({ kind: 'custom', owner: e, time: this.WARP_TIME, draw: (ctx, p) => self.drawGhost(ctx, e, p) });
                }
            },
            draw(ctx, e) {
                const warping = e.state === 'warp';
                const s = e.r * 1.6;
                ctx.save();
                ctx.translate(e.x, e.y);
                ctx.rotate(Math.PI / 4 * 0.2);
                // Separación de color (cian/magenta) que tiembla: el «fallo de sistema»
                const j = warping ? 4 : 2;
                ctx.globalAlpha = 0.5;
                ctx.fillStyle = '#22d3ee';
                ctx.fillRect(-s / 2 + (Math.random() - 0.5) * j * 2, -s / 2, s, s);
                ctx.globalAlpha = warping ? (Math.random() < 0.5 ? 0.35 : 0.9) : 1;
                ctx.shadowColor = '#e879f9'; ctx.shadowBlur = 12;
                ctx.fillStyle = '#e879f9';
                ctx.fillRect(-s / 2 + (Math.random() - 0.5) * j, -s / 2, s, s);
                ctx.shadowBlur = 0;
                ctx.fillStyle = '#1a0420';
                ctx.fillRect(-s * 0.3, -s * 0.12, s * 0.6, s * 0.24); // franja «rota»
                ctx.restore();
            },
            // Aviso del salto: silueta discontinua en el destino que se va volviendo sólida
            drawGhost(ctx, e, p) {
                const s = e.r * 1.6;
                ctx.translate(e.tx, e.ty);
                ctx.globalAlpha = 0.3 + 0.6 * p;
                ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 2;
                ctx.setLineDash([4, 4]);
                ctx.strokeRect(-s / 2, -s / 2, s, s);
                ctx.globalAlpha = 0.25 * p;
                ctx.fillStyle = '#e879f9';
                ctx.fillRect(-s / 2, -s / 2, s, s);
            }
        },

        // Brick: lento, gira despacio hacia el jugador y su frente bloquea las balas.
        // Hay que rodearlo (o usar cuchillas, rayo, fuego...)
        brick: {
            cost: 2, rank: 'normal', speedCap: 0.5, r: 18, color: '#818cf8',
            stats: w => ({ hp: NORMAL_HP(w) * 2.5, speed: 0.9 + w * 0.05, dmg: 15 + w, xp: 2 * (8 + w), points: 50 + w * 4 }),
            TURN_RATE: 1.2,             // rad/s: lo bastante lento para poder rodearlo de cerca
            SHIELD_ARC: Math.PI / 3,    // ±60° desde el frente
            init(e, game) { e.angle = toPlayer(e, game).angle; },
            update(e, game, dt, mv) {
                const tp = toPlayer(e, game);
                const turn = (e.elite ? 1.5 : this.TURN_RATE) * dt / 1000;
                e.angle = wrap(e.angle + Math.max(-turn, Math.min(turn, wrap(tp.angle - e.angle))));
                moveToward(e, tp.ux, tp.uy, e.speed, mv);
            },
            blocksBullet(e, b) {
                const a = Math.atan2(b.y - e.y, b.x - e.x);
                return Math.abs(wrap(a - e.angle)) < this.SHIELD_ARC;
            },
            draw(ctx, e) {
                const depth = e.r * 1.3, width = e.r * 2.2;
                ctx.save();
                ctx.translate(e.x, e.y);
                ctx.rotate(e.angle);
                ctx.shadowColor = '#818cf8'; ctx.shadowBlur = 10;
                ctx.fillStyle = '#4338ca';
                ctx.fillRect(-depth / 2, -width / 2, depth, width);
                // Frente brillante: el escudo
                ctx.shadowColor = '#67e8f9'; ctx.shadowBlur = 16;
                ctx.strokeStyle = '#a5f3fc'; ctx.lineWidth = 5;
                ctx.beginPath(); ctx.moveTo(depth / 2, -width / 2 - 2); ctx.lineTo(depth / 2, width / 2 + 2); ctx.stroke();
                ctx.shadowBlur = 0;
                // Espalda: punto débil (marca más oscura)
                ctx.fillStyle = '#f472b6';
                ctx.fillRect(-depth / 2, -width * 0.15, 4, width * 0.3);
                ctx.restore();
            }
        },

        // Miniboss · Traffic Light: verde corre, ámbar frena (aviso), rojo se para y dispara anillos
        traffic_light: {
            cost: 0, rank: 'miniboss', speedCap: 0.8, r: 30, color: '#22c55e', bar: 1.25, // bar: la barra de vida va más arriba (es alto)
            stats: w => ({ hp: 300 + w * 30, speed: 1.6 + w * 0.05, dmg: 50, xp: 60, points: 800 + w * 20 }),
            PHASES: { green: { time: 3000, next: 'amber', move: 1 }, amber: { time: 1000, next: 'red', move: 0.3 }, red: { time: 1500, next: 'green', move: 0 } },
            COLORS: { green: '#22c55e', amber: '#f59e0b', red: '#ef4444' },
            init(e) { e.phase = 'green'; e.timer = this.PHASES.green.time; e.secondRing = false; },
            update(e, game, dt, mv) {
                const tp = toPlayer(e, game);
                e.angle = tp.angle;
                const ph = this.PHASES[e.phase];
                moveToward(e, tp.ux, tp.uy, e.speed * ph.move, mv);
                e.timer -= dt;
                const ringDmg = Math.floor(e.dmg * 0.5);
                // En rojo dispara dos anillos: uno al pararse y otro, girado, a mitad
                if (e.phase === 'red' && !e.secondRing && e.timer <= ph.time / 2) {
                    e.secondRing = true;
                    NB.Patterns.ring(game, e.x, e.y, 16, 3.8, 7, ringDmg, Math.PI / 16);
                }
                if (e.timer <= 0) {
                    e.phase = ph.next;
                    e.timer = this.PHASES[e.phase].time;
                    e.color = this.COLORS[e.phase];
                    if (e.phase === 'red') {
                        e.secondRing = false;
                        NB.Patterns.ring(game, e.x, e.y, 16, 3.8, 7, ringDmg, 0);
                        game.shake(5);
                    }
                }
            },
            draw(ctx, e) {
                const w = e.r * 1.25, h = e.r * 2.3, c = this.COLORS[e.phase];
                ctx.save();
                ctx.translate(e.x, e.y);
                // Halo del color activo, para leer su estado de un vistazo
                ctx.shadowColor = c; ctx.shadowBlur = 24;
                ctx.fillStyle = '#111827';
                ctx.strokeStyle = c; ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.roundRect(-w / 2, -h / 2, w, h, 8);
                ctx.fill(); ctx.stroke();
                ['red', 'amber', 'green'].forEach((name, k) => {
                    const on = name === e.phase;
                    ctx.shadowColor = this.COLORS[name]; ctx.shadowBlur = on ? 20 : 0;
                    ctx.fillStyle = on ? this.COLORS[name] : '#374151';
                    ctx.beginPath(); ctx.arc(0, -h / 3 + k * h / 3, w * 0.3, 0, Math.PI * 2); ctx.fill();
                });
                ctx.restore();
            }
        },

        // Jefe · Mainframe: invoca Glitches y hace barridos láser giratorios.
        // Aviso: zona del barrido + línea inicial durante 0,8 s; a media vida, todo más rápido.
        mainframe: {
            cost: 0, rank: 'boss', speedCap: 0.8, r: 44, color: '#a855f7',
            stats: w => ({ hp: 750 + w * 50, speed: 0.8, dmg: 60, xp: 150, points: 2000 + w * 50 }),
            BEAM_LENGTH: 1600,
            init(e) {
                e.summonCd = 4000;
                e.sweepCd = 2500;
                e.busy = 0;
                e.enraged = false;
            },
            update(e, game, dt, mv) {
                const tp = toPlayer(e, game);
                e.angle = tp.angle;
                if (!e.enraged && e.hp < e.maxHp * 0.5) {
                    e.enraged = true;
                    game.shake(14);
                    for (let k = 0; k < 20; k++) game.addParticle(e.x, e.y, '#f0abfc');
                }
                if (e.busy > 0) {
                    e.busy -= dt; // quieto mientras avisa y dispara
                } else {
                    // Mantiene la distancia: se acerca si estás lejos y se aleja si estás cerca
                    const radial = tp.d > 320 ? 1 : (tp.d < 200 ? -1 : 0);
                    moveToward(e, tp.ux * radial, tp.uy * radial, e.speed, mv);
                }
                // Invocación de Glitches (máximo 5 vivos)
                e.summonCd -= dt;
                if (e.summonCd <= 0) {
                    e.summonCd = e.enraged ? 5000 : 6000;
                    const alive = game.enemies.filter(o => o.type === 'glitch' && !o.dead).length;
                    for (let k = 0; k < Math.min(2, 5 - alive); k++) {
                        const a = Math.random() * Math.PI * 2;
                        const g = game.spawnEnemy('glitch', e.x + Math.cos(a) * (e.r + 20), e.y + Math.sin(a) * (e.r + 20));
                        for (let q = 0; q < 6; q++) game.addParticle(g.x, g.y, '#e879f9');
                    }
                }
                // Barrido láser
                e.sweepCd -= dt;
                if (e.sweepCd <= 0 && e.busy <= 0) this.startSweep(e, game, tp.angle);
            },
            startSweep(e, game, aim) {
                const warn = e.enraged ? 600 : 800;
                const omega = e.enraged ? 1.6 : 1.0;                     // rad/s
                const arc = (e.enraged ? 150 : 120) * Math.PI / 180;
                const dir = Math.random() < 0.5 ? 1 : -1;
                const from = aim - dir * arc / 2, to = aim + dir * arc / 2;
                const duration = arc / omega * 1000;
                e.busy = warn + duration;
                e.sweepCd = (e.enraged ? 2600 : 3800) + warn + duration;
                const len = this.BEAM_LENGTH;
                NB.Telegraphs.add({ kind: 'wedge', owner: e, time: warn, x: e.x, y: e.y, from, to, length: len, color: '#f0abfc' });
                NB.Telegraphs.add({
                    kind: 'line', owner: e, time: warn, x: e.x, y: e.y, angle: from, length: len, color: '#f0abfc',
                    onDone: () => NB.Hazards.add({
                        kind: 'beam', owner: e, x: e.x, y: e.y, angle: from, angVel: dir * omega,
                        length: len, width: 14, dmg: 30, time: duration, color: '#f0abfc'
                    })
                });
            },
            draw(ctx, e) {
                ctx.save();
                ctx.shadowColor = '#22d3ee'; ctx.shadowBlur = 20;
                ctx.fillStyle = '#1e1b4b';
                ctx.strokeStyle = e.enraged ? '#f0abfc' : '#22d3ee'; ctx.lineWidth = 4;
                polygon(ctx, e.x, e.y, e.r, 8, Math.PI / 8);
                ctx.fill(); ctx.stroke();
                // Pantalla con un «ojo» que mira al jugador
                const sw = e.r * 1.1, sh = e.r * 0.7;
                ctx.shadowColor = '#e879f9'; ctx.shadowBlur = 14;
                ctx.fillStyle = e.enraged && Math.floor(Date.now() / 90) % 2 ? '#be185d' : '#701a75';
                ctx.fillRect(e.x - sw / 2, e.y - sh / 2, sw, sh);
                ctx.shadowBlur = 0;
                ctx.fillStyle = '#f0abfc';
                ctx.beginPath();
                ctx.arc(e.x + Math.cos(e.angle) * sw * 0.25, e.y + Math.sin(e.angle) * sh * 0.2, sh * 0.22, 0, Math.PI * 2);
                ctx.fill();
                // Líneas de barrido de la pantalla
                ctx.globalAlpha = 0.25;
                ctx.fillStyle = '#000';
                for (let y = -sh / 2; y < sh / 2; y += 4) ctx.fillRect(e.x - sw / 2, e.y + y, sw, 1.5);
                ctx.restore();
            }
        },

        // ═══ ☣️ Mundo 2 — Toxic Sewers ═════════════════════════════════════════

        // Slime: persigue y al morir se divide (grande → 2 medianos → 2 minis cada uno)
        slime: {
            cost: 2, rank: 'normal', speedCap: 0.85, r: 16, color: '#4ade80',
            // size 3 = grande, 2 = mediano, 1 = mini
            SIZES: { 3: { hp: 1.0, r: 16, xp: 0.5, dmg: 1.0 }, 2: { hp: 0.45, r: 11, xp: 0.35, dmg: 0.8 }, 1: { hp: 0.2, r: 7, xp: 0.25, dmg: 0.6 } },
            stats(w, opts) {
                const sz = this.SIZES[(opts && opts.size) || 3];
                return { hp: NORMAL_HP(w) * sz.hp, r: sz.r, speed: 1.3 + w * 0.12, dmg: Math.round((15 + w) * sz.dmg), xp: Math.max(1, Math.round((8 + w) * sz.xp)), points: 15 + w };
            },
            init(e, game, opts) { e.size = (opts && opts.size) || 3; e.wobble = Math.random() * 6; },
            update(e, game, dt, mv) {
                const tp = toPlayer(e, game);
                e.angle = tp.angle;
                e.wobble += dt / 160;
                moveToward(e, tp.ux, tp.uy, e.speed, mv);
            },
            onDeath(e, game) {
                if (e.size <= 1) return;
                // Los trozos salen hacia los lados para que no se queden encima
                const a = e.angle + Math.PI / 2;
                for (const side of [-1, 1]) {
                    const c = game.spawnEnemy('slime', e.x + Math.cos(a) * side * e.r, e.y + Math.sin(a) * side * e.r, { size: e.size - 1 });
                    for (let k = 0; k < 3; k++) game.addParticle(c.x, c.y, '#86efac');
                }
            },
            draw(ctx, e) {
                // Gota que se estira un poco al moverse
                const sx = 1 + Math.sin(e.wobble) * 0.08, sy = 1 - Math.sin(e.wobble) * 0.08;
                ctx.save();
                ctx.translate(e.x, e.y);
                ctx.scale(sx, sy);
                ctx.shadowColor = '#4ade80'; ctx.shadowBlur = 12;
                ctx.fillStyle = '#22c55e';
                ctx.beginPath();
                ctx.moveTo(0, -e.r * 1.25);
                ctx.bezierCurveTo(e.r * 0.9, -e.r * 0.5, e.r * 1.1, e.r, 0, e.r);
                ctx.bezierCurveTo(-e.r * 1.1, e.r, -e.r * 0.9, -e.r * 0.5, 0, -e.r * 1.25);
                ctx.fill();
                ctx.shadowBlur = 0;
                ctx.fillStyle = 'rgba(220,252,231,0.7)'; // brillo
                ctx.beginPath(); ctx.arc(-e.r * 0.35, -e.r * 0.2, e.r * 0.22, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            }
        },

        // Spitter: se queda lejos y escupe ácido donde estás (círculo de aviso → charco 3 s)
        spitter: {
            // coste 2: cada Spitter llena el suelo de charcos, así que no pueden salir muchos
            cost: 2, rank: 'normal', speedCap: 0.7, r: 13, color: '#84cc16',
            stats: w => ({ hp: NORMAL_HP(w) * 1.2, speed: 1.0 + w * 0.07, dmg: 15 + w, xp: 10 + w, points: 40 + w * 3 }),
            WARN: 900,
            init(e) { e.cooldown = 1500 + Math.random() * 1500; e.mouth = 0; },
            update(e, game, dt, mv) {
                const tp = toPlayer(e, game);
                e.angle = tp.angle;
                // Distancia de seguridad: retrocede si te acercas, se acerca si te alejas
                const radial = tp.d < 200 ? -0.6 : (tp.d > 320 ? 1 : 0);
                moveToward(e, tp.ux * radial, tp.uy * radial, e.speed, mv);
                if (e.mouth > 0) e.mouth -= dt;
                e.cooldown -= dt;
                if (e.cooldown <= 0 && tp.d < 520) {
                    e.cooldown = 3000 + Math.random() * 600;
                    e.mouth = 300;
                    const x = game.player.x, y = game.player.y, dmg = Math.floor(e.dmg * 0.5);
                    NB.Telegraphs.add({
                        kind: 'circle', owner: e, time: this.WARN, x, y, r: 45, color: '#a3e635',
                        onDone: () => NB.Hazards.add({ kind: 'puddle', x, y, r: 45, dmg, time: 3000, color: '#a3e635' })
                    });
                }
            },
            draw(ctx, e) {
                ctx.save();
                ctx.translate(e.x, e.y);
                ctx.rotate(e.angle);
                ctx.shadowColor = '#84cc16'; ctx.shadowBlur = 12;
                ctx.fillStyle = '#65a30d';
                // Boca abierta (más al escupir)
                const open = 0.35 + (e.mouth > 0 ? 0.35 : 0);
                ctx.beginPath();
                ctx.arc(0, 0, e.r, open, Math.PI * 2 - open);
                ctx.lineTo(0, 0);
                ctx.closePath();
                ctx.fill();
                ctx.shadowBlur = 0;
                ctx.fillStyle = '#ecfccb';
                ctx.beginPath(); ctx.arc(-e.r * 0.2, -e.r * 0.45, e.r * 0.2, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            }
        },

        // Rat Pack: 5 ratas en fila; la cabeza persigue y las demás siguen su rastro.
        // Si muere la cabeza, la siguiente pasa a liderar.
        rat: {
            // coste 4 por grupo: son más rápidas que el jugador, así que no conviene que salgan muchas
            cost: 4, rank: 'normal', speedCap: 1.15, r: 7, color: '#fde047',
            stats: w => ({ hp: NORMAL_HP(w) * 0.35, speed: 2.0 + w * 0.12, dmg: Math.round((15 + w) * 0.7), xp: 4 + Math.round(w / 2), points: 12 + w }),
            SPACING: 16,
            spawnGroup(game, x, y, opts) {
                let ahead = null;
                const p = game.player, a = Math.atan2(p.y - y, p.x - x);
                for (let k = 0; k < 5; k++) {
                    const rat = game.spawnEnemy('rat', x - Math.cos(a) * k * this.SPACING, y - Math.sin(a) * k * this.SPACING, opts);
                    rat.ahead = ahead;
                    rat.angle = a;
                    ahead = rat;
                }
            },
            init(e) { e.ahead = null; e.wiggle = Math.random() * 6; },
            update(e, game, dt, mv) {
                if (e.ahead && !e.ahead.dead) {
                    // Sigue a la rata de delante sin pegarse
                    const dx = e.ahead.x - e.x, dy = e.ahead.y - e.y, d = Math.hypot(dx, dy) || 1;
                    e.angle = Math.atan2(dy, dx);
                    const step = Math.min(d - this.SPACING, e.speed * 1.4 * mv);
                    if (step > 0) { e.x += dx / d * step; e.y += dy / d * step; }
                    return;
                }
                // Cabeza: persigue con un pequeño zigzag de serpiente
                const tp = toPlayer(e, game);
                e.wiggle += dt / 180;
                const a = tp.angle + Math.sin(e.wiggle) * 0.5;
                e.angle = a;
                moveToward(e, Math.cos(a), Math.sin(a), e.speed, mv);
            },
            draw(ctx, e) {
                const head = !e.ahead || e.ahead.dead;
                ctx.save();
                ctx.translate(e.x, e.y);
                ctx.rotate(e.angle);
                ctx.shadowColor = '#fde047'; ctx.shadowBlur = 10;
                ctx.fillStyle = head ? '#fef08a' : '#eab308';
                ctx.beginPath();
                ctx.moveTo(e.r * 1.4, 0); ctx.lineTo(0, e.r); ctx.lineTo(-e.r * 1.2, 0); ctx.lineTo(0, -e.r);
                ctx.closePath();
                ctx.fill();
                if (head) {
                    ctx.shadowBlur = 0;
                    ctx.fillStyle = '#7f1d1d';
                    ctx.beginPath(); ctx.arc(e.r * 0.5, 0, e.r * 0.28, 0, Math.PI * 2); ctx.fill();
                }
                ctx.restore();
            }
        },

        // Bloater: lento y gordo; al morir se hincha 0,6 s y suelta una nube tóxica
        bloater: {
            cost: 2, rank: 'normal', speedCap: 0.45, r: 19, color: '#eab308',
            stats: w => ({ hp: NORMAL_HP(w) * 1.6, speed: 0.7 + w * 0.04, dmg: 15 + w, xp: 12 + w, points: 45 + w * 3 }),
            CLOUD_R: 70, SWELL: 600,
            init(e) { e.pulse = Math.random() * 6; },
            update(e, game, dt, mv) {
                const tp = toPlayer(e, game);
                e.angle = tp.angle;
                e.pulse += dt / 300;
                moveToward(e, tp.ux, tp.uy, e.speed, mv);
            },
            onDeath(e, game) {
                const x = e.x, y = e.y, R = this.CLOUD_R, dmg = Math.floor(e.dmg * 0.6);
                // Aviso: la nube se hincha antes de hacer daño (sin owner: el Bloater ya ha muerto)
                NB.Telegraphs.add({
                    kind: 'custom', time: this.SWELL,
                    draw: (ctx, p) => {
                        ctx.globalAlpha = 0.25 + 0.35 * p;
                        ctx.fillStyle = '#bef264';
                        ctx.beginPath(); ctx.arc(x, y, 20 + (R - 20) * p, 0, Math.PI * 2); ctx.fill();
                    },
                    onDone: () => NB.Hazards.add({ kind: 'puddle', x, y, r: R, dmg, time: 2500, color: '#bef264' })
                });
            },
            draw(ctx, e) {
                const r = e.r * (1 + Math.sin(e.pulse) * 0.05);
                ctx.save();
                ctx.shadowColor = '#facc15'; ctx.shadowBlur = 14;
                ctx.fillStyle = '#ca8a04';
                ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, Math.PI * 2); ctx.fill();
                ctx.shadowBlur = 0;
                ctx.fillStyle = '#84cc16'; // manchas tóxicas
                for (let k = 0; k < 4; k++) {
                    const a = k * 1.7 + 0.4;
                    ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * r * 0.5, e.y + Math.sin(a) * r * 0.5, r * 0.18, 0, Math.PI * 2); ctx.fill();
                }
                ctx.restore();
            }
        },

        // Miniboss · Mother Slime: suelta charcos cada 25% de vida perdida y al morir se divide en 4
        mother_slime: {
            cost: 0, rank: 'miniboss', speedCap: 0.6, r: 34, color: '#4ade80',
            stats: w => ({ hp: 300 + w * 30, speed: 1.0 + w * 0.03, dmg: 50, xp: 60, points: 800 + w * 20 }),
            init(e) { e.nextPuddle = 0.75; e.wobble = 0; },
            update(e, game, dt, mv) {
                const tp = toPlayer(e, game);
                e.angle = tp.angle;
                e.wobble += dt / 220;
                moveToward(e, tp.ux, tp.uy, e.speed, mv);
                if (e.hp / e.maxHp <= e.nextPuddle) {
                    e.nextPuddle -= 0.25;
                    const x = e.x, y = e.y, dmg = Math.floor((15 + e.w) * 0.5);
                    NB.Telegraphs.add({
                        kind: 'circle', time: 500, x, y, r: 65, color: '#4ade80',
                        onDone: () => NB.Hazards.add({ kind: 'puddle', x, y, r: 65, dmg, time: 3500, color: '#4ade80' })
                    });
                    game.shake(6);
                }
            },
            onDeath(e, game) {
                for (let k = 0; k < 4; k++) {
                    const a = k * Math.PI / 2 + Math.PI / 4;
                    game.spawnEnemy('slime', e.x + Math.cos(a) * 24, e.y + Math.sin(a) * 24, { size: 2 });
                }
            },
            draw(ctx, e) { TYPES.slime.draw(ctx, e); }
        },

        // Jefe · Sludge King: deja rastro tóxico; se sumerge (intocable, solo su sombra te sigue)
        // y emerge bajo ti con un anillo de ácido tras 0,8 s de aviso
        sludge_king: {
            cost: 0, rank: 'boss', speedCap: 0.7, r: 46, color: '#65a30d',
            stats: w => ({ hp: 750 + w * 50, speed: 1.0, dmg: 60, xp: 150, points: 2000 + w * 50 }),
            DIVE: 2000, EMERGE_WARN: 800, EMERGE_R: 75,
            init(e) { e.state = 'walk'; e.timer = 5000; e.trail = 0; e.enraged = false; },
            update(e, game, dt, mv) {
                const tp = toPlayer(e, game);
                e.angle = tp.angle;
                const puddleDmg = Math.floor((15 + e.w) * 0.5);
                if (!e.enraged && e.hp < e.maxHp * 0.5) { e.enraged = true; game.shake(12); }
                e.timer -= dt;
                if (e.state === 'walk') {
                    moveToward(e, tp.ux, tp.uy, e.speed, mv);
                    // Rastro tóxico
                    e.trail -= dt;
                    if (e.trail <= 0) {
                        e.trail = e.enraged ? 200 : 250;
                        NB.Hazards.add({ kind: 'puddle', x: e.x - tp.ux * e.r, y: e.y - tp.uy * e.r, r: 24, dmg: puddleDmg, time: 2500, color: '#65a30d' });
                    }
                    if (e.timer <= 0) { // se sumerge
                        e.state = 'dive'; e.timer = this.DIVE; e.untargetable = true;
                        for (let k = 0; k < 14; k++) game.addParticle(e.x, e.y, '#65a30d');
                    }
                } else if (e.state === 'dive') {
                    // Su sombra te persigue más rápido que andando
                    moveToward(e, tp.ux, tp.uy, game.capSpeed(e.speed * 2.4, 0.8), mv);
                    if (e.timer <= 0) {
                        e.state = 'emerge'; e.timer = this.EMERGE_WARN;
                        NB.Telegraphs.add({ kind: 'circle', owner: e, time: this.EMERGE_WARN, x: e.x, y: e.y, r: this.EMERGE_R, color: '#a3e635' });
                    }
                } else if (e.state === 'emerge' && e.timer <= 0) {
                    e.state = 'walk'; e.timer = e.enraged ? 7000 : 9000; e.untargetable = false;
                    NB.Patterns.ring(game, e.x, e.y, 20, 3.5, 7, Math.floor(e.dmg * 0.4), Math.random());
                    NB.Hazards.add({ kind: 'puddle', x: e.x, y: e.y, r: this.EMERGE_R, dmg: puddleDmg, time: 2000, color: '#a3e635' });
                    game.shake(12);
                    // Si sale justo debajo del jugador, el golpe se nota
                    if (tp.d < this.EMERGE_R) game.damagePlayer(e.dmg * 0.5);
                }
            },
            draw(ctx, e) {
                ctx.save();
                if (e.untargetable) {
                    // Sumergido: solo una sombra con burbujas
                    ctx.globalAlpha = 0.45;
                    ctx.fillStyle = '#052e16';
                    ctx.beginPath(); ctx.ellipse(e.x, e.y, e.r * 1.1, e.r * 0.6, 0, 0, Math.PI * 2); ctx.fill();
                    ctx.globalAlpha = 0.8;
                    ctx.fillStyle = '#a3e635';
                    for (let k = 0; k < 3; k++) {
                        const t = (Date.now() / 300 + k) % 3;
                        ctx.beginPath(); ctx.arc(e.x + (k - 1) * e.r * 0.5, e.y - t * 4, 3, 0, Math.PI * 2); ctx.fill();
                    }
                    ctx.restore();
                    return;
                }
                ctx.shadowColor = '#84cc16'; ctx.shadowBlur = 22;
                ctx.fillStyle = e.enraged ? '#3f6212' : '#4d7c0f';
                ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill();
                // Corona de lodo
                ctx.fillStyle = '#facc15';
                ctx.beginPath();
                for (let k = 0; k < 5; k++) {
                    const a = -Math.PI / 2 + (k - 2) * 0.35;
                    ctx.moveTo(e.x + Math.cos(a - 0.12) * e.r * 0.8, e.y + Math.sin(a - 0.12) * e.r * 0.8);
                    ctx.lineTo(e.x + Math.cos(a) * e.r * 1.35, e.y + Math.sin(a) * e.r * 1.35);
                    ctx.lineTo(e.x + Math.cos(a + 0.12) * e.r * 0.8, e.y + Math.sin(a + 0.12) * e.r * 0.8);
                }
                ctx.fill();
                // Ojos que miran al jugador
                ctx.shadowBlur = 0;
                ctx.fillStyle = '#ecfccb';
                for (const s of [-1, 1]) {
                    const ox = Math.cos(e.angle) * e.r * 0.35 + Math.cos(e.angle + Math.PI / 2) * s * e.r * 0.3;
                    const oy = Math.sin(e.angle) * e.r * 0.35 + Math.sin(e.angle + Math.PI / 2) * s * e.r * 0.3;
                    ctx.beginPath(); ctx.arc(e.x + ox, e.y + oy, e.r * 0.13, 0, Math.PI * 2); ctx.fill();
                }
                ctx.restore();
            }
        },

        // ═══ 🔥 Mundo 3 — Crimson Core ═════════════════════════════════════════

        // Lancer: se acerca, apunta (línea roja 0,6 s) y carga en línea recta.
        // Después queda aturdido 1 s y recibe un 50% más de daño.
        lancer: {
            // coste 2: su carga es un ataque fuerte y con muchos a la vez la pantalla se llena de líneas
            cost: 2, rank: 'normal', speedCap: 0.85, r: 12, color: '#ef4444',
            stats: w => ({ hp: NORMAL_HP(w) * 1.4, speed: 1.3 + w * 0.08, dmg: 15 + w, xp: 9 + w, points: 35 + w * 3 }),
            AIM: 600, CHARGE: 450, CHARGE_SPEED: 11, STUN: 1000,
            init(e) { e.state = 'approach'; e.timer = 0; },
            update(e, game, dt, mv) {
                const tp = toPlayer(e, game);
                e.timer -= dt;
                if (e.state === 'approach') {
                    e.angle = tp.angle;
                    moveToward(e, tp.ux, tp.uy, e.speed, mv);
                    if (tp.d < 260) {
                        e.state = 'aim'; e.timer = this.AIM; e.chargeAngle = tp.angle;
                        NB.Telegraphs.add({ kind: 'line', owner: e, time: this.AIM, x: e.x, y: e.y, angle: tp.angle, length: this.CHARGE_SPEED * 60 * this.CHARGE / 1000 + 20, color: '#ef4444' });
                    }
                } else if (e.state === 'aim') {
                    if (e.timer <= 0) { e.state = 'charge'; e.timer = this.CHARGE; }
                } else if (e.state === 'charge') {
                    // Carga avisada: puede superar el tope de velocidad porque va en línea recta y se ve venir
                    moveToward(e, Math.cos(e.chargeAngle), Math.sin(e.chargeAngle), this.CHARGE_SPEED, mv);
                    if (e.timer <= 0) { e.state = 'stun'; e.timer = this.STUN; }
                } else if (e.state === 'stun') {
                    if (e.timer <= 0) { e.state = 'approach'; e.timer = 0; }
                }
            },
            damageTakenMult: e => e.state === 'stun' ? 1.5 : 1,
            draw(ctx, e) {
                ctx.save();
                ctx.translate(e.x, e.y);
                ctx.rotate(e.state === 'aim' || e.state === 'charge' ? e.chargeAngle : e.angle);
                const stun = e.state === 'stun';
                ctx.shadowColor = '#ef4444'; ctx.shadowBlur = e.state === 'charge' ? 22 : 12;
                ctx.fillStyle = stun ? '#7f1d1d' : '#ef4444';
                ctx.beginPath();
                ctx.moveTo(e.r * 1.6, 0);
                ctx.lineTo(-e.r, e.r * 0.8);
                ctx.lineTo(-e.r * 0.4, 0);
                ctx.lineTo(-e.r, -e.r * 0.8);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
                if (stun) {
                    // Estrellitas de aturdido
                    ctx.save();
                    ctx.fillStyle = '#fde047';
                    for (let k = 0; k < 3; k++) {
                        const a = Date.now() / 200 + k * 2.1;
                        ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * e.r * 1.3, e.y - e.r - 4 + Math.sin(a) * 3, 2.5, 0, Math.PI * 2); ctx.fill();
                    }
                    ctx.restore();
                }
            }
        },

        // Pulse Node: torreta fija dentro del mapa. Brilla 0,5 s y lanza un anillo con un hueco que gira.
        pulse_node: {
            cost: 2, rank: 'normal', speedCap: 0, r: 16, color: '#fb923c',
            spawnInside: true, maxPerWave: 3,
            stats: w => ({ hp: NORMAL_HP(w) * 1.5, speed: 0, dmg: 15 + w, xp: 12 + w, points: 50 + w * 3 }),
            CHARGE: 500, PERIOD: 2500, BULLETS: 18,
            init(e) { e.cooldown = 1000 + Math.random() * 1500; e.charge = 0; e.gap = Math.floor(Math.random() * 18); e.spin = 0; },
            update(e, game, dt) {
                e.spin += dt / 900;
                if (e.charge > 0) {
                    e.charge -= dt;
                    if (e.charge <= 0) {
                        const gaps = [e.gap, (e.gap + 1) % this.BULLETS, (e.gap + 2) % this.BULLETS];
                        NB.Patterns.ring(game, e.x, e.y, this.BULLETS, 2.6, 6, Math.floor(e.dmg * 0.6), 0, gaps);
                        e.gap = (e.gap + 2) % this.BULLETS; // el hueco gira en cada anillo
                        e.cooldown = this.PERIOD;
                    }
                    return;
                }
                e.cooldown -= dt;
                if (e.cooldown <= 0) e.charge = this.CHARGE;
            },
            draw(ctx, e) {
                const glow = e.charge > 0 ? 1 - e.charge / this.CHARGE : 0;
                ctx.save();
                ctx.shadowColor = '#fb923c'; ctx.shadowBlur = 10 + glow * 25;
                ctx.fillStyle = glow > 0 ? `rgb(${251},${146 + glow * 100},${60 + glow * 180})` : '#ea580c';
                polygon(ctx, e.x, e.y, e.r, 6, e.spin);
                ctx.fill();
                ctx.shadowBlur = 0;
                ctx.fillStyle = '#431407';
                polygon(ctx, e.x, e.y, e.r * 0.45, 6, -e.spin);
                ctx.fill();
                ctx.restore();
            }
        },

        // Warden: protege con su aura (los de dentro reciben un 50% menos de daño). A sí mismo no.
        warden: {
            // máximo 4: varios Wardens juntos se protegen entre ellos
            cost: 2, rank: 'normal', speedCap: 0.6, r: 15, color: '#fbbf24', maxPerWave: 4,
            aura: { kind: 'shield', radius: 130 },
            stats: w => ({ hp: NORMAL_HP(w) * 1.4, speed: 1.0 + w * 0.05, dmg: 15 + w, xp: 12 + w, points: 50 + w * 3 }),
            update(e, game, dt, mv) {
                const tp = toPlayer(e, game);
                e.angle = tp.angle;
                // Va hacia el centro de sus aliados cercanos, sin acercarse demasiado al jugador
                let cx = 0, cy = 0, n = 0;
                for (const o of game.enemies) {
                    if (o === e || o.dead || o.type === 'warden') continue;
                    if (Math.hypot(o.x - e.x, o.y - e.y) < 400) { cx += o.x; cy += o.y; n++; }
                }
                let tx, ty;
                if (n > 0) { tx = cx / n; ty = cy / n; } else { tx = game.player.x; ty = game.player.y; }
                if (tp.d < 180) { tx = e.x - tp.ux * 100; ty = e.y - tp.uy * 100; }
                const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy);
                if (d > 10) moveToward(e, dx / d, dy / d, e.speed, mv);
            },
            draw(ctx, e) {
                ctx.save();
                ctx.shadowColor = '#fbbf24'; ctx.shadowBlur = 14;
                ctx.fillStyle = '#b45309';
                ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 0.6, 0, Math.PI * 2); ctx.stroke();
                ctx.restore();
            }
        },

        // Mender: frágil; se esconde detrás de otros enemigos y los cura
        mender: {
            cost: 1, rank: 'normal', speedCap: 0.85, r: 9, color: '#4ade80', maxPerWave: 4,
            aura: { kind: 'heal', radius: 120, rate: 0.03, bossRate: 0.005 },
            stats: w => ({ hp: NORMAL_HP(w) * 0.5, speed: 1.4 + w * 0.08, dmg: 10 + w, xp: 10 + w, points: 45 + w * 3 }),
            update(e, game, dt, mv) {
                const p = game.player;
                // Escondite: el aliado más cercano, por el lado contrario al jugador
                let best = null, bd = Infinity;
                for (const o of game.enemies) {
                    if (o === e || o.dead || o.type === 'mender') continue;
                    const d = Math.hypot(o.x - e.x, o.y - e.y);
                    if (d < bd) { bd = d; best = o; }
                }
                let tx, ty;
                if (best) {
                    const ax = best.x - p.x, ay = best.y - p.y, al = Math.hypot(ax, ay) || 1;
                    tx = best.x + ax / al * (best.r + 26); ty = best.y + ay / al * (best.r + 26);
                } else {
                    // Sin aliados: huye
                    const tp = toPlayer(e, game);
                    tx = e.x - tp.ux * 100; ty = e.y - tp.uy * 100;
                }
                const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy);
                e.angle = Math.atan2(p.y - e.y, p.x - e.x);
                if (d > 6) moveToward(e, dx / d, dy / d, e.speed, mv);
            },
            draw(ctx, e) {
                const s = e.r;
                ctx.save();
                ctx.shadowColor = '#4ade80'; ctx.shadowBlur = 12;
                ctx.fillStyle = '#dcfce7';
                ctx.fillRect(e.x - s * 0.4, e.y - s, s * 0.8, s * 2);
                ctx.fillRect(e.x - s, e.y - s * 0.4, s * 2, s * 0.8);
                ctx.shadowBlur = 0;
                ctx.fillStyle = '#16a34a';
                ctx.fillRect(e.x - s * 0.2, e.y - s * 0.7, s * 0.4, s * 1.4);
                ctx.fillRect(e.x - s * 0.7, e.y - s * 0.2, s * 1.4, s * 0.4);
                ctx.restore();
            }
        },

        // Miniboss · Twin Cores: dos núcleos que giran unidos por un rayo que quema.
        // Si uno muere, el otro lo revive a los 3 s (con media vida): hay que matarlos casi a la vez.
        twin_core: {
            cost: 0, rank: 'miniboss', speedCap: 0.6, r: 24, color: '#f43f5e',
            stats: w => ({ hp: (300 + w * 30) * 0.6, speed: 1.0 + w * 0.02, dmg: 50, xp: 30, points: 400 + w * 10 }),
            SEP: 110, SPIN: 0.8, REVIVE: 3000,
            spawnGroup(game, x, y) {
                const pair = { cx: x, cy: y, angle: 0, cores: [null, null] };
                for (const slot of [0, 1]) this.spawnCore(game, pair, slot, false);
            },
            spawnCore(game, pair, slot, revived) {
                const a = pair.angle + slot * Math.PI;
                const c = game.spawnEnemy('twin_core', pair.cx + Math.cos(a) * this.SEP, pair.cy + Math.sin(a) * this.SEP);
                c.pair = pair; c.slot = slot;
                if (revived) { c.hp = c.maxHp * 0.5; c.xpDrop = 0; c.points = 0; } // no se puede «farmear»
                pair.cores[slot] = c;
                const other = pair.cores[1 - slot];
                if (other && !other.dead) {
                    NB.Hazards.add({ kind: 'tether', a: pair.cores[0], b: pair.cores[1], width: 6, dmg: Math.floor(c.dmg * 0.4), color: '#fb7185' });
                }
                return c;
            },
            init(e) { e.cooldown = 1500 + Math.random() * 1000; },
            update(e, game, dt, mv) {
                const pair = e.pair;
                const tp = toPlayer(e, game);
                e.angle = tp.angle;
                // El núcleo vivo de menor número mueve a la pareja
                const leader = pair.cores.find(c => c && !c.dead);
                if (leader === e) {
                    pair.angle += this.SPIN * dt / 1000;
                    const dx = game.player.x - pair.cx, dy = game.player.y - pair.cy, d = Math.hypot(dx, dy) || 1;
                    if (d > 140) { pair.cx += dx / d * e.speed * mv; pair.cy += dy / d * e.speed * mv; }
                    // Que los dos núcleos quepan siempre dentro del mapa
                    const m = this.SEP + e.r, map = game.map;
                    pair.cx = Math.max(m, Math.min(map.w - m, pair.cx));
                    pair.cy = Math.max(m, Math.min(map.h - m, pair.cy));
                }
                const a = pair.angle + e.slot * Math.PI;
                e.x = pair.cx + Math.cos(a) * this.SEP;
                e.y = pair.cy + Math.sin(a) * this.SEP;
                // Ráfaga corta hacia el jugador
                e.cooldown -= dt;
                if (e.cooldown <= 0) {
                    e.cooldown = 2200;
                    NB.Patterns.burst(game, e.x, e.y, tp.angle, 3, 0.2, ENEMY_BULLET_SPEED, 6, Math.floor(e.dmg * 0.4));
                }
            },
            onDeath(e, game) {
                const pair = e.pair, other = pair.cores[1 - e.slot];
                if (!other || other.dead) return; // los dos muertos: fin
                // El otro núcleo lo revive a los 3 s si sigue vivo (anillo de aviso en el hueco)
                const self = this;
                NB.Telegraphs.add({
                    kind: 'custom', owner: other, time: this.REVIVE,
                    draw: (ctx, p) => {
                        const a = pair.angle + e.slot * Math.PI;
                        const x = pair.cx + Math.cos(a) * self.SEP, y = pair.cy + Math.sin(a) * self.SEP;
                        ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 3; ctx.globalAlpha = 0.8;
                        ctx.beginPath(); ctx.arc(x, y, 26, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); ctx.stroke();
                    },
                    onDone: () => self.spawnCore(game, pair, e.slot, true)
                });
            },
            draw(ctx, e) {
                ctx.save();
                const pulse = 1 + Math.sin(Date.now() / 160 + e.slot * 3) * 0.06;
                ctx.shadowColor = '#f43f5e'; ctx.shadowBlur = 22;
                ctx.fillStyle = '#9f1239';
                ctx.beginPath(); ctx.arc(e.x, e.y, e.r * pulse, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#fda4af';
                ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 0.45 * pulse, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            }
        },

        // Superjefe · The Core: corazón fijo en el centro con tres fases
        //   1) espirales de balas; 2) además invoca Lancers; 3) (<30%) la arena arde y se estrecha
        the_core: {
            cost: 0, rank: 'superboss', speedCap: 0, r: 60, color: '#f43f5e',
            spawnAt: 'center',
            stats: w => ({ hp: 1350 + w * 80, speed: 0, dmg: 75, xp: 250, points: 5000 + w * 100 }),
            init(e) { e.phase = 1; e.spiralCd = 1500; e.spin = 0; e.summonCd = 2000; e.beat = 0; },
            update(e, game, dt) {
                const frac = e.hp / e.maxHp;
                e.beat += dt;
                // Cambios de fase, con aviso en pantalla
                if (e.phase === 1 && frac <= 0.66) {
                    e.phase = 2; game.shake(16);
                    game.warn(NB.t('boss.core_phase2'), '#f97316');
                } else if (e.phase === 2 && frac <= 0.30) {
                    e.phase = 3; game.shake(20);
                    game.warn(NB.t('boss.core_phase3'), '#ef4444', 2500);
                    // La arena es lo que se ve en pantalla (en el infinito el mapa puede ser más grande)
                    const view = game.view, start = Math.hypot(view.w, view.h) / 2;
                    // 1 s de aviso (el borde parpadea en el sitio donde empezará a arder) y luego se estrecha
                    NB.Telegraphs.add({
                        kind: 'custom', owner: e, time: 1000,
                        draw: (ctx, p) => {
                            ctx.globalAlpha = 0.4 + 0.4 * Math.sin(p * 30);
                            ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 6;
                            ctx.strokeRect(view.x + 3, view.y + 3, view.w - 6, view.h - 6);
                        },
                        onDone: () => NB.Hazards.add({
                            kind: 'arenaWall', owner: e, cx: e.x, cy: e.y, r: start, minR: Math.min(view.w, view.h) * 0.3,
                            shrink: 28, dmg: 25, color: '#fb923c'
                        })
                    });
                }
                // Espirales giratorias de 4 brazos
                e.spiralCd -= dt;
                if (e.spiralCd <= 0) {
                    e.spiralCd = e.phase === 1 ? 200 : (e.phase === 2 ? 300 : 260);
                    e.spin += 0.22;
                    NB.Patterns.ring(game, e.x, e.y, 4, 3.2, 7, Math.floor(e.dmg * 0.33), e.spin);
                }
                // Fase 2 en adelante: invoca Lancers (máximo 4 vivos)
                if (e.phase >= 2) {
                    e.summonCd -= dt;
                    if (e.summonCd <= 0) {
                        e.summonCd = 6000;
                        const alive = game.enemies.filter(o => o.type === 'lancer' && !o.dead).length;
                        for (let k = 0; k < Math.min(2, 4 - alive); k++) {
                            const a = Math.random() * Math.PI * 2;
                            const l = game.spawnEnemy('lancer', e.x + Math.cos(a) * (e.r + 30), e.y + Math.sin(a) * (e.r + 30));
                            for (let q = 0; q < 6; q++) game.addParticle(l.x, l.y, '#ef4444');
                        }
                    }
                }
            },
            draw(ctx, e) {
                // Latido: más rápido en cada fase
                const bpm = [0, 700, 500, 350][e.phase];
                const beat = Math.max(0, Math.sin(e.beat / bpm * Math.PI * 2)) ** 4;
                const r = e.r * (1 + beat * 0.08);
                ctx.save();
                ctx.shadowColor = '#f43f5e'; ctx.shadowBlur = 30 + beat * 20;
                ctx.fillStyle = '#7f1d1d';
                ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, Math.PI * 2); ctx.fill();
                // Venas
                ctx.shadowBlur = 0;
                ctx.strokeStyle = e.phase === 3 ? '#fdba74' : '#f87171'; ctx.lineWidth = 3;
                for (let k = 0; k < 6; k++) {
                    const a = k * Math.PI / 3 + e.spin * 0.2;
                    ctx.beginPath();
                    ctx.moveTo(e.x + Math.cos(a) * r * 0.35, e.y + Math.sin(a) * r * 0.35);
                    ctx.quadraticCurveTo(e.x + Math.cos(a + 0.4) * r * 0.7, e.y + Math.sin(a + 0.4) * r * 0.7, e.x + Math.cos(a) * r * 0.95, e.y + Math.sin(a) * r * 0.95);
                    ctx.stroke();
                }
                ctx.fillStyle = '#fecaca';
                ctx.beginPath(); ctx.arc(e.x, e.y, r * 0.3, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            }
        },

        // ═══ 🌀 Infinito — The Rift (enemigos que solo existen aquí) ════════════

        // Phase Wraith: 2 s visible y 2 s intangible (no recibe ni hace daño, pero te persigue más rápido).
        // Parpadea 0,5 s antes de cambiar.
        phase_wraith: {
            cost: 1, rank: 'normal', speedCap: 0.85, r: 13, color: '#e9d5ff',
            stats: w => ({ hp: NORMAL_HP(w) * 0.9, speed: 1.3 + w * 0.1, dmg: 15 + w, xp: 10 + w, points: 40 + w * 3 }),
            SOLID: 2000, GHOST: 2000, WARN: 500,
            init(e, game) {
                e.phaseT = this.SOLID * Math.random();
                e.fastSpeed = game.capSpeed(e.speed * 1.4, 1.0); // intangible puede igualar tu velocidad
            },
            update(e, game, dt, mv) {
                const tp = toPlayer(e, game);
                e.angle = tp.angle;
                e.phaseT += dt;
                const span = e.untargetable ? this.GHOST : this.SOLID;
                e.warning = e.phaseT > span - this.WARN;
                if (e.phaseT >= span) { e.phaseT = 0; e.untargetable = !e.untargetable; }
                moveToward(e, tp.ux, tp.uy, e.untargetable ? e.fastSpeed : e.speed, mv);
            },
            draw(ctx, e) {
                const blink = e.warning && Math.floor(Date.now() / 70) % 2 === 0;
                ctx.save();
                ctx.globalAlpha = e.untargetable ? (blink ? 0.7 : 0.22) : (blink ? 0.45 : 1);
                ctx.shadowColor = '#c084fc'; ctx.shadowBlur = 16;
                ctx.fillStyle = '#f5f3ff';
                // Fantasma: cabeza redonda y bajo ondulado
                const r = e.r;
                ctx.beginPath();
                ctx.arc(e.x, e.y - r * 0.2, r, Math.PI, 0);
                const wave = Date.now() / 150;
                for (let k = 0; k <= 4; k++) {
                    const x = e.x + r - k * r / 2;
                    ctx.lineTo(x, e.y + r * 0.9 + Math.sin(wave + k) * 3 * (k % 2 ? 1 : -1));
                }
                ctx.closePath();
                ctx.fill();
                ctx.shadowBlur = 0;
                ctx.fillStyle = '#4c1d95';
                for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(e.x + s * r * 0.35, e.y - r * 0.25, r * 0.16, 0, Math.PI * 2); ctx.fill(); }
                ctx.restore();
            }
        },

        // Gravity Well: orbe fijo que te atrae (como mucho al 35% de tu velocidad: siempre se puede escapar).
        // Su contacto hace mucho daño.
        gravity_well: {
            cost: 3, rank: 'normal', speedCap: 0, r: 18, color: '#7c3aed',
            spawnInside: true, maxPerWave: 2,
            stats: w => ({ hp: NORMAL_HP(w) * 2, speed: 0, dmg: 30 + w * 2, xp: 16 + w, points: 70 + w * 4 }),
            PULL_R: 260, PULL: 0.35,
            init(e) { e.spin = 0; },
            update(e, game, dt, mv) {
                e.spin += dt / 400;
                const tp = toPlayer(e, game);
                if (tp.d < this.PULL_R && tp.d > e.r) {
                    const f = game.playerSpeed * this.PULL * (1 - tp.d / this.PULL_R) * mv;
                    game.pullPlayer(-tp.ux * f, -tp.uy * f);
                }
            },
            draw(ctx, e) {
                ctx.save();
                // Radio de atracción (remolino visible)
                ctx.globalAlpha = 0.12;
                ctx.strokeStyle = '#a78bfa'; ctx.lineWidth = 2;
                ctx.setLineDash([6, 10]);
                ctx.beginPath(); ctx.arc(e.x, e.y, this.PULL_R, e.spin, e.spin + Math.PI * 2); ctx.stroke();
                ctx.setLineDash([]);
                ctx.globalAlpha = 0.7;
                for (let k = 0; k < 3; k++) {
                    ctx.beginPath();
                    const a0 = e.spin * 2 + k * Math.PI * 2 / 3;
                    for (let q = 0; q <= 12; q++) {
                        const a = a0 + q * 0.25, rr = e.r * 0.6 + q * 4;
                        if (q === 0) ctx.moveTo(e.x + Math.cos(a) * rr, e.y + Math.sin(a) * rr);
                        else ctx.lineTo(e.x + Math.cos(a) * rr, e.y + Math.sin(a) * rr);
                    }
                    ctx.stroke();
                }
                ctx.globalAlpha = 1;
                ctx.shadowColor = '#7c3aed'; ctx.shadowBlur = 24;
                ctx.fillStyle = '#1e0b3a';
                ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#c4b5fd'; ctx.lineWidth = 2;
                ctx.stroke();
                ctx.restore();
            }
        },

        // Prism: al recibir un balazo, 30% de probabilidad de refractar una bala lenta hacia ti
        prism: {
            cost: 1, rank: 'normal', speedCap: 0.7, r: 13, color: '#a5f3fc',
            stats: w => ({ hp: NORMAL_HP(w) * 1.1, speed: 1.0 + w * 0.06, dmg: 15 + w, xp: 10 + w, points: 40 + w * 3 }),
            CHANCE: 0.3, MIN_GAP: 300,
            init(e) { e.flash = 0; e.lastRefract = -1e9; e.spin = 0; },
            update(e, game, dt, mv) {
                const tp = toPlayer(e, game);
                e.angle = tp.angle;
                e.spin += dt / 700;
                if (e.flash > 0) e.flash -= dt;
                const radial = tp.d > 220 ? 1 : (tp.d < 160 ? -0.5 : 0);
                moveToward(e, tp.ux * radial - tp.uy * 0.4, tp.uy * radial + tp.ux * 0.4, e.speed, mv);
            },
            onBulletHit(e, b, game) {
                const now = performance.now();
                if (now - e.lastRefract < this.MIN_GAP || Math.random() > this.CHANCE) return;
                e.lastRefract = now;
                e.flash = 200;
                const a = Math.atan2(game.player.y - e.y, game.player.x - e.x);
                game.spawnEnemyBullet(e.x, e.y, a, 3.2, 5, Math.floor(e.dmg * 0.5));
            },
            draw(ctx, e) {
                ctx.save();
                ctx.translate(e.x, e.y);
                ctx.rotate(e.spin);
                ctx.shadowColor = '#67e8f9'; ctx.shadowBlur = e.flash > 0 ? 28 : 12;
                ctx.fillStyle = e.flash > 0 ? '#ffffff' : 'rgba(165,243,252,0.85)';
                ctx.beginPath();
                ctx.moveTo(0, -e.r * 1.3); ctx.lineTo(e.r, 0); ctx.lineTo(0, e.r * 1.3); ctx.lineTo(-e.r, 0);
                ctx.closePath();
                ctx.fill();
                ctx.shadowBlur = 0;
                ctx.strokeStyle = 'rgba(14,116,144,0.7)'; ctx.lineWidth = 1.5; // facetas
                ctx.beginPath(); ctx.moveTo(0, -e.r * 1.3); ctx.lineTo(0, e.r * 1.3); ctx.moveTo(-e.r, 0); ctx.lineTo(e.r, 0); ctx.stroke();
                ctx.restore();
            }
        },

        // Mimic: copia tu patrón de disparo actual (frontal, diagonal, trasero...) y te lo devuelve
        // cada 3 s, tras un destello de 0,6 s. Cuanto más fuerte tu partida, más peligroso.
        mimic: {
            cost: 2, rank: 'normal', speedCap: 0.8, r: 15, color: '#7c3aed',
            stats: w => ({ hp: NORMAL_HP(w) * 1.3, speed: 1.2 + w * 0.06, dmg: 15 + w, xp: 14 + w, points: 60 + w * 4 }),
            PERIOD: 3000, WARN: 600, SKIN: { color: '#7c3aed', style: 'normal' },
            init(e) { e.cooldown = 1500 + Math.random() * 1500; e.flash = 0; },
            update(e, game, dt, mv) {
                const tp = toPlayer(e, game);
                e.angle = tp.angle;
                const radial = tp.d > 280 ? 1 : (tp.d < 200 ? -0.7 : 0);
                moveToward(e, tp.ux * radial, tp.uy * radial, e.speed, mv);
                if (e.flash > 0) {
                    e.flash -= dt;
                    if (e.flash <= 0) {
                        // Mismo cálculo que el disparo del jugador (patrones de skills.js), pero hacia él
                        const shots = [{ a: tp.angle, off: 0 }];
                        NB.Skills.run('onShoot', game, game.player.powerCounts, shots, tp.angle);
                        for (const s of shots) {
                            const ox = Math.cos(s.a + Math.PI / 2) * s.off, oy = Math.sin(s.a + Math.PI / 2) * s.off;
                            game.spawnEnemyBullet(e.x + ox, e.y + oy, s.a, 4.5, 5, Math.floor(e.dmg * 0.5));
                        }
                        e.cooldown = this.PERIOD;
                    }
                    return;
                }
                e.cooldown -= dt;
                if (e.cooldown <= 0) e.flash = this.WARN;
            },
            draw(ctx, e) {
                // Tu misma silueta (drawHero, el dibujo del jugador) en violeta y con contorno oscuro
                const blink = e.flash > 0 && Math.floor(e.flash / 80) % 2 === 0;
                ctx.save();
                ctx.strokeStyle = blink ? '#ffffff' : '#2e1065'; ctx.lineWidth = 4;
                ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 2, 0, Math.PI * 2); ctx.stroke();
                ctx.restore();
                drawHero(ctx, e.x, e.y, e.r, blink ? { color: '#f5f3ff', style: 'normal' } : this.SKIN, e.angle, 14);
            }
        },

        // Jefe · The Fracture: usa al azar los ataques de los tres jefes de los mundos
        // (barrido láser, inmersión y espirales) y cambia de color según el ataque.
        fracture: {
            cost: 0, rank: 'boss', speedCap: 0.7, r: 48, color: '#c084fc',
            stats: w => ({ hp: 900 + w * 60, speed: 1.0, dmg: 60, xp: 150, points: 2500 + w * 60 }),
            COLORS: { idle: '#c084fc', sweep: '#f0abfc', dive: '#a3e635', emerge: '#a3e635', spiral: '#f87171' },
            init(e) { e.mode = 'idle'; e.modeT = 2000; e.busy = 0; e.sweepCd = 1e9; e.enraged = false; e.spin = 0; e.last = null; },
            update(e, game, dt, mv) {
                const tp = toPlayer(e, game);
                e.angle = tp.angle;
                e.spin += dt / 900;
                if (!e.enraged && e.hp < e.maxHp * 0.5) { e.enraged = true; game.shake(14); }
                e.modeT -= dt;
                const puddleDmg = Math.floor((15 + e.w) * 0.5);
                if (e.mode === 'idle') {
                    const radial = tp.d > 300 ? 1 : (tp.d < 200 ? -1 : 0);
                    moveToward(e, tp.ux * radial, tp.uy * radial, e.speed, mv);
                    if (e.modeT <= 0) {
                        const options = ['sweep', 'dive', 'spiral'].filter(m => m !== e.last);
                        e.mode = e.last = options[Math.floor(Math.random() * options.length)];
                        if (e.mode === 'sweep') { TYPES.mainframe.startSweep(e, game, tp.angle); e.modeT = e.busy; }
                        else if (e.mode === 'dive') { e.untargetable = true; e.modeT = 2000; }
                        else { e.modeT = 3000; e.spiralCd = 0; }
                    }
                } else if (e.mode === 'sweep') {
                    if (e.modeT <= 0) { e.mode = 'idle'; e.modeT = e.enraged ? 1000 : 1600; }
                } else if (e.mode === 'dive') {
                    moveToward(e, tp.ux, tp.uy, game.capSpeed(e.speed * 2.4, 0.8), mv);
                    if (e.modeT <= 0) {
                        e.mode = 'emerge'; e.modeT = 800;
                        NB.Telegraphs.add({ kind: 'circle', owner: e, time: 800, x: e.x, y: e.y, r: 75, color: '#a3e635' });
                    }
                } else if (e.mode === 'emerge') {
                    if (e.modeT <= 0) {
                        e.untargetable = false;
                        NB.Patterns.ring(game, e.x, e.y, 20, 3.5, 7, Math.floor(e.dmg * 0.4), Math.random());
                        NB.Hazards.add({ kind: 'puddle', x: e.x, y: e.y, r: 75, dmg: puddleDmg, time: 2000, color: '#a3e635' });
                        if (tp.d < 75) game.damagePlayer(e.dmg * 0.5);
                        game.shake(12);
                        e.mode = 'idle'; e.modeT = e.enraged ? 1000 : 1600;
                    }
                } else if (e.mode === 'spiral') {
                    e.spiralCd -= dt;
                    if (e.spiralCd <= 0) {
                        e.spiralCd = e.enraged ? 170 : 220;
                        e.spin += 0.25;
                        NB.Patterns.ring(game, e.x, e.y, 4, 3.2, 7, Math.floor(e.dmg * 0.35), e.spin * 3);
                    }
                    if (e.modeT <= 0) { e.mode = 'idle'; e.modeT = e.enraged ? 1000 : 1600; }
                }
            },
            draw(ctx, e) {
                const c = this.COLORS[e.mode];
                ctx.save();
                if (e.untargetable) {
                    ctx.globalAlpha = 0.45;
                    ctx.fillStyle = '#052e16';
                    ctx.beginPath(); ctx.ellipse(e.x, e.y, e.r * 1.1, e.r * 0.6, 0, 0, Math.PI * 2); ctx.fill();
                    ctx.restore();
                    return;
                }
                // Esquirla: estrella irregular que gira
                ctx.translate(e.x, e.y);
                ctx.rotate(e.spin);
                ctx.shadowColor = c; ctx.shadowBlur = 26;
                ctx.fillStyle = '#1e1033';
                ctx.strokeStyle = c; ctx.lineWidth = 4;
                ctx.beginPath();
                const radii = [1, 0.55, 0.9, 0.45, 1.05, 0.6, 0.85, 0.5];
                radii.forEach((k, i) => {
                    const a = i * Math.PI * 2 / radii.length;
                    if (i === 0) ctx.moveTo(Math.cos(a) * e.r * k, Math.sin(a) * e.r * k);
                    else ctx.lineTo(Math.cos(a) * e.r * k, Math.sin(a) * e.r * k);
                });
                ctx.closePath();
                ctx.fill(); ctx.stroke();
                ctx.shadowBlur = 0;
                ctx.fillStyle = c;
                ctx.beginPath(); ctx.arc(0, 0, e.r * 0.2, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            }
        },
    };

    // Crea un enemigo listo para la partida (main.js le pone el id y lo añade a la lista)
    // opts.elite → versión élite: más grande, más rápida (sin pasar el tope), más vida y XP
    function create(typeId, x, y, w, game, opts = {}) {
        const T = TYPES[typeId];
        const s = T.stats(w, opts);
        const elite = !!opts.elite;
        const hp = Math.round(s.hp * (elite ? 2.5 : 1));
        const e = {
            type: typeId, rank: T.rank, x, y, angle: 0, elite, w,
            hp, maxHp: hp,
            r: (s.r || T.r) * (elite ? 1.3 : 1),
            speed: game.capSpeed(s.speed * (elite ? 1.15 : 1), T.speedCap),
            dmg: s.dmg, xpDrop: s.xp * (elite ? 3 : 1), points: s.points * (elite ? 3 : 1),
            color: T.color,
        };
        if (T.init) T.init(e, game, opts);
        return e;
    }

    // Elige un tipo según los pesos del elenco
    function pickWeighted(entries) {
        const total = entries.reduce((s, en) => s + en.weight, 0);
        let r = Math.random() * total;
        for (const en of entries) { if (r < en.weight) return en; r -= en.weight; }
        return entries[entries.length - 1];
    }

    NB.ENEMY_TYPES = TYPES;
    NB.Enemies = { create, pickWeighted };
})();
