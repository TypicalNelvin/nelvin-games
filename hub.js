// Nelvin Games hub: accounts, home, avatar shop, settings.
const $=id=>document.getElementById(id);
const AV=window.NG_AVATAR;

// ---------- games list: add new games here ----------
const GAMES=[
  {id:'football',cat:'sports',name:'Nelvin Gridiron',sub:'First-person football',url:'football/',cover:'football/cover.jpg',desc:'First-person football! Pick any state as your team, then play Quarterback and throw passes, or Wide Receiver and run routes, catch and score. Level up your Player Card to raise your overall.'},
  {id:'boxing',cat:'sports',name:"Nelly's Boxing League",sub:'First-person boxing career',url:'boxing/',cover:'boxing/cover.jpg',desc:'Start as a rookie and fight through 15 opponents for 3 championship belts. Every fight is up to 3 knockouts. Train in the gym on the bag, weights and treadmill, and buy knockout gloves. Works on phones too.'},
  {id:'bikes',cat:'sports',name:'Nelvin Racers: Bike Edition',sub:'First-person bike racing',url:'bikes/',cover:'bikes/cover.jpg',desc:'Race 9 AI riders over 5 long laps on 3 tracks: Nelvin Speedway, Downtown Circuit and Canyon Rush. Win cash to buy 10 faster bikes, or host a LAN party with up to 10 friends. Works on phones too.'},
  {id:'cars',cat:'sports',name:'Nelvin Racers: Car Edition',sub:'First-person car racing',url:'cars/',cover:'cars/cover.jpg',desc:'Race 9 AI drivers over 5 long laps on 3 tracks: Nelvin Speedway, Downtown Circuit and Canyon Rush. Win cash to buy 10 faster cars, or host a LAN party with up to 10 friends. Works on phones too.'},
  {id:'up',name:'Nelvin\'s Up',sub:'Climb to the sun',url:'up/',cover:'up/cover.jpg',desc:'Start at Nelvin High and climb floating desks, flying cars, clouds and space rocks all the way up to the sun. Flags save your progress, and the 10 fastest climbers get a spot on the leaderboard. Works on phones too.'},
  {id:'truck',name:'Nelly\'s Food Truck',sub:'Cook for hungry students',url:'truck/',cover:'truck/cover.jpg',desc:'Run Nelly\'s Food Truck outside Nelvin High! Take orders at the window, grill burgers and hot dogs, fry fries, and serve them before customers give up. Level up to unlock new food and upgrade your truck after every school day.'},
  {id:'shop',name:'Nelvin Shop Tycoon',sub:'Run your own Nelvin Mart',url:'shop/',cover:'shop/cover.jpg',desc:'Run your own Nelvin Mart! Order stock, fill the shelves with Nelvin Loops, Choco Nelvs and N-Cola, and check out customers at the register. Level up, hire staff and expand into a giant superstore.'},
  {id:'royale',name:'Nelvin Royale',sub:'100-player battle royale',url:'royale/',cover:'royale/cover.jpg',desc:'Drop onto a whole island with 99 other players. Play Solo, Duos or Squads in Build or Zero Build. Revive your team, unlock the Battle Pass and grab skins from the Item Shop.'},
  {id:'downtown',name:'Downtown Nelvin',sub:'15-player battle royale',url:'downtown/',cover:'downtown/cover.jpg',desc:'A fast 15-player battle royale in the towers of Downtown Nelvin. Find chests, grab guns with infinite ammo and outrun the storm. Level up to unlock new gliders.'},
  {id:'guys',name:'Nelvin Guys',sub:'Race 19 others to the crown',url:'guys/',cover:'guys/cover.jpg',desc:'Race your avatar against 19 others through wild obstacle courses: spinning sweepers, fake doors and rolling boulders. Qualify each round and grab the crown!'},
  {id:'surfers',name:'Nelvin Surfers',sub:'Dodge cars, grab coins',url:'surfers/',cover:'surfers/cover.jpg',desc:'Run down busy streets, dodge cars, ride ramps onto buses and collect coins. Unlock Dalvin, Jayden, Alex and Nelvin, each with their own special ability.'},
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
    profile=snap.data();renderHome();if(!onUser.claimed){onUser.claimed=true;claimSales();setInterval(claimSales,120000);}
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
function setAuthView(v){$('aChoose').hidden=v!=='choose';$('aForm').hidden=v==='choose'||v==='reset';$('aReset').hidden=v!=='reset';$('fErr').textContent='';if(v==='reset'){$('rErr').textContent='';const t=$('fUser').value.trim();$('rEmail').value=t.includes('@')?t:'';setTimeout(()=>$('rEmail').focus(),50);return;}
  if(v!=='choose'){authMode=v;const up=v==='up';$('aTitle').textContent=up?'Sign Up':'Sign In';$('aSub').textContent=up?'Make your Nelvin Games account':'Welcome back!';
    $('fPass2').hidden=!up;$('fForgot').hidden=up;$('fGo').textContent=up?'Create account':'Sign In';$('fSwap').textContent=up?'Already have an account? Sign in':'Don\'t have an account? Sign up';
    $('fPass').autocomplete=up?'new-password':'current-password';setTimeout(()=>$('fUser').focus(),50);}}
const ERR={'auth/email-already-in-use':'That username or email is already taken.','auth/invalid-credential':'Wrong username/email or password.',
  'auth/invalid-login-credentials':'Wrong username/email or password.','auth/wrong-password':'Wrong username/email or password.','auth/user-not-found':'No account with that username.',
  'auth/weak-password':'Password needs at least 6 characters.','auth/too-many-requests':'Too many tries. Wait a minute and try again.',
  'auth/network-request-failed':'No internet connection.','auth/popup-closed-by-user':'Google sign-in was closed before finishing.','auth/cancelled-popup-request':'',
  'auth/unauthorized-domain':'This website isn\'t allowed to sign in yet (Firebase → Authorized domains).','auth/requires-recent-login':'Sign out and back in, then try again.'};
function msgOf(e){const c=e&&e.code;return c in ERR?ERR[c]:'Something went wrong ('+(c||'unknown')+').';}
function authErr(e){$('fErr').textContent=msgOf(e);if($('aForm').hidden&&msgOf(e))toast(msgOf(e));}
$('goIn').onclick=()=>setAuthView('in');$('goUp').onclick=()=>setAuthView('up');$('fBack').onclick=()=>setAuthView('choose');
$('fForgot').onclick=()=>setAuthView('reset');$('rBack').onclick=()=>setAuthView('in');
$('aReset').addEventListener('submit',async ev=>{ev.preventDefault();if(!auth&&!DEMO)return;const e=$('rEmail').value.trim();$('rErr').style.color='';
  if(!e.includes('@'))return void($('rErr').textContent='Accounts made with just a username have no email, so we can\'t send a reset link. Only email sign-ups can reset by email.');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))return void($('rErr').textContent='That email doesn\'t look right.');
  $('rGo').disabled=true;try{if(!DEMO)await Au.sendPasswordResetEmail(auth,e);$('rErr').style.color='#39d98a';$('rErr').textContent='If an account uses that email, a reset link is on its way. Check your inbox (and spam).';}
  catch(er){$('rErr').textContent=er.code==='auth/invalid-email'?'That email doesn\'t look right.':msgOf(er);}$('rGo').disabled=false;});
