// =====================================================================
//  NELLY'S FOOD TRUCK — first-person food truck outside Nelvin High
// =====================================================================
(function(){
'use strict';
const T=THREE,AV=window.NG_AVATAR;const $=id=>document.getElementById(id);
const Q=new URLSearchParams(location.search);const DEMO=Q.has('demo');
const HUB=new URL('../',location.href).href;
const M=AV.M,MB=AV.MB,G=AV.G,outline=AV.outline,mesh=AV.mesh;
const add=(p,m)=>{p.add(m);return m;};
const rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[(Math.random()*a.length)|0],clamp=(v,a,b)=>v<a?a:v>b?b:v;
const box=(w,h,d)=>G('b'+w+'_'+h+'_'+d,()=>new T.BoxGeometry(w,h,d));
const cyl=(a,b,h,s=16,o)=>G('c'+[a,b,h,s,!!o],()=>new T.CylinderGeometry(a,b,h,s,1,!!o));
const sph=(r,w=14,h=10)=>G('s'+[r,w,h],()=>new T.SphereGeometry(r,w,h));
const money=v=>'$'+(Math.round(v*100)/100).toFixed(2);
function cvs(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.anisotropy=4;return t;}

// ---------------- menu ----------------
const TOPS={ketchup:{n:'Ketchup',e:'🔴',lvl:1,c:0xd9261c},mustard:{n:'Mustard',e:'🟡',lvl:1,c:0xf2c21a},cheese:{n:'Cheese',e:'🧀',lvl:2,c:0xffc21a},
  lettuce:{n:'Lettuce',e:'🥬',lvl:4,c:0x5cc24a},tomato:{n:'Tomato',e:'🍅',lvl:4,c:0xe23b3b},pickles:{n:'Pickles',e:'🥒',lvl:8,c:0x6a9a2a},onions:{n:'Onions',e:'🧅',lvl:8,c:0xf2e6f0}};
const FOODS={burger:{n:'Burger',e:'🍔',price:6,lvl:1,tops:['ketchup','cheese','lettuce','tomato','pickles','onions']},
  hotdog:{n:'Hot Dog',e:'🌭',price:4.5,lvl:1,tops:['ketchup','mustard','onions']},
  fries:{n:'Fries',e:'🍟',price:3,lvl:1},soda:{n:'Soda',e:'🥤',price:2,lvl:3},nuggets:{n:'Nuggets',e:'🍗',price:5,lvl:5},
  rings:{n:'Onion Rings',e:'⭕',price:4,lvl:6},shake:{n:'Milkshake',e:'🥛',price:4.5,lvl:7}};
const LEVEL_UNLOCKS={2:'🧀 Cheese for burgers',3:'🥤 Soda machine',4:'🥬 Lettuce & 🍅 Tomato',5:'🍗 Chicken Nuggets',6:'⭕ Onion Rings',7:'🥛 Milkshake machine',8:'🥒 Pickles & 🧅 Onions'};
const levelXp=l=>Math.round(60*Math.pow(l,1.5));
const DAY_LEN=300,COOK=30;
const UPG={grill:{n:'Bigger Grill',e:'🔥',d:'Cook one more patty or hot dog at a time.',cost:l=>[150,400,900][l],max:3},
  fryer:{n:'Extra Fryer Basket',e:'🍟',d:'Fry one more batch at a time.',cost:l=>[200,600][l],max:2},
  tray:{n:'Bigger Tray',e:'🍽️',d:'Hold more food on the serving tray.',cost:l=>[120,350][l],max:2},
  tips:{n:'Tip Jar',e:'🫙',d:'Customers tip a bit more.',cost:l=>[180,500,1100][l],max:3},
  sign:{n:'Flashy Sign',e:'🌟',d:'More students come to your truck.',cost:l=>[250,700][l],max:2}};

// ---------------- profile & save ----------------
let prof={name:'Player',nb:0,av:AV.DEFAULT_AV};let fb=null,userRef=null,loaded=false;
const NEW=()=>({cash:20,xp:0,lvl:1,day:1,upg:{grill:0,fryer:0,tray:0,tips:0,sign:0},patience2:false,cash2:false,served:0,best:0});
let S=NEW();
function loadSave(d){S=Object.assign(NEW(),d||{});S.upg=Object.assign(NEW().upg,S.upg||{});S.lvl=Math.max(1,S.lvl|0);}
function saveNow(){const data=JSON.parse(JSON.stringify(S));if(DEMO||!userRef){try{localStorage.setItem('nft_save',JSON.stringify(data));}catch(e){}return;}
  fb.F.setDoc(userRef,{truck:data},{merge:true}).catch(()=>{});}
async function initAccount(){
  if(DEMO){prof={name:'Nelly',nb:25,av:AV.DEFAULT_AV};try{loadSave(JSON.parse(localStorage.getItem('nft_save')||'null'));}catch(e){}loaded=true;ready();return;}
  const base='https://www.gstatic.com/firebasejs/10.12.2/';
  const [A,Au,F]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
  const app=A.initializeApp({apiKey:"AIzaSyD-8JjmOMX7tpdKqsgCJc8B_Gdi0TzYqpA",authDomain:"nelvin-f41a5.firebaseapp.com",projectId:"nelvin-f41a5",
    storageBucket:"nelvin-f41a5.firebasestorage.app",messagingSenderId:"691809038225",appId:"1:691809038225:web:910d821dfafbedeaa3f430"});
  const auth=Au.getAuth(app),fs=F.getFirestore(app);fb={Au,F,auth,fs};
  Au.onAuthStateChanged(auth,u=>{if(!u){location.replace(HUB+'?next=truck');return;}
    userRef=F.doc(fs,'users',u.uid);
    if(!window.__hb){window.__hb=1;const go=()=>{if(!document.hidden)F.setDoc(F.doc(fs,'presence',u.uid),{game:'truck',t:Date.now()}).catch(()=>{});};go();setInterval(go,45000);}
    F.onSnapshot(userRef,s=>{if(!s.exists())return;const d=s.data();prof=Object.assign({name:u.displayName||'Player'},d);$('nbN').textContent=Math.max(0,prof.nb|0);
      if(!loaded){loaded=true;loadSave(d.truck);ready();}},()=>toast('Couldn\'t load your truck.'));});}
function addNB(n){if(DEMO){prof.nb+=n;$('nbN').textContent=prof.nb;return;}if(userRef)fb.F.setDoc(userRef,{nb:fb.F.increment(n)},{merge:true}).catch(()=>{});}
async function spendNB(n){if(DEMO){if(prof.nb<n)return false;prof.nb-=n;$('nbN').textContent=prof.nb;return true;}
  try{await fb.F.runTransaction(fb.fs,async tx=>{const s=await tx.get(userRef);const nb=(s.data().nb|0);if(nb<n)throw new Error('poor');tx.set(userRef,{nb:nb-n},{merge:true});});return true;}catch(e){return false;}}

// ---------------- renderer ----------------
let renderer;try{renderer=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});}catch(e){$('err').style.display='grid';return;}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
const scene=new T.Scene();scene.background=new T.Color(0x9fd3ff);scene.fog=new T.Fog(0x9fd3ff,30,90);
const camera=new T.PerspectiveCamera(72,1,0.05,200);camera.position.set(0,1.62,0.15);
scene.add(new T.HemisphereLight(0xffffff,0x9a8f80,0.78));const sun=new T.DirectionalLight(0xfff4e0,0.45);sun.position.set(-8,20,-10);scene.add(sun);

// ---------------- food models ----------------
const MAT={bun:M(0xe0a04a),bunTop:M(0xd18a34),raw:M(0xd9707a),cooked:M(0x6b3a22),burnt:M(0x2a1a14),dogRaw:M(0xe8988a),dogCooked:M(0xb5462a),
  fryRaw:M(0xf3e6b0),fryDone:M(0xf2b62a),paper:M(0xd93636),white:M(0xf7f5ee),steel:M(0xb8c0cc),dark:M(0x2b2b33),cup:M(0xffffff)};
