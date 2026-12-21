'use strict';
/* Terdampar: Pulau Monyet — game original, semua aset digambar prosedural. */
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const mini=document.getElementById('minimap'),mctx=mini.getContext('2d');
let W=0,H=0,DPR=1;
function resize(){DPR=Math.min(window.devicePixelRatio||1,2);W=window.innerWidth;H=window.innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;ctx.setTransform(DPR,0,0,DPR,0,0);}
window.addEventListener('resize',resize);resize();

const WORLD=2400,CX=WORLD/2,CY=WORLD/2,ISLAND_R=1020;
const SAVE_KEY='terdampar_save_v1';
const rand=(a,b)=>a+Math.random()*(b-a);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

let state=null,running=false,lastT=0,muted=false,audioCtx=null;
let cam={x:CX,y:CY},shake=0,particles=[],floaters=[];
const keys={};let joy={active:false,dx:0,dy:0,id:null};

const RECIPES=[
 {id:'axe',name:'Kapak Batu',desc:'Menebang pohon 2x lebih cepat',cost:{kayu:3,batu:2},tool:true},
 {id:'pick',name:'Beliung Batu',desc:'Memecah batu 2x lebih cepat',cost:{kayu:3,batu:3},tool:true},
 {id:'spear',name:'Tombak Kayu',desc:'Serangan jauh lebih kuat',cost:{kayu:4,batu:1,serat:2},tool:true},
 {id:'campfire',name:'Api Unggun',desc:'Memulihkan nyawa di dekatnya, masak daging',cost:{kayu:5,batu:3},place:true},
 {id:'tent',name:'Tenda Daun',desc:'Titik bangun lagi saat pingsan',cost:{kayu:8,serat:6},place:true},
 {id:'fence',name:'Pagar Kayu',desc:'Penghalang untuk camp-mu',cost:{kayu:2},place:true},
];
const QUESTS=[
 {text:'Tujuan: Kumpulkan 5 kayu',check:s=>s.stats.kayu>=5,reward:{beri:3}},
 {text:'Tujuan: Buat Kapak Batu',check:s=>!!s.tools.axe,reward:{batu:3}},
 {text:'Tujuan: Buat Api Unggun',check:s=>s.structures.some(x=>x.type==='campfire'),reward:{daging:2}},
 {text:'Tujuan: Jinakkan 1 monyet (beri 2 beri)',check:s=>s.monkeys>=1,reward:{beri:5}},
 {text:'Tujuan: Buat Tenda Daun',check:s=>s.structures.some(x=>x.type==='tent'),reward:{kayu:6}},
 {text:'Tujuan: Bertahan sampai Hari 3',check:s=>s.day>=3,reward:{beri:8,daging:3}},
 {text:'Kamu sudah jadi raja pulau ini. Terus bertahan!',check:()=>false,reward:{}},
];

function newState(){
  return {hp:100,hunger:100,day:1,time:0.32,quest:0,monkeys:0,
    inv:{kayu:0,batu:0,serat:0,beri:2,daging:0,dagingMasak:0},
    tools:{},structures:[],stats:{kayu:0},px:CX,py:CY+180};
}
let player={x:CX,y:CY+180,r:18,dir:1,walk:0,swing:0,hurt:0};
let resources=[],monkeys=[],enemies=[],decor=[];

function islandPos(minR,maxR){for(let i=0;i<60;i++){const a=rand(0,Math.PI*2),r=rand(minR,maxR);const x=CX+Math.cos(a)*r,y=CY+Math.sin(a)*r;if(Math.hypot(x-player.x,y-player.y)>90)return{x,y};}return{x:CX+rand(-500,500),y:CY+rand(-500,500)};}
function genWorld(){
  resources=[];decor=[];enemies=[];monkeys=[];
  for(let i=0;i<95;i++){const p=islandPos(60,ISLAND_R-170);resources.push({type:'tree',x:p.x,y:p.y,hp:3,maxhp:3,r:26,seed:Math.random()*10});}
  for(let i=0;i<70;i++){const p=islandPos(60,ISLAND_R-150);resources.push({type:'rock',x:p.x,y:p.y,hp:3,maxhp:3,r:22,seed:Math.random()*10});}
  for(let i=0;i<55;i++){const p=islandPos(60,ISLAND_R-160);resources.push({type:'bush',x:p.x,y:p.y,hp:2,maxhp:2,r:20,berries:3,regrow:0,seed:Math.random()*10});}
  for(let i=0;i<90;i++){const p=islandPos(40,ISLAND_R-140);resources.push({type:'grass',x:p.x,y:p.y,hp:1,maxhp:1,r:16,seed:Math.random()*10});}
  for(let i=0;i<260;i++){const p=islandPos(0,ISLAND_R-90);decor.push({x:p.x,y:p.y,s:rand(3,9),c:Math.random()});}
  for(let i=0;i<6;i++){const p=islandPos(220,ISLAND_R-260);monkeys.push(mkMonkey(p.x,p.y,false));}
}
function mkMonkey(x,y,tame){return{x,y,r:15,tame,tx:x,ty:y,wait:rand(0,2),walk:0,gather:rand(3,7),dir:1};}
function spawnEnemy(){
  const night=isNight();const p=islandPos(420,ISLAND_R-140);
  const crab=Math.random()<0.4;
  enemies.push({type:crab?'crab':'boar',x:p.x,y:p.y,r:crab?16:22,hp:crab?30:55,maxhp:crab?30:55,speed:crab?55:78,atk:0,walk:0,dir:1,hurt:0});
}
function isNight(){return state&&(state.time<0.24||state.time>0.78);}
function dayPhase(){const t=state.time;return t<0.24?'Malam':t<0.34?'Pagi':t<0.62?'Siang':t<0.78?'Sore':'Malam';}

