// ── Pantalla de clasificación (NB.LeaderboardUI) ─────────────────────────────
// Top 10 global con get_leaderboard y tu posición con get_my_rank. Sin sesión, invita a
// registrarse; sin conexión, avisa y enseña el récord local. Los nombres de los jugadores
// vienen de otros usuarios: SIEMPRE con textContent, nunca con innerHTML.
window.NB = window.NB || {};

(function () {
    const $ = (id) => document.getElementById(id);

    // Métricas del ranking. De momento solo se ve la del infinito; para enseñar otra,
    // ponle visible: true (el servidor ya las calcula todas).
    const METRICS = [
        { id: 'endless_score', tab: 'lb.tab.endless', head: 'lb.score', extra: true, visible: true },
        { id: 'total_kills', tab: 'lb.tab.kills', head: 'lb.kills', visible: false },
        { id: 'total_bosses_killed', tab: 'lb.tab.bosses', head: 'lb.bosses', visible: false },
        { id: 'total_victories', tab: 'lb.tab.victories', head: 'lb.victories', visible: false },
        { id: 'total_damage_dealt', tab: 'lb.tab.damage', head: 'lb.damage', visible: false },
        { id: 'total_coins_earned', tab: 'lb.tab.coins', head: 'lb.coins', visible: false },
    ];
    const TOP = 10;

    let current = METRICS[0];
    let seq = 0;   // descarta respuestas viejas si se cambia de pestaña o de pantalla

    function localBest() {
        let score = 0, wave = 0;
        try {
            score = parseInt(localStorage.getItem('survivalArcHighScore') || '0', 10) || 0;
            wave = parseInt(localStorage.getItem('survivalArcHighWave') || '0', 10) || 0;
        } catch (e) { /* almacenamiento bloqueado */ }
        return { score, wave };
    }

    function renderLocal() {
        const b = localBest();
        $('user-best-score').textContent = b.score.toLocaleString();
        $('user-best-wave').textContent = b.wave ? t('lb.localWave', { n: b.wave }) : t('lb.noRuns');
    }

    function renderTabs() {
        const tabs = $('lb-tabs');
        tabs.innerHTML = '';
        const visible = METRICS.filter(m => m.visible);
        tabs.classList.toggle('hidden', visible.length < 2);   // con una sola métrica no hacen falta
        for (const m of visible) {
            const b = document.createElement('button');
            b.className = 'lb-tab' + (m === current ? ' active' : '');
            b.textContent = t(m.tab);
            b.onclick = () => { current = m; render(); };
            tabs.appendChild(b);
        }
    }

    function status(key) {
        $('lb-status').textContent = key ? t(key) : '';
        $('lb-status').classList.toggle('hidden', !key);
    }

    // Una fila de la tabla: posición, nombre, oleada y valor (todo con textContent)
    function row(entry, isMe) {
        const tr = document.createElement('tr');
        if (isMe) tr.className = 'lb-me-row';
        const cells = [
            '#' + entry.rank,
            String(entry.username || ''),
            current.extra && entry.extra ? String(entry.extra) : '—',
            Number(entry.value || 0).toLocaleString(),
        ];
        for (const text of cells) {
            const td = document.createElement('td');
            td.textContent = text;
            tr.appendChild(td);
        }
        return tr;
    }

    async function render() {
        const my = ++seq;
        NB.applyTexts($('leaderboard'));
        renderLocal();

        // Sin cuentas (AUTH_ENABLED = false o sin librería): solo el récord local
        if (!NB.net || !NB.net.enabled) { $('lb-global').classList.add('hidden'); return; }
        $('lb-global').classList.remove('hidden');
        renderTabs();
        $('lb-value-head').textContent = t(current.head);

        const logged = NB.Auth && NB.Auth.isLoggedIn();
        $('lb-invite').classList.toggle('hidden', !!logged);
        $('lb-table').classList.add('hidden');
        $('lb-rows').innerHTML = '';
        $('lb-me').innerHTML = '';
        $('lb-me-wrap').classList.add('hidden');

        if (!NB.net.isOnlineAvailable()) { status('lb.offline'); return; }
        status('lb.loading');

        const [top, mine] = await Promise.all([
            NB.net.rpc('get_leaderboard', { p_metric: current.id, p_limit: TOP }),
            logged ? NB.net.rpc('get_my_rank', { p_metric: current.id }) : Promise.resolve({ data: null }),
        ]);
        if (my !== seq) return;

        if (top.error) { status(NB.net.isNetworkError(top.error) ? 'lb.offline' : 'lb.error'); return; }
        const list = Array.isArray(top.data) ? top.data : [];
        if (list.length === 0) { status('lb.empty'); return; }
        status(null);

        const me = mine && !mine.error ? mine.data : null;
        const myName = me ? String(me.username).toLowerCase() : null;
        let meInTop = false;
        for (const entry of list) {
            const isMe = myName !== null && String(entry.username).toLowerCase() === myName;
            if (isMe) meInTop = true;
            $('lb-rows').appendChild(row(entry, isMe));
        }
        // Tu posición aunque no estés en el top 10
        if (me && !meInTop) {
            $('lb-me').appendChild(row(me, true));
            $('lb-me-wrap').classList.remove('hidden');
        }
        $('lb-table').classList.remove('hidden');
    }

    function init() {
        $('btn-lb-login').addEventListener('click', () => { if (NB.AuthUI) NB.AuthUI.open('register'); });
        // Al iniciar o cerrar sesión con la pantalla abierta, se vuelve a pedir el ranking
        if (NB.Auth) NB.Auth.onChange(() => { if (!$('leaderboard').classList.contains('hidden')) render(); });
    }

    NB.LeaderboardUI = { init, render, METRICS };
})();
