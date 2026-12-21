// =====================================================================
//  NELVIN GUYS — obstacle-course battle royale with your Nelvin Games avatar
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
const cyl=(a,b,h,s=16)=>G('c'+[a,b,h,s],()=>new T.CylinderGeometry(a,b,h,s));
const sph=(r,w=16,h=12)=>G('s'+[r,w,h],()=>new T.SphereGeometry(r,w,h));
function cvs(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.anisotropy=4;return t;}
const angLerp=(a,b,k)=>{let d=((b-a+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;return a+d*k;};

// ---------------- renderer ----------------
let renderer;
try{renderer=new T.WebGLRenderer({canvas:$('c'),antialias:true,alpha:true,powerPreference:'high-performance'});}catch(e){$('err').style.display='flex';return;}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
const scene=new T.Scene();const camera=new T.PerspectiveCamera(60,1,0.1,420);
scene.add(new T.HemisphereLight(0xffffff,0x9aa0c0,0.66));const sun=new T.DirectionalLight(0xffffff,0.58);sun.position.set(-6,14,8);scene.add(sun);
const SKY=cvs(4,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#4fa8ff');g.addColorStop(0.55,'#b9dcff');g.addColorStop(1,'#ffe1f3');x.fillStyle=g;x.fillRect(0,0,w,h);});

// ---------------- profile & account ----------------
const GITEMS=[
  {id:'wings',name:'Angel Wings',slot:'back',price:30,rar:'EPIC',bg:'#ff5fa2',featured:true},
  {id:'viking',name:'Viking Helmet',slot:'head',price:25,rar:'RARE',bg:'#ff9f2e',featured:true},
  {id:'trail_rainbow',name:'Rainbow Trail',slot:'trail',price:30,rar:'EPIC',bg:'#8b6bff',featured:true},
  {id:'party',name:'Party Hat',slot:'head',price:10,rar:'COMMON',bg:'#36c9b8'},
  {id:'cone',name:'Traffic Cone',slot:'head',price:12,rar:'COMMON',bg:'#36c9b8'},
  {id:'bunny',name:'Bunny Ears',slot:'head',price:12,rar:'COMMON',bg:'#36c9b8'},
  {id:'halo',name:'Halo',slot:'head',price:15,rar:'RARE',bg:'#4f8bff'},
  {id:'cape',name:'Hero Cape',slot:'back',price:15,rar:'RARE',bg:'#4f8bff'},
  {id:'jetpack',name:'Jetpack',slot:'back',price:20,rar:'RARE',bg:'#4f8bff'},
  {id:'trail_spark',name:'Sparkle Trail',slot:'trail',price:12,rar:'COMMON',bg:'#36c9b8'},
  {id:'trail_fire',name:'Fire Trail',slot:'trail',price:20,rar:'RARE',bg:'#4f8bff'},
];
const gitem=id=>GITEMS.find(i=>i.id===id);
let prof={name:'Player',nb:0,av:AV.DEFAULT_AV,guys:{inv:[],eq:{},wins:0,crowns:0,played:0}};
let fb=null,uid=null,userRef=null;
function guys(){const g=prof.guys||{};return {inv:g.inv||[],eq:g.eq||{},wins:g.wins|0,crowns:g.crowns|0,played:g.played|0};}
async function saveGuys(patch){if(DEMO){prof.guys=Object.assign(guys(),patch);if(patch.eq)prof.guys.eq=Object.assign({},guys().eq,patch.eq);onProfile();return true;}
  if(!userRef)return false;try{await fb.F.setDoc(userRef,{guys:patch},{merge:true});return true;}catch(e){toast('Couldn\'t save. Check your internet.');return false;}}
async function initAccount(){
  if(DEMO){prof={name:'Nelvin',nb:60,av:Object.assign({},AV.DEFAULT_AV,{shirt:'boss_tee',glasses:'black'}),guys:{inv:['party'],eq:{},wins:2,crowns:3,played:9}};onProfile();return;}
  const base='https://www.gstatic.com/firebasejs/10.12.2/';
  const [A,Au,F]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
  const app=A.initializeApp({apiKey:"AIzaSyD-8JjmOMX7tpdKqsgCJc8B_Gdi0TzYqpA",authDomain:"nelvin-f41a5.firebaseapp.com",projectId:"nelvin-f41a5",
    storageBucket:"nelvin-f41a5.firebasestorage.app",messagingSenderId:"691809038225",appId:"1:691809038225:web:910d821dfafbedeaa3f430"});
  const auth=Au.getAuth(app),fs=F.getFirestore(app);fb={Au,F,auth,fs};
  Au.onAuthStateChanged(auth,u=>{
    if(!u){location.replace(HUB+'?next=guys');return;}
    uid=u.uid;userRef=F.doc(fs,'users',uid);if(!window.__hb){window.__hb=1;(function hb(){const go=()=>{if(!document.hidden)F.setDoc(F.doc(fs,'presence',uid),{game:'guys',t:Date.now()}).catch(()=>{});};go();setInterval(go,45000);})();}
    F.onSnapshot(userRef,s=>{if(!s.exists())return;prof=Object.assign({name:u.displayName||'Player'},s.data());onProfile();},()=>toast('Couldn\'t load your profile.'));
  });
}
function addNB(n){if(DEMO){prof.nb+=n;onProfile();return;}if(userRef)fb.F.setDoc(userRef,{nb:fb.F.increment(n)},{merge:true}).catch(()=>{});}
function bumpStats(win){if(DEMO){const g=guys();g.played++;if(win){g.wins++;g.crowns++;}prof.guys=g;onProfile();return;}
  if(!userRef)return;const I=fb.F.increment;const p={played:I(1)};if(win){p.wins=I(1);p.crowns=I(1);}fb.F.setDoc(userRef,{guys:p},{merge:true}).catch(()=>{});}

// ---------------- game-only cosmetics ----------------
const partyTex=cvs(64,64,(x,w,h)=>{const c=['#ff5fa2','#ffd23f','#36c9b8','#8b6bff'];for(let i=0;i<8;i++){x.fillStyle=c[i%4];x.fillRect(0,i*8,w,8);}});
function itemMesh(id,ch){const g=new T.Group();const back=ch?ch.tr*0.8:0.26;
  if(id==='party'){const c=add(g,outline(mesh(G('pcone',()=>new T.ConeGeometry(0.2,0.5,18)),new T.MeshToonMaterial({map:partyTex,gradientMap:AV.GRAD}),0.05,0.62,0),0.02));c.rotation.z=-0.2;
    add(g,mesh(sph(0.075,10,8),MB(0xffffff),0.1,0.88,0));}
  else if(id==='cone'){add(g,outline(mesh(box(0.5,0.06,0.5),M(0xff7a1a),0,0.42,0),0.02));add(g,outline(mesh(G('tcone',()=>new T.ConeGeometry(0.22,0.62,18)),M(0xff7a1a),0,0.76,0),0.02));
    add(g,mesh(cyl(0.135,0.165,0.1,18),MB(0xffffff),0,0.72,0));}
  else if(id==='viking'){add(g,outline(mesh(G('vdome',()=>new T.SphereGeometry(0.45,22,12,0,Math.PI*2,0,Math.PI/2)),M(0x9aa3ad),0,0.05,0),0.02));
    add(g,mesh(cyl(0.455,0.455,0.12,24),M(0x8a5a2b),0,0.1,0));
    for(const s of [-1,1]){const h=add(g,outline(mesh(G('horn',()=>new T.ConeGeometry(0.09,0.42,12)),M(0xf2e6c9),s*0.5,0.34,0),0.02));h.rotation.z=-s*0.9;}}
  else if(id==='bunny'){for(const s of [-1,1]){const e=add(g,outline(mesh(G('ear',()=>new T.CapsuleGeometry(0.08,0.34,4,10)),M(0xffffff),s*0.15,0.66,0.04),0.02));e.rotation.z=-s*0.18;
      const i=add(g,mesh(G('eari',()=>new T.CapsuleGeometry(0.045,0.26,4,8)),MB(0xffa3c4),s*0.15,0.66,-0.03));i.rotation.z=-s*0.18;}}
  else if(id==='halo'){const h=add(g,mesh(G('halo',()=>new T.TorusGeometry(0.25,0.04,8,28)),MB(0xffe066),0,0.72,0));h.rotation.x=Math.PI/2;g.userData.spin=h;}
  else if(id==='wings'){for(const s of [-1,1]){const w=add(g,outline(mesh(sph(0.4,16,12),M(0xffffff),s*0.34,0.62,back+0.16),0.02));w.scale.set(0.95,0.5,0.14);w.rotation.z=s*0.55;w.rotation.y=-s*0.35;}g.userData.flap=true;}
  else if(id==='cape'){const piv=add(g,new T.Group());piv.position.set(0,0.78,back+0.03);const c=add(piv,outline(mesh(box(0.62,0.92,0.04),M(0xd93636),0,-0.46,0),0.015));g.userData.cape=piv;}
  else if(id==='jetpack'){for(const s of [-1,1]){add(g,outline(mesh(cyl(0.1,0.1,0.46,14),M(0xb8c0cc),s*0.12,0.42,back+0.14),0.02));add(g,mesh(G('jtip',()=>new T.ConeGeometry(0.1,0.16,14)),M(0xe23b3b),s*0.12,0.73,back+0.14));
      const f=add(g,mesh(G('flame',()=>new T.ConeGeometry(0.08,0.3,10)),MB(0xffa020),s*0.12,0.06,back+0.14));f.rotation.x=Math.PI;(g.userData.flames=g.userData.flames||[]).push(f);}}
  return g;}
const TRAIL_COLORS={trail_rainbow:null,trail_spark:[0xffffff,0xfff07a,0xffe066],trail_fire:[0xff7a1a,0xffc23f,0xff3b2f]};

// ---------------- figures (avatar + items + name tag) ----------------
function nameTag(text,me){const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');x.font='bold 34px Fredoka, Arial';x.textAlign='center';x.textBaseline='middle';
  x.lineWidth=8;x.strokeStyle='rgba(20,16,40,.9)';x.strokeText(text,128,34);x.fillStyle=me?'#ffd23f':'#ffffff';x.fillText(text,128,34);
  const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthWrite:false,transparent:true}));s.scale.set(2.2,0.55,1);return s;}
