window.NB=window.NB||{};
(function(){
    const tracks=new Set(['menu','neon','toxic','crimson','rift','neon-boss','toxic-boss','crimson-boss','rift-boss']);
    let selected='menu',active=null,unlocked=false,held=false,enabled=true;
    try{enabled=localStorage.getItem('nb_music')!=='off';}catch{}
    const allowed=()=>unlocked&&enabled&&NB.Audio.isEnabled()&&!held&&!document.hidden;
    function update(){
        if(!allowed()){active?.pause();return;}
        if(!window.Audio)return;
        if(!active||active.track!==selected){
            active?.pause();active=new window.Audio('public/music/'+selected+'.ogg');active.track=selected;active.loop=true;active.volume=.34;
        }
        if(active.paused)active.play()?.catch(()=>{});
    }
    function sync(){
        document.querySelectorAll('.music-switch').forEach(b=>{b.textContent=NB.t(enabled?'music.on':'music.off');b.setAttribute('aria-pressed',String(enabled));});
        update();
    }
    function set(key,boss=false){
        const track=key+(boss?'-boss':'');
        selected=tracks.has(track)?track:'menu';held=false;update();
    }
    function hold(value){held=value;update();}
    function toggle(){enabled=!enabled;try{localStorage.setItem('nb_music',enabled?'on':'off');}catch{};sync();}
    function unlock(){unlocked=true;update();}
    for(const ev of ['pointerdown','keydown','touchend'])document.addEventListener(ev,unlock,{capture:true,passive:true});
    document.addEventListener('visibilitychange',update);
    document.querySelectorAll('.music-switch').forEach(b=>b.addEventListener('click',toggle));
    NB.Music={set,hold,sync,update};sync();
})();