function burgerModel(tops,withPatty=true,state='cooked'){const g=new T.Group();add(g,mesh(G('bunB',()=>{const s=new T.SphereGeometry(0.11,16,8,0,Math.PI*2,Math.PI/2,Math.PI/2);s.scale(1,0.35,1);return s;}),MAT.bun,0,0.04,0));
  let y=0.045;if(withPatty){add(g,mesh(cyl(0.11,0.11,0.035,16),MAT[state],0,y+0.018,0));y+=0.036;}
  for(const t of tops){if(t==='ketchup'||t==='mustard'){add(g,mesh(cyl(0.08,0.08,0.006,12),M(TOPS[t].c),0,y+0.004,0));y+=0.006;}
    else if(t==='cheese'){const c=add(g,mesh(box(0.2,0.008,0.2),M(TOPS.cheese.c),0,y+0.004,0));c.rotation.y=0.6;y+=0.009;}
    else if(t==='lettuce'){add(g,mesh(cyl(0.125,0.12,0.012,10),M(TOPS.lettuce.c),0,y+0.006,0));y+=0.012;}
    else if(t==='tomato'){for(const dx of [-0.04,0.04])add(g,mesh(cyl(0.045,0.045,0.012,12),M(TOPS.tomato.c),dx,y+0.006,0));y+=0.012;}
    else if(t==='pickles'){for(const dx of [-0.05,0,0.05])add(g,mesh(cyl(0.025,0.025,0.006,10),M(TOPS.pickles.c),dx,y+0.004,0.02));y+=0.006;}
    else if(t==='onions'){add(g,mesh(G('onR',()=>new T.TorusGeometry(0.05,0.008,6,16)),M(TOPS.onions.c),0,y+0.006,0)).rotation.x=Math.PI/2;y+=0.008;}}
  g.userData.y=y;return g;}
function hotdogModel(tops,withDog=true,state='dogCooked'){const g=new T.Group();const b=add(g,mesh(G('hdBun',()=>{const c=new T.CapsuleGeometry(0.04,0.18,6,10);c.rotateZ(Math.PI/2);return c;}),MAT.bun,0,0.03,0));b.scale.set(1,0.7,1.3);
  if(withDog){add(g,mesh(G('dog',()=>{const c=new T.CapsuleGeometry(0.022,0.2,6,10);c.rotateZ(Math.PI/2);return c;}),MAT[state],0,0.06,0));}
  let k=0;for(const t of tops){if(t==='onions'){for(let i=0;i<5;i++)add(g,mesh(box(0.02,0.01,0.02),M(TOPS.onions.c),-0.1+i*0.05,0.085,0.005));continue;}
    const z=add(g,mesh(G('zig',()=>{const c=new T.CapsuleGeometry(0.006,0.2,4,6);c.rotateZ(Math.PI/2);return c;}),M(TOPS[t].c),0,0.083+k*0.006,(k-0.5)*0.01));k++;}return g;}
function friesModel(state='fryDone'){const g=new T.Group();add(g,outline(mesh(cyl(0.06,0.045,0.11,10),MAT.paper,0,0.055,0),0.006));for(let i=0;i<12;i++){const f=add(g,mesh(box(0.012,0.12,0.012),MAT[state],rand(-0.035,0.035),0.12,rand(-0.03,0.03)));f.rotation.set(rand(-0.25,0.25),0,rand(-0.25,0.25));}return g;}
function sodaModel(full=true){const g=new T.Group();add(g,outline(mesh(cyl(0.045,0.035,0.15,12),M(full?0x3f8bff:0xffffff),0,0.075,0),0.005));add(g,mesh(cyl(0.047,0.047,0.01,12),MAT.white,0,0.155,0));if(full)add(g,mesh(cyl(0.005,0.005,0.08,6),MAT.paper,0.015,0.2,0));return g;}
function shakeModel(full=true){const g=new T.Group();add(g,outline(mesh(cyl(0.045,0.035,0.15,12),MAT.cup,0,0.075,0),0.005));if(full){add(g,mesh(sph(0.045,10,8),M(0xff9fc8),0,0.16,0));add(g,mesh(sph(0.012,6,6),M(0xd93636),0,0.21,0));}return g;}
function nuggetModel(state='fryDone'){const g=new T.Group();add(g,outline(mesh(box(0.14,0.05,0.1),M(0xffd23f),0,0.025,0),0.005));for(let i=0;i<5;i++)add(g,mesh(sph(0.024,8,6),M(state==='fryDone'?0xd99a3a:0xf0d9b0),rand(-0.045,0.045),0.06,rand(-0.03,0.03))).scale.set(1.2,0.7,1);return g;}
function ringsModel(state='fryDone'){const g=new T.Group();add(g,outline(mesh(box(0.14,0.04,0.1),MAT.paper,0,0.02,0),0.005));for(let i=0;i<4;i++){const r=add(g,mesh(G('ring',()=>new T.TorusGeometry(0.03,0.012,6,12)),M(state==='fryDone'?0xe0a040:0xf3e6b0),rand(-0.04,0.04),0.055+i*0.01,rand(-0.02,0.02)));r.rotation.x=Math.PI/2+rand(-0.4,0.4);}return g;}
// "held" item kinds: {k:'bun'},{k:'hbun'},{k:'patty',s:'raw|cooked|burnt'},{k:'dog',s},{k:'frozen',f:'fries|nuggets|rings'},{k:'food',f:'burger',tops:[]},{k:'cup',f:'soda|shake',full}
function heldModel(h){if(!h)return null;switch(h.k){
  case 'bun':return burgerModel([],false);case 'hbun':return hotdogModel([],false);
  case 'patty':{const g=new T.Group();add(g,mesh(cyl(0.11,0.11,0.035,16),MAT[h.s==='raw'?'raw':h.s==='burnt'?'burnt':'cooked'],0,0.02,0));return g;}
  case 'dog':{const g=new T.Group();add(g,mesh(G('dog',()=>{const c=new T.CapsuleGeometry(0.022,0.2,6,10);c.rotateZ(Math.PI/2);return c;}),MAT[h.s==='raw'?'dogRaw':h.s==='burnt'?'burnt':'dogCooked'],0,0.03,0));return g;}
  case 'frozen':{const g=new T.Group();add(g,outline(mesh(box(0.16,0.2,0.05),M(h.f==='fries'?0x3f8bff:h.f==='nuggets'?0xffa020:0x8a5ad9),0,0.1,0),0.006));return g;}
  case 'food':return foodModel(h);case 'cup':return h.f==='shake'?shakeModel(h.full):sodaModel(h.full);}}
function foodModel(it){const m=it.f==='burger'?(()=>{const g=burgerModel(it.tops);add(g,mesh(G('bunT',()=>{const s=new T.SphereGeometry(0.11,16,8,0,Math.PI*2,0,Math.PI/2);s.scale(1,0.55,1);return s;}),MAT.bunTop,0,g.userData.y+0.005,0));return g;})()
  :it.f==='hotdog'?hotdogModel(it.tops):it.f==='fries'?friesModel():it.f==='soda'?sodaModel():it.f==='shake'?shakeModel():it.f==='nuggets'?nuggetModel():ringsModel();return m;}
const keyOf=it=>it.f+':'+(it.tops||[]).slice().sort().join(',');
const labelOf=it=>FOODS[it.f].e+' '+FOODS[it.f].n+(it.tops&&it.tops.length?' ('+it.tops.map(t=>TOPS[t].n.toLowerCase()).join(', ')+')':it.f==='burger'||it.f==='hotdog'?' (plain)':'');

// ---------------- the truck ----------------
const clickables=[];
function station(g,id,label){g.traverse(o=>{if(o.isMesh)o.userData.st=id;});clickables.push(g);g.userData.st=id;g.userData.label=label;return g;}
function signTex(t,bg,fg,w=512,h=128,size=70){return cvs(w,h,(x)=>{x.fillStyle=bg;x.fillRect(0,0,w,h);x.font='bold '+size+'px Fredoka, Arial';x.textAlign='center';x.textBaseline='middle';x.lineWidth=10;x.strokeStyle='rgba(0,0,0,.35)';x.strokeText(t,w/2,h/2+4);x.fillStyle=fg;x.fillText(t,w/2,h/2+4);});}
function labelSprite(t,s=0.42){const tx=cvs(256,64,(x,w,h)=>{x.fillStyle='rgba(27,21,48,.85)';x.beginPath();x.roundRect?x.roundRect(2,2,w-4,h-4,16):x.rect(2,2,w-4,h-4);x.fill();x.font='bold 30px Fredoka, Arial';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText(t,w/2,h/2+2);});
  const sp=new T.Sprite(new T.SpriteMaterial({map:tx,transparent:true,depthWrite:false}));s*=0.5;sp.scale.set(s*4,s,1);return sp;}
