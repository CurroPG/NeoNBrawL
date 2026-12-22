// Apertura de cofres. El inventario se guarda antes de iniciar la animación.
window.NB = window.NB || {};
(function () {
    const colors={
        wooden:['#f0b575','#8e5536'],silver:['#f0f8ff','#7392bb'],golden:['#ffe68a','#e48622'],
        epic:['#e8beff','#914cda'],legendary:['#ffac72','#db3348']
    };
    const clamp=n=>Math.min(1,Math.max(0,n));
    const tau=Math.PI*2;
    function draw(ctx,id,ms) {
        const [light,dark]=colors[id]||colors.wooden;
        const open=clamp((ms-245)/340), u=1-(1-open)**3;
        const burst=clamp((ms-290)/620);
        const jolt=ms<245?Math.sin(ms*.084)*Math.sin(ms/245*Math.PI):0;
        const shine=clamp((ms-260)/150)*(1-.54*burst);
        const ink='#0b1021';
        function rect(x,y,w,h,r,fill,border=ink,line=3.4) {
            ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();
            if(border){ctx.lineWidth=line;ctx.strokeStyle=border;ctx.stroke();}
        }
        ctx.save();ctx.translate(160,105);ctx.lineJoin='round';
        ctx.fillStyle='#06102788';ctx.beginPath();ctx.ellipse(0,51,70,10,0,0,tau);ctx.fill();
        ctx.save();ctx.globalAlpha=.35+shine*.62;
        const halo=ctx.createRadialGradient(0,-8,3,0,-8,102);
        halo.addColorStop(0,'#fff6bb');halo.addColorStop(.36,light+'bb');halo.addColorStop(1,dark+'00');
        ctx.fillStyle=halo;ctx.fillRect(-104,-111,208,208);ctx.restore();
        ctx.rotate(jolt*.07);ctx.translate(0,-Math.sin(Math.PI*open)*6);
        const body=ctx.createLinearGradient(0,-16,0,44);body.addColorStop(0,light);body.addColorStop(1,dark);
        // Tapa, bisagras e interior.
        ctx.save();ctx.translate(0,-4-u*22);
        ctx.scale(1,.98+u*.14);
        rect(-58,-42,116,48,13,body);
        for(const x of [-43,30]) rect(x,-41,13,45,4,'#a9bfe0',ink,2.7);
        rect(-48,-34,96,32,8,'#241d37',ink,2);
        rect(-46,-32,92,28,8,body,null);
        ctx.globalAlpha=u;
        rect(-46,-32,92,28,8,'#322039',ink,2.4);
        rect(-39,-26,78,16,5,'#ffb74b55',null);
        ctx.restore();
        rect(-59,-11,118,60,11,body);
        for(const x of [-44,31])rect(x,-9,13,54,4,'#93a9c5',ink,2.7);
        rect(-61,-12,122,16,5,'#c7dbec');
        rect(-52,-10,104,11,4,'#31223b',null);
        ctx.save();ctx.globalAlpha=shine;
        rect(-50,-10,100,10,3,'#fffadd',null);
        for(let i=0;i<7;i++){
            const angle=(i-3)*.33;
            ctx.save();ctx.translate(0,-6);ctx.rotate(angle);
            ctx.fillStyle='#fff4a8aa';ctx.beginPath();ctx.moveTo(-2,0);
            ctx.lineTo(-8,-(i%2?53:76)*u);ctx.lineTo(8,-(i%2?53:76)*u);ctx.lineTo(2,0);ctx.fill();ctx.restore();
        }
        ctx.restore();
        rect(-17,-14+5*u,34,32,7,'#ffd366');
        rect(-6,-6+5*u,12,16,4,'#734327',null);
        rect(-3,-4+5*u,6,9,2,light,null);
        // Monedas con trayectorias balísticas. Su cantidad es decorativa.
        for(let i=0;i<9;i++){
            const t=clamp((ms-300-i*26)/570);
            if(t<=0||t>=1)continue;
            const x=(i%2?1:-1)*(65+15*(i%4))*t;
            const y=-6-(60+8*(i%3))*4*t*(1-t)+38*t*t;
            ctx.save();ctx.globalAlpha=clamp((1-t)*4);ctx.translate(x,y);
            ctx.rotate(t*4+i);ctx.scale(.27+.73*Math.abs(Math.cos(i+7*t)),1);
            rect(-8,-9,16,18,8,'#ffbf35','#643116',2);
            rect(-3,-5,6,10,2,'#fff0a0',null);ctx.restore();
        }
        for(let i=0;i<12;i++){
            const a=i*2.4, r=58+burst*61;
            ctx.save();ctx.translate(Math.cos(a)*r,Math.sin(a)*r*.69-9);
            ctx.globalAlpha=Math.sin(burst*Math.PI);ctx.fillStyle='#fff2b7';
            ctx.fillRect(-1,-5,2,10);ctx.fillRect(-4,-1,8,2);ctx.restore();
        }
        ctx.restore();
    }
    const overlay=document.getElementById('reward-overlay'), button=document.getElementById('btn-reward-close');
    const canvas=document.getElementById('chest-scene');
    canvas.width=640;canvas.height=360;
    const ctx=canvas.getContext('2d');
    let raf=0, type=null, revealed=false, prior=null, started=0;
    function paint(ms){
        ctx.clearRect(0,0,640,360);
        ctx.save();ctx.scale(2,2);draw(ctx,type,ms);ctx.restore();
    }
    function reveal(){
        if(revealed)return;
        revealed=true;
        overlay.classList.remove('unsealing');
        button.textContent=t('reward.continue');
        NB.Audio.play('treasure');
    }
    function frame(ts){
        const ms=Math.max(0,ts-started);
        paint(ms);
        if(ms>=475)reveal();
        if(ms<1110)raf=requestAnimationFrame(frame);
    }
    function open(id,origin){
        cancelAnimationFrame(raf);
        type=id;prior=origin;revealed=!type;
        overlay.classList.toggle('has-chest',!!type);
        overlay.classList.toggle('unsealing',!!type);
        overlay.classList.remove('hidden');
        overlay.scrollTop=0;
        document.getElementById('shop').inert=true;
        if(type) {
            canvas.setAttribute('aria-label',t('chest.'+type));
            if(NB.Visuals.reduced()){paint(1110);reveal();}
            else {
                button.textContent=t('reward.skip');
                NB.Audio.play('latch');started=performance.now();paint(0);
                raf=requestAnimationFrame(frame);
            }
        }
        button.focus?.({preventScroll:true});
    }
    function close(){
        if(overlay.classList.contains('hidden'))return;
        cancelAnimationFrame(raf);
        if(!revealed){paint(1110);reveal();return;}
        overlay.classList.add('hidden');
        document.getElementById('shop').inert=false;
        const dest=prior?.isConnected && prior.tagName==='BUTTON' ? prior : (document.getElementById('chests-container').querySelector('.btn-chest') || document.getElementById('btn-start-arcade'));
        dest.focus?.({preventScroll:true});
        prior=null;
    }
    button.addEventListener('click',close);
    overlay.addEventListener('keydown',e=>{
        if(e.key==='Escape'){e.preventDefault();close();}
        if(e.key==='Tab'){e.preventDefault();button.focus?.();}
    });
    NB.Treasure={open,draw};
})();
