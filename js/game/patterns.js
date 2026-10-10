// ── Patrones de balas enemigas ───────────────────────────────────────────────
// Funciones reutilizables para que cada enemigo no repita la geometría.
// Todas crean las balas con game.spawnEnemyBullet(x, y, ángulo, velocidad, radio, daño).
window.NB = window.NB || {};

(function () {
    // Anillo de `n` balas. `offset` gira el anillo; `gaps` es una lista de índices que se saltan
    // (para dejar huecos por los que pasar).
    function ring(game, x, y, n, speed, r, dmg, offset = 0, gaps = []) {
        for (let k = 0; k < n; k++) {
            if (gaps.includes(k)) continue;
            game.spawnEnemyBullet(x, y, offset + k * Math.PI * 2 / n, speed, r, dmg);
        }
    }

    // Ráfaga de `n` balas en abanico centrada en `angle`, con `spread` radianes entre bala y bala
    function burst(game, x, y, angle, n, spread, speed, r, dmg) {
        for (let k = 0; k < n; k++) {
            game.spawnEnemyBullet(x, y, angle + (k - (n - 1) / 2) * spread, speed, r, dmg);
        }
    }

    NB.Patterns = { ring, burst };
})();
