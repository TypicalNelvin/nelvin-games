// =====================================================================
//  NELVIN ROYALE — 100-player battle royale on an original island
// =====================================================================
(function(){
'use strict';
const T=THREE,AV=window.NG_AVATAR;const $=id=>document.getElementById(id);
const Q=new URLSearchParams(location.search);const DEMO=Q.has('demo'),AUTO=Q.has('auto');
const HUB=new URL('../',location.href).href;
const M=AV.M,MB=AV.MB,G=AV.G,outline=AV.outline,mesh=AV.mesh;
const add=(p,m)=>{p.add(m);return m;};
const rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[(Math.random()*a.length)|0],clamp=(v,a,b)=>v<a?a:v>b?b:v;
const box=(w,h,d)=>G('b'+w+'_'+h+'_'+d,()=>new T.BoxGeometry(w,h,d));
const cyl=(a,b,h,s=16,o)=>G('c'+[a,b,h,s,!!o],()=>new T.CylinderGeometry(a,b,h,s,1,!!o));
const sph=(r,w=16,h=12)=>G('s'+[r,w,h],()=>new T.SphereGeometry(r,w,h));
const cone=(r,h,s=12)=>G('k'+[r,h,s],()=>new T.ConeGeometry(r,h,s));
function cvs(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.anisotropy=4;return t;}
const angLerp=(a,b,k)=>{let d=((b-a+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;return a+d*k;};
const wrapA=a=>((a+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;

// ---------------- settings ----------------
const DEF_KEYS={forward:'w',back:'s',left:'a',right:'d',jump:' ',interact:'e',reload:'r',build:'b',wall:'z',floor:'x',ramp:'c',material:'v',pickaxe:'1',slot1:'2',slot2:'3',slot3:'4',slot4:'5',slot5:'6',map:'m'};
const KEY_LABELS={forward:'Move forward',back:'Move back',left:'Move left',right:'Move right',jump:'Jump',interact:'Open / pick up / revive',reload:'Reload',build:'Build mode',wall:'Build wall',floor:'Build floor',ramp:'Build ramp',material:'Switch material',pickaxe:'Pickaxe',slot1:'Item slot 1',slot2:'Item slot 2',slot3:'Item slot 3',slot4:'Item slot 4',slot5:'Item slot 5',map:'Big map'};
const DEF_SET={quality:'medium',view:260,fov:72,tags:true,nums:true,cross:'#ffffff',master:70,sfx:80,music:40,sens:50,aimSens:50,touchSens:50,invert:false,keys:DEF_KEYS};
let SET=DEF_SET;try{SET=Object.assign({},DEF_SET,JSON.parse(localStorage.getItem('nr_settings')||'{}'));SET.keys=Object.assign({},DEF_KEYS,SET.keys||{});}catch(e){}
function saveSet(){try{localStorage.setItem('nr_settings',JSON.stringify(SET));}catch(e){}applySet();}

// ---------------- renderer ----------------
let renderer;
try{renderer=new T.WebGLRenderer({canvas:$('c'),antialias:true,alpha:true,powerPreference:'high-performance'});}catch(e){$('err').style.display='grid';return;}
const scene=new T.Scene();const camera=new T.PerspectiveCamera(70,1,0.1,900);
scene.add(new T.HemisphereLight(0xffffff,0x8a90a8,0.66));const sun=new T.DirectionalLight(0xfff4e0,0.62);sun.position.set(-40,90,30);scene.add(sun);
const SKY=cvs(4,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#3b86ff');g.addColorStop(0.6,'#a8d2ff');g.addColorStop(1,'#eef6ff');x.fillStyle=g;x.fillRect(0,0,w,h);});
function applySet(){renderer.setPixelRatio(Math.min(devicePixelRatio||1,{low:0.75,medium:1.1,high:1.5}[SET.quality]||1.1));resize();
  if(scene.fog)scene.fog.far=SET.view;if(master)master.gain.value=SET.master/100;if(sfxGain)sfxGain.gain.value=SET.sfx/100;if(musGain)musGain.gain.value=SET.music/100*0.5;
  document.documentElement.style.setProperty('--cross',SET.cross);}

// ---------------- cosmetics ----------------
const RAR=[{n:'Common',c:0xb0b4bd,css:'#9aa0ab',m:1.0},{n:'Uncommon',c:0x4fd46a,css:'#3fbf5a',m:1.06},{n:'Rare',c:0x3f8bff,css:'#3f8bff',m:1.12},{n:'Epic',c:0xb05cff,css:'#a64dff',m:1.18},{n:'Legendary',c:0xffb21a,css:'#f5a200',m:1.25}];
const S=(color,o)=>Object.assign({color},o||{});
const SKINS=[
  {id:'recruit',name:'Recruit Nel',rar:0,price:0,av:{skin:0xc68a5e,hairStyle:'buzz',hairColor:0x3a2414,face:'smile',glasses:'none',build:'regular',shoes:0xf4f4f4,shirt:S(0xd93636,{long:true,collar:true}),pants:S(0x232327),hat:'none'},ex:[]},
  {id:'beach',name:'Beach Bo',rar:1,price:800,av:{skin:0xd9a47a,hairStyle:'volume',hairColor:0xe3c16f,face:'grin',glasses:'none',build:'regular',shoes:0xffd23f,shirt:S(0xff9f2e,{text:'🌴',textColor:'#ffffff'}),pants:S(0x36c9b8),hat:'none'},ex:['shades']},
  {id:'spark',name:'Sergeant Spark',rar:2,price:1200,av:{skin:0x8d5a3b,hairStyle:'buzz',hairColor:0x16110e,face:'smirk',glasses:'none',build:'big',shoes:0x2b2b2b,shirt:S(0x2f4a7a,{long:true,text:'S',textColor:'#ffd23f'}),pants:S(0x3a4152),hat:'none'},ex:['helmet','visor']},
  {id:'ranger',name:'Desert Ranger',rar:2,price:1200,av:{skin:0xb8784a,hairStyle:'buzz',hairColor:0x4a2c1a,face:'smirk',glasses:'none',build:'regular',shoes:0x6b4a2b,shirt:S(0xc8a86a,{long:true,collar:true}),pants:S(0x7a5a3a),hat:'none'},ex:['cowboy','bandana']},
  {id:'disco',name:'Disco Dee',rar:2,price:1200,av:{skin:0x8d5a3b,hairStyle:'puff',hairColor:0x16110e,face:'grin',glasses:'gold',build:'slim',shoes:0xffffff,shirt:S(0xffc21a,{collar:true}),pants:S(0xffffff),hat:'none'},ex:[]},
  {id:'pirate',name:'Pirate Pip',rar:2,price:1200,av:{skin:0xd9a47a,hairStyle:'volume',hairColor:0x16110e,face:'smirk',glasses:'none',build:'regular',shoes:0x2b2b2b,shirt:S(0xf2f2f4,{long:true,collar:true}),pants:S(0x2b3550),hat:'none'},ex:['tricorne','eyepatch']},
  {id:'pumpkin',name:'Pumpkin Pete',rar:2,price:1200,av:{skin:0xd9a47a,hairStyle:'bald',hairColor:0,face:'smile',glasses:'none',build:'regular',shoes:0x2b2b2b,shirt:S(0x1d1d22,{long:true}),pants:S(0x1d1d22),hat:'none'},ex:['pumpkin']},
  {id:'chef',name:'Chef Chaz',rar:1,price:800,av:{skin:0xa8714f,hairStyle:'buzz',hairColor:0x16110e,face:'grin',glasses:'none',build:'big',shoes:0x2b2b2b,shirt:S(0xffffff,{long:true,collar:true}),pants:S(0x232327),hat:'none'},ex:['chefhat']},
  {id:'cosmo',name:'Cosmo Kid',rar:3,price:1500,av:{skin:0xf1c9a5,hairStyle:'buzz',hairColor:0x9a6a3a,face:'grin',glasses:'none',build:'regular',shoes:0xdfe4ea,shirt:S(0xf4f4f8,{long:true,text:'★',textColor:'#3f8bff'}),pants:S(0xf4f4f8),hat:'none'},ex:['spacebubble','tank']},
  {id:'ivy',name:'Frost Ivy',rar:3,price:1500,av:{skin:0xf1c9a5,hairStyle:'puff',hairColor:0xe8f6ff,face:'smirk',glasses:'none',build:'slim',shoes:0x9fd8ff,shirt:S(0x7cc4ff,{long:true,hood:true}),pants:S(0xe8f6ff),hat:'none'},ex:['icecrown']},
  {id:'ninja',name:'Neon Ninja',rar:3,price:1500,av:{skin:0xb8784a,hairStyle:'bald',hairColor:0,face:'smile',glasses:'none',build:'slim',shoes:0x111114,shirt:S(0x16161b,{long:true}),pants:S(0x16161b),hat:'none'},ex:['ninjahood','headband']},
  {id:'shadow',name:'Shadow Ops',rar:3,price:1500,av:{skin:0x5e3a26,hairStyle:'buzz',hairColor:0x111111,face:'smirk',glasses:'none',build:'big',shoes:0x111114,shirt:S(0x22252b,{long:true}),pants:S(0x22252b),hat:'none'},ex:['goggles','mask']},
  {id:'lava',name:'Lava Lord',rar:4,price:2000,av:{skin:0x3a2a2a,hairStyle:'bald',hairColor:0,face:'smirk',glasses:'none',build:'big',shoes:0xff5a1a,shirt:S(0x1d1416,{long:true,text:'🔥',textColor:'#ff8a1f'}),pants:S(0x1d1416,{shin:0xff5a1a}),hat:'none'},ex:['horns','glowEyes']},
  {id:'comet',name:'Captain Comet',rar:4,price:2000,av:{skin:0xd9a47a,hairStyle:'volume',hairColor:0x16110e,face:'grin',glasses:'none',build:'big',shoes:0xd93636,shirt:S(0x4b2ea8,{long:true,text:'★',textColor:'#ffd23f'}),pants:S(0x4b2ea8,{shin:0xd93636}),hat:'none'},ex:['cape','domino']},
  {id:'robo',name:'Robo Rex',rar:4,price:2000,av:{skin:0x9aa3ad,hairStyle:'bald',hairColor:0,face:'smile',glasses:'none',build:'big',shoes:0x5a6270,shirt:S(0x8a939e,{long:true,text:'R',textColor:'#5ee0ff'}),pants:S(0x5a6270),hat:'none'},ex:['robohead']},
  // battle pass exclusives
  {id:'scout',name:'Scout Sky',rar:2,bp:1,av:{skin:0xb8784a,hairStyle:'volume',hairColor:0x4a2c1a,face:'grin',glasses:'none',build:'regular',shoes:0x36c9b8,shirt:S(0x36c9b8,{long:true,text:'1',textColor:'#ffffff'}),pants:S(0x2b3550),hat:'none'},ex:['goggles']},
  {id:'stormy',name:'Storm Chaser',rar:3,bp:15,av:{skin:0x8d5a3b,hairStyle:'puff',hairColor:0xb05cff,face:'smirk',glasses:'none',build:'regular',shoes:0xb05cff,shirt:S(0x2a1f4a,{long:true,hood:true,text:'⚡',textColor:'#d08bff'}),pants:S(0x2a1f4a),hat:'none'},ex:['mask']},
  {id:'goldrush',name:'Gold Rush',rar:4,bp:30,av:{skin:0xffc21a,hairStyle:'bald',hairColor:0,face:'smirk',glasses:'none',build:'big',shoes:0xffc21a,shirt:S(0xffc21a,{long:true,text:'N',textColor:'#1b1530'}),pants:S(0xe0a800),hat:'none'},ex:['crownGold']},
];
const PICKS=[{id:'pick',name:'Basic Pick',rar:0,price:0},{id:'pan',name:'Frying Pan',rar:1,price:500},{id:'wrench',name:'Big Wrench',rar:2,price:800},{id:'shovel',name:'Golden Shovel',rar:3,price:1200},
  {id:'neon',name:'Neon Axe',rar:3,price:1200},{id:'guitar',name:'Rock Guitar',rar:4,price:1500},{id:'icepick',name:'Ice Pick',rar:2,bp:10},{id:'bone',name:'Bone Club',rar:3,bp:22}];
const GLIDERS=[{id:'classic',name:'Classic Wing',rar:0,price:0},{id:'umbrella',name:'Sunny Umbrella',rar:1,price:500},{id:'paper',name:'Paper Plane',rar:1,price:500},{id:'parachute',name:'Parachute',rar:2,price:800},
  {id:'bat',name:'Night Wings',rar:3,price:1200},{id:'pizza',name:'Pizza Slice',rar:3,price:1200},{id:'rocket',name:'Rocket Board',rar:4,bp:20},{id:'golden',name:'Golden Wing',rar:4,bp:28}];
const TRAILS=[{id:'smoke',name:'Sky Smoke',rar:0,price:0,c:[0xffffff,0xe6e6e6]},{id:'bubbles',name:'Bubbles',rar:1,price:300,c:[0x8fd0ff,0xd8f0ff]},{id:'hearts',name:'Hearts',rar:2,price:500,c:[0xff5fa2,0xff8fc0]},
  {id:'stars',name:'Stardust',rar:2,price:500,c:[0xffd23f,0xfff3a0]},{id:'fire',name:'Fire Streak',rar:3,price:800,c:[0xff3b2f,0xff7a1a,0xffc23f]},{id:'money',name:'Money Rain',rar:3,bp:6,c:[0x2fd27a,0x9dffb8]},{id:'rainbow',name:'Rainbow',rar:4,bp:25,c:null}];
const EMOTES=[{id:'wave',name:'Wave',rar:0,price:0,ic:'👋',dur:2.4},{id:'clap',name:'Clap It Up',rar:1,price:300,ic:'👏',dur:2.6},{id:'thumbs',name:'Thumbs Up',rar:1,price:300,ic:'👍',dur:2.2},
  {id:'salute',name:'Salute',rar:1,price:300,ic:'🫡',dur:2.4},{id:'bow',name:'Take a Bow',rar:1,price:400,ic:'🙇',dur:2.6},{id:'laugh',name:'Belly Laugh',rar:1,price:400,ic:'😂',dur:2.8},
  {id:'jacks',name:'Jumping Jacks',rar:2,price:600,ic:'🤸',dur:4,loop:1},{id:'robot',name:'The Robot',rar:2,price:600,ic:'🤖',dur:4,loop:1},{id:'guitar',name:'Air Guitar',rar:2,price:700,ic:'🎸',dur:4,loop:1},
  {id:'chicken',name:'Chicken Dance',rar:2,price:700,ic:'🐔',dur:4,loop:1},{id:'roof',name:'Raise the Roof',rar:3,price:900,ic:'🙌',dur:4,loop:1},{id:'hula',name:'Hula Hips',rar:3,price:900,ic:'🌺',dur:4,loop:1},
  {id:'spin',name:'Spin Cycle',rar:4,price:1200,ic:'🌀',dur:4,loop:1},
  {id:'flex',name:'Muscle Flex',rar:2,bp:2,ic:'💪',dur:3},{id:'disco',name:'Disco Point',rar:2,bp:4,ic:'🕺',dur:4,loop:1},{id:'pushups',name:'Push-Ups',rar:3,bp:8,ic:'🏋️',dur:4,loop:1},
  {id:'tantrum',name:'Tantrum',rar:3,bp:12,ic:'😤',dur:3.4},{id:'shuffle',name:'Shuffle Step',rar:3,bp:17,ic:'👟',dur:4,loop:1},{id:'wiggle',name:'Noodle Wiggle',rar:4,bp:24,ic:'🍜',dur:4,loop:1},
  {id:'champ',name:'Champion Lift',rar:4,bp:27,ic:'🏆',dur:3.6}];
const CAT={skin:SKINS,pick:PICKS,glider:GLIDERS,trail:TRAILS,emote:EMOTES};
const CATN={skin:'Skin',pick:'Pickaxe',glider:'Glider',trail:'Contrail',emote:'Emote'};
const catOf=it=>SKINS.includes(it)?'skin':PICKS.includes(it)?'pick':GLIDERS.includes(it)?'glider':TRAILS.includes(it)?'trail':'emote';
// battle pass: 30 tiers; premium rewards every tier, free rewards on some tiers
const BP_TIERS=30,BP_XP=500,BP_PRICE=1000;
const BP=[];for(let t=1;t<=BP_TIERS;t++){const prem=[...SKINS,...PICKS,...GLIDERS,...TRAILS,...EMOTES].find(i=>i.bp===t);
  BP.push({t,free:t%5===0?{coins:100}:t===3?{coins:50}:null,prem:prem?{item:prem,cat:catOf(prem)}:{coins:t%2?75:150}});}
const PACKS=[{coins:1000,nb:10},{coins:2800,nb:25},{coins:5000,nb:40},{coins:13500,nb:100}];

// ---------------- profile ----------------
let prof={name:'Player',nb:0,av:AV.DEFAULT_AV,nr:{}};let fb=null,userRef=null;
function nr(){const d=prof.nr||{};return {coins:d.coins|0,xp:d.xp|0,bp:!!d.bp,inv:d.inv||[],eq:Object.assign({skin:'recruit',pick:'pick',glider:'classic',trail:'smoke'},d.eq||{}),wins:d.wins|0,kills:d.kills|0,matches:d.matches|0,claimed:d.claimed||[],team:d.team||'solo',build:d.build!==false};}
const tierOf=xp=>Math.min(BP_TIERS,Math.floor(xp/BP_XP)+1);
function owns(cat,id){const it=CAT[cat].find(i=>i.id===id);if(!it)return false;if(it.price===0&&!it.bp)return true;const d=nr();if(d.inv.includes(cat+':'+id))return true;if(it.bp&&d.bp&&tierOf(d.xp)>=it.bp)return true;return false;}
async function initAccount(){
  if(DEMO){prof={name:'Nelvin',nb:60,av:AV.DEFAULT_AV,nr:{coins:1600,xp:3300,bp:false,inv:['skin:beach'],eq:{},wins:3,kills:41,matches:17,claimed:[]}};onProfile();return;}
  const base='https://www.gstatic.com/firebasejs/10.12.2/';
  const [A,Au,F]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
  const app=A.initializeApp({apiKey:"AIzaSyD-8JjmOMX7tpdKqsgCJc8B_Gdi0TzYqpA",authDomain:"nelvin-f41a5.firebaseapp.com",projectId:"nelvin-f41a5",
    storageBucket:"nelvin-f41a5.firebasestorage.app",messagingSenderId:"691809038225",appId:"1:691809038225:web:910d821dfafbedeaa3f430"});
  const auth=Au.getAuth(app),fs=F.getFirestore(app);fb={Au,F,auth,fs};
  Au.onAuthStateChanged(auth,u=>{if(!u){location.replace(HUB+'?next=royale');return;}
    userRef=F.doc(fs,'users',u.uid);if(!window.__hb){window.__hb=1;(function hb(){const go=()=>{if(!document.hidden)F.setDoc(F.doc(fs,'presence',u.uid),{game:'royale',t:Date.now()}).catch(()=>{});};go();setInterval(go,45000);})();}F.onSnapshot(userRef,s=>{if(!s.exists())return;prof=Object.assign({name:u.displayName||'Player'},s.data());onProfile();},()=>toast('Couldn\'t load your profile.'));});
}
function saveNr(patch){if(DEMO){prof.nr=Object.assign(prof.nr||{},patch);if(patch.eq)prof.nr.eq=Object.assign({},nr().eq,patch.eq);onProfile();return Promise.resolve(true);}
  if(!userRef)return Promise.resolve(false);return fb.F.setDoc(userRef,{nr:patch},{merge:true}).then(()=>true,()=>{toast('Couldn\'t save.');return false;});}
async function txn(fn){if(DEMO){const d=JSON.parse(JSON.stringify(prof));const r=fn(d);if(r===false)return false;prof=d;onProfile();return true;}
  try{await fb.F.runTransaction(fb.fs,async tx=>{const s=await tx.get(userRef);const d=JSON.parse(JSON.stringify(s.data()||{}));d.nr=d.nr||{};const r=fn(d);if(r===false)throw new Error('poor');tx.set(userRef,{nb:d.nb|0,nr:d.nr},{merge:true});});return true;}
  catch(e){toast(e.message==='poor'?'Not enough to buy that.':'Couldn\'t complete. Check your internet.');return false;}}
function addNB(n){if(DEMO){prof.nb+=n;onProfile();return;}if(userRef)fb.F.setDoc(userRef,{nb:fb.F.increment(n)},{merge:true}).catch(()=>{});}
function addMatch(xp,kills,win){if(DEMO){const d=prof.nr;d.xp=(d.xp|0)+xp;d.kills=(d.kills|0)+kills;d.matches=(d.matches|0)+1;if(win)d.wins=(d.wins|0)+1;onProfile();claimCoins();return;}
  if(!userRef)return;const I=fb.F.increment;const p={xp:I(xp),kills:I(kills),matches:I(1)};if(win)p.wins=I(1);fb.F.setDoc(userRef,{nr:p},{merge:true}).then(()=>setTimeout(claimCoins,800)).catch(()=>{});}
function claimCoins(){const d=nr();const tier=tierOf(d.xp);const todo=BP.filter(b=>b.t<=tier&&((b.free&&b.free.coins&&!d.claimed.includes('f'+b.t))||(d.bp&&b.prem.coins&&!d.claimed.includes('p'+b.t))));if(!todo.length)return;
  txn(x=>{const n=x.nr;const cl=n.claimed||[];let add=0;for(const b of todo){if(b.free&&b.free.coins&&!cl.includes('f'+b.t)){cl.push('f'+b.t);add+=b.free.coins;}if(n.bp&&b.prem.coins&&!cl.includes('p'+b.t)){cl.push('p'+b.t);add+=b.prem.coins;}}n.claimed=cl;n.coins=(n.coins|0)+add;if(!add)return false;})
  .then(ok=>{if(ok)toast('Battle pass rewards claimed! 🎉');});}

// ---------------- weapons ----------------
const WEP={
  pistol:{name:'Pistol',dmg:24,rate:6.5,mag:16,reload:1.3,spread:0.022,aimSpread:0.008,range:60,auto:false,score:1.0},
  smg:{name:'SMG',dmg:16,rate:12,mag:30,reload:2.0,spread:0.04,aimSpread:0.026,range:45,auto:true,score:2.2},
  ar15:{name:'AR-15',dmg:30,rate:5.5,mag:30,reload:2.2,spread:0.03,aimSpread:0.011,range:110,auto:true,score:2.6},
  ak47:{name:'AK-47',dmg:36,rate:4.8,mag:30,reload:2.4,spread:0.038,aimSpread:0.016,range:110,auto:true,score:2.8},
  scar:{name:'SCAR',dmg:39,rate:5.5,mag:30,reload:2.3,spread:0.026,aimSpread:0.008,range:120,auto:true,score:3.3},
  pump:{name:'Pump Shotgun',dmg:11,pellets:9,rate:0.9,mag:5,reload:4.2,spread:0.085,aimSpread:0.07,range:22,auto:false,score:3.0},
  sniper:{name:'Sniper',dmg:105,rate:0.55,mag:1,reload:2.4,spread:0.12,aimSpread:0.0008,range:400,auto:false,score:2.5,scope:true},
};
const HEALS={bandage:{name:'Bandages',hp:15,max:75,time:2.6,stack:10,icon:'🩹',give:5},medkit:{name:'Med Kit',hp:100,max:100,time:6,stack:3,icon:'➕',give:1},
  minishield:{name:'Mini Shield',sh:25,max:50,time:1.6,stack:6,icon:'🧪',give:3},shield:{name:'Shield Potion',sh:50,max:100,time:4,stack:3,icon:'🛡️',give:1}};
const wscore=it=>!it?0:it.kind==='gun'?WEP[it.type].score*RAR[it.rar].m:0.6;
function rollRar(chest){const r=Math.random();if(chest)return r<0.35?1:r<0.7?2:r<0.92?3:4;return r<0.4?0:r<0.72?1:r<0.92?2:r<0.99?3:4;}
function rollGun(chest){const tbl=[['pistol',20],['smg',18],['ar15',18],['ak47',14],['scar',8],['pump',15],['sniper',5]];let x=Math.random()*98;for(const [t,w] of tbl)if((x-=w)<0)return {kind:'gun',type:t,rar:rollRar(chest),mag:WEP[t].mag};return {kind:'gun',type:'pistol',rar:0,mag:16};}
function rollHeal(){const t=pick(['bandage','bandage','medkit','minishield','minishield','shield']);return {kind:'heal',type:t,count:HEALS[t].give};}
function gunModel(type,rar){const g=new T.Group();const dk=M(0x2a2c33),ac=M(RAR[rar].c);const L={pistol:0.5,smg:0.7,ar15:1.05,ak47:1.05,scar:1.0,pump:1.15,sniper:1.45}[type];
  add(g,outline(mesh(box(0.12,0.16,L),dk,0,0,-L/2),0.015));add(g,mesh(box(0.125,0.05,L*0.55),ac,0,0.06,-L*0.45));add(g,mesh(box(0.09,0.22,0.12),dk,0,-0.16,-0.08)).rotation.x=0.25;
  if(type!=='pistol'){const wood=type==='ak47';add(g,mesh(box(0.1,0.24,0.1),wood?M(0x8a5a2b):dk,0,-0.16,-L*0.55)).rotation.x=wood?0.35:0;add(g,mesh(box(0.1,0.13,0.32),wood?M(0x8a5a2b):dk,0,-0.02,0.16));}
  if(type==='pump')add(g,mesh(box(0.13,0.1,0.3),M(0x8a5a2b),0,-0.1,-L*0.7));
  if(type==='sniper'||type==='scar'||type==='ar15')add(g,mesh(cyl(0.045,0.045,type==='sniper'?0.45:0.22,10),M(0x111114),0,0.13,-L*0.45)).rotation.x=Math.PI/2;
  g.userData.len=L;return g;}
function pickModel(id){const g=new T.Group();const h=add(g,outline(mesh(cyl(0.04,0.04,1.0,8),M(id==='guitar'?0x8a5a2b:id==='bone'?0xf2e6c9:0x6b4a2b),0,0.3,0),0.015));
  if(id==='pick'||id==='icepick'){const c=id==='icepick'?0x9fd8ff:0x9aa0ab;const hd=add(g,outline(mesh(box(0.9,0.12,0.1),M(c),0,0.78,0),0.015));add(g,mesh(cone(0.06,0.25,6),M(c),0.5,0.78,0)).rotation.z=-Math.PI/2;add(g,mesh(cone(0.06,0.25,6),M(c),-0.5,0.78,0)).rotation.z=Math.PI/2;}
  else if(id==='pan'){add(g,outline(mesh(cyl(0.32,0.28,0.08,18),M(0x2a2c33),0,0.95,0),0.015)).rotation.x=Math.PI/2;}
  else if(id==='wrench'){add(g,outline(mesh(box(0.42,0.22,0.1),M(0xb8c0cc),0,0.85,0),0.015));add(g,mesh(box(0.16,0.14,0.12),M(0x1b1530),0,0.92,0));}
  else if(id==='shovel'){add(g,outline(mesh(box(0.34,0.42,0.05),M(0xffc21a),0,0.95,0),0.015));}
  else if(id==='neon'){add(g,mesh(box(0.5,0.32,0.06),MB(0x39ff8a),0.18,0.82,0));}
  else if(id==='guitar'){add(g,outline(mesh(sph(0.3,14,10),M(0xd93636),0,0.95,0),0.015)).scale.set(1,1.2,0.35);add(g,mesh(cyl(0.07,0.07,0.02,12),M(0x111111),0,0.95,-0.11)).rotation.x=Math.PI/2;}
  else if(id==='bone'){add(g,outline(mesh(sph(0.16,10,8),M(0xf2e6c9),0,0.85,0),0.015));add(g,mesh(sph(0.14,10,8),M(0xf2e6c9),0.1,0.95,0));}
  return g;}
// ---------------- gliders ----------------
const stripes=(a,b)=>cvs(128,32,(x,w,h)=>{for(let i=0;i<8;i++){x.fillStyle=i%2?b:a;x.fillRect(i*16,0,16,h);}});
function triGeo(pts){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.computeVertexNormals();return g;}
function gliderMesh(id){const g=new T.Group();const DS=T.DoubleSide;
  const sail=mat=>new T.Mesh(triGeo([0,0.2,-1.2,-1.9,0,0.7,1.9,0,0.7]),mat);
  const frame=c=>{add(g,mesh(cyl(0.035,0.035,3.6,6),M(c),0,0.02,0.7)).rotation.z=Math.PI/2;add(g,mesh(cyl(0.03,0.03,1.2,6),M(c),0,-0.6,0.3));};
  if(id==='classic'||id==='golden'){const gold=id==='golden';add(g,sail(new T.MeshToonMaterial({map:stripes(gold?'#ffd23f':'#4f8bff',gold?'#fff1a8':'#ffd23f'),side:DS,gradientMap:AV.GRAD})));frame(gold?0xffc21a:0x333344);}
  else if(id==='umbrella'){const c=new T.Mesh(new T.ConeGeometry(1.5,0.7,12,1,true),new T.MeshToonMaterial({map:stripes('#ff5fa2','#ffffff'),side:DS,gradientMap:AV.GRAD}));c.position.y=0.35;g.add(c);add(g,mesh(cyl(0.03,0.03,1.4,6),M(0x333344),0,-0.35,0));}
  else if(id==='paper'){const m=new T.MeshToonMaterial({color:0xffffff,side:DS,gradientMap:AV.GRAD});add(g,new T.Mesh(triGeo([0,0.1,-1.4,-1.4,0.2,0.8,0,-0.2,0.8]),m));add(g,new T.Mesh(triGeo([0,0.1,-1.4,0,-0.2,0.8,1.4,0.2,0.8]),m));frame(0x9aa0ab);}
  else if(id==='parachute'){const c=new T.Mesh(new T.SphereGeometry(1.6,14,8,0,Math.PI*2,0,Math.PI/2.4),new T.MeshToonMaterial({map:stripes('#36c9b8','#ffffff'),side:DS,gradientMap:AV.GRAD}));c.position.y=0.4;g.add(c);}
  else if(id==='bat'){const m=new T.MeshToonMaterial({color:0x3a1f5c,side:DS,gradientMap:AV.GRAD});for(const s of [-1,1]){const sh=new T.Shape();sh.moveTo(0,0);sh.lineTo(1.9*s,0.5);sh.lineTo(1.5*s,-0.1);sh.lineTo(1.1*s,0.15);sh.lineTo(0.7*s,-0.15);sh.lineTo(0.3*s,0.1);sh.lineTo(0,0);
      const w=new T.Mesh(new T.ShapeGeometry(sh),m);w.rotation.x=-Math.PI/2;g.add(w);}frame(0x222222);}
  else if(id==='pizza'){const sh=new T.Shape();sh.moveTo(0,-1.4);sh.lineTo(-1.5,0.8);sh.lineTo(1.5,0.8);sh.lineTo(0,-1.4);const s=new T.Mesh(new T.ShapeGeometry(sh),new T.MeshToonMaterial({color:0xffcf4a,side:DS,gradientMap:AV.GRAD}));s.rotation.x=-Math.PI/2;g.add(s);
    add(g,mesh(cyl(0.12,0.12,3.1,8),M(0xc8843c),0,0.05,0.8)).rotation.z=Math.PI/2;for(const [x,z] of [[0,-0.4],[-0.5,0.35],[0.5,0.3],[0,0.45]])add(g,mesh(cyl(0.22,0.22,0.04,12),M(0xd63a2a),x,0.04,z));}
  else if(id==='rocket'){add(g,outline(mesh(box(0.7,0.12,1.8),M(0x2f6bff),0,-3.05,0),0.02));for(const s of [-1,1]){add(g,mesh(cyl(0.12,0.12,0.5,10),M(0xb8c0cc),s*0.25,-3.12,0.85)).rotation.x=Math.PI/2;
      const f=add(g,mesh(cone(0.1,0.5,8),MB(0xffa020),s*0.25,-3.12,1.25));f.rotation.x=-Math.PI/2;}g.userData.board=true;}
  return g;}
// ---------------- skin accessories ----------------
function skinExtras(ch,ex){const H=ch.head,B=ch.body,back=ch.tr*0.8;
  for(const e of ex){
    if(e==='helmet'){add(H,outline(mesh(G('helm',()=>new T.SphereGeometry(0.47,20,10,0,Math.PI*2,0,Math.PI/2)),M(0x4a5a3a),0,0.06,0),0.02));add(H,mesh(cyl(0.48,0.48,0.06,24),M(0x3a4a2e),0,0.08,0));}
    else if(e==='visor')add(H,mesh(box(0.5,0.14,0.08),new T.MeshBasicMaterial({color:0x1b2a44,transparent:true,opacity:0.85}),0,0.05,-0.4));
    else if(e==='shades')add(H,mesh(box(0.46,0.1,0.05),MB(0x111111),0,0.05,-0.41));
    else if(e==='spacebubble'){add(H,mesh(sph(0.62,20,16),new T.MeshBasicMaterial({color:0xcfefff,transparent:true,opacity:0.22,depthWrite:false}),0,0.02,0));add(B,mesh(G('collarR',()=>new T.TorusGeometry(0.36,0.07,8,20)),M(0xdfe4ea),0,ch.top+0.02,0)).rotation.x=Math.PI/2;}
    else if(e==='tank'){add(B,outline(mesh(box(0.42,0.5,0.22),M(0xdfe4ea),0,0.5,back+0.14),0.02));for(const s of [-1,1])add(B,mesh(cyl(0.07,0.07,0.5,10),M(0x3f8bff),s*0.13,0.5,back+0.28));}
    else if(e==='horns'){for(const s of [-1,1]){const h=add(H,outline(mesh(cone(0.08,0.42,10),M(0x2a1416),s*0.24,0.42,0),0.015));h.rotation.z=-s*0.45;}}
    else if(e==='glowEyes'){for(const s of [-1,1])add(H,mesh(sph(0.06,8,6),MB(0xff8a1f),s*0.14,0.04,-0.4));}
    else if(e==='icecrown'){for(let i=0;i<7;i++){const a=i/7*Math.PI*2;const c=add(H,mesh(cone(0.07,0.3,6),new T.MeshBasicMaterial({color:0xbfe9ff,transparent:true,opacity:0.85}),Math.cos(a)*0.32,0.5,Math.sin(a)*0.32));}}
    else if(e==='mask')add(H,mesh(box(0.56,0.2,0.2),M(0x16161b),0,-0.17,-0.31));
    else if(e==='ninjahood'){add(H,mesh(sph(0.43,20,16),M(0x16161b),0,0.02,0.02));add(H,mesh(box(0.5,0.13,0.1),M(0xb8784a),0,0.04,-0.37));for(const s of [-1,1])add(H,mesh(sph(0.05,8,6),MB(0x39ff8a),s*0.13,0.05,-0.42));}
    else if(e==='headband'){add(H,mesh(G('hb',()=>new T.TorusGeometry(0.44,0.04,6,24)),MB(0x39ff8a),0,0.14,0)).rotation.x=Math.PI/2;for(const s of [-1,1])add(H,mesh(box(0.05,0.3,0.03),MB(0x39ff8a),s*0.06,0.0,0.45)).rotation.z=s*0.3;}
    else if(e==='cowboy'){add(H,outline(mesh(cyl(0.7,0.7,0.05,24),M(0x8a5a2b),0,0.32,0),0.02));add(H,outline(mesh(cyl(0.34,0.4,0.34,20),M(0x8a5a2b),0,0.5,0),0.02));add(H,mesh(cyl(0.405,0.405,0.07,20),M(0x3a2414),0,0.37,0));}
    else if(e==='bandana')add(B,mesh(cyl(0.2,0.3,0.18,16),M(0xd93636),0,ch.top-0.06,0));
    else if(e==='cape'){const piv=add(B,new T.Group());piv.position.set(0,ch.top-0.1,back+0.03);add(piv,outline(mesh(box(0.62,1.0,0.04),M(0xd93636),0,-0.5,0),0.015));ch.cape=piv;}
    else if(e==='domino')add(H,mesh(box(0.48,0.12,0.06),MB(0x111111),0,0.06,-0.39));
    else if(e==='goggles'){for(const s of [-1,1])add(H,outline(mesh(cyl(0.09,0.09,0.1,12),M(0x2b2b2b),s*0.14,0.22,-0.33),0.01)).rotation.x=Math.PI/2+0.4;add(H,mesh(G('gstrap',()=>new T.TorusGeometry(0.43,0.03,6,24)),M(0x2b2b2b),0,0.22,0)).rotation.x=Math.PI/2;}
    else if(e==='pumpkin'){const p=add(H,outline(mesh(sph(0.52,20,14),M(0xff8a1f),0,0.02,0),0.03));p.scale.set(1.1,0.95,1.05);add(H,mesh(cyl(0.05,0.07,0.2,8),M(0x3d9e4a),0,0.55,0));
      for(const s of [-1,1])add(H,mesh(cone(0.08,0.12,3),MB(0x1b1530),s*0.17,0.1,-0.52)).rotation.x=Math.PI/2;add(H,mesh(box(0.34,0.07,0.04),MB(0x1b1530),0,-0.15,-0.53));}
    else if(e==='robohead'){add(H,outline(mesh(box(0.78,0.7,0.72),M(0x8a939e),0,0.04,0),0.03));add(H,mesh(box(0.6,0.16,0.05),MB(0x5ee0ff),0,0.08,-0.37));add(H,mesh(cyl(0.02,0.02,0.4,6),M(0x5a6270),0.2,0.55,0));add(H,mesh(sph(0.06,8,6),MB(0xff3b3b),0.2,0.76,0));}
    else if(e==='eyepatch'){add(H,mesh(box(0.13,0.12,0.05),MB(0x111111),0.14,0.05,-0.39));add(H,mesh(G('patchstrap',()=>new T.TorusGeometry(0.42,0.015,4,24)),MB(0x111111),0,0.08,0)).rotation.set(Math.PI/2,0,0.3);}
    else if(e==='tricorne'){add(H,outline(mesh(cyl(0.62,0.62,0.06,3),M(0x1d1d22),0,0.34,0),0.02)).rotation.y=Math.PI;add(H,outline(mesh(cyl(0.34,0.4,0.3,18),M(0x1d1d22),0,0.48,0),0.02));add(H,mesh(box(0.1,0.1,0.02),MB(0xffd23f),0,0.48,-0.38));}
    else if(e==='chefhat'){add(H,mesh(cyl(0.38,0.38,0.2,20),M(0xffffff),0,0.38,0));add(H,outline(mesh(sph(0.42,16,12),M(0xffffff),0,0.68,0),0.02)).scale.set(1,0.8,1);}
    else if(e==='crownGold'){add(H,outline(mesh(cyl(0.36,0.34,0.24,18),MB(0xffd23f),0,0.42,0),0.02));for(let i=0;i<6;i++){const a=i/6*Math.PI*2;add(H,mesh(cone(0.08,0.22,6),MB(0xffd23f),Math.cos(a)*0.33,0.62,Math.sin(a)*0.33));}}
  }}

// ---------------- world: collision grid & geometry ----------------
let boxes=[],ramps=[],grid=new Map();const CELL=12;let stamp=1;const ck=(i,j)=>i*2000+j;
function gridAdd(b){const i0=Math.floor(b.x0/CELL),i1=Math.floor(b.x1/CELL),j0=Math.floor(b.z0/CELL),j1=Math.floor(b.z1/CELL);for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const k=ck(i,j);let a=grid.get(k);if(!a)grid.set(k,a=[]);a.push(b);}}
function nearBoxes(x,z,r,out){out.length=0;stamp++;const i0=Math.floor((x-r)/CELL),i1=Math.floor((x+r)/CELL),j0=Math.floor((z-r)/CELL),j1=Math.floor((z+r)/CELL);
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const a=grid.get(ck(i,j));if(!a)continue;for(const b of a)if(b.s!==stamp&&!b.dead){b.s=stamp;out.push(b);}}return out;}
function solid(x0,x1,y0,y1,z0,z1,list,mat){const b={x0:Math.min(x0,x1),x1:Math.max(x0,x1),y0,y1,z0:Math.min(z0,z1),z1:Math.max(z0,z1),s:0,mat:mat||'brick'};boxes.push(b);gridAdd(b);if(list)list.push(b);return b;}
const unitBox=new T.BoxGeometry(1,1,1).toNonIndexed();
function mergeBoxes(list){const P=unitBox.attributes.position.array,N=unitBox.attributes.normal.array;const pos=new Float32Array(list.length*P.length),nor=new Float32Array(list.length*P.length);let o=0;
  for(const b of list){const sx=b.x1-b.x0,sy=b.y1-b.y0,sz=b.z1-b.z0,cx=(b.x0+b.x1)/2,cy=(b.y0+b.y1)/2,cz=(b.z0+b.z1)/2;for(let i=0;i<P.length;i+=3){pos[o]=P[i]*sx+cx;pos[o+1]=P[i+1]*sy+cy;pos[o+2]=P[i+2]*sz+cz;nor[o]=N[i];nor[o+1]=N[i+1];nor[o+2]=N[i+2];o+=3;}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));return g;}
const EDGE=new T.LineBasicMaterial({color:0x1b1530,transparent:true,opacity:0.5});
function edgeLines(list){const a=[];for(const b of list){const X=[b.x0,b.x1],Y=[b.y0,b.y1],Z=[b.z0,b.z1];for(const y of Y)for(const z of Z)a.push(X[0],y,z,X[1],y,z);for(const x of X)for(const z of Z)a.push(x,Y[0],z,x,Y[1],z);for(const x of X)for(const y of Y)a.push(x,y,Z[0],x,y,Z[1]);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));return new T.LineSegments(g,EDGE);}
function rampMesh(r,mat){const len=Math.hypot(r.hi-r.lo,r.yHigh-r.yLow),ang=Math.atan2(r.yHigh-r.yLow,Math.abs(r.hi-r.lo));const w=r.c1-r.c0;
  const m=new T.Mesh(box(r.axis==='z'?w:len,0.25,r.axis==='z'?len:w),mat||M(0xc9c2b8));const mid=(r.lo+r.hi)/2,cm=(r.c0+r.c1)/2,my=(r.yLow+r.yHigh)/2-0.13;
  if(r.axis==='z'){m.position.set(cm,my,mid);m.rotation.x=r.hi>r.lo?-ang:ang;}else{m.position.set(mid,my,cm);m.rotation.z=r.hi>r.lo?ang:-ang;}return m;}
function addRamp(axis,lo,hi,c0,c1,yLow,yHigh,list){const r={axis,lo,hi,c0:Math.min(c0,c1),c1:Math.max(c0,c1),yLow,yHigh};ramps.push(r);if(list)list.push(rampMesh(r));return r;}
function rampH(r,x,z){if(r.dead)return null;const a=r.axis==='z'?z:x,c=r.axis==='z'?x:z;if(c<r.c0||c>r.c1)return null;const lo=Math.min(r.lo,r.hi),hi=Math.max(r.lo,r.hi);if(a<lo-0.05||a>hi+0.05)return null;
  return r.yLow+clamp((a-r.lo)/(r.hi-r.lo),0,1)*(r.yHigh-r.yLow);}

// ---------------- island ----------------
const ISL=t=>262+22*Math.sin(3*t+0.5)+14*Math.cos(5*t+1.2);
const inIsland=(x,z,m=0)=>Math.hypot(x,z)<ISL(Math.atan2(z,x))-m;
const POIS=[{n:'Nelvin Towers',x:0,z:-10,k:'towers'},{n:'Paradise Nelvin',x:160,z:140,k:'desert'},{n:'Nelvin Farms',x:-175,z:40,k:'farm'},{n:'Nelvin Harbor',x:30,z:-205,k:'harbor'},
  {n:'Nelvin Heights',x:165,z:-110,k:'suburb'},{n:'Nelvin Lake Camp',x:-70,z:145,k:'lake'},{n:'Nelvin Factory',x:-160,z:-140,k:'factory'},{n:'Nelvin Junkyard',x:30,z:205,k:'junk'},{n:'Nelvin Plaza',x:-100,z:-40,k:'plaza'}];
let world=null;
const BLD_COL=[0xe76f51,0xf4a261,0x2a9d8f,0x8ab17d,0xb56576,0x7a7395,0x4d908e,0x5c80bc,0xd4a373,0xe9c46a];
function building(B,x,z,w,d,floors,col,fh=4,doorSides=[0,3]){
  const t=0.4,x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2;const wl=[],fl=[],vis=[];
  const bd={x0,x1,z0,z1,floors,fh,doors:[],chestSpots:[],lootSpots:[]};
  const lA=[x0+t,x0+t+2.0],lB=[x0+t+2.0,x0+t+4.0],zs=z0+t+1.6,run=Math.min(6,d-t*2-3.2);Object.assign(bd,{lA,lB,zs,run});
  solid(x0,x1,-0.5,0.05,z0,z1,fl);
  for(let f=0;f<=floors;f++){const y0=f*fh;
    if(f>=1){const L=(f-1)%2===0?lA:lB;const h0=zs,h1=zs+run;solid(x0,x1,y0-0.3,y0,z0,h0,fl);solid(x0,x1,y0-0.3,y0,h1,z1,fl);solid(x0,L[0],y0-0.3,y0,h0,h1,fl);solid(L[1],x1,y0-0.3,y0,h0,h1,fl);}
    if(f===floors)break;
    {const even=f%2===0;const L=even?lA:lB;if(even)addRamp('z',zs,zs+run,L[0],L[1],y0,y0+fh,vis);else addRamp('z',zs+run,zs,L[0],L[1],y0,y0+fh,vis);}
    const sides=[['z',z1,x0,x1],['z',z0,x0,x1],['x',x0,z0,z1],['x',x1,z0,z1]];
    sides.forEach(([ax,at,a0,a1],si)=>{const door=f===0&&doorSides.includes(si);const len=a1-a0;
      const seg=(s0,s1,yy0,yy1)=>{if(s1-s0<0.05)return;if(ax==='z')solid(s0,s1,yy0,yy1,at-t/2,at+t/2,wl);else solid(at-t/2,at+t/2,yy0,yy1,s0,s1,wl);};
      if(door){const m=(a0+a1)/2;seg(a0,m-1.2,y0,y0+fh);seg(m+1.2,a1,y0,y0+fh);seg(m-1.2,m+1.2,y0+3,y0+fh);
        const sgn=(si===0||si===3)?1:-1;const out=ax==='z'?{x:m,z:at+1.6*sgn}:{x:at+1.6*sgn,z:m},inn=ax==='z'?{x:m,z:at-1.8*sgn}:{x:at-1.8*sgn,z:m};bd.doors.push({out,inn});}
      else{seg(a0,a1,y0,y0+1.1);seg(a0,a1,y0+2.6,y0+fh);const nW=Math.max(1,Math.floor(len/4.2));const gap=len/nW;
        for(let k=0;k<=nW;k++){const c=a0+k*gap;seg(Math.max(a0,c-(k===0||k===nW?0:0.7)),Math.min(a1,c+(k===0||k===nW?0.6:0.7)),y0+1.1,y0+2.6);}}});
    for(let k=0;k<4;k++){const sx=rand(lB[1]+1,x1-1.2),sz=rand(z0+1.2,z1-1.2);if(sx<x1-1)bd.lootSpots.push({x:sx,z:sz,y:y0});}
    bd.chestSpots.push({x:x1-1.3,z:rand(z0+1.6,z1-1.6),y:y0});}
  const top=floors*fh;for(const [ax,at,a0,a1] of [['z',z1,x0,x1],['z',z0,x0,x1],['x',x0,z0,z1],['x',x1,z0,z1]]){if(ax==='z')solid(a0,a1,top,top+1,at-t/2,at+t/2,wl);else solid(at-t/2,at+t/2,top,top+1,a0,a1,wl);}
  B.add(new T.Mesh(mergeBoxes(wl),M(col)));B.add(new T.Mesh(mergeBoxes(fl),M(0xd9d4cb)));B.add(edgeLines(wl.concat(fl)));for(const v of vis)B.add(v);
  world.blds.push(bd);return bd;}
// instanced decor
const inst={};function instAdd(key,geo,mat,x,y,z,s,ry){(inst[key]=inst[key]||{geo,mat,list:[]}).list.push([x,y,z,s,ry||0]);}
function instBuild(B){for(const k in inst){const I=inst[k];const m=new T.InstancedMesh(I.geo,I.mat,I.list.length);const o=new T.Object3D();
  I.list.forEach(([x,y,z,s,ry],i)=>{o.position.set(x,y,z);o.scale.setScalar(s);o.rotation.set(0,ry,0);o.updateMatrix();m.setMatrixAt(i,o.matrix);});B.add(m);}
  for(const k in inst)delete inst[k];}
function tree(x,z,s=1,palm){if(palm){instAdd('palmT',cyl(0.25,0.4,7,6),M(0x9a6a3a),x,3.5*s,z,s);instAdd('palmL',G('palmL',()=>new T.ConeGeometry(2.6,1.2,7)),M(0x3d9e4a),x,7*s,z,s,rand(0,3));}
  else{instAdd('trT',cyl(0.35,0.5,3,7),M(0x7a5232),x,1.5*s,z,s);instAdd('trC',sph(2.2,10,8),M(0x3d9e4a),x,4.2*s,z,s);instAdd('trC2',sph(1.5,9,7),M(0x58c463),x+0.8*s,5.2*s,z+0.3,s);}
  solid(x-0.45*s,x+0.45*s,0,palm?7*s:4*s,z-0.45*s,z+0.45*s,null,'wood');}
function rock(x,z,s){instAdd('rock',G('rock',()=>new T.DodecahedronGeometry(1,0)),M(0x8d8f99),x,s*0.6,z,s*1.2,rand(0,3));solid(x-s*1.1,x+s*1.1,0,s*1.4,z-s*1.1,z+s*1.1,null,'brick');}
function crate(B,x,z,w,h,d,col){const b=solid(x-w/2,x+w/2,0,h,z-d/2,z+d/2,null,'metal');B.add(outline(mesh(box(w,h,d),M(col),x,h/2,z),0.04));return b;}
function car(B,x,z,rot){const g=add(B,new T.Group());g.position.set(x,0,z);g.rotation.y=rot;const c=pick([0xe63946,0x2a9df4,0x34c759,0xffd23f,0xf1f1f1]);
  add(g,outline(mesh(box(2,0.9,4.2),M(c),0,0.75,0),0.04));add(g,mesh(box(1.7,0.7,2),M(0x2b4058),0,1.5,-0.2));const w=Math.abs(Math.sin(rot))>0.5;solid(x-(w?2.1:1),x+(w?2.1:1),0,1.85,z-(w?1:2.1),z+(w?1:2.1),null,'metal');}
function silo(B,x,z){B.add(outline(mesh(cyl(2.5,2.5,12,16),M(0xd9d4cb),x,6,z),0.05));B.add(mesh(sph(2.5,16,8),M(0xb8c0cc),x,12,z));solid(x-2.2,x+2.2,0,12,z-2.2,z+2.2,null,'metal');}
function chimney(B,x,z){B.add(outline(mesh(cyl(1,1.3,18,12),M(0xa34a3a),x,9,z),0.05));solid(x-1.1,x+1.1,0,18,z-1.1,z+1.1);}
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
function buildIsland(seed){const _r=Math.random;Math.random=mulberry(seed|0);try{buildIslandInner();}finally{Math.random=_r;}world.loot.forEach((l,i)=>l.id=i);world.lootSeq=world.loot.length;}
function buildIslandInner(){
  boxes=[];ramps=[];grid=new Map();world={g:new T.Group(),blds:[],chests:[],loot:[],builds:new Map()};const B=world.g;
  // ground texture
  const gt=cvs(2048,2048,(x,w,h)=>{const S=w/640,P=v=>(v+320)*S;x.fillStyle='#3d8ee0';x.fillRect(0,0,w,h);
    x.beginPath();for(let i=0;i<=200;i++){const t=i/200*Math.PI*2,r=ISL(t)+10;x.lineTo(P(Math.cos(t)*r),P(Math.sin(t)*r));}x.fillStyle='#e9d9a8';x.fill();
    x.beginPath();for(let i=0;i<=200;i++){const t=i/200*Math.PI*2,r=ISL(t)-2;x.lineTo(P(Math.cos(t)*r),P(Math.sin(t)*r));}x.fillStyle='#74b356';x.fill();
    for(let i=0;i<9000;i++){x.fillStyle=`rgba(${40+Math.random()*40|0},${110+Math.random()*60|0},${40+Math.random()*30|0},.35)`;x.fillRect(Math.random()*w,Math.random()*h,4,4);}
    x.fillStyle='#e6c98a';x.beginPath();x.arc(P(160),P(140),75*S,0,7);x.fill();
    x.fillStyle='#c7a24a';for(let k=0;k<6;k++)x.fillRect(P(-230+k*14),P(5),10*S,70*S);
    x.fillStyle='#4aa3e8';x.beginPath();x.ellipse(P(-70),P(170),30*S,18*S,0,0,7);x.fill();
    x.fillStyle='#c9c4ba';for(const p of POIS){if(p.k==='lake'||p.k==='farm'||p.k==='desert')continue;x.fillRect(P(p.x-34),P(p.z-34),68*S,68*S);}
    x.strokeStyle='#55585f';x.lineWidth=9*S;x.lineCap='round';for(const p of POIS){if(p.k==='towers')continue;x.beginPath();x.moveTo(P(0),P(-10));x.lineTo(P(p.x),P(p.z));x.stroke();}
    x.strokeStyle='#ffe066';x.lineWidth=1*S;x.setLineDash([4*S,4*S]);for(const p of POIS){if(p.k==='towers')continue;x.beginPath();x.moveTo(P(0),P(-10));x.lineTo(P(p.x),P(p.z));x.stroke();}});
  world.mapTex=gt;
  const ground=new T.Mesh(G('gnd2',()=>{const p=new T.PlaneGeometry(640,640);p.rotateX(-Math.PI/2);return p;}),new T.MeshToonMaterial({map:gt,gradientMap:AV.GRAD}));B.add(ground);
  const sea=new T.Mesh(G('sea',()=>{const p=new T.PlaneGeometry(3000,3000);p.rotateX(-Math.PI/2);return p;}),M(0x3d8ee0));sea.position.y=-0.08;B.add(sea);
  solid(-1500,1500,-5,0,-1500,1500,null,'none');
  const near=(x,z,m)=>POIS.some(p=>Math.hypot(p.x-x,p.z-z)<m)||world.blds.some(b=>x>b.x0-4&&x<b.x1+4&&z>b.z0-4&&z<b.z1+4);
  for(const p of POIS){const X=p.x,Z=p.z;let i=0;
    if(p.k==='towers'){for(const [dx,dz,w,d,f] of [[0,0,14,14,6],[-24,-22,12,14,5],[24,-20,14,12,4],[-24,22,14,12,4],[22,24,12,14,5],[0,-30,16,10,2],[0,30,16,10,3],[-30,0,10,16,3],[30,0,10,16,4]])building(B,X+dx,Z+dz,w,d,f,BLD_COL[i++%10]);}
    else if(p.k==='desert'){for(let k=0;k<9;k++){const a=k/9*Math.PI*2,r=k%2?26:14;building(B,X+Math.cos(a)*r,Z+Math.sin(a)*r,10,10,k%3?1:2,pick([0xe9c46a,0xf4a261,0xd4a373]));}for(let k=0;k<24;k++){const x=X+rand(-60,60),z=Z+rand(-60,60);if(!near(x,z,0)&&inIsland(x,z,8))tree(x,z,rand(0.9,1.2),true);}}
    else if(p.k==='farm'){building(B,X,Z,22,16,1,0xc0392b,7);building(B,X+30,Z-20,10,10,2,0xf4a261);building(B,X-28,Z+22,10,10,2,0xe9c46a);silo(B,X+16,Z+18);silo(B,X+22,Z+12);}
    else if(p.k==='harbor'){building(B,X-22,Z,20,14,1,0x5c80bc,7);building(B,X+20,Z+6,18,12,1,0x4d908e,7);building(B,X,Z+28,10,10,3,0x7a7395);
      for(let k=0;k<14;k++)crate(B,X+rand(-40,40),Z-22+rand(-10,8),6,2.6,2.6,pick([0xe63946,0x2a9df4,0x34c759,0xff9f1c]));}
    else if(p.k==='suburb'){for(let a=0;a<3;a++)for(let b=0;b<3;b++)if(a!==1||b!==1)building(B,X-30+a*30,Z-30+b*30,10,10,2,BLD_COL[(a*3+b)%10]);building(B,X,Z,12,12,3,0x2a9d8f);}
    else if(p.k==='lake'){for(let k=0;k<7;k++){const a=k/7*Math.PI*2;building(B,X+Math.cos(a)*44,Z+25+Math.sin(a)*32,8,8,1,0x8a5a2b,4);}}
    else if(p.k==='factory'){building(B,X,Z,30,20,1,0x9aa0ab,8);building(B,X+30,Z+20,14,12,2,0x7a7395);building(B,X-28,Z+22,12,12,3,0xb56576);chimney(B,X+8,Z-14);chimney(B,X-8,Z-14);}
    else if(p.k==='junk'){for(let k=0;k<26;k++){const x=X+rand(-34,34),z=Z+rand(-30,30);if(!near(x,z,0)||Math.hypot(x-X,z-Z)<40){const h=pick([1.6,3.2,4.8]);crate(B,x,z,4,h,2.2,pick([0x8a5a3a,0x9aa0ab,0xb56576,0x5a6270]));}}building(B,X,Z-34,12,10,2,0x8a5a3a);}
    else if(p.k==='plaza'){for(const [dx,dz,w,d,f] of [[-16,-14,12,10,2],[16,-14,12,10,1],[-16,14,12,10,1],[16,14,12,10,2],[0,0,10,10,3]])building(B,X+dx,Z+dz,w,d,f,BLD_COL[i++%10]);}}
  // scattered houses & nature
  for(let k=0;k<14;k++){const a=rand(0,Math.PI*2),r=rand(60,230);const x=Math.cos(a)*r,z=Math.sin(a)*r;if(near(x,z,55)||!inIsland(x,z,20))continue;building(B,x,z,10,10,2,BLD_COL[k%10]);}
  for(let k=0;k<320;k++){const x=rand(-280,280),z=rand(-280,280);if(!inIsland(x,z,6)||near(x,z,40)||Math.hypot(x+70,z-170)<34)continue;if(k%6===0)rock(x,z,rand(1,2));else tree(x,z,rand(0.9,1.35));}
  for(let k=0;k<30;k++){const p=pick(POIS);const x=p.x+rand(-40,40),z=p.z+rand(-40,40);if(near(x,z,0)||!inIsland(x,z,6)||p.k==='lake')continue;car(B,x,z,pick([0,Math.PI/2]));}
  instBuild(B);
  placeVans();
  // water for the lake (visual)
  const lake=new T.Mesh(G('lake',()=>{const c=new T.CircleGeometry(1,40);c.rotateX(-Math.PI/2);return c;}),new T.MeshBasicMaterial({color:0x4aa3e8,transparent:true,opacity:0.85}));lake.scale.set(30,1,18);lake.position.set(-70,0.07,170);B.add(lake);
  // loot data (visuals stream in near the player)
  for(const b of world.blds){for(const s of b.chestSpots)if(Math.random()<0.7)world.chests.push({x:s.x,y:s.y,z:s.z,open:false,g:null});for(const s of b.lootSpots)if(Math.random()<0.35)world.loot.push({it:Math.random()<0.7?rollGun(false):rollHeal(),x:s.x,y:s.y,z:s.z,g:null,t:rand(0,6)});}
  for(let k=0;k<80;k++){const x=rand(-250,250),z=rand(-250,250);if(!inIsland(x,z,10)||world.blds.some(b=>x>b.x0-1&&x<b.x1+1&&z>b.z0-1&&z<b.z1+1))continue;world.loot.push({it:Math.random()<0.6?rollGun(false):rollHeal(),x,y:0,z,g:null,t:0});}
  // poi signs
  for(const p of POIS){const c=cvs(512,96,(x,w,h)=>{x.fillStyle='rgba(27,21,48,.85)';x.fillRect(0,0,w,h);x.font='bold 56px Fredoka, Arial';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#ffd23f';x.fillText(p.n,w/2,h/2+4);});
    for(const fl of [0,Math.PI]){const s=new T.Mesh(new T.PlaneGeometry(14,2.6),new T.MeshBasicMaterial({map:c}));s.position.set(p.x+38+Math.cos(Math.PI/4)*0.03*(fl?-1:1),4,p.z+38-Math.sin(Math.PI/4)*0.03*(fl?-1:1));s.rotation.y=Math.PI/4+fl;B.add(s);}B.add(mesh(box(0.4,3,0.4),M(0x333344),p.x+38,1.5,p.z+38));}
  scene.add(B);}
// streamed loot visuals
const chestMat=M(0x9b6a2f),chestGold=MB(0xffd23f);
function chestVisual(c){const g=new T.Group();g.position.set(c.x,c.y,c.z);g.rotation.y=Math.PI/2;add(g,outline(mesh(box(1.1,0.6,0.7),chestMat,0,0.3,0),0.03));
  const lid=add(g,new T.Group());lid.position.set(0,0.6,0.35);add(lid,outline(mesh(box(1.1,0.25,0.7),chestMat,0,0.12,-0.35),0.03));add(g,mesh(box(1.14,0.1,0.74),chestGold,0,0.58,0));
  if(c.open)lid.rotation.x=-1.9;else{const gl=add(g,mesh(sph(0.9,10,8),new T.MeshBasicMaterial({color:0xffe066,transparent:true,opacity:0.18,depthWrite:false})));gl.position.y=0.5;c.glow=gl;}c.lid=lid;return g;}
function itemVisual(it){const g=new T.Group();if(it.kind==='gun'){const m=gunModel(it.type,it.rar);m.rotation.y=Math.PI/2;m.position.x=m.userData.len/2;m.position.y=0.55;g.add(m);}
  else{const c=it.type==='shield'||it.type==='minishield'?0x3f8bff:it.type==='medkit'?0xffffff:0xf2e0c0;add(g,outline(mesh(it.type==='shield'?cyl(0.2,0.25,0.5,12):box(0.4,0.32,0.4),M(c),0,0.5,0),0.02));}
  const r=it.kind==='gun'?it.rar:2;const ring=add(g,new T.Mesh(G('ring',()=>{const t=new T.RingGeometry(0.5,0.68,20);t.rotateX(-Math.PI/2);return t;}),new T.MeshBasicMaterial({color:RAR[r].c,transparent:true,opacity:0.7,side:T.DoubleSide})));ring.position.y=0.05;
  add(g,mesh(cyl(0.05,0.05,2,6),new T.MeshBasicMaterial({color:RAR[r].c,transparent:true,opacity:0.35}),0,1.2,0));return g;}
function dropItem(it,x,y,z,id){if(!it)return;if(id==null)id=world.lootSeq++;const l={id,it,x,y,z,g:null,t:0};world.loot.push(l);ev({k:'la',id,it,x:+x.toFixed(2),y:+y.toFixed(2),z:+z.toFixed(2)});return l;}
function removeLoot(l){ev({k:'lr',id:l.id});if(l.g)world.g.remove(l.g);const i=world.loot.indexOf(l);if(i>=0)world.loot.splice(i,1);}
let streamT=0;
function streamLoot(dt){streamT-=dt;if(streamT>0||!world)return;streamT=0.4;const c=focus();if(!c)return;const R2=75*75;
  for(const ch of world.chests){const n=(ch.x-c.x)**2+(ch.z-c.z)**2<R2;if(n&&!ch.g){ch.g=chestVisual(ch);world.g.add(ch.g);}else if(!n&&ch.g){world.g.remove(ch.g);ch.g=null;}}
  for(const l of world.loot){const n=(l.x-c.x)**2+(l.z-c.z)**2<R2*0.6;if(n&&!l.g){l.g=itemVisual(l.it);l.g.position.set(l.x,l.y,l.z);world.g.add(l.g);}else if(!n&&l.g){world.g.remove(l.g);l.g=null;}}}

// ---------------- raycast ----------------
const tmpB=[];
function rayBoxes(ox,oy,oz,dx,dy,dz,maxT){let best=maxT,hit=null;const ex=ox+dx*maxT,ez=oz+dz*maxT;
  stamp++;const i0=Math.floor(Math.min(ox,ex)/CELL),i1=Math.floor(Math.max(ox,ex)/CELL),j0=Math.floor(Math.min(oz,ez)/CELL),j1=Math.floor(Math.max(oz,ez)/CELL);const ix=1/dx,iy=1/dy,iz=1/dz;
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const a=grid.get(ck(i,j));if(!a)continue;
    for(const b of a){if(b.s===stamp||b.dead)continue;b.s=stamp;let t1=(b.x0-ox)*ix,t2=(b.x1-ox)*ix;let tmin=Math.min(t1,t2),tmax=Math.max(t1,t2);
      t1=(b.y0-oy)*iy;t2=(b.y1-oy)*iy;tmin=Math.max(tmin,Math.min(t1,t2));tmax=Math.min(tmax,Math.max(t1,t2));t1=(b.z0-oz)*iz;t2=(b.z1-oz)*iz;tmin=Math.max(tmin,Math.min(t1,t2));tmax=Math.min(tmax,Math.max(t1,t2));
      if(tmax>=Math.max(0,tmin)&&tmin<best&&tmin>0){best=tmin;hit=b;}}}return {t:best,b:hit};}
function raySphere(ox,oy,oz,dx,dy,dz,cx,cy,cz,r){const lx=cx-ox,ly=cy-oy,lz=cz-oz;const tc=lx*dx+ly*dy+lz*dz;if(tc<0)return -1;const d2=lx*lx+ly*ly+lz*lz-tc*tc;if(d2>r*r)return -1;return tc-Math.sqrt(r*r-d2);}
function rayPlayers(ox,oy,oz,dx,dy,dz,maxT,shooter){let best=maxT,hp=null,head=false;
  for(const p of players){if(p===shooter||!p.alive||p.inShip||(shooter&&p.team===shooter.team))continue;const lx=p.x-ox,lz=p.z-oz;const tc=lx*dx+lz*dz;if(tc<-1||tc>best+1)continue;
    const parts=p.downed?[[0.45,0.5,false]]:[[1.72,0.3,true],[1.15,0.44,false],[0.55,0.4,false]];
    for(const [h,r,hd] of parts){const t=raySphere(ox,oy,oz,dx,dy,dz,p.x,p.y+h,p.z,r);if(t>0&&t<best){best=t;hp=p;head=hd;}}}return {t:best,p:hp,head};}
function los(a,b){const ox=a.x,oy=a.y+1.6,oz=a.z,tx=b.x-ox,ty=b.y+(b.downed?0.4:1.3)-oy,tz=b.z-oz;const L=Math.hypot(tx,ty,tz);if(L<0.01)return true;return !rayBoxes(ox,oy,oz,tx/L,ty/L,tz/L,L).b;}

// ---------------- building ----------------
const MATS=['wood','brick','metal'],MAT_HP={wood:150,brick:250,metal:400},MAT_COL={wood:0xc8915a,brick:0xb5543a,metal:0x9aa3ad};
const ghostMat=new T.MeshBasicMaterial({color:0x5ee0ff,transparent:true,opacity:0.35,depthWrite:false});
function pieceSpec(p,kind,yaw,pitch){const C=4;const fx=-Math.sin(yaw),fz=-Math.cos(yaw);const ax=Math.abs(fx)>Math.abs(fz)?'x':'z';const dirS=ax==='x'?Math.sign(fx):Math.sign(fz);
  const L=Math.max(0,Math.round((p.y-0.3)/C))+(kind!=='ramp'&&pitch>0.55?1:0);
  if(kind==='wall'){const ci=Math.floor(p.x/C),cj=Math.floor(p.z/C);let ex,ez;if(ax==='x'){ex=(ci+(dirS>0?1:0))*C;ez=cj*C;}else{ex=ci*C;ez=(cj+(dirS>0?1:0))*C;}return {kind,ax,ex,ez,L,key:'w'+ax+ex+':'+ez+':'+L};}
  const tx=p.x+fx*3,tz=p.z+fz*3;const ci=Math.floor(tx/C),cj=Math.floor(tz/C);
  if(kind==='floor'){const Lf=Math.max(0,Math.round((p.y)/C))+(pitch>0.35?1:0);return {kind,ci,cj,L:Lf,key:'f'+ci+':'+cj+':'+Lf};}
  return {kind,ci,cj,L,ax,dirS,key:'r'+ci+':'+cj+':'+L};}
function pieceBoxes(s){const C=4,y=s.L*C;if(s.kind==='wall')return s.ax==='x'?[s.ex-0.15,s.ex+0.15,y,y+C,s.ez,s.ez+C]:[s.ex,s.ex+C,y,y+C,s.ez-0.15,s.ez+0.15];
  if(s.kind==='floor')return [s.ci*C,s.ci*C+C,y-0.25,y+0.05,s.cj*C,s.cj*C+C];return null;}
function placePiece(p,s,mat){if(world.builds.has(s.key))return false;if((p.mats[mat]|0)<10)return false;p.mats[mat]-=10;addPiece(s,mat);ev({k:'ba',s,mat});sfx('build',p);return true;}
function addPiece(s,mat){if(world.builds.has(s.key))return;const C=4;
  const piece={key:s.key,kind:s.kind,hp:MAT_HP[mat]*0.6,max:MAT_HP[mat],mat,grow:0};let m;
  if(s.kind==='ramp'){const x0=s.ci*C,z0=s.cj*C,y=s.L*C;let r;
    if(s.ax==='z'){const lo=s.dirS<0?z0+C:z0,hi=s.dirS<0?z0:z0+C;r={axis:'z',lo,hi,c0:x0,c1:x0+C,yLow:y,yHigh:y+C};}
    else{const lo=s.dirS<0?x0+C:x0,hi=s.dirS<0?x0:x0+C;r={axis:'x',lo,hi,c0:z0,c1:z0+C,yLow:y,yHigh:y+C};}
    ramps.push(r);piece.r=r;m=rampMesh(r,M(MAT_COL[mat]));piece.b=solid(x0+1.4,x0+2.6,y,y+1.4,z0+1.4,z0+2.6,null,'build');piece.b.y1=y+0.6;piece.b.build=piece;}
  else{const bb=pieceBoxes(s);piece.b=solid(bb[0],bb[1],bb[2],bb[3],bb[4],bb[5],null,'build');piece.b.build=piece;m=new T.Mesh(box(bb[1]-bb[0],bb[3]-bb[2],bb[5]-bb[4]),M(MAT_COL[mat]));m.position.set((bb[0]+bb[1])/2,(bb[2]+bb[3])/2,(bb[4]+bb[5])/2);outline(m,0.03);}
  piece.m=m;world.g.add(m);world.builds.set(s.key,piece);return piece;}
function damageBuild(piece,d){piece.hp-=d;if(piece.hp<=0){ev({k:'bd',key:piece.key});destroyPiece(piece);}}
function destroyPiece(piece){{piece.b.dead=true;if(piece.r)piece.r.dead=true;world.g.remove(piece.m);world.builds.delete(piece.key);
    for(let i=0;i<6;i++){const c=piece.m.position;const m=mesh(fxGeo,M(MAT_COL[piece.mat]),c.x+rand(-1.5,1.5),c.y+rand(-1,1),c.z+rand(-1.5,1.5));scene.add(m);fx.push({m,vx:rand(-2,2),vy:rand(1,4),vz:rand(-2,2),life:0.7});}}}
let ghost=null;

// ---------------- players ----------------
const BOT_PRE=['Speedy','Jelly','Turbo','Noodle','Bubble','Dash','Wobble','Zoom','Pogo','Rally','Nova','Hype','Kick','Taco','Rocket','Blip','Sir','Lil','Big','Mega','Ultra','Sneaky','Lucky','Frosty','Sunny','Shadow','Pixel','Cosmic','Ninja','Captain'];
const BOT_SUF=['Mike','Jam','Boss','Zoe','Ty','Nate','Bea','Dre','Wes','KJ','Quinn','Marz','Benny','Pete','Rae','Nia','Gizmo','Hank','Riz','Bloop','Max','Lex','Jojo','Remy','Kai','Ace','Vee','Sol','Dex','Ollie'];
let players=[],me=null,teamSize=1,buildMode=true;
function botAvatar(){if(Math.random()<0.55){const s=pick(SKINS);return {av:s.av,ex:s.ex,sid:s.id};}const O=AV.OPTIONS,I=AV.ITEMS;
  return {av:{skin:pick(O.skin),hairStyle:pick(O.hairStyle)[0],hairColor:pick(O.hairColor),face:pick(O.face)[0],glasses:Math.random()<0.2?'black':'none',build:pick(O.build)[0],shoes:pick(O.shoes),shirt:pick(I.shirt).id,pants:pick(I.pants).id,hat:Math.random()<0.3?pick(I.hat).id:'none'},ex:[]};}
function makeFig(av,ex,glider,o){const ch=AV.build(av,{lite:!!o.lite});if(ex&&ex.length)skinExtras(ch,ex);const g=new T.Group();g.add(ch.root);ch.root.scale.setScalar(0.82);
  const gun=add(ch.body,new T.Group());gun.position.set(0.14,0.6,-0.4);const gl=gliderMesh(glider);gl.position.y=3.0;gl.visible=false;g.add(gl);
  let tag=null;if(o.name){const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');x.font='bold 30px Fredoka, Arial';x.textAlign='center';x.textBaseline='middle';x.lineWidth=7;x.strokeStyle='rgba(20,16,40,.9)';x.strokeText(o.name,128,34);x.fillStyle=o.mate?'#5ee0ff':'#fff';x.fillText(o.name,128,34);
    tag=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthWrite:false,depthTest:!o.mate,transparent:true}));tag.scale.set(2,0.5,1);tag.position.y=2.3;g.add(tag);}
  return {g,ch,gun,gl,tag,gunKey:''};}
function makePlayer(isMe,name,look,team,tier,cos){const mate=!isMe&&team===0;const f=makeFig(look.av,look.ex,cos.glider,{lite:!isMe,name:isMe?null:name,mate});
  return {isMe,human:isMe&&!AUTO,remote:false,look,name,team,f,cos,x:0,y:120,z:0,vx:0,vy:0,vz:0,yaw:0,pitch:0,hp:100,sh:0,alive:true,downed:false,reviveT:0,inShip:true,mode:'ship',ground:null,wasGround:false,
    slots:[null,null,null,null,null],cur:-1,cd:0,reloadT:0,useT:0,useItem:null,phase:0,t:rand(0,9),kills:0,place:0,lastHit:null,deadT:0,stormT:0,aim:false,firedHeld:false,swingT:0,
    mats:{wood:50,brick:0,metal:0},buildCd:0,hurtT:0,
    ai:{tier,react:tier===0?0.3:tier===1?0.45:0.7,aimErr:tier===0?0.03:tier===1?0.05:0.075,think:rand(0,0.3),target:null,seenT:0,path:[],goal:null,dropAt:null,lootT:0,strafe:1,strafeT:0,stuck:0,lastX:0,lastZ:0,side:0,sideT:0,burst:0,ignore:new Set()}};}
const PR=0.42,PH=1.8,GRAV=-24,RUN=6.2,JUMPV=7.6;
const cur=p=>p.cur>=0?p.slots[p.cur]:null;
function stepPhys(p,dt,ix,iz,jump){const grounded=!!p.ground;
  if(p.mode==='ground'){const slow=p.downed?0.28:p.useT>0?0.45:p.aim?0.7:1;const spd=RUN*slow;const a=(grounded?40:10)*dt;p.vx+=clamp(ix*spd-p.vx,-a,a);p.vz+=clamp(iz*spd-p.vz,-a,a);if(jump&&grounded&&!p.downed){p.vy=JUMPV;p.ground=null;}p.vy=Math.max(-40,p.vy+GRAV*dt);}
  else if(p.mode==='sky'){const a=30*dt;p.vx+=clamp(ix*24-p.vx,-a,a);p.vz+=clamp(iz*24-p.vz,-a,a);p.vy=Math.max(-40,p.vy+GRAV*dt);if(p.y<45+groundUnder(p)){p.mode='glide';if(p.isMe)sfx('glide');}}
  else if(p.mode==='glide'){const a=14*dt;p.vx+=clamp(ix*14-p.vx,-a,a);p.vz+=clamp(iz*14-p.vz,-a,a);p.vy+=clamp(-7-p.vy,-30*dt,30*dt);}
  const prevY=p.y;p.wasGround=!!p.ground;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.ground=null;
  for(const b of nearBoxes(p.x,p.z,PR+1,tmpB)){const cx=clamp(p.x,b.x0,b.x1),cz=clamp(p.z,b.z0,b.z1);const dx=p.x-cx,dz=p.z-cz,d2=dx*dx+dz*dz;if(d2>=PR*PR)continue;const top=b.y1;
    if(p.vy<=0.01&&p.y<=top+0.02&&(prevY>=top-0.12||(p.wasGround&&p.y>=top-0.5))){p.y=top;p.vy=0;p.ground=b;continue;}
    if(p.y>=top||p.y+PH<=b.y0)continue;if(p.vy>0&&prevY+PH<=b.y0+0.12){p.y=b.y0-PH;p.vy=0;continue;}
    if(d2>1e-8){const d=Math.sqrt(d2),nx=dx/d,nz=dz/d;p.x+=nx*(PR-d);p.z+=nz*(PR-d);const vn=p.vx*nx+p.vz*nz;if(vn<0){p.vx-=vn*nx;p.vz-=vn*nz;}}
    else{const o=[p.x-b.x0,b.x1-p.x,p.z-b.z0,b.z1-p.z];const m=Math.min(...o);if(m===o[0])p.x=b.x0-PR;else if(m===o[1])p.x=b.x1+PR;else if(m===o[2])p.z=b.z0-PR;else p.z=b.z1+PR;}}
  for(const r of ramps){const h=rampH(r,p.x,p.z);if(h==null)continue;if(p.vy<=0.01&&p.y<=h+0.05&&prevY>=h-0.7){p.y=h;p.vy=0;p.ground=r;}}
  if(p.ground&&p.mode!=='ground'){p.mode='ground';p.f.gl.visible=false;if(p.isMe)sfx('land');}
  if(state==='warmup'&&SP){const dx=p.x-SP.x,dz=p.z-SP.z,r=Math.hypot(dx,dz),lim=SP.r-0.7;if(r>lim){p.x=SP.x+dx/r*lim;p.z=SP.z+dz/r*lim;}if(p.y<SP.y-25){p.x=SP.x;p.y=SP.y+1;p.z=SP.z;p.vx=p.vy=p.vz=0;}return;}
  const rr=Math.hypot(p.x,p.z),lim=ISL(Math.atan2(p.z,p.x))+30;if(rr>lim){p.x*=lim/rr;p.z*=lim/rr;}}
function groundUnder(p){let h=0;for(const b of nearBoxes(p.x,p.z,1,tmpB))if(p.x>=b.x0&&p.x<=b.x1&&p.z>=b.z0&&p.z<=b.z1&&b.y1<=p.y&&b.y1>h)h=b.y1;return h;}

// ---------------- combat ----------------
let feed=[];
const teamAlive=t=>players.some(p=>p.team===t&&p.alive);
const teamUp=t=>players.some(p=>p.team===t&&p.alive&&!p.downed);
function damage(p,amt,by,head,pt){if(!p.alive)return;if(by&&by.team===p.team&&by!==p)return;let a=amt;
  if(!p.downed&&p.sh>0){const s=Math.min(p.sh,a);p.sh-=s;a-=s;}p.hp-=a;p.lastHit=by;p.hurtT=0.6;
  if(by&&by.isMe&&SET.nums){dmgNum(pt,Math.round(amt),head);}if(by&&by.isMe){hitMarker(head);sfx(head?'headshot':'hit');}
  if(by&&by.remote)ev({k:'hit',to:by.pid,n:Math.round(amt),head,pt:[+pt.x.toFixed(2),+pt.y.toFixed(2),+pt.z.toFixed(2)]});
  if(p.isMe&&by)flashDamage(by);if(p.remote&&by)ev({k:'hurt',to:p.pid,x:by.x,z:by.z});
  if(p.hp<=0){if(!p.downed&&teamSize>1&&players.some(q=>q!==p&&q.team===p.team&&q.alive&&!q.downed)){p.downed=true;p.hp=100;p.sh=0;p.useT=0;p.reloadT=0;p.reviveT=0;
      addFeed(by&&by!==p?by.name+' knocked '+p.name:p.name+' was knocked',by&&by.isMe,p.team===0,by);bigP(p,'KNOCKED! Crawl to safety','#ff6b8b',2,'dead');if(by)bigP(by,'KNOCKED '+p.name.toUpperCase(),'#ffffff',1.4);}
    else kill(p,by);}}
function kill(p,by){if(!p.alive)return;p.alive=false;p.downed=false;p.hp=0;p.deadT=0;p.useT=0;
  for(const it of p.slots)if(it)dropItem(Object.assign({},it),p.x+rand(-1.2,1.2),p.y+0.05,p.z+rand(-1.2,1.2));p.slots=[null,null,null,null,null];
  if(by&&by!==p&&by.team!==p.team)by.kills++;
  addFeed(by&&by!==p?(by.name+' eliminated '+p.name):p.name+' was lost in the storm',by&&by.isMe,p.team===0,by);
  if(by&&by!==p)bigP(by,'ELIMINATED '+p.name.toUpperCase(),'#ffffff',1.5,'elim');
  // a team whose standing members are all gone is out
  if(!teamUp(p.team))for(const q of players)if(q.team===p.team&&q.alive){q.alive=false;q.downed=false;q.deadT=0;addFeed(q.name+' was eliminated',false,q.team===0);}
  if(!teamAlive(p.team)){const place=new Set(players.filter(q=>q.alive).map(q=>q.team)).size+1;for(const q of players)if(q.team===p.team)q.place=place;}
  if(p.isMe||(me&&!teamAlive(0)))onMeDead(by);checkWin();}
function fire(p,dir){const it=cur(p);if(!it||it.kind!=='gun'||p.reloadT>0||p.useT>0||!p.alive||p.downed)return false;const w=WEP[it.type];if(p.cd>0)return false;if(it.mag<=0){startReload(p);return false;}
  p.cd=1/w.rate;it.mag--;const fwd={x:-Math.sin(p.yaw),z:-Math.cos(p.yaw)},rt={x:Math.cos(p.yaw),z:-Math.sin(p.yaw)};const ox=p.x+fwd.x*0.5+rt.x*0.18,oy=p.y+1.32,oz=p.z+fwd.z*0.5+rt.z*0.18;
  const sp=(p.aim?w.aimSpread:w.spread)*(p.ground?1:1.8)*(Math.hypot(p.vx,p.vz)>1?1.25:1);const n=w.pellets||1;const trs=[];
  for(let k=0;k<n;k++){let dx=dir.x+rand(-1,1)*sp,dy=dir.y+rand(-1,1)*sp,dz=dir.z+rand(-1,1)*sp;const l=Math.hypot(dx,dy,dz);dx/=l;dy/=l;dz/=l;
    const rb=rayBoxes(ox,oy,oz,dx,dy,dz,w.range*2.2);const rp=rayPlayers(ox,oy,oz,dx,dy,dz,rb.t,p);const t=Math.min(rb.t,rp.t);const hx=ox+dx*t,hy=oy+dy*t,hz=oz+dz*t;
    if(rp.p){const fall=t>w.range?Math.max(0.35,1-(t-w.range)/w.range):1;damage(rp.p,w.dmg*RAR[it.rar].m*(rp.head?(it.type==='sniper'?2.5:1.75):1)*fall,p,rp.head,{x:hx,y:hy,z:hz});}
    else if(rb.b){if(rb.b.build)damageBuild(rb.b.build,w.dmg*(it.type==='pump'?0.6:1));impact(hx,hy,hz);}
    if(k<3&&near(p,90))tracer(ox,oy,oz,hx,hy,hz,it.type==='sniper');if(k<3&&NET.role==='host')trs.push([ox,oy,oz,hx,hy,hz].map(v=>+v.toFixed(2)));}
  if(NET.role==='host')ev({k:'sh',pid:p.pid,w:it.type,tr:trs});
  if(near(p,90))muzzle(p);sfx('shot_'+it.type,p);if(p.isMe)recoil+=it.type==='sniper'?0.06:it.type==='pump'?0.05:0.012;if(it.mag<=0&&!p.isMe)startReload(p);return true;}
const near=(p,d)=>{const c=focus();return c&&(p.x-c.x)**2+(p.z-c.z)**2<d*d;};
function swing(p){if(p.cd>0||p.downed||!p.alive)return;p.cd=0.5;p.swingT=0.3;sfx('swing',p);
  const fx=-Math.sin(p.yaw)*Math.cos(p.pitch),fy=Math.sin(p.pitch),fz=-Math.cos(p.yaw)*Math.cos(p.pitch);const ox=p.x,oy=p.y+1.3,oz=p.z;
  const rb=rayBoxes(ox,oy,oz,fx,fy,fz,2.8);const rp=rayPlayers(ox,oy,oz,fx,fy,fz,rb.t,p);
  if(rp.p){damage(rp.p,20,p,false,{x:ox+fx*rp.t,y:oy+fy*rp.t,z:oz+fz*rp.t});return;}
  if(rb.b){impact(ox+fx*rb.t,oy+fy*rb.t,oz+fz*rb.t);if(rb.b.build){damageBuild(rb.b.build,50);return;}const mat=rb.b.mat;if(mat&&mat!=='none'){const g=mat==='wood'?rand(8,14)|0:mat==='brick'?rand(6,11)|0:mat==='metal'?rand(5,9)|0:0;
      if(g&&buildMode){const k=MATS.includes(mat)?mat:'brick';p.mats[k]=Math.min(999,(p.mats[k]|0)+g);if(p.isMe){toast2('+'+g+' '+k);sfx('harvest');}}}}}
function startReload(p){const it=cur(p);if(!it||it.kind!=='gun'||p.reloadT>0||it.mag>=WEP[it.type].mag)return;p.reloadT=WEP[it.type].reload;if(p.isMe)sfx('reload');}
function startUse(p){const it=cur(p);if(!it||it.kind!=='heal'||p.useT>0||p.downed)return;const h=HEALS[it.type];
  if(h.hp&&p.hp>=h.max){toastP(p,'Health is already full for '+h.name);return;}if(h.sh&&p.sh>=h.max){toastP(p,'Shield is already full for '+h.name);return;}p.useT=h.time;p.useItem=it;}
function finishUse(p){const it=p.useItem;if(!it||it.count<=0)return;const h=HEALS[it.type];if(h.hp)p.hp=Math.max(p.hp,Math.min(h.max,p.hp+h.hp));if(h.sh)p.sh=Math.max(p.sh,Math.min(h.max,p.sh+h.sh));
  it.count--;if(it.count<=0){const i=p.slots.indexOf(it);if(i>=0)p.slots[i]=null;if(p.cur===i)p.cur=-1;}p.useItem=null;if(p.isMe)sfx('heal');}
function giveItem(p,it){if(it.kind==='heal'){const s=p.slots.find(q=>q&&q.kind==='heal'&&q.type===it.type&&q.count<HEALS[q.type].stack);if(s){const n=Math.min(it.count,HEALS[s.type].stack-s.count);s.count+=n;it.count-=n;if(it.count<=0)return true;}}
  const e=p.slots.indexOf(null);if(e>=0){p.slots[e]=it;return true;}return false;}
function openChest(p,c){if(c.open)return;c.open=true;ev({k:'ch',i:world.chests.indexOf(c)});if(c.lid)c.lid.rotation.x=-1.9;if(c.glow)c.glow.visible=false;sfx('chest',p);
  const items=[rollGun(true),rollHeal()];if(Math.random()<0.35)items.push(rollGun(false));items.forEach((it,i)=>dropItem(it,c.x+Math.cos(i*2.1+p.yaw)*1.3,c.y+0.05,c.z+Math.sin(i*2.1+p.yaw)*1.3));
  if(buildMode){p.mats.wood+=30;}if(p.isMe)matchXp+=10;}

// ---------------- effects ----------------
let fx=[];const fxGeo=new T.BoxGeometry(0.12,0.12,0.12);
function impact(x,y,z){if(!near({x,z},80))return;for(let i=0;i<3;i++){const m=mesh(fxGeo,MB(0xd9d4cb),x,y,z);scene.add(m);fx.push({m,vx:rand(-2,2),vy:rand(0,3),vz:rand(-2,2),life:0.35});}}
const tracerMat=new T.LineBasicMaterial({color:0xfff3a0,transparent:true,opacity:0.8});
function tracer(ax,ay,az,bx,by,bz,sn){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([ax,ay,az,bx,by,bz],3));const l=new T.Line(g,tracerMat.clone());scene.add(l);fx.push({m:l,line:true,life:sn?0.35:0.07});}
const flashMat=new T.MeshBasicMaterial({color:0xffe27a,transparent:true,opacity:0.9});
function muzzle(p){const fwd={x:-Math.sin(p.yaw),z:-Math.cos(p.yaw)};const m=mesh(sph(0.16,8,6),flashMat,p.x+fwd.x*1.3,p.y+1.33,p.z+fwd.z*1.3);scene.add(m);fx.push({m,life:0.05});}
function dmgNum(pt,n,head){const c=document.createElement('canvas');c.width=128;c.height=64;const x=c.getContext('2d');x.font='bold 46px Fredoka, Arial';x.textAlign='center';x.textBaseline='middle';x.lineWidth=7;x.strokeStyle='#1b1530';x.strokeText(n,64,34);x.fillStyle=head?'#ffd23f':'#ffffff';x.fillText(n,64,34);
  const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthTest:false,transparent:true}));s.position.set(pt.x+rand(-0.3,0.3),pt.y+0.3,pt.z);s.scale.set(1.2,0.6,1);s.renderOrder=999;scene.add(s);fx.push({m:s,vy:1.4,life:0.8,num:true});}
