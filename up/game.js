// =====================================================================
//  NELVIN'S UP — climb from Nelvin High all the way to the sun
// =====================================================================
(function(){
'use strict';
const T=THREE,AV=window.NG_AVATAR;const $=id=>document.getElementById(id);
const Q=new URLSearchParams(location.search);const DEMO=Q.has('demo');
const HUB=new URL('../',location.href).href;
const M=AV.M,MB=AV.MB,G=AV.G,outline=AV.outline,mesh=AV.mesh;
const add=(p,m)=>{p.add(m);return m;};const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const angLerp=(a,b,k)=>{let d=((b-a+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;return a+d*k;};
function cvs(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.anisotropy=4;return t;}
const fmtT=s=>{s=Math.max(0,s);const m=Math.floor(s/60),x=s%60;return m+':'+(x<10?'0':'')+x.toFixed(1);};
// same seed for everyone, so the course is the same for every player
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
let R=mulberry(20261222);const rr=(a,b)=>a+R()*(b-a),rp=a=>a[(R()*a.length)|0];

// ---------------- save & leaderboard ----------------
let prof={name:'Player',nb:0,av:AV.DEFAULT_AV};let fb=null,userRef=null,uid=null;
const NEW=()=>({cp:0,elapsed:0,best:null,wins:0,falls:0});let SV=NEW();
function saveNow(){const d=JSON.parse(JSON.stringify(SV));if(DEMO||!userRef){try{localStorage.setItem('nup_save',JSON.stringify(d));}catch(e){}return;}fb.F.setDoc(userRef,{up:d},{merge:true}).catch(()=>{});}
async function initAccount(){
  if(DEMO){prof={name:'Nelvin',nb:5,av:AV.DEFAULT_AV};try{SV=Object.assign(NEW(),JSON.parse(localStorage.getItem('nup_save')||'null')||{});}catch(e){}ready();return;}
  const base='https://www.gstatic.com/firebasejs/10.12.2/';
  const [A,Au,F]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
  const app=A.initializeApp({apiKey:"AIzaSyD-8JjmOMX7tpdKqsgCJc8B_Gdi0TzYqpA",authDomain:"nelvin-f41a5.firebaseapp.com",projectId:"nelvin-f41a5",
    storageBucket:"nelvin-f41a5.firebasestorage.app",messagingSenderId:"691809038225",appId:"1:691809038225:web:910d821dfafbedeaa3f430"});
  const auth=Au.getAuth(app),fs=F.getFirestore(app);fb={Au,F,auth,fs};let loaded=false;
  Au.onAuthStateChanged(auth,u=>{if(!u){location.replace(HUB+'?next=up');return;}uid=u.uid;userRef=F.doc(fs,'users',u.uid);
    if(!window.__hb){window.__hb=1;const go=()=>{if(!document.hidden)F.setDoc(F.doc(fs,'presence',u.uid),{game:'up',t:Date.now()}).catch(()=>{});};go();setInterval(go,45000);}
    F.onSnapshot(userRef,s=>{if(!s.exists())return;const d=s.data();prof=Object.assign({name:u.displayName||'Player'},d);if(!loaded){loaded=true;SV=Object.assign(NEW(),d.up||{});ready();}},()=>toast('Couldn\'t load your climb.'));});}
function addNB(n){if(DEMO)return;if(userRef)fb.F.setDoc(userRef,{nb:fb.F.increment(n)},{merge:true}).catch(()=>{});}
let board=[];
async function loadBoard(){if(DEMO){try{board=JSON.parse(localStorage.getItem('nup_board')||'[]');}catch(e){board=[];}renderBoard();return;}
  try{const F=fb.F;const q=F.query(F.collection(fb.fs,'upBoard'),F.orderBy('time'),F.limit(10));const r=await F.getDocs(q);board=[];r.forEach(d=>board.push(Object.assign({id:d.id},d.data())));}catch(e){board=null;}renderBoard();}
async function submitTime(t){t=Math.round(t*10)/10;
  if(DEMO){let b=[];try{b=JSON.parse(localStorage.getItem('nup_board')||'[]');}catch(e){}const me=b.find(x=>x.id==='me');if(!me||t<me.time){b=b.filter(x=>x.id!=='me');b.push({id:'me',name:prof.name,time:t});}b.sort((a,c)=>a.time-c.time);localStorage.setItem('nup_board',JSON.stringify(b.slice(0,10)));await loadBoard();return;}
  try{const F=fb.F;const ref=F.doc(fb.fs,'upBoard',uid);const s=await F.getDoc(ref);if(!s.exists()||t<s.data().time)await F.setDoc(ref,{name:String(prof.name||'Player').slice(0,20),time:t,t:Date.now()});}catch(e){toast('Couldn\'t post your time. (Did you update the Firestore rules?)');}
  await loadBoard();}
function renderBoard(){for(const el of document.querySelectorAll('.board')){el.innerHTML='';
    if(board===null){el.innerHTML='<div class="be">Couldn\'t load the leaderboard.</div>';continue;}
    if(!board.length){el.innerHTML='<div class="be">Nobody has reached the sun yet. Be the first! ☀️</div>';continue;}
    board.forEach((b,i)=>{const d=document.createElement('div');d.className='br'+((b.id===uid||b.id==='me')?' me':'');d.innerHTML='<span class="rk"></span><span class="nm"></span><span class="tm"></span>';
      d.querySelector('.rk').textContent=['🥇','🥈','🥉'][i]||'#'+(i+1);d.querySelector('.nm').textContent=b.name;d.querySelector('.tm').textContent=fmtT(b.time);el.append(d);});}}

// ---------------- renderer ----------------
let renderer;try{renderer=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});}catch(e){$('err').style.display='grid';return;}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
const scene=new T.Scene();const camera=new T.PerspectiveCamera(65,1,0.1,900);
const hemi=new T.HemisphereLight(0xffffff,0x9a9080,0.75);scene.add(hemi);const sun=new T.DirectionalLight(0xfff2dd,0.55);sun.position.set(30,80,20);scene.add(sun);
scene.fog=new T.Fog(0xa8d8ff,80,320);
const SKY=[[0,0x8fd0ff],[60,0x9fd8ff],[150,0xbfe4ff],[260,0xd6ecff],[360,0x5a6fd6],[430,0x1b1f5a],[460,0x5a2f7a],[478,0xff9a4a],[495,0xffc46a]];
const skyCol=new T.Color(),cA=new T.Color(),cB=new T.Color();
function skyAt(y){for(let i=0;i<SKY.length-1;i++){const [y0,c0]=SKY[i],[y1,c1]=SKY[i+1];if(y<=y1){const k=clamp((y-y0)/(y1-y0),0,1);cA.setHex(c0);cB.setHex(c1);return skyCol.copy(cA).lerp(cB,k);}}return skyCol.setHex(SKY[SKY.length-1][1]);}

// ---------------- course ----------------
const solids=[];// {x0,x1,y0,y1,z0,z1, mv?, bouncy?}
const movers=[];const checkpoints=[];const world=new T.Group();scene.add(world);
function solid(x,y,z,w,h,d,o={}){const b=Object.assign({x0:x-w/2,x1:x+w/2,y0:y-h/2,y1:y+h/2,z0:z-d/2,z1:z+d/2,cx:x,cy:y,cz:z,w,h,d},o);solids.push(b);return b;}
function boxM(x,y,z,w,h,d,col,o={}){const m=new T.Mesh(G('bx'+w+'_'+h+'_'+d,()=>new T.BoxGeometry(w,h,d)),M(col));m.position.set(x,y,z);if(o.ry)m.rotation.y=o.ry;world.add(m);if(o.outline!==false)outline(m,0.035);const b=solid(x,y,z,w,h,d,o);b.m=m;return b;}
function deco(m,x,y,z){m.position.set(x,y,z);world.add(m);return m;}
const cyl=(a,b,h,s=16)=>G('c'+[a,b,h,s],()=>new T.CylinderGeometry(a,b,h,s));
const sph=(r,w=16,h=12)=>G('s'+[r,w,h],()=>new T.SphereGeometry(r,w,h));
function signTex(t,bg,fg){return cvs(512,128,(x,w,h)=>{x.fillStyle=bg;x.fillRect(0,0,w,h);x.font='bold 76px Fredoka, Arial';x.textAlign='center';x.textBaseline='middle';x.lineWidth=10;x.strokeStyle='rgba(0,0,0,.35)';x.strokeText(t,w/2,h/2+4);x.fillStyle=fg;x.fillText(t,w/2,h/2+4);});}
// themed props: each returns the top surface height above its base
const PROPS={
  desk:(x,y,z,ry)=>{boxM(x,y+1.0,z,2.6,0.2,1.6,0xc8915a);for(const [a,b] of [[-1.1,-0.6],[1.1,-0.6],[-1.1,0.6],[1.1,0.6]])deco(new T.Mesh(cyl(0.07,0.07,1,6),M(0x6b7280)),x+a,y+0.5,z+b);return 1.1;},
  book:(x,y,z,ry)=>{const c=rp([0xd93636,0x3f8bff,0x2fd27a,0xffc21a,0x7b4bd6]);const b=boxM(x,y+0.35,z,3,0.7,2.2,c);deco(new T.Mesh(G('pg',()=>new T.BoxGeometry(2.8,0.56,2.1)),M(0xf7f1e0)),x+0.12,y+0.35,z);return 0.7;},
  books:(x,y,z)=>{let h=0;for(let i=0;i<3;i++){const c=rp([0xd93636,0x3f8bff,0x2fd27a,0xffc21a,0x7b4bd6]);boxM(x+rr(-0.25,0.25),y+h+0.3,z+rr(-0.25,0.25),2.6-i*0.3,0.6,1.9-i*0.2,c);h+=0.6;}return h;},
  locker:(x,y,z)=>{const c=rp([0x3f8bff,0xd93636,0x6b7280,0x2fd27a]);boxM(x,y+2,z,1.6,4,1.4,c);deco(new T.Mesh(G('lv',()=>new T.BoxGeometry(1.2,0.05,0.05)),M(0x1b1530)),x,y+3.2,z+0.72);return 4;},
  pencil:(x,y,z,ry,len=8)=>{const m=boxM(x,y+0.3,z,ry?1.3:len,0.6,ry?len:1.3,0xffc21a);deco(new T.Mesh(cyl(0.01,0.3,1.2,6),M(0xf2d0a0)),x+(ry?0:len/2+0.6),y+0.3,z+(ry?len/2+0.6:0)).rotation[ry?'x':'z']=ry?Math.PI/2:-Math.PI/2;return 0.6;},
  apple:(x,y,z)=>{deco(outline(new T.Mesh(sph(1.2,16,12),M(0xe23b3b)),0.04),x,y+1.1,z);deco(new T.Mesh(cyl(0.08,0.08,0.5,6),M(0x6b4a2b)),x,y+2.4,z);solid(x,y+1.6,z,1.7,0.9,1.7);return 2.05;},
  globe:(x,y,z)=>{deco(outline(new T.Mesh(sph(1.4,18,14),M(0x3f8bff)),0.04),x,y+1.9,z);deco(new T.Mesh(cyl(0.5,0.7,0.4,12),M(0x8a5a2b)),x,y+0.2,z);solid(x,y+2.6,z,2.5,1.2,2.5);return 3.2;},
  crate:(x,y,z)=>{boxM(x,y+1,z,2,2,2,0xb8784a);return 2;},
  car:(x,y,z,ry)=>{const c=rp([0xe63946,0x2a9df4,0x34c759,0xffd23f,0xf1f1f1]);const w=ry?2.2:4.4,d=ry?4.4:2.2;boxM(x,y+0.7,z,w,1.0,d,c);boxM(x,y+1.55,z,w*0.75,0.7,d*0.75,0x2b4058);return 1.9;},
  cone:(x,y,z)=>{deco(outline(new T.Mesh(cyl(0.2,0.9,2.2,12),M(0xff8a1f)),0.03),x,y+1.1,z);boxM(x,y+0.08,z,2.6,0.16,2.6,0x1b1530);return 0.16;},
  sign:(x,y,z,ry)=>{boxM(x,y+3.2,z,ry?1.2:4.5,2.2,ry?4.5:1.2,0xffffff);deco(new T.Mesh(cyl(0.12,0.12,2.2,6),M(0x6b7280)),x,y+1.1,z);return 4.3;},
  beam:(x,y,z,ry,len=8)=>{boxM(x,y+0.25,z,ry?1.5:len,0.5,ry?len:1.5,0xd93636);return 0.5;},
  water:(x,y,z)=>{deco(outline(new T.Mesh(cyl(1.6,1.6,2.4,16),M(0x9aa3ad)),0.04),x,y+3.4,z);deco(new T.Mesh(G('wtr',()=>new T.ConeGeometry(1.8,1,16)),M(0x7a828c)),x,y+5.1,z);
    for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]])deco(new T.Mesh(cyl(0.08,0.08,2.2,6),M(0x6b7280)),x+a,y+1.1,z+b);solid(x,y+3.4,z,3.2,2.4,3.2);return 4.6;},
  cloud:(x,y,z)=>{const g=new T.Group();for(let i=0;i<5;i++){const s=new T.Mesh(sph(rr(1.1,1.6),12,10),new T.MeshToonMaterial({color:0xffffff,gradientMap:AV.GRAD}));s.position.set(rr(-1.6,1.6),rr(-0.2,0.3),rr(-1,1));g.add(s);}deco(g,x,y+0.6,z);solid(x,y+0.6,z,4.2,1.2,3);return 1.2;},
  balloon:(x,y,z)=>{const c=rp([0xff5fa2,0xffd23f,0x5ec8ff,0x7dffa8,0xff8a1f]);deco(outline(new T.Mesh(sph(2.2,16,14),M(c)),0.05),x,y+5.4,z).scale.y=1.2;
    boxM(x,y+0.6,z,1.8,1.2,1.8,0x8a5a2b);for(const [a,b] of [[-0.8,-0.8],[0.8,-0.8],[-0.8,0.8],[0.8,0.8]])deco(new T.Mesh(cyl(0.03,0.03,2.6,4),M(0x6b4a2b)),x+a,y+2.5,z+b);return 1.2;},
  kite:(x,y,z,ry)=>{const c=rp([0xd93636,0x3f8bff,0xffc21a,0x2fd27a]);const m=boxM(x,y+0.1,z,3,0.2,3,c);m.m.rotation.y=Math.PI/4;return 0.2;},
  rock:(x,y,z)=>{const s=1.8;deco(outline(new T.Mesh(G('ast',()=>new T.DodecahedronGeometry(1,0)),M(0x8d8f99)),0.04),x,y+s*0.6,z).scale.set(s,s*0.6,s);solid(x,y+s*0.6,z,s*1.4,s*1.0,s*1.4);return s*1.1;},
  sat:(x,y,z,ry)=>{boxM(x,y+0.6,z,2.2,1.2,2.2,0xd9d4cb);for(const s of [-1,1])deco(outline(new T.Mesh(G('panel',()=>new T.BoxGeometry(2.6,0.1,1.4)),M(0x2f4a8a)),0.03),x+(ry?0:s*2.5),y+0.6,z+(ry?s*2.5:0)).rotation.y=ry?Math.PI/2:0;return 1.2;},
  star:(x,y,z)=>{deco(new T.Mesh(G('starO',()=>new T.OctahedronGeometry(1.2,0)),MB(0xffe066)),x,y+1.2,z);boxM(x,y+0.15,z,2,0.3,2,0xffc21a,{outline:false});return 0.3;},
  gold:(x,y,z)=>{boxM(x,y+0.25,z,3,0.5,3,0xffc21a);return 0.5;},
};
const TOPH={desk:1.1,book:0.7,books:1.8,locker:4,pencil:0.6,apple:2.05,globe:3.2,crate:2,car:1.9,cone:0.16,sign:4.3,beam:0.5,water:4.6,cloud:1.2,balloon:1.2,kite:0.2,rock:1.98,sat:1.2,star:0.3,gold:0.5};
const PATH=[];
const SECTIONS=[
  {name:'Schoolyard',until:22,props:['crate','car','sign','locker','books']},
  {name:'Classroom in the Sky',until:110,props:['desk','book','books','locker','pencil','apple','globe']},
  {name:'Flying City',until:230,props:['car','cone','sign','beam','water','crate']},
  {name:'Cloud Kingdom',until:350,props:['cloud','cloud','balloon','kite','beam']},
  {name:'Outer Space',until:470,props:['rock','sat','rock','star','beam']},
  {name:'Golden Stairs',until:520,props:['gold']},
];
let SUN_Y=0,sunMesh=null,startPos=null;
function buildCourse(){R=mulberry(20261222);
  // ground + Nelvin High
  const gnd=new T.Mesh(new T.BoxGeometry(400,2,400),M(0x7cc25a));gnd.position.y=-1;world.add(gnd);solid(0,-1,0,400,2,400);
  boxM(0,0.02,-6,60,0.04,20,0xb9b6ae,{outline:false});
  const sc=new T.Group();world.add(sc);sc.position.set(0,0,-30);
  const br=M(0xb5543a);const wall=new T.Mesh(new T.BoxGeometry(40,18,14),br);wall.position.y=9;sc.add(wall);outline(wall,0.05);solid(0,9,-30,40,18,14);
  for(let r=0;r<3;r++)for(let i=-7;i<=7;i++){const w=new T.Mesh(G('win',()=>new T.BoxGeometry(1.6,2,0.1)),M(0x9fd8ff));w.position.set(i*2.5,3+r*5,7.05);sc.add(w);}
  const sg=new T.Mesh(new T.PlaneGeometry(14,2.6),new T.MeshBasicMaterial({map:signTex('NELVIN HIGH','#1b3a7a','#ffd23f')}));sg.position.set(0,16,7.1);sc.add(sg);
  startPos={x:0,y:0.1,z:4};
  // a few starting steps up the front of the school: bus, bike rack, then ledges up the wall
  boxM(-12,1.3,-6,9,2.6,2.8,0xffc21a);boxM(-12,2.9,-6,8.6,0.6,2.6,0xffd23f);// bus
  boxM(-13,0.6,-18.5,2.6,1.2,2.6,0xb8784a);boxM(-10,1.3,-20.6,2.4,2.6,2.4,0xb8784a);
  const ledges=[[-6,4.2,-22.4],[-1,5.8,-22.4],[4,7.3,-22.4],[9,8.8,-22.4],[13,10.4,-22.4],[9,12,-22.4],[4,13.5,-22.4],[-1,15.1,-22.4],[-6,16.6,-22.4]];
  ledges.forEach(([x,y,z])=>boxM(x,y,z,3,0.5,1.8,0xe9e2d0));
  // roof is y=18 at z -37..-23; continue the climb from the roof
  let x=-6,y=18,z=-30,ang=0,dir=1;checkpoint(x,18,-30,0);
  let secIdx=1,cpEvery=40,nextCp=60,n=0;
  PATH.push({x,y,z,h:3});let prevS=solids.length;
  while(y<470){const sec=SECTIONS.find(s=>y<s.until)||SECTIONS[4];
    ang+=rr(-0.6,0.6)+dir*0.3;if(Math.hypot(x,z)>55)ang=Math.atan2(-z,-x)+rr(-0.5,0.5);
    const type=rp(sec.props);const rise=rr(0.75,1.3),top=y+rise,base=top-TOPH[type];let nx,nz,dist,tries=0;
    const blocked=(px,pz)=>{for(let k=0;k<prevS;k++){const s=solids[k];if(s.y1<top-4.5||s.y0>top+3.8)continue;const cx=clamp(px,s.x0,s.x1),cz=clamp(pz,s.z0,s.z1);if(Math.hypot(px-cx,pz-cz)<2.6)return true;}return false;};
    for(;;){dist=rr(3.2,4.0);nx=x+Math.cos(ang)*dist;nz=z+Math.sin(ang)*dist;const far=(type==='pencil'||type==='beam');const ex=nx+Math.cos(ang)*(far?8:0),ez=nz+Math.sin(ang)*(far?8:0);
      if(!(blocked(nx,nz)||blocked(ex,ez)||blocked((nx+ex)/2,(nz+ez)/2))||tries>40)break;tries++;ang+=(tries%2?1:-1)*0.35*tries;}
    const sBefore=solids.length;
    if(type==='pencil'||type==='beam'){const ax=Math.abs(Math.cos(ang))>=Math.abs(Math.sin(ang));const sg=ax?Math.sign(Math.cos(ang)):Math.sign(Math.sin(ang));const len=rr(6,8.5);
      const cx=nx+(ax?sg*len/2:0),cz=nz+(ax?0:sg*len/2);PROPS[type](cx,base,cz,!ax,len);PATH.push({x:nx,y:top,z:nz,h:0.3,long:true});x=cx+(ax?sg*len/2:0);z=cz+(ax?0:sg*len/2);}
    else{PROPS[type](nx,base,nz,R()<0.5);x=nx;z=nz;}
    y=top;PATH.push({x,y,z,type});prevS=sBefore;
    if(y>=nextCp&&!['cloud','beam','kite','pencil','cone','star'].includes(type)){checkpoint(x,y,z,checkpoints.length);nextCp+=cpEvery;}
    if(y>130&&R()<0.12){const mx=x+Math.cos(ang)*4.2,mz=z+Math.sin(ang)*4.2,my=y+0.9;const b=boxM(mx,my-0.25,mz,2.8,0.5,2.8,0x5ee0ff);b.mv={ax:-Math.sin(ang)*2.5,az:Math.cos(ang)*2.5,sp:rr(0.6,1.0),ph:R()*6,ox:mx,oz:mz};movers.push(b);x=mx;z=mz;y=my;PATH.push({x,y,z,type:'mover'});}
    if(R()<0.08)dir=-dir;}
  // golden stairs to the sun
  for(let i=0;i<10;i++){ang+=0.45;x+=Math.cos(ang)*3.2;z+=Math.sin(ang)*3.2;y+=1.15;PROPS.gold(x,y-0.5,z);PATH.push({x,y,z,type:'gold'});}
  checkpoint(x,y,z,checkpoints.length);
  const px=x+Math.cos(ang+0.45)*4.2,pz=z+Math.sin(ang+0.45)*4.2,ptop=y+1.1;SUN_Y=ptop+8.5;sunMesh=new T.Group();deco(sunMesh,px,SUN_Y,pz);PATH.push({x:px,y:ptop,z:pz,type:'sunpad'});
  add(sunMesh,new T.Mesh(sph(7,28,20),new T.MeshBasicMaterial({color:0xffd23f})));add(sunMesh,new T.Mesh(sph(9,24,16),new T.MeshBasicMaterial({color:0xffe9a0,transparent:true,opacity:0.35,depthWrite:false})));
  for(let i=0;i<12;i++){const r=new T.Mesh(G('ray',()=>new T.ConeGeometry(1.2,5,6)),new T.MeshBasicMaterial({color:0xffb21a}));const a=i/12*Math.PI*2;r.position.set(Math.cos(a)*10,Math.sin(a)*10,0);r.rotation.z=a-Math.PI/2;sunMesh.add(r);}
  // face
  const face=cvs(256,256,(c,w,h)=>{c.fillStyle='#1b1530';c.beginPath();c.arc(90,110,16,0,7);c.arc(166,110,16,0,7);c.fill();c.lineWidth=12;c.strokeStyle='#1b1530';c.beginPath();c.arc(128,140,50,0.2,Math.PI-0.2);c.stroke();});
  const fp=new T.Mesh(new T.PlaneGeometry(9,9),new T.MeshBasicMaterial({map:face,transparent:true}));fp.position.z=7.05;sunMesh.add(fp);sunMesh.userData.face=fp;
  // last golden pad right under the sun
  boxM(px,ptop-0.3,pz,6,0.6,6,0xffc21a);
  // decorations: distant buildings and stars
  for(let i=0;i<40;i++){const a=i/40*Math.PI*2,r=rr(110,170),h=rr(15,60);const b=new T.Mesh(new T.BoxGeometry(rr(8,16),h,rr(8,16)),M(rp([0x9aa3c8,0xb5a0d0,0x8fb0c8,0xc8b0a0])));b.position.set(Math.cos(a)*r,h/2,Math.sin(a)*r);world.add(b);}
  const sg2=new T.BufferGeometry();const pts=[];for(let i=0;i<900;i++){const a=Math.random()*Math.PI*2,r=rr(150,350),yy=rr(330,700);pts.push(Math.cos(a)*r,yy,Math.sin(a)*r);}sg2.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  world.add(new T.Points(sg2,new T.PointsMaterial({color:0xffffff,size:1.6})));}
