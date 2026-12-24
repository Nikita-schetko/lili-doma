// A button that changes its picture just as the finger comes down does something nobody wanted.
// So a picture that has appeared stays for a while, and a press counts for what the eye saw when
// the finger set out. One for the yellow button, see button() and press() in walk.js, one for the
// pink one in antics.js. No page here: Node plays it.
const key=o=>o?o.id+'|'+o.label+'|'+(o.to||'')+'|'+(o.face||''):'';
export function steady(now,{stay=.7,back=.25,ripe=()=>0,dead=()=>false,there=()=>true}={}){
  // `ripe`: so long another offer has to be the better one before it takes the place. For a hero who
  // stands still this is long: a friend who strolls round him shall not change his buttons. What
  // hops, or is `soon`, answers something the child has just done. And what is not offered any more
  // (`there`), because somebody was quicker, has only its short stay.
  let next='',ready=-9;
  let on=null,room='',since=-9,was=null,till=-9,used=false,done='',doneAt=-9,asked=-9;
  function turn(o,t,old){was=old;till=t+back;on=o;since=t;used=false}
  return {
    // Asked in every frame with the best offer of this moment: gives the one to be shown. `where` is
    // what goes on: a scene has begun, another hero is played. Then everything changes at once.
    show(best,where=''){
      const t=now(),k=key(best);asked=t;if(k!==next){next=k;ready=t}
      if(where!==room||t<since){room=where;turn(best,t,null)}
      else if(k===key(on))on=best;
      // A friend holds out his paw and waits: whoever presses now means him.
      else if(!on||best&&best.now)turn(best,t,null);
      else if(used||dead(on)||t-since>=stay&&(!best||best.hop||best.soon||!there(on)||t-ready>=ripe()))turn(best,t,on);
      return on
    },
    // The finger. Without a picture (nobody asks, as in a test) it is simply the best offer.
    press(best){
      const t=now();if(t-asked>.3||t<asked)return best;
      const old=was&&t<till&&!dead(was)?was:null,o=old||on;
      // Children tap twice. The second one must not begin what has only just come up.
      if(t-doneAt<.4&&t>=doneAt&&key(o)!==done)return null;
      done=key(o);doneAt=t;used=true;return o
    },
    // Something else has been begun by a finger on the ground: the next picture comes at once.
    free(){used=true}
  }
}
