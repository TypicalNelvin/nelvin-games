// =====================================================================
//  NELVIN RACERS — shared engine for "Bike Edition" and "Car Edition"
//  window.NR_MODE = 'bike' | 'car'  (set by each game's index.html)
//  Track physics run in track space: s = distance along the track, d = sideways offset (+ = left),
//  psi = heading relative to the track. 1 unit = 1 meter.
// =====================================================================
(function(){
'use strict';
const T=THREE,AV=window.NG_AVATAR;const $=id=>document.getElementById(id);
const MODE=window.NR_MODE==='car'?'car':'bike',BIKE=MODE==='bike',GID=BIKE?'bikes':'cars';
const Q=new URLSearchParams(location.search);const DEMO=Q.has('demo'),AUTO=Q.has('auto');
const HUB=new URL('../',location.href).href;
const M=AV.M,MB=AV.MB,G=AV.G,outline=AV.outline,mesh=AV.mesh;
const add=(p,m)=>{p.add(m);return m;};
const rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[(Math.random()*a.length)|0],clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,k)=>a+(b-a)*k;
const box=(w,h,d)=>G('b'+w+'_'+h+'_'+d,()=>new T.BoxGeometry(w,h,d));
const cyl=(a,b,h,s=16)=>G('c'+[a,b,h,s],()=>new T.CylinderGeometry(a,b,h,s));
const sph=(r,w=14,h=10)=>G('s'+[r,w,h],()=>new T.SphereGeometry(r,w,h));
const wrapA=a=>{while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;return a;};
function cvs(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.anisotropy=4;return t;}
const hx=n=>'#'+(n>>>0).toString(16).padStart(6,'0');
const MPH=2.237;
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

// ---------------- vehicles ----------------
const NAMES=BIKE?['Scoot 125','Street Hopper 250','Sprint 400','Blaze 500','Comet 600','Thunder 750','Razor 900','Storm 1000','Phantom RR','Nelvin Hyperion']
                :['Nelvin Hatch','City Cruiser','Sport Coupe','Muscle Beast','Rally Storm','Turbo Falcon','Grand Tourer','Track Demon','Hyper Arrow','Nelvin Zenith'];
const PRICES=[0,1500,4000,8000,14000,22000,33000,48000,68000,95000];
const TOPMPH=BIKE?[88,100,112,124,136,148,160,172,185,200]:[90,102,114,126,138,150,162,175,188,205];
const ACC=BIKE?[5.4,6.2,7.0,7.8,8.6,9.4,10.2,11.0,11.8,12.8]:[4.8,5.6,6.4,7.2,8.0,8.8,9.6,10.4,11.2,12.2];
const COLS=[0x3f8bff,0x2fd27a,0xff8a1f,0xd93636,0x8a5ad9,0x111827,0xffc21a,0x0e9aa7,0xe0457b,0xffd23f];
const VEH=NAMES.map((n,i)=>({i,n,price:PRICES[i],top:TOPMPH[i]/MPH,acc:ACC[i],grip:(BIKE?10.2:11.8)+i*0.3,col:COLS[i]}));
const BRAKE=BIKE?13.5:15,HALFW=BIKE?0.55:1.0,VLEN=BIKE?2.2:4.4;
const LAPS=5,PAY=[4000,3000,2200,1700,1300,1000,800,600,450,300],MAXP=10;
const AI_NAMES=['Speedy Sam','Turbo Tia','Max Throttle','Zoom Zoe','Rocket Ray','Nitro Nia','Dash Dante','Blaze Bella','Kirk Clutch','Vroom Vee','Gear Gabe','Skid Sky','Apex Ava','Lightning Lou','Drift Dee'];

// ---------------- tracks ----------------
const S13=a=>a.map(([x,z])=>[x*1.3,z*1.3]);
const TRACKS=[
 {id:'speedway',name:'Nelvin Speedway',desc:'Long fast straights, a tight chicane',mult:1,W:BIKE?13:15,
  pts:S13([[0,0],[250,0],[480,0],[600,-40],[650,-150],[610,-260],[500,-300],[380,-290],[320,-250],[260,-290],[140,-300],[-60,-300],[-200,-300],[-320,-280],[-400,-200],[-410,-90],[-350,-20],[-200,0]]),
  sky:['#2f7be0','#a9dcff','#e8f6ff'],ground:0x58b04a,fog:0xcfe9ff},
 {id:'downtown',name:'Downtown Circuit',desc:'City streets with sharp corners',mult:1.15,W:BIKE?12:14,
  pts:S13([[0,0],[200,0],[300,0],[330,-30],[330,-160],[360,-190],[500,-190],[530,-220],[530,-380],[500,-410],[300,-410],[260,-380],[230,-300],[190,-270],[60,-270],[20,-300],[-20,-380],[-60,-410],[-220,-410],[-250,-380],[-250,-260],[-220,-230],[-140,-200],[-120,-150],[-160,-90],[-170,-30],[-130,0]]),
  sky:['#3a6fd0','#b9d6f2','#f3e9dc'],ground:0x8d8f94,fog:0xd8dde6},
 {id:'canyon',name:'Canyon Rush',desc:'Hills and sweeping desert turns',mult:1.3,W:BIKE?13:15,
  pts:S13([[0,0],[180,10],[320,-30],[420,-120],[470,-260],[560,-380],[700,-420],[800,-350],[780,-220],[680,-150],[640,-40],[700,90],[650,220],[500,260],[360,200],[240,250],[100,320],[-60,300],[-180,200],[-200,60],[-120,0]]),
  h:[0,3,8,14,20,16,10,14,22,28,20,12,6,2,6,14,12,6,2,-1,0],
  sky:['#2a64c8','#f2c79a','#ffe8c8'],ground:0xd99a5b,fog:0xf3d1aa},
];

// ---------------- save ----------------
let prof={name:'Player',nb:0,av:AV.DEFAULT_AV};let fb=null,userRef=null;
const NEW=()=>({cash:0,owned:[0],sel:0,track:0,best:{},wins:0,races:0,autoGas:null});
let SV=NEW();
function loadSave(d){SV=Object.assign(NEW(),d||{});if(!Array.isArray(SV.owned)||!SV.owned.length)SV.owned=[0];if(!SV.owned.includes(SV.sel))SV.sel=0;SV.track=clamp(SV.track|0,0,2);if(typeof SV.best!=='object'||!SV.best)SV.best={};}
const LSK=BIKE?'nrb_save':'nrc_save';
function saveNow(){const d=JSON.parse(JSON.stringify(SV));if(DEMO||!userRef){try{localStorage.setItem(LSK,JSON.stringify(d));}catch(e){}return;}fb.F.setDoc(userRef,{[GID]:d},{merge:true}).catch(()=>{});}
async function initAccount(){
  if(DEMO){prof={name:'Nelvin',nb:9,av:AV.DEFAULT_AV};try{loadSave(JSON.parse(localStorage.getItem(LSK)||'null'));}catch(e){}ready();return;}
  const base='https://www.gstatic.com/firebasejs/10.12.2/';
  const [A,Au,F]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
  const app=A.initializeApp({apiKey:"AIzaSyD-8JjmOMX7tpdKqsgCJc8B_Gdi0TzYqpA",authDomain:"nelvin-f41a5.firebaseapp.com",projectId:"nelvin-f41a5",
    storageBucket:"nelvin-f41a5.firebasestorage.app",messagingSenderId:"691809038225",appId:"1:691809038225:web:910d821dfafbedeaa3f430"});
  const auth=Au.getAuth(app),fs=F.getFirestore(app);fb={Au,F,auth,fs};let loaded=false;
  Au.onAuthStateChanged(auth,u=>{if(!u){location.replace(HUB+'?next='+GID);return;}userRef=F.doc(fs,'users',u.uid);
    if(!window.__hb){window.__hb=1;const go=()=>{if(!document.hidden)F.setDoc(F.doc(fs,'presence',u.uid),{game:GID,t:Date.now()}).catch(()=>{});};go();setInterval(go,45000);}
    F.onSnapshot(userRef,s=>{if(!s.exists())return;const d=s.data();prof=Object.assign({name:u.displayName||'Player'},d);$('nbN').textContent=Math.max(0,prof.nb|0);if(!loaded){loaded=true;loadSave(d[GID]);ready();}},()=>toast('Couldn\'t load your save.'));});}
function addNB(n){if(DEMO){prof.nb+=n;$('nbN').textContent=prof.nb;return;}if(userRef)fb.F.setDoc(userRef,{nb:fb.F.increment(n)},{merge:true}).catch(()=>{});}

// ---------------- renderer ----------------
let renderer;try{renderer=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});}catch(e){$('err').style.display='grid';return;}
const isTouch=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;
renderer.setPixelRatio(Math.min(devicePixelRatio||1,isTouch?1.25:1.5));
const scene=new T.Scene();const camera=new T.PerspectiveCamera(72,1,0.05,2400);camera.rotation.order='YXZ';
scene.add(new T.HemisphereLight(0xffffff,0x7a6a58,0.85));const sunL=new T.DirectionalLight(0xfff2dd,0.55);sunL.position.set(-300,500,200);scene.add(sunL);
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}addEventListener('resize',resize);resize();

// ---------------- geometry helpers ----------------
function mergeGeos(list){let pa=[],na=[],ia=[],off=0;for(const g0 of list){const g=g0.index?g0:g0;const p=g.attributes.position.array,n=g.attributes.normal.array;pa.push(...p);na.push(...n);
    if(g.index)ia.push(...Array.from(g.index.array,i=>i+off));else for(let i=0;i<p.length/3;i++)ia.push(i+off);off+=p.length/3;}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pa,3));g.setAttribute('normal',new T.Float32BufferAttribute(na,3));g.setIndex(ia);return g;}
// merge every non-moving mesh under root into one mesh per material (far fewer draw calls)
function bake(root,skip){root.updateMatrixWorld(true);const inv=new T.Matrix4().copy(root.matrixWorld).invert();const groups=new Map();const rm=[];const mtx=new T.Matrix4();
  root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||Array.isArray(o.material))return;for(let q=o;q&&q!==root;q=q.parent)if(skip&&skip.has(q))return;
    const geo=o.geometry;if(!geo.attributes.normal||geo.attributes.color)return;const g2=geo.index?geo.toNonIndexed():geo.clone();g2.applyMatrix4(mtx.multiplyMatrices(inv,o.matrixWorld));
    const key=o.material.uuid;let e=groups.get(key);if(!e)groups.set(key,e={mat:o.material,list:[]});e.list.push(g2);rm.push(o);});
  for(const o of rm)if(o.parent)o.parent.remove(o);
  for(const {mat,list} of groups.values()){const uv=list.every(g=>g.attributes.uv);let n=0;for(const g of list)n+=g.attributes.position.count;
    const P=new Float32Array(n*3),Nn=new Float32Array(n*3),U=uv?new Float32Array(n*2):null;let o=0;
    for(const g of list){P.set(g.attributes.position.array,o*3);Nn.set(g.attributes.normal.array,o*3);if(U)U.set(g.attributes.uv.array,o*2);o+=g.attributes.position.count;g.dispose();}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(Nn,3));if(U)g.setAttribute('uv',new T.BufferAttribute(U,2));
    g.computeBoundingSphere();const m=new T.Mesh(g,mat);root.add(m);}
  return root;}
const toon=c=>new T.MeshToonMaterial({color:c==null?0xffffff:c,gradientMap:AV.GRAD});