function checkpoint(x,y,z,i){const g=new T.Group();g.position.set(x,y,z);add(g,new T.Mesh(cyl(0.06,0.06,2.2,6),M(0xdddddd))).position.y=1.1;
  const fl=add(g,new T.Mesh(G('flag',()=>new T.BoxGeometry(1,0.6,0.04)),M(0xff5fa2)));fl.position.set(0.5,1.9,0);world.add(g);checkpoints.push({x,y,z,g,fl,i});}

// ---------------- player ----------------
let me=null;const P={x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:Math.PI,ground:null,coyote:0,jumpBuf:0,ph:0,airT:0,maxY:0};
const RAD=0.4,HGT=1.8,GRAV=-26,JUMP=10.2,SPEED=6.6;
function makeMe(){const ch=AV.build(prof.av||AV.DEFAULT_AV,{});const g=new T.Group();g.add(ch.root);ch.root.scale.setScalar(0.62);scene.add(g);me={g,ch};}
function physics(dt,ix,iz,jumpPressed){
  if(jumpPressed)P.jumpBuf=0.14;P.jumpBuf-=dt;P.coyote-=dt;
  const ctrl=P.ground?1:0.55;const tvx=ix*SPEED,tvz=iz*SPEED;P.vx+=(tvx-P.vx)*Math.min(1,dt*12*ctrl);P.vz+=(tvz-P.vz)*Math.min(1,dt*12*ctrl);
  if(P.jumpBuf>0&&(P.ground||P.coyote>0)){P.vy=JUMP;P.ground=null;P.coyote=0;P.jumpBuf=0;sfx('jump');}
  P.vy=Math.max(-40,P.vy+GRAV*dt);
  // ride moving platforms
  if(P.ground&&P.ground.mv){P.x+=P.ground.dx||0;P.z+=P.ground.dz||0;}
  const prevY=P.y;P.x+=P.vx*dt;P.y+=P.vy*dt;P.z+=P.vz*dt;const was=P.ground;P.ground=null;
  for(const b of solids){if(P.x<b.x0-RAD||P.x>b.x1+RAD||P.z<b.z0-RAD||P.z>b.z1+RAD||P.y>b.y1+0.5||P.y+HGT<b.y0)continue;
    const cx=clamp(P.x,b.x0,b.x1),cz=clamp(P.z,b.z0,b.z1),dx=P.x-cx,dz=P.z-cz,d2=dx*dx+dz*dz;if(d2>=RAD*RAD)continue;
    if(P.vy<=0&&prevY>=b.y1-0.25&&P.y<=b.y1+0.02){P.y=b.y1;P.vy=0;P.ground=b;if(b.bouncy&&prevY-P.y>-1){}continue;}
    if(P.vy>0&&prevY+HGT<=b.y0+0.1){P.y=b.y0-HGT;P.vy=0;continue;}
    if(P.y>=b.y1-0.05)continue;
    if(d2>1e-8){const d=Math.sqrt(d2);P.x=cx+dx/d*RAD;P.z=cz+dz/d*RAD;}else{const o=[P.x-b.x0,b.x1-P.x,P.z-b.z0,b.z1-P.z];const m=Math.min(...o);if(m===o[0])P.x=b.x0-RAD;else if(m===o[1])P.x=b.x1+RAD;else if(m===o[2])P.z=b.z0-RAD;else P.z=b.z1+RAD;}}
  if(P.ground&&P.ground.bouncy&&!was){P.vy=7;P.ground=null;sfx('boing');}
  if(was&&!P.ground&&P.vy<=0)P.coyote=0.12;
  if(P.ground&&!was){if(P.airT>0.9){sfx('land');shake=Math.min(0.35,P.airT*0.15);}P.airT=0;}if(!P.ground)P.airT+=dt;
  if(P.ground&&P.airT===0&&fallFrom!=null&&fallFrom-P.y>25){SV.falls++;big('OUCH!','You fell '+Math.round(fallFrom-P.y)+' m',1.6);fallFrom=null;}
  if(P.ground)fallFrom=null;else if(P.vy<-14&&fallFrom==null)fallFrom=P.y;
  if(P.y<-20){P.x=startPos.x;P.y=startPos.y;P.z=startPos.z;P.vy=0;}}
