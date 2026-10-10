// ── Zonas de daño (hazards) ─────────────────────────────────────────────────
// Zonas que hacen daño al jugador mientras duran. El daño siempre pasa por
// game.damagePlayer (que aplica armadura, escudo e invencibilidad tras el golpe).
//
// Tipos:
//   { kind: 'beam', x, y, angle, angVel, length, width, dmg, time, owner, color }
//       → láser que sale de (x, y) y gira `angVel` rad/s (el barrido del Mainframe)
//   { kind: 'puddle', x, y, r, dmg, time, color }
//       → charco o nube en el suelo: hace daño mientras el jugador lo pisa
//   { kind: 'tether', a, b, width, dmg, color }
//       → rayo entre dos enemigos (Twin Cores); desaparece si muere cualquiera de los dos
//   { kind: 'arenaWall', cx, cy, r, minR, shrink, dmg, owner }
//       → borde de fuego: quema fuera del círculo de radio r, que encoge `shrink` px/s hasta minR
window.NB = window.NB || {};

(function () {
    let list = [];

    function add(opts) {
        const hz = Object.assign({ elapsed: 0, time: Infinity, color: '#f0abfc' }, opts);
        list.push(hz);
        return hz;
    }

    // Distancia de un punto (px, py) al segmento (x1, y1)-(x2, y2)
    function distToSegment(px, py, x1, y1, x2, y2) {
        const dx = x2 - x1, dy = y2 - y1;
        const len2 = dx * dx + dy * dy || 1;
        const k = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
        return Math.hypot(px - (x1 + dx * k), py - (y1 + dy * k));
    }

    function beamEnd(hz) {
        return { x: hz.x + Math.cos(hz.angle) * hz.length, y: hz.y + Math.sin(hz.angle) * hz.length };
    }

    // playerR: radio del jugador, para la colisión
    function update(dt, game, playerR) {
        const p = game.player;
        list = list.filter(hz => {
            if (hz.owner && hz.owner.dead) return false;
            if (hz.kind === 'tether' && (hz.a.dead || hz.b.dead)) return false;
            hz.elapsed += dt;
            if (hz.elapsed >= hz.time) return false;
            if (hz.kind === 'beam') {
                hz.angle += hz.angVel * dt / 1000;
                if (hz.owner) { hz.x = hz.owner.x; hz.y = hz.owner.y; }
                const end = beamEnd(hz);
                if (distToSegment(p.x, p.y, hz.x, hz.y, end.x, end.y) < hz.width / 2 + playerR) game.damagePlayer(hz.dmg);
            } else if (hz.kind === 'puddle') {
                // Hay que pisarlo de verdad: cuenta medio radio del jugador
                if (Math.hypot(p.x - hz.x, p.y - hz.y) < hz.r + playerR * 0.5) game.damagePlayer(hz.dmg);
            } else if (hz.kind === 'tether') {
                if (distToSegment(p.x, p.y, hz.a.x, hz.a.y, hz.b.x, hz.b.y) < hz.width / 2 + playerR) game.damagePlayer(hz.dmg);
            } else if (hz.kind === 'arenaWall') {
                hz.r = Math.max(hz.minR, hz.r - hz.shrink * dt / 1000);
                if (Math.hypot(p.x - hz.cx, p.y - hz.cy) > hz.r - playerR * 0.5) game.damagePlayer(hz.dmg);
            }
            return true;
        });
    }

    function drawPuddle(ctx, hz) {
        const fade = Math.min(1, hz.elapsed / 150, (hz.time - hz.elapsed) / 400);
        ctx.save();
        ctx.globalAlpha = 0.35 * fade;
        ctx.fillStyle = hz.color;
        ctx.shadowColor = hz.color; ctx.shadowBlur = 18;
        ctx.beginPath(); ctx.arc(hz.x, hz.y, hz.r, 0, Math.PI * 2); ctx.fill();
        // Borde que burbujea
        ctx.globalAlpha = 0.7 * fade;
        ctx.strokeStyle = hz.color; ctx.lineWidth = 2;
        ctx.beginPath();
        for (let k = 0; k <= 24; k++) {
            const a = k / 24 * Math.PI * 2;
            const rr = hz.r + Math.sin(a * 5 + hz.elapsed / 180) * 2.5;
            if (k === 0) ctx.moveTo(hz.x + Math.cos(a) * rr, hz.y + Math.sin(a) * rr);
            else ctx.lineTo(hz.x + Math.cos(a) * rr, hz.y + Math.sin(a) * rr);
        }
        ctx.stroke();
        ctx.restore();
    }

    function drawTether(ctx, hz) {
        ctx.save();
        ctx.globalAlpha = 0.75 + 0.25 * Math.sin(hz.elapsed / 60);
        ctx.shadowColor = hz.color; ctx.shadowBlur = 16;
        ctx.strokeStyle = hz.color; ctx.lineWidth = hz.width;
        ctx.beginPath(); ctx.moveTo(hz.a.x, hz.a.y); ctx.lineTo(hz.b.x, hz.b.y); ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#fff7ed'; ctx.lineWidth = hz.width * 0.3;
        ctx.beginPath(); ctx.moveTo(hz.a.x, hz.a.y); ctx.lineTo(hz.b.x, hz.b.y); ctx.stroke();
        ctx.restore();
    }

    // Fuera del círculo: zona oscura con un borde de llamas
    function drawArenaWall(ctx, hz) {
        ctx.save();
        ctx.fillStyle = 'rgba(127, 29, 29, 0.35)';
        ctx.beginPath();
        ctx.rect(-4000, -4000, 8000, 8000);
        ctx.arc(hz.cx, hz.cy, hz.r, 0, Math.PI * 2, true);
        ctx.fill('evenodd');
        ctx.shadowColor = '#f97316'; ctx.shadowBlur = 20;
        ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 5;
        ctx.beginPath();
        for (let k = 0; k <= 60; k++) {
            const a = k / 60 * Math.PI * 2;
            const rr = hz.r + Math.sin(a * 9 + hz.elapsed / 90) * 4;
            if (k === 0) ctx.moveTo(hz.cx + Math.cos(a) * rr, hz.cy + Math.sin(a) * rr);
            else ctx.lineTo(hz.cx + Math.cos(a) * rr, hz.cy + Math.sin(a) * rr);
        }
        ctx.stroke();
        ctx.restore();
    }

    function draw(ctx) {
        // Primero lo que está en el suelo y después los rayos y láseres
        for (const hz of list) if (hz.kind === 'arenaWall') drawArenaWall(ctx, hz);
        for (const hz of list) if (hz.kind === 'puddle') drawPuddle(ctx, hz);
        for (const hz of list) if (hz.kind === 'tether') drawTether(ctx, hz);
        for (const hz of list) {
            if (hz.kind !== 'beam') continue;
            const end = beamEnd(hz);
            // Aparece y se apaga rápido en los extremos de su vida
            const fade = Math.min(1, hz.elapsed / 80, (hz.time - hz.elapsed) / 120);
            ctx.save();
            ctx.globalAlpha = fade;
            ctx.lineCap = 'round';
            ctx.shadowColor = hz.color; ctx.shadowBlur = 24;
            ctx.strokeStyle = hz.color; ctx.lineWidth = hz.width;
            ctx.beginPath(); ctx.moveTo(hz.x, hz.y); ctx.lineTo(end.x, end.y); ctx.stroke();
            ctx.shadowBlur = 0;
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = hz.width * 0.35;
            ctx.beginPath(); ctx.moveTo(hz.x, hz.y); ctx.lineTo(end.x, end.y); ctx.stroke();
            ctx.restore();
        }
    }

    NB.Hazards = {
        add, update, draw,
        clear: () => { list = []; },
        get count() { return list.length; },
        get list() { return list; },
    };
})();
