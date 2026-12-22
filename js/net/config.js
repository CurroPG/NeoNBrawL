// ── Configuración de red (Supabase) ──────────────────────────────────────────
// La URL y la clave publicable son públicas por diseño: la seguridad está en las políticas RLS
// y en las funciones del servidor (submit_run, save_progress...). La service_role key NUNCA va aquí.
// AUTH_ENABLED = false apaga todo lo de cuentas: el juego funciona solo como invitado
// (así irá la versión de CrazyGames, que usará su propio SDK para las cuentas).
window.NB = window.NB || {};

NB.NET_CONFIG = {
    SUPABASE_URL: 'https://zuqoejfpkoblvejrbzwh.supabase.co',
    SUPABASE_ANON_KEY: 'sb_publishable_BDGFiN2k5LxaDEpjQGnUjQ_JRN3Uxeq',
    AUTH_ENABLED: true,
    // Adónde lleva el enlace del email de confirmación cuando se juega con doble clic (file://).
    // Desde la web se vuelve a la misma página. Debe estar en las «Redirect URLs» de Supabase.
    SITE_URL: 'https://survival-game-two.vercel.app/',
    REQUEST_TIMEOUT_MS: 10000,   // tiempo máximo de cada llamada antes de darla por fallida
};