function trailPuff(p){const tr=TRAILS.find(t=>t.id===p.cos.trail)||TRAILS[0];const col=tr.c?pick(tr.c):new T.Color().setHSL((W.t*0.8)%1,0.9,0.6).getHex();
  for(const s of [-1,1]){const m=mesh(fxGeo,MB(col),p.x+Math.cos(p.yaw)*0.5*s,p.y+0.9,p.z-Math.sin(p.yaw)*0.5*s);m.scale.setScalar(rand(0.8,1.4));scene.add(m);fx.push({m,vx:0,vy:2,vz:0,life:0.7,trail:true});}}
function updateFx(dt){for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.life-=dt;
    if(f.line)f.m.material.opacity=Math.max(0,f.life*10);else if(f.num){f.m.position.y+=f.vy*dt;f.m.material.opacity=Math.min(1,f.life*2.5);}
    else if(f.trail){f.m.position.y+=f.vy*dt;f.m.scale.multiplyScalar(0.985);}else if(f.vx!==undefined){f.vy-=12*dt;f.m.position.x+=f.vx*dt;f.m.position.y+=f.vy*dt;f.m.position.z+=f.vz*dt;}
    if(f.life<=0){scene.remove(f.m);if(f.line){f.m.geometry.dispose();f.m.material.dispose();}if(f.num){f.m.material.map.dispose();f.m.material.dispose();}fx.splice(i,1);}}}

