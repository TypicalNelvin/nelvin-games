// =====================================================================
//  NELVIN SHOP TYCOON — run your own Nelvin Mart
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
const cone=(r,h,s=10)=>G('k'+[r,h,s],()=>new T.ConeGeometry(r,h,s));
const angLerp=(a,b,k)=>{let d=((b-a+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;return a+d*k;};
const money=v=>'$'+(Math.round(v*100)/100).toLocaleString(undefined,{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2});
function cvs(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.anisotropy=4;return t;}

// ---------------- products (all made-up Nelvin brands) ----------------
const PRODUCTS=[
  {id:'loops',name:'Nelvin Loops',fx:'shelf',kind:'cereal',c1:'#ff5fa2',c2:'#ffd23f',icon:'⭕',cost:2,price:4.5,box:12,lvl:1},
  {id:'choco',name:'Choco Nelvs',fx:'shelf',kind:'cereal',c1:'#6b3f22',c2:'#ffcf8a',icon:'🍫',cost:2.2,price:4.75,box:12,lvl:1},
  {id:'chips',name:'Nelv Chips',fx:'shelf',kind:'bag',c1:'#ffd23f',c2:'#d93636',icon:'🥔',cost:1.5,price:3.25,box:12,lvl:1},
  {id:'apples',name:'Apples',fx:'bin',kind:'fruit',c1:'#e23b3b',c2:'#3d9e4a',icon:'🍎',cost:0.6,price:1.5,box:20,lvl:1},
  {id:'bananas',name:'Bananas',fx:'bin',kind:'banana',c1:'#ffd84a',c2:'#6b4a2b',icon:'🍌',cost:0.5,price:1.25,box:20,lvl:1},
  {id:'flakes',name:'Frosted Nelv Flakes',fx:'shelf',kind:'cereal',c1:'#3f8bff',c2:'#ff9f2e',icon:'❄️',cost:2.5,price:5.25,box:12,lvl:2},
  {id:'cola',name:'N-Cola',fx:'fridge',kind:'can',c1:'#d93636',c2:'#ffffff',icon:'🥤',cost:0.8,price:2,box:12,lvl:2},
  {id:'water',name:'Nelvin Water',fx:'fridge',kind:'bottle',c1:'#7cc4ff',c2:'#ffffff',icon:'💧',cost:0.5,price:1.5,box:12,lvl:2},
  {id:'carrots',name:'Carrots',fx:'bin',kind:'carrot',c1:'#ff8a1f',c2:'#3d9e4a',icon:'🥕',cost:0.4,price:1.1,box:20,lvl:2},
  {id:'honey',name:"Honey Nel-O's",fx:'shelf',kind:'cereal',c1:'#ffc21a',c2:'#8a4a12',icon:'🍯',cost:2.8,price:5.75,box:12,lvl:3},
  {id:'milk',name:'Nelvin Milk',fx:'fridge',kind:'jug',c1:'#ffffff',c2:'#3f8bff',icon:'🥛',cost:1.4,price:3.25,box:8,lvl:3},
  {id:'oranges',name:'Oranges',fx:'bin',kind:'fruit',c1:'#ff9a1f',c2:'#3d9e4a',icon:'🍊',cost:0.6,price:1.6,box:20,lvl:3},
  {id:'bread',name:'Nelvin Bread',fx:'shelf',kind:'loaf',c1:'#d9a45a',c2:'#ffffff',icon:'🍞',cost:1.6,price:3.5,box:10,lvl:4},
  {id:'cheesy',name:'Cheesy Nelvs',fx:'shelf',kind:'bag',c1:'#ff8a1f',c2:'#fff2a0',icon:'🧀',cost:1.6,price:3.5,box:12,lvl:4},
  {id:'orangeade',name:'Orange Nelvade',fx:'fridge',kind:'bottle',c1:'#ff9a1f',c2:'#ffffff',icon:'🍹',cost:1,price:2.5,box:12,lvl:4},
  {id:'pizza',name:'Nelvin Pizza',fx:'freezer',kind:'flat',c1:'#d93636',c2:'#ffd23f',icon:'🍕',cost:3,price:6.5,box:8,lvl:5},
  {id:'puffs',name:'Crunchy Nelvin Puffs',fx:'shelf',kind:'cereal',c1:'#2fd27a',c2:'#ffffff',icon:'☁️',cost:3,price:6.25,box:12,lvl:5},
  {id:'yogurt',name:'Nelvin Yogurt',fx:'fridge',kind:'cup',c1:'#ff8fc0',c2:'#ffffff',icon:'🍓',cost:0.9,price:2.25,box:12,lvl:6},
  {id:'melons',name:'Watermelons',fx:'bin',kind:'melon',c1:'#3d9e4a',c2:'#bfe08a',icon:'🍉',cost:2,price:4.5,box:6,lvl:6},
  {id:'icecream',name:'Nelvin Ice Cream',fx:'freezer',kind:'tub',c1:'#b05cff',c2:'#ffffff',icon:'🍨',cost:2.5,price:5.5,box:8,lvl:7},
  {id:'cookies',name:'Nelvin Cookies',fx:'shelf',kind:'cereal',c1:'#8a5a2b',c2:'#ffe0a0',icon:'🍪',cost:2,price:4.25,box:12,lvl:8},
];
const PROD=Object.fromEntries(PRODUCTS.map(p=>[p.id,p]));
const FIXTURES={shelf:{name:'Shelf',icon:'🗄️',cost:200,lvl:1,cap:24},bin:{name:'Produce Bin',icon:'🧺',cost:150,lvl:1,cap:20},fridge:{name:'Drink Fridge',icon:'🧊',cost:450,lvl:2,cap:24},freezer:{name:'Freezer',icon:'❄️',cost:550,lvl:5,cap:16}};
const SIZES=[{w:14,d:13,cost:0,lvl:1},{w:20,d:16,cost:1500,lvl:3},{w:26,d:19,cost:5000,lvl:5},{w:32,d:22,cost:12000,lvl:7},{w:40,d:26,cost:30000,lvl:9}];
const STAFF={cashier:{name:'Cashier',icon:'🧑‍💼',wage:120,lvl:2,desc:'Scans items at the register so you don\'t have to.'},stocker:{name:'Stocker',icon:'🧑‍🔧',wage:180,lvl:4,desc:'Carries delivery boxes and fills up empty shelves.'}};
const levelXp=l=>Math.round(120*Math.pow(l,1.6));
const DAY_LEN=240;

// ---------------- profile & save ----------------
let prof={name:'Player',nb:0,av:AV.DEFAULT_AV};let fb=null,userRef=null,loaded=false;
const NEW_SAVE=()=>({money:600,xp:0,lvl:1,size:0,rep:60,day:1,dayT:0,served:0,earned:0,fixtures:[{t:'shelf',p:null,n:0},{t:'shelf',p:null,n:0},{t:'bin',p:null,n:0}],boxes:[],staff:{cashier:false,stocker:false},v:1});
let S=NEW_SAVE();
function loadSave(d){S=Object.assign(NEW_SAVE(),d||{});S.fixtures=(S.fixtures||[]).filter(f=>FIXTURES[f.t]).map(f=>({t:f.t,p:PROD[f.p]?f.p:null,n:clamp(f.n|0,0,FIXTURES[f.t].cap)}));
  S.boxes=(S.boxes||[]).filter(b=>PROD[b.p]).slice(0,40).map(b=>({p:b.p,n:clamp(b.n|0,1,PROD[b.p].box)}));S.size=clamp(S.size|0,0,SIZES.length-1);S.staff=Object.assign({cashier:false,stocker:false},S.staff||{});}
let saveT=0,dirty=false;function markDirty(){dirty=true;}
function saveNow(){dirty=false;saveT=12;const data=JSON.parse(JSON.stringify(S));
  if(held&&held.kind==='box')data.boxes.push({p:held.p,n:held.n});
  if(DEMO||!userRef){try{localStorage.setItem('nst_save',JSON.stringify(data));}catch(e){}return;}
  fb.F.setDoc(userRef,{shop:data},{merge:true}).catch(()=>{});}
async function initAccount(){
  if(DEMO){prof={name:'Nelvin',nb:40,av:AV.DEFAULT_AV};try{loadSave(JSON.parse(localStorage.getItem('nst_save')||'null'));}catch(e){}loaded=true;startGame();return;}
  const base='https://www.gstatic.com/firebasejs/10.12.2/';
  const [A,Au,F]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
  const app=A.initializeApp({apiKey:"AIzaSyD-8JjmOMX7tpdKqsgCJc8B_Gdi0TzYqpA",authDomain:"nelvin-f41a5.firebaseapp.com",projectId:"nelvin-f41a5",
    storageBucket:"nelvin-f41a5.firebasestorage.app",messagingSenderId:"691809038225",appId:"1:691809038225:web:910d821dfafbedeaa3f430"});
  const auth=Au.getAuth(app),fs=F.getFirestore(app);fb={Au,F,auth,fs};
  Au.onAuthStateChanged(auth,u=>{if(!u){location.replace(HUB+'?next=shop');return;}
    userRef=F.doc(fs,'users',u.uid);
    if(!window.__hb){window.__hb=1;const go=()=>{if(!document.hidden)F.setDoc(F.doc(fs,'presence',u.uid),{game:'shop',t:Date.now()}).catch(()=>{});};go();setInterval(go,45000);}
    F.onSnapshot(userRef,s=>{if(!s.exists())return;const d=s.data();prof=Object.assign({name:u.displayName||'Player'},d);$('nbN').textContent=Math.max(0,prof.nb|0);
      if(!loaded){loaded=true;loadSave(d.shop);startGame();}},()=>toast('Couldn\'t load your store.'));});}
function addNB(n){if(DEMO){prof.nb+=n;$('nbN').textContent=prof.nb;return;}if(userRef)fb.F.setDoc(userRef,{nb:fb.F.increment(n)},{merge:true}).catch(()=>{});}

// ---------------- renderer ----------------
let renderer;try{renderer=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});}catch(e){$('err').style.display='grid';return;}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
const scene=new T.Scene();scene.background=new T.Color(0x9fd3ff);const camera=new T.PerspectiveCamera(50,1,0.1,300);
scene.add(new T.HemisphereLight(0xffffff,0x8a8070,0.72));const sun=new T.DirectionalLight(0xfff4e0,0.5);sun.position.set(-10,30,14);scene.add(sun);
const world=new T.Group();scene.add(world);let storeG=null;