let fallFrom=null,shake=0;

// ---------------- game flow ----------------
let started=false,running=false,finished=false,camYaw=0,camPitch=0.32,camDist=8,lastCp=0,nbT=0,saveT=0;
function ready(){buildCourse();makeMe();$('loading').style.display='none';loadBoard();
  const cp=checkpoints[SV.cp]||null;$('startCont').hidden=!(SV.cp>0||SV.elapsed>0);$('startInfo').textContent=SV.best?'Your best: '+fmtT(SV.best):'Climb from Nelvin High all the way up to the sun!';
  placeAt(SV.cp>0&&cp?cp:null);show('start');started=true;}
function placeAt(cp){if(cp){P.x=cp.x;P.y=cp.y+0.1;P.z=cp.z;}else{P.x=startPos.x;P.y=startPos.y;P.z=startPos.z;}P.vx=P.vy=P.vz=0;P.ground=null;}
function begin(fresh){initAudio();if(fresh){SV.cp=0;SV.elapsed=0;camYaw=0;camPitch=0.32;}lastCp=SV.cp;placeAt(SV.cp>0?checkpoints[SV.cp]:null);running=true;finished=false;show('');fullscreen();if(!isTouch)lockPointer();big(fresh?'GO!':'KEEP CLIMBING!','',1.2);sfx('go');}
$('startNew').onclick=()=>begin(true);$('startCont').onclick=()=>begin(false);
$('cpBtn').onclick=e=>{e.stopPropagation();if(!running)return;placeAt(SV.cp>0?checkpoints[SV.cp]:null);sfx('pop');toast('Back to your last flag 🚩');};
$('boardBtn').onclick=e=>{e.stopPropagation();unlockPointer();loadBoard();show('boardP');};$('boardBack').onclick=()=>{show(running?'':'start');if(running&&!isTouch)lockPointer();};
$('againBtn').onclick=()=>{show('start');$('startCont').hidden=true;placeAt(null);running=false;};
function finish(){if(finished)return;finished=true;running=false;const t=SV.elapsed;sfx('win');unlockPointer();
  SV.wins++;const pb=!SV.best||t<SV.best;if(pb)SV.best=t;SV.cp=0;SV.elapsed=0;saveNow();addNB(5);
  $('winT').textContent='YOU REACHED THE SUN! ☀️';$('winS').textContent='Time: '+fmtT(t)+(pb?'  🏆 New personal best!':'  · Best: '+fmtT(SV.best));$('winX').textContent='+5 N Bucks for making it to the top!';
  show('win');submitTime(t);}
