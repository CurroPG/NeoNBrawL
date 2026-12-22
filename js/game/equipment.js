// ── Equipamiento: armas, armaduras y anillos ─────────────────────────────────
// Cada pieza del catálogo (NB.EQUIPMENT) es un objeto de datos:
//   id, slot ('weapon' | 'armor' | 'ring'), icon y stats base (a nivel 1 y rareza común).
// Las piezas que tiene el jugador se guardan en meta.inventory como
//   { uid, id, rarity, level }
// y las equipadas en meta.equipped = { weapon: uid, armor: uid | null, ring: uid | null }.
//
// El valor real de cada stat = base × multiplicador de rareza × crecimiento por nivel.
// Nombres en i18n.js: equip.<id>.name; stats: equip.stat.<stat>
window.NB = window.NB || {};

(function () {
    const RARITIES = ['common', 'rare', 'epic', 'legendary'];
    const RARITY = {
        common:    { mult: 1.0, maxLevel: 10, costMult: 1.0, color: '#94a3b8' },
        rare:      { mult: 1.3, maxLevel: 20, costMult: 1.5, color: '#3b82f6' },
        epic:      { mult: 1.6, maxLevel: 30, costMult: 2.0, color: '#a855f7' },
        legendary: { mult: 2.0, maxLevel: 40, costMult: 2.5, color: '#f59e0b' },
    };
    // +2% de los stats base por nivel: una legendaria al 40 da ×3,56 lo de una común al 1.
    // (Antes ×2,6 de rareza y +2,5% por nivel = ×5,1: en la simulación, todo legendario al máximo
    // limpiaba los mundos ×2,8 más rápido que el arranque; ahora ronda ×1,8.)
    const LEVEL_GROWTH = 0.02;

    // Stats que puede dar una pieza:
    //   dmg (daño base plano), hp (vida plana), armor (reducción de daño), spd (velocidad),
    //   dmgPct (daño %), crit (prob. de crítico), xp (experiencia %), mag (radio del imán),
    //   boss (daño % a jefes y minijefes), thorns (devuelve N× tu daño a quien te toca)
    // Referencia: «Strength» de la tienda al máximo da +18 de daño; un arma legendaria al 40 da lo mismo.
    const EQUIPMENT = [
        // Armas: dan daño base y cambian cómo disparas (`fire`, lo usa shootAngle en main.js):
        //   cooldown (× tiempo entre disparos), dmg (× daño de cada bala), speed (px por frame),
        //   r (radio de la bala), pierce (enemigos extra que atraviesa), range (px; 0 = sin límite),
        //   cone (ángulo de los 2 perdigones extra), boomerang (vuelve al jugador al llegar a `range`)
        // Daño por segundo a un solo blanco respecto al Blaster: escopeta ×1,15 a quemarropa (menos de lejos),
        // cañón de riel ×1,22 y atraviesa a todos, bumerán ×0,64 por pasada (×1,28 si golpea a la ida y a la vuelta).
        { id: 'blaster', slot: 'weapon', icon: '🔫', stats: { dmg: 3.5 },
            fire: { cooldown: 1, dmg: 1, speed: 9, r: 6, color: '#a5b4fc' } },
        { id: 'shotgun', slot: 'weapon', icon: '💥', stats: { dmg: 3.5 },
            fire: { cooldown: 1.15, dmg: 0.8, speed: 10, r: 5, range: 300, cone: 0.22, color: '#fdba74' } },
        { id: 'railgun', slot: 'weapon', icon: '🔱', stats: { dmg: 3.5 },
            fire: { cooldown: 1.8, dmg: 1.4, speed: 16, r: 6, pierce: 999, falloff: 0.5, color: '#7dd3fc' } },
        { id: 'boomerang', slot: 'weapon', icon: '🪃', stats: { dmg: 3.5 },
            fire: { cooldown: 1.25, dmg: 0.6, speed: 8, r: 9, pierce: 1, range: 280, boomerang: true, color: '#f9a8d4' } },
        // Armaduras: vida y algo más
        { id: 'vest', slot: 'armor', icon: '🦺', stats: { hp: 12, spd: 0.02 } },
        { id: 'plate', slot: 'armor', icon: '🛡️', stats: { hp: 18, armor: 0.03 } },
        // Espinas: base 0,5 (era 0,8: la legendaria al 40 devolvía ×4,1 de tu daño en cada choque)
        { id: 'thorns', slot: 'armor', icon: '🌵', stats: { hp: 12, thorns: 0.5 } },
        // Anillos: un bonus concreto
        { id: 'ruby', slot: 'ring', icon: '🔺', stats: { dmgPct: 0.03 } },
        { id: 'sapphire', slot: 'ring', icon: '💎', stats: { crit: 0.03 } },
        { id: 'emerald', slot: 'ring', icon: '🍀', stats: { xp: 0.04, mag: 8 } },
        { id: 'onyx', slot: 'ring', icon: '🖤', stats: { boss: 0.06 } },
    ];
    const SLOTS = ['weapon', 'armor', 'ring'];
    // Cada pieza legendaria tiene además un efecto especial propio, que aplica la partida (main.js)
    // mirando player.legend[id]. Textos: equip.<id>.legend.name y equip.<id>.legend.desc
    const LEGEND_VALUES = {
        blaster: { every: 5, dmg: 2 },          // Carga: cada 5.º disparo, bala grande ×2 que atraviesa 1
        shotgun: { pellets: 4 },                 // Metralla: 4 perdigones extra en vez de 2
        railgun: { mult: 1.2, time: 2000 },      // Sobrecarga: +20% de daño recibido 2 s
        boomerang: { spread: 0.15, dmg: 0.7 },   // Doble: 2 bumeranes en V, con el 70% del daño cada uno
        vest: { speed: 1.3, time: 2000 },        // Huida: +30% de velocidad 2 s tras un golpe
        plate: { below: 0.3 },                   // Bastión: armadura ×2 por debajo del 30% de vida
        thorns: { push: 60, stun: 500 },         // Repulsión: empuja y aturde a quien te toca
        ruby: { chance: 0.1, mult: 1.25, time: 3000 },  // Furia
        sapphire: { crit: 2.5 },                 // Letal: críticos ×2,5
        emerald: { heal: 0.05 },                 // Sabio: cura al subir de nivel
        onyx: {},                                // Verdugo: su bonus también vale contra élites
    };
    // Stats que se enseñan en porcentaje
    const PERCENT_STATS = { armor: true, spd: true, dmgPct: true, crit: true, xp: true, boss: true };

    const byId = id => EQUIPMENT.find(e => e.id === id);
    // Perfil de disparo de un arma (si no existe, el del Blaster)
    const weaponFire = id => (byId(id) || byId('blaster')).fire || byId('blaster').fire;

    // Stats reales de una pieza del inventario a un nivel (por defecto, el suyo)
    function itemStats(item, level) {
        const def = byId(item.id);
        if (!def) return {};
        const lvl = level || item.level;
        const k = RARITY[item.rarity].mult * (1 + LEVEL_GROWTH * (lvl - 1));
        const out = {};
        for (const s in def.stats) out[s] = def.stats[s] * k;
        return out;
    }

    // Monedas para pasar del nivel `level` al siguiente
    function levelCost(item) {
        return Math.round((25 + 15 * item.level) * RARITY[item.rarity].costMult);
    }

    const maxLevel = item => RARITY[item.rarity].maxLevel;
    const nextRarity = r => RARITIES[RARITIES.indexOf(r) + 1] || null;

    // Suma de todo lo equipado. Devuelve todos los stats (0 si no hay) y el id del arma.
    function totals(meta) {
        const out = { dmg: 0, hp: 0, armor: 0, spd: 0, dmgPct: 0, crit: 0, xp: 0, mag: 0, boss: 0, thorns: 0, weapon: 'blaster', weaponRarity: 'common', legend: {} };
        for (const slot of SLOTS) {
            const item = findItem(meta, meta.equipped && meta.equipped[slot]);
            if (!item) continue;
            const st = itemStats(item);
            for (const s in st) out[s] += st[s];
            if (slot === 'weapon') { out.weapon = item.id; out.weaponRarity = item.rarity; }
            if (item.rarity === 'legendary') out.legend[item.id] = LEGEND_VALUES[item.id];
        }
        return out;
    }

    function findItem(meta, uid) {
        if (uid == null) return null;
        return (meta.inventory || []).find(it => it.uid === uid) || null;
    }

    // Añade una pieza nueva al inventario y la devuelve
    function addItem(meta, id, rarity) {
        const item = { uid: meta.nextItemUid++, id, rarity, level: 1 };
        meta.inventory.push(item);
        return item;
    }

    // Piezas con las que se puede fusionar `item`: mismo id y rareza (incluida ella).
    // Devuelve 3 piezas con la equipada (si hay) primero, o null si no hay suficientes.
    function fusionGroup(meta, item) {
        if (!nextRarity(item.rarity)) return null;
        const same = meta.inventory.filter(it => it.id === item.id && it.rarity === item.rarity);
        if (same.length < 3) return null;
        const equippedUid = meta.equipped[byId(item.id).slot];
        // Base: la equipada si está en el grupo; si no, la pieza elegida. Se gastan las de menor nivel.
        const base = same.find(it => it.uid === equippedUid) || item;
        const rest = same.filter(it => it !== base).sort((a, b) => a.level - b.level).slice(0, 2);
        return [base, ...rest];
    }

    // Fusiona 3 piezas iguales en una de la rareza siguiente.
    // La base conserva su uid (si estaba equipada, lo sigue estando) y el nivel más alto de las tres.
    function fuse(meta, item) {
        const group = fusionGroup(meta, item);
        if (!group) return null;
        const [base, ...used] = group;
        base.rarity = nextRarity(base.rarity);
        base.level = Math.min(RARITY[base.rarity].maxLevel, Math.max(...group.map(it => it.level)));
        meta.inventory = meta.inventory.filter(it => !used.includes(it));
        return base;
    }

    // Pieza al azar con unas probabilidades de rareza { common: 60, rare: 30, ... }.
    // `rng` es opcional (la tienda diaria usa uno con semilla para que el día sea siempre igual).
    function rollItem(rarityWeights, rng) {
        rng = rng || Math.random;
        let total = 0;
        for (const r of RARITIES) total += rarityWeights[r] || 0;
        let x = rng() * total, rarity = 'common';
        for (const r of RARITIES) {
            const w = rarityWeights[r] || 0;
            if (x < w) { rarity = r; break; }
            x -= w;
        }
        const def = EQUIPMENT[Math.floor(rng() * EQUIPMENT.length)];
        return { id: def.id, rarity };
    }

    // Texto de un stat para la interfaz: «+12», «+3.5%»...
    function formatStat(stat, value) {
        if (stat === 'thorns') return `×${value.toFixed(1)}`;
        if (PERCENT_STATS[stat]) return `+${(value * 100).toFixed(1)}%`;
        if (stat === 'hp' || stat === 'mag') return `+${Math.round(value)}`;
        return `+${value % 1 === 0 ? value : value.toFixed(1)}`;
    }

    NB.EQUIPMENT = EQUIPMENT;
    NB.Equipment = {
        RARITIES, RARITY, SLOTS, LEGEND_VALUES,
        byId, weaponFire, itemStats, levelCost, maxLevel, nextRarity, totals, findItem, addItem,
        fusionGroup, fuse, rollItem, formatStat,
    };
})();
