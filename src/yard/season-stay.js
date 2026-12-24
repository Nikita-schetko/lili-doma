// The weather turns: the yard is built anew, and the walk with it. What a child calls her own stays
// all the same: who she is and where she stands, what has been done, the ball for Borya, the little
// bag. No page and no polygons: Node plays it, see tests/yard-season.mjs. What is kept for good
// (friends, jokes of the car, the kitten, the snowman) lies in the browser anyway, see keep.js.
import {floorY} from './layout.js';
import {resetJump} from '../leap.js';

const {sin,cos,PI,hypot,max,min}=Math;
// The nearest free place to stand on. Drifts and snowballs lie somewhere else than the summer did.
export function footing(walk,p,r=.27,ring=9){
  const {nav,games}=walk,free=(x,z)=>nav.valid(x,z,r)&&!(games&&games.bars&&games.bars(x,z,r));
  if(free(p.x,p.z))return {x:p.x,z:p.z};
  for(let d=.3;d<ring;d+=.3)for(let i=0;i<14;i++){const a=p.heading+PI+i*2*PI/14,x=p.x+sin(a)*d,z=p.z+cos(a)*d;if(free(x,z))return {x,z}}
  return {x:walk.threshold.x,z:walk.threshold.z}
}
// `was`: the note of the last time, for what only one of the two seasons knows (the lights on the tree).
export function note(walk,was){
  const old=was||{},at={},have=Object.assign({},old.have),quest=walk.guests&&walk.guests.quest&&walk.guests.quest();
  for(const h of ['girl','dog','cat'])if(h!=='cat'||walk.tom&&walk.tom.out){const a=walk[h];at[h]={x:a.x,z:a.z,heading:a.heading}}
  for(const q of walk.tasks)have[q.id]=q.have;
  return {who:walk.who,at,have,smelled:Array.from(walk.smelled),greeted:walk.guests?Array.from(walk.guests.greeted):[],mess:walk.mess&&{x:walk.mess.x,z:walk.mess.z},bag:!!walk.bag,bowl:walk.bowl&&{x:walk.bowl.x,z:walk.bowl.z},
    lights:walk.season==='winter'?walk.lights:old.lights||0,pranks:walk.tom?walk.tom.pranks.filter(q=>q.done).map(q=>q.id):[],feathers:walk.hunt?walk.hunt.feathers:0,
    quest:quest?{id:quest.id,step:quest.step}:null,treasure:walk.treasure}
}
// Into the fresh walk. `mine(hero)`: whom I lead; the others say themselves where they are.
export function bring(walk,was,mine=()=>true){
  const {girl,dog,cat,tom}=walk,put=(a,p)=>{
    Object.assign(a,footing(walk,p,a===girl?.26:.27),{heading:p.heading,y:floorY,floor:floorY,pace:0,speed:0,way:[],goal:null});
    if(a!==girl)resetJump(a)
  };
  for(const q of walk.tasks){const n=min(q.need,was.have[q.id]||0);if(n>q.have){q.have=n;q.done=n>=q.need}}
  for(const id of was.smelled)walk.smelled.add(id);
  if(walk.guests)for(const id of was.greeted)walk.guests.greeted.add(id);
  walk.mess=was.mess;walk.bag=was.bag;walk.bowl=was.bowl&&Object.assign({at:walk.time,since:walk.time},was.bowl);
  if(walk.season==='winter')walk.lights=max(walk.lights,was.lights);
  if(tom)for(const q of tom.pranks)if(was.pranks.indexOf(q.id)>=0){q.done=true;q.have=1}
  if(walk.hunt)walk.hunt.feathers=max(walk.hunt.feathers,was.feathers);
  if(mine('girl'))put(girl,was.at.girl);
  if(mine('dog'))put(dog,was.at.dog);
  if(was.at.cat&&tom&&mine('cat')){tom.come();put(cat,was.at.cat)}
  // One who has ridden on Lili stands beside her now.
  for(const [a,b,r] of [[dog,girl,.55],[cat,dog,.5],[cat,girl,.45]]){
    if(a===cat&&!(tom&&tom.out)||hypot(a.x-b.x,a.z-b.z)>=r)continue;
    const c=a===walk.lead()?b:a,o=c===a?b:a;if(!mine(c===girl?'girl':c===dog?'dog':'cat'))continue;
    for(const k of [PI/2,-PI/2,2.4,-2.4,PI,0]){const p={x:o.x+sin(o.heading+k)*.8,z:o.z+cos(o.heading+k)*.8,heading:c.heading},q=footing(walk,p);if(hypot(q.x-o.x,q.z-o.z)>=r){c.x=q.x;c.z=q.z;break}}
  }
  if(was.quest&&walk.guests&&walk.guests.resume){
    // The ball stays in her mouth, unless somebody else plays her.
    const carry=!!was.treasure&&mine('dog');walk.treasure=carry?was.treasure:'';dog.carry=carry;
    walk.guests.resume({id:was.quest.id,step:carry?'carry':'find'})
  }
}