function step(dt){if(!started)return;
  if(running){SV.elapsed+=dt;const fx=-Math.sin(camYaw),fz=-Math.cos(camYaw),rx=Math.cos(camYaw),rz=-Math.sin(camYaw);let ix=fx*inp.f+rx*inp.s,iz=fz*inp.f+rz*inp.s;const l=Math.hypot(ix,iz);if(l>1){ix/=l;iz/=l;}
    const jp=inp.jumpQ;inp.jumpQ=false;physics(dt,ix,iz,jp||(inp.jumpHeld&&P.ground&&P.jumpBuf>-0.05&&false));
    for(const c of checkpoints)if(c.i>SV.cp&&Math.abs(P.x-c.x)<1.8&&Math.abs(P.z-c.z)<1.8&&Math.abs(P.y-c.y)<1.5){SV.cp=c.i;c.fl.material=MB(0x7dffa8);sfx('cp');big('CHECKPOINT!',Math.round(c.y)+' m up',1.4);saveNow();}
    if(sunMesh&&Math.hypot(P.x-sunMesh.position.x,P.y+1-sunMesh.position.y,P.z-sunMesh.position.z)<10)finish();
    if(P.ground&&P.y>=SUN_Y-9&&Math.hypot(P.x-sunMesh.position.x,P.z-sunMesh.position.z)<3.2)finish();
    nbT+=dt;if(nbT>=60){nbT-=60;addNB(1);toast('+1 N Buck for playing!');}saveT-=dt;if(saveT<=0){saveT=15;saveNow();}}
  for(const b of movers){const t=performance.now()/1000;const k=Math.sin(t*b.mv.sp+b.mv.ph);const nx=b.mv.ox+b.mv.ax*k,nz=b.mv.oz+b.mv.az*k;b.dx=nx-b.cx;b.dz=nz-b.cz;b.cx=nx;b.cz=nz;b.x0=nx-b.w/2;b.x1=nx+b.w/2;b.z0=nz-b.d/2;b.z1=nz+b.d/2;b.m.position.x=nx;b.m.position.z=nz;}
  // avatar
  const hs=Math.hypot(P.vx,P.vz);if(hs>0.4)P.yaw=angLerp(P.yaw,Math.atan2(-P.vx,-P.vz),Math.min(1,dt*12));P.ph+=dt*(3+hs*1.7);
  let pose;if(!P.ground){pose=P.vy>0?POSE_JUMP:POSE_FALL;}else pose=poseRun(P.ph,hs);
  AV.applyPose(me.ch,pose,1-Math.exp(-dt*14));me.ch.root.scale.setScalar(0.62);me.g.position.set(P.x,P.y,P.z);me.g.rotation.y=P.yaw;
  // sky + sun
  const sk=skyAt(P.y);scene.background=sk;scene.fog.color.copy(sk);hemi.intensity=P.y>380&&P.y<480?0.6:0.75;
  if(sunMesh){sunMesh.rotation.z+=dt*0.15;sunMesh.userData.face.rotation.z=-sunMesh.rotation.z;sunMesh.lookAt(camera.position.x,sunMesh.position.y,camera.position.z);}
  for(const c of checkpoints)c.fl.rotation.y=Math.sin(performance.now()/300+c.i)*0.3;
  hud();}