$('fSwap').onclick=()=>setAuthView(authMode==='up'?'in':'up');
let busy=false;
$('aForm').addEventListener('submit',async ev=>{ev.preventDefault();if(busy||!auth)return;
  const u=$('fUser').value.trim(),p=$('fPass').value;
  const isEmail=u.includes('@');if(isEmail&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(u))return void($('fErr').textContent='That email doesn\'t look right.');
  if(!isEmail&&!/^[A-Za-z0-9_]{3,16}$/.test(u))return void($('fErr').textContent='Username: 3–16 letters, numbers or _ (or use your email)');
  if(p.length<6)return void($('fErr').textContent='Password needs at least 6 characters.');
  if(authMode==='up'&&p!==$('fPass2').value)return void($('fErr').textContent='The two passwords don\'t match.');
  busy=true;$('fGo').disabled=true;$('fErr').textContent='';const email=isEmail?u.toLowerCase():u.toLowerCase()+USER_DOMAIN;
  try{if(authMode==='up'){pendingName=isEmail?(u.split('@')[0].replace(/[^A-Za-z0-9_]/g,'').slice(0,16)||'Player'):u;const cr=await Au.createUserWithEmailAndPassword(auth,email,p);try{await Au.updateProfile(cr.user,{displayName:pendingName});}catch(e){}}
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
  fillRow($('rowDiscover'),GAMES.filter(g=>!g.cat),null,SOON);
  fillRow($('rowSports'),GAMES.filter(g=>g.cat==='sports'),null,1);
}
function fillRow(row,games,emptyMsg,soon=0){row.innerHTML='';
  if(!games.length&&emptyMsg){const d=document.createElement('div');d.className='empty';d.style.gridColumn='span 3';d.style.minWidth='260px';d.textContent=emptyMsg;row.append(d);}
  for(const g of games){const b=document.createElement('button');b.className='tile';
    const c=document.createElement('div');c.className='cover';const img=document.createElement('img');img.src=g.cover;img.alt='';c.append(img);
    const pl=document.createElement('div');pl.className='play';pl.textContent='▶';c.append(pl);
    const n=document.createElement('div');n.className='tname';n.textContent=g.name;const s=document.createElement('div');s.className='tsub';s.textContent=g.sub||'';
    b.append(c,n,s);b.onclick=()=>openGame(g);row.append(b);}
  for(let i=0;i<soon;i++){const b=document.createElement('div');b.className='tile soon';b.innerHTML='<div class="cover">🔒</div><div class="tname">Coming soon</div><div class="tsub">New game on the way</div>';row.append(b);}
}
// ---------- game popup ----------
let gmGame=null,presCache=null;const fmt=n=>n>=1e6?(n/1e6).toFixed(1)+'M':n>=1e4?Math.round(n/1e3)+'K':n>=1e3?(n/1e3).toFixed(1)+'K':String(n);
async function openGame(g){gmGame=g;$('gmModal').hidden=false;$('gmIcon').src=g.cover;$('gmName').textContent=g.name;$('gmBy').textContent=g.by?'Suggested by '+g.by+' · Made by Nelvin Games':'By Nelvin Games';$('gmDesc').textContent=g.desc||g.sub||'';$('gmNow').textContent='…';$('gmVisits').textContent='…';
  if(DEMO){$('gmNow').textContent=String(3+g.name.length%5);$('gmVisits').textContent=fmt(120+g.name.length*37);return;}
  try{const s=await F.getDoc(F.doc(db,'stats',g.id));if(gmGame===g)$('gmVisits').textContent=fmt((s.exists()&&s.data().plays)|0);}catch(e){if(gmGame===g)$('gmVisits').textContent='–';}
  try{if(!presCache||Date.now()-presCache.t>20000){const q=F.query(F.collection(db,'presence'),F.where('t','>',Date.now()-120000));const r=await F.getDocs(q);const c={};r.forEach(d=>{const x=d.data();c[x.game]=(c[x.game]||0)+1;});presCache={t:Date.now(),c};}
    if(gmGame===g)$('gmNow').textContent=fmt(presCache.c[g.id]||0);}catch(e){if(gmGame===g)$('gmNow').textContent='–';}}
$('gmClose').onclick=()=>{$('gmModal').hidden=true;gmGame=null;};$('gmPlay').onclick=()=>{if(gmGame)play(gmGame);};
async function play(g){
  if(!DEMO&&F&&db)F.setDoc(F.doc(db,'stats',g.id),{plays:F.increment(1)},{merge:true}).catch(()=>{});
  const recent=[{id:g.id,t:Date.now()}].concat(((profile&&profile.recent)||[]).filter(r=>r.id!==g.id)).slice(0,12);
  if(!DEMO)await Promise.race([saveProfile({recent}),new Promise(r=>setTimeout(r,1500))]);
  location.href=g.url;
}

// ---------- avatar editor ----------
let stg=null,draft=null,tab='body';
const TABS=[['body','Body'],['shirt','Shirts'],['pants','Pants'],['hat','Hats'],['ugc','⭐ Player Made'],['mine','🎨 Create']];
const hex=n=>'#'+(n>>>0).toString(16).padStart(6,'0');
const owns=it=>it.ugc?((profile&&profile.inv)||[]).includes('ugc:'+it.ugc):(it.price===0||((profile&&profile.inv)||[]).includes(it.id));
const sameItem=(a,b)=>a===b||(a&&b&&typeof a==='object'&&typeof b==='object'&&a.ugc&&a.ugc===b.ugc);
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
    box.append(grp('Body type'));O.body.forEach(([v,n])=>box.append(card(n,{emoji:v==='female'?'👩':'👨'},draft.body===v,null,()=>setD('body',v))));
    box.append(grp('Skin'));O.skin.forEach(c=>box.append(card('',{color:c},draft.skin===c,null,()=>setD('skin',c))));
    box.append(grp('Build'));O.build.forEach(([v,n])=>box.append(card(n,{emoji:v==='slim'?'🧍':v==='big'?'💪':'🙂'},draft.build===v,null,()=>setD('build',v))));
    box.append(grp('Hair'));O.hairStyle.forEach(([v,n])=>box.append(card(n,{emoji:{bald:'🥚',puff:'☁️',volume:'💇',long:'👱‍♀️',ponytail:'🎀',bun:'🍡',braids:'➰',buzz:'✂️'}[v]},draft.hairStyle===v,null,()=>setD('hairStyle',v))));
    box.append(grp('Hair color'));O.hairColor.forEach(c=>box.append(card('',{color:c},draft.hairColor===c,null,()=>setD('hairColor',c))));
    box.append(grp('Face'));O.face.forEach(([v,n])=>box.append(card(n,{emoji:{smile:'🙂',grin:'😁',smirk:'😏',tongue:'😛'}[v]},draft.face===v,null,()=>setD('face',v))));
    box.append(grp('Glasses'));O.glasses.forEach(([v,n])=>box.append(card(n,{emoji:v==='none'?'🚫':'👓'},draft.glasses===v,null,()=>setD('glasses',v))));
    box.append(grp('Shoes'));O.shoes.forEach(c=>box.append(card('',{color:c},draft.shoes===c,null,()=>setD('shoes',c))));
  }else if(tab==='ugc')renderUgc(box);else if(tab==='mine')renderMine(box);else{
    for(const it of AV.ITEMS[tab])box.append(card(it.name,{color:it.color,emoji:it.emoji&&tab==='hat'?it.emoji:null},draft[tab]===it.id,owns(it)?(it.price?true:0):it.price,()=>setD(tab,it.id)));
    const mineUgc=ugcOwnedList().filter(u=>u.cat===tab);if(mineUgc.length){box.append(grp('Your player-made items'));for(const u of mineUgc)box.append(ugcCard(u));}
  }}
