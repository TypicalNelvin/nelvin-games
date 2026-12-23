// =====================================================================
//  NELLY'S BOXING LEAGUE — first-person boxing career
// =====================================================================
(function(){
'use strict';
const T=THREE,AV=window.NG_AVATAR;const $=id=>document.getElementById(id);
const Q=new URLSearchParams(location.search);const DEMO=Q.has('demo');
const HUB=new URL('../',location.href).href;const GID='boxing';
const M=AV.M,MB=AV.MB,G=AV.G,outline=AV.outline,mesh=AV.mesh;
const add=(p,m)=>{p.add(m);return m;};
const rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[(Math.random()*a.length)|0],clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,k)=>a+(b-a)*k;
const box=(w,h,d)=>G('b'+w+'_'+h+'_'+d,()=>new T.BoxGeometry(w,h,d));
const cyl=(a,b,h,s=16)=>G('c'+[a,b,h,s],()=>new T.CylinderGeometry(a,b,h,s));
const sph=(r,w=16,h=12)=>G('s'+[r,w,h],()=>new T.SphereGeometry(r,w,h));
const ease=t=>t<0?0:t>1?1:t*t*(3-2*t);
function cvs(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.anisotropy=4;return t;}
const hx=n=>'#'+(n>>>0).toString(16).padStart(6,'0');

// ---------------- data ----------------
const GLOVES=[
 {n:'Rookie Reds',col:0xd93636,price:0,m:1.0,ko:0},
 {n:'Blue Thunder',col:0x3f8bff,price:600,m:1.1,ko:0.02},
 {n:'Green Machine',col:0x2fd27a,price:1500,m:1.2,ko:0.03},
 {n:'Iron Fists',col:0x6b7280,price:3000,m:1.3,ko:0.045},
 {n:'Lightning Gold',col:0xffc21a,price:6000,m:1.45,ko:0.06},
 {n:'Nelvin KO Kings',col:0x8a5ad9,price:0,nb:30,m:1.6,ko:0.09},
];
const OPP_NAMES=[['Riley','Rookie'],['Jordan','Jabby'],['Casey','Quickstep'],['Morgan','The Wall'],['Avery','Hammer'],['Quinn','Lightning'],['Rowan','Iron Jaw'],['Parker','The Storm'],
 ['Dakota','Bulldozer'],['Reese','Viper'],['Skyler','Cyclone'],['Emerson','The Tank'],['Hayden','Thunder'],['Kendall','Nightmare'],['Blake','The Legend']];
const SKINS=[0xf1c9a5,0xd9a47a,0xb8784a,0xa8714f,0x8d5a3b,0x5e3a26];
const HAIRS=[0x16110e,0x3b2414,0x7a4a2a,0xd9b45a,0x9a3b22,0x2b2b33];
const TRUNKS=[0x3f8bff,0x2fd27a,0xff8a1f,0x111827,0xffffff,0x8a5ad9,0xffd23f,0x0e9aa7,0xe0457b,0x6b7280,0xd93636,0x1d4fb0,0xc76b5a,0x16a34a,0xffd23f];
const BELTS={4:{n:'Rookie Belt',col:0xc0c4cc},9:{n:'City Champion Belt',col:0xd99a3a},14:{n:"Nelly's World Champion Belt",col:0xffd23f}};
const FIGHTS=15;
const PUNCH={jab:{hand:0,dmg:5,st:6,dur:0.34,hit:0.11,n:'JAB'},cross:{hand:1,dmg:8.5,st:10,dur:0.44,hit:0.15,n:'CROSS'},hook:{hand:0,dmg:11,st:13,dur:0.52,hit:0.2,n:'HOOK'},upper:{hand:1,dmg:13,st:15,dur:0.56,hit:0.22,n:'UPPERCUT'}};

// ---------------- save ----------------
let prof={name:'Player',nb:0,av:AV.DEFAULT_AV};let fb=null,userRef=null;
const NEW=()=>({cash:0,fight:0,season:0,belts:[],pow:[1,0],skl:[1,0],spd:[1,0],gloves:[0],glove:0,wins:0,losses:0,kos:0,titles:0});
let SV=NEW();
function loadSave(d){SV=Object.assign(NEW(),d||{});for(const k of ['pow','skl','spd'])if(!Array.isArray(SV[k]))SV[k]=[1,0];if(!SV.gloves.includes(SV.glove))SV.glove=0;}
function saveNow(){const d=JSON.parse(JSON.stringify(SV));if(DEMO||!userRef){try{localStorage.setItem('nbl_save',JSON.stringify(d));}catch(e){}return;}fb.F.setDoc(userRef,{[GID]:d},{merge:true}).catch(()=>{});}
async function initAccount(){
  if(DEMO){prof={name:'Nelvin',nb:40,av:Q.has('fem')?Object.assign({},AV.DEFAULT_AV,{body:'female'}):AV.DEFAULT_AV};try{loadSave(JSON.parse(localStorage.getItem('nbl_save')||'null'));}catch(e){}ready();return;}
  const base='https://www.gstatic.com/firebasejs/10.12.2/';
  const [A,Au,F]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
  const app=A.initializeApp({apiKey:"AIzaSyD-8JjmOMX7tpdKqsgCJc8B_Gdi0TzYqpA",authDomain:"nelvin-f41a5.firebaseapp.com",projectId:"nelvin-f41a5",
    storageBucket:"nelvin-f41a5.firebasestorage.app",messagingSenderId:"691809038225",appId:"1:691809038225:web:910d821dfafbedeaa3f430"});
  const auth=Au.getAuth(app),fs=F.getFirestore(app);fb={Au,F,auth,fs};let loaded=false;
  Au.onAuthStateChanged(auth,u=>{if(!u){location.replace(HUB+'?next='+GID);return;}userRef=F.doc(fs,'users',u.uid);
    if(!window.__hb){window.__hb=1;const go=()=>{if(!document.hidden)F.setDoc(F.doc(fs,'presence',u.uid),{game:GID,t:Date.now()}).catch(()=>{});};go();setInterval(go,45000);}
    F.onSnapshot(userRef,s=>{if(!s.exists())return;const d=s.data();prof=Object.assign({name:u.displayName||'Player'},d);$('nbN').textContent=Math.max(0,prof.nb|0);if(!loaded){loaded=true;loadSave(d[GID]);ready();}else if(state==='menu')renderMenu();},()=>toast('Couldn\'t load your save.'));});}
function addNB(n){if(DEMO){prof.nb+=n;$('nbN').textContent=prof.nb;return;}if(userRef)fb.F.setDoc(userRef,{nb:fb.F.increment(n)},{merge:true}).catch(()=>{});}
function spendNB(n){if((prof.nb|0)<n)return false;addNB(-n);if(!DEMO)prof.nb-=n;return true;}

// ---------------- boxer look ----------------
const FEMALE=()=>(prof.av||{}).body==='female';
function boxerAv(base,trunk,top){const av=Object.assign({},AV.cleanAv?AV.cleanAv(base):base);const fem=av.body==='female';
  av.shirt={color:fem?(top||0x1b1530):av.skin};av.pants={color:trunk,shin:av.skin};av.shoes=0xf4f4f4;av.hat='none';av.glasses='none';return av;}
function oppAv(i){const fem=FEMALE();const s=SV.season*7+i;return {skin:SKINS[(s*5+1)%SKINS.length],hairColor:HAIRS[(s*3)%HAIRS.length],
  hairStyle:fem?['ponytail','bun','braids','buzz','ponytail'][s%5]:['buzz','short','bald','buzz','short'][s%5],body:fem?'female':'male',build:i>=9?'big':i>=4?'regular':'slim',face:['grin','smirk','smile'][s%3],
  shirt:'tee_white',pants:'jeans',shoes:0xffffff,hat:'none',glasses:'none'};}
function makeGlove(col,big){const g=new T.Group();const m=M(col);
  add(g,outline(mesh(sph(0.13,18,14),m),0.012)).scale.set(1,0.95,1.22);
  add(g,outline(mesh(sph(0.065,12,10),m,-0.1,0.02,0.02),0.01)).scale.set(0.8,1,1.3);
  add(g,mesh(cyl(0.095,0.1,0.1,16),MB(0xffffff),0,0,0.17)).rotation.x=Math.PI/2;
  add(g,mesh(box(0.05,0.012,0.14),MB(0xffffff),0,0.12,-0.02));if(big)g.scale.setScalar(big);return g;}
function boxerModel(av,gloveCol){const ch=AV.build(av,{lite:false});for(const a of ch.arm){for(const c of a.hand.children.slice())c.visible=false;const gl=makeGlove(gloveCol,1.15);gl.rotation.x=-Math.PI/2;gl.position.y=-0.04;a.hand.add(gl);a.glove=gl;}return ch;}

// ---------------- renderer + scene ----------------
let renderer;try{renderer=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});}catch(e){$('err').style.display='grid';return;}
const isTouch=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;
renderer.setPixelRatio(Math.min(devicePixelRatio||1,isTouch?1.25:1.5));
const scene=new T.Scene();scene.background=new T.Color(0x0d0b14);scene.fog=new T.Fog(0x0d0b14,18,60);
const camera=new T.PerspectiveCamera(70,1,0.03,200);camera.rotation.order='YXZ';scene.add(camera);
scene.add(new T.HemisphereLight(0xffffff,0x332a40,0.5));const key=new T.DirectionalLight(0xfff2dd,0.75);key.position.set(2,10,4);scene.add(key);
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}addEventListener('resize',resize);resize();

