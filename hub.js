// Nelvin Games hub: accounts, home, avatar shop, settings.
const $=id=>document.getElementById(id);
const AV=window.NG_AVATAR;

// ---------- games list: add new games here ----------
const GAMES=[
  {id:'royale',name:'Nelvin Royale',sub:'100-player battle royale',url:'royale/',cover:'royale/cover.jpg'},
  {id:'downtown',name:'Downtown Nelvin',sub:'15-player battle royale',url:'downtown/',cover:'downtown/cover.jpg'},
  {id:'guys',name:'Nelvin Guys',sub:'Race 19 others to the crown',url:'guys/',cover:'guys/cover.jpg'},
  {id:'surfers',name:'Nelvin Surfers',sub:'Dodge cars, grab coins',url:'surfers/',cover:'surfers/cover.jpg'},
];
const SOON=1; // "coming soon" placeholder tiles

const CFG={apiKey:"AIzaSyD-8JjmOMX7tpdKqsgCJc8B_Gdi0TzYqpA",authDomain:"nelvin-f41a5.firebaseapp.com",projectId:"nelvin-f41a5",
  storageBucket:"nelvin-f41a5.firebasestorage.app",messagingSenderId:"691809038225",appId:"1:691809038225:web:910d821dfafbedeaa3f430"};
const USER_DOMAIN='@players.nelvinsurfers.invalid'; // usernames become hidden logins (same as Nelvin Surfers)
const THEMES=[['dark','Dark','#121019','#ffd23f'],['light','Light','#eef0f6','#2f6bff'],['ocean','Ocean','#06223a','#38d6ff'],['sunset','Sunset','#3d1640','#ff8a3d'],['forest','Forest','#163021','#6be38f']];
const DEMO=new URLSearchParams(location.search).has('demo'); // preview without Firebase (for testing)
const NEXT=new URLSearchParams(location.search).get('next');

// ---------- theme ----------
function applyTheme(t){if(!THEMES.some(x=>x[0]===t))t='dark';document.documentElement.dataset.theme=t;try{localStorage.setItem('ng_theme',t);}catch(e){}renderThemes();}
let themeNow='dark';try{themeNow=localStorage.getItem('ng_theme')||'dark';}catch(e){}
function renderThemes(){const cur=document.documentElement.dataset.theme;$('sThemes').innerHTML='';
  for(const [id,name,bg,ac] of THEMES){const b=document.createElement('button');b.className='th'+(id===cur?' on':'');b.style.background=bg;b.style.color=id==='light'?'#15141c':'#fff';
    const i=document.createElement('i');i.style.background=ac;b.append(i,document.createTextNode(name));b.onclick=()=>{applyTheme(id);saveProfile({theme:id});};$('sThemes').append(b);}}
applyTheme(themeNow);

function toast(msg){const t=$('toast');t.textContent=msg;t.classList.add('show');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('show'),2600);}
function show(id){for(const s of ['boot','auth','home'])$(s).hidden=s!==id;}

