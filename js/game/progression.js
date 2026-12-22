// Agentes y misiones: no dependen de las cuentas ni de cómo se guarda el progreso.
window.NB = window.NB || {};
(function () {
    const agents = [
        {id:'core', color:'#a6f36a', unlock:0, skin:'default'},
        {id:'vector', color:'#ffce71', unlock:1, skin:'vector'},
        {id:'bastion', color:'#73b9ff', unlock:2, skin:'bastion'},
        {id:'echo', color:'#d5a5ff', unlock:3, skin:'echo'}
    ];
    const unlocked = (m,a) => !!a && (m.worldsCleared || 0) >= a.unlock;
    const current = m => agents.find(a=>a.id===m.currentHero && unlocked(m,a)) || agents[0];
    const select = (m,id) => {
        const a=agents.find(a=>a.id===id);
        if(!unlocked(m,a)) return false;
        m.currentHero=id;return true;
    };
    const stats = (m,st) => {
        const a=current(m);
        if(a.id==='vector'){st.spd*=1.12;st.hp=Math.round(st.hp*.9);}
        if(a.id==='bastion')st.spd*=.92;
        if(a.id==='echo'){st.xp+=.2;st.dmgMult*=.92;}
        return {...st,agent:a.id};
    };
    const skin = (m,original) => {
        const a=current(m);return a.id==='core'?original:{id:a.skin,color:a.color,style:'default'};
    };
    const key=(id,rarity)=>['rare','epic','legendary'].includes(rarity)&&NB.Assets.has('weapon.'+id+'.'+rarity)?'weapon.'+id+'.'+rarity:'gear.'+id;
    NB.Heroes={agents,current,unlocked,select,stats,skin};
    NB.WeaponArt={key,icon:(item,cls)=>NB.Assets.icon(key(item.id,item.rarity),cls)};
    const daily=[
        {id:'dKills',metric:'kills',target:50,reward:40},
        {id:'dStages',metric:'stages',target:5,reward:45},
        {id:'dDamage',metric:'damage',target:1000,reward:35}
    ];
    const achievements=[
        {id:'aKills',metric:'kills',target:100,reward:100},
        {id:'aHunter',metric:'kills',target:500,reward:250},
        {id:'aBoss',metric:'bosses',target:1,reward:100},
        {id:'aWorld',metric:'worlds',target:1,reward:120},
        {id:'aAll',metric:'worlds',target:3,reward:400},
        {id:'aRift',metric:'rift',target:15,reward:250}
    ];
    const metrics=['kills','stages','damage','bosses','runs','xp','seconds','taken','shots','skills','clears','rift'];
    const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
    const number=v=>Number.isFinite(v)&&v>=0?v:0;
    function counters(v){return Object.fromEntries(metrics.map(k=>[k,number(v?.[k])]));}
    function sync(m,day=today()){
        const p=m.progression&&typeof m.progression==='object'?m.progression:{};
        p.lifetime=counters(p.lifetime);
        p.claimed=Array.isArray(p.claimed)?p.claimed.filter(id=>achievements.some(a=>a.id===id)):[];
        if(p.daily?.day!==day) p.daily={day,counters:counters(),claimed:[]};
        else {p.daily.counters=counters(p.daily.counters);p.daily.claimed=Array.isArray(p.daily.claimed)?p.daily.claimed.filter(id=>daily.some(a=>a.id===id)):[];}
        m.progression=p;return p;
    }
    const createRun=()=>({...counters(),committed:false});
    function finish(m,r,outcome,rift=0){
        if(!r||r.committed)return false;
        const p=sync(m);r.committed=true;r.runs=1;r.clears=outcome==='victory'?1:0;r.rift=rift;
        for(const k of metrics){
            if(k==='rift'){p.lifetime[k]=Math.max(p.lifetime[k],number(r[k]));continue;}
            p.lifetime[k]+=number(r[k]);p.daily.counters[k]+=number(r[k]);
        }
        p.last={...counters(r),outcome};return true;
    }
    function status(m,task,group){
        const p=sync(m), source=group==='daily'?p.daily.counters:p.lifetime;
        const count=task.metric==='worlds'?number(m.worldsCleared):number(source[task.metric]);
        const claimed=(group==='daily'?p.daily.claimed:p.claimed).includes(task.id);
        return {count,claimed,ready:count>=task.target&&!claimed};
    }
    function claim(m,id,group){
        const task=(group==='daily'?daily:achievements).find(a=>a.id===id);
        if(!task||!status(m,task,group).ready)return false;
        (group==='daily'?m.progression.daily.claimed:m.progression.claimed).push(id);
        m.money+=task.reward;return true;
    }
    NB.Progression={daily,achievements,sync,createRun,finish,status,claim,today};
})();
