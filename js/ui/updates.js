// Novedades por versión (NB.Updates). No autentica: la sesión la decide NB.Auth y main.js
// llama a bindLogin (abrir el login) y a setSession (id de la cuenta o null para invitado).
// Al publicar una versión: añadir una entrada AL PRINCIPIO de RELEASES (id único, versión = NB.GAME_VERSION)
// y sus textos updates.* en js/i18n.js. Los textos son datos fijos del juego, por eso van con innerHTML.
window.NB=window.NB||{};
(function(){
    const $=id=>document.getElementById(id);
    const RELEASES=[
        {id:'chaos-update',version:'0.8.0',name:'Chaos Update',accent:'#a6f36a',hero:['hero.vector','enemy.mainframe'],entries:[
            ['chaos.pacts','skill.dmg','#fbbf80'],['chaos.events','chest.silver','#75dfea'],['chaos.modes','hud.trophy','#e9c272']
        ]},
        // 0.7.0 juntó interfaz arcade, arte, sonido, música, agentes y misiones (salieron a la vez)
        {id:'identity-progression',version:'0.7.0',name:'Identity & Progression',accent:'#c9b0ff',hero:['hero.bastion','hero.echo'],entries:[
            ['identity.agents','hero.vector','#a6f36a'],['identity.missions','hud.medal','#c9b0ff'],['art.sprites','enemy.mainframe','#75dfea']
        ]},
        {id:'accounts',version:'0.6.0',name:'Accounts & Ranking',accent:'#75dfea',hero:['hero.default','hud.trophy'],entries:[
            ['accounts.login','hero.default','#a6f36a'],['accounts.cloud','chest.silver','#75dfea'],['accounts.ranking','hud.trophy','#fbd477']
        ]}
    ];
    const SOON=[
        ['soon.evolutions','skill.lightning','skill.fire','#d3b4ff'],
        ['soon.arenas','world.toxic','world.crimson','#8be7b9']
    ];
    const latest=RELEASES[0],localSeen=new Map();
    const modal=$('updates-overlay'),menu=$('menu'),select=$('updates-version'),trigger=$('btn-updates');
    let account=null,openLogin=null,selected=latest.id,previousFocus=null,previousInert=false;
    const isOpen=()=>!modal.classList.contains('hidden');
    const onMenu=()=>!menu.classList.contains('hidden');
    const key=id=>'nb_updates_seen_v1:'+encodeURIComponent(id);
    function getSeen(id){
        if(!id)return null;
        if(localSeen.has(id))return localSeen.get(id);
        try{return localStorage.getItem(key(id));}catch{return null;}
    }
    function markSeen(id){
        if(!id)return;
        localSeen.set(id,latest.id);
        try{localStorage.setItem(key(id),latest.id);}catch{/* localStorage bloqueado: queda en memoria */}
    }
    function updateBadge(){
        // El invitado puede ver las notas, pero no se marca ninguna cuenta como leída.
        $('updates-dot').classList.toggle('hidden',!account||getSeen(account)===latest.id);
    }
    function render(){
        const r=RELEASES.find(v=>v.id===selected)||latest;
        NB.applyTexts(modal);
        $('btn-updates-close').setAttribute('aria-label',NB.t('updates.close'));
        select.setAttribute('aria-label',NB.t('updates.version'));
        select.innerHTML='';
        for(const v of RELEASES){
            const opt=document.createElement('option');
            opt.value=v.id;opt.textContent='v'+v.version+(v===latest?' · '+NB.t('updates.latest'):'');
            select.appendChild(opt);
        }
        select.value=r.id;
        $('updates-hero').style.setProperty('--release-accent',r.accent);
        $('updates-version-badge').textContent='v'+r.version;
        $('updates-release-title').textContent=r.name;
        $('updates-release-subtitle').textContent=NB.t('updates.release.'+r.id);
        $('updates-hero-art').innerHTML=r.hero.map((icon,i)=>NB.Assets.icon(icon,'release-art release-art-'+i)).join('');
        $('updates-cards').innerHTML='';
        for(const [id,icon,color] of r.entries){
            const card=document.createElement('article');
            card.className='update-card';card.style.setProperty('--card-accent',color);
            card.innerHTML='<div class="update-card-art">'+NB.Assets.icon(icon,'update-art')+'</div><strong>'+NB.t('updates.'+id)+'</strong><span>'+NB.t('updates.'+id+'.desc')+'</span>';
            $('updates-cards').appendChild(card);
        }
        $('updates-coming').innerHTML='';
        for(const [id,first,second,color] of SOON){
            const card=document.createElement('article');
            card.className='coming-card';card.style.setProperty('--card-accent',color);
            card.innerHTML='<div class="coming-art">'+NB.Assets.icon(first,'coming-art-first')+NB.Assets.icon(second,'coming-art-second')+'</div><div><strong>'+NB.t('updates.'+id)+'</strong><span>'+NB.t('updates.'+id+'.desc')+'</span></div>';
            $('updates-coming').appendChild(card);
        }
    }
    function open(){
        if(!onMenu()||isOpen())return false;
        selected=latest.id;render();
        previousFocus=document.activeElement;previousInert=!!menu.inert;menu.inert=true;
        modal.classList.remove('hidden');
        $('btn-updates-close').focus?.();
        return true;
    }
    function close(read=true){
        if(!isOpen())return false;
        if(read&&account)markSeen(account);
        modal.classList.add('hidden');menu.inert=previousInert;updateBadge();
        if(onMenu())(previousFocus&&previousFocus!==document.body?previousFocus:trigger).focus?.();
        return true;
    }
    function refresh(){
        NB.applyTexts(menu);
        updateBadge();
        if(isOpen())render();
    }
    function onScreen(name){
        if(name!=='menu'){close(false);return;}
        updateBadge();
        if(account&&getSeen(account)!==latest.id)open();
    }
    // Solo desde el aviso real de sesión (NB.Auth.onChange), con el id opaco de la cuenta.
    // null = invitado. Repetir la llamada no vuelve a abrir unas notas ya cerradas.
    function setSession(userId){
        const id=(typeof userId==='string'||typeof userId==='number')&&String(userId).length?String(userId):null;
        if(account!==id)close(false);
        account=id;
        updateGuest();
        $('guest-note').textContent=NB.t('updates.guest');
        updateBadge();
        if(onMenu())onScreen('menu');
    }
    // Botón «Sign in»: solo se ve si hay login conectado (bindLogin) y no hay sesión.
    // Sin cuentas (AUTH_ENABLED = false, sin librería) nadie llama a bindLogin y queda oculto.
    function updateGuest(){$('guest-access').classList.toggle('hidden',!!account||!openLogin);}
    function bindLogin(handler){
        openLogin=typeof handler==='function'?handler:null;
        $('guest-note').textContent=NB.t('updates.guest');
        updateGuest();
    }
    trigger.addEventListener('click',()=>{if(open())NB.Audio.play('pick');});
    $('btn-updates-close').addEventListener('click',()=>{if(close())NB.Audio.play('back');});
    $('btn-updates-done').addEventListener('click',()=>{if(close())NB.Audio.play('pick');});
    select.addEventListener('change',()=>{if(RELEASES.some(r=>r.id===select.value)){selected=select.value;render();select.focus?.();}});
    modal.addEventListener('click',e=>{if(e.target===modal)close();});
    $('btn-account-signin').addEventListener('click',()=>{
        if(openLogin){openLogin();return;}
        $('guest-note').textContent=NB.t('updates.local');
    });
    document.addEventListener('keydown',e=>{
        if(!isOpen())return;
        if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}
        if(e.key==='Tab'){
            const focus=[select,$('btn-updates-close'),$('btn-updates-done')];
            const index=focus.indexOf(document.activeElement);
            if(e.shiftKey&&index<=0){e.preventDefault();focus.at(-1).focus?.();}
            else if(!e.shiftKey&&(index<0||index===focus.length-1)){e.preventDefault();focus[0].focus?.();}
        }
    },true);
    NB.Updates={open,close,onScreen,setSession,bindLogin,refresh,latest:latest.id,version:latest.version};
    refresh();setSession(null);
})();
