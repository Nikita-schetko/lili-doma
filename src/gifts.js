// The calendar with doors on the first screen: a gift for every day of calendar.js. What is still to come is grey, with a
// lock and its number. A gift whose day has come hops until it is unwrapped, and each is unwrapped in a way of its own:
// knock at the box, rub the frost off the window, pull the cracker, find Winter, light the tree. Inside lie the new games.
// The games open with the day itself, also for whoever never touches his gift: friends must find the same yard.
import {calendar,days,today,reached,nights,sleeps,when,inside,giftBook,stale} from './calendar.js';
const colors=['#ff6b62','#46b3ea','#9b7be0','#46bd74','#ffab2b'];
export const giftIcons=`<symbol id="gift-icon" viewBox="0 0 64 64"><g stroke="#74402e" stroke-width="3" stroke-linejoin="round"><path fill="currentColor" d="M10 31h44v24q0 4-4 4H14q-4 0-4-4Z"/><path fill="#fff" fill-opacity=".22" stroke="none" d="M12 33h12v24H14q-2 0-2-2Z"/><path fill="#fff1b8" d="M27 31h10v28H27z"/><path fill="currentColor" d="M6 21h52v11H6z"/><path fill="#fff1b8" d="M27 21h10v11H27z"/><path fill="#fff1b8" d="M32 20C12 24 8 4 20 5c7 0 11 8 12 15C33 13 37 5 44 5c12-1 8 19-12 15Z"/></g></symbol>
<symbol id="gift-open-icon" viewBox="0 0 64 64"><path fill="#ffe27a" d="M14 32 4 6l18 12L32 2l10 16L60 6 50 32Z" opacity=".85"/><g stroke="#74402e" stroke-width="3" stroke-linejoin="round"><path fill="#8a5138" d="M12 30h40v8H12z"/><path fill="#ffd23f" d="m32 9 5 10 11 1.500-8 7.500 2 11-10-5-10 5 2-11-8-7.500L27 19Z"/><path fill="currentColor" d="M9 35h46v20q0 4-4 4H13q-4 0-4-4Z"/><path fill="#fff1b8" d="M27 35h10v24H27z"/></g></symbol>`;
const css=`
#gifts{display:flex;justify-content:center;width:100%;margin:5.5% 0 0;pointer-events:none}#gifts[hidden],.viewer-only #gifts{display:none}
#gifts button{width:17%;max-width:86px;margin:0 1.2%;padding:0;background:none;display:block;position:relative}
#gifts button svg{width:100%;height:auto;overflow:visible;filter:drop-shadow(0 3px 2px #6b2f2255)}#gifts button:before{content:"";display:block;padding-top:100%}#gifts button>svg{position:absolute;left:0;top:0;height:100%}
#gifts b{position:absolute;left:50%;bottom:-9%;transform:translateX(-50%);min-width:1.9em;padding:0 .35em;border-radius:1em;background:#fff6de;border:2px solid #975139;font-size:15px;font-size:2vmin;line-height:1.35;color:#7a352e;text-align:center}
#gifts .shut{color:#b9b2aa}#gifts .shut>svg{filter:grayscale(1);opacity:.82}#gifts .shut b{background:#eae5de;border-color:#8f8880;color:#625b55}
#gifts s{position:absolute;right:-7%;top:4%;width:42%;height:42%}#gifts s svg{width:100%;height:100%;filter:none}
#gifts .ready{animation:giftHop 1.15s ease-in-out infinite}#gifts .ready:after{content:"";position:absolute;left:-22%;top:-22%;right:-22%;bottom:-22%;z-index:-1;border-radius:50%;background:radial-gradient(circle,#fff6b8,#ffe27a99 45%,#ffe27a00 70%)}
#gifts .ready b{background:#d63c46;border-color:#fff1d8;color:#fff}
@keyframes giftHop{0%,50%,100%{transform:none}14%{transform:translateY(-13%) rotate(-5deg)}26%{transform:none}38%{transform:translateY(-8%) rotate(5deg)}}
@media(max-aspect-ratio:1/1){#gifts{position:absolute;left:50%;bottom:1.4%;bottom:max(1.4%,calc(env(safe-area-inset-bottom) - 14px));width:76%;max-width:470px;margin:0;transform:translateX(-50%)}#gifts button{width:auto;flex:0 1 7.8vh;max-width:15.5vw}#gifts b{font-size:13px;font-size:max(12px,1.7vh)}}
@media(max-height:480px) and (min-aspect-ratio:1/1){#gifts{margin-top:4.5%}#gifts button{max-width:52px}#gifts b{font-size:12px}}
#gift-window{position:fixed;left:0;top:0;width:100%;height:100%;z-index:4;display:flex;align-items:center;justify-content:center;background:#36223466;padding:12px}#gift-window[hidden]{display:none}
#gift-sheet{position:relative;width:640px;max-width:95vw;max-height:95vh;overflow:auto;-webkit-overflow-scrolling:touch;border-radius:30px;background:#fff5dc;border:3px solid #944b30;box-shadow:inset 0 0 0 5px #fffbe9,0 7px #b66639,0 12px 37px #42211e66;padding:18px 18px 20px;text-align:center;color:#5f3a30}
#gift-sheet,#gift-sheet *{touch-action:pan-y}#gift-sheet .stage,#gift-sheet .stage *{touch-action:none}
#gift-sheet h2{margin:2px 48px 6px;font-size:28px;line-height:1.12;color:#b8363e}#gift-sheet>p{margin:0 0 10px;font-size:19px;line-height:1.2}
#gift-close{position:absolute;right:11px;top:11px;width:44px;height:44px;font-size:26px;line-height:1;border-radius:50%;background:#fffdf2;border:3px solid #a4603d;color:#7a3a28;padding:0;z-index:1}
#gift-sheet .stage{position:relative;width:100%;height:300px;max-height:58vh;margin:0 auto;border-radius:22px;overflow:hidden;cursor:pointer;background:linear-gradient(#ffe9c4,#ffd9a0)}
#gift-sheet .stage{outline:none}#gift-sheet .stage:focus-visible{outline:4px solid #21bcd0;outline-offset:2px}
#gift-sheet .stage>svg{width:100%;height:100%}#gift-sheet .stage canvas{position:absolute;left:0;top:0;width:100%;height:100%}
#gift-sheet .stage.night{background:linear-gradient(#38406f,#6a5a93)}#gift-sheet .stage.ice{background:#ffe9c4}
#gift-sheet .nights{display:flex;justify-content:center;margin:0 0 8px}#gift-sheet .nights svg{width:40px;height:40px;margin:0 3px}
#gift-cards{display:flex;flex-wrap:wrap;justify-content:center;margin:4px 0 6px}
#gift-cards div{position:relative;width:128px;margin:6px;padding:10px 6px 9px;border-radius:22px;border:3px solid #c98a55;background:#fffdf2;box-shadow:0 4px 0 #c98a55;font-size:16px;line-height:1.1}
#gift-cards div>svg{width:74px;height:74px;margin:0 auto 5px}#gift-cards small{display:block;margin-top:4px;font-size:13px;color:#8a5138}
#gift-cards.pop div{animation:giftPop .5s cubic-bezier(.2,1.7,.5,1) both}
#gift-cards.grey div{background:#ece8e2;border-color:#a9a29a;box-shadow:0 4px 0 #a9a29a;color:#6d6660}#gift-cards.grey div>svg{filter:grayscale(1);opacity:.55}#gift-cards.grey small{color:#6d6660}
#gift-cards s{position:absolute;right:-6px;top:-8px;width:34px;height:34px}#gift-cards s svg{width:100%;height:100%}
@keyframes giftPop{0%{transform:translateY(60px) scale(.2) rotate(-20deg);opacity:0}100%{transform:none;opacity:1}}
#gift-sheet .cta{display:inline-flex;margin:10px 8px 6px;font-size:23px;min-height:54px;padding:.36em 1.3em .44em}#gift-sheet .cta.next{background:linear-gradient(#e9596d,#c93a50);border-color:#8d2c35;color:#fff}
.gift-bits{position:fixed;left:50%;top:44%;width:0;height:0;z-index:5;pointer-events:none}.gift-bits i{position:absolute;width:12px;height:18px;border-radius:4px;transform:scale(.3);transition:transform 1.6s cubic-bezier(.12,.7,.5,1),opacity .7s .9s}
.gift-shake{animation:giftShake .34s ease-in-out}@keyframes giftShake{0%,100%{transform:none}25%{transform:rotate(-5deg) translateY(-6px)}70%{transform:rotate(5deg) translateY(-3px)}}
.gift-part{transition:transform .5s cubic-bezier(.3,1.4,.5,1),opacity .4s}
@media(max-width:560px){#gift-sheet{padding:16px 10px 16px}#gift-sheet h2{font-size:24px}#gift-sheet>p{font-size:17px}#gift-cards div{width:calc(33.33% - 8px);margin:4px;font-size:14px;padding:8px 3px 7px}#gift-cards div>svg{width:58px;height:58px}#gift-sheet .stage{height:260px}#gift-sheet .cta{font-size:21px;margin:8px 5px 4px}}
@media(max-width:350px){#gift-sheet h2{margin-bottom:14px}#gift-cards div{font-size:12.500px;padding-left:1px;padding-right:1px}#gift-cards small{font-size:12px}}
@media(max-height:480px){#gift-sheet{padding:9px 14px 10px;width:700px}#gift-sheet h2{font-size:21px;margin-bottom:2px}#gift-sheet>p{font-size:15px;margin-bottom:5px}#gift-sheet .stage{height:236px;max-height:62vh}#gift-cards div{width:104px;margin:4px;padding:5px 3px;font-size:13px;border-radius:17px}#gift-cards div>svg{width:46px;height:46px;margin-bottom:2px}#gift-cards small{font-size:12px;margin-top:2px}#gift-sheet .cta{font-size:19px;min-height:46px;margin:4px 6px}#gift-sheet .nights svg{width:28px;height:28px}}
@media(prefers-reduced-motion:reduce){#gifts .ready,#gift-cards.pop div,.gift-shake{animation:none!important}.gift-bits{display:none}}`;
const moon='<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M43 6C20 5 7 20 9 36 11 52 26 61 41 58 50 56 56 51 58 45 40 49 28 37 31 22 32 15 36 9 43 6Z" fill="#ffe08a" stroke="#5b4a75" stroke-width="3.500" stroke-linejoin="round"/><path d="M15 34q3 3 6 1M21 45q5 4 10 2" fill="none" stroke="#5b4a75" stroke-width="3" stroke-linecap="round"/></svg>';
const use=(id,more='')=>'<use href="#'+id+'" xlink:href="#'+id+'"'+more+'/>',pic=id=>'<svg viewBox="0 0 64 64" aria-hidden="true">'+use(id)+'</svg>';
const picture=id=>pic(document.getElementById(id+'-icon')?id+'-icon':document.getElementById(id)?id:'gift-icon');
const {min,max,hypot,floor,random}=Math;