const ST={};let grillSlots=[],fryerSlots=[],board=null,boardG=null,tray=[],trayG=null,sodaM=null,shakeM=null;
const W2=1.25,FZ=-1.25,BZ=1.6;// truck half-width, front z, back z
function surf(m){m.userData.st='surface';m.userData.label='Counter';clickables.push(m);return m;}
function buildTruck(){const g=new T.Group();scene.add(g);
  // floor, walls, ceiling
  add(g,mesh(box(W2*2+0.2,0.1,BZ-FZ+0.2),M(0x5a6270),0,-0.05,(BZ+FZ)/2));
  const tread=cvs(128,128,(x,w,h)=>{x.fillStyle='#8a93a0';x.fillRect(0,0,w,h);x.fillStyle='#a8b0bc';for(let i=0;i<8;i++)for(let j=0;j<8;j++){x.save();x.translate(i*16+8,j*16+8);x.rotate((i+j)%2?0.6:-0.6);x.fillRect(-5,-1.5,10,3);x.restore();}});tread.wrapS=tread.wrapT=T.RepeatWrapping;tread.repeat.set(3,4);
  const fl=new T.Mesh(new T.PlaneGeometry(W2*2,BZ-FZ),new T.MeshToonMaterial({map:tread,gradientMap:AV.GRAD}));fl.rotation.x=-Math.PI/2;fl.position.set(0,0.005,(BZ+FZ)/2);g.add(fl);surf(fl);fl.userData.label='Floor';
  const wallM=M(0xfff3d6),body=M(0xff5fa2);
  for(const s of [-1,1])add(g,mesh(box(0.08,2.5,BZ-FZ),wallM,s*(W2+0.04),1.25,(BZ+FZ)/2));add(g,mesh(box(W2*2,2.5,0.08),wallM,0,1.25,BZ+0.04));
  add(g,mesh(box(W2*2+0.2,0.08,BZ-FZ+0.2),M(0xf4f4f8),0,2.5,(BZ+FZ)/2));for(let z=-0.8;z<1.4;z+=0.7)add(g,mesh(box(1.4,0.03,0.18),MB(0xffffff),0,2.46,z));
  // front wall with serving window
  add(g,mesh(box(W2*2,0.95,0.08),body,0,0.475,FZ));add(g,mesh(box(W2*2,0.45,0.08),body,0,2.27,FZ));for(const s of [-1,1])add(g,mesh(box(0.35,1.1,0.08),body,s*(W2-0.175),1.5,FZ));
  add(g,mesh(box(W2*2-0.6,0.05,0.35),M(0xb8c0cc),0,0.98,FZ-0.12));// window ledge
  const aw=add(g,mesh(box(W2*2+0.4,0.05,0.9),M(0xffd23f),0,2.3,FZ-0.45));aw.rotation.x=0.25;for(let i=-3;i<=3;i++)add(g,mesh(box(0.18,0.052,0.9),M(0xffffff),i*0.36,2.302,FZ-0.45)).rotation.x=0.25;
  // exterior body & name
  const ext=add(g,new T.Group());add(ext,mesh(box(W2*2+0.3,2.0,0.06),body,0,1.0,FZ-0.02)).visible=false;
  const nm=new T.Mesh(new T.PlaneGeometry(2.6,0.55),new T.MeshBasicMaterial({map:signTex("NELLY'S FOOD TRUCK",'#ff5fa2','#ffffff',768,160,72)}));nm.position.set(0,2.65,FZ-0.12);g.add(nm);
  // counters
  const ctr=M(0xc9d0d9),ctrTop=M(0xe6ebf0);
  // LEFT: grill + fryer
  add(g,mesh(box(0.7,0.9,2.0),ctr,-W2+0.35,0.45,-0.1));surf(add(g,mesh(box(0.72,0.04,2.02),ctrTop,-W2+0.35,0.92,-0.1)));
  const grill=add(g,new T.Group());grill.position.set(-W2+0.35,0.94,-0.55);add(grill,outline(mesh(box(0.62,0.06,0.9),MAT.dark,0,0.03,0),0.01));for(let i=0;i<8;i++)add(grill,mesh(box(0.6,0.004,0.02),M(0x555560),0,0.062,-0.4+i*0.115));
  add(grill,mesh(box(0.62,0.25,0.05),MAT.steel,0,0.15,-0.46));station(grill,'grill','Grill');ST.grill=grill;
  const fryer=add(g,new T.Group());fryer.position.set(-W2+0.35,0.94,0.5);add(fryer,outline(mesh(box(0.6,0.12,0.7),MAT.steel,0,0.06,0),0.01));
  const oil=add(fryer,mesh(box(0.5,0.02,0.6),M(0xe0b040),0,0.12,0));station(fryer,'fryer','Fryer');ST.fryer=fryer;ST.oil=oil;
  // RIGHT: ingredient bins + condiments + board
  add(g,mesh(box(0.7,0.9,2.2),ctr,W2-0.35,0.45,0.0));surf(add(g,mesh(box(0.72,0.04,2.22),ctrTop,W2-0.35,0.92,0.0)));
  const bin=(id,label,col,z,fill)=>{const b=add(g,new T.Group());b.position.set(W2-0.25,0.94,z);add(b,outline(mesh(box(0.42,0.14,0.28),MAT.steel,0,0.07,0),0.008));
    const f=add(b,new T.Group());fill(f);f.position.y=0.1;const lb=add(b,labelSprite(label,0.12));lb.position.set(-0.15,0.32,0);station(b,id,label);ST[id]=b;return b;};
  bin('buns','Burger Buns',0,-0.85,f=>{for(let i=0;i<3;i++){const m=burgerModel([],false);m.scale.setScalar(0.8);m.position.set(-0.1+i*0.1,0,0);f.add(m);}});
  bin('hbuns','Hot Dog Buns',0,-0.5,f=>{for(let i=0;i<2;i++){const m=hotdogModel([],false);m.position.set(0,0,-0.05+i*0.1);f.add(m);}});
  bin('cheese','Cheese',0,-0.15,f=>{for(let i=0;i<4;i++)add(f,mesh(box(0.16,0.006,0.16),M(TOPS.cheese.c),0,i*0.008,0)).rotation.y=i*0.2;});
  bin('lettuce','Lettuce',0,0.2,f=>{for(let i=0;i<5;i++)add(f,mesh(sph(0.05,8,6),M(TOPS.lettuce.c),rand(-0.12,0.12),0,rand(-0.07,0.07))).scale.y=0.4;});
  bin('tomato','Tomato',0,0.55,f=>{for(let i=0;i<5;i++)add(f,mesh(cyl(0.04,0.04,0.012,10),M(TOPS.tomato.c),rand(-0.12,0.12),0,rand(-0.07,0.07)));});
  bin('pickles','Pickles',0,0.9,f=>{for(let i=0;i<6;i++)add(f,mesh(cyl(0.022,0.022,0.008,8),M(TOPS.pickles.c),rand(-0.12,0.12),0,rand(-0.07,0.07)));});
  // condiment shelf on right wall
  add(g,mesh(box(0.25,0.04,1.2),MAT.steel,W2-0.12,1.45,-0.35));
  const bottle=(id,label,col,z)=>{const b=add(g,new T.Group());b.position.set(W2-0.13,1.47,z);add(b,outline(mesh(cyl(0.045,0.05,0.2,12),M(col),0,0.1,0),0.006));add(b,mesh(cone(0.02,0.08,8),M(col),0,0.24,0));
    const lb=add(b,labelSprite(label,0.1));lb.position.set(-0.08,0.34,0);station(b,id,label);ST[id]=b;return b;};
  const cone=(r,h,s)=>G('k'+[r,h,s],()=>new T.ConeGeometry(r,h,s));
  bottle('ketchup','Ketchup',TOPS.ketchup.c,-0.75);bottle('mustard','Mustard',TOPS.mustard.c,-0.45);
  const onion=add(g,new T.Group());onion.position.set(W2-0.13,1.47,-0.1);add(onion,outline(mesh(cyl(0.07,0.07,0.1,12),M(0xffffff),0,0.05,0),0.006));for(let i=0;i<4;i++)add(onion,mesh(box(0.025,0.01,0.025),M(TOPS.onions.c),rand(-0.03,0.03),0.1,rand(-0.03,0.03)));
  add(onion,labelSprite('Onions',0.1)).position.set(-0.08,0.24,0);station(onion,'onions','Onions');ST.onions=onion;
  // assembly board at right-front, near window
  boardG=add(g,new T.Group());boardG.position.set(0.55,0.94,-0.85);add(boardG,outline(mesh(box(0.5,0.04,0.36),M(0xd9a45a),0,0.02,0),0.01));add(boardG,labelSprite('Prep Board',0.11)).position.set(0,0.34,-0.1);
  station(boardG,'board','Prep Board');boardG.userData.food=add(boardG,new T.Group());boardG.userData.food.position.y=0.04;
  // front counter under window
  add(g,mesh(box(W2*2-0.7,0.9,0.5),ctr,0,0.45,FZ+0.3));surf(add(g,mesh(box(W2*2-0.7,0.04,0.52),ctrTop,0,0.92,FZ+0.3)));
  // serving tray + bell at window
  trayG=add(g,new T.Group());trayG.position.set(-0.35,0.95,-0.95);add(trayG,outline(mesh(box(0.6,0.03,0.36),M(0xd93636),0,0.015,0),0.01));add(trayG,labelSprite('Serving Tray',0.11)).position.set(0,0.34,-0.05);
  station(trayG,'tray','Serving Tray');trayG.userData.food=add(trayG,new T.Group());trayG.userData.food.position.y=0.03;
  const bell=add(g,new T.Group());bell.position.set(0.12,0.95,-1.0);add(bell,mesh(cyl(0.06,0.07,0.015,14),MAT.dark,0,0.008,0));add(bell,outline(mesh(G('bell',()=>new T.SphereGeometry(0.055,14,8,0,Math.PI*2,0,Math.PI/2)),M(0xffd23f),0,0.015,0),0.006));
  add(bell,mesh(sph(0.012,6,6),MAT.dark,0,0.075,0));add(bell,labelSprite('🔔 Serve',0.11)).position.set(0,0.25,0);station(bell,'bell','Serve order');ST.bell=bell;
  // BACK: freezer, cups, soda machine, shake machine, trash
  const fz=add(g,new T.Group());fz.position.set(-0.55,0,BZ-0.38);add(fz,outline(mesh(box(1.1,1.0,0.7),M(0xf4f4f8),0,0.5,0),0.01));add(fz,mesh(box(1.0,0.04,0.6),M(0xbfe6ff),0,1.0,0));
  const fzItems=[['patties','Frozen Patties',0xd9707a,-0.35],['dogs','Hot Dogs',0xe8988a,-0.12],['ffries','Frozen Fries',0x3f8bff,0.12],['fnugs','Nuggets',0xffa020,0.35]];
  for(const [id,label,col,x] of fzItems){const b=add(fz,new T.Group());b.position.set(x,1.02,0);add(b,outline(mesh(box(0.2,0.12,0.4),M(0xdfe4ea),0,0.06,0),0.006));
    for(let i=0;i<3;i++){if(id==='patties')add(b,mesh(cyl(0.07,0.07,0.02,12),M(col),0,0.12+i*0.022,0));else if(id==='dogs')add(b,mesh(G('dog',()=>{const c=new T.CapsuleGeometry(0.022,0.2,6,10);c.rotateZ(Math.PI/2);return c;}),M(col),0,0.13,-0.1+i*0.08)).rotation.y=Math.PI/2;else add(b,mesh(box(0.14,0.04,0.1),M(col),0,0.13+i*0.045,0));}
    add(b,labelSprite(label,0.1)).position.set(0,0.3+(fzItems.findIndex(f=>f[0]===id)%2)*0.1,0);station(b,id,label);ST[id]=b;}
  const rg=add(fz,new T.Group());rg.position.set(0.55,1.02,0);ST.frings=rg;
  const cups=add(g,new T.Group());cups.position.set(0.25,0.94,BZ-0.3);add(g,mesh(box(1.3,0.9,0.6),ctr,0.6,0.45,BZ-0.3));surf(add(g,mesh(box(1.32,0.04,0.62),ctrTop,0.6,0.92,BZ-0.3)));
  for(let i=0;i<4;i++)add(cups,mesh(cyl(0.045,0.035,0.15,12),MAT.cup,0,0.075+i*0.03,0));add(cups,labelSprite('Cups',0.1)).position.set(0,0.4,0);station(cups,'cups','Cups');ST.cups=cups;
  const soda=add(g,new T.Group());soda.position.set(0.65,0.94,BZ-0.3);add(soda,outline(mesh(box(0.38,0.6,0.4),M(0x3f8bff),0,0.3,0.05),0.01));add(soda,mesh(box(0.3,0.25,0.02),MB(0x9fd8ff),0,0.42,-0.15));
  add(soda,mesh(box(0.06,0.05,0.06),MAT.dark,0,0.22,-0.17));add(soda,labelSprite('Soda',0.1)).position.set(0,0.75,0);station(soda,'soda','Soda Machine');ST.soda=soda;
  const sh=add(g,new T.Group());sh.position.set(1.05,0.94,BZ-0.3);add(sh,outline(mesh(box(0.3,0.55,0.38),M(0xff9fc8),0,0.27,0.04),0.01));add(sh,mesh(cyl(0.06,0.06,0.15,10),MAT.steel,0,0.5,-0.1));
  add(sh,labelSprite('Shakes',0.1)).position.set(0,0.72,0);station(sh,'shaker','Milkshake Machine');ST.shaker=sh;
  const tr=add(g,new T.Group());tr.position.set(0.02,0,0.82);add(tr,outline(mesh(cyl(0.2,0.17,0.62,14),M(0x3d9e4a),0,0.31,0),0.01));add(tr,mesh(cyl(0.205,0.205,0.05,14),M(0x2e7a38),0,0.63,0));add(tr,labelSprite('🗑️ Trash',0.12)).position.set(0,0.82,0);station(tr,'trash','Trash');ST.trash=tr;
  // cooking slot visual groups
  ST.grillFood=add(grill,new T.Group());ST.grillFood.position.y=0.065;ST.fryFood=add(fryer,new T.Group());ST.fryFood.position.y=0.13;ST.sodaCup=add(soda,new T.Group());ST.sodaCup.position.set(0,0.0,-0.12);ST.shakeCup=add(sh,new T.Group());ST.shakeCup.position.set(0,0,-0.12);
  return g;}
