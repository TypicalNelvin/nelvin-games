// Nelvin Games — avatar builder (same cartoon style as Nelvin Surfers).
// Shared by the hub; games can load it too.
(function(){
'use strict';
const T=window.THREE;

// ---------------- catalog ----------------
// price 0 = free. Shirts & pants cost 3 N Bucks, hats cost 10.
const ITEMS={
  shirt:[
    {id:'tee_white',name:'White Tee',price:0,color:0xf2f2f4},
    {id:'tee_black',name:'Black Tee',price:0,color:0x26282e},
    {id:'tee_red',name:'Red Tee',price:3,color:0xd93636},
    {id:'tee_yellow',name:'Yellow Tee',price:3,color:0xf5c518},
    {id:'tee_sky',name:'Sky Tee',price:3,color:0x5bb8ff},
    {id:'boss_tee',name:'BOSS Tee',price:3,color:0x26282e,text:'BOSS',textColor:'#ffd23f'},
    {id:'jersey_navy',name:'Baseball Jersey',price:3,color:0x1f2f63,text:'10',textColor:'#ffffff'},
    {id:'polo_white',name:'White Polo',price:3,color:0xf2f2f4,collar:true},
    {id:'hoodie_black',name:'Black Hoodie',price:3,color:0x18181d,hood:true,long:true,text:'GG',textColor:'#39ff8a'},
    {id:'hoodie_green',name:'Green Hoodie',price:3,color:0x2e9e5b,hood:true,long:true},
    {id:'hoodie_purple',name:'Purple Hoodie',price:3,color:0x7b4bd6,hood:true,long:true},
    {id:'hoodie_pink',name:'Pink Hoodie',price:3,color:0xff6fa8,hood:true,long:true},
  ],
  pants:[
    {id:'jeans',name:'Blue Jeans',price:0,color:0x34435f},
    {id:'joggers_black',name:'Black Joggers',price:0,color:0x232327},
    {id:'joggers_gray',name:'Gray Joggers',price:3,color:0x5a5e68},
    {id:'khakis',name:'Khakis',price:3,color:0xc8b48a},
    {id:'baseball',name:'Baseball Pants',price:3,color:0xeeeef3,shin:0xd62f2f},
    {id:'track_red',name:'Red Track Pants',price:3,color:0xc62f2f},
    {id:'camo',name:'Army Green',price:3,color:0x5b6b3a},
    {id:'navy_pants',name:'Navy Pants',price:3,color:0x1d2a52},
  ],
  hat:[
    {id:'none',name:'No Hat',price:0,emoji:'🚫'},
    {id:'cap_red',name:'Red Cap',price:10,emoji:'🧢',color:0xd93636},
    {id:'cap_back',name:'Backwards Cap',price:10,emoji:'🧢',color:0x18181d,back:true},
    {id:'beanie',name:'Beanie',price:10,emoji:'🧶',color:0xff8a1f},
    {id:'headphones',name:'Headphones',price:10,emoji:'🎧',color:0x39ff8a},
    {id:'crown',name:'Crown',price:10,emoji:'👑',color:0xf5c518},
    {id:'cop',name:'Police Hat',price:10,emoji:'👮',color:0x1d2a52},
  ],
};
const OPTIONS={
  skin:[0xf1c9a5,0xd9a47a,0xb8784a,0xa8714f,0x8d5a3b,0x5e3a26],
  body:[['male','Male'],['female','Female']],
  hairStyle:[['buzz','Buzz cut'],['volume','Swept up'],['puff','Puff'],['long','Long'],['ponytail','Ponytail'],['bun','Bun'],['braids','Braids'],['bald','Bald']],
  hairColor:[0x16110e,0x4a2c1a,0x9a6a3a,0xe3c16f,0xb84a2a],
  face:[['smile','Smile'],['grin','Big grin'],['smirk','Smirk'],['tongue','Silly']],
  glasses:[['none','No glasses'],['black','Black frames'],['gold','Gold frames']],
  build:[['slim','Slim'],['regular','Regular'],['big','Big']],
  shoes:[0xe23b3b,0xf4f4f4,0x1d1d22,0x2f6bff,0x39d98a,0xffd23f],
};
const DEFAULT_AV={body:'male',skin:0xa8714f,hairStyle:'buzz',hairColor:0x16110e,face:'smile',glasses:'none',build:'regular',shoes:0xe23b3b,shirt:'tee_white',pants:'jeans',hat:'none'};
const itemById=(cat,id)=>ITEMS[cat].find(i=>i.id===id);
function cleanAv(av){const a=Object.assign({},DEFAULT_AV,av||{});
  for(const c of ['shirt','pants','hat'])if(typeof a[c]!=='object'&&!itemById(c,a[c]))a[c]=DEFAULT_AV[c];else if(a[c]===null||(typeof a[c]==='object'&&a[c].color==null&&!a[c].img))a[c]=DEFAULT_AV[c];
  if(a.body!=='female')a.body='male';return a;}
// ---- player-made designs: the picture is painted over the item's base color ----
const DT={};
function designTex(img,color,half){const key=img.length+':'+img.slice(-48)+':'+color;let e=DT[key];
  if(!e){const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');x.fillStyle='#'+(color>>>0).toString(16).padStart(6,'0');x.fillRect(0,0,512,256);
    e=DT[key]={c,texs:{}};const im=new Image();im.onload=()=>{x.drawImage(im,0,0,512,256);for(const k in e.texs)e.texs[k].needsUpdate=true;if(window.NG_AVATAR&&NG_AVATAR.onTex)NG_AVATAR.onTex();};im.src=img;}
  const hk=half==null?'f':half;if(!e.texs[hk]){const t=new T.CanvasTexture(e.c);t.anisotropy=4;if(half!=null){t.repeat.set(0.5,1);t.offset.set(half*0.5,0);}e.texs[hk]=t;}return e.texs[hk];}
const DM={};function designMat(img,color,half){const k=img.length+':'+img.slice(-48)+':'+color+':'+half;return DM[k]||(DM[k]=new T.MeshToonMaterial({map:designTex(img,color,half),gradientMap:GRAD}));}
const HAT_SHAPES=[['cap','Cap','🧢'],['beanie','Beanie','🧶'],['tophat','Top Hat','🎩'],['bucket','Bucket Hat','👒'],['headband','Headband','🎽']];

// ---------------- 3D helpers (same as the game) ----------------
const GRAD=new T.DataTexture(new Uint8Array([125,125,125,255,200,200,200,255,255,255,255,255]),3,1);
GRAD.minFilter=GRAD.magFilter=T.NearestFilter;GRAD.generateMipmaps=false;GRAD.needsUpdate=true;
const GC={};const G=(k,f)=>GC[k]||(GC[k]=f());
const box=(w,h,d)=>G('b'+w+'_'+h+'_'+d,()=>new T.BoxGeometry(w,h,d));
const cyl=(a,b,h,s=16)=>G('c'+[a,b,h,s],()=>new T.CylinderGeometry(a,b,h,s));
const sph=(r,ws=16,hs=12)=>G('s'+[r,ws,hs],()=>new T.SphereGeometry(r,ws,hs));
const cap=(r,l)=>G('p'+[r,l],()=>new T.CapsuleGeometry(r,l,6,14));
const MC={};const M=c=>MC[c]||(MC[c]=new T.MeshToonMaterial({color:c,gradientMap:GRAD}));
const MBC={};const MB=c=>MBC[c]||(MBC[c]=new T.MeshBasicMaterial({color:c}));
const OUT=new T.MeshBasicMaterial({color:0x15141c,side:T.BackSide});
function mesh(g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);return o;}
let LITE=false;
function outline(m,t=0.028){if(LITE)return m;const g=m.geometry;if(!g.boundingBox)g.computeBoundingBox();const s=new T.Vector3();g.boundingBox.getSize(s);
  const o=new T.Mesh(g,OUT);o.scale.set(s.x>0.01?(s.x+2*t)/s.x:1,s.y>0.01?(s.y+2*t)/s.y:1,s.z>0.01?(s.z+2*t)/s.z:1);m.add(o);return m;}
const add=(p,m)=>{p.add(m);return m;};
const shade=(h,f)=>new T.Color(h).multiplyScalar(f).getHex();
const TT={};
function textTex(txt,color){const k=txt+color;if(TT[k])return TT[k];const c=document.createElement('canvas');c.width=256;c.height=160;const x=c.getContext('2d');
  x.font='bold 100px "Arial Black",Arial';x.textAlign='center';x.textBaseline='middle';x.lineWidth=16;x.strokeStyle='#15141c';x.strokeText(txt,128,84);x.fillStyle=color;x.fillText(txt,128,84);
  return TT[k]=new T.CanvasTexture(c);}

function hatMesh(head,hat,big){
  if(hat&&typeof hat==='object'){customHat(head,hat,big);return;}
  const it=itemById('hat',hat);if(!it||hat==='none')return;
  const g=add(head,new T.Group());if(big)g.scale.setScalar(1.12);
  if(hat.startsWith('cap')){
    add(g,outline(mesh(G('dome',()=>new T.SphereGeometry(0.43,22,12,0,Math.PI*2,0,Math.PI/2)),M(it.color),0,0.05,0),0.02));
    const br=add(g,mesh(box(0.46,0.04,0.32),M(it.color),0,0.07,it.back?0.48:-0.48));br.rotation.x=it.back?0.12:-0.12;
    add(g,mesh(sph(0.05,8,6),M(shade(it.color,0.8)),0,0.48,0));
  }else if(hat==='beanie'){
    add(g,outline(mesh(G('dome2',()=>new T.SphereGeometry(0.44,22,12,0,Math.PI*2,0,Math.PI/2)),M(it.color),0,0.06,0),0.02)).scale.y=1.12;
    add(g,mesh(cyl(0.45,0.45,0.15,24),M(shade(it.color,0.85)),0,0.1,0));
    add(g,outline(mesh(sph(0.1,10,8),M(0xffffff),0,0.6,0),0.015));
  }else if(hat==='headphones'){
    const b=add(g,mesh(G('band',()=>new T.TorusGeometry(0.45,0.045,8,24,Math.PI)),M(0x202024),0,0.02,0));
    for(const s of [-1,1])add(g,outline(mesh(cyl(0.14,0.14,0.1,16),M(it.color),s*0.43,0.0,0),0.02)).rotation.z=Math.PI/2;
  }else if(hat==='crown'){
    add(g,outline(mesh(cyl(0.3,0.28,0.2,18),M(it.color),0,0.46,0),0.02));
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2;const p=add(g,mesh(G('cone',()=>new T.ConeGeometry(0.07,0.16,6)),M(it.color),Math.cos(a)*0.27,0.63,Math.sin(a)*0.27));}
    add(g,mesh(sph(0.05,8,6),MB(0xe23b3b),0,0.47,-0.29));
  }else if(hat==='cop'){
    add(g,outline(mesh(cyl(0.36,0.34,0.24,18),M(it.color),0,0.32,0),0.02));
    add(g,mesh(cyl(0.38,0.38,0.05,18),M(0x111114),0,0.2,0));
    const br=add(g,mesh(box(0.42,0.04,0.24),M(0x111114),0,0.18,-0.36));br.rotation.x=-0.15;
    add(g,mesh(box(0.12,0.12,0.02),MB(0xffd23f),0,0.32,-0.36));
  }
}

