// Summer or winter in the yard: what has been chosen, and the little switch with a sun and a
// snowflake. It stands in the pause of the yard, over the cards of «Играть одному» and, for a yard
// without anybody, in «Кто играет?». outing.js keeps the one season that all of them show.
const key='lili.3d.season',names=['summer','winter'];
// Until somebody has chosen, the calendar decides.
export const calendar=(d=new Date())=>{const m=d.getMonth();return m===11||m<2?'winter':'summer'};

// `?season=` is stronger than the memory, a finger on the switch is stronger than both.
export function seasonMemory({query='',read,write,date}={}){
  const good=s=>names.indexOf(s)<0?'':s;
  let fixed=good((/[?&]season=([a-z]+)/.exec(query)||[])[1]),kept='';
  try{kept=good(read())}catch(e){}
  return {
    now:()=>fixed||kept||calendar(date&&date()),
    keep(s){if(!good(s))return;fixed='';kept=s;try{write(s)}catch(e){}}
  }
}
export const seasonStore=()=>({read:()=>localStorage.getItem(key),write:s=>localStorage.setItem(key,s)});

// Two pictures in one pill; the lit one is the season out there. No `gap`, no `inset`: Safari 11.
export const seasonCSS=`
.season{position:relative;display:inline-flex;flex-shrink:0;align-items:center;box-sizing:border-box;padding:2px;border:2px solid #a15d3a;border-radius:99px;background:#fff7de;box-shadow:inset 0 2px 3px #b9774f3d,0 3px #ae5430,0 5px 8px #6435202e;font-size:17px;vertical-align:middle}
.season[hidden]{display:none}
.season>i{position:absolute;top:2px;bottom:2px;left:2px;width:50%;width:calc(50% - 2px);border-radius:99px;background:radial-gradient(circle at 50% 38%,#fffbd2,#ffdf5b 70%,#ffc62f);box-shadow:0 0 0 2px #e79a22,0 0 11px #ffce4a;transition:transform .24s cubic-bezier(.3,1.5,.5,1),background .2s;pointer-events:none}
.season.winter>i{transform:translateX(100%);background:radial-gradient(circle at 50% 38%,#fff,#d3f0ff 65%,#9bd8f6);box-shadow:0 0 0 2px #4f9fca,0 0 11px #9fdcff}
.season>button{position:relative;display:flex;align-items:center;justify-content:center;flex:1 1 0;min-width:50px;height:42px;margin:0;padding:0 5px;border:0;border-radius:99px;background:transparent;box-shadow:none;color:#6a372f;font-size:1em;line-height:1;white-space:nowrap}
.season>button:after{content:'';position:absolute;top:-6px;bottom:-6px;left:0;right:0}
.season>button svg{width:33px;height:33px;flex-shrink:0;transform:scale(.8);opacity:.5;transition:transform .24s cubic-bezier(.3,1.6,.5,1),opacity .2s;pointer-events:none}
.season>button span{margin-left:.3em;opacity:.62;pointer-events:none}
.season>button[aria-pressed=true] svg{transform:scale(1.1);opacity:1}
.season>button[aria-pressed=true] span{opacity:1}
.season.nod>button[aria-pressed=true] svg{animation:seasonNod .6s ease-out}
.season.words>button{min-width:112px;height:46px;padding:0 12px 0 8px}
.season.still{padding:0;border:0;background:none;box-shadow:none;pointer-events:none}
.season.still>i,.season.still>button[aria-pressed=false]{display:none}
.season.still>button{min-width:0;height:26px;padding:0}.season.still>button svg{width:26px;height:26px;transform:none!important}
/* After a vote it sleeps for a minute: pale, with a little moon at its corner. A tap, and the moon says why. */
.season.rest{border-color:#9c8aa0;background:#f3ecdf;box-shadow:inset 0 2px 3px #8f7a8a3d,0 3px #8a7688}
.season.rest>i,.season.rest>button{opacity:.5}
.season>em{position:absolute;right:-17px;top:-13px;width:42px;height:42px;z-index:1;pointer-events:none}.season>em svg{width:100%;height:100%}
.season:not(.rest)>em,.season:not(.rest)>small{display:none}
.season.hush>em{animation:seasonHush .9s ease-in-out}
.season>small{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scale(.8);white-space:nowrap;padding:.62em 1.1em;border-radius:2em;background:#5b4a75;color:#fff7de;font-size:16px;line-height:1.4;box-shadow:0 3px #463859;opacity:0;transition:opacity .2s,transform .2s;pointer-events:none}
.season.told>em{right:-32px;top:-33px}
.season.told>small{opacity:1;transform:translate(-50%,-50%)}
@keyframes seasonHush{0%,100%{transform:none}20%{transform:translateY(-8px) rotate(-16deg) scale(1.25)}60%{transform:translateY(-6px) rotate(12deg) scale(1.2)}}
@keyframes seasonNod{0%{transform:scale(1.1)}35%{transform:scale(1.42) rotate(32deg)}100%{transform:scale(1.1)}}
.season-fall{position:fixed;top:0;left:0;right:0;bottom:0;z-index:40;overflow:hidden;pointer-events:none}
.season-fall svg{position:absolute;top:-52px;opacity:.95;animation:seasonFall 2.4s cubic-bezier(.35,.1,.7,.9) both}
.season-fall.summer svg{top:auto;bottom:-52px;animation-name:seasonRise}
@keyframes seasonFall{0%{transform:none}100%{transform:translate(26px,112vh) rotate(210deg)}}
@keyframes seasonRise{0%{transform:none}100%{transform:translate(-34px,-112vh) rotate(-170deg)}}
@media(prefers-reduced-motion:reduce){.season>i,.season>button svg{transition:none}.season.nod>button svg,.season.hush>em{animation:none!important}}`;
// Asleep, with one eye shut and a smile.
const moon='<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M43 6C20 5 7 20 9 36 11 52 26 61 41 58 50 56 56 51 58 45 40 49 28 37 31 22 32 15 36 9 43 6Z" fill="#ffe9a6" stroke="#5b4a75" stroke-width="3.400" stroke-linejoin="round"/><path d="M16 31q3.500 3.500 7 0M21 44q5 4 10 .5" fill="none" stroke="#5b4a75" stroke-width="3" stroke-linecap="round"/><path d="M42 20h9l-9 11h9M54 6h6l-6 7h6" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/><path d="M42 20h9l-9 11h9M54 6h6l-6 7h6" fill="none" stroke="#5b4a75" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></svg>';
const picture=id=>`<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#${id}-icon" xlink:href="#${id}-icon"/></svg>`;