// outside: street, school
function buildOutside(){const g=new T.Group();scene.add(g);const gy=-0.75;
  add(g,mesh(box(120,0.2,120),M(0x7cc25a),0,gy-0.1,0));add(g,mesh(box(120,0.04,14),M(0xb9b6ae),0,gy+0.01,-7));add(g,mesh(box(120,0.04,9),M(0x4a4d55),0,gy+0.0,4.3));
  for(let i=-10;i<=10;i++)add(g,mesh(box(2.2,0.05,0.2),M(0xffffff),i*5,gy+0.03,4.3));
  // school building
  const sc=add(g,new T.Group());sc.position.set(0,gy,-22);add(sc,outline(mesh(box(36,9,8),M(0xb5543a),0,4.5,0),0.05));add(sc,mesh(box(36.4,0.6,8.4),M(0xe9e2d0),0,9.1,0));
  for(let r=0;r<2;r++)for(let i=-7;i<=7;i++){if(r===0&&Math.abs(i)<=1)continue;add(sc,mesh(box(1.4,1.6,0.1),M(0x9fd8ff),i*2.3,2.4+r*3.6,4.02));add(sc,mesh(box(1.6,0.15,0.15),M(0xe9e2d0),i*2.3,1.55+r*3.6,4.05));}
  add(sc,mesh(box(4,3.4,0.2),M(0x6b3a22),0,1.7,4.05));add(sc,mesh(box(5,0.4,1.5),M(0xe9e2d0),0,3.6,4.6));
  const sg=new T.Mesh(new T.PlaneGeometry(9,1.6),new T.MeshBasicMaterial({map:signTex('NELVIN HIGH','#1b3a7a','#ffd23f',768,140,92)}));sg.position.set(0,7.6,4.05);sc.add(sg);
  const fp=add(sc,mesh(cyl(0.08,0.08,10,8),M(0xdddddd),10,5,8));const flag=add(sc,mesh(box(2,1.2,0.04),M(0xffd23f),11,9.2,8));flag.userData.flag=true;g.userData.flag=flag;
  for(let i=0;i<8;i++){const x=-28+i*8;if(Math.abs(x)<12)continue;add(g,mesh(cyl(0.25,0.35,2.4,8),M(0x7a5232),x,gy+1.2,-12));add(g,outline(mesh(sph(1.6,10,8),M(0x3d9e4a),x,gy+3.3,-12),0.05));}
  // a couple of benches & lamp
  for(const x of [-6,6]){add(g,mesh(box(2,0.1,0.5),M(0x8a5a34),x,gy+0.5,-9));for(const s of [-0.8,0.8])add(g,mesh(box(0.1,0.5,0.5),M(0x333344),x+s,gy+0.25,-9));}
  return g;}

// ---------------- people ----------------
const OPT=AV.OPTIONS,ITM=AV.ITEMS;
function randomAv(){return {body:Math.random()<0.5?'female':'male',skin:pick(OPT.skin),hairStyle:pick(OPT.hairStyle)[0],hairColor:pick(OPT.hairColor),face:pick(OPT.face)[0],glasses:Math.random()<0.2?pick(OPT.glasses)[0]:'none',build:pick(OPT.build)[0],shoes:pick(OPT.shoes),
  shirt:pick(ITM.shirt).id,pants:pick(ITM.pants).id,hat:Math.random()<0.25?pick(ITM.hat).id:'none'};}
