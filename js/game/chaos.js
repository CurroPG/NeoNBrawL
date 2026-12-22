// Chaos Update (NB.Chaos): pactos del Rift, incidentes de arena y dificultades con récords aparte.
// Módulo puro: no usa localStorage ni cuentas; el progreso vive en meta.chaos y se guarda con saveMeta().
window.NB=window.NB||{};
(function(){
    const MODES={
        normal:{speed:1,incoming:1,coins:1,eventChance:.32},
        hard:{speed:1.10,incoming:1.15,coins:1.5,eventChance:.65},
        nightmare:{speed:1.18,incoming:1.28,coins:2,eventChance:1}
    };
    const PACTS=[
        {id:'overload',icon:'skill.dmg',color:'#f9a66c'},
        {id:'bounty',icon:'hud.coin',color:'#fbe28a'},
        {id:'repair',icon:'skill.heal',color:'#a6f36a'}
    ];
    const EVENTS=['supply','hazard','hunter'];
    function progress(meta){
        if(!meta.chaos||typeof meta.chaos!=='object')meta.chaos={};
        if(!meta.chaos.worlds||typeof meta.chaos.worlds!=='object')meta.chaos.worlds={};
        return meta.chaos.worlds;
    }
    function entry(meta,id,mode){
        const all=progress(meta);
        if(!all[id]||typeof all[id]!=='object') all[id]={};
        if(!all[id][mode]||typeof all[id][mode]!=='object')all[id][mode]={best:0,cleared:false};
        return all[id][mode];
    }
    function unlocked(meta,idx,mode){
        if(mode==='normal')return idx<=meta.worldsCleared;
        if(!MODES[mode]||idx>=meta.worldsCleared)return false;
        return mode==='hard'||entry(meta,idx+1,'hard').cleared===true;
    }
    function record(meta,id,mode,stage,clear){
        if(mode==='normal'||!MODES[mode])return false;
        const r=entry(meta,id,mode),first=clear&&r.cleared!==true;
        r.best=Math.max(Number(r.best)||0,stage);
        if(clear)r.cleared=true;
        return first;
    }
    function create(mode='normal'){
        return {mode:MODES[mode]?mode:'normal',pact:null,left:0,event:null,lastEvent:null,offered:0,choice:null};
    }
    // Una elección cada cuatro oleadas (desde la 4). No se acumulan ni se pueden pedir dos veces.
    const shouldOffer=(c,stage)=>stage>=4&&(stage-4)%4===0&&c.offered!==stage;
    function choose(c,id,player){
        if(!c.choice||!PACTS.some(p=>p.id===id))return false;
        c.choice=null;
        if(id==='repair'){
            player.hp=Math.min(player.maxHp,player.hp+player.maxHp*.25);
            c.pact=null;c.left=0;
        }else{c.pact=id;c.left=2;}
        return true;
    }
    function complete(c){
        const reward=c.pact==='bounty'&&c.left>0?12:0;
        if(c.left>0&&--c.left===0)c.pact=null;
        c.event=null;return reward;
    }
    function incident(c,stage,hasBoss,rng=Math.random){
        c.event=null;
        if(hasBoss||stage<2||stage!==2&&rng()>=MODES[c.mode].eventChance)return null;
        const pool=EVENTS.filter(id=>id!==c.lastEvent);
        const id=pool[Math.min(pool.length-1,Math.floor(rng()*pool.length))];
        c.lastEvent=id;
        return c.event={id,age:0,phase:0,done:false};
    }
    // Posiciones en coordenadas del mapa, dentro de la arena.
    function locate(player,map,rng=Math.random,distance=165){
        const a=rng()*Math.PI*2;
        return {x:Math.min(Math.max(45,map.w-45),Math.max(45,player.x+Math.cos(a)*distance)),
                y:Math.min(Math.max(45,map.h-45),Math.max(45,player.y+Math.sin(a)*distance))};
    }
    function configure(c,player,map,enemies,theme,rng=Math.random){
        const e=c.event;if(!e)return;
        if(e.id==='supply')Object.assign(e,locate(player,map,rng),{life:14000});
        if(e.id==='hazard')Object.assign(e,locate(player,map,rng,155),{r:64,color:theme==='neon'?'#65d9ff':theme==='toxic'?'#a6f36a':theme==='crimson'?'#ff8b67':'#c6a8ff',theme,life:4400});
        if(e.id==='hunter'){
            const candidates=enemies.filter(o=>!o.dead&&!o.untargetable&&(!o.rank||o.rank==='normal'));
            const enemy=candidates.find(o=>o.speed>.1)||candidates[0];
            if(!enemy){e.done=true;return;}
            enemy.chaosHunter=true;enemy.speed*=1.17;enemy.hp*=1.18;enemy.maxHp*=1.18;e.target=enemy;
        }
    }
    function update(c,dt,player,map,damage,collect,rng=Math.random){
        const e=c.event;if(!e||e.done||e.id==='hunter')return;
        e.age+=dt;
        if(e.id==='supply'){
            if(e.age>=e.life){e.done=true;return;}
            if(Math.hypot(player.x-e.x,player.y-e.y)<35){
                e.done=true;player.hp=Math.min(player.maxHp,player.hp+player.maxHp*.15);collect(8);
            }
            return;
        }
        // Tres pulsos: aviso de 1,4 s, daño una vez si estás dentro al activarse y espera hasta el siguiente.
        const elapsed=e.age-e.phase*4400;
        if(elapsed>=1400&&!e.fired){
            e.fired=true;
            if(Math.hypot(player.x-e.x,player.y-e.y)<e.r)damage(12);
        }
        if(elapsed>=4400){
            e.phase++;e.fired=false;
            if(e.phase>=3){e.done=true;return;}
            Object.assign(e,locate(player,map,rng,95));
        }
    }
    function draw(ctx,c){
        const e=c.event;if(!e||e.done||e.id==='hunter')return;
        ctx.save();
        if(e.id==='supply'){
            NB.Visuals.ring(ctx,e.x,e.y,32,'#a6f36a',2,.95);
            NB.Visuals.ring(ctx,e.x,e.y,26,'#a6f36a',1,.5);
            NB.Visuals.sprite(ctx,'skill.heal',e.x,e.y,45,0,{glow:7,color:'#a6f36a'});
            ctx.strokeStyle='#b8f885';ctx.lineWidth=3;
            ctx.beginPath();ctx.arc(e.x,e.y,36,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.max(0,1-e.age/e.life));ctx.stroke();
        }else{
            const age=e.age-e.phase*4400,warning=age<1400,active=age>=1400&&age<2200;
            if(warning||active){
                ctx.globalAlpha=warning?.14:.43;ctx.fillStyle=e.color;ctx.beginPath();ctx.arc(e.x,e.y,e.r,0,Math.PI*2);ctx.fill();
                ctx.globalAlpha=.95;ctx.lineWidth=3;ctx.strokeStyle=e.color;
                ctx.setLineDash(warning?[8,5]:[]);ctx.beginPath();ctx.arc(e.x,e.y,e.r,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
                if(warning){ctx.globalAlpha=.18;ctx.beginPath();ctx.arc(e.x,e.y,e.r*Math.min(1,age/1400),0,Math.PI*2);ctx.fill();}
                else {ctx.beginPath();ctx.moveTo(e.x-15,e.y-15);ctx.lineTo(e.x+15,e.y+15);ctx.moveTo(e.x+15,e.y-15);ctx.lineTo(e.x-15,e.y+15);ctx.stroke();}
            }
        }
        ctx.restore();
    }
    function hunted(c,e){
        if(c.event?.id==='hunter'&&c.event.target===e&&!c.event.done){c.event.done=true;return 10;}
        return 0;
    }
    NB.Chaos={MODES,PACTS,progress,entry,unlocked,record,create,shouldOffer,choose,complete,incident,configure,update,draw,hunted};
})();
