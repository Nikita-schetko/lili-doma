// Is somebody in the games for two? «Кто играет?» asks while it is on the screen, and shows it on the button
// that leads there. Whoever asks is nobody in that room: he takes no place, and nobody sees him.
import {token} from './duo-link.js';
import {watchHall} from './hall-link.js';

const idle=180000;        // every look costs the shared base: a page that nobody touches for so long asks no more
const patience=2500;      // the host cuts every line after a while, and a new one is there in a moment
const active=x=>x==='ready'||x==='play';

// One asks as Lili: about Winter one hears everything then, and choosing a game is not hers.
// 'cat' and 'dog': he, or she, waits there. 'both': they play. 'near': Winter is there and still chooses.
export function whoIsThere(m){
  if(!m)return '';
  const cat=active(m.cat),dog=active(m.dog);
  return cat&&dog?'both':cat?'cat':dog?'dog':m.cat==='menu'?'near':''
}

// `show` gets one of these words, or ''. `mine`: {peer,left}, the number under which this page has had a place
// itself, and when it has closed its own window for two.
export function makePeep({room,mine,show}){
  let link=null,open=false,asleep,lostTimer,said='';
  function tell(who){if(who!==said){said=who;show(who)}}
  function stop(){clearTimeout(lostTimer);if(link)link.disconnect();link=null}
  function look(){
    if(link||!open||document.hidden)return;
    link=watchHall({room:room(),role:'dog',peer:mine().peer||token(),mode:'race',visible:0},m=>{
      clearTimeout(lostTimer);
      if(!m){lostTimer=setTimeout(()=>tell(''),patience);return}
      const who=whoIsThere(m);
      // The window may be my own, closed a moment ago.
      tell(who==='near'&&Date.now()-mine().left<patience?'':who)
    })
  }
  // What was true three minutes ago is not shown to anybody.
  function doze(){stop();tell('')}
  function touched(){
    if(!open)return;
    clearTimeout(asleep);asleep=setTimeout(doze,idle);
    look()
  }
  function visibility(){if(document.hidden)tell('');else touched()}
  for(const name of ['touchstart','mousedown','mousemove','keydown'])window.addEventListener(name,touched,{passive:true,capture:true});
  window.addEventListener('focus',touched);
  document.addEventListener('visibilitychange',visibility);
  return {
    open(){if(room()){open=true;touched()}},
    close(){open=false;clearTimeout(asleep);doze()}
  }
}
