// ── Auras de enemigos ────────────────────────────────────────────────────────
// Efectos que unos enemigos aplican a otros cercanos (mundo 3, Crimson Core):
//   - Warden: los enemigos dentro de su aura reciben un 50% menos de daño (él no se protege a sí mismo;
//     varias auras no se suman).
//   - Mender: cura poco a poco a los enemigos cercanos (a los jefes, mucho menos).
// Los tipos declaran su aura en enemies.js con `aura: { kind, radius, ... }`.
window.NB = window.NB || {};

(function () {
    const WARDEN_REDUCTION = 0.5;
    const isActive = o => !o.dead && !o.untargetable;
    const auraOf = o => NB.ENEMY_TYPES[o.type] && NB.ENEMY_TYPES[o.type].aura;

    // Multiplicador de daño recibido por `e` según las auras de los demás
    function damageMult(e, enemies) {
        for (const o of enemies) {
            if (o === e || !isActive(o)) continue;
            const aura = auraOf(o);
            if (aura && aura.kind === 'shield' && Math.hypot(o.x - e.x, o.y - e.y) < aura.radius) return 1 - WARDEN_REDUCTION;
        }
        return 1;
    }

    // Curaciones de los Mender (por segundo, en fracción de la vida máxima).
    // No se suman: cada enemigo recibe como mucho la curación de un Mender por frame.
    function update(dt, game) {
        const healed = new Set();
        for (const m of game.enemies) {
            const aura = auraOf(m);
            if (!aura || aura.kind !== 'heal' || !isActive(m)) continue;
            m.healing = [];
            for (const o of game.enemies) {
                if (o === m || !isActive(o) || o.hp >= o.maxHp || healed.has(o)) continue;
                if (Math.hypot(o.x - m.x, o.y - m.y) > aura.radius) continue;
                const rate = (o.rank && o.rank !== 'normal') ? aura.bossRate : aura.rate;
                o.hp = Math.min(o.maxHp, o.hp + o.maxHp * rate * dt / 1000);
                healed.add(o);
                m.healing.push(o);
            }
        }
    }

    function draw(ctx, enemies) {
        for (const o of enemies) {
            const aura = auraOf(o);
            if (!aura || !isActive(o)) continue;
            ctx.save();
            if (aura.kind === 'shield') {
                // Cúpula ámbar que late
                const pulse = 0.85 + 0.15 * Math.sin(Date.now() / 300);
                ctx.globalAlpha = 0.10;
                ctx.fillStyle = '#fbbf24';
                ctx.beginPath(); ctx.arc(o.x, o.y, aura.radius * pulse, 0, Math.PI * 2); ctx.fill();
                ctx.globalAlpha = 0.5;
                ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2;
                ctx.setLineDash([8, 6]);
                ctx.beginPath(); ctx.arc(o.x, o.y, aura.radius * pulse, 0, Math.PI * 2); ctx.stroke();
            } else if (aura.kind === 'heal' && o.healing && o.healing.length) {
                // Hilos verdes hacia los enemigos que está curando
                ctx.globalAlpha = 0.45 + 0.25 * Math.sin(Date.now() / 120);
                ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 1.5;
                for (const t of o.healing) {
                    ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(t.x, t.y); ctx.stroke();
                }
            }
            ctx.restore();
        }
    }

    NB.Auras = { damageMult, update, draw };
})();
