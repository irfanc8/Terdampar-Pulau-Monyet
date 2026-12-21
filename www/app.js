'use strict';
/* Terdampar: Pulau Monyet v2 — game original pixel-art, semua sprite digambar sendiri per-pixel. */
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
ctx.imageSmoothingEnabled=false;
let VW=0,VH=0,DPR=1;
function resize(){DPR=Math.min(window.devicePixelRatio||1,2);VW=window.innerWidth;VH=window.innerHeight;canvas.width=VW*DPR;canvas.height=VH*DPR;ctx.setTransform(DPR,0,0,DPR,0,0);ctx.imageSmoothingEnabled=false;}
window.addEventListener('resize',resize);resize();
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v, dist=(x1,y1,x2,y2)=>Math.hypot(x2-x1,y2-y1);
function mulberry(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}
const WORLD=3600, TILE=48;
const LAKE={x:2620,y:1080,rx:330,ry:230};
const TEMPLE={x:2750,y:2550};
const WRECK={x:760,y:3020};
const SPAWN={x:1800,y:2980};
function noise2(x,y){const s=Math.sin(x*0.011+Math.sin(y*0.009)*2.1)*Math.cos(y*0.013+Math.sin(x*0.007)*1.7);return s;}
function islandD(x,y){const dx=(x-1800)/1620,dy=(y-1800)/1580;return Math.sqrt(dx*dx+dy*dy)+noise2(x,y)*0.055;}
function inLake(x,y){const dx=(x-LAKE.x)/LAKE.rx,dy=(y-LAKE.y)/LAKE.ry;return dx*dx+dy*dy<1;}
function terrainAt(x,y){
  if(inLake(x,y))return'water';
  const d=islandD(x,y);
  if(d>1.02)return'deep'; if(d>0.94)return'water'; if(d>0.865)return'sand';
  if(x<1250&&y<1250&&d>0.45)return'swamp';
  if(x>2350&&y<1500&&!inLake(x,y))return'rocky';
  if(dist(x,y,TEMPLE.x,TEMPLE.y)<330)return'temple';
  const path=Math.abs(y-(3060-(x-1800)*0.22))<55&&x>1500&&x<2950;
  if(path)return'dirt';
  return'grass';
}
const SOLID_TERRAIN=t=>t==='deep'||t==='water';

/* ---------- PIXEL SPRITES (digambar sendiri, per-pixel) ---------- */
function makeSprite(rows,pal){
  const h=rows.length,w=Math.max(...rows.map(r=>r.length));
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d');
  rows.forEach((row,y)=>{[...row].forEach((ch,x)=>{const col=pal[ch];if(col){g.fillStyle=col;g.fillRect(x,y,1,1);}});});
  return c;
}
const OUT='#2b1d12';
const SPR={};
function buildSprites(){
  const skin='#e8a878',skinD='#c47f4e',hair='#3a2413',shirt='#2e8b8b',shirtD='#1f6363',pants='#5b4632',pantsD='#42311f';
  const playerRows=(legA,legB,arm)=>[
    '....hhhhhh....','...hhhhhhhh...','...hssssssh...','...sesssses...','...ssssssss...','....ssmmss....',
    '..tttttttttt..','.stttttttttts.','.stttttttttts.','..tttttttttt..','..pppppppppp..',legA,legB,
    '..ff......ff..'];
  SPR.playerDown=[makeSprite(playerRows('..ppp....ppp..','..ppp....ppp..'),{h:hair,s:skin,e:'#222',m:'#9c5a3c',t:shirt,p:pants,f:'#333'}),
    makeSprite(playerRows('...ppp..ppp...','..ppp....ppp..'),{h:hair,s:skin,e:'#222',m:'#9c5a3c',t:shirt,p:pants,f:'#333'})];
  SPR.playerUp=[makeSprite(['....hhhhhh....','...hhhhhhhh...','...hhhhhhhh...','...hhhhhhhh...','...hhhhhhhh...','....ssssss....','..tttttttttt..','.stttttttttts.','.stttttttttts.','..tttttttttt..','..pppppppppp..','..ppp....ppp..','..ppp....ppp..','..ff......ff..'],{h:hair,s:skinD,t:shirtD,p:pantsD,f:'#333'}),
    makeSprite(['....hhhhhh....','...hhhhhhhh...','...hhhhhhhh...','...hhhhhhhh...','...hhhhhhhh...','....ssssss....','..tttttttttt..','.stttttttttts.','.stttttttttts.','..tttttttttt..','..pppppppppp..','...ppp..ppp...','..ppp....ppp..','..ff......ff..'],{h:hair,s:skinD,t:shirtD,p:pantsD,f:'#333'})];
  SPR.playerSide=[makeSprite(['....hhhhhh....','...hhhhhhhh...','...hssssss....','...sssse s....'.replace(' ',''),'...ssssss.....','....ssmm......','..tttttttt....','..tttttttts...','..tttttttt....','..tttttttt....','..ppppppp.....','..ppp.ppp.....','..ppp..ppp....','..ff....ff....'],{h:hair,s:skin,e:'#222',m:'#9c5a3c',t:shirt,p:pants,f:'#333'}),
    makeSprite(['....hhhhhh....','...hhhhhhhh...','...hssssss....','...sssse s....'.replace(' ',''),'...ssssss.....','....ssmm......','..tttttttt....','..tttttttts...','..tttttttt....','..tttttttt....','..ppppppp.....','...pppppp.....','..ppp..ppp....','..ff....ff....'],{h:hair,s:skin,e:'#222',m:'#9c5a3c',t:shirt,p:pants,f:'#333'})];
  const monPal={b:'#8a5a33',d:'#6b4222',f:'#e8c39a',e:'#1d1208',t:'#a97448'};
  const monRows=leg=>['...bbbbbb...','..bbbbbbbb..','.bbffffffbb.','.bfeffffefb.','.bffffffffb.','..bbffffbb..','...bbbbbb...','..bbbbbbbb.t','.bbbbbbbbbtt','.bbbbbbbb...','..bb..bb....',leg];
  SPR.monkey=[makeSprite(monRows('..dd....dd..'),monPal),makeSprite(monRows('...dd..dd...'),monPal)];
  SPR.boar=makeSprite(['..............','...bbbbbbbb...','..bbbbbbbbbb..','.bbbbbbbbbbbb.','bbbbbbbbbbbbbn','bebbbbbbbbbbbb','bbbbbbbbbbbb..','.bbbbbbbbbb...','..dd..dd..dd..','..dd..dd..dd..'],{b:'#7a5238',d:'#54371f',e:'#140c06',n:'#c98a8a'});
  SPR.boarBoss=makeSprite(['....................','....bbbbbbbbbbbb....','..bbbbbbbbbbbbbbbb..','.bbbbbbbbbbbbbbbbbb.','bbbbbbbbbbbbbbbbbbnn','bebbbbbbbbbbbbbbbbbb','bbbbwbbbbbbbbbbbbbbb','.bbbbbbbbbbbbbbbb...','..dddd..dddd..dddd..','..dddd..dddd..dddd..'],{b:'#5d3d28',d:'#3c2716',e:'#ff2222',n:'#d89a9a',w:'#f5ead2'});
  SPR.crab=makeSprite(['.cc........cc.','ccc..cccc..ccc','.cccccccccccc.','..cecccccec...','..cccccccc....','.c.c.c..c.c.c.'],{c:'#d8542e',e:'#1d0d06'});
  SPR.snake=makeSprite(['..........hh..','..ggggggghhh..','.gggggggggg...','gggg..gggg....'],{g:'#4e9a3d',h:'#67b84e'});
  SPR.bird=makeSprite(['...bb.....','..bbbb....','.bbbbbbww.','..bbbb....','...y......'],{b:'#3d8bc2',w:'#bfe6f7',y:'#f2b234'});
  const leaf={g:'#2e7d32',G:'#43a047',l:'#66bb4a',d:'#1b5e20',t:'#6d4c2f',T:'#54371d',c:'#8a5a33'};
  SPR.palm=makeSprite([
    '..gg....gg....gg..','.gggg..gggg..gggg.','..gggggggggggggg..','...gggllggllggg...','.....ggccccgg.....','.......tt........','......tt.........','......tt.........','.....tt..........','.....tt..........','....tt...........','....tt...........','...tt............','...tt............','..ttt............'],leaf);
  SPR.tree=makeSprite([
    '.....gggggg.....','...ggGGGGGGgg...','..gGGllllllGGg..','.gGllllllllllGg.','.gllllllllllllg.','gglllGGGGGGlllgg','gllGGddddddGGllg','.ggGddddddddGgg.','..ggddddddddgg..','.....tttt.......','.....tttt.......','.....tttt.......','....tttttt......','...tttttttt.....','..tttttttttt....'],leaf);
  SPR.bamboo=makeSprite([
    '.g..g..g..g.','gg.gg.gg.gg.','.g..g..g..g.','.b..b..b..b.','.B..B..B..B.','.b..b..b..b.','.B..B..B..B.','.b..b..b..b.','.B..B..B..B.','.b..b..b..b.'],{g:'#66bb4a',b:'#9ccc65',B:'#7cb342'});
  SPR.rock=makeSprite([
    '....rrrrrr....','..rrrrrrrrrr..','.rrllrrrrddrr.','rrlllrrrrdddrr','rrrrrrrrdddddr','rrrrrddddddddr','.dddddddddddd.'],{r:'#8d9299',l:'#c3c9cf',d:'#5d6167'});
  SPR.ore=makeSprite([
    '....rrrrrr....','..rrrrrrrrrr..','.rriirrrddrr..','rrllrrrirdddrr','rrrrirrrdddddr','rrrrrddddidddr','.dddddddddddd.'],{r:'#7d8288',l:'#b8bec5',d:'#4c5054',i:'#d8b26a'});
  SPR.bush=makeSprite([
    '...gggggg...','.ggGGGGGGgg.','gGgbbGGbbGg.','gGbbbbbbbbGg','.ggbbGGbbgg.','..gggggggg..'],{g:'#2e7d32',G:'#43a047',b:'#e5395a'});
  SPR.grassTuft=makeSprite(['.g..g..g.','.g..g..g.','gg.ggg.gg','ggggggggg'],{g:'#558b2f'});
  SPR.reed=makeSprite(['.g...g...g.','.g..ggg..g.','.g...g...g.','.g...g...g.','.g...g...g.'],{g:'#4e7a3a'});
  SPR.chest=makeSprite([
    '.wwwwwwwwww.','wwGGwwwwGGww','wwwwwwwwwwww','wwwwwwwwwwww','wwwwwGGwwwww','wwwwwwwwwwww','wwwwwwwwwwww'],{w:'#8a5a2b',G:'#f2b234'});
  SPR.pillar=makeSprite([
    'ssssssss','sSSSSSSs','..ssss..','..sSSs..','..ssss..','..sSSs..','..ssss..','..sSSs..','..ssss..','ssssssss','ssssssss'],{s:'#b8a888',S:'#8f8065'});
  SPR.torch=makeSprite(['..ff..','.ffff.','.fyyf.','..tt..','..tt..','..tt..','..tt..'],{f:'#ff8f2e',y:'#ffd54f',t:'#6d4c2f'});
  SPR.goblin=makeSprite(['.gg........gg.','..gggggggggg..','..gegggggge g..'.replace(' ',''),'...gggggggg...','....gffffg....','..tttttttttt..','.gttttttttttg.','.gttttttttttg.','..pppppppppp..','..ppp....ppp..','..ff......ff..'],{g:'#5da244',e:'#ffd54f',f:'#3c6e2a',t:'#7a4a2b',p:'#4a3520',f2:'#333'});
  SPR.tiki=makeSprite(['..wwwwwwww..','.wwwwwwwwww.','.weewwwwee w.'.replace(' ',''),'.wwwwwwwwww.','..wwmmmmww..','...wwwwww...','..wwwwwwww..','.wwwwwwwwww.','.ww.wwww.ww.','.wwwwwwwwww.','..wwwwwwww..'],{w:'#8a5a33',e:'#ffd54f',m:'#54371d'});
  SPR.cage=makeSprite(['bbbbbbbbbbbb','b.b.b..b.b.b','b.b.b..b.b.b','b.b.b..b.b.b','b.b.b..b.b.b','bbbbbbbbbbbb'],{b:'#6d4c2f'});
  SPR.raft=makeSprite([
    '.wwwwwwwwwwwwww.','wwwwwwwwwwwwwwww','wttwttwttwttwttw','wwwwwwwwwwwwwwww','.wwwwwwwwwwwwww.'],{w:'#a97448',t:'#6d4c2f'});
}
buildSprites();
function drawSpr(img,x,y,scale,flip){
  const w=img.width*scale,h=img.height*scale;
  ctx.save();ctx.imageSmoothingEnabled=false;
  if(flip){ctx.translate(Math.round(x+w/2),0);ctx.scale(-1,1);ctx.drawImage(img,Math.round(-w/2),Math.round(y-h),w,h);}
  else ctx.drawImage(img,Math.round(x-w/2),Math.round(y-h),w,h);
  ctx.restore();
}
function shadow(x,y,rx){ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(x,y,rx,rx*0.32,0,0,Math.PI*2);ctx.fill();}