function mergeGeos(list){let pa=[],na=[],ia=[],off=0;for(const g of list){const p=g.attributes.position.array,n=g.attributes.normal.array;pa.push(...p);na.push(...n);
    if(g.index)ia.push(...Array.from(g.index.array,i=>i+off));else for(let i=0;i<p.length/3;i++)ia.push(i+off);off+=p.length/3;}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pa,3));g.setAttribute('normal',new T.Float32BufferAttribute(na,3));g.setIndex(ia);return g;}
const toon=c=>new T.MeshToonMaterial({color:c==null?0xffffff:c,gradientMap:AV.GRAD});

// ---------------- arena ----------------
const RING=6.4,RH=1.0;// ring floor height
const arena=add(scene,new T.Group());let crowd=null;
(function buildArena(){
  // arena floor + walls
  add(arena,mesh(box(60,0.2,60),M(0x1b1726),0,-0.1,0));
  const logo=cvs(512,512,(x,w,h)=>{x.fillStyle='#e8e2d4';x.fillRect(0,0,w,h);x.strokeStyle='#d93636';x.lineWidth=14;x.strokeRect(30,30,w-60,h-60);
    x.fillStyle='#1b1530';x.beginPath();x.arc(w/2,h/2,120,0,7);x.fill();x.fillStyle='#ffd23f';x.font='bold 120px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('N',w/2,h/2+6);
    x.fillStyle='#1b1530';x.font='bold 40px Arial';x.fillText("NELLY'S BOXING LEAGUE",w/2,h-80);x.fillText('★ ★ ★',w/2,90);});
  add(arena,mesh(box(RING,RH,RING),M(0x2b2b33),0,RH/2,0));
  const mat=new T.Mesh(new T.PlaneGeometry(RING,RING),new T.MeshLambertMaterial({map:logo}));mat.rotation.x=-Math.PI/2;mat.position.y=RH+0.005;arena.add(mat);
  add(arena,mesh(box(RING+0.6,0.3,RING+0.6),M(0x1d4fb0),0,RH-0.15,0));
  const hw=RING/2-0.15;const corners=[[-hw,-hw,0xd93636],[hw,-hw,0xffffff],[hw,hw,0x3f8bff],[-hw,hw,0xffffff]];
  for(const [x,z,c] of corners){add(arena,outline(mesh(cyl(0.08,0.08,1.5,10),M(0xb9bec8),x,RH+0.75,z),0.015));add(arena,mesh(box(0.22,1.1,0.22),M(c),x,RH+0.75,z));}
  const ropeC=[0xd93636,0xffffff,0x3f8bff];
  for(let r=0;r<3;r++){const y=RH+0.5+r*0.38;for(let k=0;k<4;k++){const a=corners[k],b=corners[(k+1)%4];const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
      const rope=add(arena,mesh(cyl(0.025,0.025,len,8),M(ropeC[r]),(a[0]+b[0])/2,y,(a[1]+b[1])/2));rope.rotation.z=Math.PI/2;rope.rotation.y=k%2?Math.PI/2:0;}}
  // stairs + tables
  add(arena,mesh(box(1.4,0.5,0.8),M(0x2b2b33),0,0.25,RING/2+0.7));
  // seats + crowd in rings around the ring
  const seats=[];const steps=[];
  for(let row=0;row<9;row++){const R=6.2+row*1.25,y=row*0.55;const n=Math.floor(2*Math.PI*R/0.85);
    for(let i=0;i<n;i++){const a=i/n*Math.PI*2;if(Math.abs(Math.sin(a))<0.12&&Math.cos(a)>0&&row<3)continue;const x=Math.cos(a)*R,z=Math.sin(a)*R;
      if(i%2===0)steps.push([x,y,z,a]);if(Math.random()<0.88)seats.push({x,y:y+0.05,z,r:Math.atan2(-x,-z)});}}
  const sm=new T.InstancedMesh(new T.BoxGeometry(1.8,1,1.3),new T.MeshLambertMaterial({color:0x2a2438}),steps.length);const o=new T.Object3D();
  steps.forEach(([x,y,z,a],i)=>{o.position.set(x,(y+0.05)/2,z);o.scale.set(1,y+0.1,1);o.rotation.set(0,-a,0);o.updateMatrix();sm.setMatrixAt(i,o.matrix);});arena.add(sm);
  crowd=makeCrowd(seats);arena.add(crowd.body,crowd.head);
  // lights rig + banners
  const rig=add(arena,new T.Group());rig.position.y=9;add(rig,mesh(box(7,0.3,7),M(0x111111)));
  for(const [x,z] of [[-3,-3],[3,-3],[3,3],[-3,3]]){add(rig,mesh(cyl(0.3,0.4,0.5,10),MB(0xfffbe0),x,-0.3,z));}
  const sp=new T.SpotLight(0xfff2e0,0.6,30,0.6,0.5);sp.position.set(0,9,0);sp.target.position.set(0,RH,0);arena.add(sp,sp.target);
  const ban=cvs(1024,128,(x,w,h)=>{x.fillStyle='#d93636';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.font='bold 80px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText("NELLY'S BOXING LEAGUE",w/2,h/2+4);});
  for(let k=0;k<4;k++){const b=new T.Mesh(new T.PlaneGeometry(14,1.75),new T.MeshBasicMaterial({map:ban}));const a=k*Math.PI/2;b.position.set(Math.sin(a)*19,8,Math.cos(a)*19);b.rotation.y=a+Math.PI;arena.add(b);}
})();
function makeCrowd(seats){const n=seats.length;
  const tor=new T.CapsuleGeometry(0.22,0.32,3,8);tor.translate(0,0.45,0);const armL=new T.CapsuleGeometry(0.07,0.34,2,5);armL.rotateZ(2.6);armL.translate(-0.33,0.8,0);const armR=armL.clone();armR.rotateY(Math.PI);
  const body=new T.InstancedMesh(mergeGeos([tor,armL,armR]),toon(),n),head=new T.InstancedMesh(new T.SphereGeometry(0.24,10,8).translate(0,0.98,0),toon(),n);const c=new T.Color();
  const shirts=[0xd93636,0x3f8bff,0xffd23f,0xffffff,0x2fd27a,0xff8a1f,0x8a5ad9,0x1b1530,0xe0457b];
  seats.forEach((s,i)=>{c.setHex(pick(shirts));body.setColorAt(i,c);c.setHex(pick(SKINS));head.setColorAt(i,c);s.ph=Math.random()*7;s.amp=rand(0.05,0.25);});
  body.instanceColor.needsUpdate=true;head.instanceColor.needsUpdate=true;return {body,head,seats,o:new T.Object3D()};}
function updateCrowd(t,hype){const o=crowd.o;for(let i=0;i<crowd.seats.length;i++){const s=crowd.seats[i];const j=Math.max(0,Math.sin(t*(6+hype*4)+s.ph))*s.amp*(0.4+hype);
    o.position.set(s.x,s.y+j,s.z);o.rotation.set(0,s.r,0);o.updateMatrix();crowd.body.setMatrixAt(i,o.matrix);crowd.head.setMatrixAt(i,o.matrix);}
  crowd.body.instanceMatrix.needsUpdate=true;crowd.head.instanceMatrix.needsUpdate=true;}

// ---------------- gym ----------------
const GX=80;const gym=add(scene,new T.Group());gym.position.set(GX,0,0);let bag=null,bar=null,belt=null;
(function buildGym(){add(gym,mesh(box(18,0.2,14),M(0x5a4636),0,-0.1,0));
  const fl=cvs(256,256,(x,w,h)=>{x.fillStyle='#3a3d45';x.fillRect(0,0,w,h);for(let i=0;i<8;i++)for(let j=0;j<8;j++){x.fillStyle=(i+j)%2?'#33363d':'#3e414a';x.fillRect(i*32,j*32,32,32);}});fl.wrapS=fl.wrapT=T.RepeatWrapping;fl.repeat.set(6,5);
  const f=new T.Mesh(new T.PlaneGeometry(18,14),new T.MeshLambertMaterial({map:fl}));f.rotation.x=-Math.PI/2;f.position.y=0.01;gym.add(f);
  const wallT=cvs(512,256,(x,w,h)=>{x.fillStyle='#c9b79a';x.fillRect(0,0,w,h);x.fillStyle='#b39f80';for(let r=0;r<16;r++)for(let c=0;c<8;c++)x.fillRect(c*64+(r%2)*32,r*16,62,14);});wallT.wrapS=wallT.wrapT=T.RepeatWrapping;wallT.repeat.set(3,1);
  const wm=new T.MeshLambertMaterial({map:wallT});
  for(const [x,z,ry,w] of [[0,-7,0,18],[0,7,Math.PI,18],[-9,0,Math.PI/2,14],[9,0,-Math.PI/2,14]]){const p=new T.Mesh(new T.PlaneGeometry(w,6),wm);p.position.set(x,3,z);p.rotation.y=ry;gym.add(p);}
  add(gym,mesh(box(18,0.2,14),M(0x2b2b33),0,6,0));for(const x of [-5,0,5])add(gym,mesh(box(0.6,0.1,8),MB(0xfffbe0),x,5.9,0));
  const pst=cvs(512,256,(x,w,h)=>{x.fillStyle='#1b1530';x.fillRect(0,0,w,h);x.fillStyle='#ffd23f';x.font='bold 64px Arial';x.textAlign='center';x.fillText("NELLY'S GYM",w/2,100);x.fillStyle='#fff';x.font='bold 34px Arial';x.fillText('TRAIN HARD · HIT HARD',w/2,170);});
  const ps=new T.Mesh(new T.PlaneGeometry(5,2.5),new T.MeshBasicMaterial({map:pst}));ps.position.set(0,3.6,-6.95);gym.add(ps);
  // mirror
  add(gym,mesh(box(6,2.4,0.05),new T.MeshLambertMaterial({color:0x9fb4c8,emissive:0x223040}),-4,1.7,6.95));
  // heavy bag (station at x=-4,z=-3)
  bag=add(gym,new T.Group());bag.position.set(-4,4.2,-4);add(bag,mesh(cyl(0.02,0.02,1.2,6),M(0x9a9ca3),0,-0.6,0));
  add(bag,outline(mesh(cyl(0.32,0.32,1.6,18),M(0xd93636),0,-2.0,0),0.03));add(bag,mesh(cyl(0.33,0.33,0.12,18),M(0x1b1530),0,-1.3,0));add(bag,mesh(cyl(0.33,0.33,0.12,18),M(0x1b1530),0,-2.7,0));
  // bench + barbell (station at x=0,z=-3)
  add(gym,mesh(box(0.5,0.5,1.8),M(0x1b1530),0,0.45,-4));for(const s of [-1,1])add(gym,mesh(box(0.08,1.4,0.08),M(0x6b7280),s*0.7,0.7,-4.7));
  bar=add(gym,new T.Group());bar.position.set(0,1.42,-4.7);add(bar,mesh(cyl(0.025,0.025,2.2,8),M(0xb9bec8))).rotation.z=Math.PI/2;
  for(const s of [-1,1])for(const k of [0,1])add(bar,outline(mesh(cyl(0.28-k*0.06,0.28-k*0.06,0.08,18),M(0x16161a),s*(0.85+k*0.09),0,0),0.01)).rotation.z=Math.PI/2;
  // treadmill (station x=4,z=-3)
  const tm=add(gym,new T.Group());tm.position.set(4,0,-4);add(tm,mesh(box(0.9,0.2,2.0),M(0x2b2b33),0,0.1,0));
  const beltT=cvs(64,256,(x,w,h)=>{x.fillStyle='#16161a';x.fillRect(0,0,w,h);x.fillStyle='#2b2b33';for(let i=0;i<16;i++)x.fillRect(0,i*16,w,6);});beltT.wrapT=T.RepeatWrapping;beltT.repeat.set(1,3);
  belt=new T.Mesh(new T.PlaneGeometry(0.75,1.9),new T.MeshLambertMaterial({map:beltT}));belt.rotation.x=-Math.PI/2;belt.position.y=0.205;tm.add(belt);
  for(const s of [-1,1])add(tm,mesh(box(0.05,1.1,0.05),M(0x6b7280),s*0.42,0.75,-0.9));add(tm,mesh(box(0.9,0.06,0.06),M(0x6b7280),0,1.25,-0.9));
  add(tm,outline(mesh(box(0.6,0.35,0.08),M(0x1b1530),0,1.35,-0.95),0.01)).rotation.x=-0.5;
  // dumbbell rack + extra bags for looks
  add(gym,mesh(box(3,0.9,0.6),M(0x2b2b33),6,0.45,5.8));for(let i=0;i<6;i++)add(gym,mesh(cyl(0.12,0.12,0.4,10),M(0x16161a),4.8+i*0.5,1.0,5.8)).rotation.z=Math.PI/2;
  const b2=add(gym,outline(mesh(cyl(0.3,0.3,1.4,16),M(0x3f8bff),-7,1.6,3),0.03));
})();
const STATIONS={
 bag:{pos:[GX-4,1.62,-2.55],look:[GX-4,1.6,-4],n:'Punching Bag',stat:'skl',sn:'Punch Skill',how:'Tap when the marker is in the GREEN zone. Perfect hits = more skill.'},
 weights:{pos:[GX,0.95,-4.15],look:[GX,1.55,-4.7],n:'Bench Press',stat:'pow',sn:'Power',how:'Tap fast to push the bar all the way up. Each full rep = more power.'},
 tread:{pos:[GX+4,1.7,-3.6],look:[GX+4,1.55,-8],n:'Treadmill',stat:'spd',sn:'Speed',how:'Tap to run. Keep the speed in the GREEN zone, not too slow and not too fast.'}};

// ---------------- first-person hands ----------------
const hands=add(camera,new T.Group());let handsGlove=-1;const HAND=[null,null];
function myLook(){return boxerAv(prof.av||AV.DEFAULT_AV,0xd93636,0x1b1530);}
function buildHands(withGloves){for(const h of HAND)if(h)hands.remove(h.g);const av=myLook();const skin=av.skin,armC=FEMALE()?av.skin:av.skin;
  for(let k=0;k<2;k++){const s=k?1:-1;const g=add(hands,new T.Group());const fore=add(g,mesh(cyl(0.035,0.042,0.26,10),M(armC),0,-0.01,0.17));fore.rotation.x=Math.PI/2;outline(fore,0.008);
    let fist;if(withGloves){fist=makeGlove(GLOVES[SV.glove].col);fist.scale.setScalar(0.72);if(s>0)fist.scale.x=-0.72;}else{fist=add(new T.Group(),outline(mesh(sph(0.06,12,10),M(skin)),0.006));}
    g.add(fist);HAND[k]={g,s,fist};}
  handsGlove=withGloves?SV.glove:-2;}
const GUARD=[new T.Vector3(-0.23,-0.24,-0.5),new T.Vector3(0.23,-0.24,-0.5)];
function setHand(k,p,rx,ry,rz){const h=HAND[k];if(!h)return;h.g.position.copy(p);h.g.rotation.set(rx||0,ry||0,rz||0);}
const _v=new T.Vector3();
function handPose(k,t,type,bob){// returns position for a punch type at progress t (0..1)
  const s=k?1:-1;const g=GUARD[k].clone();g.y+=bob;
  if(!type)return {p:g,rx:0.55,ry:-s*0.15,rz:0};
  const out=t<0.35?ease(t/0.35):t<0.5?1:1-ease((t-0.5)/0.5);
  if(type==='jab'||type==='cross'){_v.set(-s*0.02*(type==='cross'?-3:1),-0.08,-1.0);return {p:g.lerp(_v,out),rx:lerp(0.55,0.05,out),ry:0,rz:-s*out*1.5};}
  if(type==='hook'){const a=out;const p=new T.Vector3(lerp(g.x,0.05*-s,a)+Math.sin(a*Math.PI)*-s*0.32,lerp(g.y,-0.07,a),lerp(g.z,-0.78,a));return {p,rx:0,ry:-s*a*0.7,rz:-s*a*1.0};}
  if(type==='upper'){const p=new T.Vector3(lerp(g.x,0.02*s,out),lerp(g.y,-0.05,out)+Math.sin(out*Math.PI)*-0.12+(t<0.2?-0.12*ease(t/0.2):0),lerp(g.z,-0.75,out));return {p,rx:-out*1.0,ry:0,rz:0};}
  if(type==='block'){return {p:new T.Vector3(s*0.11,-0.15,-0.46),rx:1.15,ry:0,rz:s*0.15};}
  return {p:g,rx:0,ry:0,rz:0};}

// ---------------- audio ----------------
let AC=null,master=null,crowdG=null;
function initAudio(){if(AC){if(AC.state==='suspended')AC.resume();return;}try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
  master=AC.createGain();master.gain.value=0.8;const comp=AC.createDynamicsCompressor();master.connect(comp);comp.connect(AC.destination);
  const nb=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const d=nb.getChannelData(0);let b0=0,b1=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b0=0.99*b0+w*0.05;b1=0.9*b1+w*0.2;d[i]=(b0+b1)*0.5;}AC.noise=nb;
  const cs=AC.createBufferSource();cs.buffer=nb;cs.loop=true;const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1000;bp.Q.value=0.5;crowdG=AC.createGain();crowdG.gain.value=0;cs.connect(bp);bp.connect(crowdG);crowdG.connect(master);cs.start();}
function noiseHit(t,dur,freq,q,vol,type='lowpass'){const s=AC.createBufferSource();s.buffer=AC.noise;const f=AC.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;const g=AC.createGain();
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.001,t+dur);s.connect(f);f.connect(g);g.connect(master);s.start(t,Math.random());s.stop(t+dur+0.05);}
function thump(t,f0,f1,dur,vol){const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.001,t+dur);o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+0.05);}
function sfx(n,k=1){if(!AC)return;const t=AC.currentTime;
  if(n==='hit'){thump(t,160*k,45,0.18,0.7);noiseHit(t,0.12,1800,0.8,0.55);}
  else if(n==='crit'){thump(t,120,35,0.3,0.9);noiseHit(t,0.2,2400,0.7,0.7);noiseHit(t+0.02,0.25,600,1,0.5);}
  else if(n==='block'){thump(t,220,120,0.1,0.35);noiseHit(t,0.06,900,1,0.3);}
  else if(n==='whoosh'){noiseHit(t,0.18,1400,2,0.25,'bandpass');}
  else if(n==='hurt'){thump(t,110,40,0.25,0.8);noiseHit(t,0.15,700,1,0.5);}
  else if(n==='bag'){thump(t,90*k,40,0.22,0.6);noiseHit(t,0.1,500,1,0.35);}
  else if(n==='clank'){for(const f of [880,1320,1760]){const o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.value=f*rand(0.97,1.03);g.gain.setValueAtTime(0.12,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.4);o.connect(g);g.connect(master);o.start(t);o.stop(t+0.45);}}
  else if(n==='step'){thump(t,70,40,0.08,0.3);}
  else if(n==='bell'){for(const [f,v] of [[880,0.3],[1760,0.12],[2640,0.08],[1320,0.1]]){const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(0.001,t+1.8);o.connect(g);g.connect(master);o.start(t);o.stop(t+1.9);
      const g2=AC.createGain();const o2=AC.createOscillator();o2.type='sine';o2.frequency.value=f;g2.gain.setValueAtTime(v,t+0.35);g2.gain.exponentialRampToValueAtTime(0.001,t+2.2);o2.connect(g2);g2.connect(master);o2.start(t+0.35);o2.stop(t+2.3);}}
  else{const o=AC.createOscillator(),g=AC.createGain();o.connect(g);g.connect(master);const env=(a,d)=>{g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a,t+0.01);g.gain.exponentialRampToValueAtTime(0.001,t+d);o.start(t);o.stop(t+d+0.05);};
    if(n==='click'){o.type='triangle';o.frequency.value=700;env(0.08,0.08);}
    else if(n==='perfect'){o.type='triangle';o.frequency.setValueAtTime(880,t);o.frequency.setValueAtTime(1320,t+0.06);env(0.15,0.2);}
    else if(n==='level'){o.type='triangle';[523,659,784,1046].forEach((f,i)=>o.frequency.setValueAtTime(f,t+i*0.1));env(0.22,0.6);}
    else if(n==='win'){o.type='triangle';[523,659,784,1046,1318].forEach((f,i)=>o.frequency.setValueAtTime(f,t+i*0.13));env(0.25,1.0);}
    else if(n==='buy'){o.type='triangle';o.frequency.setValueAtTime(520,t);o.frequency.setValueAtTime(780,t+0.1);o.frequency.setValueAtTime(1040,t+0.2);env(0.2,0.45);}
    else if(n==='no'){o.type='sawtooth';o.frequency.value=160;env(0.12,0.25);}}}