function save(){if(!state)return;state.px=player.x;state.py=player.y;try{localStorage.setItem(SAVE_KEY,JSON.stringify(state));}catch(e){}}
function loadSave(){try{const s=localStorage.getItem(SAVE_KEY);return s?JSON.parse(s):null;}catch(e){return null;}}

function toast(msg){const t=document.getElementById('toast');t.textContent=msg;t.style.opacity=1;clearTimeout(t._h);t._h=setTimeout(()=>t.style.opacity=0,1900);}
function floater(x,y,text,color){floaters.push({x,y,text,color:color||'#fff',t:0});}
function burst(x,y,color,n){for(let i=0;i<(n||8);i++)particles.push({x,y,vx:rand(-70,70),vy:rand(-110,-10),t:0,color,s:rand(2,5)});}

function beep(freq,dur,type,vol){
  if(muted)return;
  try{
    if(!audioCtx)audioCtx=new(window.AudioContext||window.webkitAudioContext)();
    if(audioCtx.state==='suspended')audioCtx.resume();
    const o=audioCtx.createOscillator(),g=audioCtx.createGain();
    o.type=type||'sine';o.frequency.value=freq;
    g.gain.setValueAtTime(vol||0.12,audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001,audioCtx.currentTime+(dur||0.15));
    o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+(dur||0.15));
  }catch(e){}
}
const sfx={hit:()=>beep(140,0.09,'square',0.08),pick:()=>{beep(660,0.1,'sine',0.1);setTimeout(()=>beep(880,0.12,'sine',0.1),70);},
 craft:()=>{beep(440,0.12,'triangle',0.12);setTimeout(()=>beep(660,0.16,'triangle',0.12),110);},
 eat:()=>beep(300,0.14,'sine',0.12),hurt:()=>beep(180,0.2,'sawtooth',0.1),tame:()=>{[523,659,784].forEach((f,i)=>setTimeout(()=>beep(f,0.16,'sine',0.11),i*110));}};

function addInv(k,n,x,y){state.inv[k]=(state.inv[k]||0)+n;if(k==='kayu')state.stats.kayu+=n;if(x!==undefined)floater(x,y-30,'+'+n+' '+k,'#ffe9a8');updateHUD();checkQuest();}
function checkQuest(){
  const q=QUESTS[state.quest];if(!q)return;
  if(q.check(state)){
    const r=q.reward;Object.keys(r).forEach(k=>state.inv[k]=(state.inv[k]||0)+r[k]);
    toast('Tujuan selesai! Hadiah: '+Object.keys(r).map(k=>r[k]+' '+k).join(', '));
    sfx.tame();state.quest=Math.min(state.quest+1,QUESTS.length-1);updateHUD();save();
  }
}
function updateHUD(){
  if(!state)return;
  document.getElementById('hpFill').style.width=clamp(state.hp,0,100)+'%';
  document.getElementById('hungerFill').style.width=clamp(state.hunger,0,100)+'%';
  document.getElementById('dayLabel').textContent='Hari '+state.day+' · '+dayPhase()+(isNight()?' (hati-hati!)':'');
  document.getElementById('quest').textContent=QUESTS[state.quest].text;
  const names={kayu:'Kayu',batu:'Batu',serat:'Serat',beri:'Beri',daging:'Daging',dagingMasak:'Daging Masak'};
  document.getElementById('invChips').innerHTML=Object.keys(names).map(k=>'<span class="chip">'+names[k]+' '+state.inv[k]+'</span>').join('')
    +(state.monkeys?'<span class="chip">Monyet '+state.monkeys+'/3</span>':'');
}

