// Estado de presentación independiente del movimiento, la IA y las colisiones.
window.NB = window.NB || {};
(function () {
    const TAU = Math.PI * 2;
    const clamp = x => Math.min(1,Math.max(0,x));
    const profiles = {
        blaster:   {kick:2.1, duration:105, sparks:5, length:15, sound:'hit'},
        shotgun:   {kick:3.6, duration:170, sparks:7, length:20, sound:'pellet'},
        railgun:   {kick:3.1, duration:145, sparks:4, length:34, sound:'pierce'},
        boomerang: {kick:1.6, duration:125, sparks:3, length:13, sound:'slice'},
        superball: {kick:3.7, duration:210, sparks:8, length:23, sound:'pierce'}
    };
    let clock, shot, moving, facing, wake, impacts, stamp, encounter;
    function reset() {
        clock=0; shot=null; moving=0; facing=0; wake=[]; impacts=[]; stamp=-Infinity; encounter=null;
    }
    reset();
    function advance(dt) {
        clock+=dt;
        if (shot && clock-shot.at>shot.profile.duration) shot=null;
        while(wake.length && clock-wake[0].at>155) wake.shift();
        while(impacts.length && clock-impacts[0].at>170) impacts.shift();
    }
    function step(p,dx,dy,dt) {
        const d=Math.hypot(dx,dy);
        moving += (clamp(d*5.55/Math.max(1,dt))-moving)*(1-Math.exp(-dt/45));
        if (d>.01) facing=Math.atan2(dy,dx);
        if (!NB.Visuals.reduced() && p.dashDuration>0 && d>0 && clock-stamp>=18) {
            wake.push({x:p.x-dx,y:p.y-dy,at:clock,a:p.angle});
            stamp=clock;
        }
    }
    function fired(id,a,c) {
        shot={profile:profiles[id]||profiles.blaster,id,a,c,at:clock};
        NB.Audio.play(id);
    }
    function impact(b,crit=false,blocked=false) {
        const id=b.isSuper?'superball':b.kind;
        const profile=profiles[id]||profiles.blaster;
        NB.Audio.play(blocked?'blocked':crit?'crit':profile.sound);
        if(NB.Visuals.reduced()) return;
        if(impacts.length>=36) impacts.shift();
        const c=blocked?'#a5f3fc':crit?'#ffdc6b':b.color||(b.isSuper?'#a999ff':NB.Equipment.weaponFire(id).color);
        impacts.push({x:b.x,y:b.y,a:Math.atan2(b.vy,b.vx),id,profile,at:clock,c,crit,blocked});
    }
    function streak(ctx,x0,y0,x1,y1,color,width) {
        ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);
        ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
    }
    function contacts(ctx) {
        if(NB.Visuals.reduced()) return;
        for(const f of impacts) {
            const t=clamp((clock-f.at)/170), spread=1-(1-t)**3;
            ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.a);
            ctx.globalAlpha=(1-t)**1.3;ctx.lineCap='round';
            const count=f.profile.sparks+(f.crit?3:0);
            for(let k=0;k<count;k++) {
                const mid=(k/(count-1)-.5);
                const a=f.blocked?Math.PI+mid*2.35:f.id==='railgun'?mid*.88:mid*4.5;
                const end=(.35+.65*spread)*f.profile.length*(k%2 ? .74 : 1.22);
                const start=end*(.4+.55*t);
                streak(ctx,Math.cos(a)*start,Math.sin(a)*start,Math.cos(a)*end,Math.sin(a)*end,k%2?f.c:'#fff8e7',k%2?2:1.5);
            }
            if(f.id==='boomerang' || f.blocked) {
                ctx.beginPath();ctx.arc(0,0,6+12*spread,Math.PI*.67,Math.PI*1.33);
                ctx.strokeStyle=f.c;ctx.lineWidth=2;ctx.stroke();
            }
            ctx.restore();
        }
    }
    function trail(ctx,p,r) {
        if (NB.Visuals.reduced()) return;
        for(const g of wake) {
            const f=clamp(1-(clock-g.at)/155);
            NB.Visuals.sprite(ctx,'hero.'+p.skin.id,g.x,g.y,r*(1.9+.7*f),g.a,{alpha:f*.35});
        }
        if(moving<.05)return;
        ctx.save();ctx.translate(p.x,p.y);ctx.rotate(facing);ctx.lineCap='round';
        const len=(p.dashDuration>0?32:10)*moving*(1+.15*Math.sin(clock/31));
        ctx.globalAlpha=.72*moving;
        for(const sign of [-1,1]) {
            const y=sign*r*.48;
            streak(ctx,-r*.54,y,-r*.8-len,y,p.skin.color,4.4);
            streak(ctx,-r*.77,y,-r*.8-len*.68,y,'#e5fff7',1.8);
        }
        ctx.restore();
    }
    function hero(ctx,p,r,draw) {
        const reduced=NB.Visuals.reduced();
        const t=shot?clamp((clock-shot.at)/shot.profile.duration):1;
        const kick=shot&&!reduced?shot.profile.kick*(1-t)**2:0;
        ctx.save();ctx.translate(p.x,p.y);
        if(p.invincible>0) {
            ctx.globalAlpha=reduced ? .88 : .77+.23*Math.cos(clock/63);
            NB.Visuals.ring(ctx,0,0,r+3,'#cef9ff',1.6,.9);
        }
        if(!reduced){
            ctx.rotate(facing);
            const stretch=(p.dashDuration>0 ? .11 : .037)*moving;
            ctx.scale(1+stretch,1-stretch*.8);
            ctx.rotate(-facing);
            if(shot)ctx.translate(-Math.cos(shot.a)*kick,-Math.sin(shot.a)*kick);
        }
        draw(ctx,0,0,r,p.skin,p.angle);
        ctx.restore();
        if (!shot || reduced || t>.82) return;
        ctx.save();ctx.translate(p.x,p.y);ctx.rotate(shot.a);ctx.translate(r-1,0);
        ctx.lineCap='round';ctx.globalAlpha=clamp(1-t/.82);
        if(shot.id==='boomerang'){
            ctx.strokeStyle=shot.c;ctx.lineWidth=2.3;ctx.beginPath();
            ctx.arc(-r,0,r+5+6*t,-1.1+t,.68+t);ctx.stroke();
        } else {
            const len=shot.id==='railgun'?31:shot.id==='shotgun'?20:13;
            const n=shot.id==='shotgun'?5:3;
            for(let i=0;i<n;i++) {
                const j=i-(n-1)/2;
                streak(ctx,0,0,len*(1-.5*t)/(1+Math.abs(j)*.55),j*(shot.id==='railgun'?3:7),shot.c,j?2.3:5);
            }
            streak(ctx,0,0,len*.76*(1-t),0,'#fff',2);
        }
        ctx.restore();
    }
    function introduction(id,name,color,duration,units) {
        encounter={id,name:name.replace(/^\s*[⚠☠️]+\s*/u,''),color,at:clock,duration,
            total:units.reduce((s,e)=>s+e.maxHp,0)};
        NB.Audio.play('boss');
    }
    // La franja se recoge en el borde y muestra la vida real, incluida la pareja de núcleos.
    function boss(ctx,w,h,units,playerX,playerY) {
        if(!encounter)return;
        const e=encounter, targets=units.filter(u=>!u.dead && u.type===e.id);
        if(!targets.length)return;
        const f=clamp(targets.reduce((sum,u)=>sum+Math.max(0,u.hp),0)/Math.max(1,e.total));
        const elapsed=clock-e.at, small=w<520||h<400;
        const reduced=NB.Visuals.reduced();
        const intro=reduced?0:clamp((e.duration-elapsed)/350);
        const arrive=reduced?1:1-(1-clamp(elapsed/240))**3;
        const width=Math.min(w<520?w-22:w*.42,(small?228:286)+(small?60:96)*intro);
        const height=(small?32:39)+(small?14:22)*intro;
        const x=w<520?(w-width)/2:12, y=8-(1-arrive)*(height+10);
        ctx.save();ctx.translate(x,y);
        const close=(playerY<height+40 && Math.abs(playerX-x-width/2)<width/2+28);

        ctx.globalAlpha=close ? .34 : .96;
        const path=()=>{
            ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(width,0);ctx.lineTo(width,height-9);
            ctx.lineTo(width-9,height);ctx.lineTo(0,height);ctx.lineTo(0,9);ctx.closePath();
        };
        path();ctx.fillStyle='#0c1425';ctx.fill();ctx.strokeStyle=e.color;ctx.lineWidth=1.6;ctx.stroke();
        const size=height*.98;
        NB.Visuals.sprite(ctx,'enemy.'+e.id,height*.53,height*.5,size);
        const start=height+6, end=width-14, len=end-start;
        ctx.fillStyle='#fff';ctx.textAlign='left';ctx.textBaseline='middle';
        ctx.font='bold '+Math.round((small?14:17)+intro*5)+'px "Barlow Condensed",sans-serif';
        ctx.fillText(e.name.toUpperCase(),start,height*.39,len-38);
        ctx.textAlign='right';ctx.font='bold '+(small?11:13)+'px "DM Sans",sans-serif';
        ctx.fillStyle='#edf3ff';ctx.fillText(Math.ceil(f*100)+'%',end,height*.4);
        const barY=height*.7;
        ctx.fillStyle='#364055';ctx.fillRect(start,barY,len,5);
        ctx.fillStyle=e.color;ctx.fillRect(start,barY,len*f,5);
        for(let i=1;i<4;i++){ctx.fillStyle='#0c1425';ctx.fillRect(start+len*i/4,barY,2,5);}
        ctx.restore();
    }
    NB.Feedback={reset,advance,step,fired,impact,contacts,trail,hero,introduction,boss};
})();
