import * as T from 'three';
import {texture} from '../kit.js';
import {tunes,names,chords,code} from './strings-tunes.js';
import {pictures,longest,LEAD,BASS} from './strings.js';
import {stringsIcons} from './strings-icons.js';
import {stringsGaps,stringsRecipes} from './strings-sound.js';

// The guitar one can play, see strings.js: the neck on the screen, the cards under it, the guitar on the knees and
// the notes that fly up. The neck is one canvas: string 1, the thin one, is on top, as in a tablature. On the left
// the open strings with their names, then three frets, on the right the hole over which one strums.
export {stringsIcons,stringsGaps,stringsRecipes};
const css=`
#hud.strings-on>*:not(.ask):not(#strings):not(#play-medal):not(#play-awards):not(#tip):not(#stats):not(#score){visibility:hidden!important}
#hud.strings-on #score>*:not(#pause){visibility:hidden!important}
#hud.strings-on~#stick,#hud.strings-on #stick{display:none!important}
#strings{position:absolute;left:0;right:0;bottom:0;pointer-events:auto;display:flex;flex-direction:column;z-index:3;touch-action:none;-webkit-user-select:none;user-select:none;padding:0 0 6px;background:linear-gradient(#7a432900,#7a4329cc 12%,#6b3825)}
#strings[hidden]{display:none}
#strings svg{display:block;pointer-events:none}
#strings button{pointer-events:auto;flex:none;position:relative;box-sizing:border-box;display:flex;align-items:center;justify-content:center;padding:0;margin:3px 4px;border-radius:18px;border:3px solid #a4603d;background:#fffdf2;color:#5f3a30;box-shadow:0 3px 0 #a4603d;font-weight:bold;min-width:0;min-height:0}
#strings button.on{background:#ffe07a;border-color:#7a3a28;box-shadow:0 1px 0 #7a3a28;transform:translateY(2px)}
#strings-top,#strings-low{display:flex;align-items:center;justify-content:center;flex:none;padding:2px 4px}
#strings-top button{width:66px;height:58px}#strings-top button svg{width:48px;height:48px}
#strings-top u{flex:1 1 auto}
#strings-top button.small{width:52px;height:52px;border-radius:50%}#strings-top button.small svg{width:36px;height:36px}
#strings-top button.shut{font-size:30px;line-height:1;background:#ffd9cf}
#strings-neck{display:block;flex:none;touch-action:none;border-top:4px solid #e9b572;border-bottom:4px solid #4d2418;box-shadow:0 3px 10px #2b120c80}
#strings-low{min-height:84px;justify-content:flex-start;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch}
#strings-low:empty{min-height:10px}
#strings-low .row{display:flex;align-items:center;margin:0 auto;flex:none}
#strings-low button{flex-direction:column;width:84px;height:76px;font-size:12px;line-height:1.05}#strings-low button svg{width:46px;height:46px}
#strings-low button.chord{width:92px;font-size:20px;flex-direction:row;color:#fff}#strings-low button.chord svg{width:44px;height:56px;margin-left:5px}
#strings-low button.go{width:auto;min-width:76px;padding:0 12px;flex-direction:row;font-size:17px;background:#c8f0a0;border-color:#3b7a35;box-shadow:0 3px 0 #3b7a35}#strings-low button.go svg{margin-right:6px}
#strings-low button b{position:absolute;right:-7px;top:-8px;width:30px;height:30px;padding:0;border-radius:50%;background:#fffdf2;border:2px solid #a4603d}#strings-low button b svg{width:26px;height:26px}
#strings-low .word{color:#fff5dc;font-size:20px;font-weight:bold;margin:0 10px;text-shadow:0 2px 0 #4a1e1a;white-space:nowrap}
#strings-low .dots{display:flex;align-items:center}#strings-low .dots i{display:block;width:26px;height:26px;margin:0 4px;border-radius:50%;border:3px solid #fff5dc;background:#4a1e1a66;box-sizing:border-box}#strings-low .dots i.y{background:#7fd06a}#strings-low .dots i.now{background:#ffe07a;transform:scale(1.2)}
#strings-low .bar{width:220px;height:22px;border-radius:11px;border:3px solid #fff5dc;background:#4a1e1a66;overflow:hidden;margin:0 10px}#strings-low .bar i{display:block;height:100%;width:0;background:#7fd06a}
#strings-low .stars{display:flex}#strings-low .stars svg{width:52px;height:52px;margin:0 1px}#strings-low .stars svg.no{opacity:.25}
#strings-low .song{position:relative;display:flex;flex:none}#strings-low .song{margin:0 22px 0 4px}#strings #strings-low .song button.mini{width:34px;height:34px;border-radius:50%;margin:0;position:absolute;right:-19px;top:0;font-size:18px}#strings #strings-low .song button.mini.no{top:auto;bottom:0}#strings #strings-low .song button.mini svg{width:24px;height:24px}
#strings.phone #strings-top button{width:56px;height:50px;margin:2px}#strings.phone #strings-top button svg{width:40px;height:40px}#strings.phone #strings-top button.small{width:44px;height:44px}#strings.phone #strings-top button.small svg{width:30px;height:30px}
#strings.phone #strings-low button{width:70px;height:68px;margin:3px}#strings.phone #strings-low button.chord{width:62px;height:70px;flex-direction:column;font-size:15px}#strings.phone #strings-low button.chord svg{width:32px;height:40px;margin:0}#strings.phone #strings-low button.go{width:auto;font-size:14px;padding:0 8px}#strings.phone #strings-low button.go svg{width:36px;height:36px}
#strings.phone #strings-low .bar{width:110px;margin:0 6px}#strings.phone #strings-low .word{font-size:16px;margin:0 5px}#strings.phone #strings-low .dots i{width:20px;height:20px;margin:0 2px}#strings.phone #strings-low .stars svg{width:27px;height:27px}#strings.phone #strings-low .done button{width:56px}#strings.phone #strings-low .done button.go{width:auto;min-width:0;padding:0 7px}#strings.phone #strings-low .done button.go svg{width:30px;height:30px;margin-right:3px}#strings.phone #strings-low .names .word{display:none}#strings.phone #strings-low .names button{width:43px;height:56px;margin:2px;border-radius:13px}#strings.phone #strings-low .names button svg{width:34px;height:34px}#strings.phone #strings-low button{font-size:11px}
#strings.wide{flex-direction:row;padding:0;align-items:stretch}#strings.wide #strings-top{flex-direction:column;width:58px;padding:0}#strings.wide #strings-top u{display:none}#strings.wide #strings-top button,#strings.wide #strings-top button.small{width:50px;height:40px;margin:2px;border-radius:14px}#strings.wide #strings-top button svg,#strings.wide #strings-top button.small svg{width:32px;height:32px}
#strings.wide #strings-low{width:128px;min-height:0;overflow-x:hidden;overflow-y:auto;padding:0;align-items:flex-start}#strings.wide #strings-low .row{flex-wrap:wrap;justify-content:center;width:124px;margin:auto}#strings.wide #strings-low button{width:56px;height:62px;margin:2px;font-size:10px}#strings.wide #strings-low button svg{width:34px;height:34px}#strings.wide #strings-low button.go{width:112px;height:44px;font-size:13px}#strings.wide #strings-low .word{white-space:normal;text-align:center;font-size:15px}#strings.wide #strings-low .bar{width:96px}#strings.wide #strings-low .stars svg{width:36px;height:36px}#strings.wide{background:#6b3825}#strings-low .foot{transition:transform .09s}#strings.wide #strings-low .dots{flex-wrap:wrap;justify-content:center}
@media(prefers-reduced-motion:reduce){#strings button.on{transform:none}}`;
const {PI,sin,cos,min,max,abs,exp,round,floor}=Math,tau=PI*2,smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};
// One colour for each string, the same on the neck, in the cards and in the notes that fly.
export const colours=['#ff6b81','#ff9f43','#ffd93d','#6bd968','#4fb3ff','#b98cff'];
const hand=['','1','2','3'];
const use=(id,cls)=>`<svg viewBox="0 0 64 64" aria-hidden="true"${cls?' class="'+cls+'"':''}><use href="#${id}-icon" xlink:href="#${id}-icon"/></svg>`;
const tint={Am:'#5b7fd1',Dm:'#8a63c9',E:'#e08a1e',C:'#4c9f50'};
// A chord as in a book: six strings, three frets, where the fingers lie. String 1 on the right, as one draws it.
function diagram(ch){
  let g='';for(let s=0;s<6;s++)g+=`<path d="M${39-s*6.6} 12V54" stroke="#fff" stroke-width="1.500"/>`;for(let f=0;f<4;f++)g+=`<path d="M6 ${12+f*14}H39" stroke="#fff" stroke-width="${f?1.5:4}"/>`;
  ch.frets.forEach((f,s)=>{const x=39-s*6.6;g+=f>0?`<circle cx="${x}" cy="${5+f*14}" r="4.600" fill="#ffe07a"/><text x="${x}" y="${8.4+f*14}" font-size="8" font-weight="bold" text-anchor="middle" fill="#5f3a30">${ch.hand[s]}</text>`:f<0?`<path d="M${x-2} 3l4 5M${x+2} 3l-4 5" stroke="#fff" stroke-width="1.500"/>`:`<circle cx="${x}" cy="5.500" r="2.200" fill="none" stroke="#fff" stroke-width="1.400"/>`});
  return `<svg viewBox="0 0 45 58" aria-hidden="true">${g}</svg>`
}

