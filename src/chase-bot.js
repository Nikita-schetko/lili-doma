// Keep only the few choices that should survive a catch or a rematch.
// A new runner always plans from Winter's actual position, never the spawn.
import {leapStep,prepareJump,settle} from './leap.js';
const games = new WeakMap();
function memory(nav) {
  if (!games.has(nav)) games.set(nav, {quiet:0, last:null, hides:new Set(), lastBox:null});
  return games.get(nav);
}

const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const floorPoints = [
  [-1.66,-1.35],[-.66,-3.73],[.28,-4.24],[.68,-1.61], // lounge
  [.19,.89],[.1,3.7], // entrance hall
  [2.77,.65],[3.35,1.22],[5.54,1.22],[7.22,.65],[9.16,.91],
  [4.59,-1.48],[4.76,-3.61],[3.67,-5.79], // kitchen and balcony
  [7.45,-2.36],[7.90,-4.36],[8.57,-3.19],[8.76,-2.05] // nursery
].map(([x,z])=>({x,z}));

function lengthOf(start,path) {
  let total=0;
  for (const point of path) {
    total+=distance(start,point);
    start=point;
  }
  return total;
}

// Travel the full distance budget across short path segments, even when the
// tablet skips a frame. Small steps use the same floor collisions as Lili.
function walk(nav,cat,path,dt,pace) {
  let left=pace*dt, moved=0;
  cat.air=false;
  while (path.length && left>.00001) {
    const p=path[0], x=cat.x, z=cat.z, d=distance(cat,p);
    if (d<.0001) { path.shift(); continue; }
    const step=Math.min(left,d,.04);
    cat.y=cat.floor=nav.move(cat,(p.x-x)*step/d,(p.z-z)*step/d);
    const amount=Math.hypot(cat.x-x,cat.z-z);
    if (amount<.00001) break;
    const turn=Math.atan2(cat.x-x,cat.z-z)-cat.heading;
    cat.heading+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-16*step/pace));
    moved+=amount;
    left-=step;
    if (distance(cat,p)<.0001) path.shift();
  }
  cat.speed=Math.min(1,moved/(dt*2.42));
  return moved;
}

function escape(nav,cat,dog,game) {
  // Try several directions. Count the first step through the actual door,
  // not the compass bearing to a point on the other side of a wall.
  const gap=distance(cat,dog), options=[];
  for (const p of floorPoints) {
    const d=distance(cat,p);
    if (d<1.65 || d>7.5) continue;
    const score=Math.random()*2.8 - Math.abs(d-4.1)*.45
      + Math.min(4,distance(p,dog))*.45 - (p===game.last?5:0);
    options.push({p,score});
  }
  options.sort((a,b)=>b.score-a.score);
  let best=-Infinity, choice=[], destination;
  for (const {p,score} of options.slice(0,4)) {
    const path=nav.path(cat,[p]);
    const first=path.find(q=>distance(cat,q)>.16);
    if (!first) continue;
    const away=((first.x-cat.x)*(cat.x-dog.x)+(first.z-cat.z)*(cat.z-dog.z))
      /(distance(first,cat)*Math.max(.1,gap));
    const value=score + away*(gap<3?3:.7) - Math.abs(lengthOf(cat,path)-4.4)*.43;
    if (value>best) { best=value;choice=path;destination=p; }
  }
  game.last=destination;
  return choice;
}

export function makeRunner(nav) {
  const game=memory(nav);
  let path=[], pace=0, time=0, stalled=0, opening=false;
  return function run(dt,cat,dog,boost=1) {
    if (!(dt>0)) return false;
    const gap=distance(cat,dog);
    if (time===0) {
      // The first chase starts in clear sight and is short enough for one
      // tap. After a tag Lili is next to Winter, wherever they were caught.
      opening=gap>1.6 && Math.hypot(cat.x,cat.z+1.05)<.3;
      if (opening) {
        const exits=floorPoints.slice(5,8).filter(p=>p!==game.last);
        game.last=exits[Math.floor(Math.random()*exits.length)];
        path=nav.path(cat,[game.last]);
      }
    }
    time+=dt;
    game.quiet-=dt;
    if (!path.length) path=escape(nav,cat,dog,game);

    // Give Winter a head start during the brief post-tag immunity. If the
    // child falls behind, trot instead of stopping in the doorway.
    const target=opening ? (time<1.28?1.95:1.04)
      : time<1.55 ? 2.24 : time<3.35 ? 1.58 : 1.08;
    const speed=gap>3.55 ? .72 : target;
    pace+=(speed-pace)*(1-Math.exp(-dt*13));
    const moved=walk(nav,cat,path,dt,pace*Math.max(1,Math.min(1.8,boost)));
    stalled=moved<.00001 ? stalled+dt : 0;
    if (stalled>.15) { path=[];stalled=0; }
    if (time>=.12 && game.quiet<=0) {
      game.quiet=7.2;
      return true;
    }
    return false;
  };
}

