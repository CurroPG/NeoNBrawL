// ── Imágenes del juego ───────────────────────────────────────────────────────
// Salen de public/ y se preparan con tools/procesar_imagenes.py (fondo quitado, recortadas y
// reducidas) en public/procesado/. Se cargan con <img>, que sí funciona desde file://.
// Si una imagen no carga, el juego sigue funcionando con sus colores y formas de siempre.
window.NB = window.NB || {};

(function () {
    const BASE = 'public/procesado/';
    const PATHS = {
        ...NB.ART_PATHS,
        // Iconos de mundo
        'world.neon': 'iconos/neon.png',
        'world.toxic': 'iconos/toxic.png',
        'world.crimson': 'iconos/lava.png',
        'world.endless': 'iconos/endless.png',
        // Suelos (mosaicos que se repiten)
        'floor.neon': 'suelos/neon.jpg',
        'floor.toxic': 'suelos/toxic.jpg',
        'floor.crimson': 'suelos/crimson.jpg',
        'floor.endless': 'suelos/endless.jpg',
        // Iconos del HUD y de las pantallas
        'hud.coin': 'hud/coin.png',
        'hud.star': 'hud/star.png',
        'hud.medal': 'hud/medal.png',
        'hud.map': 'hud/map.png',
        'hud.trophy': 'hud/trophy.png',
        'hud.broken_heart': 'hud/broken_heart.png',
        // Arte de las cartas de habilidad
        'card.agility': 'cartas/agility.jpg',
        'card.perforacion': 'cartas/perforacion.jpg',
    };

    // Precarga: así los suelos ya están listos cuando empieza la partida
    const images = {};
    for (const key in PATHS) {
        const img = new Image();
        img.src = BASE + PATHS[key];
        images[key] = img;
    }

    NB.Assets = {
        has: key => Object.hasOwn(PATHS, key),
        url: key => BASE + PATHS[key],
        // La imagen si ya ha cargado bien; si no, null (y quien la usa dibuja su versión sin imagen)
        get: key => {
            const img = images[key];
            return img && img.complete && img.naturalWidth > 0 ? img : null;
        },
        // <img> para meter en innerHTML (rutas fijas del juego, nada viene del usuario)
        icon: (key, cls) => `<img class="${cls || 'ui-icon'}" src="${BASE + PATHS[key]}" alt="" draggable="false">`,
    };
})();
