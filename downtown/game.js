// =====================================================================
//  DOWNTOWN NELVIN — 15-player battle royale (original map & art)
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
function wrapA(a){return ((a+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;}

// ---------------- renderer ----------------
let renderer;
try{renderer=new T.WebGLRenderer({canvas:$('c'),antialias:true,alpha:true,powerPreference:'high-performance'});}catch(e){$('err').style.display='grid';return;}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.35));
const scene=new T.Scene();const camera=new T.PerspectiveCamera(70,1,0.1,700);
scene.add(new T.HemisphereLight(0xffffff,0x8a90a8,0.66));const sun=new T.DirectionalLight(0xfff4e0,0.62);sun.position.set(-40,90,30);scene.add(sun);
const SKY=cvs(4,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#3d8bff');g.addColorStop(0.6,'#a8d2ff');g.addColorStop(1,'#eaf4ff');x.fillStyle=g;x.fillRect(0,0,w,h);});

// ---------------- profile ----------------
const GLIDERS=[
  {id:'classic',name:'Classic Wing',lvl:1},{id:'umbrella',name:'Sunny Umbrella',lvl:1},{id:'paper',name:'Paper Plane',lvl:2},{id:'parachute',name:'Parachute',lvl:3},
  {id:'bat',name:'Night Wings',lvl:5},{id:'pizza',name:'Pizza Slice',lvl:7},{id:'rocket',name:'Rocket Board',lvl:10},{id:'golden',name:'Golden Wing',lvl:15}];
let prof={name:'Player',nb:0,av:AV.DEFAULT_AV,dn:{xp:0,wins:0,kills:0,matches:0,glider:'classic'}};
let fb=null,userRef=null;
function dn(){const d=prof.dn||{};return {xp:d.xp|0,wins:d.wins|0,kills:d.kills|0,matches:d.matches|0,glider:d.glider||'classic'};}
function levelOf(xp){let L=1,need=100;while(xp>=need){xp-=need;L++;need=100+25*(L-1);}return {L,into:xp,need};}
async function initAccount(){
  if(DEMO){prof={name:'Nelvin',nb:40,av:Object.assign({},AV.DEFAULT_AV,{shirt:'boss_tee',glasses:'black'}),dn:{xp:1650,wins:1,kills:23,matches:12,glider:'classic'}};onProfile();return;}
  const base='https://www.gstatic.com/firebasejs/10.12.2/';
  const [A,Au,F]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
  const app=A.initializeApp({apiKey:"AIzaSyD-8JjmOMX7tpdKqsgCJc8B_Gdi0TzYqpA",authDomain:"nelvin-f41a5.firebaseapp.com",projectId:"nelvin-f41a5",
    storageBucket:"nelvin-f41a5.firebasestorage.app",messagingSenderId:"691809038225",appId:"1:691809038225:web:910d821dfafbedeaa3f430"});
  const auth=Au.getAuth(app),fs=F.getFirestore(app);fb={Au,F,auth,fs};
  Au.onAuthStateChanged(auth,u=>{if(!u){location.replace(HUB+'?next=downtown');return;}
    userRef=F.doc(fs,'users',u.uid);if(!window.__hb){window.__hb=1;(function hb(){const go=()=>{if(!document.hidden)F.setDoc(F.doc(fs,'presence',u.uid),{game:'downtown',t:Date.now()}).catch(()=>{});};go();setInterval(go,45000);})();}F.onSnapshot(userRef,s=>{if(!s.exists())return;prof=Object.assign({name:u.displayName||'Player'},s.data());onProfile();},()=>toast('Couldn\'t load your profile.'));});
}
function saveDn(patch){if(DEMO){prof.dn=Object.assign(dn(),patch);onProfile();return;}if(userRef)fb.F.setDoc(userRef,{dn:patch},{merge:true}).catch(()=>toast('Couldn\'t save.'));}
function addMatchStats(xp,kills,win){if(DEMO){const d=dn();d.xp+=xp;d.kills+=kills;d.matches++;if(win)d.wins++;prof.dn=d;onProfile();return;}
  if(!userRef)return;const I=fb.F.increment;const p={xp:I(xp),kills:I(kills),matches:I(1)};if(win)p.wins=I(1);fb.F.setDoc(userRef,{dn:p},{merge:true}).catch(()=>{});}
function addNB(n){if(DEMO){prof.nb+=n;onProfile();return;}if(userRef)fb.F.setDoc(userRef,{nb:fb.F.increment(n)},{merge:true}).catch(()=>{});}

// ---------------- weapons & items ----------------
const RAR=[{n:'Common',c:0xb0b4bd,css:'#9aa0ab',m:1.0},{n:'Uncommon',c:0x4fd46a,css:'#3fbf5a',m:1.06},{n:'Rare',c:0x3f8bff,css:'#3f8bff',m:1.12},{n:'Epic',c:0xb05cff,css:'#a64dff',m:1.18},{n:'Legendary',c:0xffb21a,css:'#f5a200',m:1.25}];
const WEP={
  pistol:{name:'Pistol',dmg:24,rate:6.5,mag:16,reload:1.3,spread:0.022,aimSpread:0.008,range:60,auto:false,score:1.0,icon:'🔫'},
  smg:{name:'SMG',dmg:16,rate:12,mag:30,reload:2.0,spread:0.04,aimSpread:0.026,range:45,auto:true,score:2.2,icon:'🔫'},
  ar15:{name:'AR-15',dmg:30,rate:5.5,mag:30,reload:2.2,spread:0.03,aimSpread:0.011,range:110,auto:true,score:2.6,icon:'🔫'},
  ak47:{name:'AK-47',dmg:36,rate:4.8,mag:30,reload:2.4,spread:0.038,aimSpread:0.016,range:110,auto:true,score:2.8,icon:'🔫'},
  scar:{name:'SCAR',dmg:39,rate:5.5,mag:30,reload:2.3,spread:0.026,aimSpread:0.008,range:120,auto:true,score:3.3,icon:'🔫'},
  pump:{name:'Pump Shotgun',dmg:11,pellets:9,rate:0.9,mag:5,reload:4.2,spread:0.085,aimSpread:0.07,range:22,auto:false,score:3.0,icon:'🔫'},
  sniper:{name:'Sniper',dmg:105,rate:0.55,mag:1,reload:2.4,spread:0.12,aimSpread:0.0008,range:400,auto:false,score:2.5,icon:'🎯',scope:true},
};
const HEALS={bandage:{name:'Bandages',hp:15,max:75,time:2.6,stack:10,icon:'🩹',give:5},medkit:{name:'Med Kit',hp:100,max:100,time:6,stack:3,icon:'➕',give:1},
  minishield:{name:'Mini Shield',sh:25,max:50,time:1.6,stack:6,icon:'🧪',give:3},shield:{name:'Shield Potion',sh:50,max:100,time:4,stack:3,icon:'🛡️',give:1}};
function wscore(it){if(!it)return 0;if(it.kind==='gun')return WEP[it.type].score*RAR[it.rar].m;return 0.6;}
function rollRar(chest){const r=Math.random();if(chest)return r<0.35?1:r<0.7?2:r<0.92?3:4;return r<0.4?0:r<0.72?1:r<0.92?2:r<0.99?3:4;}
function rollGun(chest){const tbl=[['pistol',20],['smg',18],['ar15',18],['ak47',14],['scar',8],['pump',15],['sniper',5]];const tot=tbl.reduce((a,b)=>a+b[1],0);let x=Math.random()*tot;
  for(const [t,w] of tbl)if((x-=w)<0)return {kind:'gun',type:t,rar:rollRar(chest),mag:WEP[t].mag};return {kind:'gun',type:'pistol',rar:0,mag:16};}
function rollHeal(){const t=pick(['bandage','bandage','medkit','minishield','minishield','shield']);return {kind:'heal',type:t,count:HEALS[t].give};}
function gunModel(type,rar){const g=new T.Group();const dk=M(0x2a2c33),ac=M(RAR[rar].c);
  const L={pistol:0.5,smg:0.7,ar15:1.05,ak47:1.05,scar:1.0,pump:1.15,sniper:1.45}[type];
  add(g,outline(mesh(box(0.12,0.16,L),dk,0,0,-L/2),0.015));
  add(g,mesh(box(0.125,0.05,L*0.55),ac,0,0.06,-L*0.45));
  add(g,mesh(box(0.09,0.22,0.12),dk,0,-0.16,-0.08)).rotation.x=0.25;
  if(type!=='pistol'){add(g,mesh(box(0.1,0.24,0.1),type==='ak47'?M(0x8a5a2b):dk,0,-0.16,-L*0.55)).rotation.x=type==='ak47'?0.35:0;add(g,mesh(box(0.1,0.13,0.32),type==='ak47'?M(0x8a5a2b):dk,0,-0.02,0.16));}
  if(type==='pump')add(g,mesh(box(0.13,0.1,0.3),M(0x8a5a2b),0,-0.1,-L*0.7));
  if(type==='sniper'||type==='scar'||type==='ar15')add(g,mesh(cyl(0.045,0.045,type==='sniper'?0.45:0.22,10),M(0x111114),0,0.13,-L*0.45)).rotation.x=Math.PI/2;
  g.userData.len=L;return g;}

// ---------------- gliders ----------------
const stripes=(a,b)=>cvs(128,32,(x,w,h)=>{for(let i=0;i<8;i++){x.fillStyle=i%2?b:a;x.fillRect(i*16,0,16,h);}});
function triGeo(pts){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.computeVertexNormals();return g;}
function gliderMesh(id){const g=new T.Group();const DS=T.DoubleSide;
  const sail=(mat)=>{const m=new T.Mesh(triGeo([0,0.2,-1.2, -1.9,0,0.7, 1.9,0,0.7]),mat);return m;};
  const frame=(c)=>{add(g,mesh(cyl(0.035,0.035,3.6,6),M(c),0,0.02,0.7)).rotation.z=Math.PI/2;add(g,mesh(cyl(0.03,0.03,1.2,6),M(c),0,-0.6,0.3));};
  if(id==='classic'||id==='golden'){const gold=id==='golden';const t=stripes(gold?'#ffd23f':'#4f8bff',gold?'#fff1a8':'#ffd23f');
    add(g,sail(new T.MeshToonMaterial({map:t,side:DS,gradientMap:AV.GRAD,emissive:gold?0x553300:0})));frame(gold?0xffc21a:0x333344);}
  else if(id==='umbrella'){const c=new T.Mesh(new T.ConeGeometry(1.5,0.7,12,1,true),new T.MeshToonMaterial({map:stripes('#ff5fa2','#ffffff'),side:DS,gradientMap:AV.GRAD}));c.position.y=0.35;g.add(c);
    add(g,mesh(cyl(0.03,0.03,1.4,6),M(0x333344),0,-0.35,0));}
  else if(id==='paper'){const m=new T.MeshToonMaterial({color:0xffffff,side:DS,gradientMap:AV.GRAD});
    add(g,new T.Mesh(triGeo([0,0.1,-1.4, -1.4,0.2,0.8, 0,-0.2,0.8]),m));add(g,new T.Mesh(triGeo([0,0.1,-1.4, 0,-0.2,0.8, 1.4,0.2,0.8]),m));frame(0x9aa0ab);}
  else if(id==='parachute'){const c=new T.Mesh(new T.SphereGeometry(1.6,14,8,0,Math.PI*2,0,Math.PI/2.4),new T.MeshToonMaterial({map:stripes('#36c9b8','#ffffff'),side:DS,gradientMap:AV.GRAD}));c.position.y=0.4;g.add(c);
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2;const l=add(g,mesh(cyl(0.01,0.01,1.6,4),MB(0xffffff),Math.cos(a)*0.7,-0.2,Math.sin(a)*0.7));l.rotation.z=Math.cos(a)*0.5;l.rotation.x=-Math.sin(a)*0.5;}}
  else if(id==='bat'){const m=new T.MeshToonMaterial({color:0x3a1f5c,side:DS,gradientMap:AV.GRAD});for(const s of [-1,1]){const sh=new T.Shape();sh.moveTo(0,0);sh.lineTo(1.9*s,0.5);sh.lineTo(1.5*s,-0.1);sh.lineTo(1.1*s,0.15);sh.lineTo(0.7*s,-0.15);sh.lineTo(0.3*s,0.1);sh.lineTo(0,0);
      const w=new T.Mesh(new T.ShapeGeometry(sh),m);w.rotation.x=-Math.PI/2;g.add(w);}frame(0x222222);}
  else if(id==='pizza'){const sh=new T.Shape();sh.moveTo(0,-1.4);sh.lineTo(-1.5,0.8);sh.lineTo(1.5,0.8);sh.lineTo(0,-1.4);const s=new T.Mesh(new T.ShapeGeometry(sh),new T.MeshToonMaterial({color:0xffcf4a,side:DS,gradientMap:AV.GRAD}));s.rotation.x=-Math.PI/2;g.add(s);
    add(g,mesh(cyl(0.12,0.12,3.1,8),M(0xc8843c),0,0.05,0.8)).rotation.z=Math.PI/2;for(const [x,z] of [[0,-0.4],[-0.5,0.35],[0.5,0.3],[0,0.45]])add(g,mesh(cyl(0.22,0.22,0.04,12),M(0xd63a2a),x,0.04,z));}
  else if(id==='rocket'){add(g,outline(mesh(box(0.7,0.12,1.8),M(0x2f6bff),0,-3.05,0),0.02));for(const s of [-1,1]){add(g,mesh(cyl(0.12,0.12,0.5,10),M(0xb8c0cc),s*0.25,-3.12,0.85)).rotation.x=Math.PI/2;
      const f=add(g,mesh(G('fl',()=>new T.ConeGeometry(0.1,0.5,8)),MB(0xffa020),s*0.25,-3.12,1.25));f.rotation.x=-Math.PI/2;}g.userData.board=true;}
  return g;}