// ---- The five ways to unwrap. Each gets the stage, a picture of 400 x 300, calls play(sound,variant) and at last done().
// Every one of them can be done by tapping alone. They return {word, down(p), move?(p), up?(p)}; p is a place in the picture.
const wobble=e=>{e.classList.remove('gift-shake');void e.getBoundingClientRect();e.classList.add('gift-shake')};
const spin=(e,x,y)=>{e.style.transformOrigin=x+'px '+y+'px'};
const ways=[
  // 27: knock three times. Each time it hops higher, and somebody in there answers.
  function box({stage,color,play,done}){
    stage.innerHTML='<svg viewBox="0 0 400 300"><ellipse cx="200" cy="268" rx="118" ry="16" fill="#8a4b2a" opacity=".22"/><g class="all" color="'+color+'" stroke="#74402e" stroke-width="6" stroke-linejoin="round"><g class="who gift-part" stroke="none" stroke-width="1">'+use('lili-icon',' x="146" y="96" width="108" height="108"')+'</g><path fill="currentColor" d="M110 146h180v104q0 16-16 16H126q-16 0-16-16Z"/><path fill="#fff1b8" d="M180 146h40v120h-40z"/><g class="lid gift-part"><path fill="currentColor" d="M94 106h212v44H94z"/><path fill="#fff1b8" d="M180 106h40v44h-40z"/><path fill="#fff1b8" d="M200 102C120 118 104 38 152 42c28 0 44 32 48 60 4-28 20-60 48-60 48-4 32 76-48 60Z"/></g></g></svg>';
    const all=stage.querySelector('.all'),lid=stage.querySelector('.lid'),who=stage.querySelector('.who');spin(all,200,260);let n=0;
    return {word:'Постучи по подарку!',down(){
      if(n>2)return;n++;wobble(all);play('box',n);
      if(n<3){lid.style.transform='translateY('+-8*n+'px)';if(n===2)play('bark',1);return}
      lid.style.transform='translate(90px,-170px) rotate(50deg)';lid.style.opacity='0';who.style.transform='translateY(-44px)';play('bark',2);done(900)
    }}
  },
  // 28: a frozen window, the new games shine through it. The finger, or a lot of taps, rubs the frost off.
  function frost({stage,cards,play,done}){
    stage.classList.add('ice');
    stage.innerHTML='<svg viewBox="0 0 400 300">'+cards.slice(0,4).map((c,i)=>'<svg x="'+(i%2?214:62)+'" y="'+(i>1?156:20)+'" width="124" height="124" viewBox="0 0 64 64">'+use(c.icon+'-icon')+'</svg>').join('')+'</svg><canvas></canvas>';
    // The frost covers all of the stage, also what is wider than the picture; the places are those of the picture.
    const c=stage.querySelector('canvas'),g=c.getContext('2d'),k=min(stage.clientWidth/400,stage.clientHeight/300)||1,W=c.width=Math.ceil(stage.clientWidth/k)||400,H=c.height=Math.ceil(stage.clientHeight/k)||300,left=(W-400)/2,top=(H-300)/2,sky=g.createLinearGradient(0,0,W,H);sky.addColorStop(0,'#eaf8ff');sky.addColorStop(.5,'#b9e0f5');sky.addColorStop(1,'#dff3ff');g.fillStyle=sky;g.fillRect(0,0,W,H);g.translate(left,top);
    g.strokeStyle='#ffffffcc';g.lineCap='round';
    for(let i=0;i<34;i++){const x=random()*W-left,y=random()*H-top,r=12+random()*30;g.lineWidth=2+random()*2;for(let k=0;k<6;k++){const a=k*Math.PI/3+i,q=(d,b)=>[x+Math.cos(a+b)*d*r,y+Math.sin(a+b)*d*r];g.beginPath();g.moveTo(x,y);g.lineTo(...q(1,0));for(const b of [-.32,.32]){g.moveTo(...q(.6,0));g.lineTo(...q(.92,b))}g.stroke()}}
    const clean={},place=(x,y)=>floor(x/40)+' '+floor(y/37.5);let last=null,on=true,rubbed=0,wide=42;g.globalCompositeOperation='destination-out';
    function rub(p,r=42){
      const from=last||p,n=max(1,Math.ceil(hypot(p.x-from.x,p.y-from.y)/12));
      for(let i=1;i<=n;i++){const x=from.x+(p.x-from.x)*i/n,y=from.y+(p.y-from.y)*i/n;g.beginPath();g.arc(x,y,r,0,7);g.fill();for(let u=0;u<10;u++)for(let v=0;v<8;v++)if(hypot(u*40+20-x,v*37.5+19-y)<r+2)clean[u+' '+v]=1}
      last=p;rubbed+=n;if(rubbed>5){rubbed=0;play('volley',1)}
      if(on&&Object.keys(clean).length>46){on=false;c.style.transition='opacity .5s';c.style.opacity='0';play('found',2);done(800)}
    }
    return {word:'Потри окошко пальчиком!',down(p){
      // Whoever knocks at one and the same spot makes the hole wider each time.
      if(clean[place(p.x,p.y)])wide+=12;last=null;rub(p,wide)
    },move:p=>rub(p),up(){last=null}}
  },
  // 29: a cracker. The string follows the finger; let go far enough down, or pluck it three times, and it bangs.
  function cracker({stage,color,play,done}){
    stage.innerHTML='<svg viewBox="0 0 400 300"><g class="all"><g transform="rotate(24 200 130)"><path class="mouth gift-part" fill="#ffe27a" stroke="#74402e" stroke-width="6" d="M142 40q58-26 116 0v14q-58-24-116 0Z"/><path fill="'+color+'" stroke="#74402e" stroke-width="6" stroke-linejoin="round" d="m142 50 38 130q20 9 40 0l38-130q-58-24-116 0Z"/><path fill="none" stroke="#fff1b8" stroke-width="11" d="M153 88q47-20 94 0M165 130q35-15 70 0"/></g></g><path class="string" fill="none" stroke="#74402e" stroke-width="5" stroke-linecap="round"/><g class="ring"><circle r="19" fill="none" stroke="#74402e" stroke-width="13"/><circle r="19" fill="none" stroke="#ffd23f" stroke-width="7"/></g></svg>';
    const all=stage.querySelector('.all'),string=stage.querySelector('.string'),ring=stage.querySelector('.ring');spin(all,200,150);
    let held=null,pull=0,plucks=0,on=true;
    function draw(){string.setAttribute('d','M180 178Q178 '+(200+pull*.4)+' 176 '+(208+pull));ring.setAttribute('transform','translate(176 '+(228+pull)+')')}
    function bang(){on=false;pull=0;draw();wobble(all);stage.querySelector('.mouth').style.transform='translate(-40px,-190px) rotate(-80deg)';stage.querySelector('.mouth').style.opacity='0';play('pop',3);play('win',0);done(500)}
    draw();
    return {word:'Тяни за колечко вниз!',down(p){if(on){held=p;pull=8;draw();play('paper',1)}},move(p){if(on&&held){pull=max(0,min(50,p.y-held.y));draw()}},
      up(){if(!on||!held)return;held=null;if(pull>34||++plucks>2)bang();else{pull=0;draw();wobble(all);play('spring',plucks)}}}
  },
  // 30: hide and seek. In one of three boxes is Winter, never in the first one, or there would be nothing to laugh at.
  function seek({stage,play,done,say}){
    const tints=['#ff8f86','#7cc7f2','#ffcf5a'];
    stage.innerHTML='<svg viewBox="0 0 400 300">'+[0,1,2].map(i=>'<g class="box" transform="translate('+(72+i*128)+' 0)"><g class="who gift-part"></g><path fill="'+tints[i]+'" stroke="#74402e" stroke-width="5" stroke-linejoin="round" d="M-50 150H50v90q0 12-12 12h-76q-12 0-12-12Z"/><g class="lid gift-part"><path fill="'+tints[i]+'" stroke="#74402e" stroke-width="5" stroke-linejoin="round" d="M-58 124H58v28H-58z"/></g>'+use('paw',' x="-20" y="180" width="40" height="40" color="#fff6de"')+'</g>').join('')+'</svg>';
    const boxes=Array.from(stage.querySelectorAll('.box')),open=[];let tried=0,on=true;
    const guests=[['socks-icon','Тут носочки!'],['mouse-icon','Тут мышка!']];
    return {word:'Где спрятался Винтер?',down(p){
      const i=max(0,min(2,floor((p.x-8)/128)));if(!on||open[i])return;open[i]=1;tried++;
      const found=tried===3||tried===2&&random()<.5,who=boxes[i].querySelector('.who'),lid=boxes[i].querySelector('.lid'),guest=guests[tried-1]||guests[0];
      const id=found?'winter-icon':document.getElementById(guest[0])?guest[0]:'paw';who.innerHTML=use(id,' x="-46" y="140" width="92" height="92"');void who.getBoundingClientRect();
      lid.style.transform='translate(34px,-96px) rotate(70deg)';lid.style.opacity='0';who.style.transform='translateY('+(found?-92:-70)+'px)';play('box',i);
      if(found){on=false;say('Вот он!');play('meow',1);done(1100)}else{say(guest[1]+' Ищи ещё!');play(tried===1?'duck':'mouse',1)}
    }}
  },
  // 31: five dark lamps. The nearest one to the finger lights up, however far it is, with all of them the star.
  function tree({stage,play,done}){
    stage.classList.add('night');
    const lamps=[[200,104,'#ff6b62'],[164,158,'#ffd23f'],[238,164,'#5bc8ff'],[140,218,'#7ddc6a'],[256,222,'#ff8ad1']],star='m200 14 10 21 23 3-17 16 4 23-20-11-20 11 4-23-17-16 23-3Z';
    stage.innerHTML='<svg viewBox="0 0 400 300"><g fill="#fff" opacity=".7">'+[[40,50],[88,120],[330,60],[362,150],[60,210],[316,236],[120,34],[284,28]].map(q=>'<circle cx="'+q[0]+'" cy="'+q[1]+'" r="3"/>').join('')+'</g><path fill="#a5683f" stroke="#4a2c22" stroke-width="5" d="M184 250h32v38h-32z"/><path fill="#3f9d60" stroke="#24523a" stroke-width="6" stroke-linejoin="round" d="m200 50 48 66h-22l46 60h-26l48 78H106l48-78h-26l46-60h-22Z"/><path fill="none" stroke="#24523a" stroke-width="4" d="M168 128q36 22 66 2M150 190q50 28 102 2"/>'+lamps.map(l=>'<g class="lamp"><circle class="glow" cx="'+l[0]+'" cy="'+l[1]+'" r="30" fill="'+l[2]+'" opacity="0"/><circle class="bulb" cx="'+l[0]+'" cy="'+l[1]+'" r="13" fill="#5d6680" stroke="#24304a" stroke-width="4"/></g>').join('')+'<path class="star" fill="#8f8aa8" stroke="#4a3f66" stroke-width="5" stroke-linejoin="round" d="'+star+'"/></svg>';
    const groups=Array.from(stage.querySelectorAll('.lamp')),lit=[];
    return {word:'Зажги ёлку!',down(p){
      let best=-1,near=1e9;lamps.forEach((l,i)=>{const d=hypot(l[0]-p.x,l[1]-p.y);if(!lit[i]&&d<near){near=d;best=i}});if(best<0)return;
      lit[best]=1;groups[best].querySelector('.glow').setAttribute('opacity','.45');groups[best].querySelector('.bulb').setAttribute('fill',lamps[best][2]);const n=lit.filter(Boolean).length;play('found',n);
      if(n===5){const s=stage.querySelector('.star');s.setAttribute('fill','#ffd23f');spin(s,200,48);wobble(s);done(700)}
    }}
  }
];