function unowned(){return ['shirt','pants','hat'].map(c=>typeof draft[c]==='object'?draft[c]:AV.itemById(c,draft[c])).filter(it=>it&&!owns(it));}
function renderFoot(){const u=unowned();const cost=u.reduce((a,b)=>a+b.price,0);const nb=(profile&&profile.nb)|0;
  const msg=$('avMsg');msg.textContent='';
  if(cost){msg.append('Trying on: '+u.map(i=>i.name).join(', ')+' · ');const s=document.createElement('span');s.innerHTML='<span class="nb" style="width:20px;height:20px;font-size:12px;vertical-align:middle">N</span> ';s.append(String(cost));msg.append(s);
    $('avSave').textContent=nb>=cost?'Buy & Save':'Need more N Bucks';$('avSave').disabled=nb<cost;
    if(nb<cost)msg.append(' · Play games to earn 1 N Buck every minute!');}
  else{$('avSave').textContent='Save';$('avSave').disabled=false;}}
$('avSave').onclick=async()=>{const u=unowned(),cost=u.reduce((a,b)=>a+b.price,0);$('avSave').disabled=true;
  if(DEMO){profile.nb-=cost;profile.inv=(profile.inv||[]).concat(u.map(i=>i.ugc?'ugc:'+i.ugc:i.id));profile.av=Object.assign({},draft);renderHome();closeAvatar();toast(cost?'Bought and saved!':'Avatar saved!');return;}
  if(DEMO){}
  try{await F.runTransaction(db,async tx=>{const s=await tx.get(userRef);const d=s.data()||{};const nb=d.nb|0;const inv=d.inv||[];
      const need=u.filter(i=>!inv.includes(i.ugc?'ugc:'+i.ugc:i.id));const ug=need.filter(i=>i.ugc);const docs=[];
      for(const i of ug){const r=F.doc(db,'ugc',i.ugc);const sd=await tx.get(r);if(!sd.exists())throw new Error('gone');docs.push({i,r,d:sd.data()});}
      const c=need.filter(i=>!i.ugc).reduce((a,b)=>a+b.price,0)+docs.reduce((a,b)=>a+(b.d.price|0),0);if(nb<c)throw new Error('poor');
      tx.set(userRef,{nb:nb-c,inv:inv.concat(need.map(i=>i.ugc?'ugc:'+i.ugc:i.id)),av:Object.assign({},draft)},{merge:true});
      for(const x of docs){tx.update(x.r,{sales:F.increment(1)});const cut=Math.floor((x.d.price|0)/2);if(cut>0&&x.d.creator!==user.uid)tx.set(F.doc(F.collection(db,'sales')),{seller:x.d.creator,buyer:user.uid,item:x.i.ugc,name:x.d.name,amount:cut,t:Date.now()});}});
    closeAvatar();toast(cost?'Bought and saved!':'Avatar saved!');}
  catch(e){toast(e.message==='poor'?'Not enough N Bucks yet.':e.message==='gone'?'That player-made item was removed.':'Couldn\'t save. Check your internet.');renderFoot();}};