export function stringsParts({scene,models,lightDevice,reduced,find,tools}){
  const root=new T.Group();root.name='Strings';
  // ---- Notes that fly up. Two pictures, tinted.
  const map=texture(64,64,c=>{c.lineCap=c.lineJoin='round';const draw=()=>{c.beginPath();c.moveTo(27,46);c.lineTo(27,16);c.lineTo(50,10);c.lineTo(50,38);c.stroke()};
    c.strokeStyle='#5b2a3a';c.lineWidth=12;draw();for(const [x,y] of [[21,47],[44,39]]){c.beginPath();c.ellipse(x,y,10,8,-.3,0,7);c.fillStyle='#5b2a3a';c.fill()}
    c.strokeStyle='#fff';c.lineWidth=6;draw();for(const [x,y] of [[21,47],[44,39]]){c.beginPath();c.ellipse(x,y,7,5.5,-.3,0,7);c.fillStyle='#fff';c.fill()}});
  const flying=[];for(let i=0;i<(lightDevice?6:10);i++){const m=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}));m.visible=false;root.add(m);flying.push({m,t:9,x:0,y:0,z:0,way:0})}
  let turn=0;
  function fly(d){const n=flying[turn++%flying.length];n.t=0;const side=turn%2?1:-1;n.x=1.42;n.y=.86;n.z=d.z+side*(.24+.03*(d.c>>2));n.way=side*(.30+.06*(turn%3));n.m.material.color.set(colours[d.c>>2])}

  // ---- The guitar itself: it lies on the sofa, on her knees, before their paws. Only its matrix is touched, so its place on the sofa is never lost.
  let body=null,was=0,shape='';const A=new T.Vector3(),B=new T.Vector3(),S=new T.Vector3(),U=new T.Vector3(),P=new T.Quaternion(),Q=new T.Quaternion(),E=new T.Euler(),M=new T.Matrix4(),W=new T.Matrix4(),R=new T.Matrix4();
  function carry(g,w,t){
    if(!body)body=find('lounge','Guitar');if(!body)return;
    const h=g&&['girl','dog','cat','red'].find(h=>g.on[h]&&g.on[h].role===LEAD),b=h&&w.body(h),q=h&&g.on[h],k=b?smooth(q.k):0;
    if(!k){if(was){was=0;body.updateMatrix();body.matrixWorldNeedsUpdate=true;tools.shadows()}return}
    const kid=h==='girl',dog=h==='dog',beat=exp(-q.hit*7)*.012;
    W.makeRotationY(b.heading);W.setPosition(b.x,b.y,b.z);
    if(kid){A.set(-.02,.845-beat,.165);E.set(-.20,-.10,PI+.24)}else{A.set(.0,(dog?.115:.10)-beat,dog?.34:.30);E.set(-.62,0,.05)}
    const size=kid?.56:.66;R.makeRotationFromEuler(E);R.setPosition(A);W.multiply(R).decompose(B,Q,S);
    // Home, as the sofa has it.
    M.compose(body.position,P.setFromEuler(body.rotation),U.set(1,1,1)).premultiply(body.parent.matrixWorld).decompose(A,P,S);
    B.lerpVectors(A,B,k);B.y+=.22*sin(PI*k);P.slerp(Q,k);S.setScalar(1+(size-1)*k);
    M.compose(B,P,S);R.copy(body.parent.matrixWorld).invert();body.matrix.multiplyMatrices(R,M);body.matrixWorldNeedsUpdate=true;
    if(was<1&&k>=1||!was)tools.shadows();was=k
  }

  // ---- The page
  let box,neck,ctx,low,top,view=null,rows=50,W0=0,H0=0,dpr=1,back=null,state={},vib=[0,0,0,0,0,0],glow=['','','','','',''],far=[0,0,0,0,0,0],spark=[],clock=0,drawn=0,game=null,trash=-1;
  const el=(tag,id,at)=>{const e=document.createElement(tag);e.id=id;at.appendChild(e);return e};
  const cols=()=>{const a=.155*W0,f=.195*W0;return [0,a,a+f,a+2*f,a+3*f,W0]},row=s=>game&&game.have.flip?5-s:s,yOf=s=>(row(s)+.5)*rows;
  const xOf=c=>{const q=cols(),f=c&3;return f?(q[f]+q[f+1])/2:q[1]*(q[1]>84?.60:.5)};
  function build(){
    if(box)return;
    if(!document.getElementById('strings-style'))document.head.appendChild(Object.assign(document.createElement('style'),{id:'strings-style',textContent:css}));
    box=el('div','strings',document.getElementById('hud'));box.hidden=true;top=el('div','strings-top',box);neck=el('canvas','strings-neck',box);low=el('div','strings-low',box);ctx=neck.getContext('2d');
    // One listener for all the cards: they are drawn anew whenever something changes.
    box.addEventListener('click',e=>{let b=e.target;while(b&&b!==box&&!b.dataset.do)b=b.parentNode;if(!b||b===box||!game||!game.board())return;act(b.dataset.do,b.dataset.v||'')});
    const at=(x,y)=>{const r=neck.getBoundingClientRect(),q=cols();x-=r.left;y-=r.top+neck.clientTop;let c=4;for(let i=0;i<4;i++)if(x<q[i+1]){c=i;break}const n=floor(y/rows);return {s:row(max(0,min(5,n))),n:max(0,min(5,n)),c,out:n<-1||n>6}};
    const fingers={};
    const press=(id,x,y)=>{if(!game||!game.board())return;const p=at(x,y);fingers[id]=p;hit(p.s,p.c,false)};
    const move=(id,x,y)=>{
      const f=fingers[id];if(!f||!game||!game.board())return;const p=at(x,y);if(p.out)return;
      // Over the strings, one after the other, also when the finger was quicker than the screen.
      const way=p.n>f.n?1:-1;while(f.n!==p.n){f.n+=way;hit(row(f.n),p.c,true)}f.c=p.c;f.slid=f.slid||p.s!==f.s;f.s=p.s
    };
    const up=id=>{const f=fingers[id];if(!f)return;delete fingers[id];if(game&&game.board()&&!f.slid)game.lift(f.s)};
    const each=(e,f)=>{for(let i=0;i<e.changedTouches.length;i++){const t=e.changedTouches[i];f(t.identifier,t.clientX,t.clientY)}};
    neck.addEventListener('touchstart',e=>{e.preventDefault();each(e,press)},{passive:false});neck.addEventListener('touchmove',e=>{e.preventDefault();each(e,move)},{passive:false});
    for(const n of ['touchend','touchcancel'])neck.addEventListener(n,e=>{e.preventDefault();each(e,up)},{passive:false});
    neck.addEventListener('mousedown',e=>{e.preventDefault();press('m',e.clientX,e.clientY)});window.addEventListener('mousemove',e=>{if(fingers.m)move('m',e.clientX,e.clientY)});window.addEventListener('mouseup',()=>up('m'));
    // On a computer: 1…6 are the strings, 1 the thin one.
    window.addEventListener('keydown',e=>{if(!game||!game.board()||box.hidden||e.repeat||!/^Digit[1-6]$/.test(e.code)||/INPUT/.test(e.target.tagName))return;hit(+e.code[5]-1,0,false)})
  }
  const hit=(s,c,slid)=>{game.touch(s,c,slid)};
  function act(what,v){
    const g=game;tools.play('strings-pick',null,.5);
    if(what!=='drop')trash=-1;
    if(what==='off')g.leave();else if(what==='mode')g.mode(v);else if(what==='flip'){g.flip();back=null}
    else if(what==='chord')g.strum(+v);else if(what==='again'){const t=g.board().task;if(t)g.pick(t.id,t.kind);else g.again()}
    else if(what==='tune')g.pick(v,0);else if(what==='foot')g.pick(v,1);else if(what==='heart')g.pick(v,2);else if(what==='list')g.mode(/^own/.test(g.board().task&&g.board().task.id)?'own':'tune');
    else if(what==='rec')g.record();else if(what==='name')g.keepSong(+v);else if(what==='play')g.playSong(+v);
    // The first touch asks, the second one throws it away.
    else if(what==='drop'){if(trash===+v){trash=-1;g.dropSong(+v)}else trash=+v}
    state.low=''
  }
  const b=(what,v,inner,cls='',name='')=>`<button data-do="${what}" data-v="${v}"${cls?' class="'+cls+'"':''}${name?' aria-label="'+name+'"':''}>${inner}</button>`;
  function layout(){
    const w=window.innerWidth,h=window.innerHeight,wide=h<520&&w>h,phone=!wide&&w<600;
    const key=[w,h,window.devicePixelRatio].join();if(state.size===key)return;state.size=key;
    box.className=wide?'wide':phone?'phone':'';rows=wide?max(44,min(48,floor(h*.115))):phone?max(44,min(56,floor(h*.055))):max(44,min(62,floor(h*.066)));
    W0=wide?w-186:w;H0=rows*6;dpr=min(lightDevice?1.25:2,window.devicePixelRatio||1);
    neck.style.width=W0+'px';neck.style.height=H0+'px';neck.width=round(W0*dpr);neck.height=round(H0*dpr);back=null
  }
  function cards(g){
    const d=g.board(),lead=d.role===LEAD,tabs=lead?[['free','strings-hands','Побренчать'],['echo','strings-ear','Повтори'],['tune','strings-song','Мелодия'],['own','strings-own','Моя мелодия']]:[];
    const head=d.role+d.mode;
    if(state.top!==head){state.top=head;top.innerHTML=tabs.map(([m,i,n])=>b('mode',m,use(i),d.mode===m?'on':'',n)).join('')+(lead?'':'<span class="word" style="color:#fff5dc;font-weight:bold;font-size:18px;margin-left:8px">Играем вместе!</span>')+'<u></u>'+b('flip','',use('strings-flip'),'small','Перевернуть струны')+b('off','','×','small shut','Положить гитару')}
    let html='',cls='';const e=d.echo,t=d.task,r=d.rec;
    if(!lead)html='<span class="word">'+(g.light()?'Держи бас!':'Подыграй!')+'</span>';
    else if(d.mode==='free'){if(d.paws)html='<span class="word">Лапой по струнам!</span>';else html=chords.map((c,i)=>`<button data-do="chord" data-v="${i}" class="chord${d.chord===i?' on':''}" style="background:${tint[c.id]}" aria-label="Аккорд ${c.id}">${c.title}${diagram(c)}</button>`).join('')+b('chord',-1,use('strings-open'),d.chord<0?'on':'','Без аккорда')}
    else if(e){const listen=e.phase==='show'||e.phase==='wait';html=`<span class="word">${listen?'Слушай!':e.phase==='good'?'Ура!':e.phase==='oops'?'Послушай ещё!':'Теперь ты!'}</span><div class="dots">`+e.list.map((c,i)=>`<i class="${!listen&&i<e.i?'y':!listen&&i===e.i&&e.phase==='play'?'now':listen&&i===e.k?'now':''}"></i>`).join('')+'</div>'+b('again','',use('strings-ear'),'','Ещё раз послушать')}
    else if(d.mode==='tune'&&!t)html=tunes.map(q=>b('tune',q.id,use('strings-'+q.id)+q.title+(g.have.learned[q.id]?'<b>'+use('strings-star')+'</b>':''))).join('');
    else if(t&&t.phase==='done'){
      const own=/^own/.test(t.id),star=n=>use('strings-star',n<t.stars?'':'no');cls='done';html='<div class="stars">'+star(0)+star(1)+star(2)+'</div>'+b('again','',use('strings-again'),'','Ещё раз')+
        (own?'':t.kind===0?b('foot',t.id,use('strings-foot')+'Под топот!','go'):g.have.learned[t.id]?b('heart',t.id,use('strings-heart')+'По памяти!','go'):'')+b('list','',use('strings-list'),'','Другая мелодия')
    }else if(t){cls='done';html=(t.kind===2?use('strings-heart').replace('<svg','<svg style="width:46px;height:46px"'):t.kind===1?use('strings-foot').replace('<svg','<svg class="foot" style="width:46px;height:46px"'):'')+'<div class="bar"><i></i></div>'+b('again','',use('strings-again'),'','Сначала')+(g.have.learned[t.id]?(t.kind!==1?b('foot',t.id,use('strings-foot'),'','Под топот'):'')+(t.kind!==2?b('heart',t.id,use('strings-heart'),'','По памяти'):''):'')+b('list','',use('strings-list'),'','Другая мелодия')}
    else if(r&&r.name){cls='names';html='<span class="word">Как назовём?</span>'+pictures.map((p,i)=>b('name',i,use('strings-p-'+p),'',p)).join('')}
    else if(r&&r.on)html=b('rec','',use('strings-stop'),'','Стоп')+'<span class="word">Играй!</span><div class="bar"><i style="background:#ee4b45"></i></div>';
    else html=b('rec','',use('strings-rec')+'Запись','','Записать мелодию')+(g.have.own.length?'':'<span class="word">Сыграй свою!</span>')+g.have.own.map((s,i)=>`<div class="song">${b('play',i,use('strings-p-'+pictures[s.pic]),d.playing===i?'on':'','Сыграть')}${b('tune','own:'+i,use('strings-song'),'mini','Учить')}${b('drop',i,trash===i?'?':'×','mini no'+(trash===i?' on':''),'Убрать')}</div>`).join('');
    if(state.low!==html){state.low=html;const keep=low.scrollLeft;low.innerHTML=html?'<div class="row '+cls+'">'+html+'</div>':'';low.scrollLeft=keep}
    const foot=t&&t.kind===1&&low.querySelector('.foot');if(foot){const down=g.now.foot<.15;if(state.foot!==down){state.foot=down;foot.style.transform=down?'translateY(7px) scale(1.2)':''}}
    const fill=t&&t.phase!=='done'?t.i/t.steps.length:r&&r.on?r.t/longest:-1;if(fill>=0){const i=low.querySelector('.bar i');if(i)i.style.width=round(fill*100)+'%'}
  }

  // The wood, the frets, the names: painted once.
  function wood(g){
    back=document.createElement('canvas');back.width=neck.width;back.height=neck.height;const c=back.getContext('2d'),q=cols(),bare=g.board().paws||g.board().role===BASS;c.scale(dpr,dpr);
    let k=c.createLinearGradient(0,0,0,H0);k.addColorStop(0,'#6d3b26');k.addColorStop(.5,'#5a2e1e');k.addColorStop(1,'#46221a');c.fillStyle=k;c.fillRect(0,0,W0,H0);
    c.strokeStyle='#ffffff0c';c.lineWidth=2;for(let i=0;i<14;i++){c.beginPath();const y=i*H0/14+5;c.moveTo(q[1],y);c.bezierCurveTo(W0*.4,y+7*sin(i),W0*.6,y-7*cos(i*2),q[4],y+4*sin(i*3));c.stroke()}
    // The head with the names.
    c.fillStyle='#d9924e';c.fillRect(0,0,q[1],H0);
    // The body with the hole.
    k=c.createLinearGradient(q[4],0,W0,0);k.addColorStop(0,'#ffb65a');k.addColorStop(1,'#f39a35');c.fillStyle=k;c.fillRect(q[4],0,W0-q[4],H0);
    const mx=(q[4]+W0)/2+4,my=H0/2,rr=min((W0-q[4])*.40,H0*.40);
    for(const [n,s] of [[1.14,'#8a4b2a'],[1.07,'#ffe7a8'],[1,'#3b1a16']]){c.beginPath();c.arc(mx,my,rr*n,0,tau);c.fillStyle=s;c.fill()}
    for(let f=1;f<4;f++){const x=q[f+1];c.fillStyle='#2f150f';c.fillRect(x-1,0,7,H0);c.fillStyle='#e8ddc8';c.fillRect(x-3,0,5,H0);c.fillStyle='#ffffff';c.fillRect(x-2,0,1.5,H0)}
    c.fillStyle='#fff5dc';c.fillRect(q[1]-4,0,9,H0);c.fillStyle='#cbb68e';c.fillRect(q[1]+4,0,2,H0);
    // Mother of pearl at the third fret, and the numbers of the frets.
    c.fillStyle='#fff6df30';c.beginPath();c.arc((q[3]+q[4])/2,H0/2,rows*.2,0,tau);c.fill();
    if(!bare){c.textAlign='center';c.textBaseline='middle';c.font='bold '+round(rows*.7)+'px Nunito,sans-serif';c.fillStyle='#ffffff14';for(let f=1;f<4;f++)for(const y of [rows,5*rows])c.fillText(f,(q[f]+q[f+1])/2,y)}
    else{c.fillStyle='#2b120c73';c.fillRect(q[1]+6,0,q[4]-q[1]-9,H0)}
  }
  // Which string it is: its colour, its name and, where there is room, its number. They lie over the strings.
  function tags(c,q){
    const wide=q[1]>84,h=rows*.62,w=min(q[1]-10,wide?q[1]*.62:60),x=wide?q[1]*.60-w/2:(q[1]-w)/2,size=min(rows*.40,w*.36);c.textAlign='center';c.textBaseline='middle';
    for(let s=0;s<6;s++){
      const y=yOf(s)-h/2,e=h/2;c.beginPath();c.moveTo(x+e,y);c.lineTo(x+w-e,y);c.arc(x+w-e,y+e,e,-PI/2,PI/2);c.lineTo(x+e,y+h);c.arc(x+e,y+e,e,PI/2,PI*1.5);c.closePath();
      c.fillStyle=colours[s];c.fill();c.lineWidth=2;c.strokeStyle='#5f3a30';c.stroke();c.font='bold '+round(size)+'px Nunito,sans-serif';c.fillStyle='#4a1e1a';c.fillText(names[s],x+w/2,y+e+1);
      if(wide){c.font='bold '+round(size*.8)+'px Nunito,sans-serif';c.fillStyle='#6b3520';c.beginPath();c.arc(q[1]*.14,y+e,size*.62,0,tau);c.fillStyle='#d9924e';c.fill();c.fillStyle='#6b3520';c.fillText(s+1,q[1]*.14,y+e+1)}
    }
  }
  function paint(g,t){
    const c=ctx,q=cols(),l=g.light(),d=g.board();if(!back)wood(g);
    c.setTransform(1,0,0,1,0,0);c.drawImage(back,0,0);c.setTransform(dpr,0,0,dpr,0,0);
    for(let s=0;s<6;s++){
      const y=yOf(s),thick=1.7+s*.72,v=max(vib[s],far[s]),amp=v*(3.5+s*.55),a=glow[s];
      if(v>.03){c.strokeStyle=colours[s];c.globalAlpha=min(.75,v*.85);c.lineWidth=thick+9*v+3;c.beginPath();c.moveTo(0,y);c.lineTo(W0,y);c.stroke();c.globalAlpha=1}
      // From the finger to the bridge it swings, behind the finger it is still.
      const x0=a&&v>.03?a:q[1],sway=sin(clock*(58-s*5))*amp;
      for(const [w,s2] of [[thick+2.4,'#1d0b08'],[thick,s<3?'#f4f1ea':'#e3b56b']]){c.strokeStyle=s2;c.lineWidth=w;c.beginPath();c.moveTo(0,y);c.lineTo(x0,y);c.quadraticCurveTo((x0+W0)/2,y+sway*2,W0,y);c.stroke()}
      if(s>2){c.strokeStyle='#8a5a2580';c.lineWidth=1;c.beginPath();for(let x=q[1];x<W0;x+=5){c.moveTo(x,y-thick*.4);c.lineTo(x+1.6,y+thick*.4)}if(!lightDevice)c.stroke()}
    }
    tags(c,q);
    const r=rows*.43,dot=(x,y,text,fill,edge,k=1,alpha=1)=>{c.globalAlpha=alpha;c.beginPath();c.arc(x,y,r*k,0,tau);c.fillStyle=fill;c.fill();c.lineWidth=3.5;c.strokeStyle=edge;c.stroke();if(text!==''){c.fillStyle='#4a1e1a';c.font='bold '+round(rows*.52*k)+'px Nunito,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y+1)}c.globalAlpha=1};
    // The hand of a chord.
    if(d.chord>=0){const ch=chords[d.chord];ch.frets.forEach((f,s)=>{if(f>0)dot(xOf(code(s,f)),yOf(s),ch.hand[s],'#ffe0bd','#a4603d',.88);else if(f<0){dot(q[1]*(q[1]>84?.60:.5),yOf(s),'×','#fff5dc','#c0322b',.86)}})}
    if(l){
      const x=xOf(l.c),y=yOf(l.c>>2),col=colours[l.c>>2],beat=reduced?0:.5+.5*sin(t*6);
      if(l.next>=0&&l.next!==l.c)dot(xOf(l.next),yOf(l.next>>2),'','#ffffff',colours[l.next>>2],.36,.62);
      c.globalAlpha=.55*(l.faint?.6:1);c.beginPath();c.arc(x,y,r*(1.25+.22*beat+(l.help?.25:0)),0,tau);c.fillStyle=col;c.fill();c.globalAlpha=1;
      dot(x,y,l.finger?'':hand[l.c&3]||'0','#fffbe6',col,1.02+.06*beat,l.faint?.7:1);
      if(l.finger){c.fillStyle='#4a1e1a';c.font='bold '+round(rows*.5)+'px Nunito,sans-serif';c.fillText((l.c&3)||'0',x,y+1);
        // Which finger of the right hand: п и м а, over the hole.
        dot((q[4]+W0)/2+4,y,{p:'п',i:'и',m:'м',a:'а'}[l.finger],col,'#fff5dc',.86)}
      if(l.ring>0){c.beginPath();c.arc(x,y,r*(1.05+l.ring*1.7),0,tau);c.lineWidth=4;c.strokeStyle='#ffffff';c.globalAlpha=1-l.ring*.7;c.stroke();c.globalAlpha=1}
    }
    // Where a finger has just been.
    for(const p of spark){const k=p.t/.45;c.globalAlpha=1-k;c.beginPath();c.arc(p.x,p.y,r*(.6+k*1.1),0,tau);c.lineWidth=5*(1-k)+1;c.strokeStyle=p.col;c.stroke();c.globalAlpha=1}
    if(d.oops>0){c.fillStyle='rgba(255,170,80,'+(.22*d.oops)+')';c.fillRect(0,0,W0,H0)}
  }
  function show(on){
    if(state.on===on)return;state.on=on;const hud=document.getElementById('hud');
    if(on){build();state={on:true};back=null;box.hidden=false}else if(box){box.hidden=true}
    hud.classList.toggle('strings-on',on)
  }
  return {root,
    update(dt,t,g,w,camera){
      clock+=dt;game=g;
      if(!g||!g.on){if(state.on)show(false);carry(null,w,t);return}
      g.now.aspect=camera.aspect;carry(g,w,t);
      for(const n of flying){if(n.t>1.5){n.m.visible=false;continue}n.t+=dt;const k=n.t/1.5;n.m.visible=k<1;n.m.position.set(n.x-.12*k,n.y+.75*k,n.z+n.way*k+.05*sin(k*9));n.m.scale.setScalar(.15*min(1,k*6));n.m.material.opacity=min(1,(1-k)*2.4)}
      show(!!g.board());if(!g.board())return;
      for(let s=0;s<6;s++){vib[s]*=exp(-dt*2.2);far[s]*=exp(-dt*3)}for(let i=spark.length;i--;)if((spark[i].t+=dt)>.45)spark.splice(i,1);
      layout();cards(g);
      drawn+=dt;if(drawn>(lightDevice?.045:.024)){drawn=0;paint(g,t)}
    },
    event(what,d,q){
      if(what==='pluck'){
        q.play('strings-pluck',d.mine?null:d,(d.gain||1)*(d.how==='song'?.8:1),{note:d.c});fly(d);const s=d.c>>2;
        if(d.mine){vib[s]=1;if(box&&W0){glow[s]=xOf(d.c);if(d.how==='')spark.push({x:xOf(d.c),y:yOf(s),t:0,col:colours[s]})}}else{far[s]=.6;glow[s]=''}
      }else if(what==='let')q.play('strings-let',null,1,{note:d.s});
      else if(what==='thud'){q.play('strings-thud',null,.8)}
      else if(what==='beat')q.play('strings-tap',null,.8);
      else if(what==='star'){q.play('strings-star',d.far?d:null,1);q.burst('stars',1.35,1.3,d.z,.7)}
      else if(what==='bravo'){q.play('strings-bravo',d.far?d:null,1);q.hearts(1.35,1.35,d.z)}
      else if(what==='oops')q.play('strings-oops',null,1);
      else if(what==='take'||what==='back')q.play('strings-pick',d,1);
      else if(what==='tail')q.play('thump',d,.5);
      else if(what==='howl')q.play('howl',d,.45,{note:floor(Math.random()*3)});
      else if(what==='late')q.say('Играем вместе!',1.6)
    },
    clear(){game=null;if(state.on)show(false);for(const n of flying){n.t=9;n.m.visible=false}if(body&&was){was=0;body.updateMatrix();body.matrixWorldNeedsUpdate=true}},dispose(){}}
}
