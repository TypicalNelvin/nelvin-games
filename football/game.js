// =====================================================================
//  NELVIN GRIDIRON — first-person football (QB or WR)
//  units: 1 unit = 1 yard. Offense drives toward +z. Own goal line z=0, opponent goal line z=100.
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
const sph=(r,w=14,h=10)=>G('s'+[r,w,h],()=>new T.SphereGeometry(r,w,h));
const angLerp=(a,b,k)=>{let d=((b-a+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;return a+d*k;};
const yawTo=(dx,dz)=>Math.atan2(-dx,-dz);
function cvs(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.anisotropy=8;return t;}
const hx=n=>'#'+(n>>>0).toString(16).padStart(6,'0');

// ---------------- teams (state names) ----------------
const STATES=[['Alabama','AL'],['Alaska','AK'],['Arizona','AZ'],['Arkansas','AR'],['California','CA'],['Colorado','CO'],['Connecticut','CT'],['Delaware','DE'],['Florida','FL'],['Georgia','GA'],
 ['Hawaii','HI'],['Idaho','ID'],['Illinois','IL'],['Indiana','IN'],['Iowa','IA'],['Kansas','KS'],['Kentucky','KY'],['Louisiana','LA'],['Maine','ME'],['Maryland','MD'],
 ['Massachusetts','MA'],['Michigan','MI'],['Minnesota','MN'],['Mississippi','MS'],['Missouri','MO'],['Montana','MT'],['Nebraska','NE'],['Nevada','NV'],['New Hampshire','NH'],['New Jersey','NJ'],
 ['New Mexico','NM'],['New York','NY'],['North Carolina','NC'],['North Dakota','ND'],['Ohio','OH'],['Oklahoma','OK'],['Oregon','OR'],['Pennsylvania','PA'],['Rhode Island','RI'],['South Carolina','SC'],
 ['South Dakota','SD'],['Tennessee','TN'],['Texas','TX'],['Utah','UT'],['Vermont','VT'],['Virginia','VA'],['Washington','WA'],['West Virginia','WV'],['Wisconsin','WI'],['Wyoming','WY']];
const PAL=[[0xd93636,0xffffff],[0x1f4fbf,0xffd23f],[0x1b8a3a,0xffffff],[0xff8a1f,0x1b1530],[0x6b3bff,0xffd23f],[0x111827,0xd93636],[0x0e9aa7,0xffffff],[0xb3122a,0xffc21a],
 [0x1b3a7a,0xff8a1f],[0x7a1f3d,0xf2e6c9],[0x2fb5ff,0x1b1530],[0x3d6b2a,0xffd23f],[0xffc21a,0x1b1530],[0x4b2ea8,0xffffff],[0xe0457b,0x1b1530],[0x5a6270,0xff5a3a]];
function hash(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
const TEAMS=STATES.map(([n,ab])=>{const h=hash(n);const p=PAL[h%PAL.length];return {n,ab,c1:p[0],c2:p[1],ovr:70+(h>>>8)%20};});

// ---------------- save ----------------
let prof={name:'Player',nb:0,av:AV.DEFAULT_AV};let fb=null,userRef=null;
const NEW=()=>({lvl:1,xp:0,pts:0,qb:{pow:62,acc:62},wr:{spd:62,ctc:62},wins:0,games:0,team:null,pos:'qb',tds:0});
let PS=NEW();
function loadSave(d){PS=Object.assign(NEW(),d||{});PS.qb=Object.assign(NEW().qb,PS.qb||{});PS.wr=Object.assign(NEW().wr,PS.wr||{});}
function saveNow(){const d=JSON.parse(JSON.stringify(PS));if(DEMO||!userRef){try{localStorage.setItem('ngr_save',JSON.stringify(d));}catch(e){}return;}fb.F.setDoc(userRef,{football:d},{merge:true}).catch(()=>{});}
const ovrOf=pos=>pos==='qb'?Math.round((PS.qb.pow+PS.qb.acc)/2):Math.round((PS.wr.spd+PS.wr.ctc)/2);
const xpNeed=l=>Math.round(100*Math.pow(l,1.35));
async function initAccount(){
  if(DEMO){prof={name:'Nelvin',nb:9,av:AV.DEFAULT_AV};try{loadSave(JSON.parse(localStorage.getItem('ngr_save')||'null'));}catch(e){}ready();return;}
  const base='https://www.gstatic.com/firebasejs/10.12.2/';
  const [A,Au,F]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
  const app=A.initializeApp({apiKey:"AIzaSyD-8JjmOMX7tpdKqsgCJc8B_Gdi0TzYqpA",authDomain:"nelvin-f41a5.firebaseapp.com",projectId:"nelvin-f41a5",
    storageBucket:"nelvin-f41a5.firebasestorage.app",messagingSenderId:"691809038225",appId:"1:691809038225:web:910d821dfafbedeaa3f430"});
  const auth=Au.getAuth(app),fs=F.getFirestore(app);fb={Au,F,auth,fs};let loaded=false;
  Au.onAuthStateChanged(auth,u=>{if(!u){location.replace(HUB+'?next=football');return;}userRef=F.doc(fs,'users',u.uid);
    if(!window.__hb){window.__hb=1;const go=()=>{if(!document.hidden)F.setDoc(F.doc(fs,'presence',u.uid),{game:'football',t:Date.now()}).catch(()=>{});};go();setInterval(go,45000);}
    F.onSnapshot(userRef,s=>{if(!s.exists())return;const d=s.data();prof=Object.assign({name:u.displayName||'Player'},d);if(!loaded){loaded=true;loadSave(d.football);ready();}},()=>toast('Couldn\'t load your player.'));});}
function addNB(n){if(DEMO){prof.nb+=n;return;}if(userRef)fb.F.setDoc(userRef,{nb:fb.F.increment(n)},{merge:true}).catch(()=>{});}

// ---------------- renderer & stadium ----------------
let renderer;try{renderer=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});}catch(e){$('err').style.display='grid';return;}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
const scene=new T.Scene();const camera=new T.PerspectiveCamera(75,1,0.05,600);camera.rotation.order='YXZ';
scene.background=cvs(4,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#2f6fd6');g.addColorStop(0.55,'#9fd0ff');g.addColorStop(1,'#ffe2b8');x.fillStyle=g;x.fillRect(0,0,w,h);});
scene.add(new T.HemisphereLight(0xffffff,0x7a8a70,0.8));const sun=new T.DirectionalLight(0xfff2dd,0.5);sun.position.set(-40,80,30);scene.add(sun);
const FW=53.3,HW=FW/2;let stadium=null,crowd=null,jumbo=null,jumboTex=null,losLine=null,fdLine=null;
function fieldTex(home,away){return cvs(1024,2304,(x,w,h)=>{const S=w/FW,Z=v=>(v+10)*S;// canvas top = z -10 (own end zone)
  for(let z=0;z<100;z+=5){x.fillStyle=(z/5)%2?'#3f9a3a':'#48a842';x.fillRect(0,Z(z),w,5*S+1);}
  x.fillStyle=hx(home.c1);x.fillRect(0,Z(-10),w,10*S);x.fillStyle=hx(away.c1);x.fillRect(0,Z(100),w,10*S);
  x.strokeStyle='#ffffff';x.lineWidth=3;x.strokeRect(2,2,w-4,h-4);for(let z=0;z<=100;z+=5){x.lineWidth=z%10===0?4:2.5;x.beginPath();x.moveTo(0,Z(z));x.lineTo(w,Z(z));x.stroke();}
  x.lineWidth=2;for(let z=1;z<100;z++){if(z%5===0)continue;for(const hxp of [HW-9.25,HW+9.25]){x.beginPath();x.moveTo(hxp*S-6,Z(z));x.lineTo(hxp*S+6,Z(z));x.stroke();}for(const e of [6,w-6]){x.beginPath();x.moveTo(e-6,Z(z));x.lineTo(e+6,Z(z));x.stroke();}}
  x.fillStyle='#ffffff';x.font='bold 64px Arial';x.textAlign='center';x.textBaseline='middle';
  for(let z=10;z<100;z+=10){const n=z<=50?z:100-z;for(const [xx,r] of [[12*S,Math.PI/2],[w-12*S,-Math.PI/2]]){x.save();x.translate(xx,Z(z));x.rotate(r);x.fillText(String(n),0,0);x.restore();}}
  const ez=(t,z,r)=>{x.save();x.translate(w/2,Z(z));x.rotate(r);x.font='bold 120px Arial';x.fillStyle=hx(t.c2);x.strokeStyle='rgba(0,0,0,.35)';x.lineWidth=8;x.strokeText(t.n.toUpperCase(),0,0);x.fillText(t.n.toUpperCase(),0,0);x.restore();};
  ez(home,-5,0);ez(away,105,Math.PI);
  // midfield N logo
  x.save();x.translate(w/2,Z(50));x.fillStyle='rgba(255,210,63,.9)';x.beginPath();x.arc(0,0,4.5*S,0,7);x.fill();x.fillStyle='#1b1530';x.font='bold 150px Arial';x.fillText('N',0,10);x.restore();});}
function buildStadium(home,away){if(stadium)scene.remove(stadium);stadium=new T.Group();scene.add(stadium);const g=stadium;
  const ft=fieldTex(home,away);const fl=new T.Mesh(new T.PlaneGeometry(FW,120),new T.MeshToonMaterial({map:ft,gradientMap:AV.GRAD}));fl.rotation.x=-Math.PI/2;fl.position.set(0,0.01,50);g.add(fl);
  add(g,mesh(box(FW+16,0.1,136),M(0x3a8a34),0,-0.06,50));// sideline grass
  add(g,mesh(box(FW+40,0.1,160),M(0x8a93a0),0,-0.12,50));
  // goal posts
  for(const z of [-10,110]){const gp=add(g,new T.Group());gp.position.set(0,0,z);const y=M(0xffd23f);add(gp,mesh(cyl(0.18,0.18,3.3,8),y,0,1.65,z<0?-0.8:0.8));
    add(gp,mesh(box(0.25,0.25,1.6),y,0,3.3,z<0?-0.4:0.4));add(gp,mesh(cyl(0.12,0.12,6.2,8),y,0,3.3,0)).rotation.z=Math.PI/2;for(const s of [-1,1])add(gp,mesh(cyl(0.11,0.11,11,8),y,s*3.08,8.8,0));}
  // sideline benches & pylons
  for(const z of [0,100])for(const s of [-1,1])for(const zz of [z,z+(z?10:-10)])add(g,mesh(box(0.25,0.6,0.25),M(0xff8a1f),s*HW,0.3,zz));
  for(const s of [-1,1]){add(g,mesh(box(1,0.6,26),M(s<0?home.c1:away.c1),s*(HW+5),0.3,50));}
  // stands: tiers around the field
  const tiers=new T.Group();g.add(tiers);const con=M(0xb8bec8),con2=M(0x9aa1ad);const seats=[];
  const bank=(cx,cz,len,alongZ,out,rows)=>{for(let r=0;r<rows;r++){const y=1.2+r*0.8,o=out*(r*1.1);const w=alongZ?1.1:len,d=alongZ?len:1.1;
      add(tiers,mesh(box(w,y,d),r%2?con:con2,cx+(alongZ?o:0),y/2,cz+(alongZ?0:o)));
      for(let k=0;k<len;k+=0.75)seats.push([cx+(alongZ?o:-len/2+k+0.35),y+0.05,cz+(alongZ?-len/2+k+0.35:o),r]);}};
  bank(-(HW+9),50,128,true,-1,18);bank(HW+9,50,128,true,1,18);bank(0,-19,FW+12,false,-1,14);bank(0,119,FW+12,false,1,14);
  // crowd: little Nelvin avatars (instanced so thousands can fit)
  const n=seats.length;const toon=()=>new T.MeshToonMaterial({gradientMap:AV.GRAD});
  const torsoG=new T.CapsuleGeometry(0.24,0.3,4,10);torsoG.translate(0,0.42,0);
  const headG=new T.SphereGeometry(0.3,14,10);headG.translate(0,0.98,0);
  const hairG=new T.SphereGeometry(0.315,14,8,0,Math.PI*2,0,Math.PI*0.42);hairG.translate(0,1.0,0.02);
  const eyesG=(()=>{const a=new T.SphereGeometry(0.05,6,5);a.scale(1,1.3,0.6);a.translate(-0.1,1.0,-0.27);const b=a.clone();b.translate(0.2,0,0);const g=new T.BufferGeometry();
    const pa=[...a.attributes.position.array,...b.attributes.position.array],na=[...a.attributes.normal.array,...b.attributes.normal.array];const ia=[...a.index.array,...b.index.array.map(i=>i+a.attributes.position.count)];
    g.setAttribute('position',new T.Float32BufferAttribute(pa,3));g.setAttribute('normal',new T.Float32BufferAttribute(na,3));g.setIndex(ia);return g;})();
  const armsG=(()=>{const a=new T.CapsuleGeometry(0.08,0.32,3,6);a.translate(-0.3,-0.2,0);const b=a.clone();b.translate(0.6,0,0);const g=new T.BufferGeometry();
    const pa=[...a.attributes.position.array,...b.attributes.position.array],na=[...a.attributes.normal.array,...b.attributes.normal.array];const ia=[...a.index.array,...b.index.array.map(i=>i+a.attributes.position.count)];
    g.setAttribute('position',new T.Float32BufferAttribute(pa,3));g.setAttribute('normal',new T.Float32BufferAttribute(na,3));g.setIndex(ia);return g;})();
  const parts={torso:new T.InstancedMesh(torsoG,toon(),n),head:new T.InstancedMesh(headG,toon(),n),hair:new T.InstancedMesh(hairG,toon(),n),eyes:new T.InstancedMesh(eyesG,new T.MeshBasicMaterial({color:0x15141c}),n),arms:new T.InstancedMesh(armsG,toon(),n)};
  const skins=[0xf1c9a5,0xd9a47a,0xc68a5e,0xa8714f,0x8d5a3b,0x5e3a26];const hairs=[0x16110e,0x3a2414,0x6b4a2b,0xe3c16f,0x9a3a1a,0x2a2a2a];const col=new T.Color();const o=new T.Object3D();
  const data=[];seats.forEach(([x,y,z],i)=>{const side=Math.abs(x)>HW+4;const tc=Math.random()<0.7?(side?(x<0?home:away):pick([home,away])):null;
    const shirt=tc?(Math.random()<0.75?tc.c1:tc.c2):pick([0xffffff,0x333344,0x6b8a9a,0xd9d4cb,0x8a5a3a,0xff8a1f]);const skin=pick(skins);
    col.setHex(shirt);parts.torso.setColorAt(i,col);parts.arms.setColorAt(i,col);col.setHex(skin);parts.head.setColorAt(i,col);col.setHex(Math.random()<0.25&&tc?tc.c2:pick(hairs));parts.hair.setColorAt(i,col);
    const dx=side?-Math.sign(x):0,dz=side?0:-Math.sign(z-50);const face=Math.atan2(-dx,-dz);data.push({x,y,z,face,ph:Math.random()*7,amp:rand(0.05,0.2),fan:!!tc,s:rand(0.9,1.1)});});
  for(const k in parts){if(parts[k].instanceColor)parts[k].instanceColor.needsUpdate=true;g.add(parts[k]);}
  crowd={parts,data,o,i:0,q:new T.Quaternion(),e:new T.Euler(),m:new T.Matrix4(),m2:new T.Matrix4(),v:new T.Vector3(),sv:new T.Vector3()};updateCrowd(0,true);
  // light towers
  for(const [x,z] of [[-(HW+30),-10],[HW+30,-10],[-(HW+30),110],[HW+30,110]]){add(g,mesh(cyl(0.5,0.7,40,8),M(0x6b7280),x,20,z));const lt=add(g,mesh(box(8,4,1),M(0x2b2b33),x,40,z));lt.lookAt(0,0,50);add(lt,mesh(box(7.4,3.4,0.2),MB(0xfffbe0),0,0,0.5));}
  // jumbotron above far end
  jumbo=add(g,new T.Group());jumbo.position.set(0,26,130);add(jumbo,mesh(box(30,15,1),M(0x1b1b22)));jumboTex=cvs(1024,512,()=>{});
  const scr=new T.Mesh(new T.PlaneGeometry(28,13.5),new T.MeshBasicMaterial({map:jumboTex}));scr.position.z=-0.55;scr.rotation.y=Math.PI;jumbo.add(scr);add(jumbo,mesh(box(1.2,20,1.2),M(0x4a4d55),-8,-17,0));add(jumbo,mesh(box(1.2,20,1.2),M(0x4a4d55),8,-17,0));
  // scrimmage & first-down lines
  losLine=new T.Mesh(new T.PlaneGeometry(FW,0.35),new T.MeshBasicMaterial({color:0x3f8bff,transparent:true,opacity:0.85,depthWrite:false}));losLine.rotation.x=-Math.PI/2;losLine.position.y=0.03;g.add(losLine);
  fdLine=new T.Mesh(new T.PlaneGeometry(FW,0.35),new T.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:0.9,depthWrite:false}));fdLine.rotation.x=-Math.PI/2;fdLine.position.y=0.031;g.add(fdLine);
  routeLine=new T.Line(new T.BufferGeometry(),new T.LineDashedMaterial({color:0xffffff,dashSize:0.8,gapSize:0.5,transparent:true,opacity:0.85}));g.add(routeLine);}
