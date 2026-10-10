// ── Textos EN/ES ─────────────────────────────────────────────────────────────
// Uso: t('clave') o t('clave', { n: 3 }) para sustituir {n} en el texto.
// Si falta una clave en el idioma actual, se usa la inglesa; si tampoco existe, se muestra la clave.
window.NB = window.NB || {};

(function () {
    const TEXTS = {
        en: {
            // Subida de nivel y pausa
            'levelup.title': '✨ Level {n}!',
            'levelup.subtitle': 'Choose a skill',
            'pause.powers': 'Your Skills',
            'pause.none': 'No skills yet',

            // Rarezas
            'rarity.common': 'Common',
            'rarity.rare': 'Rare',
            'rarity.epic': 'Epic',

            // Habilidades comunes
            'skill.dmg.name': 'Heavy Ammo',
            'skill.dmg.desc': '+20% damage',
            'skill.spd.name': 'Agility',
            'skill.spd.desc': '+10% movement speed',
            'skill.rapid.name': 'Rapid Fire',
            'skill.rapid.desc': 'Shoot 15% faster',
            'skill.hp.name': 'Vitality',
            'skill.hp.desc': '+20% max HP and heal a bit',
            'skill.pierce.name': 'Piercing',
            'skill.pierce.desc': 'Bullets go through +1 enemy',
            'skill.vamp.name': 'Vampirism',
            'skill.vamp.desc': 'Heal 1% of max HP per kill',
            'skill.magnet.name': 'Magnetism',
            'skill.magnet.desc': 'Pick up XP from further away',
            'skill.armor.name': 'Stone Skin',
            'skill.armor.desc': 'Take 8% less damage',
            'skill.exp.name': 'Wisdom',
            'skill.exp.desc': '+20% experience',
            'skill.heal.name': 'Patch Up',
            'skill.heal.desc': 'Heal 35% of max HP',

            // Habilidades raras
            'skill.diag.name': 'Diagonal Shot',
            'skill.diag.desc': '+2 bullets at 45°',
            'skill.rear.name': 'Rear Shot',
            'skill.rear.desc': '+1 bullet backwards',
            'skill.side.name': 'Side Shot',
            'skill.side.desc': '+2 bullets to the sides',
            'skill.wall.name': 'Bouncy Walls',
            'skill.wall.desc': 'Bullets bounce off walls once more',
            'skill.crit.name': 'Critical Eye',
            'skill.crit.desc': '+15% chance to deal x2 damage',
            'skill.fire.name': 'Fire Rounds',
            'skill.fire.desc': 'Hits burn enemies for 2 s',
            'skill.ice.name': 'Frost Rounds',
            'skill.ice.desc': 'Hits slow enemies down',
            'skill.poison.name': 'Venom Rounds',
            'skill.poison.desc': 'Hits poison forever (stacks x3)',
            'skill.lvlheal.name': 'Second Wind',
            'skill.lvlheal.desc': 'Heal 10% of max HP on each level up',

            // Habilidades épicas
            'skill.front.name': 'Front Arrow +1',
            'skill.front.desc': '+1 parallel bullet, but -15% damage',
            'skill.ricochet.name': 'Ricochet',
            'skill.ricochet.desc': 'Bullets jump to another enemy (-30% dmg)',
            'skill.lightning.name': 'Chain Lightning',
            'skill.lightning.desc': 'Hits zap +1 nearby enemy (40% dmg)',
            'skill.blades.name': 'Orbit Blades',
            'skill.blades.desc': '+1 blade spinning around you',
            'skill.shield.name': 'Energy Shield',
            'skill.shield.desc': 'Blocks one hit, recharges over time',

            // Habilidad inicial gratis (mundos 2 en adelante)
            'levelup.bonus': '🎁 Starting skill',
            'levelup.bonusSub': 'Pick a free skill for this world',

            // Sinergias
            'synergy.banner': '🔗 SYNERGY: {name}!',
            'synergy.tag': '🔗 {name}',
            'synergy.plague.name': 'Plague',
            'synergy.plague.desc': 'Poisoned or burning enemies spread poison when they die',
            'synergy.superconductor.name': 'Superconductor',
            'synergy.superconductor.desc': 'Lightning jumps once more and deals x2 to slowed enemies',
            'synergy.thermal.name': 'Thermal Shock',
            'synergy.thermal.desc': 'Hitting a burning, slowed enemy makes it explode',
            'synergy.pinball.name': 'Pinball',
            'synergy.pinball.desc': 'Every bounce adds +15% damage instead of losing it',
            'synergy.sniper.name': 'Sniper',
            'synergy.sniper.desc': 'Critical hits pierce without using up piercing',
            'synergy.bulwark.name': 'Bulwark',
            'synergy.bulwark.desc': 'When your shield breaks, blades spin wider and faster for 3 s',

            // HUD de la partida
            'hud.lvl': 'Lvl',
            'hud.wave': 'Wave',
            'hud.stage': 'Stage',
            'hud.score': 'Score',
            'hud.coins': 'coins',

            // Avisos de jefe de los mundos
            'boss.traffic_light': '⚠ Traffic Light',
            'boss.mainframe': '⚠ MAINFRAME ONLINE',
            'boss.mother_slime': '⚠ Mother Slime',
            'boss.sludge_king': '⚠ THE SLUDGE KING RISES',
            'boss.twin_core': '⚠ Twin Cores',
            'boss.the_core': '☠ THE CORE AWAKENS ☠',
            'boss.core_phase2': '⚠ The Core calls its Lancers',
            'boss.core_phase3': '🔥 The arena is burning!',
            'boss.fracture': '⚠ THE FRACTURE',
            'boss.legacy_superboss': '☠ SUPERBOSS INCOMING ☠',
            'boss.legacy_boss': '⚠ BOSS INCOMING',
            'boss.legacy_miniboss': '⚠ Miniboss',

            // Infinito: The Rift
            'endless.title': '♾️ The Rift',
            'endless.name': 'The Rift',
            'endless.desc': 'Endless waves through every world. Rift creatures appear as you go deeper.',
            'biome.1': '☣️ Entering Toxic Sewers',
            'biome.2': '🔥 Entering Crimson Core',
            'biome.3': '🌀 Welcome to THE RIFT',

            // Selección de mundo
            'worlds.title': 'Choose your world',
            'worlds.back': '← Shop',
            'worlds.subtitle': 'Clear every stage and beat the boss to unlock the next one',
            'worlds.num': 'World {n}',
            'worlds.meta': '{n} stages · final {boss}',
            'worlds.boss': 'boss',
            'worlds.superboss': 'superboss',
            'worlds.locked': '🔒 Clear {name} to unlock',
            'worlds.cleared': '✓ Cleared · {coins} 💰 per clear',
            'worlds.best': 'Best: stage {stage}/{total}',
            'worlds.first': 'First clear: {coins} 💰 + chest',
            'worlds.extra': 'Extra mode',
            'worlds.record': 'Record: {score}',
            'world.1.desc': 'Drones and system glitches. Learn to read the warnings and keep moving.',
            'world.2.desc': 'Slimes, acid and rats. The floor itself becomes your enemy.',
            'world.3.desc': 'Enemies that shield, heal and charge. Choose your targets wisely.',
        },
        es: {
            'levelup.title': '✨ ¡Nivel {n}!',
            'levelup.subtitle': 'Elige una habilidad',
            'pause.powers': 'Tus habilidades',
            'pause.none': 'Aún no tienes habilidades',

            'rarity.common': 'Común',
            'rarity.rare': 'Rara',
            'rarity.epic': 'Épica',

            'skill.dmg.name': 'Munición pesada',
            'skill.dmg.desc': '+20% de daño',
            'skill.spd.name': 'Agilidad',
            'skill.spd.desc': '+10% de velocidad',
            'skill.rapid.name': 'Fuego rápido',
            'skill.rapid.desc': 'Disparas un 15% más rápido',
            'skill.hp.name': 'Vitalidad',
            'skill.hp.desc': '+20% de vida máxima y te cura un poco',
            'skill.pierce.name': 'Perforación',
            'skill.pierce.desc': 'Las balas atraviesan +1 enemigo',
            'skill.vamp.name': 'Vampirismo',
            'skill.vamp.desc': 'Cura un 1% de la vida máxima por baja',
            'skill.magnet.name': 'Magnetismo',
            'skill.magnet.desc': 'Recoges la XP desde más lejos',
            'skill.armor.name': 'Piel de piedra',
            'skill.armor.desc': 'Recibes un 8% menos de daño',
            'skill.exp.name': 'Sabiduría',
            'skill.exp.desc': '+20% de experiencia',
            'skill.heal.name': 'Parche',
            'skill.heal.desc': 'Cura un 35% de la vida máxima',

            'skill.diag.name': 'Disparo diagonal',
            'skill.diag.desc': '+2 balas a 45°',
            'skill.rear.name': 'Disparo trasero',
            'skill.rear.desc': '+1 bala hacia atrás',
            'skill.side.name': 'Disparos laterales',
            'skill.side.desc': '+2 balas hacia los lados',
            'skill.wall.name': 'Paredes elásticas',
            'skill.wall.desc': 'Las balas rebotan una vez más en las paredes',
            'skill.crit.name': 'Ojo crítico',
            'skill.crit.desc': '+15% de probabilidad de hacer daño x2',
            'skill.fire.name': 'Balas de fuego',
            'skill.fire.desc': 'Los impactos queman durante 2 s',
            'skill.ice.name': 'Balas de hielo',
            'skill.ice.desc': 'Los impactos ralentizan',
            'skill.poison.name': 'Balas de veneno',
            'skill.poison.desc': 'Envenenan para siempre (se acumula x3)',
            'skill.lvlheal.name': 'Segundo aire',
            'skill.lvlheal.desc': 'Cura un 10% de la vida máxima al subir de nivel',

            'skill.front.name': 'Flecha frontal +1',
            'skill.front.desc': '+1 bala paralela, pero -15% de daño',
            'skill.ricochet.name': 'Rebote',
            'skill.ricochet.desc': 'Las balas saltan a otro enemigo (-30% de daño)',
            'skill.lightning.name': 'Rayo en cadena',
            'skill.lightning.desc': 'Los impactos electrocutan a +1 enemigo cercano (40% de daño)',
            'skill.blades.name': 'Cuchillas orbitales',
            'skill.blades.desc': '+1 cuchilla girando a tu alrededor',
            'skill.shield.name': 'Escudo de energía',
            'skill.shield.desc': 'Bloquea un golpe y se recarga con el tiempo',

            'levelup.bonus': '🎁 Habilidad inicial',
            'levelup.bonusSub': 'Elige una habilidad gratis para este mundo',

            'synergy.banner': '🔗 SINERGIA: ¡{name}!',
            'synergy.tag': '🔗 {name}',
            'synergy.plague.name': 'Plaga',
            'synergy.plague.desc': 'Los enemigos envenenados o quemados contagian el veneno al morir',
            'synergy.superconductor.name': 'Superconductor',
            'synergy.superconductor.desc': 'El rayo salta una vez más y hace x2 a los enemigos ralentizados',
            'synergy.thermal.name': 'Choque térmico',
            'synergy.thermal.desc': 'Golpear a un enemigo quemado y ralentizado lo hace estallar',
            'synergy.pinball.name': 'Pinball',
            'synergy.pinball.desc': 'Cada rebote suma +15% de daño en vez de restarlo',
            'synergy.sniper.name': 'Francotirador',
            'synergy.sniper.desc': 'Los críticos atraviesan sin gastar perforación',
            'synergy.bulwark.name': 'Baluarte',
            'synergy.bulwark.desc': 'Al romperse el escudo, las cuchillas giran más lejos y más rápido 3 s',

            'hud.lvl': 'Nv',
            'hud.wave': 'Oleada',
            'hud.stage': 'Fase',
            'hud.score': 'Puntos',
            'hud.coins': 'monedas',

            'boss.traffic_light': '⚠ Semáforo',
            'boss.mainframe': '⚠ MAINFRAME EN LÍNEA',
            'boss.mother_slime': '⚠ Madre Slime',
            'boss.sludge_king': '⚠ EL REY DEL LODO EMERGE',
            'boss.twin_core': '⚠ Núcleos Gemelos',
            'boss.the_core': '☠ EL NÚCLEO DESPIERTA ☠',
            'boss.core_phase2': '⚠ El Núcleo llama a sus Lancers',
            'boss.core_phase3': '🔥 ¡La arena arde!',
            'boss.fracture': '⚠ LA FRACTURA',
            'boss.legacy_superboss': '☠ SE ACERCA UN SUPERJEFE ☠',
            'boss.legacy_boss': '⚠ SE ACERCA UN JEFE',
            'boss.legacy_miniboss': '⚠ Minijefe',

            'endless.title': '♾️ The Rift',
            'endless.name': 'The Rift',
            'endless.desc': 'Oleadas sin fin por todos los mundos. Cuanto más avanzas, más criaturas de la grieta aparecen.',
            'biome.1': '☣️ Entrando en Toxic Sewers',
            'biome.2': '🔥 Entrando en Crimson Core',
            'biome.3': '🌀 Bienvenido a THE RIFT',

            'worlds.title': 'Elige tu mundo',
            'worlds.back': '← Tienda',
            'worlds.subtitle': 'Supera todas las fases y vence al jefe para desbloquear el siguiente',
            'worlds.num': 'Mundo {n}',
            'worlds.meta': '{n} fases · {boss} final',
            'worlds.boss': 'jefe',
            'worlds.superboss': 'superjefe',
            'worlds.locked': '🔒 Supera {name} para desbloquearlo',
            'worlds.cleared': '✓ Superado · {coins} 💰 por partida',
            'worlds.best': 'Mejor: fase {stage}/{total}',
            'worlds.first': 'Primera vez: {coins} 💰 + cofre',
            'worlds.extra': 'Modo extra',
            'worlds.record': 'Récord: {score}',
            'world.1.desc': 'Drones y fallos de sistema. Aprende a leer los avisos y no dejes de moverte.',
            'world.2.desc': 'Slimes, ácido y ratas. El propio suelo se vuelve tu enemigo.',
            'world.3.desc': 'Enemigos que protegen, curan y cargan. Elige bien a quién disparar.',
        },
    };

    // Por ahora el juego sale en inglés salvo que se haya guardado otro idioma
    // (el selector de idioma llegará cuando el resto de textos estén migrados)
    let lang = 'en';
    try {
        const saved = localStorage.getItem('nb_lang');
        if (saved && TEXTS[saved]) lang = saved;
    } catch (e) { /* almacenamiento bloqueado */ }

    function t(key, vars) {
        let text = (TEXTS[lang] && TEXTS[lang][key]) || TEXTS.en[key] || key;
        if (vars) {
            for (const k in vars) text = text.split('{' + k + '}').join(vars[k]);
        }
        return text;
    }

    function setLang(newLang) {
        if (!TEXTS[newLang]) return;
        lang = newLang;
        try { localStorage.setItem('nb_lang', newLang); } catch (e) { /* almacenamiento bloqueado */ }
    }

    NB.t = t;
    NB.setLang = setLang;
    NB.getLang = () => lang;
    window.t = t;
})();
