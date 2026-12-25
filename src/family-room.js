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
let childLink=false;
const signed=!!(family||invitation||viewer||shared)&&fragment!==incoming;
function clean(){history.replaceState(null,'',location.pathname+location.search+fragment)}
async function home(){
  let timer;
  try{
    return await Promise.race([
      fetch('/api/home',{mode:'same-origin',credentials:'same-origin',cache:'no-store',redirect:'error'})
        .then(r=>{if(!r.ok)throw Error();return r.json()}),
      new Promise((_,fail)=>{timer=setTimeout(fail,4500)})
    ])
  }finally{clearTimeout(timer)}
}
// Viewer and family cookies have distinct privileges. A signed player
// bookmark still works after that same browser was used to watch.
export async function findHome(){
  const saved=read(homeKey);
  let room=saved?.room;
  if(location.protocol==='https:'){
    let data;
    try{data=await home()}catch{return false}
    if(data.viewer){
      if(signed&&viewer!==data.room){
        const r=await fetch('/api/family',{method:'POST',credentials:'same-origin',mode:'same-origin',
          referrerPolicy:'origin',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({ticket:incoming.slice(1)})});
        if(!r.ok)return false;
        data=await home()
      }
      if(data.viewer){family=null;viewer=data.room}
    }
    room=data.room
  }
  if(signed&&!shared)clean();
  // Whoever plays on the same site is in the same yard. A computer at home that
  // serves the game has one for everybody, a site without a room one per link.
  if(!yard.home){
    const own=read(yardKey);
    yard.home=code.test(room||'')&&location.protocol==='https:'?room:location.protocol!=='https:'?'0123456789abcdef'.repeat(2):code.test(own||'')?own:token()
  }
  if(location.protocol==='https:')write(yardKey,yard.home);
  if(viewer||invitation)return;
  if(!family){
    if(!code.test(room||''))return;
    const role=saved?.room===room&&saved.role==='lili'?'lili':'winter';
    family=['',role,room];yard.first=true
  }
  if(query.get('play')!=='1'){
    childLink=family[1]==='lili';
    write(homeKey,{role:family[1],room:family[2]});
    if(query.has('watch'))viewer=family[2]
  }
}
// The page was thrown away in the middle of a game for two. The other one still waits.
export function interrupted(){
  const q=family&&read('lili.hall.'+family[2]+'.'+(family[1]==='winter'?'cat':'dog'));
  return !!(q&&q.game&&Date.now()-q.at<90000)
}
export function changeSeat(){
  family[1]=family[1]==='lili'?'winter':'lili';
  const [,role,room]=family;
  write(homeKey,{role,room});
  // The one link of the family stays in the address: it opens the yard next time too.
  if(!shared)history.replaceState(null,'',location.pathname+'#'+role+'='+room)
}
const labels={cat:'Винтер',dog:'Лили'};
const games={hide:'Прятки',race:'Догонялки',walk:'Прогулка'};
const states={menu:'В меню',away:'Окно свёрнуто',ready:'Ждёт тебя',play:'В игре',gone:'Ещё не здесь',here:'Это ты'};
const tab=token();
const active=x=>x==='ready'||x==='play';

// One active seat per role. Observer tabs never join and never evict a player.
// Only an explicit tap can hand a seat to another tab in the same browser.
export function makeHall(onTransfer,saveGame){
  let observer,room,role,other,peer,key,mode,data,stage='',timer,owned=false,otherMenu=false,auto;
  const activeTab=()=>{
    const seat=read(key);
    return seat&&code.test(seat.peer)&&seat.tab!==tab&&Date.now()-seat.at<90000?seat:null
  };
  function show(){
    if(!stage)return;
    const mine=activeTab(),waiting=stage==='waiting',partner=data?.[other];
    const again=role==='dog'&&childLink;
    const another=!!(mine&&!mine.asleep)||!!data?.mine;
    const full=!waiting&&data?.cat==='play'&&data?.dog==='play';
    $('spectate').hidden=waiting||!(full||partner==='ready'||active(data?.[role]));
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
      if(another)info=who+' уже в другой вкладке. Можно продолжить здесь.';
      else if(busy)info=who+' уже на другом устройстве. Выбери другого зверька.';
      else if(second)info='Это меню уже открыто в другой вкладке. Можешь играть здесь.';
      else if(partner==='ready')info=friend+' ждёт тебя!'+(role==='dog'?' Играем в «'+games[data.mode]+'».':'');
      else if(partner==='menu')info=friend+' уже в меню!';
      else if(partner==='away')info=friend+' откроет игру и увидит тебя.';
      else if(data===null)info='Проверяю связь…';
      if(full&&!another&&!again)info='Оба уже играют. Можно посмотреть!';
      if(kid){
        info=another||busy?'Нажми, чтобы продолжить игру здесь.':
          partner==='ready'?'Винтер ждёт тебя!':partner==='menu'?'Винтер уже здесь!':'';
      }
      button.disabled=busy&&!again;
      button.textContent=another?'Продолжить здесь':busy?'Место занято':partner==='ready'?'Начать вместе!':
        (role==='cat'?'Играть за Винтера':'Играть за Лили');
      if(kid&&(another||busy))button.textContent='Продолжить здесь';
      $('panel').classList.toggle('transferring',another||busy);
      $('variants').hidden=role==='dog'||busy||another;
      $('rules').hidden=busy||another||kid&&partner==='ready';
      if(!kid&&another&&mine?.mode)info=who+' · '+games[mine.mode]+' в другой вкладке. Перенести игру сюда?'
    }else if(partner==='menu')info=friend+' выбирает игру';
    else if(partner==='away')info='У второго игрока свёрнута игра';
    note.hidden=!info;
    if(note.textContent!==info)note.textContent=info;
    const caption=waiting?'Ждём '+(role==='cat'?'Лили':'Винтера'):another?'В другой вкладке':
      partner==='ready'?friend+' ждёт!':who+' · Семейная комната';
    document.title=caption+' · Лили дома'
  }
  function stopWatching(){
    observer?.disconnect();observer=null;stage='';auto=null;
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
    observer=watchHall({room,role,peer,mode},msg=>{
      data=msg;
      if(msg&&stage==='menu'&&msg[role]==='here'){
        // Closing a window can skip pagehide. An abandoned local marker
        // must not block the explicit second-window shortcut.
        const old=activeTab();
        if(old&&!old.asleep&&Date.now()-old.at>2200)try{localStorage.removeItem(key)}catch{}
        if(auto){const fn=auto;auto=null;fn();return}
      }
      if(msg)auto=null;
      show()
    });
    show()
  }
  function open(game){
    if(!family)return;
    room=family[2];mode=game;
    role=family[1]==='winter'?'cat':'dog';other=role==='cat'?'dog':'cat';
    key='lili.hall.'+room+'.'+role;
    const seat=activeTab();
    peer=seat?.peer||token();
    data=undefined;otherMenu=false;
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
  function close(){
    if(stage==='menu')write(key+'.left',tab);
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
  return {open,claim,select,playing,close,save,waiting(){if(owned)startWatch(true)},
    owns(){const current=read(key);return owned&&(!current||current.tab===tab)},
    paired:stopWatching,autoJoin(fn){if(activeTab())auto=fn;else fn()}}
}
