import {setClock} from './calendar.js';
import {localGallery} from './home/art-archive.js';
import {token} from './duo-link.js';
import {watchHall} from './hall-link.js';
import {title} from './own.js';

const $=id=>document.getElementById(id);
document.title=title;
const query=new URLSearchParams(location.search);
const code=/^[a-f0-9]{32}$/;
const read=key=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}};
function write(key,data){try{localStorage.setItem(key,JSON.stringify(data));return true}catch{return false}}
const homeKey='lili.family.home',yardKey='lili.family.yard';
const incoming=location.hash;
const fragment=incoming.replace(/\.(?:\d{10}\.)?[a-f0-9]{32}$/,'');
export const invitation=/^#duo=([a-f0-9]{32})(&hide)?$/.exec(fragment);
export let family=/^#(winter|lili)=([a-f0-9]{32})$/.exec(fragment);
export let viewer=/^#watch=([a-f0-9]{32})$/.exec(fragment)?.[1]||'';
// `#yard=` is the one permanent link of the family. It stays in the address with its
// signature: people copy it from there and put it on the home screen.
const shared=/^#yard=([a-f0-9]{32})$/.exec(fragment);
export const yard={home:shared?shared[1]:'',linked:!!shared};
// The address after a tap on the other pet looks like a personal link and is none.
const picked='picked';
let childLink=false;
export let artFamily=false;
const signed=!!(family||invitation||viewer||shared)&&fragment!==incoming;
function clean(){history.replaceState(null,'',location.pathname+location.search+fragment)}
async function home(){
  let timer;
  try{
    return await Promise.race([
      fetch('/api/home',{mode:'same-origin',credentials:'same-origin',cache:'no-store',redirect:'error'})
        .then(async r=>{
          if(!r.ok)throw Error();
          setClock(Date.parse(r.headers.get('date')));
          return {data:await r.json(),canDraw:r.headers.get('X-Lili-Art')==='1'}
        }),
      new Promise((_,fail)=>{timer=setTimeout(fail,4500)})
    ])
  }finally{clearTimeout(timer)}
}
// Viewer and family cookies have distinct privileges. A signed player
// bookmark still works after that same browser was used to watch.
export async function findHome(){
  const saved=read(homeKey);
  let room=saved?.room;
  let canDraw=['127.0.0.1','localhost','[::1]'].includes(location.hostname);
  if(location.protocol==='https:'){
    let data;
    try{({data,canDraw}=await home())}catch{return false}
    if(data.viewer){
      if(signed&&viewer!==data.room){
        const r=await fetch('/api/family',{method:'POST',credentials:'same-origin',mode:'same-origin',
          referrerPolicy:'origin',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({ticket:incoming.slice(1)})});
        if(!r.ok)return false;
        ({data,canDraw}=await home())
      }
      if(data.viewer){family=null;viewer=data.room}
    }
    room=data.room
  }
  // Never mix private drafts with the cache of a spectator, a trial or a different invitation.
  artFamily=canDraw&&!viewer&&!query.has('watch')&&!invitation&&
    (location.protocol!=='https:'||(!shared||shared[1]===room)&&(!family||family[2]===room));
  if(artFamily&&location.protocol==='http:')artFamily=await localGallery(shared?shared[1]:family&&family[2]);
  if(signed&&!shared)clean();
  // Whoever plays on the same site is in the same yard. A computer at home that
  // serves the game has one for everybody, a site without a room one per link.
  if(!yard.home){
    const own=read(yardKey);
    yard.home=code.test(room||'')&&location.protocol==='https:'?room:location.protocol!=='https:'?'0123456789abcdef'.repeat(2):code.test(own||'')?own:token()
  }
  if(location.protocol==='https:')write(yardKey,yard.home);
  if(viewer||invitation)return;
  // Her own link goes on where she is now, also over from another device. Whoever has only been Lili here
  // before is not her: the one who plays her at this moment would be thrown out.
  // Nor does such an address lead past «Кто играет?».
  if(history.state===picked)yard.first=true;
  if(query.get('play')!=='1')childLink=!!family&&family[1]==='lili'&&history.state!==picked;
  if(!family){
    if(!code.test(room||''))return;
    const role=saved?.room===room&&saved.role==='lili'?'lili':'winter';
    family=['',role,room];yard.first=true
  }
  if(query.get('play')!=='1'){
    write(homeKey,{role:family[1],room:family[2]});
    if(query.has('watch'))viewer=family[2]
  }
}
// The page was thrown away in the middle of a game for two. The other one still waits.
const lentKey='lili.seat.lent';
function unfinished(role){
  const q=family&&read('lili.hall.'+family[2]+'.'+(role==='winter'?'cat':'dog'));
  return q&&q.game&&Date.now()-q.at<90000?q.mode:''
}
export function interrupted(){
  if(!family)return '';
  let lent='';
  try{lent=sessionStorage.getItem(lentKey)}catch{}
  if((lent==='winter'||lent==='lili')&&lent!==family[1]&&!unfinished(family[1])&&unfinished(lent))family[1]=lent;
  return unfinished(family[1])
}
// The side that is free, because somebody else has mine: only for this tab. The device begins with its own
// one next time, or two of them would be Lili for ever as soon as both have been her once.
export function lendSeat(role){
  if(family[1]===role)return;
  family[1]=role;
  try{sessionStorage.setItem(lentKey,role)}catch{}
}
// Nobody waits any more for the side that I was lent: the next game begins with my own one.
export function ownSeat(){
  let lent='';
  try{lent=sessionStorage.getItem(lentKey);sessionStorage.removeItem(lentKey)}catch{}
  const saved=read(homeKey);
  if(lent===family[1]&&saved&&saved.room===family[2])family[1]=saved.role==='lili'?'lili':'winter'
}
export function changeSeat(){
  family[1]=family[1]==='lili'?'winter':'lili';
  const [,role,room]=family;
  write(homeKey,{role,room});
  try{sessionStorage.removeItem(lentKey)}catch{}
  // Only an address that names the pet has to name the other one now. The one link of the family stays, and
  // so does the plain address: both open «Кто играет?» next time too.
  if(/^#(winter|lili)=/.test(location.hash))history.replaceState(picked,'',location.pathname+'#'+role+'='+room)
}
// Under the yellow button, and while I wait.
export const visible='Кто нажмёт «Играть вместе», увидит тебя.';
const labels={cat:'Винтер',dog:'Лили'};
const games={hide:'Прятки',race:'Догонялки',walk:'Прогулка'};
const states={menu:'Уже тут',away:'Окно свёрнуто',ready:'Ждёт тебя',play:'В игре',gone:'Ещё не здесь',here:'Это ты'};
const tab=token();
// Every look at the other side costs the shared base about five commands in a second. A page that nobody has
// touched for so long asks no more. Whoever waits keeps his place all the same, and the first touch looks again.
const idle=600000;
const active=x=>x==='ready'||x==='play';
// The last place of this page. The server may still know it for a moment after I have gone.
let last=null,left=0;
export const lastSeat=()=>({peer:last&&last.peer,left});

// One active seat per role. Observer tabs never join and never evict a player.
// Only an explicit tap can hand a seat to another tab in the same browser.
// `onTaken`: another device has my side and the other one is free, so that is mine. Every new device begins
// as Winter, and two of them would look at a place that is taken.
// `onNews`: somebody has come or gone on the other side.
export function makeHall(onTransfer,saveGame,onTaken,onNews){
  let observer,dozes,handled=Date.now(),room,role,other,peer,key,mode,data,stage='',timer,owned=false,otherMenu=false,auto;
  const activeTab=()=>{
    const seat=read(key);
    return seat&&code.test(seat.peer)&&seat.tab!==tab&&Date.now()-seat.at<90000?seat:null
  };
  // Another device has my side. My own other tab has not, and Lili's own link goes on here, see `take`.
  function elsewhere(m){
    const mine=activeTab();
    return active(m[role])&&!m.mine&&!(mine&&!mine.asleep)&&!(role==='dog'&&childLink)
  }
  // A place of mine that no tab holds any more is only a shadow: I have left it a moment ago.
  function tidy(m){
    if(!m||!m.mine||stage!=='menu'||activeTab())return m;
    const real=Object.assign({},m,{mine:0});
    real[role]='here';if(real[other]==='play')real[other]='ready';
    return real
  }
  function show(){
    if(!stage)return;
    onNews();
    const mine=activeTab(),waiting=stage==='waiting',partner=data?.[other];
    const again=role==='dog'&&childLink;
    const another=!!(mine&&!mine.asleep)||!!data?.mine;
    const full=!waiting&&data?.cat==='play'&&data?.dog==='play';
    // Somebody who only waits is not to be looked at but to be joined.
    $('spectate').hidden=waiting||!(full||active(data?.[role]));
    $('spectate').classList.toggle('first',!!full&&!another&&!again);
    $('panel').classList.toggle('watch-first',!!full&&!another&&!again);
    const kid=again&&!waiting;
    $('panel').classList.toggle('kid',kid);
    const busy=active(data?.[role])&&!another&&!waiting;
    const second=otherMenu&&!another&&!busy&&!waiting;
    for(const pet of ['cat','dog']){
      const card=$('seat-'+pet),self=pet===role;
      const state=self&&waiting?'ready':self&&another?(mine?.game?'play':'ready'):data?.[pet];
      card.dataset.status=state||'loading';
      card.setAttribute('aria-pressed',String(self));
      card.disabled=waiting||self;
      const description=full&&!another&&!again?'В игре':self?(waiting?'Готово':another?'В другой вкладке':busy?'Другое устройство':
        second?'Ещё одно окно':'Это ты'):states[state]||'Проверяю…';
      const tag=card.querySelector('small');
      if(tag.textContent!==description)tag.textContent=description
    }
    const who=labels[role],friend=labels[other];
    const note=$('hall-note'),button=$(role==='cat'?'host':'join');
    let info='';
    if(!waiting){
      if(another)info=who+' уже в другой вкладке. Можно играть здесь.';
      else if(second)info='Это меню уже открыто в другой вкладке. Можешь играть здесь.';
      else if(partner==='ready')info=friend+' ждёт тебя!'+(role==='dog'?' Играем в «'+games[data.mode]+'».':'');
      else if(partner==='menu')info=friend+' уже тут!';
      else if(partner==='away')info=friend+' откроет игру и увидит тебя.';
      else if(data===null)info='Проверяю связь…';
      if(full&&!another&&!again)info='Оба уже играют. Можно посмотреть!';
      if(kid){
        info=another||busy?'Нажми, чтобы играть здесь.':
          partner==='ready'?'Винтер ждёт тебя!':partner==='menu'?'Винтер уже тут!':'';
      }
      button.disabled=busy&&!again;
      button.textContent=another?'Играть здесь':partner==='ready'?'Начать вместе!':
        (role==='cat'?'Играть за Винтера':'Играть за Лили');
      if(kid&&(another||busy))button.textContent='Играть здесь';
      $('panel').classList.toggle('transferring',another||busy);
      $('variants').hidden=role==='dog'||busy||another;
      $('rules').hidden=busy||another||role==='dog'&&partner==='ready';
      if(!kid&&another&&mine?.mode)info=who+' · '+games[mine.mode]+' в другой вкладке. Перенести игру сюда?'
    }else if(partner==='gone')info=visible;
    else if(partner==='menu')info=friend+' выбирает игру';
    else if(partner==='away')info='У второго игрока свёрнута игра';
    note.hidden=!info;
    if(note.textContent!==info)note.textContent=info;
    const caption=waiting?'Ждём '+(role==='cat'?'Лили':'Винтера'):another?'В другой вкладке':
      partner==='ready'?friend+' ждёт!':who+' · Догонялки и прятки';
    document.title=caption+' · Лили дома'
  }
  function stopWatching(){
    clearTimeout(dozes);observer?.disconnect();observer=null;stage='';auto=null;
    $('hall').hidden=true;
    $('panel').classList.remove('family','transferring','watch-first','kid');
    $('spectate').hidden=true;
    $('host').disabled=$('join').disabled=$('rules').hidden=false;
    $('viewer-lobby').hidden=$('invite-toggle').hidden=true;
  }
  function startWatch(waiting=false){
    stopWatching();stage=waiting?'waiting':'menu';
    $('hall').hidden=false;$('panel').classList.add('family');
    $('viewer-lobby').hidden=$('invite-toggle').hidden=waiting||role==='dog';
    watch();
    show()
  }
  function touched(){handled=Date.now();watch()}
  // The host cuts the line of whoever waits every few minutes, and the next one begins here again: that is no touch.
  function watch(){
    const left=handled+idle-Date.now();
    if(!stage||left<=0)return;
    clearTimeout(dozes);dozes=setTimeout(()=>{observer?.disconnect();observer=null},left);
    if(!observer)look()
  }
  function look(){
    observer=watchHall({room,role,peer,mode},msg=>{
      data=msg=tidy(msg);
      if(msg&&stage==='menu'&&msg[role]==='here'){
        // Closing a window can skip pagehide. An abandoned local marker
        // must not block the explicit second-window shortcut.
        const old=activeTab();
        if(old&&!old.asleep&&Date.now()-old.at>2200)try{localStorage.removeItem(key)}catch{}
        if(auto){const fn=auto;auto=null;fn();return}
      }
      if(msg)auto=null;
      if(msg&&stage==='menu'&&elsewhere(msg)&&!active(msg[other])){onTaken(msg);return}
      show()
    })
  }
  for(const name of ['touchstart','mousedown','mousemove','keydown'])window.addEventListener(name,touched,{passive:true,capture:true});
  // `seen`: what is known already, so nobody has to look at «Проверяю…». `atOnce`: the place is taken in the same
  // moment, there is nothing to watch.
  function open(game,seen,atOnce){
    if(!family)return;
    room=family[2];mode=game;
    role=family[1]==='winter'?'cat':'dog';other=role==='cat'?'dog':'cat';
    key='lili.hall.'+room+'.'+role;
    const seat=activeTab();
    peer=seat?.peer||(last&&last.room===room&&last.role===role?last.peer:token());
    data=seen;otherMenu=false;
    if(atOnce)return;
    startWatch();
    if(!document.hidden)write(key+'.ping',tab)
  }
  function save(asleep=false){
    if(!owned)return;
    const old=read(key);
    if(old&&old.tab!==tab){transfer();return}
    const game=saveGame();
    write(key,{tab,peer,mode,asleep,at:Date.now(),game:game||old?.game})
  }
  function claim(explicit){
    if(!family)return;
    const old=activeTab();
    if(old){
      peer=old.peer;
      if(!old.asleep||old.game)mode=old.mode
    }
    const take=role==='dog'&&explicit&&(childLink||!!old);
    if(take)peer=token();
    last={room,role,peer};
    stopWatching();
    owned=true;
    write(key,{tab,peer,mode,at:Date.now(),game:old?.game});
    clearInterval(timer);timer=setInterval(save,1200);
    return {peer,mode,game:old?.game,take}
  }
  function select(m){mode=m;observer?.select(m)}
  function playing(m){
    if(!owned)return;
    mode=m;stopWatching();
    document.title=labels[role]+' · '+games[mode]+' · Лили дома';
    save()
  }
  function release(){
    if(!owned)return;
    owned=false;clearInterval(timer);
    if(read(key)?.tab===tab)try{localStorage.removeItem(key)}catch{}
  }
  // Somebody else plays the other one. My own second window does not count.
  function taken(){
    const own=read('lili.hall.'+room+'.'+other);
    return stage==='menu'&&!!data&&active(data[other])&&!(own&&own.tab!==tab&&Date.now()-own.at<90000)
  }
  function close(){
    if(stage==='menu'){left=Date.now();write(key+'.left',tab)}
    release();stopWatching();key=undefined;otherMenu=false;document.title=title
  }
  function transfer(){
    if(!owned)return;
    release();onTransfer()
  }
  window.addEventListener('storage',e=>{
    if(!key||document.hidden)return;
    if(e.key===key){
      if(owned&&read(key)?.tab!==tab)transfer();
      else if(stage)show()
    }else if(stage==='menu'&&e.key===key+'.ping'){
      otherMenu=true;write(key+'.pong',{to:read(e.key),from:tab});show()
    }else if(stage==='menu'&&e.key===key+'.pong'&&read(e.key)?.to?.startsWith(tab)){
      otherMenu=true;show()
    }else if(e.key===key+'.left'&&stage==='menu'){
      otherMenu=false;write(key+'.ping',tab+Date.now());show()
    }
  });
  document.addEventListener('visibilitychange',()=>{
    if(!key)return;
    if(!document.hidden)touched();
    if(document.hidden){
      if(stage==='menu')write(key+'.left',tab);
      if(owned){clearInterval(timer);save(true)}
    }else if(owned){
      save();
      if(owned){clearInterval(timer);timer=setInterval(save,1200)}
    }else if(stage==='menu'){
      otherMenu=false;write(key+'.ping',tab+Date.now());show()
    }
  });
  window.addEventListener('pagehide',()=>{
    if(stage==='menu')write(key+'.left',tab);
    if(owned){clearInterval(timer);save(true)}
  });
  window.addEventListener('pageshow',e=>{if(e.persisted&&key&&owned){save();if(owned&&!document.hidden){clearInterval(timer);timer=setInterval(save,1200)}}});
  // As far as I know nobody is on the other side, and nobody is about to come.
  const lonely=()=>!!stage&&!!data&&!active(data[other])&&data[other]!=='menu';
  return {open,claim,lonely,taken,select,playing,close,save,waiting(){if(owned)startWatch(true)},
    owns(){const current=read(key);return owned&&(!current||current.tab===tab)},
    paired:stopWatching,autoJoin(fn){if(activeTab())auto=fn;else fn()}}
}