/* ---------- aksi ---------- */
function nearest(list,maxD,filter){let best=null,bd=maxD;for(const e of list){if(filter&&!filter(e))continue;const d=dist(player,e);if(d<bd){bd=d;best=e;}}return best;}
function doAction(){
  if(!running||!document.getElementById('panel').classList.contains('hidden'))return;
  player.swing=0.28;
  // monyet liar -> jinakkan
  const mk=nearest(monkeys,78,m=>!m.tame);
  if(mk){
    if(state.monkeys>=3){toast('Monyetmu sudah 3, cukup!');return;}
    if(state.inv.beri>=2){state.inv.beri-=2;mk.tame=true;state.monkeys++;burst(mk.x,mk.y,'#ffd166',14);floater(mk.x,mk.y-34,'Monyet jinak!','#ffd166');sfx.tame();updateHUD();checkQuest();save();}
    else toast('Butuh 2 beri untuk menjinakkan monyet');
    return;
  }
  // musuh
  const en=nearest(enemies,86);
  if(en){
    const dmg=state.tools.spear?26:11;en.hp-=dmg;en.hurt=0.25;shake=4;sfx.hit();burst(en.x,en.y,'#e5484d',7);
    en.x+=(en.x-player.x)*0.12;en.y+=(en.y-player.y)*0.12;
    if(en.hp<=0){addInv('daging',en.type==='boar'?2:1,en.x,en.y);burst(en.x,en.y,'#ffb35c',16);enemies.splice(enemies.indexOf(en),1);toast(en.type==='boar'?'Babi hutan kalah!':'Kepiting kalah!');}
    save();return;
  }
  // api unggun -> masak
  const fire=nearest(state.structures,86,s=>s.type==='campfire');
  if(fire&&state.inv.daging>0){state.inv.daging--;addInv('dagingMasak',1,fire.x,fire.y);toast('Daging matang! Makan lewat tombol Makan');sfx.craft();save();return;}
  // sumber daya
  const res=nearest(resources,84,r=>r.hp>0&&(r.type!=='bush'||r.berries>0));
  if(res){
    sfx.hit();shake=2;
    if(res.type==='bush'){const n=res.berries;res.berries=0;res.regrow=45;addInv('beri',n,res.x,res.y);burst(res.x,res.y,'#c084fc',8);sfx.pick();}
    else{
      let dmg=1;
      if(res.type==='tree'&&state.tools.axe)dmg=2;
      if(res.type==='rock'&&state.tools.pick)dmg=2;
      res.hp-=dmg;burst(res.x,res.y-14,res.type==='tree'?'#57b25e':res.type==='rock'?'#b8b3a6':'#8fd16a',7);
      if(res.hp<=0){
        if(res.type==='tree'){addInv('kayu',3,res.x,res.y);addInv('serat',1,res.x,res.y+16);}
        if(res.type==='rock')addInv('batu',3,res.x,res.y);
        if(res.type==='grass')addInv('serat',2,res.x,res.y);
        sfx.pick();
        setTimeout(()=>{res.hp=res.maxhp;const p=islandPos(80,ISLAND_R-170);res.x=p.x;res.y=p.y;},25000);
      }
    }
    save();return;
  }
  toast('Tidak ada apa-apa di dekatmu');
}
function eat(){
  if(!running)return;
  if(state.inv.dagingMasak>0){state.inv.dagingMasak--;state.hunger=clamp(state.hunger+55,0,100);state.hp=clamp(state.hp+18,0,100);toast('Nyam! Daging masak +55 lapar');}
  else if(state.inv.beri>0){state.inv.beri--;state.hunger=clamp(state.hunger+16,0,100);toast('Makan beri +16 lapar');}
  else if(state.inv.daging>0){toast('Daging mentah! Masak dulu di api unggun (tombol AKSI)');return;}
  else{toast('Tidak ada makanan. Petik beri dari semak ungu');return;}
  sfx.eat();updateHUD();save();
}

/* ---------- panel ---------- */
function canAfford(cost){return Object.keys(cost).every(k=>state.inv[k]>=cost[k]);}
function costText(cost){return Object.keys(cost).map(k=>cost[k]+' '+k).join(' + ');}
function openPanel(kind){
  const panel=document.getElementById('panel'),body=document.getElementById('panelBody');
  document.getElementById('panelTitle').textContent=kind==='craft'?'Crafting':'Tas Kamu';
  if(kind==='craft'){
    body.innerHTML=RECIPES.map(r=>{
      const owned=r.tool&&state.tools[r.id];
      return '<div class="craft-item"><div><b>'+r.name+'</b><small>'+r.desc+'</small><small>Biaya: '+costText(r.cost)+'</small></div>'+
      '<button data-craft="'+r.id+'" '+(owned||!canAfford(r.cost)?'disabled':'')+'>'+(owned?'Punya':'Buat')+'</button></div>';
    }).join('')+'<p style="font-size:13px;color:#6b654e">Bangunan diletakkan di depanmu. Api unggun juga untuk memasak daging: dekati lalu tekan AKSI.</p>';
    body.querySelectorAll('[data-craft]').forEach(b=>b.onclick=()=>craft(b.dataset.craft));
  }else{
    const names={kayu:'Kayu',batu:'Batu',serat:'Serat',beri:'Beri',daging:'Daging mentah',dagingMasak:'Daging masak'};
    body.innerHTML=Object.keys(names).map(k=>'<div class="bag-row"><span>'+names[k]+'</span><span>'+state.inv[k]+'</span></div>').join('')
      +'<div class="bag-row"><span>Alat</span><span>'+(Object.keys(state.tools).filter(t=>state.tools[t]).map(t=>({axe:'Kapak',pick:'Beliung',spear:'Tombak'}[t])).join(', ')||'Belum ada')+'</span></div>'
      +'<div class="bag-row"><span>Monyet pembantu</span><span>'+state.monkeys+' / 3</span></div>'
      +'<div class="bag-row"><span>Hari bertahan</span><span>'+state.day+'</span></div>';
  }
  panel.classList.remove('hidden');
}
function craft(id){
  const r=RECIPES.find(x=>x.id===id);if(!r||!canAfford(r.cost))return;
  Object.keys(r.cost).forEach(k=>state.inv[k]-=r.cost[k]);
  if(r.tool){state.tools[r.id]=true;toast(r.name+' jadi!');}
  else{
    const x=player.x+player.dir*56,y=player.y+10;
    state.structures.push({type:r.id,x,y,r:r.id==='tent'?42:30});
    toast(r.name+' dibangun!');
  }
  sfx.craft();updateHUD();checkQuest();save();openPanel('craft');
}
document.getElementById('panelClose').onclick=()=>document.getElementById('panel').classList.add('hidden');
document.getElementById('craftBtn').onclick=()=>openPanel('craft');
document.getElementById('bagBtn').onclick=()=>openPanel('bag');
document.getElementById('eatBtn').onclick=eat;
document.getElementById('actBtn').addEventListener('touchstart',e=>{e.preventDefault();doAction();},{passive:false});
document.getElementById('actBtn').addEventListener('mousedown',e=>{e.preventDefault();doAction();});
document.getElementById('muteBtn').onclick=function(){muted=!muted;this.textContent=muted?'Suara: Mati':'Suara: Nyala';};