function roar(k=1){hype=Math.min(1.6,hype+k);if(!AC)return;const t=AC.currentTime;const s=AC.createBufferSource();s.buffer=AC.noise;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=1300;f.Q.value=0.6;
  const g=AC.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.5*k,t+0.3);g.gain.exponentialRampToValueAtTime(0.001,t+3);s.connect(f);f.connect(g);g.connect(master);s.start(t);s.stop(t+3.1);}

// ---------------- stats ----------------
const xpNeed=L=>12+L*6,MAXL=60;
function lvl(k){return SV[k][0];}
function addXP(k,n){const s=SV[k];if(s[0]>=MAXL)return false;s[1]+=n;let up=false;while(s[0]<MAXL&&s[1]>=xpNeed(s[0])){s[1]-=xpNeed(s[0]);s[0]++;up=true;}if(s[0]>=MAXL)s[1]=0;return up;}
function oppStats(i){const m=1+SV.season*0.35;return {hp:(85+i*26-i*i*0.35)*m,dmg:(6+i*1.8-i*i*0.045)*m,wind:Math.max(0.3,0.62-i*0.022-SV.season*0.04),gap:Math.max(0.7,2.2-i*0.1-SV.season*0.15),
  block:Math.min(0.62,0.14+i*0.032+SV.season*0.05),dodge:Math.min(0.3,0.04+i*0.016),combo:Math.min(0.65,0.05+i*0.04)};}