// ---------------- track building ----------------
const TKC={};let TK=null;
function buildTrack(ti){if(TKC[ti])return TKC[ti];const def=TRACKS[ti];const W=def.W,HW=W/2,WALL=HW+3;
  const pts=def.pts.map(([x,z],i)=>new T.Vector3(x,def.h?def.h[i]:0,z));
  const curve=new T.CatmullRomCurve3(pts,true,'centripetal');const L=curve.getLength();const N=Math.round(L/2);const ds=L/N;const sp=curve.getSpacedPoints(N);
  const X=new Float32Array(N),Y=new Float32Array(N),Z=new Float32Array(N),TX=new Float32Array(N),TZ=new Float32Array(N),NX=new Float32Array(N),NZ=new Float32Array(N),TH=new Float32Array(N),SL=new Float32Array(N);
  for(let i=0;i<N;i++){X[i]=sp[i].x;Y[i]=sp[i].y;Z[i]=sp[i].z;}
  for(let i=0;i<N;i++){const a=(i-1+N)%N,b=(i+1)%N;let tx=X[b]-X[a],tz=Z[b]-Z[a];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;TX[i]=tx;TZ[i]=tz;NX[i]=tz;NZ[i]=-tx;TH[i]=Math.atan2(tz,tx);SL[i]=(Y[b]-Y[a])/(2*ds);}
  const K0=new Float32Array(N);for(let i=0;i<N;i++){const a=(i-2+N)%N,b=(i+2)%N;K0[i]=-wrapA(TH[b]-TH[a])/(4*ds);}
  const sm=(src,r)=>{const o=new Float32Array(N);let acc=0;for(let j=-r;j<=r;j++)acc+=src[(j+N)%N];for(let i=0;i<N;i++){o[i]=acc/(2*r+1);acc+=src[(i+r+1)%N]-src[(i-r+N)%N];}return o;};
  const K=sm(K0,6);const KL=sm(K0,22);
  // racing line: inside of corners, eased in and out
  const LINE0=new Float32Array(N);for(let i=0;i<N;i++)LINE0[i]=clamp(KL[i]*110,-1,1)*(HW-1.6);const LINE=sm(LINE0,25);
  // corner speed profile for grip=1 with braking
  const beta=BRAKE/((BIKE?10.2:11.8)+1.3)*0.92;const PROF=new Float32Array(N);for(let i=0;i<N;i++)PROF[i]=Math.min(60,Math.sqrt(1/Math.max(Math.abs(K[i])*0.92,1e-5)));
  for(let pass=0;pass<3;pass++)for(let i=N-1;i>=0;i--){const nx=PROF[(i+1)%N];PROF[i]=Math.min(PROF[i],Math.sqrt(nx*nx+2*beta*ds));}
  const tk={ti,def,W,HW,WALL,L,N,ds,X,Y,Z,TX,TZ,NX,NZ,TH,SL,K,LINE,PROF,g:new T.Group(),stands:[],lights:[]};
  // spatial hash of samples (for scenery placement and the ground)
  const CELL=40,HS=new Map();for(let i=0;i<N;i+=2){const k=Math.floor(X[i]/CELL)+','+Math.floor(Z[i]/CELL);let a=HS.get(k);if(!a)HS.set(k,a=[]);a.push(i);}
  tk.near=(x,z,maxR=120)=>{const cx=Math.floor(x/CELL),cz=Math.floor(z/CELL),r=Math.ceil(maxR/CELL);let best=1e9,bi=-1;
    for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){const arr=HS.get((cx+a)+','+(cz+b));if(!arr)continue;for(const i of arr){const d=(X[i]-x)**2+(Z[i]-z)**2;if(d<best){best=d;bi=i;}}}return {d:Math.sqrt(best),i:bi};};
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<N;i++){x0=Math.min(x0,X[i]);x1=Math.max(x1,X[i]);z0=Math.min(z0,Z[i]);z1=Math.max(z1,Z[i]);}tk.bb={x0,x1,z0,z1};
  const g=tk.g;scene.add(g);
  // ribbon helper
  function ribbon(o0,o1,y0,y1,mat,vs,filt){if(y0===y1){mat.polygonOffset=true;mat.polygonOffsetFactor=-2;mat.polygonOffsetUnits=-2;}const pos=[],uv=[],idx=[];for(let j=0;j<=N;j++){const i=j%N,s=j*ds;
      pos.push(X[i]+NX[i]*o0,Y[i]+y0,Z[i]+NZ[i]*o0,X[i]+NX[i]*o1,Y[i]+y1,Z[i]+NZ[i]*o1);uv.push(0,s/vs,1,s/vs);
      if(j<N&&(!filt||filt(i))){const a=j*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
    const m=new T.Mesh(geo,mat);g.add(m);return m;}
  const asphalt=cvs(256,512,(x,w,h)=>{x.fillStyle='#4a4d55';x.fillRect(0,0,w,h);for(let i=0;i<5000;i++){const v=60+Math.random()*40|0;x.fillStyle=`rgba(${v},${v},${v+6},0.5)`;x.fillRect(Math.random()*w,Math.random()*h,2,2);}
    x.fillStyle='#f4f4f4';x.fillRect(6,0,10,h);x.fillRect(w-16,0,10,h);x.fillStyle='rgba(30,30,34,0.25)';x.fillRect(w*0.3,0,w*0.4,h);});
  asphalt.wrapS=asphalt.wrapT=T.RepeatWrapping;
  ribbon(HW,-HW,0.03,0.03,new T.MeshLambertMaterial({map:asphalt}),24);
  const curbT=cvs(64,128,(x,w,h)=>{x.fillStyle='#e8e8e8';x.fillRect(0,0,w,h);x.fillStyle='#d93636';x.fillRect(0,0,w,h/2);});curbT.wrapT=T.RepeatWrapping;
  const curbM=new T.MeshLambertMaterial({map:curbT});const corner=i=>{for(let k=-20;k<=20;k+=4)if(Math.abs(K[(i+k+N)%N])>1/320)return true;return false;};
  ribbon(HW+1.3,HW,0.06,0.06,curbM,4,corner);ribbon(-HW,-HW-1.3,0.06,0.06,curbM,4,corner);
  const apronC=def.id==='downtown'?0x9a9ca3:def.id==='canyon'?0xc8946a:0x6d9c5a;
  ribbon(WALL,HW,0.02,0.02,new T.MeshLambertMaterial({color:apronC}),10);ribbon(-HW,-WALL,0.02,0.02,new T.MeshLambertMaterial({color:apronC}),10);
  const wallT=cvs(512,64,(x,w,h)=>{const segs=[['NELVIN RACERS','#d93636','#fff'],['N BUCKS','#1b1530','#ffd23f'],['NELVIN GAMES','#3f8bff','#fff'],['GO FAST!','#ffd23f','#1b1530']];
    segs.forEach(([t,bg,fg],k)=>{x.fillStyle=bg;x.fillRect(k*128,0,128,h);x.fillStyle=fg;x.font='bold 22px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(t,k*128+64,h/2+1);});});
  wallT.wrapS=wallT.wrapT=T.RepeatWrapping;const wallM=new T.MeshLambertMaterial({map:wallT,side:T.DoubleSide});
  const wm1=ribbon(WALL,WALL,0,1.15,wallM,40),wm2=ribbon(-WALL,-WALL,0,1.15,wallM,40);
  for(const w of [wm1,wm2]){const a=w.geometry.attributes.uv;for(let i=0;i<a.count;i++){const v=a.getY(i);a.setXY(i,v,i%2);}a.needsUpdate=true;}
  ribbon(WALL+0.25,WALL,1.15,1.15,new T.MeshLambertMaterial({color:0xe8e8e8}),10);ribbon(-WALL,-WALL-0.25,1.15,1.15,new T.MeshLambertMaterial({color:0xe8e8e8}),10);
  // start / finish line + grid boxes
  const chk=cvs(128,32,(x,w,h)=>{for(let i=0;i<16;i++)for(let j=0;j<4;j++){x.fillStyle=(i+j)%2?'#111':'#fff';x.fillRect(i*8,j*8,8,8);}});
  const sl=new T.Mesh(new T.PlaneGeometry(W,2.4),new T.MeshBasicMaterial({map:chk}));sl.rotation.x=-Math.PI/2;sl.rotation.z=-TH[0]-Math.PI/2;sl.position.set(X[0],Y[0]+0.05,Z[0]);g.add(sl);
  const gate=add(g,new T.Group());gate.position.set(X[0],Y[0],Z[0]);gate.rotation.y=-TH[0]-Math.PI/2;
  for(const s of [-1,1])add(gate,outline(mesh(box(1,9,1),M(0x2b2b33),s*(WALL+0.6),4.5,0),0.03));
  add(gate,outline(mesh(box(2*WALL+2.2,2.2,1),M(0x1b1530),0,9,0),0.03));
  const gs=new T.Mesh(new T.PlaneGeometry(2*WALL,1.8),new T.MeshBasicMaterial({map:cvs(512,64,(x,w,h)=>{x.fillStyle='#1b1530';x.fillRect(0,0,w,h);x.fillStyle='#ffd23f';x.font='bold 40px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(BIKE?'NELVIN RACERS · BIKE EDITION':'NELVIN RACERS · CAR EDITION',w/2,h/2+2);})}));
  for(const s of [-1,1]){const p=gs.clone();p.position.set(0,9,s*0.51);if(s>0)p.rotation.y=Math.PI;gate.add(p);}
  for(let k=0;k<5;k++){const lm=new T.MeshBasicMaterial({color:0x331111});const l=add(gate,mesh(sph(0.42,12,8),lm,(k-2)*1.4,7.3,-0.55));tk.lights.push(lm);const l2=l.clone();l2.position.z=0.55;gate.add(l2);}
  const gridM=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.8});
  for(let j=0;j<MAXP;j++){const gp=gridPos(tk,j);const i=idxOf(tk,gp.s);const p=new T.Mesh(new T.PlaneGeometry(BIKE?1.6:2.6,0.25),gridM);p.rotation.x=-Math.PI/2;p.rotation.z=-TH[i]-Math.PI/2;
    p.position.set(X[i]+NX[i]*gp.d,Y[i]+0.05,Z[i]+NZ[i]*gp.d);g.add(p);}
  buildGround(tk);buildScenery(tk);bake(g,new Set(tk.blimp?[tk.blimp]:[]));tk.mini=miniMap(tk);
  TKC[ti]=tk;return tk;}
function idxOf(tk,s){let m=s%tk.L;if(m<0)m+=tk.L;return Math.min(tk.N-1,Math.floor(m/tk.ds));}
function gridPos(tk,j){const row=Math.floor(j/2);return {s:-8-row*(BIKE?7:9.5)-(j%2)*(BIKE?2.5:3.5),d:(j%2?-1:1)*tk.W*0.24};}

function buildGround(tk){const def=tk.def,b=tk.bb,M0=420;const x0=b.x0-M0,x1=b.x1+M0,z0=b.z0-M0,z1=b.z1+M0;const NXg=150,NZg=Math.round(150*(z1-z0)/(x1-x0));
  const geo=new T.PlaneGeometry(x1-x0,z1-z0,NXg,NZg);geo.rotateX(-Math.PI/2);const pos=geo.attributes.position;const col=[];const c=new T.Color(),c2=new T.Color();
  const rnd=mulberry(tk.ti*99+7);const hills=[];for(let i=0;i<30;i++)hills.push([rand(x0,x1),rand(z0,z1),rand(60,200),rand(6,26)]);
  for(let i=0;i<pos.count;i++){const x=pos.getX(i)+(x0+x1)/2,z=pos.getZ(i)+(z0+z1)/2;const n=tk.near(x,z,160);const ty=n.i>=0?tk.Y[n.i]:0;
    const dist=n.i>=0?n.d:999;const blend=clamp((dist-(tk.WALL+22))/130,0,1);let hgt=0;
    if(def.id!=='downtown'){for(const [hx_,hz,r,hh] of hills){const d2=((x-hx_)**2+(z-hz)**2)/(r*r);if(d2<1)hgt+=hh*(1-d2)*(1-d2);}hgt*=def.id==='canyon'?1.4:0.6;}
    const y=lerp(ty,ty*0.6+hgt,blend*blend*(3-2*blend));pos.setY(i,dist<tk.WALL+22?ty-0.45:y-0.45);
    c.setHex(def.ground);c2.setHex(def.id==='canyon'?0xb86a3c:def.id==='downtown'?0x77797e:0x3f8a35);c.lerp(c2,clamp(hgt/30+Math.sin(x*0.02)*Math.cos(z*0.017)*0.15+0.1,0,1));col.push(c.r,c.g,c.b);}
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.translate((x0+x1)/2,0,(z0+z1)/2);geo.computeVertexNormals();
  tk.g.add(new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true})));
  tk.groundAt=(x,z)=>{const n=tk.near(x,z,200);return n.i>=0?tk.Y[n.i]*0.8:0;};}

// crowd (instanced people on grandstands)
function makeCrowd(seats){const n=seats.length;if(!n)return null;
  const tor=new T.CapsuleGeometry(0.22,0.32,3,8);tor.translate(0,0.45,0);const armL=new T.CapsuleGeometry(0.07,0.34,2,5);armL.rotateZ(2.6);armL.translate(-0.33,0.8,0);const armR=armL.clone();armR.rotateY(Math.PI);
  const bodyG=mergeGeos([tor,armL,armR]);const headG=new T.SphereGeometry(0.24,10,8);headG.translate(0,0.98,0);
  const body=new T.InstancedMesh(bodyG,toon(),n),head=new T.InstancedMesh(headG,toon(),n);const c=new T.Color();
  const skins=[0xf1c9a5,0xd9a47a,0xb8784a,0xa8714f,0x8d5a3b,0x5e3a26];const shirts=[0xd93636,0x3f8bff,0xffd23f,0xffffff,0x2fd27a,0xff8a1f,0x8a5ad9,0x1b1530,0xe0457b];
  seats.forEach((s,i)=>{c.setHex(pick(shirts));body.setColorAt(i,c);c.setHex(pick(skins));head.setColorAt(i,c);s.ph=Math.random()*7;s.amp=rand(0.05,0.25);});
  body.instanceColor.needsUpdate=true;head.instanceColor.needsUpdate=true;return {body,head,seats,o:new T.Object3D(),t:0};}
function updateCrowd(cr,t,hype){if(!cr)return;const o=cr.o;for(let i=0;i<cr.seats.length;i++){const s=cr.seats[i];const j=Math.max(0,Math.sin(t*(6+hype*4)+s.ph))*s.amp*(0.5+hype);
    o.position.set(s.x,s.y+j,s.z);o.rotation.set(0,s.r,0);o.updateMatrix();cr.body.setMatrixAt(i,o.matrix);cr.head.setMatrixAt(i,o.matrix);}
  cr.body.instanceMatrix.needsUpdate=true;cr.head.instanceMatrix.needsUpdate=true;}

function buildScenery(tk){const g=tk.g,def=tk.def,X=tk.X,Z=tk.Z,Y=tk.Y,N=tk.N;const rnd=mulberry(tk.ti*31+3);const R=(a,b)=>a+rnd()*(b-a);
  const seats=[];
  // grandstands: at fractions of the lap, on the outside of the wall
  const standAt=def.id==='speedway'?[[0.02,-1],[0.5,1],[0.82,-1],[0.97,1]]:def.id==='downtown'?[[0.02,-1],[0.35,1],[0.62,-1]]:[[0.02,-1],[0.45,1],[0.75,-1]];
  const steps=[];
  for(const [f,side] of standAt){const i0=Math.floor(f*N)%N;const len=def.id==='speedway'?34:26;const rows=8;
    for(let k=-len/2;k<len/2;k+=2){const i=(i0+k+N)%N;const nx=tk.NX[i]*side,nz=tk.NZ[i]*side;const ry=Math.atan2(nx,nz);// people face the track
      for(let r=0;r<rows;r++){const off=tk.WALL+5+r*1.3,top=Y[i]+(r+1)*0.75;const x=X[i]+nx*off,z=Z[i]+nz*off;
        steps.push([x,top,z,ry]);if(rnd()<0.85)seats.push({x:x+R(-0.3,0.3),y:top,z:z+R(-0.3,0.3),r:ry+Math.PI});}}
    // roof
    const ic=i0;const nx=tk.NX[ic]*side,nz=tk.NZ[ic]*side;tk.stands.push({x:X[ic]+nx*(tk.WALL+10),z:Z[ic]+nz*(tk.WALL+10),y:Y[ic]});
    const roof=add(g,outline(mesh(box(13,0.5,len*2),M(side>0?0xd93636:0x3f8bff),X[ic]+nx*(tk.WALL+10),Y[ic]+9,Z[ic]+nz*(tk.WALL+10)),0.04));roof.rotation.y=-tk.TH[ic]-Math.PI/2;}
  if(steps.length){const sm=new T.InstancedMesh(new T.BoxGeometry(4.3,1,1.32),new T.MeshLambertMaterial({color:0xb9bec8}),steps.length);const o=new T.Object3D();
    steps.forEach(([x,top,z,ry],n)=>{o.position.set(x,(top-0.3)/2,z);o.scale.set(1,top+0.3,1);o.rotation.set(0,ry,0);o.updateMatrix();sm.setMatrixAt(n,o.matrix);});g.add(sm);}
  const cr=makeCrowd(seats);if(cr){g.add(cr.body,cr.head);tk.crowd=cr;updateCrowd(cr,0,0);}
  const ok=(x,z,m)=>tk.near(x,z,m+40).d>m;
  const b=tk.bb;
  if(def.id==='speedway'){// trees, light towers, blimp, pit building
    const trunk=new T.InstancedMesh(cyl(0.35,0.5,3,6),toon(0x7a4a2a),260),top=new T.InstancedMesh(G('treeTop',()=>new T.ConeGeometry(2.6,6,7)),toon(0x2f8a3a),260);let n=0;const o=new T.Object3D();
    for(let t=0;t<2000&&n<260;t++){const x=R(b.x0-300,b.x1+300),z=R(b.z0-300,b.z1+300);if(!ok(x,z,tk.WALL+16))continue;const y=tk.groundAt(x,z);const s=R(0.8,1.6);
      o.position.set(x,y+1.5*s,z);o.scale.setScalar(s);o.updateMatrix();trunk.setMatrixAt(n,o.matrix);o.position.y=y+5.5*s;o.updateMatrix();top.setMatrixAt(n,o.matrix);n++;}
    trunk.count=top.count=n;g.add(trunk,top);
    for(let k=0;k<10;k++){const i=Math.floor(k/10*N);const side=k%2?1:-1;const x=X[i]+tk.NX[i]*side*(tk.WALL+3),z=Z[i]+tk.NZ[i]*side*(tk.WALL+3);
      add(g,mesh(cyl(0.3,0.4,22,6),M(0x6b7280),x,Y[i]+11,z));add(g,mesh(box(4,1.6,0.6),MB(0xfffbe0),x,Y[i]+22,z)).rotation.y=-tk.TH[i];}
    const blimp=add(g,new T.Group());blimp.position.set((b.x0+b.x1)/2,90,(b.z0+b.z1)/2);add(blimp,outline(mesh(sph(8,18,12),M(0xffd23f)),0.06)).scale.set(3,1,1);
    const bt=new T.Mesh(new T.PlaneGeometry(30,6),new T.MeshBasicMaterial({map:cvs(256,64,(x,w,h)=>{x.fillStyle='#1b1530';x.fillRect(0,0,w,h);x.fillStyle='#ffd23f';x.font='bold 40px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('NELVIN',w/2,h/2+2);}),side:T.DoubleSide}));
    bt.position.z=7.6;blimp.add(bt);tk.blimp=blimp;
    const pi=Math.floor(N*0.05),pn=1;add(g,outline(mesh(box(12,8,60),M(0xe8e8e8),X[pi]+tk.NX[pi]*pn*(tk.WALL+10),Y[pi]+4,Z[pi]+tk.NZ[pi]*pn*(tk.WALL+10)),0.05)).rotation.y=-tk.TH[pi]-Math.PI/2;}
  else if(def.id==='downtown'){// city blocks
    const wt=cvs(64,128,(x,w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);for(let r=0;r<8;r++)for(let c=0;c<4;c++){x.fillStyle=Math.random()<0.25?'#ffe9a8':'#7fa8c9';x.fillRect(4+c*15,6+r*15,10,10);}});
    wt.wrapS=wt.wrapT=T.RepeatWrapping;const cols=[0xd9a47a,0x9fb4c8,0xe8e1d4,0xc76b5a,0x7d8ca3,0xf2d27a,0xa8c99a,0xb89ad9];
    const mats=cols.map(c=>new T.MeshLambertMaterial({color:c,map:wt}));const bgeo=new T.BoxGeometry(1,1,1);
    const uvs=bgeo.attributes.uv;
    let placed=0;for(let t=0;t<3500&&placed<320;t++){const x=R(b.x0-260,b.x1+260),z=R(b.z0-260,b.z1+260);const w=R(18,40),d=R(18,40),h=R(14,90);
      if(!ok(x,z,tk.WALL+8+Math.max(w,d)*0.72))continue;const m=new T.Mesh(bgeo,mats[(rnd()*mats.length)|0]);m.scale.set(w,h,d);m.position.set(x,h/2-0.2,z);g.add(m);
      if(h>40&&rnd()<0.4)add(g,mesh(box(w*0.4,4,d*0.4),M(0x6b7280),x,h+2,z));placed++;}
    for(const mat of mats){mat.map=mat.map.clone();mat.map.repeat.set(2,4);mat.map.needsUpdate=true;}
    for(let i=0;i<N;i+=22){for(const side of [-1,1]){const x=X[i]+tk.NX[i]*side*(tk.WALL+1.6),z=Z[i]+tk.NZ[i]*side*(tk.WALL+1.6);add(g,mesh(cyl(0.12,0.15,7,6),M(0x3a3d45),x,3.5,z));add(g,mesh(sph(0.4,8,6),MB(0xfff2c2),x,7.1,z));}}}
  else{// canyon: mesas, cacti, rocks
    const rock=[0xc8643a,0xb4572f,0xd9804a,0xa84d2a];
    for(let t=0,n=0;t<1500&&n<70;t++){const x=R(b.x0-350,b.x1+350),z=R(b.z0-350,b.z1+350);const r=R(20,60);if(!ok(x,z,tk.WALL+r+20))continue;const h=R(30,90);
      const m=add(g,outline(mesh(G('mesa'+(n%5),()=>new T.CylinderGeometry(r*0.8,r,h,7)),M(pick(rock)),x,tk.groundAt(x,z)+h/2-4,z),0.05));m.scale.set(1,1,R(0.6,1.4));m.rotation.y=R(0,6);n++;}
    const cac=new T.InstancedMesh(mergeGeos([new T.CylinderGeometry(0.4,0.45,4,7).translate(0,2,0),new T.CylinderGeometry(0.25,0.25,1.6,6).translate(0.9,2.4,0),new T.CylinderGeometry(0.25,0.25,1.4,6).translate(-0.8,2.1,0)]),toon(0x3d8a3a),300);
    const o=new T.Object3D();let n=0;for(let t=0;t<3000&&n<300;t++){const x=R(b.x0-300,b.x1+300),z=R(b.z0-300,b.z1+300);if(!ok(x,z,tk.WALL+6))continue;o.position.set(x,tk.groundAt(x,z),z);o.rotation.y=R(0,6);o.scale.setScalar(R(0.7,1.5));o.updateMatrix();cac.setMatrixAt(n++,o.matrix);}
    cac.count=n;g.add(cac);}
  // distance boards before tight corners
  for(let i=0;i<N;i+=5){if(Math.abs(tk.K[i])>1/90&&Math.abs(tk.K[(i-60+N)%N])<1/400){const j=(i-50+N)%N;const side=tk.K[i]>0?-1:1;
      const x=X[j]+tk.NX[j]*side*(tk.WALL+1.5),z=Z[j]+tk.NZ[j]*side*(tk.WALL+1.5);const sg=add(g,new T.Group());sg.position.set(x,Y[j],z);sg.rotation.y=-tk.TH[j]-Math.PI/2;
      add(sg,mesh(box(0.2,2.4,0.2),M(0x3a3d45),0,1.2,0));const p=new T.Mesh(new T.PlaneGeometry(1.8,1.2),new T.MeshBasicMaterial({map:cvs(96,64,(x,w,h)=>{x.fillStyle='#ffd23f';x.fillRect(0,0,w,h);x.fillStyle='#1b1530';x.font='bold 46px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(side<0?'◀':'▶',w/2,h/2+3);})}));
      p.position.set(0,2.6,0.12);sg.add(p);i+=60;}}
}
function miniMap(tk){const c=document.createElement('canvas');c.width=c.height=180;const x=c.getContext('2d');const b=tk.bb;const sc=150/Math.max(b.x1-b.x0,b.z1-b.z0);
  const ox=(180-(b.x1-b.x0)*sc)/2,oz=(180-(b.z1-b.z0)*sc)/2;tk.mm=(px,pz)=>[ox+(px-b.x0)*sc,oz+(pz-b.z0)*sc];
  x.lineJoin='round';for(const [w,col] of [[11,'rgba(27,21,48,0.85)'],[6,'#e8e8e8']]){x.strokeStyle=col;x.lineWidth=w;x.beginPath();for(let i=0;i<=tk.N;i+=3){const [a,b2]=tk.mm(tk.X[i%tk.N],tk.Z[i%tk.N]);i?x.lineTo(a,b2):x.moveTo(a,b2);}x.closePath();x.stroke();}
  const [sx,sz]=tk.mm(tk.X[0],tk.Z[0]);x.fillStyle='#ffd23f';x.fillRect(sx-4,sz-4,8,8);return c;}
function trackPreview(ti){const def=TRACKS[ti];const c=document.createElement('canvas');c.width=c.height=120;const x=c.getContext('2d');
  const curve=new T.CatmullRomCurve3(def.pts.map(([a,b])=>new T.Vector3(a,0,b)),true,'centripetal');const P=curve.getSpacedPoints(200);
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of P){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z);}const sc=100/Math.max(x1-x0,z1-z0);
  const ox=(120-(x1-x0)*sc)/2,oz=(120-(z1-z0)*sc)/2;x.lineJoin='round';for(const [w,col] of [[9,'#1b1530'],[4,'#ffd23f']]){x.strokeStyle=col;x.lineWidth=w;x.beginPath();P.forEach((p,i)=>{const a=ox+(p.x-x0)*sc,b=oz+(p.z-z0)*sc;i?x.lineTo(a,b):x.moveTo(a,b);});x.closePath();x.stroke();}
  return {c,len:curve.getLength()};}

// ---------------- vehicle models ----------------
function nameSprite(t){const tex=cvs(256,64,(x,w,h)=>{x.font='bold 30px Arial';x.textAlign='center';x.textBaseline='middle';x.lineWidth=7;x.strokeStyle='rgba(27,21,48,0.9)';x.strokeText(t,w/2,h/2);x.fillStyle='#fff';x.fillText(t,w/2,h/2);});
  const s=new T.Sprite(new T.SpriteMaterial({map:tex,depthTest:true,transparent:true}));s.scale.set(2.4,0.6,1);return s;}
const POSE_RIDE={hipL:1.25,hipR:1.25,knL:-1.9,knR:-1.9,shLx:1.25,shRx:1.25,shLz:-0.25,shRz:0.25,elL:0.5,elR:0.5,bx:-0.75,by:0.95,bry:0,bz:0,hx:0.55,sx:0,sy:0.7};
function makeBike(v,av,withRider,colIn){const g=new T.Group();const col=colIn!=null?colIn:VEH[v].col,dark=0x1b1b22;const tier=v;
  const wheels=[];for(const z of [-0.74,0.7]){const w=add(g,new T.Group());w.position.set(0,0.33,z);const t=add(w,mesh(G('tire',()=>new T.TorusGeometry(0.26,0.09,8,18)),M(0x16161a)));t.rotation.y=Math.PI/2;
    const r=add(w,mesh(cyl(0.2,0.2,0.08,12),M(0xb9bec8)));r.rotation.z=Math.PI/2;add(w,mesh(box(0.1,0.36,0.05),M(0x5a5d66)));wheels.push(w);}
  add(g,outline(mesh(box(0.34,0.42,1.0),M(col),0,0.72,-0.2),0.03)).scale.set(1,1,1);
  const nose=add(g,outline(mesh(box(0.32,0.34,0.5),M(col),0,0.84,-0.72),0.03));nose.rotation.x=-0.35;
  add(g,outline(mesh(box(0.36,0.22,0.5),M(col),0,1.0,-0.15),0.03));// tank
  add(g,mesh(box(0.3,0.1,0.5),M(dark),0,0.98,0.32));add(g,outline(mesh(box(0.26,0.22,0.46),M(col),0,1.04,0.66),0.03)).rotation.x=0.25;
  add(g,mesh(box(0.22,0.05,0.18),MB(0xffe9a8),0,0.86,-0.98));add(g,mesh(box(0.2,0.06,0.04),MB(0xff3b3b),0,1.06,0.9));
  const scr=add(g,mesh(box(0.3,0.24,0.03),new T.MeshLambertMaterial({color:0x9fd8ff,transparent:true,opacity:0.55}),0,1.08,-0.82));scr.rotation.x=-0.6;
  for(const s of [-1,1])add(g,mesh(cyl(0.03,0.03,0.6,6),M(0x9a9ca3),s*0.12,0.62,-0.66)).rotation.x=0.4;
  add(g,mesh(cyl(0.06,0.08,0.6,8),M(0x6b6e78),0.2,0.55,0.45)).rotation.x=Math.PI/2-0.25;
  if(tier>=6)add(g,mesh(box(0.38,0.04,0.2),M(0xffd23f),0,0.92,-0.2));
  let rider=null;if(withRider){const ch=AV.build(av,{lite:true});ch.root.scale.setScalar(0.62);ch.root.position.set(0,0.42,0.28);g.add(ch.root);AV.applyPose(ch,POSE_RIDE,1);
    const hel=add(ch.head,outline(mesh(sph(0.47,16,12),M(col)),0.03));const vis=add(ch.head,mesh(G('visor',()=>new T.SphereGeometry(0.475,16,8,Math.PI*0.75,Math.PI*0.5,Math.PI*0.32,Math.PI*0.3)),MB(0x1b1530)));vis.rotation.y=Math.PI;
    rider=ch;}
  bake(g,new Set(wheels));return {g,wheels,rider};}
function makeCar(v,withDriver,colIn){const g=new T.Group();const col=colIn!=null?colIn:VEH[v].col,tier=v;const low=tier>=5;
  const body=add(g,new T.Group());const h=low?0.5:0.62;
  add(body,outline(mesh(box(1.9,h,4.4),M(col),0,0.32+h/2,0),0.035));
  add(body,outline(mesh(box(1.86,0.16,1.4),M(col),0,0.32+h+0.02,-1.4),0.03)).rotation.x=0.08;
  const cab=add(body,outline(mesh(box(1.6,0.52,low?1.7:2.1),M(0x1d2535),0,0.32+h+0.26,low?0.35:0.25),0.03));
  add(body,mesh(box(1.5,0.06,low?1.4:1.8),M(col),0,0.32+h+0.53,low?0.4:0.3));
  for(const s of [-1,1]){add(body,mesh(box(0.34,0.14,0.05),MB(0xfff2c2),s*0.62,0.32+h*0.7,-2.21));add(body,mesh(box(0.4,0.12,0.05),MB(0xff3b3b),s*0.6,0.32+h*0.75,2.21));}
  if(tier>=4){add(body,outline(mesh(box(1.8,0.08,0.4),M(0x16161a),0,0.32+h+0.45,2.0),0.02));for(const s of [-1,1])add(body,mesh(box(0.08,0.4,0.2),M(0x16161a),s*0.7,0.32+h+0.22,2.0));}
  if(tier===3)add(body,mesh(box(0.3,0.02,4.42),MB(0xffffff),0,0.33+h,0));
  const wheels=[];for(const [x,z] of [[-0.88,-1.4],[0.88,-1.4],[-0.88,1.4],[0.88,1.4]]){const w=add(g,new T.Group());w.rotation.order='YXZ';w.position.set(x,0.36,z);
    add(w,mesh(cyl(0.36,0.36,0.3,14),M(0x16161a))).rotation.z=Math.PI/2;add(w,mesh(cyl(0.22,0.22,0.32,10),M(0xb9bec8))).rotation.z=Math.PI/2;add(w,mesh(box(0.33,0.36,0.06),M(0x6b6e78)));wheels.push(w);}
  if(withDriver){add(cab,outline(mesh(sph(0.2,12,10),M(col===0xffd23f?0xd93636:0xffd23f),0,0.08,-0.05),0.02));}
  bake(g,new Set(wheels));return {g,wheels,body};}

// ---------------- race state ----------------
let racers=[],me=null,raceT=0,state='menu',trackI=0,countT=0,endT=-1,finOrder=null,hype=0,lapStartT=0,lastLapT=0,bestLapRace=0,nbT=0,wrongT=0,started=false;
function newRacer(o){return Object.assign({s:0,d:0,psi:0,spd:0,st:0,thr:0,brk:0,lean:0,w:0,slide:0,fin:0,lap:0,lapStart:0,lane:0,laneT:0,skill:1,react:0,remote:false,ai:false,human:false,gear:1,rpm:0,shiftT:0,hitT:0,rmb:0},o);}
function startRace(opts){// opts: {track, grid:[{id,name,veh,ai,skill,av}], net:bool}
  clearRace();if(show3d){scene.remove(show3d.g);show3d=null;}trackI=opts.track;for(const k in TKC)TKC[k].g.visible=false;TK=buildTrack(trackI);TK.g.visible=true;
  const def=TK.def;scene.background=cvs(4,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,def.sky[0]);g.addColorStop(0.6,def.sky[1]);g.addColorStop(1,def.sky[2]);x.fillStyle=g;x.fillRect(0,0,w,h);});
  scene.fog=new T.Fog(def.fog,500,2000);
  racers=opts.grid.map((p,j)=>{const gp=gridPos(TK,j);const r=newRacer({id:p.id,name:p.name,veh:p.veh,ai:!!p.ai,human:!p.ai,skill:p.skill||1,s:gp.s,d:gp.d,react:p.ai?rand(0.15,0.55):0,av:p.av||null,j});
    r.V=VEH[p.veh];r.col=p.ai?COLS[(j*7+3)%COLS.length]:VEH[p.veh].col;r.model=BIKE?makeBike(p.veh,p.av||randomAv(p.veh,r.col),true,r.col):makeCar(p.veh,true,r.col);scene.add(r.model.g);
    if(p.id!==myId()){r.tag=nameSprite(p.name);r.tag.position.y=BIKE?2.2:2.1;r.model.g.add(r.tag);}return r;});
  me=racers.find(r=>r.id===myId());me.model.g.visible=false;me.isMe=true;
  for(const r of racers){r.remote=NET.role==='client'?r!==me:(r.human&&r!==me);}
  raceT=-4;countT=0;endT=-1;finOrder=null;state='count';lapStartT=0;lastLapT=0;bestLapRace=0;wrongT=0;
  buildCockpit();show('');$('hud').classList.add('show');$('touch').classList.toggle('show',isTouch);$('autoBtn').classList.toggle('on',autoGas());
  SV.races++;saveNow();started=true;audioStart();for(const l of TK.lights)l.color.setHex(0x331111);hud();
  if(!isTouch)lockPointer();}
function clearRace(){for(const r of racers){scene.remove(r.model.g);}racers=[];me=null;if(cockpit){camera.remove(cockpit.g);cockpit=null;}}
function randomAv(v,col){const o=AV.OPTIONS;return {skin:pick(o.skin),hairStyle:'buzz',hairColor:0x16110e,body:Math.random()<0.3?'female':'male',build:'regular',shirt:{color:col!=null?col:VEH[v].col},pants:{color:0x1b1b22},shoes:0x1b1b22,hat:'none'};}
function autoGas(){return SV.autoGas==null?isTouch:!!SV.autoGas;}

// ---------------- physics ----------------
function steerMax(spd){return (BIKE?1.9:2.0)/(1+spd*0.055);}
function integrate(r,dt){const tk=TK,i=idxOf(tk,r.s),k=tk.K[i];const V=r.V;let spd=r.spd;
  let a=0;const canGo=raceT>=0&&!(r.ai&&raceT<r.react);
  if(r.shiftT>0)r.shiftT-=dt;
  if(canGo&&r.thr>0&&r.shiftT<=0)a+=V.acc*r.thr*Math.max(0,1-Math.pow(spd/V.top,2.4))*(spd<8?1.25:1);
  if(r.brk>0)a-=BRAKE*r.brk;
  a-=0.45+0.0004*spd*spd;a-=9.8*tk.SL[i]*0.6;
  if(r.rmb>0)a-=spd*0.08;
  if(!canGo){a=0;spd=0;}
  spd=Math.max(0,spd+a*dt);if(spd>V.top*1.03)spd=V.top*1.03;
  // steering with a grip limit
  const wm=steerMax(spd);let w=r.st*wm;const lat=spd*Math.abs(w);const grip=V.grip*(r.ai?r.skill:1);r.slide=0;
  if(lat>grip&&spd>1){r.slide=(lat-grip)/grip;w=Math.sign(w)*grip/spd;spd-=Math.min(1,r.slide)*3.2*dt;}
  r.w=w;
  const den=Math.max(0.3,1-k*r.d);const sdot=spd*Math.cos(r.psi)/den;
  r.s+=sdot*dt;r.d+=spd*Math.sin(r.psi)*dt;r.psi=wrapA(r.psi+(w-k*sdot)*dt);
  // rumble strip / walls
  r.rmb=Math.abs(r.d)>tk.HW?1:0;
  const lim=tk.WALL-HALFW-0.15;if(Math.abs(r.d)>lim){const side=Math.sign(r.d);r.d=side*lim;const into=Math.sin(r.psi)*side;
    if(into>0){const hit=spd*into;spd*=1-Math.min(0.7,into*0.9);r.psi*=0.3;if(r.isMe&&hit>2){wallHit(hit);}}r.hitT=0.2;}
  r.spd=spd;
  // gears / rpm (sound + hud)
  const gt=[0.26,0.42,0.57,0.71,0.85,1.0].map(f=>f*V.top);
  if(r.gear<6&&spd>gt[r.gear-1]*0.97){r.gear++;r.shiftT=0.12;if(r.isMe)shiftPop();}
  else if(r.gear>1&&spd<gt[r.gear-2]*0.78)r.gear--;
  const lo=r.gear>1?gt[r.gear-2]*0.78:0,hi=gt[r.gear-1];const f=clamp((spd-lo)/(hi-lo||1),0,1);
  const tgt=canGo?(r.gear===1&&spd<2?0.25+0.5*r.thr:0.35+0.62*f):(0.2+0.7*r.thr*(r.isMe?1:0.3)+(r.ai?Math.max(0,Math.sin(raceT*9+r.j))*0.25:0));
  r.rpm+=(tgt-r.rpm)*Math.min(1,dt*(r.shiftT>0?30:10));
  r.lean+=((BIKE?clamp(Math.atan(spd*w/9.8),-0.9,0.9):clamp(-spd*w*0.012,-0.1,0.1))-r.lean)*Math.min(1,dt*8);
  // laps
  const lp=Math.floor(r.s/tk.L);if(lp>r.lap&&r.s>0){r.lap=lp;if(r.isMe&&lp>=1&&lp<=LAPS){const lt=raceT-lapStartT;lapStartT=raceT;lastLapT=lt;if(!bestLapRace||lt<bestLapRace)bestLapRace=lt;
      const key=tk.def.id;const pb=!SV.best[key]||lt<SV.best[key];if(pb){SV.best[key]=lt;}if(lp<LAPS){big(lp===LAPS-1?'FINAL LAP!':'LAP '+(lp+1)+' / '+LAPS,'Lap time '+fmtT(lt)+(pb?' · 🏆 best ever!':''),2);sfx('lap');}}}
  if(!r.fin&&r.s>=LAPS*tk.L){r.fin=raceT;if(r.isMe)meFinished();}}
function aiControl(r,dt){const tk=TK,spd=r.spd;
  const look=Math.max(9,spd*0.6);const iL=idxOf(tk,r.s+look);
  // traffic: move over when catching someone
  let block=null,bd=1e9;for(const o of racers){if(o===r)continue;let ds=(o.s-r.s);if(ds<0||ds>30)continue;if(Math.abs(o.d-(r.d))<HALFW*2+1.4&&ds<bd&&spd>o.spd-0.5){bd=ds;block=o;}}
  if(block){const room=tk.HW-1;const left=block.d+HALFW*2+1.8,right=block.d-HALFW*2-1.8;const want=Math.abs(left-tk.LINE[iL])<Math.abs(right-tk.LINE[iL])&&left<room?left:right>-room?right:left;r.laneT=want-tk.LINE[iL];r.laneHold=1.2;}
  else{r.laneHold=(r.laneHold||0)-dt;if(r.laneHold<=0)r.laneT*=Math.max(0,1-dt*0.6);}
  r.lane+=(r.laneT-r.lane)*Math.min(1,dt*1.5);
  const target=clamp(tk.LINE[iL]+r.lane,-(tk.HW-0.8),tk.HW-0.8);
  const dpsi=Math.atan2(target-r.d,look);const kf=tk.K[idxOf(tk,r.s+spd*0.25)];
  const wd=kf*spd+(dpsi-r.psi)*3.2;r.st=clamp(wd/Math.max(0.05,steerMax(spd)),-1,1);
  // speed target from the corner profile ahead
  let vt=Math.min(r.V.top,Math.sqrt(r.V.grip*r.skill)*tk.PROF[idxOf(tk,r.s+spd*0.18)]*0.985);
  // gentle catch-up so races stay close
  let ref=null,rd=1e9;for(const o of racers)if(o.human&&!o.fin){const dd=Math.abs(o.s-r.s);if(dd<rd){rd=dd;ref=o;}}
  if(ref){const gap=ref.s-r.s;if(gap>120)vt*=1.035;else if(gap<-220)vt*=0.965;}
  if(block&&bd<VLEN+6&&Math.abs(block.d-r.d)<HALFW*2+0.4)vt=Math.min(vt,block.spd+Math.max(0,bd-VLEN-1)*0.9);
  if(r.fin)vt*=0.6;
  r.thr=spd<vt-0.6?1:spd<vt?0.4:0;r.brk=spd>vt+0.8?clamp((spd-vt)/5,0.2,1):0;}
function collide(){const n=racers.length;for(let a=0;a<n;a++)for(let b=a+1;b<n;b++){const A=racers[a],B=racers[b];
    let ds=B.s-A.s;const dd=B.d-A.d;if(Math.abs(ds)>VLEN||Math.abs(dd)>HALFW*2)continue;
    const pa=VLEN-Math.abs(ds),pl=HALFW*2-Math.abs(dd);const la=!A.remote,lb=!B.remote;if(!la&&!lb)continue;
    if(pl<pa*0.7){// side by side: push apart sideways
      const sgn=dd>=0?1:-1;const share=la&&lb?0.5:1;if(la)A.d-=sgn*pl*share;if(lb)B.d+=sgn*pl*share;if(la)A.spd*=0.995;if(lb)B.spd*=0.995;}
    else{const back=ds>0?A:B,front=ds>0?B:A;const pen=pa;const dv=Math.max(0,back.spd-front.spd);if(!back.remote){back.s-=pen*(front.remote?1:0.6);back.spd-=dv*0.7;}if(!front.remote){front.s+=pen*(back.remote?0:0.4);front.spd+=dv*0.25;}}
    if((A.isMe||B.isMe)&&performance.now()-(collide.t||0)>350){collide.t=performance.now();sfx('bump');}}}
function placeRacer(r){const tk=TK;const sm=((r.s%tk.L)+tk.L)%tk.L;const f=sm/tk.ds;const i=Math.floor(f)%tk.N,j=(i+1)%tk.N,u=f-Math.floor(f);
  const x=lerp(tk.X[i],tk.X[j],u)+lerp(tk.NX[i],tk.NX[j],u)*r.d,z=lerp(tk.Z[i],tk.Z[j],u)+lerp(tk.NZ[i],tk.NZ[j],u)*r.d,y=lerp(tk.Y[i],tk.Y[j],u);
  const th=tk.TH[i]+wrapA(tk.TH[j]-tk.TH[i])*u;const phi=th-r.psi;r.wx=x;r.wy=y;r.wz=z;r.yaw=-phi-Math.PI/2;r.pitch=Math.atan(lerp(tk.SL[i],tk.SL[j],u));
  const g=r.model.g;g.position.set(x,y,z);g.rotation.order='YXZ';g.rotation.set(r.pitch,r.yaw,r.lean);
  const spin=r.spd/(BIKE?0.35:0.36)/60;for(const w of r.model.wheels)w.rotation.x-=spin;
  if(!BIKE&&r.model.wheels){const sa=r.st*0.45;r.model.wheels[0].rotation.y=sa;r.model.wheels[1].rotation.y=sa;}}

// ---------------- first-person cockpit ----------------
let cockpit=null;
function buildCockpit(){const g=new T.Group();camera.add(g);if(!camera.parent)scene.add(camera);const v=me.veh,col=VEH[v].col;
  const spdTex=cvs(128,64,()=>{});const dash=new T.Mesh(new T.PlaneGeometry(0.16,0.08),new T.MeshBasicMaterial({map:spdTex}));
  let wheel=null;
  if(BIKE){const shirt=typeof (prof.av||{}).shirt==='object'&&prof.av.shirt.color!=null?prof.av.shirt.color:col;
    const tank=add(g,outline(mesh(box(0.26,0.12,0.36),M(col),0,-0.5,-0.36),0.006));tank.rotation.x=0.35;
    add(g,outline(mesh(box(0.42,0.04,0.1),M(col),0,-0.335,-0.78),0.005)).rotation.x=-0.3;
    const ws=add(g,mesh(box(0.36,0.18,0.012),new T.MeshLambertMaterial({color:0x7fc4ff,transparent:true,opacity:0.3}),0,-0.24,-0.8));ws.rotation.x=-0.45;
    add(g,outline(mesh(box(0.2,0.08,0.07),M(0x16161a),0,-0.305,-0.64),0.005)).rotation.x=-0.5;
    for(const s of [-1,1]){const bar=add(g,mesh(cyl(0.012,0.012,0.26,8),M(0x2b2b33),s*0.2,-0.355,-0.55));bar.rotation.z=Math.PI/2+s*0.15;
      add(g,outline(mesh(box(0.075,0.055,0.11),M(0x16161a),s*0.34,-0.335,-0.52),0.005));
      const arm=add(g,mesh(cyl(0.04,0.05,0.42,8),M(shirt),s*0.33,-0.43,-0.33));arm.rotation.x=Math.PI/2-0.55;
      add(g,mesh(box(0.08,0.045,0.015),M(0x2b2b33),s*0.29,-0.2,-0.72));add(g,mesh(box(0.065,0.035,0.005),M(0x9fb4c8),s*0.29,-0.2,-0.711));
      add(g,mesh(cyl(0.005,0.005,0.1,4),M(0x2b2b33),s*0.25,-0.25,-0.71)).rotation.z=s*0.7;}
    dash.position.set(0,-0.285,-0.605);dash.rotation.x=-0.5;dash.scale.setScalar(0.85);g.add(dash);}
  else{add(g,mesh(box(1.8,0.16,0.45),M(0x1b1b22),0,-0.55,-0.78));add(g,mesh(box(1.8,0.04,0.12),M(0x2b2b33),0,-0.47,-0.98));
    const hood=add(g,outline(mesh(box(1.8,0.06,1.8),M(col),0,-0.7,-1.95),0.01));hood.rotation.x=0.05;
    for(const s of [-1,1]){const p=add(g,mesh(box(0.05,1.1,0.05),M(0x1b1b22),s*0.88,0.0,-0.78));p.rotation.x=-0.55;p.rotation.z=-s*0.12;
      add(g,outline(mesh(box(0.16,0.09,0.04),M(col),s*1.02,-0.3,-0.95),0.005));add(g,mesh(box(0.13,0.07,0.005),M(0x9fb4c8),s*1.02,-0.3,-0.928));}
    add(g,mesh(box(1.9,0.06,0.35),M(0x1b1b22),0,0.5,-0.5));add(g,mesh(box(0.26,0.07,0.03),M(0x2b2b33),0,0.38,-0.62));add(g,mesh(box(0.22,0.05,0.005),M(0x9fb4c8),0,0.38,-0.604));
    wheel=add(g,new T.Group());wheel.position.set(0,-0.44,-0.5);wheel.rotation.x=-0.3;add(wheel,mesh(G('swheel',()=>new T.TorusGeometry(0.16,0.022,8,24)),M(0x16161a)));
    add(wheel,mesh(box(0.28,0.03,0.02),M(0x2b2b33)));add(wheel,mesh(box(0.04,0.13,0.02),M(0x2b2b33),0,-0.065,0));add(wheel,mesh(box(0.05,0.02,0.025),M(0xffd23f),0,0.16,0));
    dash.position.set(0,-0.42,-0.75);dash.rotation.x=-0.3;dash.scale.setScalar(1.4);g.add(dash);}
  cockpit={g,spdTex,wheel,last:-1};}
function drawDash(){if(!cockpit)return;const v=Math.round(me.spd*MPH);if(v===cockpit.last)return;cockpit.last=v;const c=cockpit.spdTex.image,x=c.getContext('2d');
  x.fillStyle='#0b0b12';x.fillRect(0,0,128,64);x.fillStyle='#7dffa8';x.font='bold 34px Arial';x.textAlign='center';x.fillText(v,64,40);x.font='bold 12px Arial';x.fillStyle='#9fb4c8';x.fillText('MPH  G'+me.gear,64,58);
  x.fillStyle='#ff8a1f';x.fillRect(4,4,120*me.rpm,5);cockpit.spdTex.needsUpdate=true;}
let camShake=0,fovNow=72;
function updateCamera(dt){if(!me)return;const r=me;const headY=BIKE?1.32:1.05,back=BIKE?0.05:0.3;
  const yaw=r.yaw;const fx=-Math.sin(yaw),fz=-Math.cos(yaw);
  camera.position.set(r.wx+fx*(-back),r.wy+headY+(BIKE?Math.abs(r.lean)*-0.15:0),r.wz+fz*(-back));
  if(BIKE){const lx=Math.cos(yaw),lz=-Math.sin(yaw);camera.position.x-=lx*Math.sin(r.lean)*0.5;camera.position.z-=lz*Math.sin(r.lean)*0.5;}
  camShake=Math.max(0,camShake-dt*2);const sh=camShake+(r.rmb&&r.spd>5?0.012:0)+(r.spd/r.V.top)*0.0015;
  camera.rotation.set(r.pitch*0.8+(Math.random()-0.5)*sh,yaw+(lookBack?Math.PI:0)+(Math.random()-0.5)*sh,BIKE?r.lean*0.8:r.lean*0.5);
  const tf=72+clamp(r.spd/50,0,1)*14;fovNow+=(tf-fovNow)*Math.min(1,dt*3);camera.fov=fovNow;camera.updateProjectionMatrix();
  if(cockpit){cockpit.g.visible=!lookBack;if(cockpit.wheel)cockpit.wheel.rotation.z=-r.st*1.6;drawDash();}}
let lookBack=false;

// ---------------- menu camera (showcase) ----------------
let show3d=null;
function buildShowcase(){if(show3d){scene.remove(show3d.g);}const tk=buildTrack(SV.track);for(const k in TKC)TKC[k].g.visible=false;tk.g.visible=true;TK=tk;
  const def=tk.def;scene.background=cvs(4,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,def.sky[0]);g.addColorStop(0.6,def.sky[1]);g.addColorStop(1,def.sky[2]);x.fillStyle=g;x.fillRect(0,0,w,h);});
  scene.fog=new T.Fog(def.fog,500,2000);
  const m=BIKE?makeBike(SV.sel,prof.av||AV.DEFAULT_AV,true):makeCar(SV.sel,true);scene.add(m.g);const i=idxOf(tk,-14);m.g.position.set(tk.X[i],tk.Y[i],tk.Z[i]);m.g.rotation.y=-tk.TH[i]-Math.PI/2;
  show3d={g:m.g,i,t:0};}
function updateShowcase(dt){if(!show3d)return;show3d.t+=dt;const tk=TK,i=show3d.i;const a=show3d.t*0.35;const R=BIKE?4.2:7;const cx=tk.X[i],cz=tk.Z[i],cy=tk.Y[i];
  camera.position.set(cx+Math.cos(a)*R,cy+(BIKE?1.4:2.0),cz+Math.sin(a)*R);camera.lookAt(cx,cy+(BIKE?0.8:0.7),cz);camera.fov=55;camera.updateProjectionMatrix();
  if(tk.crowd)updateCrowd(tk.crowd,performance.now()/1000,0.2);}

// ---------------- audio ----------------
let AC=null,master=null,engines=[],crowdG=null,screech=null;
function initAudio(){if(AC){if(AC.state==='suspended')AC.resume();return;}try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
  master=AC.createGain();master.gain.value=0.7;const comp=AC.createDynamicsCompressor();master.connect(comp);comp.connect(AC.destination);
  const nb=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const d=nb.getChannelData(0);let b0=0,b1=0,b2=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b0=0.99*b0+w*0.05;b1=0.96*b1+w*0.15;b2=0.6*b2+w*0.3;d[i]=(b0+b1+b2)*0.35;}AC.noise=nb;
  // crowd bed
  const cs=AC.createBufferSource();cs.buffer=nb;cs.loop=true;const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1100;bp.Q.value=0.5;crowdG=AC.createGain();crowdG.gain.value=0;cs.connect(bp);bp.connect(crowdG);crowdG.connect(master);cs.start();
  // tire screech
  const ss=AC.createBufferSource();ss.buffer=nb;ss.loop=true;const sf=AC.createBiquadFilter();sf.type='bandpass';sf.frequency.value=2600;sf.Q.value=4;screech=AC.createGain();screech.gain.value=0;ss.connect(sf);sf.connect(screech);screech.connect(master);ss.start();
  for(let k=0;k<4;k++)engines.push(makeEngine(k===0));}
function makeEngine(main){const o1=AC.createOscillator(),o2=AC.createOscillator(),o3=AC.createOscillator();o1.type='sawtooth';o2.type='square';o3.type='sawtooth';
  const g1=AC.createGain(),g2=AC.createGain(),g3=AC.createGain();g1.gain.value=0.5;g2.gain.value=BIKE?0.22:0.42;g3.gain.value=0.25;
  const ws=AC.createWaveShaper();const cu=new Float32Array(256);for(let i=0;i<256;i++){const x=i/128-1;cu[i]=Math.tanh(x*(BIKE?2.6:3.2));}ws.curve=cu;
  const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1200;lp.Q.value=BIKE?3:2;
  const am=AC.createGain();am.gain.value=1;const lfo=AC.createOscillator();lfo.type='sine';const lg=AC.createGain();lg.gain.value=BIKE?0.18:0.3;lfo.connect(lg);lg.connect(am.gain);
  const out=AC.createGain();out.gain.value=0;o1.connect(g1);o2.connect(g2);o3.connect(g3);for(const g of [g1,g2,g3])g.connect(ws);ws.connect(lp);lp.connect(am);am.connect(out);
  let pan=null;if(!main&&AC.createStereoPanner){pan=AC.createStereoPanner();out.connect(pan);pan.connect(master);}else out.connect(master);
  // intake noise
  const ns=AC.createBufferSource();ns.buffer=AC.noise;ns.loop=true;const nf=AC.createBiquadFilter();nf.type='bandpass';nf.Q.value=2;const ng=AC.createGain();ng.gain.value=0;ns.connect(nf);nf.connect(ng);ng.connect(out);ns.start();
  for(const o of [o1,o2,o3,lfo])o.start();return {o1,o2,o3,lp,out,pan,nf,ng,lfo};}
function setEngine(e,rpm,thr,vol,panV){const t=AC.currentTime;const RPM=BIKE?1400+rpm*11800:850+rpm*6600;const f=BIKE?RPM/60*2:RPM/60*4*0.5;
  e.o1.frequency.setTargetAtTime(f,t,0.03);e.o2.frequency.setTargetAtTime(f*(BIKE?0.5:0.5),t,0.03);e.o3.frequency.setTargetAtTime(f*(BIKE?2.005:1.5),t,0.03);e.lfo.frequency.setTargetAtTime(f*(BIKE?0.25:0.125),t,0.05);
  e.lp.frequency.setTargetAtTime(500+f*(BIKE?3.2:2.2)+thr*(BIKE?2600:1500),t,0.05);e.nf.frequency.setTargetAtTime(f*(BIKE?4:3),t,0.05);e.ng.gain.setTargetAtTime(thr*0.25,t,0.05);
  e.out.gain.setTargetAtTime(vol*(0.35+thr*0.45),t,0.05);if(e.pan&&panV!=null)e.pan.pan.setTargetAtTime(clamp(panV,-1,1),t,0.05);}
function audioStart(){initAudio();}
function audioTick(){if(!AC)return;const t=AC.currentTime;
  if(state==='menu'||state==='results'||!me){for(const e of engines)e.out.gain.setTargetAtTime(0,t,0.2);screech.gain.setTargetAtTime(0,t,0.1);
    crowdG.gain.setTargetAtTime(state==='results'?0.12:0.05,t,0.4);return;}
  setEngine(engines[0],me.rpm,me.thr,lookBack?0.6:1);
  screech.gain.setTargetAtTime(clamp(me.slide*1.4,0,0.35)*(me.spd>6?1:0),t,0.05);
  // nearest 3 opponents
  const others=racers.filter(r=>r!==me).map(r=>({r,d:Math.hypot(r.wx-me.wx,r.wz-me.wz)})).sort((a,b)=>a.d-b.d);
  for(let k=1;k<engines.length;k++){const o=others[k-1];if(!o){engines[k].out.gain.setTargetAtTime(0,t,0.1);continue;}
    const vol=clamp(1-o.d/90,0,1)**2*0.75;const rx=o.r.wx-me.wx,rz=o.r.wz-me.wz;const right=Math.cos(me.yaw)*rx-Math.sin(me.yaw)*rz;
    const closing=(o.r.spd-me.spd)*Math.sign((o.r.s-me.s)||1)*-1;const dop=clamp(1+closing/340,0.85,1.15);setEngine(engines[k],clamp(o.r.rpm*dop,0,1.1),o.r.thr,vol,right/Math.max(8,o.d));}
  // crowd near stands
  let near=1e9;for(const s of TK.stands)near=Math.min(near,Math.hypot(s.x-me.wx,s.z-me.wz));
  crowdG.gain.setTargetAtTime(0.05+clamp(1-near/160,0,1)*0.4*(1+hype),t,0.3);}
function cheer(k=1){hype=Math.min(1.5,hype+k);if(!AC)return;const t=AC.currentTime;const s=AC.createBufferSource();s.buffer=AC.noise;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=1500;f.Q.value=0.7;
  const g=AC.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.5*k,t+0.4);g.gain.exponentialRampToValueAtTime(0.001,t+3);s.connect(f);f.connect(g);g.connect(master);s.start(t);s.stop(t+3.1);}
function sfx(n){if(!AC)return;const t=AC.currentTime;const o=AC.createOscillator(),g=AC.createGain();o.connect(g);g.connect(master);
  const env=(a,d)=>{g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a,t+0.01);g.gain.exponentialRampToValueAtTime(0.001,t+d);o.start(t);o.stop(t+d+0.05);};
  if(n==='beep'){o.type='square';o.frequency.value=520;env(0.18,0.25);}
  else if(n==='go'){o.type='square';o.frequency.value=1040;env(0.2,0.6);}
  else if(n==='lap'){o.type='triangle';o.frequency.setValueAtTime(660,t);o.frequency.setValueAtTime(880,t+0.12);env(0.2,0.4);}
  else if(n==='click'){o.type='triangle';o.frequency.value=700;env(0.08,0.08);}
  else if(n==='buy'){o.type='triangle';o.frequency.setValueAtTime(520,t);o.frequency.setValueAtTime(780,t+0.1);o.frequency.setValueAtTime(1040,t+0.2);env(0.2,0.45);}
  else if(n==='bump'){o.type='sine';o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(50,t+0.15);env(0.4,0.2);}
  else if(n==='win'){o.type='triangle';[523,659,784,1046].forEach((f,i)=>o.frequency.setValueAtTime(f,t+i*0.14));env(0.25,0.9);}
  else if(n==='no'){o.type='sawtooth';o.frequency.value=160;env(0.12,0.25);}}
function shiftPop(){if(!AC)return;const t=AC.currentTime;const s=AC.createBufferSource();s.buffer=AC.noise;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=BIKE?1800:900;const g=AC.createGain();
  g.gain.setValueAtTime(0.5,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.12);s.connect(f);f.connect(g);g.connect(master);s.start(t,Math.random());s.stop(t+0.15);
  engines[0].out.gain.setValueAtTime(0.15,t);}
function wallHit(h){camShake=Math.min(0.08,h*0.006);sfx('bump');if(h>8)toast('💥 Ouch! Watch the wall.');}

// ---------------- race flow ----------------
function step(dt){if(state==='menu'||state==='results'||!TK){return;}
  raceT+=dt;hype=Math.max(0,hype-dt*0.25);
  if(state==='count'){const n=Math.ceil(-raceT);if(n!==countT&&n>=0&&n<=3){countT=n;if(n>0){big(String(n),'',0.8);sfx('beep');for(let k=0;k<5;k++)TK.lights[k].color.setHex(k<(4-n)*2-1?0xff2a2a:0x331111);}}
    if(raceT>=0){state='race';big('GO!','',1);sfx('go');cheer(1);for(const l of TK.lights)l.color.setHex(0x2aff6a);}}
  // inputs
  if(!me.fin){if(AUTO){aiControl(me,dt);}else{const tgt=(inp.l?1:0)-(inp.r?1:0)+inp.ax;const rate=tgt===0?6:Math.sign(tgt)!==Math.sign(me.st)?7:3.2;
      me.st+=clamp(tgt-me.st,-rate*dt,rate*dt);me.st=clamp(me.st,-1,1);
      me.brk=inp.b?1:0;me.thr=me.brk?0:(inp.g||autoGas())?1:0;}}
  else{aiControl(me,dt);}
  for(const r of racers){if(r.remote){remoteTick(r,dt);continue;}if(r.ai)aiControl(r,dt);}
  const sub=3,h=dt/sub;for(let k=0;k<sub;k++){for(const r of racers)if(!r.remote)integrate(r,h);collide();}
  for(const r of racers){placeRacer(r);if(r.tag){const dd=Math.hypot(r.wx-me.wx,r.wz-me.wz);r.tag.visible=dd>7&&dd<90;}}
  // wrong way
  if(!me.fin&&raceT>2){if(Math.cos(me.psi)<-0.2&&me.spd>2)wrongT+=dt;else wrongT=Math.max(0,wrongT-dt*2);$('wrong').classList.toggle('show',wrongT>1);}
  // overtakes near stands -> crowd
  const pos=position(me);if(step.lastPos&&pos<step.lastPos&&state==='race'){toast('⬆ P'+pos);let near=1e9;for(const s of TK.stands)near=Math.min(near,Math.hypot(s.x-me.wx,s.z-me.wz));if(near<150)cheer(0.5);}step.lastPos=pos;
  // n bucks for playing
  nbT+=dt;if(nbT>=60){nbT-=60;addNB(1);toast('+1 N Buck for playing!');}
  // race end
  if(NET.role!=='client'){const humans=racers.filter(r=>r.human);const allIn=humans.every(r=>r.fin);const firstH=Math.min(...humans.map(r=>r.fin||1e9));
    if(state==='race'&&(allIn||(firstH<1e9&&raceT-firstH>45)))endRace();}
  if(NET.role==='host')netHostTick(dt);else if(NET.role==='client')netClientTick(dt);
  if(TK.crowd&&(frame&1))updateCrowd(TK.crowd,raceT,hype);
  if(TK.blimp){TK.blimp.rotation.y+=dt*0.03;}}
function position(r){return order().indexOf(r)+1;}
function order(){return racers.slice().sort((a,b)=>{if(a.fin&&b.fin)return a.fin-b.fin;if(a.fin)return -1;if(b.fin)return 1;return b.s-a.s;});}
function meFinished(){const p=position(me);big(p===1?'🏆 YOU WIN!':'FINISHED P'+p,'Total time '+fmtT(me.fin),3);sfx(p<=3?'win':'lap');cheer(p<=3?1.4:0.6);
  if(NET.role==='client')toast('Waiting for the others to finish…');}
function endRace(){if(state==='results')return;// estimate times for anyone still racing
  for(const r of racers)if(!r.fin){const avg=Math.max(5,r.s/Math.max(1,raceT));r.fin=raceT+Math.max(0,LAPS*TK.L-r.s)/avg;r.est=true;}
  const ord=order();if(NET.role==='host')for(const pr of NET.peers)if(pr.ready)netSend(pr,{t:'end',o:ord.map(r=>[r.id,Math.round(r.fin*100)/100,r.est?1:0])});
  showResults(ord);}
function showResults(ord){state='results';unlockPointer();$('hud').classList.remove('show');$('touch').classList.remove('show');$('wrong').classList.remove('show');
  const p=ord.indexOf(me)+1;const cash=Math.round(PAY[p-1]*TK.def.mult);SV.cash+=cash;if(p===1)SV.wins++;saveNow();
  $('resT').textContent=p===1?'🏆 YOU WON!':'You finished P'+p;$('resCash').textContent='+$'+cash.toLocaleString()+' cash'+(bestLapRace?' · best lap '+fmtT(bestLapRace):'');
  const tb=$('resList');tb.innerHTML='';const lead=ord[0].fin;ord.forEach((r,i)=>{const row=document.createElement('div');row.className='rr'+(r===me?' me':'');
    row.innerHTML='<b></b><span class="nm"></span><span class="vh"></span><span class="tm"></span>';row.children[0].textContent=(i+1);row.children[1].textContent=r.name+(r.human&&r!==me?' 🎮':'');
    row.children[2].textContent=VEH[r.veh].n;row.children[3].textContent=i===0?fmtT(r.fin):'+'+fmtT(r.fin-lead)+(r.est?'*':'');tb.append(row);});
  $('againBtn').hidden=NET.role==='client';show('res');sfx(p<=3?'win':'click');}
function backToMenu(){state='menu';clearRace();$('hud').classList.remove('show');$('touch').classList.remove('show');buildShowcase();renderMenu();show('menu');unlockPointer();}
function fmtT(t){t=Math.max(0,t);const m=Math.floor(t/60),s=t-m*60;return m+':'+(s<10?'0':'')+s.toFixed(2);}

// ---------------- HUD ----------------
const miniC=$('mini'),miniX=miniC.getContext('2d');let frame=0;
function hud(){if(!me||!TK)return;const p=position(me);$('pos').innerHTML='<b>'+p+'</b><small>/'+racers.length+'</small>';
  const lp=clamp(Math.floor(Math.max(0,me.s)/TK.L)+1,1,LAPS);$('lap').textContent='LAP '+lp+'/'+LAPS;
  $('time').textContent=fmtT(Math.max(0,raceT));$('lapT').textContent=lastLapT?'Last '+fmtT(lastLapT)+(bestLapRace?' · Best '+fmtT(bestLapRace):''):'Best ever '+(SV.best[TK.def.id]?fmtT(SV.best[TK.def.id]):'—');
  $('spd').textContent=Math.round(me.spd*MPH);$('gear').textContent=me.spd<0.5&&raceT<0?'N':me.gear;$('rpmF').style.width=Math.round(me.rpm*100)+'%';$('rpmF').classList.toggle('red',me.rpm>0.9);
  if(frame%10===0){const ord=order();const b=$('board');b.innerHTML='';const mi=ord.indexOf(me);ord.forEach((r,i)=>{if(i>3&&Math.abs(i-mi)>1)return;const d=document.createElement('div');d.className='br'+(r===me?' me':'');
      d.textContent=(i+1)+'  '+r.name+(r.fin?' 🏁':'');b.append(d);});}
  // minimap
  const mm=TK.mini;miniX.clearRect(0,0,180,180);miniX.drawImage(mm,0,0);for(const r of racers){const [a,b2]=TK.mm(r.wx,r.wz);miniX.fillStyle=r===me?'#ffd23f':r.human?'#7dffa8':hx(r.col);
    miniX.beginPath();miniX.arc(a,b2,r===me?6:4,0,7);miniX.fill();if(r===me){miniX.strokeStyle='#1b1530';miniX.lineWidth=2;miniX.stroke();}}}

// ---------------- menu ----------------
function show(id){for(const s of document.querySelectorAll('.scr'))s.classList.toggle('show',s.id===id);}
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('show'),2400);}
function big(t,s,d){$('bigT').textContent=t;$('bigS').textContent=s||'';const b=$('big');b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop');clearTimeout(big.h);big.h=setTimeout(()=>b.classList.remove('pop'),(d||1.5)*1000);}
function bar(v){return '<i><b style="width:'+Math.round(clamp(v,0.05,1)*100)+'%"></b></i>';}
function renderMenu(){$('cash').textContent='$'+SV.cash.toLocaleString();$('nbN').textContent=Math.max(0,prof.nb|0);
  const g=$('vehGrid');g.innerHTML='';VEH.forEach(v=>{const own=SV.owned.includes(v.i);const b=document.createElement('button');b.className='vc'+(v.i===SV.sel?' sel':'')+(own?'':' lock');
    b.innerHTML='<div class="vi"></div><div class="vn"></div><div class="vs"></div><div class="vp"></div>';b.querySelector('.vi').textContent=BIKE?'🏍️':'🏎️';b.querySelector('.vi').style.background=hx(v.col);
    b.querySelector('.vn').textContent=v.n;b.querySelector('.vs').innerHTML='Speed '+bar(v.top*MPH/205)+'Accel '+bar(v.acc/12.8)+'Grip '+bar((v.grip-9)/4.6);
    b.querySelector('.vp').textContent=v.i===SV.sel?'✔ RIDING':own?'Tap to use':'$'+v.price.toLocaleString();if(!BIKE&&v.i===SV.sel)b.querySelector('.vp').textContent='✔ DRIVING';
    b.onclick=()=>pickVeh(v.i);g.append(b);});
  const v=VEH[SV.sel];$('selName').textContent=v.n;$('selStats').textContent=Math.round(v.top*MPH)+' mph top speed · '+(BIKE?'bike':'car')+' #'+(v.i+1)+' of 10';
  const tg=$('trackGrid');tg.innerHTML='';TRACKS.forEach((t,i)=>{const b=document.createElement('button');b.className='tc'+(i===SV.track?' sel':'');const pv=trackPreview(i);b.append(pv.c);
    const d=document.createElement('div');d.innerHTML='<b></b><small></small><small></small>';d.children[0].textContent=t.name;d.children[1].textContent=t.desc;
    d.children[2].textContent=(pv.len/1000).toFixed(1)+' km · '+LAPS+' laps'+(SV.best[t.id]?' · best lap '+fmtT(SV.best[t.id]):'')+(t.mult>1?' · ×'+t.mult+' cash':'');b.append(d);
    b.onclick=()=>{if(NET.role==='client'){toast('The party host picks the track.');return;}SV.track=i;saveNow();sfx('click');renderMenu();buildShowcase();netLobby();};tg.append(b);});
  $('autoGas').checked=autoGas();renderParty();}
function pickVeh(i){const v=VEH[i];if(SV.owned.includes(i)){SV.sel=i;saveNow();sfx('click');renderMenu();buildShowcase();netVeh();return;}
  if(SV.cash<v.price){toast('You need $'+v.price.toLocaleString()+'. Win races to earn cash!');sfx('no');return;}
  if(!confirm('Buy the '+v.n+' for $'+v.price.toLocaleString()+'?'))return;SV.cash-=v.price;SV.owned.push(i);SV.sel=i;saveNow();sfx('buy');toast('🎉 You got the '+v.n+'!');renderMenu();buildShowcase();netVeh();}
$('autoGas').onchange=e=>{SV.autoGas=e.target.checked;saveNow();};
$('raceBtn').onclick=()=>{initAudio();sfx('click');if(NET.role==='client'){toast('Waiting for the host to start the race.');return;}
  if(NET.role==='host'){hostStart();return;}
  const grid=makeGrid([{id:myId(),name:prof.name||'You',veh:SV.sel,av:prof.av||AV.DEFAULT_AV}]);startRace({track:SV.track,grid});};
function makeGrid(humans){const n=MAXP-humans.length;const names=AI_NAMES.slice().sort(()=>Math.random()-0.5);const base=Math.round(humans.reduce((a,h)=>a+h.veh,0)/humans.length);
  const off=[-2,-1,-1,0,0,0,1,1,2].sort(()=>Math.random()-0.5);const ai=[];for(let k=0;k<n;k++){const v=clamp(base+off[k%9],0,9);ai.push({id:'ai'+k,name:names[k],veh:v,ai:true,skill:rand(0.93,0.995)});}
  ai.sort((a,b)=>b.veh-a.veh);return ai.concat(humans);}
$('againBtn').onclick=()=>{sfx('click');if(NET.role==='host'){backToMenu();hostStart();return;}const grid=makeGrid([{id:myId(),name:prof.name||'You',veh:SV.sel,av:prof.av||AV.DEFAULT_AV}]);startRace({track:trackI,grid});};
$('garageBtn').onclick=()=>{sfx('click');backToMenu();};
$('pauseBtn').onclick=e=>{e.stopPropagation();openPause();};
function openPause(){if(state==='menu'||state==='results')return;unlockPointer();$('pRestart').hidden=NET.role!=='off';show('pause');if(NET.role==='off')paused=true;}
let paused=false;
$('pResume').onclick=()=>{show('');paused=false;if(!isTouch)lockPointer();};
$('pRestart').onclick=()=>{paused=false;const grid=racers.map(r=>({id:r.id,name:r.name,veh:r.veh,ai:r.ai,skill:r.skill,av:r.av}));startRace({track:trackI,grid});};
$('pQuit').onclick=()=>{paused=false;if(NET.role==='client')netSend(NET.host,{t:'quit'});backToMenu();};
$('resetBtn').onclick=e=>{e.stopPropagation();resetMe();};
function resetMe(){if(!me||me.fin||state!=='race')return;me.d=0;me.psi=0;me.spd=0;me.st=0;toast('Back on track!');}
$('autoBtn').onclick=e=>{e.stopPropagation();SV.autoGas=!autoGas();saveNow();$('autoBtn').classList.toggle('on',autoGas());toast(autoGas()?'Auto gas ON: just steer and brake':'Auto gas OFF: hold GAS to go');};
$('nBtn').onclick=()=>{unlockPointer();if(NET.role==='off'&&state!=='menu'&&state!=='results')paused=true;$('leave').classList.add('show');};
$('leaveNo').onclick=()=>{$('leave').classList.remove('show');paused=false;if(state==='race'||state==='count'){if(!isTouch)lockPointer();}};
$('leaveYes').onclick=()=>{try{if(NET.role!=='off')leaveParty(true);}catch(e){}try{if(document.fullscreenElement)document.exitFullscreen();}catch(e){}location.href=HUB;};

// ---------------- input ----------------
const inp={l:0,r:0,g:0,b:0,ax:0};const canvas=$('c');
const keyMap={arrowleft:'l',a:'l',arrowright:'r',d:'r',arrowup:'g',w:'g',arrowdown:'b',s:'b',' ':'b'};
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(keyMap[k]){inp[keyMap[k]]=1;e.preventDefault();}if(k==='r'&&!e.repeat)resetMe();if(k==='c')lookBack=true;if(k==='escape'||k==='p'){if(state==='race'||state==='count')openPause();}});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(keyMap[k])inp[keyMap[k]]=0;if(k==='c')lookBack=false;});
function hold(id,key){const el=$(id);const on=e=>{e.preventDefault();e.stopPropagation();inp[key]=1;el.classList.add('on');initAudio();};const off=e=>{e.preventDefault();inp[key]=0;el.classList.remove('on');};
  el.addEventListener('pointerdown',on);el.addEventListener('pointerup',off);el.addEventListener('pointercancel',off);el.addEventListener('pointerleave',off);}
