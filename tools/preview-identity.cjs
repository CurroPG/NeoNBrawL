const { createCanvas,loadImage,GlobalFonts }=require('@napi-rs/canvas');
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');
GlobalFonts.registerFromPath(path.join(root,'public/fonts/barlow-bold.ttf'),'NB Display');
GlobalFonts.registerFromPath(path.join(root,'public/fonts/dm-sans-regular.ttf'),'NB Body');
(async()=>{
const c=createCanvas(1600,1340),x=c.getContext('2d');
const gradient=x.createLinearGradient(0,0,1600,1340);gradient.addColorStop(0,'#0b1422');gradient.addColorStop(1,'#192b3f');x.fillStyle=gradient;x.fillRect(0,0,1600,1340);
function panel(px,py,w,h,border='#3d516c',bg='#152337'){x.fillStyle=bg;x.strokeStyle=border;x.lineWidth=2;x.beginPath();x.roundRect(px,py,w,h,12);x.fill();x.stroke();}
function txt(t,px,py,size=28,color='#edf4ff',font='NB Display',align='left'){x.fillStyle=color;x.font=size+'px "'+font+'"';x.textAlign=align;x.fillText(t,px,py);}
async function art(file,px,py,w,h=w){x.drawImage(await loadImage(path.join(root,'public/art',file+'.png')),px,py,w,h);}
await art('brand/logo',480,10,640,301);
txt('Identidad visual · Agentes y armas',800,310,25,'#afc3d9','NB Body','center');
const chars=[['default','CORE','#a6f36a','Equilibrado','Sin penalizaciones'],['vector','VECTOR','#ffce71','+12% velocidad','−10% vida máxima'],['bastion','BASTION','#73b9ff','1 golpe bloqueado','−8% velocidad'],['echo','ECHO','#d5a5ff','+20% experiencia','−8% daño']];
for(let i=0;i<chars.length;i++){let [id,name,col,bonus,malus]=chars[i],px=52+378*i;panel(px,345,362,322,col);x.fillStyle=col;x.fillRect(px+12,345,338,4);await art('hero/'+id,px+85,357,192);txt(name,px+181,579,36,col,'NB Display','center');txt(bonus,px+181,612,22,'#dfeebc','NB Body','center');txt(malus,px+181,642,19,'#b7c8dc','NB Body','center');}
txt('EVOLUCIÓN DEL ARMAMENTO',52,730,35);
const rarities=[['common','COMÚN','#9cacbd'],['rare','RARO','#6ee7ff'],['epic','ÉPICO','#d5a5ff'],['legendary','LEGENDARIO','#ffe28a']];
for(let j=0;j<4;j++){let px=280+j*316;txt(rarities[j][1],px+136,779,26,rarities[j][2],'NB Display','center');}
const weapons=['blaster','shotgun','railgun','boomerang'];
for(let i=0;i<4;i++){let yy=797+i*123;txt(weapons[i].toUpperCase(),52,yy+71,27);for(let j=0;j<4;j++){let [id,name,col]=rarities[j],px=280+j*316;panel(px,yy,272,112,col,'#101d2e');await art(j?'weapon/'+weapons[i]+'/'+id:'gear/'+weapons[i],px+82,yy-5,122);}}
const dest=process.argv[2];fs.writeFileSync(dest,c.toBuffer('image/png'));
})().catch(err=>{console.error(err);process.exit(1)});