/* ---------- STATE ---------- */
const ITEMS={pebble:'Kerikil',palmLeaf:'Daun Palem',rope:'Tali',banana:'Pisang',arrow:'Anak Panah',wood:'Kayu',stone:'Batu',fiber:'Serat',berry:'Beri',coconut:'Kelapa',meat:'Daging',cookedMeat:'Daging Masak',fish:'Ikan',cookedFish:'Ikan Bakar',soup:'Sup',iron:'Besi',seed:'Bibit',corn:'Jagung',hide:'Kulit',gold:'Koin Emas'};
const ICONS={pebble:'🪨',palmLeaf:'🌴',rope:'🧵',banana:'🍌',arrow:'🏹',wood:'🪵',stone:'🪨',fiber:'🌿',berry:'🫐',coconut:'🥥',meat:'🍖',cookedMeat:'🍗',fish:'🐟',cookedFish:'🍤',soup:'🍲',iron:'⛏️',seed:'🌱',corn:'🌽',hide:'🧥',gold:'🪙'};
let S=null;
function newState(){
  return {v:2,day:1,time:0.32,quest:0,rain:0,rainTimer:180,
    player:{x:SPAWN.x,y:SPAWN.y,hp:100,hunger:90,thirst:85,stam:100,dir:'down',flip:false,walk:0,swing:0,raft:false},
    inv:{pebble:0,palmLeaf:0,rope:0,banana:0,arrow:0,wood:0,stone:0,fiber:0,berry:0,coconut:0,meat:0,cookedMeat:0,fish:0,cookedFish:0,soup:0,iron:0,seed:2,corn:0,hide:0,gold:0},
    tools:{axe:0,pick:0,spear:0,armor:0,table:false,raft:false,multitool:false,club:false,bow:false,sail:false},island:1,islandCache:null,raftLoot:false,cage:{x:2050,y:2850,opened:false},tikiQuest:0,tikiKills:0,unlocked:['handAxe'],dodgeT:0,arrows:[],
    nodes:[],structures:[],monkeys:[],enemies:[],crops:[],chests:[],boss:null,bossDead:false,
    stats:{gathered:0,crafted:0,tamed:0,kills:0,fish:0,harvest:0},muted:false};
}
function genWorld(){
  const rnd=mulberry(20261221);S.nodes=[];S.enemies=[];S.crops=[];S.chests=[];
  const place=(type,n,test)=>{let tries=0,placed=0;while(placed<n&&tries<n*60){tries++;const x=200+rnd()*3200,y=200+rnd()*3200;const t=terrainAt(x,y);if(!test(t,x,y))continue;if(dist(x,y,SPAWN.x,SPAWN.y)<130)continue;S.nodes.push({type,x,y,hp:type==='ore'?7:type==='rock'?5:4,seed:rnd()*1000,respawn:0,shake:0});placed++;}};
  place('palm',165,t=>t==='sand'||t==='grass');
  place('tree',165,t=>t==='grass');
  place('bamboo',60,t=>t==='swamp'||t==='grass');
  place('rock',110,t=>t==='grass'||t==='rocky'||t==='sand');
  place('ore',42,t=>t==='rocky');
  place('bush',90,t=>t==='grass'||t==='swamp');
  place('tuft',260,t=>t==='grass'||t==='swamp');
  place('reed',36,(t,x,y)=>t==='swamp'||(inLake(x*1.0,y*1.0)===false&&dist(x,y,LAKE.x,LAKE.y)<430&&t!=='water'));
  for(let i=0;i<7;i++){const a=rnd()*Math.PI*2,r=180+rnd()*260;S.nodes.push({type:'pillar',x:TEMPLE.x+Math.cos(a)*r,y:TEMPLE.y+Math.sin(a)*r*0.8,hp:99,seed:rnd()*100,respawn:0,shake:0});}
  S.chests=[{x:TEMPLE.x,y:TEMPLE.y-40,opened:false,loot:{gold:25,iron:4,cookedMeat:2},trap:true},
            {x:WRECK.x+90,y:WRECK.y-60,opened:false,loot:{gold:10,berry:4,seed:3},trap:false},
            {x:900,y:900,opened:false,loot:{gold:15,hide:2},trap:false}];
  for(let i=0;i<8;i++)spawnEnemy(['boar','crab','goblin','goblin'][i%4],true);
  for(let i=0;i<5;i++){const x=900+rnd()*1800,y=900+rnd()*1800;if(!SOLID_TERRAIN(terrainAt(x,y)))S.monkeys.push(mkMonkey(x,y,false));}
  S.boss={type:'boss',x:TEMPLE.x+120,y:TEMPLE.y+90,hp:260,max:260,walk:0,atkCd:0,aggro:false};
}
function mkMonkey(x,y,tamed){return{x,y,tamed,mode:'follow',walk:0,state:'idle',target:null,carry:null,hitT:0,hearts:0,flip:false};}
function spawnEnemy(type,anywhere){
  const rnd=Math.random;let x,y,tries=0;
  do{tries++;if(anywhere){x=300+rnd()*3000;y=300+rnd()*3000;}else{const a=rnd()*Math.PI*2;x=S.player.x+Math.cos(a)*620;y=S.player.y+Math.sin(a)*620;}x=clamp(x,150,WORLD-150);y=clamp(y,150,WORLD-150);}
  while((SOLID_TERRAIN(terrainAt(x,y))||dist(x,y,S.player.x,S.player.y)<260)&&tries<40);
  const hp=type==='boar'?46:type==='goblin'?40:type==='snake'?30:26;
  S.enemies.push({type,x,y,hp,max:hp,walk:0,atkCd:0,aggro:false,wanderT:rnd()*3,tx:x,ty:y,flip:false});
}
/* terrain pre-render: pixel tiles */
let terrainCanvas=null;
function renderTerrain(){
  const sc=0.25;terrainCanvas=document.createElement('canvas');
  terrainCanvas.width=WORLD*sc;terrainCanvas.height=WORLD*sc;
  const g=terrainCanvas.getContext('2d');g.imageSmoothingEnabled=false;
  const rnd=mulberry(777);const px=12; // world px per pixel-block
  const pal={deep:['#14506e','#17597a','#124a66'],water:['#2e8fb8','#35a0c9','#2a84ac'],sand:['#ecd29a','#e3c586','#f4e0ac'],grass:['#57a047','#4c9440','#63ac4f','#529c45'],swamp:['#4a7a4a','#3f6d42','#557f4c'],rocky:['#8a8d90','#7c7f83','#989ba0'],temple:['#b3a37f','#a69572','#bfb08a'],dirt:['#a9805a','#9c744e','#b58a62']};
  for(let y=0;y<WORLD;y+=px)for(let x=0;x<WORLD;x+=px){
    const t=terrainAt(x+px/2,y+px/2);const cols=pal[t];
    g.fillStyle=cols[Math.floor(rnd()*cols.length)];
    g.fillRect(x*sc,y*sc,px*sc+1,px*sc+1);
    if(rnd()<0.16){g.fillStyle='rgba(0,0,0,.10)';g.fillRect((x+px/2)*sc,y*sc,px/2*sc,px/2*sc);}
    if(t==='grass'&&rnd()<0.10){g.fillStyle='#7cc45e';g.fillRect(x*sc,(y+px/2)*sc,3*sc*2,3*sc*2);}
    if(t==='sand'&&rnd()<0.07){g.fillStyle='#fff3d6';g.fillRect(x*sc,y*sc,4,2);}
    if(t==='water'&&rnd()<0.12){g.fillStyle='rgba(255,255,255,.35)';g.fillRect(x*sc,y*sc,8,2);}
  }
  // wreck drawn into terrain layer area markers handled in entity draw
}
renderTerrain();
/* title artwork: pixel island scene */
function drawTitleArt(){
  const c=$('titleArt'),g=c.getContext('2d');g.imageSmoothingEnabled=false;
  const W=c.width,H=c.height,P=10;
  const sky=['#7ec8e8','#8fd2ee','#a5dcf2'];
  for(let y=0;y<H*0.55;y+=P){g.fillStyle=sky[Math.min(2,Math.floor(y/(H*0.2)))];g.fillRect(0,y,W,P);}
  g.fillStyle='#fff3b0';g.fillRect(W*0.78,H*0.08,60,60);g.fillStyle='#ffe27a';g.fillRect(W*0.78+10,H*0.08+10,40,40);
  g.fillStyle='#ffffff';[[90,60],[300,40],[560,90]].forEach(([x,y])=>{g.fillRect(x,y,120,24);g.fillRect(x+24,y-18,72,20);});
  for(let y=H*0.55;y<H;y+=P)for(let x=0;x<W;x+=P){g.fillStyle=['#2e8fb8','#35a0c9','#2a84ac'][(x+y)/P%3|0];g.fillRect(x,y,P,P);}
  g.fillStyle='rgba(255,255,255,.5)';for(let i=0;i<40;i++)g.fillRect((i*97)%W,H*0.58+(i*53)%(H*0.36),34,5);
  // island
  for(let y=0;y<150;y+=P)for(let x=0;x<560;x+=P){const dx=(x-280)/280,dy=(y-60)/95;if(dx*dx+dy*dy<1){g.fillStyle=y>95?'#ecd29a':(x+y)%30?'#57a047':'#4c9440';g.fillRect(W/2-280+x,H*0.52+y,P,P);}}
  const palm=(x,y,s)=>{g.drawImage(SPR.palm,x,y,SPR.palm.width*s,SPR.palm.height*s);};
  palm(W/2-215,H*0.52-95,7);palm(W/2+120,H*0.52-110,8);palm(W/2-40,H*0.52-70,5.5);
  g.drawImage(SPR.monkey[0],W/2+30,H*0.52+38,72,72);
  g.drawImage(SPR.playerDown[0],W/2-70,H*0.52+22,84,84);
  g.drawImage(SPR.raft,W/2-330,H*0.80,168,60);
}
drawTitleArt();

/* ---------- AUDIO prosedural ---------- */
let AC=null,masterGain=null,musicTimer=0,noteIdx=0;
function audioInit(){if(AC)return;try{AC=new(window.AudioContext||window.webkitAudioContext)();masterGain=AC.createGain();masterGain.gain.value=S&&S.muted?0:0.5;masterGain.connect(AC.destination);
  // ambience ombak: filtered noise loop
  const len=AC.sampleRate*2,buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
  const src=AC.createBufferSource();src.buffer=buf;src.loop=true;
  const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=420;
  const gn=AC.createGain();gn.gain.value=0.035;
  const lfo=AC.createOscillator();lfo.frequency.value=0.09;const lg=AC.createGain();lg.gain.value=0.02;
  lfo.connect(lg);lg.connect(gn.gain);src.connect(f);f.connect(gn);gn.connect(masterGain);src.start();lfo.start();
}catch(e){}}
function tone(freq,dur,type,vol,slide){if(!AC||!S||S.muted)return;const o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.value=freq;if(slide)o.frequency.exponentialRampToValueAtTime(slide,AC.currentTime+dur);g.gain.setValueAtTime(vol||0.12,AC.currentTime);g.gain.exponentialRampToValueAtTime(0.001,AC.currentTime+dur);o.connect(g);g.connect(masterGain);o.start();o.stop(AC.currentTime+dur);}
function sfx(name){if(!AC||!S||S.muted)return;
  if(name==='hit')tone(140,0.09,'square',0.07,80);
  else if(name==='pick')tone(660,0.1,'sine',0.1,990);
  else if(name==='craft'){tone(440,0.12,'triangle',0.12);setTimeout(()=>tone(660,0.14,'triangle',0.12),90);}
  else if(name==='eat')tone(300,0.15,'sine',0.1,180);
  else if(name==='hurt')tone(200,0.18,'sawtooth',0.09,90);
  else if(name==='splash')tone(500,0.2,'sine',0.06,220);
  else if(name==='monkey')tone(880,0.09,'square',0.05,1320);
  else if(name==='quest'){[523,659,784].forEach((f,i)=>setTimeout(()=>tone(f,0.18,'triangle',0.12),i*110));}
  else if(name==='bird')tone(1800+Math.random()*600,0.08,'sine',0.025,2400);
  else if(name==='cricket')tone(4200,0.05,'sine',0.012);
}
function musicTick(dt){if(!AC||!S||S.muted||!playing)return;musicTimer-=dt;if(musicTimer>0)return;
  const night=S.time>0.72||S.time<0.24;
  const scale=night?[220,261.6,293.7,349.2,392]:[261.6,293.7,329.6,392,440,523.3];
  const seq=[0,2,4,3,2,1,2,0,0,2,4,5,4,2,1,0];
  const n=scale[seq[noteIdx%seq.length]%scale.length];noteIdx++;
  tone(n,0.55,'triangle',night?0.035:0.045);
  if(noteIdx%4===0)tone(n/2,1.1,'sine',0.04);
  musicTimer=night?0.62:0.48;
  if(Math.random()<0.10)sfx(night?'cricket':'bird');
}

/* ---------- CRAFTING & QUEST ---------- */
const RECIPES=[
 {id:'handAxe',icon:'🪓',name:'Kapak Tangan',desc:'Dari 2 kerikil — tebang palem!',cost:{pebble:2},can:()=>S.tools.axe<1,apply:()=>{S.tools.axe=1;unlockRecipes(['multitool','club','campfire','strawBed']);}},
 {id:'pick1',icon:'⛏️',name:'Beliung Batu',desc:'Tambang batu & bijih besi',cost:{wood:3,stone:3},can:()=>S.tools.pick<1,apply:()=>S.tools.pick=1},
 {id:'spear1',icon:'🗡️',name:'Tombak Kayu',desc:'Serangan +8',cost:{wood:4,fiber:2},can:()=>S.tools.spear<1,apply:()=>S.tools.spear=1},
 {id:'spear2',icon:'🔱',name:'Tombak Batu',desc:'Serangan +16',cost:{wood:3,stone:3,fiber:2},can:()=>S.tools.spear===1,apply:()=>S.tools.spear=2},
 {id:'spear3',icon:'⚔️',name:'Tombak Besi',desc:'Serangan +28, untuk bos!',cost:{wood:2,iron:4,fiber:2},can:()=>S.tools.spear===2,apply:()=>S.tools.spear=3},
 {id:'armor1',icon:'🍃',name:'Armor Daun',desc:'Damage masuk -25%',cost:{fiber:8},can:()=>S.tools.armor<1,apply:()=>S.tools.armor=1},
 {id:'armor2',icon:'🛡️',name:'Armor Kulit',desc:'Damage masuk -50%',cost:{hide:3,fiber:4},can:()=>S.tools.armor===1,apply:()=>S.tools.armor=2},
 {id:'table',build:true,icon:'🪑',name:'Meja Craft',desc:'Syarat bangunan besar',cost:{wood:8},can:()=>!S.tools.table,apply:()=>{S.tools.table=true;addStructure('table');}},
 {id:'campfire',build:true,icon:'🔥',name:'Api Unggun',desc:'Pulihkan HP, masak daging/ikan',cost:{wood:6,stone:4},apply:()=>addStructure('campfire')},
 {id:'tent',build:true,icon:'⛺',name:'Tenda',desc:'Titik bangun saat pingsan',cost:{wood:10,fiber:8},apply:()=>addStructure('tent')},
 {id:'wall',build:true,icon:'🧱',name:'Dinding Kayu',desc:'Penghalang camp',cost:{wood:4},needTable:true,apply:()=>addStructure('wall')},
 {id:'door',build:true,icon:'🚪',name:'Pintu Kayu',desc:'Pintu camp (bisa dilewati)',cost:{wood:5,fiber:1},needTable:true,apply:()=>addStructure('door')},
 {id:'floor',build:true,icon:'🟫',name:'Lantai Kayu',desc:'Alas camp',cost:{wood:3},needTable:true,apply:()=>addStructure('floor')},
 {id:'chestBox',build:true,icon:'📦',name:'Peti Penyimpanan',desc:'Simpan/ambil barang (AKSI)',cost:{wood:8,stone:2},needTable:true,apply:()=>addStructure('chestBox')},
 {id:'torch',build:true,icon:'🔦',name:'Obor',desc:'Cahaya malam di camp',cost:{wood:2,fiber:2},apply:()=>addStructure('torch')},
 {id:'raft',build:true,icon:'🛶',name:'Rakit',desc:'Berlayar di pantai & danau',cost:{wood:20,fiber:10},needTable:true,can:()=>!S.tools.raft,apply:()=>{S.tools.raft=true;addStructure('raft');}},
 {id:'cookMeat',icon:'🍗',name:'Masak Daging',desc:'Dekat api unggun',cost:{meat:1},needFire:true,apply:()=>{S.inv.cookedMeat++;}},
 {id:'cookFish',icon:'🍤',name:'Bakar Ikan',desc:'Dekat api unggun',cost:{fish:1},needFire:true,apply:()=>{S.inv.cookedFish++;}},
 {id:'soup',icon:'🍲',name:'Sup Beri Jagung',desc:'Dekat api, lapar+haus pulih',cost:{berry:2,corn:1},needFire:true,apply:()=>{S.inv.soup++;}},
 {id:'plantBerry',icon:'🌱',name:'Tanam Beri',desc:'Panen beri + bibit',cost:{seed:1},apply:()=>plantCrop('berry')},
 {id:'plantCorn',icon:'🌽',name:'Tanam Jagung',desc:'Panen jagung',cost:{seed:1},apply:()=>plantCrop('corn')},
];
function nearStructure(type,r){return S.structures.some(s=>s.type===type&&dist(s.x,s.y,S.player.x,S.player.y)<(r||170));}
function canAfford(cost){return Object.entries(cost).every(([k,v])=>S.inv[k]>=v);}
function costText(cost){return Object.entries(cost).map(([k,v])=>`${ICONS[k]}${v}`).join(' ');}
function unlockRecipes(ids){let baru=[];ids.forEach(i=>{if(!S.unlocked.includes(i)){S.unlocked.push(i);const r=RECIPES.find(x=>x.id===i);if(r)baru.push(r.name);}});if(baru.length)setTimeout(()=>toast('Resep baru terbuka: '+baru.join(', ')),600);}
function craftById(id){
  const r=RECIPES.find(x=>x.id===id);if(!r)return false;
  if(r.build){ // blueprint: taruh cetak biru, bahan diantar lalu dipukul
    if(r.can&&!r.can())return false;
    if(r.needTable&&!S.tools.table){toast('Butuh Meja Craft dulu');return false;}
    addBlueprint(r);S.stats.crafted++;sfx('craft');toast('Blueprint '+r.name+': antar bahan, lalu AKSI untuk membangun');updateHUD();saveGame();return true;
  }
  if(r.can&&!r.can())return false;
  if(r.needTable&&!S.tools.table){toast('Butuh Meja Craft dulu');return false;}
  if(r.needFire&&!nearStructure('campfire',190)){toast('Harus dekat api unggun');return false;}
  if(!canAfford(r.cost)){toast('Bahan kurang');return false;}
  Object.entries(r.cost).forEach(([k,v])=>S.inv[k]-=v);
  r.apply();S.stats.crafted++;sfx('craft');toast('Jadi: '+r.name);checkQuest();updateHUD();saveGame();
  return true;
}
function addStructure(type){
  const p=S.player;const off={down:[0,64],up:[0,-64],left:[-64,0],right:[64,0]}[p.dir]||[0,64];
  let x=clamp(p.x+off[0],80,WORLD-80),y=clamp(p.y+off[1],80,WORLD-80);
  if(type==='raft'){ // taruh di air terdekat / pantai
    let best=null,bd=1e9;for(let a=0;a<16;a++){const tx=p.x+Math.cos(a/16*6.283)*150,ty=p.y+Math.sin(a/16*6.283)*150;const t=terrainAt(tx,ty);if(t==='water'||t==='sand'){const d=dist(tx,ty,p.x,p.y);if(d<bd){bd=d;best=[tx,ty];}}}
    if(best){x=best[0];y=best[1];}
  }
  S.structures.push({type,x,y,store:type==='chestBox'?{}:null});
}
function plantCrop(kind){S.crops.push({kind,x:S.player.x+40,y:S.player.y+30,grow:0});}
const QUESTS=[
 {text:'Ambil bekal dari rakit karam (AKSI)',check:()=>S.raftLoot,reward:{}},
 {text:'Buat Kapak Tangan dari 2 kerikil',check:()=>S.tools.axe>=1,reward:{berry:2}},
 {text:'Tebang palem: kumpul 6 kayu',check:()=>S.inv.wood>=6,reward:{banana:2}},
 {text:'Buat Multitool (kayu+tali)',check:()=>S.tools.multitool,reward:{stone:3}},
 {text:'Buat Api Unggun',check:()=>S.structures.some(s=>s.type==='campfire'),reward:{meat:1}},
 {text:'Jinakkan 1 monyet (beri 2 beri)',check:()=>S.monkeys.some(m=>m.tamed),reward:{berry:4}},
 {text:'Buat Tenda',check:()=>S.structures.some(s=>s.type==='tent'),reward:{seed:3}},
 {text:'Tangkap 2 ikan di danau/pantai',check:()=>S.stats.fish>=2,reward:{fiber:4}},
 {text:'Panen 1 tanaman',check:()=>S.stats.harvest>=1,reward:{corn:2}},
 {text:'Buat Meja Craft + Rakit',check:()=>S.tools.raft,reward:{gold:10}},
 {text:'Bertahan sampai Hari 3',check:()=>S.day>=3,reward:{cookedMeat:2}},
 {text:'Kalahkan Kepiting Raja di kuil',check:()=>S.bossDead,reward:{gold:50}},
 {text:'Kamu legenda pulau ini! Terus bertahan',check:()=>false,reward:{}},
];
function checkQuest(){
  if(!S)return;const q=QUESTS[S.quest];if(q&&q.check()){
    Object.entries(q.reward).forEach(([k,v])=>S.inv[k]+=v);
    toast('Quest selesai! Hadiah: '+costText(q.reward));sfx('quest');S.quest++;
  }
}
/* ---------- SAVE ---------- */
const SAVE_KEY='terdampar-v2';
function saveGame(){if(!S)return;try{localStorage.setItem(SAVE_KEY,JSON.stringify(S));}catch(e){}}
function loadGame(){try{const raw=localStorage.getItem(SAVE_KEY);if(!raw)return null;const s=JSON.parse(raw);if(s.v!==2)return null;return s;}catch(e){return null;}}
setInterval(()=>{if(playing)saveGame();},8000);

