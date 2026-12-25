// Those who wait for a full yard, and what one says to each other in pictures, see wait-icons.js.
// Here is what lies over the game: the little group at the edge with its pictures, the bubbles, and
// the card that calls a child when a hero is free. The same line in «Кто играет?» is in lobby-wait.js,
// the network in yard-link.js. No `gap`, no `inset`: Safari 11.
import {phrases,animal,calls,picture,putIcons} from './wait-icons.js';
import {pointIcon} from './icon.js';

const heroes=[['girl-icon','Девочка','свободна'],['lili-icon','Лили','свободна'],['winter-icon','Винтер','свободен'],['cat-ryzhik','Рыжик','свободен']];
const stays=3600,murmur=4000;

const css=`
.crowd-cloud{position:absolute;display:flex;align-items:center;box-sizing:border-box;padding:4px 15px 4px 8px;border-radius:30px;background:#fffdf2;border:3px solid #a4603d;box-shadow:0 4px 9px #4a1e1a40;color:#63362c;font:900 18px/1.1 Nunito,'Arial Rounded MT Bold',system-ui,sans-serif;text-align:left;white-space:nowrap;pointer-events:none;animation:crowdPop .34s cubic-bezier(.3,1.5,.5,1)}
.crowd-cloud svg{width:42px;height:42px;margin-right:7px;flex-shrink:0}
.crowd-cloud i{display:block;margin-right:7px;padding:2px;border-radius:50%;background:#fff3cf;box-shadow:0 0 0 2px #e0a33c}
.crowd-cloud i svg{width:32px;height:32px;margin:0}
.crowd-cloud small{display:block;max-width:9em;overflow:hidden;text-overflow:ellipsis;font-size:13px;line-height:1.25;color:#2f8f80}
.crowd-cloud.out{opacity:0;transform:scale(.8);transition:opacity .25s,transform .25s}
@keyframes crowdPop{0%{transform:scale(.4);opacity:0}100%{transform:none;opacity:1}}
#crowd{position:absolute;right:var(--x);top:calc(var(--y) + 2.42*var(--b));height:calc(var(--b)*.88);min-height:44px;padding:0 5px 0 6px;border-radius:99px;background:#fff6de;border:2.5px solid #d98f2b;box-shadow:inset 0 -3px #f8d791,0 3px 0 #a9662a,0 6px 12px #5a241d33}
#hud.yard #crowd,#hud.visit #crowd{top:calc(var(--y) + 5.96*var(--b))}
#crowd i{display:block;width:calc(var(--b)*.62);height:calc(var(--b)*.62);min-width:32px;min-height:32px;margin-left:calc(var(--b)*-.17)}
/* Its faces change under a finger that is still down: the button itself is what was touched. */
#crowd *,#crowd-tray button *,#crowd-card button *{pointer-events:none}
#crowd i:first-child{margin-left:0}#crowd i svg{width:100%;height:100%}
#crowd i.me{border-radius:50%;background:#fff3b0;box-shadow:0 0 0 3px #ffd54a}
#crowd em{position:absolute;left:-15px;top:-13px;width:29px;height:29px}#crowd em svg{width:100%;height:100%}
/* Under a single face a long name is wider than the group, but it ends before the edge of the screen. */
#crowd small{position:absolute;right:50%;bottom:-11px;transform:translateX(50%);max-width:calc(100% + 2*var(--x) - 2px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.500px;line-height:17px;padding:0 7px;border-radius:9px;background:#b86a1c;color:#fff}
#crowd.hop{animation:crowdHop .7s ease-out}
@keyframes crowdHop{0%,100%{transform:none}30%{transform:translateY(-11px) rotate(-5deg)}60%{transform:translateY(0) rotate(4deg)}80%{transform:translateY(-4px)}}
#hud.car-ride #crowd,#hud.car-ride #crowd-tray,#hud.car-ride #crowd-says{display:none}
#crowd-tray{position:absolute;z-index:3;right:var(--x);top:calc(var(--y) + 2.42*var(--b) + var(--b));width:452px;padding:10px 10px 11px;border-radius:28px;background:#fff5dc;border:3px solid #944b30;box-shadow:inset 0 0 0 4px #fffbe9,0 6px #b66639,0 11px 26px #42211e55;pointer-events:auto;animation:crowdPop .2s ease-out;transform-origin:100% 0}
#hud.yard #crowd-tray,#hud.visit #crowd-tray{top:auto;bottom:calc(6% + 1.95*var(--b))}
#crowd-tray .who{display:flex;flex-wrap:wrap;justify-content:center;margin:2px 0 7px}
#crowd-tray .who span{display:flex;align-items:center;max-width:9.500em;margin:0 7px 2px;font-size:15px;line-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#crowd-tray .who svg{width:28px;height:28px;margin-right:5px;flex-shrink:0}
.crowd-words{display:flex;flex-wrap:wrap;justify-content:center;transition:opacity .2s}
.crowd-words button{flex-direction:column;box-sizing:border-box;width:19%;width:calc(20% - 6px);height:76px;margin:3px;padding:3px 0 2px;border-radius:18px;border:2.5px solid #dcab7c;background:#fffdf2;box-shadow:0 2px #c98d5a;color:#63362c;font:900 14px/16px Nunito,'Arial Rounded MT Bold',system-ui,sans-serif;white-space:nowrap}
.crowd-words button svg{width:46px;height:46px;margin-bottom:2px}
.crowd-words button.long{font-size:12.500px;letter-spacing:-.03em}
.crowd-words.rest{opacity:.45}.crowd-words.rest button{pointer-events:none}
#crowd-tray .way{display:flex;justify-content:center;margin-top:8px}
#crowd-tray .way button{height:46px;margin:0 5px;padding:0 18px;border-radius:99px;border:2.5px solid #975139;background:#fff6de;box-shadow:0 3px #a95835;font-size:18px;white-space:nowrap}
#crowd-tray .way button svg{width:30px;height:30px;margin-right:7px}
#crowd-tray .way button.quiet{border-color:transparent;background:none;box-shadow:none;color:#096c6b}
#crowd-says{position:absolute;z-index:1;left:0;top:0;width:0;height:0}
#crowd-card{position:fixed;z-index:61;left:50%;top:19%;box-sizing:border-box;width:372px;max-width:94vw;margin-left:-186px;padding:0 22px 20px;border-radius:34px;background:#fff5dc;border:3px solid #944b30;box-shadow:inset 0 0 0 5px #fffbe9,0 7px #b66639,0 12px 37px #42211e66;color:#63362c;font:900 26px/1.15 Nunito,'Arial Rounded MT Bold',system-ui,sans-serif;text-align:center;pointer-events:auto;animation:crowdCome .5s cubic-bezier(.3,1.4,.5,1)}
@keyframes crowdCome{0%{transform:translateY(-60vh)}100%{transform:none}}
#crowd-card>i{display:block;width:132px;height:132px;margin:-56px auto 6px;padding:11px;box-sizing:border-box;border-radius:50%;background:#fff0b8;border:4px solid #e39a2b;box-shadow:0 0 0 5px #fff8dc,0 0 26px 9px #ffd54a99}
#crowd-card>i svg{width:100%;height:100%;animation:crowdNod 1.1s ease-in-out infinite alternate}
#crowd-card.again>i{background:#e6f6ff;border-color:#5fa9d0;box-shadow:0 0 0 5px #fff8dc}
@keyframes crowdNod{0%{transform:translateY(3px) rotate(-5deg)}100%{transform:translateY(-6px) rotate(5deg)}}
#crowd-card p{margin:0 0 14px}
#crowd-card .cta{margin:0 auto 7px;min-width:62%;font-size:30px}
#crowd-card .cta svg{width:1.35em;height:1.35em;margin:-.1em .35em -.1em -.2em}
#crowd-card .round{position:absolute;right:10px;top:10px;width:46px;height:46px;padding-bottom:5px;font-size:32px;line-height:1}
#crowd-card.go .round{visibility:hidden}#crowd-card.go .cta{opacity:.75;pointer-events:none}#crowd-card.go>i svg{animation-duration:.34s}
#duo .crowd-mark{position:absolute;right:-17px;top:-18px;width:44px;height:44px;padding:3px;box-sizing:border-box;border-radius:50%;background:#fff3b0;border:2.5px solid #d98f2b;box-shadow:0 2px 5px #5a241d44}
#duo .crowd-mark svg{width:100%;height:100%;margin:0}
/* A tall phone: the words in two rows over the whole width, above the thumbs. */
@media(max-width:560px){
 #crowd-tray{left:10px;right:10px;width:auto}
 #hud.yard #crowd-tray,#hud.visit #crowd-tray{bottom:calc(6% + 2.62*var(--b))}
 .crowd-words button{height:70px;font-size:12.500px}.crowd-words button.long{font-size:11px}.crowd-words button svg{width:42px;height:42px}
 #duo .crowd-mark{width:34px;height:34px;padding:2px}
 .crowd-cloud{font-size:16px;padding:3px 12px 3px 6px}.crowd-cloud svg{width:36px;height:36px}.crowd-cloud i svg{width:27px;height:27px}
}
@media(max-width:350px){.crowd-words button{font-size:10.500px}#crowd-tray .way button{padding:0 11px;font-size:16px}}
/* A phone on its side: there the portraits stand in a row, and the group is below the camera. */
@media(max-height:580px) and (min-aspect-ratio:1/1){
 #hud.yard #crowd,#hud.visit #crowd,#crowd{top:calc(var(--y) + 2.36*var(--b))}
 /* The names of the portraits are right above. */
 #crowd em{left:-22px;top:4px;width:26px;height:26px}
 #hud.yard #crowd-tray,#hud.visit #crowd-tray,#crowd-tray{top:auto;bottom:16px;width:430px;padding:7px 8px 9px}
 /* Two pictures to choose from stand where the group is: it moves over to the portraits. */
 #hud.yard.grand-choice #crowd,#hud.yard.snow-choice #crowd{top:calc(var(--y) + 1.235*var(--b));right:calc(var(--x) + 4.66*var(--b))}
 .crowd-words button{height:60px;font-size:12.500px;line-height:14px}.crowd-words button.long{font-size:11.500px}.crowd-words button svg{width:38px;height:38px;margin-bottom:1px}
 #crowd-tray .way{margin-top:5px}#crowd-tray .way button{height:42px;font-size:16px}
 #duo .crowd-mark{width:34px;height:34px;padding:2px}
 .crowd-cloud{font-size:16px;padding:2px 12px 2px 6px}.crowd-cloud svg{width:34px;height:34px}.crowd-cloud i svg{width:26px;height:26px}
 #crowd-card{top:64px;font-size:22px;padding-bottom:14px}#crowd-card>i{width:104px;height:104px;margin-top:-46px}#crowd-card .cta{font-size:25px;min-height:48px;padding:.3em 1em}#crowd-card p{margin-bottom:9px}
}
@media(prefers-reduced-motion:reduce){#crowd,#crowd-tray,#crowd-card,#crowd-card>i svg,.crowd-cloud{animation:none!important}}`;