// ---------------- item visuals ----------------
const itemGeo={},itemMat={};
function labelTex(p){return cvs(128,160,(x,w,h)=>{x.fillStyle=p.c1;x.fillRect(0,0,w,h);x.fillStyle=p.c2;x.fillRect(0,h*0.68,w,h*0.32);
  x.font='64px serif';x.textAlign='center';x.textBaseline='middle';x.fillText(p.icon,w/2,h*0.38);
  x.font='bold 17px Fredoka, Arial';x.fillStyle=p.c1==='#ffffff'?'#1b1530':'#ffffff';x.strokeStyle='rgba(0,0,0,.55)';x.lineWidth=4;
  const words=p.name.split(' ');let line='',lines=[];for(const wd of words){if((line+' '+wd).trim().length>11&&line){lines.push(line);line=wd;}else line=(line+' '+wd).trim();}lines.push(line);
  lines.slice(0,2).forEach((l,i)=>{const y=h*0.8+i*18-(lines.length>1?9:0);x.strokeText(l,w/2,y);x.fillText(l,w/2,y);});});}
function itemMesh(pid){const p=PROD[pid];const k=p.kind;let m;
  if(!itemMat[pid]){itemMat[pid]={main:M(new T.Color(p.c1).getHex()),alt:M(new T.Color(p.c2).getHex()),label:new T.MeshToonMaterial({map:labelTex(p),gradientMap:AV.GRAD})};}
  const mt=itemMat[pid];
  if(k==='cereal'){m=new T.Mesh(box(0.3,0.4,0.11),[mt.main,mt.main,mt.main,mt.main,mt.label,mt.label]);m.position.y=0.2;}
  else if(k==='bag'){m=new T.Mesh(box(0.28,0.36,0.14),[mt.main,mt.main,mt.alt,mt.alt,mt.label,mt.label]);m.position.y=0.18;m.scale.z=0.8;}
  else if(k==='loaf'){m=new T.Mesh(box(0.34,0.2,0.18),mt.main);m.position.y=0.1;}
  else if(k==='can'){m=new T.Group();add(m,mesh(cyl(0.07,0.07,0.22,12),mt.main,0,0.11,0));add(m,mesh(cyl(0.071,0.071,0.06,12),mt.alt,0,0.12,0));}
  else if(k==='bottle'){m=new T.Group();add(m,mesh(cyl(0.07,0.07,0.26,12),mt.main,0,0.13,0));add(m,mesh(cyl(0.03,0.06,0.08,10),mt.main,0,0.3,0));add(m,mesh(cyl(0.032,0.032,0.04,8),mt.alt,0,0.36,0));add(m,mesh(cyl(0.072,0.072,0.08,12),mt.alt,0,0.12,0));}
  else if(k==='jug'){m=new T.Group();add(m,mesh(box(0.17,0.28,0.17),mt.main,0,0.14,0));add(m,mesh(cyl(0.035,0.035,0.06,8),mt.alt,0,0.31,0));add(m,mesh(box(0.175,0.1,0.175),mt.alt,0,0.14,0));}
  else if(k==='cup'){m=new T.Group();add(m,mesh(cyl(0.08,0.065,0.12,12),mt.main,0,0.06,0));add(m,mesh(cyl(0.085,0.085,0.015,12),mt.alt,0,0.125,0));}
  else if(k==='fruit'){m=new T.Group();add(m,mesh(sph(0.09,12,10),mt.main,0,0.09,0));add(m,mesh(cyl(0.01,0.01,0.05,5),mt.alt,0,0.19,0));}
  else if(k==='banana'){m=new T.Group();for(let i=0;i<3;i++){const b=add(m,mesh(G('banana',()=>new T.TorusGeometry(0.13,0.035,6,10,Math.PI*0.7)),mt.main,0,0.08,(i-1)*0.06));b.rotation.z=Math.PI*0.15;}}
  else if(k==='carrot'){m=new T.Group();const c=add(m,mesh(cone(0.04,0.26,8),mt.main,0,0.05,0));c.rotation.z=Math.PI/2;add(m,mesh(cone(0.03,0.1,5),mt.alt,-0.17,0.05,0)).rotation.z=Math.PI/2;}
  else if(k==='melon'){m=mesh(sph(0.17,14,10),mt.main,0,0.15,0);m.scale.set(1.2,0.9,0.9);}
  else if(k==='flat'){m=new T.Mesh(box(0.32,0.05,0.32),[mt.main,mt.main,mt.label,mt.main,mt.main,mt.main]);m.position.y=0.025;}
  else if(k==='tub'){m=new T.Group();add(m,mesh(cyl(0.1,0.09,0.14,12),mt.main,0,0.07,0));add(m,mesh(cyl(0.105,0.105,0.03,12),mt.alt,0,0.15,0));}
  const g=new T.Group();g.add(m);return g;}
function boxMesh(pid){const p=PROD[pid];const g=new T.Group();const cb=M(0xc8955a);add(g,outline(mesh(box(0.7,0.5,0.55),cb,0,0.25,0),0.02));add(g,mesh(box(0.72,0.06,0.2),M(0xd9b07a),0,0.5,0));
  const lab=new T.Mesh(G('blab',()=>new T.PlaneGeometry(0.34,0.42)),new T.MeshBasicMaterial({map:(itemMat[pid]||(itemMesh(pid),itemMat[pid])).label.map}));lab.position.set(0,0.25,0.281);lab.scale.set(1,0.8,1);g.add(lab);
  const l2=lab.clone();l2.position.z=-0.281;l2.rotation.y=Math.PI;g.add(l2);return g;}

// ---------------- store layout ----------------
let L=null;// computed layout
const CELL=0.5;
function computeLayout(){const sz=SIZES[S.size],w=sz.w,d=sz.d;const x0=-w/2,x1=w/2,z0=-d/2,z1=d/2;
  const slots=[];const cols=[];for(let x=x0+2.2;x+1.6<=x1-1.2;x+=3.6)cols.push(x);
  const rows=[];for(let z=z0+0.9;z<=z1-6.8;z+=4.4)rows.push(z);
  for(const z of rows)for(const x of cols)slots.push({x,z,ax:x,az:z+1.35});
  const counter={x:x1-3.6,z:z1-3.6};const reg={x:counter.x,z:counter.z-1.15};
  const door={x:0,z:z1};const delivery=[];for(let j=0;j<3;j++)for(let i=0;i<4;i++)delivery.push({x:x0+1.3+i*0.95,z:z1-1.4-j*0.85});
  const queue=[];for(let i=0;i<10;i++)queue.push({x:counter.x-0.3-i*0.85,z:counter.z+1.25});
  const trash={x:x1-1.0,z:z1-1.2};
  L={w,d,x0,x1,z0,z1,slots,counter,reg,door,delivery,queue,trash};buildGrid();}
// walk grid for customers / staff
let grid=null,GW=0,GD=0;
function buildGrid(){GW=Math.ceil((L.w+12)/CELL);GD=Math.ceil((L.d+14)/CELL);grid=new Uint8Array(GW*GD);
  const block=(ax0,ax1,az0,az1)=>{for(let i=Math.floor((ax0-L.x0+6)/CELL);i<=Math.floor((ax1-L.x0+6)/CELL);i++)for(let j=Math.floor((az0-L.z0+6)/CELL);j<=Math.floor((az1-L.z0+6)/CELL);j++)if(i>=0&&j>=0&&i<GW&&j<GD)grid[j*GW+i]=1;};
  block(L.x0-0.3,L.x1+0.3,L.z0-0.4,L.z0+0.1);block(L.x0-0.4,L.x0+0.1,L.z0,L.z1);block(L.x1-0.1,L.x1+0.4,L.z0,L.z1);
  block(L.x0,-1.6,L.z1-0.15,L.z1+0.3);block(1.6,L.x1,L.z1-0.15,L.z1+0.3);
  S.fixtures.forEach((f,i)=>{const s=L.slots[i];if(s)block(s.x-1.6,s.x+1.6,s.z-0.65,s.z+0.65);});
  block(L.counter.x-1.6,L.counter.x+1.6,L.counter.z-0.55,L.counter.z+0.55);}