function customHat(head,h,big){const g=add(head,new T.Group());if(big)g.scale.setScalar(1.12);const col=h.color==null?0xffffff:h.color;
  const dm=h.img?designMat(h.img,col):M(col),base=M(col),dark=M(shade(col,0.82));const s=h.shape||'cap';
  if(s==='cap'||s==='beanie'){const d=add(g,outline(mesh(G('domeU',()=>new T.SphereGeometry(0.44,28,12,0,Math.PI*2,0,Math.PI/2)),dm,0,s==='cap'?0.05:0.06,0),0.02));d.rotation.y=Math.PI/2;
    if(s==='cap'){const br=add(g,mesh(box(0.46,0.04,0.32),base,0,0.07,-0.48));br.rotation.x=-0.12;add(g,mesh(sph(0.05,8,6),dark,0,0.49,0));}
    else{d.scale.y=1.12;add(g,mesh(cyl(0.45,0.45,0.15,24),dark,0,0.1,0));add(g,outline(mesh(sph(0.1,10,8),base,0,0.6,0),0.015));}}
  else if(s==='tophat'){add(g,outline(mesh(G('thS',()=>new T.CylinderGeometry(0.31,0.31,0.5,28,1,true)),dm,0,0.62,0),0.02));add(g,mesh(cyl(0.31,0.31,0.02,28),base,0,0.87,0));
    add(g,outline(mesh(cyl(0.52,0.52,0.04,28),base,0,0.37,0),0.02));}
  else if(s==='bucket'){add(g,outline(mesh(G('bkS',()=>new T.CylinderGeometry(0.33,0.42,0.3,28,1,true)),dm,0,0.42,0),0.02));add(g,mesh(cyl(0.33,0.33,0.02,28),base,0,0.57,0));
    add(g,outline(mesh(G('bkB',()=>new T.CylinderGeometry(0.43,0.62,0.12,28,1,true)),base,0,0.24,0),0.02));}
  else{add(g,mesh(G('hbS',()=>new T.CylinderGeometry(0.43,0.43,0.15,28,1,true)),dm,0,0.17,0));}
  for(const m of g.children)if(m.material===dm)m.material.side=T.DoubleSide;}