// ---------------- world: collision grid ----------------
let boxes=[],ramps=[],grid=new Map();const CELL=12;let stamp=1;
const ck=(i,j)=>i*1000+j;
function gridAdd(b){const i0=Math.floor(b.x0/CELL),i1=Math.floor(b.x1/CELL),j0=Math.floor(b.z0/CELL),j1=Math.floor(b.z1/CELL);
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const k=ck(i,j);let a=grid.get(k);if(!a)grid.set(k,a=[]);a.push(b);}}
function nearBoxes(x,z,r,out){out.length=0;stamp++;const i0=Math.floor((x-r)/CELL),i1=Math.floor((x+r)/CELL),j0=Math.floor((z-r)/CELL),j1=Math.floor((z+r)/CELL);
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const a=grid.get(ck(i,j));if(!a)continue;for(const b of a)if(b.s!==stamp){b.s=stamp;out.push(b);}}return out;}
function solid(x0,x1,y0,y1,z0,z1,list){const b={x0:Math.min(x0,x1),x1:Math.max(x0,x1),y0,y1,z0:Math.min(z0,z1),z1:Math.max(z0,z1),s:0};boxes.push(b);gridAdd(b);if(list)list.push(b);return b;}
// merged visual geometry
const unitBox=new T.BoxGeometry(1,1,1).toNonIndexed();
function mergeBoxes(list){const P=unitBox.attributes.position.array,N=unitBox.attributes.normal.array;const pos=new Float32Array(list.length*P.length),nor=new Float32Array(list.length*P.length);let o=0;
  for(const b of list){const sx=b.x1-b.x0,sy=b.y1-b.y0,sz=b.z1-b.z0,cx=(b.x0+b.x1)/2,cy=(b.y0+b.y1)/2,cz=(b.z0+b.z1)/2;
    for(let i=0;i<P.length;i+=3){pos[o]=P[i]*sx+cx;pos[o+1]=P[i+1]*sy+cy;pos[o+2]=P[i+2]*sz+cz;nor[o]=N[i];nor[o+1]=N[i+1];nor[o+2]=N[i+2];o+=3;}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));return g;}
function edgeLines(list){const a=[];for(const b of list){const X=[b.x0,b.x1],Y=[b.y0,b.y1],Z=[b.z0,b.z1];
    for(const y of Y)for(const z of Z)a.push(X[0],y,z,X[1],y,z);for(const x of X)for(const z of Z)a.push(x,Y[0],z,x,Y[1],z);for(const x of X)for(const y of Y)a.push(x,y,Z[0],x,y,Z[1]);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));return new T.LineSegments(g,EDGE);}
const EDGE=new T.LineBasicMaterial({color:0x1b1530,transparent:true,opacity:0.55});
function addRamp(axis,lo,hi,c0,c1,yLow,yHigh,list){const r={axis,lo,hi,c0:Math.min(c0,c1),c1:Math.max(c0,c1),yLow,yHigh};ramps.push(r);
  // visual
  const len=Math.hypot(hi-lo,yHigh-yLow),ang=Math.atan2(yHigh-yLow,Math.abs(hi-lo));const w=r.c1-r.c0;
  const m=new T.Mesh(box(axis==='z'?w:len,0.25,axis==='z'?len:w),M(0xc9c2b8));const mid=(lo+hi)/2,cm=(r.c0+r.c1)/2,my=(yLow+yHigh)/2-0.13;
  if(axis==='z'){m.position.set(cm,my,mid);m.rotation.x=hi>lo?-ang:ang;}else{m.position.set(mid,my,cm);m.rotation.z=hi>lo?ang:-ang;}
  list.push(m);return r;}
function rampH(r,x,z){const a=r.axis==='z'?z:x,c=r.axis==='z'?x:z;if(c<r.c0||c>r.c1)return null;const lo=Math.min(r.lo,r.hi),hi=Math.max(r.lo,r.hi);if(a<lo-0.05||a>hi+0.05)return null;
  const t=clamp((a-r.lo)/(r.hi-r.lo),0,1);return r.yLow+t*(r.yHigh-r.yLow);}

// ---------------- world: town ----------------
let world=null;
const BLD_COL=[0xe76f51,0xf4a261,0x2a9d8f,0x8ab17d,0xb56576,0x7a7395,0x4d908e,0x5c80bc,0xd4a373,0xe9c46a];
function building(B,x,z,w,d,floors,col,fh=4){
  const t=0.4,x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2;const wl=[],fl=[],vis=[];
  const bd={x0,x1,z0,z1,floors,fh,doors:[],chestSpots:[],lootSpots:[]};
  const lA=[x0+t,x0+t+2.0],lB=[x0+t+2.0,x0+t+4.0],zs=z0+t+1.6,run=Math.min(6,d-t*2-3.2);bd.lA=lA;bd.lB=lB;bd.zs=zs;bd.run=run;
  solid(x0,x1,-0.5,0.05,z0,z1,fl);
  for(let f=0;f<floors;f++){const y0=f*fh;
    if(f>=1){const L=(f-1)%2===0?lA:lB;const h0=zs,h1=zs+run;
      solid(x0,x1,y0-0.3,y0,z0,h0,fl);solid(x0,x1,y0-0.3,y0,h1,z1,fl);solid(x0,L[0],y0-0.3,y0,h0,h1,fl);solid(L[1],x1,y0-0.3,y0,h0,h1,fl);}
    if(f<floors){const even=f%2===0;const L=even?lA:lB;if(even)addRamp('z',zs,zs+run,L[0],L[1],y0,y0+fh,vis);else addRamp('z',zs+run,zs,L[0],L[1],y0,y0+fh,vis);}
    // walls: front(z1) back(z0) left(x0) right(x1)
    const sides=[['z',z1,x0,x1],['z',z0,x0,x1],['x',x0,z0,z1],['x',x1,z0,z1]];
    sides.forEach(([ax,at,a0,a1],si)=>{const door=f===0&&(si===0||si===3);const len=a1-a0;
      const seg=(s0,s1,yy0,yy1)=>{if(s1-s0<0.05)return;if(ax==='z')solid(s0,s1,yy0,yy1,at-t/2,at+t/2,wl);else solid(at-t/2,at+t/2,yy0,yy1,s0,s1,wl);};
      if(door){const m=(a0+a1)/2;seg(a0,m-1.2,y0,y0+fh);seg(m+1.2,a1,y0,y0+fh);seg(m-1.2,m+1.2,y0+3,y0+fh);
        const out=ax==='z'?{x:m,z:at+1.6}:{x:at+1.6,z:m},inn=ax==='z'?{x:m,z:at-1.8}:{x:at-1.8,z:m};bd.doors.push({out,inn});}
      else{seg(a0,a1,y0,y0+1.1);seg(a0,a1,y0+2.6,y0+fh);const nW=Math.max(1,Math.floor(len/4.2));const gap=len/nW;
        for(let k=0;k<=nW;k++){const c=a0+k*gap;seg(Math.max(a0,c-(k===0||k===nW?0:0.7)),Math.min(a1,c+(k===0||k===nW?0.6:0.7)),y0+1.1,y0+2.6);}}});
    // spots for loot (avoid stairwell)
    for(let k=0;k<6;k++){const sx=rand(lB[1]+1,x1-1.2),sz=rand(z0+1.2,z1-1.2);if(sx<x1-1)bd.lootSpots.push({x:sx,z:sz,y:y0,f});}
    bd.chestSpots.push({x:x1-1.3,z:rand(z0+1.6,z1-1.6),y:y0,f});
  }
  const top=floors*fh;{const L=(floors-1)%2===0?lA:lB;const h0=zs,h1=zs+run;solid(x0,x1,top-0.3,top,z0,h0,fl);solid(x0,x1,top-0.3,top,h1,z1,fl);solid(x0,L[0],top-0.3,top,h0,h1,fl);solid(L[1],x1,top-0.3,top,h0,h1,fl);}
  for(const [ax,at,a0,a1] of [['z',z1,x0,x1],['z',z0,x0,x1],['x',x0,z0,z1],['x',x1,z0,z1]]){if(ax==='z')solid(a0,a1,top,top+1,at-t/2,at+t/2,wl);else solid(at-t/2,at+t/2,top,top+1,a0,a1,wl);}
  const wm=new T.Mesh(mergeBoxes(wl),M(col));const fm=new T.Mesh(mergeBoxes(fl),M(0xd9d4cb));B.add(wm);B.add(fm);B.add(edgeLines(wl.concat(fl)));for(const v of vis)B.add(v);
  world.blds.push(bd);return bd;}
function tree(B,x,z){B.add(mesh(cyl(0.35,0.5,3,8),M(0x7a5232),x,1.5,z));const c=outline(mesh(sph(2.2,12,10),M(0x3d9e4a),x,4.2,z),0.06);B.add(c);B.add(mesh(sph(1.5,10,8),M(0x58c463),x+0.8,5.2,z+0.3));solid(x-0.45,x+0.45,0,4,z-0.45,z+0.45);}
function car(B,x,z,rot){const g=add(B,new T.Group());g.position.set(x,0,z);g.rotation.y=rot;const c=pick([0xe63946,0x2a9df4,0x34c759,0xffd23f,0xf1f1f1]);
  add(g,outline(mesh(box(2,0.9,4.2),M(c),0,0.75,0),0.04));add(g,mesh(box(1.7,0.7,2),M(0x2b4058),0,1.5,-0.2));for(const sx of [-1,1])for(const sz of [-1.3,1.3])add(g,mesh(cyl(0.38,0.38,0.3,12),M(0x1c1c20),sx*0.95,0.38,sz)).rotation.z=Math.PI/2;
  const w=Math.abs(Math.sin(rot))>0.5;solid(x-(w?2.1:1),x+(w?2.1:1),0,1.85,z-(w?1:2.1),z+(w?1:2.1));}