function poseRun(ph,sp){const s=Math.sin(ph),c=Math.cos(ph),k=Math.min(1,sp/5.5);if(k<0.08)return AV.poseIdle(performance.now()/1000);
  return {hipL:s*0.9*k,hipR:-s*0.9*k,knL:-(0.2+Math.max(0,c)*1.25*k),knR:-(0.2+Math.max(0,-c)*1.25*k),shLx:-s*0.9*k,shRx:s*0.9*k,shLz:-0.2,shRz:0.2,elL:0.9,elR:0.9,bx:-0.14*k,by:0.95+Math.abs(c)*0.07*k,bry:s*0.1*k,bz:0,hx:0.1,sx:0,sy:0.7};}
const POSE_JUMP={hipL:0.9,hipR:-0.1,knL:-1.3,knR:-0.3,shLx:2.4,shRx:-0.4,shLz:-0.4,shRz:0.6,elL:0.4,elR:0.5,bx:-0.1,by:0.95,bry:0,bz:0,hx:0,sx:0,sy:0.7};
const POSE_FALL={hipL:0.4,hipR:0.2,knL:-0.6,knR:-0.4,shLx:2.6,shRx:2.6,shLz:-1.0,shRz:1.0,elL:0.3,elR:0.3,bx:0.1,by:0.95,bry:0,bz:0,hx:-0.3,sx:0,sy:0.7};
// camera with simple anti-clipping against solids
function updateCamera(dt){const ty=P.y+1.4;const cp=Math.cos(camPitch),sp=Math.sin(camPitch);let d=camDist;
  const dx=Math.sin(camYaw)*cp,dy=sp,dz=Math.cos(camYaw)*cp;
  for(let t=0.6;t<camDist;t+=0.4){const x=P.x+dx*t,y=ty+dy*t,z=P.z+dz*t;if(solids.some(b=>b.w<300&&x>b.x0&&x<b.x1&&y>b.y0&&y<b.y1&&z>b.z0&&z<b.z1)){d=Math.max(1.2,t-0.4);break;}}
  camera.position.set(P.x+dx*d,ty+dy*d,P.z+dz*d);if(shake>0){camera.position.y+=(Math.random()-0.5)*shake;shake=Math.max(0,shake-dt*1.5);}camera.lookAt(P.x,ty,P.z);}