hold('tL','l');hold('tR','r');hold('tG','g');hold('tB','b');
function lockPointer(){if(isTouch||AUTO)return;try{const r=canvas.requestPointerLock&&canvas.requestPointerLock();if(r&&r.catch)r.catch(()=>{});}catch(e){}}
function unlockPointer(){try{if(document.pointerLockElement)document.exitPointerLock();}catch(e){}}
canvas.addEventListener('click',()=>{initAudio();if(state==='race'||state==='count')lockPointer();});
function fullscreen(){try{const d=document.documentElement;if(isTouch&&!document.fullscreenElement&&d.requestFullscreen)d.requestFullscreen().catch(()=>{});}catch(e){}}
document.addEventListener('pointerdown',()=>{if(isTouch&&(state==='count'||state==='race'))fullscreen();},{passive:true});

// =====================================================================
//  LAN PARTY (WebRTC data channels, up to 10 racers; host runs the AI)
// =====================================================================
const NET={role:'off',code:null,peers:[],host:null,myId:null,members:[],track:0,snapT:0,sendT:0,sig:null,lastSnap:0};
const ICE={iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'}]};
const waitIce=pc=>new Promise(r=>{if(pc.iceGatheringState==='complete')return r();const t=setTimeout(r,4000);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);r();}});});
function myId(){return NET.myId||(NET.myId=(fb&&fb.auth.currentUser?fb.auth.currentUser.uid:'d'+Math.random().toString(36).slice(2,10)));}
function rawSend(dc,s){try{if(dc&&dc.readyState==='open')dc.send(s);}catch(e){}}
function netSend(peer,o){if(peer)rawSend(peer.rel,JSON.stringify(o));}
function netFast(peer,o){if(!peer)return;const dc=peer.fast&&peer.fast.readyState==='open'?peer.fast:peer.rel;if(dc&&dc.bufferedAmount<100000)rawSend(dc,JSON.stringify(o));}
function onRaw(peer,data){let m;try{m=JSON.parse(data);}catch(e){return;}if(NET.role==='host')hostMsg(peer,m);else clientMsg(m);}
function wireDc(peer,dc){if(dc.label==='rel')peer.rel=dc;else peer.fast=dc;dc.onmessage=e=>onRaw(peer,e.data);
  if(dc.label==='rel'){dc.onopen=()=>{if(NET.role==='client')netSend(peer,{t:'hello',id:myId(),name:prof.name||'Player',veh:SV.sel,av:prof.av||AV.DEFAULT_AV});};dc.onclose=()=>peerGone(peer);}}