const GY=-0.75,LINE=[];for(let i=0;i<8;i++)LINE.push({x:0.2+i*0.95,z:-2.15-Math.min(i,2)*0.35});
const WAIT=[];for(let i=0;i<8;i++)WAIT.push({x:-1.6-(i%4)*0.9,z:-2.6-Math.floor(i/4)*1.1});
let custs=[],line=[],waiting=[],nextId=1;
function poseWalk(ph,sp){const s=Math.sin(ph),c=Math.cos(ph),k=Math.min(1,sp/2.5);if(k<0.1)return AV.poseIdle(performance.now()/1000+ph);
  return {hipL:s*0.8*k,hipR:-s*0.8*k,knL:-(0.15+Math.max(0,c)*1.1*k),knR:-(0.15+Math.max(0,-c)*1.1*k),shLx:-s*0.7*k+0.05,shRx:s*0.7*k+0.05,shLz:-0.15,shRz:0.15,elL:0.6,elR:0.6,bx:-0.06*k,by:0.95+Math.abs(c)*0.05*k,bry:s*0.08*k,bz:0,hx:0.05,sx:0,sy:0.7};}
function spawnCustomer(){const ch=AV.build(randomAv(),{lite:true});const g=new T.Group();g.add(ch.root);ch.root.scale.setScalar(0.62);scene.add(g);
  const c={id:nextId++,g,ch,x:rand(8,12)*(Math.random()<0.5?-1:1),z:-4.5,yaw:0,ph:rand(0,6),state:'toLine',order:null,patience:0,max:0,lineT:0,bubble:null,moving:false};
  g.position.set(c.x,GY,c.z);custs.push(c);line.push(c);}
function genOrder(){const n=1+((Math.random()*Math.min(3,1+S.lvl/3))|0);const foods=Object.keys(FOODS).filter(f=>FOODS[f].lvl<=S.lvl);const items=[];
  for(let i=0;i<n;i++){let f=pick(foods);if(i>0&&Math.random()<0.5)f=pick(foods.filter(x=>!FOODS[x].tops)||foods);const it={f};
    if(FOODS[f].tops){const av=FOODS[f].tops.filter(t=>TOPS[t].lvl<=S.lvl);it.tops=av.filter(()=>Math.random()<0.5);if(f==='burger'&&!it.tops.length&&Math.random()<0.7)it.tops=['ketchup'];}
    items.push(it);}return items;}
function bubble(c,txt,col){if(c.bubble){c.g.remove(c.bubble);c.bubble.material.map.dispose();c.bubble.material.dispose();c.bubble=null;}if(!txt)return;
  const t=cvs(256,128,(x,w,h)=>{x.fillStyle=col||'#fff';x.beginPath();x.ellipse(128,54,120,48,0,0,7);x.fill();x.beginPath();x.moveTo(110,96);x.lineTo(128,126);x.lineTo(140,94);x.fill();x.font='54px serif';x.textAlign='center';x.textBaseline='middle';x.fillText(txt,128,58);});
  const s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthWrite:false}));s.scale.set(0.6,0.3,1);s.position.y=2.35;c.g.add(s);c.bubble=s;}
function walkTo(c,x,z,dt,sp=1.8){const dx=x-c.x,dz=z-c.z,d=Math.hypot(dx,dz);if(d<0.05){c.moving=false;return true;}const st=Math.min(d,sp*dt);c.x+=dx/d*st;c.z+=dz/d*st;c.yaw=Math.atan2(-dx,-dz);c.moving=true;return false;}
function custStep(c,dt){
  if(c.state==='toLine'){const i=line.indexOf(c);const p=LINE[Math.min(i,LINE.length-1)];if(walkTo(c,p.x,p.z,dt)){c.yaw=c.yaw+((Math.PI)-c.yaw)*Math.min(1,dt*6);}
    c.lineT+=dt;if(i===0&&!c.moving&&!c.bubble)bubble(c,'👋');if(c.lineT>110&&i>0){bubble(c,'😴');leave(c,false);}}
  else if(c.state==='waiting'){const i=waiting.indexOf(c);const p=WAIT[Math.min(i,WAIT.length-1)];if(walkTo(c,p.x,p.z,dt))c.yaw=Math.PI;
    c.patience-=dt;if(c.patience<=0){bubble(c,'😡');toast('A customer got tired of waiting and left!');sfx('angry');leave(c,false);}}
  else if(c.state==='happy'){c.t-=dt;if(c.t<=0)leave(c,true);}
  else if(c.state==='leave'){if(walkTo(c,c.tx,-4.6,dt,2.2)){scene.remove(c.g);custs.splice(custs.indexOf(c),1);}}
  c.g.position.set(c.x,GY,c.z);c.g.rotation.y=c.yaw;c.ph+=dt*(c.moving?8:0);AV.applyPose(c.ch,poseWalk(c.ph,c.moving?2:0),1-Math.exp(-dt*12));c.ch.root.scale.setScalar(0.62);}
function leave(c,happy){const li=line.indexOf(c);if(li>=0)line.splice(li,1);const wi=waiting.indexOf(c);if(wi>=0)waiting.splice(wi,1);c.state='leave';c.tx=rand(9,14)*(Math.random()<0.5?-1:1);if(!happy)renderTickets();}

// ---------------- player state ----------------
let held=null,heldObj=null,started=false,dayT=0,dayOn=false,spawnT=2,stats={cash:0,served:0,lost:0};
const grill=[],fry=[];// {k:'patty'|'dog', t, m} ; {f:'fries'|'nuggets'|'rings', t, m}
let sodaFill=null,shakeFill=null;
const grillMax=()=>2+S.upg.grill,fryMax=()=>1+S.upg.fryer,trayMax=()=>3+S.upg.tray;
function setHeld(h){held=h;if(heldObj){camera.remove(heldObj);heldObj=null;}if(h){heldObj=heldModel(h);heldObj.position.set(0.22,-0.24,-0.45);heldObj.rotation.set(0.35,-0.4,0);heldObj.scale.setScalar(1.2);camera.add(heldObj);}
  $('holdTxt').textContent=h?'Holding: '+heldName(h):'Hands empty';}
function heldName(h){switch(h.k){case 'bun':return '🍞 Burger bun';case 'hbun':return '🌭 Hot dog bun';case 'patty':return (h.s==='raw'?'Raw':h.s==='burnt'?'Burnt':'Cooked')+' patty';case 'dog':return (h.s==='raw'?'Raw':h.s==='burnt'?'Burnt':'Cooked')+' hot dog';
  case 'frozen':return '❄️ Frozen '+(h.f==='fries'?'fries':h.f==='nuggets'?'nuggets':'onion rings');case 'food':return labelOf(h);case 'cup':return h.full?FOODS[h.f].e+' '+FOODS[h.f].n:'🥤 Empty cup';}return '';}
// board build: {f:'burger'|'hotdog', meat:bool, tops:[]}
function refreshBoard(){const g=boardG.userData.food;g.clear();if(!board)return;const m=board.f==='burger'?burgerModel(board.tops,board.meat):hotdogModel(board.tops,board.meat);g.add(m);}
function refreshTray(){const g=trayG.userData.food;g.clear();tray.forEach((it,i)=>{const m=foodModel(it);m.position.set(-0.2+i*0.2,0,(i%2)*0.06-0.03);g.add(m);});}
function refreshGrill(){const g=ST.grillFood;g.clear();grill.forEach((c,i)=>{const s=cookState(c.t);const m=c.k==='patty'?heldModel({k:'patty',s}):heldModel({k:'dog',s});m.position.set(0,0,-0.3+i*0.22);if(c.k==='dog')m.rotation.y=Math.PI/2;g.add(m);c.m=m;});}
function refreshFry(){const g=ST.fryFood;g.clear();fry.forEach((c,i)=>{const s=cookState(c.t);const st=s==='raw'?'fryRaw':'fryDone';const m=c.f==='fries'?friesModel(st):c.f==='nuggets'?nuggetModel(s==='raw'?'raw':'fryDone'):ringsModel(s==='raw'?'raw':'fryDone');
  m.position.set(0,0,-0.15+i*0.3);g.add(m);c.m=m;});}
function cookState(t){return t<COOK?'raw':t<COOK+25?'cooked':'burnt';}
function cupVisual(){ST.sodaCup.clear();ST.shakeCup.clear();if(sodaFill)ST.sodaCup.add(sodaModel(sodaFill.t>=3));if(shakeFill)ST.shakeCup.add(shakeModel(shakeFill.t>=10));}
const unlocked=id=>{const need={cheese:2,lettuce:4,tomato:4,pickles:8,onions:8,soda:3,cups:3,shaker:7,fnugs:5,frings:6};return (need[id]||1)<=S.lvl;};