let hype=0;
function updateCrowd(t,all){if(!crowd)return;const {parts,data,o}=crowd;const n=data.length;const per=all?n:Math.ceil(n/3);
  for(let k=0;k<per;k++){const i=(crowd.i+k)%n;const d=data[i];const ex=hype*(d.fan?1:0.6);const b=Math.max(0,Math.sin(t*(4+ex*5)+d.ph))*(d.amp+ex*0.45);
    o.position.set(d.x,d.y+b,d.z);o.rotation.set(0,d.face,0);o.scale.setScalar(d.s);o.updateMatrix();
    parts.torso.setMatrixAt(i,o.matrix);parts.head.setMatrixAt(i,o.matrix);parts.hair.setMatrixAt(i,o.matrix);parts.eyes.setMatrixAt(i,o.matrix);
    // arms hinge at the shoulders: down when calm, up and waving when the crowd is hyped
    const up=Math.min(1,ex*1.3+(Math.sin(t*1.3+d.ph*3)>0.96?1:0))*(2.6+Math.sin(t*9+d.ph)*0.35);
    o.position.y=d.y+b+0.72*d.s;o.rotation.set(up,d.face,0,'YXZ');o.updateMatrix();parts.arms.setMatrixAt(i,o.matrix);}
  crowd.i=(crowd.i+per)%n;for(const k in parts)parts[k].instanceMatrix.needsUpdate=true;}