function makeFigure(av,eq,o){
  const a=Object.assign({},av);if(eq.head)a.hat='none';
  const ch=AV.build(a,{lite:!!o.lite});const g=new T.Group();g.add(ch.root);ch.root.scale.setScalar(0.8);
  const items={};
  if(eq.head&&gitem(eq.head)){items.head=itemMesh(eq.head,ch);ch.head.add(items.head);}
  if(eq.back&&gitem(eq.back)){items.back=itemMesh(eq.back,ch);ch.body.add(items.back);}
  let tag=null;if(o.name){tag=nameTag(o.name,o.me);tag.position.y=2.35;g.add(tag);}
  return {g,ch,items,trail:eq.trail&&TRAIL_COLORS.hasOwnProperty(eq.trail)?eq.trail:null,tag};
}
function animItems(f,t,speed,air){const it=f.items;
  if(it.head&&it.head.userData.spin)it.head.userData.spin.position.y=0.72+Math.sin(t*3)*0.03;
  if(it.back){const u=it.back.userData;if(u.cape)u.cape.rotation.x=0.15+Math.min(1.1,speed*0.12)+Math.sin(t*9)*0.06;
    if(u.flames)for(const f2 of u.flames){f2.visible=air;f2.scale.y=0.8+Math.random()*0.6;}
    if(u.flap)it.back.rotation.x=Math.sin(t*(air?18:4))*0.08;}}

// ---------------- poses (wobbly, bouncy run) ----------------
const K=AV.POSE_KEYS;
function poseRun(ph,sp){const s=Math.sin(ph),c=Math.cos(ph),k=Math.min(1,sp/6);
  return {hipL:s*1.0*k,hipR:-s*1.0*k,knL:-(0.25+Math.max(0,c)*1.3*k),knR:-(0.25+Math.max(0,-c)*1.3*k),
    shLx:-s*1.0*k+0.25,shRx:s*1.0*k+0.25,shLz:-0.75-Math.abs(s)*0.35,shRz:0.75+Math.abs(s)*0.35,elL:0.55,elR:0.55,
    bx:-0.22*k,by:0.95+Math.abs(c)*0.11*k,bry:s*0.22*k,bz:s*0.2*k,hx:0.18,sx:0,sy:0.7};}
function poseAir(t,up){const f=Math.sin(t*22)*0.35;
  return {hipL:up?0.9:0.3,hipR:up?0.2:-0.2,knL:-1.2,knR:-0.5,shLx:2.7+f,shRx:2.7-f,shLz:-0.5,shRz:0.5,elL:0.3,elR:0.3,bx:-0.1,by:0.95,bry:0,bz:0,hx:0.1,sx:0,sy:0.7};}
function poseDive(){return {hipL:-0.25,hipR:0.25,knL:-0.2,knR:-0.3,shLx:3.0,shRx:3.0,shLz:-0.15,shRz:0.15,elL:0,elR:0,bx:0,by:0.95,bry:0,bz:0,hx:1.05,sx:-1.35,sy:0.42};}
function poseTumble(t){const f=Math.sin(t*25);
  return {hipL:0.8+f*0.5,hipR:-0.3-f*0.5,knL:-0.8,knR:-1.2,shLx:2.2+f,shRx:1.0-f,shLz:-1.2,shRz:1.2,elL:0.4,elR:0.9,bx:0.4,by:0.95,bry:0,bz:f*0.3,hx:-0.3,sx:0,sy:0.7};}
function poseCheer(t){const b=Math.abs(Math.sin(t*7));return {hipL:0.2*b,hipR:-0.2*b,knL:-0.3*b,knR:-0.3*b,shLx:3.0,shRx:3.0,shLz:-0.45-0.3*b,shRz:0.45+0.3*b,elL:0.3,elR:0.3,bx:0,by:0.95+b*0.18,bry:0,bz:0,hx:0.3,sx:0,sy:0.7};}

// ---------------- world materials ----------------
const PAL=[0xff7eb6,0x9d7bff,0xffd23f,0x36c9b8,0x4f8bff,0xff9f2e];
const tileTex=cvs(128,128,(x,w,h)=>{x.fillStyle='#ffffff';x.fillRect(0,0,w,h);x.fillStyle='rgba(0,0,0,0.07)';x.fillRect(0,0,64,64);x.fillRect(64,64,64,64);
  x.strokeStyle='rgba(0,0,0,0.12)';x.lineWidth=3;x.strokeRect(1,1,126,126);});tileTex.wrapS=tileTex.wrapT=T.RepeatWrapping;
const stripeTex=cvs(128,32,(x,w,h)=>{x.fillStyle='#ffffff';x.fillRect(0,0,w,h);x.fillStyle='#ff3b6b';for(let i=-2;i<10;i++){x.beginPath();x.moveTo(i*16,h);x.lineTo(i*16+8,h);x.lineTo(i*16+24,0);x.lineTo(i*16+16,0);x.fill();}});
stripeTex.wrapS=T.RepeatWrapping;
const slimeTex=cvs(256,256,(x,w,h)=>{x.fillStyle='#ff4fa0';x.fillRect(0,0,w,h);for(let i=0;i<70;i++){x.fillStyle=`rgba(255,${150+Math.random()*80|0},${200+Math.random()*55|0},${0.25+Math.random()*0.35})`;
  x.beginPath();x.arc(Math.random()*w,Math.random()*h,4+Math.random()*16,0,7);x.fill();}});slimeTex.wrapS=slimeTex.wrapT=T.RepeatWrapping;slimeTex.repeat.set(40,40);
function topMat(col,w,d){const t=tileTex.clone();t.needsUpdate=true;t.repeat.set(Math.max(1,w/2.5),Math.max(1,d/2.5));return new T.MeshToonMaterial({color:col,map:t,gradientMap:AV.GRAD});}
function textTex(txt,fg,bg){return cvs(512,128,(x,w,h)=>{x.fillStyle=bg;x.fillRect(0,0,w,h);x.font='bold 84px Fredoka, Arial';x.textAlign='center';x.textBaseline='middle';x.lineWidth=12;x.strokeStyle='#1b1530';x.strokeText(txt,w/2,h/2+4);x.fillStyle=fg;x.fillText(txt,w/2,h/2+4);});}

// ---------------- world ----------------
let W=null;
const PR=0.45,PH=1.75,SPD=7.6,GRAV=-26,JUMP=9.6;
function newWorld(){return {group:new T.Group(),boxes:[],ramps:[],sweepers:[],pends:[],pushers:[],boulders:[],spawners:[],rows:[],movers:[],cps:[],path:[],deco:[],t:0,finishZ:0,finishY:0,crown:null};}
function addBox(x0,x1,y0,y1,z0,z1,col,o={}){
  const w=x1-x0,h=y1-y0,d=z1-z0;const side=M(o.side||col);const top=o.plain?side:topMat(col,w,d);
  const m=new T.Mesh(box(w,h,d),[side,side,top,side,side,side]);m.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);if(o.outline!==false)outline(m,0.05);W.group.add(m);
  const b={x0,x1,y0,y1,z0,z1,m,dx:0,dz:0,kind:o.kind||'solid'};W.boxes.push(b);return b;}
function platform(x0,x1,top,z0,z1,col){return addBox(x0,x1,top-2.5,top,z0,z1,col,{side:shadeHex(col,0.82)});}
const shadeHex=(h,f)=>new T.Color(h).multiplyScalar(f).getHex();
function addRamp(x0,x1,zLow,zHigh,yLow,yHigh,col){
  const len=Math.hypot(zLow-zHigh,yHigh-yLow),ang=Math.atan2(yHigh-yLow,zLow-zHigh),th=0.8;
  const m=new T.Mesh(box(x1-x0,th,len),[M(shadeHex(col,0.82)),M(shadeHex(col,0.82)),topMat(col,x1-x0,len),M(shadeHex(col,0.82)),M(shadeHex(col,0.82)),M(shadeHex(col,0.82))]);
  m.rotation.x=ang;const mz=(zLow+zHigh)/2,my=(yLow+yHigh)/2;m.position.set((x0+x1)/2,my-Math.cos(ang)*th/2,mz-Math.sin(ang)*th/2);outline(m,0.05);W.group.add(m);
  // support pillars
  for(const xx of [x0+0.6,x1-0.6])for(let k=1;k<=3;k++){const z=zLow-(zLow-zHigh)*k/4,y=yLow+(yHigh-yLow)*k/4;W.group.add(mesh(box(0.5,y+6,0.5),M(0xe9e3ff),xx,y/2-3.2,z));}
  const r={x0,x1,zLow,zHigh,yLow,yHigh};W.ramps.push(r);return r;}
function rampY(r,z){return r.yLow+clamp((r.zLow-z)/(r.zLow-r.zHigh),0,1)*(r.yHigh-r.yLow);}
function addSweeper(cx,cz,y,R,speed){const g=add(W.group,new T.Group());g.position.set(cx,y,cz);
  add(g,outline(mesh(cyl(0.55,0.7,1.2,18),M(0x4f8bff),0,-0.1,0),0.04));
  const barMat=new T.MeshToonMaterial({map:stripeTex,gradientMap:AV.GRAD});
  const bar=add(g,outline(mesh(G('bar'+R,()=>{const c=new T.CylinderGeometry(0.32,0.32,R*2,14);c.rotateZ(Math.PI/2);return c;}),barMat,0,0.45,0),0.04));
  for(const s of [-1,1])add(g,mesh(sph(0.42,12,10),M(0xff3b6b),s*R,0.45,0));
  const s={cx,cz,y:y+0.45,R,speed,ang:Math.random()*6,g};W.sweepers.push(s);
  addBox(cx-0.5,cx+0.5,y-0.7,y+0.5,cz-0.5,cz+0.5,0x4f8bff,{plain:true,outline:false}).m.visible=false;return s;}
function addPend(x,z,pivotY,L,amp,speed,r){const frame=add(W.group,new T.Group());
  for(const s of [-1,1])frame.add(outline(mesh(box(0.5,pivotY+3,0.5),M(0xe9e3ff),x+s*7.2,(pivotY+3)/2-3,z),0.04));
  frame.add(outline(mesh(box(14.9,0.5,0.6),M(0x9d7bff),x,pivotY+0.2,z),0.04));
  const piv=add(W.group,new T.Group());piv.position.set(x,pivotY,z);add(piv,mesh(cyl(0.07,0.07,L,6),M(0x555a66),0,-L/2,0));
  const ball=add(piv,outline(mesh(sph(r,20,16),M(0xff3b6b),0,-L,0),0.05));
  const p={x,z,pivotY,L,amp,speed,r,ph:Math.random()*6,piv,bx:x,by:pivotY-L,bvx:0};W.pends.push(p);return p;}