/* ---------- UI ---------- */
let playing=false,paused=false,panelOpen=false,toastTimer=null;
function toast(msg){const t=$('toast');t.textContent=msg;t.style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.style.opacity=0,2200);}
function fmtTime(){const h=S.time*24;const label=h<5?'Malam':h<8?'Pagi':h<16?'Siang':h<18.5?'Senja':'Malam';return`Hari ${S.day} · ${label}${S.rain>0?' · Hujan':''}`;}
function updateHUD(){
  if(!S)return;const p=S.player;
  $('hpFill').style.width=clamp(p.hp,0,100)+'%';
  $('hungerFill').style.width=clamp(p.hunger,0,100)+'%';
  $('thirstFill').style.width=clamp(p.thirst,0,100)+'%';
  $('stamFill').style.width=clamp(p.stam,0,100)+'%';
  $('dayLabel').textContent=fmtTime();
  const q=QUESTS[S.quest];$('quest').textContent=q?'🎯 '+q.text:'';
  const tools=[['🪓',S.tools.axe?'Kapak':'Tangan'],['⛏️',S.tools.pick?'Beliung':'-'],['🗡️',S.tools.spear?['','T.Kayu','T.Batu','T.Besi'][S.tools.spear]:'-'],['🛡️',S.tools.armor?['','Armor Daun','Armor Kulit'][S.tools.armor]:'-'],['🪙',String(S.inv.gold)]];
  $('hotbar').innerHTML=tools.map((t,i)=>`<div class="hot-slot${i===0?' sel':''}"><span class="hi">${t[0]}</span>${t[1]}</div>`).join('');
  const boss=S.boss,showBoss=boss&&!S.bossDead&&dist(boss.x,boss.y,p.x,p.y)<560;
  $('bossBar').classList.toggle('hidden',!showBoss);
  if(showBoss)$('bossFill').style.width=clamp(boss.hp/boss.max*100,0,100)+'%';
  $('bossName').textContent='🦀 KEPITING RAJA';
}
function openPanel(title,html){panelOpen=true;$('panelTitle').textContent=title;$('panelBody').innerHTML=html;$('panel').classList.remove('hidden');}
function closePanel(){panelOpen=false;$('panel').classList.add('hidden');}
$('panelClose').onclick=closePanel;
function showCraft(){
  const rows=RECIPES.filter(r=>(!r.can||r.can())&&(S.unlocked.includes(r.id)||['handAxe','pick1','spear1','armor1','cookMeat','cookFish','soup','plantBerry','plantCorn','arrows'].includes(r.id))).map(r=>{
    const afford=canAfford(r.cost);
    const lock=(r.needTable&&!S.tools.table)?' · butuh Meja Craft':(r.needFire&&!nearStructure('campfire',190))?' · dekat api unggun':'';
    return`<div class="craft-row"><div class="ci">${r.icon}</div><div class="ct"><b>${r.name}</b><span>${r.desc}${lock}<br>${costText(r.cost)}</span></div><button data-craft="${r.id}" ${afford?'':'disabled'}>Buat</button></div>`;
  }).join('');
  openPanel('Crafting & Bangun',rows||'<p>Semua sudah dibuat.</p>');
  document.querySelectorAll('[data-craft]').forEach(b=>b.onclick=()=>{if(craftById(b.dataset.craft))showCraft();});
}
function showBag(){
  const cells=Object.keys(ITEMS).map(k=>`<div class="inv-cell"><span class="ii">${ICONS[k]}</span>${ITEMS[k]}<br>×${S.inv[k]}</div>`).join('');
  const eatRows=[['berry','Makan Beri','lapar +12'],['coconut','Minum Kelapa','haus +30, lapar +8'],['cookedMeat','Makan Daging Masak','lapar +45'],['cookedFish','Makan Ikan Bakar','lapar +35'],['soup','Minum Sup','lapar +30, haus +30'],['corn','Makan Jagung','lapar +18']]
    .filter(([k])=>S.inv[k]>0).map(([k,n,d])=>`<div class="craft-row"><div class="ci">${ICONS[k]}</div><div class="ct"><b>${n} ×${S.inv[k]}</b><span>${d}</span></div><button data-eat="${k}">Pakai</button></div>`).join('');
  openPanel('Tas',`<div class="inv-grid">${cells}</div>${eatRows||'<p>Tidak ada makanan. Petik beri atau mancing!</p>'}<p class="legend">Statistik: kumpul ${S.stats.gathered} · craft ${S.stats.crafted} · monyet jinak ${S.stats.tamed} · kalahkan hewan ${S.stats.kills} · ikan ${S.stats.fish} · panen ${S.stats.harvest}</p>`);
  document.querySelectorAll('[data-eat]').forEach(b=>b.onclick=()=>{eatItem(b.dataset.eat);showBag();});
}
function eatItem(k){
  if(S.inv[k]<=0)return false;const p=S.player;S.inv[k]--;
  if(k==='berry')p.hunger+=12;else if(k==='coconut'){p.thirst+=30;p.hunger+=8;}
  else if(k==='cookedMeat')p.hunger+=45;else if(k==='cookedFish')p.hunger+=35;
  else if(k==='soup'){p.hunger+=30;p.thirst+=30;}else if(k==='corn')p.hunger+=18;
  else if(k==='meat'){p.hunger+=10;p.hp-=5;toast('Daging mentah! Perut sakit');}
  p.hunger=clamp(p.hunger,0,100);p.thirst=clamp(p.thirst,0,100);p.hp=clamp(p.hp,0,100);
  sfx('eat');updateHUD();return true;
}
const MODES=[['follow','Ikuti'],['wood','Kumpul Kayu'],['stone','Kumpul Batu'],['guard','Jaga Camp']];
function showMonkeys(){
  const tamed=S.monkeys.filter(m=>m.tamed);
  if(!tamed.length){openPanel('Monyet','<p>Belum ada monyet jinak. Dekati monyet liar dan tekan AKSI untuk memberi 2 beri.</p>');return;}
  let html='<p class="legend">Atur mode semua monyet, atau per monyet:</p>';
  html+='<div class="craft-row"><div class="ci">🐒</div><div class="ct"><b>Semua monyet ('+tamed.length+')</b><span>Mode serentak</span></div></div>';
  html+=MODES.map(([m,n])=>`<div class="craft-row"><div class="ct"><b>${n}</b></div><button data-mode-all="${m}">Pilih</button></div>`).join('');
  tamed.forEach((m,i)=>{
    html+=`<div class="craft-row"><div class="ci">🐒</div><div class="ct"><b>Monyet ${i+1}</b><span>Mode: ${MODES.find(x=>x[0]===m.mode)[1]}${m.carry?' · bawa '+ITEMS[m.carry]:''}</span></div></div>`;
    html+='<div style="display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px">'+MODES.map(([mode,n])=>`<button data-mode="${i}:${mode}" class="${m.mode===mode?'mode-on':''}" style="flex:1;padding:9px 4px;border:0;border-radius:999px;font-weight:900;background:${m.mode===mode?'#f9a825':'#43a047'};color:${m.mode===mode?'#3e2723':'#fff'}">${n}</button>`).join('')+'</div>';
  });
  openPanel('Mode Monyet',html);
  document.querySelectorAll('[data-mode-all]').forEach(b=>b.onclick=()=>{setMonkeyMode(null,b.dataset.modeAll);showMonkeys();});
  document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{const[i,m]=b.dataset.mode.split(':');setMonkeyMode(+i,m);showMonkeys();});
}
function setMonkeyMode(idx,mode){
  const tamed=S.monkeys.filter(m=>m.tamed);
  const list=idx===null?tamed:[tamed[idx]];
  list.forEach(m=>{if(m){m.mode=mode;m.state='idle';m.target=null;}});
  sfx('monkey');toast('Mode monyet: '+MODES.find(x=>x[0]===mode)[1]);
}
function showMap(){
  openPanel('Peta Pulau','<canvas id="bigMap" width="520" height="520"></canvas><p class="legend">⚪ Kamu &nbsp; 🔥 Camp (api/tenda) &nbsp; 🏛️ Kuil &nbsp; 🚢 Kapal karam &nbsp; 💧 Danau<br>Barat laut: rawa bambu · Timur laut: gunung bijih besi · Tenggara: kuil kepiting raja</p>');
  const c=$('bigMap'),g=c.getContext('2d');g.imageSmoothingEnabled=false;
  g.drawImage(terrainCanvas,0,0,520,520);
  const dot=(x,y,col,r)=>{g.fillStyle=col;g.beginPath();g.arc(x/WORLD*520,y/WORLD*520,r,0,7);g.fill();g.strokeStyle='#000';g.stroke();};
  dot(TEMPLE.x,TEMPLE.y,'#ffd54f',7);dot(WRECK.x,WRECK.y,'#b0bec5',6);dot(LAKE.x,LAKE.y,'#4fc3f7',6);
  S.structures.filter(s=>s.type==='campfire'||s.type==='tent').forEach(s=>dot(s.x,s.y,'#ff7043',5));
  dot(S.player.x,S.player.y,'#ffffff',7);
}
function showPause(){
  openPanel('Jeda',`<p class="legend">${fmtTime()}<br>Quest: ${QUESTS[S.quest]?QUESTS[S.quest].text:'-'}<br>Statistik: kumpul ${S.stats.gathered} · craft ${S.stats.crafted} · monyet ${S.stats.tamed} · hewan dikalahkan ${S.stats.kills}</p>
  <div class="craft-row"><div class="ct"><b>Lanjut main</b></div><button id="resumeBtn">Lanjut</button></div>
  <div class="craft-row"><div class="ct"><b>Simpan sekarang</b><span>Save otomatis juga jalan</span></div><button id="saveBtn">Simpan</button></div>
  <div class="craft-row"><div class="ct"><b>Main baru</b><span>Hapus save dan mulai dari awal</span></div><button id="restartBtn">Ulang</button></div>`);
  $('resumeBtn').onclick=closePanel;
  $('saveBtn').onclick=()=>{saveGame();toast('Tersimpan');closePanel();};
  $('restartBtn').onclick=()=>{localStorage.removeItem(SAVE_KEY);startGame(true);closePanel();};
}