// ---------------- storm ----------------
let storm=null;
const STORM=[{wait:60,shrink:50,r:170,dps:1},{wait:45,shrink:40,r:100,dps:2},{wait:35,shrink:30,r:55,dps:4},{wait:30,shrink:25,r:25,dps:7},{wait:20,shrink:20,r:8,dps:10},{wait:15,shrink:20,r:0,dps:15}];
const stormTex=cvs(128,128,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(180,90,255,0.0)');g.addColorStop(0.5,'rgba(170,70,255,0.55)');g.addColorStop(1,'rgba(120,40,220,0.8)');x.fillStyle=g;x.fillRect(0,0,w,h);});
stormTex.wrapS=T.RepeatWrapping;stormTex.repeat.set(16,1);
function initStorm(){const wall=new T.Mesh(new T.CylinderGeometry(1,1,220,72,1,true),new T.MeshBasicMaterial({map:stormTex,transparent:true,side:T.DoubleSide,depthWrite:false}));wall.position.y=90;scene.add(wall);
  storm={cx:0,cz:0,r:320,fromR:320,fromX:0,fromZ:0,phase:0,stage:'wait',t:STORM[0].wait,nx:rand(-60,60),nz:rand(-60,60),nr:STORM[0].r,wall,dps:1};}
function updateStorm(dt){const S=storm,ph=STORM[S.phase];S.t-=dt;
  if(S.stage==='wait'){if(S.t<=0){S.stage='shrink';S.t=ph.shrink;S.fromR=S.r;S.fromX=S.cx;S.fromZ=S.cz;big('THE STORM IS CLOSING IN','#d08bff',2);sfx('storm');ev({k:'big',to:-1,text:'THE STORM IS CLOSING IN',col:'#d08bff',d:2,s:'storm'});}}
  else{const k=1-Math.max(0,S.t)/ph.shrink;S.r=S.fromR+(S.nr-S.fromR)*k;S.cx=S.fromX+(S.nx-S.fromX)*k;S.cz=S.fromZ+(S.nz-S.fromZ)*k;
    if(S.t<=0){S.dps=ph.dps;if(S.phase<STORM.length-1){S.phase++;const n=STORM[S.phase];S.stage='wait';S.t=n.wait;const off=Math.max(0,S.r-n.r);const a=rand(0,Math.PI*2),d=rand(0,off*0.8);S.nx=S.cx+Math.cos(a)*d;S.nz=S.cz+Math.sin(a)*d;S.nr=n.r;}else{S.stage='wait';S.t=9999;}}}
  S.wall.scale.set(Math.max(0.5,S.r),1,Math.max(0.5,S.r));S.wall.position.x=S.cx;S.wall.position.z=S.cz;stormTex.offset.x+=dt*0.02;
  for(const p of players){if(!p.alive||p.inShip)continue;const out=(p.x-S.cx)**2+(p.z-S.cz)**2>S.r*S.r;p.inStorm=out;if(out){p.stormT+=dt;if(p.stormT>=1){p.stormT-=1;damage(p,S.dps+Math.max(0,S.phase-1),null,false,{x:p.x,y:p.y+1.5,z:p.z});}}else p.stormT=0;}}
const inSafe=(x,z,m=0)=>(x-storm.nx)**2+(z-storm.nz)**2<(Math.max(2,storm.nr-m))**2;

// ---------------- drop ship ----------------
let ship=null;
function makeShip(){const g=new T.Group();add(g,outline(mesh(sph(6,20,14),M(0xffd23f)),0.1)).scale.set(1,0.75,2.2);add(g,outline(mesh(box(4,2.4,7),M(0x4f8bff),0,-6.2,0),0.06));add(g,mesh(box(0.2,5,4),M(0xff5fa2),0,0.5,12.5));return g;}
// ---------- spawn island (30 seconds while everyone loads in) ----------
const WU_TIME=30;let SP=null,WU={t:0};
function buildSpawn(){const s={x:0,y:300,z:0,r:34,g:new T.Group(),boxes:[],pads:[]};scene.add(s.g);const g=s.g,Y=s.y;
  add(g,outline(mesh(cyl(s.r,s.r-1,2.5,40),M(0x6ecb5a),s.x,Y-1.25,s.z),0.1));add(g,mesh(cyl(s.r-1,s.r*0.55,10,40),M(0x9a7d5e),s.x,Y-7.5,s.z));add(g,mesh(G('spcone',()=>new T.ConeGeometry(s.r*0.55,22,30)),M(0x7a6248),s.x,Y-23.5,s.z)).rotation.x=Math.PI;
  s.boxes.push(solid(s.x-s.r,s.x+s.r,Y-2.5,Y,s.z-s.r,s.z+s.r));
  for(let i=0;i<48;i++){const a=i/48*Math.PI*2;add(g,mesh(box(0.25,0.9,0.25),M(0xffffff),s.x+Math.cos(a)*(s.r-0.6),Y+0.45,s.z+Math.sin(a)*(s.r-0.6)));}
  for(let i=0;i<7;i++){const a=i/7*Math.PI*2+0.3,r=s.r-6;const x=s.x+Math.cos(a)*r,z=s.z+Math.sin(a)*r;add(g,mesh(cyl(0.35,0.5,7,8),M(0x8a5a32),x,Y+3.5,z));
    for(let k=0;k<5;k++){const lf=add(g,mesh(box(0.6,0.15,4),M(0x2f9a3a),x+Math.cos(k*1.26)*1.6,Y+7,z+Math.sin(k*1.26)*1.6));lf.rotation.y=-k*1.26+Math.PI/2;lf.rotation.x=0.35;}
    s.boxes.push(solid(x-0.5,x+0.5,Y,Y+7,z-0.5,z+0.5));}
  for(const [x,z,w,hh] of [[8,-6,2.4,2.4],[10.5,-6,2.4,4.2],[-9,7,3,1.6],[-12,9,3,3.2],[3,12,2.2,2.2]]){add(g,outline(mesh(box(w,hh,w),M(0xc98a4a),s.x+x,Y+hh/2,s.z+z),0.04));s.boxes.push(solid(s.x+x-w/2,s.x+x+w/2,Y,Y+hh,s.z+z-w/2,s.z+z+w/2));}
  for(const [x,z] of [[-6,-10],[14,6],[-16,-3]]){const pd=add(g,outline(mesh(cyl(1.7,1.9,0.35,22),MB(0x5ee0ff),s.x+x,Y+0.18,s.z+z),0.05));s.pads.push({x:s.x+x,z:s.z+z,m:pd});}
  const sign=new T.Mesh(new T.PlaneGeometry(14,3.5),new T.MeshBasicMaterial({side:T.DoubleSide,map:(()=>{const c=document.createElement('canvas');c.width=1024;c.height=256;const x=c.getContext('2d');x.fillStyle='#1b0b30';x.fillRect(0,0,1024,256);
    x.fillStyle='#ffd23f';x.font='bold 96px Arial';x.textAlign='center';x.fillText('NELVIN ROYALE',512,115);x.fillStyle='#5ee0ff';x.font='bold 64px Arial';x.fillText('🏝️ SPAWN ISLAND',512,205);return new T.CanvasTexture(c);})()}));
  sign.position.set(s.x,Y+6.5,s.z-s.r+5);g.add(sign);for(const sx of [-6.5,6.5])add(g,mesh(box(0.4,6,0.4),M(0x5a3a22),s.x+sx,Y+3,s.z-s.r+5));
  return s;}
function removeSpawn(){if(!SP)return;scene.remove(SP.g);for(const b of SP.boxes)b.dead=true;SP=null;$('wuBan').classList.remove('show');}
function wuBounce(p){if(!SP||!p.ground)return;for(const pd of SP.pads)if((p.x-pd.x)**2+(p.z-pd.z)**2<1.8*1.8){p.vy=19;p.ground=null;if(p.isMe)sfx('bounce');break;}}
const loadAtOf=(p,i)=>p.human||p.isMe||p.hslot?0:0.8+((i*7919)%997)/997*24;
function placeOnSpawn(){players.forEach((p,i)=>{const a=(i*2.399)%(Math.PI*2),r=3+((i*37)%27);p.x=SP.x+Math.cos(a)*r;p.z=SP.z+Math.sin(a)*r;p.y=SP.y+0.05;p.vx=p.vy=p.vz=0;p.mode='ground';p.ground=null;p.emote=null;
  p.yaw=Math.atan2(p.x-SP.x,p.z-SP.z);p.loadAt=loadAtOf(p,i);p.wuShow=p.human||p.isMe||p.hslot||i<52;p.inShip=!(p.human||p.isMe||p.hslot);p.f.g.visible=!p.inShip;});}
function beginWarmup(){SP=buildSpawn();placeOnSpawn();W={t:0};WU={t:WU_TIME};matchXp=0;nbT=0;feed=[];spectate=null;endShown=false;state='warmup';buildOn=false;camYaw=Math.PI;camPitch=-0.2;
  $('dropBtn').classList.remove('show');$('wuBan').classList.add('show');big('🏝️ SPAWN ISLAND','#5ee0ff',2.6);renderTeam();if(!isTouch&&!AUTO)lockPointer();}
function wuBot(p,dt){const a=p.wu||(p.wu={tx:p.x,tz:p.z,next:rand(0.5,3)});if(p.emote)return {ix:0,iz:0,jump:false};
  const dx=a.tx-p.x,dz=a.tz-p.z,d=Math.hypot(dx,dz);
  if(d<1.2){a.next-=dt;if(a.next<=0){if(Math.random()<0.5)playEmote(p,EMOTES[(Math.random()*EMOTES.length)|0].id);const an=rand(0,Math.PI*2),r=rand(2,SP.r-4);a.tx=SP.x+Math.cos(an)*r;a.tz=SP.z+Math.sin(an)*r;a.next=rand(1.5,5);}return {ix:0,iz:0,jump:false};}
  p.yaw=angLerp(p.yaw,Math.atan2(-dx,-dz),Math.min(1,dt*8));return {ix:dx/d*0.8,iz:dz/d*0.8,jump:Math.random()<dt*0.3};}
function stepWarmup(dt){W.t+=dt;WU.t-=dt;
  for(let i=0;i<players.length;i++){const p=players[i];
    if(p.inShip){if(!p.wuIn&&W.t>=p.loadAt){p.wuIn=true;if(p.wuShow){p.inShip=false;p.f.g.visible=true;}}continue;}
    p.wuIn=true;p.t+=dt;if(p.swingT>0)p.swingT-=dt;let ix=0,iz=0,jump=false;
    if(p.human){const c=ctrlOf(p);ix=c.ix;iz=c.iz;jump=c.jump;const l=Math.hypot(ix,iz);if(l>1){ix/=l;iz/=l;}p.yaw=c.yaw;p.pitch=c.pitch;
      if(c.fire){p.emote=null;if(!(p.swingT>0)){p.swingT=0.3;sfx('swing',p);}}}
    else{const o=wuBot(p,dt);ix=o.ix;iz=o.iz;jump=o.jump;}
    if(p.remote&&p.net&&p.net.px!=null&&(p.net.tp|0)===(p.tp|0))remoteMove(p,dt);else{wuBounce(p);const h2=dt/2;for(let k=0;k<2;k++)stepPhys(p,h2,ix,iz,jump&&k===0);}
    p.phase+=dt*(4+Math.hypot(p.vx,p.vz)*1.5);}
  if(WU.t<=0)endWarmup();
  if(NET.role==='host')netHostTick(dt);}
function endWarmup(){for(const p of players){p.inShip=true;p.tp=(p.tp|0)+1;p.emote=null;p.f.g.visible=false;p.vx=p.vy=p.vz=0;p.mode='ship';p.ground=null;p.wuIn=true;}
  removeSpawn();startShip();if(NET.role==='host')ev({k:'bus',ship:{sx:ship.sx,sz:ship.sz,ex:ship.ex,ez:ship.ez,dur:ship.dur}});beginMatchCommon();}
function clientBus(s){if(ship)return;removeSpawn();const g=makeShip();scene.add(g);ship={g,sx:s.sx,sz:s.sz,ex:s.ex,ez:s.ez,t:0,dur:s.dur,y:130,x:s.sx,z:s.sz,dirx:s.ex-s.sx,dirz:s.ez-s.sz};
  const l=Math.hypot(ship.dirx,ship.dirz);ship.dirx/=l;ship.dirz/=l;g.rotation.y=Math.atan2(-ship.dirx,-ship.dirz)+Math.PI;for(const q of players)q.emote=null;beginMatchCommon();}
function wuHud(){if(state!=='warmup'){return;}const n=players.filter((p,i)=>W.t>=loadAtOf(p,i)).length;const s=Math.max(0,Math.ceil(WU.t));
  $('wuBan').innerHTML='🏝️ <b>SPAWN ISLAND</b> · Bus leaves in <b>0:'+String(s).padStart(2,'0')+'</b> · Players loaded <b>'+n+'/'+players.length+'</b><small>'+(isTouch?'Tap 😀 to emote · jump on the blue pads!':'Press G to emote · jump on the blue pads!')+'</small>';}
function startShip(){const a=rand(0,Math.PI*2);const sx=Math.cos(a)*330,sz=Math.sin(a)*330;const ex=-sx+rand(-80,80),ez=-sz+rand(-80,80);const g=makeShip();scene.add(g);
  ship={g,sx,sz,ex,ez,t:0,dur:45,y:130,x:sx,z:sz,dirx:ex-sx,dirz:ez-sz};const l=Math.hypot(ship.dirx,ship.dirz);ship.dirx/=l;ship.dirz/=l;g.rotation.y=Math.atan2(-ship.dirx,-ship.dirz)+Math.PI;}
function jumpFromShip(p){if(!p.inShip)return;p.inShip=false;p.tp=(p.tp|0)+1;p.mode='sky';p.x=ship.x+rand(-3,3);p.z=ship.z+rand(-3,3);p.y=ship.y-8;p.vx=ship.dirx*12;p.vz=ship.dirz*12;p.vy=-5;p.f.g.visible=true;
  if(p.isMe){sfx('jumpout');$('dropBtn').classList.remove('show');for(const q of players)if(q.team===0&&!q.isMe&&q.inShip){q.ai.dropAt={x:p.x+ship.dirx*rand(40,90)+rand(-10,10),z:p.z+ship.dirz*rand(40,90)+rand(-10,10)};q.ai.follow=true;setTimeout(()=>jumpFromShip(q),rand(200,900));}}}

// ---------------- bots ----------------
function bldgAt(x,z){for(const b of world.blds)if(x>b.x0+0.2&&x<b.x1-0.2&&z>b.z0+0.2&&z<b.z1-0.2)return b;return null;}
const floorOf=(b,y)=>clamp(Math.floor((y+1.0)/b.fh),0,b.floors);
function stairSteps(b,from,to){const pts=[];const cA=(b.lA[0]+b.lA[1])/2,cB=(b.lB[0]+b.lB[1])/2,zs=b.zs,ze=b.zs+b.run;
  if(to>from){for(let f=from;f<to;f++){if(f%2===0)pts.push({x:cA,z:zs-0.9},{x:cA,z:ze+0.9});else pts.push({x:cB,z:ze+0.9},{x:cB,z:zs-0.9});}}
  else{for(let f=from-1;f>=to;f--){if(f%2===0)pts.push({x:cA,z:ze+0.9},{x:cA,z:zs-0.9});else pts.push({x:cB,z:zs-0.9},{x:cB,z:ze+0.9});}}return pts;}
function planPath(p,tx,ty,tz){const from=bldgAt(p.x,p.z),to=bldgAt(tx,tz);const path=[];const nd=(b,x,z)=>b.doors.reduce((a,d)=>((d.out.x-x)**2+(d.out.z-z)**2<(a.out.x-x)**2+(a.out.z-z)**2?d:a));
  if(from&&from!==to){path.push(...stairSteps(from,floorOf(from,p.y),0));const d=nd(from,p.x,p.z);path.push(d.inn,d.out);}
  if(to&&from!==to){const d=nd(to,p.x,p.z);path.push(d.out,d.inn);path.push(...stairSteps(to,0,floorOf(to,ty)));}
  else if(to&&from===to){const f=floorOf(to,p.y),g=floorOf(to,ty);if(f!==g)path.push(...stairSteps(to,f,g));}
  path.push({x:tx,z:tz,end:true});return path;}
function botNearestLoot(p){let best=null,bd=1e9;
  for(const c of world.chests){if(c.open)continue;const d=(c.x-p.x)**2+(c.z-p.z)**2+Math.abs(c.y-p.y)*40;if(d<bd&&d<70*70){bd=d;best={x:c.x,y:c.y,z:c.z,chest:c};}}
  for(const l of world.loot){if(p.ai.ignore.has(l))continue;const d=(l.x-p.x)**2+(l.z-p.z)**2+Math.abs(l.y-p.y)*40;if(d>55*55||d>bd*0.8)continue;const it=l.it;
    if(it.kind==='gun'){if(p.slots.some(s=>s&&s.kind==='gun'&&s.type===it.type&&s.rar>=it.rar))continue;const worst=Math.min(...p.slots.map(s=>s?wscore(s):0));if(wscore(it)<=worst+0.05&&!p.slots.includes(null))continue;}
    else if(p.slots.filter(s=>s&&s.kind==='heal').length>=2&&!p.slots.includes(null))continue;bd=d;best={x:l.x,y:l.y,z:l.z,loot:l};}return best;}
function botEquipBest(p,dist){let best=-1,bs=-1;p.slots.forEach((s,i)=>{if(!s||s.kind!=='gun')return;let sc=wscore(s);const t=s.type;
    if(t==='pump')sc*=dist<12?1.8:dist>25?0.2:0.7;if(t==='sniper')sc*=dist>45?1.6:dist<20?0.15:0.7;if(t==='smg')sc*=dist<20?1.3:0.8;if(s.mag<=0)sc*=0.5;if(sc>bs){bs=sc;best=i;}});
  if(best>=0&&best!==p.cur){p.cur=best;p.cd=Math.max(p.cd,0.25);}return best>=0;}
function botBuild(p,foe){if(!buildMode||p.buildCd>0||p.mats.wood<10)return;const yaw=Math.atan2(-(foe.x-p.x),-(foe.z-p.z));
  if(placePiece(p,pieceSpec(p,'wall',yaw,0),'wood')){p.buildCd=rand(2.5,5);if(Math.random()<0.4)placePiece(p,pieceSpec(p,'ramp',yaw,0),'wood');}}
function botThink(p,dt){const a=p.ai;
  if(p.inShip){if(a.follow)return {ix:0,iz:0};if(!a.dropAt){const P=pick(POIS);a.dropAt={x:P.x+rand(-30,30),z:P.z+rand(-30,30)};const b=world.blds.filter(b=>Math.hypot((b.x0+b.x1)/2-a.dropAt.x,(b.z0+b.z1)/2-a.dropAt.z)<50);if(b.length){const d=pick(pick(b).doors);a.dropAt={x:d.out.x,z:d.out.z};}}
    const d=Math.hypot(ship.x-a.dropAt.x,ship.z-a.dropAt.z);if(d<rand(40,90)||ship.t>ship.dur-1){jumpFromShip(p);for(const q of players)if(q.team===p.team&&q!==p&&q.inShip&&!q.isMe&&me&&q.team!==0){q.ai.dropAt={x:a.dropAt.x+rand(-8,8),z:a.dropAt.z+rand(-8,8)};jumpFromShip(q);}}return {ix:0,iz:0};}
  if(p.mode!=='ground'){const tx=a.dropAt?a.dropAt.x:p.x,tz=a.dropAt?a.dropAt.z:p.z;let dx=tx-p.x,dz=tz-p.z;const l=Math.hypot(dx,dz);if(l<3)return {ix:0,iz:0};return {ix:dx/l,iz:dz/l};}
  if(p.downed){const mate=players.find(q=>q.team===p.team&&q!==p&&q.alive&&!q.downed);if(mate){let dx=mate.x-p.x,dz=mate.z-p.z;const l=Math.hypot(dx,dz)||1;if(l<1.5)return {ix:0,iz:0};return {ix:dx/l,iz:dz/l};}return {ix:0,iz:0};}
  // enemies
  let foe=null,fd=1e9;for(const q of players){if(q.team===p.team||!q.alive||q.inShip||(q.mode!=='ground'&&q.y-p.y>40))continue;const dx=q.x-p.x,dz=q.z-p.z;if(Math.abs(dx)>85||Math.abs(dz)>85)continue;const d=Math.hypot(dx,dz);if(d>85||d>fd)continue;if(los(p,q)){fd=d;foe=q;}}
  if(foe&&fd>32&&teamSize>1&&players.some(q=>q.team===p.team&&!q.alive)){const v=nearestVan(p);if(v&&Math.hypot(v.x-p.x,v.z-p.z)<60)foe=null;}
  if(foe){if(a.target!==foe){a.target=foe;a.seenT=-a.react*rand(0.7,1.3);}a.seenT+=dt;a.lastSeen={x:foe.x,y:foe.y,z:foe.z};}
  else if(a.target){a.seenT=Math.min(a.seenT,0)-dt;if(a.seenT<-4||!a.target.alive)a.target=null;}
  const hasGun=p.slots.some(s=>s&&s.kind==='gun');
  // revive teammates
  if(!foe&&teamSize>1){const dn=players.find(q=>q.team===p.team&&q!==p&&q.alive&&q.downed);if(dn){const d=Math.hypot(dn.x-p.x,dn.z-p.z);if(d<1.8){dn.reviveT+=dt;dn.revTick=W.t;if(dn.reviveT>=5)revive(dn);return {ix:0,iz:0};}
      let dx=dn.x-p.x,dz=dn.z-p.z;dx/=d;dz/=d;return {ix:dx,iz:dz};}}
  if(!foe&&teamSize>1&&players.some(q=>q.team===p.team&&!q.alive)){const v=nearestVan(p);if(v&&Math.hypot(v.x-p.x,v.z-p.z)<140&&inSafe(v.x,v.z,6)){const d=Math.hypot(v.x-p.x,v.z-p.z);
      if(d<VAN_R){v.prog+=dt;v.lastT=W.t;v.user=p;if(v.prog>=VAN_TIME)useVan(v,p);return {ix:0,iz:0};}if(!a.goal||a.goal.kind!=='van'){a.goal={kind:'van',x:v.x,y:0,z:v.z};a.path=planPath(p,v.x,0,v.z);a.lootT=99;}}}
  if(!foe&&p.useT<=0&&!p.inStorm){const hi=p.slots.findIndex(s=>s&&s.kind==='heal'&&((HEALS[s.type].hp&&p.hp<HEALS[s.type].max-5)||(HEALS[s.type].sh&&p.sh<HEALS[s.type].max-5)));if(hi>=0&&(p.hp<70||p.sh<50)){p.cur=hi;startUse(p);}}
  if(p.useT>0)return {ix:0,iz:0};
  if(foe&&hasGun){botEquipBest(p,fd);const it=cur(p);if(p.hurtT>0&&fd>8)botBuild(p,foe);
    const ty=foe.y+(foe.downed?0.4:Math.random()<(a.tier===0?0.35:0.15)?1.7:1.15);const dx=foe.x-p.x,dy=ty-(p.y+1.32),dz=foe.z-p.z;const hd=Math.hypot(dx,dz);
    const yaw=Math.atan2(-(dx+foe.vx*Math.min(0.25,hd/400)),-(dz+foe.vz*Math.min(0.25,hd/400)));p.yaw=angLerp(p.yaw,yaw,Math.min(1,dt*(a.tier===0?14:9)));p.pitch=Math.atan2(dy,hd);
    p.aim=!!it&&(it.type==='sniper'||fd>25);
    if(a.seenT>0&&it&&it.kind==='gun'&&Math.abs(wrapA(p.yaw-yaw))<0.12){if(it.mag<=0)startReload(p);else if(WEP[it.type].range*1.6>fd||it.type==='sniper'){const e=a.aimErr*(it.type==='sniper'?0.5:1)*(1+fd/90);
        if(!WEP[it.type].auto&&a.burst<=0){a.burst=rand(0.05,0.3);fire(p,aimV(p.yaw,p.pitch,e));}a.burst-=dt;}}
    a.strafeT-=dt;if(a.strafeT<=0){a.strafeT=rand(0.4,1.3);a.strafe=Math.random()<0.5?-1:1;if(p.ground&&Math.random()<(a.tier===0?0.35:0.15))a.jump=true;}
    const want=it&&it.type==='pump'?6:it&&it.type==='sniper'?60:it&&it.type==='smg'?14:28;const fx2=-Math.sin(p.yaw),fz2=-Math.cos(p.yaw),rx=Math.cos(p.yaw),rz=-Math.sin(p.yaw);const app=fd>want+4?0.7:fd<want-4?-0.6:0;
    const j=a.jump;a.jump=false;return {ix:rx*a.strafe*0.9+fx2*app,iz:rz*a.strafe*0.9+fz2*app,jump:j,face:true};}
  p.aim=false;const it=cur(p);if(it&&it.kind==='gun'&&it.mag<WEP[it.type].mag*0.5&&!foe)startReload(p);
  a.lootT-=dt;const stormDanger=!inSafe(p.x,p.z,4)&&(storm.stage==='shrink'||storm.t<25||p.inStorm);
  // teammates of the player stick close to them
  const leader=teamSize>1&&p.team===0&&me&&me.alive&&!me.inShip?me:null;
  if(leader&&Math.hypot(leader.x-p.x,leader.z-p.z)>26&&!stormDanger){a.goal={kind:'follow',x:leader.x+rand(-4,4),y:leader.y,z:leader.z+rand(-4,4)};a.path=planPath(p,a.goal.x,a.goal.y,a.goal.z);a.lootT=2;}
  if(a.goal&&a.goal.kind==='van'&&!vans.some(v=>!v.used&&v.x===a.goal.x))a.goal=null;
  if(!a.goal||a.lootT<=0||(a.goal.kind!=='storm'&&stormDanger)){a.lootT=rand(4,7);let g=null;
    if(!stormDanger){const L=botNearestLoot(p);if(L&&(!hasGun||p.slots.includes(null)||L.chest||Math.random()<0.6))g=Object.assign({kind:'loot'},L);}
    if(!g&&a.target&&a.lastSeen&&hasGun)g={kind:'hunt',x:a.lastSeen.x,y:a.lastSeen.y,z:a.lastSeen.z};
    if(!g){const ang=rand(0,Math.PI*2),r=rand(0,Math.max(4,storm.nr*0.7));g={kind:stormDanger?'storm':'roam',x:storm.nx+Math.cos(ang)*r,y:0,z:storm.nz+Math.sin(ang)*r};}
    a.goal=g;a.path=planPath(p,g.x,g.y,g.z);}
  const g=a.goal;
  if(g.chest&&!g.chest.open&&Math.hypot(g.chest.x-p.x,g.chest.z-p.z)<1.9&&Math.abs(g.chest.y-p.y)<1.5){openChest(p,g.chest);a.goal=null;return {ix:0,iz:0};}
  if(g.loot&&!world.loot.includes(g.loot)){a.goal=null;return {ix:0,iz:0};}
  if(g.loot&&Math.hypot(g.loot.x-p.x,g.loot.z-p.z)<1.0){a.ignore.add(g.loot);a.goal=null;return {ix:0,iz:0};}
  let wp=a.path[0];while(wp&&Math.hypot(wp.x-p.x,wp.z-p.z)<(wp.end?0.6:0.9)){a.path.shift();wp=a.path[0];}if(!wp){a.goal=null;return {ix:0,iz:0};}
  let dx=wp.x-p.x,dz=wp.z-p.z;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
  const moved=Math.hypot(p.x-a.lastX,p.z-a.lastZ);a.lastX=p.x;a.lastZ=p.z;if(moved<dt*1.2)a.stuck+=dt;else a.stuck=Math.max(0,a.stuck-dt);
  if(a.stuck>0.7&&a.sideT<=0){a.sideT=rand(0.7,1.4);a.side=Math.random()<0.5?-1:1;if(Math.random()<0.4)a.jump=true;}if(a.stuck>5){a.stuck=0;a.goal=null;}
  if(a.sideT>0){a.sideT-=dt;const sx=-dz*a.side,sz=dx*a.side;dx=dx*0.3+sx;dz=dz*0.3+sz;}
  const j=a.jump;a.jump=false;return {ix:dx,iz:dz,jump:j};}
const aimV=(yaw,pitch,e)=>{const y=yaw+rand(-e,e),pi=pitch+rand(-e,e);return {x:-Math.sin(y)*Math.cos(pi),y:Math.sin(pi),z:-Math.cos(y)*Math.cos(pi)};};
function botLoot(p){for(const l of world.loot.slice()){if(Math.abs(l.x-p.x)>1.3||Math.abs(l.z-p.z)>1.3||Math.abs(l.y-p.y)>1.2)continue;const it=l.it;
    if(it.kind==='gun'){if(p.slots.some(s=>s&&s.kind==='gun'&&s.type===it.type&&s.rar>=it.rar))continue;const same=p.slots.findIndex(s=>s&&s.kind==='gun'&&s.type===it.type);
      if(same>=0){dropItem(p.slots[same],p.x,p.y,p.z);p.slots[same]=it;removeLoot(l);continue;}if(giveItem(p,it)){removeLoot(l);continue;}
      let wi=-1,ws=1e9;p.slots.forEach((s,i)=>{const sc=s?(s.kind==='gun'?wscore(s):0.8):0;if(sc<ws){ws=sc;wi=i;}});if(wscore(it)>ws+0.1){const old=p.slots[wi];p.slots[wi]=it;removeLoot(l);if(old)dropItem(old,p.x+0.6,p.y,p.z);}}
    else if(giveItem(p,it))removeLoot(l);}}
const VAN_TIME=10,VAN_R=3.6;let vans=[];
function vanMesh(){const g=new T.Group();const body=M(0x6b3bff),trim=M(0xffd23f),glass=M(0x2b4058),dark=M(0x1d1d22);
  add(g,outline(mesh(box(2.4,2.1,5.2),body,0,1.45,0),0.05));add(g,outline(mesh(box(2.4,1.1,1.4),body,0,0.95,-3.2),0.05));add(g,mesh(box(2.2,0.8,0.08),glass,0,1.95,-2.62));
  add(g,mesh(box(2.44,0.35,5.24),trim,0,1.1,0));for(const s of [-1,1]){add(g,mesh(box(0.06,0.8,1.6),glass,s*1.21,2.0,-1.4));
    const c=cvs(128,128,(x,w,h)=>{x.fillStyle='#ffd23f';x.beginPath();x.arc(64,64,58,0,7);x.fill();x.fillStyle='#6b3bff';x.font='bold 90px Fredoka, Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('N',64,70);});
    const l=new T.Mesh(new T.PlaneGeometry(1.4,1.4),new T.MeshBasicMaterial({map:c,transparent:true}));l.position.set(s*1.23,1.7,1.0);l.rotation.y=s*Math.PI/2;g.add(l);}
  for(const [x,z] of [[-1.1,-2.9],[1.1,-2.9],[-1.1,1.8],[1.1,1.8]])add(g,mesh(cyl(0.45,0.45,0.35,12),dark,x,0.45,z)).rotation.z=Math.PI/2;
  const bea=add(g,mesh(box(0.9,0.3,0.4),MB(0x5ee0ff),0,2.65,-1.2));g.userData.bea=bea;
  const ring=add(g,new T.Mesh(G('vanRing',()=>{const t=new T.RingGeometry(VAN_R-0.25,VAN_R,40);t.rotateX(-Math.PI/2);return t;}),new T.MeshBasicMaterial({color:0x5ee0ff,transparent:true,opacity:0.6,side:T.DoubleSide})));ring.position.y=0.06;g.userData.ring=ring;
  return g;}
function placeVans(){vans=[];const picks=POIS.filter(p=>p.k!=='towers');for(let i=0;i<picks.length;i+=1){if(i%3===2)continue;const P=picks[i];const k=0.58;
    let x=P.x*k,z=(P.z+10)*k-10;const dl=Math.hypot(P.x,P.z+10);x+=(P.z+10)/dl*6;z+=-P.x/dl*6;
    const g=vanMesh();g.position.set(x,0,z);g.rotation.y=Math.atan2(P.x,P.z+10);world.g.add(g);solid(x-1.6,x+1.6,0,2.6,z-1.6,z+1.6,null,'metal');vans.push({x,z,g,used:false,prog:0,user:null});}}
function nearestVan(p){let b=null,bd=1e18;for(const v of vans){if(v.used)continue;const d=(v.x-p.x)**2+(v.z-p.z)**2;if(d<bd){bd=d;b=v;}}return b;}
function useVan(v,by){if(v.used)return;ev({k:'vu',i:vans.indexOf(v)});const dead=players.filter(q=>q.team===by.team&&!q.alive);v.used=true;v.prog=0;v.g.userData.ring.visible=false;v.g.userData.bea.material=M(0x555560);
  dead.forEach((q,i)=>{q.alive=true;q.downed=false;q.hp=100;q.sh=0;q.deadT=0;q.place=0;q.lastHit=null;q.slots=[null,null,null,null,null];q.cur=-1;q.reviveT=0;q.useT=0;q.reloadT=0;q.mats={wood:50,brick:0,metal:0};
    q.tp=(q.tp|0)+1;q.mode='sky';q.ground=null;q.x=v.x+Math.cos(i*2)*4;q.z=v.z+Math.sin(i*2)*4;q.y=75;q.vx=q.vz=0;q.vy=0;q.f.g.visible=true;q.f.ch.root.scale.setScalar(0.82);q.f.gunKey='?';q.ai.goal=null;q.ai.dropAt={x:q.x,z:q.z};q.ai.target=null;
    addFeed(by.name+' brought back '+q.name,by.isMe,q.team===0,by);if(q.isMe)spectate=null;bigP(q,'YOU\'RE BACK! Glide down','#7dffa8',2.2);});
  if(by.isMe||(me&&by.team===0)){sfx('win');if(!dead.some(q=>q.isMe))big('TEAMMATES REBOOTED!','#7dffa8',1.8);}}
function revive(p){p.downed=false;p.hp=30;p.reviveT=0;addFeed(p.name+' was revived',false,p.team===0);bigP(p,'REVIVED!','#7dffa8',1.4,'heal');}

// ---------------- match ----------------
let state='lobby',W={t:0},recoil=0,nbT=0,shake=0,camYaw=0,camPitch=-0.1,matchXp=0,spectate=null,endShown=false,buildOn=false,piece='wall',matSel='wood';
function focus(){if(!me)return null;if(me.alive||!spectate)return me;return spectate;}
function partySize(){return NET.role==='off'?1:NET.members.length;}
function effTeam(){const d=nr();let t={solo:1,duos:2,squads:4}[NET.role==='client'?NET.lobby.team:d.team]||1;const n=partySize();if(n>t)t=n>2?4:2;return t;}
function setupMatch(seed,ts,bm){initAudio();music(false);hideLobby();$('party').classList.remove('show');$('result').classList.remove('show');$('hud').classList.add('show');$('touchUI').classList.toggle('show',isTouch);
  teamSize=ts;buildMode=bm;$('buildHud').style.display=buildMode?'':'none';$('tBuild').style.display=buildMode?'':'none';
  removeSpawn();if(world){scene.remove(world.g);world=null;}if(storm){scene.remove(storm.wall);storm=null;}if(ship){scene.remove(ship.g);ship=null;}for(const p of players)scene.remove(p.f.g);for(const f of fx)scene.remove(f.m);fx=[];
  scene.remove(lobbyG);scene.background=SKY;scene.fog=new T.Fog(0xcfe4ff,120,SET.view);buildIsland(seed);initStorm();players=[];}
function myLook(){const eq=nr().eq;const skin=SKINS.find(s=>s.id===eq.skin)||SKINS[0];return {skin:skin.id,cos:{glider:eq.glider,trail:eq.trail,pick:eq.pick}};}
const lookOf=sid=>{const s=SKINS.find(x=>x.id===sid)||SKINS[0];return {av:s.av,ex:s.ex,sid:s.id};};
function startMatch(){if(NET.role==='client')return;const d=nr();const seed=(Math.random()*2**31)|0;setupMatch(seed,effTeam(),NET.role==='host'?NET.lobby.build:d.build);
  const mine=myLook();me=makePlayer(true,prof.name||'You',lookOf(mine.skin),0,0,mine.cos);players.push(me);
  for(const pr of NET.peers.filter(q=>q.ready)){const r=makePlayer(false,pr.name,lookOf(pr.skin),0,0,pr.cos);r.human=true;r.remote=true;r.peer=pr;pr.player=r;players.push(r);}
  let n=players.length,team=0;const nm=()=>pick(BOT_PRE)+pick(BOT_SUF)+(Math.random()<0.3?((Math.random()*99)|0):'');
  while(players.length<100){if(n>=teamSize){team++;n=0;}const lk=botAvatar();players.push(makePlayer(false,nm(),lk,team,players.length<35?0:players.length<75?1:2,{glider:pick(GLIDERS).id,trail:pick(TRAILS).id,pick:pick(PICKS).id}));n++;}
  players.forEach((p,i)=>p.pid=i);
  for(const p of players){scene.add(p.f.g);p.f.g.visible=false;}
  beginWarmup();
  if(NET.role==='host'){const roster=players.map(p=>({n:p.name,t:p.team,c:p.cos,l:p.look.sid?{s:p.look.sid}:{av:p.look.av,ex:p.look.ex},p:[r2(p.x),r2(p.y),r2(p.z)],hm:p.human||p.isMe?1:0}));
    for(const pr of NET.peers)if(pr.player)netSend(pr,{t:'start',seed,ts:teamSize,bm:buildMode,you:pr.player.pid,roster,wu:WU.t});}}
function beginMatchCommon(){W={t:0};matchXp=0;nbT=0;feed=[];spectate=null;endShown=false;state='ship';buildOn=false;camYaw=Math.atan2(-ship.dirx,-ship.dirz);camPitch=-0.25;
  $('dropBtn').classList.add('show');big('PRESS '+keyName(SET.keys.jump)+' TO DROP','#ffffff',2.5);sfx('ship');renderTeam();if(!isTouch&&!AUTO)lockPointer();}
function startClientMatch(m){setupMatch(m.seed,m.ts,m.bm);
  m.roster.forEach((r,i)=>{const isMe=i===m.you;const lk=r.l.s?lookOf(r.l.s):{av:r.l.av,ex:r.l.ex||[]};const p=makePlayer(isMe,r.n,lk,r.t,1,r.c||{glider:'classic',trail:'smoke',pick:'pick'});p.pid=i;p.human=false;players.push(p);});
  me=players[m.you];me.human=true;for(const p of players){scene.add(p.f.g);p.f.g.visible=false;p.tx=p.x;p.ty=p.y;p.tz=p.z;}
  if(m.wu){m.roster.forEach((r,i)=>{players[i].hslot=!!r.hm;});SP=buildSpawn();placeOnSpawn();m.roster.forEach((r,i)=>{const p=players[i];if(r.p){p.x=p.tx=r.p[0];p.y=p.ty=r.p[1];p.z=p.tz=r.p[2];}});
    W={t:0};WU={t:m.wu};matchXp=0;nbT=0;feed=[];spectate=null;endShown=false;state='warmup';buildOn=false;camYaw=Math.PI;camPitch=-0.2;$('dropBtn').classList.remove('show');$('wuBan').classList.add('show');big('🏝️ SPAWN ISLAND','#5ee0ff',2.6);renderTeam();if(!isTouch&&!AUTO)lockPointer();NET.lastSnap=performance.now();return;}
  const g=makeShip();scene.add(g);const s=m.ship;ship={g,sx:s.sx,sz:s.sz,ex:s.ex,ez:s.ez,t:0,dur:s.dur,y:130,x:s.sx,z:s.sz,dirx:s.ex-s.sx,dirz:s.ez-s.sz};const l=Math.hypot(ship.dirx,ship.dirz);ship.dirx/=l;ship.dirz/=l;g.rotation.y=Math.atan2(-ship.dirx,-ship.dirz)+Math.PI;
  beginMatchCommon();NET.lastSnap=performance.now();}
function checkWin(){if(state!=='match')return;const teams=new Set(players.filter(p=>p.alive).map(p=>p.team));if(teams.size<=1){const t=[...teams][0];for(const p of players)if(p.team===t)p.place=1;
    state='over';const win=t===0;ev({k:'over',team:t});setTimeout(()=>endMatch(win),1800);if(win){big('#1 LAST ONE STANDING!','#ffd23f',3.5);sfx('win');}}}
function onMeDead(by){if(teamAlive(0)&&me&&!me.alive){spectate=players.find(p=>p.team===0&&p.alive)||null;big('ELIMINATED · Spectating your team','#ff6b8b',2.2);sfx('dead');return;}
  if(!teamAlive(0)){spectate=by&&by.alive?by:null;big('ELIMINATED','#ff6b8b',2.2);sfx('dead');setTimeout(()=>{if(state==='match'||state==='over')endMatch(false);},2800);}}
function endMatch(win){if(endShown)return;endShown=true;const place=win?1:me.place||new Set(players.filter(p=>p.alive).map(p=>p.team)).size+1;
  const xp=matchXp+me.kills*60+Math.round(W.t/60*25)+Math.max(0,(100-place*Math.max(1,teamSize))*3)+(win?400:0);addMatch(xp,me.kills,win);
  $('resTitle').textContent=win?'#1 LAST ONE STANDING!':'#'+place;$('resTitle').style.color=win?'#ffd23f':'#ffffff';
  $('resSub').textContent=win?(teamSize>1?'Your team won!':'You outlasted 99 players!'):(me.lastHit&&me.lastHit!==me?'Eliminated by '+me.lastHit.name:'Lost in the storm');
  $('resStats').innerHTML='';for(const [k,v] of [['Place','#'+place],['Eliminations',me.kills],['Battle Pass XP','+'+xp]]){const d=document.createElement('div');d.innerHTML='<b></b><span></span>';d.querySelector('b').textContent=v;d.querySelector('span').textContent=k;$('resStats').append(d);}
  $('result').classList.add('show');unlockPointer();}
function backToLobby(){removeSpawn();$('emw').classList.remove('show');if(state!=='lobby'){if(NET.role==='host')for(const pr of NET.peers)if(pr.player)netSend(pr,{t:'abort'});if(NET.role==='client'&&NET.host&&!endShown)netSend(NET.host,{t:'quit'});}state='lobby';$('result').classList.remove('show');$('hud').classList.remove('show');$('touchUI').classList.remove('show');$('dropBtn').classList.remove('show');$('bigmap').classList.remove('show');
  if(world){scene.remove(world.g);world=null;}if(storm){scene.remove(storm.wall);storm=null;}if(ship){scene.remove(ship.g);ship=null;}for(const p of players)scene.remove(p.f.g);players=[];me=null;for(const f of fx)scene.remove(f.m);fx=[];if(ghost){scene.remove(ghost);ghost=null;}
  scene.background=null;scene.fog=null;scene.add(lobbyG);lobbyKey='';rebuildLobby();showLobby();unlockPointer();for(const pr of NET.peers)pr.player=null;if(NET.role==='host')netLobby();renderParty();}
function stepMatch(dt){if(state==='warmup'){stepWarmup(dt);return;}W.t+=dt;
  if(ship){ship.t+=dt;const k=ship.t/ship.dur;ship.x=ship.sx+(ship.ex-ship.sx)*k;ship.z=ship.sz+(ship.ez-ship.sz)*k;ship.g.position.set(ship.x,ship.y,ship.z);if(ship.t>=ship.dur){for(const p of players)if(p.inShip)jumpFromShip(p);scene.remove(ship.g);ship=null;}}
  if(state==='ship'&&(!me.inShip||!players.some(p=>p.inShip)))state='match';
  if(storm&&!ship)updateStorm(dt);
  if(me&&me.alive){nbT+=dt;if(nbT>=60){nbT-=60;addNB(1);sfx('nb');toast('+1 N Buck for playing!');}}
  const c=focus();
  for(const p of players){p.t+=dt;if(!p.alive){p.deadT+=dt;continue;}
    if(p.inShip){if(p.human){const c=ctrlOf(p);if(c.jump)jumpFromShip(p);}else{p.ai.think-=dt;if(p.ai.think<=0){p.ai.think=0.25;botThink(p,0.25);}}continue;}
    p.cd-=dt;p.hurtT-=dt;p.buildCd-=dt;if(p.swingT>0)p.swingT-=dt;if(p.reloadT>0){p.reloadT-=dt;if(p.reloadT<=0){const it=cur(p);if(it&&it.kind==='gun')it.mag=WEP[it.type].mag;}}
    if(p.useT>0){p.useT-=dt;if(p.useT<=0)finishUse(p);}
    if(p.downed){p.hp-=dt*3;if(W.t-(p.revTick||-9)>0.4)p.reviveT=Math.max(0,p.reviveT-dt*0.5);if(p.hp<=0){kill(p,p.lastHit);continue;}}
    if(!p.human&&buildMode&&p.mode==='ground')p.mats.wood=Math.min(300,p.mats.wood+dt*3);
    let ix=0,iz=0,jump=false;
    if(p.human){const o=humanStep(p,dt,ctrlOf(p));ix=o.ix;iz=o.iz;jump=o.jump;}
    else{const fr=(c&&(p.x-c.x)**2+(p.z-c.z)**2<160*160)?0.1:0.3;p.ai.think-=dt;if(p.ai.think<=0){p.ai.think=fr;p.ai.out=botThink(p,fr);}const o=p.ai.out||{ix:0,iz:0};ix=o.ix;iz=o.iz;jump=!!o.jump;o.jump=false;
      if(!o.face&&p.mode==='ground'){const hs=Math.hypot(p.vx,p.vz);if(hs>0.5)p.yaw=angLerp(p.yaw,Math.atan2(-p.vx,-p.vz),Math.min(1,dt*10));}
      if(p.mode==='ground'&&!p.downed)botLoot(p);
      if(p.ai.target&&o.face&&p.ai.seenT>0&&!p.downed){const it=cur(p);if(it&&it.kind==='gun'&&WEP[it.type].auto&&p.cd<=0&&Math.random()<0.85){const a=p.ai;fire(p,aimV(p.yaw,p.pitch,a.aimErr*(1+Math.hypot(a.target.x-p.x,a.target.z-p.z)/90)));}}}
    if(p.remote&&p.net&&p.net.px!=null&&(p.net.tp|0)===(p.tp|0))remoteMove(p,dt);else{const h=dt/2;for(let k=0;k<2;k++)stepPhys(p,h,ix,iz,jump&&k===0);}p.phase+=dt*(4+Math.hypot(p.vx,p.vz)*1.5);if(p.y<-20)p.y=5;
    if(p.mode==='sky'&&(p.isMe||(p.team===0&&near(p,60))||near(p,22))){p.trailT=(p.trailT||0)-dt;if(p.trailT<=0){p.trailT=p.isMe?0.06:0.14;trailPuff(p);}}}
  for(const pc of world.builds.values())if(pc.hp<pc.max){pc.hp=Math.min(pc.max,pc.hp+pc.max*0.4*dt);}
  if(me&&me.human)interactUI();
  if(NET.role==='host')netHostTick(dt);
  for(const v of vans){if(!v.used){v.g.userData.bea.material=MB(((W.t*4)|0)%2?0x5ee0ff:0xff5a8a);if(W.t-(v.lastT||0)>0.5)v.prog=Math.max(0,v.prog-dt*2);}}
  streamLoot(dt);checkWin();}
function updateGhost(){const s=pieceSpec(me,piece,camYaw,camPitch);const C=4;if(!ghost){ghost=new T.Group();scene.add(ghost);}ghost.clear();ghost.visible=true;
  if(s.kind==='ramp'){const x0=s.ci*C,z0=s.cj*C,y=s.L*C;let r;if(s.ax==='z'){const lo=s.dirS<0?z0+C:z0,hi=s.dirS<0?z0:z0+C;r={axis:'z',lo,hi,c0:x0,c1:x0+C,yLow:y,yHigh:y+C};}
    else{const lo=s.dirS<0?x0+C:x0,hi=s.dirS<0?x0:x0+C;r={axis:'x',lo,hi,c0:z0,c1:z0+C,yLow:y,yHigh:y+C};}ghost.add(rampMesh(r,ghostMat));}
  else{const bb=pieceBoxes(s);const m=new T.Mesh(box(bb[1]-bb[0],bb[3]-bb[2],bb[5]-bb[4]),ghostMat);m.position.set((bb[0]+bb[1])/2,(bb[2]+bb[3])/2,(bb[4]+bb[5])/2);ghost.add(m);}
  ghostMat.color.setHex(world.builds.has(s.key)||(me.mats[matSel]|0)<10?0xff5a5a:0x5ee0ff);}
function aimDir(){const a=aimPoint();return aimDirFrom(me,a[0],a[1],a[2]);}
function aimDirOld(){const p=me;const cp=camera.position;const d=new T.Vector3();camera.getWorldDirection(d);const rb=rayBoxes(cp.x,cp.y,cp.z,d.x,d.y,d.z,400);const rp=rayPlayers(cp.x,cp.y,cp.z,d.x,d.y,d.z,rb.t,p);let t=Math.min(rb.t,rp.t);if(t<3)t=3;
  const tx=cp.x+d.x*t,ty=cp.y+d.y*t,tz=cp.z+d.z*t;const fwd={x:-Math.sin(p.yaw),z:-Math.cos(p.yaw)},rt={x:Math.cos(p.yaw),z:-Math.sin(p.yaw)};const ox=p.x+fwd.x*0.5+rt.x*0.18,oy=p.y+1.32,oz=p.z+fwd.z*0.5+rt.z*0.18;
  let dx=tx-ox,dy=ty-oy,dz=tz-oz;const l=Math.hypot(dx,dy,dz);return {x:dx/l,y:dy/l,z:dz/l};}
function findAct(p){p.nearAct=null;p.nearVan=null;if(!p.alive||p.mode!=='ground'||p.inShip)return;let bd=2.4*2.4;
  if(teamSize>1&&players.some(q=>q.team===p.team&&!q.alive)){const v=nearestVan(p);if(v&&Math.hypot(v.x-p.x,v.z-p.z)<VAN_R){p.nearVan=v;bd=0;}}
  for(const q of players){if(q.team!==p.team||q===p||!q.alive||!q.downed)continue;const d=(q.x-p.x)**2+(q.z-p.z)**2;if(d<4){p.nearAct={revive:q};bd=0;}}
  if(!p.nearAct){for(const c of world.chests){if(c.open)continue;const d=(c.x-p.x)**2+(c.z-p.z)**2;if(d<bd&&Math.abs(c.y-p.y)<1.6){bd=d;p.nearAct={chest:c};}}
    for(const l of world.loot){const d=(l.x-p.x)**2+(l.z-p.z)**2;if(d<bd&&Math.abs(l.y-p.y)<1.6){bd=d;p.nearAct={loot:l};}}}}
function ctrlOf(p){
  if(p.isMe){const fwx=-Math.sin(camYaw),fwz=-Math.cos(camYaw),rx=Math.cos(camYaw),rz=-Math.sin(camYaw);
    const c={ix:fwx*inp.f+rx*inp.s,iz:fwz*inp.f+rz*inp.s,jump:inp.jumpQ>0,fire:inp.fire,aim:inp.aim,yaw:camYaw,pitch:camPitch,dir:()=>aimDir(),usePress:inp.useQ>0,useHeld:inp.useHeld,buildOn,piece,mat:matSel};
    inp.jumpQ=0;inp.useQ=0;return c;}
  const n=p.net||{};const L=p.lastN||(p.lastN={j:n.jN|0,u:n.uN|0,r:n.rN|0,s:n.sN|0,e:n.emN|0});
  if((n.emN|0)!==L.e){L.e=n.emN|0;playEmote(p,n.em,true);}
  const c={ix:+n.ix||0,iz:+n.iz||0,jump:(n.jN|0)!==L.j,fire:!!n.f,aim:!!n.aim,yaw:+n.yaw||0,pitch:+n.pitch||0,usePress:(n.uN|0)!==L.u,useHeld:!!n.uh,buildOn:!!n.bo&&buildMode,piece:['wall','floor','ramp'].includes(n.pc)?n.pc:'wall',mat:MATS.includes(n.mt)?n.mt:'wood',
    dir:()=>n.ap&&n.ap.length===3?aimDirFrom(p,+n.ap[0],+n.ap[1],+n.ap[2]):aimV(p.yaw,p.pitch,0)};
  if((n.rN|0)!==L.r)startReload(p);if((n.sN|0)!==L.s&&n.sl>=-1&&n.sl<5)selectSlotP(p,n.sl|0);
  L.j=n.jN|0;L.u=n.uN|0;L.r=n.rN|0;L.s=n.sN|0;return c;}
function humanStep(p,dt,c){let ix=c.ix,iz=c.iz;const l=Math.hypot(ix,iz);if(l>1){ix/=l;iz/=l;}p.revUi=null;
  if(c.fire&&p.emote)p.emote=null;
  if(p.mode==='ground'&&!p.downed){p.yaw=c.yaw;p.pitch=c.pitch;p.aim=c.aim&&!c.buildOn;
    if(c.buildOn){if(c.fire&&!p.firedHeld){p.firedHeld=true;const s=pieceSpec(p,c.piece,c.yaw,c.pitch);if(!placePiece(p,s,c.mat)&&p.isMe&&(p.mats[c.mat]|0)<10)toast2('Need 10 '+c.mat);}}
    else if(c.fire&&p.useT<=0){const it=cur(p);if(p.cur<0){swing(p);}else if(it&&it.kind==='gun'){if(WEP[it.type].auto||!p.firedHeld){if(fire(p,c.dir()))p.firedHeld=true;else if(it.mag<=0)startReload(p);}}else if(it&&it.kind==='heal'&&!p.firedHeld){startUse(p);p.firedHeld=true;}}
    if(!c.fire)p.firedHeld=false;}
  else p.yaw=c.yaw;
  findAct(p);
  if(c.usePress&&!p.downed&&!p.nearVan&&p.nearAct&&!p.nearAct.revive)doInteract(p);
  if(c.useHeld&&!p.downed&&p.nearAct&&p.nearAct.revive){const dn=p.nearAct.revive;dn.reviveT+=dt;dn.revTick=W.t;p.revUi={k:dn.reviveT/5,txt:'Reviving '+dn.name,mode:'rev'};if(dn.reviveT>=5)revive(dn);}
  if(c.useHeld&&p.nearVan&&!p.downed){const v=p.nearVan;v.prog+=dt;v.lastT=W.t;v.user=p;p.revUi={k:v.prog/VAN_TIME,txt:'Bringing back your team · '+Math.ceil(VAN_TIME-v.prog)+'s',mode:'van'};if(v.prog>=VAN_TIME)useVan(v,p);}
  if(p.downed&&W.t-(p.revTick||-9)<0.4)p.revUi={k:p.reviveT/5,txt:'Getting revived…',mode:'rev'};
  return {ix,iz,jump:c.jump};}
// a party member moves themselves on their own device (no input lag); the host follows where they say they are
function remoteMove(p,dt){const n=p.net;const age=Math.min(0.2,(performance.now()-(n.rt||0))/1000);
  const tx=+n.px+(+n.vx||0)*age,ty=+n.py+(n.md==='ground'?0:(+n.vy||0)*age),tz=+n.pz+(+n.vz||0)*age;
  if(!isFinite(tx)||!isFinite(ty)||!isFinite(tz))return;
  if(Math.hypot(tx-p.x,tz-p.z)>12||Math.abs(ty-p.y)>12){p.x=tx;p.y=ty;p.z=tz;}else{const k=1-Math.exp(-dt*22);p.x+=(tx-p.x)*k;p.y+=(ty-p.y)*k;p.z+=(tz-p.z)*k;}
  p.vx=+n.vx||0;p.vy=+n.vy||0;p.vz=+n.vz||0;const md=['ground','sky','glide'].includes(n.md)?n.md:p.mode;
  if(md!==p.mode){p.mode=md;p.f.gl.visible=md==='glide';}p.ground=n.g&&md==='ground'?(p.ground||{y1:p.y}):null;}
function selectSlotP(p,i){if(!p.alive||p.downed)return;if(p.cur!==i){p.cur=i;p.reloadT=0;p.useT=0;p.useItem=null;p.cd=Math.max(p.cd,0.25);}}
function aimDirFrom(p,tx,ty,tz){const fwd={x:-Math.sin(p.yaw),z:-Math.cos(p.yaw)},rt={x:Math.cos(p.yaw),z:-Math.sin(p.yaw)};const ox=p.x+fwd.x*0.5+rt.x*0.18,oy=p.y+1.32,oz=p.z+fwd.z*0.5+rt.z*0.18;
  let dx=tx-ox,dy=ty-oy,dz=tz-oz;const l=Math.hypot(dx,dy,dz)||1;return {x:dx/l,y:dy/l,z:dz/l};}
function aimPoint(){const p=me;const cp=camera.position;const d=new T.Vector3();camera.getWorldDirection(d);const rb=rayBoxes(cp.x,cp.y,cp.z,d.x,d.y,d.z,400);const rp=rayPlayers(cp.x,cp.y,cp.z,d.x,d.y,d.z,rb.t,p);let t=Math.min(rb.t,rp.t);if(t<3)t=3;
  return [cp.x+d.x*t,cp.y+d.y*t,cp.z+d.z*t];}
function interactUI(){interactUI0();const show=isTouch&&$('act').classList.contains('show');const b=$('tUse');b.classList.toggle('show',show);if(show){const na=me.nearAct;b.textContent=me.nearVan?'🚐 HOLD':na&&na.revive?'❤️ HOLD TO REVIVE':na&&na.chest?'📦 OPEN':'✋ PICK UP';}}
function interactUI0(){if(NET.role==='client')findAct(me);const nearAct=me.nearAct,nearVan=me.nearVan;
  const el=$('act');$('actKey').style.display=isTouch?'none':'';if(!me.alive||me.mode!=='ground'){el.classList.remove('show');return;}if(nearVan&&!me.downed){el.classList.add('show');$('actKey').textContent=keyName(SET.keys.interact);$('actTxt').textContent='Hold to bring back your team';$('actTxt').style.color='#5ee0ff';return;}
  if(!nearAct||me.downed){el.classList.remove('show');return;}el.classList.add('show');$('actKey').textContent=keyName(SET.keys.interact);
  if(nearAct.revive){$('actTxt').textContent='Hold to revive '+nearAct.revive.name+' '+Math.round(nearAct.revive.reviveT/5*100)+'%';$('actTxt').style.color='#5ee0ff';return;}
  if(nearAct.chest){$('actTxt').textContent='Open Chest';$('actTxt').style.color='#ffd23f';}else{const it=nearAct.loot.it;$('actTxt').textContent=it.kind==='gun'?RAR[it.rar].n+' '+WEP[it.type].name:HEALS[it.type].name+' ×'+it.count;$('actTxt').style.color=it.kind==='gun'?RAR[it.rar].css:'#fff';}
}
function doInteract(p){const na=p.nearAct;if(!na)return;if(na.chest){openChest(p,na.chest);return;}const l=na.loot;if(!l)return;const it=l.it;
  if(giveItem(p,it)){removeLoot(l);sfx('pickup',p);if(p.cur<0&&it.kind==='gun')p.cur=p.slots.indexOf(it);}
  else{const i=p.cur>=0?p.cur:0;const old=p.slots[i];p.slots[i]=it;removeLoot(l);if(old)dropItem(old,p.x,p.y+0.05,p.z);sfx('pickup',p);}p.reloadT=0;}

// ---------------- animation ----------------
function poseGun(ph,sp,pitch,armed){const s=Math.sin(ph),c=Math.cos(ph),k=Math.min(1,sp/5.5);const legs={hipL:s*0.9*k,hipR:-s*0.9*k,knL:-(0.2+Math.max(0,c)*1.25*k),knR:-(0.2+Math.max(0,-c)*1.25*k)};
  if(!armed)return Object.assign(legs,{shLx:-s*0.9*k+0.1,shRx:s*0.9*k+0.1,shLz:-0.2,shRz:0.2,elL:0.9,elR:0.9,bx:-0.12*k,by:0.95+Math.abs(c)*0.07*k,bry:s*0.12*k,bz:0,hx:0.1,sx:0,sy:0.7});
  return Object.assign(legs,{shLx:1.4+pitch*0.9,shRx:1.3+pitch*0.9,shLz:0.55,shRz:-0.05,elL:0.55,elR:0.3,bx:-0.06*k,by:0.95+Math.abs(c)*0.06*k,bry:-0.18,bz:0,hx:pitch*0.5,sx:0,sy:0.7});}
function posePick(ph,sp,sw){const s=Math.sin(ph),c=Math.cos(ph),k=Math.min(1,sp/5.5);const a=sw>0?(sw>0.15?2.8:0.6):1.0;
  return {hipL:s*0.9*k,hipR:-s*0.9*k,knL:-(0.2+Math.max(0,c)*1.25*k),knR:-(0.2+Math.max(0,-c)*1.25*k),shLx:-s*0.6*k+0.3,shRx:a,shLz:-0.25,shRz:0.15,elL:0.8,elR:0.4,bx:-0.1*k,by:0.95+Math.abs(c)*0.06*k,bry:sw>0?-0.3:0,bz:0,hx:0.1,sx:0,sy:0.7};}
const POSE_SKY={hipL:0.25,hipR:0.25,knL:-0.4,knR:-0.4,shLx:0.4,shRx:0.4,shLz:-1.35,shRz:1.35,elL:0.3,elR:0.3,bx:0,by:0.95,bry:0,bz:0,hx:1.0,sx:-1.35,sy:1.0};
const POSE_GLIDE={hipL:0.15,hipR:-0.1,knL:-0.3,knR:-0.2,shLx:3.0,shRx:3.0,shLz:-0.25,shRz:0.25,elL:0.2,elR:0.2,bx:0,by:0.95,bry:0,bz:0,hx:0.2,sx:0,sy:0.7};
const POSE_BOARD={hipL:0.2,hipR:-0.2,knL:-0.5,knR:-0.5,shLx:0.3,shRx:0.3,shLz:-1.0,shRz:1.0,elL:0.2,elR:0.2,bx:-0.3,by:0.9,bry:0.6,bz:0,hx:0.2,sx:0,sy:0.7};
const POSE_AIR={hipL:0.9,hipR:0.2,knL:-1.2,knR:-0.4,shLx:2.2,shRx:1.6,shLz:-0.6,shRz:0.6,elL:0.4,elR:0.4,bx:-0.1,by:0.95,bry:0,bz:0,hx:0.1,sx:0,sy:0.7};
const POSE_HEAL={hipL:0.05,hipR:-0.05,knL:-0.1,knR:-0.1,shLx:1.1,shRx:1.1,shLz:0.5,shRz:-0.5,elL:1.3,elR:1.3,bx:0.1,by:0.95,bry:0,bz:0,hx:-0.4,sx:0,sy:0.7};
const EB={hipL:0.06,hipR:-0.06,knL:-0.08,knR:-0.08,shLx:0.1,shRx:0.1,shLz:-0.22,shRz:0.22,elL:0.35,elR:0.35,bx:0,by:0.95,bry:0,bz:0,hx:0,sx:0,sy:0.7};
function emotePose(id,t){const S=Math.sin,a=x=>0.5+0.5*S(x),P=o=>Object.assign({},EB,o);let spin=0,pose;const tw=Math.min(1,t*4);
  switch(id){
  case 'wave':pose=P({shRx:2.9*tw,shRz:0.35+0.35*S(t*14),elR:0.5,hx:0.05,bz:-0.05});break;
  case 'clap':{const k=a(t*16);pose=P({shLx:1.25,shRx:1.25,shLz:-0.15-0.45*k,shRz:0.15+0.45*k,elL:0.9,elR:0.9,by:0.95+0.02*S(t*8)});break;}
  case 'thumbs':pose=P({shRx:1.35,elR:1.4,shRz:0.15,hx:0.12*S(t*5),bz:-0.05});break;
  case 'salute':pose=P({shRx:1.65,shRz:1.0,elR:2.45,hx:-0.05,shLz:-0.08,shRz2:0});break;
  case 'bow':{const k=t<0.6?t/0.6:t<1.8?1:Math.max(0,1-(t-1.8)/0.6);pose=P({bx:0.75*k,hx:0.3*k,shLx:0.25*k,shRx:-0.1,elR:1.4*k,shRz:0.5*k});break;}
  case 'laugh':pose=P({bx:-0.18+0.08*S(t*14),by:0.95+0.02*S(t*14),shLx:0.55,shRx:0.55,shLz:0.25,shRz:-0.25,elL:1.6,elR:1.6,hx:-0.3});break;
  case 'jacks':{const k=a(t*7-1.57);pose=P({shLz:-0.25-2.6*k,shRz:0.25+2.6*k,elL:0.2,elR:0.2,by:0.95+0.18*Math.abs(S(t*7-1.57)),knL:-0.25*k,knR:-0.25*k});break;}
  case 'robot':{const st=Math.floor(t*3)%4;const A=[[1.57,1.57,0,0],[0.2,0,1.57,1.57],[1.57,1.57,1.57,1.57],[0.8,2.4,0.8,2.4]][st];pose=P({shLx:A[0],elL:A[1],shRx:A[2],elR:A[3],bry:[0.35,-0.35,0,0.2][st],hx:[0,0.2,-0.1,0][st],by:0.93});break;}
  case 'guitar':pose=P({shLx:1.0,shLz:-0.7,elL:0.5,shRx:0.55,shRz:0.2,elR:1.3+0.45*S(t*18),bx:-0.15,by:0.93+0.03*S(t*9),knL:-0.25,knR:-0.25,hx:0.15+0.15*S(t*9)});break;
  case 'chicken':{const k=a(t*12);pose=P({shLx:0.3,shRx:0.3,shLz:-0.5-0.7*k,shRz:0.5+0.7*k,elL:2.5,elR:2.5,knL:-0.3*k,knR:-0.3*k,by:0.92+0.03*k,hx:-0.15+0.3*k,bx:0.15});break;}
  case 'roof':{const k=a(t*8);pose=P({shLx:2.6+0.35*k,shRx:2.6+0.35*k,elL:1.0-0.7*k,elR:1.0-0.7*k,shLz:-0.3,shRz:0.3,by:0.93+0.05*k,knL:-0.2*k,knR:-0.2*k,hx:-0.2});break;}
  case 'hula':pose=P({bz:0.18*S(t*5),bry:0.25*S(t*5+1),shLz:-1.3,shRz:1.3,elL:0.6+0.4*S(t*5),elR:0.6-0.4*S(t*5),shLx:0.3,shRx:0.3,knL:-0.2,knR:-0.2});break;
  case 'spin':spin=t*9;pose=P({shLz:-1.5,shRz:1.5,elL:0.2,elR:0.2,by:0.95+0.03*S(t*12),hx:-0.1});break;
  case 'flex':{const k=a(t*5);pose=P({shLz:-1.45,shRz:1.45,shLx:0.1,shRx:0.1,elL:1.9+0.5*k,elR:1.9+0.5*(1-k),bx:-0.1,bry:0.15*S(t*5)});break;}
  case 'disco':{const up=S(t*5)>0;pose=P({shRx:up?2.7:0.5,shRz:up?0.7:-0.5,elR:0.15,shLz:-0.45,elL:1.6,shLx:0.4,bz:up?-0.12:0.12,by:0.93,knL:up?-0.3:0,knR:up?0:-0.3});break;}
  case 'pushups':{const k=a(t*5);pose=P({sx:-1.35,sy:0.32+0.13*k,shLx:1.57,shRx:1.57,shLz:-0.25,shRz:0.25,elL:1.2*(1-k),elR:1.2*(1-k),hx:0.9,hipL:0,hipR:0,knL:0,knR:0});break;}
  case 'tantrum':{const s1=Math.max(0,S(t*11)),s2=Math.max(0,-S(t*11));pose=P({hipL:0.9*s1,knL:-1.2*s1,hipR:0.9*s2,knR:-1.2*s2,shLx:2.2+0.8*S(t*15),shRx:2.2-0.8*S(t*15),elL:0.6,elR:0.6,hx:0.25*S(t*15),bx:0.1});break;}
  case 'shuffle':{const s=S(t*12);pose=P({hipL:0.55*s,hipR:-0.55*s,knL:-0.4*Math.abs(s),knR:-0.4*Math.abs(s),by:0.93+0.04*Math.abs(s),shLx:0.6,shRx:0.6,elL:1.4,elR:1.4,bry:0.2*s,bz:0.05*S(t*6)});break;}
  case 'wiggle':pose=P({bz:0.28*S(t*6),bry:0.4*S(t*6+1),shLz:-1.2+0.6*S(t*6),shRz:1.2+0.6*S(t*6+2),elL:0.8+0.6*S(t*9),elR:0.8+0.6*S(t*9+1),hx:0.2*S(t*6+3),knL:-0.3*a(t*6),knR:-0.3*a(t*6+3.1),by:0.92+0.04*S(t*12)});break;
  case 'champ':{const k=a(t*6);pose=P({shLx:2.95,shRx:2.95,shLz:-0.12,shRz:0.12,elL:0.3+0.3*k,elR:0.3+0.3*k,by:0.95+0.06*k,hx:-0.25,knL:-0.15*k,knR:-0.15*k});break;}
  default:pose=AV.poseIdle(t);}
  return {pose,spin};}
function playEmote(p,id,fromNet){const E=EMOTES.find(e=>e.id===id);if(!E||!p||!p.alive||p.downed||p.inShip||p.mode!=='ground')return false;p.emote={id,t:0,E};
  if(p.isMe){sfx('emote');if(NET.role==='client'&&!fromNet){NET.inp.emN=(NET.inp.emN|0)+1;NET.inp.em=id;}}
  if(NET.role==='host')ev({k:'em',pid:p.pid,id});return true;}
function poseCrawl(ph){const s=Math.sin(ph);return {hipL:-0.2+s*0.3,hipR:-0.2-s*0.3,knL:-0.6,knR:-0.6,shLx:2.6+s*0.5,shRx:2.6-s*0.5,shLz:-0.3,shRz:0.3,elL:0.3,elR:0.3,bx:0,by:0.95,bry:0,bz:0,hx:1.1,sx:-1.4,sy:0.32};}
function poseDead(t){const k=Math.min(1,t/0.7);return {hipL:0.5*k,hipR:0.1,knL:-0.4,knR:-0.8*k,shLx:2.6*k,shRx:1.8*k,shLz:-1.2*k,shRz:1.3*k,elL:0.3,elR:0.6,bx:0.3*k,by:0.95,bry:0.2*k,bz:0,hx:-0.5*k,sx:1.5*k*k,sy:0.7-0.45*k};}
function drawPlayer(p,dt,c){const f=p.f,ch=f.ch;
  if(p.inShip){f.g.visible=false;return;}if(c&&(p.x-c.x)**2+(p.z-c.z)**2>(p.mode==='ground'?Math.min(SET.view,170):SET.view*1.2)**2){f.g.visible=false;return;}
  if(!p.alive){if(p.deadT>2.2){f.g.visible=false;return;}f.g.visible=true;AV.applyPose(ch,poseDead(p.deadT),1);f.gun.visible=false;f.gl.visible=false;if(p.deadT>1.4){const s=Math.max(0.01,1-(p.deadT-1.4)/0.8);ch.root.scale.setScalar(0.82*s);}f.g.position.set(p.x,p.y,p.z);return;}
  f.g.visible=true;f.g.position.set(p.x,p.y,p.z);f.g.rotation.y=p.yaw;
  const it=cur(p);let key;if(p.netKey!=null&&!(p.isMe&&p.selHold>0))key=p.downed?'':p.netKey==='p'?'pick:'+p.cos.pick:p.netKey;else key=p.downed?'':p.cur<0?'pick:'+p.cos.pick:it&&it.kind==='gun'?it.type+it.rar:'';const holdPick=key.startsWith('pick:');
  if(key!==f.gunKey){f.gunKey=key;f.gun.clear();if(holdPick){const m=pickModel(p.cos.pick);m.rotation.x=-Math.PI/2+0.3;m.position.set(0.1,-0.05,0.25);f.gun.add(m);}else if(key)f.gun.add(gunModel(key.slice(0,-1),+key.slice(-1)));}
  f.gun.visible=!!key&&p.mode==='ground'&&p.useT<=0;f.gun.rotation.x=holdPick?(p.swingT>0.15?-1.0:p.swingT>0?0.9:0):p.pitch*0.85;
  const hs=Math.hypot(p.vx,p.vz);let tgt;const k=1-Math.exp(-dt*14);
  if(p.mode==='sky'){tgt=POSE_SKY;f.gl.visible=false;}else if(p.mode==='glide'){f.gl.visible=true;tgt=f.gl.userData.board?POSE_BOARD:POSE_GLIDE;}
  else if(p.downed)tgt=poseCrawl(p.phase);else if(p.useT>0)tgt=POSE_HEAL;
  else if(!p.ground)tgt=Object.assign({},POSE_AIR,key&&!holdPick?{shLx:1.4+p.pitch,shRx:1.3+p.pitch,shLz:0.55,shRz:-0.05,elL:0.55,elR:0.3}:{});
  else if(holdPick)tgt=posePick(p.phase,hs,p.swingT);else tgt=poseGun(p.phase,hs,p.pitch,!!key);
  if(p.emote){const em=p.emote;em.t+=dt;const moving=hs>1.2||!p.ground||p.mode!=='ground'||p.downed||p.useT>0;const lim=em.E.loop?12:em.E.dur;
    if(moving||em.t>lim)p.emote=null;else{const r=emotePose(em.id,em.t);tgt=r.pose;f.gun.visible=false;f.g.rotation.y=p.yaw+r.spin;}}
  AV.applyPose(ch,tgt,k);ch.root.scale.setScalar(0.82);if(ch.cape)ch.cape.rotation.x=0.15+Math.min(1,hs*0.12);
  if(f.tag){const mate=p.team===0;f.tag.visible=SET.tags&&(mate?true:me&&(p.x-me.x)**2+(p.z-me.z)**2<35*35&&p.mode==='ground'&&los(me,p));}}

// ---------------- camera ----------------
let emoCam=0;const camPos=new T.Vector3(),camLook=new T.Vector3();let camSnap=true,fovNow=70;
function updateCamera(dt){
  if(state==='lobby'){const side=$('locker').classList.contains('show')||$('shop').classList.contains('show');const wide=camera.aspect>1.1;
    const tp=new T.Vector3(side&&wide?-2.4:0,2.0,camera.aspect<0.8?8.8:6.6),tl=new T.Vector3(side&&wide?-2.4:0,1.35,0);
    if(camSnap){camPos.copy(tp);camLook.copy(tl);camSnap=false;}camPos.lerp(tp,1-Math.exp(-dt*5));camLook.lerp(tl,1-Math.exp(-dt*5));camera.position.copy(camPos);camera.lookAt(camLook);setFov(camera.aspect<0.8?72:55);return;}
  let tgt=focus();if(AUTO&&me&&!me.alive){const a=players.find(p=>p.alive&&!p.inShip);if(a)tgt=a;}
  if(me&&me.inShip&&ship){const d=new T.Vector3(Math.sin(camYaw)*Math.cos(camPitch),-Math.sin(camPitch),Math.cos(camYaw)*Math.cos(camPitch)).multiplyScalar(40);
    const px=-d.z/40,pz=d.x/40;camera.position.set(ship.x+d.x+px*14,ship.y+22+d.y,ship.z+d.z+pz*14);camera.lookAt(ship.x-d.x*0.8+px*30,ship.y-45,ship.z-d.z*0.8+pz*30);setFov(SET.fov);return;}
  if(!tgt)return;const mine=tgt===me&&!AUTO;emoCam+=((mine&&me.emote?Math.PI:0)-emoCam)*Math.min(1,dt*3);const yaw=mine?camYaw+emoCam:tgt.yaw,pitch=mine?(me.emote?-0.12:camPitch):-0.15;
  const aiming=mine&&me.aim&&me.mode==='ground';const scoped=aiming&&cur(me)&&cur(me).type==='sniper';
  const back=tgt.mode==='ground'?(aiming?2.0:tgt.downed?3.0:3.6):6.5,side=tgt.mode==='ground'?(aiming?0.62:0.85):0,up=tgt.mode==='ground'?(tgt.downed?1.0:1.7):2.4;
  const dir={x:-Math.sin(yaw)*Math.cos(pitch),y:Math.sin(pitch),z:-Math.cos(yaw)*Math.cos(pitch)},rt={x:Math.cos(yaw),z:-Math.sin(yaw)};
  let cx=tgt.x+rt.x*side-dir.x*back,cy=tgt.y+up-dir.y*back,cz=tgt.z+rt.z*side-dir.z*back;
  const vx=cx-tgt.x,vy=cy-(tgt.y+up),vz=cz-tgt.z;const L=Math.hypot(vx,vy,vz);const r=rayBoxes(tgt.x,tgt.y+up,tgt.z,vx/L,vy/L,vz/L,L+0.3);
  if(r.b){const t=Math.max(0.3,r.t-0.3);cx=tgt.x+vx/L*t;cy=tgt.y+up+vy/L*t;cz=tgt.z+vz/L*t;}
  if(scoped){cx=tgt.x+rt.x*0.1;cy=tgt.y+1.62;cz=tgt.z+rt.z*0.1;}
  camera.position.set(cx,cy,cz);if(shake>0){camera.position.x+=rand(-1,1)*shake;camera.position.y+=rand(-1,1)*shake;shake=Math.max(0,shake-dt*2);}
  camera.lookAt(cx+dir.x*10,cy+dir.y*10,cz+dir.z*10);setFov(scoped?16:aiming?SET.fov-20:tgt.mode==='sky'?SET.fov+10:SET.fov);$('scope').classList.toggle('show',!!scoped);
  if(mine&&recoil>0){camPitch+=recoil*0.6;recoil*=0.5;if(recoil<0.001)recoil=0;}}
function setFov(f){if(Math.abs(fovNow-f)>0.05){fovNow+=(f-fovNow)*0.25;camera.fov=fovNow;camera.updateProjectionMatrix();}}

// ---------------- lobby ----------------
const lobbyG=new T.Group();let lobbyFigs=[],lobbyKey='',lobbyYaw=Math.PI,preview=null;
function pad(x){const g=add(lobbyG,new T.Group());g.position.x=x;add(g,outline(mesh(cyl(1.4,1.55,0.35,40),M(0x2a2350),0,-0.17,0),0.04));const r=add(g,mesh(G('lring2',()=>{const t=new T.TorusGeometry(1.42,0.05,8,48);t.rotateX(Math.PI/2);return t;}),MB(0x5ee0ff),0,0.02,0));
  add(g,mesh(cyl(1.35,1.35,6,32,true),new T.MeshBasicMaterial({color:0x5ee0ff,transparent:true,opacity:0.07,side:T.DoubleSide,depthWrite:false}),0,3,0));return g;}
const PADX=[0,-3.4,3.4,-6.6];const pads=PADX.map(pad);scene.add(lobbyG);
let mateLooks=[];
function rebuildLobby(){const d=nr();const ts={solo:1,duos:2,squads:4}[d.team]||1;const sk=preview&&preview.cat==='skin'?preview.it:(SKINS.find(s=>s.id===d.eq.skin)||SKINS[0]);
  const gid=preview&&preview.cat==='glider'?preview.it.id:null;const pk=preview&&preview.cat==='pick'?preview.it.id:null;
  while(mateLooks.length<3)mateLooks.push(botAvatar());const party=NET.role==='off'?[]:NET.members.filter(m=>m.id!==NET.myId);const ts2=Math.max(ts,party.length+1);
  const key=JSON.stringify([sk.id,ts2,gid,pk,preview&&preview.cat,party.map(m=>m.skin)]);if(key===lobbyKey)return;lobbyKey=key;for(const f of lobbyFigs)f.g.parent.remove(f.g);lobbyFigs=[];
  pads.forEach((pd,i)=>{pd.visible=i<ts2;if(i>=ts2)return;const lk=i===0?{av:sk.av,ex:sk.ex}:party[i-1]?lookOf(party[i-1].skin):mateLooks[i-1];const f=makeFig(lk.av,lk.ex,gid||'classic',{lite:i>0});f.g.scale.setScalar(i===0?1.2:1.0);pd.add(f.g);
    if(i===0){f.gl.visible=!!gid;if(pk){const m=pickModel(pk);m.rotation.x=-Math.PI/2+0.3;m.position.set(0.1,-0.05,0.25);f.gun.add(m);}}f.ph=i*1.3;lobbyFigs.push(f);});}
let lobbyT=0,drag=null;
function stepLobby(dt){lobbyT+=dt;if(!drag)lobbyYaw+=dt*0.25;lobbyFigs.forEach((f,i)=>{f.g.rotation.y=i===0?lobbyYaw:Math.PI+Math.sin(lobbyT*0.5+i)*0.3;const gl=i===0&&f.gl.visible;
    AV.applyPose(f.ch,gl?(f.gl.userData.board?POSE_BOARD:POSE_GLIDE):i===0&&preview&&preview.cat==='pick'?posePick(0,0,(lobbyT%1.4)<0.3?(lobbyT%1.4):0):i===0&&preview&&preview.cat==='emote'?emotePose(preview.it.id,lobbyT%Math.max(2,preview.it.dur+0.6)).pose:AV.poseIdle(lobbyT+f.ph),1-Math.exp(-dt*8));f.ch.root.scale.setScalar(0.82);
    f.g.position.y=gl?0.5+Math.sin(lobbyT*2)*0.1:0;if(f.ch.cape)f.ch.cape.rotation.x=0.15;});
  if(preview&&preview.cat==='trail'&&Math.random()<dt*25){const p={x:pads[0].position.x+rand(-0.6,0.6),y:0.3,z:rand(-0.6,0.6),yaw:0,cos:{trail:preview.it.id}};trailPuff(p);}updateFx(dt);}
$('c').addEventListener('pointerdown',e=>{if(state==='lobby')drag={x:e.clientX,y:lobbyYaw};});addEventListener('pointermove',e=>{if(drag)lobbyYaw=drag.y+(e.clientX-drag.x)*0.012;});addEventListener('pointerup',()=>{drag=null;});
function onProfile(){const d=nr();const tier=tierOf(d.xp),into=d.xp-(tier-1)*BP_XP;$('lvNum').textContent=tier;$('lvBar').style.width=(tier>=BP_TIERS?100:Math.round(into/BP_XP*100))+'%';$('lvTxt').textContent=tier>=BP_TIERS?'MAX':into+' / '+BP_XP+' XP';
  $('pName').textContent=prof.name||'Player';$('stWins').textContent=d.wins;$('stKills').textContent=d.kills;$('stMatches').textContent=d.matches;
  for(const el of document.querySelectorAll('.nbN'))el.textContent=Math.max(0,prof.nb|0);for(const el of document.querySelectorAll('.rcN'))el.textContent=d.coins;
  $('bpTier').textContent='Tier '+tier;$('bpBar').style.width=(tier>=BP_TIERS?100:Math.round(into/BP_XP*100))+'%';$('bpOwned').textContent=d.bp?'✔ Premium owned':'Unlock premium · 1,000 RC';
  for(const b of document.querySelectorAll('[data-team]'))b.classList.toggle('on',b.dataset.team===d.team);for(const b of document.querySelectorAll('[data-build]'))b.classList.toggle('on',(b.dataset.build==='1')===d.build);
  const lt=NET.role==='client'?NET.lobby:{team:d.team,build:d.build};const et=effTeam();$('modeTxt').textContent=({1:'SOLO',2:'DUOS',4:'SQUADS'}[et])+' · '+(lt.build?'BUILD':'ZERO BUILD')+' · 100 PLAYERS'+(partySize()>1?' · PARTY OF '+partySize():'');
  for(const b of document.querySelectorAll('[data-team],[data-build]'))b.disabled=NET.role==='client';if(NET.role==='client'){for(const b of document.querySelectorAll('[data-team]'))b.classList.toggle('on',b.dataset.team===lt.team);for(const b of document.querySelectorAll('[data-build]'))b.classList.toggle('on',(b.dataset.build==='1')===lt.build);}
  $('playBtn').innerHTML=NET.role==='client'?'READY<small>WAITING FOR HOST</small>':'PLAY<small>DROP IN</small>';if(NET.role==='host')netLobby();
  if(state==='lobby')rebuildLobby();if($('shop').classList.contains('show'))renderShop();if($('locker').classList.contains('show'))renderLocker();if($('bpScreen').classList.contains('show'))renderBP();}
function showLobby(){$('lobbyUI').classList.add('show');music(true);}function hideLobby(){$('lobbyUI').classList.remove('show');closePanels();}
function closePanels(){for(const id of ['shop','locker','bpScreen'])$(id).classList.remove('show');for(const t of document.querySelectorAll('.tab'))t.classList.toggle('on',t.id==='tabLobby');preview=null;lobbyKey='';rebuildLobby();}
function openPanel(id,tab){closePanels();$(id).classList.add('show');for(const t of document.querySelectorAll('.tab'))t.classList.toggle('on',t.id===tab);if(id==='shop')renderShop();if(id==='locker')renderLocker();if(id==='bpScreen')renderBP();}
$('tabLobby').onclick=()=>{sfx('click');closePanels();};$('tabShop').onclick=()=>{sfx('click');openPanel('shop','tabShop');};$('tabLocker').onclick=()=>{sfx('click');openPanel('locker','tabLocker');};$('tabBP').onclick=()=>{sfx('click');openPanel('bpScreen','tabBP');};
$('bpCard').onclick=()=>{sfx('click');openPanel('bpScreen','tabBP');};
for(const b of document.querySelectorAll('[data-team]'))b.onclick=()=>{sfx('click');saveNr({team:b.dataset.team});};
for(const b of document.querySelectorAll('[data-build]'))b.onclick=()=>{sfx('click');saveNr({build:b.dataset.build==='1'});};
// ---- thumbnails ----
const thumbs={};let tR=null,tS=null,tC=null;
function thumb(cat,it){const k=cat+':'+it.id;if(thumbs[k])return thumbs[k];
  if(cat==='emote'){const c=document.createElement('canvas');c.width=c.height=150;const x=c.getContext('2d');const g=x.createRadialGradient(75,75,10,75,75,80);g.addColorStop(0,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle=g;x.fillRect(0,0,150,150);x.font='86px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(it.ic,75,82);return thumbs[k]=c.toDataURL();}
  if(cat==='trail'){const c=document.createElement('canvas');c.width=c.height=150;const x=c.getContext('2d');const cols=it.c?it.c.map(v=>'#'+v.toString(16).padStart(6,'0')):['#ff5f5f','#ffb23f','#ffe14d','#5fe07a','#4fb0ff','#a06bff'];
    for(let i=0;i<46;i++){x.fillStyle=cols[i%cols.length];const t=i/46;x.beginPath();x.arc(20+t*110,120-Math.sin(t*3.1)*70+rand(-6,6),3+t*9,0,7);x.fill();}return thumbs[k]=c.toDataURL();}
  if(!tR){tR=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});tR.setSize(180,180,false);tS=new T.Scene();tS.add(new T.HemisphereLight(0xffffff,0x9aa0c0,0.8));const d=new T.DirectionalLight(0xffffff,0.6);d.position.set(-2,4,-4);tS.add(d);tC=new T.PerspectiveCamera(30,1,0.1,60);}
  let m;if(cat==='skin'){const ch=AV.build(it.av,{});skinExtras(ch,it.ex);m=ch.root;}else if(cat==='pick'){m=pickModel(it.id);m.rotation.z=0.6;}else m=gliderMesh(it.id);
  tS.add(m);const bb=new T.Box3().setFromObject(m);const c=bb.getCenter(new T.Vector3()),s=bb.getSize(new T.Vector3());const r=Math.max(s.x,s.y,s.z);
  if(cat==='skin')tC.position.set(c.x+r*0.45,c.y+r*0.15,c.z-r*2.1);else if(cat==='glider')tC.position.set(c.x+r*0.3,c.y+r*1.0,c.z+r*1.6);else tC.position.set(c.x+r*0.6,c.y+r*0.2,c.z-r*2.0);
  tC.lookAt(c);tR.setClearColor(0,0);tR.render(tS,tC);const u=tR.domElement.toDataURL();tS.remove(m);return thumbs[k]=u;}
function itemCard(cat,it,o={}){const b=document.createElement('button');b.className='card'+(o.big?' big':'');b.style.setProperty('--rc',RAR[it.rar].css);
  b.innerHTML='<div class="rar"></div><img alt=""><div class="cn"></div><div class="cp"></div>';b.querySelector('.rar').textContent=RAR[it.rar].n.toUpperCase()+' '+CATN[cat].toUpperCase();
  b.querySelector('img').src=thumb(cat,it);b.querySelector('.cn').textContent=it.name;const cp=b.querySelector('.cp');
  if(o.price!==undefined){if(owns(cat,it.id))cp.textContent='✔ OWNED';else{cp.innerHTML='<span class="rc">RC</span>';cp.append(' '+it.price.toLocaleString());}}else cp.textContent=o.sub||'';
  if(preview&&preview.it===it)b.classList.add('sel');return b;}
// ---- shop ----
function renderShop(){const f=$('shopFeat'),r=$('shopDaily');f.innerHTML='';r.innerHTML='';
  const day=Math.floor(Date.now()/86400000);const forSale=c=>CAT[c].filter(i=>i.price>0&&!i.bp);const skins=forSale('skin');
  const feat=[0,1,2].map(k=>skins[(day*3+k)%skins.length]);
  feat.forEach(it=>{const c=itemCard('skin',it,{big:true,price:it.price});c.onclick=()=>shopPick('skin',it);f.append(c);});
  const daily=[...forSale('emote'),...forSale('pick'),...forSale('glider'),...forSale('trail'),...skins.filter(s=>!feat.includes(s))];
  daily.forEach(it=>{const cat=catOf(it);const c=itemCard(cat,it,{price:it.price});c.onclick=()=>shopPick(cat,it);r.append(c);});
  const pk=$('packs');pk.innerHTML='';PACKS.forEach(p=>{const b=document.createElement('button');b.className='pack';b.innerHTML='<div class="pc"><span class="rc big">RC</span><b></b></div><div class="pn"></div>';
    b.querySelector('b').textContent=p.coins.toLocaleString();b.querySelector('.pn').innerHTML='<span class="nb">N</span> '+p.nb+' N Bucks';b.onclick=()=>confirmBox('Are you sure?','Buy '+p.coins.toLocaleString()+' Royale Coins for '+p.nb+' N Bucks?',()=>buyPack(p));pk.append(b);});
  $('shopSel').hidden=!preview;if(preview){const it=preview.it;$('ssName').textContent=it.name;$('ssInfo').textContent=RAR[it.rar].n+' '+CATN[preview.cat];const own=owns(preview.cat,it.id);
    $('ssBuy').textContent=own?'OWNED':'BUY · '+it.price.toLocaleString()+' RC';$('ssBuy').disabled=own;}}
function shopPick(cat,it){sfx('click');preview={cat,it};lobbyKey='';rebuildLobby();renderShop();}
$('ssBuy').onclick=()=>{if(!preview)return;const {cat,it}=preview;if(nr().coins<it.price){toast('Not enough Royale Coins. Scroll down to get more!');return;}
  confirmBox('Are you sure?','Buy '+it.name+' for '+it.price.toLocaleString()+' Royale Coins?',async()=>{const ok=await txn(d=>{const n=d.nr;if((n.coins|0)<it.price)return false;n.coins=(n.coins|0)-it.price;n.inv=(n.inv||[]).concat([cat+':'+it.id]);n.eq=Object.assign({},n.eq||{},{[cat]:it.id});});
    if(ok){sfx('buy');toast(it.name+(cat==='emote'?' is yours! Use it from the 😀 emote button.':' is yours! Equipped.'));}});};
async function buyPack(p){if((prof.nb|0)<p.nb){toast('You need '+p.nb+' N Bucks. Play any Nelvin game to earn 1 per minute.');return;}
  const ok=await txn(d=>{if((d.nb|0)<p.nb)return false;d.nb=(d.nb|0)-p.nb;d.nr.coins=(d.nr.coins|0)+p.coins;});if(ok){sfx('buy');toast('+'+p.coins.toLocaleString()+' Royale Coins!');}}
// ---- locker ----
let lockCat='skin';
function renderLocker(){const g=$('lkGrid');g.innerHTML='';const d=nr();for(const t of document.querySelectorAll('.lkTab'))t.classList.toggle('on',t.dataset.cat===lockCat);
  const isE=lockCat==='emote';for(const it of CAT[lockCat]){const own=owns(lockCat,it.id);const c=itemCard(lockCat,it,{sub:isE?(own?'✔ OWNED · tap to preview':it.bp?'🔒 Battle Pass tier '+it.bp:'🔒 In the Item Shop'):d.eq[lockCat]===it.id?'✔ EQUIPPED':own?'Tap to equip':it.bp?'🔒 Battle Pass tier '+it.bp:'🔒 In the Item Shop'});if(!own)c.classList.add('locked');if(!isE&&d.eq[lockCat]===it.id)c.classList.add('eq');
    c.onclick=()=>{sfx('click');preview={cat:lockCat,it};lobbyKey='';rebuildLobby();if(!isE&&own&&d.eq[lockCat]!==it.id){saveNr({eq:{[lockCat]:it.id}});toast(it.name+' equipped!');}renderLocker();};g.append(c);}}
for(const t of document.querySelectorAll('.lkTab'))t.onclick=()=>{lockCat=t.dataset.cat;preview=null;lobbyKey='';rebuildLobby();renderLocker();};
// ---- battle pass ----
function renderBP(){const d=nr();const tier=tierOf(d.xp);const row=$('bpRow');row.innerHTML='';
  for(const b of BP){const col=document.createElement('div');col.className='tierCol'+(b.t<=tier?' got':'');const h=document.createElement('div');h.className='tn';h.textContent=b.t;col.append(h);
    const mk=(rw,prem)=>{const c=document.createElement('div');c.className='rw'+(prem?' prem':'');if(!rw){c.classList.add('empty');return c;}
      if(rw.coins){c.innerHTML='<span class="rc big">RC</span><b></b>';c.querySelector('b').textContent=rw.coins;}else{const img=document.createElement('img');img.src=thumb(rw.cat,rw.item);c.append(img);const n=document.createElement('div');n.className='rn';n.textContent=rw.item.name;c.append(n);c.style.setProperty('--rc',RAR[rw.item.rar].css);
        c.onclick=()=>{preview={cat:rw.cat,it:rw.item};lobbyKey='';rebuildLobby();};}
      const got=b.t<=tier&&(!prem||d.bp);if(got){const k=document.createElement('i');k.textContent='✔';c.append(k);}else if(prem&&!d.bp){const k=document.createElement('i');k.textContent='🔒';c.append(k);}return c;};
    col.append(mk(b.prem,true),mk(b.free,false));row.append(col);}
  $('bpBuy').hidden=d.bp;$('bpHead').textContent='SEASON 1 · TIER '+tier+' / '+BP_TIERS;}
$('bpBuy').onclick=()=>{if(nr().coins<BP_PRICE){toast('You need 1,000 Royale Coins. Get them at the bottom of the Item Shop.');return;}
  confirmBox('Are you sure?','Unlock the Premium Battle Pass for 1,000 Royale Coins?',async()=>{const ok=await txn(d=>{const n=d.nr;if((n.coins|0)<BP_PRICE||n.bp)return false;n.coins=(n.coins|0)-BP_PRICE;n.bp=true;});if(ok){sfx('buy');toast('Premium Battle Pass unlocked! 🎉');setTimeout(claimCoins,600);}});};
// ---- confirm ----
let confirmFn=null;function confirmBox(t,m,fn){$('cfTitle').textContent=t;$('cfMsg').textContent=m;confirmFn=fn;$('confirm').classList.add('show');}
$('cfNo').onclick=()=>{$('confirm').classList.remove('show');confirmFn=null;};$('cfYes').onclick=()=>{$('confirm').classList.remove('show');const f=confirmFn;confirmFn=null;if(f)f();};

// ---------------- settings ----------------
let bindWait=null;
function keyName(k){if(k===' ')return 'SPACE';if(!k)return '?';return k.length===1?k.toUpperCase():k.replace('Arrow','').toUpperCase();}
function renderSettings(tab){for(const t of document.querySelectorAll('.stTab'))t.classList.toggle('on',t.dataset.t===tab);const b=$('stBody');b.innerHTML='';
  const row=(label,el)=>{const r=document.createElement('div');r.className='srow';const l=document.createElement('label');l.textContent=label;r.append(l,el);b.append(r);};
  const slider=(k,min,max,step=1)=>{const w=document.createElement('div');w.className='sl';const i=document.createElement('input');i.type='range';i.min=min;i.max=max;i.step=step;i.value=SET[k];const v=document.createElement('span');v.textContent=SET[k];
    i.oninput=()=>{SET[k]=+i.value;v.textContent=i.value;saveSet();};w.append(i,v);return w;};
  const toggle=k=>{const t=document.createElement('button');t.className='tog'+(SET[k]?' on':'');t.textContent=SET[k]?'ON':'OFF';t.onclick=()=>{SET[k]=!SET[k];saveSet();renderSettings(tab);};return t;};
  const choice=(k,opts)=>{const w=document.createElement('div');w.className='ch';for(const [v,n] of opts){const o=document.createElement('button');o.textContent=n;if(SET[k]===v)o.className='on';o.onclick=()=>{SET[k]=v;saveSet();renderSettings(tab);};if(k==='cross')o.style.cssText='background:'+v+';width:34px;height:28px';w.append(o);}return w;};
  if(tab==='gfx'){row('Graphics quality',choice('quality',[['low','Low'],['medium','Medium'],['high','High']]));row('View distance',slider('view',120,420,10));row('Field of view',slider('fov',60,95));
    row('Name tags',toggle('tags'));row('Damage numbers',toggle('nums'));row('Crosshair color',choice('cross',[['#ffffff',''],['#5ee0ff',''],['#7dffa8',''],['#ffd23f',''],['#ff5a5a','']]));}
  else if(tab==='audio'){row('Master volume',slider('master',0,100));row('Sound effects',slider('sfx',0,100));row('Music',slider('music',0,100));}
  else if(tab==='sens'){row('Mouse sensitivity',slider('sens',1,100));row('Aim / scope sensitivity',slider('aimSens',1,100));row('Touch look sensitivity',slider('touchSens',1,100));row('Invert look up/down',toggle('invert'));}
  else{for(const k in KEY_LABELS){const btn=document.createElement('button');btn.className='key'+(bindWait===k?' wait':'');btn.textContent=bindWait===k?'Press a key…':keyName(SET.keys[k]);btn.onclick=()=>{bindWait=k;renderSettings(tab);};row(KEY_LABELS[k],btn);}
    const rs=document.createElement('button');rs.className='btn gray';rs.textContent='Reset to defaults';rs.style.marginTop='10px';rs.onclick=()=>{SET.keys=Object.assign({},DEF_KEYS);saveSet();renderSettings(tab);};b.append(rs);}}
let stTab='gfx';for(const t of document.querySelectorAll('.stTab'))t.onclick=()=>{stTab=t.dataset.t;renderSettings(stTab);};
$('gearBtn').onclick=()=>{sfx('click');unlockPointer();$('settings').classList.add('show');renderSettings(stTab);};$('stClose').onclick=()=>{$('settings').classList.remove('show');bindWait=null;};

// ---------------- HUD ----------------
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('show'),2600);}
function toast2(m){const t=$('mini');t.textContent=m;t.classList.add('show');clearTimeout(toast2.h);toast2.h=setTimeout(()=>t.classList.remove('show'),900);}
let bigT=0;function big(t,c,d){const el=$('big');el.textContent=t;el.style.color=c;el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');bigT=d;}
function addFeed(text,mine,team,byP){if(!me)return;feed.unshift({text,t:5,mine,team});feed=feed.slice(0,5);ev({k:'f',text,by:byP?byP.pid:-1,team});}
function bigP(p,t,c,d,s){if(!p)return;if(p.isMe){big(t,c,d);if(s)sfx(s);}else if(p.remote)ev({k:'big',to:p.pid,text:t,col:c,d,s});}
function toastP(p,m){if(p.isMe)toast(m);else if(p.remote)ev({k:'toast',to:p.pid,m});}
let hmT=0;function hitMarker(head){$('hitm').className=head?'show head':'show';hmT=0.15;}
let dmgDir=0,dmgT=0;function flashDamage(by){dmgT=0.8;dmgDir=Math.atan2(by.x-me.x,by.z-me.z);shake=0.12;sfx('hurt');}
function renderTeam(){const el=$('teamList');el.innerHTML='';if(teamSize<2)return;for(const p of players.filter(q=>q.team===0)){const d=document.createElement('div');d.className='tm';d.innerHTML='<span class="tn2"></span><div class="tb2"><i class="h"></i><i class="s"></i></div>';d.querySelector('.tn2').textContent=p.isMe?'You':p.name;d.dataset.i=players.indexOf(p);el.append(d);}}
let hudAcc=0,mmCtx=null,bmCtx=null;
function updateHud(dt){if(!me)return;hudAcc+=dt;if(hmT>0){hmT-=dt;if(hmT<=0)$('hitm').className='';}if(bigT>0){bigT-=dt;if(bigT<=0)$('big').classList.remove('pop');}
  if(dmgT>0){dmgT-=dt;$('dmgInd').style.opacity=Math.min(1,dmgT*1.5);$('dmgInd').style.transform=`translate(-50%,-50%) rotate(${-(dmgDir-camYaw)+Math.PI}rad)`;}else $('dmgInd').style.opacity=0;
  {let k=-1,txt='',mode='';const ru=me.alive?me.revUi:null;if(ru){k=ru.k;txt=ru.txt;mode=ru.mode;}
    const el=$('revInd');el.classList.toggle('show',k>=0);if(k>=0){$('revArc').style.strokeDashoffset=(1-clamp(k,0,1))*289;$('revTxt').textContent=txt;el.dataset.mode=mode;}}
  if(hudAcc<0.1)return;hudAcc=0;const F=focus()||me;
  $('hpBar').style.width=Math.max(0,F.hp)+'%';$('hpTxt').textContent=Math.ceil(Math.max(0,F.hp));$('shBar').style.width=F.sh+'%';$('shTxt').textContent=Math.ceil(F.sh);$('hpBar').style.background=F.downed?'linear-gradient(90deg,#ff5a5a,#ff9a9a)':'';
  $('alive').textContent=players.filter(p=>p.alive).length;$('kills').textContent=me.kills;
  if(storm){const s=storm,m=Math.max(0,Math.ceil(s.t));$('stormTxt').textContent=s.t>5000?'Final storm':(s.stage==='shrink'?'Storm closing ':'Storm shrinks in ')+Math.floor(m/60)+':'+String(m%60).padStart(2,'0');}else $('stormTxt').textContent=ship?'Drop ship over the island':'';
  $('stormWarn').classList.toggle('show',!!me.inStorm&&me.alive);
  for(const d of $('teamList').children){const p=players[+d.dataset.i];if(!p)continue;d.classList.toggle('dead',!p.alive);d.classList.toggle('down',p.downed);d.querySelector('.h').style.width=(p.alive?p.hp:0)+'%';d.querySelector('.s').style.width=(p.alive&&!p.downed?p.sh:0)+'%';}
  const sl=$('slots');if(sl.children.length!==6){sl.innerHTML='';for(let i=-1;i<5;i++){const d=document.createElement('button');d.className='slot';d.innerHTML='<span class="k"></span><span class="ic"></span><span class="nm"></span><span class="cnt"></span>';d.onpointerdown=e=>{e.stopPropagation();selectSlot(i);};sl.append(d);}}
  for(let i=-1;i<5;i++){const d=sl.children[i+1],it=i<0?null:me.slots[i];d.querySelector('.k').textContent=keyName(SET.keys[i<0?'pickaxe':'slot'+(i+1)]);d.classList.toggle('on',i===me.cur&&!buildOn);
    d.style.setProperty('--rc',i<0?'#8a93a8':it?(it.kind==='gun'?RAR[it.rar].css:'#5d6377'):'transparent');d.querySelector('.ic').textContent=i<0?'⛏️':it?(it.kind==='gun'?'🔫':HEALS[it.type].icon):'';
    d.querySelector('.nm').textContent=i<0?'Pickaxe':it?(it.kind==='gun'?WEP[it.type].name:HEALS[it.type].name):'';d.querySelector('.cnt').textContent=it?(it.kind==='gun'?it.mag:'×'+it.count):'';}
  const it=cur(me);$('ammo').textContent=buildOn?'BUILD MODE':it&&it.kind==='gun'?(me.reloadT>0?'Reloading…':it.mag+' / ∞'):'';
  if(buildMode){for(const m of MATS){const e=document.querySelector('[data-mat="'+m+'"]');e.querySelector('b').textContent=me.mats[m]|0;e.classList.toggle('on',m===matSel);}for(const b of document.querySelectorAll('[data-piece]'))b.classList.toggle('on',buildOn&&b.dataset.piece===piece);$('tBuild').classList.toggle('on',buildOn);}
  $('useBar').classList.toggle('show',me.useT>0);if(me.useT>0&&me.useItem){$('useFill').style.width=Math.round((1-me.useT/HEALS[me.useItem.type].time)*100)+'%';$('useTxt').textContent='Using '+HEALS[me.useItem.type].name;}
  const fe=$('feed');fe.innerHTML='';for(const f of feed){const d=document.createElement('div');d.textContent=f.text;if(f.mine)d.className='mine';else if(f.team)d.className='me';fe.append(d);}for(const f of feed)f.t-=0.1;feed=feed.filter(f=>f.t>0);
  const ch=$('cross');ch.style.display=me.mode==='ground'&&me.alive&&!me.downed&&!(it&&it.type==='sniper'&&me.aim)?'block':'none';
  if(it&&it.kind==='gun'){const w=WEP[it.type];const s=(me.aim?w.aimSpread:w.spread)*(Math.hypot(me.vx,me.vz)>1?1.25:1)*(me.ground?1:1.8);ch.style.setProperty('--g',Math.round(6+s*innerHeight*0.9)+'px');}else ch.style.setProperty('--g','8px');
  drawMinimap();if($('bigmap').classList.contains('show'))drawBigmap();}
function mapBase(x,S,P,W2){x.fillStyle='#3d8ee0';x.fillRect(0,0,W2,W2);x.drawImage(world.mapTex.image,P(-320),P(-320),640*S,640*S);x.fillStyle='rgba(217,212,203,.95)';for(const b of world.blds)x.fillRect(P(b.x0),P(b.z0),Math.max(1,(b.x1-b.x0)*S),Math.max(1,(b.z1-b.z0)*S));
  if(storm){x.save();x.beginPath();x.rect(0,0,W2,W2);x.arc(P(storm.cx),P(storm.cz),storm.r*S,0,Math.PI*2,true);x.fillStyle='rgba(150,60,240,0.45)';x.fill('evenodd');x.restore();x.strokeStyle='#fff';x.lineWidth=1.5;x.beginPath();x.arc(P(storm.nx),P(storm.nz),Math.max(1,storm.nr*S),0,Math.PI*2);x.stroke();}
  if(ship){x.strokeStyle='#ffd23f';x.lineWidth=2;x.setLineDash([5,5]);x.beginPath();x.moveTo(P(ship.sx),P(ship.sz));x.lineTo(P(ship.ex),P(ship.ez));x.stroke();x.setLineDash([]);}
  for(const p of players)if(p.team===0&&!p.isMe&&p.alive&&!p.inShip){x.fillStyle=p.downed?'#ff5a5a':'#5ee0ff';x.beginPath();x.arc(P(p.x),P(p.z),4,0,7);x.fill();}
  if(teamSize>1)for(const v of vans)if(!v.used){x.fillStyle='#6b3bff';x.strokeStyle='#fff';x.lineWidth=2;x.fillRect(P(v.x)-7,P(v.z)-5,14,10);x.strokeRect(P(v.x)-7,P(v.z)-5,14,10);}
  const p=me.alive?(me.inShip&&ship?{x:ship.x,z:ship.z}:me):focus();if(p){x.save();x.translate(P(p.x),P(p.z));x.rotate(-camYaw);x.fillStyle='#ffd23f';x.strokeStyle='#1b1530';x.lineWidth=2;x.beginPath();x.moveTo(0,-8);x.lineTo(6,7);x.lineTo(0,3);x.lineTo(-6,7);x.closePath();x.fill();x.stroke();x.restore();}}
function drawMinimap(){const c=$('mm');if(!mmCtx)mmCtx=c.getContext('2d');const x=mmCtx,W2=c.width;const f=me.inShip&&ship?{x:ship.x,z:ship.z}:focus()||me;const R=110,S=W2/(R*2);const P=v=>v;
  x.save();x.fillStyle='#3d8ee0';x.fillRect(0,0,W2,W2);x.translate(W2/2-f.x*S,W2/2-f.z*S);const Q=v=>v*S;
  x.drawImage(world.mapTex.image,Q(-320),Q(-320),640*S,640*S);x.fillStyle='rgba(217,212,203,.95)';for(const b of world.blds)x.fillRect(Q(b.x0),Q(b.z0),(b.x1-b.x0)*S,(b.z1-b.z0)*S);
  if(storm){x.beginPath();x.rect(Q(-700),Q(-700),Q(1400),Q(1400));x.arc(Q(storm.cx),Q(storm.cz),storm.r*S,0,Math.PI*2,true);x.fillStyle='rgba(150,60,240,0.45)';x.fill('evenodd');x.strokeStyle='#fff';x.lineWidth=1.5;x.beginPath();x.arc(Q(storm.nx),Q(storm.nz),Math.max(1,storm.nr*S),0,Math.PI*2);x.stroke();}
  for(const p of players)if(p.team===0&&!p.isMe&&p.alive&&!p.inShip){x.fillStyle=p.downed?'#ff5a5a':'#5ee0ff';x.beginPath();x.arc(Q(p.x),Q(p.z),4,0,7);x.fill();}
  if(teamSize>1)for(const v of vans)if(!v.used){x.fillStyle='#6b3bff';x.strokeStyle='#fff';x.lineWidth=2;x.fillRect(Q(v.x)-5,Q(v.z)-4,10,8);x.strokeRect(Q(v.x)-5,Q(v.z)-4,10,8);}
  x.restore();x.save();x.translate(W2/2,W2/2);x.rotate(-camYaw);x.fillStyle='#ffd23f';x.strokeStyle='#1b1530';x.lineWidth=2;x.beginPath();x.moveTo(0,-8);x.lineTo(6,7);x.lineTo(0,3);x.lineTo(-6,7);x.closePath();x.fill();x.stroke();x.restore();}
function drawBigmap(){const c=$('bm');if(!bmCtx)bmCtx=c.getContext('2d');const x=bmCtx,W2=c.width,S=W2/640,P=v=>(v+320)*S;mapBase(x,S,P,W2);
  x.font='bold 15px Fredoka, Arial';x.textAlign='center';for(const p of POIS){x.lineWidth=4;x.strokeStyle='rgba(27,21,48,.85)';x.strokeText(p.n.toUpperCase(),P(p.x),P(p.z));x.fillStyle='#fff';x.fillText(p.n.toUpperCase(),P(p.x),P(p.z));}}
function selectSlot(i){if(!me||!me.alive||me.downed)return;buildOn=false;if(ghost)ghost.visible=false;if(me.cur!==i){sfx('click');if(NET.role==='client'){me.cur=i;me.selHold=0.4;NET.inp.sN++;NET.inp.sl=i;}else selectSlotP(me,i);}}
function doReload(){if(!me)return;if(NET.role==='client'){NET.inp.rN++;const it=cur(me);if(it&&it.kind==='gun'&&it.mag<WEP[it.type].mag)sfx('reload');}else startReload(me);}
function setBuild(on,pc){if(!buildMode||!me||!me.alive||me.downed)return;buildOn=on;if(pc)piece=pc;if(!on&&ghost)ghost.visible=false;sfx('click');}

// ---------------- audio ----------------
let ac=null,master=null,sfxGain=null,musGain=null,nbuf=null;
function initAudio(){if(ac){if(ac.state==='suspended')ac.resume();return;}try{ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.connect(ac.destination);sfxGain=ac.createGain();sfxGain.connect(master);musGain=ac.createGain();musGain.connect(master);
  nbuf=ac.createBuffer(1,ac.sampleRate*0.6|0,ac.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;applySet();if(state==='lobby')music(true);}catch(e){ac=null;}}
function tone(f,dur,type,vol,f2,when,dest){if(!ac)return;const t=when||ac.currentTime;const o=ac.createOscillator(),g=ac.createGain();o.type=type||'square';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0008,t+dur);o.connect(g);g.connect(dest||sfxGain);o.start(t);o.stop(t+dur+0.05);}
function noise(dur,vol,freq,type,when){if(!ac)return;const t=when||ac.currentTime;const s=ac.createBufferSource();s.buffer=nbuf;const f=ac.createBiquadFilter();f.type=type||'lowpass';f.frequency.value=freq;
  const g=ac.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0008,t+dur);s.connect(f);f.connect(g);g.connect(sfxGain);s.start(t);s.stop(t+dur+0.05);}
const GUNS={pistol:[0.12,2600,0.5],smg:[0.08,3200,0.35],ar15:[0.13,2200,0.5],ak47:[0.16,1600,0.6],scar:[0.14,1900,0.55],pump:[0.3,1100,0.8],sniper:[0.5,900,0.9]};
function sfx(n,p){if(NET.role==='host'&&p&&p.pid!=null&&!n.startsWith('shot_')&&n!=='reload')ev({k:'sx',n,pid:p.pid});if(!ac)return;let vol=1;if(p&&me&&p!==me){const c=focus()||me;const d=Math.hypot(p.x-c.x,p.z-c.z);vol=Math.max(0,1-d/120);if(vol<0.03)return;}
  try{if(n.startsWith('shot_')){const g=GUNS[n.slice(5)];noise(g[0],g[2]*vol*0.6,g[1]);tone(140,g[0],'sine',0.3*vol,50);return;}
    ({hit(){tone(1200,0.05,'square',0.08);},headshot(){tone(1600,0.08,'square',0.1);tone(2400,0.06,'square',0.08,null,ac.currentTime+0.04);},hurt(){tone(160,0.15,'sawtooth',0.12,90);},
      elim(){[784,1047,1319].forEach((f,i)=>tone(f,0.12,'square',0.08,null,ac.currentTime+i*0.06));},dead(){[392,311,233].forEach((f,i)=>tone(f,0.3,'triangle',0.14,null,ac.currentTime+i*0.18));},
      win(){[523,659,784,1047,1319,1568].forEach((f,i)=>tone(f,0.22,'square',0.1,null,ac.currentTime+i*0.12));},chest(){[880,1175,1568,2093].forEach((f,i)=>tone(f,0.18,'triangle',0.08*vol,null,ac.currentTime+i*0.07));},
      pickup(){tone(700,0.07,'square',0.07);},reload(){noise(0.06,0.2,3000,'highpass');noise(0.06,0.2,3000,'highpass',ac.currentTime+0.25);},heal(){tone(660,0.2,'sine',0.12,990);},
      click(){tone(700,0.05,'square',0.05);},nb(){tone(1320,0.08,'square',0.06);},storm(){tone(70,1.2,'sawtooth',0.1,50);},ship(){noise(1.2,0.1,300);},jumpout(){noise(0.5,0.2,1200,'bandpass');},
      glide(){noise(0.4,0.15,800,'bandpass');},land(){tone(120,0.12,'sine',0.25,60);},build(){noise(0.08,0.3*vol,900);tone(300,0.08,'square',0.06*vol,200);},swing(){noise(0.12,0.12*vol,2000,'bandpass');},
      harvest(){tone(420,0.06,'square',0.06);},emote(){[523,659,784].forEach((f,i)=>tone(f,0.1,'triangle',0.07,null,ac.currentTime+i*0.08));},bounce(){tone(260,0.25,'sine',0.25,620);},buy(){[659,880,1175,1568].forEach((f,i)=>tone(f,0.12,'square',0.08,null,ac.currentTime+i*0.07));}})[n]();}catch(e){}}
let mOn=false,mNext=0,mStep=0,mTimer=null;const BEAT=60/112/4,BL=[45,0,45,0,48,0,50,0,43,0,43,0,47,0,50,0];
function music(on){if(!ac)return;if(on&&!mOn){mOn=true;mNext=ac.currentTime+0.05;mTimer=setInterval(()=>{while(mOn&&mNext<ac.currentTime+0.12){const i=mStep%16,t=mNext;if(i%4===0)tone(120,0.18,'sine',0.3,45,t,musGain);if(i%4===2)noise(0.04,0.04,7000,'highpass',t);
      if(BL[i])tone(440*Math.pow(2,(BL[i]-69)/12),BEAT*1.6,'triangle',0.12,null,t,musGain);if(i===0||i===8)tone(440*Math.pow(2,(BL[i]+12-69)/12),BEAT*3,'sine',0.05,null,t,musGain);mNext+=BEAT;mStep++;}},25);}
  else if(!on&&mOn){mOn=false;clearInterval(mTimer);}}

// ---------------- emote picker ----------------
function openEmotes(){if(state==='lobby')return;const g=$('emwGrid');g.innerHTML='';const mine=EMOTES.filter(e=>owns('emote',e.id));
  for(const e of mine){const b=document.createElement('button');b.className='emb';b.style.setProperty('--rc',RAR[e.rar].css);b.innerHTML='<span></span><small></small>';b.children[0].textContent=e.ic;b.children[1].textContent=e.name;
    b.onclick=ev2=>{ev2.stopPropagation();$('emw').classList.remove('show');if(!playEmote(me,e.id))toast('Stand on the ground to emote.');if(!isTouch&&!AUTO)lockPointer();};g.append(b);}
  $('emwInfo').textContent=mine.length+' of '+EMOTES.length+' emotes · get more in the Item Shop and Battle Pass';$('emw').classList.add('show');unlockPointer();}
$('tEmote').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();openEmotes();});
$('emwClose').onclick=()=>{$('emw').classList.remove('show');if(!isTouch&&!AUTO&&state!=='lobby')lockPointer();};
// ---------------- input ----------------
const inp={f:0,s:0,jumpQ:0,fire:false,aim:false,useQ:0,useHeld:false,reviveHold:false};const keys={};const isTouch=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;
const norm=k=>k.length===1?k.toLowerCase():k;
function actionOf(k){k=norm(k);for(const a in SET.keys)if(norm(SET.keys[a])===k)return a;return null;}
function keyMove(){inp.f=(keys.forward?1:0)-(keys.back?1:0);inp.s=(keys.right?1:0)-(keys.left?1:0);}
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;initAudio();
  if(bindWait){e.preventDefault();if(e.key!=='Escape'){SET.keys[bindWait]=e.key;saveSet();}bindWait=null;renderSettings(stTab);return;}
  if(norm(e.key)==='g'&&!actionOf(e.key)&&state!=='lobby'){if($('emw').classList.contains('show'))$('emw').classList.remove('show');else openEmotes();return;}
  if(state==='lobby'){if(e.key==='Enter')$('playBtn').click();return;}
  const a=actionOf(e.key)||({ArrowUp:'forward',ArrowDown:'back',ArrowLeft:'left',ArrowRight:'right'}[e.key]);if(a||e.key===' ')e.preventDefault();if(!a)return;
  if(['forward','back','left','right'].includes(a)){keys[a]=true;keyMove();return;}if(e.repeat)return;
  if(a==='jump')inp.jumpQ=1;else if(a==='interact'){inp.useQ=1;inp.useHeld=true;}else if(a==='reload')doReload();else if(a==='build')setBuild(!buildOn);
  else if(a==='wall'||a==='floor'||a==='ramp')setBuild(true,a);else if(a==='material'){matSel=MATS[(MATS.indexOf(matSel)+1)%3];sfx('click');}
  else if(a==='pickaxe')selectSlot(-1);else if(a.startsWith('slot'))selectSlot(+a[4]-1);else if(a==='map')$('bigmap').classList.toggle('show');});