function addPusher(side,z,reach,period,ph,xEdge){const w=4.2,d=2.4,h=1.7;
  const b=addBox(0,w,0,h,z-d/2,z+d/2,0xffd23f,{kind:'pusher',side:0xffb100});
  W.group.add(outline(mesh(box(1.4,3.2,3.2),M(0x9d7bff),side*(xEdge+0.7),1.0,z),0.05));
  const p={b,side,z,reach,period,ph,xEdge,w,vx:0};W.pushers.push(p);return p;}
function addSpawner(r,every){W.spawners.push({r,every,t:Math.random()*every});}
function addMover(b,ax,range,period,ph){const m={b,ax,range,period,ph,cx:(b.x0+b.x1)/2,cz:(b.z0+b.z1)/2,hw:(b.x1-b.x0)/2,hd:(b.z1-b.z0)/2};W.movers.push(m);return m;}
function addDoorRow(z,x0,x1,n,breakN){const row={z,doors:[],known:[],x0,x1};const w=(x1-x0)/n;const br=new Set();while(br.size<breakN)br.add((Math.random()*n)|0);
  for(let i=0;i<n;i++){const dx0=x0+i*w+0.12,dx1=x0+(i+1)*w-0.12;
    const b=addBox(dx0,dx1,0,3.0,z-0.3,z+0.3,PAL[i%PAL.length],{kind:'door',plain:true});b.row=row;b.idx=i;b.breakable=br.has(i);
    b.m.add(mesh(box(0.25,0.25,0.62),M(0x1b1530),(dx1-dx0)/2-0.45,0,0));row.doors.push(b);row.known.push(null);
    if(i<n-1)addBox(dx1,dx1+0.24,0,3.0,z-0.35,z+0.35,0xffffff,{plain:true});}
  W.group.add(outline(mesh(box(x1-x0+0.6,0.7,0.9),M(0x1b1530),(x0+x1)/2,3.35,z),0.04));
  W.rows.push(row);return row;}
function finishArch(z,y,x0,x1){const g=add(W.group,new T.Group());
  for(const x of [x0,x1])g.add(outline(mesh(box(0.8,5,0.8),M(0xffffff),x,y+2.5,z),0.05));
  const ban=mesh(box(x1-x0+0.8,1.4,0.5),[M(0xff3b6b),M(0xff3b6b),M(0xff3b6b),M(0xff3b6b),new T.MeshBasicMaterial({map:textTex('FINISH','#ffffff','#ff3b6b')}),new T.MeshBasicMaterial({map:textTex('FINISH','#ffffff','#ff3b6b')})]);
  ban.position.set((x0+x1)/2,y+5.2,z);outline(ban,0.05);g.add(ban);
  const chk=cvs(64,64,(x,w,h)=>{for(let i=0;i<8;i++)for(let j=0;j<8;j++){x.fillStyle=(i+j)%2?'#1b1530':'#ffffff';x.fillRect(i*8,j*8,8,8);}});chk.wrapS=chk.wrapT=T.RepeatWrapping;chk.repeat.set((x1-x0)/1.5,1);
  const line=mesh(G('fl'+(x1-x0),()=>{const p=new T.PlaneGeometry(x1-x0,1.2);p.rotateX(-Math.PI/2);return p;}),new T.MeshBasicMaterial({map:chk}),(x0+x1)/2,y+0.02,z);g.add(line);
  W.finishZ=z;W.finishY=y;}
function startGate(z,x0,x1,y){const b=addBox(x0,x1,y,y+3,z-0.3,z+0.3,0xffffff,{plain:true,kind:'gate'});b.m.material=new T.MeshToonMaterial({color:0xffffff,transparent:true,opacity:0.55,gradientMap:AV.GRAD});W.gate=b;}
function decorate(len){
  const sl=new T.Mesh(G('slime',()=>{const p=new T.PlaneGeometry(800,800);p.rotateX(-Math.PI/2);return p;}),new T.MeshToonMaterial({map:slimeTex,gradientMap:AV.GRAD}));sl.position.set(0,-5,-len/2);W.group.add(sl);W.slime=sl;
  const shapes=[()=>sph(3,16,12),()=>G('donut',()=>new T.TorusGeometry(3,1.2,12,24)),()=>box(4,4,4),()=>G('cone2',()=>new T.ConeGeometry(2.6,5,16))];
  for(let i=0;i<18;i++){const s=i%2?1:-1;const m=mesh(pick(shapes)(),M(pick(PAL)),s*rand(22,46),rand(-2,14),-rand(-10,len+20));m.rotation.set(rand(0,3),rand(0,3),0);outline(m,0.08);W.group.add(m);W.deco.push({m,b:rand(0,6),y:m.position.y});}
  // spectator stands
  for(const s of [-1,1]){const st=mesh(box(10,6,len*0.6),M(0xe9e3ff),s*30,2,-len*0.45);W.group.add(st);
    for(let i=0;i<14;i++)W.group.add(mesh(sph(0.7,8,6),M(pick(PAL)),s*(26+Math.random()*7),5.8+Math.random()*0.6,-len*0.45+rand(-len*0.28,len*0.28)));}
}

// ---- maps: track runs toward -z, the camera looks from +z ----
const MAPS={
  sweeper(){W=newWorld();const C=PAL;
    platform(-8,8,0,-46,6,0xff7eb6);startGate(1.2,-8,8,0);
    addSweeper(0,-17,0,7.0,1.35);addSweeper(0,-33,0,7.0,-1.65);
    platform(-7,7,0,-80,-49.5,0x9d7bff);
    for(let i=0;i<4;i++){const z=-55-i*6.5,side=i%2?1:-1;addPusher(side,z,4.4,2.6,i*0.9,7);}
    platform(-6,6,0,-104,-80,0x36c9b8);
    addPend(0,-87,7.5,6.2,1.0,1.6,1.15);addPend(0,-94,7.5,6.2,1.0,-1.9,1.15);addPend(0,-101,7.5,6.2,1.0,1.75,1.15);
    const r=addRamp(-6,6,-104,-124,0,4,0xffd23f);addSpawner(r,1.25);
    platform(-8,8,4,-138,-124,0xff7eb6);finishArch(-128,4,-8,8);
    W.cps=[{z:-49,x0:-5,x1:5,sz:-51,y:0},{z:-81,x0:-4,x1:4,sz:-82,y:0},{z:-105,x0:-4,x1:4,sz:-103,y:0}];
    W.path=[{z:-8,x0:-4,x1:4},{z:-44,x0:-3,x1:3},{z:-52,x0:-3,x1:3},{z:-80,x0:-3,x1:3},{z:-104,x0:-3.5,x1:3.5},{z:-129,x0:-4,x1:4},{z:-134,x0:-5,x1:5}];
    W.start={x0:-7,x1:7,z0:2.4,y:0};decorate(140);},
  doors(){W=newWorld();
    platform(-9,9,0,-104,6,0x9d7bff);startGate(1.2,-9,9,0);
    for(const s of [-1,1])addBox(s>0?9:-9.6,s>0?9.6:-9,0,1.2,-104,6,0xffffff,{plain:true});
    addDoorRow(-16,-9,9,6,3);addDoorRow(-32,-9,9,6,3);addSweeper(0,-43,0,8.4,1.5);addDoorRow(-54,-9,9,6,2);addDoorRow(-70,-9,9,6,2);
    addSweeper(0,-81,0,8.4,-1.8);finishArch(-92,0,-9,9);
    W.cps=[];W.path=[{z:-10,x0:-6,x1:6},{z:-38,x0:-5,x1:5},{z:-49,x0:-6,x1:6},{z:-76,x0:-5,x1:5},{z:-93,x0:-6,x1:6},{z:-100,x0:-7,x1:7}];
    W.start={x0:-8,x1:8,z0:2.4,y:0};decorate(110);},
  crown(){W=newWorld();
    platform(-7,7,0,-8,6,0xff7eb6);startGate(1.2,-7,7,0);
    const steps=[[-3,3,1.2,-14,-10.5],[-1,5,2.4,-20.5,-17],[-5,1,3.6,-27,-23.5],[-2,4,4.8,-33.5,-30]];for(const [a,b,y,z0,z1] of steps)platform(a,b,y,z0,z1,0x9d7bff);
    platform(-5,5,6,-42,-36,0x36c9b8);
    for(let i=0;i<3;i++){const z=-46.5-i*6.2;const b=platform(-2.4,2.4,6,z-2.2,z+2.2,0xffd23f);addMover(b,'x',4.2,6.5,i*2.1);}
    platform(-6,6,6,-72,-62.5,0x36c9b8);addSweeper(0,-67.5,6,5.6,1.6);
    platform(-6,6,6,-84,-72,0xff7eb6);addSweeper(0,-78,6,5.6,-1.9);
    const r=addRamp(-5,5,-84,-102,6,11,0x9d7bff);addSpawner(r,1.6);
    platform(-6,6,11,-114,-102,0xffd23f);
    const cr=add(W.group,new T.Group());cr.position.set(0,13.3,-108.5);add(cr,outline(mesh(cyl(0.6,0.55,0.45,20),M(0xffc61a),0,0,0),0.04));
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2;add(cr,mesh(G('crc',()=>new T.ConeGeometry(0.14,0.4,8)),M(0xffc61a),Math.cos(a)*0.52,0.4,Math.sin(a)*0.52));}
    add(cr,mesh(sph(0.12,10,8),MB(0xff3b6b),0,0.05,-0.58));add(cr,new T.PointLight(0xffd23f,1.2,8));
    W.group.add(outline(mesh(cyl(0.9,1.1,0.6,20),M(0xffffff),0,11.3,-108.5),0.05));W.crown=cr;
    W.cps=[{z:-36,x0:-4,x1:4,sz:-38,y:6},{z:-62,x0:-4,x1:4,sz:-64,y:6},{z:-84,x0:-4,x1:4,sz:-83,y:6}];
    W.path=[{z:-9,x0:-2,x1:2},{z:-12,x0:-1.5,x1:1.5},{z:-18.5,x0:0.5,x1:3.5},{z:-25,x0:-3.5,x1:-0.5},{z:-31.5,x0:-0.5,x1:2.5},{z:-41,x0:-3,x1:3},{z:-46.5,x0:'m0',x1:'m0'},{z:-52.7,x0:'m1',x1:'m1'},{z:-58.9,x0:'m2',x1:'m2'},
      {z:-66,x0:-3,x1:3},{z:-84,x0:-3,x1:3},{z:-104,x0:-2,x1:2},{z:-108.5,x0:0,x1:0}];
    W.start={x0:-6,x1:6,z0:2.4,y:0};decorate(120);},
};
const ROUNDS=[{map:'sweeper',name:'Sweeper Street',desc:'Race to the finish! Top 12 qualify.',q:12},
  {map:'doors',name:'Door Rush',desc:'Some doors are fake. Smash through! Top 6 qualify.',q:6},
  {map:'crown',name:'Crown Climb',desc:'Final round! First to grab the crown wins.',q:1,final:true}];

