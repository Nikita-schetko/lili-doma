import * as T from 'three';
import {cooks,food,need,MIX,SECRET,POUR,FRY,TOSS,TOP,FEAST} from './pancakes.js';
import {makeTwirl} from '../twirl.js';
import {breakfastPictures,breakfastStyle,breakfastKey,breakfastTray} from './breakfast-ui.js';
import {paintCake} from './pancakes-cake.js';

const path=(d,c='none',s='#66362e',w=3)=>'<path d="'+d+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"/>';
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const pink='#f36486',gold='#ffc355',cream='#fff3cd',blue='#8fddeb',jam='#bd184c',ink='#522a37';
const berry=dot(32,32,23,'#34315f')+dot(29,29,18,'#606bb2')+dot(20,25,5,'#b9dcff')+path('M30 14L35 20L43 17L41 25L48 30L38 29L33 35L32 27L25 22L33 21Z',ink,ink,1);
const faces={girl:'girl-icon',dog:'lili-icon',cat:'winter-icon',red:'cat-ryzhik'};
const drawings={
  pancakes:path('M8 38Q4 52 31 54Q60 54 56 38Z','#db8029')+path('M7 32Q1 45 31 46Q62 45 57 32Z',gold)+path('M8 32C6 15 58 15 56 32C56 44 8 44 8 32',gold)+path('M18 23Q25 30 28 43Q34 50 36 30Q43 20 52 28Q52 17 18 23',jam)+dot(30,17,8,'#4d4c9c')+dot(42,18,6,pink),
  egg:path('M13 38C13 20 28 7 32 7C40 7 51 24 51 38C51 65 13 65 13 38Z','#f9c78f')+path('M22 29Q22 24 28 19','none',cream,5),
  milk:path('M19 9H39L49 21V56H14V21Z',blue)+path('M14 21H49L39 9L34 21V55','none')+path('M14 27H33V46H14Z',cream)+dot(24,36,5,blue),
  flour:path('M14 9H50L45 23Q58 43 51 56H13Q6 41 19 23Z','#f4c483')+path('M16 18H48V24H16Z',pink)+path('M32 51V32M24 32L32 39L40 32M24 40L32 47L40 40','none','#a25128'),
  sugar:path('M9 23L31 13L54 23V46L31 56L9 46Z','#fffdfa')+path('M9 23L31 33L54 23M31 33V55','none','#c5abc7'),
  nose:path('M13 18Q32 7 51 18Q64 31 32 49Q0 31 13 18',ink)+path('M18 23L24 20','none',cream,4)+path('M32 48Q18 61 13 48M32 48Q45 61 51 48'),
  sock:path('M31 9H53V37L27 55Q10 62 8 45L30 31Z','#bfa0ef')+path('M31 15H53M31 22H53','none','#ffffff',4),
  whisk:path('M38 29C-1 27 2 68 30 51Q39 44 38 29Q17 39 14 51M38 29Q31 48 14 51','none','#435879',4)+path('M35 23L49 7Q60 4 57 15L42 31Z',pink),
  pan:path('M33 36L55 9','none',ink,13)+path('M33 36L55 9','none',pink,7)+dot(25,38,21,'#534d68')+dot(25,38,15,'#fcd38d'),
  flip:path('M21 53V25H10L32 5L54 25H43V53Z',gold)+path('M29 27L34 20','none',cream,5),
  jam:path('M9 50Q12 40 33 40T32 24T45 11','none',jam,13)+path('M11 47L22 42M41 12L36 14','none','#ff99af',3),
  heart:path('M32 56C-17 20 19 -4 32 19C45 -4 81 20 32 56Z',pink),berry,
  banana:dot(32,32,26,'#ecbb47')+dot(32,32,21,'#ffed97')+dot(27,27,3,'#c48246')+dot(39,30,3,'#c48246')+dot(30,39,3,'#c48246'),
  undo:path('M22 10L6 26L22 40V31Q46 26 47 53Q64 18 22 20Z',blue),
  done:path('M9 34L26 51L55 16','none','#287443',10),
  close:path('M17 17L47 47M17 47L47 17','none',ink,7),
  book:path('M5 10Q19 6 32 14Q45 6 59 10V52Q43 50 32 55Q18 49 5 52Z',cream)+path('M32 15V54M12 21L24 22M12 31L24 32M12 41L24 42')+dot(45,30,9,pink)
};
export const pancakesIcons=Object.keys(drawings).map(k=>'<symbol id="'+(k==='pancakes'?'pancakes':'cake-'+k)+'-icon" viewBox="0 0 64 64">'+drawings[k]+'</symbol>').join('');
Object.assign(drawings,breakfastPictures(path,dot));
const svg=k=>faces[k]?'<svg aria-hidden="true"><use href="#'+faces[k]+'" xlink:href="#'+faces[k]+'"/></svg>':'<svg viewBox="0 0 64 64" aria-hidden="true">'+drawings[k]+'</svg>';
const style=`
body.cooking #tools{visibility:hidden!important}
#hud.cake-on>*:not(.ask):not(#cake):not(#play-medal):not(#play-awards):not(#stats){visibility:hidden!important}
#hud.cake-on~#stick,#hud.cake-on #stick,#cake[hidden],#cake [hidden]{display:none!important}
#cake{position:absolute;top:0;left:0;right:0;bottom:0;touch-action:none;pointer-events:auto;z-index:4;-webkit-user-select:none;user-select:none;background:linear-gradient(#48232565,transparent 22%,transparent 73%,#49233975);color:#502534;font-weight:bold}
#cake-touch{position:absolute;top:0;left:0;width:100%;height:100%;touch-action:none}
#cake header,#cake .row{position:absolute;left:2%;right:2%;display:flex;justify-content:center;align-items:center;pointer-events:none}
#cake header{top:var(--y,10px);min-height:56px;padding:0 57px}
#cake .row{bottom:var(--y,12px)}
#cake button,#cake-title,#cake-pop{display:flex;align-items:center;justify-content:center;flex-direction:column;box-sizing:border-box;color:#502534;font-family:inherit;font-size:15px;font-weight:bold;background:#fff7da;border:3px solid #673249;border-radius:24px;box-shadow:0 4px 0 #632f48,0 7px 16px #36112042;padding:5px 11px;margin:4px}
#cake button{pointer-events:auto;position:relative;cursor:pointer;min-width:56px;min-height:56px;touch-action:manipulation;touch-action:none}
#cake button>*{pointer-events:none}
#cake button:active{transform:translateY(3px);box-shadow:0 1px 0 #632f48}
#cake svg{width:50px;height:50px;display:block;flex:none}
#cake button.good{background:#ffcd50}
#cake button.on{background:#a8e5b5}
#cake button.used{background:#c1e3be}
#cake button.used:after{position:absolute;content:'✓';color:#306636;background:#fff;border-radius:50%;top:-6px;right:-4px;width:23px;height:23px;text-align:center}
#cake button.close{position:absolute;right:0;border-radius:50%;padding:1px;background:#ffcbbe}
#cake .left{position:absolute;left:0;padding:1px;border-radius:50%}
#cake-team{display:flex;position:absolute;left:2%;top:calc(var(--y,12px) + 80px);border-radius:32px;background:#fffbeb;border:3px solid #633047;box-shadow:0 3px 0 #633047;padding:3px;pointer-events:none}
#cake-team svg{width:37px;height:37px;border-radius:50%;margin:1px}
#cake-team .chef{background:#fbc94b}
@media(max-width:610px),(max-height:510px){
 #cake-team{top:58px}
 #cake-team svg{width:25px;height:25px}
}
#cake-title{min-height:48px;flex-direction:row;padding:4px 17px 4px 9px;font-size:21px;line-height:1.1;text-align:center}
#cake-title svg{width:40px;height:40px;margin-right:7px}
#cake b{display:flex;max-width:80%;position:absolute;bottom:112%;background:#602e48;padding:4px 6px;border-radius:15px}
#cake b{max-width:none}#cake i{flex:none;width:10px;height:11px;border-radius:50%;background:#fff4e5;margin:0 2px}
#cake i.full{background:#ffb93d}
#cake-pop{position:absolute;left:50%;top:21%;transform:translateX(-50%);pointer-events:none;flex-direction:row}
#cake-pop svg{margin:0 5px}
#cake-drag{position:fixed;left:0;top:0;pointer-events:none;filter:drop-shadow(0 6px 2px #57273035)}
#cake-drag svg{width:86px;height:86px}
#cake i.full{background:#ffcd61}
#cake .row button.good svg{animation:whisk-hint 1.1s ease-in-out infinite}
@keyframes whisk-hint{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(8deg)}}
@media(prefers-reduced-motion:reduce){#cake .row button.good svg{animation:none}}
#cake .row{flex-wrap:wrap}
#cake-book{pointer-events:auto;position:absolute;left:7%;right:7%;top:15%;bottom:13%;background:#fff3cd;border:5px solid #753852;border-radius:28px;display:flex;align-items:center;justify-content:center;flex-wrap:wrap;overflow:auto;box-shadow:0 15px 55px #36122a66;padding:8px}
#cake-book canvas{width:29%;max-width:28vh;border-radius:50%;margin:7px 2%;box-shadow:0 3px 0 #7c472e}
@media(max-width:610px),(max-height:510px){
 #cake button{min-width:44px;min-height:44px;border-width:2px;font-size:12px;padding:4px 5px;border-radius:16px;margin:2px}
 #cake .row{bottom:8px}
 #cake svg{width:34px;height:34px}
 #cake-title{font-size:16px;min-height:40px;margin:0;padding:4px 7px;border:2px solid #673249}
 #cake-title svg{width:28px;height:28px;margin-right:3px}
 #cake header{top:6px;min-height:45px;padding:0 52px}
 #cake b{padding:3px}#cake i{width:8px;height:8px;margin:0 1px}
}
@media(max-width:360px),(max-height:399px){#cake .row span{display:none}#cake-title{font-size:14px}}
`;
const captions=['Яйцо','Молоко','Мука','Сахар'];
const bookKey='lili.3d.pancakes.1';
function load(){
  try{const a=JSON.parse(localStorage.getItem(bookKey));return Array.isArray(a)?a.slice(0,6).filter(p=>p&&Number.isInteger(p.seed)&&Array.isArray(p.marks)&&p.marks.length<=128&&p.marks.every(m=>m&&Number.isInteger(m.type)&&Array.isArray(m.data)&&m.data.length&&m.data.length<=5&&m.data.every(Number.isInteger))):[]}catch(e){return []}
}
const btn=(name,icon,title,cls='',dots='')=>'<button type="button" data-bake="'+name+'" aria-label="'+title+'" class="'+cls+'">'+svg(icon)+(cls==='close'||cls==='left'?'':'<span>'+title+'</span>')+dots+'</button>';
function count(n,k){return '<b>'+Array.from({length:n},(_,i)=>'<i class="'+(i<k?'full':'')+'"></i>').join('')+'</b>'}
export function controls(tools){
  let el,area,title,row,pop,book,game,flat,camera,key='',sniff=false,theme=2,books=[],album=false,clock=0,end=0;
  let drag=null,carry=null,item,turn=0,stamp='',toolClock=0,tray='';
  const wheel=makeTwirl(),hud=document.getElementById('hud');
  const c={spin:0,stroke:null,surface:null,close,update,surprise};
  function surprise(i){
    if(!game||!game.mine()||!el)return;
    pop.hidden=false;pop.innerHTML=svg(i===4?'sock':food[i])+svg(i===4?'nose':'done');end=clock+1.3
  }
  function close(){
    if(el)el.hidden=true;
    document.body.classList.remove('cooking');hud.classList.remove('cake-on');album=sniff=false;cancel();key='';game=null
  }
  function mount(){
    if(el)return;
    const st=document.createElement('style');st.textContent=style+breakfastStyle;document.head.appendChild(st);
    el=document.createElement('section');el.id='cake';el.hidden=true;
    el.innerHTML='<div id="cake-touch"></div><div id="cake-team" hidden></div><header>'+btn('album','book','Книга блинов','left')+'<div id="cake-title"></div>'+btn('exit','close','Выйти','close')+'</header><div class="row"></div><div id="cake-pop" hidden></div><div id="cake-book" hidden></div><div id="cake-drag" hidden></div>';
    hud.appendChild(el);area=el.firstElementChild;title=el.querySelector('#cake-title');row=el.querySelector('.row');pop=el.querySelector('#cake-pop');book=el.querySelector('#cake-book');item=el.querySelector('#cake-drag');
    // A child can tap each portion or slide it off the tray and tip it over the bowl.
    row.addEventListener('touchstart',e=>{
      if(!game||drag||sniff||carry||game.q.step||album)return;
      const b=e.target.closest('button');if(!b||!/^i[0-3]$/.test(b.dataset.bake))return;
      const t=e.changedTouches[0];carry={id:t.identifier,button:b.dataset.bake,y:t.clientY,started:false};
      e.preventDefault()
    },{passive:false});
    row.addEventListener('touchmove',e=>{
      if(!carry)return;const t=e.changedTouches[0];if(t.identifier!==carry.id)return;e.preventDefault();
      const d=carry.y-t.clientY;if(d<10&&!carry.started)return;
      if(!carry.started){item.innerHTML=svg(food[Number(carry.button[1])]);item.hidden=false;carry.started=true}
      item.style.transform='translate('+(t.clientX-43)+'px,'+(t.clientY-55)+'px) rotate('+Math.min(120,d*.62)+'deg)'
    },{passive:false});
    row.addEventListener('touchend',e=>{
      if(!carry)return;const t=e.changedTouches[0];if(t.identifier!==carry.id)return;
      e.preventDefault();const b=carry.button,i=Number(b[1]),amount=carry.started?Math.max(0,Math.min(need[i],Math.floor((carry.y-t.clientY)/50))):1;
      carry=null;item.hidden=true;
      if(game&&game.mine()&&!game.q.step)for(let j=0;j<amount;j++)press(b)
    },{passive:false});
    row.addEventListener('touchcancel',cancel);
    el.addEventListener('click',e=>{
      const b=e.target.closest('[data-bake]');
      if(!b||!game||!game.mine()||b.disabled)return;
      if(b.dataset.for){
        const h=b.dataset.for;
        if(game.meal.phase!=='pick'||game.target()!==h)return;
        if(!game.choose(h,+b.dataset.bake.slice(4))){
          const sample=title.querySelector('.sample');
          b.classList.remove('try');sample.classList.remove('hint');
          void b.offsetWidth;
          b.classList.add('try');sample.classList.add('hint')
        }
      }else press(b.dataset.bake)
    });
    function finger(e,what){
      e.preventDefault();e.stopPropagation();
      const t=e.changedTouches[0];what(t.identifier,t.clientX,t.clientY)
    }
    for(const [name,what] of [['touchstart',down],['touchmove',move],['touchend',up],['touchcancel',cancel]])
      area.addEventListener(name,e=>finger(e,what),{passive:false});
    area.addEventListener('mousedown',e=>{e.preventDefault();down(-1,e.clientX,e.clientY)});
    window.addEventListener('mousemove',e=>{if(drag&&drag.id===-1)move(-1,e.clientX,e.clientY)});
    window.addEventListener('mouseup',e=>{if(drag&&drag.id===-1)up(-1,e.clientX,e.clientY)});
    window.addEventListener('blur',cancel);
    window.addEventListener('keydown',e=>{if(game&&game.mine()&&e.code==='Escape'&&!e.repeat){e.stopPropagation();press('exit')}},true)
  }
  function keep(){
    const seed=game.q.sid;
    books=[{seed,marks:game.art.marks(true)}].concat(books.filter(p=>p.seed!==seed)).slice(0,6);
    try{localStorage.setItem(bookKey,JSON.stringify(books))}catch(e){}
  }
  function library(){
    book.textContent='';
    for(const p of books){
      const a=document.createElement('canvas');a.width=a.height=512;
      paintCake(a.getContext('2d'),p.seed,p.marks);book.appendChild(a)
    }
    album=true;key=''
  }
  function mark(type,path=[[0,0]]){
    if(!game.art.mark(type,path)&&type){pop.hidden=false;pop.innerHTML=svg('undo');end=clock+1}
    key=''
  }
  function press(b){
    if(b==='exit'&&!album){game.leave();return}
    if(album){album=false;key='';return}
    const g=game,q=g.q,x=Number(b.slice(1));
    tools.play('cake-clink',null,.45);
    if(b==='album'){cancel();library()}
    else if(b==='nose'){sniff=!sniff;g.search(sniff);key='';if(flat.me()==='dog')tools.woof(.4)}
    else if(b==='sock'){g.fetch(4);sniff=false;g.search(false);key=''}
    else if(b[0]==='i'){
      if(sniff){g.fetch(x);sniff=false;g.search(false);key=''}
      else g.act(0,x)
    }else if(b==='twirl'){c.spin+=2.4;g.act(1)}
    else if(b==='ready')g.act(2);
    else if(b==='pour')g.act(3);
    else if(b==='flip')g.act(4);
    else if(b==='catch')g.act(5,Math.round(q.offset*100+100));
    else if(b==='serve')g.act(6);
    else if(b==='eat')g.dine();
    else if(b[0]==='h')g.act(7,x);
    else if(b==='again')g.act(8);
    else if(b==='undo')mark(0);
    else if(b[0]==='t'){theme=x;key=''}
    else if(b[0]==='p')mark(x);
    else if(b==='save'){keep();library()}
    else if(b==='bark'){if(/^(cat|red)$/.test(flat.me()))tools.meow(flat.me());else tools.woof()}
  }
  const v=new T.Vector3();
  function point(x,y){
    const a=c.surface;if(!a)return [2,2];
    v.set(x/innerWidth*2-1,1-y/innerHeight*2,.5).unproject(camera);
    const pos=camera.position;v.sub(pos);v.multiplyScalar((a.position.y+.007-pos.y)/v.y).add(pos);
    return [(v.z-a.position.x)/.15,(a.position.z+v.x)/-.15]
  }
  function down(id,x,y){
    if(drag||!game||album||!game.mine())return;
    const g=game,q=g.q;drag={id,x,y,step:q.step,k:0};wheel.down(x,y);turn=0;
    if(g.angle()||q.step===TOP){
      const a=point(x,y);if(Math.hypot(...a)>1.05)return;
      const type=g.angle()?1:theme;
      if(type>2)mark(type,[a]);else c.stroke={type,p:[a]}
    }
    if(q.step===TOSS)catchAt(x)
  }
  function catchAt(x){if(clock>=toolClock){game.act(5,Math.round(200*x/innerWidth));toolClock=clock+.105}}
  function move(id,x,y){
    if(!drag||drag.id!==id||!game)return;
    const g=game,s=g.q.step;if(s!==drag.step)return;
    if(c.stroke){
      const a=point(x,y),p=c.stroke.p,b=p[p.length-1];
      if(Math.hypot(...a)<=1.04&&Math.hypot(a[0]-b[0],a[1]-b[1])>.024&&p.length<320)p.push(a)
    }else if(s===MIX&&!g.angle()){
      const a=wheel.move(x,y);turn+=a;c.spin+=a;
      if(Math.abs(turn)>1.18&&clock>=toolClock){g.act(1);turn=0;drag.k++;toolClock=clock+.082}
    }else if(s===POUR&&Math.hypot(x-drag.x,y-drag.y)>25*(drag.k+1)){g.act(3);drag.k++}
    else if(s===FRY&&drag.y-y>36&&!drag.k){g.act(4);drag.k=1}
    else if(s===TOSS)catchAt(x)
  }
  function cancel(){if(item)item.hidden=true;carry=drag=c.stroke=null;wheel.up()}
  function up(id,x,y){
    if(!drag||drag.id!==id||!game)return;
    if(c.stroke)mark(c.stroke.type,c.stroke.p);
    else if(!drag.k&&game.q.step===drag.step){
      const s=game.q.step;
      if(!s&&!game.trips[flat.me()])press('i'+game.q.items.findIndex((n,i)=>n<need[i]));
      if(s===MIX&&!game.angle())press('twirl');
      if(s===POUR)press('pour');
      if(s===FRY)press('flip');
      if(s===TOSS)press('catch')
    }
    cancel()
  }
  function update(g,w,cam,dt){
    if(!g.mine()){if(game)close();return}
    mount();
    if(game!==g){books=load();key='';stamp='';game=g;flat=w;el.hidden=false;document.body.classList.add('cooking');hud.classList.add('cake-on');pop.hidden=true}
    clock+=dt;camera=cam;g.resize(cam.aspect);
    if(clock>end)pop.hidden=true;
    const q=g.q,s=q.step,chef=q.cook===w.me(),artist=g.angle(),i=cooks.indexOf(w.me()),hand=q.receiver===i,sign=q.sid+'-'+s;
    if(sign!==stamp){stamp=sign;cancel();sniff=false;theme=2;key='';toolClock=0;tray=null}
    const dining=s===FEAST&&!album,friends=g.team(),a=[sign,dining?breakfastKey(g)+g.diners().join() :'',artist,chef,hand,q.cook,s===0?q.items.join(''):q.amount,q.secret,friends,theme,sniff,!!g.trips[w.me()],album,books.length].join('/');
    // Keep the original button alive until iOS delivers touchend, even
    // when a friend adds something to the same bowl in the meantime.
    if(carry||key===a)return;key=a;
    const team=el.querySelector('#cake-team');
    team.classList.toggle('diners',dining);
    team.hidden=album||friends.length<2||s===FEAST;
    if(!team.hidden)team.innerHTML=friends.map(h=>h===q.cook?svg(h).replace('<svg','<svg class="chef"'):svg(h)).join('');
    let name='',icon='',out='',top='';
    function label(k,v){name=v;icon=k}
    if(album){label('book','Мои блинчики');out=btn('back','done','К игре','good')}
    else if(!s){
      const want=q.items.findIndex((n,i)=>n<need[i]);
      label(sniff?'nose':'pancakes',sniff?'Нюх-нюх!':g.trips[w.me()]?'Уже бегу!':'Соберём продукты');
      out=btn('nose','nose','Чуять',sniff?'on':'');
      for(const k of [0,1,2,3])out+=btn('i'+k,food[k],captions[k],q.items[k]===need[k]?'used':want===k?'good':'',count(need[k],q.items[k]));
      if(sniff)out+=btn('sock','sock','Носок')
    }else if(artist){
      label('pan','Секретный рисунок');
      out=btn('p5','cat','Котик')+btn('p6','heart','Сердце')+btn('undo','undo','Назад')+btn('ready','done','Готово','good')
    }else if(s===MIX){
      label('whisk','Помешай по кругу');out=btn('twirl','whisk','Мешать','good',count(8,q.amount))
    }else if(s===SECRET){
      label('heart','Друг рисует сюрприз');out=btn('bark','nose','Гав!')
    }else if(s===POUR||s===FRY){
      label(s===POUR?'pan':'flip',chef?(s===POUR?'Налей тесто':'Смахни блин вверх!'):'Готовь тарелку!');
      out=chef?(s===POUR?btn('pour','pan','Налить','good',count(4,q.amount)):btn('flip','flip','Подбросить!','good')):btn('bark','nose','Гав!')
    }else if(s===TOSS){
      label('pancakes',hand?'Лови блин!':'Летит!');
      if(hand)out=btn('catch','pancakes','Поймать!','good')
    }else if(s===TOP){
      label('jam','Украсим вместе');
      out=['jam','berry','banana'].map((k,n)=>btn('t'+(n+2),k,['Джем','Ягоды','Банан'][n],theme===n+2?'on':'')).join('')+btn('undo','undo','Назад');
      if(chef)out+=btn('serve','done','На стол','good')
    }else{
      const view=breakfastTray(g,w.me(),chef,btn,svg);
      top=view.top;out=view.out;team.hidden=!view.people;
      if(view.people)team.innerHTML=view.people
    }
    book.hidden=!album;
    el.querySelector('.left').hidden=!books.length||album||dining&&(g.meal.phase==='pick'||g.meal.phase==='bite');
    const selecting=dining&&g.meal.phase==='pick';
    // A friend's check mark may arrive between touchstart and the browser's
    // click. Refresh the portraits without recreating the food under a finger.
    if(!selecting||out!==tray){title.innerHTML=top||svg(icon)+name;row.innerHTML=out}
    tray=selecting?out:null
  }
  return c
}