addEventListener('keyup',e=>{const a=actionOf(e.key)||({ArrowUp:'forward',ArrowDown:'back',ArrowLeft:'left',ArrowRight:'right'}[e.key]);if(!a)return;if(['forward','back','left','right'].includes(a)){keys[a]=false;keyMove();}if(a==='interact')inp.useHeld=false;});
addEventListener('wheel',e=>{if(!me||state==='lobby')return;if(buildOn){const P=['wall','floor','ramp'];piece=P[(P.indexOf(piece)+(e.deltaY>0?1:-1)+3)%3];return;}let i=me.cur;i=((i+1+(e.deltaY>0?1:-1))+6)%6-1;selectSlot(i);},{passive:true});
let locked=false;function lockPointer(){try{const r=$('c').requestPointerLock&&$('c').requestPointerLock();if(r&&r.catch)r.catch(()=>{});}catch(e){}}function unlockPointer(){try{if(document.pointerLockElement)document.exitPointerLock();}catch(e){}}
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===$('c');$('clickHint').classList.toggle('show',!locked&&!isTouch&&state!=='lobby'&&!endShown);});
$('c').addEventListener('mousedown',e=>{if(state==='lobby'||isTouch)return;initAudio();if(!locked){lockPointer();return;}if(e.button===0)inp.fire=true;if(e.button===2)inp.aim=true;});
addEventListener('mouseup',e=>{if(e.button===0)inp.fire=false;if(e.button===2)inp.aim=false;});
addEventListener('mousemove',e=>{if(!locked||state==='lobby')return;const s=(inp.aim?SET.aimSens/50*0.0011:SET.sens/50*0.0022);camYaw-=e.movementX*s;camPitch=clamp(camPitch-e.movementY*s*(SET.invert?-1:1),-1.25,1.25);});
document.addEventListener('contextmenu',e=>e.preventDefault());
let joy=null,look=null;const jb=$('joyBase'),jk=$('joyKnob');
$('joyZone').addEventListener('pointerdown',e=>{initAudio();joy={id:e.pointerId,x:e.clientX,y:e.clientY};jb.style.left=e.clientX+'px';jb.style.top=e.clientY+'px';jb.classList.add('on');e.preventDefault();});
$('lookZone').addEventListener('pointerdown',e=>{initAudio();look={id:e.pointerId,x:e.clientX,y:e.clientY};e.preventDefault();});
addEventListener('pointermove',e=>{if(joy&&e.pointerId===joy.id){let dx=e.clientX-joy.x,dy=e.clientY-joy.y;const l=Math.hypot(dx,dy),mx=55;if(l>mx){dx=dx/l*mx;dy=dy/l*mx;}jk.style.transform=`translate(${dx}px,${dy}px)`;inp.s=dx/mx;inp.f=-dy/mx;}
  if(look&&e.pointerId===look.id){const s=SET.touchSens/50*(inp.aim?0.0028:0.0055);camYaw-=(e.clientX-look.x)*s;camPitch=clamp(camPitch-(e.clientY-look.y)*s*(SET.invert?-1:1),-1.25,1.25);look.x=e.clientX;look.y=e.clientY;}});