// ---------------- players ----------------
const BOT_NAMES=['SpeedyMike','JellyJam','BeanBoss','ZoomZoe','TurboTy','NoodleNate','BubbleBea','DashDre','WobbleWes','KJ_Bounce','LilSprint','CrownChaser','FlipFlop','QuickQuinn','Marz','JayRunz','BigBenny','SlimeKing','PogoPete','RallyRae','ToastyTom','NovaNia','Gizmo','HypeHank','DizzyDee','Kickflip','Bloopy','SirDives','Taco_T','RocketRiz'];
let players=[],me=null;
function randomAv(){const O=AV.OPTIONS,I=AV.ITEMS;return {skin:pick(O.skin),hairStyle:pick(O.hairStyle)[0],hairColor:pick(O.hairColor),face:pick(O.face)[0],glasses:Math.random()<0.25?pick(['black','gold']):'none',
  build:pick(O.build)[0],shoes:pick(O.shoes),shirt:pick(I.shirt).id,pants:pick(I.pants).id,hat:Math.random()<0.35?pick(I.hat).id:'none'};}
function randomEq(){const e={};if(Math.random()<0.3)e.head=pick(GITEMS.filter(i=>i.slot==='head')).id;if(Math.random()<0.25)e.back=pick(GITEMS.filter(i=>i.slot==='back')).id;if(Math.random()<0.2)e.trail=pick(GITEMS.filter(i=>i.slot==='trail')).id;return e;}
function makePlayer(isMe,name,av,eq,tier){
  const f=makeFigure(av,eq,{lite:!isMe,name,me:isMe});
  const skill=isMe?1:tier===0?rand(0.985,1.0):tier===1?rand(0.95,0.985):rand(0.9,0.95);
  return {isMe,name,av,eq,f,x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,ground:null,wasGround:false,tumble:0,hitT:0,dive:0,diveT:0,phase:0,respawnT:0,cp:-1,
    finished:false,place:0,elim:false,spd:isMe?1:skill,t:Math.random()*10,trailT:0,
    ai:{tier,lead:tier===0?rand(0.16,0.22):tier===1?rand(0.14,0.28):rand(0.1,0.34),careful:tier<2?1:(Math.random()<0.65?1:0),wp:0,lane:null,ix:0,iz:0,jump:false,dive:false,
      best:0,stuck:0,waitT:0,door:null,doorRow:null,think:0,react:tier===0?0.05:tier===1?0.12:0.22,sideT:0}};
}

// ---------------- physics ----------------
function knock(p,kx,ky,kz,t){if(p.hitT>0||p.respawnT>0||p.finished)return;p.vx=kx;p.vz=kz;p.vy=Math.max(p.vy,ky);p.tumble=t||0.8;p.hitT=0.6;p.dive=0;p.ground=null;
  if(p.isMe){sfx('bonk');shake=0.35;}else if(dist2(p,me)<200)sfx('bonkFar');}
const dist2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
function collideBox(p,b,prevY){
  if(b.dead)return;const cx=clamp(p.x,b.x0,b.x1),cz=clamp(p.z,b.z0,b.z1);const dx=p.x-cx,dz=p.z-cz,d2=dx*dx+dz*dz;
  if(d2>=PR*PR)return;const top=b.y1;
  if(p.vy<=0.01&&p.y<=top+0.02&&(prevY>=top-0.08||(p.wasGround&&p.y>=top-0.42))){p.y=top;p.vy=0;p.ground=b;return;}
  if(p.y>=top||p.y+PH<=b.y0)return;
  if(p.vy>0&&prevY+PH<=b.y0+0.1){p.y=b.y0-PH;p.vy=0;return;}
  let nx=0,nz=0;
  if(d2>1e-8){const d=Math.sqrt(d2);nx=dx/d;nz=dz/d;const pen=PR-d;p.x+=nx*pen;p.z+=nz*pen;}
  else{const o=[p.x-b.x0,b.x1-p.x,p.z-b.z0,b.z1-p.z];const m=Math.min(...o);
    if(m===o[0]){p.x=b.x0-PR;nx=-1;}else if(m===o[1]){p.x=b.x1+PR;nx=1;}else if(m===o[2]){p.z=b.z0-PR;nz=-1;}else{p.z=b.z1+PR;nz=1;}}
  const vn=p.vx*nx+p.vz*nz;const speedIn=-vn;if(vn<0){p.vx-=vn*nx;p.vz-=vn*nz;}
  if(b.kind==='door')hitDoor(p,b,speedIn);
  else if(b.kind==='pusher'){const pu=b.pusher;if(pu&&pu.vx*nx>0.8)knock(p,Math.sign(pu.vx)*11,4.5,rand(-1.5,1.5),0.8);}
}
function hitDoor(p,b,speedIn){const row=b.row;
  if(b.breakable){if(speedIn>1.2||p.dive){b.dead=true;row.known[b.idx]='open';smashDoor(b);p.vx*=0.6;p.vz*=0.6;}}
  else{row.known[b.idx]='solid';if(p.ai&&p.ai.door===b.idx)p.ai.door=null;if(p.isMe&&speedIn>3)sfx('thunk');}}
function smashDoor(b){sfx(dist2({x:(b.x0+b.x1)/2,z:b.z0},me)<400?'smash':'bonkFar');const m=b.m;flying.push({m,vx:rand(-2,2),vy:5,vz:-7,rx:rand(-5,5),life:1.4});
  for(let i=0;i<14;i++)burst((b.x0+b.x1)/2+rand(-1,1),rand(0.5,2.5),b.z0,pick([0xffffff,0xffd23f,0xff7eb6]),1,7);}
function stepPlayer(p,dt){
  if(p.respawnT>0){p.respawnT-=dt;if(p.respawnT<=0)respawn(p);return;}
  p.hitT-=dt;if(p.tumble>0)p.tumble-=dt;p.t+=dt;
  let ix=0,iz=0,jump=false,dive=false;
  if(state==='race'&&!p.finished&&!p.elim){
    if(p.isMe&&!AUTO){ix=inp.x;iz=inp.z;jump=inp.jumpQ>0;dive=inp.diveQ>0;inp.jumpQ=0;inp.diveQ=0;}
    else{const a=p.ai;ix=a.ix;iz=a.iz;jump=a.jump;dive=a.dive;a.jump=false;a.dive=false;}}
  const grounded=!!p.ground;const ctrl=p.tumble<=0&&p.dive===0;
  if(ctrl){const len=Math.hypot(ix,iz);if(len>1){ix/=len;iz/=len;}
    const tvx=ix*SPD*p.spd,tvz=iz*SPD*p.spd,a=(grounded?46:16)*dt;p.vx+=clamp(tvx-p.vx,-a,a);p.vz+=clamp(tvz-p.vz,-a,a);
    if(jump&&grounded){p.vy=JUMP;p.ground=null;if(p.isMe)sfx('jump');}
    else if(dive){let dx=ix,dz=iz;if(Math.hypot(dx,dz)<0.2){dx=-Math.sin(p.yaw);dz=-Math.cos(p.yaw);}const l=Math.hypot(dx,dz)||1;
      p.vx=dx/l*10.8;p.vz=dz/l*10.8;p.vy=Math.max(p.vy,grounded?4.6:2.6);p.dive=1;p.diveT=0;p.ground=null;if(p.isMe)sfx('dive');}}
  else if(grounded){const f=1-Math.min(1,dt*(p.dive===2?4:p.tumble>0?3.5:8));p.vx*=f;p.vz*=f;}
  if(p.dive===1){p.diveT+=dt;if(grounded&&p.diveT>0.12){p.dive=2;p.diveT=0;}}
  else if(p.dive===2){p.diveT+=dt;if(p.diveT>0.42)p.dive=0;}
  p.vy=Math.max(-32,p.vy+GRAV*dt);
  const gb=p.ground;p.wasGround=!!gb;if(gb&&gb.dx!==undefined){p.x+=gb.dx;p.z+=gb.dz;}
  const prevY=p.y;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.ground=null;
  for(const b of W.boxes){if(p.z<b.z0-1.2||p.z>b.z1+1.2)continue;collideBox(p,b,prevY);}
  for(const r of W.ramps){if(p.x<r.x0-0.1||p.x>r.x1+0.1||p.z>r.zLow||p.z<r.zHigh)continue;const h=rampY(r,p.z);if(p.vy<=0.01&&p.y<=h+0.03&&prevY>=h-0.6){p.y=h;p.vy=0;p.ground=r;}}
  hazards(p);
  if(p.y<-6.5){p.respawnT=1.0;p.vx=p.vy=p.vz=0;burst(p.x,-5,p.z,0xff4fa0,10,6);if(p.isMe)sfx('splash');p.f.g.visible=false;return;}
  if(!p.finished&&state==='race')checkpoint(p);
  const hs=Math.hypot(p.vx,p.vz);
  if(hs>0.6&&p.tumble<=0)p.yaw=angLerp(p.yaw,Math.atan2(-p.vx,-p.vz),Math.min(1,dt*12));
  p.phase+=dt*(4+hs*1.45);
}
function hazards(p){
  for(const s of W.sweepers){if(p.y>s.y+0.42||p.y+PH<s.y-0.42)continue;const dx=p.x-s.cx,dz=p.z-s.cz;if(dx*dx+dz*dz>(s.R+0.8)**2)continue;
    const c=Math.cos(s.ang),sn=Math.sin(s.ang);const along=dx*c-dz*sn,perp=dx*sn+dz*c;
    if(Math.abs(along)<s.R+0.3&&Math.abs(perp)<PR+0.32){const k=Math.sign(s.speed*along)||1;knock(p,-sn*k*10.5,6.5,-c*k*10.5,0.85);}}
  for(const pe of W.pends){const yy=clamp(pe.by,p.y+0.45,p.y+PH-0.45);const dx=p.x-pe.bx,dy=yy-pe.by,dz=p.z-pe.z;if(dx*dx+dy*dy+dz*dz<(pe.r+PR)**2){const l=Math.hypot(dx,dz)||1;knock(p,dx/l*7+pe.bvx*1.1,5.5,dz/l*7,0.9);}}
  for(const b of W.boulders){const yy=clamp(b.y,p.y+0.45,p.y+PH-0.45);const dx=p.x-b.x,dy=yy-b.y,dz=p.z-b.z;if(dx*dx+dy*dy+dz*dz<(b.r+PR)**2){knock(p,(Math.sign(dx)||1)*4,6,9.5,0.9);}}
  if(W.crown&&!p.finished&&state==='race'){const c=W.crown.position;const dx=p.x-c.x,dz=p.z-c.z,dy=c.y-(p.y+1.2);if(dx*dx+dz*dz<1.5&&Math.abs(dy)<1.1)finish(p);}
}
function checkpoint(p){
  for(let i=W.cps.length-1;i>i-1&&i>p.cp;i--){const c=W.cps[i];if(p.z<c.z&&p.ground){p.cp=i;break;}}
  if(!W.crown&&p.z<W.finishZ&&p.y>W.finishY-0.8)finish(p);}
