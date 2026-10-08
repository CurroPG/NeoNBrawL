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
};

function showScreen(name, direction = 'right') {
    const inClass = direction === 'right' ? 'slide-right' : 'slide-left';
    Object.entries(screens).forEach(([k, s]) => {
        if (!s) return;
        if (k === name) {
            s.classList.remove('hidden', inClass);
        } else {
            s.classList.add('hidden');
        }
    });
    // Cada pantalla se redibuja al mostrarse, así nunca aparece vacía
    if (name === 'shop') updateShopUI();
    if (name === 'worlds') renderWorlds();
    if (name === 'info') arcadeStart();
    else arcadeStop();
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

// ── Animación de Jugar (Tienda) ───────────────────────────────────────────────
safeBindClick('btn-goto-shop', () => {
    const overlay = document.getElementById('transition-overlay');
    if (overlay) {
        overlay.classList.remove('hidden');
        void overlay.offsetWidth;
        overlay.classList.add('animating');
    }

    if (window.Sfx) {
        setTimeout(() => window.Sfx.play('shoot'), 400);
        setTimeout(() => window.Sfx.play('hit'), 500);
    }

    setTimeout(() => {
        // La primera vez se entra directamente a jugar; después, a la tienda
        if (!meta.hasPlayed) {
            startRun({ mode: 'world', worldIdx: 0 });
        } else {
            showScreen('shop');
        }
    }, 600); // Wipe central

    setTimeout(() => {
        if (overlay) {
            overlay.classList.remove('animating');
            overlay.classList.add('hidden');
        }
    }, 1200); // Fin de la animación
});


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
    // Solo se ve si estamos en el menú o en la tienda
    const isMenuHidden = document.getElementById('menu').classList.contains('hidden');
    const isShopHidden = document.getElementById('shop').classList.contains('hidden');

    if (!menuSimCanvas || (isMenuHidden && isShopHidden)) {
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
// Los cofres se ganan al superar oleadas hito (cada 5) y se abren al momento en la tienda
const CHEST_TYPES = [
    { id: 'wooden', name: 'Wooden Chest', icon: '📦', minMoney: 10, maxMoney: 30, skinProb: 0.05, powerProb: 0.03, upgradeProb: 0.15, color: '#8b4513' },
    { id: 'silver', name: 'Silver Chest', icon: '🥈', minMoney: 30, maxMoney: 80, skinProb: 0.10, powerProb: 0.06, upgradeProb: 0.3, color: '#c0c0c0' },
    { id: 'golden', name: 'Golden Chest', icon: '🥇', minMoney: 100, maxMoney: 250, skinProb: 0.18, powerProb: 0.12, upgradeProb: 0.5, color: '#ffd700' },
    { id: 'epic', name: 'Epic Chest', icon: '💎', minMoney: 300, maxMoney: 800, skinProb: 0.30, powerProb: 0.20, upgradeProb: 0.8, color: '#a855f7' },
    { id: 'legendary', name: 'Legendary Chest', icon: '⭐', minMoney: 1000, maxMoney: 2500, skinProb: 0.60, powerProb: 0.40, upgradeProb: 1.0, color: '#ef4444' }
];
// ── Mundos ─────────────────────────────────────────────────────────────────
// Cada mundo tiene un número fijo de fases y termina con un jefe.
// waveOffset hace que la dificultad continúe donde la dejó el mundo anterior.
const WORLDS = [
    {
        id: 1, name: 'Neon City', icon: '🌃', stages: 10, waveOffset: 0,
        desc: 'Where it all started. Learn to dodge and kite.',
        bg: '#080c14', grid: '#111827', border: '#6366f1',
        finalBoss: 'boss', chest: 'silver', firstClearCoins: 300, repeatCoins: 60,
    },
    {
        id: 2, name: 'Toxic Sewers', icon: '☣️', stages: 12, waveOffset: 6,
        desc: 'More shooters, tighter corners. Keep moving.',
        bg: '#04100a', grid: '#0b2316', border: '#22c55e',
        finalBoss: 'boss', chest: 'golden', firstClearCoins: 600, repeatCoins: 120,
    },
    {
        id: 3, name: 'Crimson Core', icon: '🔥', stages: 15, waveOffset: 12,
        desc: 'The heart of the swarm. A superboss waits at the end.',
        bg: '#12050a', grid: '#2a0c14', border: '#f43f5e',
        finalBoss: 'superboss', chest: 'epic', firstClearCoins: 1200, repeatCoins: 250,
    },
];

const CHEST_MILESTONE = 5;        // cada cuántas oleadas superadas se gana un cofre
const COINS_PER_SCORE = 0.1;      // monedas que se ganan por cada punto al terminar la partida

const SKINS = [
    { id: 'default', name: 'Standard', color: '#22c55e', style: 'normal', weight: 100 },
    { id: 'blue', name: 'Deep Blue', color: '#3b82f6', style: 'normal', weight: 50 },
    { id: 'red', name: 'Fire Red', color: '#ef4444', style: 'normal', weight: 50 },
    { id: 'circuit', name: 'Circuit', color: '#06b6d4', style: 'circuit', weight: 2 },
    { id: 'gold', name: 'Golden', color: '#fbbf24', style: 'normal', weight: 20 }
];

const SUPERPOWERS_DATA = [
    { id: 'dash', name: 'Dash', icon: '⚡', desc: 'Quick boost (Space)' },
    { id: 'superball', name: 'Super Ball', icon: '🔮', desc: 'Giant piercing ball (Space)' }
];

const META_UPGRADES = [
    { id: 'hp', icon: '❤️', name: 'Vitality', desc: '+20 Max HP', levels: 6, basePrice: 100, mult: 1.8 },
    { id: 'dmg', icon: '💥', name: 'Strength', desc: '+5 Base Damage', levels: 6, basePrice: 150, mult: 2.0 },
    { id: 'spd', icon: '⚡', name: 'Speed', desc: '+8% Base Spd', levels: 6, basePrice: 200, mult: 2.2 },
    { id: 'mag', icon: '🧲', name: 'Attraction', desc: '+30 Magnet Range', levels: 6, basePrice: 120, mult: 1.7 },
];

let meta = {
    money: 0,
    upgrades: { hp: 0, dmg: 0, spd: 0, mag: 0 },
    chests: [null, null, null],
    unlockedSkins: ['default'],
    currentSkin: 'default',
    unlockedPowers: [],
    currentPower: null,
    initialBuffs: { hp: 0, dmg: 0, spd: 0, mag: 0 },
    hasPlayed: false,
    worldsCleared: 0,   // cuántos mundos se han superado (desbloquea el siguiente)
    bestStage: {}       // mejor fase alcanzada en cada mundo { [id]: fase }
};

function loadMeta() {
    let saved = null;
    try { saved = localStorage.getItem('survival_meta'); } catch (e) { /* almacenamiento bloqueado */ }
    if (!saved) return;
    try {
        const parsed = JSON.parse(saved);
        meta = {
            ...meta, ...parsed,
            upgrades: { ...meta.upgrades, ...(parsed.upgrades || {}) },
            initialBuffs: { ...meta.initialBuffs, ...(parsed.initialBuffs || {}) },
            bestStage: { ...(parsed.bestStage || {}) },
        };
        // Migraciones de partidas guardadas antiguas
        delete meta.openingChest;
        meta.unlockedSkins = meta.unlockedSkins.map(id => id === 'spiderman' ? 'circuit' : id);
        if (meta.currentSkin === 'spiderman') meta.currentSkin = 'circuit';
        meta.chests = (meta.chests || [null, null, null]).map(c => c ? { type: c.type } : null);
    } catch (e) { console.error('Error loading save data', e); }
}
function saveMeta() {
    try { localStorage.setItem('survival_meta', JSON.stringify(meta)); } catch (e) { /* almacenamiento bloqueado */ }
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
    const elMoney = document.getElementById('shop-money');
    elMoney.textContent = meta.money;

    renderUpgrades();
    renderChests();
    renderSkins();
    renderPowers();

    // Actualizar stats visuales
    document.getElementById('stat-hp').textContent = 100 + (meta.upgrades.hp * 20) + meta.initialBuffs.hp;
    document.getElementById('stat-dmg').textContent = 10 + (meta.upgrades.dmg * 5) + meta.initialBuffs.dmg;
    document.getElementById('stat-spd').textContent = (1.0 + (meta.upgrades.spd * 0.08) + meta.initialBuffs.spd).toFixed(2) + 'x';
    document.getElementById('stat-mag').textContent = 120 + (meta.upgrades.mag * 30) + meta.initialBuffs.mag;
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
                        <div class="up-icon">${up.icon}</div>
                        <div class="up-title">
                            <h3>${up.name}</h3>
                            <p>${up.desc}</p>
                        </div>
                    </div>
                    <div class="up-level">
                        ${Array.from({ length: up.levels }).map((_, i) => `<div class="lvl-dot ${i < lvl ? 'active' : ''}"></div>`).join('')}
                    </div>
                    <div class="up-buy">
                        <span class="price">${isMax ? 'MAX' : `💰 ${price}`}</span>
                        <button class="btn-buy" ${isMax || meta.money < price ? 'disabled' : ''}>
                            ${isMax ? 'MAXED' : 'UPGRADE'}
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
    meta.chests.forEach((chest, idx) => {
        const slot = document.createElement('div');
        slot.className = 'chest-slot' + (!chest ? ' empty' : '');

        if (!chest) {
            slot.textContent = `Clear wave ${CHEST_MILESTONE}, ${CHEST_MILESTONE * 2}… to earn chests`;
        } else {
            const type = CHEST_TYPES.find(t => t.id === chest.type) || CHEST_TYPES[0];
            slot.innerHTML = `
                        <div class="chest-icon" style="color: ${type.color}">${type.icon}</div>
                        <div class="chest-info">
                            <div class="chest-name">${type.name}</div>
                            <div class="chest-timer">Ready!</div>
                        </div>
                        <button class="btn-chest">OPEN</button>
                    `;
            slot.querySelector('.btn-chest').onclick = (e) => {
                e.stopPropagation();
                openChest(idx, slot);
            };
        }
        container.appendChild(slot);
    });
}

function renderSkins() {
    const container = document.getElementById('skins-container');
    container.innerHTML = '';
    SKINS.forEach(skin => {
        const isUnlocked = meta.unlockedSkins.includes(skin.id);
        const isSelected = meta.currentSkin === skin.id;
        const card = document.createElement('div');
        card.className = `skin-card ${isSelected ? 'selected' : ''}`;
        card.innerHTML = `
                    <div class="skin-preview">
                        <div class="skin-dot" style="background: ${skin.color}"></div>
                    </div>
                    <div class="up-title">
                        <h3>${skin.name}</h3>
                        <p>${isUnlocked ? (isSelected ? 'Selected' : 'Unlocked') : 'Locked'}</p>
                    </div>
                    ${isSelected ? '<div class="check-badge">✓</div>' : ''}
                `;
        if (isUnlocked) {
            card.onclick = () => {
                meta.currentSkin = skin.id;
                saveMeta();
                updateShopUI();
            };
        }
        container.appendChild(card);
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
                        <div class="up-icon">${power.icon}</div>
                        <div class="up-title">
                            <h3>${power.name}</h3>
                            <p>${power.desc}</p>
                        </div>
                    </div>
                    <p style="font-size: 0.75rem; color: var(--muted)">${isUnlocked ? (isSelected ? 'Selected' : 'Unlocked') : 'Locked'}</p>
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

let openingChest = false;
async function openChest(idx, slotElement) {
    if (openingChest) return; // Evitar aperturas simultáneas
    openingChest = true;

    const chest = meta.chests[idx];
    const type = CHEST_TYPES.find(t => t.id === chest.type);

    // Animación en la shop
    if (slotElement) {
        slotElement.classList.add('chest-opening');
    }

    // Esperar a la animación (1.5s)
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Generar recompensas
    const money = Math.floor(Math.random() * (type.maxMoney - type.minMoney + 1)) + type.minMoney;
    meta.money += money;

    let rewards = [
        { text: `${money} Coins`, icon: '💰' }
    ];

    // Probabilidades
    if (Math.random() < type.skinProb) {
        const availableSkinsToken = SKINS.filter(s => !meta.unlockedSkins.includes(s.id));
        if (availableSkinsToken.length > 0) {
            const totalW = availableSkinsToken.reduce((a, b) => a + b.weight, 0);
            let rnd = Math.random() * totalW;
            let chosenSkin = availableSkinsToken[0];
            for (const s of availableSkinsToken) {
                if (rnd < s.weight) { chosenSkin = s; break; }
                rnd -= s.weight;
            }
            meta.unlockedSkins.push(chosenSkin.id);
            rewards.push({ text: `Skin: ${chosenSkin.name}`, icon: '🎨' });
        }
    }

    if (Math.random() < type.powerProb) {
        const availablePowers = SUPERPOWERS_DATA.filter(p => !meta.unlockedPowers.includes(p.id));
        if (availablePowers.length > 0) {
            const power = availablePowers[Math.floor(Math.random() * availablePowers.length)];
            meta.unlockedPowers.push(power.id);
            rewards.push({ text: `Power: ${power.name}`, icon: power.icon });
        }
    }

    if (Math.random() < type.upgradeProb) {
        const stats = ['hp', 'dmg', 'spd', 'mag'];
        const stat = stats[Math.floor(Math.random() * stats.length)];
        const amt = stat === 'spd' ? 0.05 : (stat === 'dmg' ? 2 : 10);
        meta.initialBuffs[stat] += amt;
        const label = { hp: 'Max HP', dmg: 'Damage', spd: 'Speed', mag: 'Magnet' }[stat];
        rewards.push({ text: `+${amt} ${label} (permanent)`, icon: '✨' });
    }

    // Mostrar overlay
    showRewardOverlay(rewards, type.icon);

    openingChest = false;
    meta.chests[idx] = null;
    saveMeta();
    updateShopUI();

    if (window.Sfx) window.Sfx.play('levelup');
}

function showRewardOverlay(rewards, chestIcon) {
    const overlay = document.getElementById('reward-overlay');
    const list = document.getElementById('reward-list');
    const icon = document.getElementById('reward-chest-icon');

    icon.textContent = chestIcon;
    list.innerHTML = '';

    rewards.forEach(r => {
        const item = document.createElement('div');
        item.className = 'reward-item';
        item.innerHTML = `<span>${r.icon}</span> ${r.text}`;
        list.appendChild(item);
    });

    overlay.classList.remove('hidden');
}

document.getElementById('btn-reward-close').addEventListener('click', () => {
    document.getElementById('reward-overlay').classList.add('hidden');
});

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
function renderWorlds() {
    const container = document.getElementById('worlds-container');
    container.innerHTML = '';

    WORLDS.forEach((w, idx) => {
        const unlocked = idx <= meta.worldsCleared;
        const cleared = idx < meta.worldsCleared;
        const best = meta.bestStage[w.id] || 0;
        const card = document.createElement('button');
        card.className = 'world-card' + (unlocked ? '' : ' locked') + (cleared ? ' cleared' : '');
        card.style.setProperty('--world-accent', w.border);
        card.style.setProperty('--world-bg', w.bg);
        card.disabled = !unlocked;
        const status = !unlocked ? `🔒 Clear ${WORLDS[idx - 1].name} to unlock`
            : cleared ? `✓ Cleared · ${w.repeatCoins} 💰 per clear`
            : best ? `Best: stage ${best}/${w.stages}` : `First clear: ${w.firstClearCoins} 💰 + chest`;
        card.innerHTML = `
            <span class="world-icon">${w.icon}</span>
            <span class="world-num">World ${w.id}</span>
            <h3>${w.name}</h3>
            <p>${w.desc}</p>
            <div class="world-meta">${w.stages} stages · final ${w.finalBoss === 'superboss' ? 'superboss' : 'boss'}</div>
            <div class="world-status">${status}</div>`;
        if (unlocked) card.onclick = () => startRun({ mode: 'world', worldIdx: idx });
        container.appendChild(card);
    });

    // Modo infinito: se desbloquea al superar el primer mundo
    const endlessUnlocked = meta.worldsCleared >= 1;
    const card = document.createElement('button');
    card.className = 'world-card endless' + (endlessUnlocked ? '' : ' locked');
    card.disabled = !endlessUnlocked;
    let best = 0;
    try { best = parseInt(localStorage.getItem('survivalArcHighScore') || '0', 10) || 0; } catch (e) { /* nada */ }
    card.innerHTML = `
        <span class="world-icon">♾️</span>
        <span class="world-num">Extra mode</span>
        <h3>Endless</h3>
        <p>Infinite waves. The map grows after wave 15. Chests every 5 waves.</p>
        <div class="world-status">${endlessUnlocked ? `Record: ${best.toLocaleString()}` : `🔒 Clear ${WORLDS[0].name} to unlock`}</div>`;
    if (endlessUnlocked) card.onclick = () => startRun({ mode: 'endless' });
    container.appendChild(card);
}

// ── Dibujo del personaje (compartido por la tienda y la partida) ──────────────
function drawHero(ctx, x, y, r, skin, angle, glow = 18) {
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
    preAngle += 0.02;
    const float = Math.sin(preAngle * 2) * 5;
    const skin = SKINS.find(s => s.id === meta.currentSkin) || SKINS[0];
    drawHero(pCtx, 125, 125 + float, 30, skin, Math.sin(preAngle) * 0.4, 20);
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
    const PLAYER_MAX_HP = 100;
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

    // Cartas de subida de nivel. Son porcentuales y tienen un máximo de veces (max),
    // para que ninguna partida se rompa por acumular la misma carta.
    const POWERUPS = [
        { id: 'dmg', icon: '💥', title: 'Heavy Ammo', desc: '+20% damage', max: 5, apply: () => player.dmgMult += 0.2 },
        { id: 'spd', icon: '⚡', title: 'Agility', desc: '+10% movement speed', max: 3, apply: () => player.speedMult += 0.10 },
        { id: 'fire', icon: '🔥', title: 'Rapid Fire', desc: 'Shoot 15% faster', max: 4, apply: () => player.fireRateMult *= 0.85 },
        {
            id: 'hp', icon: '❤️', title: 'Vitality', desc: '+20% max HP and heal a bit', max: 4, apply: () => {
                const add = Math.round(player.maxHp * 0.2);
                player.maxHp += add;
                player.hp = Math.min(player.maxHp, player.hp + add + Math.round(player.maxHp * 0.15));
            }
        },
        { id: 'multi', icon: '🔫', title: 'Multishot', desc: '+1 bullet, but -15% damage', max: 3, apply: () => { player.multiShot += 1; player.dmgMult -= 0.15; } },
        { id: 'pierce', icon: '👻', title: 'Piercing', desc: 'Bullets go through +1 enemy', max: 2, apply: () => player.pierce += 1 },
        { id: 'vamp', icon: '🧛', title: 'Vampirism', desc: 'Heal 1% of max HP per kill', max: 3, apply: () => player.vampirism += 0.01 },
        { id: 'magnet', icon: '🧲', title: 'Magnetism', desc: 'Pick up XP from further away', max: 2, apply: () => player.magnetRadius += 70 },
        { id: 'armor', icon: '🛡️', title: 'Stone Skin', desc: 'Take 8% less damage', max: 3, apply: () => player.armor += 0.08 },
        { id: 'exp', icon: '🧠', title: 'Wisdom', desc: '+20% experience', max: 2, apply: () => player.xpMult += 0.2 },
        { id: 'heal', icon: '🩹', title: 'Patch Up', desc: 'Heal 35% of max HP', max: 99, apply: () => player.hp = Math.min(player.maxHp, player.hp + player.maxHp * 0.35) },
    ];

    // ── Web Audio API (Sfx) ───────────────────────────────────────────────────────
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const Sfx = {
        play: function (type) {
            if (audioCtx.state === 'suspended') audioCtx.resume();
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            const now = audioCtx.currentTime;

            switch (type) {
                case 'shoot':
                    osc.type = 'square';
                    osc.frequency.setValueAtTime(300, now);
                    osc.frequency.exponentialRampToValueAtTime(10, now + 0.1);
                    gain.gain.setValueAtTime(0.05, now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
                    osc.start(now); osc.stop(now + 0.1);
                    break;
                case 'hit':
                    osc.type = 'sawtooth';
                    osc.frequency.setValueAtTime(150, now);
                    osc.frequency.linearRampToValueAtTime(50, now + 0.05);
                    gain.gain.setValueAtTime(0.08, now);
                    gain.gain.linearRampToValueAtTime(0.001, now + 0.05);
                    osc.start(now); osc.stop(now + 0.05);
                    break;
                case 'hurt':
                    osc.type = 'square';
                    osc.frequency.setValueAtTime(100, now);
                    osc.frequency.linearRampToValueAtTime(30, now + 0.3);
                    gain.gain.setValueAtTime(0.15, now);
                    gain.gain.linearRampToValueAtTime(0.001, now + 0.3);
                    osc.start(now); osc.stop(now + 0.3);
                    break;
                case 'gem':
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(800, now);
                    osc.frequency.linearRampToValueAtTime(1200, now + 0.08);
                    gain.gain.setValueAtTime(0.05, now);
                    gain.gain.linearRampToValueAtTime(0.001, now + 0.08);
                    osc.start(now); osc.stop(now + 0.08);
                    break;
                case 'levelup':
                    osc.type = 'square';
                    osc.frequency.setValueAtTime(400, now);
                    osc.frequency.setValueAtTime(600, now + 0.1);
                    osc.frequency.setValueAtTime(800, now + 0.2);
                    gain.gain.setValueAtTime(0.1, now);
                    gain.gain.linearRampToValueAtTime(0.001, now + 0.5);
                    osc.start(now); osc.stop(now + 0.5);
                    break;
                case 'death':
                    osc.type = 'sawtooth';
                    osc.frequency.setValueAtTime(100, now);
                    osc.frequency.exponentialRampToValueAtTime(10, now + 1.5);
                    gain.gain.setValueAtTime(0.2, now);
                    gain.gain.linearRampToValueAtTime(0.001, now + 1.5);
                    osc.start(now); osc.stop(now + 1.5);
                    break;
            }
        }
    };

    let arcState; // 'playing' | 'dead' | 'waveclear' | 'stopped' | 'levelup'
    let player, bullets, enemyBullets, enemies, xpGems, particles, wave, score;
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
    let runMode = 'world';      // 'world' (fases fijas) o 'endless'
    let world = WORLDS[0];      // mundo actual (en modo world)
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
    const elLevel = document.getElementById('arc-level');
    const elXpBar = document.getElementById('arc-xp-bar');
    const elWave = document.getElementById('arc-wave');
    const elScore = document.getElementById('arc-score');
    const elLvlOverlay = document.getElementById('arc-levelup-overlay');
    const elLvlDisplay = document.getElementById('arc-lvl-display');
    const elPwrUpCont = document.getElementById('powerup-container');

    // ── Drop XP & LevelUp ──────────────────────────────────────────────────────────
    function dropXp(x, y, amount) {
        xpGems.push({ x, y, amount, life: 12000 });
    }
    function addXp(amount) {
        xp += amount;
        Sfx.play('gem');
        while (xp >= maxXp) {
            xp -= maxXp;
            level++;
            maxXp = xpForLevel(level); // unas 9-10 subidas en un mundo de 10 fases
            pendingLevelUps++;
        }
        if (pendingLevelUps > 0 && arcState === 'playing') triggerLevelUp();
    }

    // XP necesaria para pasar del nivel L al L+1
    function xpForLevel(L) {
        return Math.floor(70 * Math.pow(1.3, L - 1));
    }

    // Barajado Fisher-Yates (el sort aleatorio está sesgado)
    function shuffle(arr) {
        const a = [...arr];
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    function triggerLevelUp() {
        Sfx.play('levelup');
        arcState = 'levelup';
        mouseDown = false;
        elLvlDisplay.textContent = level - pendingLevelUps + 1;
        elLvlOverlay.classList.remove('hidden');
        elPwrUpCont.innerHTML = '';

        // Solo cartas que no han llegado a su máximo; «Patch Up» solo si no quedan otras
        let pool = POWERUPS.filter(p => p.id !== 'heal' && (player.powerCounts[p.id] || 0) < p.max);
        if (pool.length < 3) pool.push(POWERUPS.find(p => p.id === 'heal'));
        shuffle(pool).slice(0, 3).forEach(p => {
            const owned = player.powerCounts[p.id] || 0;
            const div = document.createElement('div');
            div.className = 'powerup-card';
            const lvlTag = p.max < 99 ? `<span class="pw-lvl">${owned + 1}/${p.max}</span>` : '';
            div.innerHTML = `<span class="icon">${p.icon}</span><h3>${p.title}</h3><p>${p.desc}</p>${lvlTag}`;
            div.onclick = () => {
                p.apply();
                player.powerCounts[p.id] = owned + 1;
                player.acquiredPowers.push(p);
                pendingLevelUps--;
                if (pendingLevelUps > 0) {
                    triggerLevelUp(); // quedan más subidas de nivel por elegir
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
        const bonusHp = (meta.upgrades.hp * 20) + (meta.initialBuffs.hp || 0);
        const bonusDmg = (meta.upgrades.dmg * 5) + (meta.initialBuffs.dmg || 0);
        const bonusSpd = (meta.upgrades.spd * 0.08) + (meta.initialBuffs.spd || 0);
        const bonusMag = (meta.upgrades.mag * 30) + (meta.initialBuffs.mag || 0);

        player = {
            x: arcCanvas.width / 2, y: arcCanvas.height / 2,
            vx: 0, vy: 0,
            hp: PLAYER_MAX_HP + bonusHp, maxHp: PLAYER_MAX_HP + bonusHp, invincible: 0, angle: 0,
            baseDamage: 10 + bonusDmg, dmgMult: 1.0, armor: 0,
            speedMult: 1.0 + bonusSpd, multiShot: 0, pierce: 0, vampirism: 0,
            shootCooldown: 0, fireRateMult: 1.0, magnetRadius: 120 + bonusMag, xpMult: 1.0,
            powerCooldown: 0, dashDuration: 0,
            skin: SKINS.find(s => s.id === meta.currentSkin) || SKINS[0],
            power: meta.currentPower,
            acquiredPowers: [],
            powerCounts: {}
        };
        runMode = runConfig.mode;
        world = runMode === 'world' ? WORLDS[runConfig.worldIdx] : null;
        document.getElementById('arc-title').textContent = world ? `${world.icon} ${world.name}` : '♾️ Endless';
        document.getElementById('arc-wave-label').textContent = world ? '🗺️ Stage' : '🌊 Wave';
        bullets = [];
        enemyBullets = [];
        enemies = [];
        xpGems = [];
        particles = [];
        wave = 1;
        score = 0;
        level = 1; xp = 0; maxXp = xpForLevel(1); pendingLevelUps = 0;
        arcState = 'playing';
        waveDelay = 0; flashAlpha = 0; superBossWarning = 0;
        camera = { x: 0, y: 0 };
        shake = 0; floatTexts = []; bossWarning = null;
        runChests = []; runBonusCoins = 0;
        hintTimer = meta.hasPlayed ? 0 : 7000;
        mouseDown = false;
        elLvlOverlay.classList.add('hidden');
        pauseOverlay.classList.add('hidden');
        deathOverlay.classList.add('hidden');
        victoryOverlay.classList.add('hidden');
        spawnWave(wave);
        updateHUD();
        updatePowerButton();
    }

    // Manejo de teclado para superpoderes
    window.addEventListener('keydown', e => {
        if (!arcRAF) return; // solo durante la partida
        if (e.code === 'Space') {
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
            Sfx.play('shoot'); // Reutilizar sonido para dash
        } else if (player.power === 'superball') {
            spawnSuperBall();
            player.powerCooldown = 5000; // ms
            Sfx.play('shoot');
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
        return player.baseDamage * Math.max(0.3, player.dmgMult);
    }

    function spawnWave(stage) {
        const kind = waveKind(stage);
        // La dificultad usa la oleada efectiva: en el mundo 2 la fase 1 equivale a la oleada 7
        const w = runMode === 'world' ? stage + world.waveOffset : stage;
        effWave = w;
        let count = 4 + Math.floor(w * 2.5);
        const isLargeMap = isLargeMapWave(stage);
        let hasSuperBoss = kind.superboss;
        let hasBoss = kind.boss;
        let hasMiniBoss = kind.miniboss;
        let hasElite = kind.elite;

        if (hasSuperBoss) { count = Math.max(1, Math.floor(count * 0.2)); superBossWarning = 3000; }
        else if (hasBoss) count = Math.max(2, Math.floor(count * 0.4));

        if (hasSuperBoss) bossWarning = { text: '☠ SUPERBOSS INCOMING ☠', color: '#f43f5e', time: 3000 };
        else if (hasBoss) bossWarning = { text: '⚠ BOSS INCOMING', color: '#a855f7', time: 2500 };
        else if (hasMiniBoss) bossWarning = { text: '⚠ Miniboss', color: '#eab308', time: 2000 };

        // Desoves especiales dependientes de subtipos aleatorios (comportamientos únicos)
        if (hasSuperBoss) {
            let st = Math.random() > 0.5 ? 'bullet_hell' : 'berserker';
            let sx = isLargeMapWave(w) ? (camera.x + arcCanvas.width / 2) : (arcCanvas.width / 2);
            let sy = isLargeMapWave(w) ? (camera.y + 50) : 50;
            enemies.push({
                id: nextEnemyId++,
                x: sx, y: sy,
                hp: ENEMY_MAX_HP * 45 + w * 80, maxHp: ENEMY_MAX_HP * 45 + w * 80,
                speed: capSpeed(ENEMY_BASE_SPEED * 1.4 + w * 0.025, 0.8), angle: 0,
                type: 'superboss', subType: st, r: 65, dmg: 75, xpDrop: 250, color: '#f43f5e',
                cooldown: 0, phaseTimer: 0, dash: 0, points: 5000 + w * 100
            });
        } else if (hasBoss) {
            let st = Math.random() > 0.5 ? 'summoner' : 'spread_shooter';
            let sx = isLargeMapWave(w) ? (camera.x + arcCanvas.width / 2) : (arcCanvas.width / 2);
            let sy = isLargeMapWave(w) ? (camera.y + 50) : 50;
            enemies.push({
                id: nextEnemyId++,
                x: sx || 400, y: sy || 50,
                hp: ENEMY_MAX_HP * 25 + w * 50, maxHp: ENEMY_MAX_HP * 25 + w * 50,
                speed: capSpeed(ENEMY_BASE_SPEED * 1.25 + w * 0.025, 0.8), angle: 0,
                type: 'boss', subType: st, r: 40, dmg: 60, xpDrop: 150, color: '#a855f7',
                cooldown: 0, phaseTimer: 0, dash: 0, points: 2000 + w * 50
            });
        } else if (hasMiniBoss) {
            let st = Math.random() > 0.5 ? 'charger' : 'twin_shooter';
            enemies.push({
                id: nextEnemyId++,
                x: Math.random() > 0.5 ? 40 : arcCanvas.width - 40, y: arcCanvas.height / 2,
                hp: ENEMY_MAX_HP * 10 + w * 30, maxHp: ENEMY_MAX_HP * 10 + w * 30,
                speed: capSpeed(ENEMY_BASE_SPEED * 1.2 + w * 0.03, 0.8), angle: 0,
                type: 'miniboss', subType: st, r: 30, dmg: 50, xpDrop: 60, color: '#eab308',
                cooldown: 0, phaseTimer: 0, dash: 0, points: 800 + w * 20
            });
        } else if (hasElite) {
            let et = Math.floor(Math.random() * 3);
            if (et === 0) {
                enemies.push({
                    id: nextEnemyId++, x: Math.random() > 0.5 ? 40 : arcCanvas.width - 40, y: arcCanvas.height / 2,
                    hp: ENEMY_MAX_HP * 4 + w * 25, maxHp: ENEMY_MAX_HP * 4 + w * 25,
                    speed: capSpeed(ENEMY_BASE_SPEED * 1.3 + w * 0.05, 0.9), angle: 0,
                    type: 'elite_normal', r: 22, dmg: 25 + w * 1.5, xpDrop: 40 + w * 3, points: 150 + w * 5, color: '#7f1d1d', cooldown: 0, phaseTimer: 0, dash: 0
                });
            } else if (et === 1) {
                enemies.push({
                    id: nextEnemyId++, x: Math.random() > 0.5 ? 40 : arcCanvas.width - 40, y: arcCanvas.height / 2,
                    hp: ENEMY_MAX_HP * 3 + w * 20, maxHp: ENEMY_MAX_HP * 3 + w * 20,
                    speed: capSpeed(ENEMY_BASE_SPEED * 1.0 + w * 0.06, 0.7), angle: 0,
                    type: 'elite_shooter', r: 18, dmg: 22 + w * 1.5, xpDrop: 40 + w * 3, points: 150 + w * 5, color: '#0369a1', cooldown: 600, phaseTimer: 0, dash: 0
                });
            } else {
                enemies.push({
                    id: nextEnemyId++, x: Math.random() > 0.5 ? 40 : arcCanvas.width - 40, y: arcCanvas.height / 2,
                    hp: ENEMY_MAX_HP * 2 + w * 15, maxHp: ENEMY_MAX_HP * 2 + w * 15,
                    speed: capSpeed(ENEMY_BASE_SPEED * 2.8 + w * 0.15, 1.2), angle: 0,
                    type: 'elite_runner', r: 14, dmg: 25 + w * 1.5, xpDrop: 40 + w * 3, points: 150 + w * 5, color: '#c2410c', cooldown: 0, phaseTimer: 0, dash: 0
                });
            }
        }

        // Probabilidades de enemigos especiales avanzadas (a partir de la oleada 2-3)
        const probRunner = Math.min(0.4, w * 0.03);
        const probShooter = Math.min(0.3, w * 0.02);

        for (let i = 0; i < count; i++) {
            let ex, ey;
            if (!isLargeMap) {
                const side = Math.floor(Math.random() * 4);
                const pad = ENEMY_RADIUS + 5;
                if (side === 0) { ex = Math.random() * arcCanvas.width; ey = pad; }
                else if (side === 1) { ex = arcCanvas.width - pad; ey = Math.random() * arcCanvas.height; }
                else if (side === 2) { ex = Math.random() * arcCanvas.width; ey = arcCanvas.height - pad; }
                else { ex = pad; ey = Math.random() * arcCanvas.height; }
            } else {
                // Spawn en un anillo alrededor del jugador en mapa infinito
                const dist = Math.max(arcCanvas.width, arcCanvas.height) * 0.6 + Math.random() * 200;
                const ang = Math.random() * Math.PI * 2;
                ex = player.x + Math.cos(ang) * dist;
                ey = player.y + Math.sin(ang) * dist;
            }

            const rnd = Math.random();
            if (rnd < probShooter && w >= 3) {
                // Shooter: Se mantiene a distancia y dispara
                enemies.push({
                    id: nextEnemyId++,
                    x: ex, y: ey,
                    hp: ENEMY_MAX_HP * 1.0 + w * 5, maxHp: ENEMY_MAX_HP * 1.0 + w * 5,
                    speed: capSpeed(ENEMY_BASE_SPEED * 0.8 + w * 0.07, 0.7), angle: 0,
                    type: 'shooter', r: ENEMY_RADIUS, dmg: 15 + w, xpDrop: 10 + w, points: 50 + w * 5, color: '#0ea5e9',
                    cooldown: Math.random() * 1500 + 800
                });
            } else if (rnd < probShooter + probRunner && w >= 2) {
                // Runner: Muy rápido pero frágil
                enemies.push({
                    id: nextEnemyId++,
                    x: ex, y: ey,
                    hp: ENEMY_MAX_HP * 0.6 + w * 3, maxHp: ENEMY_MAX_HP * 0.6 + w * 3,
                    speed: capSpeed(ENEMY_BASE_SPEED * 2.0 + w * 0.12, 1.15), angle: 0,
                    type: 'runner', r: ENEMY_RADIUS * 0.75, dmg: 12 + w, xpDrop: 6 + w, points: 30 + w * 3, color: '#f97316'
                });
            } else {
                // Normal (Aumentado)
                enemies.push({
                    id: nextEnemyId++,
                    x: ex, y: ey,
                    hp: ENEMY_MAX_HP + w * 12, maxHp: ENEMY_MAX_HP + w * 12, // más vida
                    speed: capSpeed(ENEMY_BASE_SPEED + w * 0.2, 0.85), angle: 0,
                    type: 'normal', r: ENEMY_RADIUS, dmg: 15 + w, xpDrop: 8 + w, points: 20 + w * 2, color: '#ef4444'
                });
            }
        }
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

        player.shootCooldown = SHOOT_COOLDOWN * player.fireRateMult;
        Sfx.play('shoot');

        const ms = player.multiShot;
        for (let i = 0; i <= ms; i++) {
            const offset = (ms === 0) ? 0 : (i - ms / 2) * 0.15;
            const a = angle + offset;
            bullets.push({
                x: player.x, y: player.y,
                vx: Math.cos(a) * BULLET_SPEED, vy: Math.sin(a) * BULLET_SPEED,
                pierce: player.pierce || 0, hitList: []
            });
        }
    }

    // ── Daño y muerte del jugador ────────────────────────────────────────────────
    // Un único sitio para recibir daño, venga de un choque o de una bala
    function damagePlayer(amount) {
        if (player.invincible > 0 || arcState !== 'playing') return;
        player.hp -= amount * (1 - Math.min(0.5, player.armor));
        player.invincible = 800;
        flashAlpha = 0.55;
        shake = Math.max(shake, 10);
        Sfx.play('hurt');
        for (let k = 0; k < 8; k++) particles.push(makeParticle(player.x, player.y, '#ef4444'));
        if (player.hp <= 0) {
            player.hp = 0;
            handlePlayerDeath();
        }
    }

    function handlePlayerDeath() {
        arcState = 'dead';
        mouseDown = false;
        Sfx.play('death');
        shake = 18;

        // El récord (infinito) se comprueba ANTES de guardarlo; en mundos se guarda la mejor fase
        let isNewRecord = false;
        if (runMode === 'endless') {
            isNewRecord = score > getHighScore();
            if (isNewRecord) setHighScore(score, wave);
        } else {
            isNewRecord = wave > (meta.bestStage[world.id] || 0);
            meta.bestStage[world.id] = Math.max(wave, meta.bestStage[world.id] || 0);
        }

        const coinsEarned = Math.floor(score * COINS_PER_SCORE) + runBonusCoins;
        meta.money += coinsEarned;
        meta.hasPlayed = true;
        saveMeta();

        updateHUD();
        showDeathOverlay(coinsEarned, isNewRecord);
    }

    // Mundo completado: recompensas, cofre y desbloqueo del siguiente
    function handleVictory() {
        arcState = 'victory';
        mouseDown = false;
        Sfx.play('levelup');
        const worldIdx = WORLDS.indexOf(world);
        const firstClear = meta.worldsCleared <= worldIdx;
        const clearCoins = firstClear ? world.firstClearCoins : world.repeatCoins;
        const coinsEarned = Math.floor(score * COINS_PER_SCORE) + clearCoins;
        meta.money += coinsEarned;
        meta.hasPlayed = true;
        meta.bestStage[world.id] = world.stages;
        if (firstClear) meta.worldsCleared = worldIdx + 1;
        // En la primera victoria, cofre del mundo; al repetir, uno de madera
        const chest = grantChestOfType(firstClear ? world.chest : 'wooden');
        saveMeta();

        const next = WORLDS[worldIdx + 1];
        document.getElementById('victory-title').textContent = `${world.icon} ${world.name} cleared!`;
        document.getElementById('victory-coins').textContent = `+${coinsEarned.toLocaleString()}`;
        document.getElementById('victory-chest').textContent = chest
            ? `${chest.icon} ${chest.name} earned (open it in the shop)`
            : 'Chest slots full: open your chests to make room';
        document.getElementById('victory-unlock').textContent = firstClear
            ? (next ? `🔓 ${next.icon} ${next.name} unlocked!` : '🏆 You cleared every world!') + (worldIdx === 0 ? ' · ♾️ Endless mode unlocked' : '')
            : '';
        const nextBtn = document.getElementById('btn-victory-next');
        nextBtn.classList.toggle('hidden', !next);
        nextBtn.onclick = () => { victoryOverlay.classList.add('hidden'); runConfig = { mode: 'world', worldIdx: worldIdx + 1 }; arcadeInit(); lastTime = performance.now(); };
        victoryOverlay.classList.remove('hidden');
    }

    // Al superar una oleada hito se gana un cofre (o monedas si no hay hueco)
    function onWaveCleared() {
        if (runMode === 'world') return null; // en mundos el cofre llega al completar el mundo
        if (wave % CHEST_MILESTONE !== 0) return null;
        const chest = grantChest(wave);
        if (chest) {
            runChests.push(chest);
            return `${chest.icon} ${chest.name} earned!`;
        }
        const bonus = 25 * (wave / CHEST_MILESTONE);
        runBonusCoins += bonus;
        return `Chest slots full: +${bonus} 💰 instead`;
    }

    // ── Actualización ─────────────────────────────────────────────────────────────
    function arcadeUpdate(dt) {
        if (arcState === 'dead' || arcState === 'stopped' || arcState === 'levelup' || arcState === 'paused') return;

        if (arcState === 'waveclear') {
            waveDelay -= dt;
            if (waveDelay <= 0) {
                wave++;
                spawnWave(wave);
                arcState = 'playing';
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

        let spd = PLAYER_SPEED * player.speedMult;
        if (player.dashDuration > 0) {
            spd *= 4;
            moveAmount = 1;
            player.dashDuration -= dt;
        }

        if (player.vx !== 0 || player.vy !== 0) {
            player.x = Math.max(PLAYER_RADIUS, Math.min(mapW - PLAYER_RADIUS, player.x + player.vx * spd * factor * moveAmount));
            player.y = Math.max(PLAYER_RADIUS, Math.min(mapH - PLAYER_RADIUS, player.y + player.vy * spd * factor * moveAmount));
        }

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

        // Mover balas del jugador
        bullets = bullets.filter(b => {
            b.x += b.vx * factor;
            b.y += b.vy * factor;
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
            const dx = player.x - e.x, dy = player.y - e.y;
            const len = Math.sqrt(dx * dx + dy * dy) || 1;
            let spd = e.speed * factor;

            if (e.type === 'shooter' || e.type === 'elite_shooter') {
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

            e.angle = Math.atan2(dy, dx);
        }

        // Colisión balas-enemigos
        for (let i = bullets.length - 1; i >= 0; i--) {
            const b = bullets[i];
            for (let j = enemies.length - 1; j >= 0; j--) {
                const e = enemies[j];
                if (b.hitList.includes(e.id)) continue;
                const dx = b.x - e.x, dy = b.y - e.y;
                const br = b.isSuper ? (b.r || 40) : BULLET_RADIUS;
                if (dx * dx + dy * dy < (br + e.r) ** 2) {
                    const dmg = b.isSuper ? b.damage : playerDamage();
                    e.hp -= dmg;
                    b.hitList.push(e.id);
                    Sfx.play('hit');
                    for (let k = 0; k < 4; k++) particles.push(makeParticle(e.x, e.y, e.color));
                    if (floatTexts.length < 60) {
                        floatTexts.push({ x: e.x + (Math.random() * 16 - 8), y: e.y - e.r, text: Math.round(dmg), life: 600 });
                    }
                    // Retroceso: los enemigos pequeños se empujan, los jefes casi nada
                    const isBig = ['boss', 'superboss', 'miniboss'].includes(e.type);
                    const kb = isBig ? 0.5 : 6;
                    const bl = Math.hypot(b.vx, b.vy) || 1;
                    e.x += (b.vx / bl) * kb; e.y += (b.vy / bl) * kb;

                    if (e.hp <= 0) {
                        if (isBig) shake = Math.max(shake, e.type === 'miniboss' ? 8 : 16);
                        score += (e.points || 10);
                        if (player.vampirism) player.hp = Math.min(player.maxHp, player.hp + player.maxHp * player.vampirism);
                        dropXp(e.x, e.y, Math.floor(e.xpDrop * player.xpMult));
                        for (let k = 0; k < 12; k++) particles.push(makeParticle(e.x, e.y, '#facc15'));
                        enemies.splice(j, 1);
                    }
                    if (b.isSuper) {
                        // Super ball no se destruye, tiene perforación infinita
                    } else if (b.pierce <= 0) {
                        bullets.splice(i, 1);
                        break;
                    } else {
                        b.pierce--;
                    }
                }
            }
        }

        // Colisión enemigos-jugador
        if (player.invincible <= 0) {
            for (let j = enemies.length - 1; j >= 0; j--) {
                const e = enemies[j];
                const dx = player.x - e.x, dy = player.y - e.y;
                if (dx * dx + dy * dy < (PLAYER_RADIUS + e.r - 4) ** 2) {
                    damagePlayer(e.dmg);
                    break;
                }
            }
        }

        // Actualizar partículas
        particles = particles.filter(p => {
            p.x += p.vx * factor; p.y += p.vy * factor;
            p.life -= p.decay * factor;
            return p.life > 0;
        });

        if (enemies.length === 0 && arcState === 'playing' && runMode === 'world' && wave >= world.stages) {
            handleVictory();
        } else if (enemies.length === 0 && arcState === 'playing') {
            arcState = 'waveclear';
            waveDelay = 2500; // ms
            waveClearMsg = onWaveCleared();
        }

        updateHUD();
    }

    function updateHUD() {
        const pct = Math.max(0, player.hp / player.maxHp * 100);
        elPlayerBar.style.width = pct + '%';
        elWave.textContent = runMode === 'world' ? `${wave}/${world.stages}` : wave;
        elScore.textContent = score;
        elLevel.textContent = level;
        elXpBar.style.width = Math.min(100, (xp / maxXp) * 100) + '%';
    }

    // ── Render ────────────────────────────────────────────────────────────────────
    function arcadeRender() {
        const W = arcCanvas.width, H = arcCanvas.height;
        const isLargeMap = isLargeMapWave(wave);
        const mapW = isLargeMap ? W * 3 : W;
        const mapH = isLargeMap ? H * 3 : H;
        arcCtx.clearRect(0, 0, W, H);

        // Fondo
        arcCtx.fillStyle = world ? world.bg : '#080c14';
        arcCtx.fillRect(0, 0, W, H);

        // Temblor de cámara: un desplazamiento aleatorio pequeño que se va apagando
        const shakeX = shake > 0 ? (Math.random() - 0.5) * shake : 0;
        const shakeY = shake > 0 ? (Math.random() - 0.5) * shake : 0;
        arcCtx.save();
        arcCtx.translate(-camera.x + shakeX, -camera.y + shakeY);

        // Fondo cuadriculado
        arcCtx.strokeStyle = world ? world.grid : '#111827'; arcCtx.lineWidth = .5;
        const G = 40;

        // Dibujar rejilla limitada por el mapa
        for (let x = 0; x <= mapW; x += G) {
            arcCtx.beginPath(); arcCtx.moveTo(x, 0); arcCtx.lineTo(x, mapH); arcCtx.stroke();
        }
        for (let y = 0; y <= mapH; y += G) {
            arcCtx.beginPath(); arcCtx.moveTo(0, y); arcCtx.lineTo(mapW, y); arcCtx.stroke();
        }

        // Borde del mapa
        arcCtx.strokeStyle = world ? world.border : '#ef4444'; arcCtx.lineWidth = 4;
        arcCtx.strokeRect(0, 0, mapW, mapH);

        // XP Gems
        for (const g of xpGems) {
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

        // Balas
        for (const b of bullets) {
            if (b.isSuper) {
                arcCtx.shadowColor = '#6366f1'; arcCtx.shadowBlur = 18;
                arcCtx.fillStyle = '#818cf8';
                arcCtx.beginPath();
                arcCtx.arc(b.x, b.y, b.r || 40, 0, Math.PI * 2);
                arcCtx.fill();
                arcCtx.shadowBlur = 0;
                continue;
            }
            arcCtx.shadowColor = '#818cf8'; arcCtx.shadowBlur = 10;
            arcCtx.fillStyle = '#a5b4fc';
            arcCtx.beginPath();
            arcCtx.arc(b.x, b.y, BULLET_RADIUS, 0, Math.PI * 2);
            arcCtx.fill();
        }
        arcCtx.shadowBlur = 0;

        // Enemigos
        for (const e of enemies) {
            // Cuerpo
            arcCtx.shadowColor = e.color; arcCtx.shadowBlur = 12;
            arcCtx.fillStyle = e.color;
            arcCtx.beginPath();
            arcCtx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
            arcCtx.fill();
            // Ojo/dirección
            arcCtx.shadowBlur = 0;
            arcCtx.fillStyle = '#fff';
            const eyeX = e.x + Math.cos(e.angle) * e.r * 0.5;
            const eyeY = e.y + Math.sin(e.angle) * e.r * 0.5;
            arcCtx.beginPath(); arcCtx.arc(eyeX, eyeY, e.r * 0.3, 0, Math.PI * 2); arcCtx.fill();
            // Barra de vida del enemigo
            const bw = e.r * 2;
            const bh = 4;
            const bx = e.x - e.r;
            const by = e.y - e.r - 8;
            arcCtx.fillStyle = '#374151';
            arcCtx.fillRect(bx, by, bw, bh);
            arcCtx.fillStyle = '#ef4444';
            arcCtx.fillRect(bx, by, bw * (Math.max(0, e.hp) / e.maxHp), bh);
        }
        arcCtx.shadowBlur = 0;

        // Balas enemigas
        for (const eb of enemyBullets) {
            arcCtx.shadowColor = '#f43f5e'; arcCtx.shadowBlur = 8;
            arcCtx.fillStyle = '#fb7185';
            arcCtx.beginPath();
            arcCtx.arc(eb.x, eb.y, eb.r, 0, Math.PI * 2);
            arcCtx.fill();
        }
        arcCtx.shadowBlur = 0;

        // Jugador
        const isInv = player.invincible > 0;
        if (!isInv || Math.floor(Date.now() / 80) % 2 === 0) {
            drawHero(arcCtx, player.x, player.y, PLAYER_RADIUS, player.skin, player.angle);
        }

        if (player.dashDuration > 0) {
            arcCtx.strokeStyle = 'rgba(255,255,255,0.3)';
            arcCtx.lineWidth = 3;
            arcCtx.beginPath();
            arcCtx.moveTo(player.x - player.vx * 50, player.y - player.vy * 50);
            arcCtx.lineTo(player.x, player.y);
            arcCtx.stroke();
        }

        // Números de daño
        arcCtx.textAlign = 'center';
        arcCtx.font = 'bold 14px Inter,sans-serif';
        for (const t of floatTexts) {
            arcCtx.globalAlpha = Math.min(1, t.life / 300);
            arcCtx.fillStyle = '#fde68a';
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

        // Aviso de jefe
        if (bossWarning && arcState !== 'waveclear') {
            const pulse = 0.6 + 0.4 * Math.sin(Date.now() / 120);
            arcCtx.globalAlpha = Math.min(1, bossWarning.time / 500) * pulse;
            arcCtx.textAlign = 'center';
            arcCtx.shadowColor = bossWarning.color; arcCtx.shadowBlur = 25;
            arcCtx.fillStyle = bossWarning.color;
            arcCtx.font = `bold ${big}px Inter,sans-serif`;
            arcCtx.fillText(bossWarning.text, W / 2, H * 0.22);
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
            arcCtx.fillStyle = `rgba(239,68,68,${flashAlpha})`;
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

    // ── Récord local (el ranking global vuelve cuando se rehaga la base de datos) ──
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
        if (power) powerBtn.textContent = power.icon;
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

    // ── Clasificación (de momento solo local) ──────────────────────────────────────
    function renderLeaderboard() {
        const best = getHighScore();
        let bestWave = 0;
        try { bestWave = parseInt(localStorage.getItem('survivalArcHighWave') || '0', 10) || 0; } catch (e) { /* nada */ }
        document.getElementById('user-best-score').textContent = best.toLocaleString();
        document.getElementById('user-best-wave').textContent = bestWave ? `Wave ${bestWave}` : 'No runs yet';
    }

    // ── Lógica de Pausa y Muerte ────────────────────────────────────────────────
    const pauseOverlay = document.getElementById('arc-pause-overlay');
    const deathOverlay = document.getElementById('arc-death-overlay');
    const victoryOverlay = document.getElementById('arc-victory-overlay');
    const pausePowerList = document.getElementById('pause-power-list');

    function togglePause() {
        if (arcState === 'playing') {
            arcState = 'paused';
            mouseDown = false;
            pauseOverlay.classList.remove('hidden');
            renderPausePowers();
        } else if (arcState === 'paused') {
            arcState = 'playing';
            pauseOverlay.classList.add('hidden');
            lastTime = performance.now(); // reset para evitar saltos
        }
    }

    function renderPausePowers() {
        if (!player) return;
        pausePowerList.innerHTML = '';
        if (player.acquiredPowers.length === 0) {
            pausePowerList.innerHTML = '<p style="color:var(--muted)">No upgrades yet</p>';
            return;
        }
        // Agrupar las mejoras repetidas: "Multishot ×2"
        const counts = new Map();
        for (const p of player.acquiredPowers) counts.set(p, (counts.get(p) || 0) + 1);
        for (const [p, n] of counts) {
            const item = document.createElement('div');
            item.className = 'pause-power-item';
            item.innerHTML = `<span>${p.icon}</span><span>${p.title}${n > 1 ? ` ×${n}` : ''}</span>`;
            pausePowerList.appendChild(item);
        }
    }

    function showDeathOverlay(coinsEarned, isNewRecord) {
        document.getElementById('death-wave').textContent = runMode === 'world' ? `stage ${wave}/${world.stages}` : `wave ${wave}`;
        document.getElementById('death-score').textContent = score.toLocaleString();
        document.getElementById('death-coins').textContent = `+${coinsEarned.toLocaleString()}`;
        const hs = document.getElementById('death-new-hs');
        hs.textContent = runMode === 'world' ? '👑 NEW BEST STAGE! 👑' : '👑 NEW RECORD! 👑';
        hs.classList.toggle('hidden', !isNewRecord);
        const chestsEl = document.getElementById('death-chests');
        chestsEl.textContent = runMode === 'world'
            ? `Clear all ${world.stages} stages to earn the world chest`
            : runChests.length
                ? `Chests earned: ${runChests.map(c => c.icon).join(' ')} (open them in the shop)`
                : `Clear wave ${CHEST_MILESTONE} to earn a chest`;
        deathOverlay.classList.remove('hidden');
    }

    // Botones
    safeBindClick('btn-arc-pause', togglePause);
    document.getElementById('btn-arc-resume').addEventListener('click', togglePause);
    // Abandonar: te quedas con las monedas ganadas hasta ahora, pero no cuenta como récord
    function abandonRun() {
        if (arcRAF && (arcState === 'playing' || arcState === 'paused' || arcState === 'levelup' || arcState === 'waveclear')) {
            meta.money += Math.floor(score * COINS_PER_SCORE) + runBonusCoins;
            meta.hasPlayed = true;
            saveMeta();
        }
        arcState = 'dead';
        arcadeStop();
        pauseOverlay.classList.add('hidden');
        elLvlOverlay.classList.add('hidden');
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

})(); // fin IIFE mini-juego