function drawJumbo(){if(!jumboTex)return;const c=jumboTex.image,x=c.getContext('2d'),w=c.width,h=c.height;x.fillStyle='#0b0b12';x.fillRect(0,0,w,h);
  const side=(t,s,xx)=>{x.fillStyle=hx(t.c1);x.fillRect(xx,40,440,300);x.fillStyle=hx(t.c2);x.font='bold 64px Arial';x.textAlign='center';x.fillText(t.n.toUpperCase().slice(0,12),xx+220,110);x.font='bold 190px Arial';x.fillStyle='#fff';x.fillText(String(s),xx+220,300);};
  side(G_.home,G_.score[0],40);side(G_.away,G_.score[1],w-480);x.fillStyle='#ffd23f';x.font='bold 64px Arial';x.textAlign='center';x.fillText('Q'+G_.q+'  '+clockStr(),w/2,440);jumboTex.needsUpdate=true;}

// ---------------- players ----------------
const OPT=AV.OPTIONS;
function playerFig(team,num,isUser){const av={body:'male',skin:pick(OPT.skin),hairStyle:'buzz',hairColor:0x1b1410,face:pick(OPT.face)[0],glasses:'none',build:pick(['regular','big','slim']),shoes:0x111111,
  shirt:{color:team.c1,text:String(num),textColor:hx(team.c2)},pants:{color:team.c2===0xffffff?0xf2f2f2:team.c2},hat:'none'};
  if(isUser&&prof.av){av.skin=prof.av.skin;av.face=prof.av.face;av.body=prof.av.body;}
  const ch=AV.build(av,{lite:!isUser});const g=new T.Group();g.add(ch.root);ch.root.scale.setScalar(0.74);
  const hm=add(ch.head,new T.Group());add(hm,outline(mesh(sph(0.5,18,14),M(team.c1),0,0.08,0.02),0.02)).scale.set(1,0.98,1.06);add(hm,mesh(box(0.08,0.62,0.9),M(team.c2),0,0.33,0.02));
  for(const y of [-0.12,0.0])add(hm,mesh(cyl(0.025,0.025,0.62,6),M(0x9aa0ab),0,y,-0.46)).rotation.z=Math.PI/2;for(const s of [-1,1])add(hm,mesh(cyl(0.025,0.025,0.2,6),M(0x9aa0ab),s*0.25,-0.06,-0.42));
  add(hm,mesh(box(0.06,0.06,0.06),M(0x9aa0ab),0,-0.06,-0.47));
  // shoulder pads
  const sp=add(ch.body,mesh(box(0.95,0.18,0.55),M(team.c1),0,0.72,0));sp.userData.pads=true;
  scene.add(g);return {g,ch};}
const ballGeo=G('football',()=>{const g=new T.SphereGeometry(0.17,14,10);g.scale(1,1,1.7);return g;});
function ballMesh(){const g=new T.Group();add(g,outline(mesh(ballGeo,M(0x7a3b1a)),0.012));for(let i=-2;i<=2;i++)add(g,mesh(box(0.012,0.015,0.03),M(0xffffff),0,0.165,i*0.05));add(g,mesh(box(0.008,0.016,0.2),M(0xffffff),0,0.163,0));return g;}
let P=[],user=null,ball=null,ballObj=null,heldBall=null;
function mk(team,side,role,num,isUser){const f=isUser?{g:new T.Group(),ch:null}:playerFig(team,num,false);if(isUser){scene.add(f.g);}
  return {team,side,role,num,isUser,f,x:0,z:0,vx:0,vz:0,yaw:0,ph:rand(0,6),sp:7,route:null,ri:0,target:null,block:null,shedT:0,fall:null,dive:null,hasBall:false,catchR:1.4,ctc:0.8,pose:null};}
function setupTeams(){for(const p of P)scene.remove(p.f.g);P=[];const H=G_.home,A=G_.away;const me=G_.pos;
  const off=[['qb',12],['c',55],['lg',66],['rg',71],['wr1',81],['wr2',11],['wr3',84]];const def=[['dl1',90],['dl2',97],['dl3',93],['lb',54],['cb1',24],['cb2',21],['s',32]];
  for(const [r,n] of off){const isU=(me==='qb'&&r==='qb')||(me==='wr'&&r==='wr2');P.push(mk(H,'off',r,n,isU));}for(const [r,n] of def)P.push(mk(A,'def',r,n,false));
  user=P.find(p=>p.isUser);const qb=P.find(p=>p.role==='qb');
  for(const p of P){if(p.side==='off'){p.sp=p.role.startsWith('wr')?7.6:p.role==='qb'?6.4:5.5;}else p.sp=p.role.startsWith('cb')||p.role==='s'?7.4:p.role==='lb'?6.8:6.2;
    p.sp*=p.side==='def'?(0.88+(A.ovr-70)/100):(0.92+(H.ovr-70)/120);}
  user.sp=me==='qb'?6.2:6.2+(PS.wr.spd-60)*0.055;user.catchR=me==='wr'?1.3+(PS.wr.ctc-60)*0.012:1.2;user.ctc=me==='wr'?0.68+(PS.wr.ctc-60)*0.009:0.6;
  for(const p of P)if(p.side==='off'&&p.role.startsWith('wr')&&!p.isUser){p.ctc=0.72+(H.ovr-70)/100;p.catchR=1.4;}}

// ---------------- routes & plays ----------------
// route points in (in, up) yards relative to the receiver's start; "in" = toward the middle of the field
const ROUTES={go:[[0,32]],slant:[[0,3],[7,12]],out:[[0,7],[-9,7]],curl:[[0,11],[1.5,9]],post:[[0,11],[8,26]],corner:[[0,11],[-9,23]],drag:[[0,2],[20,4]],hitch:[[0,6],[0,5]],dig:[[0,12],[12,12]],flat:[[-1,1],[-9,2]]};
const PLAYS=[{n:'Four Verts',r:{wr1:'go',wr2:'go',wr3:'go'}},{n:'Slants',r:{wr1:'slant',wr2:'slant',wr3:'drag'}},{n:'Curl Flat',r:{wr1:'curl',wr2:'curl',wr3:'flat'}},
  {n:'Post Corner',r:{wr1:'post',wr2:'corner',wr3:'hitch'}},{n:'Quick Outs',r:{wr1:'out',wr2:'out',wr3:'hitch'}},{n:'Dig Drag',r:{wr1:'dig',wr2:'dig',wr3:'drag'}}];
let routeLine=null;
function routePts(p,name){const sx=p.x;const inDir=sx<0?1:-1;const pts=[];let cx=p.x,cz=p.z;for(const [a,b] of ROUTES[name])pts.push({x:clamp(sx+a*inDir,-HW+1.5,HW-1.5),z:p.z+b});return pts;}

// ---------------- game state ----------------
const G_={home:null,away:null,pos:'qb',score:[0,0],q:1,clock:240,los:25,down:1,togo:10,play:null,phase:'menu',t:0,stats:{comp:0,att:0,yds:0,td:0,rec:0,int:0},drive:0};
const QLEN=240;const clockStr=()=>{const c=Math.max(0,Math.ceil(G_.clock));return Math.floor(c/60)+':'+String(c%60).padStart(2,'0');};
function formation(){const L=G_.los;const set={qb:[0,L-5],c:[0,L-0.6],lg:[-1.6,L-0.7],rg:[1.6,L-0.7],wr1:[-19,L-1],wr2:[19,L-1],wr3:[9,L-1.4],dl1:[-1.7,L+0.9],dl2:[0,L+0.9],dl3:[1.7,L+0.9],lb:[rand(-2,2),L+5.5],cb1:[-19,L+5.5],cb2:[19,L+5.5],s:[0,L+14]};
  for(const p of P){const s=set[p.role];p.x=s[0];p.z=s[1];p.vx=p.vz=0;p.yaw=p.side==='off'?Math.PI:0;p.fall=null;p.dive=null;p.hasBall=false;p.route=null;p.ri=0;p.block=null;p.shedT=0;p.cover=null;p.done=false;p.f.g.visible=!p.isUser;
    if(p.ch0)p.f.ch.root.rotation.set(0,0,0);if(p.f.ch){p.f.ch.root.rotation.set(0,0,0);p.f.ch.root.position.set(0,0,0);}}
  const by=r=>P.find(p=>p.role===r);by('cb1').cover=by('wr1');by('cb2').cover=by('wr2');by('lb').cover=by('wr3');
  for(const d of ['dl1','dl2','dl3']){const dl=by(d);dl.shedT=rand(2.6,4.8)*(0.9+(G_.home.ovr-70)/60);}
  by('lg').block=by('dl1');by('c').block=by('dl2');by('rg').block=by('dl3');
  losLine.position.z=L;fdLine.position.z=Math.min(100,L+G_.togo);fdLine.visible=L+G_.togo<100;}

// ---------------- flow ----------------
function startGame(homeIdx,awayIdx,pos){G_.home=TEAMS[homeIdx];G_.away=TEAMS[awayIdx];G_.pos=pos;Object.assign(G_,{score:[0,0],q:1,clock:QLEN,los:25,down:1,togo:10,stats:{comp:0,att:0,yds:0,td:0,rec:0,int:0},drive:0});
  buildStadium(G_.home,G_.away);setupTeams();formation();drawJumbo();hud();show('');goFullscreen();huddle();}
function huddle(){G_.phase='huddle';formation();resetBall();hud();unlockPointer();
  if(G_.down===4){showFourth();return;}showPlays();}
function showPlays(){const g=$('plays');g.innerHTML='';$('hudSit').textContent=downStr();
  PLAYS.forEach((pl,i)=>{const b=document.createElement('button');b.className='play';const c=document.createElement('canvas');c.width=160;c.height=110;drawPlayArt(c,pl);
    const n=document.createElement('div');n.textContent=pl.n;b.append(c,n);b.onclick=()=>{sfx('click');pickPlay(pl);};g.append(b);});
  $('playHint').textContent=G_.pos==='qb'?'You\'re the QB. Pick a play, hike the ball, and throw to an open receiver.':'You\'re a WR (#11, the white route). Run your route, get open, and catch the ball!';
  show('huddle');if(AUTO)setTimeout(()=>pickPlay(pick(PLAYS)),300);}
