// The line before a full yard inside «Кто играет?»: the big button that joins it, and for whoever
// waits the little animals in their order, the pictures one may say, and what to do meanwhile. What
// lies over the game is in waiting.js.
import {animal,calls,picture,putIcons} from './wait-icons.js';
import {cloud,wordButtons} from './waiting.js';

export const waitCSS=`
#lobby-wait{margin-top:16px}
#lobby-wait .line{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:center;margin:0 auto 10px}
#lobby-wait .line span{display:block;width:74px;margin:0 3px;font-size:15px;line-height:19px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#lobby-wait .line svg{display:block;width:46px;height:46px;margin:0 auto 2px}
#lobby-wait .line span.me{overflow:visible;color:#a8560f}#lobby-wait .line span.me svg{box-sizing:border-box;width:62px;height:62px;padding:5px;border-radius:50%;background:#fff3b0;border:3px solid #ffc531;animation:lobbyHop .9s ease-in-out alternate infinite}
#lobby-wait .join{min-height:66px;margin:0 auto;padding:0 38px 0 28px;border-width:3px;font-size:27px;box-shadow:0 0 0 4px #fff8dc,0 5px 0 4px #bf5824,0 10px 17px 3px #65211138,inset 0 3px 1px #fff5b6}
#lobby-wait .join svg{width:50px;height:50px;margin-right:12px}
#lobby-wait .crowd-words button{flex-direction:row;justify-content:flex-start;height:58px;padding:0 6px 0 9px;border-radius:29px;font-size:16px}
#lobby-wait .crowd-words button.long{font-size:14px}
#lobby-wait .crowd-words button svg{flex-shrink:0;width:42px;height:42px;margin:0 5px 0 0}
#lobby-wait .way{display:flex;align-items:center;justify-content:center;margin:13px -5px 0}
#lobby-wait .way button{height:58px;margin:0 5px;padding:0 20px;border-radius:99px;border:2.5px solid #975139;background:#fff6de;box-shadow:0 3px #a95835;font-size:19px;white-space:nowrap}
#lobby-wait .way .lobby-yellow{border-color:#984925;background:linear-gradient(#ffe774,#ffb21a);box-shadow:0 3px #bf5824;font-size:21px}
#lobby-wait .way .lobby-quiet{border-color:transparent;background:none;box-shadow:none}
#lobby-wait .way svg{width:36px;height:36px;margin-right:8px}
#lobby section.busy #lobby-wait{opacity:.5}
#lobby-says{position:absolute;left:0;top:0;width:0;height:0;z-index:2;pointer-events:none}
#lobby-says .crowd-cloud svg{width:38px;height:38px}
#lobby .queue #lobby-more{margin-top:20px}
/* The four are at play: there is nothing to choose, and the line needs the room. */
#lobby .queue .lobby-seat{padding:8px 8px 9px}
#lobby .queue .lobby-seat svg{width:70px;height:70px;margin-bottom:2px}
#lobby .queue .lobby-seat b{font-size:18px;line-height:21px}
#lobby .queue .lobby-seat span{height:36px;margin-top:5px;font-size:17px;line-height:36px}
#lobby .queue .lobby-seat[data-state=free] span,#lobby .queue .lobby-seat[data-state=go] span{line-height:31px}
#lobby .queue .lobby-seat[data-state=free] svg{animation:lobbyHop .5s ease-in-out alternate infinite}
@media(max-width:700px) and (max-aspect-ratio:1/1),(max-width:479px){
 #lobby-wait{margin-top:11px}
 #lobby .queue #lobby-seats{flex-wrap:nowrap}#lobby .queue #lobby-more{margin-top:13px}
 #lobby .queue .lobby-seat{width:23.8%;margin-bottom:0;padding:6px 4px 7px;border-radius:18px}
 #lobby .queue .lobby-seat svg{width:52px;height:52px;margin-bottom:0}
 #lobby .queue .lobby-seat b{font-size:14.500px;line-height:18px}
 #lobby .queue .lobby-seat span{height:28px;margin-top:3px;padding:0 4px;font-size:14px;line-height:28px}
 #lobby .queue .lobby-seat[data-state=free] span,#lobby .queue .lobby-seat[data-state=go] span{line-height:23px}
 #lobby-wait .line{margin-bottom:6px}#lobby-wait .line span{width:62px;margin:0 2px 3px;font-size:13.500px;line-height:17px}
 #lobby-wait .line svg{width:38px;height:38px}#lobby-wait .line span.me svg{width:50px;height:50px;padding:4px}
 #lobby-wait .join{min-height:60px;padding:0 30px 0 20px;font-size:24px}
 #lobby-wait .crowd-words{margin:0 -5px}#lobby-wait .crowd-words button{flex-direction:column;justify-content:center;height:66px;padding:2px 0 1px;border-radius:18px;font-size:12.500px}#lobby-wait .crowd-words button.long{font-size:11px}#lobby-wait .crowd-words button svg{width:40px;height:40px;margin:0 0 2px}
 #lobby-wait .way{flex-wrap:wrap;margin:8px -5px 5px}#lobby-wait .way button{height:48px;padding:0 13px;font-size:17px}
 #lobby-wait .way .lobby-yellow{flex:1 1 90%;margin-bottom:8px;height:54px;font-size:20px}#lobby-wait .way button:not(.lobby-yellow){flex:1 1 auto;padding:0 8px}#lobby-wait .way button:not(.lobby-yellow) svg{width:26px;height:26px;margin-right:5px}
 #lobby-says .crowd-cloud{font-size:15px;padding:2px 10px 2px 5px}#lobby-says .crowd-cloud svg{width:32px;height:32px;margin-right:5px}
}
/* Safari takes a good part of the height of a phone for itself. */
@media(max-width:700px) and (max-aspect-ratio:1/1) and (max-height:700px),(max-width:479px) and (max-height:700px){
 #lobby-wait{margin-top:7px}#lobby .queue #lobby-more{margin-top:9px}
 #lobby .queue .lobby-seat{padding:3px 4px 5px}#lobby .queue .lobby-seat svg{width:42px;height:42px}#lobby .queue .lobby-seat b{font-size:13.500px;line-height:15px}#lobby .queue .lobby-seat span{height:24px;line-height:24px}#lobby .queue .lobby-seat[data-state=free] span,#lobby .queue .lobby-seat[data-state=go] span{line-height:19px}
 #lobby-wait .line{margin-bottom:3px}#lobby-wait .line svg{width:32px;height:32px}#lobby-wait .line span.me svg{width:42px;height:42px}
 #lobby-wait .join{min-height:54px;font-size:22px}
 #lobby-wait .crowd-words button{height:56px;margin:2px 3px}#lobby-wait .crowd-words button svg{width:34px;height:34px;margin:0}
 #lobby-wait .way{margin:5px -5px 3px}#lobby-wait .way .lobby-yellow{height:48px;margin-bottom:6px}#lobby-wait .way button{height:44px}
}
@media(max-width:350px){#lobby-wait .crowd-words button{font-size:10.500px}#lobby-wait .crowd-words button.long{font-size:9.500px}#lobby .queue .lobby-seat b{font-size:12px}#lobby .queue .lobby-seat span{font-size:12px;padding:0}#lobby-wait .way button{padding:0 8px;font-size:15px}}
@media(max-height:560px) and (min-width:480px) and (min-aspect-ratio:1/1){
 #lobby-wait{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;margin-top:7px}
 #lobby .queue .lobby-seat{height:58px;padding:5px 7px 0 56px}
 #lobby .queue .lobby-seat svg{position:absolute;left:6px;top:50%;width:46px;height:46px;margin-top:-23px}
 #lobby .queue .lobby-seat b{font-size:14.500px;line-height:17px}#lobby .queue .lobby-seat span{height:26px;margin-top:2px;padding:0 4px;font-size:14px;line-height:26px}
 #lobby .queue .lobby-seat[data-state=free] span,#lobby .queue .lobby-seat[data-state=go] span{line-height:21px}
 #lobby-wait .line{margin:0 8px 3px}#lobby-wait .line span{width:60px;font-size:13px;line-height:16px}#lobby-wait .line svg{width:34px;height:34px;margin-bottom:0}#lobby-wait .line span.me svg{width:42px;height:42px;padding:3px}#lobby .queue #lobby-more{margin-top:0}
 #lobby-wait .join{min-height:52px;margin:0 10px;padding:0 28px 0 20px;font-size:22px}#lobby-wait .join svg{width:40px;height:40px}
 #lobby-wait .crowd-words{width:100%}#lobby-wait .crowd-words button{flex-direction:column;justify-content:center;width:9%;width:calc(10% - 6px);height:58px;padding:0;border-radius:16px;font-size:12px;line-height:13px;letter-spacing:-.02em}#lobby-wait .crowd-words button.long{font-size:10.500px;letter-spacing:-.04em}#lobby-wait .crowd-words button svg{width:37px;height:37px;margin:0}
 #lobby-wait .way{margin:6px 0 2px}#lobby-wait .way button{height:44px;padding:0 15px;font-size:16px}#lobby-wait .way .lobby-yellow{font-size:18px}#lobby-wait .way svg{width:28px;height:28px}
}`;