const toCell=(x,z)=>[clamp(Math.floor((x-L.x0+6)/CELL),0,GW-1),clamp(Math.floor((z-L.z0+6)/CELL),0,GD-1)];
const cellPos=(i,j)=>({x:L.x0-6+(i+0.5)*CELL,z:L.z0-6+(j+0.5)*CELL});
function findPath(ax,az,bx,bz){const [si,sj]=toCell(ax,az),[ti,tj]=toCell(bx,bz);const N=GW*GD;const g=new Float32Array(N).fill(1e9),came=new Int32Array(N).fill(-1),closed=new Uint8Array(N);
  const open=[];const h=(i,j)=>Math.hypot(i-ti,j-tj);const s=sj*GW+si,t=tj*GW+ti;g[s]=0;open.push([h(si,sj),s]);let it=0;
  while(open.length&&it++<6000){let bi=0;for(let k=1;k<open.length;k++)if(open[k][0]<open[bi][0])bi=k;const [,c]=open.splice(bi,1)[0];if(closed[c])continue;closed[c]=1;if(c===t)break;
    const ci=c%GW,cj=(c/GW)|0;for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){if(!di&&!dj)continue;const ni=ci+di,nj=cj+dj;if(ni<0||nj<0||ni>=GW||nj>=GD)continue;const n=nj*GW+ni;
      if(grid[n]&&n!==t)continue;if(di&&dj&&(grid[cj*GW+ni]||grid[nj*GW+ci]))continue;const ng=g[c]+(di&&dj?1.414:1);if(ng<g[n]){g[n]=ng;came[n]=c;open.push([ng+h(ni,nj),n]);}}}
  if(came[t]<0&&t!==s)return [{x:bx,z:bz}];const path=[];let c=t;while(c!==s&&c>=0){path.push(cellPos(c%GW,(c/GW)|0));c=came[c];}path.reverse();
  const out=[];for(let k=0;k<path.length;k+=2)out.push(path[k]);out.push({x:bx,z:bz});return out;}

// ---------------- building the store visuals ----------------
let fixG=[],deliveryG=null,trashG=null,counterG=null;
function floorTex(){return cvs(256,256,(x,w,h)=>{for(let i=0;i<4;i++)for(let j=0;j<4;j++){x.fillStyle=(i+j)%2?'#e9e6df':'#d8d4cb';x.fillRect(i*64,j*64,64,64);}x.strokeStyle='rgba(0,0,0,.08)';for(let i=0;i<=4;i++){x.beginPath();x.moveTo(i*64,0);x.lineTo(i*64,256);x.moveTo(0,i*64);x.lineTo(256,i*64);x.stroke();}});}
const FLOOR=floorTex();FLOOR.wrapS=FLOOR.wrapT=T.RepeatWrapping;
function signTex(t,bg,fg){return cvs(512,128,(x,w,h)=>{x.fillStyle=bg;x.fillRect(0,0,w,h);x.font='bold 74px Fredoka, Arial';x.textAlign='center';x.textBaseline='middle';x.lineWidth=10;x.strokeStyle='rgba(0,0,0,.35)';x.strokeText(t,w/2,h/2+4);x.fillStyle=fg;x.fillText(t,w/2,h/2+4);});}
let frontWalls=[],frontDecor=null;
function buildStore(){if(storeG)world.remove(storeG);storeG=new T.Group();world.add(storeG);const g=storeG;computeLayout();const {w,d,x0,x1,z0,z1}=L;frontWalls=[];
  // outside
  add(g,mesh(box(w+60,0.2,d+60),M(0x7cc25a),0,-0.12,0));add(g,mesh(box(w+60,0.05,8),M(0xb9b6ae),0,-0.01,z1+4.5));
  add(g,mesh(box(w+60,0.04,10),M(0x4a4d55),0,-0.01,z1+13));for(let i=-6;i<=6;i++)add(g,mesh(box(2.2,0.05,0.25),M(0xffffff),i*5,0.02,z1+13));
  // floor
  FLOOR.repeat.set(w/2,d/2);const fl=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshToonMaterial({map:FLOOR,gradientMap:AV.GRAD}));fl.rotation.x=-Math.PI/2;fl.position.y=0.01;g.add(fl);
  // walls: back + sides full, front low with big windows
  const wallM=M(0xf3e6cf),woodM=M(0x9a5a34),H=4;
  add(g,mesh(box(w+0.6,H,0.3),wallM,0,H/2,z0-0.15));add(g,mesh(box(w+0.6,1.1,0.32),woodM,0,0.55,z0-0.15));
  for(const s of [-1,1]){add(g,mesh(box(0.3,H,d),wallM,s*(w/2+0.15),H/2,0));add(g,mesh(box(0.32,1.1,d),woodM,s*(w/2+0.15),0.55,0));}
  const fw=(a,b)=>{const m=add(g,mesh(box(b-a,1.0,0.3),M(0xb56a3c),(a+b)/2,0.5,z1+0.15));frontWalls.push(m);const gl=add(g,new T.Mesh(box(b-a,2.6,0.08),new T.MeshBasicMaterial({color:0xbfe6ff,transparent:true,opacity:0.18,depthWrite:false})));gl.position.set((a+b)/2,2.3,z1+0.15);};
  fw(x0-0.3,-1.6);fw(1.6,x1+0.3);
  // roof edge sign above door
  frontDecor=add(g,new T.Group());const fdm=new T.MeshBasicMaterial({map:signTex('NELVIN MART','#6b3bff','#ffd23f'),transparent:true});const sg=add(frontDecor,new T.Mesh(new T.PlaneGeometry(6,1.5),fdm));sg.position.set(0,4.2,z1+0.35);
  const pm=new T.MeshToonMaterial({color:0x6b3bff,gradientMap:AV.GRAD,transparent:true});add(frontDecor,new T.Mesh(box(3.4,0.25,0.4),pm)).position.set(0,3.6,z1+0.2);for(const s of [-1,1])add(frontDecor,new T.Mesh(box(0.25,3.6,0.4),pm)).position.set(s*1.7,1.8,z1+0.2);frontDecor.userData.mats=[fdm,pm];
  // ceiling lights (floating)
  // aisle signs
  // counter + register
  counterG=add(g,new T.Group());counterG.position.set(L.counter.x,0,L.counter.z);add(counterG,outline(mesh(box(3.2,1.0,1.0),M(0x7a7395),0,0.5,0),0.03));add(counterG,mesh(box(3.3,0.08,1.1),M(0x2b2b33),0,1.02,0));
  add(counterG,mesh(box(1.4,0.04,0.6),M(0x1b1b22),0.6,1.08,0));const reg=add(counterG,new T.Group());reg.position.set(-0.8,1.06,-0.15);add(reg,outline(mesh(box(0.5,0.3,0.4),M(0x3a3a44),0,0.15,0),0.02));
  const scr=add(reg,mesh(box(0.42,0.3,0.04),MB(0x5ee0ff),0,0.5,0.1));scr.rotation.x=-0.3;add(reg,mesh(cyl(0.03,0.03,0.25,6),M(0x3a3a44),0,0.33,0.05));
  const rs=add(g,new T.Mesh(G('regRing',()=>{const t=new T.RingGeometry(0.55,0.7,28);t.rotateX(-Math.PI/2);return t;}),new T.MeshBasicMaterial({color:0x5ee0ff,transparent:true,opacity:0.7})));rs.position.set(L.reg.x,0.03,L.reg.z);regRing=rs;
  // delivery zone + trash
  const dz=add(g,mesh(box(4.0,0.02,2.6),M(0xffd23f),x0+2.7,0.02,z1-2.25));dz.material=new T.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:0.35});
  const dl=add(g,new T.Mesh(new T.PlaneGeometry(3,0.6),new T.MeshBasicMaterial({map:signTex('DELIVERIES','#c8955a','#ffffff'),transparent:true})));dl.rotation.x=-Math.PI/2;dl.position.set(x0+2.7,0.04,z1-0.75);
  trashG=add(g,new T.Group());trashG.position.set(L.trash.x,0,L.trash.z);add(trashG,outline(mesh(cyl(0.32,0.28,0.8,14),M(0x3d9e4a),0,0.4,0),0.02));add(trashG,mesh(cyl(0.34,0.34,0.08,14),M(0x2e7a38),0,0.82,0));
  // fixtures
  fixG=[];S.fixtures.forEach((f,i)=>{const s=L.slots[i];if(!s)return;const fg=add(g,fixtureMesh(f.t));fg.position.set(s.x,0,s.z);fixG[i]=fg;refreshFixture(i);});
  // aisle signs over fixtures
  deliveryG=add(g,new T.Group());refreshBoxes();updateRegRing();}