function drawPlayArt(c,pl){const x=c.getContext('2d');x.fillStyle='#2f7a2c';x.fillRect(0,0,160,110);x.strokeStyle='rgba(255,255,255,.5)';x.beginPath();x.moveTo(0,80);x.lineTo(160,80);x.stroke();
  const pos={wr1:[-19,-1],wr2:[19,-1],wr3:[9,-1.4]};const S=3.6,X=v=>80+v*S,Y=v=>80-v*2.2;
  for(const [r,[sx,sz]] of Object.entries(pos)){const inD=sx<0?1:-1;x.strokeStyle=r==='wr2'&&G_.pos==='wr'?'#ffffff':'#ffd23f';x.lineWidth=r==='wr2'&&G_.pos==='wr'?3.5:2.5;x.beginPath();x.moveTo(X(sx),Y(sz));
    for(const [a,b] of ROUTES[pl.r[r]])x.lineTo(X(clamp(sx+a*inD,-21,21)),Y(sz+b));x.stroke();x.fillStyle='#fff';x.beginPath();x.arc(X(sx),Y(sz),4,0,7);x.fill();}
  x.fillStyle='#fff';for(const v of [-1.6,0,1.6])x.fillRect(X(v)-3,Y(-0.6)-3,6,6);x.beginPath();x.arc(X(0),Y(-5)+8,4,0,7);x.fill();}
function pickPlay(pl){G_.play=pl;for(const p of P){if(p.role.startsWith('wr')){p.route=routePts(p,pl.r[p.role]);p.ri=0;}}
  if(user.role==='wr2'){const pts=[{x:user.x,z:user.z}].concat(user.route);routeLine.geometry.setFromPoints(pts.map(q=>new T.Vector3(q.x,0.06,q.z)));routeLine.computeLineDistances();routeLine.visible=true;}else routeLine.visible=false;
  show('');G_.phase='pre';G_.t=0;camYaw=Math.PI;camPitch=G_.pos==='qb'?-0.08:-0.05;big(downStr(),'Press SPACE or tap HIKE',1.8);$('hikeBtn').classList.add('show');lockPointer();if(AUTO)setTimeout(hike,500);}
function hike(){if(G_.phase!=='pre')return;G_.phase='live';G_.t=0;$('hikeBtn').classList.remove('show');sfx('hike');routeLine.visible=routeLine.visible&&true;
  const qb=P.find(p=>p.role==='qb');qb.hasBall=true;ball.state='held';ball.carrier=qb;throwT=null;G_.thrown=false;G_.result=null;G_.passTarget=null;G_.qbPlan=rand(1.6,3.2);}
function resetBall(){if(!ballObj){ballObj=ballMesh();scene.add(ballObj);}ball={state:'held',carrier:null,x:0,y:1,z:G_.los,vx:0,vy:0,vz:0,throwAt:0};ballObj.visible=true;}
const downStr=()=>['1st','2nd','3rd','4th'][G_.down-1]+' & '+(G_.los+G_.togo>=100?'Goal':Math.max(1,Math.round(G_.togo)))+' · ball on '+ydStr(G_.los);
const ydStr=z=>{z=Math.round(z);return z===50?'50':z<50?'own '+z:'opp '+(100-z);};
function showFourth(){$('fdSit').textContent=downStr();const dist=100-G_.los+17;$('fgBtn').textContent='🥅 Kick a '+Math.round(dist)+' yd field goal';$('fgBtn').disabled=dist>55;show('fourth');if(AUTO)setTimeout(()=>$('goBtn').click(),300);}
$('goBtn').onclick=()=>{sfx('click');showPlays();};
$('fgBtn').onclick=()=>{sfx('click');const dist=100-G_.los+17;const ch=clamp(1.15-dist/60,0.1,0.97);const good=Math.random()<ch;show('');
  if(good){G_.score[0]+=3;hype=1;sfx('cheer');big('FIELD GOAL IS GOOD!','+3',2.2);}else{sfx('groan');big('NO GOOD!','The kick missed.',2);}afterPlay(true,good?'fg':'miss');};
$('puntBtn').onclick=()=>{sfx('click');show('');big('PUNT','The ball goes to '+G_.away.n,1.6);afterPlay(true,'punt');};

// ---------------- live play ----------------
let throwT=null,charge=0;
function stepLive(dt){G_.t+=dt;const qb=P.find(p=>p.role==='qb');
  for(const p of P){if(p.fall||p.dive)continue;
    if(p.isUser){userMove(p,dt);continue;}
    const carrier=ball.carrier&&ball.state==='held'?ball.carrier:null;
    let tx=p.x,tz=p.z,sp=p.sp;
    if(p.side==='off'){
      if(p===carrier&&p.role!=='qb'||(p===carrier&&p.role==='qb'&&p.z>G_.los+0.5)){// run with the ball
        let nd=null,bd=1e9;for(const d of P)if(d.side==='def'&&!d.fall){const dd=Math.hypot(d.x-p.x,d.z-p.z);if(dd<bd&&d.z>p.z-2){bd=dd;nd=d;}}
        tx=p.x;tz=p.z+10;if(nd&&bd<7){tx=p.x+(p.x>nd.x?6:-6)*(1-bd/7);}tx=clamp(tx,-HW+1,HW-1);sp*=0.93;}
      else if(p.role==='qb'){if(G_.t<0.9)tz=G_.los-7;else tz=p.z;tx=p.x;sp=3;if(!G_.thrown&&ball.carrier===p)aiQB(p,dt);}
      else if(p.role.startsWith('wr')){if(ball.state==='air'&&G_.passTarget===p){tx=ball.lx;tz=ball.lz;}else if(p.route&&p.ri<p.route.length){const w=p.route[p.ri];tx=w.x;tz=w.z;if(Math.hypot(tx-p.x,tz-p.z)<0.7)p.ri++;}
        else if(carrier&&carrier!==p){const d=nearestDef(carrier);if(d){tx=d.x;tz=d.z;sp*=0.9;}}else{tx=p.x;tz=p.z;sp=1;}}
      else{// blockers
        const b=p.block;if(b&&!b.fall){tx=b.x+(qb.x-b.x)*0.25;tz=b.z-0.9;if(carrier&&carrier!==qb){tx=b.x;tz=b.z;}}else{tx=p.x;tz=G_.los-1.2;}sp=4.5;}}
    else{// defense
      if(carrier&&(carrier!==qb||carrier.z>G_.los+0.5||p.role.startsWith('dl'))){const lead=Math.hypot(carrier.x-p.x,carrier.z-p.z)/Math.max(4,p.sp)*0.7;tx=carrier.x+carrier.vx*lead;tz=carrier.z+carrier.vz*lead;if(carrier!==qb)sp*=1.12;}
      else if(ball.state==='air'){tx=ball.lx;tz=ball.lz;sp*=0.97;}
      if(p.role.startsWith('dl')&&carrier===qb&&qb.z<=G_.los+0.5){const blk=P.find(o=>o.block===p);if(blk&&G_.t<p.shedT){sp=1.1;const dx=qb.x-p.x,dz=qb.z-p.z,d=Math.hypot(dx,dz)||1;tx=p.x+dx/d;tz=p.z+dz/d;}}
      else if(!carrier||carrier===qb&&qb.z<=G_.los+0.5&&ball.state!=='air'){if(p.cover){const c=p.cover;const lag=0.32+(G_.home.ovr-G_.away.ovr)*0.012;tx=c.x+c.vx*0.15;tz=c.z+c.vz*0.15+(p.role==='lb'?-0.6:0.9);sp*=c.isUser?(1-lag*0.25):0.97;}
        else if(p.role==='s'){let deep=null;for(const w of P)if(w.role&&w.role.startsWith('wr')&&(!deep||w.z>deep.z))deep=w;tx=deep?deep.x*0.6:0;tz=Math.max(G_.los+12,deep?deep.z+4:0);}}}
    const dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);const tvx=d>0.15?dx/d*Math.min(sp,d*4):0,tvz=d>0.15?dz/d*Math.min(sp,d*4):0;
    p.vx+=(tvx-p.vx)*Math.min(1,dt*6);p.vz+=(tvz-p.vz)*Math.min(1,dt*6);
    // blockers hold rushers
    if(p.role&&p.role.startsWith('dl')){const blk=P.find(o=>o.block===p&&!o.fall);if(blk&&G_.t<p.shedT&&Math.hypot(blk.x-p.x,blk.z-p.z)<1.4){p.vx*=0.25;p.vz*=0.25;}}
    p.x+=p.vx*dt;p.z+=p.vz*dt;p.x=clamp(p.x,-HW-3,HW+3);}
  // separation (no overlaps)
  for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const a=P[i],b=P[j];if(a.fall||b.fall)continue;const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d>0&&d<0.8){const k=(0.8-d)/2/d;a.x-=dx*k;a.z-=dz*k;b.x+=dx*k;b.z+=dz*k;}}
  stepBall(dt);checkTackles(dt);
  if(ball.state==='held'&&ball.carrier){const c=ball.carrier;if(c.z>=100){touchdown(c);return;}if(Math.abs(c.x)>HW){whistle(c.z,'out of bounds','out');return;}}}