function rock(B,x,z,s){const m=outline(mesh(G('rock',()=>new T.DodecahedronGeometry(1,0)),M(0x8d8f99),x,s*0.6,z),0.05);m.scale.set(s*1.3,s,s);m.rotation.y=rand(0,3);B.add(m);solid(x-s*1.1,x+s*1.1,0,s*1.5,z-s*0.9,z+s*0.9);}
function buildTown(){
  boxes=[];ramps=[];grid=new Map();world={g:new T.Group(),blds:[],chests:[],loot:[]};const B=world.g;
  const gt=cvs(1024,1024,(x,w,h)=>{x.fillStyle='#78b45a';x.fillRect(0,0,w,h);for(let i=0;i<4000;i++){x.fillStyle=`rgba(${50+Math.random()*40|0},${120+Math.random()*60|0},${40+Math.random()*30|0},.4)`;x.fillRect(Math.random()*w,Math.random()*h,3,3);}
    const S=w/320,P=v=>(v+160)*S;x.fillStyle='#c9c4ba';x.fillRect(P(-62),P(-62),124*S,124*S);
    x.fillStyle='#55585f';for(const r of [-56,0,56]){x.fillRect(P(-150),P(r-5),300*S,10*S);x.fillRect(P(r-5),P(-150),10*S,300*S);}
    x.fillStyle='#ffe066';for(const r of [-56,0,56])for(let k=-150;k<150;k+=8){x.fillRect(P(k),P(r)-1,4*S,2);x.fillRect(P(r)-1,P(k),2,4*S);}});
  const ground=new T.Mesh(G('gnd',()=>{const p=new T.PlaneGeometry(320,320);p.rotateX(-Math.PI/2);return p;}),new T.MeshToonMaterial({map:gt,gradientMap:AV.GRAD}));B.add(ground);
  const far=new T.Mesh(G('far',()=>{const p=new T.PlaneGeometry(1400,1400);p.rotateX(-Math.PI/2);return p;}),M(0x6aa64f));far.position.y=-0.05;B.add(far);
  solid(-400,400,-5,0,-400,400);
  // downtown
  const D=[[0,0,14,14,6],[-27,-26,12,16,4],[27,-24,16,12,3],[-28,26,14,12,3],[26,28,12,14,5],[0,-40,18,10,2],[0,40,18,10,2],[-44,0,10,18,3],[44,2,10,16,4],[-26,0,8,10,2],[24,0,8,10,2]];
  D.forEach(([x,z,w,d,f],i)=>building(B,x,z,w,d,f,BLD_COL[i%BLD_COL.length]));
  // big N sign on the tower
  const sign=new T.Mesh(box(5,5,0.3),[M(0xffd23f),M(0xffd23f),M(0xffd23f),M(0xffd23f),new T.MeshBasicMaterial({map:cvs(128,128,(x)=>{x.fillStyle='#ffd23f';x.fillRect(0,0,128,128);x.font='bold 110px Fredoka, Arial';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#1b1530';x.fillText('N',64,70);})}),M(0xffd23f)]);
  sign.position.set(0,27.6,0);B.add(sign);
  // outskirts: houses, warehouse, shop
  const H=[[-95,-30],[-100,30],[-80,90],[-20,100],[40,95],[100,60],[95,-10],[80,-90],[20,-100],[-40,-95]];
  H.forEach(([x,z],i)=>building(B,x,z,10,10,2,BLD_COL[(i+3)%BLD_COL.length]));
  building(B,-95,-95,24,16,1,0x9aa0ab,6);building(B,100,100,14,10,1,0xe63946);
  for(let i=0;i<70;i++){const a=rand(0,Math.PI*2),r=rand(68,150);const x=Math.cos(a)*r,z=Math.sin(a)*r;if(world.blds.some(b=>x>b.x0-4&&x<b.x1+4&&z>b.z0-4&&z<b.z1+4))continue;if(Math.abs(x)%56<7||Math.abs(z)%56<7)continue;(i%5===0?rock:tree)(B,x,z,rand(1,1.8));}
  for(let i=0;i<14;i++){const along=rand(-140,140),road=pick([-56,0,56]);const hz=Math.random()<0.5;const x=hz?along:road+pick([-2.5,2.5]),z=hz?road+pick([-2.5,2.5]):along;
    if(world.blds.some(b=>x>b.x0-3&&x<b.x1+3&&z>b.z0-3&&z<b.z1+3))continue;car(B,x,z,hz?Math.PI/2:0);}
  // loot
  for(const b of world.blds){for(const s of b.chestSpots)if(Math.random()<0.75)addChest(s.x,s.y,s.z);for(const s of b.lootSpots)if(Math.random()<0.38)dropItem(Math.random()<0.7?rollGun(false):rollHeal(),s.x,s.y,s.z);}
  for(let i=0;i<30;i++){const x=rand(-140,140),z=rand(-140,140);if(world.blds.some(b=>x>b.x0-1&&x<b.x1+1&&z>b.z0-1&&z<b.z1+1))continue;dropItem(Math.random()<0.6?rollGun(false):rollHeal(),x,0,z);}
  scene.add(B);}
const chestMat=M(0x9b6a2f),chestGold=MB(0xffd23f);
function addChest(x,y,z){const g=new T.Group();g.position.set(x,y,z);g.rotation.y=Math.PI/2;
  add(g,outline(mesh(box(1.1,0.6,0.7),chestMat,0,0.3,0),0.03));const lid=add(g,new T.Group());lid.position.set(0,0.6,0.35);add(lid,outline(mesh(box(1.1,0.25,0.7),chestMat,0,0.12,-0.35),0.03));
  add(g,mesh(box(1.14,0.1,0.74),chestGold,0,0.58,0));add(g,mesh(box(0.2,0.25,0.06),chestGold,0,0.45,-0.37));
  const glow=add(g,mesh(sph(0.9,12,8),new T.MeshBasicMaterial({color:0xffe066,transparent:true,opacity:0.18,depthWrite:false})));glow.position.y=0.5;
  world.g.add(g);world.chests.push({g,lid,glow,x,y,z,open:false});}
function itemVisual(it){const g=new T.Group();if(it.kind==='gun'){const m=gunModel(it.type,it.rar);m.rotation.y=Math.PI/2;m.position.x=m.userData.len/2;m.position.y=0.55;g.add(m);}
  else{const c=it.type==='shield'||it.type==='minishield'?0x3f8bff:it.type==='medkit'?0xffffff:0xf2e0c0;add(g,outline(mesh(it.type==='shield'?cyl(0.2,0.25,0.5,12):box(0.4,0.32,0.4),M(c),0,0.5,0),0.02));
    if(it.type==='medkit')add(g,mesh(box(0.42,0.1,0.1),MB(0xe23b3b),0,0.5,0));}
  const r=it.kind==='gun'?it.rar:it.type==='medkit'||it.type==='shield'?2:1;
  const ring=add(g,new T.Mesh(G('ring',()=>{const t=new T.RingGeometry(0.5,0.68,24);t.rotateX(-Math.PI/2);return t;}),new T.MeshBasicMaterial({color:RAR[r].c,transparent:true,opacity:0.7,side:T.DoubleSide})));ring.position.y=0.05;
  const beam=add(g,mesh(cyl(0.05,0.05,2,6),new T.MeshBasicMaterial({color:RAR[r].c,transparent:true,opacity:0.35}),0,1.2,0));return g;}
function dropItem(it,x,y,z){if(!it)return;const g=itemVisual(it);g.position.set(x,y,z);world.g.add(g);world.loot.push({it,g,x,y,z,t:rand(0,6)});}
function removeLoot(l){world.g.remove(l.g);const i=world.loot.indexOf(l);if(i>=0)world.loot.splice(i,1);}

// ---------------- raycast ----------------
const tmpB=[];
function rayBoxes(ox,oy,oz,dx,dy,dz,maxT){let best=maxT,hit=null;
  const ex=ox+dx*maxT,ez=oz+dz*maxT;const minx=Math.min(ox,ex),maxx=Math.max(ox,ex),minz=Math.min(oz,ez),maxz=Math.max(oz,ez);
  stamp++;const i0=Math.floor(minx/CELL),i1=Math.floor(maxx/CELL),j0=Math.floor(minz/CELL),j1=Math.floor(maxz/CELL);
  const ix=1/dx,iy=1/dy,iz=1/dz;
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const a=grid.get(ck(i,j));if(!a)continue;
    for(const b of a){if(b.s===stamp)continue;b.s=stamp;
      let t1=(b.x0-ox)*ix,t2=(b.x1-ox)*ix;let tmin=Math.min(t1,t2),tmax=Math.max(t1,t2);
      t1=(b.y0-oy)*iy;t2=(b.y1-oy)*iy;tmin=Math.max(tmin,Math.min(t1,t2));tmax=Math.min(tmax,Math.max(t1,t2));
      t1=(b.z0-oz)*iz;t2=(b.z1-oz)*iz;tmin=Math.max(tmin,Math.min(t1,t2));tmax=Math.min(tmax,Math.max(t1,t2));
      if(tmax>=Math.max(0,tmin)&&tmin<best&&tmin>0){best=tmin;hit=b;}}}
  return {t:best,b:hit};}
function raySphere(ox,oy,oz,dx,dy,dz,cx,cy,cz,r){const lx=cx-ox,ly=cy-oy,lz=cz-oz;const tc=lx*dx+ly*dy+lz*dz;if(tc<0)return -1;const d2=lx*lx+ly*ly+lz*lz-tc*tc;if(d2>r*r)return -1;return tc-Math.sqrt(r*r-d2);}
function rayPlayers(ox,oy,oz,dx,dy,dz,maxT,ignore){let best=maxT,hp=null,head=false;
  for(const p of players){if(p===ignore||!p.alive||p.inShip)continue;const lx=p.x-ox,lz=p.z-oz;const tc=lx*dx+lz*dz;if(tc<-1||tc>best+1)continue;
    const parts=[[1.72,0.3,true],[1.15,0.44,false],[0.55,0.4,false]];
    for(const [h,r,hd] of parts){const t=raySphere(ox,oy,oz,dx,dy,dz,p.x,p.y+h,p.z,r);if(t>0&&t<best){best=t;hp=p;head=hd;}}}
  return {t:best,p:hp,head};}
function los(a,b){const ox=a.x,oy=a.y+1.6,oz=a.z,tx=b.x-ox,ty=b.y+1.3-oy,tz=b.z-oz;const L=Math.hypot(tx,ty,tz);if(L<0.01)return true;
  const r=rayBoxes(ox,oy,oz,tx/L,ty/L,tz/L,L);return !r.b;}

// ---------------- players ----------------
const BOT_NAMES=['SpeedyMike','JellyJam','BeanBoss','ZoomZoe','TurboTy','NoodleNate','BubbleBea','DashDre','WobbleWes','KJ_Bounce','LilSprint','CrownChaser','QuickQuinn','Marz','JayRunz','BigBenny','PogoPete','RallyRae','NovaNia','Gizmo','HypeHank','Kickflip','Taco_T','RocketRiz','SirDives','Bloopy'];
let players=[],me=null;
function randomAv(){const O=AV.OPTIONS,I=AV.ITEMS;return {skin:pick(O.skin),hairStyle:pick(O.hairStyle)[0],hairColor:pick(O.hairColor),face:pick(O.face)[0],glasses:Math.random()<0.25?pick(['black','gold']):'none',
  build:pick(O.build)[0],shoes:pick(O.shoes),shirt:pick(I.shirt).id,pants:pick(I.pants).id,hat:Math.random()<0.3?pick(I.hat).id:'none'};}
function makeFig(av,glider,o){const ch=AV.build(av,{lite:!!o.lite});const g=new T.Group();g.add(ch.root);ch.root.scale.setScalar(0.82);
  const gun=add(ch.body,new T.Group());gun.position.set(0.14,0.6,-0.4);
  const gl=gliderMesh(glider);gl.position.y=3.0;gl.visible=false;g.add(gl);
  let tag=null;if(o.name){const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');x.font='bold 32px Fredoka, Arial';x.textAlign='center';x.textBaseline='middle';x.lineWidth=7;x.strokeStyle='rgba(20,16,40,.9)';x.strokeText(o.name,128,34);x.fillStyle='#fff';x.fillText(o.name,128,34);
    tag=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthWrite:false,transparent:true}));tag.scale.set(2,0.5,1);tag.position.y=2.3;g.add(tag);}
  return {g,ch,gun,gl,tag,gunKey:''};}
function makePlayer(isMe,name,av,glider,tier){const f=makeFig(av,glider,{lite:!isMe,name:isMe?null:name});
  return {isMe,name,f,x:0,y:120,z:0,vx:0,vy:0,vz:0,yaw:0,pitch:0,hp:100,sh:0,alive:true,inShip:true,mode:'ship',ground:null,wasGround:false,
    slots:[null,null,null,null,null],cur:0,cd:0,reloadT:0,useT:0,useItem:null,phase:0,t:rand(0,9),kills:0,place:0,lastHit:null,deadT:0,stormT:0,
    aim:false,trigger:false,firedHeld:false,
    ai:{tier,react:tier===0?0.22:tier===1?0.35:0.55,aimErr:tier===0?0.018:tier===1?0.032:0.05,think:0,target:null,seenT:0,path:[],goal:null,dropAt:null,lootT:0,strafe:1,strafeT:0,stuck:0,lastX:0,lastZ:0,side:0,sideT:0,burst:0,wander:null}};}
const PR=0.42,PH=1.8,GRAV=-24,RUN=6.2,JUMPV=7.6;
const cur=p=>p.slots[p.cur];
function stepPhys(p,dt,ix,iz,jump){
  const grounded=!!p.ground;
  if(p.mode==='ground'){const slow=p.useT>0?0.45:p.aim?0.7:1;const spd=RUN*slow;const a=(grounded?40:10)*dt;
    p.vx+=clamp(ix*spd-p.vx,-a,a);p.vz+=clamp(iz*spd-p.vz,-a,a);if(jump&&grounded){p.vy=JUMPV;p.ground=null;}
    p.vy=Math.max(-40,p.vy+GRAV*dt);}
  else if(p.mode==='sky'){const a=30*dt;p.vx+=clamp(ix*22-p.vx,-a,a);p.vz+=clamp(iz*22-p.vz,-a,a);p.vy=Math.max(-38,p.vy+GRAV*dt);if(p.y<42+groundUnder(p)){p.mode='glide';sfx('glide',p);}}
  else if(p.mode==='glide'){const a=14*dt;p.vx+=clamp(ix*13-p.vx,-a,a);p.vz+=clamp(iz*13-p.vz,-a,a);p.vy+=clamp(-7-p.vy,-30*dt,30*dt);}
  const prevY=p.y;p.wasGround=!!p.ground;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.ground=null;
  const nb=nearBoxes(p.x,p.z,PR+1,tmpB);
  for(const b of nb){const cx=clamp(p.x,b.x0,b.x1),cz=clamp(p.z,b.z0,b.z1);const dx=p.x-cx,dz=p.z-cz,d2=dx*dx+dz*dz;if(d2>=PR*PR)continue;const top=b.y1;
    if(p.vy<=0.01&&p.y<=top+0.02&&(prevY>=top-0.12||(p.wasGround&&p.y>=top-0.5))){p.y=top;p.vy=0;p.ground=b;continue;}
    if(p.y>=top||p.y+PH<=b.y0)continue;
    if(p.vy>0&&prevY+PH<=b.y0+0.12){p.y=b.y0-PH;p.vy=0;continue;}
    if(d2>1e-8){const d=Math.sqrt(d2),nx=dx/d,nz=dz/d;p.x+=nx*(PR-d);p.z+=nz*(PR-d);const vn=p.vx*nx+p.vz*nz;if(vn<0){p.vx-=vn*nx;p.vz-=vn*nz;}}
    else{const o=[p.x-b.x0,b.x1-p.x,p.z-b.z0,b.z1-p.z];const m=Math.min(...o);if(m===o[0])p.x=b.x0-PR;else if(m===o[1])p.x=b.x1+PR;else if(m===o[2])p.z=b.z0-PR;else p.z=b.z1+PR;}}
  for(const r of ramps){const h=rampH(r,p.x,p.z);if(h==null)continue;if(p.vy<=0.01&&p.y<=h+0.05&&prevY>=h-0.7){p.y=h;p.vy=0;p.ground=r;}}
  if(p.ground&&p.mode!=='ground'){p.mode='ground';p.f.gl.visible=false;if(p.isMe)sfx('land');}
  p.x=clamp(p.x,-158,158);p.z=clamp(p.z,-158,158);
}
function groundUnder(p){let h=0;for(const b of nearBoxes(p.x,p.z,1,tmpB))if(p.x>=b.x0&&p.x<=b.x1&&p.z>=b.z0&&p.z<=b.z1&&b.y1<=p.y&&b.y1>h)h=b.y1;return h;}

// ---------------- combat ----------------
let feed=[];
function damage(p,amt,by,head,pt){if(!p.alive)return;let a=amt;if(p.sh>0){const s=Math.min(p.sh,a);p.sh-=s;a-=s;}p.hp-=a;p.lastHit=by;p.lastHitT=W.t;
  if(by&&by.isMe){dmgNum(pt,Math.round(amt),head);hitMarker(head);sfx(head?'headshot':'hit');}
  if(p.isMe&&by){flashDamage(by);}
  if(p.hp<=0)kill(p,by);}
function kill(p,by){p.alive=false;p.hp=0;p.deadT=0;p.useT=0;p.place=players.filter(q=>q.alive).length+1;
  for(const it of p.slots)if(it)dropItem(Object.assign({},it),p.x+rand(-1.2,1.2),p.y+0.05,p.z+rand(-1.2,1.2));p.slots=[null,null,null,null,null];
  if(by&&by!==p){by.kills++;}addFeed(by&&by!==p?(by.name+' eliminated '+p.name+(by.slots[by.cur]&&by.slots[by.cur].kind==='gun'?' ('+WEP[by.slots[by.cur].type].name+')':'')):p.name+' was lost in the storm',by&&by.isMe,p.isMe);
  if(by&&by.isMe){big('ELIMINATED '+p.name.toUpperCase(),'#ffffff',1.6);sfx('elim');}
  if(p.isMe)onMeDead(by);checkWin();}
function fire(p,dir){const it=cur(p);if(!it||it.kind!=='gun'||p.reloadT>0||p.useT>0||!p.alive)return false;const w=WEP[it.type];if(p.cd>0)return false;
  if(it.mag<=0){startReload(p);return false;}
  p.cd=1/w.rate;it.mag--;
  const fwd={x:-Math.sin(p.yaw),z:-Math.cos(p.yaw)},rt={x:Math.cos(p.yaw),z:-Math.sin(p.yaw)};
  const ox=p.x+fwd.x*0.5+rt.x*0.18,oy=p.y+1.32,oz=p.z+fwd.z*0.5+rt.z*0.18;
  const sp=(p.aim?w.aimSpread:w.spread)*(p.ground?1:1.8)*(Math.hypot(p.vx,p.vz)>1?1.25:1);
  const n=w.pellets||1;
  for(let k=0;k<n;k++){let dx=dir.x+rand(-1,1)*sp,dy=dir.y+rand(-1,1)*sp,dz=dir.z+rand(-1,1)*sp;const l=Math.hypot(dx,dy,dz);dx/=l;dy/=l;dz/=l;
    const rb=rayBoxes(ox,oy,oz,dx,dy,dz,w.range*2.2);const rp=rayPlayers(ox,oy,oz,dx,dy,dz,rb.t,p);
    const t=Math.min(rb.t,rp.t);const hx=ox+dx*t,hy=oy+dy*t,hz=oz+dz*t;
    if(rp.p){const fall=t>w.range?Math.max(0.35,1-(t-w.range)/w.range):1;damage(rp.p,w.dmg*RAR[it.rar].m*(rp.head?(it.type==='sniper'?2.5:1.75):1)*fall,p,rp.head,{x:hx,y:hy,z:hz});}
    else if(rb.b)impact(hx,hy,hz);
    if(k<3)tracer(ox,oy,oz,hx,hy,hz,it.type==='sniper');}
  muzzle(p);sfx('shot_'+it.type,p);if(p.isMe){recoil+=it.type==='sniper'?0.06:it.type==='pump'?0.05:0.012;}
  if(it.mag<=0&&!p.isMe)startReload(p);return true;}
function startReload(p){const it=cur(p);if(!it||it.kind!=='gun'||p.reloadT>0||it.mag>=WEP[it.type].mag)return;p.reloadT=WEP[it.type].reload;if(p.isMe)sfx('reload');}
function startUse(p){const it=cur(p);if(!it||it.kind!=='heal'||p.useT>0)return;const h=HEALS[it.type];
  if(h.hp&&p.hp>=h.max){if(p.isMe)toast('Health is already full for '+h.name);return;}if(h.sh&&p.sh>=h.max){if(p.isMe)toast('Shield is already full for '+h.name);return;}
  p.useT=h.time;p.useItem=it;}
function finishUse(p){const it=p.useItem;if(!it||it.count<=0)return;const h=HEALS[it.type];if(h.hp)p.hp=Math.max(p.hp,Math.min(h.max,p.hp+h.hp));
  if(h.sh)p.sh=Math.max(p.sh,Math.min(h.max,p.sh+h.sh));it.count--;if(it.count<=0){const i=p.slots.indexOf(it);if(i>=0)p.slots[i]=null;}p.useItem=null;if(p.isMe)sfx('heal');}
function giveItem(p,it){if(it.kind==='heal'){const s=p.slots.find(q=>q&&q.kind==='heal'&&q.type===it.type&&q.count<HEALS[q.type].stack);if(s){const n=Math.min(it.count,HEALS[s.type].stack-s.count);s.count+=n;it.count-=n;if(it.count<=0)return true;}}
  const e=p.slots.indexOf(null);if(e>=0){p.slots[e]=it;return true;}return false;}
function openChest(p,c){if(c.open)return;c.open=true;c.lid.rotation.x=-1.9;c.glow.visible=false;sfx('chest',p);
  const items=[rollGun(true),rollHeal()];if(Math.random()<0.35)items.push(rollGun(false));
  items.forEach((it,i)=>dropItem(it,c.x+Math.cos(i*2.1+p.yaw)*1.3,c.y+0.05,c.z+Math.sin(i*2.1+p.yaw)*1.3));
  if(p.isMe)xpGain('chest');}

// ---------------- effects ----------------
let fx=[];const fxGeo=new T.BoxGeometry(0.12,0.12,0.12);
function impact(x,y,z){for(let i=0;i<3;i++){const m=mesh(fxGeo,MB(0xd9d4cb),x,y,z);scene.add(m);fx.push({m,vx:rand(-2,2),vy:rand(0,3),vz:rand(-2,2),life:0.35});}}
const tracerMat=new T.LineBasicMaterial({color:0xfff3a0,transparent:true,opacity:0.8}),tracerSn=new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:0.95});
function tracer(ax,ay,az,bx,by,bz,sn){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([ax,ay,az,bx,by,bz],3));const l=new T.Line(g,sn?tracerSn.clone():tracerMat.clone());scene.add(l);fx.push({m:l,line:true,life:sn?0.35:0.07});}
const flashMat=new T.MeshBasicMaterial({color:0xffe27a,transparent:true,opacity:0.9});
function muzzle(p){const fwd={x:-Math.sin(p.yaw),z:-Math.cos(p.yaw)},rt={x:Math.cos(p.yaw),z:-Math.sin(p.yaw)};const L=(p.f.gun.children[0]&&p.f.gun.children[0].userData.len)||0.8;
  const m=mesh(sph(0.16,8,6),flashMat,p.x+fwd.x*(0.55+L*0.82)+rt.x*0.12,p.y+1.33,p.z+fwd.z*(0.55+L*0.82)+rt.z*0.12);scene.add(m);fx.push({m,life:0.05});}