$('avReset').onclick=()=>{draft=AV.cleanAv(profile&&profile.av);stg.set(draft);renderItems();renderFoot();};
$('avClose').onclick=closeAvatar;$('hAva').onclick=openAvatar;$('hAvatarBtn').onclick=openAvatar;

// ---------- player-made items ----------
let ugcList=null,ugcSort='new',ugcCat='all',ugcLoading=false,mineList=null;const ugcById={};
function specOf(d,id){return {ugc:id,cat:d.cat,shape:d.shape||null,color:d.color,img:d.img,name:d.name,price:d.price|0,by:d.creatorName||'Player'};}
function ugcOwnedList(){const inv=(profile&&profile.inv)||[];return inv.filter(x=>x.startsWith('ugc:')).map(x=>ugcById[x.slice(4)]).filter(Boolean);}
async function loadUgc(force){if(ugcLoading||(ugcList&&!force))return;ugcLoading=true;
  try{if(DEMO){ugcList=DEMO_UGC.slice();}else{const q=F.query(F.collection(db,'ugc'),F.orderBy(ugcSort==='top'?'sales':'created','desc'),F.limit(60));const r=await F.getDocs(q);ugcList=[];r.forEach(d=>{const s=specOf(d.data(),d.id);s.sales=d.data().sales|0;ugcById[d.id]=s;ugcList.push(s);});
      const inv=((profile&&profile.inv)||[]).filter(x=>x.startsWith('ugc:')).map(x=>x.slice(4)).filter(id=>!ugcById[id]).slice(0,30);
      await Promise.all(inv.map(id=>F.getDoc(F.doc(db,'ugc',id)).then(d=>{if(d.exists()){const s=specOf(d.data(),d.id);s.sales=d.data().sales|0;ugcById[d.id]=s;}}).catch(()=>{})));}}
  catch(e){ugcList=[];toast('Couldn\'t load player-made items. (Did you update the Firestore rules?)');}
  ugcLoading=false;if(!$('avModal').hidden)renderItems();}
function ugcCard(u){const b=document.createElement('button');b.className='it'+(sameItem(draft[u.cat],u)?' on':'');const sw=document.createElement('div');sw.className='ugcsw';
  sw.style.backgroundColor='#'+((u.color>>>0).toString(16).padStart(6,'0'));if(u.img)sw.style.backgroundImage='url('+u.img+')';
  const n=document.createElement('div');n.className='nm';n.textContent=(u.cat==='hat'?((AV.HAT_SHAPES.find(s=>s[0]===u.shape)||['','','🎩'])[2]+' '):'')+u.name;
  const by=document.createElement('div');by.className='by';by.textContent='by '+u.by+(u.sales?' · '+fmt(u.sales)+' sold':'');
  const p=document.createElement('div');p.className='pr';if(owns(u))p.textContent='✔ Owned';else{p.innerHTML='<span class="nb">N</span>';p.append(String(u.price));}
  b.append(sw,n,by,p);b.onclick=()=>{draft[u.cat]=Object.assign({},u);stg.set(draft);renderItems();renderFoot();};return b;}