/* ---------- PARTICLES & AKSI ---------- */
let particles=[];
function spawnParticles(x,y,color,n,spread,up){for(let i=0;i<n;i++)particles.push({x,y,vx:(Math.random()-0.5)*(spread||90),vy:-(Math.random()*(up||70)+20),life:0.5+Math.random()*0.6,t:0,color,size:3+Math.random()*4,grav:160});}
let floaters=[];
function floater(x,y,text,color){floaters.push({x,y,text,color:color||'#fff',t:0});}
function give(item,n,x,y){S.inv[item]+=n;S.stats.gathered+=n;floater(x||S.player.x,(y||S.player.y)-56,'+'+n+' '+ITEMS[item],'#ffe082');}
function nearest(list,maxD,filter){let best=null,bd=maxD;for(const e of list){if(filter&&!filter(e))continue;const d=dist(e.x,e.y,S.player.x,S.player.y);if(d<bd){bd=d;best=e;}}return best;}
function contextTarget(){
  const p=S.player;
  const boss=S.boss&&!S.bossDead&&dist(S.boss.x,S.boss.y,p.x,p.y)<120?S.boss:null;
  if(boss)return{kind:'boss',e:boss,label:'Serang Kepiting Raja!'};
  const enemy=nearest(S.enemies,105);
  if(enemy)return{kind:'enemy',e:enemy,label:'Serang '+({boar:'babi hutan',crab:'kepiting',snake:'ular'}[enemy.type])};
  const wild=nearest(S.monkeys,100,m=>!m.tamed);
  if(wild)return{kind:'monkey',e:wild,label:'Beri 2 beri ke monyet'};
  const chest=S.chests.find(c=>!c.opened&&dist(c.x,c.y,p.x,p.y)<95);
  if(chest)return{kind:'chest',e:chest,label:'Buka peti harta'};
  const crop=S.crops.find(c=>c.grow>=1&&dist(c.x,c.y,p.x,p.y)<90);
  if(crop)return{kind:'crop',e:crop,label:'Panen '+(crop.kind==='berry'?'beri':'jagung')};
  const box=nearest(S.structures,95,s=>s.type==='chestBox');
  if(box)return{kind:'box',e:box,label:'Peti penyimpanan'};
  const raft=nearest(S.structures,110,s=>s.type==='raft');
  if(raft&&!p.raft)return{kind:'raft',e:raft,label:'Naik rakit'};
  if(p.raft)return{kind:'unraft',e:null,label:'Turun dari rakit'};
  const node=nearest(S.nodes,100,n=>n.hp>0&&n.type!=='pillar');
  if(node)return{kind:'node',e:node,label:({palm:'Pukul pohon kelapa',tree:'Tebang pohon',bamboo:'Potong bambu',rock:'Pukul batu',ore:'Tambang bijih besi',bush:'Petik beri',tuft:'Ambil serat',reed:'Ambil serat rawa'}[node.type])};
  const tHere=terrainAt(p.x,p.y);
  const nearWater=['water','sand'].includes(tHere)||dist(p.x,p.y,LAKE.x,LAKE.y)<LAKE.rx+90;
  if(nearWater)return{kind:'water',e:null,label:p.thirst<65?'Minum air':'Mancing'};
  return null;
}
let fishTimer=0;
function doAction(){
  if(!playing||panelOpen)return;audioInit();
  const p=S.player;p.swing=0.28;
  const ctxT=contextTarget();
  if(!ctxT){sfx('hit');return;}
  const e=ctxT.e;
  if(ctxT.kind==='boss'||ctxT.kind==='enemy'){
    const dmg=6+[0,8,16,28][S.tools.spear]+Math.random()*5;
    e.hp-=dmg;e.aggro=true;sfx('hit');spawnParticles(e.x,e.y-30,'#ff5252',7);
    floater(e.x,e.y-70,'-'+Math.round(dmg),'#ff8a80');
    if(e.hp<=0)killEnemy(e,ctxT.kind==='boss');
  }else if(ctxT.kind==='monkey'){
    if(S.inv.berry<2){toast('Butuh 2 beri untuk menjinakkan');return;}
    S.inv.berry-=2;e.tamed=true;e.mode='follow';S.stats.tamed++;
    spawnParticles(e.x,e.y-40,'#ff80ab',12,70,90);sfx('monkey');toast('Monyet jinak! Atur modenya di tombol Monyet');checkQuest();
  }else if(ctxT.kind==='chest'){
    e.opened=true;sfx('quest');
    Object.entries(e.loot).forEach(([k,v])=>give(k,v,e.x,e.y));
    toast('Peti harta terbuka!');
    if(e.trap){p.hp-=12;spawnParticles(p.x,p.y-30,'#b0bec5',14);toast('Jebakan jarum! -12 nyawa');sfx('hurt');}
  }else if(ctxT.kind==='crop'){
    S.crops.splice(S.crops.indexOf(e),1);S.stats.harvest++;
    if(e.kind==='berry'){give('berry',3,e.x,e.y);give('seed',1,e.x,e.y);}else{give('corn',2,e.x,e.y);give('seed',1,e.x,e.y);}
    sfx('pick');checkQuest();
  }else if(ctxT.kind==='box'){
    // simpan separuh kayu/batu, atau ambil semua bila tas kosong bahan
    let moved=0;['wood','stone','iron','fiber'].forEach(k=>{const n=Math.floor(S.inv[k]/2);if(n>0){S.inv[k]-=n;e.store[k]=(e.store[k]||0)+n;moved+=n;}});
    if(moved===0){Object.entries(e.store).forEach(([k,v])=>{S.inv[k]+=v;});e.store={};toast('Isi peti diambil');}
    else toast('Disimpan ke peti: '+moved+' barang');
    sfx('pick');
  }else if(ctxT.kind==='raft'){p.raft=true;p.x=e.x;p.y=e.y;sfx('splash');toast('Naik rakit! Berlayar dengan joystick');}
  else if(ctxT.kind==='unraft'){
    // cari darat terdekat
    let best=null,bd=1e9;for(let a=0;a<24;a++)for(let r=60;r<320;r+=40){const tx=p.x+Math.cos(a/24*6.283)*r,ty=p.y+Math.sin(a/24*6.283)*r;if(!SOLID_TERRAIN(terrainAt(tx,ty))){const d=dist(tx,ty,p.x,p.y);if(d<bd){bd=d;best=[tx,ty];}}}
    if(best){const raft=S.structures.find(s=>s.type==='raft');if(raft){raft.x=p.x;raft.y=p.y;}p.x=best[0];p.y=best[1];p.raft=false;sfx('splash');}
    else toast('Tidak ada daratan dekat');
  }else if(ctxT.kind==='node'){
    hitNode(e,S.tools.axe,S.tools.pick,true);
  }else if(ctxT.kind==='water'){
    if(p.thirst<65){p.thirst=clamp(p.thirst+45,0,100);sfx('splash');spawnParticles(p.x,p.y-20,'#81d4fa',8);toast('Minum... haus pulih');}
    else{
      if(fishTimer>0){toast('Menunggu ikan...');return;}
      fishTimer=1.6;sfx('splash');spawnParticles(p.x+(p.flip?-50:50),p.y-10,'#b3e5fc',10);
      setTimeout(()=>{if(!playing)return;if(Math.random()<0.78){give('fish',1);S.stats.fish++;sfx('pick');toast('Dapat ikan!');checkQuest();}else toast('Ikan lepas...');updateHUD();},1500);
    }
  }
  updateHUD();checkQuest();
}
function hitNode(n,axe,pick,byPlayer){
  n.shake=0.25;sfx('hit');
  let dmg=1;
  if((n.type==='tree'||n.type==='palm'||n.type==='bamboo')&&axe>=1)dmg=2;
  if((n.type==='rock'||n.type==='ore')&&pick>=1)dmg=2;
  if(n.type==='ore'&&pick<1){if(byPlayer)toast('Butuh Beliung untuk bijih besi');return false;}
  n.hp-=dmg;
  const col={tree:'#66bb4a',palm:'#66bb4a',bamboo:'#9ccc65',rock:'#b0bec5',ore:'#d8b26a',bush:'#e5395a',tuft:'#aed581',reed:'#81c784'}[n.type]||'#fff';
  spawnParticles(n.x,n.y-46,col,6);
  if(n.hp>0){if(byPlayer&&Math.random()<0.5){const drop={tree:'wood',palm:'palmLeaf',bamboo:'wood',rock:'pebble',ore:'iron',bush:'berry',tuft:'fiber',reed:'fiber'}[n.type];give(drop,1,n.x,n.y);}return true;}
  // habis
  const drops={tree:[['wood',3]],palm:[['wood',2],['coconut',1],['palmLeaf',2]],bamboo:[['wood',2],['fiber',1]],rock:[['stone',3]],ore:[['iron',2],['stone',1]],bush:[['berry',3],['seed',1]],tuft:[['fiber',2],['rope',1]],reed:[['fiber',2]]}[n.type]||[];
  drops.forEach(([k,v])=>give(k,v,n.x,n.y));
  n.respawn=75;spawnParticles(n.x,n.y-30,col,16,130,110);
  checkQuest();return true;
}
function killEnemy(e,isBoss){
  S.stats.kills++;spawnParticles(e.x,e.y-30,'#ff7043',18,140,120);sfx('pick');
  if(isBoss){S.bossDead=true;give('gold',40,e.x,e.y);give('hide',3,e.x,e.y);toast('KEPITING RAJA KALAH!');sfx('quest');}
  else{
    S.enemies.splice(S.enemies.indexOf(e),1);
    if(e.type==='goblin'){give('gold',3+Math.floor(Math.random()*5),e.x,e.y);if(S.tikiQuest===1){S.tikiKills++;toast('Quest tiki: goblin '+S.tikiKills+'/3');if(S.tikiKills>=3){S.tikiQuest=2;toast('Quest tiki selesai! Kembali ke patung');}}}else give('meat',e.type==='boar'?2:1,e.x,e.y);
    if(e.type==='boar'&&Math.random()<0.6)give('hide',1,e.x,e.y);
    toast('Hewan dikalahkan');
  }
  checkQuest();updateHUD();
}
/* ---------- UPDATE ---------- */
const keys={};let joy={x:0,y:0,active:false},running=false;
window.addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key===' ') {e.preventDefault();doAction();}});
window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
function campPos(){const t=S.structures.find(s=>s.type==='tent')||S.structures.find(s=>s.type==='campfire');return t?{x:t.x,y:t.y}:{x:SPAWN.x,y:SPAWN.y};}
function moveEntity(e,tx,ty,speed,dt,canSwim){
  const dx=tx-e.x,dy=ty-e.y,d=Math.hypot(dx,dy);
  if(d<6)return true;
  const vx=dx/d*speed*dt,vy=dy/d*speed*dt;
  const nx=e.x+vx,ny=e.y+vy;
  if(canSwim||!SOLID_TERRAIN(terrainAt(nx,e.y)))e.x=nx;
  if(canSwim||!SOLID_TERRAIN(terrainAt(e.x,ny)))e.y=ny;
  e.flip=dx<0;e.walk=(e.walk||0)+dt*9;
  return d<26;
}
function update(dt){
  if(!playing||paused||panelOpen)return;
  const p=S.player;
  // waktu & cuaca
  S.time+=dt/300; // 1 hari = 5 menit
  if(S.time>=1){S.time-=1;S.day++;toast('Hari '+S.day);checkQuest();}
  S.rainTimer-=dt;
  if(S.rainTimer<=0){S.rain=S.rain>0?0:35+Math.random()*30;S.rainTimer=S.rain>0?S.rain:200+Math.random()*220;if(S.rain>0)toast('Hujan turun');}
  if(S.rain>0)S.rain-=dt;
  fishTimer=Math.max(0,fishTimer-dt);
  // gerak pemain
  let mx=joy.x,my=joy.y;
  if(keys['a']||keys['arrowleft'])mx-=1;if(keys['d']||keys['arrowright'])mx+=1;
  if(keys['w']||keys['arrowup'])my-=1;if(keys['s']||keys['arrowdown'])my+=1;
  const ml=Math.hypot(mx,my);
  const wantRun=(running||keys['shift'])&&p.stam>2&&ml>0.1&&!p.raft;
  if(ml>0.08){
    mx/=Math.max(1,ml);my/=Math.max(1,ml);
    const speed=(p.raft?210:wantRun?300:185)*(terrainAt(p.x,p.y)==='swamp'&&!p.raft?0.72:1);
    const nx=clamp(p.x+mx*speed*dt,60,WORLD-60),ny=clamp(p.y+my*speed*dt,60,WORLD-60);
    if(p.raft){if(terrainAt(nx,p.y)!=='grass'&&terrainAt(nx,p.y)!=='temple'&&terrainAt(nx,p.y)!=='rocky'&&terrainAt(nx,p.y)!=='swamp'&&terrainAt(nx,p.y)!=='dirt')p.x=nx;
               if(terrainAt(p.x,ny)!=='grass'&&terrainAt(p.x,ny)!=='temple'&&terrainAt(p.x,ny)!=='rocky'&&terrainAt(p.x,ny)!=='swamp'&&terrainAt(p.x,ny)!=='dirt')p.y=ny;}
    else{if(!SOLID_TERRAIN(terrainAt(nx,p.y)))p.x=nx;if(!SOLID_TERRAIN(terrainAt(p.x,ny)))p.y=ny;}
    // dinding solid
    for(const s of S.structures){if(s.type==='wall'&&dist(s.x,s.y,p.x,p.y)<34){const a=Math.atan2(p.y-s.y,p.x-s.x);p.x=s.x+Math.cos(a)*34;p.y=s.y+Math.sin(a)*34;}}
    p.walk+=dt*(wantRun?13:9);
    if(Math.abs(mx)>Math.abs(my)){p.dir=mx<0?'left':'right';p.flip=mx<0;}
    else p.dir=my<0?'up':'down';
    if(wantRun)p.stam=Math.max(0,p.stam-dt*22);
    if(p.raft&&Math.random()<0.3)spawnParticles(p.x,p.y+8,'#b3e5fc',1,40,20);
  }else p.stam=Math.min(100,p.stam+dt*16);
  if(p.swing>0)p.swing-=dt;
  // kebutuhan
  const rainMul=S.rain>0?1.5:1;
  p.hunger=Math.max(0,p.hunger-dt*0.42*rainMul);
  p.thirst=Math.max(0,p.thirst-dt*0.55*rainMul);
  if(p.hunger<=0||p.thirst<=0)p.hp-=dt*1.6;
  if(nearStructure('campfire',150)&&p.hunger>25)p.hp=Math.min(100,p.hp+dt*2.2);
  if(p.hp<=0){die();return;}
  // node respawn & shake
  for(const n of S.nodes){if(n.shake>0)n.shake-=dt;if(n.hp<=0&&n.respawn>0){n.respawn-=dt;if(n.respawn<=0)n.hp=n.type==='ore'?7:n.type==='rock'?5:4;}}
  for(const c of S.crops)c.grow=Math.min(1,c.grow+dt/90);
  updateMonkeys(dt);updateEnemies(dt);updateBoss(dt);
  // spawn malam
  const night=S.time>0.72||S.time<0.24;
  if(Math.random()<dt*(night?0.05:0.012)&&S.enemies.length<(night?11:6))spawnEnemy(['boar','crab','snake','goblin','goblin'][Math.floor(Math.random()*5)],false);
  updateArrows(dt);if(S.dodgeT>0)S.dodgeT-=dt;
  // partikel daun/kunang
  if(Math.random()<dt*2)particles.push({x:p.x+(Math.random()-0.5)*700,y:p.y-260,vx:14,vy:26,life:4,t:0,color:night?'#fff59d':'#81c784',size:3,grav:-4,drift:true});
  for(const pt of particles){pt.t+=dt;pt.x+=pt.vx*dt;pt.y+=pt.vy*dt;pt.vy+=(pt.grav||0)*dt;}
  particles=particles.filter(pt=>pt.t<pt.life);
  for(const f of floaters){f.t+=dt;f.y-=dt*34;}
  floaters=floaters.filter(f=>f.t<1.4);
  const ctxT=contextTarget();
  $('contextLabel').textContent=ctxT?'AKSI: '+ctxT.label:'';
  musicTick(dt);updateHUD();
}
function updateMonkeys(dt){
  const p=S.player,camp=campPos();
  for(const m of S.monkeys){
    if(!m.tamed){m.walk+=dt*2;if(Math.random()<dt*0.2){m.tx=m.x+(Math.random()-0.5)*220;m.ty=m.y+(Math.random()-0.5)*220;}if(m.tx)moveEntity(m,m.tx,m.ty,55,dt);continue;}
    if(m.mode==='follow'||m.mode==='train'||m.mode==='carry'){const a=S.monkeys.indexOf(m)*2.1;moveEntity(m,p.x+Math.cos(a)*62,p.y+Math.sin(a)*52+18,235,dt);}
    else if(m.mode==='guard'){
      const foe=S.enemies.find(e=>dist(e.x,e.y,camp.x,camp.y)<330);
      if(foe){if(moveEntity(m,foe.x,foe.y,250,dt)){m.hitT-=dt;if(m.hitT<=0){m.hitT=0.8;foe.hp-=7;spawnParticles(foe.x,foe.y-30,'#ffcc80',5);if(foe.hp<=0)killEnemy(foe,false);}}}
      else moveEntity(m,camp.x+Math.cos(S.monkeys.indexOf(m)*2.4)*80,camp.y+50,200,dt);
    }else{ // kumpul kayu/batu
      const wantType=m.mode==='wood'?['tree','palm','bamboo']:['rock','ore'];
      if(m.carry){
        const dest=dist(p.x,p.y,camp.x,camp.y)<500?camp:p;
        if(moveEntity(m,dest.x+30,dest.y+34,255,dt)){give(m.carry,1,m.x,m.y);m.carry=null;m.target=null;sfx('monkey');}
      }else{
        if(!m.target||m.target.hp<=0){let best=null,bd=1500;for(const n of S.nodes){if(!wantType.includes(n.type)||n.hp<=0)continue;const d=dist(n.x,n.y,camp.x,camp.y);if(d<bd){bd=d;best=n;}}m.target=best;}
        if(m.target){if(moveEntity(m,m.target.x,m.target.y+36,250,dt)){m.hitT-=dt;m.walk+=dt*10;if(m.hitT<=0){m.hitT=m.tool?0.42:0.75;const before=m.target.hp;hitNodeMonkey(m);}}}
        else moveEntity(m,camp.x,camp.y+60,200,dt);
      }
    }
  }
}
function hitNodeMonkey(m){
  const n=m.target;if(!n||n.hp<=0)return;
  n.shake=0.25;spawnParticles(n.x,n.y-46,'#aed581',4);n.hp-=1;
  if(n.hp<=0){m.carry=m.mode==='wood'?'wood':'stone';n.respawn=75;m.target=null;}
  else if(Math.random()<0.45)m.carry=m.mode==='wood'?'wood':'stone';
}
function hurtPlayer(dmg){
  if(S.dodgeT>0.12)return;const p=S.player;const red=[0,0.25,0.5][S.tools.armor];
  p.hp-=dmg*(1-red);sfx('hurt');spawnParticles(p.x,p.y-36,'#ff5252',8);
  floater(p.x,p.y-76,'-'+Math.round(dmg*(1-red)),'#ff8a80');updateHUD();
}
function updateEnemies(dt){
  const p=S.player,night=S.time>0.72||S.time<0.24;
  for(const e of[...S.enemies]){
    const d=dist(e.x,e.y,p.x,p.y);
    if(d<(night?430:300))e.aggro=true;if(d>760)e.aggro=false;
    e.atkCd-=dt;
    if(e.aggro&&!p.raft){
      if(d>52)moveEntity(e,p.x,p.y,e.type==='snake'?150:128,dt);
      else if(e.atkCd<=0){e.atkCd=1.05;hurtPlayer(e.type==='boar'?11:e.type==='snake'?8:7);}
    }else{e.wanderT-=dt;if(e.wanderT<=0){e.wanderT=2+Math.random()*3;e.tx=e.x+(Math.random()-0.5)*320;e.ty=e.y+(Math.random()-0.5)*320;}moveEntity(e,e.tx,e.ty,52,dt);}
  }
}
function updateBoss(dt){
  const b=S.boss;if(!b||S.bossDead)return;const p=S.player;
  const d=dist(b.x,b.y,p.x,p.y);b.atkCd-=dt;
  if(d<520)b.aggro=true;if(d>900)b.aggro=false;
  if(b.aggro&&!p.raft){
    if(d>86)moveEntity(b,p.x,p.y,b.hp<b.max*0.35?132:104,dt);
    else if(b.atkCd<=0){b.atkCd=1.25;hurtPlayer(19);spawnParticles(p.x,p.y-20,'#ffab91',12,150,90);}
  }else moveEntity(b,TEMPLE.x+120,TEMPLE.y+90,60,dt);
}
function die(){
  playing=false;const camp=campPos();
  $('deadStats').textContent=`Bertahan ${S.day} hari · quest ${S.quest} selesai · monyet jinak ${S.stats.tamed} · koin emas ${S.inv.gold}`;
  $('dead').classList.remove('hidden');$('hud').classList.add('hidden');
  S.player.hp=70;S.player.hunger=Math.max(S.player.hunger,45);S.player.thirst=Math.max(S.player.thirst,45);
  S.player.x=camp.x;S.player.y=camp.y+70;S.player.raft=false;
  Object.keys(S.inv).forEach(k=>{if(k!=='gold')S.inv[k]=Math.floor(S.inv[k]*0.8);});
  saveGame();
}