function oppName(i){const [first,nick]=OPP_NAMES[i];return {first,nick,full:first+' "'+nick+'"'};}

// ---------------- fight ----------------
let state='loading',F=null,opp=null,hype=0,shake=0,flash=0,camOff={x:0,y:0,r:0},frame=0,nbT=0;
let act=null,blocking=false,dodge=null,dodgeCD=0,stamina=100;
function startFight(){const i=SV.fight;const os=oppStats(i);if(opp){arena.remove(opp.root);}
  const av=boxerAv(oppAv(i),TRUNKS[i],TRUNKS[(i+5)%TRUNKS.length]);const gc=[0xd93636,0x3f8bff,0x111827,0xffd23f,0xffffff][i%5];
  opp=boxerModel(av,gc===GLOVES[SV.glove].col?0x16161a:gc);opp.root.scale.setScalar(0.86);arena.add(opp.root);
  F={i,os,nm:oppName(i),round:1,wins:[0,0],hpMe:100,hpOp:os.hp,t:90,phase:'intro',pt:0,oS:'guard',oT:0,oNext:rand(1.2,2),oType:null,oHitDone:false,stun:0,counterT:0,
    ox:0,oz:-0.8,oBob:0,dmgDealt:0,dmgTaken:0,kdMe:0,kdOp:0,title:BELTS[i]||null,recent:[],oComboLeft:0,downT:0,knock:0};
  stamina=100;act=null;blocking=false;dodge=null;buildHands(true);
  state='fight';show('');$('hud').classList.add('show');$('touch').classList.toggle('show',isTouch);
  $('opName').textContent=F.nm.full;$('meName').textContent=(prof.name||'You');
  roundBanner();F.phase='intro';F.pt=0;hudUpdate();roar(0.6);if(!isTouch)lockPointer();}
function roundBanner(){big('ROUND '+F.round,F.round===1?(F.title?'🏆 TITLE FIGHT: '+F.title.n:'Fight '+(F.i+1)+' of '+FIGHTS):'',2.2);}
function resetRound(){F.hpMe=100;F.hpOp=F.os.hp;F.t=90;stamina=100;F.oS='guard';F.oT=0;F.oNext=rand(1.2,2);F.stun=0;F.counterT=0;F.ox=0;act=null;dodge=null;
  opp.root.rotation.set(0,0,0);F.knock=0;}