// ---------- firebase ----------
let Au=null,F=null,auth=null,db=null;
let user=null,profile=null,unsub=null,pendingName=null,creating=false,userRef=null;
async function initFirebase(){
  const base='https://www.gstatic.com/firebasejs/10.12.2/';
  const [A,au,f]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
  Au=au;F=f;const app=A.initializeApp(CFG);auth=Au.getAuth(app);db=F.getFirestore(app);
  Au.getRedirectResult(auth).catch(e=>authErr(e));
  Au.onAuthStateChanged(auth,onUser);
}
function usernameOf(u){const e=u.email||'';return e.endsWith(USER_DOMAIN)?e.slice(0,-USER_DOMAIN.length):'';}
function onUser(u){
  user=u;if(unsub){unsub();unsub=null;}
  if(!u){profile=null;userRef=null;show('auth');setAuthView('choose');return;}
  show('home');renderHome();
  userRef=F.doc(db,'users',u.uid);
  unsub=F.onSnapshot(userRef,snap=>{
    if(!snap.exists()){if(!snap.metadata.fromCache&&!creating)createProfile(u);return;}
    profile=snap.data();renderHome();
    if(profile.theme&&profile.theme!==document.documentElement.dataset.theme)applyTheme(profile.theme);
    if(NEXT&&!onUser.went){const g=GAMES.find(x=>x.id===NEXT);if(g){onUser.went=true;play(g);}}
  },()=>toast('Couldn\'t load your profile. Check your internet.'));
}
async function createProfile(u){creating=true;
  const name=(pendingName||u.displayName||usernameOf(u)||'Player').slice(0,20);
  try{await F.setDoc(userRef,{name,nb:0,inv:[],av:AV.DEFAULT_AV,recent:[],theme:document.documentElement.dataset.theme},{merge:true});}catch(e){toast('Couldn\'t create your profile.');}
  creating=false;}
async function saveProfile(patch){if(DEMO){Object.assign(profile,patch);renderHome();return true;}
  if(!userRef)return false;try{await F.setDoc(userRef,patch,{merge:true});return true;}catch(e){toast('Couldn\'t save. Check your internet.');return false;}}

// ---------- sign in / sign up ----------
let authMode='in';
function setAuthView(v){$('aChoose').hidden=v!=='choose';$('aForm').hidden=v==='choose';$('fErr').textContent='';
  if(v!=='choose'){authMode=v;const up=v==='up';$('aTitle').textContent=up?'Sign Up':'Sign In';$('aSub').textContent=up?'Make your Nelvin Games account':'Welcome back!';
    $('fPass2').hidden=!up;$('fGo').textContent=up?'Create account':'Sign In';$('fSwap').textContent=up?'Already have an account? Sign in':'Don\'t have an account? Sign up';
    $('fPass').autocomplete=up?'new-password':'current-password';setTimeout(()=>$('fUser').focus(),50);}}
const ERR={'auth/email-already-in-use':'That username is already taken.','auth/invalid-credential':'Wrong username or password.',
  'auth/invalid-login-credentials':'Wrong username or password.','auth/wrong-password':'Wrong username or password.','auth/user-not-found':'No account with that username.',
  'auth/weak-password':'Password needs at least 6 characters.','auth/too-many-requests':'Too many tries. Wait a minute and try again.',
  'auth/network-request-failed':'No internet connection.','auth/popup-closed-by-user':'Google sign-in was closed before finishing.','auth/cancelled-popup-request':'',
  'auth/unauthorized-domain':'This website isn\'t allowed to sign in yet (Firebase → Authorized domains).','auth/requires-recent-login':'Sign out and back in, then try again.'};
function msgOf(e){const c=e&&e.code;return c in ERR?ERR[c]:'Something went wrong ('+(c||'unknown')+').';}
function authErr(e){$('fErr').textContent=msgOf(e);if($('aForm').hidden&&msgOf(e))toast(msgOf(e));}
$('goIn').onclick=()=>setAuthView('in');$('goUp').onclick=()=>setAuthView('up');$('fBack').onclick=()=>setAuthView('choose');
$('fSwap').onclick=()=>setAuthView(authMode==='up'?'in':'up');
let busy=false;
$('aForm').addEventListener('submit',async ev=>{ev.preventDefault();if(busy||!auth)return;
  const u=$('fUser').value.trim(),p=$('fPass').value;
  if(!/^[A-Za-z0-9_]{3,16}$/.test(u))return void($('fErr').textContent='Username: 3–16 letters, numbers or _');
  if(p.length<6)return void($('fErr').textContent='Password needs at least 6 characters.');
  if(authMode==='up'&&p!==$('fPass2').value)return void($('fErr').textContent='The two passwords don\'t match.');
  busy=true;$('fGo').disabled=true;$('fErr').textContent='';const email=u.toLowerCase()+USER_DOMAIN;
  try{if(authMode==='up'){pendingName=u;const cr=await Au.createUserWithEmailAndPassword(auth,email,p);try{await Au.updateProfile(cr.user,{displayName:u});}catch(e){}}
    else await Au.signInWithEmailAndPassword(auth,email,p);$('fPass').value='';$('fPass2').value='';}
  catch(e){$('fErr').textContent=msgOf(e);}
  busy=false;$('fGo').disabled=false;});
