// ── Pestaña «Equipo» de la tienda ────────────────────────────────────────────
// Huecos equipados (arma, armadura, anillo), inventario y ficha de cada pieza
// con sus acciones: equipar, subir de nivel con monedas y fusionar 3 iguales.
// Usa lo global de main.js (meta, saveMeta, updateShopUI), que ya existe cuando se llama.
// Todo lo que se mete con innerHTML son datos fijos del juego (iconos, nombres, números).
window.NB = window.NB || {};

(function () {
    const EQ = NB.Equipment;
    let openUid = null;   // pieza cuya ficha está abierta

    const rarityColor = item => EQ.RARITY[item.rarity].color;
    const itemName = item => t('equip.' + item.id + '.name');
    // Descripción (solo la tienen las armas); si no hay texto, cadena vacía
    const itemDesc = id => { const k = 'equip.' + id + '.desc', d = t(k); return d === k ? '' : d; };
    const slotOf = item => EQ.byId(item.id).slot;
    const isEquipped = item => meta.equipped[slotOf(item)] === item.uid;

    // Orden del inventario: por hueco, después rareza (mejor primero), tipo y nivel
    function sortedInventory() {
        const r = it => EQ.RARITIES.indexOf(it.rarity);
        return meta.inventory.slice().sort((a, b) =>
            EQ.SLOTS.indexOf(slotOf(a)) - EQ.SLOTS.indexOf(slotOf(b))
            || r(b) - r(a) || a.id.localeCompare(b.id) || b.level - a.level);
    }

    // Casilla de una pieza (en los huecos y en el inventario)
    function tileHtml(item) {
        const canFuse = !!EQ.fusionGroup(meta, item);
        return `<span class="gear-icon">${NB.WeaponArt.icon(item, 'gear-art')}</span>
            <span class="gear-lvl">${t('gear.lv', { n: item.level })}</span>
            ${isEquipped(item) ? '<span class="gear-badge equipped">✓</span>' : ''}
            ${canFuse ? '<span class="gear-badge fuse">⬆</span>' : ''}`;
    }

    function render() {
        const container = document.getElementById('gear-container');
        if (!container) return;
        container.innerHTML = '';

        // Huecos equipados
        const slots = document.createElement('div');
        slots.className = 'gear-slots';
        for (const slot of EQ.SLOTS) {
            const item = EQ.findItem(meta, meta.equipped[slot]);
            const el = document.createElement('button');
            el.className = 'gear-slot' + (item ? '' : ' empty');
            if (item) {
                el.style.setProperty('--rarity', rarityColor(item));
                el.innerHTML = `<span class="gear-slot-label">${t('equip.slot.' + slot)}</span>
                    <div class="gear-tile">${tileHtml(item)}</div>
                    <span class="gear-slot-name">${itemName(item)}</span>`;
                el.onclick = () => open(item.uid);
            } else {
                el.disabled = true;
                el.innerHTML = `<span class="gear-slot-label">${t('equip.slot.' + slot)}</span>
                    <div class="gear-tile"><span class="gear-icon">＋</span></div>
                    <span class="gear-slot-name">${t('gear.empty')}</span>`;
            }
            slots.appendChild(el);
        }
        container.appendChild(slots);

        const head = document.createElement('div');
        head.className = 'gear-inv-head';
        head.innerHTML = `<h4>${t('gear.inventory', { n: meta.inventory.length })}</h4><p>${t('gear.tip')}</p>`;
        container.appendChild(head);

        // Inventario
        const grid = document.createElement('div');
        grid.className = 'gear-grid';
        for (const item of sortedInventory()) {
            const el = document.createElement('button');
            el.className = 'inventory-item' + (isEquipped(item) ? ' is-equipped' : '');
            el.style.setProperty('--rarity', rarityColor(item));
            el.title = `${itemName(item)} · ${t('rarity.' + item.rarity)}`;
            el.innerHTML = `<span class="gear-tile">${tileHtml(item)}</span><strong class="inventory-name">${itemName(item)}</strong><span class="inventory-rarity">${t('rarity.' + item.rarity)}</span>`;
            el.onclick = () => open(item.uid);
            grid.appendChild(el);
        }
        container.appendChild(grid);

        if (openUid != null) renderDetail();
    }

    // ── Ficha de una pieza ──────────────────────────────────────────────────────
    function open(uid) {
        openUid = uid;
        renderDetail();
        document.getElementById('item-overlay').classList.remove('hidden');
    }

    function close() {
        openUid = null;
        document.getElementById('item-overlay').classList.add('hidden');
    }

    function renderDetail() {
        const item = EQ.findItem(meta, openUid);
        if (!item) { close(); return; }
        const def = EQ.byId(item.id);
        const max = EQ.maxLevel(item);
        const atMax = item.level >= max;
        const cost = EQ.levelCost(item);
        const now = EQ.itemStats(item);
        const next = atMax ? null : EQ.itemStats(item, item.level + 1);
        const group = EQ.fusionGroup(meta, item);
        const nextRarity = EQ.nextRarity(item.rarity);
        const sameCount = meta.inventory.filter(it => it.id === item.id && it.rarity === item.rarity).length;
        const equipped = isEquipped(item);

        const stats = Object.keys(now).map(s => `<li><span>${t('equip.stat.' + s)}</span>
            <strong>${EQ.formatStat(s, now[s])}${next ? ` <em>→ ${EQ.formatStat(s, next[s])}</em>` : ''}</strong></li>`).join('');

        // El arma no se puede quitar (siempre hay que llevar una)
        const equipBtn = equipped
            ? (def.slot === 'weapon'
                ? `<button class="btn-buy" disabled>${t('gear.equipped')}</button>`
                : `<button class="btn-buy secondary" data-act="unequip">${t('gear.unequip')}</button>`)
            : `<button class="btn-buy" data-act="equip">${t('gear.equip')}</button>`;
        const upgradeBtn = atMax
            ? `<button class="btn-buy" disabled>${t('gear.maxed')}</button>`
            : `<button class="btn-buy" data-act="upgrade" ${meta.money < cost ? 'disabled' : ''}>${t('gear.upgrade')} · ${NB.Assets.icon('hud.coin')} ${cost}</button>`;
        const fuseBtn = group
            ? `<button class="btn-buy fuse" data-act="fuse">${t('gear.fuse', { rarity: t('rarity.' + nextRarity) })}</button>`
            : '';
        const hint = !nextRarity ? t('gear.topRarity') : (group ? '' : t('gear.fuseHint', { n: sameCount }));

        const box = document.getElementById('item-content');
        box.style.setProperty('--rarity', rarityColor(item));
        box.innerHTML = `
            <div class="item-head">
                <div class="item-icon">${NB.WeaponArt.icon(item, 'item-art')}</div>
                <div>
                    <h3>${itemName(item)}</h3>
                    <span class="item-rarity">${t('rarity.' + item.rarity)} · ${t('equip.slot.' + def.slot)}</span>
                </div>
            </div>
            ${itemDesc(item.id) ? `<p class="item-desc">${itemDesc(item.id)}</p>` : ''}
            <div class="item-level">${t('gear.level', { n: item.level, max })}</div>
            <ul class="item-stats">${stats}</ul>
            <div class="item-legend ${item.rarity === 'legendary' ? 'active' : 'locked'}">
                <span>${t(item.rarity === 'legendary' ? 'gear.legendActive' : 'gear.legendLocked')}</span>
                <strong>${t('equip.' + item.id + '.legend.name')}</strong>
                <p>${t('equip.' + item.id + '.legend.desc')}</p>
            </div>
            <div class="item-actions">${equipBtn}${upgradeBtn}${fuseBtn}</div>
            ${hint ? `<p class="item-hint">${hint}</p>` : ''}
            <button class="btn btn-secondary item-close" data-act="close">${t('gear.close')}</button>`;
        box.querySelectorAll('[data-act]').forEach(btn => {
            btn.onclick = () => act(btn.dataset.act, item);
        });
    }

    function act(action, item) {
        const sfx = name => { if (window.Sfx) window.Sfx.play(name); };
        if (action === 'close') { close(); return; }
        if (action === 'equip') {
            meta.equipped[slotOf(item)] = item.uid;
            sfx('gem');
        } else if (action === 'unequip') {
            if (slotOf(item) === 'weapon') return;
            meta.equipped[slotOf(item)] = null;
        } else if (action === 'upgrade') {
            const cost = EQ.levelCost(item);
            if (item.level >= EQ.maxLevel(item) || meta.money < cost) return;
            meta.money -= cost;
            item.level++;
            sfx('gem');
        } else if (action === 'fuse') {
            const result = EQ.fuse(meta, item);
            if (!result) return;
            sfx('levelup');
            saveMeta();
            updateShopUI();
            close();
            showRewardOverlay([rewardFor(result)], 'gear.' + result.id, t('gear.fused'));
            return;
        }
        saveMeta();
        updateShopUI();   // vuelve a dibujar la pestaña y la ficha abierta
    }

    // Línea de la ventana de recompensas para una pieza (cofres, tienda diaria, fusión)
    function rewardFor(item) {
        return {
            text: t('reward.item', { name: itemName(item), rarity: t('rarity.' + item.rarity) }),
            icon: NB.WeaponArt.icon(item, 'reward-line-art'),
            color: rarityColor(item),
        };
    }

    // Cerrar la ficha al pulsar fuera o con Esc
    document.getElementById('item-overlay').addEventListener('click', e => {
        if (e.target.id === 'item-overlay') close();
    });
    window.addEventListener('keydown', e => {
        if (e.code === 'Escape' && openUid != null) close();
    });

    NB.GearUI = { render, open, close, rewardFor, itemName, itemDesc };
})();