/* joystick + keyboard */
const joyBase=document.getElementById('joyBase'),joyKnob=document.getElementById('joyKnob');
function joyMove(cx,cy){const r=joyBase.getBoundingClientRect();let dx=cx-(r.left+r.width/2),dy=cy-(r.top+r.height/2);const d=Math.hypot(dx,dy),max=42;if(d>max){dx*=max/d;dy*=max/d;}joy.dx=dx/max;joy.dy=dy/max;joyKnob.style.transform='translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px))';}
joyBase.addEventListener('touchstart',e=>{e.preventDefault();joy.active=true;joy.id=e.changedTouches[0].identifier;joyMove(e.changedTouches[0].clientX,e.changedTouches[0].clientY);},{passive:false});
window.addEventListener('touchmove',e=>{if(!joy.active)return;for(const t of e.changedTouches)if(t.identifier===joy.id)joyMove(t.clientX,t.clientY);},{passive:false});
window.addEventListener('touchend',e=>{for(const t of e.changedTouches)if(t.identifier===joy.id){joy.active=false;joy.dx=joy.dy=0;joyKnob.style.transform='translate(-50%,-50%)';}});
joyBase.addEventListener('mousedown',e=>{joy.active=true;joy.id='mouse';joyMove(e.clientX,e.clientY);});
window.addEventListener('mousemove',e=>{if(joy.active&&joy.id==='mouse')joyMove(e.clientX,e.clientY);});
window.addEventListener('mouseup',()=>{if(joy.id==='mouse'){joy.active=false;joy.dx=joy.dy=0;joyKnob.style.transform='translate(-50%,-50%)';}});
window.addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key===' '){e.preventDefault();doAction();}});
window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);

/* ---------- update ---------- */
let spawnTimer=6,saveTimer=0;
function update(dt){
  state.time+=dt/200; // 1 hari = 200 detik
  if(state.time>=1){state.time-=1;state.day++;toast('Hari '+state.day+' dimulai');checkQuest();}
  state.hunger=clamp(state.hunger-dt*0.55,0,100);
  if(state.hunger<=0)state.hp-=dt*1.6;
  const fire=nearest(state.structures,120,s=>s.type==='campfire');
  if(fire&&state.hunger>20)state.hp=clamp(state.hp+dt*2.2,0,100);
  if(state.hp<=0){die();return;}

  let mx=joy.dx,my=joy.dy;
  if(keys['a']||keys['arrowleft'])mx-=1;if(keys['d']||keys['arrowright'])mx+=1;
  if(keys['w']||keys['arrowup'])my-=1;if(keys['s']||keys['arrowdown'])my+=1;
  const ml=Math.hypot(mx,my);
  if(ml>0.12){mx/=Math.max(ml,1);my/=Math.max(ml,1);const sp=205;
    player.x+=mx*sp*dt;player.y+=my*sp*dt;player.dir=mx<-0.1?-1:mx>0.1?1:player.dir;player.walk+=dt*11;}
  const dc=Math.hypot(player.x-CX,player.y-CY);
  if(dc>ISLAND_R-46){player.x=CX+(player.x-CX)/dc*(ISLAND_R-46);player.y=CY+(player.y-CY)/dc*(ISLAND_R-46);}
  for(const s of state.structures){if(s.type==='fence'&&dist(player,s)<34){const d=Math.max(dist(player,s),1);player.x=s.x+(player.x-s.x)/d*34;player.y=s.y+(player.y-s.y)/d*34;}}
  player.swing=Math.max(0,player.swing-dt);player.hurt=Math.max(0,player.hurt-dt);

  for(const r of resources)if(r.type==='bush'&&r.berries===0){r.regrow-=dt;if(r.regrow<=0)r.berries=3;}

  // monyet
  let tameIdx=0;
  for(const m of monkeys){
    m.wait-=dt;
    if(m.tame){
      tameIdx++;
      const ang=tameIdx*2.2,tx=player.x+Math.cos(ang)*54,ty=player.y+Math.sin(ang)*54;
      const d=Math.hypot(tx-m.x,ty-m.y);
      if(d>14){m.x+=(tx-m.x)/d*Math.min(d,215*dt);m.y+=(ty-m.y)/d*Math.min(d,215*dt);m.walk+=dt*13;m.dir=tx>m.x?1:-1;}
      m.gather-=dt;
      if(m.gather<=0){m.gather=rand(6,10);const k=Math.random()<0.6?'kayu':'batu';addInv(k,1,m.x,m.y);floater(m.x,m.y-40,'Monyet membawa '+k,'#c8f7c5');}
    }else{
      if(m.wait<=0){m.wait=rand(1.5,4);const p=islandPos(60,ISLAND_R-220);m.tx=m.x+rand(-190,190);m.ty=m.y+rand(-190,190);}
      const d=Math.hypot(m.tx-m.x,m.ty-m.y);
      if(d>8){m.x+=(m.tx-m.x)/d*62*dt;m.y+=(m.ty-m.y)/d*62*dt;m.walk+=dt*10;m.dir=m.tx>m.x?1:-1;}
    }
  }
  // musuh
  spawnTimer-=dt;
  const maxEnemies=isNight()?7:3;
  if(spawnTimer<=0){spawnTimer=isNight()?7:14;if(enemies.length<maxEnemies)spawnEnemy();}
  for(const e of enemies){
    e.hurt=Math.max(0,e.hurt-dt);e.atk-=dt;
    const d=dist(player,e);
    if(d<330&&d>e.r+16){e.x+=(player.x-e.x)/d*e.speed*dt;e.y+=(player.y-e.y)/d*e.speed*dt;e.walk+=dt*10;e.dir=player.x>e.x?1:-1;}
    else if(d<=e.r+18&&e.atk<=0){e.atk=0.9;state.hp-=e.type==='boar'?9:6;player.hurt=0.35;shake=6;sfx.hurt();floater(player.x,player.y-44,'-'+(e.type==='boar'?9:6),'#ff8a80');updateHUD();}
  }
  particles=particles.filter(p=>{p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=260*dt;return p.t<0.7;});
  floaters=floaters.filter(f=>{f.t+=dt;f.y-=34*dt;return f.t<1.25;});
  cam.x+=(player.x-cam.x)*Math.min(1,dt*6);cam.y+=(player.y-cam.y)*Math.min(1,dt*6);
  saveTimer+=dt;if(saveTimer>5){saveTimer=0;save();updateHUD();}
}
function die(){
  running=false;save();
  document.getElementById('deadText').textContent='Kamu bertahan sampai Hari '+state.day+'. Kamu terbangun di '+(state.structures.some(s=>s.type==='tent')?'tendamu':'pantai')+' dengan nyawa separuh.';
  document.getElementById('dead').classList.remove('hidden');
}
document.getElementById('respawnBtn').onclick=()=>{
  const tent=state.structures.find(s=>s.type==='tent');
  player.x=tent?tent.x+50:CX;player.y=tent?tent.y+40:CY+180;
  state.hp=55;state.hunger=Math.max(state.hunger,45);state.time=0.34;enemies=[];
  document.getElementById('dead').classList.add('hidden');running=true;updateHUD();save();
};