// ---------------- interactions ----------------
function interact(id){if(!dayOn&&id!=='trash'){return;}
  if(!unlocked(id)){toast('🔒 Unlocks at level '+({cheese:2,lettuce:4,tomato:4,pickles:8,onions:8,soda:3,cups:3,shaker:7,fnugs:5,frings:6}[id]));sfx('no');return;}
  const H=held;
  switch(id){
  case 'surface':if(!H)return;placeAt(lastHit.pt);return;
  case 'placed':{const p=lastHit&&lastHit.p;if(!p)return;if(H)return busy();scene.remove(p.m);placed.splice(placed.indexOf(p),1);setHeld(p.h);sfx('pick');return;}
  case 'window':{const c=line[0];if(!c||c.moving)return;if(waiting.length>=WAIT.length){toast('Too many orders waiting! Serve some first.');return;}
    c.order=genOrder();c.max=S.patience2?120:60;c.patience=c.max;line.shift();waiting.push(c);c.state='waiting';bubble(c,c.order.map(i=>FOODS[i.f].e).join(''));sfx('ding');renderTickets();return;}
  case 'buns':if(H)return busy();setHeld({k:'bun'});sfx('pick');return;
  case 'hbuns':if(H)return busy();setHeld({k:'hbun'});sfx('pick');return;
  case 'patties':if(H)return busy();setHeld({k:'patty',s:'raw'});sfx('pick');return;
  case 'dogs':if(H)return busy();setHeld({k:'dog',s:'raw'});sfx('pick');return;
  case 'ffries':if(H)return busy();setHeld({k:'frozen',f:'fries'});sfx('pick');return;
  case 'fnugs':if(H)return busy();setHeld({k:'frozen',f:'nuggets'});sfx('pick');return;
  case 'frings':if(H)return busy();setHeld({k:'frozen',f:'rings'});sfx('pick');return;
  case 'cups':if(H)return busy();setHeld({k:'cup',f:null,full:false});sfx('pick');return;
  case 'grill':{if(H&&(H.k==='patty'||H.k==='dog')&&H.s!=='burnt'){if(grill.length>=grillMax()){toast('The grill is full!');sfx('no');return;}grill.push({k:H.k,t:H.s==='raw'?0:COOK});setHeld(null);refreshGrill();sfx('sizzle');if(H.s!=='raw')toast('Keeping it warm. Don\'t let it burn! 🔥');return;}
    if(!H){const i=grill.findIndex(c=>c.t>=COOK);if(i<0){if(grill.length)toast('Still cooking… ⏳ '+Math.ceil(COOK-Math.max(...grill.map(c=>c.t)))+'s');return;}const c=grill.splice(i,1)[0];setHeld({k:c.k,s:cookState(c.t)});refreshGrill();sfx('pick');return;}
    toast('Put raw patties or hot dogs on the grill.');sfx('no');return;}
  case 'fryer':{if(H&&(H.k==='frozen'||(H.k==='food'&&['fries','nuggets','rings'].includes(H.f)&&!H.burnt))){if(fry.length>=fryMax()){toast('The fryer is full!');sfx('no');return;}fry.push({f:H.f,t:H.k==='frozen'?0:COOK});setHeld(null);refreshFry();sfx('sizzle');if(H.k==='food')toast('Keeping it warm. Don\'t let it burn! 🔥');return;}
    if(!H){const i=fry.findIndex(c=>c.t>=COOK);if(i<0){if(fry.length)toast('Still frying… ⏳ '+Math.ceil(COOK-Math.max(...fry.map(c=>c.t)))+'s');return;}const c=fry.splice(i,1)[0];
      if(cookState(c.t)==='burnt'){toast('Those got burnt! 🔥 Throw them away.');setHeld({k:'food',f:c.f,burnt:true});}else setHeld({k:'food',f:c.f});refreshFry();sfx('pick');return;}
    toast('Put frozen food in the fryer.');sfx('no');return;}
  case 'soda':{if(H&&H.k==='cup'&&!H.full){if(sodaFill){toast('The soda machine is busy.');return;}sodaFill={t:0};setHeld(null);cupVisual();sfx('pour');return;}
    if(!H&&sodaFill){if(sodaFill.t<3){toast('Still pouring…');return;}sodaFill=null;cupVisual();setHeld({k:'food',f:'soda'});sfx('pick');return;}toast('Grab a cup first.');return;}
  case 'shaker':{if(H&&H.k==='cup'&&!H.full){if(shakeFill){toast('The shake machine is busy.');return;}shakeFill={t:0};setHeld(null);cupVisual();sfx('pour');return;}
    if(!H&&shakeFill){if(shakeFill.t<10){toast('Still blending… ⏳ '+Math.ceil(10-shakeFill.t)+'s');return;}shakeFill=null;cupVisual();setHeld({k:'food',f:'shake'});sfx('pick');return;}toast('Grab a cup first.');return;}
  case 'ketchup':case 'mustard':case 'cheese':case 'lettuce':case 'tomato':case 'pickles':case 'onions':{
    if(!board){toast('Put a bun on the prep board first.');sfx('no');return;}if(!FOODS[board.f].tops.includes(id)){toast(TOPS[id].n+' doesn\'t go on a '+FOODS[board.f].n.toLowerCase()+'.');sfx('no');return;}
    if(board.tops.includes(id)){toast('Already has '+TOPS[id].n.toLowerCase()+'.');return;}board.tops.push(id);refreshBoard();sfx('squirt');return;}
  case 'board':{if(!board){if(H&&(H.k==='bun'||H.k==='hbun')){board={f:H.k==='bun'?'burger':'hotdog',meat:false,tops:[]};setHeld(null);refreshBoard();sfx('pick');return;}
      if(H&&(H.k==='patty'||H.k==='dog'))toast('Put a bun down first, then the '+(H.k==='patty'?'patty':'hot dog')+'.');else if(!H)toast('Grab a bun to start a burger or hot dog.');else toast('That doesn\'t go on the prep board.');sfx('no');return;}
    if(H&&((H.k==='patty'&&board.f==='burger')||(H.k==='dog'&&board.f==='hotdog'))){if(H.s==='raw'){toast('Cook it on the grill first! 🔥');sfx('no');return;}if(H.s==='burnt'){toast('That\'s burnt! 🔥 Throw it away.');sfx('no');return;}
      if(board.meat){toast('It already has one.');return;}board.meat=true;setHeld(null);refreshBoard();sfx('pick');return;}
    if(!H){if(!board.meat){toast('Add a cooked '+(board.f==='burger'?'patty':'hot dog')+' first.');sfx('no');return;}setHeld({k:'food',f:board.f,tops:board.tops.slice()});board=null;refreshBoard();sfx('wrap');return;}
    toast('Your hands are full.');sfx('no');return;}
  case 'tray':{if(H&&H.k==='food'){if(H.burnt){toast('Nobody wants burnt food! Throw it away.');sfx('no');return;}if(tray.length>=trayMax()){toast('The tray is full! Ring the 🔔 to serve.');sfx('no');return;}
      tray.push({f:H.f,tops:H.tops||undefined});setHeld(null);refreshTray();sfx('pick');return;}
    if(!H&&tray.length){const it=tray.pop();setHeld({k:'food',f:it.f,tops:it.tops});refreshTray();return;}toast('Put finished food on the tray, then ring the 🔔.');return;}
  case 'bell':serve();return;
  case 'trash':if(!H)return;setHeld(null);sfx('trash');return;}}
function busy(){toast('Your hands are full! Put it somewhere or throw it in the 🗑️.');sfx('no');}
function serve(){if(!tray.length){toast('The tray is empty.');sfx('no');return;}const tk=tray.map(keyOf).sort().join('|');
  const c=waiting.find(w=>w.order.map(keyOf).sort().join('|')===tk);
  if(!c){toast('That tray doesn\'t match any order. Check the tickets!');sfx('no');return;}
  const base=c.order.reduce((a,i)=>a+FOODS[i.f].price+(i.tops?i.tops.length*0.25:0),0);const tip=base*(0.05+0.25*(c.patience/c.max))*(1+S.upg.tips*0.35);const total=(base+tip)*(S.cash2?2:1);
  S.cash+=total;stats.cash+=total;stats.served++;S.served++;tray=[];refreshTray();const wi=waiting.indexOf(c);waiting.splice(wi,1);c.state='happy';c.t=1.2;bubble(c,c.patience>c.max*0.5?'😄':'🙂');
  floatCash('+'+money(total)+(tip>0.5?'  (tip '+money(tip)+')':''));sfx('cash');gainXp(c.order.length*4+Math.round(c.patience/c.max*6));renderTickets();saveNow();}
function gainXp(x){S.xp+=x;while(S.xp>=levelXp(S.lvl)){S.xp-=levelXp(S.lvl);S.lvl++;big('LEVEL '+S.lvl+'!',LEVEL_UNLOCKS[S.lvl]?'New: '+LEVEL_UNLOCKS[S.lvl]:'Keep it up, chef!');sfx('level');refreshLocks();}}
function refreshLocks(){for(const id of ['cheese','lettuce','tomato','pickles','onions','cups','soda','shaker','fnugs','frings']){const g=ST[id];if(!g)continue;const on=unlocked(id);g.traverse(o=>{if(o.isMesh&&o.material&&!o.userData.lockM){}});g.visible=id==='frings'?on:true;
    g.userData.locked=!on;g.traverse(o=>{if(o.isSprite)o.material.opacity=on?1:0.35;});}
  if(unlocked('frings')&&ST.frings.children.length===0){const b=ST.frings;add(b,outline(mesh(box(0.2,0.12,0.4),M(0xdfe4ea),0,0.06,0),0.006));for(let i=0;i<3;i++)add(b,mesh(box(0.14,0.04,0.1),M(0x8a5ad9),0,0.13+i*0.045,0));add(b,labelSprite('Onion Rings',0.1)).position.set(0,0.42,0);station(b,'frings','Onion Rings');}}

