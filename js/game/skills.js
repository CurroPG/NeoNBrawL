// ── Habilidades de partida (cartas al subir de nivel) ────────────────────────
// Cada habilidad es un objeto de datos:
//   id, icon, rarity ('common' | 'rare' | 'epic'), max (veces que se puede coger)
//   apply(p, lvl)                 → efecto al elegirla (lvl = nivel nuevo de la habilidad)
//   hooks opcionales, que reciben (game, lvl, ...):
//     onShoot(game, lvl, shots, angle)        → añadir o cambiar balas del disparo
//     onHit(game, lvl, bullet, enemy, dmg, opts) → al golpear (bala o cuchilla)
//     onKill(game, lvl, enemy)                → al matar a un enemigo
//     onLevelUp(game, lvl)                    → al subir de nivel
//     onShieldBreak(game, lvl)                → cuando el escudo absorbe un golpe
// `game` lo crea la partida (main.js) con lo que las habilidades pueden tocar:
//   player, enemies, damageEnemy, playerDamage, addParticle, addLightning, addBlast, hasSynergy
//
// Las sinergias (NB.SYNERGIES) se activan solas al tener todas las habilidades de `requires`.
// Usan los mismos hooks (con lvl = 1). Algunas, en vez de hook propio, cambian el efecto de
// una habilidad: esa habilidad pregunta game.hasSynergy('id').
// Nombres y descripciones van en i18n.js: skill.<id>.name y skill.<id>.desc
window.NB = window.NB || {};