function peerGone(peer){if(peer.gone)return;peer.gone=true;try{peer.pc.close();}catch(e){}
  if(NET.role==='host'){NET.peers=NET.peers.filter(q=>q!==peer);const r=racers.find(x=>x.id===peer.id);if(r&&state!=='menu'){r.remote=false;r.ai=true;r.human=false;r.skill=0.96;toast(peer.name+' left (an AI took over)');}
    else if(peer.name)toast(peer.name+' left the party.');netLobby();}
  else{toast('Lost connection to the party host.');leaveParty(true);if(state!=='menu'&&state!=='results')backToMenu();}}
// signaling: Firestore when signed in, BroadcastChannel in demo mode
const CH='nr'+(BIKE?'b':'c');
function sigHost(code,onJoin){if(DEMO){const bc=new BroadcastChannel(CH+'-'+code);bc.onmessage=e=>{const m=e.data;if(m.k==='join')onJoin(m.id,m.name,m.offer,ans=>bc.postMessage({k:'ans',to:m.id,ans}));if(m.k==='ping')bc.postMessage({k:'pong',to:m.id});};return Promise.resolve(()=>bc.close());}
  const {F,fs}=fb;const pref=F.doc(fs,'parties',CH+code);return F.setDoc(pref,{host:myId(),name:prof.name||'Player',t:Date.now()}).then(()=>{const seen=new Set();
    const un=F.onSnapshot(F.collection(fs,'parties',CH+code,'peers'),s=>{s.docChanges().forEach(c=>{const d=c.doc.data();if(c.type==='removed'||seen.has(c.doc.id)||!d.offer||d.answer)return;seen.add(c.doc.id);
      onJoin(c.doc.id,d.name,d.offer,ans=>F.updateDoc(c.doc.ref,{answer:ans||'FULL'}).catch(()=>{}));});});
    return ()=>{un();F.deleteDoc(pref).catch(()=>{});};});}
