const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
// Prueba de humo sin navegador. Ejecutar desde la raíz del proyecto.
// Valida la lógica de la interfaz con un DOM simulado; no verifica CSS ni píxeles.
const html = fs.readFileSync('index.html','utf8');
const noop=()=>{};
const visual = process.argv.includes('--visual');
const native = visual ? require('@napi-rs/canvas') : null;
const images = [];
class FakeImage {constructor(){this.complete=true;this.naturalWidth=256;}}
const LocalImage = visual ? class extends native.Image {
  set src(path){super.src=fs.readFileSync(path);images.push(this);}
  get src(){return super.src;}
} : FakeImage;
const ctx = new Proxy({createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})}, {get: (o,k) => k in o ? o[k] : noop});
let elements=[];
class El {
  constructor(tag='div', attrs={}) {
    this.tagName=tag; this.id=attrs.id||''; this.className=attrs.class||''; this.disabled='disabled' in attrs; this.children=[]; this.listeners={}; this.dataset={}; this.width=250;this.height=250;this.offsetHeight=50;this.offsetWidth=50;this._text='';this._html='';
    for(const [k,v] of Object.entries(attrs)) if(k.startsWith('data-')) this.dataset[k.slice(5)]=v;
    this.style={setProperty(k,v){this[k]=v}};
    this.classList={contains: c=>this.className.split(/\s+/).includes(c), add:(...cs)=>{this.className=[...new Set(this.className.split(/\s+/).concat(cs))].filter(Boolean).join(' ')}, remove:(...cs)=>{this.className=this.className.split(/\s+/).filter(c=>!cs.includes(c)).join(' ')},toggle:(c,force)=>{if(force===undefined) force=!this.classList.contains(c);force?this.classList.add(c):this.classList.remove(c);return force}};
  }
  appendChild(el){this.children.push(el);return el;}
  get width(){return this._width;}
  set width(v){this._width=v;if(this._canvas)this._canvas.width=v;}
  get height(){return this._height;}
  set height(v){this._height=v;if(this._canvas)this._canvas.height=v;}
  getContext(){if(!visual)return ctx;if(!this._canvas)this._canvas=native.createCanvas(this.width,this.height);return this._canvas.getContext('2d');}
  addEventListener(type, cb){(this.listeners[type]??=[]).push(cb);}
  getBoundingClientRect(){return {left:0,top:0,width:1440,height:840};}
  matches(sel){
    if(sel.startsWith('.'))return this.classList.contains(sel.slice(1));
    if(sel.startsWith('#'))return this.id===sel.slice(1);
    if(sel.startsWith('[data-'))return Object.hasOwn(this.dataset,sel.slice(6,-1));
    return this.tagName===sel;
  }
  querySelectorAll(sel){const out=[];for(const child of this.children){if(child.matches(sel))out.push(child);out.push(...child.querySelectorAll(sel));}return out;}
  querySelector(sel){return this.querySelectorAll(sel)[0]||null;}
  set textContent(v){this._text=String(v);this.children=[];this._html='';}
  get textContent(){return this._text;}
  set innerHTML(v){this._html=String(v);this.children=[];this._text='';parse(this._html,this);}
  get innerHTML(){return this._html;}
  click(){if(this.disabled)return; const e={target:this,stopPropagation:noop,preventDefault:noop};for(const cb of this.listeners.click||[])cb(e);this.onclick?.(e);}
  setAttribute(k,v){this[k]=v;}
}
function parse(markup, parent){
  const stack=[parent], voids=new Set(['img','input','link','meta','br','hr','source']);
  for(const match of markup.matchAll(/<!--[^]*?-->|<\/?[a-zA-Z][^>]*>/g)){
    const token=match[0]; if(token.startsWith('<!--'))continue;
    const tag=token.match(/^<\/?([\w-]+)/)?.[1];if(!tag)continue;
    if(token.startsWith('</')){if(!voids.has(tag)&&stack.length>1)stack.pop();continue;}
    const attrs={};for(const a of token.slice(tag.length+1,-1).matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) attrs[a[1]]=a[2]??a[3]??a[4]??'';
    const el=new El(tag,attrs);stack.at(-1).appendChild(el);
    if(!voids.has(tag)&&!token.endsWith('/>'))stack.push(el);
  }
}
const doc=new El('document');
parse(html,doc);
doc.getElementById=id=>doc.querySelector('#'+id);
doc.createElement=tag=>new El(tag);
const store=new Map();
let raf=0;
const motion={matches:false};
let plays=0;
class MockAudio {
  constructor(){this.state='running';this.currentTime=0;this.destination={};}
  createGain(){return {gain:{value:0},connect:noop};}
  createBuffer(ch,length,rate){assert.equal(ch,1);assert.equal(rate,44100);const samples=new Float32Array(length);return {getChannelData:()=>samples};}
  createBufferSource(){return {connect:noop,disconnect:noop,start(){plays++;this.onended?.();},stop:noop};}
}
const musicPlayers=[];
class MockMusic {
  constructor(src){this.src=src;this.paused=true;musicPlayers.push(this);}
  play(){this.paused=false;return Promise.resolve();}
  pause(){this.paused=true;}
}
const sandbox={Audio:MockMusic,document:doc,console,Image:LocalImage,DOMMatrix:visual?native.DOMMatrix:undefined,localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v))},AudioContext:MockAudio,innerWidth:1440,innerHeight:900,matchMedia:()=>motion,performance:{now:()=>1},requestAnimationFrame:()=>++raf,cancelAnimationFrame:noop,addEventListener:noop,setTimeout:fn=>{fn();},setInterval:noop,clearTimeout:noop};
sandbox.window=sandbox;
vm.createContext(sandbox);
for (const [,file] of html.matchAll(/<script src="([^"]+)"><\/script>/g)) {
  let source = fs.readFileSync(file,'utf8');
  // Instrumentación exclusivamente dentro del VM de prueba; el juego no expone estos métodos.
  if(visual && file==='js/main.js')source=source.replace('    window.arcadeStop = arcadeStop;', `    NB.__renderTest = {
    game, render:arcadeRender, update:arcadeUpdate,
    get player(){return player;}, get enemies(){return enemies;},
    openCards(){pendingLevelUps=1;level++;triggerLevelUp();},
    addEnemy:spawnTypedEnemy, damage:damageEnemy, shoot:shootAngle, hurt:damagePlayer,
    get stats(){return runStats;}, get chaos(){return chaos;}, get bonus(){return runBonusCoins;},
    setHint(n){hintTimer=n;}, clear(){enemies.length=0;bullets.length=0;enemyBullets.length=0;},
    enemyDraw:drawEnemy,
    get state(){return arcState;}, get bullets(){return bullets;},
    move(k){keys=k;}, activate:activatePower,
    setAim(x,y){mouseX=x;mouseY=y;},
    stage(i,n,difficulty='normal'){
        runConfig=i<0?{mode:'endless'}:{mode:'world',worldIdx:i,difficulty};
        arcadeInit();pendingBonusPicks=pendingLevelUps=0;arcState='playing';
        elLvlOverlay.classList.add('hidden');enemies.length=0;wave=n;spawnWave(n);
    }
    };
    window.arcadeStop = arcadeStop;`);
  vm.runInContext(source,sandbox,{filename:file});
}
const $=id=>doc.getElementById(id);
const run=code=>vm.runInContext(code,sandbox);
const visible=id=>!$(id).classList.contains('hidden');
$('btn-goto-shop').click();
assert(visible('shop'));assert(!visible('menu'));
assert.equal($('shop-money').textContent,'0');assert.equal($('stat-hp').textContent,'100');assert.equal($('stat-dmg').textContent,'10');
assert.equal($('gear-container').querySelectorAll('.inventory-item').length,1);
assert.equal($('chest-count').textContent,'0/3');assert.equal($('chests-container').children.length,3);
assert.equal($('daily-container').children.length,6);assert.equal($('upgrades-container').children.length,4);assert.equal($('powers-container').children.length,2);
$('gear-container').querySelector('.inventory-item').click();assert(visible('item-overlay'));sandbox.NB.GearUI.close();assert(!visible('item-overlay'));
const upgrades=doc.querySelectorAll('.tab-btn').find(x=>x.dataset.tab==='upgrades');upgrades.click();assert($('tab-upgrades').classList.contains('active'));
run('meta.money = 10000; updateShopUI();');
const old=Number($('shop-money').textContent);$('upgrades-container').children[0].querySelector('.btn-buy').click();assert(Number($('shop-money').textContent)<old);assert.equal($('stat-hp').textContent,'120');
$('daily-container').children[0].querySelector('.btn-buy').click();assert(visible('reward-overlay'));$('btn-reward-close').click();assert(!visible('reward-overlay'));assert.equal($('gear-container').querySelectorAll('.inventory-item').length,2);
$('btn-start-arcade').click();assert(visible('worlds'));assert.equal($('worlds-container').children.length,4);assert.equal($('worlds-container').children.filter(e=>e.disabled).length,3);
assert($('worlds-container').children[0].innerHTML.includes('Neon City'));
$('worlds-container').children[0].click();assert(visible('info'));
$('btn-arc-pause').click();assert(visible('arc-pause-overlay'));$('btn-arc-resume').click();assert(!visible('arc-pause-overlay'));
$('btn-arc-pause').click();$('btn-arc-pause-menu').click();assert(visible('shop'));$('btn-shop-back').click();assert(visible('menu'));$('btn-goto-leaderboard').click();assert(visible('leaderboard'));assert.equal($('user-best-score').textContent,'0');$('btn-leaderboard-back').click();
run("meta.worldsCleared=1; meta.bestStage[2]=4; NB.setLang('es'); showScreen('worlds');");
assert.equal($('worlds-title').textContent,'Elige tu mundo');assert.equal($('worlds-container').children.filter(e=>e.disabled).length,1);assert($('worlds-container').children[1].innerHTML.includes('Mejor: fase 4/12'));
run("showScreen('shop'); meta.chests[0]={type:'silver'}; updateShopUI();");
assert.equal($('chest-count').textContent,'1/3');assert(!$('chests-container').children[0].classList.contains('empty'));assert.equal($('shop-money').textContent,String(run('meta.money')));
const waveforms=new Set();
for(const name of ['blaster','shotgun','railgun','boomerang','crit','hurt','shield','dash','boss','latch','treasure']){
  const samples=sandbox.NB.Audio.synth(name);
  assert(samples.every(v=>Number.isFinite(v) && Math.abs(v)<=1));
  assert(samples.some(v=>Math.abs(v)>.04));
  waveforms.add(Buffer.from(samples.buffer).toString('base64'));
}
assert.equal(waveforms.size,11);
const sounds=doc.querySelectorAll('.sound-switch');
assert.equal(sounds.length,2);
sounds[0].click();assert.equal(store.get('nb_audio'),'off');
const silent=plays;sandbox.NB.Audio.play('crit');assert.equal(plays,silent);
sounds[1].click();assert.equal(store.get('nb_audio'),'on');
assert.equal(sounds[0].textContent,'Sonido activado');
assert(plays>0);
for(const id of ['wooden','silver','golden','epic','legendary']){
  motion.matches=id==='golden';
  run("meta.chests[0]={type:'"+id+"'};updateShopUI()");
  const oldMoney=run('meta.money');
  const count=run('meta.inventory.length');
  $('chests-container').querySelector('.btn-chest').click();
  assert(visible('reward-overlay'));assert($('shop').inert);
  const saved=JSON.parse(store.get('survival_meta'));
  assert.equal(saved.chests[0],null);assert(saved.money>oldMoney);
  if(id==='legendary')assert.equal(saved.inventory.length-count,2);
  run('openChest(0)');
  assert.equal(run('meta.money'),saved.money);
  assert.equal($('btn-reward-close').textContent,motion.matches?'CONTINUAR':'Saltar');
  if(!motion.matches)$('btn-reward-close').click();
  assert.equal($('btn-reward-close').textContent,'CONTINUAR');
  $('btn-reward-close').click();assert(!visible('reward-overlay'));assert(!$('shop').inert);
  assert.equal(run('meta.money'),saved.money);
}
motion.matches=false;
// Identity / daily progression and account-safe migration.
run("NB.setLang('en'); meta.worldsCleared=0; meta.currentHero='echo'; showScreen('menu')");
$('btn-goto-heroes').click();assert(visible('heroes'));assert.equal($('hero-name').textContent,'CORE');
assert.equal($('agent-grid').children.length,4);assert.equal(run('NB.Heroes.current(meta).id'),'core');
const baseHp=run('heroStats().hp'),baseSpd=run('heroStats().spd');
$('agent-grid').children[1].click();assert.equal($('hero-name').textContent,'VECTOR');assert($('hero-select').disabled);
run("meta.worldsCleared=1;NB.HeroUI.render()");
$('hero-select').click();assert.equal(run('meta.currentHero'),'vector');
assert.equal(run('heroStats().hp'),Math.round(baseHp*.9));
assert(Math.abs(run('heroStats().spd')-baseSpd*1.12)<1e-8);
$('btn-heroes-back').click();assert(visible('menu'));
$('btn-goto-shop').click();$('btn-shop-heroes').click();assert(visible('heroes'));$('btn-heroes-back').click();assert(visible('shop'));
run("meta.currentHero='core';meta.worldsCleared=3;showScreen('menu');meta.progression=null");
run("let rr=NB.Progression.createRun();rr.kills=55;rr.damage=1250;rr.stages=5;rr.seconds=93");
assert(run("NB.Progression.finish(meta,rr,'death')"));assert(!run("NB.Progression.finish(meta,rr,'death')"));
$('btn-goto-missions').click();assert(visible('missions'));assert.equal($('mission-daily').children.length,3);assert.equal($('mission-achievements').children.length,6);
assert(visible('mission-last'));const beforeClaim=run('meta.money');
$('mission-daily').children[0].querySelector('.mission-claim').click();
assert.equal(run('meta.money'),beforeClaim+40);assert($('mission-daily').children[0].querySelector('.mission-claim').disabled);
assert(!run("NB.Progression.claim(meta,'dKills','daily')"));
run("NB.Progression.sync(meta,'2000-01-01')");assert.equal(run('meta.progression.daily.counters.kills'),0);assert.equal(run('meta.progression.lifetime.kills'),55);
$('btn-missions-back').click();assert(visible('menu'));
for(const id of ['blaster','shotgun','railgun','boomerang'])for(const rarity of ['common','rare','epic','legendary'])assert(sandbox.NB.Assets.has(sandbox.NB.WeaponArt.key(id,rarity)));
for(const fn of doc.listeners.pointerdown)fn();
assert(musicPlayers.at(-1).src.endsWith('menu.ogg')&&!musicPlayers.at(-1).paused);
sandbox.NB.Music.set('toxic',true);assert(musicPlayers.at(-1).src.endsWith('toxic-boss.ogg'));
sandbox.NB.Music.hold(true);assert(musicPlayers.at(-1).paused);
sandbox.NB.Music.hold(false);assert(!musicPlayers.at(-1).paused);
doc.querySelectorAll('.music-switch')[0].click();assert(musicPlayers.at(-1).paused);assert.equal(store.get('nb_music'),'off');
doc.querySelectorAll('.music-switch')[0].click();assert(!musicPlayers.at(-1).paused);
run("meta.progression=null; meta.currentHero='core'; meta.worldsCleared=1; NB.setLang('es')");
// Chaos difficulty, pact and incident logic independent of save/account implementation.
run("worldDifficulty='normal';meta.worldsCleared=1;meta.chaos=null;showScreen('worlds')");
$('difficulty-bar').children[1].click();assert.equal($('worlds-container').children.filter(e=>!e.disabled).length,2);
$('difficulty-bar').children[2].click();assert.equal($('worlds-container').children.filter(e=>!e.disabled).length,1);
assert(run("NB.Chaos.record(meta,1,'hard',10,true)"));assert(!run("NB.Chaos.record(meta,1,'hard',10,true)"));
run("renderWorlds()");assert.equal($('worlds-container').children.filter(e=>!e.disabled).length,2);
$('difficulty-bar').children[0].click();assert.equal(run('meta.worldsCleared'),1);
const C=sandbox.NB.Chaos,c=C.create('nightmare'),hero={x:200,y:200,hp:50,maxHp:100},map={w:800,h:600};
assert(!C.choose(c,'overload',hero));c.choice=4;assert(C.choose(c,'overload',hero));assert(!C.choose(c,'repair',hero));assert.equal(c.left,2);
assert.equal(C.complete(c),0);assert.equal(c.left,1);C.complete(c);assert.equal(c.pact,null);
c.choice=8;assert(C.choose(c,'bounty',hero));assert.equal(C.complete(c),12);assert.equal(C.complete(c),12);assert.equal(C.complete(c),0);
c.choice=12;assert(C.choose(c,'repair',hero));assert.equal(hero.hp,75);
assert.equal(C.incident(c,5,true,()=>0),null);
C.incident(c,2,false,()=>0);assert.equal(c.event.id,'supply');C.configure(c,hero,map,[], 'neon',()=>0);
hero.x=c.event.x;hero.y=c.event.y;let gain=0;C.update(c,100,hero,map,()=>{},n=>gain+=n);C.update(c,100,hero,map,()=>{},n=>gain+=n);assert.equal(gain,8);assert.equal(hero.hp,90);
C.incident(c,3,false,()=>0);assert.equal(c.event.id,'hazard');C.configure(c,hero,map,[],'toxic',()=>0);
hero.x=c.event.x;hero.y=c.event.y;let hurt=0;
C.update(c,1399,hero,map,n=>hurt+=n,()=>{});assert.equal(hurt,0);C.update(c,1,hero,map,n=>hurt+=n,()=>{});assert.equal(hurt,12);C.update(c,500,hero,map,n=>hurt+=n,()=>{});assert.equal(hurt,12);
C.incident(c,4,false,()=>.99);assert.equal(c.event.id,'hunter');const target={hp:40,maxHp:40,speed:1,rank:'normal'};C.configure(c,hero,map,[target],'crimson');assert(target.chaosHunter);assert.equal(C.hunted(c,target),10);assert.equal(C.hunted(c,target),0);
run("meta.chaos=null;worldDifficulty='normal';showScreen('menu')");
console.log('PASS: difficulty locks/records, capped pacts, supply pickup, telegraphed hazard and marked bounty.');
// Release notes: manually accessible to guests and offered once per authenticated account/release.
// No auth credentials, network or real account service are simulated.
run("NB.setLang('es');showScreen('menu')");
// Sin login conectado (aquí no hay Supabase) el botón «Sign in» del invitado está oculto
assert(!visible('guest-access'));assert(!visible('updates-overlay'));
assert.equal($('btn-updates').querySelector('[data-i18n]').textContent,'Actualizaciones');
$('btn-updates').click();assert(visible('updates-overlay'));assert($('menu').inert);
assert.equal($('updates-cards').children.length,3);assert.equal($('updates-coming').children.length,2);
assert.equal($('updates-version-badge').textContent,'v0.8.0');
assert.equal($('updates-release-title').textContent,'Chaos Update');
$('updates-version').value='identity-progression';
for(const fn of $('updates-version').listeners.change)fn();
assert.equal($('updates-version-badge').textContent,'v0.7.0');
assert.equal($('updates-release-title').textContent,'Identity & Progression');
$('btn-updates-close').click();assert(!visible('updates-overlay'));assert(!$('menu').inert);
assert(![...store.keys()].some(k=>k.startsWith('nb_updates_seen_v1:')));
let loginEvents=0;sandbox.NB.Updates.bindLogin(()=>loginEvents++);assert(visible('guest-access'));$('btn-account-signin').click();assert.equal(loginEvents,1);
sandbox.NB.Updates.setSession('test-account-A');assert(visible('updates-overlay'));assert(!visible('guest-access'));
assert.equal($('updates-version-badge').textContent,'v0.8.0');
$('btn-updates-done').click();assert(!visible('updates-overlay'));assert.equal(store.get('nb_updates_seen_v1:test-account-A'),'chaos-update');
sandbox.NB.Updates.setSession(null);assert(visible('guest-access'));assert(!visible('updates-overlay'));
sandbox.NB.Updates.setSession('test-account-A');assert(!visible('updates-overlay'));
$('btn-updates').click();assert(visible('updates-overlay'));$('btn-updates-close').click();
sandbox.NB.Updates.setSession('test-account-B');assert(visible('updates-overlay'));
sandbox.NB.Updates.setSession(null);assert(!visible('updates-overlay'));assert(!store.has('nb_updates_seen_v1:test-account-B'));
run("showScreen('shop')");sandbox.NB.Updates.setSession('test-account-B');assert(!visible('updates-overlay'));
run("showScreen('menu')");assert(visible('updates-overlay'));
$('btn-updates-done').click();assert(store.has('nb_updates_seen_v1:test-account-B'));
store.set('nb_updates_seen_v1:test-account-C','identity-progression');
sandbox.NB.Updates.setSession('test-account-C');assert(visible('updates-overlay'));$('btn-updates-close').click();
assert.equal(store.get('nb_updates_seen_v1:test-account-C'),'chaos-update');
const originalSet=sandbox.localStorage.setItem,originalGet=sandbox.localStorage.getItem;
sandbox.localStorage.setItem=()=>{throw new Error('Storage unavailable');};
sandbox.localStorage.getItem=()=>{throw new Error('Storage unavailable');};
sandbox.NB.Updates.setSession('test-account-D');assert(visible('updates-overlay'));$('btn-updates-close').click();
sandbox.NB.Updates.setSession(null);sandbox.NB.Updates.setSession('test-account-D');assert(!visible('updates-overlay'));
sandbox.localStorage.setItem=originalSet;sandbox.localStorage.getItem=originalGet;
sandbox.NB.Updates.setSession(null);assert(visible('guest-access'));sandbox.NB.Updates.bindLogin(null);assert(!visible('guest-access'));
console.log('PASS: visual release notes, history, guest prompt, login bridge, per-account and version dismissal, app navigation and blocked storage.');
console.log('PASS: agent locks, selection and tradeoffs, mission claims/day rollover, 16 weapon icons, music context and mute.');
console.log('PASS: 5 chest rarities, skip, reduced motion, single grant, sound + persistence.');
console.log('PASS: boot, menu, armory, item detail, tabs, upgrades, daily shop, reward, world locks/progress, game initialization, pause/resume, records, ES, chest counter.');

