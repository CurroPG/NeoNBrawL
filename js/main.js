'use strict';

// ── Partículas decorativas ────────────────────────────────────────────────────
(function () {
    const container = document.getElementById('particles');
    const colors = ['#6366f1', '#22c55e', '#ef4444', '#818cf8'];
    for (let i = 0; i < 30; i++) {
        const p = document.createElement('div');
        p.className = 'particle';
        const sz = Math.random() * 5 + 3;
        p.style.cssText = `
            width:${sz}px;height:${sz}px;
            left:${Math.random() * 100}%;
            background:${colors[Math.floor(Math.random() * colors.length)]};
            animation-duration:${8 + Math.random() * 14}s;
            animation-delay:${Math.random() * 10}s;
        `;
        container.appendChild(p);
    }
})();

// ── Navegación entre pantallas ────────────────────────────────────────────────
const screens = {
    menu: document.getElementById('menu'),
    info: document.getElementById('info'),
    shop: document.getElementById('shop'),
    leaderboard: document.getElementById('leaderboard'),
    worlds: document.getElementById('worlds'),
    heroes: document.getElementById('heroes'),
    missions: document.getElementById('missions'),
};

function showScreen(name, direction = 'right') {
    const back = direction === 'left';
    Object.entries(screens).forEach(([key,screen])=>{
        if (!screen) return;
        screen.classList.remove('enter-forward','enter-back');
        screen.classList.toggle('hidden',key!==name);
        if (key===name) screen.classList.add(back?'enter-back':'enter-forward');
    });
    NB.Audio.play(back?'back':'forward');
    // Cada pantalla se redibuja al mostrarse, así nunca aparece vacía
    if (name === 'menu' || name === 'leaderboard') NB.applyTexts(screens[name]);
    if (name === 'shop') updateShopUI();
    // Al volver al menú o a la tienda se envían las partidas que quedaron pendientes (sin conexión)
    if ((name === 'menu' || name === 'shop') && NB.Runs) NB.Runs.flush();
    if (name === 'worlds') renderWorlds();
    if (name === 'heroes') NB.HeroUI.render(true);
    if (name === 'missions') NB.MissionUI.render();
    if (name !== 'info') NB.Music.set('menu');
    if (name === 'info') arcadeStart();
    else arcadeStop();
    NB.Updates?.onScreen(name);
    NB.Settings?.close();
}

// Configuración de la próxima partida: un mundo concreto o el modo infinito
let runConfig = { mode: 'world', worldIdx: 0 };
function startRun(config) {
    runConfig = config;
    showScreen('info');
}

function safeBindClick(id, callback) {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', callback);
}

let heroReturn='menu';
safeBindClick('btn-goto-heroes',()=>{heroReturn='menu';showScreen('heroes');});
safeBindClick('btn-shop-heroes',()=>{heroReturn='shop';showScreen('heroes');});
safeBindClick('btn-heroes-back',()=>showScreen(heroReturn,'left'));
safeBindClick('btn-goto-missions',()=>showScreen('missions'));
safeBindClick('btn-missions-back',()=>showScreen('menu','left'));
safeBindClick('btn-goto-shop', () => showScreen('shop'));
safeBindClick('btn-shop-back', () => showScreen('menu', 'left'));
safeBindClick('btn-start-arcade', () => showScreen('worlds'));
safeBindClick('btn-worlds-back', () => showScreen('shop', 'left'));

safeBindClick('btn-goto-leaderboard', () => {
    showScreen('leaderboard');
    if (typeof renderLeaderboard === 'function') renderLeaderboard();
});
safeBindClick('btn-leaderboard-back', () => showScreen('menu', 'left'));

// ── Fondo Visual (Mini-Simulación decorativa) ────────────────────────────────
const menuSimCanvas = document.getElementById('menu-sim-canvas');
const menuSimCtx = menuSimCanvas ? menuSimCanvas.getContext('2d') : null;
let simRAF = null;
let simEnemies = [];
let simBullets = [];
let simTick = 0;

function initVisualBackground() {
    if (!menuSimCanvas) return;
    menuSimCanvas.width = window.innerWidth;
    menuSimCanvas.height = window.innerHeight;
    simEnemies = [];
    simBullets = [];
    simTick = 0;
}

function visualBackgroundLoop() {
    // El fondo sigue animado en las pantallas de navegación, no durante la partida.
    const browsing = ['menu', 'shop', 'worlds', 'leaderboard', 'heroes', 'missions'].some(id =>
        !document.getElementById(id).classList.contains('hidden'));

    if (!menuSimCanvas || !browsing) {
        simRAF = requestAnimationFrame(visualBackgroundLoop);
        return;
    }

    simTick++;
    const cx = menuSimCanvas.width / 2;
    const cy = menuSimCanvas.height / 2;

    // Spawn de enemigos decorativos
    if (Math.random() < 0.03 && simEnemies.length < 15) {
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.max(cx, cy) + 50;
        simEnemies.push({
            x: cx + Math.cos(angle) * dist,
            y: cy + Math.sin(angle) * dist,
            hp: Math.random() < 0.2 ? 3 : 1,
            speed: 1 + Math.random() * 1.5,
            color: Math.random() < 0.1 ? '#fbbf24' : '#ef4444'
        });
    }

    // Disparo automático del centro
    if (simTick % 40 === 0 && simEnemies.length > 0) {
        let nearest = simEnemies[0];
        let minDist = Infinity;
        for (let e of simEnemies) {
            const d = Math.hypot(e.x - cx, e.y - cy);
            if (d < minDist) { minDist = d; nearest = e; }
        }
        if (nearest) {
            const a = Math.atan2(nearest.y - cy, nearest.x - cx);
            simBullets.push({ x: cx, y: cy, vx: Math.cos(a) * 12, vy: Math.sin(a) * 12 });
        }
    }

    menuSimCtx.clearRect(0, 0, menuSimCanvas.width, menuSimCanvas.height);

    // Dibujar base central
    menuSimCtx.shadowBlur = 15;
    menuSimCtx.shadowColor = '#22c55e';
    menuSimCtx.fillStyle = '#22c55e';
    menuSimCtx.beginPath(); menuSimCtx.arc(cx, cy, 18, 0, Math.PI * 2); menuSimCtx.fill();
    menuSimCtx.shadowBlur = 0;

    // Balas
    menuSimCtx.fillStyle = '#fbbf24';
    for (let i = simBullets.length - 1; i >= 0; i--) {
        let b = simBullets[i];
        b.x += b.vx; b.y += b.vy;
        menuSimCtx.beginPath(); menuSimCtx.arc(b.x, b.y, 5, 0, Math.PI * 2); menuSimCtx.fill();
        if (b.x < 0 || b.x > menuSimCanvas.width || b.y < 0 || b.y > menuSimCanvas.height) {
            simBullets.splice(i, 1);
        } else {
            for (let j = simEnemies.length - 1; j >= 0; j--) {
                let e = simEnemies[j];
                if (Math.hypot(b.x - e.x, b.y - e.y) < 14 + 5) {
                    e.hp--;
                    simBullets.splice(i, 1);
                    break;
                }
            }
        }
    }

    // Enemigos
    for (let i = simEnemies.length - 1; i >= 0; i--) {
        let e = simEnemies[i];
        if (e.hp <= 0) {
            simEnemies.splice(i, 1);
            continue;
        }
        const dx = cx - e.x, dy = cy - e.y;
        const dist = Math.hypot(dx, dy);
        e.x += (dx / dist) * e.speed;
        e.y += (dy / dist) * e.speed;

        menuSimCtx.shadowColor = e.color;
        menuSimCtx.shadowBlur = 10;
        menuSimCtx.fillStyle = e.color;
        menuSimCtx.beginPath(); menuSimCtx.arc(e.x, e.y, 14, 0, Math.PI * 2); menuSimCtx.fill();
        menuSimCtx.shadowBlur = 0;

        if (dist < 18 + 14) {
            // Reposicionar en vez de matar para que el fondo sea infinito
            const angle = Math.random() * Math.PI * 2;
            const newDist = Math.max(cx, cy) + 50;
            e.x = cx + Math.cos(angle) * newDist;
            e.y = cy + Math.sin(angle) * newDist;
            e.hp = 1;
        }
    }

    simRAF = requestAnimationFrame(visualBackgroundLoop);
}

if (menuSimCanvas) {
    window.addEventListener('resize', initVisualBackground);
    initVisualBackground();
    simRAF = requestAnimationFrame(visualBackgroundLoop);
}

safeBindClick('btn-info-back', () => { window.abandonRun(); showScreen('shop', 'left'); });

// ── Meta Progresión ────────────────────────────────────────────────────────
// ── Chests & Rewards ────────────────────────────────────────────────────────
// Los cofres se ganan al superar oleadas hito (cada 5) y se abren al momento en la tienda.
// `equip`: probabilidad de dar equipo, cuántas piezas y con qué rarezas (js/game/equipment.js).
// Las skins están aparcadas: de momento los cofres no las dan. Nombres en i18n.js: chest.<id>
const CHEST_TYPES = [
    { id: 'wooden', icon: '📦', minMoney: 10, maxMoney: 30, powerProb: 0.03, upgradeProb: 0.15, color: '#8b4513',
        equip: { prob: 0.35, count: 1, weights: { common: 90, rare: 10 } } },
    { id: 'silver', icon: '🥈', minMoney: 30, maxMoney: 80, powerProb: 0.06, upgradeProb: 0.3, color: '#c0c0c0',
        equip: { prob: 0.6, count: 1, weights: { common: 70, rare: 25, epic: 5 } } },
    { id: 'golden', icon: '🥇', minMoney: 100, maxMoney: 250, powerProb: 0.12, upgradeProb: 0.5, color: '#ffd700',
        equip: { prob: 0.85, count: 1, weights: { common: 45, rare: 40, epic: 13, legendary: 2 } } },
    { id: 'epic', icon: '💎', minMoney: 300, maxMoney: 800, powerProb: 0.20, upgradeProb: 0.8, color: '#a855f7',
        equip: { prob: 1, count: 1, weights: { common: 15, rare: 45, epic: 33, legendary: 7 } } },
    { id: 'legendary', icon: '⭐', minMoney: 1000, maxMoney: 2500, powerProb: 0.40, upgradeProb: 1.0, color: '#ef4444',
        equip: { prob: 1, count: 2, weights: { rare: 30, epic: 50, legendary: 20 } } }
];
// ── Mundos ─────────────────────────────────────────────────────────────────
// Cada mundo tiene un número fijo de fases y termina con un jefe.
// waveOffset hace que la dificultad continúe donde la dejó el mundo anterior.
const WORLDS = [
    {
        id: 1, name: 'Neon City', icon: '🌃', image: 'world.neon', floor: 'floor.neon', floorDarken: 0.15, stages: 10, waveOffset: 0,
        bg: '#080c14', grid: '#111827', border: '#6366f1',
        finalBoss: 'boss', chest: 'silver', firstClearCoins: 300, repeatCoins: 60,
        // Enemigos propios (js/game/enemies.js). `from`: fase en la que aparece; `weight`: frecuencia.
        // En su fase de estreno cada enemigo sale el doble. Desde `eliteFrom`, `eliteChance` de élites.
        roster: {
            enemies: [
                { type: 'zapper', from: 1, weight: 3 },
                { type: 'glitch', from: 2, weight: 3 },
                { type: 'brick', from: 3, weight: 2 },
            ],
            miniboss: 'traffic_light', boss: 'mainframe',
            eliteFrom: 7, eliteChance: 0.15,
        },
    },
    {
        id: 2, name: 'Toxic Sewers', icon: '☣️', image: 'world.toxic', floor: 'floor.toxic', floorDarken: 0.35, stages: 12, waveOffset: 6,
        bg: '#04100a', grid: '#0b2316', border: '#22c55e',
        finalBoss: 'boss', chest: 'golden', firstClearCoins: 600, repeatCoins: 120,
        roster: {
            enemies: [
                { type: 'slime', from: 1, weight: 3 },
                { type: 'spitter', from: 2, weight: 1.5 },
                { type: 'rat', from: 3, weight: 1.5 },    // sale en grupos de 5 (Rat Pack)
                { type: 'bloater', from: 4, weight: 2 },
            ],
            miniboss: 'mother_slime', boss: 'sludge_king',
            eliteFrom: 9, eliteChance: 0.15,
        },
    },
    {
        id: 3, name: 'Crimson Core', icon: '🔥', image: 'world.crimson', floor: 'floor.crimson', floorDarken: 0.5, stages: 15, waveOffset: 12,
        bg: '#12050a', grid: '#2a0c14', border: '#f43f5e',
        finalBoss: 'superboss', chest: 'epic', firstClearCoins: 1200, repeatCoins: 250,
        roster: {
            enemies: [
                { type: 'lancer', from: 1, weight: 3 },
                { type: 'pulse_node', from: 2, weight: 1.5 },   // máximos por oleada: Node 3, Warden 4, Mender 4
                { type: 'warden', from: 3, weight: 1.5 },
                { type: 'mender', from: 4, weight: 1.5 },
            ],
            miniboss: 'twin_core', boss: 'the_core',
            eliteFrom: 11, eliteChance: 0.15,
        },
    },
];

// ── Infinito: The Rift ─────────────────────────────────────────────────────
// Popurrí de todo: cada 10 oleadas cambia de bioma (Neon City → Toxic Sewers → Crimson Core)
// y desde la 31 se mezclan los tres. Los enemigos originales salen siempre como relleno,
// y los únicos de The Rift aparecen poco a poco y cada vez son más frecuentes.
const ENDLESS = {
    biomeLength: 10,
    rift: { bg: '#0b0614', grid: '#1e1033', border: '#c084fc', floor: 'floor.endless', floorDarken: 0.3 },   // desde la oleada 31
    legacyWeight: 2,          // peso de los enemigos originales; sube +1 en cada bioma para que no desaparezcan
    uniques: [
        { type: 'phase_wraith', from: 8 },
        { type: 'gravity_well', from: 16 },
        { type: 'prism', from: 24 },
        { type: 'mimic', from: 32 },
    ],
};

const CHEST_MILESTONE = 5;        // cada cuántas oleadas superadas se gana un cofre
const COINS_PER_SCORE = 0.1;      // monedas que se ganan por cada punto al terminar la partida

const SKINS = [
    { id: 'default', name: 'Standard', color: '#22c55e', style: 'normal', weight: 100 },
    { id: 'blue', name: 'Deep Blue', color: '#3b82f6', style: 'normal', weight: 50 },
    { id: 'red', name: 'Fire Red', color: '#ef4444', style: 'normal', weight: 50 },
    { id: 'circuit', name: 'Circuit', color: '#06b6d4', style: 'circuit', weight: 2 },
    { id: 'gold', name: 'Golden', color: '#fbbf24', style: 'normal', weight: 20 }
];

// Nombres y descripciones en i18n.js: power.<id>.name y power.<id>.desc
const SUPERPOWERS_DATA = [
    { id: 'dash', icon: '⚡' },
    { id: 'superball', icon: '🔮' }
];

// Daño base que suma cada nivel de «Strength». Era +5 (+50% sobre la base de 10 por nivel),
// y con pocos niveles la tienda pesaba más que todas las cartas de la partida.
const DMG_PER_UPGRADE = 3;
// Daño base del héroe sin nada. Era 10; con el equipamiento todo el mundo lleva un arma
// (el Blaster común da +3,5), así que se baja a 6,5 para que el arranque siga siendo 10.
const BASE_DAMAGE = 6.5;

// Nombres y descripciones en i18n.js: upgrade.<id>.name y upgrade.<id>.desc
const META_UPGRADES = [
    { id: 'hp', icon: '❤️', levels: 6, basePrice: 100, mult: 1.8 },
    { id: 'dmg', icon: '💥', levels: 6, basePrice: 150, mult: 2.0 },
    { id: 'spd', icon: '⚡', levels: 6, basePrice: 200, mult: 2.2 },
    { id: 'mag', icon: '🧲', levels: 6, basePrice: 120, mult: 1.7 },
];

// Progreso inicial de un jugador nuevo
function defaultMeta() { return {
    money: 0,
    upgrades: { hp: 0, dmg: 0, spd: 0, mag: 0 },
    chests: [null, null, null],
    unlockedSkins: ['default'],
    currentSkin: 'default',
    currentHero: 'core',
    progression: null,
    chaos: null,
    unlockedPowers: [],
    currentPower: null,
    initialBuffs: { hp: 0, dmg: 0, spd: 0, mag: 0 },
    hasPlayed: false,
    worldsCleared: 0,   // cuántos mundos se han superado (desbloquea el siguiente)
    bestStage: {},      // mejor fase alcanzada en cada mundo { [id]: fase }
    // Equipamiento (js/game/equipment.js): piezas { uid, id, rarity, level } y las equipadas por hueco
    inventory: [],
    equipped: { weapon: null, armor: null, ring: null },
    nextItemUid: 1,
    dailyShop: { day: '', bought: [] }   // tienda diaria: día de las ofertas y cuáles se han comprado
}; }
let meta = defaultMeta();

// Versión del formato del guardado (se envía a la nube con cada subida)
const SAVE_VERSION = 1;
// Guardado de invitado. Con sesión iniciada se usa otra clave por cuenta (js/net/cloud-save.js)
const GUEST_SAVE_KEY = 'survival_meta';
let metaStorageKey = GUEST_SAVE_KEY;

// Convierte un guardado (local o de la nube, de cualquier versión) al formato actual.
// Aquí van todas las migraciones: mantenlas compatibles con partidas guardadas antiguas.
function migrateMeta(parsed) {
    const base = defaultMeta();
    if (!parsed || typeof parsed !== 'object') return base;
    const m = {
        ...base, ...parsed,
        upgrades: { ...base.upgrades, ...(parsed.upgrades || {}) },
        initialBuffs: { ...base.initialBuffs, ...(parsed.initialBuffs || {}) },
        bestStage: { ...(parsed.bestStage || {}) },
        equipped: { ...base.equipped, ...(parsed.equipped || {}) },
    };
    // Migraciones de partidas guardadas antiguas
    delete m.openingChest;
    m.unlockedSkins = (Array.isArray(m.unlockedSkins) ? m.unlockedSkins : ['default']).map(id => id === 'spiderman' ? 'circuit' : id);
    if (m.currentSkin === 'spiderman') m.currentSkin = 'circuit';
    m.chests = (Array.isArray(m.chests) ? m.chests : [null, null, null]).map(c => c ? { type: c.type } : null);
    if (!Array.isArray(m.unlockedPowers)) m.unlockedPowers = [];
    ensureStarterGear(m);
    // Agente elegido y misiones/logros (js/game/progression.js). sync() normaliza y reinicia el día
    if (typeof m.currentHero !== 'string') m.currentHero = 'core';
    NB.Chaos.progress(m);   // meta.chaos.worlds: récords y clears de Difícil y Pesadilla
    NB.Progression.sync(m);
    return m;
}