function playerPunch(type){if(state!=='fight'||F.phase!=='box'||act||dodge||blocking)return;const P=PUNCH[type];const cost=P.st;if(stamina<cost*0.5){toast('Too tired! Rest a second.');return;}
  stamina=Math.max(0,stamina-cost);const sp=1+(lvl('spd')-1)*0.012;act={type,t:0,dur:P.dur/sp,hit:P.hit/sp,done:false,P,stam:stamina};sfx('whoosh');
  F.recent.push(type);if(F.recent.length>4)F.recent.shift();}
function landPlayer(){const P=act.P;const os=F.os;
  if(F.oS==='down')return;
  // the opponent might block or slip it
  let blk=os.block-(lvl('skl')-1)*0.004;const same=F.recent.filter(x=>x===act.type).length;blk+=Math.max(0,same-2)*0.12;// spamming the same punch gets read
  if(F.oS==='wind'||F.oS==='strike'||F.oS==='recover'||F.stun>0)blk=0;
  if(act.type==='hook'||act.type==='upper')blk*=0.8;
  const r=Math.random();
  if(r<os.dodge&&F.oS==='guard'&&(act.type==='jab'||act.type==='cross')){F.oDodge=0.35*(Math.random()<0.5?-1:1);F.oDT=0.4;sfx('whoosh');popup('SLIPPED',0x9fb4c8);return;}
  if(r<blk+os.dodge&&F.oS==='guard'){sfx('block');popup('BLOCKED',0x9fb4c8);F.dmgDealt+=P.dmg*0.1;F.hpOp-=P.dmg*0.1;F.oBlockT=0.3;return;}
  const g=GLOVES[SV.glove];let dmg=P.dmg*(1+(lvl('pow')-1)*0.055)*g.m*(0.55+0.45*Math.min(1,act.stam/40+0.3));let tag=null,col=0xffffff;
  if(F.oS==='wind'||F.counterT>0){dmg*=1.5;tag='COUNTER!';col=0x7dffa8;F.oS='stun';F.stun=0.5;}
  const crit=0.02+(lvl('skl')-1)*0.004+g.ko+(act.type==='upper'?0.03:0);
  if(Math.random()<crit){dmg*=2.2;tag='CRITICAL!';col=0xffd23f;sfx('crit');roar(0.8);shake=0.06;}else sfx('hit',act.type==='jab'?1.2:0.9);
  F.hpOp-=dmg;F.dmgDealt+=dmg;F.hit={type:act.type,t:0};if(F.oS!=='stun'){F.stun=Math.max(F.stun,act.type==='jab'?0.12:0.25);}
  popup(tag||String(Math.round(dmg)),col);hype=Math.min(1.5,hype+0.08);
  if(F.hpOp<=0){F.hpOp=0;knockdown(false);}}
function oppDecide(dt){const os=F.os;
  F.oNext-=dt;if(F.oNext>0||F.oS!=='guard')return;
  const types=F.i<3?['jab','jab','cross']:F.i<8?['jab','cross','hook','jab']:['jab','cross','hook','upper'];
  F.oType=pick(types);F.oS='wind';F.oT=0;F.oHitDone=false;F.oWind=os.wind*(F.oType==='jab'?0.75:F.oType==='upper'?1.15:1)*rand(0.9,1.15);}
function oppTick(dt){const os=F.os;F.oT+=dt;F.oBob+=dt;
  if(F.oDT>0){F.oDT-=dt;}else F.oDodge=0;if(F.oBlockT>0)F.oBlockT-=dt;
  if(F.counterT>0)F.counterT-=dt;
  if(F.oS==='stun'){F.stun-=dt;if(F.stun<=0){F.oS='guard';F.oNext=rand(0.3,0.8)*os.gap;}}
  else if(F.oS==='guard'){if(F.stun>0)F.stun-=dt;oppDecide(dt);}
  else if(F.oS==='wind'){if(F.oT>=F.oWind){F.oS='strike';F.oT=0;sfx('whoosh');}}
  else if(F.oS==='strike'){if(!F.oHitDone&&F.oT>=0.08){F.oHitDone=true;oppLands();}if(F.oT>=0.22){
      if(F.oComboLeft>0){F.oComboLeft--;F.oType=pick(['jab','cross','hook']);F.oS='wind';F.oT=0;F.oHitDone=false;F.oWind=os.wind*0.55;}
      else{F.oS='recover';F.oT=0;}}}
  else if(F.oS==='recover'){if(F.oT>=(F.missed?0.9:0.35)){F.missed=false;F.oS='guard';F.oNext=os.gap*rand(0.6,1.3);if(Math.random()<os.combo)F.oComboLeft=1+(Math.random()<os.combo?1:0);}}
  // drift around the ring a little
  F.ox+=(Math.sin(F.oBob*0.6)*0.25-F.ox)*dt*0.8;}
function oppLands(){const os=F.os;const dmg0=os.dmg*(F.oType==='jab'?0.7:F.oType==='cross'?1:F.oType==='hook'?1.2:1.4);
  if(dodge&&dodge.t>0.03&&dodge.t<0.42){F.missed=true;F.counterT=0.9;popup('DODGED! Counter now!',0x7dffa8);sfx('whoosh');return;}
  if(blocking){const d=dmg0*0.18;F.hpMe-=d;stamina=Math.max(0,stamina-8);sfx('block');shake=0.015;F.dmgTaken+=d;return;}
  const d=dmg0*(1-Math.min(0.25,(lvl('spd')-1)*0.004));F.hpMe-=d;F.dmgTaken+=d;sfx('hurt');shake=0.05;flash=0.7;camOff.r=(Math.random()-0.5)*0.25;camOff.x=(Math.random()-0.5)*0.1;
  if(act&&!act.done&&act.t<act.hit){act=null;}// you get interrupted
  if(F.hpMe<=0){F.hpMe=0;knockdown(true);}}
function knockdown(me){F.phase='down';F.pt=0;F.knock=me?1:2;if(me){F.wins[1]++;F.kdMe++;big('YOU GOT KNOCKED OUT!','',2.5);sfx('crit');}else{F.wins[0]++;F.kdOp++;SV.kos++;big('KNOCKOUT!','Round '+F.round+' to you',2.5);roar(1.5);sfx('crit');}
  act=null;blocking=false;}
function roundTimeUp(){const meP=F.hpMe/100,opP=F.hpOp/F.os.hp;const meWin=meP>=opP;F.phase='down';F.pt=0;F.knock=0;
  if(meWin){F.wins[0]++;big('TIME!','Round '+F.round+' to you on points',2.5);roar(0.6);}else{F.wins[1]++;big('TIME!','Round '+F.round+' to '+F.nm.first+' on points',2.5);}sfx('bell');}
function afterRound(){if(F.wins[0]>=2||F.wins[1]>=2||F.round>=3){endMatch(F.wins[0]>F.wins[1]);return;}F.round++;resetRound();F.phase='intro';F.pt=0;roundBanner();sfx('bell');}
function endMatch(won){state='result';unlockPointer();$('hud').classList.remove('show');$('touch').classList.remove('show');const i=F.i;let cash,belt=null,extra='';
  if(won){cash=Math.round((200+i*120)*(F.title?2:1)*(1+SV.season*0.5));SV.wins++;if(F.title){belt=F.title;SV.belts.push(belt.n+(SV.season?' (S'+(SV.season+1)+')':''));SV.titles++;addNB(5);extra=' · +5 N Bucks';}
    SV.fight++;if(SV.fight>=FIGHTS){SV.fight=0;SV.season++;extra+=' · 👑 Season complete! A tougher season starts.';}sfx('win');roar(1.4);}
  else{cash=50+i*10;SV.losses++;sfx('no');}
  SV.cash+=cash;saveNow();
  $('rT').textContent=won?(belt?'🏆 NEW CHAMPION!':'🥊 YOU WIN!'):'You lost this one';
  $('rS').textContent=(won?'You beat ':'')+F.nm.full+(won?'':' won')+' · knockouts '+F.wins[0]+'–'+F.wins[1];
  $('rC').textContent='+$'+cash.toLocaleString()+' prize money'+extra;
  $('rBelt').hidden=!belt;if(belt){$('rBelt').textContent='🏆 '+belt.n;$('rBelt').style.background=hx(belt.col);}
  $('rTip').textContent=won?'':'Tip: train in the gym. Power hits harder, Punch Skill lands more crits, Speed makes you faster. Dodge their big punches, then counter!';
  $('rAgain').textContent=won?(SV.fight===0&&SV.season>0?'Start new season':'Next fight'):'Rematch';show('result');}