// `card`: the window, `seat(h)`: the face of a hero in it. The rest is asked when something was tapped.
export function lobbyLine({card,seat,press,breath,join,talk,home,alone,leave}){
  putIcons();
  const root=document.createElement('div'),says=document.createElement('div'),said={};let line=[],me=0,drawn='';
  root.id='lobby-wait';root.hidden=true;says.id='lobby-says';says.setAttribute('aria-live','polite');
  root.innerHTML='<div class="line"></div><button type="button" class="lobby-yellow join">'+picture('wait-bench')+'Подождать</button><div class="way"><button type="button" class="lobby-yellow">'+picture('paw')+'Побегать пока дома</button><button type="button">'+picture('leash-icon')+'Гулять одному</button><button type="button" class="lobby-quiet">Не ждать</button></div>';
  const [row,go,way]=Array.from(root.children),words=wordButtons(n=>{
    if(!talk(n))return false;
    hear({w:me,n});return true
  },breath);
  root.insertBefore(words,way);card.appendChild(says);
  press(go,join);press(way.children[0],home);press(way.children[1],alone);press(way.children[2],leave);
  // A picture over whoever says it.
  function hear(m,name){
    const at=m.h>=0?seat(m.h):row.querySelector('[data-w="'+m.w+'"]');
    if(!at||root.hidden&&!(m.h>=0))return;
    const key=m.h>=0?'h'+m.h:'w'+m.w,b=cloud(m.n);if(said[key]){clearTimeout(said[key].timer);said[key].remove()}
    said[key]=b;says.appendChild(b);
    const c=card.getBoundingClientRect(),r=at.getBoundingClientRect(),w=b.offsetWidth,h=b.offsetHeight;
    b.style.left=Math.round(Math.max(6,Math.min(c.width-w-12,r.left+r.width/2-c.left-w/2)))+'px';b.style.top=Math.round(Math.max(2,r.top-c.top+card.scrollTop-h*(m.h>=0?.62:.9)))+'px';
    b.timer=setTimeout(()=>{b.classList.add('out');b.timer=setTimeout(()=>{b.remove();if(said[key]===b)delete said[key]},260)},3600)
  }
  function hush(){for(const k in said){clearTimeout(said[k].timer);said[k].remove();delete said[k]}}
  // `mode`: '' nothing, 'offer' one may wait here, 'full' no room in the line either, 'see' I play here, 'in' I wait.
  function paint(mode,all,mine){
    if(root.hidden!==!mode){root.hidden=!mode;hush()}
    if(!mode)return;
    line=all;me=mine;
    const key=mode+me+JSON.stringify(line);if(key===drawn)return;drawn=key;
    go.hidden=mode!=='offer';words.hidden=way.hidden=mode!=='in';row.textContent='';
    for(const q of line){
      const e=document.createElement('span'),i=q.w===me;e.innerHTML=picture(animal(q.w).icon);e.appendChild(document.createTextNode(i?'Ты':calls(q)));
      e.className=i?'me':'';e.setAttribute('data-w',q.w);row.appendChild(e)
    }
    row.hidden=!line.length
  }
  return {root,paint,hear,hush}
}