// What a picture looks like in a bubble: `who` a face, `name` below the words.
export function cloud(n,who,name,word){
  const b=document.createElement('div'),t=document.createElement('span'),s=document.createElement('small'),q=phrases[n];
  b.className='crowd-cloud';b.innerHTML=(who?'<i>'+picture(who)+'</i>':'')+(q?picture(q.icon):'');
  t.textContent=word||q&&q.text||'';if(name){s.textContent=name;t.appendChild(s)}
  b.appendChild(t);return b
}
// The ten pictures. A child who drums on them says one thing at a time: they rest for a moment.
export function wordButtons(say,breath){
  const root=document.createElement('div');let timer;
  root.className='crowd-words';root.setAttribute('role','group');root.setAttribute('aria-label','Сказать картинкой');
  phrases.forEach((q,n)=>{
    const b=document.createElement('button');b.type='button';b.innerHTML=picture(q.icon)+'<span></span>';b.lastChild.textContent=q.text;if(q.text.length>9)b.className='long';
    // Nobody hears it while the line is down: then they only blink, so that every tap has an answer.
    b.onclick=()=>{if(root.classList.contains('rest'))return;const ok=say(n)!==false;root.classList.add('rest');clearTimeout(timer);timer=setTimeout(()=>root.classList.remove('rest'),ok?breath:450)};
    root.appendChild(b)
  });
  return root
}