function nearestDef(p){let nd=null,bd=1e9;for(const d of P)if(d.side==='def'&&!d.fall){const dd=Math.hypot(d.x-p.x,d.z-p.z);if(dd<bd){bd=dd;nd=d;}}return nd;}
function openness(r){let m=1e9;for(const d of P)if(d.side==='def'){m=Math.min(m,Math.hypot(d.x-r.x,d.z-r.z));}return m;}
function aiQB(qb,dt){if(G_.t<G_.qbPlan*0.55)return;const wrs=P.filter(p=>p.role.startsWith('wr'));let best=null,bs=-1;
  for(const w of wrs){let s=openness(w)+(w.z-G_.los)*0.08;if(w.isUser)s+=1.6;if(s>bs){bs=s;best=w;}}
  const pressure=P.some(d=>d.role.startsWith('dl')&&Math.hypot(d.x-qb.x,d.z-qb.z)<2.6);
  if((bs>3.4&&G_.t>G_.qbPlan*0.7)||G_.t>G_.qbPlan||pressure&&G_.t>1.2){
    // lead pass
    let tx=best.x,tz=best.z,tt=0.8;for(let k=0;k<4;k++){const dist=Math.hypot(tx-qb.x,tz-qb.z);tt=dist/21+0.25;tx=best.x+best.vx*tt;tz=best.z+best.vz*tt;}
    const acc=0.85+(G_.home.ovr-70)/100;tx+=rand(-1,1)*(1.7-acc*1.4);tz+=rand(-1,1)*(1.7-acc*1.4);throwTo(qb,tx,tz,tt,best);}}
function throwTo(qb,tx,tz,tt,target){const g=GRAV;const dx=tx-qb.x,dz=tz-qb.z;ball.state='air';ball.carrier=null;qb.hasBall=false;ball.x=qb.x;ball.y=2.0;ball.z=qb.z+0.3;
  ball.vx=dx/tt;ball.vz=dz/tt;ball.vy=(1.4-2.0-0.5*g*tt*tt)/tt;ball.lx=tx;ball.lz=tz;G_.thrown=true;G_.passTarget=target;G_.stats.att++;sfx('throw');}
const GRAV=-11;
function stepBall(dt){if(!ball)return;
  if(ball.state==='held'&&ball.carrier){const c=ball.carrier;if(c.isUser){ballObj.visible=false;return;}ballObj.visible=true;const fx=-Math.sin(c.yaw),fz=-Math.cos(c.yaw);ball.x=c.x+fx*0.35+Math.cos(c.yaw)*0.25;ball.z=c.z+fz*0.35-Math.sin(c.yaw)*0.25;ball.y=1.25;
    ballObj.position.set(ball.x,ball.y,ball.z);ballObj.rotation.set(0.3,c.yaw,0);return;}
  if(ball.state==='air'){ballObj.visible=true;ball.vy+=GRAV*dt;ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;ball.z+=ball.vz*dt;ballObj.position.set(ball.x,ball.y,ball.z);
    ballObj.rotation.set(-Math.atan2(ball.vy,Math.hypot(ball.vx,ball.vz))+Math.PI/2*0,Math.atan2(ball.vx,ball.vz),performance.now()/40);
    // catches: closest eligible player
    if(ball.y<3.2&&ball.y>0.2){let best=null,bd=1e9;for(const p of P){if(p.role==='qb'||p.fall||(p.side==='off'&&!p.role.startsWith('wr')))continue;const d=Math.hypot(p.x-ball.x,p.z-ball.z);const r=p.isUser?p.catchR:p.side==='def'?1.1:p.catchR;if(d<r&&d<bd){bd=d;best=p;}}
      if(best&&!ball.tried?.has(best)){(ball.tried=ball.tried||new Set()).add(best);const contested=P.some(d=>d.side!==best.side&&!d.fall&&d!==best&&Math.hypot(d.x-best.x,d.z-best.z)<1.6);
        if(best.side==='def'){const ch=0.18+(G_.away.ovr-70)/150-(G_.pos==='qb'?(PS.qb.acc-60)/400:0);if(Math.random()<ch){interception(best);return;}else{ball.vx*=0.4;ball.vz*=0.4;ball.vy=Math.abs(ball.vy)*0.3;sfx('tip');if(G_.pos==='qb'&&!ball.pbuMsg){ball.pbuMsg=1;}}}
        else{let ch=best.ctc-(contested?0.22:0)+(best.isUser&&inp.catchHeld?0.12:0);if(Math.random()<ch){catchBall(best);return;}else{ball.vx*=0.5;ball.vz*=0.5;ball.vy=Math.abs(ball.vy)*0.35;sfx('tip');if(best.isUser)big('DROPPED!','',1);}}}}
    if(ball.y<=0.15){ball.state='dead';sfx('thud');whistle(G_.los,'incomplete','inc');}
    return;}
  if(ball.state==='dead'){ballObj.position.set(ball.x,0.15,ball.z);}}
function catchBall(p){ball.state='held';ball.carrier=p;p.hasBall=true;G_.stats.comp++;sfx('catch');hype=Math.min(1,hype+0.4);
  if(p.isUser){G_.stats.rec++;big('CAUGHT IT!','Run! 🏃',1.2);}else if(G_.pos==='qb'){big('COMPLETE!','',1);}}
function interception(d){ball.state='dead';ballObj.position.set(d.x,1.2,d.z);G_.stats.int++;sfx('groan');big('INTERCEPTED!',G_.away.n+' takes over',2.2);hype=0.6;setTimeout(()=>afterPlay(true,'int'),1800);G_.phase='after';}
function checkTackles(dt){const c=ball.state==='held'?ball.carrier:null;if(!c||c.fall)return;
  if(c.role==='qb'&&c.z<=G_.los+0.5&&G_.t<0.4)return;
  for(const d of P){if(d.side!=='def'||d.fall||d.dive)continue;const dist=Math.hypot(d.x-c.x,d.z-c.z);
    if(dist<2.2&&dist>0.4&&!d.dive&&Math.random()<dt*5){startDive(d,c);}
    if(dist<(c.isUser?0.9:1.05)){tackle(d,c);return;}}}
function startDive(d,c){d.dive={t:0,dx:(c.x+c.vx*0.25-d.x),dz:(c.z+c.vz*0.25-d.z)};const l=Math.hypot(d.dive.dx,d.dive.dz)||1;d.dive.dx/=l;d.dive.dz/=l;d.yaw=yawTo(d.dive.dx,d.dive.dz);}
function tackle(d,c){const spot=c.z;c.fall={t:0,back:Math.sign((c.z-d.z)*(-Math.cos(c.yaw))+(c.x-d.x)*(-Math.sin(c.yaw)))<0,by:d};if(!d.dive){d.dive={t:0,dx:c.x-d.x,dz:c.z-d.z};const l=Math.hypot(d.dive.dx,d.dive.dz)||1;d.dive.dx/=l;d.dive.dz/=l;d.yaw=yawTo(d.dive.dx,d.dive.dz);}
  c.vx*=0.3;c.vz*=0.3;sfx('hit');hype=Math.min(1,hype+0.3);shake=0.5;
  const sack=c.role==='qb'&&spot<G_.los;G_.phase='after';
  if(c.isUser){big(sack?'SACKED!':'TACKLED!','',1.4);}else if(sack)big('SACKED!','',1.4);
  setTimeout(()=>whistle(spot,sack?'sack':'tackle','tackle'),1500);}
let whistled=false;
function whistle(spot,why,kind){if(G_.phase==='done')return;if(G_.phase!=='after'&&G_.phase!=='live')return;G_.phase='done';sfx('whistle');
  const gain=spot-G_.los;if(kind!=='inc'){G_.stats.yds+=G_.thrown&&G_.stats.comp&&ball.carrier&&ball.carrier.side==='off'?Math.max(0,0):0;}
  if(ball.carrier&&ball.carrier.side==='off'&&kind!=='inc'&&G_.thrown){if(G_.pos==='qb'||ball.carrier.isUser)G_.stats.yds+=Math.round(gain);}
  if(kind==='inc'){big('INCOMPLETE','',1.2);G_.down++;}
  else{G_.los=clamp(spot,1,99);G_.togo-=gain;if(G_.togo<=0){G_.down=1;G_.togo=Math.min(10,100-G_.los);if(gain>0)setTimeout(()=>big('FIRST DOWN!','',1.2),300);}else G_.down++;
    if(gain>0&&kind!=='inc'&&why!=='sack'&&!$('big').classList.contains('pop'))big('+'+Math.round(gain)+' YARDS','',1.1);}
  G_.clock-=rand(22,32);setTimeout(()=>{if(G_.down>4){big('TURNOVER ON DOWNS','',1.6);afterPlay(true,'downs');}else afterPlay(false);},1400);}
function touchdown(c){if(G_.phase!=='live')return;G_.phase='done';G_.score[0]+=7;hype=1;sfx('cheer');if(G_.thrown&&(G_.pos==='qb'||c.isUser)){G_.stats.td++;G_.stats.yds+=Math.round(100-G_.los);}
  c.celebrate=2;big('TOUCHDOWN!',c.isUser?'YOU SCORED! 🏈':G_.home.n+' +7',2.6);drawJumbo();setTimeout(()=>afterPlay(true,'td'),2600);}