if(visual)(async()=>{
  await Promise.all(images.map(i=>i.decode()));
  for(const key of Object.keys(sandbox.NB.ART_PATHS))assert(sandbox.NB.Assets.get(key),key);
  run("meta.worldsCleared=2; meta.hasPlayed=true; showScreen('worlds');");
  $('worlds-container').children[0].click();
  const test=sandbox.NB.__renderTest;
  test.openCards();
  assert.equal($('powerup-container').children.length,3);
  assert($('powerup-container').children.every(c=>c.tagName==='button' && c.innerHTML.includes('pw-art')));
  $('powerup-container').children[0].click();
  assert(!visible('arc-levelup-overlay'));
  // Escena de prueba de todos los tipos, con su inicialización real y su render real.
  test.clear();
  const p=test.player;test.setHint(0);p.x=720;p.y=395;p.invincible=0;
  const types=Object.keys(sandbox.NB.ENEMY_TYPES);
  types.forEach((id,i)=>test.addEnemy(id,140+(i%6)*225,95+Math.floor(i/6)*205,{}));
  assert.equal(test.enemies.length,types.length);
  test.enemies.forEach(e=>{e.angle=.5;});
  // Señales activas, impacto y proyectiles de ambos bandos.
  const traffic=test.enemies.find(e=>e.type==='traffic_light');traffic.phase='amber';
  const lancer=test.enemies.find(e=>e.type==='lancer');lancer.state='aim';lancer.chargeAngle=.2;
  test.damage(test.enemies[0],1,{source:'bullet'});
  test.game.spawnEnemyBullet(p.x+100,p.y+40,Math.PI,4,7,5);
  test.shoot(0);
  test.render();
  const out=process.argv[process.argv.indexOf('--visual')+1];
  if(out)fs.writeFileSync(out,$('arcadeCanvas')._canvas.toBuffer('image/png'));
  // Ejecutar actualización y render en una partida normal.
  test.clear();test.addEnemy('zapper',p.x+210,p.y,{});
  for(let i=0;i<20;i++){test.update(1000/60);test.render();}
  for(const [world,stage,type] of [[0,5,'traffic_light'],[0,10,'mainframe'],[1,6,'mother_slime'],[1,12,'sludge_king'],[2,8,'twin_core'],[2,15,'the_core'],[-1,5,null],[-1,10,null],[-1,30,null]]){
    test.stage(world,stage);
    if(type)assert(test.enemies.some(e=>e.type===type),type);
    test.update(16);test.render();
    if(type==='twin_core'){
      const twin=test.enemies.find(e=>e.type===type);
      test.damage(twin,twin.hp*10,{source:'bullet'});
      test.player.invincible=6000;
      for(let k=0;k<64;k++)test.update(50);
      assert.equal(test.enemies.filter(e=>e.type===type&&!e.dead).length,2);
      test.render();
    }
  }
  for(const id of ['blaster','shotgun','railgun','boomerang']){
    test.stage(0,1);test.clear();test.player.weapon=id;
    test.addEnemy('slime',test.player.x+160,test.player.y,{});
    test.shoot(0);assert.equal(test.bullets.length,id==='shotgun'?3:1);
    test.shoot(0);assert.equal(test.bullets.length,id==='shotgun'?3:1);
    for(let i=0;i<22;i++){test.update(16.67);test.render();}
    assert(test.enemies[0].hp<test.enemies[0].maxHp);
  }
  test.stage(0,1);test.move({d:true});test.player.power='dash';test.activate();
  const x=test.player.x;test.update(1000/60);assert(Math.abs(test.player.x-x-12*test.player.speedMult)<1e-6);
  test.render();$('btn-arc-pause').click();const pos=test.player.x;
  test.update(50);assert.equal(test.player.x,pos);$('btn-arc-resume').click();
  assert.equal(test.state,'playing');
  console.log('PASS: boss stages, twin revival, endless, all weapons, dash and pause.');
  // Recorrer las 37 fases con bajas forzadas para verificar transiciones y recompensas.
  run('meta.worldsCleared=0;meta.chests=[null,null,null];');
  for(const [idx,total] of [[0,10],[1,12],[2,15]]){
    test.stage(idx,1);
    test.player.invincible=1e7;
    for(let n=1;n<=total;n++){
      assert(test.enemies.length>0);
      test.render();
      for(let attempt=0;attempt<10 && test.state==='playing';attempt++){
        for(const e of [...test.enemies])test.damage(e,1e8,{source:'bullet'});
        test.update(16);
        while(test.state==='levelup')$('powerup-container').children[0].click();
      }
      if(n<total){
        assert.equal(test.state,'waveclear');
        for(let i=0;i<25;i++)test.update(100);
        if(test.state==='anomaly'){
          assert(visible('arc-chaos-overlay'));assert.equal($('chaos-options').children.length,3);
          const hp=test.player.hp, prior=test.bonus;
          const choose=$('chaos-options').children[n%2];
          choose.click();assert.equal(test.state,'playing');assert(!visible('arc-chaos-overlay'));assert.equal(test.chaos.left,2);
          choose.click();assert.equal(test.chaos.left,2);assert.equal(test.bonus,prior);
        }
      }
    }
    assert.equal(test.state,'victory');assert(visible('arc-victory-overlay'));
    const money=run('meta.money');test.update(16);assert.equal(run('meta.money'),money);
    const save=JSON.parse(store.get('survival_meta'));
    assert.equal(save.worldsCleared,idx+1);assert.equal(save.chests.filter(Boolean).length,idx+1);
  }
  assert.equal(run('meta.progression.lifetime.clears'),3);
  assert.equal(run('meta.progression.lifetime.stages'),37);
  assert.equal(run('meta.progression.last.stages'),15);
  test.stage(2,15);assert(musicPlayers.at(-1).src.endsWith('crimson-boss.ogg'));
  run("meta.currentHero='bastion'");test.stage(0,1);assert(test.player.agentShield);const hp=test.player.hp;
  test.hurt(20);assert.equal(test.player.hp,hp);assert(!test.player.agentShield);
  test.player.invincible=0;test.hurt(20);assert(test.player.hp<hp);assert(test.stats.taken>0);
  test.player.invincible=0;test.hurt(1e9);assert.equal(test.state,'dead');assert(visible('arc-death-overlay'));assert( $('death-run-stats').children.length===6 );
  assert.equal(run('meta.progression.last.outcome'),'death');
  run("meta.currentHero='echo'");test.stage(0,1);assert(test.player.xpMult>=1.2);assert.equal(test.player.agent,'echo');
  run("meta.currentHero='core';NB.Equipment.findItem(meta,meta.equipped.weapon).rarity='legendary'");test.stage(0,1);test.shoot(0);assert.equal(test.bullets[0].rarity,'legendary');test.render();
  // Hard clear never modifies the normal record; unlocks Nightmare only here.
  run("meta.chaos=null;meta.chests=[null,null,null]");
  test.stage(0,10,'hard');assert.equal(test.chaos.mode,'hard');test.player.invincible=1e7;
  for(let n=0;n<10&&test.state==='playing';n++){for(const e of [...test.enemies])test.damage(e,1e8,{source:'bullet'});test.update(16);}
  assert.equal(test.state,'victory');assert(run("NB.Chaos.entry(meta,1,'hard').cleared"));assert(run("NB.Chaos.unlocked(meta,0,'nightmare')"));assert(!run("NB.Chaos.unlocked(meta,1,'nightmare')"));assert.equal(run('meta.worldsCleared'),3);
  assert(!visible('btn-victory-next'));
  test.stage(0,2,'nightmare');assert.equal(test.chaos.mode,'nightmare');assert(test.chaos.event);test.render();
  console.log('PASS: real Hard clear unlocks Nightmare, separate saves, no next-world bypass; event render.');
  console.log('PASS: live hero passives, unique rarity projectile, end-run stats, boss track and 37 simulated stages.');

  console.log('PASS: decoded '+images.length+' images; '+types.length+' enemy types rendered; skill cards selectable; simulated combat canvas updated.');
})().catch(err=>{console.error(err);process.exitCode=1;});