// ---------------- tickets ----------------
function renderTickets(){const el=$('tickets');el.innerHTML='';
  waiting.forEach(c=>{const d=document.createElement('div');d.className='tk';d.innerHTML='<div class="th"><b></b><span></span></div><div class="ti"></div><div class="pb"><i></i></div>';
    d.querySelector('b').textContent='#'+c.id;d.querySelector('.ti').innerHTML=c.order.map(i=>'<div>'+labelOf(i).replace(/</g,'')+'</div>').join('');c.tkEl=d;el.append(d);});
  if(!waiting.length){const d=document.createElement('div');d.className='tk empty';d.textContent=line.length?'👀 Look at the window and click a customer to take their order':'No orders yet';el.append(d);}}
function updateTickets(){for(const c of waiting){if(!c.tkEl)continue;const k=c.patience/c.max;const i=c.tkEl.querySelector('.pb i');i.style.width=(k*100)+'%';i.style.background=k>0.5?'#7dffa8':k>0.25?'#ffd23f':'#ff5a5a';c.tkEl.querySelector('.th span').textContent=Math.ceil(c.patience)+'s';}}

// ---------------- day flow ----------------
function startDay(){dayOn=true;dayT=0;spawnT=1.5;stats={cash:0,served:0,lost:0};$('dayEnd').classList.remove('show');$('startDay').classList.remove('show');sfx('bell');big('DAY '+S.day,'School\'s out soon. Get cooking!');renderTickets();}
function endDay(){dayOn=false;for(const c of custs.slice())if(c.state!=='leave'){c.state='leave';c.tx=rand(9,14)*(Math.random()<0.5?-1:1);}line.length=0;waiting.length=0;renderTickets();
  grill.length=0;fry.length=0;refreshGrill();refreshFry();sodaFill=null;shakeFill=null;cupVisual();board=null;refreshBoard();tray=[];refreshTray();setHeld(null);for(const p of placed)scene.remove(p.m);placed.length=0;
  $('deTitle').textContent='Day '+S.day+' done! 🔔';$('deCash').textContent=money(stats.cash);$('deServed').textContent=stats.served;S.day++;S.best=Math.max(S.best||0,stats.cash);saveNow();renderUpg();$('dayEnd').classList.add('show');sfx('bell');}
function renderUpg(){const g=$('upgGrid');g.innerHTML='';$('deMoney').textContent=money(S.cash);
  for(const [k,u] of Object.entries(UPG)){const l=S.upg[k];const b=document.createElement('button');b.className='up';const max=l>=u.max;
    b.innerHTML='<div class="ue"></div><div class="un"></div><div class="ud"></div><div class="uc"></div>';b.querySelector('.ue').textContent=u.e;b.querySelector('.un').textContent=u.n+' '+'★'.repeat(l)+'☆'.repeat(u.max-l);
    b.querySelector('.ud').textContent=u.d;b.querySelector('.uc').textContent=max?'MAXED':money(u.cost(l));if(max||S.cash<u.cost(l))b.classList.add('off');
    b.onclick=()=>{if(max)return;if(S.cash<u.cost(l)){toast('Not enough cash.');sfx('no');return;}S.cash-=u.cost(l);S.upg[k]++;sfx('cash');saveNow();renderUpg();};g.append(b);}
  nbItems(g);}
function nbItems(g){const item=(e,n,d,owned,cost,fn)=>{const b=document.createElement('button');b.className='up nbup'+(owned?' off':'');
    b.innerHTML='<div class="ue"></div><div class="un"></div><div class="ud"></div><div class="uc"></div>';b.querySelector('.ue').textContent=e;b.querySelector('.un').textContent=n;b.querySelector('.ud').textContent=d;
    b.querySelector('.uc').innerHTML=owned?'✔ OWNED':'<span class="nb">N</span> '+cost+' N Bucks';b.onclick=()=>{if(owned)return;fn(b);};g.append(b);};
  const buy=async(cost,what,apply)=>{if(!confirm('Spend '+cost+' N Bucks on '+what+'?'))return;const ok=await spendNB(cost);if(!ok){toast('You need '+cost+' N Bucks. Play any Nelvin game to earn 1 per minute.');sfx('no');return;}
    apply();saveNow();sfx('level');renderUpg();renderNbShop();hud();};
  item('⏳','Patient Customers','Customers wait 2 minutes after ordering instead of 1.',S.patience2,10,()=>buy(10,'Patient Customers',()=>{S.patience2=true;toast('⏳ Customers now wait 2 minutes!');}));
  item('💵','x2 Money Pass','Every order pays double, forever (tips too!).',S.cash2,15,()=>buy(15,'the x2 Money Pass',()=>{S.cash2=true;toast('💵 x2 Money Pass unlocked! Every order pays double.');}));
  item('💰','+$100 Cash','Get $100 of truck cash right now. Buy as many as you want.',false,10,()=>buy(10,'$100 of cash',()=>{S.cash+=100;floatCash('+$100.00');toast('💰 +$100 cash!');}));}
function renderNbShop(){const g=$('nbGrid');if(!g)return;g.innerHTML='';nbItems(g);$('nbCash').textContent=money(S.cash);}
$('nbBtn').onclick=()=>{try{if(document.pointerLockElement)document.exitPointerLock();}catch(e){}renderNbShop();$('nbShop').classList.add('show');};$('nbClose').onclick=()=>$('nbShop').classList.remove('show');
$('deGo').onclick=()=>{startDay();if(!isTouch)lock();};$('sdGo').onclick=()=>{initAudio();startDay();if(!isTouch)lock();};

// ---------------- HUD ----------------
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('show'),2300);}
function big(t,s){$('bigT').textContent=t;$('bigS').textContent=s||'';const b=$('big');b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop');clearTimeout(big.h);big.h=setTimeout(()=>b.classList.remove('pop'),3200);}
function floatCash(t){const e=document.createElement('div');e.className='fc';e.textContent=t;document.body.append(e);setTimeout(()=>e.remove(),1600);}
function hud(){$('cash').textContent=money(S.cash)+(S.cash2?' ×2':'');$('lvl').textContent=S.lvl;$('xpBar').style.width=Math.round(S.xp/levelXp(S.lvl)*100)+'%';
  const tm=dayOn?dayT/DAY_LEN:0;const mins=11*60+Math.floor(tm*240);const hh=Math.floor(mins/60),mm=mins%60;$('clock').textContent='Day '+S.day+' · '+((hh-1)%12+1)+':'+String(mm).padStart(2,'0')+(hh<12?' AM':' PM');
  $('lineN').textContent=line.length;}

// ---------------- picking ----------------
const ray=new T.Raycaster();const ndc=new T.Vector2();let hover=null;
function pickAt(x,y){camera.updateMatrixWorld();ndc.set(x/innerWidth*2-1,-(y/innerHeight)*2+1);ray.setFromCamera(ndc,camera);ray.far=4.5;
  const objs=clickables.concat(placed.map(p=>p.m),line[0]?[line[0].g]:[]);const hit=ray.intersectObjects(objs,true).find(h=>h.object.visible&&!h.object.isSprite);if(!hit)return null;
  let o=hit.object;while(o&&!o.userData.st&&o!==scene){if(line[0]&&o===line[0].g){lastHit={id:'window'};return 'window';}if(o.userData.placed){lastHit={id:'placed',p:o.userData.placed};return 'placed';}o=o.parent;}
  lastHit=o?{id:o.userData.st,pt:hit.point.clone()}:null;return o?o.userData.st:null;}
let lastHit=null;const placed=[];
function placeAt(pt){const H=held;const m=heldModel(H);m.position.set(pt.x,pt.y+0.005,pt.z);m.rotation.y=Math.random()*6;scene.add(m);const p={h:H,m};m.userData.placed=p;placed.push(p);setHeld(null);sfx('pick');}
function stationLabel(id){if(id==='window')return '📝 Take order';if(id==='placed')return lastHit&&lastHit.p?(held?'Hands full':'Pick up '+heldName(lastHit.p.h)):'';if(id==='surface')return held?'Put '+heldName(held).toLowerCase()+' down here':'';const g=clickables.find(c=>c.userData.st===id);let l=g?g.userData.label:id;
  if(!unlocked(id))return '🔒 '+l;if(id==='grill'&&grill.length)l+=' · '+grill.map(c=>c.t<COOK?Math.ceil(COOK-c.t)+'s':cookState(c.t)==='burnt'?'🔥':'✔').join(' ');
  if(id==='fryer'&&fry.length)l+=' · '+fry.map(c=>c.t<COOK?Math.ceil(COOK-c.t)+'s':cookState(c.t)==='burnt'?'🔥':'✔').join(' ');return l;}

// ---------------- input: look around + click ----------------
let yaw=0,pitch=-0.12,ptr=null,locked=false;const isTouch=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;
const canvas=$('c');
function lock(){try{const r=canvas.requestPointerLock&&canvas.requestPointerLock();if(r&&r.catch)r.catch(()=>{});}catch(e){}}
function unlock(){try{if(document.pointerLockElement)document.exitPointerLock();}catch(e){}}
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===canvas;updateLockHint();});
function updateLockHint(){$('lockHint').classList.toggle('show',!isTouch&&!locked&&started&&!anyPanel());}
const anyPanel=()=>[...document.querySelectorAll('.panel')].some(p=>p.classList.contains('show'));
canvas.addEventListener('pointerdown',e=>{initAudio();
  if(e.pointerType==='mouse'&&!isTouch){if(!locked){lock();return;}if(e.button===0){const id=pickAt(innerWidth/2,innerHeight/2);if(id)interact(id);}return;}
  ptr={id:e.pointerId,x:e.clientX,y:e.clientY,moved:0};});