function afterPlay(possessionOver,why){G_.phase='between';drawJumbo();
  if(G_.clock<=0){G_.q++;G_.clock=QLEN;if(G_.q>4){endGame();return;}big('END OF Q'+(G_.q-1),'',1.6);}
  if(possessionOver){// opponent drive (simulated)
    const fieldPos=why==='int'?G_.los:why==='downs'?G_.los:why==='punt'?Math.min(80,G_.los+40):why==='miss'?G_.los:75;
    const off=G_.away.ovr,def=G_.home.ovr;const r=Math.random();const tdC=clamp(0.28+(off-def)/80+(100-fieldPos)/400,0.12,0.6),fgC=0.22;
    let res,pts=0;if(r<tdC){res='Touchdown';pts=7;}else if(r<tdC+fgC){res='Field goal';pts=3;}else res=pick(['Punt','Turnover on downs','Interception by '+G_.home.n,'Punt']);
    G_.score[1]+=pts;G_.clock-=rand(70,140);if(G_.clock<=0){G_.q++;G_.clock=QLEN+G_.clock;if(G_.q>4){G_.clock=0;}}
    setTimeout(()=>{$('odT').textContent=G_.away.n+' has the ball…';$('odR').textContent=res+(pts?'  (+'+pts+')':'');$('odR').style.color=pts?'#ff6b6b':'#7dffa8';show('oppDrive');sfx(pts?'groan':'cheer');drawJumbo();hud();
      setTimeout(()=>{if(G_.q>4){endGame();return;}G_.los=25;G_.down=1;G_.togo=10;huddle();},AUTO?300:2600);},why==='td'||why==='int'?300:900);}
  else setTimeout(()=>huddle(),AUTO?100:300);}
function endGame(){G_.phase='end';unlockPointer();const win=G_.score[0]>G_.score[1],tie=G_.score[0]===G_.score[1];
  let xp=40+(win?120:tie?60:20);const s=G_.stats;if(G_.pos==='qb')xp+=s.comp*8+s.td*40+Math.round(s.yds*0.4)-s.int*15;else xp+=s.rec*15+s.td*50+Math.round(s.yds*0.6);xp=Math.max(20,xp);
  PS.games++;if(win)PS.wins++;PS.tds+=s.td;PS.xp+=xp;let lv=0;while(PS.xp>=xpNeed(PS.lvl)){PS.xp-=xpNeed(PS.lvl);PS.lvl++;PS.pts+=3;lv++;}saveNow();
  $('egT').textContent=win?'YOU WIN! 🏆':tie?'TIE GAME':'FINAL';$('egS').textContent=G_.home.n+' '+G_.score[0]+'  –  '+G_.score[1]+' '+G_.away.n;
  $('egStats').textContent=G_.pos==='qb'?`${s.comp}/${s.att} passing · ${s.yds} yds · ${s.td} TD · ${s.int} INT`:`${s.rec} catches · ${s.yds} yds · ${s.td} TD`;
  $('egXp').textContent='+'+xp+' XP'+(lv?' · LEVEL UP! +'+(3*lv)+' skill points to spend on your Player Card':'');show('endGame');sfx(win?'cheer':'groan');hype=win?1:0.2;}

// ---------------- the user ----------------
const inp={f:0,s:0,sprint:false,throwHeld:false,catchHeld:false};let camYaw=0,camPitch=0,shake=0,stamina=1;
function userMove(p,dt){const isCarrier=ball.carrier===p&&ball.state==='held';
  const fx=-Math.sin(camYaw),fz=-Math.cos(camYaw),rx=Math.cos(camYaw),rz=-Math.sin(camYaw);let ix=fx*inp.f+rx*inp.s,iz=fz*inp.f+rz*inp.s;const l=Math.hypot(ix,iz);if(l>1){ix/=l;iz/=l;}
  const sprint=inp.sprint&&stamina>0.05;stamina=clamp(stamina+(sprint&&l>0.1?-dt*0.28:dt*0.18),0,1);
  const sp=p.sp*(sprint?1.22:0.92)*(p.role==='qb'&&!isCarrier?0.85:1);p.vx+=(ix*sp-p.vx)*Math.min(1,dt*8);p.vz+=(iz*sp-p.vz)*Math.min(1,dt*8);
  if(AUTO){const a=autoUser(p,dt);if(a){p.vx=a.vx;p.vz=a.vz;}}
  p.x+=p.vx*dt;p.z+=p.vz*dt;p.x=clamp(p.x,-HW-3,HW+3);p.yaw=camYaw;
  // QB throwing
  if(p.role==='qb'&&isCarrier&&p.z<=G_.los+0.5&&G_.t>0.3){if(inp.throwHeld){charge=Math.min(1,charge+dt*1.1);}else if(charge>0){userThrow(p);charge=0;}}else charge=0;}