// ---------------- HUD ----------------
function show(id){for(const s of ['start','win','boardP'])$(s).classList.toggle('show',s===id);$('hud').classList.toggle('show',running);$('touchUI').classList.toggle('show',isTouch&&running);}
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('show'),2200);}
function big(t,s,d){$('bigT').textContent=t;$('bigS').textContent=s||'';const b=$('big');b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop');clearTimeout(big.h);big.h=setTimeout(()=>b.classList.remove('pop'),(d||1.5)*1000);}
let lastSec='';
function hud(){if(!running)return;$('time').textContent=fmtT(SV.elapsed);const k=clamp(P.y/(SUN_Y||1),0,1);$('hFill').style.height=(k*100)+'%';$('hTxt').textContent=Math.max(0,Math.round(P.y))+' m';$('hMe').style.bottom=(k*100)+'%';
  const sec=(SECTIONS.find(s=>P.y<s.until)||SECTIONS[5]).name;if(sec!==lastSec){lastSec=sec;$('secTxt').textContent=sec;if(P.y>20)big(sec.toUpperCase(),'',1.6);}}

// ---------------- input ----------------
const inp={f:0,s:0,jumpQ:false,jumpHeld:false};const isTouch=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;let locked=false;const canvas=$('c');
function fullscreen(){try{const d=document.documentElement;const r=(d.requestFullscreen||d.webkitRequestFullscreen||(()=>{})).call(d);if(r&&r.catch)r.catch(()=>{});}catch(e){}}
function lockPointer(){try{const r=canvas.requestPointerLock&&canvas.requestPointerLock();if(r&&r.catch)r.catch(()=>{});}catch(e){}}
function unlockPointer(){try{if(document.pointerLockElement)document.exitPointerLock();}catch(e){}}
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===canvas;$('lockHint').classList.toggle('show',!locked&&!isTouch&&running);});
canvas.addEventListener('mousedown',()=>{if(!isTouch&&running&&!locked)lockPointer();});
addEventListener('mousemove',e=>{if(!locked)return;camYaw-=e.movementX*0.0028;camPitch=clamp(camPitch+e.movementY*0.0028,-0.5,1.35);});
addEventListener('wheel',e=>{camDist=clamp(camDist+e.deltaY*0.01,4,16);},{passive:true});
const keys={};const km=()=>{inp.f=(keys.w?1:0)-(keys.s?1:0);inp.s=(keys.d?1:0)-(keys.a?1:0);};
addEventListener('keydown',e=>{const k=e.key.toLowerCase();const map={w:'w',arrowup:'w',s:'s',arrowdown:'s',a:'a',arrowleft:'a',d:'d',arrowright:'d'};if(map[k]){keys[map[k]]=true;km();e.preventDefault();}
  if(k===' '&&!e.repeat){inp.jumpQ=true;inp.jumpHeld=true;e.preventDefault();}if(k==='r'&&running)$('cpBtn').click();});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();const map={w:'w',arrowup:'w',s:'s',arrowdown:'s',a:'a',arrowleft:'a',d:'d',arrowright:'d'};if(map[k]){keys[map[k]]=false;km();}if(k===' ')inp.jumpHeld=false;});