// `play` opens what stands behind the yellow button, `season()`: some games of the yard are others in summer. `free()`: the first screen is there with nothing over it.
export function makeGifts({sound,play,free=()=>true,season=()=>'winter',book=giftBook()}){
  const $=id=>document.getElementById(id);
  document.head.appendChild(Object.assign(document.createElement('style'),{textContent:css}));
  document.body.insertAdjacentHTML('afterbegin','<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'+giftIcons+'</defs></svg>');
  const row=document.createElement('div');row.id='gifts';row.setAttribute('role','group');row.setAttribute('aria-label','Подарки');$('hero').appendChild(row);
  const win=document.createElement('div');win.id='gift-window';win.hidden=true;win.innerHTML='<section id="gift-sheet" role="dialog" aria-modal="true" aria-label="Подарок"></section>';document.body.appendChild(win);
  const sheet=$('gift-sheet'),noise=(name,n)=>{sound.unlock();sound.play(name,n)};let act=null,timer=0,from=null;
  // A child taps twice, and goes on drumming when the lid is off already: until `calm` nothing beside the window counts, until
  // `landed` none of the buttons under the new games.
  let calm=0,landed=0,dragged=false;
  const state=d=>!reached(d.day)?'shut':book.opened(d.day)?'done':'ready';
  function draw(){
    // All of them unwrapped, and the last day over: the first screen is as it was.
    row.hidden=calendar.all||days.every(d=>state(d)==='done')&&today()>days[days.length-1].day;if(row.hidden)return;
    row.innerHTML='';days.forEach((d,i)=>{
      const is=state(d),b=document.createElement('button');b.type='button';b.className=is;b.style.color=is==='shut'?'':colors[i%colors.length];
      b.innerHTML=pic(is==='done'?'gift-open-icon':'gift-icon')+(is==='shut'?'<s>'+picture('lock')+'</s>':'')+'<b>'+ +d.day.slice(8)+'</b>';
      b.setAttribute('aria-label',+d.day.slice(8)+' декабря: '+(is==='shut'?'пока закрыто':is==='ready'?'новый подарок!':'подарок открыт'));b.onclick=()=>{noise('tap');open(d)};row.appendChild(b)
    })
  }
  function hide(){if(win.hidden)return;clearTimeout(timer);act=null;win.hidden=true;sheet.innerHTML='';draw();const b=from&&row.children[days.indexOf(from)];if(b)b.focus({preventScroll:true});from=null}
  function page(title,text){
    act=null;clearTimeout(timer);calm=Date.now()+600;landed=0;win.hidden=false;sheet.innerHTML='<button id="gift-close" aria-label="Закрыть">×</button><h2></h2><p></p>';sheet.scrollTop=0;
    sheet.querySelector('h2').textContent=title;sheet.querySelector('p').textContent=text;$('gift-close').onclick=()=>{noise('tap');hide()}
  }
  const button=(text,f,cls='')=>{const b=document.createElement('button');b.type='button';b.className='cta '+cls;b.textContent=text;b.onclick=()=>{if(Date.now()<landed)return;noise('tap');f()};sheet.appendChild(b);return b};
  function cards(d,cls){
    const box=document.createElement('div');box.id='gift-cards';box.className=cls;
    inside(d,season()).forEach((c,i)=>{const q=document.createElement('div');q.innerHTML=picture(c.icon)+(cls==='grey'?'<s>'+picture('lock')+'</s>':'')+'<span></span><small></small>';q.children[q.children.length-2].textContent=c.title;q.lastChild.textContent=c.place==='yard'?'Во дворе':'Дома';q.style.animationDelay=.12*i+'s';box.appendChild(q)});sheet.appendChild(box)
  }
  function confetti(){
    const box=document.createElement('div');box.className='gift-bits';for(let i=0;i<34;i++){const e=document.createElement('i');e.style.background=colors[i%5];box.appendChild(e)}
    document.body.appendChild(box);void box.getBoundingClientRect();
    for(const e of Array.from(box.children)){const a=random()*6.28,r=120+random()*260;e.style.transform='translate('+Math.cos(a)*r+'px,'+(Math.sin(a)*r*.8+140)+'px) rotate('+(random()*900-450)+'deg)';e.style.opacity='0'}
    setTimeout(()=>box.remove(),1900)
  }
  function show(d,pop){
    page(pop?'Новые игры!':'Игры из подарка',pop?'Ищи их под кнопкой «Игры».':'Они уже ждут тебя!');cards(d,pop?'pop':'');if(pop){calm=landed=Date.now()+1100;confetti();noise('win')}
    const more=book.ready()[0];if(more)button('Ещё подарок!',()=>open(more),'next');
    button('Играть!',()=>{hide();play()}).focus({preventScroll:true})
  }
  function open(d){
    const is=state(d),i=days.indexOf(d);from=d;
    if(is==='done'){show(d,false);return}
    if(is==='shut'){const w=when(d.day);page(w==='завтра'?'Откроется завтра!':'Откроется '+w,sleeps(d.day));const n=document.createElement('div');n.className='nights';const left=nights(d.day);n.innerHTML=Array.from({length:min(7,left)},()=>moon).join('');sheet.appendChild(n);cards(d,'grey');button('Хорошо!',hide).focus({preventScroll:true});return}
    page('Подарок!','');const stage=document.createElement('div');stage.className='stage';sheet.appendChild(stage);
    let over=false;act=ways[i%ways.length]({stage,color:colors[i%colors.length],cards:inside(d,season()),play:noise,say:t=>{sheet.querySelector('p').textContent=t},
      done(ms){if(over)return;over=true;book.unwrap(d.day);timer=setTimeout(()=>show(d,true),ms)}});
    sheet.querySelector('p').textContent=act.word;stage.setAttribute('role','button');stage.tabIndex=0;stage.setAttribute('aria-label',act.word);
    listen(stage);stage.focus({preventScroll:true})
  }
  // A finger or the mouse, in the measure of the picture. Safari 11 has no pointer events. Enter does what a tap does.
  // The newest finger counts: a thumb may lie on the picture because it holds the phone.
  function listen(stage){
    let id=null,touched=-1e4;const at=t=>{const r=stage.getBoundingClientRect(),k=min(r.width/400,r.height/300);return {x:(t.clientX-r.left-r.width/2)/k+200,y:(t.clientY-r.top-r.height/2)/k+150}},mine=e=>Array.from(e.changedTouches).find(t=>t.identifier===id);
    const go=(f,p)=>{if(act&&act[f])act[f](p)};
    stage.addEventListener('touchstart',e=>{touched=Date.now();if(e.cancelable)e.preventDefault();const t=e.changedTouches[0];if(id!==null)go('up',at(t));id=t.identifier;go('down',at(t))},{passive:false});
    stage.addEventListener('touchmove',e=>{if(e.cancelable)e.preventDefault();const t=mine(e);if(t)go('move',at(t))},{passive:false});
    for(const n of ['touchend','touchcancel'])stage.addEventListener(n,e=>{const t=mine(e);if(t){id=null;go('up',at(t))}});
    let mouse=false;stage.addEventListener('mousedown',e=>{if(Date.now()-touched<900)return;mouse=true;go('down',at(e))});stage.addEventListener('mousemove',e=>{if(mouse)go('move',at(e))});for(const n of ['mouseup','mouseleave'])stage.addEventListener(n,e=>{if(mouse){mouse=false;go('up',at(e))}});
    stage.addEventListener('keydown',e=>{if(e.code!=='Enter'&&e.code!=='Space')return;e.preventDefault();const r=()=>({x:40+random()*320,y:40+random()*220}),p=r();go('down',p);go('up',p)})
  }
  // The mouse may pull the string far out of the window and let go there: for the browser that is a click beside it.
  win.addEventListener('mousedown',e=>{dragged=e.target!==win});
  win.addEventListener('click',e=>{const was=dragged;dragged=false;if(e.target===win&&!was&&Date.now()>calm)hide()});
  // While it is open no key goes to the page behind it.
  window.addEventListener('keydown',e=>{if(win.hidden)return;if(e.code==='Escape')hide();else if(win.contains(e.target)||e.code==='Tab')return;e.stopPropagation();e.preventDefault()},true);
  win.addEventListener('keydown',e=>e.stopPropagation());
  // The page has been open over night: a new one brings the new gift, as soon as nobody plays.
  function wake(){if(!document.hidden&&win.hidden&&free()&&stale())location.reload()}
  document.addEventListener('visibilitychange',wake);setInterval(wake,20000);
  draw();return {draw,open,hide,showing:()=>!win.hidden,ways:ways.length}
}