for(const b of document.querySelectorAll('.gBtn'))b.onclick=async()=>{if(!auth)return;const pr=new Au.GoogleAuthProvider();
  try{await Au.signInWithPopup(auth,pr);}catch(e){if(e.code==='auth/popup-blocked'||e.code==='auth/operation-not-supported-in-this-environment'){try{await Au.signInWithRedirect(auth,pr);}catch(e2){authErr(e2);}}else authErr(e);}};

// ---------- home ----------
let headFor='';
function renderHome(){
  const p=profile||{};const name=p.name||(user&&(user.displayName||usernameOf(user)))||'Player';
  $('hName').textContent=name;for(const el of [$('hBucks'),...document.querySelectorAll('.bk')])el.textContent=Math.max(0,p.nb|0);
  const avKey=JSON.stringify(p.av||AV.DEFAULT_AV);if(avKey!==headFor){headFor=avKey;try{$('hHead').src=AV.headshot(p.av||AV.DEFAULT_AV);}catch(e){}}
  const recent=(p.recent||[]).map(r=>GAMES.find(g=>g.id===r.id)).filter(Boolean);
  fillRow($('rowContinue'),recent,'Games you play will show up here. Pick one from Discover!');
  fillRow($('rowDiscover'),GAMES,null,SOON);
}
function fillRow(row,games,emptyMsg,soon=0){row.innerHTML='';
  if(!games.length&&emptyMsg){const d=document.createElement('div');d.className='empty';d.style.gridColumn='span 3';d.style.minWidth='260px';d.textContent=emptyMsg;row.append(d);}
  for(const g of games){const b=document.createElement('button');b.className='tile';
    const c=document.createElement('div');c.className='cover';const img=document.createElement('img');img.src=g.cover;img.alt='';c.append(img);
    const pl=document.createElement('div');pl.className='play';pl.textContent='▶';c.append(pl);
    const n=document.createElement('div');n.className='tname';n.textContent=g.name;const s=document.createElement('div');s.className='tsub';s.textContent=g.sub||'';
    b.append(c,n,s);b.onclick=()=>play(g);row.append(b);}
  for(let i=0;i<soon;i++){const b=document.createElement('div');b.className='tile soon';b.innerHTML='<div class="cover">🔒</div><div class="tname">Coming soon</div><div class="tsub">New game on the way</div>';row.append(b);}
}
async function play(g){
  const recent=[{id:g.id,t:Date.now()}].concat(((profile&&profile.recent)||[]).filter(r=>r.id!==g.id)).slice(0,12);
  if(!DEMO)await Promise.race([saveProfile({recent}),new Promise(r=>setTimeout(r,1500))]);
  location.href=g.url;
}

// ---------- avatar editor ----------
let stg=null,draft=null,tab='body';
const TABS=[['body','Body & Face'],['shirt','Shirts'],['pants','Pants'],['hat','Hats']];
const hex=n=>'#'+(n>>>0).toString(16).padStart(6,'0');
const owns=it=>it.price===0||((profile&&profile.inv)||[]).includes(it.id);
function openAvatar(){draft=AV.cleanAv(profile&&profile.av);$('avModal').hidden=false;
  if(!stg)stg=AV.stage($('avCanvas'));stg.set(draft);stg.start();tab='body';renderTabs();renderItems();renderFoot();}