const tEnd=e=>{if(joy&&e.pointerId===joy.id){joy=null;inp.f=inp.s=0;jk.style.transform='';jb.classList.remove('on');}if(look&&e.pointerId===look.id)look=null;};addEventListener('pointerup',tEnd);addEventListener('pointercancel',tEnd);
const hold=(id,on,off)=>{const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();on();});b.addEventListener('pointerup',e=>{e.preventDefault();if(off)off();});b.addEventListener('pointerleave',()=>{if(off)off();});};
hold('tFire',()=>{inp.fire=true;},()=>{inp.fire=false;});hold('tJump',()=>{inp.jumpQ=1;});hold('tReload',()=>doReload());hold('tAim',()=>{inp.aim=!inp.aim;$('tAim').classList.toggle('on',inp.aim);});
hold('tBuild',()=>setBuild(!buildOn));hold('tMap',()=>$('bigmap').classList.toggle('show'));
for(const b of document.querySelectorAll('[data-piece]'))b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();setBuild(true,b.dataset.piece);});
for(const b of document.querySelectorAll('[data-mat]'))b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();matSel=b.dataset.mat;});
{const u=$('tUse');u.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();inp.useQ=1;inp.useHeld=true;u.classList.add("on");initAudio();});for(const ev2 of ['pointerup','pointercancel','pointerleave'])u.addEventListener(ev2,()=>{inp.useHeld=false;u.classList.remove('on');});}
$('act').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();inp.useQ=1;inp.useHeld=true;});$('act').addEventListener('pointerup',()=>{inp.useHeld=false;});$('act').addEventListener('pointerleave',()=>{inp.useHeld=false;});
$('dropBtn').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();inp.jumpQ=1;});$('clickHint').onclick=()=>lockPointer();$('bigmap').onclick=()=>$('bigmap').classList.remove('show');

