import {clamp,turn} from '../../navigation.js';
import {prepareJump} from '../../leap.js';
import {floorY,trees} from '../layout.js';

// «Снежный бой», in summer «Водяной бой»: a round for everybody, see ../../rounds.js. On the meadow
// walls of snow grow out of the ground (in summer blocks full of air), two teams with a colour, each
// with its half and a heap of balls. Who stands still behind a wall of his own is down behind it by
// himself, who holds the button stands up, looks over it and throws: hide, peek, throw, duck. A ball
// against a wall takes a piece out of it. Whoever is hit is white and funny for a moment, and the
// snowman of those who have thrown grows by a piece. Is he ready, everybody dances with him.
// Nobody loses: at the end both snowmen are finished, and everybody has been something good.
//
// How a ball flies and whom it hits is in snow.js, this file lays the walls and the teams into
// `now.arena` there. The boss of the round counts; who is in which team and how far the snowmen are
// is one number (r.extra), it goes round with his ordinary word every 1.2 seconds. The walls he
// says again now and then, see tell(1). Rules only: no three, no page, no sound.
const {PI,sin,cos,abs,min,max,hypot,atan2,round,floor}=Math;
const heroes=['girl','dog','cat','red'],none=[],gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
export const battleMedals=[{id:'battle-ace',name:'Меткий снежок',hint:'Попади пять раз за один снежный или водяной бой.',icon:'battle-ace'}];
// ---- The field: the left half is red, the right one blue. `w` is the length of a wall, along z.
export const field={x0:-21.1,x1:-6.95,z0:-31.1,z1:-22.05,mid:-14.05};
export const thick=.27,high=.80;
const plan=[
  {side:0,x:-16.25,z:-23.75,w:1.9},{side:0,x:-16.35,z:-28.55,w:2.0},{side:0,x:-18.45,z:-26.05,w:1.9},
  {side:1,x:-11.85,z:-23.55,w:1.9},{side:1,x:-11.95,z:-29.35,w:1.9},{side:1,x:-9.65,z:-26.75,w:2.0}
];
// The heaps of balls stand at the back, the two snowmen in the middle where both teams see them.
export const piles=[{x:-20.35,z:-26.3},{x:-7.75,z:-25.9}],spots=[{x:-14.05,z:-26.05},{x:-14.05,z:-28.35}],stand=.42;
export const load=4,parts=5;
// So many points make one part. A small team against a big one gets more for each hit.
const units=10;
const forward=side=>side?-1:1;
// ---- One number for all of it: the team of each hero, the points and the finished snowmen of both.
export const pack=(teams,men)=>heroes.reduceRight((n,h)=>n*3+(teams[h]===undefined?0:teams[h]+1),0)+81*(men[0].units+11*(men[1].units+11*(min(9,men[0].done)+10*min(9,men[1].done))));
export function unpack(n){
  const teams={};let t=n%81;for(const h of heroes){const k=t%3;t=floor(t/3);if(k)teams[h]=k-1}
  let m=floor(n/81);const a=m%11;m=floor(m/11);const b=m%11;m=floor(m/11);return {teams,units:[a,b],done:[m%10,floor(m/10)]}
}
// Two against two, one against two, one against one. Players rather against each other than side
// by side, and the friends of the game fill up. Who is alone against the game gets the odd friend.
export function draw(order,live,dice){
  const teams={},size=[0,0],put=(h,s)=>{teams[h]=s;size[s]++},players=order.filter(live),bots=order.filter(h=>!live(h)),first=dice<.5?0:1;
  players.forEach((h,i)=>put(h,size[0]===size[1]?i?1-teams[players[i-1]]:first:size[0]<size[1]?0:1));
  for(const h of bots)put(h,size[0]===size[1]?players.length?teams[players.indexOf('girl')>=0?'girl':players[0]]:first:size[0]<size[1]?0:1);
  return teams
}

