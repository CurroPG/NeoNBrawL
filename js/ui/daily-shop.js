// ── Tienda diaria ────────────────────────────────────────────────────────────
// 6 piezas de equipo que cambian cada día (a medianoche, hora local).
// Las ofertas salen de un generador con semilla (la fecha), así que no hace falta guardarlas:
// solo se guarda en meta.dailyShop qué día es y qué ofertas se han comprado.
window.NB = window.NB || {};

(function () {
    const OFFERS = 6;
    const RARITY_WEIGHTS = { common: 50, rare: 32, epic: 14, legendary: 4 };
    const PRICES = { common: 120, rare: 400, epic: 1100, legendary: 2800 };

    // Fecha local de hoy, p. ej. «2026-10-11»
    function todayKey() {
        const d = new Date();
        return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    }

    // Generador de números aleatorios con semilla (mulberry32): mismo día → mismas ofertas
    function seededRng(text) {
        let h = 1779033703;
        for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 3432918353);
        let a = h >>> 0;
        return function () {
            a = (a + 0x6D2B79F5) | 0;
            let x = Math.imul(a ^ (a >>> 15), 1 | a);
            x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
            return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
        };
    }

    function offers() {
        const rng = seededRng('neonbrawl-daily-' + todayKey());
        const out = [];
        for (let i = 0; i < OFFERS; i++) {
            const roll = NB.Equipment.rollItem(RARITY_WEIGHTS, rng);
            out.push({ ...roll, price: PRICES[roll.rarity] });
        }
        return out;
    }

    // Si ha cambiado el día, las compras de ayer ya no cuentan
    function syncDay() {
        const day = todayKey();
        if (meta.dailyShop.day !== day) {
            meta.dailyShop = { day, bought: [] };
            saveMeta();
        }
    }

    // Tiempo hasta medianoche, p. ej. «5h 12m»
    function timeLeft() {
        const now = new Date();
        const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        const mins = Math.max(1, Math.ceil((midnight - now) / 60000));
        return `${Math.floor(mins / 60)}h ${mins % 60}m`;
    }

    function render() {
        const container = document.getElementById('daily-container');
        if (!container) return;
        syncDay();
        document.getElementById('daily-refresh').textContent = t('daily.refresh', { time: timeLeft() });
        container.innerHTML = '';
        offers().forEach((offer, idx) => {
            const def = NB.Equipment.byId(offer.id);
            const rarity = NB.Equipment.RARITY[offer.rarity];
            const sold = meta.dailyShop.bought.includes(idx);
            // Stats a nivel 1 para enseñarlos en la oferta
            const stats = NB.Equipment.itemStats({ id: offer.id, rarity: offer.rarity, level: 1 });
            const card = document.createElement('div');
            card.className = 'daily-card' + (sold ? ' sold' : '');
            card.style.setProperty('--rarity', rarity.color);
            card.innerHTML = `
                <span class="daily-rarity">${t('rarity.' + offer.rarity)}</span>
                <div class="daily-icon">${NB.WeaponArt.icon(offer, 'daily-art')}</div>
                <h3>${t('equip.' + offer.id + '.name')}</h3>
                <p class="daily-slot">${t('equip.slot.' + def.slot)}</p>
                ${NB.GearUI.itemDesc(offer.id) ? `<p class="daily-desc">${NB.GearUI.itemDesc(offer.id)}</p>` : ''}
                <ul class="daily-stats">${Object.keys(stats).map(s =>
                    `<li>${t('equip.stat.' + s)} <strong>${NB.Equipment.formatStat(s, stats[s])}</strong></li>`).join('')}</ul>
                ${offer.rarity === 'legendary' ? `<p class="daily-legend">⭐ ${t('equip.' + offer.id + '.legend.name')}</p>` : ''}
                <button class="btn-buy" ${sold || meta.money < offer.price ? 'disabled' : ''}>
                    ${sold ? t('daily.sold') : `${t('daily.buy')} · ${NB.Assets.icon('hud.coin')} ${offer.price}`}
                </button>`;
            if (!sold) card.querySelector('.btn-buy').onclick = () => buy(idx);
            container.appendChild(card);
        });
    }

    function buy(idx) {
        syncDay();
        const offer = offers()[idx];
        if (!offer || meta.dailyShop.bought.includes(idx) || meta.money < offer.price) return;
        meta.money -= offer.price;
        meta.dailyShop.bought.push(idx);
        const item = NB.Equipment.addItem(meta, offer.id, offer.rarity);
        saveMeta();
        updateShopUI();
        if (window.Sfx) window.Sfx.play('levelup');
        showRewardOverlay([NB.GearUI.rewardFor(item)], 'gear.' + item.id, t('reward.bought'));
    }

    // Mientras la tienda está abierta, el contador avanza y a medianoche salen las ofertas nuevas
    setInterval(() => {
        const shop = document.getElementById('shop');
        if (!shop || shop.classList.contains('hidden')) return;
        if (meta.dailyShop.day !== todayKey()) render();
        else document.getElementById('daily-refresh').textContent = t('daily.refresh', { time: timeLeft() });
    }, 30000);

    NB.DailyShop = { render };
})();