// ---------------- buttons ----------------
$('playBtn').onclick=()=>{sfx('click');if(NET.role==='client'){toast('Waiting for the host to start the match.');return;}startMatch();};$('lobbyBtn').onclick=()=>backToLobby();
$('nBtn').onclick=()=>{initAudio();sfx('click');unlockPointer();$('leaveQuit').hidden=state==='lobby';$('leave').classList.add('show');};
$('leaveNo').onclick=()=>$('leave').classList.remove('show');$('leaveQuit').onclick=()=>{$('leave').classList.remove('show');backToLobby();};$('leaveYes').onclick=()=>{location.href=HUB;};

// ---------------- LAN party (WebRTC, host runs the match) ----------------
const NET={role:'off',code:null,peers:[],host:null,myId:null,members:[],lobby:{team:'squads',build:true},inp:{jN:0,uN:0,rN:0,sN:0,sl:-1,emN:0,em:''},q:[],snapT:0,sendT:0,lobT:0,sig:null,lastSnap:0};
function ev(o){if(NET.role==='host'&&state!=='lobby')NET.q.push(o);}
const ICE={iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'}]};
const waitIce=pc=>new Promise(r=>{if(pc.iceGatheringState==='complete')return r();const t=setTimeout(r,4000);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);r();}});});
const myId=()=>NET.myId||(NET.myId=(fb&&fb.auth.currentUser?fb.auth.currentUser.uid:'d'+Math.random().toString(36).slice(2,10)));
let chunkSeq=0;const chunks={};
function rawSend(dc,s){try{if(dc&&dc.readyState==='open')dc.send(s);}catch(e){}}
function netSend(peer,o){const dc=peer.rel;if(!dc)return;const s=JSON.stringify(o);if(s.length<15000){rawSend(dc,s);return;}const id=++chunkSeq,n=Math.ceil(s.length/15000);for(let i=0;i<n;i++)rawSend(dc,JSON.stringify({t:'ck',id,i,n,d:s.slice(i*15000,(i+1)*15000)}));}
function netFast(peer,o){const s=JSON.stringify(o);if(s.length<15000&&peer.fast&&peer.fast.readyState==='open'&&peer.fast.bufferedAmount<200000)rawSend(peer.fast,s);else if(s.length>=15000)netSend(peer,o);}
function onRaw(peer,data){let m;try{m=JSON.parse(data);}catch(e){return;}if(m.t==='ck'){const c=chunks[m.id]||(chunks[m.id]=[]);c[m.i]=m.d;if(c.filter(x=>x!=null).length===m.n){delete chunks[m.id];onRaw(peer,c.join(''));}return;}
  if(NET.role==='host')hostMsg(peer,m);else clientMsg(m);}