function respawn(p){const c=p.cp>=0?W.cps[p.cp]:null;const s=W.start;
  if(c){p.x=rand(c.x0,c.x1);p.z=c.sz+rand(-1,1);p.y=c.y+1.2;}else{p.x=rand(s.x0,s.x1);p.z=s.z0-rand(0,2);p.y=s.y+1.2;}
  p.vx=p.vz=0;p.vy=0;p.tumble=0;p.dive=0;p.hitT=1.0;p.f.g.visible=true;p.ai.lane=null;p.ai.door=null;p.ai.wp=0;p.ai.waitT=0;}
function separate(){for(let i=0;i<players.length;i++){const a=players[i];if(a.elim||a.respawnT>0)continue;
  for(let j=i+1;j<players.length;j++){const b=players[j];if(b.elim||b.respawnT>0)continue;if(Math.abs(a.y-b.y)>1.4)continue;
    const dx=b.x-a.x,dz=b.z-a.z,d2=dx*dx+dz*dz;if(d2<0.81&&d2>1e-6){const d=Math.sqrt(d2),push=(0.9-d)/2,nx=dx/d,nz=dz/d;a.x-=nx*push;a.z-=nz*push;b.x+=nx*push;b.z+=nz*push;}}}}

function updateWorld(dt){W.t+=dt;const t=W.t;
  for(const s of W.sweepers){s.ang+=s.speed*dt;s.g.rotation.y=s.ang;}
  for(const pe of W.pends){const a=pe.amp*Math.sin(t*pe.speed+pe.ph);pe.piv.rotation.z=a;const nbx=pe.x+Math.sin(a)*pe.L;pe.bvx=(nbx-pe.bx)/Math.max(dt,1e-4);pe.bx=nbx;pe.by=pe.pivotY-Math.cos(a)*pe.L;}
  for(const pu of W.pushers){const k=(Math.sin(t*Math.PI*2/pu.period+pu.ph)+1)/2;const k2=Math.pow(k,3);
    const inner=pu.side*(pu.xEdge-pu.reach*k2);const x0=pu.side>0?inner:inner-pu.w,x1=x0+pu.w;const nx=(x0+x1)/2;
    pu.vx=(nx-(pu.b.x0+pu.b.x1)/2)/Math.max(dt,1e-4);pu.b.x0=x0;pu.b.x1=x1;pu.b.m.position.x=nx;pu.b.pusher=pu;}
  for(const m of W.movers){const k=Math.sin(t*Math.PI*2/m.period+m.ph)*m.range;const ncx=(m.ax==='x'?m.cx+k:m.cx),ncz=(m.ax==='z'?m.cz+k:m.cz);
    const b=m.b;const ocx=(b.x0+b.x1)/2,ocz=(b.z0+b.z1)/2;b.dx=ncx-ocx;b.dz=ncz-ocz;b.x0=ncx-m.hw;b.x1=ncx+m.hw;b.z0=ncz-m.hd;b.z1=ncz+m.hd;b.m.position.x=ncx;b.m.position.z=ncz;}
  for(const sp of W.spawners){sp.t-=dt;if(sp.t<=0&&state==='race'){sp.t=sp.every*rand(0.8,1.25);const r=sp.r;const x=rand(r.x0+1.1,r.x1-1.1);
      const m=outline(mesh(sph(1.05,18,14),M(pick([0xff3b6b,0x4f8bff,0x9d7bff])),x,0,r.zHigh-0.5),0.05);m.add(mesh(box(0.3,2.15,0.3),M(0xffffff)));W.group.add(m);
      W.boulders.push({m,r:1.05,x,z:r.zHigh+0.6,y:0,vz:2,ramp:r});}}
  for(let i=W.boulders.length-1;i>=0;i--){const b=W.boulders[i];b.vz=Math.min(11,b.vz+dt*7);b.z+=b.vz*dt;b.y=rampY(b.ramp,b.z)+b.r;b.m.position.set(b.x,b.y,b.z);b.m.rotation.x+=b.vz*dt/b.r;
    if(b.z>b.ramp.zLow+0.5){b.y-=0;b.m.scale.multiplyScalar(0.85);if(b.m.scale.x<0.1){W.group.remove(b.m);W.boulders.splice(i,1);}}}
  if(W.crown){W.crown.rotation.y+=dt*1.5;W.crown.position.y=13.3+Math.sin(t*2)*0.12;}
  if(W.slime)W.slime.material.map.offset.set(t*0.02,t*0.03);
  for(const d of W.deco){d.m.position.y=d.y+Math.sin(t+d.b)*0.6;d.m.rotation.y+=dt*0.2;}
}

// ---------------- bot brain ----------------
function supportTop(x,z,feet){let best=-Infinity;
  for(const b of W.boxes){if(b.dead||b.kind==='door'||b.kind==='gate'||b.kind==='pusher')continue;if(x<b.x0-0.15||x>b.x1+0.15||z<b.z0-0.15||z>b.z1+0.15)continue;if(b.y1<=feet+0.45&&b.y1>best)best=b.y1;}
  for(const r of W.ramps){if(x<r.x0||x>r.x1||z>r.zLow+0.2||z<r.zHigh-0.2)continue;const h=rampY(r,z);if(h<=feet+0.6&&h>best)best=h;}return best;}
function blockAt(x,z,feet){for(const b of W.boxes){if(b.dead||b.kind!=='solid')continue;if(x<b.x0||x>b.x1||z<b.z0||z>b.z1)continue;if(b.y1>feet+0.45&&b.y0<feet+PH)return b.y1;}return null;}
function botThink(p,dt){const a=p.ai;a.ix=0;a.iz=0;if(p.finished||p.elim||p.respawnT>0||state!=='race')return;
  // progress / stuck
  if(p.z<a.best-0.6){a.best=p.z;a.stuck=0;}else a.stuck+=dt;
  if(a.stuck>3.2){a.stuck=0;a.lane=null;a.door=null;if(p.ground)a.jump=true;a.sideT=0.6;a.side=Math.random()<0.5?-1:1;}
  let wp=W.path[a.wp];while(wp&&p.z<wp.z+0.7){a.wp++;wp=W.path[a.wp];a.lane=null;}
  let tx=p.x,tz=p.z-6;
  if(wp){if(typeof wp.x0==='string'){const mv=W.movers[+wp.x0[1]];tx=(mv.b.x0+mv.b.x1)/2;}else{if(a.lane==null)a.lane=rand(wp.x0,wp.x1);tx=a.lane;}tz=wp.z;}
  // doors
  const row=W.rows.find(r=>p.z>r.z+0.2&&p.z<r.z+15);
  if(row){if(a.doorRow!==row){a.doorRow=row;a.door=null;}
    if(a.door==null||row.known[a.door]==='solid'){const open=row.doors.filter(d=>row.known[d.idx]==='open');let cands;
      if(open.length&&Math.random()<0.85)cands=open;else cands=row.doors.filter(d=>row.known[d.idx]!=='solid');
      cands.sort((d1,d2)=>Math.abs((d1.x0+d1.x1)/2-p.x)-Math.abs((d2.x0+d2.x1)/2-p.x));const c=cands[Math.random()<0.6?0:(Math.random()*cands.length)|0];a.door=c?c.idx:null;}
    if(a.door!=null){const d=row.doors[a.door];tx=(d.x0+d.x1)/2;tz=row.z-2;if(p.z-row.z<2.2&&Math.abs(p.x-tx)<0.7&&p.ground&&Math.random()<0.04)a.dive=true;}}
  let dx=tx-p.x,dz=tz-p.z;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
  if(dz>-0.25){dz=-0.25;const l2=Math.hypot(dx,dz);dx/=l2;dz/=l2;}
  let wait=false;
  // pendulums: wait for the ball to swing past
  if(a.careful)for(const pe of W.pends){const ahead=p.z-pe.z;if(ahead>0.6&&ahead<3.6&&Math.abs(p.y-(pe.by-1))<3){const fut=pe.x+Math.sin(pe.amp*Math.sin((W.t+0.35)*pe.speed+pe.ph))*pe.L;
      if(Math.abs(pe.bx-p.x)<pe.r+1.3||Math.abs(fut-p.x)<pe.r+1.1)wait=true;}}
  // pushers: don't walk into an extending block
  if(a.careful)for(const pu of W.pushers){const ahead=p.z-pu.z;if(ahead>1.0&&ahead<3.2){const b=pu.b;if(p.x>b.x0-1.1&&p.x<b.x1+1.1&&pu.vx*pu.side<0.5)wait=true;
      if(p.x>b.x0-0.6&&p.x<b.x1+0.6)wait=true;}}
  // boulders: sidestep
  for(const b of W.boulders){const ahead=p.z-b.z;if(ahead>0&&ahead<(a.tier===0?10:7)&&Math.abs(b.x-p.x)<b.r+1.0){a.sideT=0.35;a.side=Math.sign(p.x-b.x)||1;
    if(Math.abs(p.x+a.side*2-(b.ramp.x0+b.ramp.x1)/2)>(b.ramp.x1-b.ramp.x0)/2-1)a.side=-a.side;}}
  if(a.sideT>0){a.sideT-=dt;dx=a.side;dz=-0.35;}
  // sweepers: jump at the right moment
  if(p.ground)for(const s of W.sweepers){if(Math.abs(p.y-(s.y-0.45))>0.6)continue;const rx=p.x-s.cx,rz=p.z-s.cz,dd=Math.hypot(rx,rz);if(dd>s.R+0.6||dd<0.6)continue;
    const psi=Math.atan2(-rz,rx);const w=Math.abs(s.speed);const half=(PR+0.35)/dd;let rem=s.speed>0?(psi-s.ang):(s.ang-psi);rem=((rem%Math.PI)+Math.PI)%Math.PI-half;
    if(rem>-0.05&&rem/w<a.lead+(a.tier===2?rand(-0.05,0.05):0))a.jump=true;}
  // ledges, gaps and steps
  if(p.ground&&!wait){const feet=p.y;const lx=p.x+dx*1.05,lz=p.z+dz*1.05;const s=supportTop(lx,lz,feet);
    const blk=blockAt(p.x+dx*0.75,p.z+dz*0.75,feet);
    if(blk!=null&&blk-feet<1.65)a.jump=true;
    else if(s<feet-1.0){let land=-Infinity;for(const d of [2.6,3.4,4.2,5.0]){land=Math.max(land,supportTop(p.x+dx*d,p.z+dz*d,feet+1.4));}
      if(land>=feet-2.5){a.waitT=0;a.jump=true;}else{wait=true;a.waitT+=dt;if(a.waitT>5){a.jump=true;a.waitT=0;}}}}
  if(wait){a.ix=0;a.iz=0.15;}else{a.ix=dx;a.iz=dz;}
  if(a.tier===2&&Math.random()<dt*0.04)a.ix+=rand(-1,1);
}

