// ── Guardado en la nube (NB.CloudSave) ───────────────────────────────────────
// Con sesión, el progreso (meta) se guarda en local y en la nube (save_progress), agrupando
// cambios: como mucho una subida cada pocos segundos. Cada guardado de la nube tiene una
// revisión; si otro dispositivo guardó entretanto, el jugador elige qué progreso conservar.
//
// Guardados en este dispositivo:
//   survival_meta            → progreso de invitado. Con sesión NO se toca nunca.
//   survival_meta_u_<id>     → copia local del progreso de cada cuenta.
//   nb_cloud_u_<id>          → { rev, dirty }: revisión de la nube de esa copia y si hay cambios sin subir.
//
// Regla de oro: nunca se borra un guardado sin que el jugador lo haya elegido.
window.NB = window.NB || {};

(function () {
    const UPLOAD_DELAY = 3000;     // agrupa los cambios de unos segundos en una sola subida
    const RETRY_DELAY = 30000;     // sin conexión, cada cuánto se reintenta
    const userKey = (uid) => 'survival_meta_u_' + uid;
    const stateKey = (uid) => 'nb_cloud_u_' + uid;

    let uid = null;                // cuenta con la sesión iniciada (null = invitado)
    let st = null;                 // { rev, dirty } de esa cuenta
    let status = 'idle';           // idle (invitado) | pending | synced | offline
    let uploadTimer = null;
    let retryTimer = null;
    let uploading = false;
    let reconciling = false;
    let choosing = false;          // el diálogo de elegir progreso está abierto o esperando
    let saveSeq = 0;               // cuenta los guardados locales (para saber si hubo cambios durante una subida)

    // ── Utilidades ───────────────────────────────────────────────────────────
    function readJSON(key) {
        try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
    }
    function writeJSON(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* bloqueado */ }
    }
    function saveState() { if (uid) writeJSON(stateKey(uid), st); }

    // JSON con las claves ordenadas: jsonb de Postgres no conserva el orden de las claves
    function stableStringify(v) {
        if (Array.isArray(v)) return '[' + v.map(stableStringify).join(',') + ']';
        if (v && typeof v === 'object') {
            return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + stableStringify(v[k])).join(',') + '}';
        }
        return JSON.stringify(v === undefined ? null : v);
    }
    function sameProgress(a, b) {
        return stableStringify(NB.Meta.normalize(a)) === stableStringify(NB.Meta.normalize(b));
    }
    // Un progreso «vacío» (nunca jugado) no merece preguntar nada
    function isEmpty(d) {
        return !d || typeof d !== 'object' || Object.keys(d).length === 0 ||
            (!d.hasPlayed && !(d.money > 0) && !(d.worldsCleared > 0));
    }

    function setStatus(s) {
        status = s;
        if (NB.AuthUI) NB.AuthUI.renderSync();
    }

    const runActive = () => typeof window.isRunActive === 'function' && window.isRunActive();
    const sleep = (ms) => new Promise(r => setTimeout(r, ms));

    // ── Lectura de la nube ───────────────────────────────────────────────────
    // Devuelve { data, revision } o null si no se ha podido leer (sin conexión).
    async function fetchCloud() {
        if (!NB.net.isOnlineAvailable() || !uid) return null;
        try {
            const { data, error } = await NB.net.client.from('saves').select('data, revision').eq('user_id', uid).maybeSingle();
            if (!error && data) return { data: data.data || {}, revision: Number(data.revision) || 0 };
            if (error && NB.net.isNetworkError(error)) return null;
        } catch (e) { return null; }
        // Sin permiso de lectura directa: se pregunta a save_progress con una revisión imposible.
        // Responde «conflicto» con los datos del servidor y no escribe nada.
        const { data, error } = await NB.net.rpc('save_progress', {
            p_data: {}, p_expected_revision: -1, p_save_version: NB.Meta.SAVE_VERSION, p_force: false,
        });
        if (error || !data || !data.conflict) return null;
        return { data: data.server_data || {}, revision: Number(data.server_revision) || 0 };
    }

    // ── Aplicar un progreso a la cuenta ──────────────────────────────────────
    function applyCloud(cloud) {
        NB.Meta.use(userKey(uid), cloud.data);
        st = { rev: cloud.revision, dirty: false };
        saveState();
        setStatus('synced');
    }

    function applyLocal(data, cloudRevision) {
        NB.Meta.use(userKey(uid), data);
        st = { rev: cloudRevision, dirty: true };
        saveState();
        scheduleUpload(0);
    }

    // ── Diálogo para elegir progreso ─────────────────────────────────────────
    function describe(d) {
        const n = NB.Meta.normalize(d);
        return t('save.info', {
            coins: (n.money || 0).toLocaleString(),
            worlds: n.worldsCleared || 0,
            total: NB.Meta.worldCount(),
            items: (n.inventory || []).length,
        });
    }

    // Pregunta qué progreso conservar. reason: 'login' | 'conflict'. Devuelve 'local' o 'cloud'.
    async function askChoice(localData, cloudData, reason) {
        // Nunca en mitad de una partida: se espera a que termine
        while (runActive()) await sleep(1000);
        const overlay = document.getElementById('save-choice-overlay');
        NB.applyTexts(overlay);
        document.getElementById('save-choice-text').textContent = t(reason === 'conflict' ? 'save.conflictText' : 'save.loginText');
        document.getElementById('save-local-info').textContent = describe(localData);
        document.getElementById('save-cloud-info').textContent = describe(cloudData);
        overlay.classList.remove('hidden');
        return new Promise(resolve => {
            const done = (choice) => {
                overlay.classList.add('hidden');
                document.getElementById('btn-save-local').onclick = null;
                document.getElementById('btn-save-cloud').onclick = null;
                resolve(choice);
            };
            document.getElementById('btn-save-local').onclick = () => done('local');
            document.getElementById('btn-save-cloud').onclick = () => done('cloud');
        });
    }

    async function resolveConflict(localData, cloud, reason) {
        choosing = true;
        setStatus('pending');
        try {
            const choice = await askChoice(localData, cloud.data, reason);
            if (!uid) return;   // se cerró la sesión mientras tanto
            if (choice === 'cloud') applyCloud(cloud);
            // En un conflicto, «este dispositivo» es el progreso actual (pudo cambiar mientras se elegía)
            else applyLocal(reason === 'conflict' ? NB.Meta.get() : localData, cloud.revision);
        } finally {
            choosing = false;
        }
    }

    // ── Sincronización al iniciar sesión (o al recuperar la conexión) ────────
    async function reconcile() {
        if (!uid || reconciling || choosing) return;
        reconciling = true;
        try {
            const cloud = await fetchCloud();
            if (!uid) return;
            if (!cloud) { setStatus('offline'); scheduleRetry(); return; }
            const cached = readJSON(userKey(uid));
            const known = cached && st && st.rev != null;

            if (known) {
                // Este dispositivo ya conocía la cuenta
                if (cloud.revision === st.rev) {
                    if (st.dirty) scheduleUpload(0); else setStatus('synced');
                } else if (!st.dirty || sameProgress(cached, cloud.data)) {
                    applyCloud(cloud);   // otro dispositivo guardó y aquí no hay cambios: se coge la nube
                } else {
                    await resolveConflict(cached, cloud, 'conflict');
                }
                return;
            }

            // Primera vez de esta cuenta en este dispositivo
            const local = cached || readJSON(NB.Meta.GUEST_KEY);
            if (cloud.revision === 0 || isEmpty(cloud.data)) {
                // Nube vacía: se sube el progreso local (el de invitado, en una cuenta nueva)
                applyLocal(local || {}, cloud.revision);
            } else if (isEmpty(local) || sameProgress(local, cloud.data)) {
                applyCloud(cloud);
            } else {
                await resolveConflict(local, cloud, 'login');
            }
        } finally {
            reconciling = false;
        }
    }

    // ── Subida ───────────────────────────────────────────────────────────────
    function scheduleUpload(delay) {
        if (!uid) return;
        if (uploadTimer && delay > 0) return;   // ya hay una subida en camino: se agrupa
        clearTimeout(uploadTimer);
        uploadTimer = setTimeout(() => { uploadTimer = null; upload(); }, delay == null ? UPLOAD_DELAY : delay);
    }
    function scheduleRetry() {
        clearTimeout(retryTimer);
        retryTimer = setTimeout(() => {
            retryTimer = null;
            if (!uid) return;
            if (st && st.rev != null && readJSON(userKey(uid))) {
                if (st.dirty) upload(); else reconcile();
            } else {
                reconcile();
            }
        }, RETRY_DELAY);
    }

    async function upload() {
        if (!uid || !st || !st.dirty || uploading || reconciling || choosing) return;
        if (st.rev == null) { reconcile(); return; }
        if (!NB.net.isOnlineAvailable()) { setStatus('offline'); scheduleRetry(); return; }
        uploading = true;
        setStatus('pending');
        const seqAtStart = saveSeq;
        const myUid = uid;
        try {
            const { data, error } = await NB.net.rpc('save_progress', {
                p_data: JSON.parse(JSON.stringify(NB.Meta.get())),
                p_expected_revision: st.rev,
                p_save_version: NB.Meta.SAVE_VERSION,
                p_force: false,
            });
            if (uid !== myUid) return;
            if (error || !data) {
                if (error && !NB.net.isNetworkError(error)) console.warn('save_progress:', error.message);
                setStatus('offline');
                scheduleRetry();
                return;
            }
            if (data.ok) {
                st.rev = Number(data.revision);
                if (saveSeq === seqAtStart) st.dirty = false;   // si hubo cambios durante la subida, quedan pendientes
                saveState();
                setStatus(st.dirty ? 'pending' : 'synced');
                if (st.dirty) scheduleUpload();
            } else if (data.conflict) {
                // Otro dispositivo guardó antes que este
                const cloud = { data: data.server_data || {}, revision: Number(data.server_revision) || 0 };
                uploading = false;
                if (sameProgress(NB.Meta.get(), cloud.data)) applyCloud(cloud);
                else await resolveConflict(NB.Meta.get(), cloud, 'conflict');
            }
        } finally {
            uploading = false;
        }
    }

    // ── Enganches con el resto del juego ─────────────────────────────────────
    // main.js llama a esto en cada saveMeta()
    function onLocalSave() {
        if (!uid || !st) return;
        saveSeq++;
        if (!st.dirty) { st.dirty = true; saveState(); }
        if (status !== 'offline') setStatus('pending');
        scheduleUpload();
    }

    async function startSession(newUid) {
        uid = newUid;
        st = readJSON(stateKey(uid)) || { rev: null, dirty: false };
        // Si este dispositivo ya tenía la copia de esta cuenta, se usa ya (luego se compara con la nube)
        if (readJSON(userKey(uid))) NB.Meta.use(userKey(uid));
        setStatus('pending');
        await reconcile();
    }

    function endSession() {
        clearTimeout(uploadTimer); uploadTimer = null;
        clearTimeout(retryTimer); retryTimer = null;
        uid = null; st = null;
        document.getElementById('save-choice-overlay').classList.add('hidden');
        // Vuelve el progreso de invitado de este dispositivo, tal como estaba
        NB.Meta.use(NB.Meta.GUEST_KEY);
        setStatus('idle');
    }

    // Antes de cerrar sesión, se intenta subir lo pendiente (máximo unos segundos)
    async function beforeSignOut() {
        if (!uid || !st || !st.dirty || choosing) return;
        clearTimeout(uploadTimer); uploadTimer = null;
        await Promise.race([upload(), sleep(5000)]);
    }

    // Al volver a la pestaña, si otro dispositivo guardó y aquí no hay cambios, se coge la nube
    async function pull() {
        if (!uid || !st || st.dirty || st.rev == null || uploading || reconciling || choosing || runActive()) return;
        const cloud = await fetchCloud();
        if (cloud && uid && st && !st.dirty && cloud.revision !== st.rev) applyCloud(cloud);
    }

    function init() {
        if (!NB.Auth || !NB.Auth.enabled || !NB.Meta) return;
        NB.Auth.onChange((user) => {
            if (user && user.id !== uid) {
                if (uid) endSession();
                startSession(user.id);
            } else if (!user && uid) {
                endSession();
            }
        });
        window.addEventListener('online', () => { if (uid) { if (st && st.dirty && st.rev != null) upload(); else reconcile(); } });
        document.addEventListener('visibilitychange', () => {
            if (!uid) return;
            if (document.hidden) { if (st && st.dirty) upload(); }
            else pull();
        });
    }

    NB.CloudSave = {
        init, onLocalSave, beforeSignOut,
        status: () => status,
        isSyncing: () => uploading || reconciling,
    };
})();
