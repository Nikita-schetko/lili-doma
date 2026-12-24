// The little stage on which the season is voted, see season-vote.js: a green hill under the sun, a
// white one under the snowflake, and the faces of those who play. Whoever has not said anything
// waits in the valley between; a finger on the sun or on the snowflake, and my face hops there. One
// need not read: the words are only for those who can. No `gap`, no `inset`: Safari 11.
const names=['','summer','winter'],heroes=['girl','dog','cat','red'];
const icons={girl:'girl-icon',dog:'lili-icon',cat:'winter-icon',red:'cat-ryzhik'};
const say={ask:'Лето или зима?',stay:['','Пока остаётся лето!','Пока остаётся зима!'],change:['','Будет лето!','Будет зима!']};
const css=`
#season-card{position:absolute;z-index:2;left:50%;top:calc(var(--y) + 1.24*var(--b));width:372px;height:124px;margin-left:-186px;pointer-events:none;transition:transform .46s cubic-bezier(.3,1.45,.5,1),opacity .2s;--f:40px;font-size:17px}
#season-card.away{transform:translateY(-150%);opacity:0;transition:transform .32s cubic-bezier(.5,0,.8,.4),opacity .32s}
#season-card[hidden]{display:none}
#season-card .land{position:absolute;left:5px;top:5px;right:5px;bottom:5px;border-radius:29px;overflow:hidden;background:#fff5dc;box-shadow:0 5px 12px #4a1e1a55}
#season-card .land svg{position:absolute;left:0;top:0;width:100%;height:100%}
#season-card .land g{transition:opacity .35s}
#season-card .ring{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible}
#season-card .ring path{fill:none;stroke-linecap:round}
#season-card button{position:absolute;top:5px;bottom:5px;width:39%;margin:0;padding:0;border:0;background:none;box-shadow:none;display:block;border-radius:29px}
#season-card button:active{transform:none}
#season-card button.s1{left:5px}#season-card button.s2{right:5px}
#season-card button svg{position:absolute;left:50%;top:6%;width:58%;height:58%;margin-left:-29%;transition:transform .35s cubic-bezier(.3,1.6,.5,1),opacity .35s}
#season-card button:active svg{transform:scale(1.14)}
#season-card.asks button svg{animation:seasonCall 2.4s ease-in-out infinite}#season-card.asks button.s2 svg{animation-delay:-1.2s}
@keyframes seasonCall{0%,46%,100%{transform:scale(1)}14%{transform:scale(1.15) rotate(7deg)}30%{transform:scale(1.03) rotate(-3deg)}}
#season-card b{position:absolute;left:50%;top:-9px;transform:translateX(-50%);white-space:nowrap;font-size:1em;line-height:1.6;padding:0 .85em;border-radius:1em;background:#fffaf0;color:#8a3f2c;border:2.5px solid #a4603d;box-shadow:0 2px 0 #a4603d}
#season-card i{position:absolute;left:0;top:0;width:var(--f);height:var(--f);margin:calc(var(--f)*-.5) 0 0 calc(var(--f)*-.5);transition:transform .44s cubic-bezier(.45,.1,.5,1)}
#season-card i[hidden]{display:none}
#season-card u{display:block;box-sizing:border-box;width:100%;height:100%;border-radius:50%;background:#fff6de;border:2.5px solid #975139;box-shadow:0 3px 5px #5a241d44;padding:1px;text-decoration:none}
#season-card u svg{width:100%;height:100%}
#season-card i.me{z-index:1;--f:48px}
#season-card i.me u{border-color:#e08a12;background:#fff3b0;box-shadow:0 0 0 3px #ffd54a,0 4px 7px #5a241d55}
#season-card i.hop u{animation:seasonHop .46s cubic-bezier(.4,.1,.6,1)}
#season-card i.nod u{animation:seasonNo .5s ease-in-out}
#season-card.asks i.me u{animation:seasonWait 1.9s ease-in-out infinite}
#season-card.done i u{animation:seasonJoy .56s ease-in-out 4 alternate}
#season-card.done i:nth-of-type(2n) u{animation-delay:.14s}#season-card.done i:nth-of-type(3n) u{animation-delay:.26s}
@keyframes seasonHop{0%{transform:scale(1.08,.88)}45%{transform:translateY(-34px) scale(.95,1.08)}88%{transform:translateY(0) scale(1.14,.82)}100%{transform:none}}
@keyframes seasonNo{0%,100%{transform:none}30%{transform:translateY(-7px) rotate(-7deg)}65%{transform:translateY(-3px) rotate(7deg)}}
@keyframes seasonWait{0%,100%{transform:translateX(-5px) rotate(-9deg)}25%{transform:translateY(-7px)}50%{transform:translateX(5px) rotate(9deg)}75%{transform:translateY(-7px)}}
@keyframes seasonJoy{0%{transform:scale(1.06,.93)}100%{transform:translateY(-13px) scale(.97,1.05)}}
#season-card.done button{pointer-events:none}
#season-card.done.w1 .l2,#season-card.done.w2 .l1{opacity:0}
#season-card.done.w1 button.s2 svg,#season-card.done.w2 button.s1 svg{transform:scale(.5);opacity:0}
#season-card.done.w1 button.s1 svg,#season-card.done.w2 button.s2 svg{animation:seasonWin .62s cubic-bezier(.3,.1,.5,1) 4 alternate}
@keyframes seasonWin{0%{transform:scale(1.1)}100%{transform:translateY(-6px) scale(1.42) rotate(14deg)}}
/* A wide screen has room between the pictures of the yard and the map: up there it hides nothing. */
@media(min-width:960px) and (min-aspect-ratio:5/4){#season-card{top:var(--y);margin-left:-134px}}
/* A tall phone: between the portraits and the edge, under the row of buttons. */
@media(max-width:540px) and (orientation:portrait){#season-card{width:244px;width:calc(100vw - 2*var(--x) - 2.42*var(--b) - 6px);height:106px;left:calc(var(--x) + 1.42*var(--b));margin-left:0;top:calc(1.4*var(--b));font-size:14.5px;--f:32px}#season-card i.me{--f:39px}}
/* A phone that lies on its side has no height to give away. */
@media(max-height:580px) and (min-aspect-ratio:1/1){#season-card{width:316px;height:88px;margin-left:-158px;top:10px;font-size:14px;--f:31px}#season-card i.me{--f:37px}}
@media(max-width:740px) and (max-height:580px) and (min-aspect-ratio:1/1){#season-card{width:268px;left:auto;right:calc(var(--x) + 4.6*var(--b));margin-left:0}}
@media(prefers-reduced-motion:reduce){#season-card *{animation:none!important}#season-card,#season-card i{transition-duration:.01s}}`;
const use=id=>`<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#${id}" xlink:href="#${id}"/></svg>`;
const flower=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})"><path d="M0-6V6M-6 0H6M-4-4 4 4M4-4-4 4" stroke="#fffdf6" stroke-width="3.400" stroke-linecap="round"/><circle r="2.600" fill="#ffc531"/></g>`;
const fir=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})"><path fill="#5fa58c" d="M0-34 9-20H5L14-7H8L18 6H-18L-8-7H-14L-5-20H-9Z"/><path fill="#fff" d="M0-34 9-20 4-22 0-19-4-22-9-20ZM-5-13 0-10 5-13 14-7 7-8 0-4-7-8-14-7Z"/></g>`;
const cloud=(x,y,k,c)=>`<path transform="translate(${x} ${y}) scale(${k})" fill="${c}" d="M-22 6Q-24-3-14-4-12-13-2-11 6-18 13-8 24-8 22 6Z"/>`;
// Both seasons at once: the whole summer lies below, over it the whole winter, over that the left half
// of the summer again. When it is decided one of the upper two goes, and the season has it all.
const scenery=`<svg viewBox="0 0 362 114" preserveAspectRatio="none" aria-hidden="true"><defs>
<linearGradient id="season-s1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fdcf6"/><stop offset=".75" stop-color="#fff3c0"/></linearGradient>
<linearGradient id="season-s2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fa9dc"/><stop offset=".8" stop-color="#dcecfb"/></linearGradient></defs>
<g><path fill="url(#season-s1)" d="M0 0H362V114H0Z"/>${cloud(262,24,.8,'#ffffffcc')}${cloud(338,40,.6,'#ffffffaa')}<path fill="#a5dc74" d="M90 74Q180 104 262 78T362 72V114H90Z"/><path fill="#7fca55" d="M100 84Q190 112 276 86T362 88V114H100Z"/>${flower(330,98,.62)}${flower(222,104,.5)}${flower(290,95,.45)}</g>
<g class="l2"><path fill="url(#season-s2)" d="M0 0H362V114H0Z"/>${cloud(334,22,.8,'#ffffff66')}<g fill="#fff"><circle cx="206" cy="24" r="2.200"/><circle cx="222" cy="52" r="1.800"/><circle cx="240" cy="16" r="1.700"/><circle cx="318" cy="46" r="2.200"/><circle cx="344" cy="58" r="1.700"/><circle cx="196" cy="58" r="1.600"/><circle cx="302" cy="14" r="1.700"/></g>
<path fill="#cfe2f6" d="M0 114V70Q80 60 150 84 200 66 262 76T362 66V114Z"/>${fir(342,78,.72)}${fir(22,80,.6)}<path fill="#fdfeff" d="M0 114V86Q90 74 160 98 214 78 276 84T362 84V114Z"/></g>
<g class="l1"><path fill="url(#season-s1)" d="M0 0H176Q190 18 180 38T184 76 178 114H0Z"/>${cloud(32,26,.8,'#ffffffcc')}
<path fill="#a5dc74" d="M0 66Q50 60 98 74T182 100L178 114H0Z"/><path fill="#7fca55" d="M0 84Q60 74 112 86T180 106L178 114H0Z"/>${flower(16,97,.62)}${flower(150,102,.5)}${flower(34,82,.45)}</g></svg>`;