// `talk(n)`, `come(hero)`, `decline()`, `again()`, `leave()`, `lobby()` are asked when something was tapped.
export function makeWaiting({sound,breath,talk,come,decline,again,leave,lobby}){
  putIcons();
  document.head.appendChild(Object.assign(document.createElement('style'),{textContent:css}));
  const $=id=>document.getElementById(id),hud=$('hud'),make=(tag,id,cls='')=>{const e=document.createElement(tag);e.id=id;e.className=cls;return e};
  const badge=make('button','crowd'),tray=make('div','crowd-tray'),says=make('div','crowd-says'),card=make('div','crowd-card'),mark=document.createElement('i');
  let room=null,drawn='',known=null,shown='',since=0,heard=-murmur,rings=0,above=0;
  const said=[];
  badge.type='button';badge.hidden=tray.hidden=card.hidden=mark.hidden=true;mark.className='crowd-mark';
  says.setAttribute('aria-live','polite');
  tray.innerHTML='<div class="who"></div><div class="way"><button type="button">'+picture('wait-bench')+'Кто играет?</button><button type="button" class="quiet">Не ждать</button></div>';
  const who=tray.firstChild,way=tray.lastChild,words=wordButtons(n=>{const ok=speak(n);if(ok)open(false);return ok},breath);
  tray.insertBefore(words,way);
  card.setAttribute('role','dialog');card.innerHTML='<button type="button" class="round" aria-label="Не сейчас">×</button><i></i><p></p><button type="button" class="cta"></button>';
  const [no,face,text,yes]=Array.from(card.children);
  // On «Играть вместе» in the menu the little animal shows that one waits.
  hud.append(badge,tray,says);document.body.appendChild(card);$('duo').appendChild(mark);

  const press=(el,fn)=>{el.onclick=e=>{e.stopPropagation();sound.unlock();sound.play('tap');fn()}};
  function open(on){tray.hidden=!on;badge.setAttribute('aria-expanded',String(!!on))}
  press(badge,()=>open(tray.hidden));
  press(way.children[0],()=>{open(false);lobby()});press(way.children[1],()=>{open(false);leave()});
  // A finger anywhere else closes the pictures, and does what it wanted there.
  const outside=e=>{if(!tray.hidden&&!tray.contains(e.target)&&!badge.contains(e.target))open(false)};
  for(const name of ['touchstart','mousedown'])window.addEventListener(name,outside,{capture:true,passive:true});
  // A finger that was on its way to the stick when the card fell does not answer it.
  const early=()=>performance.now()-since<450;
  press(yes,()=>{if(early()||card.classList.contains('go'))return;if(shown==='again'){hide();again();return}going(true);come(+shown)});
  press(no,()=>{if(early())return;const called=shown!=='again';hide();if(called)decline()});
  function going(on){card.classList.toggle('go',on);if(on)yes.textContent='Идём…';else if(shown!=='again')yes.textContent='Идём!'}
  function hide(){clearTimeout(rings);shown='';card.hidden=true;going(false)}
  function call(what){
    if(shown===what)return;
    clearTimeout(rings);const last=what==='again',h=heroes[+what];
    shown=what;since=performance.now();card.className=last?'again':'';card.hidden=true;
    face.innerHTML=picture(last?'wait-bench':h[0]);text.textContent=last?'Ты ещё хочешь к друзьям?':h[1]+' '+h[2]+'!';
    if(last)yes.textContent='Да!';else going(false);
    no.setAttribute('aria-label',last?'Закрыть':'Не сейчас');
    void card.offsetWidth;card.hidden=false;
    if(last)return;
    // Three times, softly: the tablet may lie beside the child.
    const ring=()=>{sound.play('found',0);rings=setTimeout(()=>sound.play('found',2),420)};
    ring();rings=setTimeout(()=>{ring();rings=setTimeout(ring,4600)},4600)
  }

  // ---- The bubbles
  // The portrait of a player in the corner, if there is one.
  function portrait(h){
    for(const id of ['yard-swap','yard-cat','yard-red']){const b=$(id),u=b&&b.querySelector('use');if(u&&u.getAttribute('href')==='#'+heroes[h][0]&&b.offsetWidth)return b}
    return null
  }
  // On a low phone they stand in a row: then what they say hangs left of the last one, with the face.
  function row(){
    const all=['yard-swap','yard-cat','yard-red'].map($).filter(b=>b&&b.offsetWidth);
    return all.length>1&&Math.abs(all[0].offsetTop-all[1].offsetTop)<4?all.sort((a,b)=>a.offsetLeft-b.offsetLeft)[0]:null
  }
  function put(key,b,at){
    const old=said.find(q=>q.key===key);if(old)drop(old);
    // All of them at once would cover the play on a phone, and on a low one the yellow button.
    while(said.length>(innerHeight<580?1:innerWidth<560?2:4))drop(said[0]);
    says.appendChild(b);
    const r=at.getBoundingClientRect(),w=b.offsetWidth,h=b.offsetHeight,x=Math.max(8,r.left-w-(at===badge?22:10));let y=r.top+r.height/2-h/2;
    for(const q of said)if(!(x+w<q.x||q.x+q.w<x)&&Math.abs(q.y-y)<h+3)y=q.y+q.h+5;
    b.style.left=Math.round(x)+'px';b.style.top=Math.round(y)+'px';b.style.zIndex=++above;
    const q={key,b,x,y,w,h};said.push(q);q.timer=setTimeout(()=>drop(q,true),stays)
  }
  function drop(q,soft){
    clearTimeout(q.timer);const i=said.indexOf(q);if(i>=0)said.splice(i,1);
    if(soft){q.b.classList.add('out');setTimeout(()=>q.b.remove(),260)}else q.b.remove()
  }
  // Softly, and not for every picture.
  function noise(name){const now=performance.now();if(now-heard<murmur)return;heard=now;sound.play(name,3)}
  // {h,n}: a player says it, {w,n}: one who waits.
  function hear(m){
    if(!room||!phrases[m.n]||hud.hidden)return;
    const player=m.h>=0,q=player?null:room.line.find(q=>q.w===m.w);
    if(!player&&!q)return;
    const mine=player?m.h===room.h:m.w===room.w,at=player&&!mine&&portrait(m.h),last=at&&row();
    put(player?'h'+m.h:'w'+m.w,cloud(m.n,at&&!last?'':player?heroes[m.h][0]:animal(m.w).icon,mine?'Ты':player?room.seats[m.h]||heroes[m.h][1]:calls(q)),last||at||badge);
    if(!mine)noise('pop')
  }
  function speak(n){
    if(!room||!talk(n))return false;
    hear(room.h>=0?{h:room.h,n}:{w:room.w,n});sound.play('pop',n);return true
  }

  // `next`: {h: my hero or −1, w: my spot in the line or 0, waits, seats: names, line: [{w,name,h}]},
  // or nothing: no yard, or nobody waits there. `quiet`: «Кто играет?» lies over all of it.
  function show(next,quiet){
    const line=next?next.line:[],on=!!next&&(line.length>0||next.waits);
    room=on?next:null;
    if(!on){badge.hidden=mark.hidden=true;open(false);while(said.length)drop(said[0]);known=next?[]:null}
    if(on){
      // The one who waits here sees himself first.
      const mine=next.w?line.find(q=>q.w===next.w):null,rest=line.filter(q=>q!==mine),row=(mine?[mine]:[]).concat(rest),key=JSON.stringify([next.w,next.waits,line]);
      if(key!==drawn||badge.hidden){
        drawn=key;badge.innerHTML='<em>'+picture('wait-talk')+'</em>';const faces=row.slice(0,3).map((q,i)=>'<i class="'+(q===mine?'me':'')+'">'+picture(animal(q.w).icon)+'</i>').join('');
        badge.insertAdjacentHTML('afterbegin',faces||'<i>'+picture('wait-bench')+'</i>');
        const name=document.createElement('small');name.textContent=mine?'Ты':row.length?calls(row[0]):'Ждём';badge.appendChild(name);
        badge.setAttribute('aria-label',next.waits?'Ты ждёшь друзей. Сказать картинкой':'Ждут: '+row.map(calls).join(', ')+'. Сказать картинкой');
        who.textContent='';for(const q of line){const e=document.createElement('span');e.innerHTML=picture(animal(q.w).icon);e.appendChild(document.createTextNode(q===mine?'Ты':calls(q)));who.appendChild(e)}
        way.hidden=!next.waits;badge.hidden=false;
        mark.hidden=!mine;if(mine)mark.innerHTML=picture(animal(mine.w).icon)
      }
      // Whoever has just come says hello, once. Not to somebody who comes himself.
      const all=line.map(q=>q.w+q.name),news=known&&line.filter((q,i)=>known.indexOf(all[i])<0&&q!==mine);
      if(news&&news.length&&!hud.hidden&&!quiet){
        const q=news[0];badge.classList.remove('hop');void badge.offsetWidth;badge.classList.add('hop');
        put('w'+q.w,cloud(-1,animal(q.w).icon,'',calls(q)+' тут!'),badge);noise('hint')
      }
      known=all
    }
    const mine=next&&next.w&&line.find(q=>q.w===next.w),kept=mine&&mine.h>=0?String(mine.h):'';
    if(kept)call(kept);else if(shown&&(shown!=='again'||next&&next.waits||next&&next.h>=0))hide()
  }
  // The place went on to the next one. No reproach: a tap, and one waits again.
  return {show,hear,missed(){call('again')},refused(){going(false)},murmur(){noise('pop')},hide,calling:()=>shown}
}
