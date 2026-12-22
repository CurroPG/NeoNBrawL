// ── Cuentas (NB.Auth) ────────────────────────────────────────────────────────
// Registro, login, logout y sesión actual con Supabase Auth. Avisa de los cambios de sesión
// con NB.Auth.onChange(fn). Si no hay red o AUTH_ENABLED es false, todo devuelve «invitado».
// Los errores se devuelven como claves de i18n (auth.err.*) para mostrarlos traducidos.
window.NB = window.NB || {};

(function () {
    const USERNAME_RE = /^[A-Za-z0-9_-]{3,16}$/;   // la misma regla que la tabla profiles
    const MIN_PASSWORD = 8;
    const client = NB.net && NB.net.client;

    let user = null;          // usuario de Supabase con sesión, o null (invitado)
    let ready = false;        // ya se sabe si hay sesión guardada
    const listeners = [];

    function emit(event) {
        for (const fn of listeners) {
            try { fn(user, event); } catch (e) { console.error(e); }
        }
    }

    function setUser(u, event) {
        const changed = (u && u.id) !== (user && user.id);
        user = u || null;
        if (changed || event === 'INITIAL') emit(event);
    }

    // Recupera la sesión guardada (sigue con la sesión iniciada al recargar)
    async function init() {
        if (!client) { ready = true; emit('INITIAL'); return; }
        try {
            const { data } = await client.auth.getSession();
            user = data && data.session ? data.session.user : null;
        } catch (e) { user = null; }
        ready = true;
        emit('INITIAL');
        client.auth.onAuthStateChange((event, session) => {
            // Se difiere para no llamar a Supabase dentro de su propio aviso
            setTimeout(() => setUser(session ? session.user : null, event), 0);
        });
    }

    function getUser() { return user; }
    function isLoggedIn() { return !!user; }
    function getUsername() {
        return user ? ((user.user_metadata && user.user_metadata.username) || '') : '';
    }
    function onChange(fn) { listeners.push(fn); }

    // ── Validación local (antes de enviar nada) ──────────────────────────────
    function validateUsername(name) {
        if (!name) return 'auth.err.usernameRequired';
        if (!USERNAME_RE.test(name)) return 'auth.err.usernameFormat';
        return null;
    }
    function validateEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '') ? null : 'auth.err.emailFormat';
    }
    function validatePassword(pw) {
        return (pw || '').length >= MIN_PASSWORD ? null : 'auth.err.passwordShort';
    }

    // ¿Está libre el nombre? true / false, o null si no se ha podido comprobar (sin conexión)
    async function usernameAvailable(name) {
        if (validateUsername(name)) return false;
        const { data, error } = await NB.net.rpc('username_available', { p_username: name });
        if (error) return null;
        return data === true;
    }

    // Traduce los errores de Supabase Auth a claves de i18n
    function authErrorKey(error) {
        if (!error) return 'auth.err.generic';
        const code = error.code || '';
        const msg = (error.message || '').toLowerCase();
        if (error.offline || error.name === 'AuthRetryableFetchError' || error.status === 0 || msg.includes('failed to fetch')) return 'auth.err.network';
        if (code === 'invalid_credentials' || msg.includes('invalid login')) return 'auth.err.invalidCredentials';
        if (code === 'email_not_confirmed' || msg.includes('not confirmed')) return 'auth.err.emailNotConfirmed';
        if (code === 'user_already_exists' || code === 'email_exists' || msg.includes('already registered')) return 'auth.err.emailTaken';
        if (code === 'weak_password') return 'auth.err.passwordWeak';
        if (code === 'email_address_invalid') return 'auth.err.emailFormat';
        if (code.startsWith('over_') || error.status === 429) return 'auth.err.rateLimit';
        // El trigger que crea el perfil falla si el nombre ya existe (carrera entre dos registros)
        if (msg.includes('database error')) return 'auth.err.usernameTaken';
        return 'auth.err.generic';
    }

    // Registro. Devuelve { ok, needsConfirm } o { ok: false, error: 'auth.err.*' }
    async function signUp(username, email, password) {
        const bad = validateUsername(username) || validateEmail(email) || validatePassword(password);
        if (bad) return { ok: false, error: bad };
        if (!NB.net.isOnlineAvailable()) return { ok: false, error: 'auth.err.network' };
        const free = await usernameAvailable(username);
        if (free === false) return { ok: false, error: 'auth.err.usernameTaken' };
        try {
            const options = { data: { username } };
            // El enlace del email vuelve a esta página; con doble clic (file://), a la versión publicada
            if (location.protocol.startsWith('http')) options.emailRedirectTo = location.origin + location.pathname;
            else if (NB.NET_CONFIG.SITE_URL) options.emailRedirectTo = NB.NET_CONFIG.SITE_URL;
            const { data, error } = await client.auth.signUp({ email, password, options });
            if (error) return { ok: false, error: authErrorKey(error) };
            // Con confirmación de email, un email ya registrado devuelve un usuario sin identidades
            if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
                return { ok: false, error: 'auth.err.emailTaken' };
            }
            return { ok: true, needsConfirm: !data.session };
        } catch (e) {
            return { ok: false, error: 'auth.err.network' };
        }
    }

    async function signIn(email, password) {
        if (!email || !password) return { ok: false, error: 'auth.err.missingFields' };
        if (!NB.net.isOnlineAvailable()) return { ok: false, error: 'auth.err.network' };
        try {
            const { data, error } = await client.auth.signInWithPassword({ email, password });
            if (error) return { ok: false, error: authErrorKey(error) };
            setUser(data.user, 'SIGNED_IN');
            return { ok: true };
        } catch (e) {
            return { ok: false, error: 'auth.err.network' };
        }
    }

    // Cierra la sesión. Antes deja que el guardado en la nube suba lo pendiente.
    async function signOut() {
        if (!client || !user) return;
        if (NB.CloudSave) await NB.CloudSave.beforeSignOut();
        try { await client.auth.signOut({ scope: 'local' }); } catch (e) { /* sin red: se cierra en local igualmente */ }
        setUser(null, 'SIGNED_OUT');
    }

    NB.Auth = {
        init, getUser, isLoggedIn, getUsername, onChange,
        isReady: () => ready,
        enabled: !!client,
        validateUsername, validateEmail, validatePassword, usernameAvailable,
        signUp, signIn, signOut,
        MIN_PASSWORD,
    };
})();