export function makeSeasonCard({hud,pick,reduced=false}){
  document.head.appendChild(Object.assign(document.createElement('style'),{textContent:css}));
  const root=document.createElement('div'),faces={},spots={};let on=false,phase='',W=0,H=0,away=0,drawn='',ran=-1,asks=null;
  root.id='season-card';root.hidden=true;root.className='away';root.setAttribute('role','group');root.setAttribute('aria-label',say.ask);
  root.innerHTML='<div class="land">'+scenery+'</div><svg class="ring" aria-hidden="true"><path stroke="#a4603d" stroke-width="8"/><path stroke="#fff3cf" stroke-width="4.500"/><path stroke="#ffb937" stroke-width="4.500"/></svg>'+
    '<button type="button" class="s1" aria-label="Лето">'+use('sun-icon')+'</button><button type="button" class="s2" aria-label="Зима">'+use('snowflake-icon')+'</button><b role="status" aria-live="polite"></b>';
  const word=root.querySelector('b'),lines=root.querySelectorAll('.ring path'),band=lines[2];
  Array.from(root.querySelectorAll('button')).forEach((b,i)=>{b.onclick=()=>pick(names[i+1])});
  for(const h of heroes){
    const f=document.createElement('i');f.innerHTML='<u>'+use(icons[h])+'</u>';f.hidden=true;f.setAttribute('aria-hidden','true');root.appendChild(f);faces[h]=f;spots[h]='';
    f.addEventListener('animationend',()=>f.classList.remove('hop','nod'))
  }
  hud.appendChild(root);
  window.addEventListener('resize',()=>{W=0});
  // The ring runs round the edge, from the middle of the top. All by hand: old Safari knows no pathLength.
  let round=0;
  function measure(){
    W=root.offsetWidth;H=root.offsetHeight;drawn='';ran=-1;
    const o=4,r=30,w=W-2*o,h=H-2*o,d='M'+W/2+' '+o+'h'+(w/2-r)+'a'+r+' '+r+' 0 0 1 '+r+' '+r+'v'+(h-2*r)+'a'+r+' '+r+' 0 0 1 '+-r+' '+r+'h'+-(w-2*r)+'a'+r+' '+r+' 0 0 1 '+-r+' '+-r+'v'+-(h-2*r)+'a'+r+' '+r+' 0 0 1 '+r+' '+-r+'z';
    round=2*(w-2*r)+2*(h-2*r)+2*Math.PI*r;for(const l of Array.from(lines))l.setAttribute('d',d);
    band.setAttribute('stroke-dasharray',round.toFixed(1)+' '+(round+20).toFixed(1))
  }
  const move=(h,x,y)=>{const t='translate('+Math.round(x)+'px,'+Math.round(y)+'px)';if(spots[h]!==t){spots[h]=t;faces[h].style.transform=t}};
  function place(v,me){
    const side=[[],[],[]];
    for(const h of heroes){
      const there=v.all.indexOf(h)>=0||!!v.faces[h]&&v.phase!=='ask',k=there?v.faces[h]||0:0;
      if(faces[h].hidden===there){faces[h].hidden=!there;if(there){faces[h].style.transition='none';spots[h]=''}}
      faces[h].classList.toggle('me',h===me);if(there)side[k].push(h)
    }
    const f=H>110?40:32,step=Math.min(f*1.04,W*.34/Math.max(1,Math.max(side[1].length,side[2].length)-.15));
    side.forEach((list,k)=>list.forEach((h,i)=>{
      const n=list.length,off=i-(n-1)/2;
      // On the hills they stand in a row, in the valley close together: two behind, one before.
      if(k)move(h,W*(k===1?.21:.79)+off*step,H*.76+Math.abs(off)*1.5);
      else move(h,W/2+off*f*[0,1,1.2,.98,.8][n],H*(n>2&&i%2?.46:.68))
    }));
    for(const h of heroes)if(faces[h].style.transition){void faces[h].offsetWidth;faces[h].style.transition=''}
  }
  function hide(){
    if(!on)return;
    on=false;root.classList.add('away');root.classList.remove('asks');clearTimeout(away);away=setTimeout(()=>{if(!on)root.hidden=true},reduced?20:340)
  }
  // In every frame with what vote.view() gives; null: nothing to vote on.
  function show(v,me){
    if(!v){hide();return}
    if(!on){
      on=true;clearTimeout(away);root.hidden=false;phase=drawn='';root.className='away';W=0;measure();
      for(const h of heroes){faces[h].hidden=true;faces[h].className=''}
      place(v,me);void root.offsetWidth;root.classList.remove('away')
    }
    if(!W){measure();for(const h of heroes)spots[h]=''}
    const key=v.phase+v.side+v.all.join()+me+heroes.map(h=>v.faces[h]||0).join('');
    if(key!==drawn){drawn=key;place(v,me)}
    if(phase!==v.phase+v.side){
      phase=v.phase+v.side;word.textContent=v.phase==='ask'?say.ask:say[v.phase][v.side];
      root.classList.toggle('done',v.phase!=='ask');for(const k of [1,2])root.classList.toggle('w'+k,v.phase!=='ask'&&v.side===k)
    }
    const want=v.phase==='ask'&&!v.mine;if(want!==asks||root.classList.contains('asks')!==want){asks=want;root.classList.toggle('asks',want)}
    // The ring moves in small steps, a tenth of a second is enough.
    const left=v.phase==='ask'?Math.round(v.left*150)/150:0;
    if(left!==ran){ran=left;band.setAttribute('stroke-dashoffset',(round*(1-left)).toFixed(1));band.style.opacity=left>0?1:0}
  }
  const twitch=(h,kind)=>{const f=faces[h];if(!f||!on)return;f.classList.remove('hop','nod');void f.offsetWidth;f.classList.add(kind)};
  return {show,hide,root,hop:h=>twitch(h,'hop'),nod:h=>twitch(h,'nod'),showing:()=>on}
}