// ---------------- training ----------------
let TR=null;
function enterGym(){state='gym';if(opp)opp.root.visible=false;buildHands(false);show('gymMenu');renderGym();camGym();unlockPointer();}
function camGym(){camera.position.set(GX,1.7,4);camera.rotation.set(-0.08,0,0);hands.visible=false;}
function renderGym(){for(const k of ['skl','pow','spd']){const L=lvl(k);$('g_'+k).innerHTML='Lv <b>'+L+'</b>'+(L>=MAXL?' (MAX)':'')+'<i><b style="width:'+(L>=MAXL?100:Math.round(SV[k][1]/xpNeed(L)*100))+'%"></b></i>';}}
function startTrain(id){const st=STATIONS[id];TR={id,st,t:30,score:0,reps:0,val:0,mark:0,dir:1,zone:0,ups:0,xp0:0,pt:0,anim:0,hand:0,run:0};
  show('train');$('tName').textContent=st.n+' · '+st.sn;$('tHow').textContent=st.how;state='train';hands.visible=true;buildHands(id==='bag');
  camera.position.set(...st.pos);camera.lookAt(...st.look);trainHud();initAudio();}
function trainTap(){if(!TR||TR.t<=0)return;const L=lvl(TR.st.stat);
  if(TR.id==='bag'){const d=Math.abs(TR.mark-0.5);const zone=Math.max(0.06,0.17-L*0.0015);let xp;
    if(d<zone*0.4){xp=3;popup('PERFECT!',0xffd23f);sfx('perfect');}else if(d<zone){xp=1.5;popup('GOOD',0x7dffa8);}else{xp=0.4;popup('miss',0x9fb4c8);}
    TR.hand^=1;TR.anim=0.001;TR.bagHit=0.6+xp*0.2;sfx('bag',xp>1?1:1.3);gain(xp);}
  else if(TR.id==='weights'){TR.val+=0.11/(1+L*0.015);sfx('click');if(TR.val>=1){TR.val=0;TR.reps++;gain(4);popup('REP!',0xffd23f);sfx('clank');}}
  else{TR.val=Math.min(1.1,TR.val+0.1);sfx('step');}}
function gain(x){if(addXP(TR.st.stat,x)){popup('⬆ LEVEL '+lvl(TR.st.stat)+'!',0x7dffa8);sfx('level');}TR.score+=x;saveNow.t=1;}
function trainTick(dt){if(!TR)return;TR.t-=dt;const L=lvl(TR.st.stat);
  if(TR.id==='bag'){TR.mark+=TR.dir*dt*(0.9+L*0.012);if(TR.mark>1){TR.mark=1;TR.dir=-1;}if(TR.mark<0){TR.mark=0;TR.dir=1;}
    TR.bagHit=Math.max(0,(TR.bagHit||0)-dt*2);bag.rotation.x=Math.sin(performance.now()/180)*0.06*TR.bagHit-0.02*TR.bagHit;
    const zone=Math.max(0.06,0.17-L*0.0015);$('tZone').style.left=((0.5-zone)*100)+'%';$('tZone').style.width=(zone*200)+'%';$('tMark').style.left=(TR.mark*100)+'%';
    // punch the bag animation
    if(TR.anim>0){TR.anim+=dt/0.28;if(TR.anim>=1)TR.anim=0;}
    for(let k=0;k<2;k++){const hp=handPose(k,k===TR.hand&&TR.anim>0?TR.anim:0,k===TR.hand&&TR.anim>0?(k?'cross':'jab'):null,Math.sin(performance.now()/300)*0.01);setHand(k,hp.p,hp.rx,hp.ry,hp.rz);}}
  else if(TR.id==='weights'){TR.val=Math.max(0,TR.val-dt*(0.22+L*0.004));bar.position.y=1.42-0.5+TR.val*0.62;
    $('tZone').style.left='0%';$('tZone').style.width='100%';$('tMark').style.left=(TR.val*100)+'%';
    for(let k=0;k<2;k++){const s=k?1:-1;HAND[k].g.position.set(s*0.32,-0.25+TR.val*0.32,-0.5+TR.val*0.05);HAND[k].g.rotation.set(1.2,0,0);}
    camera.position.set(STATIONS.weights.pos[0],STATIONS.weights.pos[1],STATIONS.weights.pos[2]);camera.lookAt(GX,1.55+TR.val*0.15,-4.7);}
  else{TR.val=Math.max(0,TR.val-dt*0.5);const inZone=TR.val>0.55&&TR.val<0.88;if(inZone){gainSmooth(dt*3);}if(TR.val>0.98&&!TR.warn){TR.warn=1;popup('Too fast!',0xff8a1f);}if(TR.val<0.9)TR.warn=0;
    $('tZone').style.left='55%';$('tZone').style.width='33%';$('tMark').style.left=Math.min(100,TR.val*100)+'%';TR.run+=dt*TR.val*14;belt.material.map.offset.y-=dt*TR.val*3;
    const st=STATIONS.tread;camera.position.set(st.pos[0]+Math.sin(TR.run*0.5)*0.02*TR.val,st.pos[1]+Math.abs(Math.sin(TR.run))*0.06*TR.val,st.pos[2]);camera.lookAt(st.look[0],st.look[1],st.look[2]);
    for(let k=0;k<2;k++){const s=k?1:-1;const sw=Math.sin(TR.run+(k?Math.PI:0))*0.12*TR.val;HAND[k].g.position.set(s*0.26,-0.36+Math.abs(sw)*0.3,-0.4+sw);HAND[k].g.rotation.set(0.3,0,0);}}
  if(TR.t<=0){finishTrain();return;}trainHud();}
function gainSmooth(x){TR.acc=(TR.acc||0)+x;if(TR.acc>=1){const n=Math.floor(TR.acc);TR.acc-=n;gain(n);}}
function trainHud(){const k=TR.st.stat,L=lvl(k);$('tTime').textContent=Math.max(0,Math.ceil(TR.t))+'s';$('tLvl').textContent='Level '+L+(L>=MAXL?' MAX':'');
  $('tXp').style.width=(L>=MAXL?100:Math.round(SV[k][1]/xpNeed(L)*100))+'%';$('tScore').textContent='+'+Math.round(TR.score)+' XP';}
function finishTrain(){const s=Math.round(TR.score);saveNow();toast('Workout done! +'+s+' XP');sfx('level');TR=null;enterGym();}