/* ---------- RENDER ---------- */
function drawStructure(s,t){
  const{x,y}=s;shadow(x,y+6,s.type==='tent'?52:34);
  ctx.imageSmoothingEnabled=false;
  if(s.type==='campfire'){
    ctx.fillStyle='#6d4c2f';for(let i=0;i<5;i++){ctx.save();ctx.translate(x,y);ctx.rotate(i*1.26);ctx.fillRect(-26,-5,52,10);ctx.restore();}
    ctx.fillStyle='#8d9299';for(let i=0;i<8;i++){const a=i/8*6.283;ctx.fillRect(x+Math.cos(a)*30-6,y+Math.sin(a)*16-5,12,10);}
    const fl=1+Math.sin(t*11+x)*0.16;
    ctx.fillStyle='#e65100';ctx.beginPath();ctx.moveTo(x-17,y+2);ctx.lineTo(x,y-44*fl);ctx.lineTo(x+17,y+2);ctx.fill();
    ctx.fillStyle='#ff9800';ctx.beginPath();ctx.moveTo(x-11,y+2);ctx.lineTo(x,y-32*fl);ctx.lineTo(x+11,y+2);ctx.fill();
    ctx.fillStyle='#ffd54f';ctx.beginPath();ctx.moveTo(x-6,y+2);ctx.lineTo(x,y-19*fl);ctx.lineTo(x+6,y+2);ctx.fill();
    if(Math.random()<0.25)particles.push({x:x+(Math.random()-0.5)*18,y:y-38,vx:6,vy:-46,life:1.1,t:0,color:'rgba(200,200,200,.8)',size:5,grav:-12,drift:true});
  }else if(s.type==='tent'){
    ctx.fillStyle='#c96f2e';ctx.beginPath();ctx.moveTo(x-58,y+8);ctx.lineTo(x,y-74);ctx.lineTo(x+58,y+8);ctx.fill();
    ctx.fillStyle='#a8561f';ctx.beginPath();ctx.moveTo(x,y-74);ctx.lineTo(x+58,y+8);ctx.lineTo(x+16,y+8);ctx.fill();
    ctx.fillStyle='#3a2413';ctx.beginPath();ctx.moveTo(x-17,y+8);ctx.lineTo(x,y-38);ctx.lineTo(x+17,y+8);ctx.fill();
    ctx.fillStyle='#f2b234';ctx.fillRect(x-2,y-88,4,16);ctx.beginPath();ctx.moveTo(x+2,y-88);ctx.lineTo(x+20,y-81);ctx.lineTo(x+2,y-74);ctx.fill();
  }else if(s.type==='wall'){
    ctx.fillStyle='#8a5a33';for(let i=-2;i<=2;i++)ctx.fillRect(x+i*17-8,y-58,16,64);
    ctx.fillStyle='#6d4222';ctx.fillRect(x-46,y-46,92,9);ctx.fillRect(x-46,y-20,92,9);
    ctx.fillStyle='#a97448';for(let i=-2;i<=2;i++)ctx.fillRect(x+i*17-8,y-64,16,8);
  }else if(s.type==='door'){
    ctx.fillStyle='#6d4222';ctx.fillRect(x-42,y-62,10,68);ctx.fillRect(x+32,y-62,10,68);ctx.fillRect(x-42,y-68,84,10);
    ctx.fillStyle='#96683a';ctx.fillRect(x-30,y-56,60,62);
    ctx.fillStyle='#7a5228';for(let i=0;i<3;i++)ctx.fillRect(x-30+i*20,y-56,4,62);
    ctx.fillStyle='#f2b234';ctx.fillRect(x+18,y-28,7,7);
  }else if(s.type==='floor'){
    ctx.fillStyle='#a97c50';ctx.fillRect(x-48,y-30,96,62);
    ctx.fillStyle='#8a6238';for(let i=0;i<4;i++)ctx.fillRect(x-48,y-30+i*16,96,3);
  }else if(s.type==='table'){
    ctx.fillStyle='#8a5a33';ctx.fillRect(x-42,y-38,84,14);ctx.fillRect(x-36,y-24,10,30);ctx.fillRect(x+26,y-24,10,30);
    ctx.fillStyle='#b0bec5';ctx.fillRect(x-24,y-48,26,10);ctx.fillStyle='#e53935';ctx.fillRect(x+12,y-46,16,8);
  }else if(s.type==='chestBox'){drawSpr(SPR.chest,x,y+8,6.4,false);}
  else if(s.type==='torch'){drawSpr(SPR.torch,x,y+6,6,false);
    const fl=1+Math.sin(t*13+x)*0.2;ctx.fillStyle='rgba(255,170,40,.85)';ctx.beginPath();ctx.arc(x,y-42,10*fl,0,7);ctx.fill();}
  else if(s.type==='raft'){drawSpr(SPR.raft,x,y+16,7,false);
    ctx.fillStyle='#6d4c2f';ctx.fillRect(x-3,y-64,6,58);
    ctx.fillStyle='#f5ead2';ctx.beginPath();ctx.moveTo(x+3,y-62);ctx.lineTo(x+42,y-16);ctx.lineTo(x+3,y-16);ctx.fill();}
}
function drawNode(n,t){
  if(n.hp<=0){if(n.type==='tree'||n.type==='palm'){ctx.fillStyle='#6d4c2f';ctx.fillRect(n.x-13,n.y-12,26,14);}return;}
  const shake=n.shake>0?Math.sin(t*70)*3:0;
  const sway=Math.sin(t*1.4+n.seed)*2;
  shadow(n.x,n.y+5,n.type==='tree'||n.type==='palm'?42:28);
  const spr={palm:SPR.palm,tree:SPR.tree,bamboo:SPR.bamboo,rock:SPR.rock,ore:SPR.ore,bush:SPR.bush,tuft:SPR.grassTuft,reed:SPR.reed,pillar:SPR.pillar}[n.type];
  const scale={palm:7.6,tree:6.4,bamboo:6,rock:5.6,ore:5.6,bush:5.6,tuft:4.6,reed:5.4,pillar:8}[n.type]||5;
  drawSpr(spr,n.x+shake+(n.type==='palm'||n.type==='tree'?sway:0),n.y+8,scale,false);
  if(n.hp<4&&(n.type==='tree'||n.type==='rock'||n.type==='ore')){ctx.fillStyle='rgba(0,0,0,.45)';ctx.fillRect(n.x-24,n.y-spr.height*scale-8,48,6);ctx.fillStyle='#8bc34a';ctx.fillRect(n.x-23,n.y-spr.height*scale-7,46*n.hp/5,4);}
}
function drawCharacter(x,y,kind,walk,flip,dir,swing){
  shadow(x,y+5,kind==='boss'?64:kind==='boar'?42:26);
  const frame=Math.floor(walk)%2;
  if(kind==='player'){
    const spr=dir==='up'?SPR.playerUp[frame]:dir==='down'?SPR.playerDown[frame]:SPR.playerSide[frame];
    drawSpr(spr,x,y+8,4.3,flip&&dir!=='up'&&dir!=='down');
    if(swing>0){ // ayunan alat
      const a=-1.9+(0.28-swing)/0.28*2.4;
      ctx.save();ctx.translate(x+(flip?-20:20),y-34);ctx.rotate(flip?-a:a);
      ctx.fillStyle='#6d4c2f';ctx.fillRect(0,-3,42,6);
      ctx.fillStyle=S.tools.spear>=3?'#cfd8dc':S.tools.axe?'#8d9299':'#a97448';
      ctx.beginPath();ctx.moveTo(42,-9);ctx.lineTo(58,0);ctx.lineTo(42,9);ctx.fill();ctx.restore();
    }else if(S.tools.spear>0){ctx.save();ctx.translate(x+(flip?-24:24),y-20);ctx.rotate(flip?2.5:0.65);ctx.fillStyle='#6d4c2f';ctx.fillRect(0,-2,46,5);ctx.fillStyle='#cfd8dc';ctx.beginPath();ctx.moveTo(46,-6);ctx.lineTo(58,0);ctx.lineTo(46,6);ctx.fill();ctx.restore();}
    if(S.tools.armor>0){ctx.fillStyle=S.tools.armor===2?'rgba(121,85,50,.55)':'rgba(67,160,71,.5)';ctx.fillRect(x-17,y-48,34,26);}
  }else if(kind==='monkey'){drawSpr(SPR.monkey[frame],x,y+6,3.9,flip);}
  else if(kind==='goblin')drawSpr(SPR.goblin,x,y+6,4.4,flip);
  else if(kind==='boar')drawSpr(SPR.boar,x,y+6,5.6,flip);
  else if(kind==='boss')drawSpr(SPR.crab,x,y+10,13,flip);
  else if(kind==='crab')drawSpr(SPR.crab,x,y+5,4.6,flip);
  else if(kind==='snake')drawSpr(SPR.snake,x,y+5,5.2,flip);
}
function render(t){
  ctx.fillStyle='#14506e';ctx.fillRect(0,0,VW,VH);
  if(!S)return;
  const p=S.player;
  const camX=clamp(p.x-VW/2,0,Math.max(0,WORLD-VW)),camY=clamp(p.y-VH/2,0,Math.max(0,WORLD-VH));
  ctx.save();ctx.translate(-Math.round(camX),-Math.round(camY));ctx.imageSmoothingEnabled=false;
  ctx.drawImage(terrainCanvas,0,0,WORLD,WORLD);
  // ombak buih tepi air (pixel blocks bergerak)
  ctx.fillStyle='rgba(255,255,255,.65)';
  const foamOff=Math.floor(t*2)%2;
  for(let y=Math.floor(camY/48)*48;y<camY+VH+48;y+=48)for(let x=Math.floor(camX/48)*48;x<camX+VW+48;x+=48){
    const tr=terrainAt(x+24,y+24);
    if(tr==='water'&&(terrainAt(x+24,y-24)==='sand'||terrainAt(x+24,y+72)==='sand'||terrainAt(x-24,y+24)==='sand'||terrainAt(x+72,y+24)==='sand')){
      if(((x+y)/48+foamOff)%2===0)ctx.fillRect(x+6,y+20,36,6);
    }
  }
  // kapal karam
  shadow(WRECK.x,WRECK.y+16,110);
  ctx.fillStyle='#6d4c2f';ctx.beginPath();ctx.moveTo(WRECK.x-120,WRECK.y);ctx.lineTo(WRECK.x+110,WRECK.y-16);ctx.lineTo(WRECK.x+70,WRECK.y+34);ctx.lineTo(WRECK.x-80,WRECK.y+38);ctx.fill();
  ctx.fillStyle='#54371d';for(let i=0;i<5;i++)ctx.fillRect(WRECK.x-105+i*44,WRECK.y-4-i*2,8,40);
  ctx.fillStyle='#8a6238';ctx.fillRect(WRECK.x-8,WRECK.y-118,9,112);
  ctx.fillStyle='#e8dcc0';ctx.beginPath();ctx.moveTo(WRECK.x+2,WRECK.y-112);ctx.lineTo(WRECK.x+76,WRECK.y-46);ctx.lineTo(WRECK.x+2,WRECK.y-40);ctx.fill();
  ctx.fillStyle='#c9b896';ctx.beginPath();ctx.moveTo(WRECK.x-4,WRECK.y-100);ctx.lineTo(WRECK.x-58,WRECK.y-52);ctx.lineTo(WRECK.x-4,WRECK.y-44);ctx.fill();
  // lantai dulu
  for(const s of S.structures)if(s.type==='floor')drawStructure(s,t);
  // crops
  for(const c of S.crops){
    ctx.fillStyle='#6d4c2f';ctx.fillRect(c.x-24,c.y-6,48,14);
    const h=10+c.grow*34;
    ctx.fillStyle=c.kind==='berry'?'#43a047':'#7cb342';
    for(let i=-1;i<=1;i++)ctx.fillRect(c.x+i*14-3,c.y-h,6,h);
    if(c.grow>=1){ctx.fillStyle=c.kind==='berry'?'#e5395a':'#f2b234';for(let i=-1;i<=1;i++)ctx.fillRect(c.x+i*14-5,c.y-h-8,10,10);}
  }
  for(const ch of S.chests)if(!ch.opened){shadow(ch.x,ch.y+6,34);drawSpr(SPR.chest,ch.x,ch.y+8,6.4,false);
    ctx.fillStyle='rgba(255,213,79,'+(0.5+Math.sin(t*4)*0.3)+')';ctx.fillRect(ch.x-3,ch.y-58,6,6);}
  // urut y untuk kedalaman
  const drawables=[];
  for(const n of S.nodes)if(n.x>camX-160&&n.x<camX+VW+160&&n.y>camY-220&&n.y<camY+VH+160)drawables.push({y:n.y,f:()=>drawNode(n,t)});
  for(const s of S.structures)if(s.type!=='floor')drawables.push({y:s.y+8,f:()=>drawStructure(s,t)});
  for(const m of S.monkeys)drawables.push({y:m.y,f:()=>{drawCharacter(m.x,m.y,'monkey',m.walk,m.flip);
    if(m.tamed){ctx.fillStyle='#ffd54f';ctx.font='bold 13px sans-serif';ctx.textAlign='center';ctx.fillText({follow:'♥',wood:'🪵',stone:'🪨',guard:'🛡'}[m.mode],m.x,m.y-66);}
    if(m.carry){ctx.font='16px sans-serif';ctx.textAlign='center';ctx.fillText(ICONS[m.carry],m.x+20,m.y-44);}}});
  for(const e of S.enemies)drawables.push({y:e.y,f:()=>{drawCharacter(e.x,e.y,e.type,e.walk,e.flip);
    if(e.hp<e.max){ctx.fillStyle='rgba(0,0,0,.5)';ctx.fillRect(e.x-24,e.y-62,48,6);ctx.fillStyle='#e53935';ctx.fillRect(e.x-23,e.y-61,46*e.hp/e.max,4);}}});
  if(S.boss&&!S.bossDead)drawables.push({y:S.boss.y,f:()=>drawCharacter(S.boss.x,S.boss.y,'boss',S.boss.walk,S.boss.flip)});
  drawables.push({y:p.y+2,f:()=>{
    if(p.raft){const r=S.structures.find(s=>s.type==='raft');drawSpr(SPR.raft,p.x,p.y+22,7.4,false);}
    drawCharacter(p.x,p.y,'player',p.walk,p.flip,p.dir,p.swing);
  }});
  drawables.sort((a,b)=>a.y-b.y).forEach(d=>d.f());
  // burung ambient
  for(let i=0;i<4;i++){const bx=((t*36+i*900)%(WORLD+400))-200,by=420+i*560+Math.sin(t*2+i)*26;
    if(bx>camX-80&&bx<camX+VW+80&&by>camY-80&&by<camY+VH+80)drawSpr(SPR.bird,bx,by,3.4,false);}
  // partikel pixel
  for(const pt of particles){ctx.globalAlpha=clamp(1-pt.t/pt.life,0,1);ctx.fillStyle=pt.color;ctx.fillRect(pt.x,pt.y,pt.size,pt.size);}
  ctx.globalAlpha=1;
  ctx.font='900 16px sans-serif';ctx.textAlign='center';
  for(const f of floaters){ctx.globalAlpha=clamp(1.4-f.t,0,1);ctx.fillStyle='#000';ctx.fillText(f.text,f.x+1,f.y+1);ctx.fillStyle=f.color;ctx.fillText(f.text,f.x,f.y);}
  ctx.globalAlpha=1;
  ctx.restore();
  // pencahayaan siang/senja/malam
  const h=S.time*24;let dark=0,tint=null;
  if(h<5||h>19.5)dark=0.52;else if(h<7)dark=0.52-(h-5)/2*0.52;else if(h>17.5){dark=(h-17.5)/2*0.52;tint='rgba(255,120,40,'+(0.16*(1-Math.abs(h-18.4)))+')';}
  if(tint){ctx.fillStyle=tint;ctx.fillRect(0,0,VW,VH);}
  if(dark>0.02){
    ctx.fillStyle=`rgba(8,12,48,${dark})`;ctx.fillRect(0,0,VW,VH);
    // cahaya api/obor/pemain: lubang terang
    ctx.save();ctx.globalCompositeOperation='destination-out';
    const glow=(wx,wy,r,a)=>{const gx=wx-camX,gy=wy-camY;if(gx<-r||gy<-r||gx>VW+r||gy>VH+r)return;const gr=ctx.createRadialGradient(gx,gy,8,gx,gy,r);gr.addColorStop(0,`rgba(0,0,0,${a})`);gr.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=gr;ctx.beginPath();ctx.arc(gx,gy,r,0,7);ctx.fill();};
    // destination-out on main canvas would erase scene; instead overlay warm light
    ctx.restore();
    ctx.save();ctx.globalCompositeOperation='lighter';
    const warm=(wx,wy,r)=>{const gx=wx-camX,gy=wy-camY;if(gx<-r||gy<-r||gx>VW+r||gy>VH+r)return;const gr=ctx.createRadialGradient(gx,gy,6,gx,gy,r);gr.addColorStop(0,'rgba(255,160,60,.34)');gr.addColorStop(1,'rgba(255,160,60,0)');ctx.fillStyle=gr;ctx.beginPath();ctx.arc(gx,gy,r,0,7);ctx.fill();};
    for(const s of S.structures)if(s.type==='campfire')warm(s.x,s.y-20,190+Math.sin(t*9)*14);
    for(const s of S.structures)if(s.type==='torch')warm(s.x,s.y-36,120);
    warm(p.x,p.y-30,105);
    ctx.restore();
    // kunang-kunang
    ctx.fillStyle='rgba(255,245,157,.9)';
    for(let i=0;i<26;i++){const fx=(Math.sin(i*37.7+t*0.7)*0.5+0.5)*VW,fy=(Math.cos(i*53.3+t*0.5)*0.5+0.5)*VH;if(Math.sin(t*3+i*2.4)>0.2)ctx.fillRect(fx,fy,3,3);}
  }
  if(S.rain>0){
    ctx.fillStyle='rgba(30,50,80,.18)';ctx.fillRect(0,0,VW,VH);
    ctx.strokeStyle='rgba(174,214,241,.75)';ctx.lineWidth=2;ctx.beginPath();
    for(let i=0;i<90;i++){const rx=(i*83+t*620)%VW,ry=(i*57+t*900)%VH;ctx.moveTo(rx,ry);ctx.lineTo(rx-5,ry+15);}
    ctx.stroke();
  }
  drawMinimap();
}
let minimapTick=0;
function drawMinimap(){
  if(!S||(++minimapTick%6))return;
  const c=$('minimap'),g=c.getContext('2d');g.imageSmoothingEnabled=false;
  g.drawImage(terrainCanvas,0,0,104,104);
  const dot=(x,y,col,r)=>{g.fillStyle=col;g.beginPath();g.arc(x/WORLD*104,y/WORLD*104,r,0,7);g.fill();};
  dot(TEMPLE.x,TEMPLE.y,'#ffd54f',3.4);dot(WRECK.x,WRECK.y,'#eceff1',3);
  S.structures.filter(s=>s.type==='campfire'||s.type==='tent').forEach(s=>dot(s.x,s.y,'#ff7043',3));
  S.monkeys.filter(m=>m.tamed).forEach(m=>dot(m.x,m.y,'#a97448',2.4));
  dot(S.player.x,S.player.y,'#ffffff',3.6);
}

/* ---------- INPUT & START ---------- */
const joyBase=$('joyBase'),joyKnob=$('joyKnob');let joyId=null;
function joyMove(e){const r=joyBase.getBoundingClientRect();const cx=r.left+r.width/2,cy=r.top+r.height/2;
  let dx=(e.clientX-cx)/(r.width/2),dy=(e.clientY-cy)/(r.height/2);const l=Math.hypot(dx,dy);
  if(l>1){dx/=l;dy/=l;}joy.x=dx;joy.y=dy;
  joyKnob.style.transform=`translate(calc(-50% + ${dx*36}px),calc(-50% + ${dy*36}px))`;}