const numPool=[];
function dmgNum(pt,n,head){const c=document.createElement('canvas');c.width=128;c.height=64;const x=c.getContext('2d');x.font='bold 46px Fredoka, Arial';x.textAlign='center';x.textBaseline='middle';x.lineWidth=7;x.strokeStyle='#1b1530';x.strokeText(n,64,34);x.fillStyle=head?'#ffd23f':'#ffffff';x.fillText(n,64,34);
  const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthTest:false,transparent:true}));s.position.set(pt.x+rand(-0.3,0.3),pt.y+0.3,pt.z);s.scale.set(1.2,0.6,1);s.renderOrder=999;scene.add(s);fx.push({m:s,vy:1.4,life:0.8,num:true});}
function updateFx(dt){for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.life-=dt;
    if(f.line){f.m.material.opacity=Math.max(0,f.life*10);}else if(f.num){f.m.position.y+=f.vy*dt;f.m.material.opacity=Math.min(1,f.life*2.5);}
    else if(f.vx!==undefined){f.vy-=12*dt;f.m.position.x+=f.vx*dt;f.m.position.y+=f.vy*dt;f.m.position.z+=f.vz*dt;}
    if(f.life<=0){scene.remove(f.m);if(f.m.geometry&&f.line)f.m.geometry.dispose();if(f.m.material&&(f.line||f.num)){if(f.m.material.map)f.m.material.map.dispose();f.m.material.dispose();}fx.splice(i,1);}}}

// ---------------- storm ----------------
let storm=null;
const STORM=[{wait:45,shrink:35,r:105,dps:1},{wait:35,shrink:30,r:62,dps:2},{wait:28,shrink:25,r:32,dps:5},{wait:20,shrink:20,r:12,dps:8},{wait:12,shrink:20,r:0,dps:12}];
const stormTex=cvs(128,128,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(180,90,255,0.0)');g.addColorStop(0.5,'rgba(170,70,255,0.55)');g.addColorStop(1,'rgba(120,40,220,0.8)');x.fillStyle=g;x.fillRect(0,0,w,h);
  for(let i=0;i<40;i++){x.fillStyle='rgba(255,255,255,0.08)';x.fillRect(Math.random()*w,0,2,h);}});stormTex.wrapS=T.RepeatWrapping;stormTex.repeat.set(12,1);
function initStorm(){const wallM=new T.MeshBasicMaterial({map:stormTex,transparent:true,side:T.DoubleSide,depthWrite:false});
  const wall=new T.Mesh(new T.CylinderGeometry(1,1,160,64,1,true),wallM);wall.position.y=60;scene.add(wall);
  storm={cx:0,cz:0,r:175,fromR:175,fromX:0,fromZ:0,phase:0,stage:'wait',t:STORM[0].wait,nx:rand(-25,25),nz:rand(-25,25),nr:STORM[0].r,wall,dps:1};}
function updateStorm(dt){const S=storm;const ph=STORM[S.phase];S.t-=dt;
  if(S.stage==='wait'){if(S.t<=0){S.stage='shrink';S.t=ph.shrink;S.fromR=S.r;S.fromX=S.cx;S.fromZ=S.cz;big('THE STORM IS CLOSING IN','#d08bff',2);sfx('storm');}}
  else{const k=1-Math.max(0,S.t)/ph.shrink;S.r=S.fromR+(S.nr-S.fromR)*k;S.cx=S.fromX+(S.nx-S.fromX)*k;S.cz=S.fromZ+(S.nz-S.fromZ)*k;
    if(S.t<=0){S.dps=ph.dps;S.phase=Math.min(STORM.length-1,S.phase+1);const n=STORM[S.phase];S.stage=S.phase===STORM.length-1&&S.r<=0.5?'end':'wait';S.t=n.wait;
      const off=Math.max(0,S.r-n.r);const a=rand(0,Math.PI*2),d=rand(0,off*0.8);S.nx=S.cx+Math.cos(a)*d;S.nz=S.cz+Math.sin(a)*d;S.nr=n.r;if(S.stage==='end'){S.stage='wait';S.t=9999;}}}
  S.wall.scale.set(Math.max(0.5,S.r),1,Math.max(0.5,S.r));S.wall.position.x=S.cx;S.wall.position.z=S.cz;stormTex.offset.x+=dt*0.02;
  for(const p of players){if(!p.alive||p.inShip)continue;const out=(p.x-S.cx)**2+(p.z-S.cz)**2>S.r*S.r;p.inStorm=out;if(out){p.stormT+=dt;if(p.stormT>=1){p.stormT-=1;damage(p,S.dps+Math.max(0,S.phase-1),null,false,{x:p.x,y:p.y+1.5,z:p.z});}}else p.stormT=0;}}
const inSafe=(x,z,m=0)=>(x-storm.nx)**2+(z-storm.nz)**2<(Math.max(2,storm.nr-m))**2;