// touch: left half = joystick, right half = drag to look, JUMP button
let joy=null,look=null;const jb=$('joyBase'),jk=$('joyKnob');
$('joyZone').addEventListener('pointerdown',e=>{initAudio();joy={id:e.pointerId,x:e.clientX,y:e.clientY};jb.style.left=e.clientX+'px';jb.style.top=e.clientY+'px';jb.classList.add('on');e.preventDefault();});
$('lookZone').addEventListener('pointerdown',e=>{look={id:e.pointerId,x:e.clientX,y:e.clientY};e.preventDefault();});
addEventListener('pointermove',e=>{if(joy&&e.pointerId===joy.id){let dx=e.clientX-joy.x,dy=e.clientY-joy.y;const l=Math.hypot(dx,dy),mx=55;if(l>mx){dx=dx/l*mx;dy=dy/l*mx;}jk.style.transform=`translate(${dx}px,${dy}px)`;inp.s=dx/mx;inp.f=-dy/mx;}
  if(look&&e.pointerId===look.id){camYaw-=(e.clientX-look.x)*0.007;camPitch=clamp(camPitch+(e.clientY-look.y)*0.006,-0.5,1.35);look.x=e.clientX;look.y=e.clientY;}});
const tEnd=e=>{if(joy&&e.pointerId===joy.id){joy=null;inp.f=inp.s=0;jk.style.transform='';jb.classList.remove('on');}if(look&&e.pointerId===look.id)look=null;};addEventListener('pointerup',tEnd);addEventListener('pointercancel',tEnd);
$('jumpBtn').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();inp.jumpQ=true;inp.jumpHeld=true;});$('jumpBtn').addEventListener('pointerup',()=>{inp.jumpHeld=false;});
$('nBtn').onclick=()=>{unlockPointer();$('leave').classList.add('show');};$('leaveNo').onclick=()=>$('leave').classList.remove('show');$('leaveYes').onclick=()=>{saveNow();try{if(document.fullscreenElement)document.exitFullscreen();}catch(e){}location.href=HUB;};
addEventListener('beforeunload',()=>{if(started)saveNow();});document.addEventListener('visibilitychange',()=>{if(document.hidden&&started)saveNow();});

