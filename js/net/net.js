// ── Conexión con Supabase (NB.net) ───────────────────────────────────────────
// Un único cliente compartido. Si la librería no carga (sin conexión, bloqueada) o AUTH_ENABLED
// es false, NB.net.client es null e isOnlineAvailable() devuelve false: el juego sigue como invitado.
// La librería está copiada en lib/ (no se carga de una CDN) para que funcione con file://.
window.NB = window.NB || {};

(function () {
    const cfg = NB.NET_CONFIG || {};

    // Almacenamiento de la sesión: localStorage dentro de try/catch (en iframes puede estar bloqueado).
    // Si falla, la sesión vive solo en memoria mientras la página esté abierta.
    const memory = {};
    const safeStorage = {
        getItem(k) { try { return localStorage.getItem(k); } catch (e) { return k in memory ? memory[k] : null; } },
        setItem(k, v) { try { localStorage.setItem(k, v); } catch (e) { memory[k] = v; } },
        removeItem(k) { try { localStorage.removeItem(k); } catch (e) { delete memory[k]; } },
    };

    let client = null;
    if (cfg.AUTH_ENABLED && window.supabase && typeof window.supabase.createClient === 'function') {
        try {
            client = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
                auth: {
                    storage: safeStorage,
                    storageKey: 'nb_auth',
                    persistSession: true,
                    autoRefreshToken: true,
                    // Al volver del enlace de confirmación del email, la sesión viene en la URL
                    detectSessionInUrl: location.protocol !== 'file:',
                },
            });
        } catch (e) {
            console.warn('Supabase no disponible', e);
            client = null;
        }
    }

    // ¿Se puede usar la red ahora mismo? Todo el juego lo consulta antes de llamar a Supabase.
    function isOnlineAvailable() {
        return !!client && navigator.onLine !== false;
    }

    // ¿El error es de conexión (se puede reintentar) o lo ha rechazado el servidor (no)?
    // Los rechazos de nuestras funciones llegan con código P0001 y el motivo en el mensaje.
    function isNetworkError(error) {
        if (!error) return false;
        if (error.name === 'AbortError' || error.timeout) return true;
        const code = error.code || '';
        if (!code) return true;                         // fetch fallido, sin respuesta del servidor
        if (error.status === 0 || error.status >= 500) return true;
        return false;
    }

    // Llama a una función del servidor con tiempo máximo. Devuelve { data, error } y nunca lanza.
    async function rpc(name, args) {
        if (!isOnlineAvailable()) return { data: null, error: { message: 'offline', offline: true } };
        const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer = setTimeout(() => ctrl && ctrl.abort(), cfg.REQUEST_TIMEOUT_MS || 10000);
        try {
            let q = client.rpc(name, args || {});
            if (ctrl && q.abortSignal) q = q.abortSignal(ctrl.signal);
            const { data, error } = await q;
            return { data, error: error || null };
        } catch (e) {
            return { data: null, error: { message: String(e && e.message || e), name: e && e.name, timeout: e && e.name === 'AbortError' } };
        } finally {
            clearTimeout(timer);
        }
    }

    NB.net = {
        client,
        enabled: !!client,
        isOnlineAvailable,
        isNetworkError,
        rpc,
    };
})();