// ---------------- character ----------------
const POSE_KEYS=['hipL','hipR','knL','knR','shLx','shRx','shLz','shRz','elL','elR','bx','by','bry','bz','hx','sx','sy'];
function build(avIn,opts){
  LITE=!!(opts&&opts.lite);try{return buildInner(avIn);}finally{LITE=false;}}
function buildInner(avIn){
  const av=cleanAv(avIn);const sh=typeof av.shirt==='object'?av.shirt:itemById('shirt',av.shirt),pa=typeof av.pants==='object'?av.pants:itemById('pants',av.pants);
  const w={slim:0.95,regular:1.08,big:1.32}[av.build]||1.08,aw=w>1.2?1.22:w>1?1.06:0.95,lw=w>1.2?1.18:w>1?1.05:0.95;
  const fem=av.body==='female';const skin=M(av.skin),shirtC=sh.color,pantsC=pa.color;
  const root=new T.Group();const spin=add(root,new T.Group());spin.position.y=0.7;
  const body=add(spin,new T.Group());body.position.y=0.25;
  const tr=0.3*w,tl=0.34;
  const torso=add(body,outline(mesh(cap(tr,tl),M(shirtC),0,0.38,0)));torso.scale.z=0.8;if(fem)torso.scale.x=0.9;
  if(sh.img)for(const [half,ts] of [[0,Math.PI/2],[1,-Math.PI/2]]){const wr=mesh(G('shW'+half,()=>new T.CylinderGeometry(1,1,1,24,1,true,ts,Math.PI)),designMat(sh.img,shirtC,half),0,0.4,0);wr.scale.set(tr*1.03*(fem?0.9:1),tl+0.16,tr*1.03*0.8);body.add(wr);}
  const top=0.38+tl/2+tr;
  add(body,outline(mesh(sph(0.27*w,16,10),M(pantsC),0,0.04,0))).scale.set(fem?1.12:1,0.62,0.85);
  add(body,mesh(cyl(tr*1.01,tr*1.01,0.07,20),M(0x1a1a1a),0,0.12,0)).scale.z=0.8;
  if(sh.text&&!sh.img){const d=new T.Mesh(G('pl',()=>new T.PlaneGeometry(1,1)),new T.MeshBasicMaterial({map:textTex(sh.text,sh.textColor),transparent:true}));d.scale.set(0.46*w,0.29,1);d.position.set(0,0.42,tr*0.8+0.015);body.add(d);}
  if(sh.hood)add(body,outline(mesh(sph(0.26,14,10),M(shade(shirtC,1.3)),0,top-0.08,tr*0.72))).scale.set(1.3,0.7,0.75);
  add(body,mesh(cyl(0.11,0.13,0.22,12),skin,0,top,0));
  if(sh.collar){const co=add(body,outline(mesh(G('collar',()=>new T.TorusGeometry(0.17,0.055,6,18)),M(0xe4e4ea),0,top-0.03,0),0.015));co.rotation.x=Math.PI/2;}
  const head=add(body,new T.Group());head.position.y=top+0.3;const R=0.4;
  add(head,outline(mesh(sph(R,26,20),skin),0.025));
  const fz=(x,y)=>-Math.sqrt(Math.max(0.001,R*R-x*x-y*y));
  if(av.hairStyle!=='bald'){
    const hair=add(head,mesh(G('hair',()=>new T.SphereGeometry(R*1.045,26,14,0,Math.PI*2,0,Math.PI*0.5)),M(av.hairColor)));hair.rotation.x=0.62;
    if(av.hairStyle==='volume'){hair.scale.set(1.05,1.22,1.08);hair.position.y=0.03;add(head,outline(mesh(sph(0.2,14,10),M(av.hairColor),0,0.36,-0.2),0.02)).scale.set(1.7,0.75,1.1);}
    if(av.hairStyle==='puff')add(head,outline(mesh(sph(0.34,18,14),M(av.hairColor),0,0.36,0.04),0.02)).scale.set(1.25,0.9,1.2);
    const HC=M(av.hairColor);
    if(av.hairStyle==='long'){add(head,outline(mesh(box(0.84,0.75,0.32),HC,0,-0.22,0.22),0.02));for(const s of [-1,1])add(head,outline(mesh(box(0.16,0.62,0.4),HC,s*0.36,-0.2,0.02),0.02));}
    if(av.hairStyle==='ponytail'){add(head,outline(mesh(sph(0.1,10,8),HC,0,0.22,0.4),0.015));const pt=add(head,outline(mesh(cap(0.12,0.36),HC,0,-0.08,0.52),0.02));pt.rotation.x=0.35;}
    if(av.hairStyle==='bun')add(head,outline(mesh(sph(0.19,14,12),HC,0,0.42,0.16),0.02));
    if(av.hairStyle==='braids')for(const s of [-1,1])for(let k=0;k<4;k++)add(head,outline(mesh(sph(0.085,10,8),HC,s*0.3,-0.12-k*0.14,0.12),0.012));
  }
  const brow={smile:0.06,grin:-0.06,smirk:0.1,tongue:0.24}[av.face]||0;
  for(const s of [-1,1]){
    add(head,mesh(sph(0.09,10,8),skin,s*0.395,0,0.02)).scale.set(0.5,1,0.75);
    add(head,mesh(sph(0.082,12,10),MB(0xffffff),s*0.14,0.04,fz(s*0.14,0.04)+0.025)).scale.z=0.45;
    add(head,mesh(sph(0.046,10,8),MB(0x1a1010),s*0.14,0.035,fz(s*0.14,0.035)-0.008));
    add(head,mesh(sph(0.015,6,4),MB(0xffffff),s*0.14+0.015,0.055,fz(s*0.14,0.05)-0.03));
    add(head,mesh(box(0.15,0.035,0.04),M(av.hairStyle==='bald'?0x16110e:av.hairColor),s*0.14,0.165,fz(s*0.14,0.165)-0.004)).rotation.z=-s*brow;
    if(fem)for(const k of [0,1,2]){const l=add(head,mesh(box(0.018,0.05,0.012),MB(0x15141c),s*(0.07+k*0.055),0.125+(k===1?0.01:0),fz(s*(0.07+k*0.055),0.125)-0.005));l.rotation.z=s*(0.5-k*0.4);}
  }
  add(head,mesh(sph(0.065,10,8),M(shade(av.skin,0.88)),0,-0.06,fz(0,-0.06)-0.025)).scale.set(1.05,0.8,0.9);
  const mz=fz(0,-0.18)-0.006;
  if(av.face==='smirk'){const m=add(head,mesh(G('smile',()=>new T.TorusGeometry(0.1,0.022,6,16,Math.PI)),MB(0x3a1414),0.02,-0.15,mz));m.rotation.z=Math.PI+0.18;m.scale.set(0.85,0.55,1);}
  else if(av.face==='smile'){add(head,mesh(G('smile',()=>new T.TorusGeometry(0.1,0.022,6,16,Math.PI)),MB(0x3a1414),0,-0.14,mz)).rotation.z=Math.PI;}
  else{add(head,mesh(G('mouth',()=>new T.CircleGeometry(0.12,18,Math.PI,Math.PI)),new T.MeshBasicMaterial({color:0x4a1616,side:T.DoubleSide}),0,-0.15,mz)).rotation.y=Math.PI;
    add(head,mesh(box(0.19,0.035,0.02),MB(0xffffff),0,-0.165,mz-0.005));
    if(av.face==='tongue')add(head,mesh(sph(0.07,10,8),MB(0xf27b8c),0,-0.245,mz-0.02)).scale.set(1,0.75,0.5);}
  if(av.glasses!=='none'){const gl=add(head,new T.Group());gl.position.set(0,0.05,-0.425);const fm=M(av.glasses==='gold'?0xd4a537:0x111111);
    const lensM=new T.MeshBasicMaterial({color:0xd8eeff,transparent:true,opacity:0.3});
    for(const s of [-1,1]){const fg=add(gl,new T.Group());fg.position.x=s*0.15;fg.scale.set(1.32,1,1);
      add(fg,mesh(G('ring',()=>new T.TorusGeometry(0.1,0.022,6,4)),fm)).rotation.z=Math.PI/4;
      add(gl,mesh(box(0.17,0.13,0.006),lensM,s*0.15,0,0.004));add(gl,mesh(box(0.12,0.03,0.03),fm,s*0.3,0.02,0.04));add(gl,mesh(box(0.025,0.025,0.4),fm,s*0.36,0.02,0.24));}
    add(gl,mesh(box(0.09,0.025,0.025),fm,0,0.02,0));}
  hatMesh(head,av.hat,av.hairStyle==='volume'||av.hairStyle==='puff');
  const arm=[];
  for(const s of [-1,1]){
    const shp=add(body,new T.Group());shp.position.set(s*(tr*(fem?0.9:1)+0.07),top-0.16,0);
    const aw2=fem?aw*0.88:aw;add(shp,mesh(sph(0.12*aw2,12,10),M(shirtC)));add(shp,outline(mesh(cap(0.095*aw2,0.2),M(shirtC),0,-0.17,0)));
    const el=add(shp,new T.Group());el.position.y=-0.34;
    add(el,outline(mesh(cap(0.082*aw2,0.18),M(sh.long?shirtC:av.skin),0,-0.15,0)));
    const hand=add(el,new T.Group());hand.position.y=-0.33;add(hand,outline(mesh(sph(0.105*Math.min(aw,1.15),12,10),skin)));
    arm.push({sh:shp,el,hand});
  }
  const hip=[],knee=[];
  for(const s of [-1,1]){
    const hp=add(body,new T.Group());hp.position.set(s*0.15*w*(fem?1.06:1),0,0);
    add(hp,outline(mesh(cap(0.125*lw,0.22),M(pantsC),0,-0.22,0)));
    if(pa.img){const lg=add(hp,mesh(G('lgW',()=>new T.CylinderGeometry(1,1,1,20,1,true,0,Math.PI*2)),designMat(pa.img,pantsC),0,-0.22,0));lg.scale.set(0.125*lw*1.06,0.3,0.125*lw*1.06);}
    const kn=add(hp,new T.Group());kn.position.y=-0.44;
    add(kn,outline(mesh(cap(0.105*lw,0.22),M(pa.shin||pantsC),0,-0.2,0)));
    const shoe=add(kn,new T.Group());shoe.position.set(0,-0.42,-0.06);
    add(shoe,outline(mesh(box(0.23,0.16,0.4),M(av.shoes))));add(shoe,mesh(box(0.245,0.06,0.42),M(0xffffff),0,-0.09,0));add(shoe,mesh(box(0.25,0.05,0.2),M(0xffd23f),0,0.01,0.02));
    hip.push(hp);knee.push(kn);
  }
  const pose={};POSE_KEYS.forEach(k=>pose[k]=0);
  const ch={root,spin,body,head,arm,hip,knee,pose,w,top,tr};applyPose(ch,poseIdle(0),1);return ch;
}
function applyPose(ch,t,k){const p=ch.pose;for(const key of POSE_KEYS)p[key]+=(t[key]-p[key])*k;
  ch.hip[0].rotation.x=p.hipL;ch.hip[1].rotation.x=p.hipR;ch.knee[0].rotation.x=p.knL;ch.knee[1].rotation.x=p.knR;
  ch.arm[0].sh.rotation.x=p.shLx;ch.arm[1].sh.rotation.x=p.shRx;ch.arm[0].sh.rotation.z=p.shLz;ch.arm[1].sh.rotation.z=p.shRz;
  ch.arm[0].el.rotation.x=p.elL;ch.arm[1].el.rotation.x=p.elR;
  ch.spin.position.y=p.sy;ch.spin.rotation.x=p.sx;ch.body.position.y=p.by-p.sy;ch.body.rotation.x=p.bx;ch.body.rotation.y=p.bry;ch.body.rotation.z=p.bz;ch.head.rotation.x=p.hx;}
