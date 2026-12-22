// ── Estadísticas de la partida (NB.RunStats) ─────────────────────────────────
// Cuenta lo que pasa en cada partida (kills, daño, tiempo...) y prepara el objeto `p_run`
// que espera la función submit_run de Supabase. Es la base de los rankings, así que:
//   - el daño hecho solo cuenta la vida que de verdad se le quita al enemigo;
//   - el daño recibido es después de la armadura y sin pasar de la vida que quedaba;
//   - el tiempo solo cuenta mientras se juega (no pausas ni menús de cartas).
// Cualquier stat nueva para un ranking futuro va en `extra`, aunque el ranking aún no exista.
window.NB = window.NB || {};

(function () {
    // Versión del juego que se guarda con cada partida (súbela al publicar cambios grandes)
    NB.GAME_VERSION = '0.8.0';

    function create() {
        return {
            kills: 0,
            bossesKilled: 0,     // miniboss, jefe o superjefe (Twin Cores cuenta una vez, al caer los dos)
            damageDealt: 0,
            damageTaken: 0,
            durationMs: 0,
            // Stats extra (van en extra_stats)
            elitesKilled: 0,
            shots: 0,
            crits: 0,
            maxHit: 0,
            chestsEarned: 0,
            // Para misiones y logros (js/game/progression.js)
            stages: 0,           // fases u oleadas superadas
            xp: 0,
            skills: 0,           // cartas de habilidad elegidas
            // Chaos Update (js/game/chaos.js)
            pacts: [],           // pactos del Rift elegidos, en orden
            incidents: 0,        // incidentes completados (suministro recogido u objetivo de caza abatido)
            committed: false,    // la partida ya se ha cerrado (se cierra una sola vez)
        };
    }

    // Formato que usan las misiones, los logros y el panel de fin de partida (NB.Progression / NB.MissionUI)
    function toProgression(s) {
        return {
            kills: s.kills, stages: s.stages, damage: s.damageDealt, bosses: s.bossesKilled,
            xp: s.xp, seconds: s.durationMs / 1000, taken: s.damageTaken, shots: s.shots, skills: s.skills,
        };
    }

    // Daño hecho a un enemigo: como mucho, la vida que le quedaba
    function addDamageDealt(s, dmg, hpBefore, crit) {
        const real = Math.max(0, Math.min(dmg, hpBefore));
        s.damageDealt += real;
        if (crit) s.crits++;
        if (dmg > s.maxHit) s.maxHit = dmg;
    }

    function addDamageTaken(s, dmg, hpBefore) {
        s.damageTaken += Math.max(0, Math.min(dmg, hpBefore));
    }

    // Objeto p_run de submit_run. `ctx`: { result, mode, worldId, stage, score, coins, level, build }
    function buildPayload(s, ctx) {
        return {
            mode: ctx.mode,
            world_id: ctx.mode === 'world' ? ctx.worldId : null,
            stage_reached: Math.max(1, ctx.stage | 0),
            result: ctx.result,
            score: Math.max(0, Math.floor(ctx.score)),
            coins_earned: Math.max(0, Math.floor(ctx.coins)),
            kills: s.kills,
            bosses_killed: s.bossesKilled,
            damage_dealt: Math.floor(s.damageDealt),
            damage_taken: Math.floor(s.damageTaken),
            level_reached: Math.max(1, ctx.level | 0),
            duration_ms: Math.max(1, Math.round(s.durationMs)),
            build: ctx.build,
            extra_stats: {
                elites_killed: s.elitesKilled,
                shots: s.shots,
                crits: s.crits,
                max_hit: Math.round(s.maxHit),
                chests_earned: s.chestsEarned,
                stages_cleared: s.stages,
                xp: Math.floor(s.xp),
                skills_picked: s.skills,
                difficulty: ctx.difficulty || 'normal',
                pacts: s.pacts.slice(),
                incidents_completed: s.incidents,
            },
            game_version: NB.GAME_VERSION,
        };
    }

    // Formatos para el resumen de las pantallas de muerte y victoria
    function formatTime(ms) {
        const total = Math.floor(ms / 1000);
        const m = Math.floor(total / 60), sec = total % 60;
        return m + ':' + String(sec).padStart(2, '0');
    }
    function formatNumber(n) {
        n = Math.floor(n);
        if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
        if (n >= 1e4) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'k';
        return n.toLocaleString();
    }

    NB.RunStats = { create, addDamageDealt, addDamageTaken, buildPayload, toProgression, formatTime, formatNumber };
})();
