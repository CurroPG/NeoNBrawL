window.NB = window.NB || {};
(function(){
    const $=id=>document.getElementById(id);
    let inspect='core';
    function heroUI(reset=false){
        if(reset)inspect=NB.Heroes.current(meta).id;
        const a=NB.Heroes.agents.find(h=>h.id===inspect)||NB.Heroes.agents[0];
        const available=NB.Heroes.unlocked(meta,a), selected=NB.Heroes.current(meta).id===a.id;
        NB.applyTexts($('heroes'));
        $('hero-detail').style.setProperty('--agent-color',a.color);
        $('hero-name').textContent=t('agent.'+a.id+'.name');
        $('hero-role').textContent=t('agent.'+a.id+'.role');
        $('hero-passive').textContent=t('agent.'+a.id+'.passive');
        $('hero-tradeoff').textContent=t('agent.'+a.id+'.tradeoff');
        $('hero-select').disabled=!available||selected;
        $('hero-select').textContent=selected?t('agent.equipped'):available?t('agent.select'):t('agent.unlock.'+a.unlock);
        $('hero-select').onclick=()=>{if(NB.Heroes.select(meta,a.id)){saveMeta();NB.Audio.play('pick');heroUI();}};
        $('agent-grid').innerHTML='';
        for(const h of NB.Heroes.agents){
            const button=document.createElement('button'), open=NB.Heroes.unlocked(meta,h), active=NB.Heroes.current(meta).id===h.id;
            button.className='agent-card'+(h.id===inspect?' inspected':'')+(!open?' locked':'');
            button.style.setProperty('--agent-color',h.color);
            button.setAttribute('aria-pressed',String(h.id===inspect));
            button.innerHTML=NB.Assets.icon('hero.'+h.skin,'agent-portrait')+
                '<strong>'+t('agent.'+h.id+'.name')+'</strong><span>'+t(active?'agent.equipped':open?'agent.available':'agent.locked')+'</span>';
            button.onclick=()=>{inspect=h.id;NB.Audio.play('pick');heroUI();};
            $('agent-grid').appendChild(button);
        }
    }
    const canvas=$('agent-preview'),ctx=canvas.getContext('2d');
    canvas.width=360;canvas.height=270;
    let tick=0;
    function frame(){
        requestAnimationFrame(frame);
        if($('heroes').classList.contains('hidden'))return;
        const a=NB.Heroes.agents.find(h=>h.id===inspect)||NB.Heroes.agents[0];
        tick=NB.Visuals.reduced()?0:tick+.03;
        ctx.clearRect(0,0,360,270);
        ctx.save();ctx.translate(180,206);ctx.scale(1,.29);
        for(let i=0;i<3;i++){ctx.strokeStyle=a.color;ctx.globalAlpha=.16+i*.09;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,64+i*19,0,Math.PI*2);ctx.stroke();}
        ctx.restore();
        const original=SKINS.find(s=>s.id===meta.currentSkin)||SKINS[0];
        const skin=a.id==='core'?original:{id:a.skin,color:a.color};
        NB.Visuals.hero(ctx,180,122+Math.sin(tick*2)*7,79,skin,Math.sin(tick)*.22,18);
    }
    requestAnimationFrame(frame);
    function missionUI(){
        const p=NB.Progression.sync(meta);
        NB.applyTexts($('missions'));
        $('mission-money').textContent=meta.money;
        $('mission-day').textContent=p.daily.day;
        for(const [group,list] of [['daily',NB.Progression.daily],['achievements',NB.Progression.achievements]]){
            const target=$('mission-'+group);target.innerHTML='';
            for(const task of list){
                const status=NB.Progression.status(meta,task,group), count=Math.min(task.target,Math.floor(status.count));
                const el=document.createElement('div');
                el.className='mission-row'+(status.ready?' ready':'')+(status.claimed?' claimed':'');
                el.innerHTML='<div class="mission-info"><strong>'+t('mission.'+task.id)+'</strong><div class="mission-progress"><span style="width:'+100*count/task.target+'%"></span></div><span class="mission-count">'+count.toLocaleString()+' / '+task.target.toLocaleString()+'</span></div>';
                const claim=document.createElement('button');
                claim.className='mission-claim';claim.disabled=!status.ready;
                claim.innerHTML=NB.Assets.icon('hud.coin')+' '+task.reward+'<span>'+t(status.claimed?'mission.claimed':status.ready?'mission.claim':'mission.reward')+'</span>';
                claim.onclick=()=>{if(NB.Progression.claim(meta,task.id,group)){saveMeta();NB.Audio.play('pick');missionUI();}};
                el.appendChild(claim);target.appendChild(el);
            }
        }
        const last=p.last;
        $('mission-last').classList.toggle('hidden',!last);
        if(last)renderStats('mission-last-stats',last);
    }
    function renderStats(id,r){
        if(!r)return;
        const seconds=Math.floor(r.seconds);
        const vals={time:Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'),kills:r.kills,stages:r.stages,damage:Math.round(r.damage),taken:Math.round(r.taken),skills:r.skills};
        $(id).innerHTML=Object.entries(vals).map(([k,v])=>'<div><strong>'+v.toLocaleString()+'</strong><span>'+t('run.'+k)+'</span></div>').join('');
    }
    document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!$('missions').classList.contains('hidden'))missionUI();});
    setInterval(()=>{if(!$('missions').classList.contains('hidden')&&$('mission-day').textContent!==NB.Progression.today())missionUI();},30000);
    NB.HeroUI={render:heroUI};
    NB.MissionUI={render:missionUI,renderStats};
})();