function closeAvatar(){$('avModal').hidden=true;if(stg)stg.stop();}
function renderTabs(){$('avTabs').innerHTML='';for(const [id,n] of TABS){const b=document.createElement('button');b.className='tab'+(id===tab?' on':'');b.textContent=n;b.onclick=()=>{tab=id;renderTabs();renderItems();};$('avTabs').append(b);}}
function card(label,sw,on,price,onclick){const b=document.createElement('button');b.className='it'+(on?' on':'');
  const s=document.createElement('div');s.className='sw';if(sw.color!=null)s.style.background=hex(sw.color);if(sw.emoji)s.textContent=sw.emoji;
  const n=document.createElement('div');n.className='nm';n.textContent=label;b.append(s,n);
  if(price!=null){const p=document.createElement('div');p.className='pr';if(price===true)p.textContent='✔ Owned';else if(price===0)p.textContent='Free';else{p.innerHTML='<span class="nb">N</span>';p.append(String(price));}b.append(p);}
  b.onclick=onclick;return b;}
function grp(t){const d=document.createElement('div');d.className='grp';d.textContent=t;return d;}
function setD(k,v){draft[k]=v;stg.set(draft);renderItems();renderFoot();}
function renderItems(){const box=$('avItems');box.innerHTML='';const O=AV.OPTIONS;
  if(tab==='body'){
    box.append(grp('Skin'));O.skin.forEach(c=>box.append(card('',{color:c},draft.skin===c,null,()=>setD('skin',c))));
    box.append(grp('Build'));O.build.forEach(([v,n])=>box.append(card(n,{emoji:v==='slim'?'🧍':v==='big'?'💪':'🙂'},draft.build===v,null,()=>setD('build',v))));
    box.append(grp('Hair'));O.hairStyle.forEach(([v,n])=>box.append(card(n,{emoji:v==='bald'?'🥚':v==='puff'?'☁️':v==='volume'?'💇':'✂️'},draft.hairStyle===v,null,()=>setD('hairStyle',v))));
    box.append(grp('Hair color'));O.hairColor.forEach(c=>box.append(card('',{color:c},draft.hairColor===c,null,()=>setD('hairColor',c))));
    box.append(grp('Face'));O.face.forEach(([v,n])=>box.append(card(n,{emoji:{smile:'🙂',grin:'😁',smirk:'😏',tongue:'😛'}[v]},draft.face===v,null,()=>setD('face',v))));
    box.append(grp('Glasses'));O.glasses.forEach(([v,n])=>box.append(card(n,{emoji:v==='none'?'🚫':'👓'},draft.glasses===v,null,()=>setD('glasses',v))));
    box.append(grp('Shoes'));O.shoes.forEach(c=>box.append(card('',{color:c},draft.shoes===c,null,()=>setD('shoes',c))));
  }else{
    for(const it of AV.ITEMS[tab])box.append(card(it.name,{color:it.color,emoji:it.emoji&&tab==='hat'?it.emoji:null},draft[tab]===it.id,owns(it)?(it.price?true:0):it.price,()=>setD(tab,it.id)));
  }}
function unowned(){return ['shirt','pants','hat'].map(c=>AV.itemById(c,draft[c])).filter(it=>it&&!owns(it));}
function renderFoot(){const u=unowned();const cost=u.reduce((a,b)=>a+b.price,0);const nb=(profile&&profile.nb)|0;
  const msg=$('avMsg');msg.textContent='';
  if(cost){msg.append('Trying on: '+u.map(i=>i.name).join(', ')+' · ');const s=document.createElement('span');s.innerHTML='<span class="nb" style="width:20px;height:20px;font-size:12px;vertical-align:middle">N</span> ';s.append(String(cost));msg.append(s);
    $('avSave').textContent=nb>=cost?'Buy & Save':'Need more N Bucks';$('avSave').disabled=nb<cost;
    if(nb<cost)msg.append(' · Play games to earn 1 N Buck every minute!');}
  else{$('avSave').textContent='Save';$('avSave').disabled=false;}}