function renderUgc(box){const ch=document.createElement('div');ch.className='chips';
  for(const [v,n] of [['all','All'],['shirt','Shirts'],['pants','Pants'],['hat','Accessories']]){const c=document.createElement('button');c.className='chip'+(ugcCat===v?' on':'');c.textContent=n;c.onclick=()=>{ugcCat=v;renderItems();};ch.append(c);}
  for(const [v,n] of [['new','🆕 Newest'],['top','🔥 Best selling']]){const c=document.createElement('button');c.className='chip'+(ugcSort===v?' on':'');c.textContent=n;c.onclick=()=>{ugcSort=v;ugcList=null;loadUgc(true);renderItems();};ch.append(c);}
  box.append(ch);if(!ugcList){box.append(grp('Loading…'));loadUgc();return;}
  const l=ugcList.filter(u=>ugcCat==='all'||u.cat===ugcCat);if(!l.length){const e=document.createElement('div');e.className='empty';e.style.gridColumn='1/-1';e.textContent='No player-made items yet. Be the first. Open 🎨 Create!';box.append(e);return;}
  for(const u of l)box.append(ugcCard(u));}
async function loadMine(){if(DEMO){mineList=DEMO_UGC.filter(u=>u.mine);return;}try{const r=await F.getDocs(F.query(F.collection(db,'ugc'),F.where('creator','==',user.uid)));mineList=[];r.forEach(d=>{const s=specOf(d.data(),d.id);s.sales=d.data().sales|0;ugcById[d.id]=s;mineList.push(s);});mineList.sort((a,b)=>b.sales-a.sales);}catch(e){mineList=[];}}
function renderMine(box){const add=document.createElement('button');add.className='bigAdd';add.textContent='＋ Make a new item  ·  10 N Bucks';add.onclick=()=>openCreator();box.append(add);
  if(!mineList){box.append(grp('Loading your items…'));loadMine().then(()=>{if(tab==='mine')renderItems();});return;}
  const earned=mineList.reduce((a,u)=>a+u.sales*Math.floor(u.price/2),0);box.append(grp(mineList.length?'Your items · '+mineList.reduce((a,u)=>a+u.sales,0)+' sold · earned '+earned+' N Bucks':'You haven\'t made anything yet'));
  for(const u of mineList)box.append(ugcCard(u));}
async function claimSales(){if(DEMO||!user)return;try{const r=await F.getDocs(F.query(F.collection(db,'sales'),F.where('seller','==',user.uid)));let tot=0,n=0;
    for(const d of r.docs){try{await F.runTransaction(db,async tx=>{const s=await tx.get(d.ref);if(!s.exists())return;tx.delete(d.ref);tx.set(userRef,{nb:F.increment(s.data().amount|0)},{merge:true});tot+=s.data().amount|0;n++;});}catch(e){}}
    if(tot)toast('💰 You sold '+n+' item'+(n>1?'s':'')+' and earned '+tot+' N Bucks!');}catch(e){}}
const DEMO_UGC=[];

// ---------- creator studio ----------
let crType='shirt',crShape='cap',crTool='brush',crCol='#ffd23f',crBase=0xffffff,crStg=null,crUndo=[],crGuideOn=true,crSticker='⭐',crPrev=0;
const PAL=['#15141c','#ffffff','#e23b3b','#ff8a1f','#ffd23f','#39d98a','#2fb5ff','#2f6bff','#7b4bd6','#ff6fa8','#8a5a2b','#9aa0ab'];
const BASES=[0xffffff,0x26282e,0xd93636,0xf5c518,0x2e9e5b,0x2f6bff,0x7b4bd6,0xff6fa8,0x34435f,0xc8b48a];
const STK=['⭐','❤️','🔥','⚡','😎','👑','💎','🌴','🏀','⚽','🎮','💯','🌈','☠️','🍕','🐶'];
const pc=()=>$('paint'),px=()=>pc().getContext('2d');
function drawGuide(){const g=$('guide').getContext('2d');g.clearRect(0,0,512,256);if(!crGuideOn)return;g.strokeStyle='rgba(20,20,30,.55)';g.fillStyle='rgba(20,20,30,.45)';g.lineWidth=2;g.setLineDash([8,6]);g.font='bold 22px Fredoka, Arial';g.textAlign='center';
  if(crType==='shirt'){g.beginPath();g.moveTo(256,0);g.lineTo(256,256);g.stroke();g.fillText('FRONT',128,26);g.fillText('BACK',384,26);g.beginPath();g.arc(128,0,34,0,Math.PI);g.stroke();g.beginPath();g.arc(384,0,34,0,Math.PI);g.stroke();
    g.font='14px Fredoka, Arial';g.fillText('chest',128,110);g.fillText('belly',128,190);g.fillText('your name / number',384,128);}
  else if(crType==='pants'){g.beginPath();g.moveTo(128,0);g.lineTo(128,256);g.moveTo(384,0);g.lineTo(384,256);g.stroke();g.fillText('FRONT',256,26);g.fillText('SIDE',64,26);g.fillText('SIDE',448,26);g.fillText('BACK',22,140);g.fillText('BACK',490,140);
    g.font='14px Fredoka, Arial';g.fillText('wraps around each leg · top = hips, bottom = knees',256,240);}
  else{g.beginPath();g.moveTo(128,0);g.lineTo(128,256);g.moveTo(384,0);g.lineTo(384,256);g.stroke();g.fillText('FRONT',256,26);g.fillText('SIDE',64,26);g.fillText('SIDE',448,26);
    g.font='14px Fredoka, Arial';g.fillText(crShape==='cap'||crShape==='beanie'?'top of the picture = top of the hat':'wraps around the hat',256,240);}
  g.setLineDash([]);}