// ---------------- HUD / menus ----------------
function show(id){for(const s of document.querySelectorAll('.scr'))s.classList.toggle('show',s.id===id);}
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('show'),2400);}
function big(t,s,d){$('bigT').textContent=t;$('bigS').textContent=s||'';const b=$('big');b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop');clearTimeout(big.h);big.h=setTimeout(()=>b.classList.remove('pop'),(d||1.5)*1000);}
function popup(t,col){const d=document.createElement('div');d.className='pop';d.textContent=t;d.style.color=hx(col||0xffffff);d.style.left=(45+Math.random()*10)+'%';d.style.top=(30+Math.random()*12)+'%';document.body.append(d);setTimeout(()=>d.remove(),900);}
function hudUpdate(){if(!F)return;$('meHp').style.width=Math.max(0,F.hpMe)+'%';$('opHp').style.width=Math.max(0,F.hpOp/F.os.hp*100)+'%';$('meSt').style.width=stamina+'%';
  $('rnd').textContent='ROUND '+F.round;$('clock').textContent=Math.floor(Math.max(0,F.t)/60)+':'+String(Math.floor(Math.max(0,F.t)%60)).padStart(2,'0');
  $('ko').innerHTML='<span class="me">'+'●'.repeat(F.wins[0])+'○'.repeat(2-F.wins[0])+'</span> KOs <span class="op">'+'●'.repeat(F.wins[1])+'○'.repeat(2-F.wins[1])+'</span>';
  $('hitFx').style.opacity=flash;}
function renderMenu(){$('cash').textContent='$'+SV.cash.toLocaleString();$('nbN').textContent=Math.max(0,prof.nb|0);
  const i=SV.fight,o=oppName(i),os=oppStats(i);$('nextN').textContent=o.full;$('nextS').textContent='Fight '+(i+1)+' of '+FIGHTS+(SV.season?' · Season '+(SV.season+1):'')+(BELTS[i]?' · 🏆 TITLE FIGHT: '+BELTS[i].n:'');
  $('record').textContent=SV.wins+'W – '+SV.losses+'L · '+SV.kos+' KOs · '+SV.titles+' belts';
  const lad=$('ladder');lad.innerHTML='';for(let k=0;k<FIGHTS;k++){const d=document.createElement('div');d.className='lt'+(k<i?' done':k===i?' now':'')+(BELTS[k]?' belt':'');d.textContent=BELTS[k]?'🏆':k<i?'✔':(k+1);d.title=oppName(k).full;lad.append(d);}
  for(const k of ['pow','skl','spd']){const L=lvl(k);$('m_'+k).innerHTML='<b>'+L+'</b><i><b style="width:'+(L>=MAXL?100:Math.round(SV[k][1]/xpNeed(L)*100))+'%"></b></i>';}
  $('belts').textContent=SV.belts.length?SV.belts.map(b=>'🏆 '+b).join('  '):'No belts yet: win the title fights (5, 10 and 15)!';
  $('gloveNow').textContent=GLOVES[SV.glove].n;}
function renderShop(){const g=$('gGrid');g.innerHTML='';GLOVES.forEach((gl,i)=>{const own=SV.gloves.includes(i);const b=document.createElement('button');b.className='gc'+(SV.glove===i?' sel':'');
    b.innerHTML='<div class="gi">🥊</div><b></b><small></small><span></span>';b.querySelector('.gi').style.background=hx(gl.col);b.children[1].textContent=gl.n;
    b.children[2].textContent='+'+Math.round((gl.m-1)*100)+'% damage · +'+Math.round(gl.ko*100)+'% knockout punch chance';
    b.children[3].textContent=SV.glove===i?'✔ WEARING':own?'Tap to wear':gl.nb?gl.nb+' N Bucks':'$'+gl.price.toLocaleString();
    b.onclick=()=>buyGlove(i);g.append(b);});$('sCash').textContent='$'+SV.cash.toLocaleString();}
function buyGlove(i){const gl=GLOVES[i];if(SV.gloves.includes(i)){SV.glove=i;saveNow();sfx('click');renderShop();renderMenu();return;}
  if(gl.nb){if((prof.nb|0)<gl.nb){toast('You need '+gl.nb+' N Bucks.');sfx('no');return;}if(!confirm('Buy '+gl.n+' for '+gl.nb+' N Bucks?'))return;if(!spendNB(gl.nb))return;}
  else{if(SV.cash<gl.price){toast('You need $'+gl.price.toLocaleString()+'. Win fights to earn prize money!');sfx('no');return;}if(!confirm('Buy '+gl.n+' for $'+gl.price.toLocaleString()+'?'))return;SV.cash-=gl.price;}
  SV.gloves.push(i);SV.glove=i;saveNow();sfx('buy');toast('🥊 You got the '+gl.n+'!');renderShop();renderMenu();}
function toMenu(){state='menu';TR=null;F=null;if(opp)opp.root.visible=true;$('hud').classList.remove('show');$('touch').classList.remove('show');hands.visible=false;renderMenu();show('menu');unlockPointer();
  if(!opp||!opp.menu){if(opp)arena.remove(opp.root);const i=SV.fight;opp=boxerModel(boxerAv(oppAv(i),TRUNKS[i],TRUNKS[(i+5)%TRUNKS.length]),0x111827);opp.root.scale.setScalar(0.86);opp.menu=true;arena.add(opp.root);}}
$('fightBtn').onclick=()=>{initAudio();sfx('click');if(opp)opp.menu=false;startFight();};
$('gymBtn').onclick=()=>{initAudio();sfx('click');enterGym();};
$('shopBtn').onclick=()=>{initAudio();sfx('click');renderShop();show('shop');};
$('shopBack').onclick=()=>{sfx('click');show('menu');renderMenu();};
for(const id of ['bag','weights','tread'])$('st_'+id).onclick=()=>{sfx('click');startTrain(id);};
$('gymBack').onclick=()=>{sfx('click');hands.visible=false;toMenu();};
$('tStop').onclick=e=>{e.stopPropagation();if(TR){TR.t=0;finishTrain();}};
$('tTap').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();initAudio();trainTap();});
$('rAgain').onclick=()=>{sfx('click');startFight();};
$('rMenu').onclick=()=>{sfx('click');opp.menu=false;toMenu();};
$('pauseBtn').onclick=e=>{e.stopPropagation();pause();};
function pause(){if(state!=='fight')return;paused=true;unlockPointer();show('pause');}
let paused=false;
$('pResume').onclick=()=>{paused=false;show('');if(!isTouch)lockPointer();};
$('pQuit').onclick=()=>{paused=false;SV.losses++;saveNow();toast('You gave up the fight (counts as a loss).');if(opp)opp.menu=false;toMenu();};
$('nBtn').onclick=()=>{unlockPointer();if(state==='fight')paused=true;$('leave').classList.add('show');};
$('leaveNo').onclick=()=>{$('leave').classList.remove('show');if(state==='fight'){paused=false;if(!isTouch)lockPointer();}};
$('leaveYes').onclick=()=>{saveNow();try{if(document.fullscreenElement)document.exitFullscreen();}catch(e){}location.href=HUB;};

// ---------------- input ----------------
const canvas=$('c');
function lockPointer(){if(isTouch)return;try{const r=canvas.requestPointerLock&&canvas.requestPointerLock();if(r&&r.catch)r.catch(()=>{});}catch(e){}}
function unlockPointer(){try{if(document.pointerLockElement)document.exitPointerLock();}catch(e){}}
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('mousedown',e=>{initAudio();if(state==='train'){trainTap();return;}if(state!=='fight')return;if(!document.pointerLockElement&&!isTouch){lockPointer();}
  if(e.button===0)playerPunch(e.shiftKey?'hook':'jab');else if(e.button===2)playerPunch(e.shiftKey?'upper':'cross');});
const keys={};
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(e.repeat&&k!==' ')return;
  if(state==='train'&&(k===' '||k==='enter')){trainTap();e.preventDefault();return;}
  if(state!=='fight')return;
  if(k==='j'||k==='1')playerPunch('jab');else if(k==='k'||k==='2')playerPunch('cross');else if(k==='l'||k==='3')playerPunch('hook');else if(k===';'||k==='i'||k==='4')playerPunch('upper');
  else if(k===' '||k==='s'||k==='arrowdown'){blocking=true;e.preventDefault();}
  else if(k==='a'||k==='arrowleft')doDodge(-1);else if(k==='d'||k==='arrowright')doDodge(1);
  else if(k==='escape'||k==='p')pause();});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(k===' '||k==='s'||k==='arrowdown')blocking=false;});
function doDodge(dir){if(state!=='fight'||F.phase!=='box'||dodge||dodgeCD>0||act)return;blocking=false;const sp=1+(lvl('spd')-1)*0.01;dodge={dir,t:0,dur:0.5/sp};dodgeCD=0.15;sfx('whoosh');}
function tb(id,fn,up){const el=$(id);el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();initAudio();el.classList.add('on');fn();});
  const off=e=>{el.classList.remove('on');if(up)up();};el.addEventListener('pointerup',off);el.addEventListener('pointercancel',off);el.addEventListener('pointerleave',off);}
tb('bJab',()=>playerPunch('jab'));tb('bCross',()=>playerPunch('cross'));tb('bHook',()=>playerPunch('hook'));tb('bUpper',()=>playerPunch('upper'));
tb('bBlock',()=>{blocking=true;},()=>{blocking=false;});tb('bDL',()=>doDodge(-1));tb('bDR',()=>doDodge(1));
document.addEventListener('pointerdown',()=>{if(isTouch&&state==='fight'){try{const d=document.documentElement;if(!document.fullscreenElement&&d.requestFullscreen)d.requestFullscreen().catch(()=>{});}catch(e){}}},{passive:true});