$('avSave').onclick=async()=>{const u=unowned(),cost=u.reduce((a,b)=>a+b.price,0);$('avSave').disabled=true;
  if(DEMO){profile.nb-=cost;profile.inv=(profile.inv||[]).concat(u.map(i=>i.id));profile.av=Object.assign({},draft);renderHome();closeAvatar();toast(cost?'Bought and saved!':'Avatar saved!');return;}
  try{await F.runTransaction(db,async tx=>{const s=await tx.get(userRef);const d=s.data()||{};const nb=d.nb|0;const inv=d.inv||[];
      const need=u.filter(i=>!inv.includes(i.id));const c=need.reduce((a,b)=>a+b.price,0);if(nb<c)throw new Error('poor');
      tx.set(userRef,{nb:nb-c,inv:inv.concat(need.map(i=>i.id)),av:Object.assign({},draft)},{merge:true});});
    closeAvatar();toast(cost?'Bought and saved!':'Avatar saved!');}
  catch(e){toast(e.message==='poor'?'Not enough N Bucks yet.':'Couldn\'t save. Check your internet.');renderFoot();}};
$('avReset').onclick=()=>{draft=AV.cleanAv(profile&&profile.av);stg.set(draft);renderItems();renderFoot();};
$('avClose').onclick=closeAvatar;$('hAva').onclick=openAvatar;$('hAvatarBtn').onclick=openAvatar;

// ---------- settings ----------
function openSettings(){$('setModal').hidden=false;renderThemes();const u=user;const un=u?usernameOf(u):'demo';
  $('sAcct').textContent=un?'Username: '+un:'Signed in with Google'+(u&&u.email?' ('+u.email+')':'');
  $('sName').value=(profile&&profile.name)||'';$('sNameErr').textContent='';$('sPwErr').textContent='';$('sPw0').value='';$('sPw1').value='';
  $('sPwBox').hidden=!un;}
$('hGear').onclick=openSettings;$('setClose').onclick=()=>{$('setModal').hidden=true;};
$('sNameGo').onclick=async()=>{const n=$('sName').value.trim();if(n.length<1||n.length>20)return void($('sNameErr').textContent='1–20 characters.');
  if(await saveProfile({name:n})){$('sNameErr').textContent='';toast('Name saved!');}};
$('sPwGo').onclick=async()=>{const a=$('sPw0').value,b=$('sPw1').value;if(b.length<6)return void($('sPwErr').textContent='New password needs at least 6 characters.');
  if(DEMO)return toast('Demo mode');
  try{const cred=Au.EmailAuthProvider.credential(user.email,a);await Au.reauthenticateWithCredential(user,cred);await Au.updatePassword(user,b);
    $('sPw0').value='';$('sPw1').value='';$('sPwErr').textContent='';toast('Password changed!');}
  catch(e){$('sPwErr').textContent=(e.code==='auth/invalid-credential'||e.code==='auth/wrong-password')?'Current password is wrong.':msgOf(e);}};
$('sOut').onclick=async()=>{$('setModal').hidden=true;if(DEMO){show('auth');setAuthView('choose');return;}try{await Au.signOut(auth);}catch(e){}};
for(const m of ['avModal','setModal'])$(m).addEventListener('click',e=>{if(e.target.id===m){if(m==='avModal')closeAvatar();else $(m).hidden=true;}});
addEventListener('keydown',e=>{if(e.key==='Escape'){closeAvatar();$('setModal').hidden=true;}});

// ---------- start ----------
if(DEMO){profile={name:'Nelvin',nb:14,inv:['tee_red'],av:AV.DEFAULT_AV,recent:[{id:'surfers',t:1}],theme:themeNow};show('home');renderHome();
  if(new URLSearchParams(location.search).get('demo')==='auth'){show('auth');setAuthView('choose');}}
else initFirebase().catch(()=>{show('auth');$('aChoose').hidden=false;toast('Couldn\'t connect. Check your internet and refresh.');});