function sigJoin(code,name,offer,onAns){if(DEMO){return new Promise((res,rej)=>{const bc=new BroadcastChannel(CH+'-'+code);const id=myId();let ok=false;
    bc.onmessage=e=>{const m=e.data;if(m.to!==id)return;if(m.k==='pong'&&!ok){ok=true;bc.postMessage({k:'join',id,name,offer});res(()=>bc.close());}if(m.k==='ans')onAns(m.ans);};
    bc.postMessage({k:'ping',id});setTimeout(()=>{if(!ok){bc.close();rej(new Error('nocode'));}},1500);});}
  const {F,fs}=fb;return F.getDoc(F.doc(fs,'parties',CH+code)).then(s=>{if(!s.exists()||Date.now()-(s.data().t||0)>6*3600e3)throw new Error('nocode');
    const r=F.doc(fs,'parties',CH+code,'peers',myId());return F.setDoc(r,{name,offer,t:Date.now()}).then(()=>{const un=F.onSnapshot(r,d=>{const x=d.data();if(x&&x.answer)onAns(x.answer);});return ()=>{un();F.deleteDoc(r).catch(()=>{});};});});}
async function hostParty(){if(NET.role!=='off')return;if(!window.RTCPeerConnection){toast('This browser can\'t do parties.');return;}
  const L='ABCDEFGHJKMNPQRSTUVWXYZ';const code=Array.from({length:4},()=>L[(Math.random()*L.length)|0]).join('');
  NET.role='host';NET.code=code;NET.peers=[];netLobby();
  try{NET.sig=await sigHost(code,async(id,name,offer,answer)=>{if(NET.peers.length>=MAXP-1||state!=='menu'){answer(null);return;}
      const pc=new RTCPeerConnection(ICE);const peer={id,name,pc,ready:false};NET.peers.push(peer);pc.ondatachannel=e=>wireDc(peer,e.channel);
      pc.onconnectionstatechange=()=>{if(['failed','closed'].includes(pc.connectionState))peerGone(peer);};
      try{await pc.setRemoteDescription({type:'offer',sdp:offer});await pc.setLocalDescription(await pc.createAnswer());await waitIce(pc);answer(pc.localDescription.sdp);}catch(e){peerGone(peer);}
      setTimeout(()=>{if(!peer.ready)peerGone(peer);},25000);});toast('🎉 Party made! Code: '+code);}
  catch(e){toast('Couldn\'t make a party. (Did you update the Firestore rules?)');leaveParty(true);}}
