import * as T from 'three';
import {heightAt} from './terrain.js';
// What one sees and hears of girl-play.js. The films bring their own sounds, see films-girl.js;
// here is the way to them: the call over the yard, the race, the brakes, the long wait. No
// meshes at all: rings, puffs and hearts are borrowed from the yard.
export function girlParts({season,models}){
  const winter=season==='winter',dust=winter?'snow':'puffs';let step=0;
  return {
    event(what,d,{play,burst,hearts,say,own,shout,show}){
      const she=models.girl.root.position;
      switch(what){
        // One ring runs over the ground, the pigeons lift their heads.
        case 'call':if(shout)shout(d,true);if(d.again)play('hup',d,.7);break;
        case 'say':play('hup',d,d.c==='stay'?0:.5);break;
        case 'yip':play('yip',d,.9);break;
        case 'tread':play('tread',d,.55+.2*(step=1-step));break;
        case 'skid':play('skid',d,1);for(const s of [-1,1])burst(dust,d.x+Math.cos(d.heading)*.13*s+Math.sin(d.heading)*.2,.05,d.z-Math.sin(d.heading)*.13*s+Math.cos(d.heading)*.2,.9);break;
        // «And what now?» A small sound of hope, no more than that.
        case 'ask':play('whine',d,.5);break;
        case 'whine':play('whine',d,.75);break;
        case 'cant':play('yip',d,.7);break;
        // Me? I have been sitting here all the time.
        case 'caught':play('hm',d,.8);play('giggle',she,.7,{voice:0});break;
        case 'land':play('thump',d,.5);burst(dust,d.x,.04,d.z,.8);play('giggle',she,.7,{voice:0});break;
        case 'perch':play('thump',d,.4);hearts(d.x,d.y+.95,d.z);break;
        case 'love':hearts(d.x,(d.y||0)+.95,d.z);play('fluff',d,.4);break;
        // On the screen of a live Lili.
        case 'called':play('call',d,1);if(shout)shout(d,true);if(show)show(14);if(own()==='dog')say('Девочка зовёт!',1.8);break;
        case 'wanted':play('hup',she,.8);if(shout)shout(she,true);break
      }
    }
  }
}

// girl-friends.js: the hands know where the dog is, the ears hear what he thinks of it.
export function petParts({season,models}){
  const winter=season==='winter',p=new T.Vector3(),q=new T.Vector3();
  return {
    // Where the point is now, in the girl's own space.
    update(dt,t,game,walk){
      const hands=game&&game.contacts();if(!hands)return;
      const girl=walk.girl,s=Math.sin(girl.heading),c=Math.cos(girl.heading);
      for(const h of hands){
        if(!h.who||!h.part||!find(h.who,h.part,walk,p))continue;
        if(h.u>0&&h.next&&find(h.who,h.next,walk,q))p.lerp(q,h.u);
        const x=p.x-girl.x,z=p.z-girl.z;h.at.x=x*c-z*s;h.at.y=p.y-(girl.y||0);h.at.z=x*s+z*c;h.seen=true
      }
    },
    event(what,d,{play,burst,hearts}){
      const she=models.girl.root.position;
      switch(what){
        case 'hello':play('hup',d,.8);break;
        case 'yes':play('yes',d,.8,{voice:{granny:0,student:1,reader:2,boy:1,runner:0}[d.who]||0});break;
        case 'kneel':play('fluff',d,.25);break;
        case 'sniff':play(d.cat?'nose':'snuff',d,.8);break;
        case 'tickle':case 'giggle':play('giggle',she,.75,{voice:0});break;
        case 'lick':play('slurp',d,.9,{voice:1});break;
        case 'fluff':play('ruffle',d,.7);break;
        case 'love':case 'mine':{const o=what==='mine'?models.dog.root.position:d;hearts(o.x,(o.y||0)+(what==='mine'?.95:.62),o.z);if(what==='mine')play('sigh',o,.6);break}
        case 'flop':play('thump',d,.5);play('sigh',d,.5);burst(winter?'snow':'leaves',d.x,.05,d.z,.6);break;
        case 'shake':play('brr',d,.5);burst(winter?'snow':'leaves',d.x,.2,d.z,.8);break;
        case 'patter':play('tread',d,.7);break;
        case 'sit':play('oof',d,.55);break;
        case 'snore':play('snore',d,.8);break;
        case 'purr':play('purr',d,.9);break;
        case 'kis':play('kiss',d,.8);break;
        case 'nudge':play('snuff',models.dog.root.position,.7);play('whine',models.dog.root.position,.4);break
      }
    }
  };
  function find(who,part,walk,out){
    if(who===walk.dog){const o=models.dog.points&&models.dog.points[part];if(!o)return false;o.getWorldPosition(out);out.y-=heightAt(out.x,out.z);return true}
    for(const c of models.cast())if(c.a===who){if(!c.m.spot||!c.m.spot(part,out))return false;c.m.root.localToWorld(out);return true}
    return false
  }
}