function poseIdle(t){const wave=(t%6)>4.4;const b=Math.sin(t*2.2);
  return {hipL:0.06,hipR:-0.06,knL:-0.08,knR:-0.08,shLx:0.1+0.04*b,shRx:wave?2.9:0.1-0.04*b,shLz:-0.22,shRz:wave?0.35+0.35*Math.sin(t*14):0.22,
    elL:0.35,elR:wave?0.5:0.35,bx:0,by:0.95+0.015*b,bry:0,bz:wave?-0.05:0,hx:0.05*b,sx:0,sy:0.7};}
function lights(scene){scene.add(new T.HemisphereLight(0xffffff,0x8a98a8,0.62));const d=new T.DirectionalLight(0xffffff,0.62);d.position.set(-3,6,-6);scene.add(d);}

// ---------------- headshot picture (for the profile circle) ----------------
let hsR=null,hsScene=null,hsCam=null;
function headshot(av,size=256){
  if(!hsR){hsR=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});hsR.setPixelRatio(1);hsScene=new T.Scene();lights(hsScene);hsCam=new T.PerspectiveCamera(30,1,0.1,50);}
  hsR.setSize(size,size,false);
  const ch=build(av);ch.root.rotation.y=-0.3;hsScene.add(ch.root);
  hsCam.position.set(0.9,2.05,-3.0);hsCam.lookAt(0,1.78,0);hsR.setClearColor(0x000000,0);hsR.render(hsScene,hsCam);
  const url=hsR.domElement.toDataURL('image/png');hsScene.remove(ch.root);return url;}

