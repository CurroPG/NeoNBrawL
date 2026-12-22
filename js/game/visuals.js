// Renderizado de sprites original de Neon Brawl.
// No modifica posiciones, radios de colisión, velocidades, daño ni IA.
// Todas las imágenes se precargan con assets.js; el juego conserva sus dibujos
// anteriores como fallback si los archivos no han terminado de cargar.
window.NB = window.NB || {};
(function () {
    const TAU = Math.PI * 2;
    const motionSetting = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const reduced = () => !!motionSetting?.matches;
    function sprite(ctx, key, x, y, size, angle = 0, options = {}) {
        const image = NB.Assets.get(key);
        if (!image) return false;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle || 0);
        ctx.scale(options.sx || 1, options.sy || 1);
        ctx.globalAlpha *= options.alpha == null ? 1 : options.alpha;
        if (options.glow && !reduced()) {
            ctx.shadowColor = options.color || '#9f8cff';
            ctx.shadowBlur = options.glow;
        }
        ctx.drawImage(image, -size / 2, -size / 2, size, size);
        ctx.restore();
        return true;
    }
    function ring(ctx, x, y, r, color, width = 2, alpha = 1) {
        ctx.save();
        ctx.globalAlpha *= alpha;
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
        ctx.restore();
    }
    function hero(ctx, x, y, r, skin, angle, glow) {
        const key = 'hero.' + (skin.id || (skin.color === '#22c55e' ? 'default' : ''));
        if (!NB.Assets.get(key)) return false;
        return sprite(ctx, key, x, y, r * 2.66, angle, { glow: Math.min(glow || 0, 10), color: skin.color });
    }
    // Sólo rotan los sprites que apuntan hacia su frente. Los demás son simétricos
    // o mantienen su orientación para que sus señales sean claras (semáforo, fantasma).
    const facing = new Set(['zapper','brick','slime','spitter','rat','bloater','mother_slime',
        'sludge_king','lancer','mimic','normal','runner','shooter','elite_normal','elite_runner','elite_shooter']);
    function enemy(ctx, e, type) {
        if (e.untargetable && ['sludge_king','fracture'].includes(e.type)) return false; // conserva sombra de inmersión
        const base = e.type;
        const key = base === 'traffic_light' && e.phase && e.phase !== 'green'
            ? 'enemy.traffic_light_' + e.phase : 'enemy.' + base;
        if (!NB.Assets.get(key)) return false;
        // La atracción del Gravity Well tiene un área real que no debe desaparecer.
        if (base === 'gravity_well' && type) type.draw(ctx, e);
        let a = facing.has(base) ? e.angle || 0 : 0;
        let size = e.r * 2.68, alpha = 1, sx = 1, sy = 1;
        const now = performance.now();
        const blink = (e.flash > 0) && Math.floor(e.flash / 80) % 2 === 0;
        let warningColor = blink ? '#ffffff' : null;
        switch (base) {
            case 'zapper': size *= .99; break;
            case 'glitch':
                if (e.state === 'warp') { alpha = Math.floor(now / 70) % 2 ? .4 : 1; sx = 1.07; }
                break;
            case 'brick': size *= 1.06; break;
            case 'traffic_light': size *= 1.02; warningColor = (type && type.COLORS && type.COLORS[e.phase]) || e.color; break;
            case 'mainframe': if (e.enraged) warningColor = '#f0abfc'; break;
            case 'slime':
            case 'mother_slime': {
                const f = Math.sin(e.wobble || 0) * .075; sx = 1 + f; sy = 1 - f; break;
            }
            case 'spitter': if (e.mouth > 0) warningColor = '#d9f99d'; break;
            case 'rat': size *= 1.12; break;
            case 'bloater': size *= 1 + Math.sin(e.pulse || 0) * .045; break;
            case 'sludge_king': a = 0; if (e.enraged) warningColor = '#d9f99d'; break;
            case 'lancer':
                if (e.state === 'aim' || e.state === 'charge') a = e.chargeAngle || a;
                if (e.state === 'charge') {
                    ctx.save();ctx.globalAlpha = .5;ctx.strokeStyle = '#fb7185';ctx.lineWidth = 3;
                    ctx.beginPath();ctx.moveTo(e.x-Math.cos(a)*e.r*2.7,e.y-Math.sin(a)*e.r*2.7);ctx.lineTo(e.x,e.y);ctx.stroke();ctx.restore();
                }
                if (e.state === 'aim') warningColor = '#fb7185';
                if (e.state === 'stun') alpha = .72;
                break;
            case 'pulse_node':
                a = e.spin || 0;
                if (e.charge > 0) {
                    const progress = 1 - e.charge / type.CHARGE;
                    warningColor = '#ffedb4';
                    ring(ctx,e.x,e.y,e.r+5+5*progress,'#fdba74',2+2*progress,.6+.4*progress);
                }
                break;
            case 'twin_core': size *= 1 + Math.sin(now/160+(e.slot||0)*3)*.06; break;
            case 'the_core':
                size *= 1 + .065 * Math.max(0, Math.sin((e.beat||0) / [700,700,500,350][e.phase||1] * TAU)) ** 4;
                if (e.phase === 3) warningColor = '#fdba74'; break;
            case 'phase_wraith': {
                const flash = e.warning && Math.floor(now/70)%2===0;
                alpha = e.untargetable ? (flash?.7:.22) : (flash?.45:1);
                break;
            }
            case 'gravity_well': a = e.spin || 0; break;
            case 'prism': a = e.spin || 0; break;
            case 'mimic': if (blink) warningColor = '#f5f3ff'; break;
            case 'fracture':
                a = e.spin || 0;
                warningColor = ({sweep:'#f0abfc',spiral:'#f87171',emerge:'#a3e635'})[e.mode] || null;
                break;
        }
        // Halo fino y corto para el golpe y las alertas; nunca tapa los telegráficos.
        if (e.hitFlash > 0) ring(ctx,e.x,e.y,e.r+1,'#ffffff',1.8,Math.min(.8,e.hitFlash/120));
        if (warningColor && !e.untargetable) ring(ctx,e.x,e.y,e.r+3,warningColor,2,.8);
        sprite(ctx,key,e.x,e.y,size,a,{sx,sy,alpha});
        if (base === 'lancer' && e.state === 'stun') {
            ctx.save();ctx.fillStyle='#fde047';
            for(let k=0;k<3;k++){
                const turn=now/200+k*2.1;
                ctx.beginPath();ctx.arc(e.x+Math.cos(turn)*e.r*1.3,e.y-e.r-4+Math.sin(turn)*3,2.4,0,TAU);ctx.fill();
            }
            ctx.restore();
        }
        return true;
    }
    function projectile(ctx, x,y,vx,vy,r,color,enemyShot=false) {
        const a = Math.atan2(vy,vx);
        ctx.save();ctx.translate(x,y);ctx.rotate(a);
        // Núcleo claro con siluetas diferentes: los proyectiles enemigos son rombos.
        if(enemyShot){
            ctx.fillStyle = '#ed214c';ctx.strokeStyle='#ffd2c9';ctx.lineWidth=1.6;
            ctx.beginPath();ctx.moveTo(r*1.15,0);ctx.lineTo(0,r);ctx.lineTo(-r*1.15,0);ctx.lineTo(0,-r);ctx.closePath();ctx.fill();ctx.stroke();
            ctx.fillStyle='#fff0e8';ctx.beginPath();ctx.arc(0,0,r*.35,0,TAU);ctx.fill();
        }else{
            ctx.strokeStyle=color;ctx.globalAlpha=.38;ctx.lineWidth=r*1.15;ctx.lineCap='round';
            ctx.beginPath();ctx.moveTo(-r*2.8,0);ctx.lineTo(-r*.2,0);ctx.stroke();ctx.globalAlpha=1;
            ctx.fillStyle=color;ctx.strokeStyle='#101426';ctx.lineWidth=1.4;
            ctx.beginPath();ctx.ellipse(0,0,r,r*.75,0,0,TAU);ctx.fill();ctx.stroke();
            ctx.fillStyle='#f9fbff';ctx.beginPath();ctx.ellipse(r*.18,-r*.12,r*.43,r*.31,0,0,TAU);ctx.fill();
        }
        ctx.restore();
    }
    // Efectos puramente visuales, acotados y sin consumir aleatoriedad del juego.
    const effects = [];
    function emit(x,y,color,r,kind='hit',angle=0) {
        if (effects.length >= 96) effects.shift();
        const life = kind === 'death' ? 350 : kind === 'muzzle' ? 110 : 200;
        effects.push({x,y,color,r,kind,angle,life,max:life});
    }
    function tick(dt) {
        for(let i=effects.length-1;i>=0;i--) {
            effects[i].life-=dt;
            if(effects[i].life<=0) effects.splice(i,1);
        }
    }
    function drawEffects(ctx) {
        for(const f of effects){
            const t=1-f.life/f.max, alpha=(1-t)*.8;
            ctx.save();ctx.translate(f.x,f.y);ctx.globalAlpha=alpha;
            ctx.strokeStyle=f.color;ctx.fillStyle=f.color;ctx.lineWidth=2;ctx.lineCap='round';
            if(f.kind==='muzzle'){
                ctx.rotate(f.angle);ctx.beginPath();
                ctx.moveTo(0,0);ctx.lineTo(7+t*9,-3);ctx.lineTo(5+t*10,3);ctx.closePath();ctx.fill();
            }else{
                ctx.beginPath();ctx.arc(0,0,f.r*(.75+t*.8),0,TAU);ctx.stroke();
                const n=f.kind==='death'?8:4;
                if(!reduced())for(let j=0;j<n;j++){
                    const a=j*TAU/n+f.angle, r=f.r*(.7+t*.85);
                    ctx.beginPath();ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r);
                    ctx.lineTo(Math.cos(a)*(r+5*(1-t)),Math.sin(a)*(r+5*(1-t)));ctx.stroke();
                }
            }
            ctx.restore();
        }
    }
    NB.Visuals = {sprite,hero,enemy,projectile,ring,reduced,emit,tick,drawEffects,reset:()=>effects.length=0};
})();