export function makeHider(nav,cat,dog,spots) {
  const game=memory(nav);
  // Cycle through every piece of furniture and the distant gifts. Keep the last
  // hiding place out of the first draw, even across two sets.
  const choices=spots.map((p,index)=>({p,index,key:p.x+','+p.z,order:Math.random()}))
    .filter(({p})=>p.kind||distance(p,dog)>=2.5 && distance(p,cat)>=2.5);
  if(choices.every(({key})=>game.hides.has(key)))game.hides.clear();
  for(const spot of choices){
    if(game.hides.has(spot.key))spot.order+=2;
    if(spot.key===game.lastBox)spot.order+=1;
  }
  choices.sort((a,b)=>a.order-b.order);
  let selected=-1, path=[];
  for (const {p,index,key} of choices) {
    const way=nav.path(cat,[p]);
    if (!way.length || distance(way[way.length-1],p)>.32) continue;
    // The navigation grid finishes near the goal. Finish the last few
    // centimetres on the floor so the hiding animation starts at the prop.
    path=way.concat(p);
    selected=index;
    game.hides.add(key);game.lastBox=key;
    break;
  }
  const pace=Math.max(1.25,lengthOf(cat,path)/10.6);
  let time=0, arrived=-1;
  return function hide(dt) {
    if (arrived>=0 || time>=12 || selected<0 || !(dt>0)) return arrived;
    const step=Math.min(dt,12-time);
    time+=step;
    walk(nav,cat,path,step,pace*(1-Math.exp(-time*8)));
    // Even the short crawl under the sofa leaves time to see Lili count.
    if (!path.length&&time>=3) arrived=selected;
    if (arrived>=0 || time>=12) cat.speed=0;
    return arrived;
  };
}

// Check nearby boxes in varied order. Build the tour without looking at
// Winter's position. All actual paths still go through the navigation grid.
function searchOrder(dog,spots) {
  const remaining=spots.map((_,i)=>i), order=[];
  let here=dog;
  while (remaining.length) {
    let best=Infinity, next=0;
    for (let i=0;i<remaining.length;i++) {
      const cost=distance(here,spots[remaining[i]])+Math.random()*4;
      if (cost<best) { best=cost;next=i; }
    }
    const index=remaining.splice(next,1)[0];
    order.push(index);
    here=spots[index];
  }
  return order;
}