export function makeBattle({walk,nav,season='winter',random=Math.random,emit=()=>{},tell=()=>{},rounds,bodyOf}){
  const winter=season==='winter',{kit}=walk;
  // `on`: the field is there. `grow`: how far it has come out of the ground, 0…1.
  const now={on:false,phase:'',grow:0,winter,teams:{},walls:[],men:[],ammo:{},stats:{},party:0,cheer:false,pile:[0,0],team:-1,down:{}};
  const way={},brains={},still={};let r=null,time=0,said=0,worn='',scoop=0;
  const body=h=>bodyOf(h),me=()=>walk.me?walk.me():walk.who,snow=()=>walk.games&&walk.games.find('snow');
  const mine=h=>{const b=body(h);return !!b&&!walk.away(b)},live=h=>h===me()||!!walk.crew&&walk.crew.here(h);
  const acting=h=>walk.antics?walk.antics.acting(h):'',team=h=>now.teams[h];
  const inside=h=>!!r&&now.on&&r.in(h)&&team(h)!==undefined;
  const size=s=>r?r.players().filter(h=>team(h)===s).length:0;
  const fresh=()=>{
    now.walls=plan.map(w=>Object.assign({k:1,jolt:0},w));now.men=[0,1].map(s=>({side:s,x:spots[s].x,z:spots[s].z,units:0,done:0,age:9,jolt:0}));
    now.ammo={};now.stats={};for(const h of heroes){now.ammo[h]=load;now.stats[h]={hits:0,got:0,dodged:0};delete brains[h];delete way[h];still[h]=0;now.down[h]=0}
    now.party=0;now.cheer=false;now.pile[0]=now.pile[1]=0
  };

  // ---- The teams, and what the snowmen have
  function share(){if(r&&r.boss())r.share(pack(now.teams,now.men))}
  function read(){
    if(!r||!r.extra)return;const q=unpack(r.extra),was=now.teams;now.teams=q.teams;
    for(const s of [0,1]){
      const m=now.men[s],more=q.done[s]>m.done,parts0=shown(m);
      m.units=q.units[s];m.done=q.done[s];if(more)feast(s);else if(shown(m)>parts0)grown(m)
    }
    for(const h of heroes)if(was[h]!==now.teams[h])placed(h)
  }
  const shown=m=>min(parts,floor(m.units*parts/units));
  function grown(m){m.age=0;emit('grow',{side:m.side,part:shown(m),x:m.x,z:m.z,mine:m.side===now.team})}
  function placed(h){if(h===me())now.team=team(h)===undefined?-1:team(h);delete brains[h];delete way[h]}
  // A team without anybody would be sad: one comes over from the other side, rather one of the game.
  function even(){
    if(!r||!r.boss())return;
    const list=r.players();for(const h of heroes)if(now.teams[h]!==undefined&&list.indexOf(h)<0)delete now.teams[h];
    for(const h of list)if(now.teams[h]===undefined){now.teams[h]=size(0)<=size(1)?0:1;placed(h)}
    for(const s of [0,1])if(!size(s)&&size(1-s)>1){const q=list.filter(h=>!live(h)).concat(list)[0];now.teams[q]=s;placed(q)}
    share()
  }

  // ---- A hit, seen on every screen. The boss counts it.
  function hit(h,by){
    if(!now.on||now.phase!=='fight')return;
    now.stats[by].hits++;now.stats[h].got++;if(brains[h])brains[h]=null;
    const s=team(by);if(s===undefined||!r.boss()||now.party>0)return;
    const m=now.men[s],a=size(s),b=size(1-s);m.units=min(units,m.units+(a<b?3:2));
    if(m.units>=units){m.units=0;m.done=min(9,m.done+1);share();feast(s)}else{share();grown(m)}
  }
  // He is ready! Everybody drops everything, runs to him from both sides and dances round him.
  function feast(s){
    const m=now.men[s];now.party=6;m.age=0;m.full=true;emit('ready',{side:s,x:m.x,z:m.z,mine:s===now.team,done:m.done});dance(m)
  }
  function dance(m){
    const q=snow();if(q)q.now.aim=null;
    for(const h of r.players()){
      if(!inside(h)||!mine(h))continue;
      // Everybody on his own side of him, so nobody has to ask the others where they go.
      const s=team(h),k=r.players().filter(o=>team(o)===s).indexOf(h),own=m||now.men[s],out=(k?-1:1)*(m?1:s?-1:1);
      // At the end all of them before the two snowmen, on the side of the lens: on every screen it stands
      // behind the blue walls, there the gap is wider.
      way[h]={to:m?{x:own.x-forward(s)*.68,z:own.z+out*.95}:{x:own.x+.88,z:own.z+out*(k?.84:.30)},t:0,push:0,party:true};body(h).goal=null;delete brains[h];if(walk.antics&&acting(h)==='aim')walk.antics.quit(h)
    }
  }
  // Back to the walls.
  function apart(){for(const h of r.players())if(inside(h)&&mine(h)){if(walk.antics&&acting(h)==='party')walk.antics.quit(h);body(h).goal=null;way[h]={to:home(h),t:0,push:0}}}

  // ---- What snow.js asks for
  const covers=(h,b=body(h))=>{const s=team(h);return s===undefined?null:now.walls.find(w=>w.side===s&&abs(b.z-w.z)<w.w/2+.05&&(w.x-b.x)*forward(s)>.1&&(w.x-b.x)*forward(s)<1.05)||null};
  const arena={
    may:h=>inside(h)&&now.phase==='fight'&&!(now.party>0)&&now.ammo[h]>0&&!way[h],
    foe:(a,b)=>inside(a)&&inside(b)&&team(a)!==team(b),
    // How well he is hidden: whoever aims looks for somebody else first.
    cover:h=>now.down[h]>.5?1:0,
    tall:(h,t)=>{const k=now.down[h]||0,a=acting(h),up=h!=='girl'&&(a==='aim'||a==='ball')?1.36:1;return t*up*(1-(h==='girl'?.42:h==='dog'?.24:.30)*k)},
    // He looks over his wall just now.
    over:h=>covers(h)&&!(now.down[h]>.4)?1:0,
    // Not over the middle line, and not out of the field.
    keep(h,o){const s=team(h);if(s===undefined)return;o.x=clamp(o.x,s?field.mid+.4:field.x0,s?field.x1:field.mid-.4);o.z=clamp(o.z,field.z0,field.z1)},
    wall(q,x0,y0,z0){
      const s=team(q.by),n=4;
      for(let i=1;i<=n;i++){
        const u=i/n,x=x0+(q.x-x0)*u,y=y0+(q.y-y0)*u,z=z0+(q.z-z0)*u;
        for(const w of now.walls)if(w.side!==s&&abs(x-w.x)<thick+.05&&abs(z-w.z)<w.w/2+.05&&y<high*(.45+.55*w.k)){
          w.k=max(0,w.k-.14);w.jolt=1;emit('wall',{x:w.x+forward(w.side)*thick,y:max(.12,y),z,side:w.side,tone:q.tone});return true
        }
        for(const m of now.men)if(hypot(x-m.x,z-m.z)<stand-.04&&y<.3+.24*shown(m)&&shown(m)){m.jolt=1;emit('bonk',{x,y,z,tone:q.tone});return true}
      }
      return false
    },
    // A ball has left somebody's hand: he has one less.
    thrown(h){if(now.on)spend(h)},
    hit,dodge(h){now.stats[h].dodged++},
    // Does a friend of the game see this one coming?
    sees:h=>random()<(now.down[h]>.5?0:.34)
  };

  // ---- Where everybody belongs at the beginning: behind a wall of his team
  function home(h){
    const s=team(h),list=r.players().filter(q=>team(q)===s),w=now.walls.filter(w=>w.side===s)[max(0,list.indexOf(h))%2],f=forward(s);
    return {x:w.x-f*.85,z:w.z+(s?.2:-.2)}
  }
  // From far away one is there in a puff, at the near side of the meadow, and runs the last metres.
  function gather(h){
    const b=body(h),to=home(h),s=team(h);
    if(walk.see&&walk.see.riding()&&h===me())walk.stop();
    if(gap(b,to)>9.5||!nav.clear(b,to)&&gap(b,to)>6){
      const door=[[to.x+(s?1:-1)*1.2,-20.1],[to.x,-20.1],[s?-7.4:-19.6,-20.4],[s?-6:-18.4,-20.8]].map(([x,z])=>({x,z})).find(p=>nav.valid(p.x,p.z,.3));
      if(door){emit('puff',{x:b.x,y:b.y||0,z:b.z,who:h});Object.assign(b,{x:door.x,z:door.z,y:floorY,floor:floorY,heading:PI,pace:0,speed:0,air:false,v:0,goal:null,way:[]});emit('puff',{x:b.x,y:0,z:b.z,who:h})}
    }
    b.goal=null;way[h]={to,t:0,push:0}
  }
  function arriving(h,dt,push){
    const q=way[h],b=body(h);q.t+=dt;
    // Who wants to steer himself, steers himself.
    if(h===me()){q.push=push>.35?q.push+dt:0;if(q.push>.25){delete way[h];return}}
    if(acting(h)==='frosty'){kit.rest(b,dt);return}
    if(kit.go(b,q.to,q.t>1?4.2:3.6,dt,.12)||q.t>(q.party?2.6:6)){
      b.goal=null;delete way[h];if(!q.party)facing(b,team(h),1);else if(walk.antics)walk.antics.show('party',h)
    }
  }
  const facing=(b,s,dt)=>{b.heading+=turn(b.heading,forward(s)*PI/2)*(1-Math.exp(-dt*9))};

  // ---- Nobody goes through a wall, over the line or out of the field
  function keepIn(h,dt){
    const b=body(h),s=team(h),R=h==='girl'?.24:.27;if(way[h]||s===undefined)return;
    const free=now.party>0||now.cheer,x=clamp(b.x,s&&!free?field.mid+.34:field.x0,s||free?field.x1:field.mid-.34),z=clamp(b.z,field.z0,field.z1);
    if(x!==b.x||z!==b.z){
      const d=hypot(x-b.x,z-b.z),k=d>.6?min(1,dt*5):1;b.x+=(x-b.x)*k;b.z+=(z-b.z)*k;
      if(d>.02&&h===me()&&time-said>4&&abs(b.x-field.mid)<.6){said=time;emit('line',{x:b.x,z:b.z})}
    }
    if(b.y<.6)for(const w of now.walls){
      const dx=b.x-w.x,dz=b.z-w.z,a=thick+R-abs(dx),c=w.w/2+R*.7-abs(dz);
      if(a>0&&c>0){if(a<c||abs(dz)<w.w/2-.1)b.x+=(dx<0?-1:1)*min(a,.12);else b.z+=(dz<0?-1:1)*min(c,.12)}
    }
    for(const m of now.men){const x=b.x-m.x,z=b.z-m.z,d=hypot(x,z)||1e-3,o=stand+R-d;if(o>0){b.x+=x/d*o;b.z+=z/d*o}}
  }
  // Down behind the wall, up again: nobody has to press anything for it.
  function duck(h,dt,want){
    const b=body(h),was=now.down[h];now.down[h]+=((want?1:0)-now.down[h])*(1-Math.exp(-dt*(want?9:16)));if(now.down[h]<.01)now.down[h]=0;
    const k=now.down[h];if(!mine(h)||!k&&!was)return;
    if(h==='girl')b.crouch=k*.92;else if(h==='dog'){b.dip=.55*k;b.sit=.9*k}
    else{b.creep=k;b.low=k>.3}
  }
  function hiding(h){
    const b=body(h),a=acting(h);
    return now.phase==='fight'&&!(now.party>0)&&b.pace<.35&&!b.air&&!!covers(h)&&(a===''||a==='nyah'||a==='haha')
  }
  // Another screen sees it too: by how low he is.
  const lowly=h=>{const b=body(h);return h==='girl'?b.crouch>.4:h==='dog'?b.sit>.4:b.creep>.4};

  // ---- The heap of balls: stand beside it, that is all
  function loading(h,dt){
    const b=body(h),s=team(h),p=piles[s];if(now.ammo[h]>=load||now.phase!=='fight'||gap(b,p)>1.35||acting(h)==='frosty'){return false}
    const q=still[h]=(still[h]||0)+dt;
    if(q>.26){still[h]=0;now.ammo[h]++;now.pile[s]=1;emit('load',{who:h,n:now.ammo[h],x:p.x,z:p.z,me:h===me()});if(h===me()&&now.ammo[h]===1||now.ammo[h]===1){if(b.pace<.3&&walk.antics&&walk.antics.free(h))walk.antics.show('scoop',h)}}
    return true
  }
  function spend(h){now.ammo[h]=max(0,now.ammo[h]-1)}

  // ---- Friends led by the game. They hide, look out, take their time and throw, not all of it well.
  const seen=h=>r.players().filter(o=>team(o)!==team(h)&&inside(o)&&acting(o)!=='frosty'),dice=(a,b)=>a+random()*(b-a);
  // One against two is a little quicker.
  const pace=s=>size(s)<size(1-s)?.6:1;
  function shelter(h,other){
    const s=team(h),b=body(h),list=now.walls.filter(w=>w.side===s&&w!==other&&!r.players().some(o=>o!==h&&team(o)===s&&abs(body(o).x-w.x)<1.4&&abs(body(o).z-w.z)<.8));
    return list[floor(random()*list.length)]||now.walls.filter(w=>w.side===s)[0]
  }
  function think(h,dt){
    const b=body(h),s=team(h),f=forward(s),Q=snow();let q=brains[h];
    if(!q)q=brains[h]={wall:null,mode:'',t:dice(.2,.9),throws:0,goal:null,p:0,to:''};
    q.t-=dt;const a=acting(h);
    if(a==='frosty'||a==='splat'&&walk.antics.age(h)<1.3||a==='party'){kit.rest(b,dt);b.goal=null;q.mode='';q.t=dice(.2,.7);duck(h,dt,false);return}
    if(way[h])return;
    const come=Q.coming(h);
    // He has seen it: a step aside, or down behind the wall.
    if(come&&come.dodge&&q.mode!=='off'&&come.t>come.T*.3){
      if(a==='aim')walk.antics.quit(h);
      if(h!=='girl'&&random()<.3){prepareJump(b,h!=='dog');come.dodge=false}
      else{q.goal=Q.aside(h,come,1.0);if(q.goal)arena.keep(h,q.goal);q.mode='off';q.t=1.1}
    }
    if(q.mode==='off'){
      duck(h,dt,false);if(!q.goal||kit.go(b,q.goal,3.2,dt,.14)||q.t<=0){q.mode='';q.t=dice(.1,.4)}return
    }
    if(!now.ammo[h]||q.mode==='load'){
      q.mode='load';duck(h,dt,false);const p=piles[s];
      if(gap(b,p)<1.15||kit.go(b,{x:p.x+f*.75,z:p.z},2.9,dt,.2)){kit.rest(b,dt);kit.face(b,p,dt,8);if(now.ammo[h]>=load){q.mode='';q.wall=null;q.t=.1}}
      return
    }
    if(q.mode===''){
      duck(h,dt,false);if(q.t>0&&q.wall){kit.rest(b,dt);return}
      if(!q.wall||q.throws>=2&&random()<.45){q.wall=shelter(h,q.wall);q.throws=0}
      // Now behind the middle of it, now at one end.
      const u=dice(-.42,.42);q.goal={x:q.wall.x-f*dice(.60,.70),z:q.wall.z+u*q.wall.w};q.mode='go';q.t=4
    }
    if(q.mode==='go'){
      duck(h,dt,false);if(kit.go(b,q.goal,2.7,dt,.12)||q.t<=0){q.mode='hide';q.t=dice(.35,1.2)*pace(s)}return
    }
    if(q.mode==='hide'){
      kit.rest(b,dt);facing(b,s,dt);duck(h,dt,true);if(q.t>0)return;
      const foes=seen(h),open=foes.filter(o=>!(now.down[o]>.5)),list=open.length?open:foes;if(!list.length){q.t=.6;return}
      q.to=list[floor(random()*list.length)];
      // One who is still white gets another moment.
      if(Q.safeUntil(q.to)>Q.now.time+.4||Q.coming(q.to)){q.t=.4;return}
      q.mode='peek';q.p=random()<.45?dice(.35,.95):0;q.t=.4+.55*q.p+dice(0,.25);
      if(walk.antics){walk.antics.show('aim',h,q.to);Q.warn(h,q.to)}
      return
    }
    if(q.mode==='peek'){
      duck(h,dt,false);const o=body(q.to);if(!o||!inside(q.to)){q.mode='hide';q.t=.4;if(a==='aim')walk.antics.quit(h);return}
      kit.rest(b,dt);kit.face(b,o,dt,9);if(q.t>0)return;
      Q.shy(h,q.to,q.p,random()<.40?dice(.5,1.15):.10);q.throws++;q.mode='after';q.t=dice(.35,.7)
    }
    if(q.mode==='after'){duck(h,dt,false);kit.rest(b,dt);if(q.t<=0){q.mode='hide';q.t=dice(.35,1.2)*pace(s)}}
  }

  // ---- Every small step of the round
  function step(dt,push){
    for(const w of now.walls){w.jolt=max(0,w.jolt-dt*3);if(now.phase==='fight')w.k=min(1,w.k+dt*.012)}
    for(const m of now.men){m.age+=dt;m.jolt=max(0,m.jolt-dt*2.4)}
    for(const s of [0,1])now.pile[s]=max(0,now.pile[s]-dt*4);
    if(now.party>0){now.party-=dt;if(now.party<=0){now.party=0;for(const m of now.men)m.full=false;if(now.phase==='fight')apart()}}
    for(const h of r.players()){
      if(!inside(h))continue;const b=body(h);
      if(!mine(h)){duck(h,dt,lowly(h));continue}
      if(way[h]){duck(h,dt,false);arriving(h,dt,h===me()?push:0);continue}
      // White all over, or dancing: one shall see his face.
      if((snow().frozen(h)||acting(h)==='party')&&walk.lens&&b.pace<.3)kit.face(b,walk.lens,dt,8);
      loading(h,dt);
      if(live(h)){
        duck(h,dt,h===me()&&hiding(h)&&!snow().now.aim);
      }else if(now.phase==='fight'&&!(now.party>0))think(h,dt);else{duck(h,dt,false);kit.rest(b,dt)}
      keepIn(h,dt)
    }
    // One word about the walls and the count for whoever has lost some, or has come late.
    if(r.boss()&&time-scoop>3.1&&now.phase==='fight'){
      scoop=time;const w=now.walls.map(w=>round(w.k*9)),s=h=>min(40,now.stats[h].hits)*41+min(40,now.stats[h].got);
      const text=w.join()+heroes.map(s).join();if(text!==worn){worn=text;tell(1,w[0]*100+w[1]*10+w[2],w[3]*100+w[4]*10+w[5],s('girl'),s('dog'),s('cat'),s('red'))}
    }
  }
  function tidy(){
    const q=snow();if(q){q.now.aim=null;q.now.arena=null;for(const b of q.now.balls)b.t=max(b.t,b.end.t)}
    for(const h of heroes){delete brains[h];delete way[h];now.down[h]=0;const b=body(h);if(!b||walk.away(b))continue;
      if(h==='girl')b.crouch=0;else if(h==='dog')b.dip=b.sit=0;else if(!(walk.hunt&&walk.hunt.on)){b.creep=0;b.low=false}b.goal=null;b.way=[]}
    now.phase='';now.party=0
  }

  const round_={
    title:winter?'Снежный бой':'Водяной бой',ticket:'battle',icon:winter?'battle-snow':'battle-water',words:winter?'Прячься за стенку и бросай снежки!':'Прячься за стенку и бросай шарики!',
    phases:[['ready',6.5],['fight',114],['cheer',6.6]],min:2,max:4,bots:true,late:true,pranks:false,
    // Winter the cat comes along when there is still a place for him: with a third one it is more fun.
    call(){if(walk.tom&&!walk.tom.out&&walk.tom.come&&walk.alone&&!walk.away(walk.cat)&&walk.who!=='cat')walk.tom.come()},
    begin(q){r=q;fresh();now.on=true;now.grow=0;now.teams={};worn='';
      const s=snow();if(s){s.release();s.now.arena=arena}
      // Nobody sits on somebody's back in a snowball fight.
      if(walk.tom&&walk.tom.on&&!walk.away(walk.cat))walk.tom.alight();
      if(r.boss()){now.teams=draw(r.order,h=>r.live(h),r.dice(3));share()}else if(r.extra)read();else now.teams=draw(r.order,h=>r.live(h),r.dice(3));
      now.team=team(me())===undefined?-1:team(me())},
    phase(q,name,late){
      now.phase=name;
      if(name==='ready'||late&&name==='fight'){for(const h of r.players())if(inside(h)&&mine(h))gather(h);emit('field',{team:now.team,me:r.in(me()),late})}
      if(name==='fight'){now.grow=1;for(const h of heroes)now.ammo[h]=load;emit('start',{team:now.team,me:r.in(me())})}
      if(name==='cheer'){
        now.cheer=true;const s=snow();if(s){s.now.aim=null;for(const b of s.now.balls)b.t=max(b.t,b.end.t)}
        for(const m of now.men){m.units=units;m.age=0;m.full=true}
        for(const h of heroes)now.down[h]=0;now.party=0;dance();emit('cheer',{x:field.mid,z:-26.6})
      }
    },
    tick(q,dt){if(r&&now.on)step(dt,pushed)},
    join(q,h){even();if(inside(h)&&mine(h))gather(h);placed(h)},
    part(q,h){even();if(h===me()){const s=snow();if(s)s.now.aim=null}const b=body(h);if(b&&mine(h)){now.down[h]=1e-3;duck(h,1,false)}delete way[h];delete brains[h]},
    extra(){read()},
    end(){tidy();r=null},
    label(){
      if(now.team<0)return '';const m=now.men[now.team];
      return now.phase==='ready'?(now.team?'Ты за синих!':'Ты за красных!'):now.phase==='cheer'?'Ура! Танцуем!':(winter?'Снеговик: ':'Подсолнух: ')+(m.full?parts:shown(m))+' из '+parts
    },
    // Everybody has been something: who has hit most, who was hard to hit, who was whitest.
    awards(q){
      const list=q.players(),st=h=>now.stats[h]||{hits:0,got:0,dodged:0},best=(f,left)=>left.slice().sort((a,b)=>f(b)-f(a)||heroes.indexOf(a)-heroes.indexOf(b))[0],left=list.slice(),out=[];
      const give=(h,title,icon,medal)=>{left.splice(left.indexOf(h),1);out.push({hero:h,title,icon,medal})},ace=h=>st(h).hits>=5&&q.live(h)?'battle-ace':undefined;
      if(left.length){const h=best(h=>st(h).hits*10-st(h).got,left);give(h,'Меткий глаз',round_.icon,ace(h))}
      if(left.length){const h=best(h=>st(h).got,left);if(st(h).got>1)give(h,winter?'Главный сугроб':'Главная лужа',winter?'snow':'snow-bomb',ace(h))}
      if(left.length){const h=best(h=>st(h).dodged*3-st(h).got,left);give(h,'Не поймаешь!','snow-dodger',ace(h))}
      for(const h of left.slice())give(h,winter?'Мастер снеговиков':'Главный садовник',round_.icon,ace(h));
      return out
    }
  };
  let pushed=0;

  // ---- The lens stands behind the team and looks over to the other one: up on the stick is always
  // forward. For a snowman that is ready, and at the end, it looks at him.
  const lens={x:0,z:0,yaw:0,far:0,high:0,y:.5,id:'',own:true,free:false};
  // The crown of a tree at the edge of the field hangs just where the lens stands behind the reds: there one saw
  // nothing but leaves. So it steps aside, no further than it has to, and slowly.
  const crowns=trees.filter(t=>t.x>field.x0-6&&t.x<field.x1+6&&t.z>field.z0-4&&t.z<field.z1+4),dodge={a:0,t:0};
  function beside(x,z,yaw,far){
    let best=0,cost=1e9;
    for(let i=0;i<11;i++){
      const o=(i%2?1:-1)*floor((i+1)/2)*.14,sx=-sin(yaw+o),sz=cos(yaw+o);let c=abs(o)+.25*abs(o-dodge.a);
      for(const t of crowns){const k=clamp((t.x-x)*sx+(t.z-z)*sz,far*.45,far+.6),d=hypot(x+sx*k-t.x,z+sz*k-t.z);c+=2.2*max(0,2.15-d)}
      if(c<cost-1e-6){cost=c;best=o}
    }
    const dt=time-dodge.t;dodge.t=time;dodge.a=dt>1||dt<0?best:dodge.a+(best-dodge.a)*(1-Math.exp(-dt*2.2));return yaw+dodge.a
  }
  function view(aspect=1.33){
    if(!r||!now.on||!r.in(me())||now.team<0||!now.phase)return null;
    const b=body(me()),s=now.team,f=now.phase==='cheer'?-1:forward(s),tall=aspect<=1;
    if(now.phase==='cheer'||now.party>.35){
      const m=now.phase==='cheer'?{x:field.mid,z:(spots[0].z+spots[1].z)/2,side:s}:now.men.find(m=>m.full)||now.men[s];
      // Between the two walls in front, where nothing is in the way.
      lens.id='battle-man'+now.phase;lens.x=m.x;lens.z=m.z;lens.yaw=atan2(4*f,-26.45-m.z);lens.far=now.phase==='cheer'?tall?4.95:4.25:tall?3.1:3.6;lens.high=tall?2.2:1.8;lens.y=.78;return lens
    }
    lens.id='battle';lens.yaw=PI-f*PI/2;lens.far=tall?3.7:4.4;lens.high=tall?2.75:2.45;lens.y=.42;
    // A little ahead of him, and never beside the field.
    lens.x=b.x+f*(tall?.9:1.25);lens.z=b.z+((field.z0+field.z1)/2-b.z)*(tall?.10:.22);lens.yaw=beside(lens.x,lens.z,lens.yaw,lens.far*(tall?1.38:1));return lens
  }
  return {now,round:round_,view,
    tick(dt,push){pushed=push||0;time+=dt;now.grow=clamp(now.grow+(now.on&&r?dt/1.6:-dt/1.1),0,1);if(!r&&now.on&&now.grow<=0){now.on=false;now.teams={};now.team=-1}},
    has:b=>{if(!r||!now.on)return false;const h=heroes.find(h=>body(h)===b);return !!h&&inside(h)&&mine(h)&&(!live(h)||!!way[h]||now.phase==='cheer'||acting(h)==='frosty'&&!!snow()&&snow().frozen(h))},
    offers(a){
      if(!r||!inside(me())||now.phase!=='fight'||now.party>0||way[me()])return none;
      const h=me(),Q=snow();if(!now.ammo[h]){
        const p=piles[now.team];return [{id:'battle-load',label:winter?'За снежками!':'За шариками!',icon:winter?'battle-heap':'battle-heap2',at:a,range:9,bias:-40,soon:true,tap(){walk.send({x:p.x+forward(now.team)*.8,z:p.z})}}]
      }
      if(!Q||!Q.now.aim&&!Q.able())return none;
      return [{id:'battle-throw',label:winter?'Бросить!':'Брызнуть!',icon:winter?'snow':'snow-bomb',at:a,range:9,bias:-40,soon:true,tap(){Q.toss()},hold:{down(){Q.grip(true)},up(){Q.grip(false)}}}]
    },
    steady:()=>!!r&&now.on&&!!now.phase&&r.in(me()),loose:()=>!!r&&now.on,still:()=>!!r&&now.on&&r.in(me()),
    lumps(){
      if(!now.on||now.grow<.3)return none;lumps.length=0;
      for(const w of now.walls)for(const k of [-1,0,1])lumps.push({x:w.x,z:w.z+k*(w.w/2-.28),r:.34,h:high});
      for(const m of now.men)lumps.push({x:m.x,z:m.z,r:stand,h:1.4});return lumps
    },
    release(){for(const h of heroes)if(way[h]&&!r)delete way[h]},
    hear(h,op,...v){
      if(op!==1||!r||!now.on||h!==r.host||r.boss()||v.length<6)return;
      const w=[floor(v[0]/100),floor(v[0]/10)%10,v[0]%10,floor(v[1]/100),floor(v[1]/10)%10,v[1]%10];now.walls.forEach((q,i)=>{if(abs(q.k-w[i]/9)>.12)q.k=w[i]/9});
      heroes.forEach((h,i)=>{const n=v[i+2];now.stats[h].hits=max(now.stats[h].hits,floor(n/41));now.stats[h].got=max(now.stats[h].got,n%41)})
    }}
}
const lumps=[];