joyBase.addEventListener('pointerdown',e=>{joyId=e.pointerId;joyBase.setPointerCapture(e.pointerId);joyMove(e);audioInit();});
joyBase.addEventListener('pointermove',e=>{if(e.pointerId===joyId)joyMove(e);});
const joyEnd=e=>{if(e.pointerId===joyId){joyId=null;joy.x=0;joy.y=0;joyKnob.style.transform='translate(-50%,-50%)';}};
joyBase.addEventListener('pointerup',joyEnd);joyBase.addEventListener('pointercancel',joyEnd);
$('actBtn').addEventListener('pointerdown',e=>{e.preventDefault();doAction();});
$('runBtn').addEventListener('pointerdown',e=>{e.preventDefault();running=true;$('runBtn').classList.add('on');});
['pointerup','pointerleave','pointercancel'].forEach(ev=>$('runBtn').addEventListener(ev,()=>{running=false;$('runBtn').classList.remove('on');}));
$('craftBtn').onclick=()=>{audioInit();showCraft();};
$('bagBtn').onclick=showBag;
$('monkeyBtn').onclick=showMonkeys;
$('mapBtn').onclick=showMap;
$('pauseBtn').onclick=showPause;
$('eatBtn').onclick=()=>{const order=['cookedMeat','cookedFish','soup','corn','berry','coconut'];const k=order.find(x=>S.inv[x]>0);
  if(k)eatItem(k),toast('Makan '+ITEMS[k]);else toast('Tidak ada makanan');};
$('muteBtn').onclick=()=>{S.muted=!S.muted;if(masterGain)masterGain.gain.value=S.muted?0:0.5;$('muteBtn').textContent=S.muted?'Bisu':'Suara';saveGame();};
function startGame(fresh){
  if(fresh||!loadGame()){S=newState();genWorld();}
  else S=loadGame();
  particles=[];floaters=[];playing=true;paused=false;
  $('title').classList.add('hidden');$('dead').classList.add('hidden');$('hud').classList.remove('hidden');
  $('muteBtn').textContent=S.muted?'Bisu':'Suara';
  audioInit();if(masterGain)masterGain.gain.value=S.muted?0:0.5;
  updateHUD();toast(fresh?'Kamu terdampar! Ikuti quest di atas':'Selamat datang kembali');
  saveGame();
}
$('newBtn').onclick=()=>{localStorage.removeItem(SAVE_KEY);startGame(true);};
$('continueBtn').onclick=()=>startGame(false);
$('respawnBtn').onclick=()=>{playing=true;$('dead').classList.add('hidden');$('hud').classList.remove('hidden');updateHUD();};
if(loadGame())$('continueBtn').classList.remove('hidden');
let lastT=performance.now();
function loop(now){
  const dt=Math.min(0.05,(now-lastT)/1000);lastT=now;
  if(playing)update(dt);
  render(now/1000);
  requestAnimationFrame(loop);
}
S=newState();genWorld(); // latar di belakang judul
requestAnimationFrame(loop);
/* API untuk tes headless */
window.__game={get S(){return S;},startGame,craftById,doAction,eatItem,setMonkeyMode,saveGame,loadGame,terrainAt,contextTarget,
  debug:{
    give:(k,n)=>{S.inv[k]+=n;updateHUD();},
    teleport:(x,y)=>{S.player.x=x;S.player.y=y;},
    setTime:(t,day)=>{S.time=t;if(day)S.day=day;updateHUD();},
    tame:()=>{let m=S.monkeys.find(m=>!m.tamed);if(!m){m=mkMonkey(S.player.x+60,S.player.y,true);S.monkeys.push(m);}m.tamed=true;S.stats.tamed++;return m;},
    hurtBoss:n=>{if(S.boss){S.boss.hp-=n;if(S.boss.hp<=0)killEnemy(S.boss,true);}updateHUD();},
    plant:(kind)=>{plantCrop(kind||'berry');S.crops[S.crops.length-1].grow=1;},
    structures:()=>S.structures.map(s=>s.type),
  }};