// ---------------- live spinning stage (avatar editor) ----------------
function stage(canvas){
  const r=new T.WebGLRenderer({canvas,antialias:true,alpha:true});r.setPixelRatio(Math.min(devicePixelRatio||1,2));
  const scene=new T.Scene();lights(scene);const cam=new T.PerspectiveCamera(34,1,0.1,50);
  const floor=mesh(G('flr',()=>{const g=new T.CircleGeometry(0.9,32);g.rotateX(-Math.PI/2);return g;}),new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0.18}));scene.add(floor);
  let ch=null,yaw=0.3,drag=null,run=false,t=0,last=0;
  canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:yaw};canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(drag)yaw=drag.y+(e.clientX-drag.x)*0.012;});
  const up=()=>{drag=null;};canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
  function size(){const w=canvas.clientWidth,h=canvas.clientHeight;if(w&&h&&(canvas.width!==Math.round(w*r.getPixelRatio())||canvas.height!==Math.round(h*r.getPixelRatio()))){r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();}}
  function frame(now){if(!run)return;requestAnimationFrame(frame);const dt=Math.min(0.05,(now-last)/1000||0);last=now;t+=dt;size();
    if(ch){if(!drag)yaw+=dt*0.25;ch.root.rotation.y=yaw;applyPose(ch,poseIdle(t),1-Math.exp(-dt*8));}
    const far=cam.aspect<0.8?7.4:6.0;cam.position.set(0,1.55,-far);cam.lookAt(0,1.2,0);r.render(scene,cam);}
  return{set(av){if(ch)scene.remove(ch.root);ch=build(av);scene.add(ch.root);},
    start(){if(run)return;run=true;last=performance.now();requestAnimationFrame(frame);},stop(){run=false;}};
}

window.NG_AVATAR={HAT_SHAPES,designTex,POSE_KEYS,M,MB,G,outline,mesh,GRAD,ITEMS,OPTIONS,DEFAULT_AV,itemById,cleanAv,build,applyPose,poseIdle,headshot,stage};
})();