function fixtureMesh(t){const g=new T.Group();
  if(t==='shelf'){const wd=M(0xb8784a),bk=M(0xe9e2d0);add(g,outline(mesh(box(3,0.15,0.9),wd,0,0.08,0),0.02));add(g,mesh(box(3,1.9,0.06),bk,0,1.0,-0.42));for(const s of [-1,1])add(g,outline(mesh(box(0.08,1.95,0.9),wd,s*1.48,1.0,0),0.015));
    for(const y of [0.62,1.22,1.82])add(g,mesh(box(2.9,0.05,0.8),wd,0,y-0.03,0));add(g,mesh(box(3,0.25,0.06),MB(0xff5fa2),0,2.05,0.42));g.userData.slots=[];for(const y of [0.16,0.62,1.22])for(let i=0;i<8;i++)g.userData.slots.push([-1.27+i*0.363,y,0.12]);}
  else if(t==='bin'){const wd=M(0x8a5a34);add(g,outline(mesh(box(3,0.85,1.1),wd,0,0.42,0),0.02));add(g,mesh(box(2.8,0.1,0.95),M(0x5a3a20),0,0.82,0));add(g,mesh(box(3.02,0.18,1.12),M(0x3d9e4a),0,0.9,0));
    g.userData.slots=[];for(let r=0;r<2;r++)for(let i=0;i<10;i++)g.userData.slots.push([-1.28+i*0.285,0.88+r*0.1,-0.22+r*0.38]);}
  else if(t==='fridge'){const bd=M(0xdfe4ea);add(g,outline(mesh(box(3,2.3,0.95),bd,0,1.15,-0.02),0.02));add(g,mesh(box(2.8,2.05,0.8),M(0x2b3550),0,1.2,0.02));
    const gl=add(g,new T.Mesh(box(2.82,2.05,0.04),new T.MeshBasicMaterial({color:0xcfefff,transparent:true,opacity:0.18,depthWrite:false})));gl.position.set(0,1.2,0.45);add(g,mesh(box(3,0.22,0.97),MB(0x5ec8ff),0,2.2,0));
    for(const y of [0.6,1.2,1.8])add(g,mesh(box(2.75,0.04,0.7),M(0xb8c0cc),0,y-0.05,0.05));g.userData.slots=[];for(const y of [0.2,0.6,1.2])for(let i=0;i<8;i++)g.userData.slots.push([-1.22+i*0.35,y,0.12]);}
  else if(t==='freezer'){const bd=M(0xf4f4f8);add(g,outline(mesh(box(3,0.9,1.1),bd,0,0.45,0),0.02));add(g,mesh(box(2.8,0.1,0.9),M(0xbfe6ff),0,0.86,0));
    const gl=add(g,new T.Mesh(box(2.85,0.04,0.95),new T.MeshBasicMaterial({color:0xcfefff,transparent:true,opacity:0.3,depthWrite:false})));gl.position.set(0,1.0,0);
    g.userData.slots=[];for(let r=0;r<2;r++)for(let i=0;i<8;i++)g.userData.slots.push([-1.22+i*0.35,0.9+r*0.05,-0.2+r*0.4]);}
  const tag=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false}));tag.position.set(0,t==='shelf'||t==='fridge'?2.75:1.75,0.2);tag.scale.set(2.2,0.55,1);g.add(tag);g.userData.tag=tag;
  g.userData.items=add(g,new T.Group());return g;}
const tagCache={};
function tagTex(f){const p=f.p?PROD[f.p]:null;const k=(p?p.id:'empty')+':'+f.n;if(tagCache[k])return tagCache[k];
  const t=cvs(256,64,(x,w,h)=>{x.fillStyle=p?'rgba(27,21,48,.85)':'rgba(120,120,130,.75)';x.beginPath();x.roundRect?x.roundRect(2,2,w-4,h-4,14):x.rect(2,2,w-4,h-4);x.fill();x.font='bold 26px Fredoka, Arial';x.textAlign='center';x.textBaseline='middle';
    x.fillStyle=p&&f.n===0?'#ff6b6b':'#fff';x.fillText(p?p.icon+' '+(p.name.length>13?p.name.slice(0,12)+'…':p.name)+' · '+f.n:'EMPTY · stock me!',w/2,h/2+2);});
  const keys=Object.keys(tagCache);if(keys.length>200)for(const kk of keys.slice(0,100)){tagCache[kk].dispose();delete tagCache[kk];}return tagCache[k]=t;}
function refreshFixture(i){const fg=fixG[i],f=S.fixtures[i];if(!fg)return;const it=fg.userData.items;it.clear();
  if(f.p){const sl=fg.userData.slots;const cap=FIXTURES[f.t].cap;for(let k=0;k<Math.min(f.n,sl.length);k++){const m=itemMesh(f.p);const [x,y,z]=sl[k];m.position.set(x,y,z);if(PROD[f.p].kind==='flat'||f.t==='bin')m.rotation.y=rand(-0.3,0.3);it.add(m);}}
  fg.userData.tag.material.map=tagTex(f);fg.userData.tag.material.needsUpdate=true;}
let boxObjs=[];
function refreshBoxes(){deliveryG.clear();boxObjs=[];S.boxes.forEach((b,i)=>{const sp=L.delivery[i%L.delivery.length];const lvl=Math.floor(i/L.delivery.length);const m=boxMesh(b.p);m.position.set(sp.x,lvl*0.52,sp.z);deliveryG.add(m);boxObjs.push({b,m});});}
let regRing=null;function updateRegRing(){if(regRing)regRing.material.color.setHex(S.staff.cashier?0x7dffa8:0x5ee0ff);}

// ---------------- people ----------------
const OPT=AV.OPTIONS,ITM=AV.ITEMS;
function randomAv(){return {body:Math.random()<0.5?'female':'male',skin:pick(OPT.skin),hairStyle:pick(OPT.hairStyle)[0],hairColor:pick(OPT.hairColor),face:pick(OPT.face)[0],glasses:Math.random()<0.2?pick(OPT.glasses)[0]:'none',build:pick(OPT.build)[0],shoes:pick(OPT.shoes),
  shirt:pick(ITM.shirt).id,pants:pick(ITM.pants).id,hat:Math.random()<0.25?pick(ITM.hat).id:'none'};}
function makeFig(av,o={}){const ch=AV.build(av,{lite:!!o.lite});const g=new T.Group();g.add(ch.root);ch.root.scale.setScalar(0.62);
  let tag=null;if(o.name){const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');x.font='bold 30px Fredoka, Arial';x.textAlign='center';x.textBaseline='middle';x.lineWidth=7;x.strokeStyle='rgba(20,16,40,.9)';x.strokeText(o.name,128,34);x.fillStyle=o.color||'#fff';x.fillText(o.name,128,34);
    tag=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthWrite:false,transparent:true}));tag.scale.set(1.6,0.4,1);tag.position.y=2.0;g.add(tag);}
  world.add(g);return {g,ch,tag};}
function poseWalk(ph,sp,carry){const s=Math.sin(ph),c=Math.cos(ph),k=Math.min(1,sp/3);
  const p={hipL:s*0.8*k,hipR:-s*0.8*k,knL:-(0.15+Math.max(0,c)*1.1*k),knR:-(0.15+Math.max(0,-c)*1.1*k),shLx:-s*0.7*k+0.05,shRx:s*0.7*k+0.05,shLz:-0.15,shRz:0.15,elL:0.6,elR:0.6,bx:-0.06*k,by:0.95+Math.abs(c)*0.05*k,bry:s*0.08*k,bz:0,hx:0.05,sx:0,sy:0.7};
  if(carry){p.shLx=1.2;p.shRx=1.2;p.shLz=0.25;p.shRz=-0.25;p.elL=0.5;p.elR=0.5;}else if(k<0.1){const i=AV.poseIdle(performance.now()/1000);return Object.assign(i,{});}return p;}

// player
let me=null,held=null;// held: {kind:'box',p,n,m}
const P={x:0,z:0,yaw:Math.PI,vx:0,vz:0,ph:0};
function makeMe(){me=makeFig(prof.av||AV.DEFAULT_AV,{name:null});P.x=0;P.z=L.z1-3;P.yaw=Math.PI;}
// customers & staff
let npcs=[];
function spawnCustomer(){const n={kind:'cust',fig:makeFig(randomAv(),{lite:true}),x:rand(-3,3),z:L.z1+7,yaw:0,ph:rand(0,6),path:[],state:'enter',want:[],got:[],missing:0,wait:0,t:0,basket:null,happy:true,qi:-1,scan:0,thought:null};
  const k=1+((Math.random()*Math.min(4,1+S.lvl/2))|0);const avail=PRODUCTS.filter(p=>p.lvl<=S.lvl);
  const stocked=S.fixtures.filter(f=>f.p).map(f=>f.p);for(let i=0;i<k;i++)n.want.push(Math.random()<0.8&&stocked.length?pick(stocked):pick(avail).id);
  const bk=add(n.fig.ch.arm[1].hand,new T.Group());add(bk,outline(mesh(box(0.4,0.22,0.28),M(0xd93636),0,-0.18,0),0.015));add(bk,mesh(G('bkh',()=>new T.TorusGeometry(0.16,0.02,6,12,Math.PI)),M(0x333344),0,0,0));n.basket=bk;
  n.fig.g.position.set(n.x,0,n.z);goTo(n,L.door.x+rand(-0.8,0.8),L.z1-1.2);npcs.push(n);}
