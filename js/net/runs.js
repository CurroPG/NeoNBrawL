// ── Envío de partidas (NB.Runs) ──────────────────────────────────────────────
// Con sesión iniciada, cada partida terminada se envía con submit_run. Si falla por red, se guarda
// en una cola en localStorage y se reintenta al volver al menú o al recuperar la conexión.
// Los rechazos del servidor (validación) no se reintentan: la partida se descarta.
// La cola guarda el id del usuario: una partida solo se envía con la cuenta que la jugó.
window.NB = window.NB || {};

(function () {
    const QUEUE_KEY = 'nb_run_queue';
    const MAX_QUEUE = 20;
    // Motivos del servidor que sí se reintentan más tarde (no son trampas, solo «ahora no»)
    const RETRY_LATER = ['too_many_runs', 'not_authenticated'];
    // El servidor exige al menos 4 s por fase: las partidas más cortas no se envían
    const MIN_MS_PER_STAGE = 4000;

    let flushing = false;

    function loadQueue() {
        try {
            const q = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
            return Array.isArray(q) ? q : [];
        } catch (e) { return []; }
    }
    function saveQueue(q) {
        try { localStorage.setItem(QUEUE_KEY, JSON.stringify(q.slice(-MAX_QUEUE))); } catch (e) { /* bloqueado */ }
    }

    function reasonOf(error) {
        return (error && error.message || '').trim();
    }

    // Envía una partida. Devuelve { sent, queued, data } (data trae new_endless_best).
    async function sendOne(payload) {
        const { data, error } = await NB.net.rpc('submit_run', { p_run: payload });
        if (!error) return { ok: true, data };
        const reason = reasonOf(error);
        if (NB.net.isNetworkError(error) || RETRY_LATER.includes(reason)) return { ok: false, retry: true, reason };
        console.warn('Partida rechazada por el servidor:', reason);
        return { ok: false, retry: false, reason };
    }

    // Se llama al terminar cada partida (muerte, victoria o abandono)
    async function submit(payload) {
        if (!payload || !NB.Auth || !NB.Auth.isLoggedIn()) return null;   // invitado: no se envía nada
        if (payload.duration_ms < payload.stage_reached * MIN_MS_PER_STAGE) return null;
        const uid = NB.Auth.getUser().id;
        // Antes, lo pendiente: el orden de las partidas importa para los récords
        await flush();
        if (!NB.net.isOnlineAvailable()) { enqueue(uid, payload); return { queued: true }; }
        const res = await sendOne(payload);
        if (res.ok) return { sent: true, data: res.data };
        if (res.retry) { enqueue(uid, payload); return { queued: true }; }
        return { rejected: true, reason: res.reason };
    }

    function enqueue(uid, payload) {
        const q = loadQueue();
        q.push({ uid, payload, ts: Date.now() });
        saveQueue(q);
    }

    // Reintenta la cola del usuario actual, en orden. Para en el primer fallo de red.
    async function flush() {
        if (flushing || !NB.Auth || !NB.Auth.isLoggedIn() || !NB.net.isOnlineAvailable()) return;
        const uid = NB.Auth.getUser().id;
        let q = loadQueue();
        if (!q.some(it => it.uid === uid)) return;
        flushing = true;
        try {
            for (const item of q.filter(it => it.uid === uid)) {
                const res = await sendOne(item.payload);
                if (res.ok || !res.retry) {
                    q = loadQueue().filter(it => !(it.uid === item.uid && it.ts === item.ts));
                    saveQueue(q);
                } else {
                    break;   // sin conexión o demasiado seguido: se intentará más tarde
                }
            }
        } finally {
            flushing = false;
        }
    }

    function pendingCount() {
        const u = NB.Auth && NB.Auth.getUser();
        return u ? loadQueue().filter(it => it.uid === u.id).length : 0;
    }

    window.addEventListener('online', () => { flush(); });

    NB.Runs = { submit, flush, pendingCount };
})();
