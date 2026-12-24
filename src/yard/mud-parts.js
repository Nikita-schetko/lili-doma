import {makePrints,makeTrack,makeSteps} from '../paw-prints.js';
import {softly} from './roles.js';

// What one sees and hears of the dirty paws in the yard, see mud.js: the prints behind her on the
// paving and on our mat, and crumbs that fly when she runs or shakes a paw. Her legs themselves are
// dressed in main.js, for the yard and the flat alike.
const {sin,cos,random}=Math;
export function makeMudParts({season,models}){
  const winter=season==='winter',prints=makePrints({most:36,size:1.3}),track=makeTrack({most:36,life:16,fade:6}),step=makeSteps();
  prints.tones(winter);let flung=0,side=1;
  const puff=(x,y,z,n,speed)=>{for(let i=0;i<n;i++){const a=i*2.4+random(),v=speed*(.4+.6*random());prints.speck(x,y,z,cos(a)*v,.5+random()*.9,sin(a)*v,winter?.007+.007*random():.005+.006*random(),.7+.3*random())}};
  return {root:prints.root,
    update(dt,t,game,walk,camera){
      if(!game)return;
      const d=walk.dog,m=game.now.mud,dog=models.dog;
      if(dt>0){
        track.tick(dt);
        const level=m.seen.legs[2],on=m.stage>1&&!d.air&&d.y<.1&&!d.perch&&!(walk.car&&walk.car.riding());
        step(dog.feet,dog.root.position.x,dog.root.position.z,dog.root.rotation.y,(x,z,a,flip)=>{
          const hard=!softly(x,z);
          if(on&&hard)track.add(x,d.floor||.018,z,a,Math.min(1,.45+.6*level),flip);
          // On the grass the hind paws throw something up behind her.
          if(!hard&&m.stage>2&&d.pace>2&&++flung%2){const s=sin(d.heading),c=cos(d.heading);side=-side;for(let i=0;i<2;i++)prints.speck(d.x-s*.2+c*.06*side,.05,d.z-c*.2-s*.06*side,-s*(.5+random()*.8)+c*side*.3,1+random()*.8,-c*(.5+random()*.8)-s*side*.3,.006+.006*random(),.7)}
        },d.pace>2.7)
      }
      prints.draw(track,dt,camera)
    },
    event(what,d,k){
      if(what==='look')k.play('gasp',d,.35);
      else if(what==='flick'){puff(d.x,d.y,d.z,7,.9);k.play(winter?'crunch':'splat',d,.35)}
      else if(what==='huh')k.play('whine',d,.5);
      else if(what==='giggle')k.play('giggle',d,.9,{voice:0});
      else if(what==='clean')track.vanish()
    },
    clear(){track.clear();prints.clear()},
    dispose(){prints.dispose()}}
}
