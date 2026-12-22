// ── Ajustes del menú (NB.Settings) ───────────────────────────────────────────
// Botón ⚙ arriba a la derecha con un desplegable: sonido y música (los interruptores
// .sound-switch y .music-switch los gestionan js/game/audio.js y js/game/music.js) e idioma.
// Se cierra con Esc, al pulsar fuera o al volver a pulsar el botón.
window.NB = window.NB || {};

(function () {
    const $ = (id) => document.getElementById(id);
    const wrap = $('settings-wrap');
    const trigger = $('btn-settings');
    const panel = $('settings-panel');

    const isOpen = () => !panel.classList.contains('hidden');
    // <html lang> para lectores de pantalla y traductores del navegador
    const setHtmlLang = (lang) => { if (document.documentElement) document.documentElement.lang = lang; };

    function syncLang() {
        const lang = NB.getLang();
        panel.querySelectorAll('.lang-option').forEach(b => {
            const on = b.dataset.lang === lang;
            b.classList.toggle('active', on);
            b.setAttribute('aria-pressed', String(on));
        });
    }

    function open() {
        if (isOpen()) return;
        syncLang();
        panel.classList.remove('hidden');
        trigger.setAttribute('aria-expanded', 'true');
    }

    function close() {
        if (!isOpen()) return;
        panel.classList.add('hidden');
        trigger.setAttribute('aria-expanded', 'false');
    }

    // Cambia el idioma al momento: textos fijos (data-i18n), interruptores, cuenta y novedades.
    // El resto de pantallas se traducen al mostrarse, porque se redibujan cada vez.
    function setLanguage(lang) {
        if (lang === NB.getLang()) return;
        NB.setLang(lang);
        NB.applyTexts(document);
        if (NB.AuthUI && NB.Auth && NB.Auth.enabled) NB.AuthUI.renderBar();
        setHtmlLang(lang);
        syncLang();
    }

    trigger.addEventListener('click', () => {
        if (isOpen()) close(); else open();
        NB.Audio.play('pick');
    });
    panel.querySelectorAll('.lang-option').forEach(b => b.addEventListener('click', () => {
        setLanguage(b.dataset.lang);
        NB.Audio.play('pick');
    }));
    // Pulsar fuera lo cierra (pointerdown sirve para ratón y táctil)
    document.addEventListener('pointerdown', (e) => { if (isOpen() && !wrap.contains(e.target)) close(); });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isOpen()) { e.preventDefault(); close(); trigger.focus(); }
    });

    setHtmlLang(NB.getLang());
    syncLang();
    NB.Settings = { open, close, isOpen };
})();