function goTo(n,x,z){n.path=findPath(n.x,n.z,x,z);n.tx=x;n.tz=z;}
function staffMember(kind){const av=randomAv();av.shirt={color:kind==='cashier'?0x6b3bff:0xff8a1f,collar:true,text:'N',textColor:'#ffd23f'};const n={kind,fig:makeFig(av,{lite:true,name:STAFF[kind].name,color:'#ffd23f'}),x:L.counter.x+(kind==='cashier'?0:2),z:L.counter.z-1.2,yaw:0,ph:0,path:[],state:'idle',t:0,carry:null};
  n.fig.g.position.set(n.x,0,n.z);npcs.push(n);return n;}
let cashier=null,stocker=null;
function syncStaff(){if(S.staff.cashier&&!cashier)cashier=staffMember('cashier');if(!S.staff.cashier&&cashier){world.remove(cashier.fig.g);npcs=npcs.filter(n=>n!==cashier);cashier=null;}
  if(S.staff.stocker&&!stocker)stocker=staffMember('stocker');if(!S.staff.stocker&&stocker){world.remove(stocker.fig.g);npcs=npcs.filter(n=>n!==stocker);if(stocker.carry){S.boxes.push(stocker.carry);refreshBoxes();}stocker=null;}updateRegRing();}
function thought(n,txt){if(n.thought){n.fig.g.remove(n.thought);n.thought.material.map.dispose();n.thought.material.dispose();}
  if(!txt){n.thought=null;return;}const c=document.createElement('canvas');c.width=128;c.height=96;const x=c.getContext('2d');x.fillStyle='#fff';x.beginPath();x.ellipse(64,40,56,34,0,0,7);x.fill();x.beginPath();x.moveTo(50,70);x.lineTo(64,92);x.lineTo(72,68);x.fill();
  x.font='42px serif';x.textAlign='center';x.textBaseline='middle';x.fillText(txt,64,42);const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));s.scale.set(0.8,0.6,1);s.position.y=2.2;n.fig.g.add(s);n.thought=s;n.thoughtT=2.2;}
function moveAlong(n,dt,speed){const wp=n.path[0];if(!wp)return true;const dx=wp.x-n.x,dz=wp.z-n.z,d=Math.hypot(dx,dz);if(d<0.15){n.path.shift();return !n.path.length;}
  const st=Math.min(d,speed*dt);n.x+=dx/d*st;n.z+=dz/d*st;n.yaw=angLerp(n.yaw,Math.atan2(-dx,-dz),Math.min(1,dt*10));n.moving=true;return false;}
function fixtureIndexFor(pid){let best=-1,bn=-1;S.fixtures.forEach((f,i)=>{if(f.p===pid&&f.n>bn&&L.slots[i]){bn=f.n;best=i;}});return best;}
function custStep(n,dt){n.moving=false;n.t+=dt;if(n.thought){n.thoughtT-=dt;if(n.thoughtT<=0)thought(n,null);}
  if(n.state==='enter'){if(moveAlong(n,dt,2.4)){n.state='shop';nextTarget(n);}}
  else if(n.state==='walk'){if(moveAlong(n,dt,2.4)){n.state='pick';n.wait=0.9;n.yaw=Math.PI;}}
  else if(n.state==='pick'){n.wait-=dt;if(n.wait<=0){const pid=n.want[0];const i=n.target;const f=S.fixtures[i];
      if(f&&f.p===pid&&f.n>0){f.n--;n.got.push(pid);refreshFixture(i);markDirty();addBasket(n,pid);}else{n.missing++;thought(n,PROD[pid].icon+'❓');rep(-1.5);}
      n.want.shift();nextTarget(n);}}
  else if(n.state==='queue'){const qi=queue.indexOf(n);const q=L.queue[Math.min(qi,L.queue.length-1)];if(Math.hypot(q.x-n.x,q.z-n.z)>0.2){if(!n.path.length||n.qTarget!==qi){n.qTarget=qi;goTo(n,q.x,q.z);}moveAlong(n,dt,2.2);}else{n.yaw=angLerp(n.yaw,Math.PI/2,dt*6);}
    n.waitQ=(n.waitQ||0)+dt;if(n.waitQ>70&&qi>0){thought(n,'😠');rep(-4);leaveQueue(n);exitStore(n,false);}}
  else if(n.state==='exit'){if(moveAlong(n,dt,2.6)){world.remove(n.fig.g);npcs.splice(npcs.indexOf(n),1);}}
  n.fig.g.position.set(n.x,0,n.z);n.fig.g.rotation.y=n.yaw;n.ph+=dt*(n.moving?9:0);AV.applyPose(n.fig.ch,poseWalk(n.ph,n.moving?2.5:0,false),1-Math.exp(-dt*12));n.fig.ch.root.scale.setScalar(0.62);}
function addBasket(n,pid){const m=itemMesh(pid);m.scale.setScalar(0.6);m.position.set(rand(-0.1,0.1),-0.12,rand(-0.06,0.06));n.basket.add(m);}
function nextTarget(n){while(n.want.length){const i=fixtureIndexFor(n.want[0]);if(i>=0){n.target=i;const s=L.slots[i];n.state='walk';goTo(n,s.ax+rand(-0.8,0.8),s.az+rand(-0.1,0.15));return;}
    n.missing++;thought(n,PROD[n.want[0]].icon+'❓');rep(-1.5);n.want.shift();}
  if(n.got.length){n.state='queue';n.waitQ=0;queue.push(n);}else{thought(n,'😞');exitStore(n,false);}}
const queue=[];
function leaveQueue(n){const i=queue.indexOf(n);if(i>=0)queue.splice(i,1);}
function exitStore(n,happy){n.state='exit';goTo(n,L.door.x+rand(-0.8,0.8),L.z1+9);if(happy)thought(n,n.missing?'🙂':'😄');}
function rep(d){S.rep=clamp(S.rep+d,0,100);}
// checkout
let scanT=0;
function checkoutStep(dt){const c=queue[0];const atReg=Math.hypot(P.x-L.reg.x,P.z-L.reg.z)<0.9;const working=atReg||(cashier&&cashier.state==='idle'&&Math.hypot(cashier.x-L.reg.x,cashier.z-L.reg.z)<0.4);
  $('regHint').classList.toggle('show',!!c&&!working&&!S.staff.cashier);
  if(!c||Math.hypot(c.x-L.queue[0].x,c.z-L.queue[0].z)>0.4||!working){scanT=0;return;}
  scanT+=dt;const rate=atReg?0.35:0.6;if(scanT>=rate){scanT=0;c.scan=(c.scan||0)+1;sfx('beep');const m=c.basket.children[c.basket.children.length-1-((c.scan-1)%Math.max(1,c.basket.children.length))];if(m&&m.isGroup&&c.basket.children.length>2)m.visible=false;
    if(c.scan>=c.got.length){const total=c.got.reduce((a,p)=>a+PROD[p].price,0);S.money+=total;S.earned+=total;S.served++;dayStats.sales+=total;dayStats.cust++;const xp=c.got.length*5;gainXp(xp);rep(c.missing?0.4:1.2);
      floatText('+'+money(total),'#7dffa8',L.counter.x,L.counter.z);sfx('cash');leaveQueue(c);exitStore(c,true);markDirty();}}}
function gainXp(x){S.xp+=x;while(S.xp>=levelXp(S.lvl)){S.xp-=levelXp(S.lvl);S.lvl++;levelUp();}}
function levelUp(){sfx('level');const unl=PRODUCTS.filter(p=>p.lvl===S.lvl).map(p=>p.icon+' '+p.name);const fx=Object.values(FIXTURES).filter(f=>f.lvl===S.lvl).map(f=>f.icon+' '+f.name);
  const st=Object.values(STAFF).filter(f=>f.lvl===S.lvl).map(f=>f.icon+' '+f.name);const sz=SIZES.findIndex(z=>z.lvl===S.lvl);
  big('STORE LEVEL '+S.lvl+'!',[...unl,...fx,...st,sz>0?'🏗️ Store expansion '+sz:''].filter(Boolean).join(' · ')||'Your store is getting famous!');}

