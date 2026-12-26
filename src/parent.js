import {pupil,apply,history,clean,defaults,games,usual} from './study-rules.js';
import {topics,topicOf,many} from './study-topics.js';
import {workOf,together} from './parent-record.js';
// public/parent.html, the page for the grown up: his code, what was solved, what is allowed. No part of the
// game: a bundle of its own. Two doors with the same handles: `shared` is api/parent.js, where the settings
// hold for every device; `here` is this browser alone, on a computer at home, where there is no such base.
// Texts of the sums came over the network: they only ever go in as textContent.
const $=id=>document.getElementById(id),path='/api/parent';
function h(tag,o={},...kids){
  const e=document.createElement(tag);
  for(const k in o)if(k==='on')e.onclick=o.on;else if(k==='text')e.textContent=o.text;else if(k==='cls')e.className=o.cls;else if(o[k]!==undefined)e.setAttribute(k,o[k]);
  for(const kid of kids)if(kid)e.appendChild(typeof kid==='string'?document.createTextNode(kid):kid);
  return e
}
// A sum in a title never breaks in the middle.
const nice=t=>{const [a,b]=t.title.split(': ');return b&&/\d/.test(b)?a+': '+b.replace(/ /g,'\u00a0'):t.title},plain=t=>t.title.split(': ')[0]===t.title||!/\d/.test(t.title)?t.title:t.title.split(': ')[0];
const page=$('page'),show=(...kids)=>{page.innerHTML='';for(const k of kids)if(k)page.appendChild(k);scrollTo(0,0)};