// ---------------- drop ship ----------------
let ship=null;
function makeShip(){const g=new T.Group();add(g,outline(mesh(sph(6,20,14),M(0xffd23f)),0.1)).scale.set(1,0.75,2.2);
  add(g,outline(mesh(box(4,2.4,7),M(0x4f8bff),0,-6.2,0),0.06));for(const s of [-1,1]){const pr=add(g,mesh(box(0.3,4,0.3),M(0x333344),s*3,-6,6));g.userData['p'+s]=pr;}
  add(g,mesh(box(0.2,5,4),M(0xff5fa2),0,0.5,12.5));const n=new T.Mesh(new T.PlaneGeometry(5,5),new T.MeshBasicMaterial({map:cvs(128,128,(x)=>{x.font='bold 110px Fredoka, Arial';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#1b1530';x.fillText('N',64,70);}),transparent:true,side:T.DoubleSide}));
  n.position.set(6.05,0,0);n.rotation.y=Math.PI/2;g.add(n);return g;}
function startShip(){const a=rand(0,Math.PI*2);const sx=Math.cos(a)*190,sz=Math.sin(a)*190;const ex=-sx+rand(-40,40),ez=-sz+rand(-40,40);
  const g=makeShip();scene.add(g);ship={g,sx,sz,ex,ez,t:0,dur:30,y:110,x:sx,z:sz,dirx:(ex-sx),dirz:(ez-sz)};const l=Math.hypot(ship.dirx,ship.dirz);ship.dirx/=l;ship.dirz/=l;
  g.rotation.y=Math.atan2(-ship.dirx,-ship.dirz)+Math.PI;}
function jumpFromShip(p){if(!p.inShip)return;p.inShip=false;p.mode='sky';p.x=ship.x+rand(-2,2);p.z=ship.z+rand(-2,2);p.y=ship.y-8;p.vx=ship.dirx*12;p.vz=ship.dirz*12;p.vy=-5;p.f.g.visible=true;p.f.gl.visible=false;
  if(p.isMe){sfx('jumpout');$('dropBtn').classList.remove('show');}}

// ---------------- bots ----------------
function bldgAt(x,z){for(const b of world.blds)if(x>b.x0+0.2&&x<b.x1-0.2&&z>b.z0+0.2&&z<b.z1-0.2)return b;return null;}
const floorOf=(b,y)=>clamp(Math.floor((y+1.0)/b.fh),0,b.floors);
function stairSteps(b,from,to){const pts=[];const cA=(b.lA[0]+b.lA[1])/2,cB=(b.lB[0]+b.lB[1])/2,zs=b.zs,ze=b.zs+b.run;
  if(to>from){for(let f=from;f<to;f++){if(f%2===0)pts.push({x:cA,z:zs-0.9},{x:cA,z:ze+0.9});else pts.push({x:cB,z:ze+0.9},{x:cB,z:zs-0.9});}}
  else{for(let f=from-1;f>=to;f--){if(f%2===0)pts.push({x:cA,z:ze+0.9},{x:cA,z:zs-0.9});else pts.push({x:cB,z:zs-0.9},{x:cB,z:ze+0.9});}}
  return pts;}
function planPath(p,tx,ty,tz){const from=bldgAt(p.x,p.z),to=bldgAt(tx,tz);const path=[];
  const nearDoor=(b,x,z)=>b.doors.reduce((a,d)=>((d.out.x-x)**2+(d.out.z-z)**2<(a.out.x-x)**2+(a.out.z-z)**2?d:a));
  if(from&&from!==to){const f=floorOf(from,p.y);path.push(...stairSteps(from,f,0));const d=nearDoor(from,p.x,p.z);path.push(d.inn,d.out);}
  if(to&&from!==to){const d=nearDoor(to,p.x,p.z);path.push(d.out,d.inn);path.push(...stairSteps(to,0,floorOf(to,ty)));}
  else if(to&&from===to){const f=floorOf(to,p.y),g=floorOf(to,ty);if(f!==g)path.push(...stairSteps(to,f,g));}
  path.push({x:tx,z:tz,end:true});return path;}
function botNearestLoot(p){let best=null,bd=1e9;const b0=bldgAt(p.x,p.z);
  for(const c of world.chests){if(c.open)continue;const d=(c.x-p.x)**2+(c.z-p.z)**2+Math.abs(c.y-p.y)*40;if(d<bd&&d<70*70){bd=d;best={x:c.x,y:c.y,z:c.z,chest:c};}}
  for(const l of world.loot){if(p.ai.ignore&&p.ai.ignore.has(l))continue;const sc=wscore(l.it);if(l.it.kind==='gun'&&p.slots.some(s=>s&&s.kind==='gun'&&s.type===l.it.type&&s.rar>=l.it.rar))continue;const worst=Math.min(...p.slots.map(s=>s?wscore(s):0));if(l.it.kind==='gun'&&sc<=worst+0.05&&!p.slots.includes(null))continue;
    if(l.it.kind==='heal'&&p.slots.filter(s=>s&&s.kind==='heal').length>=2&&!p.slots.includes(null))continue;
    const d=(l.x-p.x)**2+(l.z-p.z)**2+Math.abs(l.y-p.y)*40;if(d<bd*0.8&&d<55*55){bd=d;best={x:l.x,y:l.y,z:l.z,loot:l};}}
  return best;}
function botEquipBest(p,dist){let best=-1,bs=-1;p.slots.forEach((s,i)=>{if(!s||s.kind!=='gun')return;let sc=wscore(s);const t=s.type;
    if(t==='pump')sc*=dist<12?1.8:dist>25?0.2:0.7;if(t==='sniper')sc*=dist>45?1.6:dist<20?0.15:0.7;if(t==='smg')sc*=dist<20?1.3:0.8;if(s.mag<=0)sc*=0.5;if(sc>bs){bs=sc;best=i;}});
  if(best>=0&&best!==p.cur){p.cur=best;p.cd=Math.max(p.cd,0.25);}return best>=0;}
function botThink(p,dt){const a=p.ai;
  if(p.inShip){if(!a.dropAt){const b=pick(world.blds);const d=b?pick(b.doors):null;const c=d?{x:d.out.x+rand(-1.5,1.5),z:d.out.z+rand(-1.5,1.5)}:{x:rand(-120,120),z:rand(-120,120)};a.dropAt=c;}
    const d=Math.hypot(ship.x-a.dropAt.x,ship.z-a.dropAt.z);if(d<rand(25,70)||ship.t>ship.dur-1)jumpFromShip(p);return {ix:0,iz:0};}
  if(p.mode!=='ground'){const tx=a.dropAt?a.dropAt.x:p.x,tz=a.dropAt?a.dropAt.z:p.z;let dx=tx-p.x,dz=tz-p.z;const l=Math.hypot(dx,dz);if(l<3)return {ix:0,iz:0};return {ix:dx/l,iz:dz/l};}
  // ---- ground brain ----
  // enemies
  let foe=null,fd=1e9;
  for(const q of players){if(q===p||!q.alive||q.inShip||q.mode!=='ground'&&q.y-p.y>40)continue;const d=Math.hypot(q.x-p.x,q.z-p.z);if(d>85)continue;if(d<fd&&los(p,q)){fd=d;foe=q;}}
  if(foe){if(a.target!==foe){a.target=foe;a.seenT=-a.react*rand(0.7,1.3);}a.seenT+=dt;a.lastSeen={x:foe.x,y:foe.y,z:foe.z};}
  else if(a.target&&(!a.target.alive||a.seenT>-5)){a.seenT=Math.min(a.seenT,0)-dt;if(a.seenT<-4)a.target=null;}
  const hasGun=p.slots.some(s=>s&&s.kind==='gun');
  // heal when safe
  if(!foe&&p.useT<=0&&!p.inStorm){const hi=p.slots.findIndex(s=>s&&s.kind==='heal'&&((HEALS[s.type].hp&&p.hp<HEALS[s.type].max-5)||(HEALS[s.type].sh&&p.sh<HEALS[s.type].max-5)));if(hi>=0&&(p.hp<70||p.sh<50)){p.cur=hi;startUse(p);}}
  if(p.useT>0)return {ix:0,iz:0};
  // fight
  if(foe&&hasGun){botEquipBest(p,fd);const it=cur(p);
    const ty=foe.y+(Math.random()<(a.tier===0?0.35:0.15)?1.7:1.15);const dx=foe.x-p.x,dy=ty-(p.y+1.32),dz=foe.z-p.z;const hd=Math.hypot(dx,dz);
    const lead=Math.min(0.25,hd/400);const yaw=Math.atan2(-(dx+foe.vx*lead),-(dz+foe.vz*lead)),pitch=Math.atan2(dy,hd);
    p.yaw=angLerp(p.yaw,yaw,Math.min(1,dt*(a.tier===0?14:9)));p.pitch=pitch;
    p.aim=it&&it.kind==='gun'&&(it.type==='sniper'||fd>25);
    if(a.seenT>0&&it&&it.kind==='gun'&&Math.abs(wrapA(p.yaw-yaw))<0.12){
      if(it.mag<=0)startReload(p);
      else if(WEP[it.type].range*1.6>fd||it.type==='sniper'){const e=a.aimErr*(it.type==='sniper'?0.5:1)*(1+fd/90);
        const d={x:-Math.sin(p.yaw+rand(-e,e))*Math.cos(p.pitch+rand(-e,e)),y:Math.sin(p.pitch+rand(-e,e)),z:-Math.cos(p.yaw+rand(-e,e))*Math.cos(p.pitch+rand(-e,e))};
        if(a.burst<=0&&!WEP[it.type].auto)a.burst=rand(0.05,0.25);if(a.burst<=0||WEP[it.type].auto)fire(p,d);a.burst-=dt;}}
    // strafe & range
    a.strafeT-=dt;if(a.strafeT<=0){a.strafeT=rand(0.4,1.3);a.strafe=Math.random()<0.5?-1:1;if(p.ground&&Math.random()<(a.tier===0?0.35:0.15))a.jump=true;}
    const want=it&&it.type==='pump'?6:it&&it.type==='sniper'?60:it&&it.type==='smg'?14:28;
    const fx2=-Math.sin(p.yaw),fz2=-Math.cos(p.yaw),rx=Math.cos(p.yaw),rz=-Math.sin(p.yaw);const app=fd>want+4?0.7:fd<want-4?-0.6:0;
    const j=a.jump;a.jump=false;return {ix:rx*a.strafe*0.9+fx2*app,iz:rz*a.strafe*0.9+fz2*app,jump:j,face:true};}
  p.aim=false;
  // reload while calm
  const it=cur(p);if(it&&it.kind==='gun'&&it.mag<WEP[it.type].mag*0.5&&!foe)startReload(p);
  // pick goal
  a.lootT-=dt;
  const stormDanger=!inSafe(p.x,p.z,4)&&(storm.stage==='shrink'||storm.t<22||p.inStorm);
  if(!a.goal||a.lootT<=0||(a.goal.kind!=='storm'&&stormDanger)){a.lootT=rand(4,7);
    let g=null;if(!stormDanger){const L=botNearestLoot(p);if(L&&(!hasGun||p.slots.includes(null)||L.chest||Math.random()<0.6))g=Object.assign({kind:'loot'},L);}
    if(!g&&a.target&&a.lastSeen&&hasGun)g={kind:'hunt',x:a.lastSeen.x,y:a.lastSeen.y,z:a.lastSeen.z};
    if(!g){const ang=rand(0,Math.PI*2),r=rand(0,Math.max(4,storm.nr*0.7));g={kind:stormDanger?'storm':'roam',x:storm.nx+Math.cos(ang)*r,y:0,z:storm.nz+Math.sin(ang)*r};}
    a.goal=g;a.path=planPath(p,g.x,g.y,g.z);}
  // interact with goal
  const g=a.goal;
  if(g.chest&&!g.chest.open&&Math.hypot(g.chest.x-p.x,g.chest.z-p.z)<1.9&&Math.abs(g.chest.y-p.y)<1.5){openChest(p,g.chest);a.goal=null;return {ix:0,iz:0};}
  if(g.loot&&!world.loot.includes(g.loot)){a.goal=null;return {ix:0,iz:0};}
  if(g.loot&&Math.hypot(g.loot.x-p.x,g.loot.z-p.z)<1.0){(a.ignore||(a.ignore=new Set())).add(g.loot);a.goal=null;return {ix:0,iz:0};}
  // follow path
  let wp=a.path[0];while(wp&&Math.hypot(wp.x-p.x,wp.z-p.z)<(wp.end?0.6:0.9)){a.path.shift();wp=a.path[0];}
  if(!wp){a.goal=null;return {ix:0,iz:0};}
  let dx=wp.x-p.x,dz=wp.z-p.z;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
  // stuck / wall avoidance
  const moved=Math.hypot(p.x-a.lastX,p.z-a.lastZ);a.lastX=p.x;a.lastZ=p.z;
  if(moved<dt*1.2)a.stuck+=dt;else a.stuck=Math.max(0,a.stuck-dt);
  if(a.stuck>0.7&&a.sideT<=0){a.sideT=rand(0.7,1.4);a.side=Math.random()<0.5?-1:1;if(Math.random()<0.4)a.jump=true;}
  if(a.stuck>5){a.stuck=0;a.goal=null;}
  if(a.sideT>0){a.sideT-=dt;const sx=-dz*a.side,sz=dx*a.side;dx=dx*0.3+sx;dz=dz*0.3+sz;}
  const j=a.jump;a.jump=false;return {ix:dx,iz:dz,jump:j};}
function botLoot(p){for(const l of world.loot.slice()){if(Math.abs(l.x-p.x)>1.3||Math.abs(l.z-p.z)>1.3||Math.abs(l.y-p.y)>1.2)continue;
    const it=l.it;if(it.kind==='gun'){if(p.slots.some(s=>s&&s.kind==='gun'&&s.type===it.type&&s.rar>=it.rar))continue;
      const same=p.slots.findIndex(s=>s&&s.kind==='gun'&&s.type===it.type);if(same>=0){dropItem(p.slots[same],p.x,p.y,p.z);p.slots[same]=it;removeLoot(l);continue;}
      if(giveItem(p,it)){removeLoot(l);continue;}
      let wi=-1,ws=1e9;p.slots.forEach((s,i)=>{const sc=s?(s.kind==='gun'?wscore(s):0.8):0;if(sc<ws){ws=sc;wi=i;}});if(wscore(it)>ws+0.1){const old=p.slots[wi];p.slots[wi]=it;removeLoot(l);if(old)dropItem(old,p.x+0.6,p.y,p.z);}}
    else if(giveItem(p,it))removeLoot(l);}}

// ---------------- match ----------------
let state='lobby',W={t:0},recoil=0,nbT=0,shake=0,camYaw=0,camPitch=-0.1,matchXp=0,xpLog=[],spectate=null,endShown=false;
function xpGain(k){const v={chest:5,kill:50,survive:2}[k]||0;matchXp+=v;}
function startMatch(){initAudio();music(false);hideLobby();$('hud').classList.add('show');$('touchUI').classList.toggle('show',isTouch);
  scene.remove(lobbyG);scene.background=SKY;scene.fog=new T.Fog(0xcfe4ff,150,520);
  buildTown();initStorm();players=[];
  const d=dn();me=makePlayer(true,prof.name||'You',prof.av,d.glider,0);players.push(me);
  const names=BOT_NAMES.slice().sort(()=>Math.random()-0.5);for(let i=0;i<14;i++)players.push(makePlayer(false,names[i],randomAv(),pick(GLIDERS).id,i<4?0:i<10?1:2));
  for(const p of players){scene.add(p.f.g);p.f.g.visible=false;}
  startShip();W={t:0};matchXp=0;nbT=0;feed=[];spectate=null;endShown=false;state='ship';camYaw=Math.atan2(-ship.dirx,-ship.dirz);camPitch=-0.25;
  $('dropBtn').classList.add('show');big('PRESS SPACE TO DROP','#ffffff',2.5);sfx('ship');
  if(!isTouch&&!AUTO)lockPointer();}
function checkWin(){const alive=players.filter(p=>p.alive);if(alive.length<=1&&state==='match'){const w=alive[0];if(w){w.place=1;}
    setTimeout(()=>endMatch(w===me),1800);state='over';if(w===me){big('#1 LAST ONE STANDING!','#ffd23f',3.5);sfx('win');}}}
function onMeDead(by){spectate=by&&by.alive?by:null;big('ELIMINATED','#ff6b8b',2.2);sfx('dead');
  setTimeout(()=>{if(state==='match'||state==='over')endMatch(false);},2600);}
function endMatch(win){if(endShown)return;endShown=true;
  const place=win?1:me.place||players.filter(p=>p.alive).length+1;const surviveXp=Math.round(W.t/60*20);const placeXp=Math.max(0,(16-place)*10)+(win?300:0);
  const xp=matchXp+me.kills*50+surviveXp+placeXp;addMatchStats(xp,me.kills,win);
  $('resTitle').textContent=win?'#1 LAST ONE STANDING!':'#'+place;$('resTitle').style.color=win?'#ffd23f':'#ffffff';
  $('resSub').textContent=win?'You outlasted all 14 opponents!':(me.lastHit&&me.lastHit!==me?'Eliminated by '+me.lastHit.name:'Lost in the storm');
  $('resStats').innerHTML='';for(const [k,v] of [['Place','#'+place],['Eliminations',me.kills],['XP earned','+'+xp]]){const d=document.createElement('div');d.innerHTML='<b></b><span></span>';d.querySelector('b').textContent=v;d.querySelector('span').textContent=k;$('resStats').append(d);}
  $('result').classList.add('show');unlockPointer();}
function backToLobby(){state='lobby';$('result').classList.remove('show');$('hud').classList.remove('show');$('touchUI').classList.remove('show');$('dropBtn').classList.remove('show');
  if(world){scene.remove(world.g);world=null;}if(storm){scene.remove(storm.wall);storm=null;}if(ship){scene.remove(ship.g);ship=null;}for(const p of players)scene.remove(p.f.g);players=[];me=null;for(const f of fx)scene.remove(f.m);fx=[];
  scene.background=null;scene.fog=null;scene.add(lobbyG);lobbyKey='';rebuildLobby();showLobby();unlockPointer();}
function stepMatch(dt){W.t+=dt;
  if(ship){ship.t+=dt;const k=ship.t/ship.dur;ship.x=ship.sx+(ship.ex-ship.sx)*k;ship.z=ship.sz+(ship.ez-ship.sz)*k;ship.g.position.set(ship.x,ship.y,ship.z);
    if(ship.t>=ship.dur){for(const p of players)if(p.inShip)jumpFromShip(p);scene.remove(ship.g);ship=null;}}
  if(state==='ship'&&!players.some(p=>p.inShip))state='match';
  if(state==='ship'&&!me.inShip)state='match';
  if(storm&&!ship)updateStorm(dt);
  if(state==='match'||state==='ship'){nbT+=dt;if(nbT>=60&&me.alive){nbT-=60;addNB(1);sfx('nb');toast('+1 N Buck for playing!');}}
  for(const p of players){p.t+=dt;
    if(!p.alive){p.deadT+=dt;continue;}
    if(p.inShip){if(p.isMe&&!AUTO&&inp.jumpQ){inp.jumpQ=0;jumpFromShip(p);}else if(!p.isMe||AUTO){const o=botThink(p,dt);}continue;}
    p.cd-=dt;if(p.reloadT>0){p.reloadT-=dt;if(p.reloadT<=0){const it=cur(p);if(it&&it.kind==='gun')it.mag=WEP[it.type].mag;}}
    if(p.useT>0){p.useT-=dt;if(p.useT<=0)finishUse(p);}
    let ix=0,iz=0,jump=false;
    if(p.isMe&&!AUTO){
      const fwx=-Math.sin(camYaw),fwz=-Math.cos(camYaw),rx=Math.cos(camYaw),rz=-Math.sin(camYaw);ix=fwx*inp.f+rx*inp.s;iz=fwz*inp.f+rz*inp.s;const l=Math.hypot(ix,iz);if(l>1){ix/=l;iz/=l;}
      jump=inp.jumpQ>0;inp.jumpQ=0;
      if(p.mode==='ground'){p.yaw=camYaw;p.pitch=camPitch;p.aim=inp.aim;
        if(inp.fire&&p.useT<=0){const it=cur(p);if(it&&it.kind==='gun'){if(WEP[it.type].auto||!p.firedHeld){const d=aimDir();if(fire(p,d))p.firedHeld=true;else if(it.mag<=0)startReload(p);}}
          else if(it&&it.kind==='heal'&&!p.firedHeld){startUse(p);p.firedHeld=true;}}
        if(!inp.fire)p.firedHeld=false;
        if(inp.fire&&p.useT>0&&cur(p)&&cur(p).kind==='gun'){p.useT=0;p.useItem=null;}}
      else{const hs=Math.hypot(p.vx,p.vz);if(hs>1)p.yaw=angLerp(p.yaw,Math.atan2(-p.vx,-p.vz),dt*5);}}
    else{p.ai.think-=dt;if(p.ai.think<=0){p.ai.think=0.1;p.ai.out=botThink(p,0.1);}const o=p.ai.out||{ix:0,iz:0};ix=o.ix;iz=o.iz;jump=!!o.jump;o.jump=false;
      if(p.ai.target&&p.ai.target.alive&&p.mode==='ground'&&p.useT<=0){const it=cur(p);if(it&&it.kind==='gun'&&p.ai.seenT>0&&o.face){/* continuous fire handled in think */}}
      if(!o.face&&p.mode==='ground'){const hs=Math.hypot(p.vx,p.vz);if(hs>0.5)p.yaw=angLerp(p.yaw,Math.atan2(-p.vx,-p.vz),Math.min(1,dt*10));}
      if(p.mode==='ground')botLoot(p);
      if(p.ai.target&&o.face&&p.ai.seenT>0){const it=cur(p);if(it&&it.kind==='gun'&&WEP[it.type].auto&&p.cd<=0&&Math.random()<0.85){const a=p.ai,e=a.aimErr*(1+Math.hypot(a.target.x-p.x,a.target.z-p.z)/90);
        fire(p,{x:-Math.sin(p.yaw+rand(-e,e))*Math.cos(p.pitch+rand(-e,e)),y:Math.sin(p.pitch+rand(-e,e)),z:-Math.cos(p.yaw+rand(-e,e))*Math.cos(p.pitch+rand(-e,e))});}}}
    const h=dt/2;for(let k=0;k<2;k++)stepPhys(p,h,ix,iz,jump&&k===0);
    p.phase+=dt*(4+Math.hypot(p.vx,p.vz)*1.5);
    if(p.y<-20){p.y=5;}
  }
  if(me&&me.alive&&me.mode==='ground'&&!AUTO)interactScan();
  checkWin();
  if(me&&me.alive)xpTick(dt);
}
let surviveAcc=0;function xpTick(dt){surviveAcc+=dt;if(surviveAcc>=30){surviveAcc-=30;}}
function aimDir(){const p=me;const cp=camera.position;const d=new T.Vector3();camera.getWorldDirection(d);
  const rb=rayBoxes(cp.x,cp.y,cp.z,d.x,d.y,d.z,400);const rp=rayPlayers(cp.x,cp.y,cp.z,d.x,d.y,d.z,rb.t,p);let t=Math.min(rb.t,rp.t);if(t<3)t=3;
  const tx=cp.x+d.x*t,ty=cp.y+d.y*t,tz=cp.z+d.z*t;const fwd={x:-Math.sin(p.yaw),z:-Math.cos(p.yaw)},rt={x:Math.cos(p.yaw),z:-Math.sin(p.yaw)};
  const ox=p.x+fwd.x*0.5+rt.x*0.18,oy=p.y+1.32,oz=p.z+fwd.z*0.5+rt.z*0.18;let dx=tx-ox,dy=ty-oy,dz=tz-oz;const l=Math.hypot(dx,dy,dz);return {x:dx/l,y:dy/l,z:dz/l};}
let nearAct=null;
function interactScan(){nearAct=null;let bd=2.4*2.4;
  for(const c of world.chests){if(c.open)continue;const d=(c.x-me.x)**2+(c.z-me.z)**2;if(d<bd&&Math.abs(c.y-me.y)<1.6){bd=d;nearAct={chest:c};}}
  for(const l of world.loot){const d=(l.x-me.x)**2+(l.z-me.z)**2;if(d<bd&&Math.abs(l.y-me.y)<1.6){bd=d;nearAct={loot:l};}}
  const el=$('act');if(!nearAct){el.classList.remove('show');return;}el.classList.add('show');
  if(nearAct.chest)$('actTxt').textContent='Open Chest';else{const it=nearAct.loot.it;$('actTxt').textContent=it.kind==='gun'?RAR[it.rar].n+' '+WEP[it.type].name:HEALS[it.type].name+' ×'+it.count;$('actTxt').style.color=it.kind==='gun'?RAR[it.rar].css:'#fff';}
  if(nearAct.chest)$('actTxt').style.color='#ffd23f';
  if(inp.useQ){inp.useQ=0;doInteract();}}
function doInteract(){if(!nearAct)return;if(nearAct.chest){openChest(me,nearAct.chest);return;}const l=nearAct.loot;const it=l.it;
  if(giveItem(me,it)){removeLoot(l);sfx('pickup');if(it.kind==='gun'&&!cur(me))me.cur=me.slots.indexOf(it);}
  else{const old=me.slots[me.cur];me.slots[me.cur]=it;removeLoot(l);if(old)dropItem(old,me.x,me.y+0.05,me.z);sfx('pickup');}
  me.reloadT=0;}

// ---------------- animation ----------------
function poseGun(ph,sp,pitch,moving,armed){const s=Math.sin(ph),c=Math.cos(ph),k=Math.min(1,sp/5.5);
  const legs={hipL:s*0.9*k,hipR:-s*0.9*k,knL:-(0.2+Math.max(0,c)*1.25*k),knR:-(0.2+Math.max(0,-c)*1.25*k)};
  if(!armed)return Object.assign(legs,{shLx:-s*0.9*k+0.1,shRx:s*0.9*k+0.1,shLz:-0.2,shRz:0.2,elL:0.9,elR:0.9,bx:-0.12*k,by:0.95+Math.abs(c)*0.07*k,bry:s*0.12*k,bz:0,hx:0.1,sx:0,sy:0.7});
  return Object.assign(legs,{shLx:1.4+pitch*0.9,shRx:1.3+pitch*0.9,shLz:0.55,shRz:-0.05,elL:0.55,elR:0.3,bx:-0.06*k,by:0.95+Math.abs(c)*0.06*k,bry:-0.18,bz:0,hx:pitch*0.5,sx:0,sy:0.7});}
const POSE_SKY={hipL:0.25,hipR:0.25,knL:-0.4,knR:-0.4,shLx:0.4,shRx:0.4,shLz:-1.35,shRz:1.35,elL:0.3,elR:0.3,bx:0,by:0.95,bry:0,bz:0,hx:1.0,sx:-1.35,sy:1.0};
const POSE_GLIDE={hipL:0.15,hipR:-0.1,knL:-0.3,knR:-0.2,shLx:3.0,shRx:3.0,shLz:-0.25,shRz:0.25,elL:0.2,elR:0.2,bx:0,by:0.95,bry:0,bz:0,hx:0.2,sx:0,sy:0.7};
const POSE_BOARD={hipL:0.2,hipR:-0.2,knL:-0.5,knR:-0.5,shLx:0.3,shRx:0.3,shLz:-1.0,shRz:1.0,elL:0.2,elR:0.2,bx:-0.3,by:0.9,bry:0.6,bz:0,hx:0.2,sx:0,sy:0.7};
const POSE_AIR={hipL:0.9,hipR:0.2,knL:-1.2,knR:-0.4,shLx:2.2,shRx:1.6,shLz:-0.6,shRz:0.6,elL:0.4,elR:0.4,bx:-0.1,by:0.95,bry:0,bz:0,hx:0.1,sx:0,sy:0.7};
const POSE_HEAL={hipL:0.05,hipR:-0.05,knL:-0.1,knR:-0.1,shLx:1.1,shRx:1.1,shLz:0.5,shRz:-0.5,elL:1.3,elR:1.3,bx:0.1,by:0.95,bry:0,bz:0,hx:-0.4,sx:0,sy:0.7};
function poseDead(t){const k=Math.min(1,t/0.7);return {hipL:0.5*k,hipR:0.1,knL:-0.4,knR:-0.8*k,shLx:2.6*k,shRx:1.8*k,shLz:-1.2*k,shRz:1.3*k,elL:0.3,elR:0.6,bx:0.3*k,by:0.95,bry:0.2*k,bz:0,hx:-0.5*k,sx:1.5*k*k,sy:0.7-0.45*k};}
function drawPlayer(p,dt){const f=p.f,ch=f.ch;
  if(p.inShip){f.g.visible=false;return;}
  if(!p.alive){if(p.deadT>2.2){f.g.visible=false;return;}
    f.g.visible=true;AV.applyPose(ch,poseDead(p.deadT),1);f.gun.visible=false;f.gl.visible=false;
    if(p.deadT>1.4){const s=Math.max(0.01,1-(p.deadT-1.4)/0.8);ch.root.scale.setScalar(0.82*s);if(Math.random()<0.6)poof(p);} f.g.position.set(p.x,p.y,p.z);return;}
  f.g.visible=true;f.g.position.set(p.x,p.y,p.z);f.g.rotation.y=p.yaw;
  const it=cur(p);const key=it&&it.kind==='gun'?it.type+it.rar:'';if(key!==f.gunKey){f.gunKey=key;f.gun.clear();if(key)f.gun.add(gunModel(it.type,it.rar));}
  f.gun.visible=!!key&&p.mode==='ground'&&p.useT<=0;f.gun.rotation.x=p.pitch*0.85;
  const hs=Math.hypot(p.vx,p.vz);let tgt;const k=1-Math.exp(-dt*14);
  if(p.mode==='sky'){tgt=POSE_SKY;f.gl.visible=false;}
  else if(p.mode==='glide'){f.gl.visible=true;tgt=f.gl.userData.board?POSE_BOARD:POSE_GLIDE;f.gl.rotation.z=Math.sin(p.t*2)*0.08;}
  else if(p.useT>0)tgt=POSE_HEAL;
  else if(!p.ground)tgt=Object.assign({},POSE_AIR,key?{shLx:1.4+p.pitch,shRx:1.3+p.pitch,shLz:0.55,shRz:-0.05,elL:0.55,elR:0.3}:{});
  else tgt=poseGun(p.phase,hs,p.pitch,hs>0.6,!!key);
  AV.applyPose(ch,tgt,k);ch.root.scale.setScalar(0.82);
  if(f.tag)f.tag.visible=me&&(p.x-me.x)**2+(p.z-me.z)**2<40*40&&p.mode==='ground'&&los(me,p);}
function poof(p){const m=mesh(fxGeo,MB(pick([0xb05cff,0xffffff,0x3f8bff])),p.x+rand(-0.5,0.5),p.y+rand(0.2,1.6),p.z+rand(-0.5,0.5));scene.add(m);fx.push({m,vx:rand(-1,1),vy:rand(1,3),vz:rand(-1,1),life:0.6});}

// ---------------- camera ----------------
const camPos=new T.Vector3(),camLook=new T.Vector3();let camSnap=true,fovNow=70;
function updateCamera(dt){
  if(state==='lobby'){const lk=$('locker').classList.contains('show');const wide=camera.aspect>1.1;
    const tp=new T.Vector3(lk&&wide?-1.9:0,2.0,camera.aspect<0.8?7.6:5.6),tl=new T.Vector3(lk&&wide?-1.9:0,1.35,0);
    if(camSnap){camPos.copy(tp);camLook.copy(tl);camSnap=false;}camPos.lerp(tp,1-Math.exp(-dt*5));camLook.lerp(tl,1-Math.exp(-dt*5));camera.position.copy(camPos);camera.lookAt(camLook);setFov(camera.aspect<0.8?72:55);return;}
  let tgt=me;if(me&&!me.alive&&spectate&&spectate.alive)tgt=spectate;else if(me&&!me.alive){const a=players.find(p=>p.alive&&!p.inShip);if(a)tgt=a;}
  if(AUTO&&me&&!me.alive){const a=players.find(p=>p.alive&&!p.inShip);if(a)tgt=a;}
  if(me&&me.inShip&&ship){const d=new T.Vector3(Math.sin(camYaw)*Math.cos(camPitch),-Math.sin(camPitch),Math.cos(camYaw)*Math.cos(camPitch)).multiplyScalar(34);
    camera.position.set(ship.x+d.x,ship.y+6+d.y,ship.z+d.z);camera.lookAt(ship.x,ship.y,ship.z);setFov(70);return;}
  if(!tgt)return;
  const yaw=tgt===me&&!AUTO?camYaw:tgt.yaw,pitch=tgt===me&&!AUTO?camPitch:-0.15;
  const aiming=tgt===me&&me.aim&&me.mode==='ground';const scoped=aiming&&cur(me)&&cur(me).type==='sniper';
  const back=tgt.mode==='ground'?(aiming?2.0:3.6):6.5,side=tgt.mode==='ground'?(aiming?0.62:0.85):0,up=tgt.mode==='ground'?1.7:2.4;
  const dir={x:-Math.sin(yaw)*Math.cos(pitch),y:Math.sin(pitch),z:-Math.cos(yaw)*Math.cos(pitch)},rt={x:Math.cos(yaw),z:-Math.sin(yaw)};
  const px=tgt.x+rt.x*side,py=tgt.y+up,pz=tgt.z+rt.z*side;
  let cx=px-dir.x*back,cy=py-dir.y*back,cz=pz-dir.z*back;
  // keep the camera out of walls
  const vx=cx-(tgt.x),vy=cy-(tgt.y+up),vz=cz-tgt.z;const L=Math.hypot(vx,vy,vz);const r=rayBoxes(tgt.x,tgt.y+up,tgt.z,vx/L,vy/L,vz/L,L+0.3);
  if(r.b){const t=Math.max(0.3,r.t-0.3);cx=tgt.x+vx/L*t;cy=tgt.y+up+vy/L*t;cz=tgt.z+vz/L*t;}
  if(scoped){cx=tgt.x+rt.x*0.1;cy=tgt.y+1.62;cz=tgt.z+rt.z*0.1;}
  camera.position.set(cx,cy,cz);if(shake>0){camera.position.x+=rand(-1,1)*shake;camera.position.y+=rand(-1,1)*shake;shake=Math.max(0,shake-dt*2);}
  camera.lookAt(cx+dir.x*10,cy+dir.y*10,cz+dir.z*10);
  setFov(scoped?16:aiming?52:tgt.mode==='sky'?82:72);$('scope').classList.toggle('show',!!scoped);
  if(tgt===me&&recoil>0){camPitch+=recoil*0.6;recoil=Math.max(0,recoil-dt*0.4);recoil*=0.5;}}
function setFov(f){if(Math.abs(fovNow-f)>0.05){fovNow+=(f-fovNow)*0.25;camera.fov=fovNow;camera.updateProjectionMatrix();}}

// ---------------- lobby ----------------
const lobbyG=new T.Group();let lobbyFig=null,lobbyKey='',lobbyYaw=Math.PI,previewGlider=null;
{const pad=add(lobbyG,new T.Group());add(pad,outline(mesh(cyl(1.6,1.75,0.35,40),M(0x2a2350),0,-0.17,0),0.04));
  const ring=add(pad,mesh(G('lring',()=>{const t=new T.TorusGeometry(1.62,0.05,8,48);t.rotateX(Math.PI/2);return t;}),MB(0x5ee0ff),0,0.02,0));
  const beam=add(pad,mesh(cyl(1.55,1.55,6,32,true),new T.MeshBasicMaterial({color:0x5ee0ff,transparent:true,opacity:0.08,side:T.DoubleSide,depthWrite:false}),0,3,0));}
scene.add(lobbyG);
function rebuildLobby(){const gid=previewGlider||dn().glider;const key=JSON.stringify([prof.av,gid]);if(key===lobbyKey)return;lobbyKey=key;if(lobbyFig)lobbyG.remove(lobbyFig.g);
  lobbyFig=makeFig(prof.av,gid,{lite:false});lobbyFig.g.scale.setScalar(1.25);lobbyG.add(lobbyFig.g);
  lobbyFig.gl.visible=!!previewGlider;}
let lobbyT=0,drag=null;
function stepLobby(dt){lobbyT+=dt;if(!lobbyFig)return;if(!drag)lobbyYaw+=dt*0.3;lobbyFig.g.rotation.y=lobbyYaw;
  AV.applyPose(lobbyFig.ch,previewGlider?(lobbyFig.gl.userData.board?POSE_BOARD:POSE_GLIDE):AV.poseIdle(lobbyT),1-Math.exp(-dt*8));lobbyFig.ch.root.scale.setScalar(0.82);
  if(previewGlider){lobbyFig.g.position.y=0.5+Math.sin(lobbyT*2)*0.1;}else lobbyFig.g.position.y=0;}
$('c').addEventListener('pointerdown',e=>{if(state==='lobby')drag={x:e.clientX,y:lobbyYaw};});
addEventListener('pointermove',e=>{if(drag)lobbyYaw=drag.y+(e.clientX-drag.x)*0.012;});addEventListener('pointerup',()=>{drag=null;});
function onProfile(){const d=dn();const lv=levelOf(d.xp);$('lvNum').textContent=lv.L;$('lvBar').style.width=Math.round(lv.into/lv.need*100)+'%';$('lvTxt').textContent=lv.into+' / '+lv.need+' XP';
  $('pName').textContent=prof.name||'Player';$('stWins').textContent=d.wins;$('stKills').textContent=d.kills;$('stMatches').textContent=d.matches;
  for(const el of document.querySelectorAll('.nbN'))el.textContent=Math.max(0,prof.nb|0);if(state==='lobby')rebuildLobby();if($('locker').classList.contains('show'))renderLocker();}
function showLobby(){$('lobbyUI').classList.add('show');}function hideLobby(){$('lobbyUI').classList.remove('show');$('locker').classList.remove('show');previewGlider=null;}
// locker
const gthumbs={};let gtR=null,gtS=null,gtC=null;
function gliderThumb(id){if(gthumbs[id])return gthumbs[id];if(!gtR){gtR=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});gtR.setSize(150,150,false);gtS=new T.Scene();gtS.add(new T.HemisphereLight(0xffffff,0x9aa0c0,0.85));const d=new T.DirectionalLight(0xffffff,0.6);d.position.set(-2,4,4);gtS.add(d);gtC=new T.PerspectiveCamera(32,1,0.1,60);}
  const m=gliderMesh(id);gtS.add(m);const bb=new T.Box3().setFromObject(m);const c=bb.getCenter(new T.Vector3()),s=bb.getSize(new T.Vector3());const r=Math.max(s.x,s.y,s.z);
  gtC.position.set(c.x+r*0.3,c.y+r*1.0,c.z+r*1.6);gtC.lookAt(c);gtR.setClearColor(0,0);gtR.render(gtS,gtC);const u=gtR.domElement.toDataURL();gtS.remove(m);return gthumbs[id]=u;}
function renderLocker(){const d=dn(),lv=levelOf(d.xp).L;const g=$('lkGrid');g.innerHTML='';
  for(const gl of GLIDERS){const locked=lv<gl.lvl;const b=document.createElement('button');b.className='lk'+(d.glider===gl.id?' eq':'')+(previewGlider===gl.id?' sel':'')+(locked?' locked':'');
    b.innerHTML='<img alt=""><div class="ln"></div><div class="ls"></div>';b.querySelector('img').src=gliderThumb(gl.id);b.querySelector('.ln').textContent=gl.name;
    b.querySelector('.ls').textContent=locked?'🔒 Level '+gl.lvl:d.glider===gl.id?'✔ EQUIPPED':'Tap to equip';
    b.onclick=()=>{sfx('click');previewGlider=gl.id;rebuildLobby();if(!locked&&d.glider!==gl.id){saveDn({glider:gl.id});toast(gl.name+' equipped!');}else if(locked)toast('Reach level '+gl.lvl+' to unlock '+gl.name);renderLocker();};g.append(b);}}
$('tabLobby').onclick=()=>{sfx('click');$('locker').classList.remove('show');$('tabLobby').classList.add('on');$('tabLocker').classList.remove('on');previewGlider=null;lobbyKey='';rebuildLobby();};
$('tabLocker').onclick=()=>{sfx('click');$('locker').classList.add('show');$('tabLocker').classList.add('on');$('tabLobby').classList.remove('on');renderLocker();};

// ---------------- HUD ----------------
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('show'),2400);}
let bigT=0;function big(t,c,d){const el=$('big');el.textContent=t;el.style.color=c;el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');bigT=d;}
function addFeed(text,mine,victim){feed.unshift({text,t:5,mine,victim});feed=feed.slice(0,5);}
let hmT=0;function hitMarker(head){const h=$('hitm');h.className=head?'show head':'show';hmT=0.15;}
let dmgDir=0,dmgT=0;function flashDamage(by){dmgT=0.8;dmgDir=Math.atan2(by.x-me.x,by.z-me.z);shake=0.12;sfx('hurt');}
let hudAcc=0,mmCtx=null;
function updateHud(dt){if(!me)return;hudAcc+=dt;if(hmT>0){hmT-=dt;if(hmT<=0)$('hitm').className='';}if(bigT>0){bigT-=dt;if(bigT<=0)$('big').classList.remove('pop');}
  if(dmgT>0){dmgT-=dt;const a=dmgDir-camYaw;$('dmgInd').style.opacity=Math.min(1,dmgT*1.5);$('dmgInd').style.transform=`translate(-50%,-50%) rotate(${-a+Math.PI}rad)`;}else $('dmgInd').style.opacity=0;
  if(hudAcc<0.1)return;hudAcc=0;
  $('hpBar').style.width=Math.max(0,me.hp)+'%';$('hpTxt').textContent=Math.ceil(Math.max(0,me.hp));$('shBar').style.width=me.sh+'%';$('shTxt').textContent=Math.ceil(me.sh);
  const alive=players.filter(p=>p.alive).length;$('alive').textContent=alive;$('kills').textContent=me.kills;
  if(storm){const s=storm;const m=Math.max(0,Math.ceil(s.t));$('stormTxt').textContent=(s.stage==='shrink'?'Storm closing ':'Storm shrinks in ')+Math.floor(m/60)+':'+String(m%60).padStart(2,'0');}
  else $('stormTxt').textContent=ship?'Drop ship leaving':'';
  $('stormWarn').classList.toggle('show',!!me.inStorm&&me.alive);
  // slots
  const sl=$('slots');if(sl.children.length!==5){sl.innerHTML='';for(let i=0;i<5;i++){const d=document.createElement('button');d.className='slot';d.innerHTML='<span class="k"></span><span class="ic"></span><span class="nm"></span><span class="cnt"></span>';
      d.querySelector('.k').textContent=i+1;d.onpointerdown=e=>{e.stopPropagation();selectSlot(i);};sl.append(d);}}
  me.slots.forEach((it,i)=>{const d=sl.children[i];d.classList.toggle('on',i===me.cur);d.style.setProperty('--rc',it?(it.kind==='gun'?RAR[it.rar].css:'#5d6377'):'transparent');
    d.querySelector('.ic').textContent=it?(it.kind==='gun'?WEP[it.type].icon:HEALS[it.type].icon):'';d.querySelector('.nm').textContent=it?(it.kind==='gun'?WEP[it.type].name:HEALS[it.type].name):'';
    d.querySelector('.cnt').textContent=it?(it.kind==='gun'?it.mag:'×'+it.count):'';});
  const it=cur(me);$('ammo').textContent=it&&it.kind==='gun'?(me.reloadT>0?'Reloading…':it.mag+' / ∞'):'';
  $('useBar').classList.toggle('show',me.useT>0);if(me.useT>0&&me.useItem){$('useFill').style.width=Math.round((1-me.useT/HEALS[me.useItem.type].time)*100)+'%';$('useTxt').textContent='Using '+HEALS[me.useItem.type].name;}
  const fe=$('feed');fe.innerHTML='';for(const f of feed){const d=document.createElement('div');d.textContent=f.text;if(f.mine)d.className='mine';if(f.victim)d.className='me';fe.append(d);}
  for(const f of feed)f.t-=0.1;feed=feed.filter(f=>f.t>0);
  const ch=$('cross');ch.style.display=me.mode==='ground'&&me.alive&&!(it&&it.type==='sniper'&&me.aim)?'block':'none';
  if(it&&it.kind==='gun'){const w=WEP[it.type];const s=(me.aim?w.aimSpread:w.spread)*(Math.hypot(me.vx,me.vz)>1?1.25:1)*(me.ground?1:1.8);ch.style.setProperty('--g',Math.round(6+s*innerHeight*0.9)+'px');}else ch.style.setProperty('--g','8px');
  drawMinimap();}
function drawMinimap(){const c=$('mm');if(!mmCtx)mmCtx=c.getContext('2d');const x=mmCtx,W2=c.width,S=W2/320,P=v=>(v+160)*S;
  x.fillStyle='#78b45a';x.fillRect(0,0,W2,W2);x.fillStyle='#55585f';for(const r of [-56,0,56]){x.fillRect(P(-160),P(r-4),W2,8*S);x.fillRect(P(r-4),P(-160),8*S,W2);}
  x.fillStyle='#d9d4cb';for(const b of world.blds)x.fillRect(P(b.x0),P(b.z0),(b.x1-b.x0)*S,(b.z1-b.z0)*S);
  if(storm){x.save();x.beginPath();x.rect(0,0,W2,W2);x.arc(P(storm.cx),P(storm.cz),storm.r*S,0,Math.PI*2,true);x.fillStyle='rgba(150,60,240,0.45)';x.fill('evenodd');x.restore();
    x.strokeStyle='#ffffff';x.lineWidth=1.5;x.beginPath();x.arc(P(storm.nx),P(storm.nz),Math.max(1,storm.nr*S),0,Math.PI*2);x.stroke();}
  if(ship){x.strokeStyle='#ffd23f';x.setLineDash([4,4]);x.beginPath();x.moveTo(P(ship.sx),P(ship.sz));x.lineTo(P(ship.ex),P(ship.ez));x.stroke();x.setLineDash([]);}
  const p=me.alive?(me.inShip&&ship?{x:ship.x,z:ship.z,yaw:camYaw}:me):null;
  if(p){x.save();x.translate(P(p.x),P(p.z));x.rotate(-(p===me?camYaw:p.yaw));x.fillStyle='#ffd23f';x.strokeStyle='#1b1530';x.lineWidth=2;x.beginPath();x.moveTo(0,-7);x.lineTo(5,6);x.lineTo(0,3);x.lineTo(-5,6);x.closePath();x.fill();x.stroke();x.restore();}}
function selectSlot(i){if(!me||!me.alive)return;if(me.cur!==i){me.cur=i;me.reloadT=0;me.useT=0;me.useItem=null;me.cd=Math.max(me.cd,0.25);sfx('click');}}

// ---------------- audio ----------------
let ac=null,master=null,nbuf=null,muted=false;try{muted=localStorage.getItem('ng_dn_mute')==='1';}catch(e){}
function initAudio(){if(ac){if(ac.state==='suspended')ac.resume();return;}try{ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=muted?0:0.5;master.connect(ac.destination);
  nbuf=ac.createBuffer(1,ac.sampleRate*0.6|0,ac.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}catch(e){ac=null;}}
function tone(f,dur,type,vol,f2,when){if(!ac)return;const t=when||ac.currentTime;const o=ac.createOscillator(),g=ac.createGain();o.type=type||'square';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0008,t+dur);o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+0.05);}
function noise(dur,vol,freq,type,when){if(!ac)return;const t=when||ac.currentTime;const s=ac.createBufferSource();s.buffer=nbuf;const f=ac.createBiquadFilter();f.type=type||'lowpass';f.frequency.value=freq;
  const g=ac.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0008,t+dur);s.connect(f);f.connect(g);g.connect(master);s.start(t);s.stop(t+dur+0.05);}