// ---------------- interaction ----------------
let act=null;
function scanAct(){act=null;let bd=2.0;
  if(!held){boxObjs.forEach(o=>{const p=o.m.position;const d=Math.hypot(p.x-P.x,p.z-P.z);if(d<bd){bd=d;act={k:'box',o};}});}
  else{S.fixtures.forEach((f,i)=>{const s=L.slots[i];if(!s)return;const d=Math.hypot(s.ax-P.x,s.az-P.z)*0.8+Math.abs(s.x-P.x)*0.2;if(d<1.8&&d<bd+0.4){bd=d;act={k:'fix',i};}});
    if(Math.hypot(L.trash.x-P.x,L.trash.z-P.z)<1.5)act={k:'trash'};
    if(!act)act={k:'drop'};}
  const el=$('act');if(!act){el.classList.remove('show');return;}el.classList.add('show');let t='';
  if(act.k==='box'){const b=act.o.b;t='Pick up '+PROD[b.p].icon+' '+PROD[b.p].name+' box ('+b.n+')';}
  else if(act.k==='fix'){const f=S.fixtures[act.i],p=PROD[held.p];const cap=FIXTURES[f.t].cap;
    if(p.fx!==f.t)t='❌ '+p.name+' goes on a '+FIXTURES[p.fx].name;else if(f.p&&f.p!==held.p&&f.n>0)t='❌ This '+FIXTURES[f.t].name.toLowerCase()+' has '+PROD[f.p].name;else if(f.n>=cap)t='✔ Full!';else t='Hold to stock '+p.icon+' '+p.name+' ('+f.n+'/'+cap+')';}
  else if(act.k==='trash')t='Throw away box ('+held.n+' left)';else t='Put box down';
  $('actTxt').textContent=t;}
let stockT=0;
function doAct(dt,press){if(!act)return;
  if(act.k==='box'&&press){const o=act.o;S.boxes.splice(S.boxes.indexOf(o.b),1);held={kind:'box',p:o.b.p,n:o.b.n,m:boxMesh(o.b.p)};world.add(held.m);refreshBoxes();sfx('pick');markDirty();}
  else if(act.k==='fix'){const f=S.fixtures[act.i],p=PROD[held.p];const cap=FIXTURES[f.t].cap;if(p.fx!==f.t||(f.p&&f.p!==held.p&&f.n>0)||f.n>=cap){if(press)sfx('no');return;}
    stockT+=dt;if(press||stockT>0.12){stockT=0;f.p=held.p;f.n++;held.n--;refreshFixture(act.i);sfx('stock');markDirty();if(held.n<=0){world.remove(held.m);held=null;floatText('Box empty!','#ffd23f',P.x,P.z);}}}
  else if(act.k==='trash'&&press){world.remove(held.m);held=null;sfx('pick');markDirty();}
  else if(act.k==='drop'&&press){S.boxes.push({p:held.p,n:held.n});world.remove(held.m);held=null;refreshBoxes();sfx('pick');markDirty();toast('Box moved back to the delivery area.');}}

// ---------------- stocker AI ----------------
function stockerStep(n,dt){n.moving=false;
  if(n.state==='idle'){n.t-=dt;if(n.t<=0){n.t=1.5;
      for(const b of S.boxes){const i=S.fixtures.findIndex(f=>(f.p===b.p&&f.n<FIXTURES[f.t].cap)||(!f.p||f.n===0)&&f.t===PROD[b.p].fx&&!S.fixtures.some(g=>g.p===b.p&&g.n<FIXTURES[g.t].cap));
        if(i>=0&&L.slots[i]){n.job={b,i};const o=boxObjs.find(o=>o.b===b);n.state='toBox';goTo(n,o.m.position.x,o.m.position.z+0.7);break;}}}}
  else if(n.state==='toBox'){if(!S.boxes.includes(n.job.b)){n.state='idle';}else if(moveAlong(n,dt,2.2)){S.boxes.splice(S.boxes.indexOf(n.job.b),1);n.carry=n.job.b;n.cm=boxMesh(n.carry.p);world.add(n.cm);refreshBoxes();const s=L.slots[n.job.i];n.state='toFix';goTo(n,s.ax,s.az);}}
  else if(n.state==='toFix'){if(moveAlong(n,dt,2.2)){n.state='stock';n.t=0;n.yaw=Math.PI;}}
  else if(n.state==='stock'){n.t+=dt;if(n.t>0.3){n.t=0;const f=S.fixtures[n.job.i];const cap=FIXTURES[f.t].cap;if(f&&(f.p===n.carry.p||!f.p||f.n===0)&&f.n<cap){f.p=n.carry.p;f.n++;n.carry.n--;refreshFixture(n.job.i);markDirty();}
      else{n.state='back';}if(n.carry.n<=0){world.remove(n.cm);n.carry=null;n.state='back';}}}
  else if(n.state==='back'){if(n.carry){S.boxes.push(n.carry);world.remove(n.cm);n.carry=null;refreshBoxes();}n.state='walkHome';goTo(n,L.counter.x+2.2,L.counter.z-1.6);}
  else if(n.state==='walkHome'){if(moveAlong(n,dt,2.2)){n.state='idle';n.t=0.5;}}
  if(n.cm){const fx=-Math.sin(n.yaw),fz=-Math.cos(n.yaw);n.cm.position.set(n.x+fx*0.5,0.75,n.z+fz*0.5);n.cm.rotation.y=n.yaw;}
  n.fig.g.position.set(n.x,0,n.z);n.fig.g.rotation.y=n.yaw;n.ph+=dt*(n.moving?9:0);AV.applyPose(n.fig.ch,poseWalk(n.ph,n.moving?2.5:0,!!n.carry),1-Math.exp(-dt*12));n.fig.ch.root.scale.setScalar(0.62);}
function cashierStep(n,dt){n.moving=false;if(n.state==='idle'&&Math.hypot(n.x-L.reg.x,n.z-L.reg.z)>0.3){if(!n.path.length)goTo(n,L.reg.x,L.reg.z);moveAlong(n,dt,2);}else n.yaw=angLerp(n.yaw,0,dt*6);
  n.fig.g.position.set(n.x,0,n.z);n.fig.g.rotation.y=n.yaw;n.ph+=dt*(n.moving?9:0);AV.applyPose(n.fig.ch,poseWalk(n.ph,n.moving?2.5:0,false),1-Math.exp(-dt*12));n.fig.ch.root.scale.setScalar(0.62);}

// ---------------- player movement ----------------
const inp={f:0,s:0,act:false,actQ:0};let camYaw=0,camDist=13;
function playerStep(dt){const fx=-Math.sin(camYaw),fz=-Math.cos(camYaw),rx=Math.cos(camYaw),rz=-Math.sin(camYaw);let ix=fx*inp.f+rx*inp.s,iz=fz*inp.f+rz*inp.s;const l=Math.hypot(ix,iz);if(l>1){ix/=l;iz/=l;}
  const spd=4.6;P.vx+=(ix*spd-P.vx)*Math.min(1,dt*12);P.vz+=(iz*spd-P.vz)*Math.min(1,dt*12);let nx=P.x+P.vx*dt,nz=P.z+P.vz*dt;
  const R=0.35;const solids=[];S.fixtures.forEach((f,i)=>{const s=L.slots[i];if(s)solids.push([s.x-1.5,s.x+1.5,s.z-0.55,s.z+0.55]);});const c=L.counter;solids.push([c.x-1.6,c.x+1.6,c.z-0.5,c.z+0.5]);
  for(const [a0,a1,b0,b1] of solids){const cx=clamp(nx,a0,a1),cz=clamp(nz,b0,b1);const dx=nx-cx,dz=nz-cz,d=Math.hypot(dx,dz);if(d<R){if(d>1e-4){nx=cx+dx/d*R;nz=cz+dz/d*R;}else{nz=b1+R;}}}
  nx=clamp(nx,L.x0+R,L.x1-R);if(nz>L.z1-R&&Math.abs(nx)>1.4)nz=L.z1-R;nz=clamp(nz,L.z0+R,L.z1+6);P.x=nx;P.z=nz;
  const hs=Math.hypot(P.vx,P.vz);if(hs>0.3)P.yaw=angLerp(P.yaw,Math.atan2(-P.vx,-P.vz),Math.min(1,dt*12));P.ph+=dt*(4+hs*1.8);
  me.g.position.set(P.x,0,P.z);me.g.rotation.y=P.yaw;AV.applyPose(me.ch,poseWalk(P.ph,hs,!!held),1-Math.exp(-dt*14));me.ch.root.scale.setScalar(0.62);
  if(held){const f2x=-Math.sin(P.yaw),f2z=-Math.cos(P.yaw);held.m.position.set(P.x+f2x*0.5,0.72,P.z+f2z*0.5);held.m.rotation.y=P.yaw;}}

// ---------------- game loop ----------------
let started=false,spawnT=3,dayStats={sales:0,cust:0,cost:0},nbT=0;
function startGame(){started=true;buildStore();makeMe();syncStaff();camYaw=0;renderHud();$('loading').style.display='none';
  if(S.served===0&&!localStorage.getItem('nst_tut'))showHelp();}