function wireDc(peer,dc){if(dc.label==='rel')peer.rel=dc;else peer.fast=dc;dc.onmessage=e=>onRaw(peer,e.data);
  if(dc.label==='rel'){dc.onopen=()=>{if(NET.role==='client'){const l=myLook();netSend(peer,{t:'hello',id:myId(),name:prof.name||'Player',skin:l.skin,cos:l.cos});}};dc.onclose=()=>peerGone(peer);}}
function peerGone(peer){if(peer.gone)return;peer.gone=true;try{peer.pc.close();}catch(e){}
  if(NET.role==='host'){NET.peers=NET.peers.filter(q=>q!==peer);if(peer.player){peer.player.human=false;peer.player.remote=false;addFeed(peer.name+' left the party (a bot took over)',false,true);}else if(peer.name)toast(peer.name+' left the party.');netLobby();renderParty();}
  else{toast('Lost connection to the party host.');leaveParty(true);if(state!=='lobby'&&!endShown){endMatch(false);}}}
// ---- signaling: Firestore when signed in, BroadcastChannel in demo mode ----
function sigHost(code,onJoin){if(DEMO){const bc=new BroadcastChannel('nr-party-'+code);bc.onmessage=e=>{const m=e.data;if(m.k==='join')onJoin(m.id,m.name,m.offer,ans=>bc.postMessage({k:'ans',to:m.id,ans}));if(m.k==='ping')bc.postMessage({k:'pong',to:m.id});};return Promise.resolve(()=>bc.close());}
  const {F,fs}=fb;const pref=F.doc(fs,'parties',code);return F.setDoc(pref,{host:myId(),name:prof.name||'Player',t:Date.now()}).then(()=>{const seen=new Set();
    const un=F.onSnapshot(F.collection(fs,'parties',code,'peers'),s=>{s.docChanges().forEach(c=>{const d=c.doc.data();if(c.type==='removed'||seen.has(c.doc.id)||!d.offer||d.answer)return;seen.add(c.doc.id);
      onJoin(c.doc.id,d.name,d.offer,ans=>F.updateDoc(c.doc.ref,{answer:ans||'FULL'}).catch(()=>{}));});});
    return ()=>{un();F.deleteDoc(pref).catch(()=>{});};});}