function hostMsg(peer,m){if(m.t==='hello'){peer.ready=true;peer.name=String(m.name||'Player').slice(0,20);peer.veh=clamp(m.veh|0,0,9);peer.av=m.av||null;sfx('buy');toast('🎉 '+peer.name+' joined the party!');netLobby();}
  else if(m.t==='veh'){peer.veh=clamp(m.veh|0,0,9);netLobby();}
  else if(m.t==='i'){const r=racers.find(x=>x.id===peer.id);if(r&&r.remote){r.net=m;}}
  else if(m.t==='quit'){const r=racers.find(x=>x.id===peer.id);if(r&&state!=='menu'){r.remote=false;r.ai=true;r.human=false;toast(peer.name+' left the race (an AI took over)');}}}
function netLobby(){if(NET.role!=='host'){renderParty();return;}NET.track=SV.track;
  NET.members=[{id:myId(),name:prof.name||'Player',veh:SV.sel,host:true}].concat(NET.peers.filter(p=>p.ready).map(p=>({id:p.id,name:p.name,veh:p.veh})));
  for(const pr of NET.peers)if(pr.ready)netSend(pr,{t:'lobby',members:NET.members,track:NET.track,code:NET.code});renderParty();}
function netVeh(){if(NET.role==='client')netSend(NET.host,{t:'veh',veh:SV.sel});else netLobby();}
function hostStart(){const humans=[{id:myId(),name:prof.name||'Player',veh:SV.sel,av:prof.av||AV.DEFAULT_AV}].concat(NET.peers.filter(p=>p.ready).map(p=>({id:p.id,name:p.name,veh:p.veh,av:p.av})));
  const grid=makeGrid(humans);for(const pr of NET.peers)if(pr.ready)netSend(pr,{t:'start',track:SV.track,grid});startRace({track:SV.track,grid});}
