// Sonidos originales. Cada efecto se sintetiza una vez y se reutiliza en Web Audio.
// Las capas son [onda, Hz inicial, Hz final, duración en ms, nivel, retardo en ms].
window.NB = window.NB || {};
(function () {
    const cues = {
        forward: [['sine',440,650,66,.21],['sine',830,960,78,.11,38]],
        back: [['triangle',520,270,105,.19]],
        pick: [['sine',680,980,90,.22],['sine',1210,1320,100,.10,49]],
        blaster: [['triangle',1080,180,118,.37],['sine',310,80,74,.24],['noise',2800,600,27,.10]],
        shotgun: [['noise',5200,290,184,.62],['sine',164,48,184,.55],['noise',2800,1300,52,.16,158]],
        railgun: [['sine',470,1500,45,.28],['triangle',1900,265,280,.29,26],['noise',5300,940,90,.28],['sine',129,53,210,.34]],
        boomerang: [['noise',460,4600,136,.40],['sine',290,680,148,.22],['triangle',650,220,150,.13,92]],
        return: [['sine',860,260,175,.15],['noise',4200,500,165,.23]],
        hit: [['noise',3000,350,55,.34],['triangle',245,74,68,.22]],
        pellet: [['noise',1400,240,90,.45],['sine',195,62,100,.3]],
        pierce: [['sine',1500,560,80,.21],['noise',5500,700,80,.21]],
        slice: [['noise',4900,1350,80,.40],['triangle',640,300,70,.16]],
        blocked: [['sine',1150,990,140,.19],['sine',1760,1420,110,.12],['noise',2400,1900,35,.28]],
        crit: [['triangle',420,120,110,.32],['sine',1480,1140,144,.18],['noise',3700,180,132,.34]],
        shield: [['sine',980,260,235,.28],['noise',5600,420,210,.42],['triangle',1450,300,220,.16,35]],
        hurt: [['triangle',210,44,260,.4],['noise',1300,150,185,.40],['sine',100,55,180,.32]],
        gem: [['sine',880,1320,95,.15],['sine',1760,2050,60,.06,21]],
        levelup: [['triangle',392,392,214,.20],['sine',587,587,238,.21,75],['sine',784,784,310,.2,150]],
        death: [['triangle',240,130,320,.29],['triangle',150,48,590,.25,210],['sine',95,36,670,.23,230]],
        dash: [['noise',700,4700,146,.49],['sine',230,610,140,.24],['noise',3200,410,97,.26,83]],
        superball: [['sine',95,350,85,.42],['triangle',495,70,440,.30,42],['noise',5100,240,260,.32]],
        boss: [['sine',164,60,355,.51],['triangle',196,150,280,.29],['noise',510,170,300,.25],['triangle',145,90,480,.34,220],['sine',96,48,520,.48,220]],
        conquered: [['sine',135,49,330,.43],['noise',3300,100,230,.38],['triangle',440,660,220,.22,95]],
        victory: [['triangle',392,392,230,.22],['triangle',494,494,210,.2,109],['sine',587,587,310,.22,205],['triangle',784,784,490,.23,340]],
        latch: [['noise',3500,1000,75,.38],['triangle',650,350,80,.17],['noise',1900,210,120,.5,175],['sine',170,58,150,.32,175]],
        treasure: [['sine',523,523,380,.24],['sine',659,659,360,.21,72],['sine',784,784,400,.19,144],['sine',1047,1047,480,.19,217],['noise',7300,3400,200,.11]]
    };
    function synth(name, rate = 44100) {
        const layers = cues[name] || cues.hit;
        const length = Math.max(...layers.map(row => row[3]+(row[5]||0)));
        const data = new Float32Array(Math.ceil(length * rate / 1000));
        let seed = 392137;
        for (const [wave, start, end, ms, level, delay = 0] of layers) {
            const count = Math.floor(ms * rate / 1000), offset = Math.floor(delay * rate / 1000);
            let phase = 0, filtered = 0;
            for (let i=0; i<count; i++) {
                const f = i/count, hz = start * Math.pow(end/start, f);
                phase += hz / rate;
                let sample;
                if (wave === 'noise') {
                    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
                    filtered += (seed/2147483648 - 1 - filtered) * (1 - Math.exp(-6.283*hz/rate));
                    sample = filtered;
                } else if (wave === 'triangle') sample = 4*Math.abs(phase-Math.floor(phase+.5))-1;
                else sample = Math.sin(phase*Math.PI*2);
                const attack = Math.min(1, i / (.0025 * rate));
                data[offset+i] += sample * level * attack * (1-f)**2;
            }
        }
        return data;
    }
    const last = new Map(), bank = new Map(), active = new Set();
    const group = {hit:'contact',pellet:'contact',pierce:'contact',slice:'contact',blocked:'contact'};
    const gap = {contact: .052, gem:.06, crit:.075, return:.095, boss:.3, conquered:.25};
    let ctx, bus, enabled = true;
    try { enabled = localStorage.getItem('nb_audio') !== 'off'; } catch {}
    function unlock() {
        if (!enabled) return;
        try {
            if (!ctx) {
                const Audio = window.AudioContext || window.webkitAudioContext;
                if (!Audio) return;
                ctx = new Audio();
                bus = ctx.createGain();
                bus.gain.value = .6;
                bus.connect(ctx.destination);
            }
            if (ctx.state === 'suspended') ctx.resume()?.catch(()=>{});
        } catch { bus = null; }
    }
    function play(name) {
        if (!enabled || document.hidden) return;
        if (!ctx) unlock();
        if (!bus || ctx.state === 'closed' || !ctx.createBuffer) return;
        const now = ctx.currentTime, key = group[name] || name;
        if (now-(last.get(key) ?? -Infinity) < (gap[key] || .028)) return;
        if (active.size >= 16) return;
        last.set(key,now);
        if (!bank.has(name)) {
            const samples = synth(name);
            const buffer = ctx.createBuffer(1,samples.length,44100);
            buffer.getChannelData(0).set(samples);
            bank.set(name,buffer);
        }
        const src = ctx.createBufferSource();
        src.buffer = bank.get(name);
        src.connect(bus);
        src.onended = () => {active.delete(src);src.disconnect();};
        active.add(src);
        src.start();
    }
    function sync() {
        document.querySelectorAll('.sound-switch').forEach(button => {
            button.textContent = NB.t(enabled ? 'audio.on' : 'audio.off');
            button.setAttribute('aria-pressed',String(enabled));
        });
    }
    function toggle() {
        enabled = !enabled;
        try { localStorage.setItem('nb_audio', enabled?'on':'off'); } catch {}
        if (!enabled) for (const source of active) source.stop();
        else { unlock(); play('pick'); }
        sync();
        NB.Music?.update();
    }
    document.querySelectorAll('.sound-switch').forEach(b=>b.addEventListener('click',toggle));
    for (const event of ['pointerdown','keydown','touchend']) document.addEventListener(event,unlock,{capture:true, passive:true});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)for(const source of active)source.stop();});
    NB.Audio = {play,sync,synth,isEnabled:()=>enabled};
    sync();
})();