function templatePNG(){const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');x.fillStyle='#ffffff';x.fillRect(0,0,512,256);x.drawImage($('guide'),0,0);return c.toDataURL('image/png');}
function crSpec(){const img=exportImg();return {ugc:'preview',cat:crType==='acc'?'hat':crType,shape:crType==='acc'?crShape:null,color:crBase,img,name:'Preview',price:0};}
function exportImg(){const c=document.createElement('canvas');c.width=512;c.height=256;c.getContext('2d').drawImage(pc(),0,0);let u=c.toDataURL('image/webp',0.85);if(!u.startsWith('data:image/webp')||u.length>400000){c.width=384;c.height=192;c.getContext('2d').drawImage(pc(),0,0,384,192);u=c.toDataURL('image/png');}return u;}
function crRefresh(){clearTimeout(crPrev);crPrev=setTimeout(()=>{if(!crStg)return;const s=crSpec();const av=Object.assign({},AV.cleanAv(profile&&profile.av));av[s.cat]=s;crStg.set(av);},120);}
function renderCr(){const t=$('crTypes');t.innerHTML='';for(const [v,n] of [['shirt','👕 Shirt'],['pants','👖 Pants'],['acc','🎩 Accessory']]){const b=document.createElement('button');b.className='tab'+(crType===v?' on':'');b.textContent=n;b.onclick=()=>{crType=v;renderCr();drawGuide();crRefresh();};t.append(b);}
  const sh=$('crShapes');sh.innerHTML='';sh.hidden=crType!=='acc';for(const [v,n,e] of AV.HAT_SHAPES){const b=document.createElement('button');b.className='tool'+(crShape===v?' on':'');b.textContent=e+' '+n;b.onclick=()=>{crShape=v;renderCr();drawGuide();crRefresh();};sh.append(b);}
  const cs=$('crCols');cs.innerHTML='';for(const c of PAL){const b=document.createElement('button');b.className='col'+(crCol===c?' on':'');b.style.background=c;b.onclick=()=>{crCol=c;$('crColor').value=c;renderCr();};cs.append(b);}
  const bs=$('crBase');bs.innerHTML='';for(const c of BASES){const b=document.createElement('button');b.className='col'+(crBase===c?' on':'');b.style.background=hex(c);b.onclick=()=>{crBase=c;renderCr();crRefresh();};bs.append(b);}
  for(const b of document.querySelectorAll('[data-tool]'))b.classList.toggle('on',b.dataset.tool===crTool);$('crGuideT').classList.toggle('on',crGuideOn);
  const st=$('crStickers');st.hidden=crTool!=='sticker';st.innerHTML='';for(const s of STK){const b=document.createElement('button');b.className='tool'+(crSticker===s?' on':'');b.textContent=s;b.onclick=()=>{crSticker=s;renderCr();};st.append(b);}
  $('paintWrap').style.backgroundColor=hex(crBase);$('paintWrap').style.backgroundImage='none';}
function openCreator(){$('crModal').hidden=false;$('crErr').textContent='';if(!crStg)crStg=AV.stage($('crCanvas3d'));crStg.start();renderCr();drawGuide();crRefresh();}
function closeCreator(){$('crModal').hidden=true;if(crStg)crStg.stop();}
$('crClose').onclick=closeCreator;
function pushUndo(){crUndo.push(px().getImageData(0,0,512,256));if(crUndo.length>25)crUndo.shift();}
function ptOf(e){const r=pc().getBoundingClientRect();return [(e.clientX-r.left)/r.width*512,(e.clientY-r.top)/r.height*256];}
let drawing=null;
pc().addEventListener('pointerdown',e=>{e.preventDefault();const [x,y]=ptOf(e);const c=px();pushUndo();
  if(crTool==='fill'){flood(Math.floor(x),Math.floor(y),crCol);crRefresh();return;}
  if(crTool==='text'){const t=prompt('Text to add (max 14 letters):','');if(!t){crUndo.pop();return;}c.font='bold '+(+$('crSize').value*2+10)+'px Fredoka, Arial';c.textAlign='center';c.textBaseline='middle';c.lineWidth=Math.max(2,+$('crSize').value/4);c.strokeStyle='rgba(0,0,0,.6)';c.strokeText(t.slice(0,14),x,y);c.fillStyle=crCol;c.fillText(t.slice(0,14),x,y);crRefresh();return;}
  if(crTool==='sticker'){c.font=(+$('crSize').value*2+16)+'px serif';c.textAlign='center';c.textBaseline='middle';c.fillText(crSticker,x,y);crRefresh();return;}
  drawing=[x,y];pc().setPointerCapture(e.pointerId);stroke(x,y,x,y);});
pc().addEventListener('pointermove',e=>{if(!drawing)return;const [x,y]=ptOf(e);stroke(drawing[0],drawing[1],x,y);drawing=[x,y];});
const endDraw=()=>{if(drawing){drawing=null;crRefresh();}};pc().addEventListener('pointerup',endDraw);pc().addEventListener('pointercancel',endDraw);
function stroke(a,b,x,y){const c=px();c.globalCompositeOperation=crTool==='erase'?'destination-out':'source-over';c.strokeStyle=crCol;c.lineWidth=+$('crSize').value;c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke();c.globalCompositeOperation='source-over';}
function flood(sx,sy,col){const c=px();const im=c.getImageData(0,0,512,256),d=im.data;const i0=(sy*512+sx)*4;const t=[d[i0],d[i0+1],d[i0+2],d[i0+3]];
  const n=parseInt(col.slice(1),16),f=[n>>16&255,n>>8&255,n&255,255];if(t.every((v,k)=>Math.abs(v-f[k])<4))return;const st=[sx,sy];const seen=new Uint8Array(512*256);
  const m=(i)=>Math.abs(d[i]-t[0])+Math.abs(d[i+1]-t[1])+Math.abs(d[i+2]-t[2])+Math.abs(d[i+3]-t[3])<60;
  while(st.length){const y=st.pop(),x=st.pop();if(x<0||y<0||x>=512||y>=256)continue;const p=y*512+x;if(seen[p])continue;seen[p]=1;const i=p*4;if(!m(i))continue;d[i]=f[0];d[i+1]=f[1];d[i+2]=f[2];d[i+3]=255;st.push(x+1,y,x-1,y,x,y+1,x,y-1);}
  c.putImageData(im,0,0);}
for(const b of document.querySelectorAll('[data-tool]'))b.onclick=()=>{crTool=b.dataset.tool;renderCr();};
$('crColor').oninput=()=>{crCol=$('crColor').value;renderCr();};
$('crUndo').onclick=()=>{const u=crUndo.pop();if(u){px().putImageData(u,0,0);crRefresh();}};
$('crClear').onclick=()=>{pushUndo();px().clearRect(0,0,512,256);crRefresh();};
$('crGuideT').onclick=()=>{crGuideOn=!crGuideOn;drawGuide();renderCr();};
$('crDl').onclick=()=>{const wasOn=crGuideOn;crGuideOn=true;drawGuide();const a=document.createElement('a');a.href=templatePNG();a.download='nelvin-'+(crType==='acc'?crShape:crType)+'-template.png';a.click();crGuideOn=wasOn;drawGuide();};
$('crUp').onchange=()=>{const f=$('crUp').files[0];if(!f)return;const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{pushUndo();const c=px();c.clearRect(0,0,512,256);c.drawImage(im,0,0,512,256);crRefresh();};im.src=r.result;};r.readAsDataURL(f);$('crUp').value='';};
function confirmBox(t,m,yes,fn){$('cfT').textContent=t;$('cfM').textContent=m;$('cfYes').textContent=yes||'Yes';$('cfModal').hidden=false;$('cfYes').onclick=()=>{$('cfModal').hidden=true;$('cfYes').onclick=null;fn();};}
$('cfNo').onclick=()=>{$('cfModal').hidden=true;$('cfYes').onclick=null;};
$('crPub').onclick=()=>{const name=$('crName').value.trim();const price=Math.round(+$('crPrice').value);
  if(name.length<2)return void($('crErr').textContent='Give your item a name.');if(!(price>=2&&price<=100))return void($('crErr').textContent='Price must be 2–100 N Bucks.');
  if(((profile&&profile.nb)|0)<10)return void($('crErr').textContent='You need 10 N Bucks to publish. Play games to earn more!');
  $('crErr').textContent='';const kind=crType==='acc'?(AV.HAT_SHAPES.find(s=>s[0]===crShape)||[])[1]:crType==='shirt'?'shirt':'pants';
  confirmBox('Are you sure?','Publish "'+name+'" ('+kind+') for '+price+' N Bucks each? Making it costs 10 N Bucks.','Publish',()=>publish(name,price));};