const GUNS={pistol:[0.12,2600,0.5],smg:[0.08,3200,0.35],ar15:[0.13,2200,0.5],ak47:[0.16,1600,0.6],scar:[0.14,1900,0.55],pump:[0.3,1100,0.8],sniper:[0.5,900,0.9]};
function sfx(n,p){if(!ac)return;let vol=1;if(p&&me&&p!==me){const d=Math.hypot(p.x-me.x,p.z-me.z);vol=Math.max(0,1-d/120);if(vol<0.03)return;}
  try{if(n.startsWith('shot_')){const g=GUNS[n.slice(5)];noise(g[0],g[2]*vol*0.6,g[1]);tone(140,g[0],'sine',0.3*vol,50);return;}
    ({hit(){tone(1200,0.05,'square',0.08);},headshot(){tone(1600,0.08,'square',0.1);tone(2400,0.06,'square',0.08,null,ac.currentTime+0.04);},hurt(){tone(160,0.15,'sawtooth',0.12,90);},
      elim(){[784,1047,1319].forEach((f,i)=>tone(f,0.12,'square',0.08,null,ac.currentTime+i*0.06));},dead(){[392,311,233].forEach((f,i)=>tone(f,0.3,'triangle',0.14,null,ac.currentTime+i*0.18));},
      win(){[523,659,784,1047,1319,1568].forEach((f,i)=>tone(f,0.22,'square',0.1,null,ac.currentTime+i*0.12));},chest(){[880,1175,1568,2093].forEach((f,i)=>tone(f,0.18,'triangle',0.08*vol,null,ac.currentTime+i*0.07));},
      pickup(){tone(700,0.07,'square',0.07);},reload(){noise(0.06,0.2,3000,'highpass');noise(0.06,0.2,3000,'highpass',ac.currentTime+0.25);},heal(){tone(660,0.2,'sine',0.12,990);},
      click(){tone(700,0.05,'square',0.05);},nb(){tone(1320,0.08,'square',0.06);},storm(){tone(70,1.2,'sawtooth',0.1,50);},ship(){noise(1.2,0.1,300);},jumpout(){noise(0.5,0.2,1200,'bandpass');},
      glide(){noise(0.4,0.15*vol,800,'bandpass');},land(){tone(120,0.12,'sine',0.25,60);}})[n]();}catch(e){}}