// ---------------- particles ----------------
let parts=[],flying=[];const pGeo=new T.BoxGeometry(0.16,0.16,0.16);
function burst(x,y,z,col,n,sp){for(let i=0;i<n&&parts.length<350;i++){const m=mesh(pGeo,MB(col),x,y,z);scene.add(m);
  parts.push({m,vx:rand(-1,1)*sp,vy:Math.random()*sp,vz:rand(-1,1)*sp,life:rand(0.4,0.9),g:1});}}
function trailPuff(p){const k=p.f.trail;let col;if(k==='trail_rainbow')col=new T.Color().setHSL((W?W.t:0)*0.6%1,0.9,0.6).getHex();else col=pick(TRAIL_COLORS[k]);
  const m=mesh(pGeo,MB(col),p.x+rand(-0.2,0.2),p.y+rand(0.2,0.9),p.z+rand(-0.2,0.2));m.scale.setScalar(rand(0.8,1.6));scene.add(m);
  parts.push({m,vx:0,vy:k==='trail_fire'?1.6:0.3,vz:0,life:0.6,g:0});}
function updateParts(dt){for(let i=parts.length-1;i>=0;i--){const q=parts[i];q.vy-=9*dt*q.g;q.m.position.x+=q.vx*dt;q.m.position.y+=q.vy*dt;q.m.position.z+=q.vz*dt;q.life-=dt;
    q.m.scale.multiplyScalar(0.97);if(q.life<=0){scene.remove(q.m);parts.splice(i,1);}}
  for(let i=flying.length-1;i>=0;i--){const f=flying[i];f.vy-=14*dt;f.m.position.x+=f.vx*dt;f.m.position.y+=f.vy*dt;f.m.position.z+=f.vz*dt;f.m.rotation.x+=f.rx*dt;f.life-=dt;
    if(f.life<=0){f.m.visible=false;flying.splice(i,1);}}}

// ---------------- audio ----------------
let ac=null,master=null,mgain=null,nbuf=null,muted=false;try{muted=localStorage.getItem('ng_guys_mute')==='1';}catch(e){}
function initAudio(){if(ac){if(ac.state==='suspended')ac.resume();return;}try{ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=muted?0:0.55;master.connect(ac.destination);
  mgain=ac.createGain();mgain.gain.value=0.4;mgain.connect(master);nbuf=ac.createBuffer(1,ac.sampleRate*0.5|0,ac.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}catch(e){ac=null;}}
function tone(f,dur,type,vol,f2,when,dest){if(!ac)return;const t=when||ac.currentTime;const o=ac.createOscillator(),g=ac.createGain();o.type=type||'square';o.frequency.setValueAtTime(f,t);
  if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0008,t+dur);o.connect(g);g.connect(dest||master);o.start(t);o.stop(t+dur+0.05);}
function noise(dur,vol,freq,type,when,dest){if(!ac)return;const t=when||ac.currentTime;const s=ac.createBufferSource();s.buffer=nbuf;const f=ac.createBiquadFilter();f.type=type||'lowpass';f.frequency.value=freq;
  const g=ac.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0008,t+dur);s.connect(f);f.connect(g);g.connect(dest||master);s.start(t);s.stop(t+dur+0.05);}
const SFX={jump(){tone(330,0.18,'triangle',0.16,760);},dive(){noise(0.2,0.18,1400,'bandpass');tone(500,0.15,'triangle',0.1,250);},bonk(){tone(180,0.25,'sine',0.4,70);noise(0.12,0.25,900);},
  bonkFar(){tone(200,0.12,'sine',0.08,90);},thunk(){tone(120,0.12,'square',0.15,80);},smash(){noise(0.35,0.4,900);tone(160,0.25,'sawtooth',0.15,60);},splash(){noise(0.4,0.3,600);tone(260,0.3,'sine',0.15,90);},
  beep(){tone(660,0.15,'square',0.1);},go(){tone(990,0.35,'square',0.12);},qual(){[523,659,784,1047].forEach((f,i)=>tone(f,0.18,'square',0.09,null,ac.currentTime+i*0.09));},
  elim(){[392,330,262,196].forEach((f,i)=>tone(f,0.25,'triangle',0.14,null,ac.currentTime+i*0.15));},win(){[523,659,784,1047,784,1047,1319].forEach((f,i)=>tone(f,0.22,'square',0.1,null,ac.currentTime+i*0.12));},
  click(){tone(700,0.05,'square',0.06);},buy(){[659,880,1175].forEach((f,i)=>tone(f,0.12,'square',0.08,null,ac.currentTime+i*0.07));},nb(){tone(1320,0.08,'square',0.06);tone(1760,0.12,'square',0.05,null,ac.currentTime+0.07);}};
function sfx(n){if(ac&&SFX[n])try{SFX[n]();}catch(e){}}
let mOn=false,mNext=0,mStep=0,mTimer=null;const BEAT=60/132/4;const BL=[48,0,55,0,52,0,55,0,50,0,57,0,53,0,57,0],LD=[72,0,76,79,0,76,72,0,74,0,77,81,0,77,74,0];
function sched(){while(mOn&&mNext<ac.currentTime+0.12){const i=mStep%16,bar=(mStep/16|0)%4,t=mNext;if(i%4===0)tone(140,0.14,'sine',0.35,50,t,mgain);
  if(i%4===2)noise(0.04,0.05,7000,'highpass',t,mgain);if(BL[i])tone(440*Math.pow(2,(BL[i]-69+(bar===3?-2:0))/12),BEAT*1.4,'triangle',0.12,null,t,mgain);
  if(bar%2&&LD[i])tone(440*Math.pow(2,(LD[i]-69)/12),BEAT*1.6,'square',0.025,null,t,mgain);mNext+=BEAT;mStep++;}}
function music(on){if(!ac)return;if(on&&!mOn){mOn=true;mNext=ac.currentTime+0.05;mTimer=setInterval(sched,25);}else if(!on&&mOn){mOn=false;clearInterval(mTimer);}}

// ---------------- match flow ----------------
let state='menu',round=0,roundT=0,countT=0,endT=0,finishedN=0,shake=0,nbT=0,winner=null,statusMsg='';
function startMatch(){initAudio();music(true);if(menuFig){scene.remove(menuGroup);}
  players.forEach(p=>scene.remove(p.f.g));players=[];
  const g=guys();me=makePlayer(true,prof.name||'You',prof.av,g.eq,0);players.push(me);
  const names=BOT_NAMES.slice().sort(()=>Math.random()-0.5);
  for(let i=0;i<19;i++)players.push(makePlayer(false,names[i],randomAv(),randomEq(),i<6?0:i<14?1:2));
  players.forEach(p=>scene.add(p.f.g));round=0;nbT=0;bumpStats(false);startRound();}
function startRound(){
  if(W){scene.remove(W.group);W.group.traverse(o=>{if(o.material&&o.material.map&&o.material.map!==tileTex&&o.material.map.dispose&&o.material.map!==stripeTex&&o.material.map!==slimeTex&&o.material.map!==partyTex)o.material.map.dispose();});}
  for(const q of parts)scene.remove(q.m);parts=[];flying=[];
  const R=ROUNDS[round];MAPS[R.map]();scene.add(W.group);scene.background=SKY;scene.fog=new T.Fog(0xf3d9ff,70,230);
  const alive=players.filter(p=>!p.elim);const s=W.start;const cols=Math.min(6,alive.length);
  alive.sort(()=>Math.random()-0.5).forEach((p,i)=>{const c=i%cols,r=(i/cols)|0;p.x=s.x0+(s.x1-s.x0)*(cols>1?c/(cols-1):0.5)+rand(-0.2,0.2);p.z=s.z0+1.6*r+0.3;p.y=s.y;
    p.vx=p.vy=p.vz=0;p.yaw=0;p.finished=false;p.place=0;p.cp=-1;p.tumble=0;p.dive=0;p.respawnT=0;p.f.g.visible=true;Object.assign(p.ai,{wp:0,lane:null,best:p.z,stuck:0,door:null,doorRow:null,waitT:0,sideT:0});});
  players.filter(p=>p.elim).forEach(p=>{p.f.g.visible=false;});
  finishedN=0;winner=null;roundT=0;state='intro';countT=3.2;
  showHud(true);$('rName').textContent=R.name;$('introName').textContent=R.name;$('introDesc').textContent=R.desc;$('introRound').textContent=R.final?'FINAL ROUND':'ROUND '+(round+1);
  $('intro').classList.add('show');setStatus();camSnap=true;}