// ---------------- audio ----------------
let ac=null,master=null;
function initAudio(){if(ac){if(ac.state==='suspended')ac.resume();return;}try{ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=0.45;master.connect(ac.destination);music();}catch(e){ac=null;}}
function tone(f,d,type,v,f2,when){if(!ac)return;const t=when||ac.currentTime;const o=ac.createOscillator(),g=ac.createGain();o.type=type||'square';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(0.0008,t+d);o.connect(g);g.connect(master);o.start(t);o.stop(t+d+0.05);}
function sfx(n){if(!ac)return;const t=ac.currentTime;try{({jump(){tone(420,0.12,'square',0.05,700);},land(){tone(120,0.12,'sine',0.2,60);},boing(){tone(260,0.3,'sine',0.12,780);},cp(){[660,880,1320].forEach((f,i)=>tone(f,0.14,'triangle',0.08,null,t+i*0.07));},
  pop(){tone(900,0.08,'square',0.05,500);},go(){[523,784].forEach((f,i)=>tone(f,0.16,'square',0.07,null,t+i*0.12));},win(){[523,659,784,1047,1319,1568].forEach((f,i)=>tone(f,0.25,'square',0.08,null,t+i*0.12));}})[n]();}catch(e){}}
function music(){const notes=[62,66,69,74,73,69,66,64];let i=0,next=ac.currentTime+0.1;setInterval(()=>{while(next<ac.currentTime+0.2){const n=notes[i%notes.length]+(Math.floor(i/16)%2?5:0);tone(440*Math.pow(2,(n-69)/12),0.3,'triangle',0.022,null,next);if(i%4===0)tone(440*Math.pow(2,(n-24-69)/12),0.5,'sine',0.045,null,next);next+=0.32;i++;}},60);}

// ---------------- loop ----------------
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?80:65;camera.updateProjectionMatrix();}addEventListener('resize',resize);resize();
let last=performance.now();function frame(now){requestAnimationFrame(frame);let dt=(now-last)/1000;last=now;if(dt>0.05)dt=0.05;if(dt<0)dt=0;step(dt);if(started)updateCamera(dt);renderer.render(scene,camera);}
window.__nup={PATH,step,P,inp,get SV(){return SV;},checkpoints,get sun(){return sunMesh;},begin,render:()=>{updateCamera(0.016);renderer.render(scene,camera);},setCam:(y,p)=>{camYaw=y;camPitch=p;},solids,finish};
initAccount().catch(()=>toast('Couldn\'t connect. Check your internet and refresh.'));
requestAnimationFrame(frame);
})();