async function publish(name,price){const img=exportImg();const cat=crType==='acc'?'hat':crType;const data={cat,shape:cat==='hat'?crShape:null,color:crBase,img,name,price,creator:user?user.uid:'demo',creatorName:(profile&&profile.name)||'Player',sales:0};
  $('crPub').disabled=true;
  if(DEMO){const id='d'+Date.now();const s=specOf(data,id);s.sales=0;s.mine=true;DEMO_UGC.unshift(s);ugcById[id]=s;profile.nb-=10;profile.inv=(profile.inv||[]).concat(['ugc:'+id]);ugcList=null;mineList=null;renderHome();}
  else try{const ref=F.doc(F.collection(db,'ugc'));await F.runTransaction(db,async tx=>{const s=await tx.get(userRef);const d=s.data()||{};if((d.nb|0)<10)throw new Error('poor');
        tx.set(ref,Object.assign({},data,{created:F.serverTimestamp()}));tx.set(userRef,{nb:(d.nb|0)-10,inv:(d.inv||[]).concat(['ugc:'+ref.id])},{merge:true});});
      const s=specOf(data,ref.id);s.sales=0;ugcById[ref.id]=s;ugcList=null;mineList=null;}
    catch(e){$('crPub').disabled=false;$('crErr').textContent=e.message==='poor'?'You need 10 N Bucks to publish.':'Couldn\'t publish. (Did you update the Firestore rules?)';return;}
  $('crPub').disabled=false;closeCreator();px().clearRect(0,0,512,256);crUndo=[];$('crName').value='';toast('🎉 "'+name+'" is published! Find it in Player Made.');
  if(!$('avModal').hidden){tab='mine';renderTabs();renderItems();}}