const r2=v=>Math.round(v*100)/100;
function netHostTick(dt){NET.snapT-=dt;if(NET.snapT>0)return;NET.snapT=1/15;
  const R=racers.map(r=>[r2(r.s),r2(r.d),r2(r.psi),r2(r.spd),r2(r.st),r2(r.fin),r2(r.rpm),r.thr?1:0]);
  for(const pr of NET.peers)if(pr.ready)netFast(pr,{t:'s',T:r2(raceT),R});}
// client side
async function joinParty(code){code=String(code||'').toUpperCase().replace(/[^A-Z]/g,'');if(code.length!==4){toast('Party codes are 4 letters.');return;}
  if(NET.role!=='off')return;if(!window.RTCPeerConnection){toast('This browser can\'t do parties.');return;}
  NET.role='client';NET.code=code;NET.members=[];renderParty('Connecting to party '+code+'…');
  const pc=new RTCPeerConnection(ICE);const peer={id:'host',pc};NET.host=peer;NET.peers=[];
  wireDc(peer,pc.createDataChannel('rel'));wireDc(peer,pc.createDataChannel('fast',{ordered:false,maxRetransmits:0}));
  pc.onconnectionstatechange=()=>{if(['failed','closed'].includes(pc.connectionState))peerGone(peer);};
  try{await pc.setLocalDescription(await pc.createOffer());await waitIce(pc);
    NET.sig=await sigJoin(code,prof.name||'Player',pc.localDescription.sdp,async ans=>{if(ans==='FULL'||ans==null){toast('That party is full or already racing.');leaveParty(true);return;}
      if(pc.signalingState!=='have-local-offer')return;try{await pc.setRemoteDescription({type:'answer',sdp:ans});}catch(e){}});
    setTimeout(()=>{if(NET.role==='client'&&!NET.members.length){toast('Couldn\'t connect. Make sure you\'re on the same Wi-Fi and the code is right.');leaveParty(true);}},20000);}
  catch(e){toast(e.message==='nocode'?'No party with code '+code+'.':'Couldn\'t join. (Did you update the Firestore rules?)');leaveParty(true);}}