function music(){}

// ---------------- input ----------------
const inp={f:0,s:0,jumpQ:0,fire:false,aim:false,useQ:0};const keys={};const isTouch=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;
function keyMove(){inp.f=(keys.w?1:0)-(keys.s?1:0);inp.s=(keys.d?1:0)-(keys.a?1:0);}
const KM={w:'w',W:'w',ArrowUp:'w',s:'s',S:'s',ArrowDown:'s',a:'a',A:'a',ArrowLeft:'a',d:'d',D:'d',ArrowRight:'d'};
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;initAudio();const k=KM[e.key];if(k){keys[k]=true;keyMove();e.preventDefault();}
  if(e.key===' '){e.preventDefault();if(!e.repeat)inp.jumpQ=1;}if((e.key==='e'||e.key==='E'||e.key==='f'||e.key==='F')&&!e.repeat){inp.useQ=1;}
  if((e.key==='r'||e.key==='R')&&me)startReload(me);const n=+e.key;if(n>=1&&n<=5)selectSlot(n-1);
  if(e.key==='Escape'&&state!=='lobby'){unlockPointer();}if(e.key==='Enter'&&state==='lobby')$('playBtn').click();});
addEventListener('keyup',e=>{const k=KM[e.key];if(k){keys[k]=false;keyMove();}});
addEventListener('wheel',e=>{if(!me||state==='lobby')return;let i=me.cur;i=(i+(e.deltaY>0?1:-1)+5)%5;selectSlot(i);},{passive:true});
let locked=false;
function lockPointer(){try{const r=$('c').requestPointerLock&&$('c').requestPointerLock();if(r&&r.catch)r.catch(()=>{});}catch(e){}}
function unlockPointer(){try{if(document.pointerLockElement)document.exitPointerLock();}catch(e){}}
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===$('c');$('clickHint').classList.toggle('show',!locked&&!isTouch&&state!=='lobby'&&!endShown);});
$('c').addEventListener('mousedown',e=>{if(state==='lobby'||isTouch)return;initAudio();if(!locked){lockPointer();return;}if(e.button===0)inp.fire=true;if(e.button===2)inp.aim=true;});
addEventListener('mouseup',e=>{if(e.button===0)inp.fire=false;if(e.button===2)inp.aim=false;});
addEventListener('mousemove',e=>{if(!locked||state==='lobby')return;const s=inp.aim?0.0011:0.0022;camYaw-=e.movementX*s;camPitch=clamp(camPitch-e.movementY*s,-1.25,1.25);});
document.addEventListener('contextmenu',e=>e.preventDefault());
// touch: left stick, right-side look, buttons
let joy=null,look=null;const jb=$('joyBase'),jk=$('joyKnob');
$('joyZone').addEventListener('pointerdown',e=>{initAudio();joy={id:e.pointerId,x:e.clientX,y:e.clientY};jb.style.left=e.clientX+'px';jb.style.top=e.clientY+'px';jb.classList.add('on');e.preventDefault();});
$('lookZone').addEventListener('pointerdown',e=>{initAudio();look={id:e.pointerId,x:e.clientX,y:e.clientY};e.preventDefault();});
addEventListener('pointermove',e=>{if(joy&&e.pointerId===joy.id){let dx=e.clientX-joy.x,dy=e.clientY-joy.y;const l=Math.hypot(dx,dy),mx=55;if(l>mx){dx=dx/l*mx;dy=dy/l*mx;}jk.style.transform=`translate(${dx}px,${dy}px)`;inp.s=dx/mx;inp.f=-dy/mx;}
  if(look&&e.pointerId===look.id){const s=inp.aim?0.0028:0.0055;camYaw-=(e.clientX-look.x)*s;camPitch=clamp(camPitch-(e.clientY-look.y)*s,-1.25,1.25);look.x=e.clientX;look.y=e.clientY;}});