(function () {
    // Probabilidad relativa de que salga cada rareza
    const RARITY_WEIGHT = { common: 60, rare: 30, epic: 10 };

    // Ángulos repartidos alrededor de 0: nivel 1 → [0], nivel 2 → [-paso/2, +paso/2]
    function spread(lvl, step) {
        const out = [];
        for (let k = 0; k < lvl; k++) out.push((k - (lvl - 1) / 2) * step);
        return out;
    }

    // Los `count` enemigos vivos más cercanos a (x, y) dentro de `radius`, sin contar los excluidos
    function nearestEnemies(game, x, y, radius, count, exclude) {
        const list = [];
        for (const e of game.enemies) {
            if (e.dead || e.untargetable || exclude(e)) continue;
            const d = (e.x - x) ** 2 + (e.y - y) ** 2;
            if (d < radius * radius) list.push({ e, d });
        }
        list.sort((a, b) => a.d - b.d);
        return list.slice(0, count).map(o => o.e);
    }

    // Los golpes de bala y de cuchilla aplican elementos; el resto (rayo, quemadura...) no
    const isDirectHit = (opts) => opts.source === 'bullet' || opts.source === 'blade';

    const SKILLS = [
        // ── Comunes: números ──────────────────────────────────────────────────
        { id: 'dmg', icon: '💥', rarity: 'common', max: 5, apply: p => { p.dmgMult += 0.2; } },
        // art: imagen de la carta (js/assets.js); si no hay, se usa el emoji de `icon`
        { id: 'spd', icon: '⚡', art: 'card.agility', rarity: 'common', max: 3, apply: p => { p.speedMult += 0.10; } },
        { id: 'rapid', icon: '🔫', rarity: 'common', max: 4, apply: p => { p.fireRateMult *= 0.85; } },
        {
            id: 'hp', icon: '❤️', rarity: 'common', max: 4, apply: p => {
                const add = Math.round(p.maxHp * 0.2);
                p.maxHp += add;
                p.hp = Math.min(p.maxHp, p.hp + add + Math.round(p.maxHp * 0.15));
            }
        },
        { id: 'pierce', icon: '👻', art: 'card.perforacion', rarity: 'common', max: 2, apply: p => { p.pierce += 1; } },
        {
            id: 'vamp', icon: '🧛', rarity: 'common', max: 3,
            onKill: (game, lvl) => {
                const p = game.player;
                p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.01 * lvl);
            }
        },
        { id: 'magnet', icon: '🧲', rarity: 'common', max: 2, apply: p => { p.magnetRadius += 70; } },
        { id: 'armor', icon: '🛡️', rarity: 'common', max: 3, apply: p => { p.armor += 0.08; } },
        { id: 'exp', icon: '🧠', rarity: 'common', max: 2, apply: p => { p.xpMult += 0.2; } },
        // Relleno: solo sale cuando no quedan suficientes cartas
        { id: 'heal', icon: '🩹', rarity: 'common', max: 99, filler: true, apply: p => { p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.35); } },

        // ── Patrones de disparo ───────────────────────────────────────────────
        // «Flecha frontal» va la primera porque sustituye la bala central por varias paralelas
        {
            id: 'front', icon: '🏹', rarity: 'epic', max: 3,
            apply: p => { p.dmgMult -= 0.15; },
            onShoot: (game, lvl, shots, angle) => {
                const parallel = [];
                for (let k = 0; k <= lvl; k++) parallel.push({ a: angle, off: (k - lvl / 2) * 14 });
                shots.splice(0, 1, ...parallel);
            }
        },
        {
            // max 1: con 2 niveles era la carta que más daño daba (+93% por carta rodeado de enemigos)
            id: 'diag', icon: '↗️', rarity: 'rare', max: 1,
            onShoot: (game, lvl, shots, angle) => {
                for (const d of spread(lvl, 0.35)) {
                    shots.push({ a: angle + Math.PI / 4 + d, off: 0 });
                    shots.push({ a: angle - Math.PI / 4 - d, off: 0 });
                }
            }
        },
        {
            id: 'rear', icon: '↩️', rarity: 'rare', max: 2,
            onShoot: (game, lvl, shots, angle) => {
                for (const d of spread(lvl, 0.2)) shots.push({ a: angle + Math.PI + d, off: 0 });
            }
        },
        {
            // max 1, por el mismo motivo que «diag»
            id: 'side', icon: '↔️', rarity: 'rare', max: 1,
            onShoot: (game, lvl, shots, angle) => {
                for (const d of spread(lvl, 0.2)) {
                    shots.push({ a: angle + Math.PI / 2 + d, off: 0 });
                    shots.push({ a: angle - Math.PI / 2 - d, off: 0 });
                }
            }
        },
        { id: 'wall', icon: '🧱', rarity: 'rare', max: 2, apply: p => { p.wallBounce += 1; } },
        {
            id: 'ricochet', icon: '🎱', rarity: 'epic', max: 2,
            apply: p => { p.ricochet += 1; },
            onHit: (game, lvl, b, e, dmg, opts) => {
                if (opts.source !== 'bullet' || !b || b.ricochet <= 0) return;
                const target = nearestEnemies(game, e.x, e.y, 260, 1, o => o === e || b.hitList.includes(o.id))[0];
                if (!target) return;
                // Redirige la bala hacia el siguiente enemigo; la partida no la destruye en este golpe
                const sp = Math.hypot(b.vx, b.vy);
                const a = Math.atan2(target.y - b.y, target.x - b.x);
                b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp;
                b.dmgMult *= game.hasSynergy('pinball') ? 1.15 : 0.7; // «Pinball»: cada rebote suma daño
                b.ricochet--;
                b.redirected = true;
            }
        },

        // ── Otras ─────────────────────────────────────────────────────────────
        // +15% por carta (con +10% era la carta más floja: apenas +10% de daño medio)
        { id: 'crit', icon: '🎯', rarity: 'rare', max: 3, apply: p => { p.critChance += 0.15; } },
        {
            id: 'lvlheal', icon: '💚', rarity: 'rare', max: 2,
            onLevelUp: (game, lvl) => {
                const p = game.player;
                p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.10 * lvl);
            }
        },
        { id: 'blades', icon: '🌀', rarity: 'epic', max: 3, apply: p => { p.blades += 1; } },
        {
            id: 'shield', icon: '🔰', rarity: 'epic', max: 2,
            apply: (p, lvl) => {
                p.shieldMax = lvl >= 2 ? 9000 : 12000; // ms de recarga
                p.shieldReady = true;
            }
        },

        // ── Elementos ─────────────────────────────────────────────────────────
        {
            id: 'fire', icon: '🔥', rarity: 'rare', max: 2,
            onHit: (game, lvl, b, e, dmg, opts) => {
                if (!isDirectHit(opts)) return;
                e.burnTime = 2000;
                e.burnDps = dmg * (lvl >= 2 ? 0.45 : 0.30);
            }
        },
        {
            id: 'ice', icon: '❄️', rarity: 'rare', max: 2,
            onHit: (game, lvl, b, e, dmg, opts) => {
                if (!isDirectHit(opts)) return;
                e.slowTime = lvl >= 2 ? 2000 : 1500;
                e.slowAmt = lvl >= 2 ? 0.40 : 0.30;
            }
        },
        {
            id: 'poison', icon: '☠️', rarity: 'rare', max: 2,
            onHit: (game, lvl, b, e, dmg, opts) => {
                if (!isDirectHit(opts)) return;
                e.poisonStacks = Math.min(3, (e.poisonStacks || 0) + 1);
                e.poisonDps = game.playerDamage() * (lvl >= 2 ? 0.15 : 0.10);
            }
        },
        {
            id: 'lightning', icon: '🌩️', rarity: 'epic', max: 2,
            onHit: (game, lvl, b, e, dmg, opts) => {
                if (opts.source !== 'bullet') return; // solo las balas, para no encadenar rayos sin fin
                // «Superconductor»: salta a 1 enemigo más y hace el doble a los ralentizados
                const sc = game.hasSynergy('superconductor');
                const targets = nearestEnemies(game, e.x, e.y, 160, lvl + (sc ? 1 : 0), o => o === e);
                for (const o of targets) {
                    game.addLightning(e.x, e.y, o.x, o.y);
                    const mult = (sc && o.slowTime > 0) ? 0.8 : 0.4;
                    game.damageEnemy(o, dmg * mult, { source: 'chain' });
                }
            }
        },
    ];

    // ── Sinergias: dos habilidades juntas dan un efecto extra gratis ─────────
    // Nombres y descripciones en i18n.js: synergy.<id>.name y synergy.<id>.desc
    const SYNERGIES = [
        {
            id: 'plague', icon: '☣️', requires: ['fire', 'poison'],
            // Al morir, un enemigo envenenado o quemado contagia el veneno a los de alrededor
            onKill: (game, lvl, e) => {
                if (!e.poisonStacks && !(e.burnTime > 0)) return;
                const dps = e.poisonDps || game.playerDamage() * 0.10;
                for (const o of nearestEnemies(game, e.x, e.y, 90, 99, o => o === e)) {
                    o.poisonStacks = Math.min(3, (o.poisonStacks || 0) + 1);
                    o.poisonDps = Math.max(o.poisonDps || 0, dps);
                    for (let k = 0; k < 3; k++) game.addParticle(o.x, o.y, '#a3e635');
                }
            }
        },
        // El efecto está dentro de «Chain Lightning»
        { id: 'superconductor', icon: '⚡', requires: ['ice', 'lightning'] },
        {
            id: 'thermal', icon: '💥', requires: ['fire', 'ice'],
            // Golpear a un enemigo quemado y ralentizado lo hace estallar (máximo 1 vez por segundo)
            onHit: (game, lvl, b, e, dmg, opts) => {
                if (!isDirectHit(opts) || !(e.burnTime > 0) || !(e.slowTime > 0)) return;
                const now = performance.now();
                if (e.blastAt && now - e.blastAt < 1000) return;
                e.blastAt = now;
                game.addBlast(e.x, e.y, 60);
                for (const o of nearestEnemies(game, e.x, e.y, 60, 99, o => o === e)) {
                    game.damageEnemy(o, dmg * 0.3, { source: 'chain' });
                }
            }
        },
        // El efecto está dentro de «Ricochet» y del rebote en paredes de main.js
        { id: 'pinball', icon: '🎱', requires: ['ricochet', 'wall'] },
        // El efecto está en la colisión de balas de main.js (los críticos no gastan perforación)
        { id: 'sniper', icon: '🎯', requires: ['crit', 'pierce'] },
        {
            id: 'bulwark', icon: '🏰', requires: ['blades', 'shield'],
            // Al romperse el escudo, las cuchillas se abren y giran el doble durante 3 s
            onShieldBreak: (game) => { game.player.bladeBoost = 3000; }
        },
    ];

    const synergyReady = (s, counts) => s.requires.every(id => counts[id] > 0);

    // Sinergias que se activarían al coger `skillId` (y que aún no están activas)
    function synergiesCompletedBy(counts, skillId) {
        if (counts[skillId] > 0) return [];
        return SYNERGIES.filter(s => s.requires.includes(skillId) && !synergyReady(s, counts) &&
            synergyReady(s, { ...counts, [skillId]: 1 }));
    }

    // Elige `n` cartas distintas, ponderadas por rareza.
    // Las que han llegado a su máximo no salen; el relleno solo aparece si faltan cartas.
    function pick(counts, n) {
        const pool = SKILLS.filter(s => !s.filler && (counts[s.id] || 0) < s.max);
        const out = [];
        while (out.length < n && pool.length > 0) {
            const total = pool.reduce((sum, s) => sum + RARITY_WEIGHT[s.rarity], 0);
            let r = Math.random() * total;
            let idx = 0;
            while (idx < pool.length - 1 && r >= RARITY_WEIGHT[pool[idx].rarity]) { r -= RARITY_WEIGHT[pool[idx].rarity]; idx++; }
            out.push(pool.splice(idx, 1)[0]);
        }
        if (out.length < n) out.push(SKILLS.find(s => s.filler));
        return out;
    }

    // Lanza un hook en todas las habilidades que tenga el jugador (con su nivel)
    // y después en las sinergias activas
    function run(hook, game, counts, ...args) {
        for (const s of SKILLS) {
            const lvl = counts[s.id];
            if (lvl && s[hook]) s[hook](game, lvl, ...args);
        }
        for (const s of SYNERGIES) {
            if (s[hook] && game.hasSynergy(s.id)) s[hook](game, 1, ...args);
        }
    }

    NB.SKILLS = SKILLS;
    NB.SYNERGIES = SYNERGIES;
    NB.Skills = {
        pick, run, synergiesCompletedBy,
        byId: id => SKILLS.find(s => s.id === id),
        synergyById: id => SYNERGIES.find(s => s.id === id),
        // Lista de sinergias que se cumplen con estas habilidades
        activeSynergies: counts => SYNERGIES.filter(s => synergyReady(s, counts)),
    };
})();