// ---- The two doors. Each answers {ok, why, left, wait, rules, work}
let pass='';
async function post(body){
  let r;try{r=await fetch(path,{method:'POST',credentials:'same-origin',mode:'same-origin',cache:'no-store',redirect:'error',referrerPolicy:'origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})}catch(e){return {why:'gone'}}
  let d={};if(/json/.test(r.headers.get('content-type')||''))try{d=await r.json()}catch(e){}
  if(r.status===401)return {why:'login'};if(r.status===429)return {why:'wait',wait:Number(r.headers.get('retry-after'))||600};
  if(!r.ok)return Object.assign({why:'gone'},d);
  if(d.pass)pass=d.pass;return Object.assign(d,{ok:true})
}
const shared={
  all:true,enter:code=>post({enter:code}),invent:(code,password)=>post(password===undefined?{code}:{code,password}),change:code=>post({code,pass}),
  save:rules=>post({pass,rules}),forget:id=>post({pass,forget:id})
};
const key='lili.3d.parent',tries=5;
const here={
  note:{read(){try{return JSON.parse(localStorage.getItem(key))||{}}catch(e){return {}}},write(v){try{localStorage.setItem(key,JSON.stringify(v))}catch(e){}}},
  // Without https the browser has no slow hash, and a code that lies open would be worse than none.
  able:()=>!!(window.crypto&&crypto.subtle),
  async hash(code,salt){
    const raw=s=>new Uint8Array(s.split('').map(c=>c.charCodeAt(0))),k=await crypto.subtle.importKey('raw',raw(code),{name:'PBKDF2'},false,['deriveBits']);
    const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:raw(salt),iterations:250000,hash:{name:'SHA-256'}},k,256);
    return Array.from(new Uint8Array(bits)).map(b=>('0'+b.toString(16)).slice(-2)).join('')
  },
  inside(){const w=workOf(history(),{id:'00000000',kind:'desk',at:Math.floor(Date.now()/1000)});return {ok:true,rules:pupil().rules,work:Object.keys(w.topics).length||w.sets?[w]:[]}},
  async enter(code){
    const q=here.note.read(),now=Date.now()/1000;if(q.until>now&&q.until<now+3600)return {why:'wait',wait:q.until-now};
    if(q.until){q.until=0;q.n=0}q.n=(q.n||0)+1;if(q.n>=tries)q.until=now+3599;here.note.write(q);
    if(await here.hash(code,q.salt)!==q.hash)return {why:'code',left:Math.max(0,tries-q.n)};
    q.n=q.until=0;here.note.write(q);return here.inside()
  },
  async invent(code){const salt=Array.from(crypto.getRandomValues(new Uint8Array(16))).map(b=>('0'+b.toString(16)).slice(-2)).join('');here.note.write({salt,hash:await here.hash(code,salt)});return here.inside()},
  change:code=>here.invent(code),async save(rules){apply(rules);return {ok:true}}
};
let door=here;

// ---- Four digits with one thumb
const wait4=s=>s>90?Math.ceil(s/60)+' мин.':Math.ceil(s)+' сек.';
let press=null;
function pad(title,text,{done,extra}){
  const say=h('p',{cls:'quiet',role:'status',text}),dots=h('div',{id:'dots','aria-hidden':'true'}),box=h('div',{id:'pad'});let code='',busy=false;
  const draw=()=>{for(let i=0;i<4;i++)dots.children[i].className=i<code.length?'on':''};
  for(let i=0;i<4;i++)dots.appendChild(h('i'));
  press=async k=>{
    if(busy)return;if(k==='back'){code=code.slice(0,-1);draw();return}
    if(code.length>3)return;say.textContent=' ';code+=k;draw();if(code.length<4)return;
    busy=true;const it=code;await new Promise(r=>setTimeout(r,120));
    const wrong=await done(it);busy=false;code='';if(!dots.isConnected&&!document.body.contains(dots))return;draw();
    if(wrong){say.textContent=wrong;dots.className='';void dots.offsetWidth;dots.className='no'}
  };
  for(const k of ['1','2','3','4','5','6','7','8','9','','0','back']){
    const b=k===''?h('button',{cls:'word','aria-hidden':'true',tabindex:'-1',disabled:''}):h('button',{type:'button',cls:k==='back'?'word':'',text:k==='back'?'Стереть':k,on:()=>press(k)});box.appendChild(b)
  }
  show(h('section',{id:'gate'},h('h2',{text:title}),say,dots,box,extra))
}
addEventListener('keydown',e=>{if(!press||!$('pad')||/INPUT/.test(e.target.tagName)||e.metaKey||e.ctrlKey)return;if(/^\d$/.test(e.key))press(e.key);else if(e.key==='Backspace'){e.preventDefault();press('back')}});
// Twice the same, then `use(code)` says {ok} or {why}.
function invent(use,back){
  const again=back?h('button',{cls:'link',text:'Не менять',on:back}):null;
  pad('Придумай код','Четыре цифры, чтобы ребёнок не попал сюда случайно.',{extra:again,done:async first=>{
    pad('Ещё раз','Тот же код, чтобы не ошибиться.',{done:async second=>{
      if(first!==second){invent(use,back);const p=page.querySelector('.quiet');if(p)p.textContent='Не совпало. Давай сначала.';return ''}
      const r=await use(second);if(r.ok){inside(r);return ''}return trouble(r,{use,back})
    }})
  }})
}
function trouble(r,o={}){
  if(r.why==='login'){location.reload();return ''}
  if(r.why==='wait')return 'Слишком много попыток. Снова можно через '+wait4(r.wait);
  if(r.why==='code')return r.left?'Не тот код. Осталось попыток: '+r.left:'Не тот код. Теперь подожди час или нажми «Забыл код».';
  if(r.why==='password'){forgot(o.asked?'Пароль не подошёл.':'');return ''}
  if(r.why==='exists'||r.why==='none'){look();return ''}
  if(r.why==='pass'){gate();return ''}
  return 'Не получилось. Попробуй чуть позже.'
}
function forgot(note){
  if(!door.all){
    show(h('section',{id:'gate'},h('h2',{text:'Забыл код?'}),h('p',{cls:'quiet',text:'Код хранится только в этом браузере, подсказать его нельзя. Можно стереть его и придумать новый. Настройки вернутся к обычным, решённые примеры останутся.'}),
      h('button',{cls:'go alone',text:'Стереть и придумать новый',on(){here.note.write({});apply(defaults);gate()}}),h('button',{cls:'link',text:'Назад',on:gate})));return
  }
  const input=h('input',{id:'password',type:'password',autocomplete:'current-password',autocapitalize:'none',spellcheck:'false',required:''}),form=h('form',{},h('label',{for:'password',text:'Семейный пароль'}),input,h('button',{cls:'go alone',text:'Дальше'}));
  form.onsubmit=e=>{e.preventDefault();const password=input.value;input.value='';if(password)invent(code=>door.invent(code,password).then(r=>r.why==='password'?(forgot('Пароль не подошёл.'),{ok:false,why:'shown'}):r))};
  show(h('section',{id:'gate'},h('h2',{text:'Новый код'}),h('p',{cls:'quiet',role:'status',text:note||'Введи пароль, с которым входят в игру, и придумай новый код.'}),form,h('button',{cls:'link',text:'Назад',on:look})));input.focus()
}
const enter=()=>pad('Твой код','Настройки уроков и билетов.',{done:async code=>{const r=await door.enter(code);if(r.ok){inside(r);return ''}return trouble(r)},extra:h('button',{cls:'link',text:'Забыл код',on:()=>forgot('')})});
function gate(){
  bar();if(door===here){if(!here.able())return inside(here.inside());return here.note.read().hash?enter():invent(c=>door.invent(c))}
  return enter()
}
// Which door is there. A site without its base is not a computer at home: say so, do not pretend.
async function look(){
  bar();door=here;if(location.protocol!=='https:')return gate();
  let r=null,d=null;try{r=await fetch(path,{credentials:'same-origin',mode:'same-origin',cache:'no-store',redirect:'error'});if(r.ok)d=await r.json()}catch(e){}
  if(d&&'code' in d){door=shared;return d.code?enter():invent(c=>door.invent(c))}
  if(r&&(r.status===404||r.status===405))return gate();
  const out=r&&r.status===401;
  show(h('section',{id:'gate'},h('h2',{text:out?'Нужно войти':'Нет связи'}),h('p',{cls:'quiet',text:out?'Вход в игру закончился.':'Общие настройки сейчас не открываются. Можно подождать или настроить только этот браузер.'}),
    h('button',{cls:'go alone',text:out?'Войти':'Ещё раз',on:()=>out?location.reload():look()}),out?null:h('button',{cls:'link',text:'Только этот браузер',on(){door=here;gate()}})))
}

// ---- The settings: a draft, and what is on the base already
let draft=null,saved='',syncs=[],work=[],who='';
const text=r=>JSON.stringify(clean(r)),dirty=()=>!!draft&&text(draft)!==saved;
let hush=0;
function bar(note){
  clearTimeout(hush);const d=!!draft&&!!$('two')&&dirty();$('save').hidden=!d;$('bar').hidden=!d&&!note;
  $('bar-note').textContent=note||(d?'Есть изменения':'');if(note&&!d)hush=setTimeout(()=>bar(),5200)
}
function changed(){draft=clean(draft);for(const f of syncs)f();bar()}
$('save').onclick=async()=>{
  const b=$('save');if(b.disabled||!dirty())return;b.disabled=true;const sent=text(draft),r=await door.save(clean(draft));b.disabled=false;
  if(r.ok){saved=sent;if(door.all)apply(JSON.parse(sent));bar('Сохранено. Если игра уже открыта, обнови её страницу.');return}
  if(r.why==='pass'){gate();const p=page.querySelector('.quiet');if(p)p.textContent='Введи код ещё раз, изменения никуда не делись.';return}
  if(r.why==='login'){bar('Вход в игру закончился. Обнови страницу и войди.');return}bar('Не сохранилось. Нажми ещё раз.')
};
addEventListener('beforeunload',e=>{if(dirty()){e.preventDefault();e.returnValue=''}});

const sync=f=>{syncs.push(f);f()};
const named=(name,small)=>{const s=typeof small==='string'?h('small',{text:small}):null;return h('span',{cls:'name'},name,s)};
function tick(name,small,get,set,cls=''){
  const b=h('button',{cls:'row '+cls,role:'switch',on(){set(!get());changed()}},named(name,small),h('i',{cls:'tick'}));sync(()=>b.setAttribute('aria-checked',String(!!get())));return b
}
// `list`: the values one after the other, `label` how one of them reads.
function step(name,small,list,get,set,label,hidden){
  const at=()=>{let k=0;list.forEach((v,i)=>{if(Math.abs(v-get())<Math.abs(list[k]-get()))k=i});return k},value=h('b',{'aria-live':'polite'});
  const less=h('button',{'aria-label':'Меньше: '+name,text:'−',on(){set(list[Math.max(0,at()-1)]);changed()}}),more=h('button',{'aria-label':'Больше: '+name,text:'+',on(){set(list[Math.min(list.length-1,at()+1)]);changed()}});
  const row=h('div',{cls:'row'},named(name,small),h('span',{cls:'step'},less,value,more));
  sync(()=>{const [a,b]=label(list[at()]);value.textContent=a;if(b)value.appendChild(h('small',{text:b}));less.disabled=at()===0;more.disabled=at()===list.length-1;if(hidden)row.hidden=hidden()});return row
}
const run=(a,b,by=1)=>{const l=[];for(let i=a;i<=b;i+=by)l.push(i);return l};
function threeWay(t){
  const box=h('span',{cls:'three',role:'group','aria-label':t.title});
  for(const [state,word] of [['on','Да'],['later','Потом'],['off','Нет']]){const b=h('button',{cls:state,text:word,on(){draft.topics[t.id]=state;changed()}});box.appendChild(b);sync(()=>b.setAttribute('aria-pressed',String(draft.topics[t.id]===state)))}
  return h('div',{cls:'row way'},named(nice(t),'Потом — откроется сама после «'+plain(topicOf(t.after))+'»'),box)
}
function lessons(){
  const card=h('section',{cls:'card',id:'lessons'},h('h2',{text:'Класс и темы'})),row=h('div',{cls:'grades'});
  for(const g of [1,2,3,4]){const b=h('button',{'aria-label':g+' класс',text:String(g),on(){
    // Another class: its usual topics. What he has opened of multiplication stays.
    const keep={};for(const t of topics)keep[t.id]=t.times?draft.topics[t.id]:usual(t,g);draft.grade=g;draft.topics=keep;changed()}});row.appendChild(b);sync(()=>b.setAttribute('aria-pressed',String(draft.grade===g)))}
  card.appendChild(row);card.appendChild(h('p',{cls:'quiet',text:'Класс включает свои темы. Ниже можно поправить каждую.'}));
  const parts=[['Первый класс',t=>t.grade===1],['Второй класс',t=>t.grade===2&&!t.times],['Умножение и деление',t=>t.times],['Третий и четвёртый класс',t=>t.grade>2&&!t.times]];
  for(const [title,mine] of parts){card.appendChild(h('h3',{text:title}));for(const t of topics.filter(mine))card.appendChild(t.after?threeWay(t):tick(nice(t),null,()=>draft.topics[t.id]==='on',v=>{draft.topics[t.id]=v?'on':'off'}))}
  const none=h('p',{cls:'warn',text:'Всё выключено. Тогда будут самые простые: «'+topicOf('plus').title+'».'});card.appendChild(none);sync(()=>{none.hidden=topics.some(t=>draft.topics[t.id]==='on')});
  return card
}
const hours=[0,1800,3600,7200,14400,86400],times=n=>[String(n),many(n,'раз','раза','раз')],pieces=n=>[String(n),many(n,'билет','билета','билетов')];
function prices(){
  const card=h('section',{cls:'card',id:'prices'},h('h2',{text:'Билеты'})),add=e=>card.appendChild(e);
  add(tick('Играть за билеты','Выключено: все игры даром, примеры по желанию',()=>draft.on,v=>{draft.on=v},'stay'));
  add(step('Примеров в одном уроке','Пять — это около трёх минут',run(1,20),()=>draft.sums,v=>{draft.sums=v},n=>[String(n),many(n,'пример','примера','примеров')]));card.lastChild.className+=' stay';
  add(step('Билетов за урок',null,run(0,9),()=>draft.reward,v=>{draft.reward=v},pieces));
  add(step('Если без ошибок',null,run(0,9),()=>draft.perfect,v=>{draft.perfect=v;draft.reward=Math.min(v,draft.reward)},pieces));
  add(h('h3',{text:'За что нужен билет'}));
  for(const g of games){
    add(tick(g.title,g.minutes?'':'Один билет — одна игра',()=>g.id in draft.games,v=>{if(v)draft.games[g.id]=defaults.games[g.id]!==undefined?defaults.games[g.id]:g.minutes;else delete draft.games[g.id]}));
    if(g.minutes)add(step(g.title+': билета хватает на',null,run(5,60,5),()=>draft.games[g.id]||g.minutes,v=>{draft.games[g.id]=v},n=>[String(n),'мин.'],()=>!(g.id in draft.games)))
  }
  add(h('h3',{text:'Бесплатно'}));
  add(step('Первые игры даром','Столько раз в каждую игру',run(0,20),()=>draft.trials,v=>{draft.trials=v},times));
  // No present at all is «at most none of them»: how often stays as it was.
  add(step('Билет в подарок','Капает сам, даже без примеров',hours,()=>draft.most?draft.hour:0,v=>{if(v){draft.hour=v;draft.most=draft.most||defaults.most}else draft.most=0},v=>v?v<3600?['30','минут']:v===86400?['1','в день']:[String(v/3600),many(v/3600,'час','часа','часов')]:['нет','']));
  add(step('Подарков копится до',null,run(1,9),()=>draft.most,v=>{draft.most=v},pieces,()=>!draft.most));
  sync(()=>{card.className='card'+(draft.on?'':' shut')});return card
}

// ---- What was solved
const days=()=>{const d=new Date();return Math.floor((d.getTime()/60000-d.getTimezoneOffset())/1440)};
const ago=day=>{const n=days()-day;return n<=0?'сегодня':n===1?'вчера':n+' '+many(n,'день','дня','дней')+' назад'};
const dayOf=at=>{const d=new Date(at*1000);return Math.floor((d.getTime()/60000-d.getTimezoneOffset())/1440)};
const kind={pad:'Планшет',phone:'Телефон',desk:'Компьютер'};
function results(){
  let whole=false;const card=h('section',{cls:'card',id:'results'},h('h2',{text:'Что решено'}));fill();return card;
  function fill(){
    while(card.children.length>1)card.removeChild(card.lastChild);
    if(!work.length){card.appendChild(h('p',{cls:'quiet',text:'Пока ничего. Примеры ждут в игре: «Во что поиграем?», потом «Уроки».'}));return}
    if(!work.some(w=>w.id===who))who='';
    if(work.length>1){
      const box=h('div',{cls:'pick',role:'group','aria-label':'Устройство'}),seen={};
      for(const w of [null].concat(work.slice().sort((a,b)=>b.at-a.at))){
        let name='Все вместе';if(w){seen[w.kind]=(seen[w.kind]||0)+1;name=kind[w.kind]+(seen[w.kind]>1?' '+seen[w.kind]:'')}
        box.appendChild(h('button',{text:name,'aria-pressed':String(who===(w?w.id:'')),on(){who=w?w.id:'';fill()}}))
      }card.appendChild(box)
    }
    const all=together(work.filter(w=>!who||w.id===who)),ids=Object.keys(all.topics),right=ids.reduce((n,id)=>n+all.topics[id][0],0),sum=ids.reduce((n,id)=>n+all.topics[id][0]+all.topics[id][1],0);
    const stat=(n,t)=>h('p',{},h('b',{text:String(n)}),t);
    card.appendChild(h('div',{id:'sums'},stat(sum,many(sum,'пример','примера','примеров')),stat(sum?Math.round(right/sum*100)+'%':'—','верно'),stat(all.sets,many(all.sets,'урок','урока','уроков')),stat(all.perfect,'без ошибок')));
    if(door.all)card.appendChild(h('p',{cls:'quiet',text:'Последний урок: '+ago(dayOf(all.at))+(all.runs[1]?'. «Бегом к ответу!»: верно '+all.runs[0]+' из '+all.runs[1]:'')}));
    // Hardest first: by the last ten, for that is how it goes now.
    const share=id=>{const l=all.topics[id][3];return l?l.split('1').length/(l.length+2):1};
    ids.sort((a,b)=>share(a)-share(b));
    // In one sentence, for whoever has only a minute: what goes well, what does not.
    const known=ids.filter(id=>all.topics[id][3].length>2),hard=known[0],good=known[known.length-1];
    if(hard&&good!==hard&&share(good)>share(hard)){const line=(word,id,cls)=>h('p',{cls},h('b',{text:word}),nice(topicOf(id)));card.appendChild(h('div',{id:'short'},line('Получается',good,'well'),line('Труднее всего',hard,'hard')))}const few=whole||ids.length<7?ids:ids.slice(0,5);
    for(const id of few){
      const q=all.topics[id],slips=all.misses.filter(m=>m[0]===id),bars=h('span',{cls:'last','aria-hidden':'true'});for(const c of q[3].split(''))if(c)bars.appendChild(h('i',{cls:c==='1'?'':'no'}));
      const name=named(nice(topicOf(id)),'Верно '+q[0]+' из '+(q[0]+q[1])+(q[2]?', выучено':''));
      if(!slips.length){card.appendChild(h('div',{cls:'row'},name,bars,h('i',{cls:'turn',style:'visibility:hidden'})));continue}
      const d=h('details',{},h('summary',{},name,bars,h('i',{cls:'turn'})));
      for(const m of slips)d.appendChild(h('p',{cls:'slip'},h('span',{text:m[1]}),m[2]?h('s',{text:m[2]}):null,h('b',{text:'верно '+m[3]}),h('small',{cls:'quiet',text:ago(m[4])})));
      card.appendChild(d)
    }
    if(few.length<ids.length)card.appendChild(h('button',{cls:'plain alone',text:'Ещё '+(ids.length-few.length)+' '+many(ids.length-few.length,'тема','темы','тем'),on(){whole=true;fill()}}));
    card.appendChild(h('p',{cls:'quiet',text:'Сверху то, что труднее. Полоски — последние десять ответов, короткие красные — ошибки.'}));
    if(door.all&&who)card.appendChild(h('button',{cls:'link',text:'Убрать это устройство',async on(e){
      const b=e.currentTarget;if(b.textContent!=='Точно убрать?'){b.textContent='Точно убрать?';return}
      b.disabled=true;const id=who,r=await door.forget(id);if(r.ok){work=work.filter(w=>w.id!==id);who='';fill()}else if(r.why==='pass')gate();else{b.disabled=false;b.textContent='Не получилось, ещё раз'}}}))
  }
}
function inside(r){
  press=null;const lost=dirty()?draft:null;draft=clean(r.rules||defaults);saved=r.rules?text(r.rules):door.all?'':text(draft);if(lost)draft=lost;
  // Nobody has saved any for all devices yet: what is shown is what the game does by itself, nothing to save.
  if(!r.rules)saved=text(defaults);
  syncs=[];if(r.work)work=r.work;
  const note=door.all?h('p',{cls:'where'},h('i'),'Настройки общие: действуют на всех планшетах, телефонах и компьютерах.'):h('p',{cls:'where here'},h('i'),'Настройки только для этого браузера: общей базы здесь нет. На других устройствах ничего не изменится.');
  const foot=h('section',{cls:'card'},h('h2',{text:'Ещё'}),h('div',{cls:'foot'},
    door===here&&!here.able()?null:h('button',{cls:'plain',text:'Сменить код',on(){invent(c=>door.change(c),()=>inside({rules:JSON.parse(saved)}))}}),
    h('button',{cls:'plain',text:'Всё как было сначала',on(){draft=clean(defaults);changed();bar()}})));
  // A phone shows one column: three words to jump by.
  const jump=h('nav',{id:'jump'});for(const [id,word] of [['results','Решено'],['prices','Билеты'],['lessons','Темы']])jump.appendChild(h('button',{cls:'plain',text:word,on:()=>$(id).scrollIntoView()}));
  const left=h('div',{},results(),prices()),right=h('div',{},lessons(),foot);
  show(note,jump,h('div',{id:'two'},left,right));bar()
}
look()
