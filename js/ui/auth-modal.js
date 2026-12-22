// ── Interfaz de cuentas (NB.AuthUI) ──────────────────────────────────────────
// Botón «Log in» del menú (o el nombre del jugador con «Log out») y el modal con las pestañas
// Log in / Register. El nombre se comprueba mientras se escribe. Todo texto que viene del
// usuario (nombre) se pone con textContent, nunca con innerHTML.
window.NB = window.NB || {};

(function () {
    const $ = (id) => document.getElementById(id);
    const overlay = $('auth-overlay');
    const bar = $('account-bar');
    let busy = false;
    let nameCheckTimer = null;
    let nameCheckSeq = 0;

    function setError(id, key) {
        $(id).textContent = key ? t(key) : '';
    }

    function showTab(tab) {
        document.querySelectorAll('.auth-tab').forEach(b => b.classList.toggle('active', b.dataset.authTab === tab));
        $('auth-form-login').classList.toggle('hidden', tab !== 'login');
        $('auth-form-register').classList.toggle('hidden', tab !== 'register');
        $('auth-done').classList.add('hidden');
        $('auth-tabs').classList.remove('hidden');
        $('auth-note').classList.remove('hidden');
        setError('auth-login-error', null);
        setError('auth-register-error', null);
        const first = tab === 'login' ? $('auth-login-email') : $('auth-reg-username');
        setTimeout(() => first.focus(), 50);
    }

    function open(tab) {
        if (!NB.Auth || !NB.Auth.enabled) return;
        NB.applyTexts(overlay);
        resetUsernameHint();
        $('auth-reg-password-hint').textContent = t('auth.passwordHint', { n: NB.Auth.MIN_PASSWORD });
        overlay.classList.remove('hidden');
        showTab(tab || 'login');
    }

    function close() {
        if (busy) return;
        overlay.classList.add('hidden');
        $('auth-login-password').value = '';
        $('auth-reg-password').value = '';
    }

    function setBusy(on, button) {
        busy = on;
        button.disabled = on;
        button.classList.toggle('loading', on);
    }

    // ── Comprobación del nombre mientras se escribe ──────────────────────────
    function resetUsernameHint() {
        const hint = $('auth-reg-username-hint');
        hint.textContent = t('auth.usernameHint');
        hint.className = 'auth-hint';
    }
    function setUsernameHint(key, state) {
        const hint = $('auth-reg-username-hint');
        hint.textContent = t(key);
        hint.className = 'auth-hint ' + (state || '');
    }

    function onUsernameInput() {
        const name = $('auth-reg-username').value.trim();
        clearTimeout(nameCheckTimer);
        const seq = ++nameCheckSeq;
        if (!name) { resetUsernameHint(); return; }
        const bad = NB.Auth.validateUsername(name);
        if (bad) { setUsernameHint(bad, 'bad'); return; }
        setUsernameHint('auth.usernameChecking', '');
        nameCheckTimer = setTimeout(async () => {
            const free = await NB.Auth.usernameAvailable(name);
            if (seq !== nameCheckSeq) return;   // ya se ha escrito otra cosa
            if (free === true) setUsernameHint('auth.usernameFree', 'ok');
            else if (free === false) setUsernameHint('auth.err.usernameTaken', 'bad');
            else setUsernameHint('auth.usernameHint', '');
        }, 400);
    }

    function onPasswordInput() {
        const pw = $('auth-reg-password').value;
        const hint = $('auth-reg-password-hint');
        hint.textContent = t('auth.passwordHint', { n: NB.Auth.MIN_PASSWORD });
        hint.className = 'auth-hint ' + (!pw ? '' : (NB.Auth.validatePassword(pw) ? 'bad' : 'ok'));
    }

    // ── Envío de los formularios ─────────────────────────────────────────────
    async function onLogin(ev) {
        ev.preventDefault();
        if (busy) return;
        const email = $('auth-login-email').value.trim();
        const password = $('auth-login-password').value;
        if (!email || !password) { setError('auth-login-error', 'auth.err.missingFields'); return; }
        setError('auth-login-error', null);
        setBusy(true, $('btn-auth-login'));
        const res = await NB.Auth.signIn(email, password);
        setBusy(false, $('btn-auth-login'));
        if (!res.ok) { setError('auth-login-error', res.error); return; }
        close();
    }

    async function onRegister(ev) {
        ev.preventDefault();
        if (busy) return;
        const username = $('auth-reg-username').value.trim();
        const email = $('auth-reg-email').value.trim();
        const password = $('auth-reg-password').value;
        // Errores claros antes de enviar nada
        const bad = NB.Auth.validateUsername(username) || NB.Auth.validateEmail(email) || NB.Auth.validatePassword(password);
        if (bad) { setError('auth-register-error', bad); return; }
        setError('auth-register-error', null);
        setBusy(true, $('btn-auth-register'));
        const res = await NB.Auth.signUp(username, email, password);
        setBusy(false, $('btn-auth-register'));
        if (!res.ok) { setError('auth-register-error', res.error); return; }
        $('auth-reg-password').value = '';
        if (res.needsConfirm) {
            // Hay que confirmar el email antes de poder entrar
            $('auth-form-register').classList.add('hidden');
            $('auth-tabs').classList.add('hidden');
            $('auth-note').classList.add('hidden');
            $('auth-done').classList.remove('hidden');
            $('auth-login-email').value = email;
        } else {
            close();
        }
    }

    // ── Botón de cuenta del menú ─────────────────────────────────────────────
    function renderBar() {
        if (!NB.Auth || !NB.Auth.enabled) { bar.classList.add('hidden'); return; }
        NB.applyTexts(bar);
        bar.classList.remove('hidden');
        const logged = NB.Auth.isLoggedIn();
        $('btn-account-login').classList.toggle('hidden', logged || !NB.Auth.isReady());
        $('account-user').classList.toggle('hidden', !logged);
        $('account-name').textContent = logged ? '👤 ' + NB.Auth.getUsername() : '';
        renderSync();
    }

    // Estado del guardado en la nube junto al nombre (☁️ guardado, ⏳ pendiente, ⚠️ sin conexión)
    function renderSync() {
        const el = $('account-sync');
        const st = NB.CloudSave ? NB.CloudSave.status() : 'idle';
        const icons = { synced: '☁️', pending: '⏳', offline: '⚠️', idle: '' };
        el.textContent = icons[st] || '';
        el.title = st === 'idle' ? '' : t('save.status.' + st);
    }

    function init() {
        if (!NB.Auth || !NB.Auth.enabled) { bar.classList.add('hidden'); return; }
        $('btn-account-login').addEventListener('click', () => open('login'));
        $('btn-account-logout').addEventListener('click', async () => {
            const btn = $('btn-account-logout');
            btn.disabled = true;
            await NB.Auth.signOut();
            btn.disabled = false;
        });
        $('btn-auth-close').addEventListener('click', close);
        $('btn-auth-done').addEventListener('click', () => showTab('login'));
        overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
        overlay.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
        document.querySelectorAll('.auth-tab').forEach(b => b.addEventListener('click', () => showTab(b.dataset.authTab)));
        $('auth-form-login').addEventListener('submit', onLogin);
        $('auth-form-register').addEventListener('submit', onRegister);
        $('auth-reg-username').addEventListener('input', onUsernameInput);
        $('auth-reg-password').addEventListener('input', onPasswordInput);
        NB.Auth.onChange(renderBar);
        renderBar();
    }

    NB.AuthUI = { init, open, close, renderBar, renderSync };
})();
