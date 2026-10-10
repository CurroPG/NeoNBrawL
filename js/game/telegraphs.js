// ── Avisos visuales de ataques (telegraphs) ──────────────────────────────────
// Todo ataque fuerte se avisa al menos 0,5 s antes. Un aviso dura `time` ms, se dibuja
// mientras tanto y al terminar llama a `onDone()` (que suele lanzar el ataque).
// Si tiene `owner` y ese enemigo muere antes, el aviso se cancela sin atacar.
//
// Tipos:
//   { kind: 'line',   x, y, angle, length, color }        → línea fina que parpadea
//   { kind: 'wedge',  x, y, from, to, length, color }     → sector circular (zona que va a barrer)
//   { kind: 'circle', x, y, r, color }                    → círculo que se va llenando
//   { kind: 'custom', draw(ctx, progress) }               → el enemigo dibuja su propio aviso
window.NB = window.NB || {};

(function () {
    let list = [];

    function add(opts) {
        const tg = Object.assign({ color: '#f43f5e', elapsed: 0 }, opts);
        list.push(tg);
        return tg;
    }

    function update(dt) {
        const done = [];
        list = list.filter(tg => {
            if (tg.owner && tg.owner.dead) return false;
            tg.elapsed += dt;
            if (tg.elapsed >= tg.time) { done.push(tg); return false; }
            return true;
        });
        // Se llama después de filtrar, por si onDone crea avisos nuevos
        for (const tg of done) if (tg.onDone) tg.onDone();
    }

    function draw(ctx) {
        for (const tg of list) {
            const p = Math.min(1, tg.elapsed / tg.time); // 0 → 1
            const blink = 0.55 + 0.45 * Math.sin(tg.elapsed / 45);
            ctx.save();
            if (tg.kind === 'line') {
                ctx.globalAlpha = 0.5 + 0.5 * blink;
                ctx.strokeStyle = tg.color; ctx.lineWidth = 1.5 + p * 1.5;
                ctx.setLineDash([10, 8]);
                ctx.beginPath();
                ctx.moveTo(tg.x, tg.y);
                ctx.lineTo(tg.x + Math.cos(tg.angle) * tg.length, tg.y + Math.sin(tg.angle) * tg.length);
                ctx.stroke();
            } else if (tg.kind === 'wedge') {
                ctx.globalAlpha = 0.10 + 0.10 * p;
                ctx.fillStyle = tg.color;
                ctx.beginPath();
                ctx.moveTo(tg.x, tg.y);
                ctx.arc(tg.x, tg.y, tg.length, Math.min(tg.from, tg.to), Math.max(tg.from, tg.to));
                ctx.closePath();
                ctx.fill();
            } else if (tg.kind === 'circle') {
                ctx.globalAlpha = 0.6;
                ctx.strokeStyle = tg.color; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(tg.x, tg.y, tg.r, 0, Math.PI * 2); ctx.stroke();
                ctx.globalAlpha = 0.25;
                ctx.fillStyle = tg.color;
                ctx.beginPath(); ctx.arc(tg.x, tg.y, tg.r * p, 0, Math.PI * 2); ctx.fill();
            } else if (tg.kind === 'custom' && tg.draw) {
                tg.draw(ctx, p);
            }
            ctx.restore();
        }
    }

    NB.Telegraphs = {
        add, update, draw,
        clear: () => { list = []; },
        get count() { return list.length; },
    };
})();