function finish(p){if(p.finished||state!=='race')return;p.finished=true;finishedN++;p.place=finishedN;const R=ROUNDS[round];
  if(R.final){winner=p;p.vx=p.vz=0;state='roundEnd';endT=4.2;burst(p.x,p.y+2,p.z,0xffd23f,40,9);if(p.isMe){sfx('win');big('YOU WIN!','#ffd23f',3);}else{sfx('elim');big(p.name+' got the crown!','#ffffff',3);}if(W.crown)W.crown.visible=false;}
  else{if(p.isMe){sfx('qual');big('QUALIFIED!','#7dffa8',2.2);}if(finishedN>=R.q){state='roundEnd';endT=2.8;if(!me.finished)big('ROUND OVER','#ff6b8b',2.4);}}
  setStatus();}
function endRound(){const R=ROUNDS[round];
  for(const p of players)if(!p.elim&&!p.finished)p.elim=true;
  if(R.final){result(winner===me);return;}
  if(me.elim){result(false);return;}
  round++;startRound();}
function result(win){state='result';music(false);showHud(false);const R=ROUNDS[round];
  if(win){bumpStats(true);}
  $('resTitle').textContent=win?'WINNER!':'ELIMINATED';$('resTitle').style.color=win?'#ffd23f':'#ff6b8b';
  $('resSub').textContent=win?'You grabbed the crown! +1 👑':R.final?(winner?winner.name+' grabbed the crown.':'Time ran out.'):'You were knocked out in '+R.name+'.';
  $('resRound').textContent=win?'Champion of 20 players':'Made it to round '+(round+1)+' of 3';
  $('result').classList.add('show');}
function setStatus(){if(!W)return;const R=ROUNDS[round];$('rQual').textContent=R.final?'Grab the crown!':'Qualified '+finishedN+' / '+R.q;}
let bigT=0;function big(t,c,d){const el=$('big');el.textContent=t;el.style.color=c;el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');bigT=d;}
function stepMatch(dt){
  if(state==='intro'){countT-=dt;if(countT<=0.0){$('intro').classList.remove('show');state='count';countT=3.0;lastBeep=4;}}
  else if(state==='count'){countT-=dt;const n=Math.ceil(countT);if(n!==lastBeep&&n>0){lastBeep=n;sfx('beep');big(String(n),'#ffffff',0.8);}
    if(countT<=0){state='race';sfx('go');big('GO!','#ffd23f',0.9);if(W.gate){W.gate.dead=true;flying.push({m:W.gate.m,vx:0,vy:9,vz:0,rx:0,life:1});}}}
  else if(state==='race'){roundT+=dt;nbT+=dt;if(nbT>=60){nbT-=60;addNB(1);sfx('nb');toast('+1 N Buck for playing!');}
    const lim=ROUNDS[round].final?240:180;if(roundT>lim){state='roundEnd';endT=2.4;big('TIME!','#ff6b8b',2);}
    const left=Math.max(0,lim-roundT);$('rTime').textContent=Math.floor(left/60)+':'+String(Math.floor(left%60)).padStart(2,'0');}
  else if(state==='roundEnd'){endT-=dt;if(endT<=0)endRound();}
  if(state!=='intro'&&state!=='result'){updateWorld(dt);
    for(const p of players){if(!p.isMe||AUTO){p.ai.think-=dt;if(p.ai.think<=0){p.ai.think=p.ai.react*rand(0.6,1.2);botThink(p,dt+p.ai.react);}}}
    const sub=2,h=dt/sub;for(let k=0;k<sub;k++){for(const p of players)if(!p.elim)stepPlayer(p,h);separate();}}
  else if(state==='intro')updateWorld(dt*0.5);
  for(const p of players)if(!p.elim)drawPlayer(p,dt);
  if(bigT>0){bigT-=dt;if(bigT<=0)$('big').classList.remove('pop');}
}
let lastBeep=4;
function drawPlayer(p,dt){const f=p.f,ch=f.ch;f.g.position.set(p.x,p.y,p.z);f.g.rotation.y=p.yaw;
  const hs=Math.hypot(p.vx,p.vz),air=!p.ground;let tgt,k=1-Math.exp(-dt*16);
  if(p.finished&&(state==='roundEnd'||state==='race'))tgt=poseCheer(p.t);
  else if(state==='count'||state==='intro')tgt=AV.poseIdle(p.t);
  else if(p.tumble>0)tgt=poseTumble(p.t);else if(p.dive)tgt=poseDive();else if(air)tgt=poseAir(p.t,p.vy>0);else if(hs>0.8)tgt=poseRun(p.phase,hs);else tgt=AV.poseIdle(p.t);
  AV.applyPose(ch,tgt,k);ch.root.rotation.x=p.tumble>0?Math.sin(p.t*14)*0.5:0;ch.root.rotation.z=p.tumble>0?Math.cos(p.t*11)*0.4:0;
  animItems(f,p.t,hs,air);
  if(f.trail&&hs>2&&state==='race'){p.trailT-=dt;if(p.trailT<=0){p.trailT=0.05;trailPuff(p);}}
  if(f.tag)f.tag.visible=!p.isMe&&(p.x-me.x)**2+(p.z-me.z)**2<900;}

// ---------------- camera ----------------
const camPos=new T.Vector3(0,3,8),camLook=new T.Vector3();let camSnap=true;
function updateCamera(dt){const portrait=camera.aspect<0.8;
  if(state==='menu'){const shop=$('shop').classList.contains('show');const wide=camera.aspect>1.15;
    const tp=new T.Vector3(shop&&wide?-2.4:0,shop&&!wide?3.2:2.3,portrait?8.2:5.8),tl=new T.Vector3(shop&&wide?-2.4:0,shop&&!wide?2.6:1.45,0);
    if(camSnap){camPos.copy(tp);camLook.copy(tl);camSnap=false;}camPos.lerp(tp,1-Math.exp(-dt*5));camLook.lerp(tl,1-Math.exp(-dt*5));}
  else if(me){const tgt=(me.elim||me.respawnT>0)?(players.find(p=>!p.elim&&!p.finished&&p.respawnT<=0)||me):me;
    const back=portrait?11:8.6,hgt=portrait?7.2:5.6;const tp=new T.Vector3(tgt.x*0.85,tgt.y+hgt,tgt.z+back),tl=new T.Vector3(tgt.x*0.9,tgt.y+1.2,tgt.z-6);
    if(state==='roundEnd'&&winner){tp.set(winner.x+3.5,winner.y+3,winner.z+5);tl.set(winner.x,winner.y+1.4,winner.z);}
    if(camSnap){camPos.copy(tp);camLook.copy(tl);camSnap=false;}camPos.lerp(tp,1-Math.exp(-dt*6));camLook.lerp(tl,1-Math.exp(-dt*7));}
  camera.position.copy(camPos);if(shake>0){camera.position.x+=rand(-1,1)*shake;camera.position.y+=rand(-1,1)*shake;shake=Math.max(0,shake-dt*1.6);}camera.lookAt(camLook);}

// ---------------- menu scene ----------------
const menuGroup=new T.Group();let menuFig=null,menuYaw=Math.PI+0.3,menuKey='',previewEq=null;
{const ped=add(menuGroup,new T.Group());const pt=cvs(256,64,(x,w,h)=>{const c=['#ff9f2e','#36c9b8'];for(let i=0;i<16;i++){x.fillStyle=c[i%2];x.fillRect(i*16,0,16,h);}});pt.wrapS=T.RepeatWrapping;
  add(ped,outline(mesh(cyl(1.35,1.2,1.3,40),new T.MeshToonMaterial({map:pt,gradientMap:AV.GRAD}),0,-0.65,0),0.05));
  add(ped,outline(mesh(cyl(1.42,1.42,0.22,40),M(0xff4fa0),0,0,0),0.04));
  for(let i=0;i<10;i++){const a=i/10*Math.PI*2;add(ped,mesh(G('drip',()=>new T.CapsuleGeometry(0.12,0.25,4,8)),M(0xff4fa0),Math.cos(a)*1.38,-0.22,Math.sin(a)*1.38));}
  menuGroup.position.y=0;}
scene.add(menuGroup);
function rebuildMenuFig(){const eq=Object.assign({},guys().eq,previewEq||{});for(const k in eq)if(!eq[k])delete eq[k];
  const key=JSON.stringify([prof.av,eq]);if(key===menuKey)return;menuKey=key;if(menuFig)menuGroup.remove(menuFig.g);
  menuFig=makeFigure(prof.av,eq,{lite:false});menuFig.g.position.y=0.11;menuFig.g.scale.setScalar(1.3);menuGroup.add(menuFig.g);}
let menuT=0;
function stepMenu(dt){menuT+=dt;if(!menuFig)return;if(!drag)menuYaw+=dt*0.35;menuFig.g.rotation.y=menuYaw;const ch=menuFig.ch;
  const cheer=(menuT%7)>5.6;AV.applyPose(ch,cheer?poseCheer(menuT):AV.poseIdle(menuT),1-Math.exp(-dt*8));animItems(menuFig,menuT,0,false);
  if(menuFig.trail&&Math.random()<dt*20){const p={x:rand(-0.8,0.8),y:0.2,z:rand(-0.8,0.8),f:menuFig};trailPuff(p);}}
let drag=null;
$('c').addEventListener('pointerdown',e=>{if(state==='menu')drag={x:e.clientX,y:menuYaw};});
addEventListener('pointermove',e=>{if(drag)menuYaw=drag.y+(e.clientX-drag.x)*0.012;});
addEventListener('pointerup',()=>{drag=null;});

// ---------------- UI ----------------
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('show'),2400);}
function showHud(on){$('hud').classList.toggle('show',on);$('menuUI').classList.toggle('show',!on&&state==='menu');$('touchUI').classList.toggle('show',on&&isTouch);}
function onProfile(){const g=guys();$('pName').textContent=prof.name||'Player';$('pCrowns').textContent=g.crowns;$('pWins').textContent=g.wins+' wins · '+g.played+' played';
  for(const el of document.querySelectorAll('.nbN'))el.textContent=Math.max(0,prof.nb|0);if(state==='menu')rebuildMenuFig();if($('shop').classList.contains('show'))renderShop();}