function spawnRate(){return clamp(11-S.lvl*0.5-S.rep/16-S.size*0.6,2.5,12);}
function maxCustomers(){return 4+S.size*3+Math.floor(S.lvl/2);}
function step(dt){if(!started)return;
  playerStep(dt);scanAct();if(inp.actQ){inp.actQ=0;doAct(dt,true);}else if(inp.act&&act&&act.k==='fix')doAct(dt,false);
  spawnT-=dt;if(spawnT<=0){spawnT=spawnRate()*rand(0.7,1.3);if(npcs.filter(n=>n.kind==='cust').length<maxCustomers()&&S.fixtures.some(f=>f.n>0))spawnCustomer();}
  for(const n of npcs.slice()){if(n.kind==='cust')custStep(n,dt);else if(n.kind==='stocker')stockerStep(n,dt);else cashierStep(n,dt);}
  checkoutStep(dt);
  S.dayT+=dt;if(S.dayT>=DAY_LEN)endDay();
  nbT+=dt;if(nbT>=60){nbT-=60;addNB(1);toast('+1 N Buck for playing!');sfx('cash');}
  saveT-=dt;if(saveT<=0&&dirty)saveNow();
  for(let i=floats.length-1;i>=0;i--){const f=floats[i];f.t-=dt;f.s.position.y+=dt*1.2;f.s.material.opacity=Math.min(1,f.t*2);if(f.t<=0){world.remove(f.s);f.s.material.map.dispose();f.s.material.dispose();floats.splice(i,1);}}
  renderHudLite();}
function endDay(){const wages=(S.staff.cashier?STAFF.cashier.wage:0)+(S.staff.stocker?STAFF.stocker.wage:0);S.money-=wages;
  $('dsDay').textContent='Day '+S.day+' complete!';$('dsSales').textContent=money(dayStats.sales);$('dsCust').textContent=dayStats.cust;$('dsCost').textContent=money(dayStats.cost);$('dsWage').textContent=money(wages);
  $('dsProfit').textContent=money(dayStats.sales-dayStats.cost-wages);$('daySum').classList.add('show');S.day++;S.dayT=0;dayStats={sales:0,cust:0,cost:0};sfx('level');saveNow();}
const floats=[];
function floatText(t,col,x,z){const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d');g.font='bold 40px Fredoka, Arial';g.textAlign='center';g.textBaseline='middle';g.lineWidth=7;g.strokeStyle='#1b1530';g.strokeText(t,128,34);g.fillStyle=col;g.fillText(t,128,34);
  const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthTest:false}));s.scale.set(2,0.5,1);s.position.set(x,2.4,z);s.renderOrder=99;world.add(s);floats.push({s,t:1.4});}
// camera
const camPos=new T.Vector3(),camT=new T.Vector3();let camSnap=true;
function updateCamera(dt){const tx=P.x,tz=P.z;const pitch=0.95;const dx=Math.sin(camYaw)*Math.cos(pitch)*camDist,dz=Math.cos(camYaw)*Math.cos(pitch)*camDist,dy=Math.sin(pitch)*camDist;
  const want=new T.Vector3(tx+dx,dy,tz+dz),look=new T.Vector3(tx,0.8,tz);if(camSnap){camPos.copy(want);camT.copy(look);camSnap=false;}
  camPos.lerp(want,1-Math.exp(-dt*6));camT.lerp(look,1-Math.exp(-dt*8));camera.position.copy(camPos);camera.lookAt(camT);
  const front=camPos.z>L.z1-2;if(frontDecor){const o=front?0.12:1;for(const m of frontDecor.userData.mats){m.opacity+=(o-m.opacity)*Math.min(1,dt*6);m.depthWrite=m.opacity>0.9;}}}

// ---------------- HUD & menus ----------------
function renderHudLite(){$('money').textContent=money(S.money);$('lvl').textContent=S.lvl;$('xpBar').style.width=Math.round(S.xp/levelXp(S.lvl)*100)+'%';
  $('rep').style.width=S.rep+'%';$('rep').style.background=S.rep>66?'#7dffa8':S.rep>33?'#ffd23f':'#ff6b6b';
  const tm=S.dayT/DAY_LEN;const hh=8+Math.floor(tm*12),mm=Math.floor((tm*12%1)*60);$('clock').textContent='Day '+S.day+' · '+((hh-1)%12+1)+':'+String(mm).padStart(2,'0')+(hh<12?' AM':' PM');
  $('qN').textContent=queue.length;}
function renderHud(){renderHudLite();}
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('show'),2600);}
function big(t,sub){$('bigT').textContent=t;$('bigS').textContent=sub||'';const b=$('big');b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop');clearTimeout(big.h);big.h=setTimeout(()=>b.classList.remove('pop'),3800);}
function openPanel(id){for(const p of ['order','build','staffP','help'])$(p).classList.toggle('show',p===id);sfx('click');if(id==='order')renderOrder();if(id==='build')renderBuild();if(id==='staffP')renderStaff();}
function closePanels(){for(const p of ['order','build','staffP','help'])$(p).classList.remove('show');}
let cart={};
function renderOrder(){const g=$('orderGrid');g.innerHTML='';
  for(const p of PRODUCTS){const lock=p.lvl>S.lvl;const fxOk=S.fixtures.some(f=>f.t===p.fx);const d=document.createElement('div');d.className='pc'+(lock?' lock':'');
    const boxCost=p.cost*p.box;d.innerHTML='<div class="pi"></div><div class="pn"></div><div class="pd"></div><div class="pq"><button class="mn">−</button><b>0</b><button class="pl">+</button></div>';
    d.querySelector('.pi').textContent=lock?'🔒':p.icon;d.querySelector('.pn').textContent=p.name;
    d.querySelector('.pd').textContent=lock?'Unlocks at level '+p.lvl:'Box of '+p.box+' · '+money(boxCost)+' · sells '+money(p.price)+' each'+(fxOk?'':' · needs a '+FIXTURES[p.fx].name);
    const q=d.querySelector('b');q.textContent=cart[p.id]||0;
    d.querySelector('.pl').onclick=()=>{if(lock)return;cart[p.id]=Math.min(12,(cart[p.id]||0)+1);q.textContent=cart[p.id];orderTotal();sfx('click');};
    d.querySelector('.mn').onclick=()=>{cart[p.id]=Math.max(0,(cart[p.id]||0)-1);q.textContent=cart[p.id];orderTotal();sfx('click');};g.append(d);}orderTotal();}
function orderTotal(){let t=0,n=0;for(const k in cart){t+=PROD[k].cost*PROD[k].box*cart[k];n+=cart[k];}$('orderTot').textContent=money(t);$('orderGo').disabled=!n;$('orderGo').textContent=n?'Order '+n+' box'+(n>1?'es':''):'Pick some boxes';return {t,n};}
$('orderGo').onclick=()=>{const {t,n}=orderTotal();if(!n)return;if(t>S.money){toast('Not enough money for that order.');sfx('no');return;}
  if(S.boxes.length+n>36){toast('The delivery area is full. Stock some boxes first!');sfx('no');return;}
  S.money-=t;dayStats.cost+=t;for(const k in cart)for(let i=0;i<cart[k];i++)S.boxes.push({p:k,n:PROD[k].box});cart={};refreshBoxes();closePanels();sfx('truck');toast('🚚 Delivery dropped at the front!');markDirty();saveNow();};
function renderBuild(){const g=$('buildGrid');g.innerHTML='';const free=L.slots.length-S.fixtures.length;
  $('buildInfo').textContent='Store size '+(S.size+1)+' of '+SIZES.length+' · '+free+' empty spot'+(free===1?'':'s')+' for new fixtures';
  for(const [k,f] of Object.entries(FIXTURES)){const lock=f.lvl>S.lvl;const b=document.createElement('button');b.className='pc'+(lock?' lock':'');
    b.innerHTML='<div class="pi"></div><div class="pn"></div><div class="pd"></div>';b.querySelector('.pi').textContent=lock?'🔒':f.icon;b.querySelector('.pn').textContent=f.name+' · '+money(f.cost);
    b.querySelector('.pd').textContent=lock?'Unlocks at level '+f.lvl:'Holds '+f.cap+' items';b.onclick=()=>buyFixture(k);g.append(b);}
  const nx=SIZES[S.size+1];const e=document.createElement('button');e.className='pc wide'+(nx&&nx.lvl>S.lvl?' lock':'');
  e.innerHTML='<div class="pi">🏗️</div><div class="pn"></div><div class="pd"></div>';
  if(!nx){e.querySelector('.pn').textContent='Max store size!';e.querySelector('.pd').textContent='Your Nelvin Mart is as big as it gets.';e.classList.add('lock');}
  else{e.querySelector('.pn').textContent='Expand store · '+money(nx.cost);e.querySelector('.pd').textContent=(nx.lvl>S.lvl?'🔒 Reach level '+nx.lvl+' first. ':'')+'Grows to '+nx.w+'×'+nx.d+' with more room for fixtures and customers.';e.onclick=expand;}
  g.append(e);
  const sel=document.createElement('button');sel.className='pc wide';sel.innerHTML='<div class="pi">♻️</div><div class="pn">Sell last fixture</div><div class="pd">Get half its price back. Items on it are lost.</div>';
  sel.onclick=()=>{if(S.fixtures.length<=1){toast('Keep at least one fixture!');return;}const f=S.fixtures[S.fixtures.length-1];S.money+=FIXTURES[f.t].cost/2;S.fixtures.pop();rebuild();renderBuild();toast('Sold a '+FIXTURES[f.t].name+'.');};g.append(sel);}
function buyFixture(k){const f=FIXTURES[k];if(f.lvl>S.lvl){toast('Reach level '+f.lvl+' to unlock this.');sfx('no');return;}if(S.fixtures.length>=L.slots.length){toast('No room! Expand your store first.');sfx('no');return;}
  if(S.money<f.cost){toast('Not enough money.');sfx('no');return;}S.money-=f.cost;dayStats.cost+=f.cost;S.fixtures.push({t:k,p:null,n:0});rebuild();renderBuild();sfx('build');toast(f.icon+' New '+f.name+' placed!');}
function expand(){const nx=SIZES[S.size+1];if(!nx)return;if(nx.lvl>S.lvl){toast('Reach level '+nx.lvl+' to expand.');sfx('no');return;}if(S.money<nx.cost){toast('You need '+money(nx.cost)+' to expand.');sfx('no');return;}
  S.money-=nx.cost;dayStats.cost+=nx.cost;S.size++;rebuild();closePanels();big('STORE EXPANDED!','More room for shelves and customers.');sfx('level');}
function rebuild(){for(const n of npcs.filter(n=>n.kind==='cust')){world.remove(n.fig.g);}npcs=npcs.filter(n=>n.kind!=='cust');queue.length=0;
  if(held){S.boxes.push({p:held.p,n:held.n});world.remove(held.m);held=null;}if(stocker&&stocker.carry){S.boxes.push(stocker.carry);world.remove(stocker.cm);stocker.carry=null;}
  for(const s of [cashier,stocker])if(s){world.remove(s.fig.g);}npcs=[];cashier=null;stocker=null;
  buildStore();P.x=clamp(P.x,L.x0+1,L.x1-1);P.z=clamp(P.z,L.z0+1,L.z1-2);syncStaff();markDirty();saveNow();}
function renderStaff(){const g=$('staffGrid');g.innerHTML='';for(const [k,s] of Object.entries(STAFF)){const lock=s.lvl>S.lvl;const on=S.staff[k];const b=document.createElement('button');b.className='pc wide'+(lock?' lock':'')+(on?' on':'');
    b.innerHTML='<div class="pi"></div><div class="pn"></div><div class="pd"></div>';b.querySelector('.pi').textContent=lock?'🔒':s.icon;b.querySelector('.pn').textContent=(on?'✔ ':'')+s.name+' · '+money(s.wage)+'/day';
    b.querySelector('.pd').textContent=lock?'Unlocks at level '+s.lvl:on?'Tap to let them go.':s.desc;
    b.onclick=()=>{if(lock){toast('Reach level '+s.lvl+' first.');return;}S.staff[k]=!on;syncStaff();renderStaff();markDirty();sfx('click');toast(on?s.name+' let go.':s.icon+' '+s.name+' hired! Paid at the end of each day.');};g.append(b);}}
function showHelp(){openPanel('help');}
$('bOrder').onclick=()=>openPanel('order');$('bBuild').onclick=()=>openPanel('build');$('bStaff').onclick=()=>openPanel('staffP');$('bHelp').onclick=()=>openPanel('help');
for(const b of document.querySelectorAll('.close'))b.onclick=()=>{closePanels();try{localStorage.setItem('nst_tut','1');}catch(e){}};
$('dsOk').onclick=()=>$('daySum').classList.remove('show');
$('nBtn').onclick=()=>{$('leave').classList.add('show');};$('leaveNo').onclick=()=>$('leave').classList.remove('show');$('leaveYes').onclick=()=>{saveNow();location.href=HUB;};
addEventListener('beforeunload',()=>{if(started)saveNow();});document.addEventListener('visibilitychange',()=>{if(document.hidden&&started)saveNow();});

// ---------------- input ----------------
const keys={};const isTouch=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;
function km(){inp.f=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0);inp.s=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);}
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(e.target.tagName==='INPUT')return;initAudio();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){keys[k]=true;km();e.preventDefault();}
  if((k==='e'||k===' ')&&!e.repeat){inp.act=true;inp.actQ=1;e.preventDefault();}if(k==='q')camYaw+=0.4;if(k==='r')camYaw-=0.4;if(k==='escape')closePanels();});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();keys[k]=false;km();if(k==='e'||k===' ')inp.act=false;});