// ---------------- opponent animation ----------------
const POSE_GUARD={hipL:0.35,hipR:-0.15,knL:-0.35,knR:-0.2,shLx:0.75,shRx:0.6,shLz:-0.38,shRz:0.42,elL:2.05,elR:2.15,bx:-0.12,by:0.92,bry:0,bz:0,hx:0.1,sx:0,sy:0.66};
function oppPose(t){const p=Object.assign({},POSE_GUARD);const b=Math.sin(F.oBob*4);p.by+=b*0.02;p.sy=0.66+b*0.02;p.bry=Math.sin(F.oBob*1.3)*0.08;
  const typ=F.oType;const L=typ==='jab'||typ==='hook';// their left = our right
  if(F.oS==='wind'){const k=ease(F.oT/F.oWind);
    if(typ==='jab'||typ==='cross'){if(L){p.shLx=0.5;p.elL=2.3;}else{p.shRx=0.4;p.elR=2.35;p.bry=-0.35*k;}p.bx=-0.05;}
    else if(typ==='hook'){p.shLz=-1.2*k-0.38*(1-k);p.shLx=1.1;p.elL=1.6;p.bry=0.45*k;}
    else{p.shRx=0.1;p.elR=1.6;p.bx=0.1*k;p.by=0.86;p.bry=-0.2*k;}}
  else if(F.oS==='strike'){const k=ease(Math.min(1,F.oT/0.1));
    if(typ==='jab'||typ==='cross'){if(L){p.shLx=lerp(0.5,1.55,k);p.elL=lerp(2.3,0.1,k);p.shLz=-0.1;}else{p.shRx=lerp(0.4,1.55,k);p.elR=lerp(2.35,0.1,k);p.shRz=0.1;p.bry=lerp(-0.35,0.35,k);}p.bx=-0.25;}
    else if(typ==='hook'){p.shLx=1.5;p.shLz=lerp(-1.25,0.15,k);p.elL=lerp(1.5,0.7,k);p.bry=lerp(0.45,-0.5,k);p.bx=-0.22;}
    else{p.shRx=lerp(0.1,1.5,k);p.elR=lerp(1.7,0.9,k);p.bx=lerp(0.1,-0.3,k);p.by=lerp(0.86,0.96,k);p.bry=lerp(-0.2,0.25,k);}}
  else if(F.oS==='recover'&&F.missed){p.bx=-0.35;p.shLx=1.2;p.elL=0.6;p.shRx=1.0;p.elR=0.8;p.by=0.9;}
  if(F.oBlockT>0){p.shLx=1.1;p.shRx=1.1;p.elL=2.3;p.elR=2.3;p.shLz=-0.18;p.shRz=0.18;p.hx=0.3;}
  if(F.hit&&F.hit.t<0.3){const k=Math.sin(F.hit.t/0.3*Math.PI);p.hx-=k*(F.hit.type==='upper'?0.7:0.35);p.bx+=k*0.2;p.bry+=k*(F.hit.type==='hook'?0.5:0);p.bz+=k*0.1;}
  if(F.oS==='stun'){p.shLx=0.3;p.shRx=0.35;p.elL=1.0;p.elR=1.1;p.hx=-0.25;p.bx=0.15;}
  return p;}
function updateOpp(dt){if(!opp)return;const r=opp.root;
  if(state==='menu'){r.position.set(0.9,RH,-0.4);r.rotation.set(0,-0.5,0);F0bob+=dt;const p=Object.assign({},POSE_GUARD);p.by+=Math.sin(F0bob*4)*0.02;AV.applyPose(opp,p,Math.min(1,dt*10));return;}
  if(!F)return;if(F.hit)F.hit.t+=dt;
  if(F.knock===2){F.downT=(F.downT||0)+dt;const k=ease(Math.min(1,F.downT/0.8));r.rotation.x=-k*1.45;r.position.set(F.ox,RH+0.05*k,F.oz-0.9*k);AV.applyPose(opp,Object.assign({},POSE_GUARD,{shLx:2.4,shRx:2.6,elL:0.2,elR:0.3,hx:-0.4,knL:-0.2,knR:-0.1}),Math.min(1,dt*8));return;}
  F.downT=0;r.rotation.x=0;r.position.set(F.ox+(F.oDodge||0),RH,F.oz);r.rotation.y=Math.PI+Math.atan2(F.ox,1.6)*0.6;AV.applyPose(opp,oppPose(),Math.min(1,dt*(F.oS==='strike'?30:14)));
  // telegraph glow
  for(const a of opp.arm)if(a.glove){const g=a.glove.children[0];if(g&&g.material)g.material=g.material;}}
let F0bob=0;

// ---------------- main fight tick ----------------
function fightTick(dt){if(paused)return;F.pt+=dt;
  if(F.phase==='intro'){// camera sweep then bell
    const k=Math.min(1,F.pt/2.4);if(F.pt>2.4){F.phase='box';sfx('bell');big('FIGHT!','',1);roar(0.7);}}
  else if(F.phase==='box'){F.t-=dt;if(F.t<=0){F.t=0;roundTimeUp();}
    stamina=Math.min(100,stamina+dt*(blocking?6:12+(lvl('spd')-1)*0.25));
    if(act){act.t+=dt;if(!act.done&&act.t>=act.hit){act.done=true;landPlayer();}if(act&&act.t>=act.dur)act=null;}
    if(dodge){dodge.t+=dt;if(dodge.t>=dodge.dur)dodge=null;}if(dodgeCD>0&&!dodge)dodgeCD-=dt;
    oppTick(dt);}
  else if(F.phase==='down'){if(F.pt>3.4)afterRound();}
  nbT+=dt;if(nbT>=60){nbT-=60;addNB(1);toast('+1 N Buck for playing!');}
  updateFightCam(dt);hudUpdate();}
function updateFightCam(dt){shake=Math.max(0,shake-dt*0.25);flash=Math.max(0,flash-dt*1.6);camOff.r*=Math.max(0,1-dt*5);camOff.x*=Math.max(0,1-dt*5);
  const b=Math.sin(performance.now()/260)*0.012;let dx=0,dr=0,dy=0;
  if(dodge){const k=Math.sin(Math.min(1,dodge.t/dodge.dur)*Math.PI);dx=dodge.dir*0.42*k;dr=-dodge.dir*0.25*k;dy=-0.12*k;}
  if(F.phase==='intro'){const k=ease(Math.min(1,F.pt/2.4));const a=lerp(2.4,0,k);camera.position.set(Math.sin(a)*3.2*(1-k)+0,RH+1.62+(1-k)*0.8,1.05+Math.cos(a)*0*(1-k)+(1-k)*1.5);camera.lookAt(F.ox,RH+1.45,F.oz);hands.visible=k>0.85;}
  else{hands.visible=true;const down=F.knock===1?ease(Math.min(1,F.pt/1)):0;
    camera.position.set(dx+camOff.x+(Math.random()-0.5)*shake,RH+1.6+b+dy-down*1.1,1.05);camera.rotation.set(-0.06+down*0.6+(Math.random()-0.5)*shake,(Math.random()-0.5)*shake,dr+camOff.r+down*0.9);}
  // hands
  const bob=Math.sin(performance.now()/260)*0.01;
  for(let k=0;k<2;k++){let hp;if(blocking)hp=handPose(k,0,'block',bob);else if(act&&PUNCH[act.type].hand===k)hp=handPose(k,act.t/act.dur,act.type,bob);else hp=handPose(k,0,null,bob);
    const h=HAND[k];h.g.position.lerp(hp.p,Math.min(1,dt*(act&&PUNCH[act.type].hand===k?40:16)));h.g.rotation.set(hp.rx,hp.ry,hp.rz);}
  // crowd volume
  if(AC)crowdG.gain.setTargetAtTime(0.1+Math.min(1,hype)*0.3,AC.currentTime,0.3);}
function menuCam(dt){const t=performance.now()/1000;camera.position.set(Math.sin(t*0.15)*1.2-0.6,RH+1.7,2.6);camera.lookAt(0.6,RH+1.3,-0.4);hands.visible=false;if(AC)crowdG.gain.setTargetAtTime(0.06,AC.currentTime,0.5);}

// ---------------- main loop ----------------
let last=performance.now();
function loop(now){requestAnimationFrame(loop);const dt=Math.min(0.05,(now-last)/1000);last=now;frame++;tick(dt);renderer.render(scene,camera);}
function tick(dt){hype=Math.max(0,hype-dt*0.2);
  if(state==='fight')fightTick(dt);else if(state==='train')trainTick(dt);else if(state==='menu'||state==='result')menuCam(dt);
  if(state==='gym'){camGym();if(AC)crowdG.gain.setTargetAtTime(0,AC.currentTime,0.3);}
  updateOpp(dt);if(frame%2===0&&state!=='gym'&&state!=='train')updateCrowd(performance.now()/1000,hype);}
function ready(){toMenu();$('loading').style.display='none';requestAnimationFrame(loop);}
initAccount().catch(e=>{console.error(e);toast('Couldn\'t connect. Check your internet.');});
window.__nbl={sideShot:()=>{camera.position.set(2.6,RH+1.5,-0.6);camera.rotation.set(0,0,0);camera.lookAt(0,RH+1.3,-0.5);hands.visible=false;renderer.render(scene,camera);},get F(){return F;},get state(){return state;},SV,tick,startFight,playerPunch,doDodge,setBlock:v=>{blocking=v;},render:()=>renderer.render(scene,camera),startTrain,trainTap,enterGym,toMenu,
  get TR(){return TR;},endMatch,get opp(){return opp;},renderMenu,renderShop,get stamina(){return stamina;},get act(){return act;}};
})();