// `words`: with «Лето», «Зима» beside the pictures. `pick(season)` is asked at every press and says
// whether it may be; the knob has moved already and goes back if it may not. 'rest': they have only
// just voted, see yard/season-vote.js, and the little moon says so.
export function seasonSwitch({id,words=false,pick}){
  const root=document.createElement('div'),label={summer:'Лето',winter:'Зима'},picks={};let shown='',wakes=0;
  root.id=id;root.className='season'+(words?' words':'');root.setAttribute('role','group');root.setAttribute('aria-label','Лето или зима');
  root.appendChild(document.createElement('i'));
  for(const s of names){
    const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',label[s]);b.dataset.season=s;
    b.innerHTML=picture(s==='summer'?'sun':'snowflake')+(words?'<span>'+label[s]+'</span>':'');root.appendChild(b);picks[s]=b;
    b.addEventListener('animationend',()=>root.classList.remove('nod'));
    // The lit one nods when it is touched: yes, that is how it is.
    b.onclick=()=>{const was=shown;show(s);root.classList.remove('nod');void root.offsetWidth;root.classList.add('nod');const ok=pick(s,was!==s);if(ok===false||ok==='rest')show(was);if(ok==='rest')hush()}
  }
  function show(s){
    if(s===shown)return;shown=s;
    root.classList.toggle('winter',s==='winter');for(const n of names)picks[n].setAttribute('aria-pressed',String(n===s))
  }
  function hush(){
    root.classList.remove('hush','told');void root.offsetWidth;root.classList.add('hush','told');
    clearTimeout(wakes);wakes=setTimeout(()=>root.classList.remove('hush','told'),2600)
  }
  function rest(on){
    if(on===root.classList.contains('rest'))return;
    if(on&&!root.querySelector('em')){
      const m=document.createElement('em'),t=document.createElement('small');m.innerHTML=moon;t.textContent='Только что меняли! Чуть позже.';t.setAttribute('role','status');root.appendChild(m);root.appendChild(t)
    }
    root.classList.toggle('rest',on);if(!on)root.classList.remove('hush','told')
  }
  return {root,show,rest,still(on){root.classList.toggle('still',on);for(const n of names)picks[n].disabled=on}}
}
// A handful of flakes over the picture, or of sunny little flowers that float up. Then it is gone.
export function seasonShower(s,random=Math.random){
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const old=document.querySelector('.season-fall');if(old)old.remove();
  const box=document.createElement('div');box.className='season-fall '+s;box.setAttribute('aria-hidden','true');
  for(let i=0;i<13;i++){
    const size=18+random()*26;box.insertAdjacentHTML('beforeend',picture(s==='winter'?'snowflake':i%3?'daisy':'sun'));
    const q=box.lastChild.style;q.width=q.height=size+'px';q.left=(i+.15+random()*.7)/13*100+'%';q.animationDelay=random()*.7+'s';q.animationDuration=1.9+random()*1.1+'s'
  }
  document.body.appendChild(box);setTimeout(()=>box.remove(),3900)
}