function throwVel(p){const pow=13+charge*(10+(PS.qb.pow-60)*0.28);const pitch=camPitch+0.12+charge*0.06;const dir=new T.Vector3(-Math.sin(camYaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(camYaw)*Math.cos(pitch));return dir.multiplyScalar(pow);}
function userThrow(p){const v=throwVel(p);const err=(1-(PS.qb.acc-40)/60)*0.09;const a=rand(-err,err),b=rand(-err,err)*0.6;const c=Math.cos(a),s=Math.sin(a);const vx=v.x*c-v.z*s,vz=v.x*s+v.z*c;
  ball.state='air';ball.carrier=null;p.hasBall=false;ball.x=p.x-Math.sin(camYaw)*0.4;ball.y=1.9;ball.z=p.z-Math.cos(camYaw)*0.4;ball.vx=vx;ball.vy=v.y+b*8;ball.vz=vz;
  const land=predictLand(ball.x,ball.y,ball.z,ball.vx,ball.vy,ball.vz);ball.lx=land.x;ball.lz=land.z;G_.thrown=true;G_.stats.att++;
  let best=null,bd=1e9;for(const w of P)if(w.role.startsWith('wr')){const d=Math.hypot(w.x-land.x,w.z-land.z);if(d<bd){bd=d;best=w;}}G_.passTarget=bd<9?best:null;sfx('throw');throwAnim=0.35;}
function predictLand(x,y,z,vx,vy,vz){const pts=[];for(let i=0;i<120;i++){const dt=0.05;vy+=GRAV*dt;x+=vx*dt;y+=vy*dt;z+=vz*dt;pts.push(x,Math.max(0.05,y),z);if(y<=0.6)break;}return {x,z,pts};}
let throwAnim=0;
// simple autopilot for testing (?auto)
function autoUser(p,dt){if(p.role==='qb'){if(ball.carrier===p&&G_.t>G_.qbPlan&&!G_.thrown){const wrs=P.filter(q=>q.role.startsWith('wr'));const w=wrs.sort((a,b)=>openness(b)-openness(a))[0];
      let tx=w.x,tz=w.z,tt;for(let k=0;k<4;k++){tt=Math.hypot(tx-p.x,tz-p.z)/20+0.3;tx=w.x+w.vx*tt;tz=w.z+w.vz*tt;}throwTo(p,tx,tz,tt,w);}return {vx:0,vz:G_.t<0.9?-4:0};}
  if(ball.carrier===p&&ball.state==='held'){camYaw=Math.PI;return {vx:0,vz:p.sp};}
  if(ball.state==='air'){const dx=ball.lx-p.x,dz=ball.lz-p.z,d=Math.hypot(dx,dz)||1;return {vx:dx/d*Math.min(p.sp,d*3),vz:dz/d*Math.min(p.sp,d*3)};}
  if(p.route&&p.ri<p.route.length){const w=p.route[p.ri];const dx=w.x-p.x,dz=w.z-p.z,d=Math.hypot(dx,dz);if(d<0.7)p.ri++;return {vx:dx/(d||1)*p.sp,vz:dz/(d||1)*p.sp};}return {vx:0,vz:0};}

// ---------------- animation ----------------
function poseRun(ph,sp,carry){const s=Math.sin(ph),c=Math.cos(ph),k=Math.min(1,sp/6);if(k<0.08)return Object.assign(AV.poseIdle(ph),{shLz:-0.35,shRz:0.35});
  const p={hipL:s*1.0*k,hipR:-s*1.0*k,knL:-(0.2+Math.max(0,c)*1.4*k),knR:-(0.2+Math.max(0,-c)*1.4*k),shLx:-s*1.0*k,shRx:s*1.0*k,shLz:-0.25,shRz:0.25,elL:1.1,elR:1.1,bx:-0.22*k,by:0.95+Math.abs(c)*0.08*k,bry:s*0.1*k,bz:0,hx:0.15,sx:0,sy:0.7};
  if(carry){p.shRx=0.5;p.elR=1.7;p.shRz=0.1;}return p;}
const POSE_STANCE={hipL:-0.8,hipR:-0.6,knL:-1.4,knR:-1.2,shLx:0.6,shRx:1.4,shLz:-0.2,shRz:0.1,elL:0.3,elR:0.1,bx:-0.75,by:0.62,bry:0,bz:0,hx:0.6,sx:0,sy:0.45};
const POSE_CATCH={hipL:0.1,hipR:-0.1,knL:-0.2,knR:-0.2,shLx:2.7,shRx:2.7,shLz:-0.15,shRz:0.15,elL:0.25,elR:0.25,bx:0,by:0.95,bry:0,bz:0,hx:-0.3,sx:0,sy:0.7};
const POSE_THROW={hipL:0.2,hipR:-0.3,knL:-0.3,knR:-0.2,shLx:0.6,shRx:2.6,shLz:-0.4,shRz:0.4,elL:0.6,elR:1.2,bx:0,by:0.95,bry:0.4,bz:0,hx:0,sx:0,sy:0.7};
const POSE_DIVE={hipL:0.2,hipR:0.4,knL:-0.3,knR:-0.5,shLx:2.9,shRx:2.9,shLz:-0.3,shRz:0.3,elL:0.2,elR:0.2,bx:0,by:0.95,bry:0,bz:0,hx:-0.8,sx:0,sy:0.7};
const POSE_FALL={hipL:0.6,hipR:0.2,knL:-0.6,knR:-0.3,shLx:2.2,shRx:1.4,shLz:-1.0,shRz:1.2,elL:0.4,elR:0.6,bx:0.1,by:0.95,bry:0.2,bz:0,hx:-0.3,sx:0,sy:0.7};
const POSE_CELEB={hipL:0.1,hipR:-0.1,knL:-0.2,knR:-0.2,shLx:3.0,shRx:3.0,shLz:-0.5,shRz:0.5,elL:0.1,elR:0.1,bx:0,by:0.95,bry:0,bz:0,hx:-0.4,sx:0,sy:0.7};
function animate(dt){for(const p of P){if(p.isUser||!p.f.ch)continue;const ch=p.f.ch,g=p.f.g;const hs=Math.hypot(p.vx,p.vz);
    if(!p.fall&&!p.dive&&hs>0.4)p.yaw=angLerp(p.yaw,yawTo(p.vx,p.vz),Math.min(1,dt*10));
    if(G_.phase==='pre'||G_.phase==='huddle'){p.yaw=p.side==='off'?Math.PI:0;}
    let pose;const carry=ball.carrier===p&&ball.state==='held';
    if(p.dive){p.dive.t+=dt;const k=Math.min(1,p.dive.t/0.35);if(p.dive.t<0.35){p.x+=p.dive.dx*dt*7;p.z+=p.dive.dz*dt*7;}ch.root.rotation.x=-k*1.35;ch.root.position.y=0.15*Math.sin(k*Math.PI)-k*0.05;pose=POSE_DIVE;}
    else if(p.fall){p.fall.t+=dt;const k=Math.min(1,p.fall.t/0.45);const e=1-Math.pow(1-k,3);ch.root.rotation.x=(p.fall.back?1:-1)*e*1.45;if(p.fall.t<0.45){p.x+=p.vx*dt;p.z+=p.vz*dt;}pose=POSE_FALL;if(k===1&&p.fall.t<0.6){shake=Math.max(shake,0.15);}}
    else if(p.celebrate>0){p.celebrate-=dt;pose=POSE_CELEB;ch.root.position.y=Math.abs(Math.sin(performance.now()/150))*0.3;}
    else if(G_.phase==='pre'&&['c','lg','rg','dl1','dl2','dl3'].includes(p.role))pose=POSE_STANCE;
    else if(ball.state==='air'&&(G_.passTarget===p||p.side==='def')&&Math.hypot(ball.x-p.x,ball.z-p.z)<4)pose=POSE_CATCH;
    else if(p.role==='qb'&&G_.thrown&&G_.t-ball.throwAt<0.4&&!carry)pose=POSE_THROW;
    else{p.ph+=dt*(3+hs*1.6);pose=poseRun(p.ph,hs,carry);}
    AV.applyPose(ch,pose,1-Math.exp(-dt*14));ch.root.scale.setScalar(0.74);g.position.set(p.x,0,p.z);g.rotation.y=p.yaw;}}

// ---------------- camera ----------------
let chase=false;
function updateCamera(dt){
  if(G_.phase==='menu'){const t=performance.now()/1000;camera.position.set(Math.sin(t*0.1)*40,22,50+Math.cos(t*0.1)*70);camera.lookAt(0,0,50);return;}
  const u=user;let carrier=ball.state==='held'?ball.carrier:null;
  const spectate=false;
  if(spectate){const c=carrier;const want=new T.Vector3(c.x+Math.sin(c.yaw)*7,4.2,c.z+Math.cos(c.yaw)*7);if(!chase){camera.position.copy(want);chase=true;}camera.position.lerp(want,1-Math.exp(-dt*4));camera.lookAt(c.x,1.2,c.z);
    $('cross').style.display='none';return;}
  chase=false;$('cross').style.display=G_.phase==='live'?'block':'none';
  let eyeY=1.72,roll=0,pitchAdd=0;
  if(u.fall){u.fall.t+=dt;const k=Math.min(1,u.fall.t/0.55),e=1-Math.pow(1-k,3);eyeY=1.72-e*1.45;roll=e*0.75*(u.fall.back?1:-1);pitchAdd=(u.fall.back?0.45:-0.35)*e;if(u.fall.t<0.5){u.x+=u.vx*dt;u.z+=u.vz*dt;}}
  camera.position.set(u.x,eyeY,u.z);camera.rotation.set(camPitch+pitchAdd,camYaw,roll);
  if(shake>0){camera.position.x+=rand(-1,1)*shake*0.2;camera.position.y+=rand(-1,1)*shake*0.2;shake=Math.max(0,shake-dt*1.6);}}
// held ball + throw arc preview (first person)
const fpBall=ballMesh();fpBall.scale.setScalar(1.3);fpBall.position.set(0.28,-0.32,-0.55);fpBall.rotation.set(0.2,0.3,0.2);camera.add(fpBall);scene.add(camera);
const arcGeo=new T.BufferGeometry();const arc=new T.Points(arcGeo,new T.PointsMaterial({color:0xffffff,size:0.35,transparent:true,opacity:0.8,depthWrite:false}));scene.add(arc);
const landRing=new T.Mesh(new T.RingGeometry(0.7,1.0,28),new T.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:0.85,side:T.DoubleSide,depthWrite:false}));landRing.rotation.x=-Math.PI/2;scene.add(landRing);
function updateFP(){const holding=G_.phase!=='menu'&&ball.carrier===user&&ball.state==='held'&&!user.fall;fpBall.visible=holding;
  if(holding&&throwAnim<=0){fpBall.position.set(0.28,-0.32+(charge?0.12:0),-0.55+(charge?0.2:0));}
  const aiming=holding&&user.role==='qb'&&user.z<=G_.los+0.5&&(charge>0||inp.throwHeld);
  if(aiming){const v=throwVel(user);const l=predictLand(user.x,1.9,user.z,v.x,v.y,v.z);arcGeo.setAttribute('position',new T.Float32BufferAttribute(l.pts.filter((_,i)=>Math.floor(i/3)%2===0),3));arc.visible=true;landRing.position.set(l.x,0.05,l.z);landRing.visible=true;}
  else{arc.visible=false;landRing.visible=G_.pos==='wr'&&ball.state==='air'&&G_.passTarget===user;if(landRing.visible)landRing.position.set(ball.lx,0.05,ball.lz);}
  $('power').style.display=aiming?'block':'none';$('powerFill').style.width=Math.round(charge*100)+'%';
  $('stam').style.width=Math.round(stamina*100)+'%';}

// ---------------- HUD & screens ----------------
function show(id){for(const s of ['teamSel','huddle','fourth','oppDrive','endGame','card'])$(s).classList.toggle('show',s===id);}
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('show'),2400);}
function big(t,s,d){$('bigT').textContent=t;$('bigS').textContent=s||'';const b=$('big');b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop');clearTimeout(big.h);big.h=setTimeout(()=>b.classList.remove('pop'),(d||1.5)*1000);}
function hud(){if(!G_.home)return;$('sbH').textContent=G_.home.ab;$('sbA').textContent=G_.away.ab;$('sbHS').textContent=G_.score[0];$('sbAS').textContent=G_.score[1];
  $('sbH').style.background=hx(G_.home.c1);$('sbA').style.background=hx(G_.away.c1);$('sbH').style.color=hx(G_.home.c2);$('sbA').style.color=hx(G_.away.c2);
  $('sbQ').textContent='Q'+Math.min(4,G_.q)+' '+clockStr();$('sbD').textContent=downStr();}
let selTeam=null,selPos='qb';
function renderTeamSel(){const g=$('teamGrid');g.innerHTML='';TEAMS.forEach((t,i)=>{const b=document.createElement('button');b.className='team'+(selTeam===i?' on':'');b.style.background=hx(t.c1);b.style.color=hx(t.c2);
    b.innerHTML='<b></b><span></span>';b.querySelector('b').textContent=t.ab;b.querySelector('span').textContent=t.n;b.onclick=()=>{selTeam=i;sfx('click');renderTeamSel();};g.append(b);});
  for(const b of document.querySelectorAll('[data-pos]'))b.classList.toggle('on',b.dataset.pos===selPos);
  $('ovrQB').textContent=ovrOf('qb');$('ovrWR').textContent=ovrOf('wr');$('selInfo').textContent=selTeam==null?'Pick your team':TEAMS[selTeam].n+' · '+(selPos==='qb'?'Quarterback':'Wide Receiver')+' · Team rating '+TEAMS[selTeam].ovr;
  $('kickoff').disabled=selTeam==null;$('pcLvl').textContent='Level '+PS.lvl+(PS.pts?' · '+PS.pts+' points to spend!':'');}
for(const b of document.querySelectorAll('[data-pos]'))b.onclick=()=>{selPos=b.dataset.pos;sfx('click');renderTeamSel();};
$('kickoff').onclick=()=>{if(selTeam==null)return;initAudio();PS.team=selTeam;PS.pos=selPos;saveNow();let opp;do{opp=(Math.random()*TEAMS.length)|0;}while(opp===selTeam);startGame(selTeam,opp,selPos);};
$('cardBtn').onclick=()=>{renderCard();show('card');};$('cardBack').onclick=()=>{show('teamSel');renderTeamSel();};
function renderCard(){const g=$('cardStats');g.innerHTML='';$('cardInfo').textContent='Level '+PS.lvl+' · '+PS.xp+' / '+xpNeed(PS.lvl)+' XP · '+PS.pts+' skill points';
  const row=(lab,o,k,desc)=>{const d=document.createElement('div');d.className='stat';d.innerHTML='<div class="sl"><b></b><span></span></div><div class="sb"><i></i></div><button>+</button>';
    d.querySelector('b').textContent=lab+' '+o[k];d.querySelector('span').textContent=desc;d.querySelector('i').style.width=o[k]+'%';const btn=d.querySelector('button');btn.disabled=!PS.pts||o[k]>=99;
    btn.onclick=()=>{if(!PS.pts||o[k]>=99)return;PS.pts--;o[k]=Math.min(99,o[k]+2);saveNow();sfx('level');renderCard();};g.append(d);};
  const h=document.createElement('h3');h.textContent='🏈 QB · Overall '+ovrOf('qb');g.append(h);row('Throw Power',PS.qb,'pow','Throw farther and faster');row('Accuracy',PS.qb,'acc','Passes go where you aim; fewer picks');
  const h2=document.createElement('h3');h2.textContent='🙌 WR · Overall '+ovrOf('wr');g.append(h2);row('Speed',PS.wr,'spd','Run faster and get open');row('Catching',PS.wr,'ctc','Bigger catch range; fewer drops');
  $('cardRec').textContent=PS.games+' games · '+PS.wins+' wins · '+PS.tds+' touchdowns';}
$('egAgain').onclick=()=>{show('teamSel');renderTeamSel();G_.phase='menu';for(const p of P)scene.remove(p.f.g);P=[];};
$('hikeBtn').onclick=e=>{e.stopPropagation();hike();};

// ---------------- input ----------------
const isTouch=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;let locked=false;const canvas=$('c');
function goFullscreen(){try{const d=document.documentElement;const r=(d.requestFullscreen||d.webkitRequestFullscreen||(()=>{})).call(d);if(r&&r.catch)r.catch(()=>{});}catch(e){}}
function lockPointer(){if(isTouch||AUTO)return;try{const r=canvas.requestPointerLock&&canvas.requestPointerLock();if(r&&r.catch)r.catch(()=>{});}catch(e){}}
function unlockPointer(){try{if(document.pointerLockElement)document.exitPointerLock();}catch(e){}}
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===canvas;$('lockHint').classList.toggle('show',!locked&&!isTouch&&(G_.phase==='pre'||G_.phase==='live'));});
canvas.addEventListener('mousedown',e=>{if(isTouch)return;initAudio();if(!locked&&(G_.phase==='pre'||G_.phase==='live')){lockPointer();return;}if(e.button===0){inp.throwHeld=true;inp.catchHeld=true;}});
addEventListener('mouseup',e=>{if(e.button===0){inp.throwHeld=false;inp.catchHeld=false;}});
addEventListener('mousemove',e=>{if(!locked)return;camYaw-=e.movementX*0.0024;camPitch=clamp(camPitch-e.movementY*0.0024,-1.2,1.0);});
const keys={};const km=()=>{inp.f=(keys.w?1:0)-(keys.s?1:0);inp.s=(keys.d?1:0)-(keys.a?1:0);};
addEventListener('keydown',e=>{const k=e.key.toLowerCase();const map={w:'w',arrowup:'w',s:'s',arrowdown:'s',a:'a',arrowleft:'a',d:'d',arrowright:'d'};if(map[k]){keys[map[k]]=true;km();e.preventDefault();}
  if(k==='shift')inp.sprint=true;if(k===' '){e.preventDefault();if(G_.phase==='pre')hike();}});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();const map={w:'w',arrowup:'w',s:'s',arrowdown:'s',a:'a',arrowleft:'a',d:'d',arrowright:'d'};if(map[k]){keys[map[k]]=false;km();}if(k==='shift')inp.sprint=false;});