/* ---------- gambar ---------- */
function draw(){
  ctx.fillStyle='#14608c';ctx.fillRect(0,0,W,H);
  const shx=shake?rand(-shake,shake):0,shy=shake?rand(-shake,shake):0;shake*=0.82;if(shake<0.2)shake=0;
  const ox=W/2-cam.x+shx,oy=H/2-cam.y+shy;
  // air
  ctx.strokeStyle='rgba(255,255,255,0.16)';ctx.lineWidth=3;
  const tNow=performance.now()/1000;
  for(let i=0;i<26;i++){const wx=((i*337)%W),wy=((i*197+Math.sin(tNow+i)*8)%H);ctx.beginPath();ctx.arc(wx,wy,16,0.15*Math.PI,0.85*Math.PI);ctx.stroke();}
  // pulau
  ctx.fillStyle='#f2d492';ctx.beginPath();ctx.arc(CX+ox,CY+oy,ISLAND_R,0,7);ctx.fill();
  ctx.fillStyle='#e8c97e';ctx.beginPath();ctx.arc(CX+ox,CY+oy,ISLAND_R-52,0,7);ctx.fill();
  ctx.fillStyle='#57b25e';ctx.beginPath();ctx.arc(CX+ox,CY+oy,ISLAND_R-128,0,7);ctx.fill();
  ctx.fillStyle='#4da854';ctx.beginPath();ctx.arc(CX+ox-140,CY+oy+90,ISLAND_R-330,0,7);ctx.fill();
  for(const d of decor){const x=d.x+ox,y=d.y+oy;if(x<-20||y<-20||x>W+20||y>H+20)continue;ctx.fillStyle=d.c<0.5?'rgba(255,255,255,0.35)':'rgba(30,110,50,0.35)';ctx.beginPath();ctx.arc(x,y,d.s,0,7);ctx.fill();}

  const drawables=[];
  for(const s of state.structures)drawables.push({y:s.y,f:()=>drawStructure(s,ox,oy)});
  for(const r of resources)if(r.hp>0)drawables.push({y:r.y,f:()=>drawResource(r,ox,oy)});
  for(const m of monkeys)drawables.push({y:m.y,f:()=>drawMonkey(m,ox,oy)});
  for(const e of enemies)drawables.push({y:e.y,f:()=>drawEnemy(e,ox,oy)});
  drawables.push({y:player.y,f:()=>drawPlayer(ox,oy)});
  drawables.sort((a,b)=>a.y-b.y).forEach(d=>d.f());

  for(const p of particles){ctx.globalAlpha=1-p.t/0.7;ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x+ox,p.y+oy,p.s,0,7);ctx.fill();}
  ctx.globalAlpha=1;
  ctx.font='800 15px sans-serif';ctx.textAlign='center';
  for(const f of floaters){ctx.globalAlpha=1-f.t/1.25;ctx.fillStyle=f.color;ctx.strokeStyle='rgba(0,0,0,0.55)';ctx.lineWidth=3;ctx.strokeText(f.text,f.x+ox,f.y+oy);ctx.fillText(f.text,f.x+ox,f.y+oy);}
  ctx.globalAlpha=1;

  // pencahayaan siang-malam
  const t=state.time;let dark=0;
  if(t<0.24||t>0.82)dark=0.52;else if(t<0.34)dark=0.52*(0.34-t)/0.10;else if(t>0.72)dark=0.52*(t-0.72)/0.10;
  if(dark>0.01){
    ctx.fillStyle='rgba(8,16,52,'+dark+')';ctx.fillRect(0,0,W,H);
    const fire=nearest(state.structures,9999,s=>s.type==='campfire');
    if(fire){const fx=fire.x+ox,fy=fire.y+oy;const g=ctx.createRadialGradient(fx,fy,10,fx,fy,190);g.addColorStop(0,'rgba(255,180,80,0.5)');g.addColorStop(1,'rgba(255,180,80,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(fx,fy,190,0,7);ctx.fill();}
    const g2=ctx.createRadialGradient(W/2,H/2,30,W/2,H/2,240);g2.addColorStop(0,'rgba(255,230,170,0.20)');g2.addColorStop(1,'rgba(255,230,170,0)');ctx.fillStyle=g2;ctx.fillRect(0,0,W,H);
  }
  if(player.hurt>0){ctx.fillStyle='rgba(229,72,77,'+(player.hurt*0.55)+')';ctx.fillRect(0,0,W,H);}
  drawMinimap();
}
function shadow(x,y,r){ctx.fillStyle='rgba(0,0,0,0.22)';ctx.beginPath();ctx.ellipse(x,y+r*0.75,r*0.95,r*0.34,0,0,7);ctx.fill();}
function drawResource(r,ox,oy){
  const x=r.x+ox,y=r.y+oy;if(x<-90||y<-120||x>W+90||y>H+90)return;
  shadow(x,y,r.r);
  if(r.type==='tree'){
    ctx.strokeStyle='#8a5a33';ctx.lineWidth=11;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(x,y+16);ctx.quadraticCurveTo(x+7,y-22,x+3,y-52);ctx.stroke();
    ctx.fillStyle='#2e9e5b';
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2+r.seed;ctx.save();ctx.translate(x+3,y-56);ctx.rotate(a);ctx.beginPath();ctx.ellipse(24,0,27,9,0,0,7);ctx.fill();ctx.restore();}
    ctx.fillStyle='#7a4a21';ctx.beginPath();ctx.arc(x-5,y-44,6,0,7);ctx.arc(x+11,y-42,6,0,7);ctx.fill();
  }else if(r.type==='rock'){
    ctx.fillStyle='#9a958a';ctx.beginPath();ctx.moveTo(x-24,y+14);ctx.lineTo(x-14,y-16);ctx.lineTo(x+6,y-26);ctx.lineTo(x+24,y-6);ctx.lineTo(x+20,y+14);ctx.closePath();ctx.fill();
    ctx.fillStyle='#b8b3a6';ctx.beginPath();ctx.moveTo(x-14,y-16);ctx.lineTo(x+6,y-26);ctx.lineTo(x+10,y-2);ctx.lineTo(x-6,y+4);ctx.closePath();ctx.fill();
  }else if(r.type==='bush'){
    ctx.fillStyle='#2f7d44';ctx.beginPath();ctx.arc(x-13,y+2,17,0,7);ctx.arc(x+13,y+2,17,0,7);ctx.arc(x,y-13,19,0,7);ctx.fill();
    if(r.berries>0){ctx.fillStyle='#a855f7';[[-13,-6],[10,-16],[2,4],[-2,-22],[16,2]].forEach(p=>{ctx.beginPath();ctx.arc(x+p[0],y+p[1],5,0,7);ctx.fill();});}
  }else{
    ctx.strokeStyle='#3f9e4d';ctx.lineWidth=4;ctx.lineCap='round';
    for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(x+i*6,y+12);ctx.quadraticCurveTo(x+i*8,y-6,x+i*11,y-20-Math.abs(i)*-3);ctx.stroke();}
  }
  if(r.hp<r.maxhp&&r.type!=='bush'){ctx.fillStyle='rgba(0,0,0,0.5)';ctx.fillRect(x-20,y-r.r-34,40,6);ctx.fillStyle='#7ee787';ctx.fillRect(x-20,y-r.r-34,40*r.hp/r.maxhp,6);}
}
function drawStructure(s,ox,oy){
  const x=s.x+ox,y=s.y+oy;shadow(x,y,s.r);
  if(s.type==='campfire'){
    ctx.fillStyle='#8d8577';for(let i=0;i<7;i++){const a=i/7*7;ctx.beginPath();ctx.arc(x+Math.cos(a)*24,y+Math.sin(a)*13+6,7,0,7);ctx.fill();}
    ctx.strokeStyle='#7a4a21';ctx.lineWidth=7;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(x-16,y+10);ctx.lineTo(x+16,y-2);ctx.moveTo(x+16,y+10);ctx.lineTo(x-16,y-2);ctx.stroke();
    const fl=1+Math.sin(performance.now()/90)*0.16;
    ctx.fillStyle='#f97316';ctx.beginPath();ctx.ellipse(x,y-16*fl,13,24*fl,0,0,7);ctx.fill();
    ctx.fillStyle='#fbbf24';ctx.beginPath();ctx.ellipse(x,y-12*fl,8,16*fl,0,0,7);ctx.fill();
    ctx.fillStyle='#fff7cc';ctx.beginPath();ctx.ellipse(x,y-7*fl,4,9*fl,0,0,7);ctx.fill();
  }else if(s.type==='tent'){
    ctx.fillStyle='#3f9e4d';ctx.beginPath();ctx.moveTo(x-46,y+24);ctx.lineTo(x,y-44);ctx.lineTo(x+46,y+24);ctx.closePath();ctx.fill();
    ctx.fillStyle='#2f7d44';ctx.beginPath();ctx.moveTo(x,y-44);ctx.lineTo(x+46,y+24);ctx.lineTo(x+8,y+24);ctx.closePath();ctx.fill();
    ctx.fillStyle='#4a3520';ctx.beginPath();ctx.moveTo(x-13,y+24);ctx.lineTo(x,y-12);ctx.lineTo(x+13,y+24);ctx.closePath();ctx.fill();
  }else{
    ctx.fillStyle='#a06a35';
    [-24,0,24].forEach(dx=>{ctx.fillRect(x+dx-5,y-26,10,46);ctx.beginPath();ctx.moveTo(x+dx-5,y-26);ctx.lineTo(x+dx,y-36);ctx.lineTo(x+dx+5,y-26);ctx.fill();});
    ctx.fillRect(x-32,y-16,64,7);ctx.fillRect(x-32,y+2,64,7);
  }
}
function drawPlayer(ox,oy){
  const x=player.x+ox,y=player.y+oy,bob=Math.sin(player.walk)*3;
  shadow(x,y,18);
  ctx.fillStyle='#31517d';ctx.fillRect(x-10,y+2+bob*0.3,8,16);ctx.fillRect(x+3,y+2-bob*0.3,8,16);
  ctx.fillStyle='#e4572e';ctx.beginPath();ctx.ellipse(x,y-8+bob*0.3,15,17,0,0,7);ctx.fill();
  ctx.fillStyle='#f2c49b';ctx.beginPath();ctx.arc(x,y-32+bob*0.3,12,0,7);ctx.fill();
  ctx.fillStyle='#f2d492';ctx.beginPath();ctx.ellipse(x,y-40+bob*0.3,18,6,0,0,7);ctx.fill();
  ctx.fillStyle='#e8c97e';ctx.beginPath();ctx.ellipse(x,y-45+bob*0.3,10,7,0,Math.PI,0);ctx.fill();
  ctx.fillStyle='#333';ctx.beginPath();ctx.arc(x+player.dir*4-3,y-32+bob*0.3,1.8,0,7);ctx.arc(x+player.dir*4+4,y-32+bob*0.3,1.8,0,7);ctx.fill();
  // lengan + alat saat mengayun
  const sw=player.swing>0?Math.sin((0.28-player.swing)/0.28*Math.PI):0;
  ctx.strokeStyle='#f2c49b';ctx.lineWidth=7;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(x+player.dir*12,y-14);ctx.lineTo(x+player.dir*(20+sw*10),y-2-sw*20);ctx.stroke();
  if(state.tools.spear||state.tools.axe||state.tools.pick){
    ctx.strokeStyle='#8a5a33';ctx.lineWidth=5;
    const hx=x+player.dir*(20+sw*10),hy=y-2-sw*20;
    ctx.beginPath();ctx.moveTo(hx,hy);ctx.lineTo(hx+player.dir*20,hy-24);ctx.stroke();
    ctx.fillStyle=state.tools.spear?'#cfd8dc':'#9a958a';
    ctx.beginPath();ctx.arc(hx+player.dir*21,hy-25,6,0,7);ctx.fill();
  }
}
function drawMonkey(m,ox,oy){
  const x=m.x+ox,y=m.y+oy,bob=Math.abs(Math.sin(m.walk))*4;
  shadow(x,y,15);
  ctx.strokeStyle='#7a4a21';ctx.lineWidth=5;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(x-m.dir*10,y);ctx.quadraticCurveTo(x-m.dir*28,y-8,x-m.dir*24,y-26+Math.sin(m.walk)*4);ctx.stroke();
  ctx.fillStyle='#8a5a33';ctx.beginPath();ctx.ellipse(x,y-6-bob,14,15,0,0,7);ctx.fill();
  ctx.fillStyle='#e8c39a';ctx.beginPath();ctx.ellipse(x+m.dir*3,y-4-bob,8,10,0,0,7);ctx.fill();
  ctx.fillStyle='#8a5a33';ctx.beginPath();ctx.arc(x-m.dir*11,y-24-bob,6,0,7);ctx.arc(x+m.dir*11,y-24-bob,6,0,7);ctx.fill();
  ctx.fillStyle='#e8c39a';ctx.beginPath();ctx.arc(x,y-23-bob,11,0,7);ctx.fill();
  ctx.fillStyle='#333';ctx.beginPath();ctx.arc(x+m.dir*3-3,y-25-bob,1.7,0,7);ctx.arc(x+m.dir*3+4,y-25-bob,1.7,0,7);ctx.fill();
  ctx.strokeStyle='#8a5a33';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x+m.dir*3,y-19-bob,4,0.2,Math.PI-0.2);ctx.stroke();
  if(m.tame){ctx.fillStyle='#e5484d';ctx.beginPath();ctx.arc(x,y-36-bob,4,0,7);ctx.fill();}
  else{ctx.font='800 13px sans-serif';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.strokeStyle='rgba(0,0,0,0.5)';ctx.lineWidth=3;ctx.strokeText('beri?',x,y-44-bob);ctx.fillText('beri?',x,y-44-bob);}
}
function drawEnemy(e,ox,oy){
  const x=e.x+ox,y=e.y+oy,bob=Math.abs(Math.sin(e.walk))*3;
  shadow(x,y,e.r);
  if(e.type==='boar'){
    ctx.fillStyle=e.hurt>0?'#c98a8a':'#6d4c41';ctx.beginPath();ctx.ellipse(x,y-8-bob,26,18,0,0,7);ctx.fill();
    ctx.fillStyle='#5d4037';ctx.beginPath();ctx.arc(x+e.dir*24,y-12-bob,13,0,7);ctx.fill();
    ctx.fillStyle='#d7a1a1';ctx.beginPath();ctx.ellipse(x+e.dir*35,y-9-bob,7,6,0,0,7);ctx.fill();
    ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(x+e.dir*30,y-4-bob);ctx.lineTo(x+e.dir*38,y-12-bob);ctx.lineTo(x+e.dir*34,y-2-bob);ctx.fill();
    ctx.fillStyle='#4e342e';[-16,12].forEach(dx=>ctx.fillRect(x+dx-4,y+4,8,13));
    ctx.fillStyle='#222';ctx.beginPath();ctx.arc(x+e.dir*26,y-16-bob,2.4,0,7);ctx.fill();
  }else{
    ctx.strokeStyle='#c0392b';ctx.lineWidth=4;ctx.lineCap='round';
    for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(x-12,y+2+i*5);ctx.lineTo(x-26,y+8+i*6);ctx.moveTo(x+12,y+2+i*5);ctx.lineTo(x+26,y+8+i*6);ctx.stroke();}
    ctx.fillStyle=e.hurt>0?'#ff9d8a':'#e4572e';ctx.beginPath();ctx.ellipse(x,y-4-bob,20,14,0,0,7);ctx.fill();
    ctx.beginPath();ctx.arc(x-24,y-14-bob,10,0,7);ctx.arc(x+24,y-14-bob,10,0,7);ctx.fill();
    ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x-24,y-20-bob);ctx.lineTo(x-18,y-12-bob);ctx.moveTo(x+24,y-20-bob);ctx.lineTo(x+18,y-12-bob);ctx.stroke();
    ctx.fillStyle='#222';ctx.beginPath();ctx.arc(x-6,y-18-bob,2.6,0,7);ctx.arc(x+6,y-18-bob,2.6,0,7);ctx.fill();
  }
  ctx.fillStyle='rgba(0,0,0,0.5)';ctx.fillRect(x-22,y-e.r-26,44,6);
  ctx.fillStyle='#ff7a72';ctx.fillRect(x-22,y-e.r-26,44*clamp(e.hp/e.maxhp,0,1),6);
}
function drawMinimap(){
  const s=mini.width;mctx.clearRect(0,0,s,s);
  mctx.fillStyle='#14608c';mctx.fillRect(0,0,s,s);
  mctx.fillStyle='#f2d492';mctx.beginPath();mctx.arc(s/2,s/2,s/2-3,0,7);mctx.fill();
  mctx.fillStyle='#57b25e';mctx.beginPath();mctx.arc(s/2,s/2,s/2-11,0,7);mctx.fill();
  const px=v=>v/WORLD*s;
  mctx.fillStyle='#f97316';for(const st of state.structures){mctx.beginPath();mctx.arc(px(st.x),px(st.y),3,0,7);mctx.fill();}
  mctx.fillStyle='#8a5a33';for(const m of monkeys)if(m.tame){mctx.beginPath();mctx.arc(px(m.x),px(m.y),3,0,7);mctx.fill();}
  mctx.fillStyle='#e5484d';for(const e of enemies){mctx.beginPath();mctx.arc(px(e.x),px(e.y),3,0,7);mctx.fill();}
  mctx.fillStyle='#fff';mctx.strokeStyle='#175c36';mctx.lineWidth=2;mctx.beginPath();mctx.arc(px(player.x),px(player.y),5,0,7);mctx.fill();mctx.stroke();
}

