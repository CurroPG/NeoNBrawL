/*
 * Neon Brawl — original raster art. Rebuild with Node and @napi-rs/canvas.
 * The game uses pre-rendered PNGs; there is no runtime dependency or CDN.
 * Each drawing uses a 100 × 100 coordinate system centred at (0,0).
 */
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '../public/art');
const OUTLINE = '#100d22';
const PALETTE = {
  green:['#c9ffba','#55e989','#168653'], cyan:['#c0faff','#20cce6','#1763a5'],
  violet:['#e8c5ff','#b17af4','#5937b2'], pink:['#ffd4f4','#fa61ba','#a62479'],
  red:['#ffcab1','#fb655f','#a62242'], amber:['#fff0ae','#febd4d','#b96522'],
  gold:['#fff5b0','#ffcf4f','#b98420'], blue:['#d6ecff','#729afe','#3c4bb4'],
  steel:['#e3efff','#91a9c5','#435d7f'], dark:['#adb9d6','#52627e','#232941'],
  lime:['#f0ffac','#aedf39','#5a8b19'], white:['#ffffff','#d5ddf6','#8c82ba'],
  onyx:['#c7a6eb','#65557a','#251f43'],
};
let c;
function gradient(p,y0=-42,y1=43) {
  if(typeof p==='string')return p;
  const g=c.createLinearGradient(-24,y0,28,y1);
  p.forEach((v,i)=>g.addColorStop(i/(p.length-1),v));return g;
}
function drawPath(fn,fill,stroke=OUTLINE,width=3.4) {
  c.beginPath();fn(c);c.lineJoin='round';c.lineCap='round';
  if(fill){c.fillStyle=gradient(fill);c.fill();}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
function poly(pts,fill,stroke=OUTLINE,w=3.4){drawPath(a=>{a.moveTo(...pts[0]);pts.slice(1).forEach(p=>a.lineTo(...p));a.closePath();},fill,stroke,w)}
function line(pts,col,w=3){drawPath(a=>{a.moveTo(...pts[0]);pts.slice(1).forEach(p=>a.lineTo(...p));},null,col,w)}
function oval(x,y,rx,ry,fill,stroke=OUTLINE,w=3.4){drawPath(a=>a.ellipse(x,y,rx,ry,0,0,Math.PI*2),fill,stroke,w)}
function rr(x,y,w,h,r,fill,stroke=OUTLINE,sw=3.4){drawPath(a=>a.roundRect(x,y,w,h,r),fill,stroke,sw)}
function rad(n,r,rot=-Math.PI/2,inner=r){return Array.from({length:n},(_,i)=>{const a=rot+i*Math.PI*2/n,l=i%2?inner:r; return [Math.cos(a)*l,Math.sin(a)*l]});}
function arc(x,y,r,start,end,col,w=3){drawPath(a=>a.arc(x,y,r,start,end),null,col,w)}
function shine(pts){line(pts,'#ffffffaa',2.4)}
function dot(x,y,r,col='#fff'){oval(x,y,r,r,col,null)}
function highlight(x,y,r=3){dot(x,y,r,'#ffffffb0')}
function shadow(x=0,y=28,rx=36,ry=12){oval(x,y,rx,ry,'#0c0b2260',null)}
function shift(x,y,ang,scale,fn){c.save();c.translate(x,y);c.rotate(ang);c.scale(scale,scale);fn();c.restore();}
function panel(p,r=38,n=8){
  poly(rad(n,r,Math.PI/n),p);poly(rad(n,r*.76,Math.PI/n),['#3b4369','#1a2035','#15182c'],OUTLINE,2.1);
  arc(0,0,r*.86,Math.PI*1.03,Math.PI*1.45,p[0],3);
}
function gem(p,size=1) {
 shift(0,0,0,size,()=>{
  poly([[-31,-8],[-18,-30],[20,-30],[34,-8],[0,36]],p);
  poly([[-31,-8],[-17,-10],[0,36]],p[2],null);
  poly([[-17,-10],[-8,-26],[8,-26],[20,-10],[0,36]],[p[0],p[1],p[2]],p[2],1.3);
  poly([[34,-8],[20,-10],[0,36]],p[1],null);
  shine([[-24,-10],[-16,-24],[-4,-27]]);
 });
}
function bolt(p=PALETTE.gold) {poly([[2,-43],[-28,5],[-5,5],[-12,43],[33,-15],[8,-15],[16,-43]],p);shine([[0,-34],[-17,-5],[-4,-5]]);}
function heart(p=PALETTE.red) {
 drawPath(a=>{a.moveTo(0,36);a.bezierCurveTo(-11,21,-45,1,-39,-20);a.bezierCurveTo(-34,-43,-9,-41,0,-24);a.bezierCurveTo(11,-42,33,-40,40,-20);a.bezierCurveTo(46,1,13,22,0,36);a.closePath()},p);
 arc(-19,-18,11,Math.PI,Math.PI*1.55,'#ffffffb8',4);line([[22,12],[13,22]],p[2],3);
}
function shield(p=PALETTE.blue,kind='normal'){
  drawPath(a=>{a.moveTo(0,-39);a.lineTo(35,-25);a.lineTo(31,8);a.quadraticCurveTo(21,27,0,40);a.quadraticCurveTo(-21,27,-31,8);a.lineTo(-35,-25);a.closePath()},PALETTE.steel);
  drawPath(a=>{a.moveTo(0,-29);a.lineTo(25,-19);a.lineTo(22,5);a.quadraticCurveTo(15,21,0,30);a.quadraticCurveTo(-15,21,-22,5);a.lineTo(-25,-19);a.closePath()},p,OUTLINE,2.2);
  if(kind==='energy'){poly(rad(6,14),PALETTE.cyan);dot(0,0,6,'#efffff');}
  else {poly([[0,-18],[5,-5],[18,0],[5,5],[0,18],[-5,5],[-18,0],[-5,-5]],p[0],null);}
  shine([[-26,-24],[0,-34],[12,-29]]);
}
function ring(p) {
  shadow(0,30,27,8);
  oval(0,10,28,30,PALETTE.gold);oval(0,10,17,20,'#00000000',OUTLINE,4);
  // Punch the transparent centre through the ring; then draw faceted gemstone above.
  c.save();c.globalCompositeOperation='destination-out';oval(0,10,15,18,'#fff',null);c.restore();
  arc(0,10,23,Math.PI*.82,Math.PI*1.28,'#fff8ce',3);
  shift(0,-20,0,.66,()=>gem(p));rr(-16,-9,32,8,3,PALETTE.gold);
}
function gun(kind='blaster') {
  const p=kind==='railgun'?PALETTE.cyan:kind==='shotgun'?PALETTE.amber:PALETTE.violet;
  shift(0,0,-.32,1,()=>{
    rr(-31,11,18,29,4,PALETTE.dark);poly([[-27,8],[-8,8],[-15,33],[-31,33]],p);
    rr(-40,-20,65,35,7,PALETTE.dark);
    rr(-34,-15,59,23,5,p);
    if(kind==='shotgun'){rr(14,-21,25,11,4,PALETTE.steel);rr(14,-6,25,11,4,PALETTE.steel);rr(34,-23,10,31,3,PALETTE.dark);}
    else if(kind==='railgun'){rr(8,-21,34,11,3,PALETTE.steel);rr(8,3,34,11,3,PALETTE.steel);line([[16,-3],[40,-3]],'#b8ffff',5);}
    else {rr(19,-17,21,27,4,PALETTE.steel);rr(35,-11,9,15,3,PALETTE.cyan);}
    rr(-19,-13,23,7,3,'#151834',null);line([[-16,-9],[-1,-9]],p[0],3);
    rr(-29,-25,23,5,2,PALETTE.steel);
    shine([[-28,-16],[-6,-16]]);dot(-27,1,3,p[0]);
  });
}
function armor(kind){
 const p=kind==='vest'?PALETTE.cyan:kind==='thorns'?PALETTE.lime:PALETTE.steel;
 poly([[-20,-37],[-36,-23],[-36,31],[-18,38],[18,38],[36,31],[36,-23],[20,-37],[10,-20],[-10,-20]],PALETTE.dark);
 poly([[-20,-30],[-29,-20],[-28,26],[-17,32],[17,32],[28,26],[29,-20],[20,-30],[9,-14],[-9,-14]],p);
 line([[0,-9],[0,29]],OUTLINE,4);rr(-24,-8,17,20,4,kind==='plate'?PALETTE.blue:PALETTE.dark);rr(7,-8,17,20,4,kind==='plate'?PALETTE.blue:PALETTE.dark);
 if(kind==='thorns'){for(const x of [-1,1]){poly([[x*22,-20],[x*43,-29],[x*34,-4]],PALETTE.steel);poly([[x*24,11],[x*43,20],[x*26,25]],PALETTE.steel);}}
 if(kind==='plate')poly([[0,-19],[16,-7],[12,17],[0,27],[-12,17],[-16,-7]],PALETTE.blue);
 else rr(-8,17,16,8,3,PALETTE.steel);
 shine([[-22,-24],[-25,-9]]);
}
function boomerang(){
 poly([[-38,-30],[-28,-36],[1,-10],[32,-34],[40,-20],[13,27],[0,36],[-15,25]],PALETTE.pink);
 poly([[-28,-25],[0,0],[29,-24],[12,17],[0,23],[-10,16]],PALETTE.steel,OUTLINE,2);
 shine([[-30,-26],[-14,-10]]);dot(0,13,5,'#fff');
}
function chest(p,gemColor){
 shadow(0,29,40,9);
 rr(-39,-17,78,50,10,PALETTE.dark);rr(-36,-12,72,41,7,p,OUTLINE,2.4);
 drawPath(a=>{a.moveTo(-39,-8);a.lineTo(-39,-18);a.quadraticCurveTo(-35,-39,-20,-39);a.lineTo(20,-39);a.quadraticCurveTo(35,-39,39,-18);a.lineTo(39,-8);a.closePath()},p);
 for(const x of [-26,18]){rr(x,-37,8,66,2,PALETTE.steel,OUTLINE,2);}
 rr(-41,-12,82,10,4,PALETTE.steel,OUTLINE,2.4);
 rr(-12,-17,24,27,5,PALETTE.gold);if(gemColor){shift(0,-3,0,.32,()=>gem(gemColor));}else{rr(-3,-8,6,12,2,'#4e351d',null);}
 shine([[-31,-23],[-26,-31],[-15,-34]]);
}
function arrow(angle=0,p=PALETTE.cyan,x=0,y=0,s=1){
 shift(x,y,angle,s,()=>{poly([[-35,-8],[9,-8],[9,-22],[38,0],[9,22],[9,8],[-35,8]],p);shine([[-28,-5],[13,-5],[13,-15]]);});
}
function target(p=PALETTE.red){
 oval(0,0,33,33,p);oval(0,0,24,24,PALETTE.white);oval(0,0,14,14,p);dot(0,0,5,'#fff');
 shift(15,-13,-.7,.78,()=>arrow(0,PALETTE.gold));
}
function magnet(){
 drawPath(a=>{a.moveTo(-33,-32);a.lineTo(-12,-32);a.lineTo(-12,10);a.quadraticCurveTo(0,30,12,10);a.lineTo(12,-32);a.lineTo(33,-32);a.lineTo(33,8);a.quadraticCurveTo(33,41,0,41);a.quadraticCurveTo(-33,41,-33,8);a.closePath()},PALETTE.red);
 rr(-33,-33,21,18,2,PALETTE.steel);rr(12,-33,21,18,2,PALETTE.cyan);
 line([[-9,-38],[-3,-43],[3,-38],[9,-43]],'#c4faff',2.5);
}
function flame(p=PALETTE.amber){
 drawPath(a=>{a.moveTo(0,-43);a.bezierCurveTo(10,-16,28,-26,25,-5);a.bezierCurveTo(36,-12,45,13,24,31);a.bezierCurveTo(0,51,-39,31,-38,7);a.bezierCurveTo(-38,-6,-22,-12,-23,-25);a.bezierCurveTo(-10,-13,-8,-32,0,-43);a.closePath()},p);
 drawPath(a=>{a.moveTo(4,-11);a.bezierCurveTo(11,5,29,23,6,35);a.bezierCurveTo(-11,42,-25,25,-16,9);a.lineTo(-7,17);a.closePath()},['#fffbd1','#ffe487','#fd922f'],OUTLINE,2);
}
function frost(){
 for(let k=0;k<6;k++){shift(0,0,k*Math.PI/3,1,()=>{line([[0,0],[0,-37]],OUTLINE,13);line([[0,0],[0,-37]],'#b4f1ff',8);line([[-13,-19],[0,-26],[13,-19]],OUTLINE,8);line([[-13,-19],[0,-26],[13,-19]],'#79d7ff',5);});}
 poly(rad(6,10),PALETTE.cyan);
}
function droplet(p){
 drawPath(a=>{a.moveTo(0,-41);a.bezierCurveTo(8,-22,32,-1,32,17);a.bezierCurveTo(32,50,-32,50,-32,17);a.bezierCurveTo(-32,-1,-8,-22,0,-41);a.closePath()},p);oval(-12,3,7,12,'#ffffff96',null);
}
function explosion(p=PALETTE.amber){
 poly(rad(18,42,-.8,24),p);poly(rad(14,26,.1,14),['#fff6b8','#ffe783','#ff8a45'],OUTLINE,1.8);dot(0,0,9,'#fff');
}
function star(p=PALETTE.gold,r=38){poly(rad(10,r,-Math.PI/2,r*.46),p);shine([[-3,-27],[-10,-7],[-24,-5]]);}
function cross(p=PALETTE.green){poly([[-12,-35],[12,-35],[12,-12],[35,-12],[35,12],[12,12],[12,35],[-12,35],[-12,12],[-35,12],[-35,-12],[-12,-12]],p);shine([[-8,-30],[7,-30]]);}
function orb(p=PALETTE.violet){oval(0,0,38,38,PALETTE.dark);oval(0,0,32,32,p,OUTLINE,2);arc(0,0,22,-2.8,-1,'#ffffffc0',4);oval(10,9,9,9,p[0],null);dot(-12,-12,4,'#fff');}
function blade(p=PALETTE.cyan){poly([[-38,-6],[13,-30],[39,-14],[17,5],[-29,30],[-18,9]],p);poly([[-38,-6],[17,5],[39,-14],[13,-30]],p[0],null);rr(-18,10,19,10,3,PALETTE.dark);}
function skull(p=PALETTE.lime){oval(0,-7,34,30,p);rr(-21,10,42,26,8,p);oval(-13,-7,10,12,OUTLINE,null);oval(13,-7,10,12,OUTLINE,null);poly([[0,2],[-5,12],[5,12]],OUTLINE,null);line([[-9,24],[-9,35]],OUTLINE,2);line([[9,24],[9,35]],OUTLINE,2);shine([[-23,-24],[-13,-30]]);}
function wall(){rr(-37,-31,74,62,7,PALETTE.steel);for(let y=-13;y<31;y+=20)line([[-35,y],[35,y]],OUTLINE,3);for(let x of [-12,13]){line([[x,-29],[x,-13]],OUTLINE,3);line([[-x,-13],[-x,7]],OUTLINE,3);line([[x,7],[x,29]],OUTLINE,3);}shift(9,-7,-.4,.72,()=>arrow(0,PALETTE.cyan));}
function lightning(){shift(-12,0,-.12,.8,()=>bolt(PALETTE.cyan));shift(18,10,.16,.58,()=>bolt(PALETTE.gold));}
function speed(){line([[-38,-18],[-17,-18]],PALETTE.cyan[0],5);line([[-43,5],[-19,5]],PALETTE.cyan[1],5);line([[-36,23],[-11,23]],PALETTE.cyan[0],4);shift(9,0,0,.85,()=>bolt());}
function chain(){for(const x of [-1,1])shift(x*18,x*14,-.6,.68,()=>{rr(-26,-15,52,30,15,PALETTE.steel);c.save();c.globalCompositeOperation='destination-out';rr(-16,-6,32,12,6,'#fff',null);c.restore();});shift(0,-1,0,.45,()=>bolt());}
function skillArt(id) {
 switch(id){
  case 'dmg':return explosion(); case 'spd':return speed(); case 'rapid':shift(-9,-12,-.12,.7,()=>gun());shift(14,16,-.12,.65,()=>gun());return;
  case 'hp':return heart(); case 'pierce':for(const x of [-20,4,28]) rr(x-5,-27,10,54,4,PALETTE.dark);shift(-2,0,-.15,1,()=>arrow());return;
  case 'vamp':heart(PALETTE.pink);poly([[-20,-11],[-7,-11],[-12,9]],PALETTE.white);poly([[7,-11],[20,-11],[12,9]],PALETTE.white);return;
  case 'magnet':return magnet();case 'armor':return shield();case 'exp':return star(PALETTE.violet);case 'heal':cross();shift(23,-22,0,.36,()=>heart());return;
  case 'front':arrow(-Math.PI/2,PALETTE.violet,-17,0,.86);arrow(-Math.PI/2,PALETTE.cyan,17,0,.86);return;
  case 'diag':arrow(-Math.PI/4,PALETTE.blue,10,-10,.85);arrow(Math.PI/4,PALETTE.cyan,10,12,.85);return;
  case 'rear':arrow(Math.PI,PALETTE.violet,0,0,.92);return;
  case 'side':arrow(-Math.PI/2,PALETTE.blue,0,-16,.65);arrow(Math.PI/2,PALETTE.cyan,0,16,.65);return;
  case 'wall':return wall();case 'ricochet':line([[-39,24],[-3,-28],[35,13]],OUTLINE,10);line([[-39,24],[-3,-28],[35,13]],'#9bc8ff',5);dot(-3,-28,8,'#fff');shift(28,8,.7,.5,()=>arrow(0,PALETTE.cyan));return;
  case 'crit':return target();case 'lvlheal':heart(PALETTE.green);shift(21,-22,0,.52,()=>cross(PALETTE.white));return;
  case 'blades':shift(0,-20,0,.64,()=>blade());shift(19,15,2.05,.64,()=>blade());shift(-19,15,-2.05,.64,()=>blade());dot(0,0,6,'#bcf8ff');return;
  case 'shield':return shield(PALETTE.cyan,'energy');case 'fire':return flame();case 'ice':return frost();
  case 'poison':return skull();case 'lightning':return lightning();
 }
}
function robot(p,visorColor='#e5ffbd',angry=false){
 // Segmented outer hull and directional visor: it faces right (angle=0).
 oval(0,0,39,39,PALETTE.dark);
 for(const y of [-1,1]){rr(-22,y<0?-43:27,31,16,5,PALETTE.dark);rr(-17,y<0?-40:30,21,10,3,p,OUTLINE,1.7);line([[-12,y*35],[0,y*35]],p[0],2.5);}
 oval(-3,0,31,33,p);
 poly([[-33,-12],[-20,-26],[-6,-23],[-14,-16],[-29,-5]],p[0],null);
 rr(-2,-24,36,48,13,PALETTE.dark);
 rr(3,-20,29,40,10,['#32354d','#10172d','#171027'],OUTLINE,2);
 for(const y of [-9,9]){rr(13,y-5,10,10,4,visorColor,null);dot(19,y-2,2,'#ffffff');}
 if(angry)line([[10,-15],[24,-9]],'#2c193d',3);
 arc(-3,0,31,Math.PI*.8,Math.PI*1.28,p[2],3);
 dot(-24,17,4,p[0]);shine([[-28,-15],[-20,-22],[-10,-26]]);
}
function eye(x,y,p=PALETTE.cyan,rx=10,ry=10){oval(x,y,rx+3,ry+3,PALETTE.dark);oval(x,y,rx,ry,p,OUTLINE,1.8);dot(x+rx*.2,y-ry*.25,Math.max(2,rx*.26),'#fff');}
function slime(p=PALETTE.green,mother=false,king=false,open=false){
 const r=mother?38:34;
 drawPath(a=>{a.moveTo(-r+5,-6);a.bezierCurveTo(-r-9,-30,-15,-40,0,-36);a.bezierCurveTo(25,-42,r+6,-18,r,6);a.bezierCurveTo(r+7,27,17,38,0,35);a.bezierCurveTo(-17,41,-r-6,29,-r+2,10);a.closePath()},p);
 if(mother){for(const [x,y,s] of [[-25,-18,7],[21,-25,8],[-27,23,7],[21,23,6]])oval(x,y,s,s,p,OUTLINE,1.5);}
 oval(-18,-16,8,5,'#ffffff9a',null);oval(-28,-7,3,4,'#ffffffa0',null);
 if(king){poly([[-30,-23],[-39,-44],[-17,-36],[0,-49],[16,-36],[33,-44],[26,-20]],PALETTE.gold);dot(0,-35,5,'#ff746d');}
 if(open){oval(18,5,14,16,OUTLINE);oval(23,9,6,7,PALETTE.lime,null);poly([[9,-1],[16,8],[21,-3]],PALETTE.white,null);}
 else {oval(12,-9,7,10,'#eefce8',OUTLINE,1.8);oval(12,13,7,10,'#eefce8',OUTLINE,1.8);dot(16,-9,3,OUTLINE);dot(16,13,3,OUTLINE);}
}
function drone(p=PALETTE.cyan){
 poly([[-38,-30],[3,-17],[38,0],[3,17],[-38,30],[-24,0]],PALETTE.dark);
 poly([[-28,-22],[0,-13],[28,0],[0,13],[-28,22],[-15,0]],p);
 poly([[-38,-28],[-31,-36],[-8,-22],[-14,-13]],PALETTE.steel);poly([[-38,28],[-31,36],[-8,22],[-14,13]],PALETTE.steel);
 eye(3,0,p,11,11);shine([[-24,-17],[-8,-10]]);
}
function lancer(){
 poly([[-39,-24],[4,-17],[43,0],[4,17],[-39,24],[-24,0]],PALETTE.red);
 poly([[-26,-15],[3,-9],[33,0],[3,9],[-26,15],[-15,0]],PALETTE.dark);
 poly([[-3,-9],[27,0],[-3,9],[3,0]],PALETTE.gold,OUTLINE,1.5);shine([[-30,-19],[-5,-13]]);
}
function turret(p,n=6){
 panel(p,39,n);
 for(let i=0;i<n;i++)shift(0,0,Math.PI*2*i/n,1,()=>rr(-6,-39,12,15,3,p,OUTLINE,1.6));
 oval(0,0,20,20,p);oval(0,0,11,11,PALETTE.dark);dot(0,0,6,p[0]);arc(0,0,15,Math.PI,Math.PI*1.3,'#fff',2.5);
}
function mainframe(){
 panel(PALETTE.blue,42,8);
 for(const x of [-1,1])for(const y of [-1,1])rr(x*29-5,y*29-5,10,10,3,PALETTE.cyan,OUTLINE,2);
 rr(-28,-20,56,40,8,PALETTE.dark);rr(-24,-16,48,32,5,PALETTE.pink,OUTLINE,2);rr(-19,-12,38,24,4,'#291d42',null);
 oval(1,0,11,10,PALETTE.pink,OUTLINE,2);dot(3,-3,4,'#fff');for(let y=-9;y<11;y+=6)line([[-18,y],[18,y]],'#d9a6ff36',1.5);
 line([[-20,-30],[18,-30]],'#86fbff',3);
}
function traffic(phase){
 rr(-23,-46,46,92,9,PALETTE.dark);
 for(let k=0;k<3;k++){
  const name=['red','amber','green'][k],p=PALETTE[name];const y=-29+k*29;
  rr(-18,y-12,36,24,9,'#161b2e',OUTLINE,2);
  oval(0,y,10,10,phase===name?p:['#48546d','#313746','#232b40'],OUTLINE,2);
  if(phase===name){dot(-3,y-3,3,p[0]);arc(0,y,8,Math.PI,Math.PI*1.4,'#fff',2);}
 }
 for(const s of [-1,1])rr(s*23-4,-28,8,56,4,PALETTE.steel,OUTLINE,2);
}
function brick(){
 rr(-30,-36,53,72,8,PALETTE.dark);rr(-25,-29,42,58,8,PALETTE.blue);
 for(const y of [-20,0,20])rr(-36,y-6,12,12,3,PALETTE.steel);
 rr(13,-39,20,78,5,PALETTE.steel);rr(19,-35,14,70,5,PALETTE.cyan,OUTLINE,2);line([[28,-28],[28,28]],'#efffff',3.5);
 rr(-22,-7,9,14,3,PALETTE.pink);rr(-8,-21,13,42,4,PALETTE.dark,OUTLINE,2);
}
function glitch(){
 poly([[-40,-29],[-4,-29],[-4,-37],[29,-37],[29,-19],[39,-19],[39,30],[2,30],[2,39],[-29,39],[-29,20],[-40,20]],PALETTE.cyan);
 poly([[-34,-33],[34,-33],[34,-9],[26,-9],[26,1],[37,1],[37,32],[-31,32],[-31,10],[-39,10],[-39,-16],[-34,-16]],PALETTE.pink);
 rr(-27,-13,54,25,5,PALETTE.dark);line([[-21,-5],[-4,-5],[0,4],[12,-6],[22,-6]],'#fbc4ff',3.5);dot(-22,-24,4,'#fff');line([[4,23],[27,23]],PALETTE.cyan[0],4);
}
function rat(){
 drawPath(a=>{a.moveTo(-21,6);a.bezierCurveTo(-54,18,-37,41,-47,38)},null,'#f8aa84',5);
 oval(-7,0,30,23,PALETTE.amber);oval(13,-19,12,13,PALETTE.gold);oval(13,19,12,13,PALETTE.gold);oval(8,-17,6,7,'#ffc1b5',null);oval(8,17,6,7,'#ffc1b5',null);
 poly([[8,-18],[36,-9],[42,0],[36,9],[8,18]],PALETTE.amber);dot(39,0,5,OUTLINE);oval(20,-8,4,5,'#ffef9a',OUTLINE,1.5);oval(20,8,4,5,'#ffef9a',OUTLINE,1.5);
}
function bloater(){
 oval(0,0,39,39,PALETTE.gold);for(const [x,y,r] of [[-21,-18,10],[13,-21,8],[-20,19,11],[16,23,9],[0,1,8]])oval(x,y,r,r,PALETTE.lime,OUTLINE,2);
 rr(18,-12,18,24,6,PALETTE.dark);dot(26,-5,3,'#f0ffad');dot(26,5,3,'#f0ffad');shine([[-30,-16],[-22,-29]]);
}
function core(p=PALETTE.red){
 panel(PALETTE.dark,41,8);
 for(let k=0;k<6;k++)shift(0,0,k*Math.PI/3,1,()=>{poly([[-11,-14],[0,-39],[11,-14],[0,-8]],p,OUTLINE,2);line([[0,-35],[0,-19]],p[0],2.2);});
 oval(0,0,25,25,p);shift(0,0,0,.53,()=>heart(p));dot(-6,-8,3,'#fff');
}
function wraith(){
 drawPath(a=>{a.moveTo(-37,32);a.lineTo(-37,-2);a.bezierCurveTo(-37,-49,37,-49,37,-2);a.lineTo(37,32);a.quadraticCurveTo(23,15,12,32);a.quadraticCurveTo(0,15,-12,32);a.quadraticCurveTo(-25,15,-37,32);a.closePath()},PALETTE.white);
 oval(-14,-4,8,12,PALETTE.onyx);oval(14,-4,8,12,PALETTE.onyx);dot(-12,-8,3,'#fff');dot(16,-8,3,'#fff');oval(0,17,8,4,'#8e75bc',null);arc(0,-2,31,Math.PI*1.08,Math.PI*1.43,'#fff',3.5);
}
function prism(){
 poly([[0,-45],[32,-18],[38,8],[0,44],[-38,8],[-32,-18]],PALETTE.cyan);
 poly([[0,-45],[-19,-10],[0,44],[-38,8],[-32,-18]],'#3b8fca',OUTLINE,1.7);poly([[0,-45],[19,-10],[0,44],[38,8],[32,-18]],'#83dcf5',OUTLINE,1.7);poly([[-19,-10],[0,-23],[19,-10],[0,44]],PALETTE.white,OUTLINE,1.5);shine([[-25,-17],[-5,-38]]);
}
function well(){oval(0,0,40,40,PALETTE.onyx);for(let i=0;i<3;i++){shift(0,0,i*Math.PI*2/3,1,()=>drawPath(a=>{a.moveTo(0,0);a.bezierCurveTo(36,-8,18,-25,-10,-31)},null,PALETTE.violet[0],5));}oval(0,0,13,13,'#0d0b1c');dot(0,0,4,'#ab83ff');}
function fracture(){
 poly(rad(16,43,-.1,22),PALETTE.violet);poly(rad(12,28,.2,16),PALETTE.dark);for(let i=0;i<4;i++)shift(0,0,i*Math.PI/2,1,()=>poly([[-5,-29],[4,-17],[-1,-2],[-9,-15]],PALETTE.cyan,OUTLINE,1.3));oval(0,0,12,12,PALETTE.pink);dot(2,-3,4,'#fff');
}
function legacy(p,kind){
 if(kind==='runner')return drone(p);
 if(kind==='shooter'){panel(p,36);rr(10,-12,33,24,7,p);rr(34,-8,10,16,3,PALETTE.dark);eye(0,0,p,11,11);return;}
 if(kind==='boss')return turret(p,8);
 oval(0,0,39,39,PALETTE.dark);oval(0,0,32,32,p);eye(10,0,p,15,15);arc(0,0,31,Math.PI*1.12,Math.PI*1.43,p[0],3);
}
const manifest={};
function asset(key,fn,res=192){
 const cn=createCanvas(res,res);c=cn.getContext('2d');c.scale(res/108,res/108);c.translate(54,54);c.lineCap='round';c.lineJoin='round';
 fn();
 const name=key.replaceAll('.','/')+'.png';
 fs.mkdirSync(path.dirname(path.join(ROOT,name)),{recursive:true});fs.writeFileSync(path.join(ROOT,name),cn.toBuffer('image/png'));
 manifest[key]='../art/'+name;
}
// Gear, distinct by silhouette and colour.
for(const id of ['blaster','shotgun','railgun'])asset('gear.'+id,()=>gun(id));
asset('gear.boomerang',boomerang);
for(const id of ['vest','plate','thorns'])asset('gear.'+id,()=>armor(id));
for(const [id,p] of [['ruby',PALETTE.red],['sapphire',PALETTE.blue],['emerald',PALETTE.green],['onyx',PALETTE.onyx]])asset('gear.'+id,()=>ring(p));
for(const [id,p,g] of [['wooden',['#e8af76','#a16b41','#704529'],null],['silver',PALETTE.steel,PALETTE.cyan],['golden',PALETTE.gold,PALETTE.amber],['epic',PALETTE.violet,PALETTE.pink],['legendary',PALETTE.red,PALETTE.gold]])asset('chest.'+id,()=>chest(p,g));
asset('power.dash',speed);asset('power.superball',()=>orb(PALETTE.violet));
for(const [id,key] of [['hp','hp'],['dmg','dmg'],['spd','spd'],['mag','magnet']])asset('upgrade.'+id,()=>skillArt(key));
const skills=['dmg','spd','rapid','hp','pierce','vamp','magnet','armor','exp','heal','front','diag','rear','side','wall','ricochet','crit','lvlheal','blades','shield','fire','ice','poison','lightning'];
for(const id of skills)asset('skill.'+id,()=>skillArt(id));
for(const [id,fn] of [['plague',()=>skull(PALETTE.lime)],['superconductor',lightning],['thermal',()=>explosion(PALETTE.cyan)],['pinball',()=>skillArt('ricochet')],['sniper',target],['bulwark',()=>shield(PALETTE.violet,'energy')]])asset('synergy.'+id,fn);
for(const [id,p] of [['default',PALETTE.green],['blue',PALETTE.blue],['red',PALETTE.red],['circuit',PALETTE.cyan],['gold',PALETTE.gold]])asset('hero.'+id,()=>robot(p),256);
// Unlockable agents: silhouettes read at gameplay size, not only recolours.
asset('hero.vector',()=>{
  poly([[-44,-38],[-12,-22],[21,-16],[39,0],[21,16],[-12,22],[-44,38],[-31,12],[-45,0],[-31,-12]],PALETTE.dark);
  for(const y of [-1,1]){poly([[-42,y*33],[-12,y*17],[-31,y*12]],PALETTE.amber);line([[-36,y*27],[-23,y*19]],'#fff4b1',3);}
  shift(0,0,0,.79,()=>robot(PALETTE.amber,'#bffaff'));
  line([[-37,-5],[-45,-5]],'#5afaff',4);line([[-37,5],[-45,5]],'#5afaff',4);
},256);
asset('hero.bastion',()=>{
  poly([[-38,-33],[-18,-43],[18,-43],[39,-27],[39,27],[18,43],[-18,43],[-38,33],[-46,0]],PALETTE.dark);
  for(const y of [-1,1]) {rr(-29,y<0?-43:25,57,18,4,PALETTE.steel);rr(-10,y<0?-39:29,27,10,3,PALETTE.blue);dot(-20,y*34,3,'#bffaff');}
  shift(-3,0,0,.79,()=>robot(PALETTE.blue,'#bffaff'));rr(19,-13,23,26,6,PALETTE.steel);rr(23,-7,15,14,4,PALETTE.cyan);line([[26,-2],[36,-2]],'#fff',3);
},256);
asset('hero.echo',()=>{
  for(let i=0;i<6;i++)shift(Math.cos(i*Math.PI/3)*36,Math.sin(i*Math.PI/3)*36,i*Math.PI/3,.52,()=>poly(rad(6,23,0),PALETTE.violet));
  poly(rad(6,35,0),PALETTE.dark);shift(0,0,0,.77,()=>robot(PALETTE.violet,'#ffd3fb'));
  arc(0,0,45,-1.3,1.3,'#efb4ff',3);arc(0,0,45,1.83,4.45,'#9b8cff',3);
},256);
for(const id of ['blaster','shotgun','railgun','boomerang'])for(const [tier,p,n] of [['rare',PALETTE.cyan,1],['epic',PALETTE.violet,2],['legendary',PALETTE.gold,3]])asset('weapon.'+id+'.'+tier,()=>{
  if(id==='boomerang'){
    poly([[-48,-32],[-29,-44],[0,-21],[35,-43],[48,-26],[20,33],[0,46],[-20,33]],p);
    shift(0,0,0,.88,boomerang);
    for(const x of [-1,1])for(let i=0;i<n;i++)dot(x*(10+i*7),14-i*10,3,p[0]);
  }else{
    shift(0,0,-.32,1,()=>{
      poly([[-46,-24],[-30,-33],[17,-26],[47,-27],[48,13],[25,19],[-31,17],[-46,6]],p);
      if(n>1){rr(-38,-31,30,7,2,p);rr(-8,19,32,8,2,p);}
      if(n>2){poly([[15,-24],[41,-36],[47,-22],[33,-15]],p);rr(31,8,18,15,3,p);}
    });
    shift(0,0,0,.88,()=>gun(id));
    shift(0,0,-.32,1,()=>{for(let i=0;i<n;i++)rr(-14+i*10,-18,6,7,1,p[0],OUTLINE,1);line([[16,12],[39,12]],p[0],3);});
  }
},256);
asset('enemy.mimic',()=>robot(PALETTE.violet,'#ffd3fb',true),192);
const enemyArt={
 zapper:drone,glitch,brick,traffic_light:()=>traffic('green'),traffic_light_amber:()=>traffic('amber'),traffic_light_red:()=>traffic('red'),mainframe,
 slime:()=>slime(),spitter:()=>slime(PALETTE.lime,false,false,true),rat,bloater,mother_slime:()=>slime(PALETTE.green,true),sludge_king:()=>slime(PALETTE.lime,true,true),
 lancer,pulse_node:()=>turret(PALETTE.amber),warden:()=>{panel(PALETTE.gold);shift(0,0,0,.75,()=>shield(PALETTE.gold));},
 mender:()=>{panel(PALETTE.green,37,8);shift(0,0,0,.72,()=>cross(PALETTE.white));},
 twin_core:()=>core(PALETTE.pink),the_core:()=>core(PALETTE.red),phase_wraith:wraith,gravity_well:well,prism,fracture,
 normal:()=>legacy(PALETTE.red,'normal'),runner:()=>legacy(PALETTE.amber,'runner'),shooter:()=>legacy(PALETTE.cyan,'shooter'),
 elite_normal:()=>legacy(PALETTE.red,'normal'),elite_runner:()=>legacy(PALETTE.amber,'runner'),elite_shooter:()=>legacy(PALETTE.cyan,'shooter'),
 miniboss:()=>legacy(PALETTE.gold,'boss'),boss:()=>legacy(PALETTE.violet,'boss'),superboss:()=>legacy(PALETTE.pink,'boss'),
};
for(const [id,fn] of Object.entries(enemyArt))asset('enemy.'+id,fn,192);
asset('hud.health',()=>heart(PALETTE.red));asset('hud.power',()=>bolt(PALETTE.gold));asset('hud.xp',()=>gem(PALETTE.cyan));
const manifestFile=path.join(__dirname,'../js/art-manifest.js');
fs.writeFileSync(manifestFile,'// Generado por tools/generate-arcade-art.cjs\nwindow.NB = window.NB || {};\nNB.ART_PATHS = '+JSON.stringify(manifest,null,4)+';\n');
console.log('Generated',Object.keys(manifest).length,'original PNG assets.');

// Original vector-like raster lockup; transparent background for the animated menu.
const logoDir=path.join(ROOT,'brand');fs.mkdirSync(logoDir,{recursive:true});
GlobalFonts.registerFromPath(path.join(__dirname,'../public/fonts/barlow-bold-italic.ttf'),'NBBrand');
function brandLogo(){
 const canvas=createCanvas(1000,470),x=canvas.getContext('2d');
 x.lineJoin='round';x.lineCap='round';
 const shape=(pts,fill,stroke,width=1)=>{x.beginPath();pts.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fillStyle=fill;x.fill();if(stroke){x.strokeStyle=stroke;x.lineWidth=width;x.stroke();}};
 shape([[116,34],[900,34],[965,111],[884,416],[100,416],[40,344]],'#0a1422','#41566c',6);
 shape([[128,46],[890,46],[951,115],[871,404],[110,404],[55,340]],'#121e31','#0b111c',4);
 shape([[116,34],[340,34],[336,44],[121,44],[56,341],[40,344]],'#a8fa70');
 shape([[884,416],[682,416],[686,406],[873,406],[950,116],[965,111]],'#6dd6ee');
 function word(str,y,size,top,bottom){
  x.font='italic 900 '+size+'px NBBrand';x.textAlign='center';x.textBaseline='alphabetic';
  const w=x.measureText(str).width;x.save();x.translate(500,y);x.scale(Math.min(1.22,750/w),1);
  for(let d=15;d>=1;d--){x.lineWidth=17;x.strokeStyle='#090e1b';x.strokeText(str,d*.42,d);x.fillStyle='#426069';x.fillText(str,d*.42,d);}
  x.lineWidth=13;x.strokeStyle='#080e19';x.strokeText(str,0,0);
  const g=x.createLinearGradient(0,-size*.72,0,0);g.addColorStop(0,top);g.addColorStop(.7,top);g.addColorStop(.71,bottom);g.addColorStop(1,bottom);x.fillStyle=g;x.fillText(str,0,0);x.restore();
 }
 word('NEON',218,220,'#eaffbc','#9fe763');word('BRAWL',382,211,'#f1f8ff','#9cbad8');
 shape([[77,229],[144,229],[138,241],[75,241]],'#a8fa70');shape([[858,230],[925,230],[921,241],[852,241]],'#6dd6ee');
 return canvas;
}
fs.writeFileSync(path.join(logoDir,'logo.png'),brandLogo().toBuffer('image/png'));
const em=createCanvas(192,192),ec=em.getContext('2d');ec.fillStyle='#101d30';ec.beginPath();ec.roundRect(4,4,184,184,26);ec.fill();ec.strokeStyle='#a8fa70';ec.lineWidth=5;ec.stroke();ec.font='italic 900 91px NBBrand';ec.textAlign='center';ec.fillStyle='#b8f885';ec.fillText('NB',93,124);fs.writeFileSync(path.join(logoDir,'emblem.png'),em.toBuffer('image/png'));