// touch
let joy=null,look=null;const jb=$('joyBase'),jk=$('joyKnob');
$('joyZone').addEventListener('pointerdown',e=>{initAudio();joy={id:e.pointerId,x:e.clientX,y:e.clientY};jb.style.left=e.clientX+'px';jb.style.top=e.clientY+'px';jb.classList.add('on');e.preventDefault();});
$('lookZone').addEventListener('pointerdown',e=>{initAudio();look={id:e.pointerId,x:e.clientX,y:e.clientY};e.preventDefault();});
addEventListener('pointermove',e=>{if(joy&&e.pointerId===joy.id){let dx=e.clientX-joy.x,dy=e.clientY-joy.y;const l=Math.hypot(dx,dy),mx=55;if(l>mx){dx=dx/l*mx;dy=dy/l*mx;}jk.style.transform=`translate(${dx}px,${dy}px)`;inp.s=dx/mx;inp.f=-dy/mx;inp.sprint=l>mx*0.95;}
  if(look&&e.pointerId===look.id){camYaw-=(e.clientX-look.x)*0.006;camPitch=clamp(camPitch-(e.clientY-look.y)*0.006,-1.2,1.0);look.x=e.clientX;look.y=e.clientY;}});
const tEnd=e=>{if(joy&&e.pointerId===joy.id){joy=null;inp.f=inp.s=0;inp.sprint=false;jk.style.transform='';jb.classList.remove('on');}if(look&&e.pointerId===look.id)look=null;};addEventListener('pointerup',tEnd);addEventListener('pointercancel',tEnd);
const tb=$('tThrow');tb.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();inp.throwHeld=true;inp.catchHeld=true;});tb.addEventListener('pointerup',e=>{e.preventDefault();inp.throwHeld=false;inp.catchHeld=false;});tb.addEventListener('pointerleave',()=>{inp.throwHeld=false;inp.catchHeld=false;});
$('touchUI').classList.toggle('show',isTouch);
$('nBtn').onclick=()=>{unlockPointer();$('leave').classList.add('show');};$('leaveNo').onclick=()=>$('leave').classList.remove('show');$('leaveYes').onclick=()=>{try{if(document.fullscreenElement)document.exitFullscreen();}catch(e){}location.href=HUB;};

// ---------------- audio ----------------
let ac=null,master=null;
function initAudio(){if(ac){if(ac.state==='suspended')ac.resume();return;}try{ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=0.5;master.connect(ac.destination);crowdNoise();}catch(e){ac=null;}}
function tone(f,d,type,v,f2,when){if(!ac)return;const t=when||ac.currentTime;const o=ac.createOscillator(),g=ac.createGain();o.type=type||'square';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(0.0008,t+d);o.connect(g);g.connect(master);o.start(t);o.stop(t+d+0.05);}
function noise(d,v,fq,type){if(!ac)return;const b=ac.createBuffer(1,ac.sampleRate*d|0,ac.sampleRate);const a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;const s=ac.createBufferSource();s.buffer=b;const f=ac.createBiquadFilter();f.type=type||'bandpass';f.frequency.value=fq;const g=ac.createGain();g.gain.setValueAtTime(v,ac.currentTime);g.gain.exponentialRampToValueAtTime(0.001,ac.currentTime+d);s.connect(f);f.connect(g);g.connect(master);s.start();}
let crowdGain=null;function crowdNoise(){const b=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);const a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;const s=ac.createBufferSource();s.buffer=b;s.loop=true;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=900;f.Q.value=0.6;crowdGain=ac.createGain();crowdGain.gain.value=0.04;s.connect(f);f.connect(crowdGain);crowdGain.connect(master);s.start();}
function sfx(n){if(!ac)return;const t=ac.currentTime;try{({click(){tone(700,0.04,'square',0.05);},hike(){tone(180,0.12,'square',0.1);tone(140,0.12,'square',0.1,null,t+0.15);},throw(){noise(0.25,0.12,1200);},catch(){tone(300,0.06,'square',0.12,180);},tip(){tone(500,0.05,'square',0.08);},thud(){tone(110,0.12,'sine',0.2,60);},
  hit(){noise(0.25,0.4,400,'lowpass');tone(90,0.2,'sine',0.3,50);},whistle(){tone(2800,0.35,'sine',0.08,2600);},cheer(){noise(2.0,0.35,1100);},groan(){noise(1.2,0.15,400,'lowpass');},level(){[523,659,784].forEach((f,i)=>tone(f,0.14,'square',0.07,null,t+i*0.08));}})[n]();}catch(e){}}

// ---------------- loop ----------------
let nbT=0,crowdT=0;
function step(dt){if(G_.phase==='live'||G_.phase==='after'||G_.phase==='done'){if(G_.phase==='live')stepLive(dt);else{for(const p of P){if(!p.fall&&!p.dive&&!p.isUser){p.vx*=0.9;p.vz*=0.9;p.x+=p.vx*dt;p.z+=p.vz*dt;}}stepBall(dt);}}
  if(G_.phase==='pre'){user.x=user.x;}
  if(throwAnim>0){throwAnim-=dt;}
  animate(dt);updateCamera(dt);if(G_.phase!=='menu'){updateFP();hud();}
  hype=Math.max(0,hype-dt*0.15);crowdT+=dt;updateCrowd(crowdT,false);if(crowdGain)crowdGain.gain.value=0.03+hype*0.12;
  if(G_.phase!=='menu'&&G_.phase!=='end'){nbT+=dt;if(nbT>=60){nbT-=60;addNB(1);toast('+1 N Buck for playing!');}}}
function ready(){$('loading').style.display='none';buildStadium(TEAMS[42],TEAMS[34]);G_.home=TEAMS[42];G_.away=TEAMS[34];drawJumbo();G_.home=null;
  selTeam=PS.team;selPos=PS.pos||'qb';renderTeamSel();show('teamSel');if(AUTO){selTeam=selTeam==null?42:selTeam;setTimeout(()=>$('kickoff').click(),300);}}
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?90:75;camera.updateProjectionMatrix();}addEventListener('resize',resize);resize();
let last=performance.now();function frame(now){requestAnimationFrame(frame);let dt=(now-last)/1000;last=now;if(dt>0.05)dt=0.05;if(dt<0)dt=0;step(dt);renderer.render(scene,camera);}
window.__ngr={camera,step,G:G_,get P(){return P;},get ball(){return ball;},hike,pickPlay,PLAYS,render:()=>renderer.render(scene,camera),inp,setLook:(y,p)=>{camYaw=y;camPitch=p;},get user(){return user;},PS:()=>PS};
initAccount().catch(()=>toast('Couldn\'t connect. Check your internet and refresh.'));
requestAnimationFrame(frame);
})();