let drag=null;$('c').addEventListener('pointerdown',e=>{if(e.pointerType==='touch')return;drag={x:e.clientX};});addEventListener('pointermove',e=>{if(drag){camYaw-=(e.clientX-drag.x)*0.006;drag.x=e.clientX;}});addEventListener('pointerup',()=>{drag=null;});
addEventListener('wheel',e=>{camDist=clamp(camDist+e.deltaY*0.01,7,24);},{passive:true});
let joy=null,look=null;const jb=$('joyBase'),jk=$('joyKnob');
$('joyZone').addEventListener('pointerdown',e=>{initAudio();joy={id:e.pointerId,x:e.clientX,y:e.clientY};jb.style.left=e.clientX+'px';jb.style.top=e.clientY+'px';jb.classList.add('on');e.preventDefault();});
$('lookZone').addEventListener('pointerdown',e=>{look={id:e.pointerId,x:e.clientX};e.preventDefault();});
addEventListener('pointermove',e=>{if(joy&&e.pointerId===joy.id){let dx=e.clientX-joy.x,dy=e.clientY-joy.y;const l=Math.hypot(dx,dy),mx=50;if(l>mx){dx=dx/l*mx;dy=dy/l*mx;}jk.style.transform=`translate(${dx}px,${dy}px)`;inp.s=dx/mx;inp.f=-dy/mx;}
  if(look&&e.pointerId===look.id){camYaw-=(e.clientX-look.x)*0.008;look.x=e.clientX;}});
const tEnd=e=>{if(joy&&e.pointerId===joy.id){joy=null;inp.f=inp.s=0;jk.style.transform='';jb.classList.remove('on');}if(look&&e.pointerId===look.id)look=null;};addEventListener('pointerup',tEnd);addEventListener('pointercancel',tEnd);
$('act').addEventListener('pointerdown',e=>{e.preventDefault();initAudio();inp.act=true;inp.actQ=1;});$('act').addEventListener('pointerup',()=>{inp.act=false;});$('act').addEventListener('pointerleave',()=>{inp.act=false;});
$('touchUI').classList.toggle('show',isTouch);

// ---------------- audio ----------------
let ac=null,master=null;
function initAudio(){if(ac){if(ac.state==='suspended')ac.resume();return;}try{ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=0.5;master.connect(ac.destination);music();}catch(e){ac=null;}}
function tone(f,d,type,v,f2,when){if(!ac)return;const t=when||ac.currentTime;const o=ac.createOscillator(),g=ac.createGain();o.type=type||'square';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(0.0008,t+d);o.connect(g);g.connect(master);o.start(t);o.stop(t+d+0.05);}
function sfx(n){if(!ac)return;const t=ac.currentTime;try{({beep(){tone(1600,0.06,'square',0.05);},cash(){[880,1320,1760].forEach((f,i)=>tone(f,0.12,'triangle',0.1,null,t+i*0.06));},stock(){tone(520+Math.random()*80,0.05,'triangle',0.06);},
  pick(){tone(300,0.08,'square',0.06,200);},no(){tone(180,0.15,'sawtooth',0.08,120);},click(){tone(700,0.04,'square',0.04);},build(){[400,600,800].forEach((f,i)=>tone(f,0.1,'square',0.06,null,t+i*0.05));},
  truck(){tone(90,0.6,'sawtooth',0.08,70);},level(){[523,659,784,1047].forEach((f,i)=>tone(f,0.18,'square',0.08,null,t+i*0.1));}})[n]();}catch(e){}}
function music(){if(!ac)return;const notes=[60,64,67,72,67,64,62,65,69,72,69,65];let i=0,next=ac.currentTime+0.1;setInterval(()=>{while(next<ac.currentTime+0.2){const n=notes[i%notes.length];tone(440*Math.pow(2,(n-69)/12),0.25,'triangle',0.025,null,next);if(i%4===0)tone(440*Math.pow(2,(n-24-69)/12),0.4,'sine',0.05,null,next);next+=0.3;i++;}},60);}

// ---------------- loop ----------------
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?62:48;camera.updateProjectionMatrix();if(w<h)camDist=Math.max(camDist,15);}addEventListener('resize',resize);resize();
function tick(dt){step(dt);if(started)updateCamera(dt);}
let last=performance.now();function frame(now){requestAnimationFrame(frame);let dt=(now-last)/1000;last=now;if(dt>0.05)dt=0.05;if(dt<0)dt=0;tick(dt);renderer.render(scene,camera);}
window.__nst={tick,get S(){return S;},get npcs(){return npcs;},P,render:()=>renderer.render(scene,camera),inp,get queue(){return queue;},buyFixture,openPanel,get L(){return L;},doAct:()=>{inp.actQ=1;},rebuild};
initAccount().catch(()=>toast('Couldn\'t connect. Check your internet and refresh.'));
requestAnimationFrame(frame);
})();