function loop(ts){
  requestAnimationFrame(loop);
  if(!state)return;
  const dt=Math.min((ts-lastT)/1000||0,0.05);lastT=ts;
  if(running&&document.getElementById('panel').classList.contains('hidden'))update(dt);
  draw();
}
requestAnimationFrame(loop);

function startGame(fresh){
  state=fresh?newState():(loadSave()||newState());
  if(!state.stats)state.stats={kayu:0};
  player.x=state.px||CX;player.y=state.py||CY+180;
  genWorld();
  for(let i=0;i<state.monkeys;i++){const m=mkMonkey(player.x+rand(-60,60),player.y+rand(-60,60),true);monkeys.push(m);}
  cam.x=player.x;cam.y=player.y;enemies=[];particles=[];floaters=[];
  document.getElementById('title').classList.add('hidden');
  document.getElementById('hud').classList.remove('hidden');
  running=true;updateHUD();save();
  toast(fresh?'Kamu terdampar! Ikuti tujuan di atas':'Selamat datang kembali di pulau');
}
const existing=loadSave();
if(existing)document.getElementById('continueBtn').classList.remove('hidden');
document.getElementById('continueBtn').onclick=()=>startGame(false);
document.getElementById('newBtn').onclick=()=>{localStorage.removeItem(SAVE_KEY);startGame(true);};
/* latar layar judul: gambar pulau diam */
state=newState();genWorld();cam.x=CX;cam.y=CY+120;player.x=CX;player.y=CY+180;
/* hook tes */
window.__terdampar={startGame,doAction,eat,craft,openPanel,get state(){return state;},get player(){return player;},get monkeys(){return monkeys;},get enemies(){return enemies;},get resources(){return resources;},save,loadSave};