/* ================= v2.1 REWORK: isometric + mekanik referensi ================= */
const RAFT_LOOT={x:1860,y:3040},MERCHANT={x:1380,y:3120},TIKI={x:1750,y:2620};
RECIPES.push(
 {id:'multitool',icon:'🔨',name:'Multitool',desc:'Alat bangun blueprint',cost:{wood:2,rope:1},can:()=>!S.tools.multitool,apply:()=>{S.tools.multitool=true;unlockRecipes(['table','wall','door','floor','chestBox','torch','raft','furnace']);}},
 {id:'club',icon:'🏏',name:'Pentungan',desc:'Pukulan +10',cost:{wood:5},can:()=>!S.tools.club,apply:()=>{S.tools.club=true;unlockRecipes(['bow']);}},
 {id:'bow',icon:'🏹',name:'Busur Panah',desc:'Serang jarak jauh (tombol PANAH)',cost:{wood:4,rope:2},can:()=>!S.tools.bow,apply:()=>S.tools.bow=true},
 {id:'arrows',icon:'➶',name:'Anak Panah ×5',desc:'Amunisi busur',cost:{wood:1,pebble:1},apply:()=>{S.inv.arrow+=5;}},
 {id:'strawBed',icon:'🛏️',name:'Tempat Tidur Jerami',desc:'Tidur skip malam + save',build:true,cost:{palmLeaf:6,fiber:4},apply:()=>addStructure('strawBed')},
 {id:'furnace',icon:'🧱',name:'Tungku Batu',desc:'Masak lebih cepat, cahaya',build:true,needTable:true,cost:{stone:10,wood:4},apply:()=>addStructure('furnace')},
 {id:'sail',icon:'⛵',name:'Layar Rakit',desc:'Berlayar ke pulau kedua',cost:{palmLeaf:10,rope:4,wood:6},can:()=>S.tools.raft&&!S.tools.sail,apply:()=>S.tools.sail=true},
);
function addBlueprint(r){
  const p=S.player;const off={down:[0,80],up:[0,-80],left:[-80,0],right:[80,0]}[p.dir]||[0,80];
  let x=clamp(p.x+off[0],90,WORLD-90),y=clamp(p.y+off[1],90,WORLD-90);
  if(r.id==='raft'){let best=null,bd=1e9;for(let a=0;a<16;a++){const tx=p.x+Math.cos(a/16*6.283)*160,ty=p.y+Math.sin(a/16*6.283)*160;const t=terrainAt(tx,ty);if(t==='water'||t==='sand'){const d=dist(tx,ty,p.x,p.y);if(d<bd){bd=d;best=[tx,ty];}}}if(best){x=best[0];y=best[1];}}
  S.structures.push({type:'blueprint',buildId:r.id,need:{...r.cost},delivered:false,hits:0,x,y});
}
let __bpPos=null;
function addStructure(type){
  const p=S.player;const off={down:[0,64],up:[0,-64],left:[-64,0],right:[64,0]}[p.dir]||[0,64];
  let x=__bpPos?__bpPos.x:clamp(p.x+off[0],80,WORLD-80),y=__bpPos?__bpPos.y:clamp(p.y+off[1],80,WORLD-80);
  if(type==='raft'&&!__bpPos){let best=null,bd=1e9;for(let a=0;a<16;a++){const tx=p.x+Math.cos(a/16*6.283)*150,ty=p.y+Math.sin(a/16*6.283)*150;const t=terrainAt(tx,ty);if(t==='water'||t==='sand'){const d=dist(tx,ty,p.x,p.y);if(d<bd){bd=d;best=[tx,ty];}}}if(best){x=best[0];y=best[1];}}
  S.structures.push({type,x,y,store:type==='chestBox'?{}:null});
}
function drawStructure(s,t){
  const{x,y}=s;ctx.imageSmoothingEnabled=false;
  if(s.type==='blueprint'){
    ctx.save();ctx.globalAlpha=0.55;ctx.strokeStyle='#b3e5fc';ctx.lineWidth=3;ctx.setLineDash([8,6]);
    ctx.strokeRect(x-46,y-70,92,78);ctx.restore();
    ctx.fillStyle='rgba(79,195,247,.18)';ctx.fillRect(x-46,y-70,92,78);
    const r=RECIPES.find(rr=>rr.id===s.buildId);
    ctx.font='900 15px sans-serif';ctx.textAlign='center';ctx.fillStyle='#e1f5fe';
    ctx.fillText((r?r.icon+' '+r.name:'Blueprint'),x,y-80);
    ctx.font='800 13px sans-serif';ctx.fillStyle=s.delivered?'#a5d6a7':'#ffe082';
    ctx.fillText(s.delivered?('Pukul untuk membangun '+s.hits+'/3'):('Bahan: '+costText(s.need)),x,y+26);
    return;
  }
  if(s.type==='strawBed'){shadow(x,y+6,48);ctx.fillStyle='#d9b45c';ctx.fillRect(x-48,y-16,96,30);ctx.fillStyle='#b8933d';for(let i=0;i<6;i++)ctx.fillRect(x-48+i*16,y-16,4,30);ctx.fillStyle='#f5ead2';ctx.fillRect(x-44,y-24,30,16);return;}
  if(s.type==='furnace'){shadow(x,y+6,42);ctx.fillStyle='#7d8288';ctx.fillRect(x-38,y-62,76,68);ctx.fillStyle='#5d6167';ctx.fillRect(x-30,y-74,60,14);ctx.fillStyle='#2b1d12';ctx.fillRect(x-17,y-40,34,34);const fl=1+Math.sin(t*10+x)*0.15;ctx.fillStyle='#ff9800';ctx.beginPath();ctx.moveTo(x-11,y-8);ctx.lineTo(x,y-34*fl);ctx.lineTo(x+11,y-8);ctx.fill();return;}
  if(s.type==='ruinWall'){shadow(x,y+6,40);ctx.fillStyle='#a69572';ctx.fillRect(x-42,y-56,84,62);ctx.fillStyle='#8f8065';for(let i=0;i<3;i++)ctx.fillRect(x-42,y-56+i*21,84,4);for(let i=0;i<4;i++)ctx.fillRect(x-42+i*21,y-56+(i%2)*21,4,21);ctx.fillStyle='#66bb4a';ctx.fillRect(x-42,y-62,30,8);ctx.fillRect(x+8,y-60,24,7);return;}
  // struktur lama: gambar ulang ringkas pixel
  shadow(x,y+6,s.type==='tent'?52:34);
  if(s.type==='campfire'){
    ctx.fillStyle='#6d4c2f';for(let i=0;i<5;i++){ctx.save();ctx.translate(x,y);ctx.rotate(i*1.26);ctx.fillRect(-26,-5,52,10);ctx.restore();}
    ctx.fillStyle='#8d9299';for(let i=0;i<8;i++){const a=i/8*6.283;ctx.fillRect(x+Math.cos(a)*30-6,y+Math.sin(a)*16-5,12,10);}
    const fl=1+Math.sin(t*11+x)*0.16;
    ctx.fillStyle='#e65100';ctx.beginPath();ctx.moveTo(x-17,y+2);ctx.lineTo(x,y-44*fl);ctx.lineTo(x+17,y+2);ctx.fill();
    ctx.fillStyle='#ff9800';ctx.beginPath();ctx.moveTo(x-11,y+2);ctx.lineTo(x,y-32*fl);ctx.lineTo(x+11,y+2);ctx.fill();
    ctx.fillStyle='#ffd54f';ctx.beginPath();ctx.moveTo(x-6,y+2);ctx.lineTo(x,y-19*fl);ctx.lineTo(x+6,y+2);ctx.fill();
    if(Math.random()<0.25)particles.push({x:x+(Math.random()-0.5)*18,y:y-38,vx:6,vy:-46,life:1.1,t:0,color:'rgba(200,200,200,.8)',size:5,grav:-12,drift:true});
  }else if(s.type==='tent'){
    ctx.fillStyle='#c96f2e';ctx.beginPath();ctx.moveTo(x-58,y+8);ctx.lineTo(x,y-74);ctx.lineTo(x+58,y+8);ctx.fill();
    ctx.fillStyle='#a8561f';ctx.beginPath();ctx.moveTo(x,y-74);ctx.lineTo(x+58,y+8);ctx.lineTo(x+16,y+8);ctx.fill();
    ctx.fillStyle='#3a2413';ctx.beginPath();ctx.moveTo(x-17,y+8);ctx.lineTo(x,y-38);ctx.lineTo(x+17,y+8);ctx.fill();
    ctx.fillStyle='#f2b234';ctx.fillRect(x-2,y-88,4,16);ctx.beginPath();ctx.moveTo(x+2,y-88);ctx.lineTo(x+20,y-81);ctx.lineTo(x+2,y-74);ctx.fill();
  }else if(s.type==='wall'){
    ctx.fillStyle='#8a5a33';for(let i=-2;i<=2;i++)ctx.fillRect(x+i*17-8,y-58,16,64);
    ctx.fillStyle='#6d4222';ctx.fillRect(x-46,y-46,92,9);ctx.fillRect(x-46,y-20,92,9);
    ctx.fillStyle='#a97448';for(let i=-2;i<=2;i++)ctx.fillRect(x+i*17-8,y-64,16,8);
  }else if(s.type==='door'){
    ctx.fillStyle='#6d4222';ctx.fillRect(x-42,y-62,10,68);ctx.fillRect(x+32,y-62,10,68);ctx.fillRect(x-42,y-68,84,10);
    ctx.fillStyle='#96683a';ctx.fillRect(x-30,y-56,60,62);ctx.fillStyle='#7a5228';for(let i=0;i<3;i++)ctx.fillRect(x-30+i*20,y-56,4,62);
    ctx.fillStyle='#f2b234';ctx.fillRect(x+18,y-28,7,7);
  }else if(s.type==='floor'){ctx.fillStyle='#a97c50';ctx.fillRect(x-48,y-30,96,62);ctx.fillStyle='#8a6238';for(let i=0;i<4;i++)ctx.fillRect(x-48,y-30+i*16,96,3);}
  else if(s.type==='table'){ctx.fillStyle='#8a5a33';ctx.fillRect(x-42,y-38,84,14);ctx.fillRect(x-36,y-24,10,30);ctx.fillRect(x+26,y-24,10,30);ctx.fillStyle='#b0bec5';ctx.fillRect(x-24,y-48,26,10);ctx.fillStyle='#e53935';ctx.fillRect(x+12,y-46,16,8);}
  else if(s.type==='chestBox')drawSpr(SPR.chest,x,y+8,6.4,false);
  else if(s.type==='torch'){drawSpr(SPR.torch,x,y+6,6,false);const fl=1+Math.sin(t*13+x)*0.2;ctx.fillStyle='rgba(255,170,40,.85)';ctx.beginPath();ctx.arc(x,y-42,10*fl,0,7);ctx.fill();}
  else if(s.type==='raft'){drawSpr(SPR.raft,x,y+16,7,false);ctx.fillStyle='#6d4c2f';ctx.fillRect(x-3,y-64,6,58);ctx.fillStyle=S.tools.sail?'#f5ead2':'rgba(245,234,210,.45)';ctx.beginPath();ctx.moveTo(x+3,y-62);ctx.lineTo(x+42,y-16);ctx.lineTo(x+3,y-16);ctx.fill();}
}
/* --- konteks & aksi diperluas --- */
function contextTarget(){
  const p=S.player;
  const boss=S.boss&&!S.bossDead&&dist(S.boss.x,S.boss.y,p.x,p.y)<130?S.boss:null;
  if(boss)return{kind:'boss',e:boss,label:'Serang Kepiting Raja!'};
  const enemy=nearest(S.enemies,110);
  if(enemy)return{kind:'enemy',e:enemy,label:'Serang '+({boar:'babi hutan',crab:'kepiting',snake:'ular',goblin:'goblin pulau'}[enemy.type])};
  if(!S.raftLoot&&dist(p.x,p.y,RAFT_LOOT.x,RAFT_LOOT.y)<120)return{kind:'raftLoot',e:null,label:'Ambil bekal rakit karam'};
  if(S.cage&&!S.cage.opened&&dist(p.x,p.y,S.cage.x,S.cage.y)<105)return{kind:'cage',e:null,label:'Bebaskan monyet dari kandang'};
  if(dist(p.x,p.y,TIKI.x,TIKI.y)<110)return{kind:'tiki',e:null,label:'Patung tiki: quest'};
  if(dist(p.x,p.y,MERCHANT.x,MERCHANT.y)<125)return{kind:'merchant',e:null,label:'Pedagang misterius: jual-beli'};
  const bp=nearest(S.structures,105,s=>s.type==='blueprint');
  if(bp)return{kind:'blueprint',e:bp,label:bp.delivered?'Pukul blueprint (multitool)':'Antar bahan blueprint'};
  const bed=nearest(S.structures,95,s=>s.type==='strawBed'||s.type==='tent');
  if(bed&&(S.time>0.7||S.time<0.26))return{kind:'sleep',e:bed,label:'Tidur sampai pagi'};
  const wild=nearest(S.monkeys,105,m=>!m.tamed);
  if(wild)return{kind:'monkey',e:wild,label:S.inv.banana>0?'Beri pisang ke monyet':'Beri 2 beri ke monyet'};
  const chest=S.chests.find(c=>!c.opened&&dist(c.x,c.y,p.x,p.y)<95);
  if(chest)return{kind:'chest',e:chest,label:'Buka peti harta'};
  const crop=S.crops.find(c=>c.grow>=1&&dist(c.x,c.y,p.x,p.y)<90);
  if(crop)return{kind:'crop',e:crop,label:'Panen '+(crop.kind==='berry'?'beri':'jagung')};
  const box=nearest(S.structures,95,s=>s.type==='chestBox');
  if(box)return{kind:'box',e:box,label:'Peti penyimpanan'};
  const raft=nearest(S.structures,115,s=>s.type==='raft');
  if(raft&&!p.raft)return{kind:'raft',e:raft,label:S.tools.sail?'Naik rakit / berlayar':'Naik rakit'};
  if(p.raft)return{kind:'unraft',e:null,label:S.tools.sail?'Berlayar ke pulau lain / turun':'Turun dari rakit'};
  const node=nearest(S.nodes,105,n=>n.hp>0&&n.type!=='pillar');
  if(node)return{kind:'node',e:node,label:({palm:'Tebang palem kelapa',tree:'Tebang pohon',bamboo:'Potong bambu',rock:'Pukul batu (kerikil)',ore:'Tambang bijih besi',bush:'Petik beri',tuft:'Potong rumput panjang',reed:'Ambil serat rawa'}[node.type])};
  const tHere=terrainAt(p.x,p.y);
  const nearWater=['water','sand'].includes(tHere)||dist(p.x,p.y,LAKE.x,LAKE.y)<LAKE.rx+90;
  if(nearWater)return{kind:'water',e:null,label:p.thirst<65?'Minum air':'Mancing'};
  return null;
}
function mimicLearn(task){
  for(const m of S.monkeys){if(m.tamed&&m.mode==='train'&&dist(m.x,m.y,S.player.x,S.player.y)<300){
    m.mode=task;sfx('monkey');spawnParticles(m.x,m.y-44,'#fff59d',10,60,80);
    toast('Monyet meniru! Mode: '+MODES.find(x=>x[0]===task)[1]);}}
}
function doAction(){
  if(!playing||panelOpen)return;audioInit();
  const p=S.player;p.swing=0.28;
  const ctxT=contextTarget();if(!ctxT){sfx('hit');return;}
  const e=ctxT.e;
  if(ctxT.kind==='raftLoot'){
    S.raftLoot=true;give('pebble',3,RAFT_LOOT.x,RAFT_LOOT.y);give('palmLeaf',2,RAFT_LOOT.x,RAFT_LOOT.y);
    give('rope',1,RAFT_LOOT.x,RAFT_LOOT.y);give('berry',3,RAFT_LOOT.x,RAFT_LOOT.y);give('banana',1,RAFT_LOOT.x,RAFT_LOOT.y);
    toast('Bekal rakit: kerikil, daun palem, tali, beri, pisang');sfx('quest');
  }else if(ctxT.kind==='cage'){
    S.cage.opened=true;const m=mkMonkey(S.cage.x+50,S.cage.y+30,false);m.rescued=true;S.monkeys.push(m);
    toast('Monyet bebas! Beri pisang/beri untuk menjinakkan');sfx('monkey');spawnParticles(S.cage.x,S.cage.y-40,'#a5d6a7',14);
  }else if(ctxT.kind==='tiki'){showTiki();}
  else if(ctxT.kind==='merchant'){showMerchant();}
  else if(ctxT.kind==='sleep'){
    S.day++;S.time=0.32;p.hp=100;p.hunger=Math.max(20,p.hunger-18);p.thirst=Math.max(20,p.thirst-22);
    toast('Pagi hari ke-'+S.day+'. Badan segar!');sfx('quest');saveGame();checkQuest();
  }else if(ctxT.kind==='blueprint'){
    if(!e.delivered){
      if(!canAfford(e.need)){toast('Bahan kurang: '+costText(e.need));}
      else{Object.entries(e.need).forEach(([k,v])=>S.inv[k]-=v);e.delivered=true;toast('Bahan terantar! Pukul 3x untuk membangun');sfx('pick');}
    }else{
      if(!S.tools.multitool&&e.buildId!=='campfire'&&e.buildId!=='strawBed'){toast('Butuh Multitool untuk membangun');}
      else{e.hits++;sfx('hit');spawnParticles(e.x,e.y-40,'#d7ccc8',8);
        if(e.hits>=3){const r=RECIPES.find(rr=>rr.id===e.buildId);S.structures.splice(S.structures.indexOf(e),1);
          __bpPos={x:e.x,y:e.y};if(r)r.apply();__bpPos=null;
          if(e.buildId==='raft')unlockRecipes(['sail']);
          if(e.buildId==='table')unlockRecipes(['wall','door','floor','chestBox','furnace']);
          toast('Terbangun: '+(r?r.name:e.buildId));sfx('quest');checkQuest();}}
    }
  }else if(ctxT.kind==='boss'||ctxT.kind==='enemy'){
    const dmg=6+[0,8,16,28][S.tools.spear]+(S.tools.club?10:0)+Math.random()*5;
    e.hp-=dmg;e.aggro=true;sfx('hit');spawnParticles(e.x,e.y-30,'#ff5252',7);
    floater(e.x,e.y-70,'-'+Math.round(dmg),'#ff8a80');mimicLearn('guard');
    if(e.hp<=0)killEnemy(e,ctxT.kind==='boss');
  }else if(ctxT.kind==='monkey'){
    if(S.inv.banana>0){S.inv.banana--;}
    else if(S.inv.berry>=2){S.inv.berry-=2;}
    else{toast('Butuh pisang atau 2 beri');return;}
    e.tamed=true;e.mode='train';S.stats.tamed++;
    spawnParticles(e.x,e.y-40,'#ff80ab',12,70,90);sfx('monkey');
    toast('Monyet jinak! Mode LATIH: lakukan aksi di dekatnya, dia meniru');checkQuest();
  }else if(ctxT.kind==='chest'){
    e.opened=true;sfx('quest');Object.entries(e.loot).forEach(([k,v])=>give(k,v,e.x,e.y));toast('Peti harta terbuka!');
    if(e.trap){p.hp-=12;spawnParticles(p.x,p.y-30,'#b0bec5',14);toast('Jebakan jarum! -12 nyawa');sfx('hurt');}
  }else if(ctxT.kind==='crop'){
    S.crops.splice(S.crops.indexOf(e),1);S.stats.harvest++;
    if(e.kind==='berry'){give('berry',3,e.x,e.y);give('seed',1,e.x,e.y);}else{give('corn',2,e.x,e.y);give('seed',1,e.x,e.y);}
    sfx('pick');checkQuest();
  }else if(ctxT.kind==='box'){
    let moved=0;['wood','stone','iron','fiber','palmLeaf'].forEach(k=>{const n=Math.floor(S.inv[k]/2);if(n>0){S.inv[k]-=n;e.store[k]=(e.store[k]||0)+n;moved+=n;}});
    if(moved===0){Object.entries(e.store).forEach(([k,v])=>{S.inv[k]+=v;});e.store={};toast('Isi peti diambil');}
    else toast('Disimpan ke peti: '+moved+' barang');sfx('pick');
  }else if(ctxT.kind==='raft'){p.raft=true;p.x=e.x;p.y=e.y;sfx('splash');toast(S.tools.sail?'Di rakit: AKSI lagi untuk berlayar ke pulau lain':'Naik rakit! Buat layar untuk berlayar jauh');}
  else if(ctxT.kind==='unraft'){
    if(S.tools.sail){travelIsland();}
    else{let best=null,bd=1e9;for(let a=0;a<24;a++)for(let r=60;r<320;r+=40){const tx=p.x+Math.cos(a/24*6.283)*r,ty=p.y+Math.sin(a/24*6.283)*r;if(!SOLID_TERRAIN(terrainAt(tx,ty))){const d=dist(tx,ty,p.x,p.y);if(d<bd){bd=d;best=[tx,ty];}}}
      if(best){const raft=S.structures.find(s=>s.type==='raft');if(raft){raft.x=p.x;raft.y=p.y;}p.x=best[0];p.y=best[1];p.raft=false;sfx('splash');}
      else toast('Tidak ada daratan dekat');}
  }else if(ctxT.kind==='node'){
    hitNode(e,S.tools.axe,S.tools.pick,true);
    mimicLearn((e.type==='rock'||e.type==='ore')?'stone':'wood');
  }else if(ctxT.kind==='water'){
    if(p.thirst<65){p.thirst=clamp(p.thirst+45,0,100);sfx('splash');spawnParticles(p.x,p.y-20,'#81d4fa',8);toast('Minum... haus pulih');}
    else{if(fishTimer>0){toast('Menunggu ikan...');return;}
      fishTimer=1.6;sfx('splash');spawnParticles(p.x+(p.flip?-50:50),p.y-10,'#b3e5fc',10);
      setTimeout(()=>{if(!playing)return;if(Math.random()<0.78){give('fish',1);S.stats.fish++;sfx('pick');toast('Dapat ikan!');checkQuest();}else toast('Ikan lepas...');updateHUD();},1500);}
  }
  updateHUD();checkQuest();
}
function showTiki(){
  let html='';
  if(S.tikiQuest===0)html='<p class="legend">Patung tiki berbisik: "Kalahkan 3 goblin pulau, bawa kabar baik, ambil hadiah peti."</p><div class="craft-row"><div class="ct"><b>Terima quest tiki</b></div><button id="tikiAccept">Terima</button></div>';
  else if(S.tikiQuest===1)html=`<p class="legend">Quest tiki berjalan: goblin dikalahkan ${S.tikiKills}/3.</p>`;
  else if(S.tikiQuest===2)html='<p class="legend">Patung tiki senang! Hadiah peti untukmu.</p><div class="craft-row"><div class="ct"><b>Ambil hadiah</b><span>30 koin, 3 pisang, 2 daging masak</span></div><button id="tikiClaim">Ambil</button></div>';
  else html='<p class="legend">Patung tiki diam. Pulau berterima kasih.</p>';
  openPanel('Patung Tiki',html);
  const a=$('tikiAccept');if(a)a.onclick=()=>{S.tikiQuest=1;S.tikiKills=0;toast('Quest tiki: kalahkan 3 goblin');closePanel();};
  const c=$('tikiClaim');if(c)c.onclick=()=>{S.tikiQuest=3;give('gold',30);give('banana',3);give('cookedMeat',2);sfx('quest');closePanel();updateHUD();};
}
function showMerchant(){
  const rows=[
    ['banana','Beli Pisang','5 koin',5],['arrow','Beli Anak Panah ×5','6 koin',6],['seed','Beli Bibit ×3','4 koin',4],['cookedMeat','Beli Daging Masak','8 koin',8],
  ].map(([k,n,d,price])=>`<div class="craft-row"><div class="ci">${ICONS[k]}</div><div class="ct"><b>${n}</b><span>${d} · koinmu ${S.inv.gold}</span></div><button data-buy="${k}:${price}" ${S.inv.gold>=price?'':'disabled'}>Beli</button></div>`).join('');
  const sell=[['wood','Jual 5 Kayu','+4 koin'],['stone','Jual 5 Batu','+5 koin'],['iron','Jual 1 Besi','+6 koin'],['gold','—','']]
    .filter(([k])=>k!=='gold').map(([k,n,d])=>`<div class="craft-row"><div class="ci">${ICONS[k]}</div><div class="ct"><b>${n}</b><span>${d} · punya ${S.inv[k]}</span></div><button data-sell="${k}">Jual</button></div>`).join('');
  openPanel('Pedagang Misterius','<p class="legend">"Psst... barang bagus dari seberang laut."</p>'+rows+sell);
  document.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{const[k,price]=b.dataset.buy.split(':');if(S.inv.gold<+price)return;S.inv.gold-=+price;S.inv[k]+=(k==='arrow'?5:k==='seed'?3:1);sfx('pick');showMerchant();updateHUD();});
  document.querySelectorAll('[data-sell]').forEach(b=>b.onclick=()=>{const k=b.dataset.sell;const need=k==='iron'?1:5;if(S.inv[k]<need){toast('Barang kurang');return;}S.inv[k]-=need;S.inv.gold+=k==='wood'?4:k==='stone'?5:6;sfx('pick');showMerchant();updateHUD();});
}
function travelIsland(){
  const cache={nodes:S.nodes,structures:S.structures,enemies:S.enemies,chests:S.chests,boss:S.boss,bossDead:S.bossDead,cage:S.cage,raftLoot:S.raftLoot};
  const prev=S.islandCache;S.islandCache=cache;
  S.island=S.island===1?2:1;
  if(prev){S.nodes=prev.nodes;S.structures=prev.structures;S.enemies=prev.enemies;S.chests=prev.chests;S.boss=prev.boss;S.bossDead=prev.bossDead;S.cage=prev.cage;S.raftLoot=prev.raftLoot;}
  else{genWorld();for(let i=0;i<7;i++)spawnEnemy('goblin',true);S.raftLoot=true;}
  S.player.x=SPAWN.x;S.player.y=SPAWN.y;S.player.raft=false;
  if(!S.structures.some(s=>s.type==='raft'))S.structures.push({type:'raft',x:RAFT_LOOT.x,y:RAFT_LOOT.y,store:null});
  toast(S.island===2?'Pulau kedua! Lebih liar, goblin lebih banyak':'Kembali ke pulau pertama');
  sfx('quest');saveGame();updateHUD();
}
/* dodge + panah */
function doDodge(){
  if(!playing||panelOpen||S.dodgeT>0)return;const p=S.player;
  if(p.stam<18){toast('Stamina kurang');return;}
  p.stam-=18;S.dodgeT=0.38;
  const dir={down:[0,1],up:[0,-1],left:[-1,0],right:[1,0]}[p.dir]||[0,1];
  const nx=clamp(p.x+dir[0]*185,60,WORLD-60),ny=clamp(p.y+dir[1]*185,60,WORLD-60);
  if(p.raft||!SOLID_TERRAIN(terrainAt(nx,ny))){p.x=nx;p.y=ny;}
  spawnParticles(p.x,p.y-14,'#d7ccc8',10,80,50);sfx('splash');
}
function shootArrow(){
  if(!playing||panelOpen)return;const p=S.player;
  if(!S.tools.bow){toast('Belum punya busur');return;}
  if(S.inv.arrow<=0){toast('Anak panah habis');return;}
  S.inv.arrow--;
  let target=null,bd=560;for(const e of S.enemies){const d=dist(e.x,e.y,p.x,p.y);if(d<bd){bd=d;target=e;}}
  if(S.boss&&!S.bossDead&&dist(S.boss.x,S.boss.y,p.x,p.y)<bd)target=S.boss;
  const dir={down:[0,1],up:[0,-1],left:[-1,0],right:[1,0]}[p.dir]||[0,1];
  const vx=target?(target.x-p.x)/Math.max(1,dist(target.x,target.y,p.x,p.y))*620:dir[0]*620;
  const vy=target?(target.y-p.y)/Math.max(1,dist(target.x,target.y,p.x,p.y))*620:dir[1]*620;
  S.arrows.push({x:p.x,y:p.y-34,vx,vy,t:0});sfx('hit');updateHUD();
}
function updateArrows(dt){
  if(!S.arrows)S.arrows=[];
  for(const a of S.arrows){a.t+=dt;a.x+=a.vx*dt;a.y+=a.vy*dt;
    for(const e of[...S.enemies]){if(dist(a.x,a.y,e.x,e.y-26)<40){e.hp-=22;e.aggro=true;a.t=9;spawnParticles(e.x,e.y-34,'#ff5252',7);if(e.hp<=0)killEnemy(e,false);break;}}
    if(a.t<9&&S.boss&&!S.bossDead&&dist(a.x,a.y,S.boss.x,S.boss.y-40)<78){S.boss.hp-=22;S.boss.aggro=true;a.t=9;if(S.boss.hp<=0)killEnemy(S.boss,true);}
  }
  S.arrows=S.arrows.filter(a=>a.t<1.1);
}