// ---------- suggestions ----------
$('hIdea').onclick=()=>{$('sgModal').hidden=false;$('sgName').textContent=(profile&&profile.name)||'you';$('sgMsg').textContent='';$('sgMsg').style.color='';setTimeout(()=>$('sgText').focus(),50);};
$('sgClose').onclick=()=>{$('sgModal').hidden=true;};
$('sgSend').onclick=async()=>{const t=$('sgText').value.trim();if(t.length<10){$('sgMsg').style.color='#ff6b6b';$('sgMsg').textContent='Tell us a little more (10+ letters).';return;}
  $('sgSend').disabled=true;
  try{if(!DEMO)await F.addDoc(F.collection(db,'suggestions'),{uid:user.uid,name:(profile&&profile.name)||'Player',text:t.slice(0,600),t:Date.now()});
    $('sgText').value='';$('sgMsg').style.color='#39d98a';$('sgMsg').textContent='Thanks! Your suggestion was sent. 🎉';}
  catch(e){$('sgMsg').style.color='#ff6b6b';$('sgMsg').textContent='Couldn\'t send. (Did you update the Firestore rules?)';}
  $('sgSend').disabled=false;};
// ---------- settings ----------
function openSettings(){$('setModal').hidden=false;renderThemes();const u=user;const un=u?usernameOf(u):'demo';
  const pw=DEMO||!!(u&&u.providerData&&u.providerData.some(p=>p.providerId==='password'));
  $('sAcct').textContent=un?'Username: '+un:pw?'Email: '+(u&&u.email||''):'Signed in with Google'+(u&&u.email?' ('+u.email+')':'');
  $('sName').value=(profile&&profile.name)||'';$('sNameErr').textContent='';$('sPwErr').textContent='';$('sPw0').value='';$('sPw1').value='';$('sPw2').value='';
  $('sPwBox').hidden=!pw;}
$('hGear').onclick=openSettings;$('setClose').onclick=()=>{$('setModal').hidden=true;};
$('sNameGo').onclick=async()=>{const n=$('sName').value.trim();if(n.length<1||n.length>20)return void($('sNameErr').textContent='1–20 characters.');
  if(await saveProfile({name:n})){$('sNameErr').textContent='';toast('Name saved!');}};
$('sPwGo').onclick=async()=>{const a=$('sPw0').value,b=$('sPw1').value;if(!a)return void($('sPwErr').textContent='Type your current password first.');if(b.length<6)return void($('sPwErr').textContent='New password needs at least 6 characters.');
  if(b!==$('sPw2').value)return void($('sPwErr').textContent='The two new passwords don\'t match.');if(a===b)return void($('sPwErr').textContent='That\'s the same as your current password.');
  if(DEMO)return toast('Demo mode');
  try{const cred=Au.EmailAuthProvider.credential(user.email,a);await Au.reauthenticateWithCredential(user,cred);await Au.updatePassword(user,b);
    $('sPw0').value='';$('sPw1').value='';$('sPw2').value='';$('sPwErr').textContent='';toast('Password changed!');}
  catch(e){$('sPwErr').textContent=(e.code==='auth/invalid-credential'||e.code==='auth/wrong-password')?'Current password is wrong.':msgOf(e);}};
$('sOut').onclick=async()=>{$('setModal').hidden=true;if(DEMO){show('auth');setAuthView('choose');return;}try{await Au.signOut(auth);}catch(e){}};
for(const m of ['gmModal','crModal','cfModal','sgModal'])$(m).addEventListener('click',e=>{if(e.target.id===m)$(m).hidden=true;});
for(const m of ['avModal','setModal'])$(m).addEventListener('click',e=>{if(e.target.id===m){if(m==='avModal')closeAvatar();else $(m).hidden=true;}});
addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('cfModal').hidden){$('cfModal').hidden=true;return;}if(!$('crModal').hidden){closeCreator();return;}closeAvatar();$('setModal').hidden=true;$('gmModal').hidden=true;}});

// ---------- start ----------
if(DEMO){profile={name:'Nelvin',nb:14,inv:['tee_red'],av:AV.DEFAULT_AV,recent:[{id:'surfers',t:1}],theme:themeNow};show('home');renderHome();
  if(new URLSearchParams(location.search).get('demo')==='auth'){show('auth');setAuthView('choose');}}
else initFirebase().catch(()=>{show('auth');$('aChoose').hidden=false;toast('Couldn\'t connect. Check your internet and refresh.');});