function loadMeta() {
    let saved = null;
    try { saved = localStorage.getItem(metaStorageKey); } catch (e) { /* almacenamiento bloqueado */ }
    meta = defaultMeta();
    if (saved) {
        try { meta = migrateMeta(JSON.parse(saved)); } catch (e) { console.error('Error loading save data', e); }
    }
    ensureStarterGear(meta);
    NB.Progression.sync(meta);
}
// Todo el mundo empieza con un Blaster común equipado (también las partidas guardadas de antes
// del equipamiento). Además se limpian piezas equipadas que ya no existan.
function ensureStarterGear(m) {
    if (!Array.isArray(m.inventory)) m.inventory = [];
    m.inventory = m.inventory.filter(it => it && NB.Equipment.byId(it.id) && NB.Equipment.RARITY[it.rarity]);
    m.nextItemUid = Math.max(m.nextItemUid || 1, ...m.inventory.map(it => it.uid + 1));
    for (const slot of NB.Equipment.SLOTS) {
        const item = NB.Equipment.findItem(m, m.equipped[slot]);
        if (!item || NB.Equipment.byId(item.id).slot !== slot) m.equipped[slot] = null;
    }
    if (!m.equipped.weapon) {
        const weapon = m.inventory.find(it => NB.Equipment.byId(it.id).slot === 'weapon')
            || NB.Equipment.addItem(m, 'blaster', 'common');
        m.equipped.weapon = weapon.uid;
    }
    if (!m.dailyShop || !Array.isArray(m.dailyShop.bought)) m.dailyShop = { day: '', bought: [] };
}

// Stats con los que empieza una partida: base + tienda + mejoras de cofres + equipo.
// Los usan la partida (arcadeInit) y el panel de la tienda, así siempre coinciden.
function heroStats() {
    const eq = NB.Equipment.totals(meta);
    return NB.Heroes.stats(meta,{
        hp: Math.round(100 + meta.upgrades.hp * 20 + (meta.initialBuffs.hp || 0) + eq.hp),
        dmg: BASE_DAMAGE + meta.upgrades.dmg * DMG_PER_UPGRADE + (meta.initialBuffs.dmg || 0) + eq.dmg,
        dmgMult: 1 + eq.dmgPct,
        spd: 1 + meta.upgrades.spd * 0.08 + (meta.initialBuffs.spd || 0) + eq.spd,
        mag: Math.round(120 + meta.upgrades.mag * 30 + (meta.initialBuffs.mag || 0) + eq.mag),
        armor: eq.armor, crit: eq.crit, xp: eq.xp, boss: eq.boss, thorns: eq.thorns,
        weapon: eq.weapon, weaponRarity:eq.weaponRarity, legend: eq.legend,
    });
}

function saveMeta() {
    try { localStorage.setItem(metaStorageKey, JSON.stringify(meta)); } catch (e) { /* almacenamiento bloqueado */ }
    if (NB.CloudSave) NB.CloudSave.onLocalSave();   // con sesión, también a la nube (agrupando cambios)
}

// Lo que el guardado en la nube (js/net/cloud-save.js) necesita del progreso
NB.Meta = {
    SAVE_VERSION,
    GUEST_KEY: GUEST_SAVE_KEY,
    get: () => meta,
    worldCount: () => WORLDS.length,
    // Copia migrada de un guardado, sin tocar el progreso actual
    normalize: (data) => migrateMeta(JSON.parse(JSON.stringify(data || {}))),
    // Cambia el progreso activo: usa la clave `key` y, si se pasa `data`, la sobrescribe con él.
    // Sin `data`, carga lo que haya guardado en esa clave.
    use(key, data) {
        metaStorageKey = key;
        if (data !== undefined) {
            meta = migrateMeta(JSON.parse(JSON.stringify(data || {})));
            try { localStorage.setItem(key, JSON.stringify(meta)); } catch (e) { /* almacenamiento bloqueado */ }
        } else {
            loadMeta();
        }
        refreshMetaUI();
    },
};

// Redibuja lo que se esté viendo después de cambiar de progreso (login, logout o nube)
function refreshMetaUI() {
    if (!screens.shop.classList.contains('hidden')) updateShopUI();
    if (!screens.worlds.classList.contains('hidden')) renderWorlds();
    if (!screens.heroes.classList.contains('hidden')) NB.HeroUI.render(true);
    if (!screens.missions.classList.contains('hidden')) NB.MissionUI.render();
}

// ── Tabs ───────────────────────────────────────────────────────────────────
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
    });
});

function updateShopUI() {
    NB.applyTexts(document.getElementById('shop'));
    document.getElementById('shop-money').textContent = meta.money;
    document.getElementById('shop-agent-name').textContent=t('agent.'+NB.Heroes.current(meta).id+'.name');

    renderUpgrades();
    renderChests();
    renderPowers();
    NB.GearUI.render();
    NB.DailyShop.render();

    // Stats con los que empezará la partida (incluido el equipo)
    const st = heroStats();
    document.getElementById('stat-hp').textContent = st.hp;
    document.getElementById('stat-dmg').textContent = Math.round(st.dmg * st.dmgMult * 10) / 10;
    document.getElementById('stat-spd').textContent = st.spd.toFixed(2) + 'x';
    document.getElementById('stat-mag').textContent = st.mag;
    document.getElementById('stat-armor').textContent = Math.round(st.armor * 100) + '%';
    document.getElementById('stat-crit').textContent = Math.round(st.crit * 100) + '%';
}

function renderUpgrades() {
    const container = document.getElementById('upgrades-container');
    container.innerHTML = '';
    META_UPGRADES.forEach(up => {
        const lvl = meta.upgrades[up.id];
        const price = Math.floor(up.basePrice * Math.pow(up.mult, lvl));
        const isMax = lvl >= up.levels;

        const card = document.createElement('div');
        card.className = 'up-card';
        card.innerHTML = `
                    <div class="up-header">
                        <div class="up-icon">${NB.Assets.icon('upgrade.' + up.id, 'upgrade-art')}</div>
                        <div class="up-title">
                            <h3>${t('upgrade.' + up.id + '.name')}</h3>
                            <p>${t('upgrade.' + up.id + '.desc', { n: DMG_PER_UPGRADE })}</p>
                        </div>
                    </div>
                    <div class="up-level">
                        ${Array.from({ length: up.levels }).map((_, i) => `<div class="lvl-dot ${i < lvl ? 'active' : ''}"></div>`).join('')}
                    </div>
                    <div class="up-buy">
                        <span class="price">${isMax ? t('upgrade.max') : `${NB.Assets.icon('hud.coin')} ${price}`}</span>
                        <button class="btn-buy" ${isMax || meta.money < price ? 'disabled' : ''}>
                            ${isMax ? t('upgrade.maxed') : t('upgrade.buy')}
                        </button>
                    </div>
                `;
        const btn = card.querySelector('.btn-buy');
        if (btn) btn.onclick = () => buyUpgrade(up.id, price);
        container.appendChild(card);
    });
}

function renderChests() {
    const container = document.getElementById('chests-container');
    container.innerHTML = '';
    document.getElementById('chest-count').textContent = meta.chests.filter(Boolean).length + '/' + meta.chests.length;
    meta.chests.forEach((chest, idx) => {
        const slot = document.createElement('div');
        slot.className = 'chest-slot' + (!chest ? ' empty' : '');

        if (!chest) {
            slot.innerHTML = `<span class="empty-chest-mark" aria-hidden="true"></span><span>${t('chest.emptySlot')}</span>`;
        } else {
            const type = CHEST_TYPES.find(c => c.id === chest.type) || CHEST_TYPES[0];
            slot.innerHTML = `
                        <div class="chest-icon" style="color: ${type.color}">${NB.Assets.icon('chest.' + type.id, 'chest-art')}</div>
                        <div class="chest-info">
                            <div class="chest-name">${t('chest.' + type.id)}</div>
                            <div class="chest-timer">${t('chest.ready')}</div>
                        </div>
                        <button class="btn-chest">${t('chest.open')}</button>
                    `;
            slot.querySelector('.btn-chest').onclick = (e) => {
                e.stopPropagation();
                openChest(idx);
            };
        }
        container.appendChild(slot);
    });
}

function renderPowers() {
    const container = document.getElementById('powers-container');
    container.innerHTML = '';
    SUPERPOWERS_DATA.forEach(power => {
        const isUnlocked = meta.unlockedPowers.includes(power.id);
        const isSelected = meta.currentPower === power.id;
        const card = document.createElement('div');
        card.className = `power-card ${isSelected ? 'selected' : ''}`;
        card.innerHTML = `
                    <div class="up-header">
                        <div class="up-icon">${NB.Assets.icon('power.' + power.id, 'upgrade-art')}</div>
                        <div class="up-title">
                            <h3>${t('power.' + power.id + '.name')}</h3>
                            <p>${t('power.' + power.id + '.desc')}</p>
                        </div>
                    </div>
                    <p style="font-size: 0.75rem; color: var(--muted)">${t(isUnlocked ? (isSelected ? 'power.selected' : 'power.unlocked') : 'power.locked')}</p>
                    ${isSelected ? '<div class="check-badge">✓</div>' : ''}
                `;
        if (isUnlocked) {
            card.onclick = () => {
                meta.currentPower = isSelected ? null : power.id;
                saveMeta();
                updateShopUI();
            };
        }
        container.appendChild(card);
    });
}

// Da un cofre de un tipo concreto. Devuelve el tipo, o null si no había hueco.
function grantChestOfType(typeId) {
    const emptySlot = meta.chests.findIndex(c => c === null);
    if (emptySlot === -1) return null;
    meta.chests[emptySlot] = { type: typeId };
    saveMeta();
    return CHEST_TYPES.find(t => t.id === typeId);
}

// Da un cofre al superar una oleada hito. Devuelve el tipo ganado, o null si no había hueco.
function grantChest(waveCleared) {
    const emptySlot = meta.chests.findIndex(c => c === null);
    if (emptySlot === -1) return null; // No hay espacio

    // Cuanto más lejos llegas, más probables los cofres buenos
    const tier = Math.floor(waveCleared / CHEST_MILESTONE); // 1 en la oleada 5, 2 en la 10...
    const weights = [
        Math.max(5, 60 - tier * 12), // madera
        25 + tier * 2,               // plata
        10 + tier * 4,               // oro
        Math.max(0, tier - 1) * 4,   // épico (desde la oleada 10)
        Math.max(0, tier - 2) * 2    // legendario (desde la oleada 15)
    ];
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    let rnd = Math.random() * totalWeight;
    let chosenType = CHEST_TYPES[0];

    for (let i = 0; i < weights.length; i++) {
        if (rnd < weights[i]) {
            chosenType = CHEST_TYPES[i];
            break;
        }
        rnd -= weights[i];
    }

    meta.chests[emptySlot] = { type: chosenType.id };
    saveMeta();
    return chosenType;
}

function openChest(idx) {
    const chest = meta.chests[idx];
    if (!chest || !document.getElementById('reward-overlay').classList.contains('hidden')) return;
    const type = CHEST_TYPES.find(t => t.id === chest.type) || CHEST_TYPES[0];
    const prior = document.activeElement;
    // Generar recompensas
    const money = Math.floor(Math.random() * (type.maxMoney - type.minMoney + 1)) + type.minMoney;
    meta.money += money;

    let rewards = [
        { text: t('reward.coins', { n: money }), icon: NB.Assets.icon('hud.coin') }
    ];

    // Equipo: una o varias piezas según el cofre
    if (Math.random() < type.equip.prob) {
        for (let k = 0; k < type.equip.count; k++) {
            const roll = NB.Equipment.rollItem(type.equip.weights);
            rewards.push(NB.GearUI.rewardFor(NB.Equipment.addItem(meta, roll.id, roll.rarity)));
        }
    }

    if (Math.random() < type.powerProb) {
        const availablePowers = SUPERPOWERS_DATA.filter(p => !meta.unlockedPowers.includes(p.id));
        if (availablePowers.length > 0) {
            const power = availablePowers[Math.floor(Math.random() * availablePowers.length)];
            meta.unlockedPowers.push(power.id);
            rewards.push({ text: t('reward.power', { name: t('power.' + power.id + '.name') }), icon: NB.Assets.icon('power.' + power.id, 'reward-line-art') });
        }
    }

    if (Math.random() < type.upgradeProb) {
        const stats = ['hp', 'dmg', 'spd', 'mag'];
        const stat = stats[Math.floor(Math.random() * stats.length)];
        const amt = stat === 'spd' ? 0.05 : (stat === 'dmg' ? 2 : 10);
        meta.initialBuffs[stat] += amt;
        rewards.push({ text: t('reward.buff', { n: amt, stat: t('shop.stat.' + stat) }), icon: NB.Assets.icon('upgrade.' + stat, 'reward-line-art') });
    }

    // La animación nunca es responsable de conceder ni guardar el botín.
    meta.chests[idx] = null;
    saveMeta();
    updateShopUI();
    showRewardOverlay(rewards, 'chest.' + type.id, t('reward.chest'), prior);
}

// Ventana de recompensas (cofres y compras de la tienda diaria).
// `rewards`: [{ text, icon, color? }]; textos e iconos son datos fijos del juego.
function showRewardOverlay(rewards, chestIcon, title, prior = document.activeElement) {
    const list = document.getElementById('reward-list');
    const icon = document.getElementById('reward-chest-icon');

    if (NB.Assets.has(chestIcon)) icon.innerHTML = NB.Assets.icon(chestIcon, 'reward-main-art');
    else icon.textContent = chestIcon;
    document.getElementById('reward-title').textContent = title;
    document.getElementById('btn-reward-close').textContent = t('reward.continue');
    list.innerHTML = '';

    rewards.forEach((r, i) => {
        const item = document.createElement('div');
        item.className = 'reward-item';
        item.style.setProperty('--delay', (65*i)+'ms');
        item.innerHTML = `<span>${r.icon}</span> ${r.text}`;
        if (r.color) item.style.color = r.color;
        list.appendChild(item);
    });

    NB.Treasure.open(chestIcon?.startsWith('chest.') ? chestIcon.slice(6) : null, prior);
}

function buyUpgrade(id, price) {
    if (meta.money >= price) {
        meta.money -= price;
        meta.upgrades[id]++;
        saveMeta();
        updateShopUI();
        if (window.Sfx) window.Sfx.play('gem');
    }
}

loadMeta();

// ── Selección de mundo ───────────────────────────────────────────────────────
let worldDifficulty='normal';
function renderWorlds() {
    const selector=document.getElementById('difficulty-bar');
    selector.innerHTML='';
    for(const [mode,color] of [['normal','#a6f36a'],['hard','#ffca78'],['nightmare','#fca5a5']]){
        const b=document.createElement('button');b.className='difficulty-mode'+(worldDifficulty===mode?' active':'');
        b.style.setProperty('--mode-color',color);b.textContent=t('chaos.'+mode);
        b.setAttribute('aria-pressed',String(worldDifficulty===mode));
        b.onclick=()=>{worldDifficulty=mode;NB.Audio.play('pick');renderWorlds();};
        selector.appendChild(b);
    }
    document.getElementById('difficulty-note').textContent=t('chaos.'+worldDifficulty+'.desc');
    document.getElementById('worlds-title').textContent = t('worlds.title');
    document.getElementById('worlds-subtitle').textContent = t('worlds.subtitle');
    document.getElementById('btn-worlds-back').textContent = t('worlds.back');
    const container = document.getElementById('worlds-container');
    container.innerHTML = '';

    // La tarjeta entera sigue siendo un botón: una pulsación inicia la partida.
    function makeCard({ name, image, floor, accent, bg, label, description, details, status, unlocked, cleared, onStart, endless = false }) {
        const card = document.createElement('button');
        card.className = 'world-card' + (endless ? ' endless' : '') + (unlocked ? '' : ' locked') + (cleared ? ' cleared' : '');
        card.style.setProperty('--world-accent', accent);
        card.style.setProperty('--world-bg', bg);
        card.style.setProperty('--world-floor', `url("${NB.Assets.url(floor)}")`);
        card.disabled = !unlocked;
        card.innerHTML = `
            <div class="world-art">
                <span class="world-num">${label}</span>
                ${NB.Assets.icon(image, 'world-icon-img')}
            </div>
            <div class="world-body">
                <h3>${name}</h3>
                <div class="world-meta">${details}</div>
                <p>${description}</p>
                <div class="world-status">${status}</div>
            </div>
            <div class="world-action">${unlocked ? t('worlds.enter') + ' <span aria-hidden="true">→</span>' : '<span class="lock-symbol" aria-hidden="true"></span>' + t('worlds.unavailable')}</div>`;
        if (unlocked) card.onclick = onStart;
        container.appendChild(card);
    }

    WORLDS.forEach((w, idx) => {
        const mode=worldDifficulty;
        const unlocked=NB.Chaos.unlocked(meta,idx,mode);
        const record=mode==='normal'?null:NB.Chaos.entry(meta,w.id,mode);
        const cleared=mode==='normal'?idx<meta.worldsCleared:record.cleared===true;
        const best=mode==='normal'?Number(meta.bestStage[w.id])||0:Number(record.best)||0;
        const coin = NB.Assets.icon('hud.coin');
        const status = mode!=='normal' ? (!unlocked?t('chaos.lock.'+(idx>=meta.worldsCleared?'normal':'hard')): cleared?t('chaos.cleared')+' · '+Math.floor(w.repeatCoins*NB.Chaos.MODES[mode].coins)+' '+coin:t('chaos.best',{stage:best,total:w.stages})+' · '+Math.floor(w.repeatCoins*NB.Chaos.MODES[mode].coins)+' '+coin)
            : !unlocked ? t('worlds.locked', { name: WORLDS[idx - 1].name })
            : cleared ? t('worlds.cleared', { coins: w.repeatCoins, coin })
            : t('worlds.first', { coins: w.firstClearCoins, coin }) + (best ? `<small>${t('worlds.best', { stage: best, total: w.stages })}</small>` : '');
        makeCard({
            name: w.name, image: w.image, floor: w.floor, accent: w.border, bg: w.bg,
            label: t('worlds.num', { n: w.id }), description: t('world.' + w.id + '.desc'),
            details: t('worlds.meta', { n: w.stages, boss: t(w.finalBoss === 'superboss' ? 'worlds.superboss' : 'worlds.boss') }),
            status, unlocked, cleared, onStart: () => startRun({ mode: 'world', worldIdx: idx, difficulty:mode }),
        });
    });

    // Modo infinito: se desbloquea al superar el primer mundo.
    const unlocked = meta.worldsCleared >= 1;
    let best = 0;
    try { best = parseInt(localStorage.getItem('survivalArcHighScore') || '0', 10) || 0; } catch (e) { /* nada */ }
    makeCard({
        name: t('endless.name'), image: 'world.endless', floor: 'floor.endless', accent: '#c084fc', bg: '#0b0614',
        label: t('worlds.extra'), description: t('endless.desc'), details: worldDifficulty==='normal'?t('worlds.endlessMeta'):t('chaos.rift'),
        status: unlocked ? t('worlds.record', { score: best.toLocaleString() }) : t('worlds.locked', { name: WORLDS[0].name }),
        unlocked, endless: true, onStart: () => startRun({ mode: 'endless' }),
    });
}