export function makeSeeker(nav,spots=[]) {
  const game=memory(nav);
  let path=[], pace=0, time=0, refresh=0, pause=.38, sniff=3.4;
  let order=null, searching=false, searchTime=0, goal=-1;
  let pounce=0;
  return function seek(dt,dog,cat,hiddenIndex=-1) {
    if (!(dt>0)) return false;
    time+=dt;
    pause-=dt;
    refresh-=dt;
    game.barkQuiet=(game.barkQuiet||0)-dt;
    const hidden=!!spots[hiddenIndex];
    if (hidden!==searching) {
      searching=hidden;
      path=[];goal=-1;refresh=0;
      if (hidden && !order) {
        order=searchOrder(dog,spots);
        // Give the player time to peek and use the single change of hiding place.
        // Search away from the occupied box for the first two stops.
        if(order.length>2 && order.indexOf(hiddenIndex)<2){
          order.splice(order.indexOf(hiddenIndex),1);
          order.splice(2+Math.floor(Math.random()*(order.length-1)),0,hiddenIndex);
        }
        pause=1.3;
      } else pause=.24;
    }
    if(order)searchTime+=dt;
    if(!searching){
      // Follow Winter onto the low sofa or bunk. The physics and barrier
      // heights match a player-controlled jump, including the upper slats.
      const d=distance(cat,dog);
      pounce=Math.max(0,pounce-dt);
      if(!dog.air&&!pounce&&dog.floor<.11&&cat.y>.37&&d<1.02){
        if(prepareJump(dog))pounce=1.35
      }
      if(dog.air||dog.windup>0||dog.floor>.11){
        const n=Math.max(1,Math.ceil(dt/.017));
        for(let j=0;j<n;j++){
          const step=dt/n;
          leapStep(dog,dog,step);
          const f=dog.windup>0?0:Math.min(1,step*2.25/Math.max(.01,distance(cat,dog)));
          dog.floor=nav.move(dog,(cat.x-dog.x)*f,(cat.z-dog.z)*f);
          if(dog.x>6.25&&dog.z<0&&dog.floor>.6&&dog.y>.65){
            dog.y=.65;dog.v=Math.min(0,dog.v)
          }
          settle(dog,dog)
        }
        const a=Math.atan2(cat.x-dog.x,cat.z-dog.z)-dog.heading;
        dog.heading+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-16*dt));
        dog.speed=d>.06?.92:0;refresh=0;
        return false
      }
    }
    let speed;
    if (searching) {
      // After one tour, revisit the last scent and wait. A second sniff in
      // the final seconds may recover a nearby cat, but cannot cross the flat.
      const scent=searchTime>=57.6;
      if (scent && goal!==hiddenIndex) {
        goal=hiddenIndex;path=[];pause=0;
      }
      if (pause<=0 && !path.length) {
        if (goal<0&&order.length) goal=order.shift();
        if(goal>=0)path=nav.path(dog,[spots[goal]]);
        else if(refresh<=0){
          // Look around without homing in on an already checked hiding place.
          path=nav.path(dog,[floorPoints[4+Math.floor(Math.random()*7)]]);
          refresh=1
        }
      }
      speed=scent?2.18:1.53;
    } else {
      // Follow a moving player at a slight delay. Brief sniffing pauses
      // let a child change direction before the next burst of speed.
      if (refresh<=0) {
        path=nav.path(dog,[cat]);
        refresh=.21;
      }
      if (time>=sniff) {
        pause=.34+Math.random()*.28;
        sniff=time+3.4+Math.random()*1.8;
      }
      speed=time%4.4>3.1 ? 2.44 : 2.16;
    }

    if (pause>0 || !path.length) {
      dog.speed=pace=0;
    } else {
      pace+=(speed-pace)*(1-Math.exp(-dt*14));
      const moved=walk(nav,dog,path,dt,pace);
      if (searching && !path.length) {
        if (goal!==hiddenIndex) { goal=-1;pause=2.15; }
        else pause=.25;
      } else if (moved<.00001 && refresh<=0) {
        path=[];
        refresh=.24;
      }
    }
    if (time>.55 && game.barkQuiet<=0) {
      game.barkQuiet=5.4+Math.random()*1.3;
      return true;
    }
    return false;
  };
}

// In practice the companion follows at a comfortable distance, waiting
// outside the player's personal space, and answers a call just once.
export function makeCompanion(nav,cat,companionMusic){
  let path=[],refresh=0,answered=false,copying=false,joining=false;
  // `spot`: where he may stand beside the player without hiding him, see home-crew.js.
  let settled=false;
  return function stroll(dt,other,player,voiceAge,rising,spot){
    if(dt<=0)return false;
    const gap=distance(other,player);
    refresh-=dt;
    const stage=!other.windup&&!other.air&&companionMusic?.(other);
    if(!!stage!==joining){joining=!!stage;refresh=0;path=[]}
    // Mimic a nearby player's leap with a short, natural delay.
    if(!stage&&rising&&!copying&&gap<2.35)prepareJump(other,cat);
    copying=rising;
    if(other.windup||other.air){
      const n=Math.ceil(dt/.017);
      for(let i=0;i<n;i++){
        leapStep(other,other,dt/n,cat);settle(other,other)
      }
      other.speed=0;
    }else if(stage){
      if(distance(other,stage)<.045)other.speed=0;
      else{
        if(refresh<=0){path=nav.path(other,[stage]);path.push(stage);refresh=.6}
        walk(nav,other,path,dt,2.28)
      }
    }else if(spot&&(settled=distance(other,spot)<(settled&&player.speed<.1?.34:.07))===false){
      if(refresh<=0){path=nav.path(other,[spot]);if(path.length||nav.clear(other,spot))path.push(spot);refresh=.2}
      walk(nav,other,path,dt,Math.min(2.5,.75+distance(other,spot)*2.3))
    }else if(!spot&&gap>.98){
      if(refresh<=0){path=nav.path(other,[player]);refresh=.28}
      walk(nav,other,path,dt,Math.min(2.35,.7+(gap-.98)*1.85))
    }else{
      other.speed=0;refresh=0;
      const wanted=Math.atan2(player.x-other.x,player.z-other.z)-other.heading;
      other.heading+=Math.atan2(Math.sin(wanted),Math.cos(wanted))*(1-Math.exp(-7*dt))
    }
    if(voiceAge<.5)answered=false;
    if(!answered&&voiceAge>.66&&voiceAge<.96){answered=true;return true}
    return false
  }
}
