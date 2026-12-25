// What the two games of hide and seek (yard/play/seek-parts.js, home/hide-parts.js) share on the page: the
// wholly black picture while somebody counts, with nothing in it but the big number; the waves that come in
// from the side where something is to be heard; the ring round one's own loud feet; «+10»; and every sound
// from the left or from the right. All of it is page, nothing is drawn in the scene. Rules: hide-senses.js.
import {bearing} from './hide-senses.js';
const {sin,cos,min,max,round}=Math,clamp=x=>max(0,min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const ink='#5f3a30',symbol=(id,body)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const waves=(c='#e08b45')=>`<path d="M49 17Q57 30 49 43M56 11Q67 30 56 50" fill="none" stroke="${c}" stroke-width="4.200"/>`;
const face='<circle cx="29" cy="33" r="24" fill="#ffdcc3"/><circle cx="21" cy="29" r="3" fill="#34232a" stroke="none"/><circle cx="37" cy="29" r="3" fill="#34232a" stroke="none"/>';
// What Lili sniffs at, one thing of each: the colour is that of his trail.
export const things={girl:['Варежка','#ff5fa6'],dog:['Косточка','#23b39d'],cat:['Клубок','#5b86ff'],red:['Миска','#ff8420']};
const nose='<g transform="translate(26 26) scale(.62)"><path fill="#4b3f49" d="M32 47C24 47 11 38 12 28 13 20 23 18 32 18s19 2 20 10C53 38 40 47 32 47Z"/><path fill="#1d151b" stroke="none" d="M18 31q5-5 8 1-2 5-7 3ZM46 31q-5-5-8 1 2 5 7 3Z"/><path d="M32 47v7M32 54q-6 5-11 1M32 54q6 5 11 1" fill="none"/></g>';
const thing={
  girl:'<path fill="#ff5fa6" d="M12 40V20Q13 6 25 6T38 20V24Q42 17 47 21T44 33L38 40Z"/><path fill="#fff" d="M9 39H41V51H9Z"/>',
  dog:'<path fill="#fff7e6" d="M10 28C2 28 1 16 9 15 8 6 20 5 22 13L38 29C46 27 49 38 41 41 41 49 29 50 27 42Z"/>',
  cat:'<circle cx="25" cy="26" r="19" fill="#5b86ff"/><path d="M9 21Q24 14 41 17M8 31Q26 22 43 28M18 9Q12 26 21 44M31 8Q27 24 34 42" fill="none" stroke="#c9d6ff"/><path d="M41 37Q52 38 47 49" fill="none" stroke="#5b86ff" stroke-width="4"/>',
  red:'<path fill="#ff8420" d="M3 24H47L42 45H8Z"/><path fill="#a4603d" d="M8 23Q12 13 18 18 22 8 29 15 37 11 42 23Z"/><path fill="#fff" stroke="none" d="M20 34h10v4H20Z"/>'
};
export const hushIcons=
  symbol('hush-shh',face+'<ellipse cx="29" cy="43" rx="4.500" ry="3.500" fill="#e8717a"/><path d="M29 60V38" fill="none" stroke-width="12"/><path d="M29 61V38" fill="none" stroke="#ffc9a8" stroke-width="7"/><path d="M50 14q8-3 6 6M53 28q9-1 6 7" fill="none" stroke="#5fa8ea" stroke-width="4"/>')+
  symbol('hush-ear','<path fill="#ffdcc3" d="M28 58Q16 61 16 49 16 43 11 36 6 8 30 7 52 7 51 27 50 38 41 43 36 46 36 51 35 57 28 58Z"/><path d="M20 27Q20 16 30 16 41 16 41 27 40 34 32 35" fill="none"/>'+waves())+
  symbol('hush-eye','<path fill="#fff" d="M3 33Q17 13 32 13T61 33Q47 52 32 52T3 33Z"/><circle cx="32" cy="33" r="14" fill="#8fc7ec"/><ellipse cx="32" cy="33" rx="4.500" ry="12" fill="#34232a" stroke="none"/><circle cx="27" cy="27" r="3" fill="#fff" stroke="none"/><path d="M10 12 6 6M32 6V1M54 12 58 6" stroke="#ff9a3d" stroke-width="4"/>')+
  symbol('hush-shout','<path fill="#e68a3a" d="M6 22 5 5 18 13Q26 10 34 13L45 5 45 24Q48 52 25 53T6 22Z"/><circle cx="16" cy="25" r="3" fill="#34232a" stroke="none"/><circle cx="35" cy="25" r="3" fill="#34232a" stroke="none"/><ellipse cx="25" cy="39" rx="8.500" ry="9.500" fill="#a13a45"/>'+waves('#ff5a4a'))+
  Object.keys(thing).map(h=>symbol('hush-'+h,thing[h]+nose)).join('')+
  // What it was that one has heard: feet, a giggle, a rustle.
  symbol('hush-steps','<g fill="#fff3c9"><ellipse cx="22" cy="38" rx="9" ry="14" transform="rotate(-10 22 38)"/><ellipse cx="42" cy="24" rx="9" ry="14" transform="rotate(8 42 24)"/></g>')+
  symbol('hush-haha','<circle cx="32" cy="32" r="25" fill="#ffd95a"/><path d="M17 27q5-7 10 0M37 27q5-7 10 0" fill="none"/><path fill="#a13a45" d="M17 36H47Q45 53 32 53T17 36Z"/>')+
  symbol('hush-leaf','<path fill="#9fd06f" d="M10 54Q4 18 54 9 58 52 20 52Z"/><path d="M12 56Q24 34 44 20" fill="none"/>');

export const hushGaps={'hush-boot':.16,'hush-claws':.13,'hush-pads':.16,'hush-breath':.5,'hush-pff':.5,'hush-lost':.8,'hush-plus':.3};
export const hushRecipes=({tone,puff,chime})=>({
  // Three kinds of feet: boots, claws on a hard floor, soft pads.
  'hush-boot'(t,g){tone(t,128,.10,.42*g,{to:62,attack:.004});puff(t,420,.08,.34*g,{to:200,attack:.004});puff(t+.03,1500,.05,.08*g,{attack:.004})},
  'hush-claws'(t,g){for(let i=0;i<4;i++){const s=t+i*.052+Math.random()*.012;puff(s,2900+500*(i%2),.022,.30*g,{q:3,attack:.002});tone(s,1250+180*(i%2),.018,.07*g,{type:'triangle',attack:.002})}},
  'hush-pads'(t,g){puff(t,340,.09,.30*g,{to:190,attack:.012});puff(t+.11,380,.08,.22*g,{to:210,attack:.012})},
  // Somebody holds his breath and lets it out again.
  'hush-breath'(t,g){puff(t,1100,.42,.16*g,{to:1900,q:1.2,attack:.2});puff(t+.5,1500,.46,.14*g,{to:760,q:1.2,attack:.12})},
  'hush-pff'(t,g){puff(t,1900,.34,.22*g,{to:900,q:.8,attack:.02});tone(t,210,.2,.12*g,{to:150,type:'triangle'})},
  'hush-lost'(t,g){tone(t,660,.12,.16*g,{to:620,type:'triangle'});tone(t+.14,494,.12,.15*g,{to:470,type:'triangle'});tone(t+.28,370,.26,.15*g,{to:260,type:'triangle'})},
  'hush-plus'(t,g){[784,988,1319].forEach((f,i)=>chime(t+i*.09,f,.4,.13*g))}
});
const feet={girl:'hush-boot',dog:'hush-claws',cat:'hush-pads',red:'hush-pads',toy:'hide-tick'};
export const footOf=h=>feet[h]||'hush-boot';

const css=`#hush-dark{position:absolute;left:0;top:0;width:100%;height:100%;background:#000;pointer-events:none;overflow:hidden}
#hush-dark[hidden],#hush-air[hidden],#hush-plus[hidden]{display:none}
#hush-dark b{position:absolute;left:0;right:0;top:50%;margin-top:-.56em;text-align:center;font-size:380px;font-size:62vmin;line-height:1.1;font-weight:900;color:#fff3c9;-webkit-animation:hushBeat .5s cubic-bezier(.2,1.7,.5,1) both;animation:hushBeat .5s cubic-bezier(.2,1.7,.5,1) both}
@-webkit-keyframes hushBeat{0%{-webkit-transform:scale(.55);opacity:.2}100%{-webkit-transform:none;opacity:1}}@keyframes hushBeat{0%{transform:scale(.55);opacity:.2}100%{transform:none;opacity:1}}
#hush-air{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:hidden}
#hush-air>i{position:absolute;width:150px;height:150px;margin:-75px 0 0 -75px;opacity:0}
#hush-air>i>svg:first-child{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible}
#hush-air>i>svg:last-child{position:absolute;left:50%;top:50%;width:58px;height:58px;margin:-29px 0 0 -29px}
#hush-air>i.on{-webkit-animation:hushIn .95s ease-out both;animation:hushIn .95s ease-out both}
@-webkit-keyframes hushIn{0%{opacity:0}18%{opacity:1}60%{opacity:.85}100%{opacity:0}}@keyframes hushIn{0%{opacity:0}18%{opacity:1}60%{opacity:.85}100%{opacity:0}}
#hush-air>u{position:absolute;width:120px;height:48px;margin:-24px 0 0 -60px;box-sizing:border-box;border:5px solid #ff9a3d;border-radius:50%;opacity:0}
#hush-air>u.on{-webkit-animation:hushOut .7s ease-out both;animation:hushOut .7s ease-out both}
@-webkit-keyframes hushOut{0%{opacity:.95;-webkit-transform:scale(.25)}100%{opacity:0;-webkit-transform:scale(1.25)}}@keyframes hushOut{0%{opacity:.95;transform:scale(.25)}100%{opacity:0;transform:scale(1.25)}}
#hush-plus{position:absolute;left:50%;top:21%;margin-left:-3em;width:6em;text-align:center;font-weight:900;font-size:40px;font-size:calc(var(--b,60px)*.8);line-height:1.2;color:#3b8a35;-webkit-text-stroke:6px #fff8dc;paint-order:stroke fill;pointer-events:none;-webkit-animation:hushUp 1.7s ease-out both;animation:hushUp 1.7s ease-out both}
@-webkit-keyframes hushUp{0%{opacity:0;-webkit-transform:translateY(40px) scale(.5)}20%{opacity:1;-webkit-transform:none}75%{opacity:1}100%{opacity:0;-webkit-transform:translateY(-34px)}}@keyframes hushUp{0%{opacity:0;transform:translateY(40px) scale(.5)}20%{opacity:1;transform:none}75%{opacity:1}100%{opacity:0;transform:translateY(-34px)}}
#hud.hush-dark>*{opacity:0!important;pointer-events:none}
#hud.hush-dark>#yard-act,#hud.hush-dark>#play-round,#hud.hush-dark>#play-count{opacity:1!important;pointer-events:auto}#hud.hush-dark>#stick{pointer-events:auto}
@media(max-aspect-ratio:1/1){#hush-plus{top:34%}}@media(max-width:600px){#hush-air>i{width:112px;height:112px;margin:-56px 0 0 -56px}#hush-air>i>svg:last-child{width:44px;height:44px;margin:-22px 0 0 -22px}}`;
const NS='http://www.w3.org/2000/svg',XL='http://www.w3.org/1999/xlink';
let made=null;
// One for the whole page: the yard and the flat are never played at the same time.
// How one creeps: said once in a while to whoever is too loud.
export const softly=()=>'Топ-топ! Тебя слышно! '+(typeof matchMedia!=='undefined'&&matchMedia('(pointer:fine)').matches?'Зажми Shift и крадись.':'Крадись: стик чуть-чуть.');
export const hidePage=()=>made||(made=typeof document==='undefined'?null:make());
function make(){
  let pane=null,num=null,air=null,plus=null,rings=[],shown=0,want=0,digit=0,next=0,lit=false,step=0;const spot={x:0,y:0,on:false};
  function build(){
    if(pane)return true;const hud=document.getElementById('hud');if(!hud)return false;
    document.head.appendChild(Object.assign(document.createElement('style'),{id:'hush-style',textContent:css}));
    const div=(id,where)=>{const e=document.createElement('div');e.id=id;e.hidden=true;e.setAttribute('aria-hidden','true');if(where)where.appendChild(e);return e};
    pane=div('hush-dark');num=pane.appendChild(document.createElement('b'));air=div('hush-air');plus=div('hush-plus',hud);
    for(let i=0;i<9;i++){
      const e=document.createElement('i'),s=document.createElementNS(NS,'svg'),q=document.createElementNS(NS,'svg'),u=document.createElementNS(NS,'use');s.setAttribute('viewBox','0 0 100 100');
      for(const w of [9,4.5])for(const [r,a] of [[24,1],[37,.8],[50,.55]]){const p=document.createElementNS(NS,'path');p.setAttribute('d',`M${50-r*.8} ${50-r*.62}Q50 ${50-r*1.5} ${50+r*.8} ${50-r*.62}`);p.setAttribute('fill','none');p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-width',w);p.setAttribute('stroke',w>5?'#7a3a28':'#ffcf4d');p.setAttribute('opacity',a);s.appendChild(p)}
      q.setAttribute('viewBox','0 0 64 64');q.appendChild(u);e.appendChild(s);e.appendChild(q);air.appendChild(e);rings.push({e,s,u})
    }
    for(let i=0;i<3;i++)air.appendChild(document.createElement('u'));
    front();return true
  }
  // Before the picture and before the paws, behind the buttons.
  function front(){const hud=document.getElementById('hud');hud.parentNode.insertBefore(pane,hud);hud.parentNode.insertBefore(air,hud)}
  const again=e=>{e.classList.remove('on');void e.offsetWidth;e.classList.add('on')};
  const flag=on=>{if(lit!==on){lit=on;const h=document.getElementById('hud');if(h)h.classList.toggle('hush-dark',on)}};
  return {
    // `k` 0…1: how black it shall be. `n`: the number, 0: none.
    dark(k,n=0,dt=.02,slow=3){
      if(!k&&!shown)return;if(!build())return;
      if(!want&&k)front();want=k;shown=k>shown?min(k,shown+dt*slow):max(k,shown-dt*5);const v=smooth(shown);
      pane.hidden=v<=0;pane.style.opacity=v;flag(v>.5);
      if(n!==digit){digit=n;num.textContent=n||'';num.style.animation='none';num.style.webkitAnimation='none';void num.offsetWidth;num.style.animation='';num.style.webkitAnimation=''}
    },
    get black(){return shown},
    // Waves from there: `kind` 'steps', 'haha', 'leaf'. `at`: where; `k`: how loud.
    wave(camera,from,at,k=1,kind='steps'){
      if(!camera||!build())return;const {a}=bearing(camera.matrixWorld.elements,from,at),q=rings[next=(next+1)%rings.length],tall=innerHeight>innerWidth;air.hidden=false;
      const s=.62+.55*k;q.e.style.left=50+sin(a)*(tall?37:41)+'%';q.e.style.top=(tall?46:49)-cos(a)*(tall?23:29)+'%';
      const t='rotate('+round(a*57.3+180)+'deg) scale('+s.toFixed(2)+')';q.s.style.webkitTransform=t;q.s.style.transform=t;
      if(q.kind!==kind){q.kind=kind;q.u.setAttributeNS(XL,'xlink:href','#hush-'+kind+'-icon');q.u.setAttribute('href','#hush-'+kind+'-icon')}again(q.e)
    },
    // Round one's own feet: so far it is heard.
    foot(camera,x,y,z,k=1){
      if(!camera||!build())return;air.hidden=false;const p=project(camera,x,y,z);if(!p.on)return;
      const l=air.querySelectorAll('u'),e=l[step=(step+1)%l.length],w=clamp(3.4/p.far)*(110+170*k);e.style.width=w+'px';e.style.height=w*.42+'px';e.style.margin=-w*.21+'px 0 0 '+-w/2+'px';e.style.left=p.x+'px';e.style.top=p.y+'px';again(e)
    },
    plus(text){if(!build())return;plus.hidden=true;void plus.offsetWidth;plus.textContent=text;plus.hidden=false;clearTimeout(plus.timer);plus.timer=setTimeout(()=>{plus.hidden=true},1750)},
    // The same tools, but every sound comes from its side.
    ears(tools,camera,me){return Object.assign({},tools,{say:tools.say,play(name,at,gain,more){tools.play(name,at,gain,at&&camera?Object.assign({pan:bearing(camera.matrixWorld.elements,me,at).pan},more):more)}})},
    clear(){if(!pane)return;shown=want=digit=0;num.textContent='';pane.hidden=air.hidden=plus.hidden=true;for(const e of Array.from(air.children))e.classList.remove('on');flag(false)}
  };
  function project(c,x,y,z){
    const v=c.matrixWorldInverse.elements,p=c.projectionMatrix.elements,X=v[0]*x+v[4]*y+v[8]*z+v[12],Y=v[1]*x+v[5]*y+v[9]*z+v[13],Z=v[2]*x+v[6]*y+v[10]*z+v[14];
    spot.on=Z<-.2;spot.far=-Z;spot.x=(p[0]*X/-Z+1)/2*innerWidth;spot.y=(1-p[5]*Y/-Z)/2*innerHeight;return spot
  }
}