function backToMenu(){state='menu';music(false);if(W){scene.remove(W.group);W=null;}players.forEach(p=>scene.remove(p.f.g));players=[];me=null;for(const q of parts)scene.remove(q.m);parts=[];
  scene.background=null;scene.fog=null;scene.add(menuGroup);menuKey='';rebuildMenuFig();camSnap=true;$('result').classList.remove('show');$('intro').classList.remove('show');showHud(false);}
$('playBtn').onclick=()=>{initAudio();sfx('click');$('menuUI').classList.remove('show');$('shop').classList.remove('show');startMatch();};
$('againBtn').onclick=()=>{$('result').classList.remove('show');startMatch();};$('resMenuBtn').onclick=()=>{backToMenu();};
$('tabHome').onclick=()=>{closeShop();};$('tabShop').onclick=()=>{openShop();};
$('muteBtn').onclick=()=>{initAudio();muted=!muted;try{localStorage.setItem('ng_guys_mute',muted?'1':'0');}catch(e){}if(master)master.gain.value=muted?0:0.55;$('muteBtn').textContent=muted?'🔇':'🔊';};
$('muteBtn').textContent=muted?'🔇':'🔊';
// leave (N button)
let leaveFrom=null;
$('nBtn').onclick=()=>{initAudio();sfx('click');$('leaveQuit').hidden=state==='menu'||state==='result';$('leave').classList.add('show');};
$('leaveNo').onclick=()=>$('leave').classList.remove('show');
$('leaveQuit').onclick=()=>{$('leave').classList.remove('show');backToMenu();};
$('leaveYes').onclick=()=>{location.href=HUB;};

// ---------------- shop ----------------
let selItem=null;
const thumbs={};let thR=null,thS=null,thC=null;
function thumb(it){if(thumbs[it.id])return thumbs[it.id];
  if(it.slot==='trail'){const c=document.createElement('canvas');c.width=c.height=160;const x=c.getContext('2d');const cols=it.id==='trail_rainbow'?['#ff5f5f','#ffb23f','#ffe14d','#5fe07a','#4fb0ff','#a06bff']:it.id==='trail_fire'?['#ff3b2f','#ff7a1a','#ffc23f']:['#ffffff','#fff07a','#ffe066'];
    for(let i=0;i<40;i++){x.fillStyle=cols[i%cols.length];const t=i/40;const px=20+t*120,py=110-Math.sin(t*3.2)*50+rand(-8,8);x.beginPath();x.arc(px,py,4+t*10,0,7);x.fill();}
    return thumbs[it.id]=c.toDataURL();}
  if(!thR){thR=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});thR.setSize(160,160,false);thS=new T.Scene();thS.add(new T.HemisphereLight(0xffffff,0x9aa0c0,0.8));const d=new T.DirectionalLight(0xffffff,0.6);d.position.set(-2,4,-4);thS.add(d);thC=new T.PerspectiveCamera(30,1,0.1,30);}
  const m=itemMesh(it.id,null);m.position.set(0,0,0);thS.add(m);const bb=new T.Box3().setFromObject(m);const c=bb.getCenter(new T.Vector3()),s=bb.getSize(new T.Vector3());
  const r=Math.max(s.x,s.y,s.z);thC.position.set(c.x+r*0.9,c.y+r*0.6,c.z-r*2.4);thC.lookAt(c);thR.setClearColor(0,0);thR.render(thS,thC);const url=thR.domElement.toDataURL();thS.remove(m);return thumbs[it.id]=url;}
function itemCard(it,big){const g=guys();const own=g.inv.includes(it.id),eq=g.eq[it.slot]===it.id;
  const b=document.createElement('button');b.className='card'+(big?' big':'')+(selItem===it.id?' sel':'');b.style.setProperty('--bg',it.bg);
  b.innerHTML='<div class="rar"></div><img alt=""><div class="cn"></div><div class="cp"></div>';
  b.querySelector('.rar').textContent=it.rar;b.querySelector('img').src=thumb(it);b.querySelector('.cn').textContent=it.name;
  const cp=b.querySelector('.cp');if(eq)cp.textContent='✔ EQUIPPED';else if(own)cp.textContent='OWNED';else{cp.innerHTML='<span class="nb">N</span>';cp.append(' '+it.price);}
  b.onclick=()=>{sfx('click');selItem=it.id;previewEq={[it.slot]:it.id};rebuildMenuFig();renderShop();};return b;}
function renderShop(){const f=$('feat'),r=$('reg');f.innerHTML='';r.innerHTML='';
  for(const it of GITEMS.filter(i=>i.featured))f.append(itemCard(it,true));for(const it of GITEMS.filter(i=>!i.featured))r.append(itemCard(it,false));
  const it=gitem(selItem);const g=guys();const act=$('shopAct');
  if(!it){$('selName').textContent='Pick an item to try it on';$('selInfo').textContent='Items from this shop are only for Nelvin Guys.';act.hidden=true;return;}
  $('selName').textContent=it.name;$('selInfo').textContent=it.rar+' · '+({head:'Hat',back:'Back item',trail:'Trail'}[it.slot])+' · Nelvin Guys only';act.hidden=false;
  const own=g.inv.includes(it.id),eq=g.eq[it.slot]===it.id;
  if(!own){act.textContent='BUY · '+it.price+' N';act.className='btn gold';act.disabled=(prof.nb|0)<it.price;if(act.disabled)act.textContent='NEED '+it.price+' N';}
  else if(eq){act.textContent='UNEQUIP';act.className='btn gray';act.disabled=false;}else{act.textContent='EQUIP';act.className='btn';act.disabled=false;}}
$('shopAct').onclick=async()=>{const it=gitem(selItem);if(!it)return;const g=guys();$('shopAct').disabled=true;
  if(!g.inv.includes(it.id)){
    if(DEMO){if(prof.nb<it.price)return;prof.nb-=it.price;g.inv.push(it.id);g.eq[it.slot]=it.id;prof.guys=g;sfx('buy');toast('Bought '+it.name+'!');onProfile();return;}
    try{await fb.F.runTransaction(fb.fs,async tx=>{const s=await tx.get(userRef);const d=s.data()||{};const nb=d.nb|0;const gg=d.guys||{};const inv=gg.inv||[];
        if(inv.includes(it.id))return;if(nb<it.price)throw new Error('poor');tx.set(userRef,{nb:nb-it.price,guys:{inv:inv.concat([it.id]),eq:{[it.slot]:it.id}}},{merge:true});});
      sfx('buy');toast('Bought '+it.name+'!');}
    catch(e){toast(e.message==='poor'?'Not enough N Bucks yet. Play to earn more!':'Couldn\'t buy. Check your internet.');renderShop();}}
  else{const eq=g.eq[it.slot]===it.id;await saveGuys({eq:{[it.slot]:eq?null:it.id}});sfx('click');}};
function openShop(){$('shop').classList.add('show');$('tabShop').classList.add('on');$('tabHome').classList.remove('on');selItem=null;previewEq=null;renderShop();}
function closeShop(){$('shop').classList.remove('show');$('tabHome').classList.add('on');$('tabShop').classList.remove('on');previewEq=null;menuKey='';rebuildMenuFig();}

// ---------------- input ----------------
const inp={x:0,z:0,jumpQ:0,diveQ:0};const keys={};const isTouch=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;
function keyDir(){inp.x=(keys.right?1:0)-(keys.left?1:0);inp.z=(keys.down?1:0)-(keys.up?1:0);}
const KM={ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right',ArrowUp:'up',w:'up',W:'up',ArrowDown:'down',s:'down',S:'down'};
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;const k=KM[e.key];if(k||e.key===' ')e.preventDefault();initAudio();
  if(k){keys[k]=true;keyDir();}if(e.key===' '&&!e.repeat)inp.jumpQ=1;if((e.key==='Shift'||e.key==='e'||e.key==='E')&&!e.repeat)inp.diveQ=1;
  if(e.key==='Escape')$('nBtn').click();if(e.key==='Enter'&&state==='menu'&&!$('leave').classList.contains('show'))$('playBtn').click();});
addEventListener('keyup',e=>{const k=KM[e.key];if(k){keys[k]=false;keyDir();}});
// touch joystick
let joy=null;const jb=$('joyBase'),jk=$('joyKnob');
$('joyZone').addEventListener('pointerdown',e=>{initAudio();joy={id:e.pointerId,x:e.clientX,y:e.clientY};jb.style.left=e.clientX+'px';jb.style.top=e.clientY+'px';jb.classList.add('on');e.preventDefault();});
addEventListener('pointermove',e=>{if(!joy||e.pointerId!==joy.id)return;let dx=e.clientX-joy.x,dy=e.clientY-joy.y;const l=Math.hypot(dx,dy),mx=55;if(l>mx){dx=dx/l*mx;dy=dy/l*mx;}
  jk.style.transform=`translate(${dx}px,${dy}px)`;inp.x=dx/mx;inp.z=dy/mx;});
const joyEnd=e=>{if(!joy||e.pointerId!==joy.id)return;joy=null;inp.x=inp.z=0;jk.style.transform='';jb.classList.remove('on');};
addEventListener('pointerup',joyEnd);addEventListener('pointercancel',joyEnd);
$('bJump').addEventListener('pointerdown',e=>{e.preventDefault();inp.jumpQ=1;});$('bDive').addEventListener('pointerdown',e=>{e.preventDefault();inp.diveQ=1;});

// ---------------- loop ----------------
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=camera.aspect<0.8?72:60;camera.updateProjectionMatrix();}
addEventListener('resize',resize);resize();
let last=performance.now();
function frame(now){requestAnimationFrame(frame);let dt=(now-last)/1000;last=now;if(dt>0.05)dt=0.05;if(dt<0)dt=0;tick(dt);renderer.render(scene,camera);}
function tick(dt){if(state==='menu')stepMenu(dt);else stepMatch(dt);updateParts(dt);updateCamera(dt);}
window.__guys={tick,render:()=>renderer.render(scene,camera),startMatch,get state(){return state;},get players(){return players;},get W(){return W;},get round(){return round;},
  setRound:r=>{round=r;startRound();},finishAll:()=>{},big};
rebuildMenuFig();$('menuUI').classList.add('show');
initAccount().catch(()=>toast('Couldn\'t connect. Check your internet and refresh.'));
requestAnimationFrame(frame);
})();