const tEnd=e=>{if(joy&&e.pointerId===joy.id){joy=null;inp.f=inp.s=0;jk.style.transform='';jb.classList.remove('on');}if(look&&e.pointerId===look.id)look=null;};
addEventListener('pointerup',tEnd);addEventListener('pointercancel',tEnd);
const hold=(id,on,off)=>{const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();on();});b.addEventListener('pointerup',e=>{e.preventDefault();if(off)off();});b.addEventListener('pointerleave',()=>{if(off)off();});};
hold('tFire',()=>{inp.fire=true;},()=>{inp.fire=false;});hold('tJump',()=>{inp.jumpQ=1;});hold('tReload',()=>{if(me)startReload(me);});hold('tAim',()=>{inp.aim=!inp.aim;$('tAim').classList.toggle('on',inp.aim);});
$('act').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();inp.useQ=1;});
$('dropBtn').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();inp.jumpQ=1;});
$('clickHint').onclick=()=>lockPointer();

// ---------------- buttons ----------------
$('playBtn').onclick=()=>{sfx('click');startMatch();};$('lobbyBtn').onclick=()=>backToLobby();
$('nBtn').onclick=()=>{initAudio();sfx('click');unlockPointer();$('leaveQuit').hidden=state==='lobby';$('leave').classList.add('show');};
$('leaveNo').onclick=()=>{$('leave').classList.remove('show');};$('leaveQuit').onclick=()=>{$('leave').classList.remove('show');if(me&&me.alive&&state!=='lobby'){me.place=players.filter(p=>p.alive).length;}backToLobby();};
$('leaveYes').onclick=()=>{location.href=HUB;};
$('muteBtn').onclick=()=>{initAudio();muted=!muted;try{localStorage.setItem('ng_dn_mute',muted?'1':'0');}catch(e){}if(master)master.gain.value=muted?0:0.5;$('muteBtn').textContent=muted?'🔇':'🔊';};$('muteBtn').textContent=muted?'🔇':'🔊';

// ---------------- loop ----------------
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
addEventListener('resize',resize);resize();
function tick(dt){if(state==='lobby')stepLobby(dt);else{stepMatch(dt);for(const p of players)drawPlayer(p,dt);
    for(const l of (world?world.loot:[])){l.t+=dt;l.g.rotation.y=l.t*1.2;}updateFx(dt);updateHud(dt);}
  updateCamera(dt);}
let last=performance.now();function frame(now){requestAnimationFrame(frame);let dt=(now-last)/1000;last=now;if(dt>0.05)dt=0.05;if(dt<0)dt=0;tick(dt);renderer.render(scene,camera);}
window.__dn={tick,startMatch,get state(){return state;},get players(){return players;},get storm(){return storm;},get world(){return world;},render:()=>renderer.render(scene,camera),
  setCam:(y,p)=>{camYaw=y;camPitch=p;}};
rebuildLobby();showLobby();onProfile();
initAccount().catch(()=>toast('Couldn\'t connect. Check your internet and refresh.'));
requestAnimationFrame(frame);
})();