addEventListener('mousemove',e=>{if(!locked)return;yaw-=e.movementX*0.0024;pitch=clamp(pitch-e.movementY*0.0024,-1.15,0.9);});
addEventListener('pointermove',e=>{if(ptr&&e.pointerId===ptr.id){const dx=e.clientX-ptr.x,dy=e.clientY-ptr.y;ptr.moved+=Math.abs(dx)+Math.abs(dy);if(ptr.moved>6){yaw-=dx*0.006;pitch=clamp(pitch-dy*0.006,-1.15,0.9);}ptr.x=e.clientX;ptr.y=e.clientY;}});
addEventListener('pointerup',e=>{if(ptr&&e.pointerId===ptr.id){if(ptr.moved<=8){const id=pickAt(e.clientX,e.clientY);if(id)interact(id);}ptr=null;}});
new MutationObserver(()=>{if(anyPanel())unlock();updateLockHint();}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['class']});
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='a'||k==='arrowleft')keys.l=1;if(k==='d'||k==='arrowright')keys.r=1;if(k==='w'||k==='arrowup')keys.u=1;if(k==='s'||k==='arrowdown')keys.d=1;
  if(k===' '||k==='e'){const id=pickAt(innerWidth/2,innerHeight/2);if(id)interact(id);e.preventDefault();}});
const keys={};addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(k==='a'||k==='arrowleft')keys.l=0;if(k==='d'||k==='arrowright')keys.r=0;if(k==='w'||k==='arrowup')keys.u=0;if(k==='s'||k==='arrowdown')keys.d=0;});
document.addEventListener('contextmenu',e=>e.preventDefault());

// ---------------- main loop ----------------
let nbT=0,flagT=0,outside=null;
function step(dt){if(!started)return;
  yaw+=((keys.l?1:0)-(keys.r?1:0))*dt*1.8;pitch=clamp(pitch+((keys.u?1:0)-(keys.d?1:0))*dt*1.2,-1.15,0.9);
  camera.rotation.set(0,0,0);camera.rotateY(yaw);camera.rotateX(pitch);
  if(dayOn){dayT+=dt;spawnT-=dt;const rate=Math.max(5,(16-S.lvl*0.6-S.upg.sign*2.2))*rand(0.7,1.3);
    if(spawnT<=0&&dayT<DAY_LEN-20){spawnT=rate;if(line.length<6)spawnCustomer();}
    if(dayT>=DAY_LEN&&!waiting.length)endDay();else if(dayT>=DAY_LEN+60)endDay();
    for(const c of grill)c.t+=dt;for(const c of fry)c.t+=dt;
    if(grill.some(c=>c.t-dt<COOK&&c.t>=COOK)||grill.some(c=>c.t-dt<COOK+25&&c.t>=COOK+25)){refreshGrill();sfx('ding');}
    if(fry.some(c=>c.t-dt<COOK&&c.t>=COOK)||fry.some(c=>c.t-dt<COOK+25&&c.t>=COOK+25)){refreshFry();sfx('ding');}
    if(sodaFill){sodaFill.t+=dt;if(sodaFill.t-dt<3&&sodaFill.t>=3){cupVisual();sfx('ding');}}if(shakeFill){shakeFill.t+=dt;if(shakeFill.t-dt<10&&shakeFill.t>=10){cupVisual();sfx('ding');}}
    nbT+=dt;if(nbT>=60){nbT-=60;addNB(1);toast('+1 N Buck for playing!');}}
  for(const c of custs.slice())custStep(c,dt);
  ST.oil.material.color.setHex(fry.length&&((performance.now()/120)|0)%2?0xf2c24a:0xe0b040);
  updateTickets();hud();
  const id=isTouch?null:pickAt(innerWidth/2,innerHeight/2);$('hint').textContent=id?stationLabel(id):'';$('hint').style.display=id?'block':'none';
  if(outside&&outside.userData.flag){flagT+=dt;outside.userData.flag.rotation.y=Math.sin(flagT*2)*0.15;}}
function ready(){buildTruck();outside=buildOutside();refreshLocks();setHeld(null);renderTickets();started=true;$('loading').style.display='none';
  $('sdDay').textContent='Day '+S.day;$('startDay').classList.add('show');scene.add(camera);updateLockHint();}
$('helpBtn').onclick=()=>{unlock();$('help').classList.add('show');};$('helpOk').onclick=()=>$('help').classList.remove('show');
$('nBtn').onclick=()=>{unlock();$('leave').classList.add('show');};$('leaveNo').onclick=()=>$('leave').classList.remove('show');$('leaveYes').onclick=()=>{saveNow();location.href=HUB;};
addEventListener('beforeunload',()=>{if(started)saveNow();});

// ---------------- audio ----------------
let ac=null,master=null;
function initAudio(){if(ac){if(ac.state==='suspended')ac.resume();return;}try{ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=0.5;master.connect(ac.destination);}catch(e){ac=null;}}
function tone(f,d,type,v,f2,when){if(!ac)return;const t=when||ac.currentTime;const o=ac.createOscillator(),g=ac.createGain();o.type=type||'square';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(0.0008,t+d);o.connect(g);g.connect(master);o.start(t);o.stop(t+d+0.05);}
function noise(d,v,fq){if(!ac)return;const b=ac.createBuffer(1,ac.sampleRate*d|0,ac.sampleRate);const a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;const s=ac.createBufferSource();s.buffer=b;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=fq;const g=ac.createGain();g.gain.setValueAtTime(v,ac.currentTime);g.gain.exponentialRampToValueAtTime(0.001,ac.currentTime+d);s.connect(f);f.connect(g);g.connect(master);s.start();}
function sfx(n){if(!ac)return;const t=ac.currentTime;try{({pick(){tone(500,0.06,'triangle',0.07,700);},no(){tone(170,0.15,'sawtooth',0.07,120);},ding(){tone(1320,0.25,'sine',0.1);},sizzle(){noise(0.6,0.08,3000);},pour(){noise(0.8,0.05,900);},
  squirt(){noise(0.15,0.08,1500);},wrap(){noise(0.12,0.06,4000);},trash(){tone(200,0.12,'square',0.06,90);},angry(){tone(220,0.3,'sawtooth',0.07,150);},
  cash(){[880,1320,1760].forEach((f,i)=>tone(f,0.12,'triangle',0.1,null,t+i*0.06));},level(){[523,659,784,1047].forEach((f,i)=>tone(f,0.18,'square',0.07,null,t+i*0.1));},
  bell(){[0,0.25,0.5].forEach(d=>tone(1046,0.2,'square',0.06,null,t+d));}})[n]();}catch(e){}}

function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?85:70;camera.updateProjectionMatrix();}addEventListener('resize',resize);resize();
let last=performance.now();function frame(now){requestAnimationFrame(frame);let dt=(now-last)/1000;last=now;if(dt>0.05)dt=0.05;if(dt<0)dt=0;step(dt);renderer.render(scene,camera);}
window.__nft={pickAt,get placed(){return placed;},get lastHit(){return lastHit;},step,get S(){return S;},interact,get line(){return line;},get waiting(){return waiting;},get tray(){return tray;},get held(){return held;},startDay,render:()=>renderer.render(scene,camera),setLook:(y,p)=>{yaw=y;pitch=p;},get grill(){return grill;},get fry(){return fry;}};
initAccount().catch(()=>toast('Couldn\'t connect. Check your internet and refresh.'));
requestAnimationFrame(frame);
})();