function clientMsg(m){if(m.t==='lobby'){const first=!NET.members.length;NET.members=m.members;NET.track=m.track;if(SV.track!==m.track){SV.track=m.track;if(state==='menu'){renderMenu();buildShowcase();}}
    if(first){toast('🎉 Joined '+m.members[0].name+'\'s party!');sfx('buy');}renderParty();}
  else if(m.t==='start'){if(state!=='menu')backToMenu();startRace({track:m.track,grid:m.grid});}
  else if(m.t==='s'){if(state==='count'||state==='race'){NET.lastSnap=performance.now();if(Math.abs(raceT-m.T)>0.25)raceT=m.T;
      m.R.forEach((a,i)=>{const r=racers[i];if(!r||r===me)return;r.net={s:a[0],d:a[1],psi:a[2],spd:a[3],st:a[4],fin:a[5],rpm:a[6],thr:a[7]};});}}
  else if(m.t==='end'){if(state==='menu')return;for(const [id,fin,est] of m.o){const r=racers.find(x=>x.id===id);if(r){r.fin=fin;r.est=!!est;}}showResults(m.o.map(([id])=>racers.find(x=>x.id===id)).filter(Boolean));}
  else if(m.t==='bye'){toast('The host closed the party.');leaveParty(true);if(state!=='menu')backToMenu();}}
function netClientTick(dt){NET.sendT-=dt;if(NET.sendT>0)return;NET.sendT=1/20;netFast(NET.host,{t:'i',s:r2(me.s),d:r2(me.d),psi:r2(me.psi),spd:r2(me.spd),st:r2(me.st),fin:r2(me.fin),rpm:r2(me.rpm),thr:me.thr?1:0});}
function remoteTick(r,dt){const n=r.net;if(!n){return;}// extrapolate then ease toward the latest network state
  r.s+=r.spd*Math.cos(r.psi)*dt;const k=Math.min(1,dt*8);if(Math.abs(n.s-r.s)>40)r.s=n.s;else r.s+=(n.s-r.s)*k;n.s+=n.spd*Math.cos(n.psi)*dt;
  r.d+=(n.d-r.d)*k;r.psi+=wrapA(n.psi-r.psi)*k;r.spd+=(n.spd-r.spd)*k;r.st=n.st;r.rpm=n.rpm;r.thr=n.thr;if(n.fin&&!r.fin)r.fin=n.fin;
  const w=r.st*steerMax(r.spd);r.lean+=((BIKE?clamp(Math.atan(r.spd*w/9.8),-0.9,0.9):0)-r.lean)*Math.min(1,dt*6);}
function leaveParty(silent){if(NET.role==='host')for(const pr of NET.peers)netSend(pr,{t:'bye'});
  for(const pr of NET.peers)try{pr.pc.close();}catch(e){}if(NET.host)try{NET.host.pc.close();}catch(e){}if(NET.sig)try{NET.sig();}catch(e){}
  NET.role='off';NET.code=null;NET.peers=[];NET.host=null;NET.members=[];NET.sig=null;renderParty();if(!silent)toast('You left the party.');}
function renderParty(msg){const box=$('party');if(!box)return;const inP=NET.role!=='off';$('pOff').hidden=inP;$('pOn').hidden=!inP;
  if(inP){$('pCode').textContent=NET.code||'····';const l=$('pList');l.innerHTML='';if(msg&&!NET.members.length){l.textContent=msg;}
    for(const mb of NET.members){const d=document.createElement('div');d.className='pm';d.textContent=(mb.host?'👑 ':'🎮 ')+mb.name+' · '+VEH[mb.veh|0].n;l.append(d);}
    $('pInfo').textContent=NET.role==='host'?(NET.members.length+'/10 racers · AI fill the empty spots · you pick the track'):'The host picks the track and starts the race';
    $('raceBtn').textContent=NET.role==='client'?'⏳ Waiting for host':'🏁 Start party race';}
  else $('raceBtn').textContent='🏁 RACE!';}
$('hostBtn').onclick=()=>{initAudio();sfx('click');hostParty();};
$('joinBtn').onclick=()=>{initAudio();sfx('click');joinParty($('joinCode').value);};
$('leaveP').onclick=()=>{sfx('click');leaveParty();};

// ---------------- main loop ----------------
let last=performance.now();
function loop(now){requestAnimationFrame(loop);const dt=Math.min(0.05,(now-last)/1000);last=now;frame++;
  if(state==='menu'){updateShowcase(dt);}
  else if(!(paused&&NET.role==='off')){step(dt);if(state!=='results'&&state!=='menu'){updateCamera(dt);hud();}}
  audioTick();renderer.render(scene,camera);}
function ready(){buildShowcase();renderMenu();$('loading').style.display='none';show('menu');requestAnimationFrame(loop);
  if(AUTO){setTimeout(()=>$('raceBtn').click(),300);}}
initAccount().catch(e=>{console.error(e);toast('Couldn\'t connect. Check your internet.');});
function coverShot(r){if(cockpit)cockpit.g.visible=false;const fx=-Math.sin(r.yaw),fz=-Math.cos(r.yaw),lx=-Math.cos(r.yaw),lz=Math.sin(r.yaw);const D=BIKE?4:8.5;
  camera.position.set(r.wx+fx*D+lx*D*0.6,r.wy+(BIKE?1.3:2.6),r.wz+fz*D+lz*D*0.6);camera.rotation.set(0,0,0);camera.lookAt(r.wx-fx*(BIKE?D*0.6:1.5),r.wy+(BIKE?0.7:0.2),r.wz-fz*(BIKE?D*0.6:1.5));camera.fov=50;camera.aspect=1;camera.updateProjectionMatrix();
  for(const q of racers)if(q.tag)q.tag.visible=false;renderer.render(scene,camera);}
window.__nr={coverShot,get racers(){return racers;},get me(){return me;},get TK(){return TK;},step,startRace,makeGrid,endRace,get state(){return state;},set raceT(v){raceT=v;},get raceT(){return raceT;},
  render:()=>renderer.render(scene,camera),updateCamera,buildTrack,inp,SV,NET,hud,placeRacer,integrate,aiControl,VEH,TRACKS};
})();