function sigJoin(code,name,offer,onAns){if(DEMO){return new Promise((res,rej)=>{const bc=new BroadcastChannel('nr-party-'+code);const id=myId();let ok=false;
    bc.onmessage=e=>{const m=e.data;if(m.to!==id)return;if(m.k==='pong'&&!ok){ok=true;bc.postMessage({k:'join',id,name,offer});res(()=>bc.close());}if(m.k==='ans')onAns(m.ans);};
    bc.postMessage({k:'ping',id});setTimeout(()=>{if(!ok){bc.close();rej(new Error('nocode'));}},1500);});}
  const {F,fs}=fb;return F.getDoc(F.doc(fs,'parties',code)).then(s=>{if(!s.exists()||Date.now()-(s.data().t||0)>6*3600e3)throw new Error('nocode');
    const r=F.doc(fs,'parties',code,'peers',myId());return F.setDoc(r,{name,offer,t:Date.now()}).then(()=>{const un=F.onSnapshot(r,d=>{const x=d.data();if(x&&x.answer)onAns(x.answer);});return ()=>{un();F.deleteDoc(r).catch(()=>{});};});});}
// ---- host ----
async function hostParty(){if(NET.role!=='off')return;if(!window.RTCPeerConnection){toast('This browser can\'t do parties.');return;}
  const L='ABCDEFGHJKMNPQRSTUVWXYZ';const code=Array.from({length:4},()=>L[(Math.random()*L.length)|0]).join('');
  NET.role='host';NET.code=code;NET.peers=[];const d=nr();NET.lobby={team:d.team,build:d.build};const l=myLook();NET.members=[{id:myId(),name:prof.name||'Player',skin:l.skin,host:true}];renderParty();onProfile();
  try{NET.sig=await sigHost(code,async(id,name,offer,answer)=>{if(NET.peers.length>=3||state!=='lobby'){answer(null);return;}
      const pc=new RTCPeerConnection(ICE);const peer={id,name,pc,ready:false};NET.peers.push(peer);pc.ondatachannel=e=>wireDc(peer,e.channel);
      pc.onconnectionstatechange=()=>{if(['failed','closed'].includes(pc.connectionState))peerGone(peer);};
      try{await pc.setRemoteDescription({type:'offer',sdp:offer});await pc.setLocalDescription(await pc.createAnswer());await waitIce(pc);answer(pc.localDescription.sdp);}catch(e){peerGone(peer);}
      setTimeout(()=>{if(!peer.ready)peerGone(peer);},25000);});}
  catch(e){toast('Couldn\'t make a party. (Did you update the Firestore rules?)');leaveParty(true);}}
function hostMsg(peer,m){if(m.t==='hello'){peer.ready=true;peer.name=String(m.name||'Player').slice(0,20);peer.skin=SKINS.some(s=>s.id===m.skin)?m.skin:'recruit';peer.cos=m.cos||{};
    for(const k of ['glider','trail','pick'])if(!CAT[k].some(i=>i.id===peer.cos[k]))peer.cos[k]=CAT[k][0].id;sfx('buy');toast('🎉 '+peer.name+' joined the party!');netLobby();renderParty();}
  else if(m.t==='i'){peer.lastIn=performance.now();m.rt=performance.now();if(peer.player)peer.player.net=m;}
  else if(m.t==='quit'&&peer.player){peer.player.human=false;peer.player.remote=false;addFeed(peer.name+' went back to the lobby (a bot took over)',false,true);peer.player=null;}}
function netLobby(){if(NET.role!=='host')return;const d=nr();NET.lobby={team:d.team,build:d.build};const l=myLook();
  NET.members=[{id:myId(),name:prof.name||'Player',skin:l.skin,host:true}].concat(NET.peers.filter(p=>p.ready).map(p=>({id:p.id,name:p.name,skin:p.skin})));
  for(const pr of NET.peers)if(pr.ready)netSend(pr,{t:'lobby',members:NET.members,lobby:NET.lobby,code:NET.code});lobbyKey='';if(state==='lobby')rebuildLobby();}
const r2=v=>Math.round(v*100)/100;
function itemKey(p){const it=cur(p);return p.cur<0?'p':it&&it.kind==='gun'?it.type+it.rar:'';}
function netHostTick(dt){NET.snapT-=dt;const evs=NET.q;NET.q=[];
  for(const pr of NET.peers){if(!pr.player)continue;if(evs.length)netSend(pr,{t:'e',l:evs});}
  if(NET.snapT>0)return;NET.snapT=1/20;
  const P=players.map(p=>{const f=(p.alive?1:0)|(p.downed?2:0)|(p.inShip?4:0)|(p.mode==='sky'?8:0)|(p.mode==='glide'?16:0)|(p.useT>0?32:0)|(p.ground?64:0)|(p.swingT>0?128:0)|(p.aim?256:0);
    return p.alive||p.deadT<3?[r2(p.x),r2(p.y),r2(p.z),r2(p.yaw),r2(p.pitch),f,itemKey(p),Math.round(p.hp),Math.round(p.sh),r2(p.vx),r2(p.vz),r2(p.reviveT||0)]:0;});
  const S=storm;const st={cx:r2(S.cx),cz:r2(S.cz),r:r2(S.r),nx:r2(S.nx),nz:r2(S.nz),nr:r2(S.nr),stage:S.stage,t:r2(S.t),ph:S.phase};
  const vp=vans.map(v=>r2(v.prog));
  for(const pr of NET.peers){const q=pr.player;if(!q)continue;
    const you={hp:Math.round(q.hp),sh:Math.round(q.sh),slots:q.slots.map(s=>s?Object.assign({},s):null),cur:q.cur,mats:q.mats,reloadT:r2(q.reloadT),useT:r2(q.useT),useType:q.useItem?q.useItem.type:null,kills:q.kills,inStorm:!!q.inStorm,revUi:q.revUi,place:q.place|0,tp:q.tp|0};
    netFast(pr,{t:'s',w:r2(W.t),P,st,ship:ship?r2(ship.t):-1,state,you,vp});}}
// ---- client ----
async function joinParty(code){code=String(code||'').toUpperCase().replace(/[^A-Z]/g,'');if(code.length!==4){toast('Party codes are 4 letters.');return;}
  if(NET.role!=='off')return;if(!window.RTCPeerConnection){toast('This browser can\'t do parties.');return;}
  NET.role='client';NET.code=code;NET.members=[];renderParty('Connecting to party '+code+'…');
  const pc=new RTCPeerConnection(ICE);const peer={id:'host',pc};NET.host=peer;NET.peers=[];
  wireDc(peer,pc.createDataChannel('rel'));wireDc(peer,pc.createDataChannel('fast',{ordered:false,maxRetransmits:0}));
  pc.onconnectionstatechange=()=>{if(['failed','closed'].includes(pc.connectionState))peerGone(peer);};
  try{await pc.setLocalDescription(await pc.createOffer());await waitIce(pc);
    NET.sig=await sigJoin(code,prof.name||'Player',pc.localDescription.sdp,async ans=>{if(ans==='FULL'||ans==null){toast('That party is full or already playing.');leaveParty(true);return;}
      if(pc.signalingState!=='have-local-offer')return;try{await pc.setRemoteDescription({type:'answer',sdp:ans});}catch(e){}});
    setTimeout(()=>{if(NET.role==='client'&&!NET.members.length){toast('Couldn\'t connect. Make sure you\'re on the same Wi-Fi and the code is right.');leaveParty(true);}},20000);}
  catch(e){toast(e.message==='nocode'?'No party with code '+code+'.':'Couldn\'t join. (Did you update the Firestore rules?)');leaveParty(true);}}
function clientMsg(m){if(m.t==='lobby'){const first=!NET.members.length;NET.members=m.members;NET.lobby=m.lobby;if(first){toast('🎉 Joined '+m.members[0].name+'\'s party!');sfx('buy');}lobbyKey='';onProfile();renderParty();}
  else if(m.t==='start'){if(state!=='lobby')backToLobby();startClientMatch(m);}
  else if(m.t==='s'){if(state!=='lobby'&&players.length)applySnap(m);}
  else if(m.t==='e'){if(state!=='lobby'&&world)for(const e of m.l)applyEvent(e);}
  else if(m.t==='abort'){if(state!=='lobby'){toast('The host ended the match.');backToLobby();}}
  else if(m.t==='bye'){toast('The host closed the party.');leaveParty(true);}}
function applySnap(m){NET.lastSnap=performance.now();W.t=m.w;
  m.P.forEach((a,i)=>{const p=players[i];if(!p||!a)return;const f=a[5];const wasAlive=p.alive;p.alive=!!(f&1);p.downed=!!(f&2);p.inShip=!!(f&4);const mode=f&8?'sky':f&16?'glide':'ground';
    if(!p.alive&&wasAlive)p.deadT=0;if(p.alive&&!wasAlive){p.f.ch.root.scale.setScalar(0.82);p.deadT=0;p.x=a[0];p.y=a[1];p.z=a[2];}
    p.useT=f&32?1:0;p.swingT=f&128?0.2:0;p.netKey=a[6];p.hp=a[7];p.sh=a[8];p.reviveT=a[11];
    if(p===me){me.srv=[a[0],a[1],a[2]];me.srvMode=mode;if(me.inShip)me.f.g.visible=false;return;}
    p.mode=mode;p.tx=a[0];p.ty=a[1];p.tz=a[2];p.tyaw=a[3];p.pitch=a[4];p.vx=a[9];p.vz=a[10];p.aim=!!(f&256);p.groundF=!!(f&64);
    if(p.inShip||Math.hypot(p.x-a[0],p.z-a[2])>25){p.x=a[0];p.y=a[1];p.z=a[2];}});
  const S=storm,st=m.st;Object.assign(S,{cx:st.cx,cz:st.cz,r:st.r,nx:st.nx,nz:st.nz,nr:st.nr,stage:st.stage,t:st.t,phase:st.ph});
  if(ship&&m.ship<0){scene.remove(ship.g);ship=null;}else if(ship)ship.t=m.ship;
  m.vp.forEach((v,i)=>{if(vans[i])vans[i].prog=v;});
  const y=m.you;if((y.tp|0)!==(me.tp|0)&&me.srv){me.tp=y.tp|0;me.x=me.srv[0];me.y=me.srv[1];me.z=me.srv[2];me.vx=me.vz=0;me.vy=-5;me.mode=me.srvMode;me.ground=null;me.f.gl.visible=me.mode==='glide';me.f.g.visible=!me.inShip;}
  me.hp=y.hp;me.sh=y.sh;me.slots=y.slots;if(!(me.selHold>0))me.cur=y.cur;me.mats=y.mats;me.reloadT=y.reloadT;me.useT=y.useT;me.useItem=y.useType?{type:y.useType}:null;me.kills=y.kills;me.inStorm=y.inStorm;me.revUi=y.revUi;if(y.place)me.place=y.place;
  if(state==='ship'&&!me.inShip)state='match';if(m.state==='match'&&state==='ship')state='match';
  if(me.dead0!==me.alive){if(me.dead0===true&&!me.alive)clientMeDead();me.dead0=me.alive;}}
function clientMeDead(){me.deadT=0;me.place=me.place||new Set(players.filter(p=>p.alive).map(p=>p.team)).size+1;
  if(teamAlive(0)){spectate=players.find(p=>p.team===0&&p.alive)||null;big('ELIMINATED · Spectating your team','#ff6b8b',2.2);sfx('dead');}
  else{big('ELIMINATED','#ff6b8b',2.2);sfx('dead');setTimeout(()=>{if(state!=='lobby'&&!endShown)endMatch(false);},2800);}}
function applyEvent(e){const mineP=NET.role==='client'?me:null;switch(e.k){
  case 'la':if(!world.loot.some(l=>l.id===e.id))world.loot.push({id:e.id,it:e.it,x:e.x,y:e.y,z:e.z,g:null,t:0});break;
  case 'lr':{const l=world.loot.find(q=>q.id===e.id);if(l){if(l.g)world.g.remove(l.g);world.loot.splice(world.loot.indexOf(l),1);}break;}
  case 'ch':{const c=world.chests[e.i];if(c&&!c.open){c.open=true;if(c.lid)c.lid.rotation.x=-1.9;if(c.glow)c.glow.visible=false;if(near(c,30))sfx('chest');}break;}
  case 'ba':addPiece(e.s,e.mat);if(near({x:e.s.ex!=null?e.s.ex:e.s.ci*4,z:e.s.ez!=null?e.s.ez:e.s.cj*4},40))sfx('build');break;
  case 'bd':{const pc=world.builds.get(e.key);if(pc)destroyPiece(pc);break;}
  case 'sh':{const p=players[e.pid];if(!p)break;const pred=p===mineP&&performance.now()-(me.predT||0)<600;if(near(p,90)){for(const t of e.tr){tracer(...t,e.w==='sniper');impact(t[3],t[4],t[5]);}if(!pred)muzzle(p);}if(!pred){sfx('shot_'+e.w,p);if(p===mineP)recoil+=e.w==='sniper'?0.06:e.w==='pump'?0.05:0.012;}break;}
  case 'hit':if(e.to===me.pid){if(SET.nums)dmgNum({x:e.pt[0],y:e.pt[1],z:e.pt[2]},e.n,e.head);hitMarker(e.head);sfx(e.head?'headshot':'hit');}break;
  case 'hurt':if(e.to===me.pid)flashDamage({x:e.x,z:e.z});break;
  case 'big':if(e.to===-1||e.to===me.pid){big(e.text,e.col,e.d);if(e.s)sfx(e.s);if(e.text.startsWith('YOU\'RE BACK'))spectate=null;}break;
  case 'toast':if(e.to===me.pid)toast(e.m);break;
  case 'f':addFeedLocal(e.text,e.by===me.pid,e.team);break;
  case 'sx':{const p=players[e.pid];if(p&&e.n!=='pickup'||p===me)sfx(e.n,p);break;}
  case 'em':{const p=players[e.pid];if(p&&p!==me){const E=EMOTES.find(x=>x.id===e.id);if(E)p.emote={id:e.id,t:0,E};}break;}
  case 'bus':clientBus(e.ship);break;
  case 'vu':{const v=vans[e.i];if(v){v.used=true;v.prog=0;v.g.userData.ring.visible=false;v.g.userData.bea.material=M(0x555560);}break;}
  case 'over':{state='over';const win=e.team===me.team;if(win){big('#1 LAST ONE STANDING!','#ffd23f',3.5);sfx('win');}setTimeout(()=>{if(!endShown)endMatch(win);},1800);break;}}}
function addFeedLocal(text,mine,team){feed.unshift({text,t:5,mine,team});feed=feed.slice(0,5);}
function clientStep(dt){W.t+=dt;if(state==='warmup')WU.t-=dt;const c=focus();
  if(ship){ship.t+=dt;const k=Math.min(1,ship.t/ship.dur);ship.x=ship.sx+(ship.ex-ship.sx)*k;ship.z=ship.sz+(ship.ez-ship.sz)*k;ship.g.position.set(ship.x,ship.y,ship.z);}
  if(storm){storm.wall.scale.set(Math.max(0.5,storm.r),1,Math.max(0.5,storm.r));storm.wall.position.x=storm.cx;storm.wall.position.z=storm.cz;stormTex.offset.x+=dt*0.02;}
  if(me&&me.alive){nbT+=dt;if(nbT>=60){nbT-=60;addNB(1);sfx('nb');toast('+1 N Buck for playing!');}}
  if(me.selHold>0)me.selHold-=dt;if(!me.inShip&&$('dropBtn').classList.contains('show'))$('dropBtn').classList.remove('show');
  // my own input -> host
  const fwx=-Math.sin(camYaw),fwz=-Math.cos(camYaw),rx=Math.cos(camYaw),rz=-Math.sin(camYaw);let ix=fwx*inp.f+rx*inp.s,iz=fwz*inp.f+rz*inp.s;const l=Math.hypot(ix,iz);if(l>1){ix/=l;iz/=l;}
  const jump=inp.jumpQ>0;if(inp.jumpQ){NET.inp.jN++;inp.jumpQ=0;}if(inp.useQ){NET.inp.uN++;inp.useQ=0;}
  if(me.alive&&!me.inShip){if(me.mode==='ground'&&!me.downed){me.yaw=camYaw;me.pitch=camPitch;me.aim=inp.aim&&!buildOn;if(buildOn)updateGhost();else if(ghost)ghost.visible=false;}else me.yaw=camYaw;
    if(state==='warmup')wuBounce(me);const h2=dt/2;for(let k=0;k<2;k++)stepPhys(me,h2,ix,iz,jump&&k===0);me.phase+=dt*(4+Math.hypot(me.vx,me.vz)*1.5);
    }
  // instant shot feedback (the host still decides what gets hit)
  me.lcd=(me.lcd||0)-dt;if(!inp.fire)me.lfh=false;
  if(me.alive&&!me.inShip&&!me.downed&&me.mode==='ground'&&!buildOn&&inp.fire&&!(me.useT>0)&&!(me.reloadT>0)&&me.cur>=0){const it=me.slots[me.cur];
    if(it&&it.kind==='gun'&&it.mag>0){const w=WEP[it.type];if(me.lcd<=0&&(w.auto||!me.lfh)){me.lcd=1/w.rate;me.lfh=true;it.mag--;muzzle(me);sfx('shot_'+it.type,me);recoil+=it.type==='sniper'?0.06:it.type==='pump'?0.05:0.012;me.predT=performance.now();}}}
  NET.sendT-=dt;if(NET.sendT<=0&&NET.host){NET.sendT=1/30;const ap=me.alive&&me.mode==='ground'?aimPoint().map(v=>r2(v)):null;
    netFast(NET.host,{t:'i',px:r2(me.x),py:r2(me.y),pz:r2(me.z),vx:r2(me.vx),vy:r2(me.vy),vz:r2(me.vz),md:me.mode,g:me.ground?1:0,tp:me.tp|0,ix:r2(ix),iz:r2(iz),f:inp.fire,aim:inp.aim,yaw:r2(camYaw),pitch:r2(camPitch),ap,uh:inp.useHeld,bo:buildOn,pc:piece,mt:matSel,jN:NET.inp.jN,uN:NET.inp.uN,rN:NET.inp.rN,sN:NET.inp.sN,sl:NET.inp.sl,emN:NET.inp.emN,em:NET.inp.em});}
  for(const p of players){if(!p.alive){p.deadT+=dt;continue;}if(p===me)continue;const k=1-Math.exp(-dt*12);
    if(p.tx!=null){if(p.mode!=='sky'){p.tx+=(p.vx||0)*dt;p.tz+=(p.vz||0)*dt;}p.x+=(p.tx-p.x)*k;p.y+=(p.ty-p.y)*k;p.z+=(p.tz-p.z)*k;p.yaw=angLerp(p.yaw,p.tyaw,k);}p.ground=p.groundF?{}:null;p.phase+=dt*(4+Math.hypot(p.vx,p.vz)*1.5);
    if(p.mode==='sky'&&((p.team===0&&near(p,60))||near(p,22))){p.trailT=(p.trailT||0)-dt;if(p.trailT<=0){p.trailT=0.14;trailPuff(p);}}}
  if(me.mode==='sky'&&me.alive){me.trailT=(me.trailT||0)-dt;if(me.trailT<=0){me.trailT=0.06;trailPuff(me);}}
  for(const v of vans)if(!v.used)v.g.userData.bea.material=MB(((W.t*4)|0)%2?0x5ee0ff:0xff5a8a);
  if(me.alive&&me.mode==='ground')interactUI();else{$('act').classList.remove('show');$('tUse').classList.remove('show');}
  streamLoot(dt);
  if(performance.now()-NET.lastSnap>8000&&state!=='over'&&!endShown){toast('Lost connection to the party host.');peerGone(NET.host);}}
function netPoll(dt){if(NET.role==='host'&&state==='lobby'){NET.lobT-=dt;if(NET.lobT<=0){NET.lobT=3;netLobby();}}}
function leaveParty(quiet){const was=NET.role;if(NET.sig)try{NET.sig();}catch(e){}NET.sig=null;
  if(was==='host')for(const pr of NET.peers){try{pr.pc.close();}catch(e){}}if(NET.host)try{NET.host.pc.close();}catch(e){}
  NET.role='off';NET.code=null;NET.peers=[];NET.host=null;NET.members=[];for(const p of players){p.remote=false;}lobbyKey='';onProfile();renderParty();if(!quiet)toast('You left the party.');}
function renderParty(msg){const b=$('ptBody');if(!b)return;b.innerHTML='';const P=(t,c)=>{const e=document.createElement(c||'p');e.textContent=t;b.append(e);return e;};
  $('partyBtn').textContent=NET.role==='off'?'👥 PARTY':'👥 PARTY · '+partySize()+'/4';
  if(NET.role==='off'){P('Play Nelvin Royale on the same team with up to 3 friends. Works best when everyone is on the same Wi-Fi.');
    const r=document.createElement('div');r.className='mrow';const hb=document.createElement('button');hb.className='btn';hb.textContent='Host a party';hb.onclick=()=>{sfx('click');hostParty();};
    const inp2=document.createElement('input');inp2.id='ptCode';inp2.maxLength=4;inp2.placeholder='CODE';inp2.autocapitalize='characters';inp2.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')jb.click();};
    const jb=document.createElement('button');jb.className='btn blue';jb.textContent='Join';jb.onclick=()=>{sfx('click');joinParty(inp2.value);};
    r.append(hb);const r2=document.createElement('div');r2.className='mrow';r2.style.marginTop='12px';r2.append(inp2,jb);b.append(r,r2);return;}
  if(msg&&!NET.members.length){P(msg);}
  else{const c=P('PARTY CODE','div');c.className='ptLbl';const cd=P(NET.code,'div');cd.className='ptCode';
    const ul=document.createElement('div');ul.className='ptList';for(let i=0;i<4;i++){const m=NET.members[i];const d=document.createElement('div');d.className='ptMem'+(m?'':' empty');d.textContent=m?(m.host?'👑 ':'🎮 ')+m.name+(m.id===NET.myId?' (you)':''):'Waiting for a friend…';ul.append(d);}b.append(ul);
    P(NET.role==='host'?'Friends tap PARTY → type the code → Join. You pick the mode, then press PLAY. Everyone in the party is on your team.':'Waiting for '+(NET.members[0]?NET.members[0].name:'the host')+' to start the match.');}
  const lb=document.createElement('button');lb.className='btn gray';lb.textContent='Leave party';lb.onclick=()=>{sfx('click');if(NET.role==='host')for(const pr of NET.peers)netSend(pr,{t:'bye'});leaveParty();};b.append(lb);}
$('partyBtn').onclick=()=>{sfx('click');initAudio();renderParty();$('party').classList.add('show');};$('ptClose').onclick=()=>$('party').classList.remove('show');
addEventListener('beforeunload',()=>{if(NET.role!=='off')leaveParty(true);});

// ---------------- loop ----------------
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}addEventListener('resize',resize);
function tick(dt){if(NET.role!=='off')netPoll(dt);if(state==='lobby')stepLobby(dt);else{if(NET.role==='client')clientStep(dt);else stepMatch(dt);const c=focus();for(const p of players)drawPlayer(p,dt,c);if(world)for(const l of world.loot)if(l.g){l.t+=dt;l.g.rotation.y=l.t*1.2;}updateFx(dt);updateHud(dt);wuHud();}updateCamera(dt);}
let last=performance.now();function frame(now){requestAnimationFrame(frame);let dt=(now-last)/1000;last=now;if(dt>0.05)dt=0.05;if(dt<0)dt=0;tick(dt);renderer.render(scene,camera);}
window.__nr={tick,startMatch,get state(){return state;},get players(){return players;},get storm(){return storm;},get world(){return world;},render:()=>renderer.render(scene,camera),saveNr,openPanel,get me(){return me;},get vans(){return vans;}};
applySet();rebuildLobby();showLobby();onProfile();
initAccount().catch(()=>toast('Couldn\'t connect. Check your internet and refresh.'));
requestAnimationFrame(frame);
})();