// ── Dibujo del personaje (compartido por la tienda y la partida) ──────────────
function drawHero(ctx, x, y, r, skin, angle, glow = 18) {
    if (NB.Visuals.hero(ctx, x, y, r, skin, angle, glow)) return;
    const k = r / 18; // escala respecto al tamaño del jugador en partida
    ctx.save();
    ctx.shadowBlur = glow; ctx.shadowColor = skin.color;
    ctx.fillStyle = skin.color;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.translate(x, y);
    ctx.rotate(angle);

    if (skin.style === 'circuit') {
        // Pistas de circuito y un visor luminoso
        ctx.strokeStyle = ctx.fillStyle = 'rgba(8,12,20,0.75)';
        ctx.lineWidth = Math.max(1.2, 1.5 * k);
        ctx.lineCap = 'round';
        const traces = [
            [[-14, -4], [-6, -4], [-2, -10]],
            [[-14, 6], [-4, 6], [0, 12]],
            [[-8, -13], [-8, -4]],
            [[-10, 13], [-10, 6]],
        ];
        for (const t of traces) {
            ctx.beginPath();
            ctx.moveTo(t[0][0] * k, t[0][1] * k);
            for (let i = 1; i < t.length; i++) ctx.lineTo(t[i][0] * k, t[i][1] * k);
            ctx.stroke();
            const last = t[t.length - 1];
            ctx.beginPath(); ctx.arc(last[0] * k, last[1] * k, 2 * k, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#e0f2fe';
        ctx.shadowBlur = 10 * k; ctx.shadowColor = '#e0f2fe';
        ctx.beginPath(); ctx.ellipse(8 * k, 0, 4 * k, 9 * k, 0, 0, Math.PI * 2); ctx.fill();
    } else {
        // Ojos normales
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(8 * k, -5 * k, 5 * k, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(8 * k, 5 * k, 5 * k, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.arc(10 * k, -5 * k, 2 * k, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(10 * k, 5 * k, 2 * k, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
}

// Canvas de previsualización en la tienda
const previewCanvas = document.getElementById('charPreview');
const pCtx = previewCanvas.getContext('2d');
previewCanvas.width = 250; previewCanvas.height = 250; // una sola vez, no en cada frame
let preAngle = 0;

function renderPreview() {
    requestAnimationFrame(renderPreview);
    if (document.getElementById('shop').classList.contains('hidden')) return; // no dibujar si no se ve

    pCtx.clearRect(0, 0, 250, 250);
    preAngle = NB.Visuals.reduced() ? 0 : preAngle + 0.02;
    const float = Math.sin(preAngle * 2) * 5;
    const skin = NB.Heroes.skin(meta,SKINS.find(s => s.id === meta.currentSkin) || SKINS[0]);
    drawHero(pCtx, 125, 125 + float, 54, skin, Math.sin(preAngle) * 0.4, 24);
}
renderPreview();

// ══════════════════════════════════════════════════════════════════════════════
// ARCADE MINI-GAME – "How it works" screen
// ══════════════════════════════════════════════════════════════════════════════
(function () {

    const arcCanvas = document.getElementById('arcadeCanvas');
    const arcCtx = arcCanvas.getContext('2d');

    // ── Dynamic Sizes ─────────────────────────────────────────────────────────
    function resizeArcCanvas() {
        const infoEl = document.getElementById('info');
        const header = infoEl.querySelector('.info-header');
        const hint = infoEl.querySelector('.controls-hint');
        const hh = header ? header.offsetHeight : 60;
        const ch = hint ? hint.offsetHeight : 28;
        arcCanvas.width = window.innerWidth;
        arcCanvas.height = Math.max(window.innerHeight - hh - ch, 300);
    }

    // ── Game State ──────────────────────────────────────────────────────────
    const PLAYER_RADIUS = 18;
    const ENEMY_RADIUS = 14;
    const BULLET_RADIUS = 6;
    const PLAYER_SPEED = 3.0; 
    const BULLET_SPEED = 9;
    const ENEMY_BASE_SPEED = 1.0;
    const ENEMY_MAX_HP = 30;
    const DAMAGE_PER_HIT = 20;
    const LARGE_MAP_WAVE = 15;  // a partir de la oleada siguiente el mapa se agranda y la cámara sigue al jugador
    const MAP_SCALE = 3;        // tamaño del mapa grande respecto a la pantalla
    const SHOOT_COOLDOWN = 400; // ms entre disparos

    // El mapa grande solo existe en el modo infinito
    const isLargeMapWave = (w) => runMode === 'endless' && w > LARGE_MAP_WAVE;
    // Limita la velocidad de un enemigo a una fracción de la velocidad base del jugador,
    // para que siempre se pueda huir de ellos (los runners, a propósito, pueden ser algo más rápidos)
    const capSpeed = (speed, ratio) => Math.min(speed, PLAYER_SPEED * ratio);

    // Cuchillas orbitales (habilidad «Orbit Blades»)
    const BLADE_ORBIT = 62;     // distancia al jugador
    const BLADE_RADIUS = 9;
    const BLADE_HIT_CD = 500;   // ms entre golpes de cuchilla al mismo enemigo
    // Colores de bala según el elemento (el primero que tenga el jugador)
    const ELEMENT_COLORS = [['fire', '#fb923c'], ['ice', '#67e8f9'], ['poison', '#a3e635'], ['lightning', '#fde047']];

    // Las cartas de subida de nivel son las habilidades de js/game/skills.js (NB.SKILLS).
    // `game` es lo que esas habilidades pueden leer y tocar de la partida.
    const game = {
        get player() { return player; },
        get enemies() { return enemies; },
        damageEnemy: (e, dmg, opts) => damageEnemy(e, dmg, opts),
        playerDamage: () => playerDamage(),
        addParticle: (x, y, color) => particles.push(makeParticle(x, y, color)),
        addLightning: (x1, y1, x2, y2) => lightnings.push({ x1, y1, x2, y2, life: 160 }),
        addBlast: (x, y, r) => blasts.push({ x, y, r, life: 250 }),
        hasSynergy: (id) => !!(player && player.synergies[id]),
        // Lo que usan los enemigos de js/game/enemies.js
        get map() { return currentMapSize(); },
        capSpeed: (speed, ratio) => capSpeed(speed, ratio),
        damagePlayer: (amount) => damagePlayer(amount),
        shake: (n) => { shake = Math.max(shake, n); },
        warn: (text, color, time) => { bossWarning = { text, color, time: time || 2200 }; },
        // Lo que se ve en pantalla (en el infinito, desde la oleada 16, el mapa es más grande)
        get view() { return { x: camera.x, y: camera.y, w: arcCanvas.width, h: arcCanvas.height }; },
        playerSpeed: PLAYER_SPEED,
        // Empuja al jugador (Gravity Well), sin sacarlo del mapa
        pullPlayer: (dx, dy) => {
            const m = currentMapSize();
            player.x = Math.max(PLAYER_RADIUS, Math.min(m.w - PLAYER_RADIUS, player.x + dx));
            player.y = Math.max(PLAYER_RADIUS, Math.min(m.h - PLAYER_RADIUS, player.y + dy));
        },
        spawnEnemy: (typeId, x, y, opts) => spawnTypedEnemy(typeId, x, y, opts),
        spawnEnemyBullet: (x, y, angle, speed, r, dmg) => enemyBullets.push({ x, y, r, dmg, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed }),
    };

    // Tamaño del mapa actual (el grande solo existe en el modo infinito)
    function currentMapSize() {
        const big = isLargeMapWave(wave);
        return { w: big ? arcCanvas.width * MAP_SCALE : arcCanvas.width, h: big ? arcCanvas.height * MAP_SCALE : arcCanvas.height };
    }

    // Jefes y minibosses (originales o de los mundos): casi no retroceden y la ralentización les afecta la mitad
    function isBigEnemy(e) {
        return e.rank ? e.rank !== 'normal' : ['boss', 'superboss', 'miniboss'].includes(e.type);
    }

    // Crea un enemigo de NB.ENEMY_TYPES y lo añade a la partida
    function spawnTypedEnemy(typeId, x, y, opts) {
        const e = NB.Enemies.create(typeId, x, y, effWave, game, opts);
        e.id = nextEnemyId++;
        if(!isBigEnemy(e))e.speed*=NB.Chaos.MODES[chaos.mode].speed;
        enemies.push(e);
        return e;
    }

    const Sfx = NB.Audio;

    let arcState; // 'playing' | 'dead' | 'waveclear' | 'stopped' | 'levelup'
    let player, bullets, enemyBullets, enemies, xpGems, particles, wave, score;
    let chaos=NB.Chaos.create();
    let lightnings = [];        // rayos visibles de «Chain Lightning» { x1, y1, x2, y2, life }
    let blasts = [];            // explosiones de «Thermal Shock» { x, y, r, life }
    let synergyBanner = null;   // aviso de sinergia activada { text, time }
    let pendingBonusPicks = 0;  // habilidades gratis al empezar un mundo (del 2 en adelante)
    let superBossWarning = 0;
    let waveClearMsg = null;
    // Modo de control según el último input usado (no según el dispositivo):
    // así un portátil con pantalla táctil sigue funcionando con ratón
    let inputMode = window.matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse';
    let nextEnemyId = 1;
    let pendingLevelUps = 0;
    let shake = 0;              // intensidad del temblor de cámara
    let floatTexts = [];        // números de daño flotantes
    let bossWarning = null;     // { text, color, time }
    let hintTimer = 0;          // pista de controles en la primera partida
    let runChests = [];         // cofres ganados en esta partida
    let runBonusCoins = 0;      // monedas extra (cofres que no cabían)
    let runStats = NB.RunStats.create();   // estadísticas de la partida (js/game/run-stats.js)
    let runMode = 'world';      // 'world' (fases fijas) o 'endless'
    let world = WORLDS[0];      // mundo actual (en modo world)
    let theme = WORLDS[0];      // colores del mapa: los del mundo o los del bioma del infinito
    let effWave = 1;            // oleada efectiva para la dificultad (fase + desfase del mundo)
    let joystick = { active: false, id: null, originX: 0, originY: 0, x: 0, y: 0, curX: 0, curY: 0 };
    let keys = {};
    let mouseX = 0, mouseY = 0;
    let arcRAF = null;
    let lastTime = 0;
    let waveDelay = 0;
    let flashAlpha = 0;
    let level = 1, xp = 0, maxXp = 100;
    let camera = { x: 0, y: 0 }; // Cámara para mapa infinito

    // HUD elements
    const elPlayerBar = document.getElementById('arc-player-bar');
    const elPlayerHp = document.getElementById('arc-player-hp');
    const elLevel = document.getElementById('arc-level');
    const elXpBar = document.getElementById('arc-xp-bar');
    const elWave = document.getElementById('arc-wave');
    const elScore = document.getElementById('arc-score');
    const elLvlOverlay = document.getElementById('arc-levelup-overlay');
    const elLvlTitle = document.getElementById('arc-lvl-title');
    const elLvlSubtitle = document.getElementById('arc-lvl-subtitle');
    const elPwrUpCont = document.getElementById('powerup-container');

    // ── Drop XP & LevelUp ──────────────────────────────────────────────────────────
    function dropXp(x, y, amount) {
        xpGems.push({ x, y, amount, life: 12000 });
    }
    function addXp(amount) {
        xp += amount;
        runStats.xp+=amount;
        Sfx.play('gem');
        while (xp >= maxXp) {
            xp -= maxXp;
            level++;
            maxXp = xpForLevel(level); // unas 9-10 subidas en un mundo de 10 fases
            pendingLevelUps++;
            NB.Skills.run('onLevelUp', game, player.powerCounts);
            if (player.legend.emerald) player.hp = Math.min(player.maxHp, player.hp + player.maxHp * player.legend.emerald.heal);
        }
        if (pendingLevelUps > 0 && arcState === 'playing') triggerLevelUp();
    }

    // XP necesaria para pasar del nivel L al L+1
    function xpForLevel(L) {
        return Math.floor(70 * Math.pow(1.3, L - 1));
    }

    // Muestra las 3 cartas. Primero se eligen las habilidades gratis del inicio del mundo
    // y después las subidas de nivel pendientes, una tras otra.
    function triggerLevelUp() {
        Sfx.play('levelup');
        arcState = 'levelup';
        mouseDown = false;
        const isBonus = pendingBonusPicks > 0;
        elLvlTitle.textContent = isBonus ? t('levelup.bonus') : t('levelup.title', { n: level - pendingLevelUps + 1 });
        elLvlSubtitle.textContent = isBonus ? t('levelup.bonusSub') : t('levelup.subtitle');
        elLvlOverlay.classList.remove('hidden');
        elPwrUpCont.innerHTML = '';

        // 3 cartas ponderadas por rareza; las que están al máximo no salen y «Patch Up» rellena
        // Con el cañón de riel, «Perforación» no sirve: se cuenta como si estuviera al máximo para que no salga
        const pickCounts = player.weapon === 'railgun' ? { ...player.powerCounts, pierce: 99 } : player.powerCounts;
        NB.Skills.pick(pickCounts, 3).forEach(s => {
            const owned = player.powerCounts[s.id] || 0;
            const div = document.createElement('button');
            div.type = 'button';
            div.className = `powerup-card rarity-${s.rarity}`;
            const lvlTag = s.max < 99 ? `<span class="pw-lvl">${owned + 1}/${s.max}</span>` : '';
            // Pista: esta carta completaría una sinergia
            const synTag = NB.Skills.synergiesCompletedBy(player.powerCounts, s.id)
                .map(syn => `<span class="pw-synergy">${t('synergy.tag', { name: t('synergy.' + syn.id + '.name') })}</span>`).join('');
            // Datos fijos del juego (no vienen del usuario), así que innerHTML es seguro aquí
            const art = NB.Assets.icon('skill.' + s.id, 'pw-art');
            div.innerHTML = `<div class="pw-head"><span class="pw-rarity">${t('rarity.' + s.rarity)}</span>${lvlTag}</div>` +
                `<div class="pw-art-frame">${art}</div><div class="pw-body"><h3>${t('skill.' + s.id + '.name')}</h3>` +
                `<p>${t('skill.' + s.id + '.desc')}</p>${synTag}</div><span class="pw-action">${t('levelup.pick')} <span aria-hidden="true">→</span></span>`;
            div.onclick = () => {
                Sfx.play('pick');
                player.powerCounts[s.id] = owned + 1;
                runStats.skills++;
                if (s.apply) s.apply(player, owned + 1);
                updateSynergies();
                if (pendingBonusPicks > 0) pendingBonusPicks--;
                else pendingLevelUps--;
                if (pendingBonusPicks + pendingLevelUps > 0) {
                    triggerLevelUp(); // quedan más cartas por elegir
                    return;
                }
                elLvlOverlay.classList.add('hidden');
                arcState = 'playing';
                lastTime = performance.now();
                updateHUD();
                // Inmunidad de 2 segundos al volver para no morir nada más cerrar el menú
                player.invincible = 2000;
            };
            elPwrUpCont.appendChild(div);
        });
    }

    // Activa las sinergias nuevas y avisa en pantalla
    function updateSynergies() {
        const names = [];
        for (const syn of NB.Skills.activeSynergies(player.powerCounts)) {
            if (player.synergies[syn.id]) continue;
            player.synergies[syn.id] = true;
            names.push(t('synergy.' + syn.id + '.name'));
        }
        // Una carta puede completar dos sinergias a la vez: se nombran todas en el mismo aviso
        if (names.length) synergyBanner = { text: t('synergy.banner', { name: names.join(' + ') }), time: 2500 };
    }

    // ── Partículas visuales ───────────────────────────────────────────────────────
    function makeParticle(x, y, color) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1 + Math.random() * 4;
        return {
            x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
            life: 1, decay: 0.04 + Math.random() * 0.04, r: 2 + Math.random() * 4, color
        };
    }

    // ── Inicialización ────────────────────────────────────────────────────────────
    function arcadeInit() {
        resizeArcCanvas();
        // Base + tienda + mejoras de cofres + equipo (heroStats, en el ámbito global)
        const st = heroStats();

        keys = {};
        player = {
            x: arcCanvas.width / 2, y: arcCanvas.height / 2,
            vx: 0, vy: 0,
            hp: st.hp, maxHp: st.hp, invincible: 0, angle: 0,
            baseDamage: st.dmg, dmgMult: st.dmgMult, armor: st.armor,
            speedMult: st.spd, pierce: 0,
            shootCooldown: 0, fireRateMult: 1.0, magnetRadius: st.mag, xpMult: 1.0 + st.xp,
            powerCooldown: 0, dashDuration: 0,
            // Equipo: arma, daño extra a jefes y espinas
            weapon: st.weapon, weaponRarity:st.weaponRarity, agent:st.agent, agentShield:st.agent==='bastion', bossDmg: st.boss, thorns: st.thorns,
            // Efectos de las piezas legendarias equipadas ({ [id]: valores }) y sus temporizadores
            legend: st.legend, critMult: st.legend.sapphire ? st.legend.sapphire.crit : 2,
            shotCount: 0, hasteTimer: 0, furyTimer: 0,
            // Estadísticas que cambian las habilidades (js/game/skills.js)
            critChance: st.crit, ricochet: 0, wallBounce: 0,
            blades: 0, bladeAngle: 0, bladeBoost: 0,
            shieldMax: 0, shieldReady: false, shieldTimer: 0,
            skin: NB.Heroes.skin(meta,SKINS.find(s => s.id === meta.currentSkin) || SKINS[0]),
            power: meta.currentPower,
            powerCounts: {},        // nivel de cada habilidad cogida: { [id]: veces }
            synergies: {}           // sinergias activas: { [id]: true }
        };
        runMode = runConfig.mode;
        world = runMode === 'world' ? WORLDS[runConfig.worldIdx] : null;
        const requested=runConfig.difficulty||'normal';
        chaos=NB.Chaos.create(world&&NB.Chaos.unlocked(meta,runConfig.worldIdx,requested)?requested:'normal');
        document.getElementById('arc-chaos-overlay').classList.add('hidden');
        document.getElementById('chaos-status').classList.add('hidden');
        NB.applyTexts(document.getElementById('arc-chaos-overlay'));
        // Icono (imagen) + nombre: son datos fijos del juego, así que innerHTML es seguro
        document.getElementById('arc-title').innerHTML = world
            ? `${NB.Assets.icon(world.image, 'title-icon')} ${world.name}`
            : `${NB.Assets.icon('world.endless', 'title-icon')} ${t('endless.name')}`;
        if(chaos.mode!=='normal')document.getElementById('arc-title').appendChild(Object.assign(document.createElement('span'),{className:'difficulty-badge',textContent:' · '+t('chaos.'+chaos.mode)}));
        theme = world || WORLDS[0];
        document.getElementById('hud-lvl-label').textContent = t('hud.lvl');
        document.getElementById('hud-score-label').textContent = t('hud.score');
        document.querySelectorAll('.coins-word').forEach(el => { el.textContent = t('hud.coins'); });
        document.getElementById('arc-wave-label').textContent = world ? t('hud.stage') : t('hud.wave');
        bullets = [];
        enemyBullets = [];
        enemies = [];
        xpGems = [];
        particles = [];
        NB.Visuals.reset();
        NB.Feedback.reset();
        lightnings = []; blasts = []; synergyBanner = null;
        NB.Telegraphs.clear(); NB.Hazards.clear();
        wave = 1;
        score = 0;
        level = 1; xp = 0; maxXp = xpForLevel(1); pendingLevelUps = 0;
        arcState = 'playing';
        waveDelay = 0; flashAlpha = 0; superBossWarning = 0;
        camera = { x: 0, y: 0 };
        shake = 0; floatTexts = []; bossWarning = null;
        runChests = []; runBonusCoins = 0;
        runStats = NB.RunStats.create();
        hintTimer = meta.hasPlayed ? 0 : 7000;
        mouseDown = false;
        elLvlOverlay.classList.add('hidden');
        pauseOverlay.classList.add('hidden');
        deathOverlay.classList.add('hidden');
        victoryOverlay.classList.add('hidden');
        spawnWave(wave);
        updateHUD();
        updatePowerButton();
        // Del mundo 2 en adelante se empieza eligiendo 1 habilidad gratis (como la ruleta de Archero),
        // porque la dificultad continúa la del mundo anterior pero el jugador vuelve al nivel 1
        pendingBonusPicks = (world && WORLDS.indexOf(world) >= 1) ? 1 : 0;
        if (pendingBonusPicks > 0) triggerLevelUp();
    }

    // Manejo de teclado para superpoderes
    window.addEventListener('keydown', e => {
        if (!arcRAF) return; // solo durante la partida
        if (e.code === 'Space' && arcState === 'playing') {
            e.preventDefault(); // evita que Espacio pulse el botón que tenga el foco
            activatePower();
        } else if (e.code === 'Escape' || e.code === 'KeyP') {
            togglePause();
        }
    });
    // Pausa automática al cambiar de pestaña o minimizar
    document.addEventListener('visibilitychange', () => {
        if (document.hidden && arcState === 'playing') togglePause();
    });

    function activatePower() {
        if (arcState !== 'playing' || !player.power || player.powerCooldown > 0) return;

        if (player.power === 'dash') {
            player.dashDuration = 200; // ms
            player.powerCooldown = 2000; // ms
            Sfx.play('dash');
        } else if (player.power === 'superball') {
            spawnSuperBall();
            player.powerCooldown = 5000; // ms
            NB.Feedback.fired('superball',player.angle,'#a5b4fc');
        }
    }

    function spawnSuperBall() {
        const angle = inputMode === 'touch' ? player.angle : aimAngleFromScreen(mouseX, mouseY);

        bullets.push({
            x: player.x, y: player.y,
            vx: Math.cos(angle) * (BULLET_SPEED * 0.7), vy: Math.sin(angle) * (BULLET_SPEED * 0.7),
            isSuper: true, r: 40, damage: playerDamage() * 5, pierce: 999, hitList: []
        });
    }

    // Qué tiene una oleada: en un mundo, el jefe va al final y el miniboss a mitad
    function waveKind(stage) {
        if (runMode === 'world') {
            const isFinal = stage === world.stages;
            const isMid = stage === Math.ceil(world.stages / 2);
            return {
                superboss: isFinal && world.finalBoss === 'superboss',
                boss: isFinal && world.finalBoss === 'boss',
                miniboss: isMid,
                elite: !isFinal && !isMid && stage % 3 === 0,
            };
        }
        const superboss = stage % 15 === 0;
        const boss = !superboss && stage % 10 === 0;
        const miniboss = !superboss && !boss && stage % 5 === 0;
        return { superboss, boss, miniboss, elite: !superboss && !boss && !miniboss && stage % 3 === 0 && stage > 1 };
    }

    function playerDamage() {
        const fury = player.furyTimer > 0 ? player.legend.ruby.mult : 1;   // rubí legendario
        return player.baseDamage * Math.max(0.3, player.dmgMult) * fury;
    }

    // Punto aleatorio en un borde de la pantalla (para que los enemigos entren desde fuera)
    function randomEdgePoint(pad) {
        if (isLargeMapWave(wave)) {
            // Mapa grande: en un anillo alrededor del jugador, fuera de la pantalla
            const m = currentMapSize();
            const dist = Math.max(arcCanvas.width, arcCanvas.height) * 0.6 + Math.random() * 200;
            const ang = Math.random() * Math.PI * 2;
            return {
                x: Math.max(pad, Math.min(m.w - pad, player.x + Math.cos(ang) * dist)),
                y: Math.max(pad, Math.min(m.h - pad, player.y + Math.sin(ang) * dist)),
            };
        }
        const side = Math.floor(Math.random() * 4);
        if (side === 0) return { x: Math.random() * arcCanvas.width, y: pad };
        if (side === 1) return { x: arcCanvas.width - pad, y: Math.random() * arcCanvas.height };
        if (side === 2) return { x: Math.random() * arcCanvas.width, y: arcCanvas.height - pad };
        return { x: pad, y: Math.random() * arcCanvas.height };
    }

    // Oleada de un mundo con elenco propio (WORLDS[i].roster).
    // La cantidad sigue la fórmula de siempre, pero como presupuesto: cada enemigo gasta su `cost`.
    function spawnRosterWave(stage) {
        const R = world.roster;
        const kind = waveKind(stage);
        const w = stage + world.waveOffset;
        effWave = w;
        let budget = 4 + Math.floor(w * 2.5);

        if (kind.boss || kind.superboss) {
            // Escolta: 40% del presupuesto con un jefe y 20% con un superjefe (como los originales)
            budget = kind.superboss ? Math.max(1, Math.floor(budget * 0.2)) : Math.max(2, Math.floor(budget * 0.4));
            spawnBoss(R.boss, arcCanvas.width / 2, 60);
            bossWarning = { text: t('boss.' + R.boss), color: kind.superboss ? '#f43f5e' : '#a855f7', time: kind.superboss ? 3000 : 2500 };
        } else if (kind.miniboss) {
            spawnBoss(R.miniboss, Math.random() > 0.5 ? 50 : arcCanvas.width - 50, arcCanvas.height / 2);
            bossWarning = { text: t('boss.' + R.miniboss), color: '#eab308', time: 2000 };
        }

        // Enemigos ya presentados; el que se estrena en esta fase sale el doble
        const pool = R.enemies.filter(en => en.from <= stage)
            .map(en => ({ type: en.type, weight: en.weight * (en.from === stage ? 2 : 1) }));
        const useElites = stage >= R.eliteFrom;
        const spawned = {};
        while (budget > 0) {
            // Los tipos con `maxPerWave` (torretas fijas) dejan de salir al llegar a su máximo
            const open = pool.filter(o => !(NB.ENEMY_TYPES[o.type].maxPerWave <= (spawned[o.type] || 0)));
            if (open.length === 0) break;
            const en = NB.Enemies.pickWeighted(open);
            spawnRosterEnemy(en.type, { elite: useElites && Math.random() < R.eliteChance });
            spawned[en.type] = (spawned[en.type] || 0) + 1;
            budget -= NB.ENEMY_TYPES[en.type].cost;
        }
        // Fases de élite (múltiplos de 3): versiones élite de enemigos del mundo
        if (kind.elite) {
            const n = stage >= 6 ? 2 : 1;
            for (let k = 0; k < n; k++) spawnRosterEnemy(NB.Enemies.pickWeighted(pool).type, { elite: true });
        }
    }

    // Jefe o miniboss: puede venir en grupo (Twin Cores) o aparecer en el centro (The Core)
    function spawnBoss(typeId, x, y) {
        const T = NB.ENEMY_TYPES[typeId];
        if (T.spawnAt === 'center') {
            // Centro de la pantalla (en el mapa grande, la pantalla centrada en el jugador)
            const m = currentMapSize(), W = arcCanvas.width, H = arcCanvas.height;
            x = Math.max(W / 2, Math.min(m.w - W / 2, player.x));
            y = Math.max(H / 2, Math.min(m.h - H / 2, player.y));
            // Nunca encima del jugador: si está cerca, el jefe aparece desplazado
            const dx = x - player.x, dy = y - player.y, d = Math.hypot(dx, dy);
            if (d < 220) {
                const a = d > 1 ? Math.atan2(dy, dx) : Math.random() * Math.PI * 2;
                x = player.x + Math.cos(a) * 220; y = player.y + Math.sin(a) * 220;
                x = Math.max(80, Math.min(m.w - 80, x)); y = Math.max(80, Math.min(m.h - 80, y));
            }
        }
        if (T.spawnGroup) T.spawnGroup(game, x, y, {});
        else spawnTypedEnemy(typeId, x, y);
    }

    // Saca un enemigo del elenco: desde un borde, dentro del mapa (torretas) o en grupo (Rat Pack)
    function spawnRosterEnemy(typeId, opts) {
        const T = NB.ENEMY_TYPES[typeId];
        let p;
        if (T.spawnInside) {
            // Dentro del mapa pero lejos del jugador
            for (let k = 0; k < 20; k++) {
                p = { x: camera.x + 60 + Math.random() * (arcCanvas.width - 120), y: camera.y + 60 + Math.random() * (arcCanvas.height - 120) };
                if (Math.hypot(p.x - player.x, p.y - player.y) > 250) break;
            }
        } else {
            p = randomEdgePoint(ENEMY_RADIUS + 5);
        }
        if (T.spawnGroup) T.spawnGroup(game, p.x, p.y, opts);
        else spawnTypedEnemy(typeId, p.x, p.y, opts);
    }

    function spawnWave(stage) {
        // Mundos: su elenco propio. Infinito (The Rift): popurrí de todo
        if (runMode === 'world') spawnRosterWave(stage);
        else spawnEndlessWave(stage);
        if(chaos.pact==='bounty'&&chaos.left>0){
            const type=(world||theme).roster?.enemies[0]?.type||'zapper';
            for(let i=0;i<2;i++)spawnRosterEnemy(type,{});
        }
        const bosses = enemies.filter(e => !e.dead && isBigEnemy(e));
        NB.Chaos.incident(chaos,stage,bosses.length>0);
        const biome=(theme.image||'world.endless').split('.')[1];
        NB.Chaos.configure(chaos,player,currentMapSize(),enemies,biome);
        updateChaosStatus();
        NB.Music.set(runMode==='endless'?'rift':world.image.split('.')[1],bosses.length>0);
        if (bosses.length && bossWarning) {
            NB.Feedback.introduction(bosses[0].type,bossWarning.text,bossWarning.color,bossWarning.time,bosses);
            bossWarning = null; // Los cambios de fase conservan sus propios avisos.
        }
    }

    // ── Enemigos originales (ahora salen en el infinito, mezclados con todo lo demás) ──
    // Jefes y élites originales. kindName: 'superboss' | 'boss' | 'miniboss' | 'elite'
    function spawnLegacySpecial(kindName, w) {
        const top = { x: camera.x + arcCanvas.width / 2, y: camera.y + 50 };
        const side = { x: camera.x + (Math.random() > 0.5 ? 40 : arcCanvas.width - 40), y: camera.y + arcCanvas.height / 2 };
        if (kindName === 'superboss') {
            enemies.push({
                id: nextEnemyId++, x: top.x, y: top.y,
                hp: ENEMY_MAX_HP * 45 + w * 80, maxHp: ENEMY_MAX_HP * 45 + w * 80,
                speed: capSpeed(ENEMY_BASE_SPEED * 1.4 + w * 0.025, 0.8), angle: 0,
                type: 'superboss', subType: Math.random() > 0.5 ? 'bullet_hell' : 'berserker', r: 65, dmg: 75, xpDrop: 250, color: '#f43f5e',
                cooldown: 0, phaseTimer: 0, dash: 0, points: 5000 + w * 100
            });
        } else if (kindName === 'boss') {
            enemies.push({
                id: nextEnemyId++, x: top.x, y: top.y,
                hp: ENEMY_MAX_HP * 25 + w * 50, maxHp: ENEMY_MAX_HP * 25 + w * 50,
                speed: capSpeed(ENEMY_BASE_SPEED * 1.25 + w * 0.025, 0.8), angle: 0,
                type: 'boss', subType: Math.random() > 0.5 ? 'summoner' : 'spread_shooter', r: 40, dmg: 60, xpDrop: 150, color: '#a855f7',
                cooldown: 0, phaseTimer: 0, dash: 0, points: 2000 + w * 50
            });
        } else if (kindName === 'miniboss') {
            enemies.push({
                id: nextEnemyId++, x: side.x, y: side.y,
                hp: ENEMY_MAX_HP * 10 + w * 30, maxHp: ENEMY_MAX_HP * 10 + w * 30,
                speed: capSpeed(ENEMY_BASE_SPEED * 1.2 + w * 0.03, 0.8), angle: 0,
                type: 'miniboss', subType: Math.random() > 0.5 ? 'charger' : 'twin_shooter', r: 30, dmg: 50, xpDrop: 60, color: '#eab308',
                cooldown: 0, phaseTimer: 0, dash: 0, points: 800 + w * 20
            });
        } else {
            const et = Math.floor(Math.random() * 3);
            const base = { id: nextEnemyId++, x: side.x, y: side.y, angle: 0, xpDrop: 40 + w * 3, points: 150 + w * 5, cooldown: 0, phaseTimer: 0, dash: 0 };
            if (et === 0) {
                enemies.push(Object.assign(base, {
                    hp: ENEMY_MAX_HP * 4 + w * 25, maxHp: ENEMY_MAX_HP * 4 + w * 25,
                    speed: capSpeed(ENEMY_BASE_SPEED * 1.3 + w * 0.05, 0.9),
                    type: 'elite_normal', r: 22, dmg: 25 + w * 1.5, color: '#7f1d1d'
                }));
            } else if (et === 1) {
                enemies.push(Object.assign(base, {
                    hp: ENEMY_MAX_HP * 3 + w * 20, maxHp: ENEMY_MAX_HP * 3 + w * 20,
                    speed: capSpeed(ENEMY_BASE_SPEED * 1.0 + w * 0.06, 0.7),
                    type: 'elite_shooter', r: 18, dmg: 22 + w * 1.5, color: '#0369a1', cooldown: 600
                }));
            } else {
                enemies.push(Object.assign(base, {
                    hp: ENEMY_MAX_HP * 2 + w * 15, maxHp: ENEMY_MAX_HP * 2 + w * 15,
                    speed: capSpeed(ENEMY_BASE_SPEED * 2.8 + w * 0.15, 1.2),
                    type: 'elite_runner', r: 14, dmg: 25 + w * 1.5, color: '#c2410c'
                }));
            }
        }
    }

    // Un enemigo original (normal, runner o shooter, según la oleada)
    function spawnLegacyEnemy(ex, ey, w) {
        const probRunner = Math.min(0.4, w * 0.03);
        const probShooter = Math.min(0.3, w * 0.02);
        const rnd = Math.random();
        if (rnd < probShooter && w >= 3) {
            // Shooter: se mantiene a distancia y dispara
            enemies.push({
                id: nextEnemyId++, x: ex, y: ey,
                hp: ENEMY_MAX_HP * 1.0 + w * 5, maxHp: ENEMY_MAX_HP * 1.0 + w * 5,
                speed: capSpeed(ENEMY_BASE_SPEED * 0.8 + w * 0.07, 0.7), angle: 0,
                type: 'shooter', r: ENEMY_RADIUS, dmg: 15 + w, xpDrop: 10 + w, points: 50 + w * 5, color: '#0ea5e9',
                cooldown: Math.random() * 1500 + 800
            });
        } else if (rnd < probShooter + probRunner && w >= 2) {
            // Runner: muy rápido pero frágil
            enemies.push({
                id: nextEnemyId++, x: ex, y: ey,
                hp: ENEMY_MAX_HP * 0.6 + w * 3, maxHp: ENEMY_MAX_HP * 0.6 + w * 3,
                speed: capSpeed(ENEMY_BASE_SPEED * 2.0 + w * 0.12, 1.15), angle: 0,
                type: 'runner', r: ENEMY_RADIUS * 0.75, dmg: 12 + w, xpDrop: 6 + w, points: 30 + w * 3, color: '#f97316'
            });
        } else {
            enemies.push({
                id: nextEnemyId++, x: ex, y: ey,
                hp: ENEMY_MAX_HP + w * 12, maxHp: ENEMY_MAX_HP + w * 12,
                speed: capSpeed(ENEMY_BASE_SPEED + w * 0.2, 0.85), angle: 0,
                type: 'normal', r: ENEMY_RADIUS, dmg: 15 + w, xpDrop: 8 + w, points: 20 + w * 2, color: '#ef4444'
            });
        }
    }

    // ── Infinito: The Rift ────────────────────────────────────────────────────
    const pickOne = list => list[Math.floor(Math.random() * list.length)];

    // Bioma de una oleada: 0, 1, 2 = mundos; 3 = The Rift (mezcla de todo)
    const endlessBiome = stage => Math.min(3, Math.floor((stage - 1) / ENDLESS.biomeLength));

    // Qué jefe sale. 'legacy' = uno de los originales
    function endlessBoss(kindName, stage, biome) {
        if (kindName === 'superboss') return stage === 15 ? 'legacy' : (stage === 30 ? 'the_core' : pickOne(['the_core', 'legacy']));
        if (kindName === 'boss') return biome < 3 ? [WORLDS[0].roster.boss, WORLDS[1].roster.boss][biome] || 'legacy'
            : pickOne(['fracture', 'fracture', 'mainframe', 'sludge_king', 'legacy']);
        return biome < 3 ? WORLDS[biome].roster.miniboss : pickOne(['traffic_light', 'mother_slime', 'twin_core', 'legacy']);
    }

    // Enemigos que pueden salir en una oleada del infinito, con sus pesos
    function endlessPool(stage, biome) {
        const pool = [{ type: 'legacy', weight: ENDLESS.legacyWeight + biome }];
        const local = (stage - 1) % ENDLESS.biomeLength + 1; // fase dentro del bioma
        WORLDS.forEach((wd, i) => {
            for (const en of wd.roster.enemies) {
                if (biome === 3) pool.push({ type: en.type, weight: 1 });                    // The Rift: todo mezclado
                else if (i < biome) pool.push({ type: en.type, weight: en.weight * 0.5 });  // mundos anteriores
                else if (i === biome && en.from <= local) pool.push({ type: en.type, weight: en.weight * (en.from === local ? 2 : 1) });
            }
        });
        // Únicos de The Rift: cada vez más frecuentes desde que aparecen
        for (const u of ENDLESS.uniques) {
            if (stage >= u.from) pool.push({ type: u.type, weight: Math.min(4, 1.5 + (stage - u.from) * 0.15) });
        }
        return pool;
    }

    function spawnEndlessWave(stage) {
        const kind = waveKind(stage);
        const w = stage;
        effWave = w;
        const biome = endlessBiome(stage);
        theme = biome < 3 ? WORLDS[biome] : ENDLESS.rift;
        let budget = 4 + Math.floor(w * 2.5);
        const kindName = kind.superboss ? 'superboss' : kind.boss ? 'boss' : kind.miniboss ? 'miniboss' : null;

        if (kindName) {
            budget = kind.superboss ? Math.max(1, Math.floor(budget * 0.2)) : (kind.boss ? Math.max(2, Math.floor(budget * 0.4)) : budget);
            const id = endlessBoss(kindName, stage, biome);
            if (id === 'legacy') {
                spawnLegacySpecial(kindName, w);
                bossWarning = { text: t('boss.legacy_' + kindName), color: kind.superboss ? '#f43f5e' : (kind.boss ? '#a855f7' : '#eab308'), time: kind.superboss ? 3000 : 2500 };
            } else {
                const top = kindName === 'miniboss'
                    ? { x: camera.x + (Math.random() > 0.5 ? 50 : arcCanvas.width - 50), y: camera.y + arcCanvas.height / 2 }
                    : { x: camera.x + arcCanvas.width / 2, y: camera.y + 60 };
                spawnBoss(id, top.x, top.y);
                bossWarning = { text: t('boss.' + id), color: kind.superboss ? '#f43f5e' : (kind.boss ? '#a855f7' : '#eab308'), time: kind.superboss ? 3000 : 2500 };
            }
        } else if ((stage - 1) % ENDLESS.biomeLength === 0 && stage > 1) {
            // Aviso de cambio de bioma
            bossWarning = { text: t('biome.' + Math.min(biome, 3)), color: theme.border, time: 2500 };
        }

        const pool = endlessPool(stage, biome);
        const eliteChance = stage >= 10 ? Math.min(0.3, 0.05 + (stage - 10) * 0.005) : 0;
        const spawned = {};
        while (budget > 0) {
            const open = pool.filter(o => o.type === 'legacy' || !(NB.ENEMY_TYPES[o.type].maxPerWave <= (spawned[o.type] || 0)));
            const en = NB.Enemies.pickWeighted(open);
            if (en.type === 'legacy') {
                const p = randomEdgePoint(ENEMY_RADIUS + 5);
                spawnLegacyEnemy(p.x, p.y, w);
                budget -= 1;
                continue;
            }
            spawnRosterEnemy(en.type, { elite: Math.random() < eliteChance });
            spawned[en.type] = (spawned[en.type] || 0) + 1;
            budget -= NB.ENEMY_TYPES[en.type].cost;
        }
        // Oleadas de élite: un élite original y otro de los nuevos
        if (kind.elite) {
            spawnLegacySpecial('elite', w);
            spawnRosterEnemy(NB.Enemies.pickWeighted(pool.filter(o => o.type !== 'legacy')).type, { elite: true });
        }
    }

    function updateChaosStatus(){
        const parts=[];
        if(chaos.pact&&chaos.left>0)parts.push(t('chaos.pact',{name:t('chaos.'+chaos.pact),n:chaos.left}));
        if(chaos.event&&!chaos.event.done)parts.push(t('chaos.'+chaos.event.id));
        const el=document.getElementById('chaos-status'),msg=parts.join(' · ');
        if(el.textContent!==msg)el.textContent=msg;
        el.classList.toggle('boss-active',enemies.some(e=>!e.dead&&isBigEnemy(e)));
        el.classList.toggle('hidden',!msg||arcState==='waveclear'||arcState==='dead'||arcState==='victory');
    }
    function offerPact(){
        chaos.offered=wave;chaos.choice=wave;arcState='anomaly';mouseDown=false;keys={};
        const overlay=document.getElementById('arc-chaos-overlay'),options=document.getElementById('chaos-options');
        options.innerHTML='';
        for(const pact of NB.Chaos.PACTS){
            const b=document.createElement('button');b.className='chaos-card';b.style.setProperty('--pact-color',pact.color);
            b.innerHTML=NB.Assets.icon(pact.icon,'chaos-art')+'<strong>'+t('chaos.'+pact.id)+'</strong><span class="chaos-benefit">'+t('chaos.'+pact.id+'.bonus')+'</span><span class="chaos-cost">'+t('chaos.'+pact.id+'.cost')+'</span><span class="chaos-action">'+t('chaos.pick')+'</span>';
            b.onclick=()=>{
                if(arcState!=='anomaly'||!NB.Chaos.choose(chaos,pact.id,player))return;
                runStats.pacts.push(pact.id);
                overlay.classList.add('hidden');NB.Audio.play('pick');
                arcState='playing';spawnWave(wave);lastTime=performance.now();updateHUD();
            };
            options.appendChild(b);
        }
        overlay.classList.remove('hidden');
        updateChaosStatus();
    }
    // ── Disparo ───────────────────────────────────────────────────────────────────
    // Convierte coordenadas de pantalla (ratón) en un ángulo desde el jugador, teniendo en cuenta la cámara
    function aimAngleFromScreen(mx, my) {
        return Math.atan2(my + camera.y - player.y, mx + camera.x - player.x);
    }

    function shoot(mx, my) {
        shootAngle(aimAngleFromScreen(mx, my));
    }

    function shootAngle(angle) {
        if (arcState !== 'playing') return;
        if (player.shootCooldown > 0) return;

        // El arma equipada decide la cadencia y cómo son las balas (js/game/equipment.js)
        const W = NB.Equipment.weaponFire(player.weapon);
        player.shootCooldown = SHOOT_COOLDOWN * player.fireRateMult * W.cooldown;
        NB.Feedback.fired(player.weapon,angle,bulletColor() || W.color);

        // Bala central; las habilidades de patrón (frontal, diagonal, trasero...) añaden más
        // Cada disparo es { a: ángulo, off: desplazamiento lateral en px }
        const shots = [{ a: angle, off: 0 }];
        NB.Skills.run('onShoot', game, player.powerCounts, shots, angle);
        // Escopeta: 2 perdigones abiertos alrededor del disparo frontal. Solo ahí, para que
        // las balas extra de las habilidades no se multipliquen por 3.
        // Escopeta legendaria («Metralla»): 4 perdigones extra en vez de 2
        const L = player.legend;
        if (W.cone && L.shotgun) {
            for (const k of [-1, -0.5, 0.5, 1]) shots.push({ a: angle + W.cone * k, off: 0 });
        } else if (W.cone) {
            shots.push({ a: angle - W.cone, off: 0 }, { a: angle + W.cone, off: 0 });
        }
        // Bumerán legendario («Doble»): el disparo frontal se abre en 2 bumeranes en V
        if (W.boomerang && L.boomerang) {
            shots[0].a -= L.boomerang.spread;
            shots[0].twin = true;
            shots.push({ a: angle + L.boomerang.spread, off: shots[0].off, twin: true });
        }
        // Blaster legendario («Carga»): cada 4.º disparo, la bala frontal es grande, x2 y atraviesa 1 más
        player.shotCount++;
        runStats.shots++;
        const charged = L.blaster && player.shotCount % L.blaster.every === 0;
        const color = bulletColor();
        shots.forEach((s, idx) => {
            const px = Math.cos(s.a + Math.PI / 2) * s.off, py = Math.sin(s.a + Math.PI / 2) * s.off;
            const big = charged && idx === 0;
            bullets.push({
                x: player.x + px, y: player.y + py,
                vx: Math.cos(s.a) * W.speed, vy: Math.sin(s.a) * W.speed,
                pierce: (player.pierce || 0) + (W.pierce || 0) + (big ? 1 : 0), hitList: [],
                dmgMult: W.dmg * (big ? L.blaster.dmg : 1) * (s.twin ? L.boomerang.dmg : 1), ricochet: player.ricochet, color, charged: big,
                falloff: W.falloff || 1,
                // El bumerán no rebota en las paredes: vuelve solo
                wallBounce: W.boomerang ? 0 : player.wallBounce,
                kind: player.weapon, rarity:player.weaponRarity, r: big ? W.r * 1.6 : W.r, speed: W.speed,
                range: W.range || 0, traveled: 0,
                boomerang: !!W.boomerang, returning: false, spin: 0,
            });
        });
    }

    // El bumerán da la vuelta: puede volver a golpear a los enemigos de la ida
    // (salvo al que acaba de golpear, para que no le dé dos veces en el mismo instante)
    function turnBoomerang(b, keepId) {
        Sfx.play('return');
        b.returning = true;
        b.hitList = keepId != null ? [keepId] : [];
    }

    // Color de las balas según el primer elemento que tenga el jugador
    function bulletColor() {
        for (const [id, c] of ELEMENT_COLORS) if (player.powerCounts[id]) return c;
        return null;
    }

    // ── Daño y muerte de los enemigos ────────────────────────────────────────────
    // Único punto donde un enemigo recibe daño (balas, cuchillas, rayos, quemaduras...).
    // opts: { source: 'bullet' | 'blade' | 'chain' | 'dot' | 'super', bullet, crit, silent }
    function damageEnemy(e, dmg, opts = {}) {
        if (e.dead || e.untargetable) return false;
        dmg *= damageTakenMult(e);
        if(chaos.pact==='overload'&&chaos.left>0)dmg*=1.25;
        if (player.bossDmg && (isBigEnemy(e) || (player.legend.onyx && isElite(e)))) dmg *= 1 + player.bossDmg;   // anillo de ónice
        NB.RunStats.addDamageDealt(runStats, dmg, e.hp, opts.crit);
        e.hp -= dmg;
        if (!opts.silent) {
            if (!(e.hitFlash > 50)) NB.Visuals.emit(e.x,e.y,opts.crit?'#fbbf24':'#e5eaff',e.r,'hit');
            e.hitFlash = 120;
        }
        if (!opts.silent && floatTexts.length < 60) {
            floatTexts.push({
                x: e.x + (Math.random() * 16 - 8), y: e.y - e.r, text: Math.round(dmg), life: 600,
                color: opts.crit ? '#f87171' : (opts.source === 'chain' ? '#fde047' : null), big: !!opts.crit
            });
        }
        NB.Skills.run('onHit', game, player.powerCounts, opts.bullet || null, e, dmg, opts);
        if (e.hp <= 0) { killEnemy(e); return true; }
        return false;
    }

    // Marca al enemigo como muerto y da las recompensas. Se quita de la lista al final del frame.
    function killEnemy(e) {
        if (e.dead) return;
        e.dead = true;
        const bounty=NB.Chaos.hunted(chaos,e);
        if(bounty){runBonusCoins+=bounty;runStats.incidents++;floatTexts.push({x:e.x,y:e.y-e.r,text:'+'+bounty+' '+t('hud.coins'),life:1200,color:'#ffe28a',big:true});Sfx.play('pick');}
        countKill(e);
        if (isBigEnemy(e) && !enemies.some(other=>!other.dead && isBigEnemy(other))) Sfx.play('conquered');
        NB.Visuals.emit(e.x,e.y,e.color || '#f9c74f',e.r,'death');
        if (isBigEnemy(e)) shake = Math.max(shake, (e.rank || e.type) === 'miniboss' ? 8 : 16);
        score += (e.points || 10);
        dropXp(e.x, e.y, Math.floor(e.xpDrop * player.xpMult));
        for (let k = 0; k < 12; k++) particles.push(makeParticle(e.x, e.y, '#facc15'));
        NB.Skills.run('onKill', game, player.powerCounts, e);
        // Rubí legendario («Furia»): a veces, +25% de daño durante 3 s
        if (player.legend.ruby && Math.random() < player.legend.ruby.chance) {
            player.furyTimer = player.legend.ruby.time;
            for (let k = 0; k < 10; k++) particles.push(makeParticle(player.x, player.y, '#f43f5e'));
        }
        // Efectos del propio enemigo al morir (dividirse, explotar, revivir a su pareja...)
        const type = NB.ENEMY_TYPES[e.type];
        if (type && type.onDeath) type.onDeath(e, game);
    }

    // Cuenta la muerte en las estadísticas. Un jefe cuenta como derrotado al morir; los que van
    // en pareja (Twin Cores) cuentan una sola vez, cuando caen los dos.
    function countKill(e) {
        if (e.points === 0) return;   // Twin Core revivido: no cuenta como baja ni como jefe
        runStats.kills++;
        if (isElite(e)) runStats.elitesKilled++;
        if (!isBigEnemy(e)) return;
        if (e.pair) {
            const other = e.pair.cores[1 - e.slot];
            if (other && !other.dead) return;
        }
        runStats.bossesKilled++;
    }

    // Élites de los mundos (e.elite) y élites originales del infinito (elite_normal, elite_runner...)
    function isElite(e) {
        return !!e.elite || (typeof e.type === 'string' && e.type.startsWith('elite_'));
    }

    // Multiplicador del daño que recibe un enemigo (aturdido, protegido por un aura...)
    function damageTakenMult(e) {
        const type = NB.ENEMY_TYPES[e.type];
        let m = (type && type.damageTakenMult) ? type.damageTakenMult(e) : 1;
        if (NB.Auras) m *= NB.Auras.damageMult(e, enemies);
        if (e.overcharge > 0 && player.legend.railgun) m *= player.legend.railgun.mult;   // «Sobrecarga»
        return m;
    }

    // Efectos de estado de un enemigo: ralentización, quemadura y veneno
    function updateEnemyStatus(e, dt) {
        if (e.hitFlash > 0) e.hitFlash -= dt;
        if (e.bladeCd > 0) e.bladeCd -= dt;
        if (e.slowTime > 0) e.slowTime -= dt;
        if (e.overcharge > 0) e.overcharge -= dt;
        if (e.stunTime > 0) e.stunTime -= dt;
        let dps = 0;
        if (e.burnTime > 0) { e.burnTime -= dt; dps += e.burnDps; }
        if (e.poisonStacks) dps += e.poisonStacks * e.poisonDps;
        if (dps <= 0) return;
        const dmg = dps * dt / 1000;
        // El número de daño se acumula y se enseña cada medio segundo para no llenar la pantalla
        e.dotAcc = (e.dotAcc || 0) + dmg;
        e.dotTick = (e.dotTick || 0) - dt;
        if (e.dotTick <= 0 && floatTexts.length < 60) {
            floatTexts.push({ x: e.x, y: e.y - e.r, text: Math.max(1, Math.round(e.dotAcc)), life: 500, color: e.burnTime > 0 ? '#fb923c' : '#a3e635' });
            e.dotAcc = 0;
            e.dotTick = 500;
        }
        damageEnemy(e, dmg, { source: 'dot', silent: true });
    }

    // Multiplicador de velocidad por hielo (a los jefes les afecta la mitad)
    function slowFactor(e) {
        if (e.stunTime > 0) return isBigEnemy(e) ? 0.5 : 0;   // aturdido por las espinas legendarias
        if (!(e.slowTime > 0)) return 1;
        return 1 - (isBigEnemy(e) ? e.slowAmt / 2 : e.slowAmt);
    }

    // Posición de cada cuchilla orbital (la usan la lógica y el dibujo)
    function bladePositions() {
        const out = [];
        for (let k = 0; k < player.blades; k++) {
            const a = player.bladeAngle + k * Math.PI * 2 / player.blades;
            const orbit = player.bladeBoost > 0 ? BLADE_ORBIT * 1.45 : BLADE_ORBIT; // «Bulwark» las abre
            out.push({ x: player.x + Math.cos(a) * orbit, y: player.y + Math.sin(a) * orbit, a });
        }
        return out;
    }

    // ── Daño y muerte del jugador ────────────────────────────────────────────────
    // Un único sitio para recibir daño, venga de un choque o de una bala
    function damagePlayer(amount) {
        if (player.invincible > 0 || arcState !== 'playing') return;
        // El escudo de energía absorbe el golpe entero y empieza a recargarse
        if (player.shieldReady) {
            player.shieldReady = false;
            player.shieldTimer = player.shieldMax;
            player.invincible = 600;
            NB.Visuals.emit(player.x,player.y,'#67e8f9',PLAYER_RADIUS+7,'hit');
            Sfx.play('shield');
            for (let k = 0; k < 10; k++) particles.push(makeParticle(player.x, player.y, '#22d3ee'));
            NB.Skills.run('onShieldBreak', game, player.powerCounts);
            return;
        }
        // La carga de Bastion es aparte del escudo regenerable de la habilidad.
        if(player.agentShield){
            player.agentShield=false;player.invincible=600;
            NB.Visuals.emit(player.x,player.y,'#73b9ff',PLAYER_RADIUS+10,'hit');
            Sfx.play('shield');return;
        }
        amount*=NB.Chaos.MODES[chaos.mode].incoming*(chaos.pact==='overload'&&chaos.left>0?1.2:1);
        const previousHp=player.hp;
        // Coraza legendaria («Bastión»): con poca vida, la armadura cuenta el doble (con el mismo tope del 50%)
        const lowHp = player.legend.plate && player.hp < player.maxHp * player.legend.plate.below;
        const taken = amount * (1 - Math.min(0.5, player.armor * (lowHp ? 2 : 1)));
        NB.RunStats.addDamageTaken(runStats, taken, player.hp);
        player.hp -= taken;
        if (player.legend.vest) player.hasteTimer = player.legend.vest.time;   // chaleco legendario («Huida»)
        player.invincible = 800;
        flashAlpha = 0.26;
        NB.Visuals.emit(player.x,player.y,'#fb7185',PLAYER_RADIUS,'hit');
        shake = Math.max(shake, 10);
        Sfx.play('hurt');
        for (let k = 0; k < 8; k++) particles.push(makeParticle(player.x, player.y, '#ef4444'));
        if (player.hp <= 0) {
            player.hp = 0;
            handlePlayerDeath();
        }
    }

    function handlePlayerDeath() {
        if(runStats.committed)return;
        arcState = 'dead';
        document.getElementById('chaos-status').classList.add('hidden');
        NB.Music.hold(true);
        mouseDown = false;
        Sfx.play('death');
        shake = 18;

        // El récord (infinito) se comprueba ANTES de guardarlo; en mundos se guarda la mejor fase
        let isNewRecord = false;
        if (runMode === 'endless') {
            isNewRecord = score > getHighScore();
            if (isNewRecord) setHighScore(score, wave);
        } else if(chaos.mode!=='normal'){
            isNewRecord=wave>(NB.Chaos.entry(meta,world.id,chaos.mode).best||0);
            NB.Chaos.record(meta,world.id,chaos.mode,wave,false);
        } else {
            isNewRecord = wave > (meta.bestStage[world.id] || 0);
            meta.bestStage[world.id] = Math.max(wave, meta.bestStage[world.id] || 0);
        }

        const coinsEarned = Math.floor(score * COINS_PER_SCORE) + runBonusCoins;
        meta.money += coinsEarned;
        meta.hasPlayed = true;
        finishRun('death', coinsEarned);
        saveMeta();

        updateHUD();
        showDeathOverlay(coinsEarned, isNewRecord);
    }

    // Mundo completado: recompensas, cofre y desbloqueo del siguiente
    function handleVictory() {
        if(runStats.committed)return;
        arcState = 'victory';
        document.getElementById('chaos-status').classList.add('hidden');
        NB.Music.hold(true);
        mouseDown = false;
        Sfx.play('victory');
        const worldIdx = WORLDS.indexOf(world);
        const advanced=chaos.mode!=='normal';
        const firstClear = !advanced&&meta.worldsCleared <= worldIdx;
        const firstAdvanced=advanced&&NB.Chaos.record(meta,world.id,chaos.mode,wave,true);
        const clearCoins = advanced?Math.floor(world.repeatCoins*NB.Chaos.MODES[chaos.mode].coins):firstClear ? world.firstClearCoins : world.repeatCoins;
        runBonusCoins+=NB.Chaos.complete(chaos);
        const coinsEarned = Math.floor(score * COINS_PER_SCORE) + clearCoins + runBonusCoins;
        meta.money += coinsEarned;
        meta.hasPlayed = true;
        if(!advanced)meta.bestStage[world.id] = world.stages;
        if (firstClear) meta.worldsCleared = worldIdx + 1;
        // En la primera victoria, cofre del mundo; al repetir, uno de madera
        const chest = grantChestOfType(firstClear ? world.chest : firstAdvanced?(chaos.mode==='hard'?'silver':'golden'):'wooden');
        if (chest) runStats.chestsEarned++;
        runStats.stages++;
        finishRun('victory', coinsEarned);
        NB.MissionUI.renderStats('victory-run-stats', NB.RunStats.toProgression(runStats));
        saveMeta();

        const next = WORLDS[worldIdx + 1];
        NB.applyTexts(victoryOverlay);
        document.getElementById('victory-title').textContent = advanced ? `${world.name} · ${t('chaos.'+chaos.mode)} — ${t('chaos.cleared')}` : t('victory.title', { name: world.name });
        document.getElementById('victory-coins').textContent = `+${coinsEarned.toLocaleString()}`;
        // Icono del cofre (dato fijo del juego) + texto traducido: innerHTML es seguro aquí
        document.getElementById('victory-chest').innerHTML = chest
            ? t('victory.chest', { icon: NB.Assets.icon('chest.' + chest.id, 'reward-line-art'), name: t('chest.' + chest.id) })
            : t('victory.chestFull');
        document.getElementById('victory-unlock').textContent = firstClear
            ? (next ? t('victory.unlock', { name: next.name }) : t('victory.allClear')) + (worldIdx === 0 ? t('victory.endless') : '')
                + t('victory.agent', { name: t('agent.' + NB.Heroes.agents[worldIdx + 1].id + '.name') })
            : '';
        const nextBtn = document.getElementById('btn-victory-next');
        nextBtn.classList.toggle('hidden', !next||advanced);
        nextBtn.onclick = () => { victoryOverlay.classList.add('hidden'); runConfig = { mode: 'world', worldIdx: worldIdx + 1 }; arcadeInit(); lastTime = performance.now(); };
        victoryOverlay.classList.remove('hidden');
    }

    // ── Final de la partida: estadísticas y objeto para submit_run ───────────────
    // Lo que llevaba el jugador: habilidades, sinergias, equipo, skin, superpoder y mascota
    function runBuild() {
        const equipment = {};
        for (const slot of NB.Equipment.SLOTS) {
            const it = NB.Equipment.findItem(meta, meta.equipped[slot]);
            equipment[slot] = it ? { id: it.id, rarity: it.rarity, level: it.level } : null;
        }
        return {
            skills: { ...player.powerCounts },
            synergies: Object.keys(player.synergies),
            equipment,
            agent: player.agent || 'core',
            difficulty: chaos.mode,         // normal | hard | nightmare (Chaos Update)
            skin: meta.currentSkin,
            power: player.power || null,
            pet: null,                      // todavía no hay mascotas
            upgrades: { ...meta.upgrades },
        };
    }

    // Objeto p_run de la partida actual. result: 'victory' | 'death' | 'abandon'.
    // Sin `coinsEarned` se calculan como al morir o abandonar.
    function buildRunPayload(result, coinsEarned) {
        if (!player) return null;
        if (coinsEarned == null) coinsEarned = Math.floor(score * COINS_PER_SCORE) + runBonusCoins;
        return NB.RunStats.buildPayload(runStats, {
            result, mode: runMode, worldId: world ? world.id : null, stage: wave,
            score, coins: coinsEarned, level, build: runBuild(), difficulty: chaos.mode,
        });
    }

    // Se llama una vez al terminar cada partida (muerte, victoria o abandono)
    let lastRunPayload = null;
    function finishRun(result, coinsEarned) {
        if (runStats.committed) return lastRunPayload;
        runStats.committed = true;
        // Misiones diarias y logros (js/game/progression.js). En el infinito, las oleadas superadas cuentan para el logro de The Rift
        NB.Progression.finish(meta, NB.RunStats.toProgression(runStats), result, runMode === 'endless' ? runStats.stages : 0);
        const payload = buildRunPayload(result, coinsEarned);
        lastRunPayload = payload;
        // Con sesión iniciada se envía a Supabase (js/net/runs.js); como invitado no hace nada
        if (NB.Runs) {
            NB.Runs.submit(payload).then(res => {
                const best = res && res.data && res.data.new_endless_best;
                // Solo si sigue a la vista la pantalla de muerte de esta misma partida
                if (best && lastRunPayload === payload && !deathOverlay.classList.contains('hidden')) {
                    const el = document.getElementById('death-global-best');
                    el.textContent = t('death.globalBest');
                    el.classList.remove('hidden');
                }
            }).catch(e => console.warn('submit_run', e));
        }
        return payload;
    }


    // Al superar una oleada hito se gana un cofre (o monedas si no hay hueco)
    function onWaveCleared() {
        if (runMode === 'world') return null; // en mundos el cofre llega al completar el mundo
        if (wave % CHEST_MILESTONE !== 0) return null;
        const chest = grantChest(wave);
        if (chest) {
            runChests.push(chest);
            runStats.chestsEarned++;
            return t('wave.chest', { name: t('chest.' + chest.id) });
        }
        const bonus = 25 * (wave / CHEST_MILESTONE);
        runBonusCoins += bonus;
        return t('wave.chestFull', { n: bonus });
    }

    // ── Actualización ─────────────────────────────────────────────────────────────
    function arcadeUpdate(dt) {
        if (arcState === 'dead' || arcState === 'stopped' || arcState === 'levelup' || arcState === 'anomaly' || arcState === 'paused' || arcState === 'victory') return;
        // Tiempo de partida: jugando y en la espera entre oleadas (no en pausa, cartas ni victoria).
        // La espera cuenta porque el servidor exige un mínimo de segundos por fase.
        if (arcState === 'playing' || arcState === 'waveclear') runStats.durationMs += dt;
        NB.Visuals.tick(dt);
        NB.Feedback.advance(dt);

        if (arcState === 'waveclear') {
            waveDelay -= dt;
            if (waveDelay <= 0) {
                wave++;
                if(NB.Chaos.shouldOffer(chaos,wave)){offerPact();return;}
                arcState = 'playing';
                spawnWave(wave);
            }
            return;
        }

        const factor = dt / (1000 / 60);
        if (hintTimer > 0) hintTimer -= dt;
        if (bossWarning) { bossWarning.time -= dt; if (bossWarning.time <= 0) bossWarning = null; }
        if (shake > 0) shake = Math.max(0, shake - dt * 0.04);
        floatTexts = floatTexts.filter(t => { t.y -= 0.6 * factor; t.life -= dt; return t.life > 0; });

        // Mover XP
        xpGems = xpGems.filter(g => {
            const dx = player.x - g.x, dy = player.y - g.y;
            const d = Math.sqrt(dx * dx + dy * dy) || 1;
            if (d < PLAYER_RADIUS + 8) {
                addXp(g.amount);
                return false;
            }
            if (d < player.magnetRadius) {
                g.x += (dx / d) * 8 * factor;
                g.y += (dy / d) * 8 * factor;
            }
            g.life -= dt;
            return g.life > 0;
        });

        // Movimiento del jugador
        // kx, ky: dirección deseada; moveAmount: cuánto (1 con teclado, 0..1 con joystick)
        let kx = 0, ky = 0, moveAmount = 1;

        if (inputMode === 'touch' && joystick.active) {
            const maxDist = 45;
            const dist = Math.hypot(joystick.x, joystick.y);
            if (dist > 4) { // pequeña zona muerta
                kx = joystick.x / dist;
                ky = joystick.y / dist;
                moveAmount = Math.min(dist, maxDist) / maxDist;
            }
        } else {
            if (keys['ArrowLeft'] || keys['a'] || keys['A']) kx -= 1;
            if (keys['ArrowRight'] || keys['d'] || keys['D']) kx += 1;
            if (keys['ArrowUp'] || keys['w'] || keys['W']) ky -= 1;
            if (keys['ArrowDown'] || keys['s'] || keys['S']) ky += 1;
        }

        if (kx !== 0 || ky !== 0) {
            const klen = Math.hypot(kx, ky);
            player.vx = kx / klen;
            player.vy = ky / klen;
        } else if (player.dashDuration <= 0) {
            player.vx = 0;
            player.vy = 0;
        }

        const isLargeMap = isLargeMapWave(wave);
        const mapW = isLargeMap ? arcCanvas.width * MAP_SCALE : arcCanvas.width;
        const mapH = isLargeMap ? arcCanvas.height * MAP_SCALE : arcCanvas.height;

        let spd = PLAYER_SPEED * player.speedMult * (player.hasteTimer > 0 ? player.legend.vest.speed : 1);
        if (player.dashDuration > 0) {
            spd *= 4;
            moveAmount = 1;
            player.dashDuration -= dt;
        }

        const prevX = player.x, prevY = player.y;
        if (player.vx !== 0 || player.vy !== 0) {
            player.x = Math.max(PLAYER_RADIUS, Math.min(mapW - PLAYER_RADIUS, player.x + player.vx * spd * factor * moveAmount));
            player.y = Math.max(PLAYER_RADIUS, Math.min(mapH - PLAYER_RADIUS, player.y + player.vy * spd * factor * moveAmount));
        }

        NB.Feedback.step(player,player.x-prevX,player.y-prevY,dt);
        if (player.powerCooldown > 0) player.powerCooldown -= dt;

        // Actualizar cámara
        if (isLargeMap) {
            // Seguir al jugador suavemente, pero sin salir del mapa
            const targetCamX = Math.max(0, Math.min(mapW - arcCanvas.width, player.x - arcCanvas.width / 2));
            const targetCamY = Math.max(0, Math.min(mapH - arcCanvas.height, player.y - arcCanvas.height / 2));
            camera.x += (targetCamX - camera.x) * 0.1 * factor;
            camera.y += (targetCamY - camera.y) * 0.1 * factor;
        } else {
            camera.x = 0;
            camera.y = 0;
        }

        if (inputMode === 'mouse') {
            player.angle = aimAngleFromScreen(mouseX, mouseY);
            // Disparo continuo al mantener el ratón pulsado
            if (mouseDown) shoot(mouseX, mouseY);
        } else {
            // Auto-Aim en móviles
            if (enemies.length > 0) {
                let closest = null;
                let minDist = Infinity;
                for (const e of enemies) {
                    if (e.untargetable) continue;
                    let dx = e.x - player.x, dy = e.y - player.y;
                    let dist = dx * dx + dy * dy;
                    if (dist < minDist) { minDist = dist; closest = e; }
                }
                if (closest) {
                    let dx = closest.x - player.x, dy = closest.y - player.y;
                    player.angle = Math.atan2(dy, dx);
                    shootAngle(player.angle);
                }
            }
        }

        // Flash e Invencibilidad
        if (flashAlpha > 0) flashAlpha -= dt * 0.003;
        if (flashAlpha < 0) flashAlpha = 0;
        if (player.invincible > 0) player.invincible -= dt;
        if (player.shootCooldown > 0) player.shootCooldown -= dt;
        // Recarga del escudo de energía
        if (player.shieldMax > 0 && !player.shieldReady) {
            player.shieldTimer -= dt;
            if (player.shieldTimer <= 0) player.shieldReady = true;
        }
        lightnings = lightnings.filter(l => (l.life -= dt) > 0);
        blasts = blasts.filter(bl => (bl.life -= dt) > 0);
        if (player.bladeBoost > 0) player.bladeBoost -= dt;
        if (player.hasteTimer > 0) player.hasteTimer -= dt;
        if (player.furyTimer > 0) player.furyTimer -= dt;
        if (synergyBanner) { synergyBanner.time -= dt; if (synergyBanner.time <= 0) synergyBanner = null; }

        // Mover balas del jugador
        bullets = bullets.filter(b => {
            b.x += b.vx * factor;
            b.y += b.vy * factor;
            if (!b.isSuper) b.traveled += Math.hypot(b.vx, b.vy) * factor;
            // Bumerán: al llegar a su alcance da la vuelta y persigue al jugador hasta volver a él
            if (b.boomerang) {
                b.spin += 0.35 * factor;
                if (!b.returning && b.traveled >= b.range) turnBoomerang(b);
                if (b.returning) {
                    const dx = player.x - b.x, dy = player.y - b.y;
                    const d = Math.hypot(dx, dy) || 1;
                    if (d < PLAYER_RADIUS + b.r) return false;
                    const sp = b.speed * 1.3;
                    b.vx = dx / d * sp; b.vy = dy / d * sp;
                }
                return true;
            }
            // Armas de corto alcance (escopeta): la bala desaparece al llegar a su alcance
            if (b.range && b.traveled >= b.range) return false;
            // «Bouncy Walls»: rebota en los bordes del mapa y puede volver a golpear a los mismos enemigos
            if (b.wallBounce > 0) {
                let bounced = false;
                if (b.x < BULLET_RADIUS || b.x > mapW - BULLET_RADIUS) { b.vx = -b.vx; bounced = true; }
                if (b.y < BULLET_RADIUS || b.y > mapH - BULLET_RADIUS) { b.vy = -b.vy; bounced = true; }
                if (bounced) {
                    b.x = Math.max(BULLET_RADIUS, Math.min(mapW - BULLET_RADIUS, b.x));
                    b.y = Math.max(BULLET_RADIUS, Math.min(mapH - BULLET_RADIUS, b.y));
                    b.wallBounce--;
                    b.hitList = [];
                    if (game.hasSynergy('pinball')) b.dmgMult *= 1.15;
                }
            }
            return b.x > -100 && b.x < mapW + 100 && b.y > -100 && b.y < mapH + 100;
        });

        // Mover balas enemigas
        enemyBullets = enemyBullets.filter(eb => {
            eb.x += eb.vx * factor;
            eb.y += eb.vy * factor;

            // Colisión de bala enemiga con jugador
            if (player.invincible <= 0) {
                const dx = player.x - eb.x, dy = player.y - eb.y;
                if (dx * dx + dy * dy < (PLAYER_RADIUS + eb.r) ** 2) {
                    damagePlayer(eb.dmg);
                    return false; // se destruye la bala
                }
            }
            return eb.x > -100 && eb.x < mapW + 100 && eb.y > -100 && eb.y < mapH + 100;
        });

        if (superBossWarning > 0) superBossWarning -= dt;

        // Comportamiento de Enemigos
        for (const e of enemies) {
            updateEnemyStatus(e, dt);
            if (e.dead) continue;
            const dx = player.x - e.x, dy = player.y - e.y;
            const len = Math.sqrt(dx * dx + dy * dy) || 1;
            let spd = e.speed * factor * slowFactor(e);

            const type = NB.ENEMY_TYPES[e.type];
            if (type) {
                // Enemigos de los mundos: cada uno con su comportamiento (js/game/enemies.js)
                type.update(e, game, dt, factor * slowFactor(e));
            } else if (e.type === 'shooter' || e.type === 'elite_shooter') {
                let isElite = (e.type === 'elite_shooter');
                if (len < 180) {
                    spd = -spd * 0.5;
                } else if (len < 220) {
                    spd = 0;
                }
                e.cooldown -= dt;
                if (e.cooldown <= 0 && len < 400) {
                    e.cooldown = isElite ? (800 + Math.random() * 500) : (1800 + Math.random() * 1000);
                    enemyBullets.push({
                        x: e.x, y: e.y, r: isElite ? 7 : 5, dmg: Math.floor(e.dmg * (isElite ? 0.8 : 0.6)),
                        vx: (dx / len) * (BULLET_SPEED * (isElite ? 0.8 : 0.55)),
                        vy: (dy / len) * (BULLET_SPEED * (isElite ? 0.8 : 0.55))
                    });
                }
                e.x += (dx / len) * spd; e.y += (dy / len) * spd;
            } else if (e.type === 'miniboss') {
                if (e.subType === 'charger') {
                    e.cooldown -= dt;
                    if (e.cooldown <= 0) {
                        if (len < 400) { e.cooldown = 1500; e.dash = 400; e.dashVx = (dx / len); e.dashVy = (dy / len); }
                        else { e.cooldown = 800; }
                    }
                    if (e.dash > 0) { e.dash -= dt; e.x += e.dashVx * (spd * 4.5); e.y += e.dashVy * (spd * 4.5); }
                    else { e.x += (dx / len) * (spd * 1.5); e.y += (dy / len) * (spd * 1.5); }
                } else { // twin_shooter
                    e.cooldown -= dt;
                    if (e.cooldown <= 0 && len < 600) {
                        e.cooldown = 900;
                        for (let k = -2; k <= 2; k += 1) { // 5 bullets instead of 2
                            let a = Math.atan2(dy, dx) + k * 0.25;
                            enemyBullets.push({ x: e.x, y: e.y, r: 7, dmg: Math.floor(e.dmg * 0.8), vx: Math.cos(a) * BULLET_SPEED * 1.2, vy: Math.sin(a) * BULLET_SPEED * 1.2 });
                        }
                    }
                    if (len < 150) spd = -spd * 0.5; else if (len < 250) spd = 0;
                    e.x += (dx / len) * spd; e.y += (dy / len) * spd;
                }
            } else if (e.type === 'boss') {
                if (e.subType === 'summoner') {
                    e.cooldown -= dt;
                    if (e.cooldown <= 0) {
                        e.cooldown = 1800;
                        for (let k = 0; k < 4; k++) {
                            enemies.push({ id: nextEnemyId++, x: e.x + (Math.random() * 40 - 20), y: e.y + (Math.random() * 40 - 20), hp: ENEMY_MAX_HP + effWave * 3, maxHp: ENEMY_MAX_HP + effWave * 3, speed: capSpeed(ENEMY_BASE_SPEED + effWave * 0.15, 1.0), angle: 0, type: 'runner', r: ENEMY_RADIUS - 3, dmg: 12 + effWave * 0.5, xpDrop: 2, points: 5, color: '#ec4899' });
                        }
                    }
                    e.x += (dx / len) * spd; e.y += (dy / len) * spd;
                } else { // spread_shooter
                    e.cooldown -= dt;
                    if (e.cooldown <= 0) {
                        e.cooldown = 1000; // faster fire rate
                        for (let k = 0; k < 18; k++) { // 18 bullets instead of 12
                            let a = e.angle + (Math.PI / 9) * k;
                            enemyBullets.push({ x: e.x, y: e.y, r: 8, dmg: Math.floor(e.dmg * 0.7), vx: Math.cos(a) * BULLET_SPEED * 0.9, vy: Math.sin(a) * BULLET_SPEED * 0.9 });
                        }
                    }
                    e.x += (dx / len) * spd * 0.5; e.y += (dy / len) * spd * 0.5;
                }
            } else if (e.type === 'superboss') {
                if (e.subType === 'bullet_hell') {
                    e.cooldown -= dt;
                    e.phaseTimer += dt * 0.0035;
                    if (e.cooldown <= 0) {
                        e.cooldown = 250; // fires constantly fast
                        let a = e.phaseTimer;
                        for (let k = 0; k < 6; k++) {
                            let ta = a + (Math.PI / 3) * k;
                            enemyBullets.push({ x: e.x, y: e.y, r: 8, dmg: Math.floor(e.dmg * 0.5), vx: Math.cos(ta) * BULLET_SPEED * 0.6, vy: Math.sin(ta) * BULLET_SPEED * 0.6 });
                        }
                    }
                    e.x += (dx / len) * spd * 0.4; e.y += (dy / len) * spd * 0.4;
                } else { // berserker
                    e.cooldown -= dt;
                    if (e.cooldown <= 0) {
                        if (len < 500) { e.cooldown = 1500; e.dash = 600; e.dashVx = (dx / len); e.dashVy = (dy / len); }
                        else { e.cooldown = 1000; }
                    }
                    if (e.dash > 0) {
                        e.dash -= dt; e.x += e.dashVx * (spd * 3.5); e.y += e.dashVy * (spd * 3.5);
                        if (Math.random() < 0.3) enemyBullets.push({ x: e.x, y: e.y, r: 4, dmg: Math.floor(e.dmg * 0.3), vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 4 });
                    }
                    else { e.x += (dx / len) * spd * 1.5; e.y += (dy / len) * spd * 1.5; }
                }
            } else {
                e.x += (dx / len) * spd;
                e.y += (dy / len) * spd;
            }

            // Limitar enemigos al mapa
            e.x = Math.max(e.r, Math.min(mapW - e.r, e.x));
            e.y = Math.max(e.r, Math.min(mapH - e.r, e.y));

            if (!type) e.angle = Math.atan2(dy, dx);
        }

        // Auras (curación de los Mender), avisos de ataques y zonas de daño (láseres, charcos...)
        NB.Auras.update(dt, game);
        NB.Telegraphs.update(dt);
        NB.Hazards.update(dt, game, PLAYER_RADIUS);
        if(arcState==='playing') NB.Chaos.update(chaos,dt,player,currentMapSize(),damagePlayer,n=>{runBonusCoins+=n;runStats.incidents++;Sfx.play('pick');NB.Visuals.emit(player.x,player.y,'#a6f36a',PLAYER_RADIUS,'hit');floatTexts.push({x:player.x,y:player.y-28,text:'+'+n+' '+t('hud.coins'),life:1200,color:'#ffe28a',big:true});});
        updateChaosStatus();

        // Cuchillas orbitales: cada enemigo solo recibe un golpe de cuchilla cada BLADE_HIT_CD ms
        if (player.blades > 0) {
            player.bladeAngle += dt * (player.bladeBoost > 0 ? 0.010 : 0.005);
            for (const bl of bladePositions()) {
                for (const e of enemies) {
                    if (e.dead || e.untargetable || e.bladeCd > 0) continue;
                    const dx = bl.x - e.x, dy = bl.y - e.y;
                    if (dx * dx + dy * dy < (BLADE_RADIUS + e.r) ** 2) {
                        e.bladeCd = BLADE_HIT_CD;
                        Sfx.play('hit');
                        for (let k = 0; k < 3; k++) particles.push(makeParticle(e.x, e.y, '#22d3ee'));
                        damageEnemy(e, playerDamage() * 0.5, { source: 'blade' });
                    }
                }
            }
        }

        // Colisión balas-enemigos
        for (let i = bullets.length - 1; i >= 0; i--) {
            const b = bullets[i];
            for (const e of enemies) {
                if (e.dead || e.untargetable || b.hitList.includes(e.id)) continue;
                const dx = b.x - e.x, dy = b.y - e.y;
                const br = b.r || BULLET_RADIUS;
                if (dx * dx + dy * dy < (br + e.r) ** 2) {
                    b.hitList.push(e.id);
                    const etype = NB.ENEMY_TYPES[e.type];
                    if (!b.isSuper && etype && etype.blocksBullet && etype.blocksBullet(e, b)) {
                        NB.Feedback.impact(b,false,true);
                        // La bala choca contra el escudo: chispa y se destruye sin hacer daño
                        for (let k = 0; k < 5; k++) particles.push(makeParticle(b.x, b.y, '#a5f3fc'));
                        bullets.splice(i, 1);
                        break;
                    }
                    let dmg, crit = false;
                    if (b.isSuper) {
                        dmg = b.damage;
                    } else {
                        dmg = playerDamage() * b.dmgMult;
                        if (Math.random() < player.critChance) { dmg *= player.critMult; crit = true; }
                    }
                    NB.Feedback.impact(b,crit);
                    for (let k = 0; k < 4; k++) particles.push(makeParticle(e.x, e.y, e.color));
                    // Retroceso: los enemigos pequeños se empujan, los jefes casi nada
                    const kb = isBigEnemy(e) ? 0.5 : 6;
                    const bl = Math.hypot(b.vx, b.vy) || 1;
                    e.x += (b.vx / bl) * kb; e.y += (b.vy / bl) * kb;

                    damageEnemy(e, dmg, { source: b.isSuper ? 'super' : 'bullet', bullet: b, crit });
                    if (etype && etype.onBulletHit) etype.onBulletHit(e, b, game);
                    if (b.kind === 'railgun' && player.legend.railgun) e.overcharge = player.legend.railgun.time;

                    if (b.isSuper) continue; // la Super Ball tiene perforación infinita
                    if (b.redirected) {      // «Ricochet» la ha mandado a otro enemigo
                        b.redirected = false;
                        break;
                    }
                    if (crit && game.hasSynergy('sniper')) continue; // «Sniper»: el crítico no gasta perforación
                    // Bumerán: a la vuelta lo atraviesa todo; a la ida, sin perforación, da la vuelta
                    if (b.boomerang) {
                        if (b.returning) continue;
                        if (b.pierce <= 0) { turnBoomerang(b, e.id); break; }
                        b.pierce--;
                        continue;
                    }
                    if (b.pierce <= 0) {
                        bullets.splice(i, 1);
                        break;
                    }
                    b.pierce--;
                    b.dmgMult *= b.falloff;   // cañón de riel: cada enemigo atravesado le quita la mitad del daño
                }
            }
        }
        // Quitar los enemigos que han muerto este frame (por balas, cuchillas, rayos o quemaduras)
        enemies = enemies.filter(e => !e.dead);

        // Colisión enemigos-jugador
        if (player.invincible <= 0) {
            for (let j = enemies.length - 1; j >= 0; j--) {
                const e = enemies[j];
                if (e.untargetable) continue;
                const dx = player.x - e.x, dy = player.y - e.y;
                if (dx * dx + dy * dy < (PLAYER_RADIUS + e.r - 4) ** 2) {
                    damagePlayer(e.dmg);
                    // Cota de espinas: devuelve parte de tu daño a quien te toca
                    if (player.thorns > 0) damageEnemy(e, playerDamage() * player.thorns, { source: 'thorns' });
                    // Espinas legendarias («Repulsión»): lo empujan y lo dejan quieto un momento
                    if (player.legend.thorns && !e.dead) {
                        const d = Math.hypot(dx, dy) || 1, R = player.legend.thorns;
                        const push = isBigEnemy(e) ? R.push / 4 : R.push;
                        e.x -= dx / d * push; e.y -= dy / d * push;
                        e.stunTime = R.stun;
                    }
                    break;
                }
            }
        }

        // Actualizar partículas (límite visual, no afecta a colisiones).
        if (particles.length > 300) particles.splice(0, particles.length - 300);
        particles = particles.filter(p => {
            p.x += p.vx * factor; p.y += p.vy * factor;
            p.life -= p.decay * factor;
            return p.life > 0;
        });

        if (enemies.length === 0 && arcState === 'playing' && runMode === 'world' && wave >= world.stages) {
            handleVictory();
        } else if (enemies.length === 0 && arcState === 'playing') {
            runStats.stages++;
            const pactReward=NB.Chaos.complete(chaos);runBonusCoins+=pactReward;
            arcState = 'waveclear';
            updateChaosStatus();
            waveDelay = 2500; // ms
            waveClearMsg = [onWaveCleared(),pactReward?'+'+pactReward+' '+t('hud.coins'):null].filter(Boolean).join(' · ')||null;
        }

        updateHUD();
    }

    function updateHUD() {
        const pct = Math.max(0, player.hp / player.maxHp * 100);
        elPlayerBar.style.width = pct + '%';
        elPlayerBar.style.background = pct <= 25 ? '#f87171' : pct <= 55 ? '#fbbf24' : '#6ee77b';
        elPlayerHp.textContent = Math.ceil(Math.max(0, player.hp)) + '/' + player.maxHp;
        elWave.textContent = runMode === 'world' ? `${wave}/${world.stages}` : wave;
        elScore.textContent = score.toLocaleString();
        elLevel.textContent = level;
        elXpBar.style.width = Math.min(100, (xp / maxXp) * 100) + '%';
    }

    // ── Render ────────────────────────────────────────────────────────────────────
    // ── Suelo ────────────────────────────────────────────────────────────────────
    const FLOOR_TILE = 420;          // tamaño en pantalla de cada baldosa del mosaico (px)
    // Capa oscura encima del suelo para que los enemigos neón se lean bien (floorDarken en WORLDS)
    const floorPatterns = new Map(); // un patrón por imagen, creado una sola vez
    function drawFloor(ctx, img, mapW, mapH, darken) {
        let pattern = floorPatterns.get(img);
        if (!pattern) {
            pattern = ctx.createPattern(img, 'repeat');
            pattern.setTransform(new DOMMatrix().scale(FLOOR_TILE / img.width));
            floorPatterns.set(img, pattern);
        }
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, mapW, mapH);
        ctx.fillStyle = `rgba(0, 0, 0, ${darken})`;
        ctx.fillRect(0, 0, mapW, mapH);
    }

    // ── Dibujo de entidades (una función por tipo, para cambiarlas por sprites más adelante) ──
    function drawBullet(ctx, b) {
        if (b.isSuper) {
            ctx.shadowColor = '#6366f1'; ctx.shadowBlur = 18;
            ctx.fillStyle = '#818cf8';
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.r || 40, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            return;
        }
        // Cada arma tiene su color; las balas con elemento toman el del elemento (fuego, hielo...)
        const color = b.color || NB.Equipment.weaponFire(b.kind).color;
        const r = b.r || BULLET_RADIUS;
        ctx.save();
        const tier={rare:'#6ee7ff',epic:'#d5a5ff',legendary:'#ffe28a'}[b.rarity];
        if(tier){
            const len=Math.hypot(b.vx,b.vy)||1, ux=b.vx/len,uy=b.vy/len;
            ctx.globalAlpha=.6;ctx.strokeStyle=tier;ctx.lineWidth=2;
            ctx.beginPath();ctx.moveTo(b.x-ux*r*4,b.y-uy*r*4);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.globalAlpha=1;
            if(b.rarity==='legendary')NB.Visuals.ring(ctx,b.x,b.y,r+2,tier,1.4,.78);
        }
        ctx.shadowColor = color; ctx.shadowBlur = 10;
        ctx.fillStyle = ctx.strokeStyle = color;
        if (b.kind === 'railgun') {
            // Rayo: una estela alargada en la dirección del disparo con un núcleo blanco
            const len = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / len, uy = b.vy / len;
            ctx.lineCap = 'round';
            ctx.lineWidth = r * 1.2;
            ctx.beginPath(); ctx.moveTo(b.x - ux * 34, b.y - uy * 34); ctx.lineTo(b.x, b.y); ctx.stroke();
            ctx.shadowBlur = 0; ctx.strokeStyle = '#fff'; ctx.lineWidth = r * 0.45;
            ctx.beginPath(); ctx.moveTo(b.x - ux * 26, b.y - uy * 26); ctx.lineTo(b.x, b.y); ctx.stroke();
        } else if (b.kind === 'boomerang') {
            // Bumerán: una «V» que gira
            ctx.translate(b.x, b.y); ctx.rotate(b.spin);
            ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = r * 0.55;
            ctx.beginPath(); ctx.moveTo(-r, -r * 0.8); ctx.lineTo(0, r * 0.4); ctx.lineTo(r, -r * 0.8); ctx.stroke();
        } else {
            ctx.shadowBlur = 0;
            NB.Visuals.projectile(ctx,b.x,b.y,b.vx,b.vy,r,color);
        }
        ctx.restore();
    }

    function drawEnemy(ctx, e) {
        const type = NB.ENEMY_TYPES[e.type];
        if (NB.Visuals.enemy(ctx, e, type)) {
            // El sprite mantiene el radio original y las señales de ataque.
        } else if (type) {
            // Fallback: dibujo original si el sprite no ha cargado.
            type.draw(ctx, e);
            ctx.shadowBlur = 0;
        } else {
            // Enemigos originales (modo infinito): círculo con ojo
            ctx.shadowColor = e.color; ctx.shadowBlur = 12;
            ctx.fillStyle = e.color;
            ctx.beginPath();
            ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#fff';
            const eyeX = e.x + Math.cos(e.angle) * e.r * 0.5;
            const eyeY = e.y + Math.sin(e.angle) * e.r * 0.5;
            ctx.beginPath(); ctx.arc(eyeX, eyeY, e.r * 0.3, 0, Math.PI * 2); ctx.fill();
        }
        // Versión élite: borde dorado
        if (isElite(e)) {
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.5;
            ctx.shadowColor = '#facc15'; ctx.shadowBlur = 10;
            ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 5, 0, Math.PI * 2); ctx.stroke();
            ctx.shadowBlur = 0;
        }
        // Estados: anillo naranja (quemado), azul (ralentizado) y verde (envenenado)
        const rings = [];
        if (e.burnTime > 0) rings.push('#fb923c');
        if (e.slowTime > 0) rings.push('#67e8f9');
        if (e.poisonStacks) rings.push('#a3e635');
        if (e.overcharge > 0) rings.push('#f8fafc');   // «Sobrecarga» del cañón de riel
        ctx.lineWidth = 2;
        rings.forEach((c, k) => {
            ctx.strokeStyle = c;
            ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 3 + k * 3, 0, Math.PI * 2); ctx.stroke();
        });
        // Barra de vida del enemigo
        const bw = e.r * 2;
        const bh = 4;
        const bx = e.x - e.r;
        const by = e.y - e.r * ((type && type.bar) || 1) - 8 - rings.length * 3;
        ctx.fillStyle = '#374151';
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(bx, by, bw * (Math.max(0, e.hp) / e.maxHp), bh);
    }

    // Rayo en zigzag entre dos enemigos que se apaga en unos 160 ms
    function drawLightning(ctx, l) {
        ctx.globalAlpha = Math.min(1, l.life / 100);
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
        ctx.shadowColor = '#facc15'; ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(l.x1, l.y1);
        const steps = 5;
        for (let k = 1; k < steps; k++) {
            const f = k / steps;
            ctx.lineTo(l.x1 + (l.x2 - l.x1) * f + (Math.random() - 0.5) * 14, l.y1 + (l.y2 - l.y1) * f + (Math.random() - 0.5) * 14);
        }
        ctx.lineTo(l.x2, l.y2);
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
    }

    // Onda de la explosión de «Thermal Shock»: un anillo que crece y se apaga
    function drawBlast(ctx, bl) {
        const f = 1 - bl.life / 250;
        ctx.globalAlpha = 1 - f;
        ctx.strokeStyle = '#fdba74'; ctx.lineWidth = 4;
        ctx.shadowColor = '#f97316'; ctx.shadowBlur = 16;
        ctx.beginPath(); ctx.arc(bl.x, bl.y, bl.r * (0.4 + 0.6 * f), 0, Math.PI * 2); ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
    }

    function drawOrbitBlade(ctx, x, y, a) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a * 3);
        ctx.shadowColor = '#22d3ee'; ctx.shadowBlur = 14;
        ctx.fillStyle = '#a5f3fc';
        ctx.beginPath();
        ctx.moveTo(BLADE_RADIUS + 3, 0);
        ctx.lineTo(0, BLADE_RADIUS * 0.45);
        ctx.lineTo(-BLADE_RADIUS - 3, 0);
        ctx.lineTo(0, -BLADE_RADIUS * 0.45);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    // Anillo del escudo de energía cuando está cargado
    function drawPlayerShield(ctx, x, y) {
        ctx.strokeStyle = 'rgba(34,211,238,0.75)'; ctx.lineWidth = 2.5;
        ctx.shadowColor = '#22d3ee'; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(x, y, PLAYER_RADIUS + 7, 0, Math.PI * 2); ctx.stroke();
        ctx.shadowBlur = 0;
    }

    function arcadeRender() {
        const W = arcCanvas.width, H = arcCanvas.height;
        const isLargeMap = isLargeMapWave(wave);
        const mapW = isLargeMap ? W * 3 : W;
        const mapH = isLargeMap ? H * 3 : H;
        arcCtx.clearRect(0, 0, W, H);

        // Fondo
        arcCtx.fillStyle = theme.bg;
        arcCtx.fillRect(0, 0, W, H);

        // Temblor de cámara: un desplazamiento aleatorio pequeño que se va apagando
        const motion = !NB.Visuals.reduced();
        const shakeX = shake > 0 ? (Math.random() - 0.5) * shake * (motion ? 1 : 0) : 0;
        const shakeY = shake > 0 ? (Math.random() - 0.5) * shake * (motion ? 1 : 0) : 0;
        arcCtx.save();
        arcCtx.translate(-camera.x + shakeX, -camera.y + shakeY);

        // Suelo: la imagen del mundo en mosaico; si no ha cargado, la rejilla de siempre
        const floorImg = theme.floor && NB.Assets.get(theme.floor);
        if (floorImg) {
            drawFloor(arcCtx, floorImg, mapW, mapH, theme.floorDarken || 0.3);
        } else {
            arcCtx.strokeStyle = theme.grid; arcCtx.lineWidth = .5;
            const G = 40;
            for (let x = 0; x <= mapW; x += G) {
                arcCtx.beginPath(); arcCtx.moveTo(x, 0); arcCtx.lineTo(x, mapH); arcCtx.stroke();
            }
            for (let y = 0; y <= mapH; y += G) {
                arcCtx.beginPath(); arcCtx.moveTo(0, y); arcCtx.lineTo(mapW, y); arcCtx.stroke();
            }
        }

        // Borde del mapa
        arcCtx.strokeStyle = theme.border; arcCtx.lineWidth = 4;
        arcCtx.strokeRect(0, 0, mapW, mapH);

        // El indicador queda detrás de enemigos, proyectiles y avisos, incluso en móvil.
        if (arcState !== 'waveclear') {
            arcCtx.save();
            arcCtx.translate(camera.x-shakeX,camera.y-shakeY);
            NB.Feedback.boss(arcCtx,W,H,enemies,player.x-camera.x,player.y-camera.y);
            arcCtx.restore();
        }
        // XP Gems
        for (const g of xpGems) {
            if (NB.Visuals.sprite(arcCtx,'hud.xp',g.x,g.y,16)) continue;
            arcCtx.shadowColor = '#3b82f6'; arcCtx.shadowBlur = 8;
            arcCtx.fillStyle = '#60a5fa';
            arcCtx.beginPath(); arcCtx.arc(g.x, g.y, 4.5, 0, Math.PI * 2); arcCtx.fill();
        }
        arcCtx.shadowBlur = 0;

        // Partículas
        for (const p of particles) {
            arcCtx.globalAlpha = p.life;
            arcCtx.fillStyle = p.color;
            arcCtx.beginPath();
            arcCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            arcCtx.fill();
        }
        arcCtx.globalAlpha = 1;

        NB.Feedback.trail(arcCtx,player,PLAYER_RADIUS);
        // Balas
        for (const b of bullets) drawBullet(arcCtx, b);
        arcCtx.shadowBlur = 0;

        // Zonas de daño, avisos de ataques y auras (debajo de los enemigos)
        NB.Chaos.draw(arcCtx,chaos);
        NB.Hazards.draw(arcCtx);
        NB.Telegraphs.draw(arcCtx);
        NB.Auras.draw(arcCtx, enemies);

        // Enemigos
        for (const e of enemies) {drawEnemy(arcCtx,e);if(e.chaosHunter&&!e.dead){NB.Visuals.ring(arcCtx,e.x,e.y,e.r+6,'#ffe28a',2,.95);NB.Visuals.sprite(arcCtx,'hud.coin',e.x,e.y-e.r-12,16);}}
        arcCtx.shadowBlur = 0;
        NB.Visuals.drawEffects(arcCtx);
        NB.Feedback.contacts(arcCtx);

        // Rayos de «Chain Lightning» y explosiones de «Thermal Shock»
        for (const l of lightnings) drawLightning(arcCtx, l);
        for (const bl of blasts) drawBlast(arcCtx, bl);

        // Balas enemigas
        for (const eb of enemyBullets) {
            NB.Visuals.projectile(arcCtx, eb.x, eb.y, eb.vx, eb.vy, eb.r, '#fb7185', true);
        }
        arcCtx.shadowBlur = 0;

        // Jugador
        NB.Feedback.hero(arcCtx,player,PLAYER_RADIUS,drawHero);
        if(player.agentShield)NB.Visuals.ring(arcCtx,player.x,player.y,PLAYER_RADIUS+4,'#73b9ff',1.8,.85);
        if(player.weaponRarity!=='common'){
            const a=player.angle+Math.PI/2;
            NB.Visuals.sprite(arcCtx,NB.WeaponArt.key(player.weapon,player.weaponRarity),player.x+Math.cos(a)*PLAYER_RADIUS*.79,player.y+Math.sin(a)*PLAYER_RADIUS*.79,PLAYER_RADIUS*1.22,player.angle+.32);
        }
        if (player.shieldReady) drawPlayerShield(arcCtx, player.x, player.y);
        for (const bl of bladePositions()) drawOrbitBlade(arcCtx, bl.x, bl.y, bl.a);

        // Números de daño
        arcCtx.textAlign = 'center';
        arcCtx.font = 'bold 14px Inter,sans-serif';
        for (const t of floatTexts) {
            arcCtx.globalAlpha = Math.min(1, t.life / 300);
            arcCtx.fillStyle = t.color || '#fde68a';
            arcCtx.font = t.big ? 'bold 20px sans-serif' : 'bold 15px sans-serif';
            arcCtx.strokeStyle = '#090e19'; arcCtx.lineWidth = 3; arcCtx.lineJoin = 'round';
            arcCtx.strokeText(t.text, t.x, t.y);
            arcCtx.fillText(t.text, t.x, t.y);
        }
        arcCtx.globalAlpha = 1;

        arcCtx.restore();

        // Joystick táctil visible
        if (inputMode === 'touch' && joystick.active) {
            arcCtx.strokeStyle = 'rgba(255,255,255,0.25)'; arcCtx.lineWidth = 3;
            arcCtx.beginPath(); arcCtx.arc(joystick.originX, joystick.originY, 45, 0, Math.PI * 2); arcCtx.stroke();
            const d = Math.hypot(joystick.x, joystick.y) || 1;
            const m = Math.min(d, 45);
            arcCtx.fillStyle = 'rgba(255,255,255,0.35)';
            arcCtx.beginPath();
            arcCtx.arc(joystick.originX + joystick.x / d * m, joystick.originY + joystick.y / d * m, 20, 0, Math.PI * 2);
            arcCtx.fill();
        }

        const big = Math.min(42, W / 12);


        // Avisos del bioma y cambios de fase.
        if (bossWarning && arcState !== 'waveclear') {
            const pulse = 0.6 + 0.4 * Math.sin(Date.now() / 120);
            arcCtx.globalAlpha = Math.min(1, bossWarning.time / 500) * pulse;
            arcCtx.textAlign = 'center';
            arcCtx.shadowColor = bossWarning.color; arcCtx.shadowBlur = 25;
            arcCtx.fillStyle = bossWarning.color;
            arcCtx.font = `bold ${big}px Inter,sans-serif`;
            arcCtx.fillText(bossWarning.text, W / 2, H * 0.22, W - 26);
            arcCtx.shadowBlur = 0;
            arcCtx.globalAlpha = 1;
        }

        // Aviso de sinergia activada
        if (synergyBanner && arcState === 'playing') {
            arcCtx.globalAlpha = Math.min(1, synergyBanner.time / 400);
            arcCtx.textAlign = 'center';
            arcCtx.shadowColor = '#22d3ee'; arcCtx.shadowBlur = 20;
            arcCtx.fillStyle = '#67e8f9';
            arcCtx.font = `bold ${Math.min(30, W / 16)}px Inter,sans-serif`;
            arcCtx.fillText(synergyBanner.text, W / 2, H * 0.32);
            arcCtx.shadowBlur = 0;
            arcCtx.globalAlpha = 1;
        }

        // Pista de controles en la primera partida
        if (hintTimer > 0 && arcState === 'playing') {
            arcCtx.globalAlpha = Math.min(1, hintTimer / 800);
            arcCtx.textAlign = 'center';
            arcCtx.fillStyle = '#e2e8f0';
            arcCtx.font = `600 ${Math.min(20, W / 22)}px Inter,sans-serif`;
            const lines = inputMode === 'touch'
                ? ['Drag anywhere to move', 'You shoot automatically']
                : ['WASD / Arrows to move', 'Hold left click to shoot', 'Esc to pause'];
            lines.forEach((l, i) => arcCtx.fillText(l, W / 2, H * 0.68 + i * 28));
            arcCtx.globalAlpha = 1;
        }

        // Flash rojo al recibir daño (fuera del transform de cámara para cubrir toda la pantalla)
        if (flashAlpha > 0) {
            const red = arcCtx.createRadialGradient(W/2,H/2,Math.min(W,H)*.24,W/2,H/2,Math.hypot(W,H)*.53);
            red.addColorStop(0,'rgba(239,68,68,0)');red.addColorStop(1,`rgba(239,68,68,${flashAlpha})`);
            arcCtx.fillStyle = red;
            arcCtx.fillRect(0, 0, W, H);
        }

        // ── Pantallas de estado ────────────────────────────────────────────────
        if (arcState === 'waveclear') {
            arcCtx.fillStyle = 'rgba(0,0,0,.45)';
            arcCtx.fillRect(0, 0, W, H);
            arcCtx.shadowColor = '#22c55e'; arcCtx.shadowBlur = 30;
            arcCtx.fillStyle = '#22c55e';
            arcCtx.font = `bold ${big}px Inter,sans-serif`; arcCtx.textAlign = 'center';
            arcCtx.fillText(runMode === 'world' ? `Stage ${wave} cleared!` : `Wave ${wave} cleared!`, W / 2, H / 2 - 20);
            arcCtx.shadowBlur = 0;
            arcCtx.fillStyle = '#94a3b8';
            arcCtx.font = `${Math.min(20, W / 22)}px Inter,sans-serif`;
            const nextLabel = runMode === 'world' && wave + 1 === world.stages ? 'Final stage: the boss is coming…'
                : `${runMode === 'world' ? 'Stage' : 'Wave'} ${wave + 1} will begin shortly…`;
            arcCtx.fillText(nextLabel, W / 2, H / 2 + 24);
            if (waveClearMsg) {
                arcCtx.fillStyle = '#facc15';
                arcCtx.font = `bold ${Math.min(24, W / 18)}px Inter,sans-serif`;
                arcCtx.fillText(waveClearMsg, W / 2, H / 2 + 64);
            }
        }
    }

    // ── Récord local del infinito (el global está en js/ui/leaderboard.js) ────────
    function getHighScore() {
        try { return parseInt(localStorage.getItem('survivalArcHighScore') || '0', 10) || 0; } catch (e) { return 0; }
    }
    function setHighScore(newScore, newWave) {
        try {
            localStorage.setItem('survivalArcHighScore', String(newScore));
            localStorage.setItem('survivalArcHighWave', String(newWave));
        } catch (e) { /* almacenamiento bloqueado */ }
    }

    // ── Loop principal ────────────────────────────────────────────────────────────
    function arcadeLoop(ts) {
        const dt = ts - lastTime;
        lastTime = ts;
        arcadeUpdate(Math.min(dt, 100));
        arcadeRender();
        arcRAF = requestAnimationFrame(arcadeLoop);
    }

    function arcadeStart() {
        if (arcRAF) return;
        arcadeInit();
        lastTime = performance.now();
        arcRAF = requestAnimationFrame(arcadeLoop);
    }

    function arcadeStop() {
        if (arcRAF) { cancelAnimationFrame(arcRAF); arcRAF = null; }
    }
    window.arcadeStop = arcadeStop;
    window.arcadeStart = arcadeStart;
    window.Sfx = Sfx; // Exportar Sfx globalmente para la tienda


    // ── Controles de teclado ──────────────────────────────────────────────────────
    window.addEventListener('keydown', e => { keys[e.key] = true; });
    window.addEventListener('keyup', e => { keys[e.key] = false; });

    // ── Ratón ─────────────────────────────────────────────────────────────────────
    let mouseDown = false;

    function setInputMode(mode) {
        if (inputMode === mode) return;
        inputMode = mode;
        updatePowerButton();
    }

    arcCanvas.addEventListener('mousemove', e => {
        const r = arcCanvas.getBoundingClientRect();
        mouseX = e.clientX - r.left;
        mouseY = e.clientY - r.top;
        setInputMode('mouse');
    });
    arcCanvas.addEventListener('mousedown', e => {
        if (e.button !== 0) return;
        setInputMode('mouse');
        mouseDown = true;
        const r = arcCanvas.getBoundingClientRect();
        mouseX = e.clientX - r.left;
        mouseY = e.clientY - r.top;
        shoot(mouseX, mouseY);
    });
    window.addEventListener('mouseup', () => { mouseDown = false; });
    window.addEventListener('blur', () => { mouseDown = false; keys = {}; });

    // ── Eventos Táctiles (Joystick móvil) ──────────────────────────────────────────
    function touchPos(t) {
        const r = arcCanvas.getBoundingClientRect();
        return { x: t.clientX - r.left, y: t.clientY - r.top };
    }

    arcCanvas.addEventListener('touchstart', e => {
        setInputMode('touch');
        mouseDown = false;
        if (e.cancelable) e.preventDefault(); // evita también los clics de ratón simulados
        for (const t of e.changedTouches) {
            if (joystick.active) break;
            const p = touchPos(t);
            joystick.active = true;
            joystick.id = t.identifier;
            joystick.originX = p.x; joystick.originY = p.y;
            joystick.x = 0; joystick.y = 0;
        }
    }, { passive: false });

    arcCanvas.addEventListener('touchmove', e => {
        if (!joystick.active) return;
        if (e.cancelable) e.preventDefault();
        for (const t of e.changedTouches) {
            if (t.identifier !== joystick.id) continue;
            const p = touchPos(t);
            joystick.x = p.x - joystick.originX;
            joystick.y = p.y - joystick.originY;
        }
    }, { passive: false });

    const endTouch = (e) => {
        if (!joystick.active) return;
        for (const t of e.changedTouches) {
            if (t.identifier === joystick.id) {
                joystick.active = false;
                joystick.id = null;
                joystick.x = 0; joystick.y = 0;
            }
        }
    };
    arcCanvas.addEventListener('touchend', endTouch);
    arcCanvas.addEventListener('touchcancel', endTouch);

    // ── Botón táctil del superpoder ───────────────────────────────────────────────
    const powerBtn = document.getElementById('btn-arc-power');
    function updatePowerButton() {
        if (!powerBtn) return;
        const power = SUPERPOWERS_DATA.find(p => p.id === meta.currentPower);
        powerBtn.classList.toggle('hidden', !(inputMode === 'touch' && power));
        if (power) powerBtn.innerHTML = NB.Assets.icon('power.' + power.id, 'power-touch-art');
    }
    if (powerBtn) {
        powerBtn.addEventListener('touchstart', e => {
            e.preventDefault();
            e.stopPropagation();
            activatePower();
        }, { passive: false });
        powerBtn.addEventListener('click', activatePower);
    }

    // ── Resize ────────────────────────────────────────────────────────────────────
    window.addEventListener('resize', () => {
        if (!arcRAF) return;
        resizeArcCanvas();
        if (!player) return;
        // Limitar al tamaño del mapa actual (que en el mapa grande es mayor que la pantalla)
        const scale = isLargeMapWave(wave) ? MAP_SCALE : 1;
        player.x = Math.min(player.x, arcCanvas.width * scale - PLAYER_RADIUS);
        player.y = Math.min(player.y, arcCanvas.height * scale - PLAYER_RADIUS);
    });

    // ── Clasificación: global y récord local (js/ui/leaderboard.js) ──────────────
    function renderLeaderboard() {
        NB.LeaderboardUI.render();
    }

    // ── Lógica de Pausa y Muerte ────────────────────────────────────────────────
    const pauseOverlay = document.getElementById('arc-pause-overlay');
    const deathOverlay = document.getElementById('arc-death-overlay');
    const victoryOverlay = document.getElementById('arc-victory-overlay');
    const pausePowerList = document.getElementById('pause-power-list');

    function togglePause() {
        if (arcState === 'playing') {
            arcState = 'paused';
            NB.Music.hold(true);
            keys = {};
            mouseDown = false;
            pauseOverlay.classList.remove('hidden');
            renderPausePowers();
        } else if (arcState === 'paused') {
            arcState = 'playing';
            NB.Music.hold(false);
            pauseOverlay.classList.add('hidden');
            lastTime = performance.now(); // reset para evitar saltos
        }
    }

    function renderPausePowers() {
        if (!player) return;
        document.getElementById('pause-powers-title').textContent = t('pause.powers');
        pausePowerList.innerHTML = '';
        const owned = Object.entries(player.powerCounts);
        if (owned.length === 0) {
            const empty = document.createElement('p');
            empty.style.color = 'var(--muted)';
            empty.textContent = t('pause.none');
            pausePowerList.appendChild(empty);
            return;
        }
        // Una fila por habilidad con su nivel: "Front Arrow +1 ×2"
        for (const [id, n] of owned) {
            const s = NB.Skills.byId(id);
            const item = document.createElement('div');
            item.className = `pause-power-item rarity-${s.rarity}`;
            item.innerHTML = `${NB.Assets.icon('skill.' + id, 'pause-art')}<span>${t('skill.' + id + '.name')}${n > 1 ? ` ×${n}` : ''}</span>`;
            pausePowerList.appendChild(item);
        }
        for (const id of Object.keys(player.synergies)) {
            const syn = NB.Skills.synergyById(id);
            const item = document.createElement('div');
            item.className = 'pause-power-item synergy';
            item.title = t('synergy.' + id + '.desc');
            item.innerHTML = `${NB.Assets.icon('synergy.' + id, 'pause-art')}<span>${t('synergy.' + id + '.name')}</span>`;
            pausePowerList.appendChild(item);
        }
    }

    function showDeathOverlay(coinsEarned, isNewRecord) {
        NB.applyTexts(deathOverlay);
        const reached = runMode === 'world' ? t('death.stage', { n: wave, total: world.stages }) : t('death.wave', { n: wave });
        document.getElementById('death-stats').textContent = t('death.stats', { reached, score: score.toLocaleString() });
        document.getElementById('death-coins').textContent = `+${coinsEarned.toLocaleString()}`;
        const hs = document.getElementById('death-new-hs');
        hs.textContent = runMode === 'world' ? t('death.newBestStage') : t('death.newRecord');
        hs.classList.toggle('hidden', !isNewRecord);
        document.getElementById('death-global-best').classList.add('hidden');
        const chestsEl = document.getElementById('death-chests');
        // Iconos de cofre (datos fijos del juego) + texto traducido: innerHTML es seguro aquí
        chestsEl.innerHTML = runMode === 'world'
            ? t('death.worldChestHint', { n: world.stages })
            : runChests.length
                ? t('death.chestsEarned', { icons: runChests.map(c => NB.Assets.icon('chest.' + c.id, 'reward-line-art')).join(' ') })
                : t('death.chestHint', { n: CHEST_MILESTONE });
        NB.MissionUI.renderStats('death-run-stats', NB.RunStats.toProgression(runStats));
        deathOverlay.classList.remove('hidden');
    }

    // Botones
    safeBindClick('btn-arc-pause', togglePause);
    document.getElementById('btn-arc-resume').addEventListener('click', togglePause);
    // Abandonar: te quedas con las monedas ganadas hasta ahora, pero no cuenta como récord
    function abandonRun() {
        if (arcRAF && (arcState === 'playing' || arcState === 'paused' || arcState === 'levelup' || arcState === 'anomaly' || arcState === 'waveclear')) {
            const coinsEarned = Math.floor(score * COINS_PER_SCORE) + runBonusCoins;
            meta.money += coinsEarned;
            meta.hasPlayed = true;
            finishRun('abandon', coinsEarned);
            saveMeta();
        }
        arcState = 'dead';
        arcadeStop();
        pauseOverlay.classList.add('hidden');
        elLvlOverlay.classList.add('hidden');
        document.getElementById('arc-chaos-overlay').classList.add('hidden');
        document.getElementById('chaos-status').classList.add('hidden');
    }
    window.abandonRun = abandonRun;

    document.getElementById('btn-arc-pause-menu').addEventListener('click', () => {
        abandonRun();
        showScreen('shop', 'left');
    });

    document.getElementById('btn-arc-death-restart').addEventListener('click', () => {
        deathOverlay.classList.add('hidden');
        arcadeInit();
        lastTime = performance.now();
    });
    document.getElementById('btn-arc-death-menu').addEventListener('click', () => {
        deathOverlay.classList.add('hidden');
        showScreen('shop', 'left');
    });
    document.getElementById('btn-victory-shop').addEventListener('click', () => {
        victoryOverlay.classList.add('hidden');
        showScreen('shop', 'left');
    });

    window.renderLeaderboard = renderLeaderboard;
    window.updatePowerButton = updatePowerButton;
    // Para probar desde la consola: buildRunPayload('death') devuelve el p_run de la partida actual
    window.buildRunPayload = buildRunPayload;
    // ¿Hay una partida en curso? (el guardado en la nube no abre diálogos en mitad de una)
    window.isRunActive = () => !!arcRAF && ['playing', 'paused', 'levelup', 'waveclear'].includes(arcState);

})(); // fin IIFE mini-juego

// ── Cuentas, envío de partidas y guardado en la nube (js/net/*.js) ──────────────
// Si Supabase no está disponible o AUTH_ENABLED es false, no hace nada y se juega como invitado.
NB.applyTexts(screens.menu);
NB.LeaderboardUI.init();
if (NB.Auth) {
    if (NB.CloudSave) NB.CloudSave.init();
    if (NB.AuthUI) NB.AuthUI.init();
    // Novedades (js/ui/updates.js): el botón «Sign in» abre nuestro login cuando ya se sabe si hay
    // sesión, y el popup de la versión nueva se enseña una vez por cuenta (solo el id, nunca datos de acceso)
    if (NB.Updates && NB.Auth.enabled) {
        NB.Auth.onChange((user) => {
            NB.Updates.bindLogin(() => NB.AuthUI.open('login'));
            NB.Updates.setSession(user ? user.id : null);
        });
    }
    NB.Auth.init().then(() => { if (NB.Runs) NB.Runs.flush(); });
    NB.Auth.onChange((user) => { if (user && NB.Runs) NB.Runs.flush(); });
}