/* --- ISOMETRIC terrain + render --- */
const ISO={x:(x,y)=>(x-y)*0.537,y:(x,y)=>(x+y)*0.31};
let isoTerrain=null;
function renderIsoTerrain(){
  const sc=0.5,W=1934,H=1118;
  isoTerrain=document.createElement('canvas');isoTerrain.width=W;isoTerrain.height=H;
  const g=isoTerrain.getContext('2d');g.imageSmoothingEnabled=false;
  const rnd=mulberry(4242);
  const pal={deep:['#17708f','#1a7a9c','#14637f'],water:['#35b3c9','#3fc0d4','#2ea6bd'],sand:['#f2dfae','#ecd29a','#f7e8bd'],grass:['#63b84e','#57a944','#6fc257','#5cae49'],swamp:['#4f8552','#457a49','#598c55'],rocky:['#94979c','#86898f','#a2a5aa'],temple:['#bcae8a','#ae9f79','#c8ba96'],dirt:['#b58a62','#a97c50','#c0946c']};
  const px=48;
  for(let y=0;y<WORLD;y+=px)for(let x=0;x<WORLD;x+=px){
    const t=terrainAt(x+px/2,y+px/2);const cols=pal[t];
    const cx=(ISO.x(x+px/2,y+px/2)*sc)+W/2,cy=ISO.y(x+px/2,y+px/2)*sc;
    const hw=px*0.537*sc+1,hh=px*0.31*sc+1;
    g.fillStyle=cols[Math.floor(rnd()*cols.length)];
    g.beginPath();g.moveTo(cx,cy-hh);g.lineTo(cx+hw,cy);g.lineTo(cx,cy+hh);g.lineTo(cx-hw,cy);g.closePath();g.fill();
    if(rnd()<0.14){g.fillStyle='rgba(0,0,0,.09)';g.fillRect(cx-3,cy-2,6,4);}
    if(t==='grass'&&rnd()<0.16){g.fillStyle='#8bd46a';g.fillRect(cx-4,cy-3,3,6);g.fillRect(cx+2,cy-4,3,7);}
    if(t==='water'&&rnd()<0.14){g.fillStyle='rgba(255,255,255,.4)';g.fillRect(cx-7,cy-1,14,2);}
    if(t==='sand'&&rnd()<0.08){g.fillStyle='#fff6da';g.fillRect(cx-3,cy-1,6,3);}
  }
  terrainCanvas=isoTerrain; // minimap/peta memakai versi iso
}
renderIsoTerrain();
function render(t){
  ctx.fillStyle='#17708f';ctx.fillRect(0,0,VW,VH);
  if(!S)return;
  const p=S.player,pc={x:ISO.x(p.x,p.y),y:ISO.y(p.x,p.y)};
  const camX=pc.x-VW/2,camY=pc.y-VH/2;
  ctx.save();ctx.translate(-Math.round(camX),-Math.round(camY));ctx.imageSmoothingEnabled=false;
  ctx.drawImage(isoTerrain,-1934,0,3868,2236);
  const wrap=(x,y,f)=>{ctx.save();ctx.translate(ISO.x(x,y)-x,ISO.y(x,y)-y);f();ctx.restore();};
  // kapal karam + rakit bekal + pedagang + tiki + kandang
  wrap(WRECK.x,WRECK.y,()=>{shadow(WRECK.x,WRECK.y+16,100);
    ctx.fillStyle='#6d4c2f';ctx.beginPath();ctx.moveTo(WRECK.x-115,WRECK.y);ctx.lineTo(WRECK.x+105,WRECK.y-16);ctx.lineTo(WRECK.x+66,WRECK.y+32);ctx.lineTo(WRECK.x-76,WRECK.y+36);ctx.fill();
    ctx.fillStyle='#54371d';for(let i=0;i<5;i++)ctx.fillRect(WRECK.x-100+i*42,WRECK.y-4-i*2,8,38);
    ctx.fillStyle='#8a6238';ctx.fillRect(WRECK.x-8,WRECK.y-112,9,106);
    ctx.fillStyle='#e8dcc0';ctx.beginPath();ctx.moveTo(WRECK.x+2,WRECK.y-106);ctx.lineTo(WRECK.x+72,WRECK.y-44);ctx.lineTo(WRECK.x+2,WRECK.y-38);ctx.fill();});
  if(!S.raftLoot)wrap(RAFT_LOOT.x,RAFT_LOOT.y,()=>{drawSpr(SPR.raft,RAFT_LOOT.x,RAFT_LOOT.y+14,6.4,false);
    ctx.font='20px sans-serif';ctx.textAlign='center';ctx.fillText('🎒',RAFT_LOOT.x,RAFT_LOOT.y-26+Math.sin(t*3)*4);});
  wrap(MERCHANT.x,MERCHANT.y,()=>{drawSpr(SPR.raft,MERCHANT.x,MERCHANT.y+16,7.6,false);
    ctx.fillStyle='#8a6238';ctx.fillRect(MERCHANT.x-3,MERCHANT.y-88,6,76);
    ctx.fillStyle='#e8dcc0';ctx.beginPath();ctx.moveTo(MERCHANT.x+3,MERCHANT.y-86);ctx.lineTo(MERCHANT.x+52,MERCHANT.y-34);ctx.lineTo(MERCHANT.x+3,MERCHANT.y-28);ctx.fill();
    drawCharacter(MERCHANT.x-26,MERCHANT.y-6,'player',0,false,'down',0);
    ctx.font='900 13px sans-serif';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText('PEDAGANG',MERCHANT.x,MERCHANT.y-100);});
  wrap(TIKI.x,TIKI.y,()=>{shadow(TIKI.x,TIKI.y+6,36);drawSpr(SPR.tiki,TIKI.x,TIKI.y+8,7,false);
    if(S.tikiQuest===0||S.tikiQuest===2){ctx.font='20px sans-serif';ctx.textAlign='center';ctx.fillText('❗',TIKI.x,TIKI.y-84+Math.sin(t*3)*4);}});
  if(S.cage&&!S.cage.opened)wrap(S.cage.x,S.cage.y,()=>{drawSpr(SPR.monkey[0],S.cage.x,S.cage.y+4,3.9,false);drawSpr(SPR.cage,S.cage.x,S.cage.y+10,7,false);});
  for(const s of S.structures)if(s.type==='floor')wrap(s.x,s.y,()=>drawStructure(s,t));
  for(const c of S.crops)wrap(c.x,c.y,()=>{
    ctx.fillStyle='#6d4c2f';ctx.fillRect(c.x-24,c.y-6,48,14);
    const h=10+c.grow*34;ctx.fillStyle=c.kind==='berry'?'#43a047':'#7cb342';
    for(let i=-1;i<=1;i++)ctx.fillRect(c.x+i*14-3,c.y-h,6,h);
    if(c.grow>=1){ctx.fillStyle=c.kind==='berry'?'#e5395a':'#f2b234';for(let i=-1;i<=1;i++)ctx.fillRect(c.x+i*14-5,c.y-h-8,10,10);}});
  for(const ch of S.chests)if(!ch.opened)wrap(ch.x,ch.y,()=>{shadow(ch.x,ch.y+6,32);drawSpr(SPR.chest,ch.x,ch.y+8,5.8,false);
    ctx.fillStyle='rgba(255,213,79,'+(0.5+Math.sin(t*4)*0.3)+')';ctx.fillRect(ch.x-3,ch.y-52,6,6);});
  const drawables=[];
  const vis=(x,y)=>{const ix=ISO.x(x,y),iy=ISO.y(x,y);return ix>camX-200&&ix<camX+VW+200&&iy>camY-260&&iy<camY+VH+200;};
  for(const n of S.nodes)if(vis(n.x,n.y))drawables.push({k:n.x+n.y,f:()=>wrap(n.x,n.y,()=>drawNode(n,t))});
  for(const s of S.structures)if(s.type!=='floor')drawables.push({k:s.x+s.y+8,f:()=>wrap(s.x,s.y,()=>drawStructure(s,t))});
  for(const m of S.monkeys)drawables.push({k:m.x+m.y,f:()=>wrap(m.x,m.y,()=>{drawCharacter(m.x,m.y,'monkey',m.walk,m.flip);
    if(m.tamed){ctx.font='15px sans-serif';ctx.textAlign='center';ctx.fillText({follow:'♥',wood:'🪵',stone:'🪨',guard:'🛡',train:'🎓',carry:'📦'}[m.mode]||'♥',m.x,m.y-56);}
    if(m.carry){ctx.font='16px sans-serif';ctx.textAlign='center';ctx.fillText(ICONS[m.carry],m.x+18,m.y-38);}})});
  for(const e of S.enemies)drawables.push({k:e.x+e.y,f:()=>wrap(e.x,e.y,()=>{drawCharacter(e.x,e.y,e.type,e.walk,e.flip);
    if(e.hp<e.max){ctx.fillStyle='rgba(0,0,0,.5)';ctx.fillRect(e.x-24,e.y-58,48,6);ctx.fillStyle='#e53935';ctx.fillRect(e.x-23,e.y-57,46*e.hp/e.max,4);}})});
  if(S.boss&&!S.bossDead)drawables.push({k:S.boss.x+S.boss.y,f:()=>wrap(S.boss.x,S.boss.y,()=>drawCharacter(S.boss.x,S.boss.y,'boss',S.boss.walk,S.boss.flip))});
  drawables.push({k:p.x+p.y+2,f:()=>wrap(p.x,p.y,()=>{
    if(p.raft)drawSpr(SPR.raft,p.x,p.y+20,7,false);
    if(S.dodgeT>0){ctx.save();ctx.translate(p.x,p.y-24);ctx.rotate((0.38-S.dodgeT)*14);ctx.translate(-p.x,-(p.y-24));drawCharacter(p.x,p.y,'player',p.walk,p.flip,p.dir,p.swing);ctx.restore();}
    else drawCharacter(p.x,p.y,'player',p.walk,p.flip,p.dir,p.swing);
  })});
  drawables.sort((a,b)=>a.k-b.k).forEach(d=>d.f());
  for(const a of (S.arrows||[]))wrap(a.x,a.y,()=>{ctx.strokeStyle='#f5ead2';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(a.x-a.vx*0.04,a.y-a.vy*0.04);ctx.lineTo(a.x,a.y);ctx.stroke();});
  for(let i=0;i<4;i++){const bx=((t*36+i*900)%(WORLD+400))-200,by=420+i*560+Math.sin(t*2+i)*26;
    if(vis(bx,by))wrap(bx,by,()=>drawSpr(SPR.bird,bx,by,3.2,false));}
  for(const pt of particles)wrap(pt.x,pt.y,()=>{ctx.globalAlpha=clamp(1-pt.t/pt.life,0,1);ctx.fillStyle=pt.color;ctx.fillRect(pt.x,pt.y,pt.size,pt.size);ctx.globalAlpha=1;});
  ctx.font='900 15px sans-serif';ctx.textAlign='center';
  for(const f of floaters)wrap(f.x,f.y,()=>{ctx.globalAlpha=clamp(1.4-f.t,0,1);ctx.fillStyle='#000';ctx.fillText(f.text,f.x+1,f.y+1);ctx.fillStyle=f.color;ctx.fillText(f.text,f.x,f.y);ctx.globalAlpha=1;});
  ctx.restore();
  const h=S.time*24;let dark=0,tint=null;
  if(h<5||h>19.5)dark=0.5;else if(h<7)dark=0.5-(h-5)/2*0.5;else if(h>17.5){dark=(h-17.5)/2*0.5;tint='rgba(255,120,40,.13)';}
  if(tint){ctx.fillStyle=tint;ctx.fillRect(0,0,VW,VH);}
  if(dark>0.02){
    ctx.fillStyle=`rgba(8,12,48,${dark})`;ctx.fillRect(0,0,VW,VH);
    ctx.save();ctx.globalCompositeOperation='lighter';
    const warm=(wx,wy,r)=>{const gx=ISO.x(wx,wy)-camX,gy=ISO.y(wx,wy)-camY;if(gx<-r||gy<-r||gx>VW+r||gy>VH+r)return;const gr=ctx.createRadialGradient(gx,gy,6,gx,gy,r);gr.addColorStop(0,'rgba(255,160,60,.34)');gr.addColorStop(1,'rgba(255,160,60,0)');ctx.fillStyle=gr;ctx.beginPath();ctx.arc(gx,gy,r,0,7);ctx.fill();};
    for(const s of S.structures)if(s.type==='campfire'||s.type==='furnace')warm(s.x,s.y-20,180+Math.sin(t*9)*14);
    for(const s of S.structures)if(s.type==='torch')warm(s.x,s.y-36,115);
    warm(p.x,p.y-26,100);ctx.restore();
    ctx.fillStyle='rgba(255,245,157,.9)';
    for(let i=0;i<26;i++){const fx=(Math.sin(i*37.7+t*0.7)*0.5+0.5)*VW,fy=(Math.cos(i*53.3+t*0.5)*0.5+0.5)*VH;if(Math.sin(t*3+i*2.4)>0.2)ctx.fillRect(fx,fy,3,3);}
  }
  if(S.rain>0){
    ctx.fillStyle='rgba(30,50,80,.16)';ctx.fillRect(0,0,VW,VH);
    ctx.strokeStyle='rgba(174,214,241,.75)';ctx.lineWidth=2;ctx.beginPath();
    for(let i=0;i<90;i++){const rx=(i*83+t*620)%VW,ry=(i*57+t*900)%VH;ctx.moveTo(rx,ry);ctx.lineTo(rx-5,ry+15);}
    ctx.stroke();
  }
  drawMinimap();
}
/* --- HUD slot inventaris bawah --- */
function updateHUD(){
  if(!S)return;const p=S.player;
  $('hpFill').style.width=clamp(p.hp,0,100)+'%';
  $('hungerFill').style.width=clamp(p.hunger,0,100)+'%';
  $('thirstFill').style.width=clamp(p.thirst,0,100)+'%';
  $('stamFill').style.width=clamp(p.stam,0,100)+'%';
  $('dayLabel').textContent=fmtTime()+(S.island===2?' · Pulau 2':'');
  const q=QUESTS[S.quest];$('quest').textContent=q?'🎯 '+q.text:'';
  const slots=[['pebble'],['wood'],['palmLeaf'],['rope'],['berry'],['banana'],['stone'],['fiber'],['gold']];
  $('hotbar').innerHTML=slots.map(([k])=>`<div class="hot-slot${S.inv[k]>0?' sel':''}"><span class="hi">${ICONS[k]}</span>${S.inv[k]}</div>`).join('');
  const boss=S.boss,showBoss=boss&&!S.bossDead&&dist(boss.x,boss.y,p.x,p.y)<560;
  $('bossBar').classList.toggle('hidden',!showBoss);
  if(showBoss)$('bossFill').style.width=clamp(boss.hp/boss.max*100,0,100)+'%';
  $('bossName').textContent='🦀 KEPITING RAJA';
}
/* tombol dodge + panah */
(function(){
  const ab=$('actionBtns');
  const dodge=document.createElement('button');dodge.className='small-btn';dodge.textContent='GULING';
  dodge.addEventListener('pointerdown',e=>{e.preventDefault();doDodge();});
  const bow=document.createElement('button');bow.className='small-btn';bow.textContent='PANAH';
  bow.addEventListener('pointerdown',e=>{e.preventDefault();shootArrow();});
  ab.insertBefore(bow,ab.firstChild);ab.insertBefore(dodge,ab.firstChild);
})();
/* panel monyet: mode latih/bawa peti + beri alat */
const MODES2=[['follow','Ikuti'],['train','Latih (mimic)'],['wood','Kumpul Kayu'],['stone','Kumpul Batu'],['guard','Jaga Camp'],['carry','Bawa Peti']];
function showMonkeys(){
  const tamed=S.monkeys.filter(m=>m.tamed);
  if(!tamed.length){openPanel('Monyet','<p>Belum ada monyet jinak. Bebaskan monyet dari kandang dekat pantai, atau beri pisang/beri ke monyet liar.</p>');return;}
  let html='<p class="legend">Mode LATIH: lakukan aksi (tebang/pukul batu/serang) di dekat monyet, dia meniru tugas itu.</p>';
  tamed.forEach((m,i)=>{
    html+=`<div class="craft-row"><div class="ci">🐒</div><div class="ct"><b>Monyet ${i+1}${m.tool?' · beralat':''}</b><span>Mode: ${(MODES2.find(x=>x[0]===m.mode)||[])[1]||m.mode}${m.carry?' · bawa '+ITEMS[m.carry]:''}</span></div>${m.tool?'':`<button data-givetool="${i}">Beri Alat</button>`}</div>`;
    html+='<div style="display:flex;gap:5px;flex-wrap:wrap;margin:0 0 10px">'+MODES2.map(([mode,n])=>`<button data-mode="${i}:${mode}" style="flex:1 1 30%;padding:8px 2px;border:0;border-radius:999px;font-weight:900;font-size:12px;background:${m.mode===mode?'#f9a825':'#43a047'};color:${m.mode===mode?'#3e2723':'#fff'}">${n}</button>`).join('')+'</div>';
  });
  openPanel('Mode Monyet',html);
  document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{const[i,m]=b.dataset.mode.split(':');const t=S.monkeys.filter(x=>x.tamed)[+i];if(t){t.mode=m;t.state='idle';t.target=null;}sfx('monkey');showMonkeys();});
  document.querySelectorAll('[data-givetool]').forEach(b=>b.onclick=()=>{const t=S.monkeys.filter(x=>x.tamed)[+b.dataset.givetool];
    if(S.inv.wood>=2&&S.inv.stone>=1){S.inv.wood-=2;S.inv.stone-=1;t.tool=true;toast('Monyet beralat: kumpul lebih cepat');sfx('craft');}
    else toast('Butuh 2 kayu + 1 batu');showMonkeys();updateHUD();});
}
function startGame(fresh){
  if(fresh||!loadGame()){S=newState();genWorld();
    // labirin reruntuhan kecil dekat kuil
    [[-180,-120],[-60,-120],[60,-120],[180,-120],[-180,0],[180,0],[-180,120],[-60,120],[180,120]].forEach(([dx,dy])=>S.structures.push({type:'ruinWall',x:TEMPLE.x+dx,y:TEMPLE.y+dy,store:null}));
  }else{S=loadGame();if(!S.unlocked)S.unlocked=['handAxe','multitool','club','campfire','strawBed'];if(!S.cage)S.cage={x:2050,y:2850,opened:true};if(S.raftLoot===undefined)S.raftLoot=true;if(!S.arrows)S.arrows=[];}
  particles=[];floaters=[];playing=true;paused=false;
  $('title').classList.add('hidden');$('dead').classList.add('hidden');$('hud').classList.remove('hidden');
  $('muteBtn').textContent=S.muted?'Bisu':'Suara';
  audioInit();if(masterGain)masterGain.gain.value=S.muted?0:0.5;
  updateHUD();toast(fresh?'Terdampar! Ambil bekal dari rakit karam':'Selamat datang kembali');
  saveGame();
}
window.__game.debug.travel=travelIsland;
window.__game.debug.dodge=doDodge;
window.__game.debug.shoot=shootArrow;
window.__game.debug.merchant=showMerchant;
window.__game.debug.tiki=showTiki;
