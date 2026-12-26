import {clamp,turn} from '../navigation.js';
import {play as film,length,licks,twist,whirl} from './films.js';
import {said} from './films-more.js';
import {steady} from './steady.js';
import {lying} from './films-lili.js';

// What a prank adds to a body, and how a model is laid out with it. First turned to
// where he looks, then tilted: the other way round he would fall over sideways.
export const calm={y:0,f:0,side:0,pitch:0,roll:0,yaw:0,swat:0,dip:0,shake:0,sit:0,cheer:0,wave:0,crouch:0,pet:0,throw:0,size:1,high:1,low:false,on:false,wet:0,white:0,
  dx:0,dz:0,pace:0,spray:0,snow:0,dizzy:0,kiss:0,carry:0,man:0,fount:0,touch:[]};
export function lay(root,x,y,z,heading,o,size=1){
  root.position.set(x+o.dx+Math.sin(heading)*o.f+Math.cos(heading)*o.side,y+o.y,z+o.dz+Math.cos(heading)*o.f-Math.sin(heading)*o.side);
  root.rotation.set(o.pitch,heading+o.yaw,o.roll,'YXZ');root.scale.set(size*o.size,size*o.size*o.high,size*o.size)
}
// What a face and a body can act, see `fun` in lili.js, winter.js and walker.js. All zeros: as ever.
export const plain={k:0,hx:0,hy:0,hz:0,neck:0,mouth:0,shut:0,wide:0,puff:0,squash:0,tongue:0,lap:0,aim:0,ax:0,ay:0,az:0,
  sit:0,rear:0,hands:0,hh:0,hd:0,hw:0,bow:0,back:0,kick:0,paw:0,px:0,py:0,pz:0,lefty:0,twist:0,wag:0,droop:0,arch:0,held:0,cling:0,rub:0,
  kneel:0,lean:0,turnaway:0,right:0,rx:0,ry:0,rz:0,left:0,lx:0,ly:0,lz:0,flat:0,hug:0,over:0,gx:0,gy:0,gz:0,cuddle:0,shield:0,wipe:0,brush:0,laugh:0,offer:0,seat:0,low:0,skid:0,cheek:0,fist:0,wind:0,splat:0,
  // For games with things: a saddle, a rung, a bar, a harness. Ready-made sets are in poses.js.
  hip:0,hipy:0,hipz:0,bend:0,feet:0,ux:0,uy:0,uz:0,vx:0,vy:0,vz:0,toe:0,dangle:0,grip:0,hike:0,groom:0,groomSide:0,groomAt:0,pull:0,yawn:0,whee:0,lash:0};
// Whoever else wants to act with this body has a layer below the prank: a quiet pose of the walk
// lies in `body.quiet` (some of these numbers, see mime() in walk.js), the film of a game over it
// in `body.fun`. How a cat carries himself on his way lies in `body.gait`, below both. Where two meet the one melts into the other, nobody jerks from pose to pose.
const asked=new Map(),limb={ax:'aim',ay:'aim',az:'aim',px:'paw',py:'paw',pz:'paw',rx:'right',ry:'right',rz:'right',lx:'left',ly:'left',lz:'left',hh:'hands',hd:'hands',hw:'hands',lefty:'paw',gx:'hug',gy:'hug',gz:'hug',
  hipy:'hip',hipz:'hip',ux:'feet',uy:'feet',uz:'feet',vx:'feet',vy:'feet',vz:'feet',toe:'feet',groomSide:'groom',groomAt:'groom'};
const on=f=>f&&f.k>0?f:null;
function melt(own,film,f){
  const w=film.k*film.k*(3-2*film.k),v=(1-w)*own.k;
  for(const n in plain){
    const by=limb[n];
    // Where a hand goes: from place to place, but not from a place that nobody has asked for.
    // Either of the two may name only what it needs.
    const a=own[n]||0,b=film[n]||0;
    f[n]=by?own[by]>0&&film[by]>0?a*(1-w)+b*w:film[by]>0?b:a:a*v+b*film.k*w
  }
  f.k=1;return f
}
export function funOf(o,a){
  const film=on(o.fun),game=a?on(a.fun):null,quiet=a?on(a.quiet)||on(a.gait):null;
  if(!game&&!quiet)return film||undefined;
  let f=asked.get(a);if(!f)asked.set(a,f=[{},{}]);
  const own=game&&quiet?melt(quiet,game,f[0]):Object.assign(f[0],plain,quiet||game);
  return film?melt(own,film,f[1]):own
}
export const acted=(pose,fun)=>{pose.fun=fun;return pose};
const lifted={};
export function swipe(p,o){
  if(!o.swat&&!o.sit)return p;
  Object.assign(lifted,p);lifted.swat=Math.max(p.swat||0,o.swat);lifted.crouch=Math.max(p.crouch||0,o.sit);return lifted
}

// Pranks with each other: one round button near a friend, one tap, and every screen
// shows it. Whoever does it decides and tells the others a few numbers; each screen
// then plays the same little film over the bodies. Nobody asks, nobody waits, nobody
// loses. The yard and the flat share this file: `w` is the place it plays in,
// {me,body,here,live,mine,busy,run,tell,emit,winter,open}, see walk.js and home-antics.js.
const {PI,sin,cos,abs,min,max,hypot,atan2}=Math;
const heroes=['girl','dog','cat','red'];
// Numbers go over the network: new ones to the end.
export const kinds=['','sniff','five','clap','lick','tail','shake','boo','hug','belly','heap','ball','splat','bow','brr','rub','carry','drench','paw','treat','roll','beg','peek','spin','dig','snug','give','pour','drink','pat','cover','tumble','dare','kneel','sign','yikes','puzzled','aim','nyah','frosty','haha','scoop','party'];
const icons={ball:'snow',duel:'snow',clap:'five'};
const names={sniff:'Понюхаться',five:'Дай пять!',clap:'Хлоп!',lick:'Лизнуть',tail:'За хвост!',shake:'Отряхнуться',boo:'Бу!',hug:'Обнять',belly:'Почесать пузо',heap:'Обнимашки!',ball:'Бросить',bow:'Бантик',rub:'Потереться',carry:'На ручки!',duel:'Снежки!'};
export const near=1.55,far=8.5;
const wetFor=10,whiteFor=7,kissFor=9,bowFor=80;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z),none=[];
const cat=h=>h==='cat'||h==='red';
// Who can do what with whom. «Бу!» needs a back, the bow a second player.
const menu=(me,to)=>me==='girl'?(to==='dog'?['hug','belly','five','boo','bow']:['carry','belly','five','boo','bow']):
  me==='dog'?(to==='girl'?['lick','five','sniff','shake','boo','bow']:['lick','sniff','shake','five','boo','bow']):
  to==='dog'?['rub','tail','lick','sniff','five','boo','bow']:to==='girl'?['rub','carry','lick','five','sniff','boo','bow']:['rub','lick','sniff','five','boo','bow'];
// Pranks nose to nose. If one of the two goes away, they are over.
const close=['sniff','clap','lick','tail','hug','belly','rub','carry','paw','treat','spin','snug','beg','give','pat','tumble','kneel'];
// Alone on the ground: whoever walks on gets up.
const solo=['roll','drink','dare','sign'];
// A snowball is no film: how it flies and whom it hits is in play/snow.js. Here are the button and the films.
const thrown=['ball','aim','nyah','splat','frosty','haha','scoop','party'],wild={ball:'splash',duel:'splash'},named={duel:'Обрызгать!'};
// After so many seconds of a film one may do something else.
const light={five:0,brr:0,drench:1.6,nyah:.3,haha:.5,splat:1.2,ball:.5};

export function makeAntics(w){
  // A test has dice of its own, so that every run of it is the same.
  const chance=w.random||Math.random;
  const acts={},wet={},white={},kissed={},looks={},turning={};
  let bow=null,last='',pal='',pause=0,time=0,raised=null,booed=-99,hugged=-99,films=0,back=null;
  for(const h of heroes)looks[h]={fun:{},touch:[0,1].map(()=>({by:'',k:0,to:'',at:'',n:-1,dy:0,dz:0}))};
  const other=h=>heroes.indexOf(h);
  const free=h=>!acts[h]||acts[h].t>=(light[acts[h].kind]===undefined?99:light[acts[h].kind]);
  // Behind his back: he looks the other way.
  const behind=(a,b)=>abs(turn(b.heading,atan2(a.x-b.x,a.z-b.z)))>(showing==='boo'?1.2:1.75);
  let showing='';

  // ---- The little films. Every screen starts the same one.
  function act(h,kind,role,to,x){
    // In a film of his own with a neighbour, see cat-friends.js: nobody tears him out of it.
    const b=w.body(h);
    if(h===w.me()&&kind!=='bow'&&b&&b.fun)return;
    acts[h]={kind,role,to,x,t:0,cue:0,id:++films}
  }
  function start(kind,from,to,x=0){
    const a=w.body(from),b=to?w.body(to):null;
    if(!a)return;
    if(kind==='bow'){
      const was=bow;
      bow=to?{h:to,from,at:time,since:was?was.since:time}:null;
      if(to&&b){if(free(to))act(to,'bow','b',from,x);show('bow',b,{h:to,first:!was})}else w.emit('antic-bow',{h:''});
      return
    }
    if(kind==='five'){raised={h:from,to,at:time}}
    if(kind==='clap')raised=null;
    // They belong to him alone. Who throws has already said so to the others, see play/snow.js.
    if(thrown.indexOf(kind)>=0){act(from,kind,'a',to,x);w.emit('antic',{kind,h:from,to,x:a.x,y:a.y,z:a.z});return}
    if(kind==='heap'){
      // Everybody runs up to the middle and looks at the others.
      const all=row(heroes.filter(h=>(x>>other(h))&1&&w.body(h)),from);
      for(const h of heroes)if((x>>other(h))&1){act(h,kind,'h',from,x);if(acts[h])acts[h].row=all;turning[h]={to:h===from?to:from,t:3.4}}
      const q=w.body(w.me()),d=gap(a,q);
      if((x>>other(w.me()))&1&&d>.95&&w.come)w.come({x:a.x+(q.x-a.x)/d*.8,z:a.z+(q.z-a.z)/d*.8});
      w.emit('antic',{kind,h:from,to,x:a.x,y:a.y,z:a.z});return
    }
    act(from,kind,'a',to,x);
    // A shower hits everybody near: the numbers of the wet ones are the bits of x.
    if(b&&kind!=='shake'){act(to,kind,'b',from,x);turning[to]={to:from,t:kind==='tail'?0:.7}}
    w.emit('antic',{kind,h:from,to,x:a.x,y:a.y,z:a.z})
  }
  // Who sits where in the big hug: the girl in the middle, Lili and a cat at her sides, another one
  // before them, all turned to the lens of this very screen. Whoever has begun it stays where he is.
  const places={dog:[.46,.02],cat:[.34,.10],front:[.17,.46]};
  function row(names,from){
    const v=w.eye&&w.eye()||{x:0,z:1},l=hypot(v.x,v.z)||1,q={from,vx:v.x/l,vz:v.z/l,mid:names.indexOf('girl')>=0?'girl':names.indexOf('dog')>=0?'dog':from,at:{},x:0,z:0,right:'',left:''};
    const m=w.body(q.mid),off=h=>{const b=w.body(h);return (b.x-m.x)*q.vz-(b.z-m.z)*q.vx};
    let side=0;q.at[q.mid]=[0,0,0];
    for(const h of names.filter(h=>h!==q.mid).sort((a,b)=>(a==='dog'?-1:0)-(b==='dog'?-1:0))){
      const [u,f]=places[h==='dog'?'dog':'cat'];
      if(!side){side=off(h)<0?-1:1;q.at[h]=[u*side,f,side]}
      else if(!q.at.second){q.at.second=true;q.at[h]=[-u*side,f,-side]}
      else q.at[h]=[places.front[0]*side,places.front[1],0];
      const n=q.at[h][2];if(n>0)q.left=h;else if(n<0)q.right=h
    }
    return q
  }
  // His place on the ground now. The row goes on facing the lens while that settles.
  function seated(h,e){
    const q=e.row,mine=q.at[h],o=q.at[q.from]||[0,0],b=acts[q.from]&&acts[q.from].row===q&&w.body(q.from);if(!mine)return;
    if(e.t<1&&w.eye){const v=w.eye(),l=v&&hypot(v.x,v.z);if(l>.1){q.vx+=(v.x/l-q.vx)*.12;q.vz+=(v.z/l-q.vz)*.12;const k=hypot(q.vx,q.vz)||1;q.vx/=k;q.vz/=k}}
    if(b){q.x=b.x-q.vz*o[0]-q.vx*o[1];q.z=b.z+q.vx*o[0]-q.vz*o[1]}
    e.spot={x:q.x+q.vz*mine[0]+q.vx*mine[1],z:q.z-q.vx*mine[0]+q.vz*mine[1],h:atan2(q.vx,q.vz)};e.n=mine[2];
    e.right=q.right&&acts[q.right]&&acts[q.right].row===q&&!acts[q.right].gone?q.right:'';e.left=q.left&&acts[q.left]&&acts[q.left].row===q&&!acts[q.left].gone?q.left:''
  }
  // What happens in the middle of a film: a sound, a burst, a tuft.
  function cue(h,e,n,at,work){if(e.cue<=n&&e.t>=at){e.cue=n+1;work(w.body(h))}}
  const tall=b=>b===w.body('girl')?1.25:b===w.body('dog')?.62:.42;
  const show=(name,b,more)=>w.emit('antic-'+name,Object.assign({h:heroes.filter(h=>w.body(h)===b)[0],x:b.x,y:b.y+tall(b),z:b.z},more));
  function cues(h,e){
    const {kind,role,to,x}=e,a=role==='a',he=to?w.body(to):null;
    // Between the two, where they touch.
    const between=(b,y)=>{const q=he||b;return {x:(b.x+q.x)/2,y,z:(b.z+q.z)/2}};
    if(kind==='sniff'&&a){
      const nose=b=>show('sniffs',b,{x:b.x+sin(b.heading)*.42,z:b.z+cos(b.heading)*.42});
      cue(h,e,0,.2,nose);cue(h,e,1,.85,nose);
      if(h==='girl'||to==='girl')cue(h,e,2,1.8,b=>show('smack',b,{of:h,on:to}));else cue(h,e,2,1.8,nose);
      cue(h,e,3,2.55,b=>show(x&1?'sneeze':'love',x&1?b:he||b))
    }else if(kind==='clap'&&a){
      cue(h,e,0,.3,b=>show('clap',b,between(b,b.y+(h==='girl'||to==='girl'?.6:h==='dog'||to==='dog'?.5:.38))));cue(h,e,1,.68,b=>show('clap',b,between(b,b.y+.3)));cue(h,e,2,1.05,b=>show('giggle',b))
    }else if(kind==='lick'){
      const list=licks(a?h:to,a?to:h),last=list[list.length-1],end=last[0]+last[1];
      if(a){for(let i=0;i<list.length;i++)cue(h,e,i,list[i][0]+.05,b=>show('lick',b,{of:h,on:to,n:i,big:h==='dog'}));cue(h,e,list.length,end+.3,b=>show('love',b))}
      else{
        cue(h,e,0,list[0][0]+list[0][1]*.7,()=>{if(h==='girl')kissed[h]={t:kissFor}});
        cue(h,e,1,h==='girl'?1.1:end-.2,b=>{if(h==='girl')show('giggle',b);else if(h!=='dog'){wet[h]=wetFor;show('tuft',b)}});
        cue(h,e,2,end+.3,b=>show(h==='girl'?'giggle':h==='dog'?'love':'huff',b))
      }
    }else if(kind==='tail'){
      if(!a){cue(h,e,0,whirl[0]-.1,b=>show('whirl',b));cue(h,e,1,whirl[1],b=>show('dizzy',b))}else cue(h,e,0,whirl[1]+.3,b=>show('oof',b))
    }else if(kind==='shake'&&a){
      cue(h,e,0,twist[0]+.18,b=>show('shower',b));
      cue(h,e,1,twist[0]+.38,b=>{for(const q of heroes)if((x>>other(q))&1&&w.body(q)){act(q,'drench','b',h,heroes.indexOf(q));white[q]=0;show('glass',w.body(q),{from:{x:b.x,z:b.z}})}});
      cue(h,e,2,twist[0]+.85,()=>{for(const q of heroes)if((x>>other(q))&1&&w.body(q)){white[q]=whiteFor;show('patter',w.body(q))}});
      cue(h,e,3,twist[1]+.2,b=>show('proud',b))
    }else if(kind==='drench')cue(h,e,0,1.65,b=>show(h==='girl'?'giggle':'huff',b));
    else if(kind==='boo'){if(!a){cue(h,e,0,.12,b=>show('fright',b));cue(h,e,1,.72,b=>show('oof',b));cue(h,e,2,1.25,b=>show('giggle',b))}}
    else if(kind==='hug'){if(!a){cue(h,e,0,.7,b=>show('love',b));cue(h,e,1,1.9,b=>show('love',b))}else cue(h,e,0,.9,b=>show('purr',b,{of:to}))}
    else if(kind==='carry'){if(h==='girl'){cue(h,e,0,.8,b=>show('up',b));cue(h,e,1,1.5,b=>show('purr',b,{of:to}));cue(h,e,2,2.2,b=>show('love',b));cue(h,e,3,4.35,b=>show('oof',b))}}
    else if(kind==='belly'){if(!a){for(let i=0;i<4;i++)cue(h,e,i,.95+.68*i,b=>show(i&1?'love':'kick',b));cue(h,e,4,3.7,b=>show('giggle',b))}else cue(h,e,0,1.2,b=>show('giggle',b))}
    else if(kind==='rub'){if(a){cue(h,e,0,.7,b=>show('purr',b,{of:h}));cue(h,e,1,1.5,b=>show('love',b));cue(h,e,2,2.5,b=>show('rub',b))}}
    else if(kind==='heap'){if(h===to){cue(h,e,0,.7,b=>show('love',b));cue(h,e,1,1.7,b=>show('photo',b));cue(h,e,2,2.4,b=>show('love',b))}cue(h,e,h===to?3:0,.6+.13*other(h),b=>show('giggle',b))}
    else if(kind==='splat')cue(h,e,0,0,b=>{white[h]=whiteFor;show('splat',b);show('glass',b,{from:he?{x:he.x,z:he.z}:null})});
    else if(said[kind])said[kind]({a,h,to,x,at:(n,t,name,more)=>cue(h,e,n,t,b=>{if(name==='kissed')kissed[h]={t:kissFor};else if(name==='white')white[h]=whiteFor;else show(name,b,more)})})
  }
  // The pose on top of what the body does anyway. y, f in metres, angles in radians.
  function look(h){
    const o=looks[h],e=acts[h];
    const f=o.fun;
    for(const k in calm)if(k!=='touch')o[k]=calm[k];
    for(const k in plain)f[k]=0;
    for(const q of o.touch)q.k=0;
    o.on=!!e;
    o.wet=wet[h]?min(1,wet[h]/1.2)*min(1,(wetFor-wet[h])*5+.05):0;o.white=white[h]?min(1,white[h]/1.6):0;
    const q=kissed[h];if(q)o.kiss=min(1,q.t/1.4);
    // The lens settles in the first moment. From then on he keeps to that side.
    if(e&&e.t<.25&&w.eye&&w.body(h)){const v=w.eye(),b=w.body(h),k=b.heading;if(v)e.eye=v.x*cos(k)-v.z*sin(k)>0?1:-1}
    if(e&&e.row&&w.body(h))seated(h,e);
    if(e&&w.body(h))film(h,e,o,f,w.body(h),e.to?w.body(e.to):null);
    // A thing on the way out leaves its place softly, whatever the film was about.
    if(e&&e.gone){const k=max(0,1-e.gone/.22);f.k*=k;o.dx*=k;o.dz*=k;o.carry*=k;o.spray*=k;o.y*=k;o.roll*=k;o.pitch*=k;o.yaw*=k}
    return o
  }

  // Whom the lens should show next to me: only what happens nose to nose.
  const seen={x:0,z:0,id:0,far:1.6,eye:.5},closeUp=close.concat('heap','shake','drench','boo');
  // How far away the lens stands for it, and how high it looks: into their faces.
  const lens={tumble:[1.85,.44],kneel:[1.9,.6],beg:[1.95,.6],give:[2.15,.6],pat:[1.9,.56],paw:[1.95,.54],spin:[2.3,.6],snug:[2.3,.46,.14],tail:[2.6,.34],heap:[2.35,.5],shake:[2.05,.5],drench:[2.05,.5],boo:[2.1,.52],carry:[2.15,.86]};
  // Here the girl stays on her feet: at home the lens has to take all of her, see home-lens.js.
  const upright=['carry','boo','rub','shake','drench','lick'];
  function view(){
    const me=w.me(),e=acts[me],to=e&&(e.to===me?heroes.filter(h=>h!==me&&acts[h]&&acts[h].kind==='heap')[0]:e.to),b=to&&closeUp.indexOf(e.kind)>=0&&w.body(to);
    if(!b||e.t>length[e.kind]-.15)return null;
    seen.x=b.x;seen.z=b.z;seen.id=e.id;if(e.kind==='tumble')lying(seen,w.body(me),w.body('girl'),e.t);
    // The row in the middle of the picture. In the first moment the lens asks from which side it
    // may look at two: from where it hangs already.
    if(e.row){const q=e.row,b=w.body(me);if(e.t<.12){seen.x=b.x+q.vz;seen.z=b.z-q.vx}else{seen.x=2*(q.x+q.vx*.1)-b.x;seen.z=2*(q.z+q.vz*.1)-b.z}}
    const g=me==='girl'||e.to==='girl',q=lens[e.kind];seen.tall=(me==='girl'||to==='girl')&&upright.indexOf(e.kind)>=0?1:0;
    seen.far=q?q[0]:g?1.72:1.5;seen.eye=q?q[1]-(g||e.kind==='carry'?0:.14):g?.56:.36;
    // One sits on the other: the middle of the picture is so far from the girl.
    // For the lick the film draws Lili up to her, while her body stays where it was.
    const off=q?q[2]:e.kind==='lick'?.5:0;if(off&&g){const a=w.body('girl'),o=me==='girl'?b:w.body(me),m=w.body(me),d=gap(a,o)||1;seen.x=2*(a.x+(o.x-a.x)/d*off)-m.x;seen.z=2*(a.z+(o.z-a.z)/d*off)-m.z}
    return seen
  }

  // ---- What I can do now
  // Not through a roof: one of the two may sit up there, see games.js.
  const level=h=>{const a=w.body(h),b=w.body(w.me());return !!a&&!!b&&abs((a.y||0)-(b.y||0))<.6};
  const present=()=>w.here().filter(h=>h!==w.me()&&level(h));
  function friend(){
    const me=w.body(w.me());let best='',score=Infinity;
    for(const h of present()){
      const d=gap(me,w.body(h))-(h===pal?.35:0)-(w.live(h)?.15:0);
      if(d<score){score=d;best=h}
    }
    return {h:best,d:best?gap(me,w.body(best)):Infinity}
  }
  // All players of the place are together, and at least three heroes.
  function group(){
    const me=w.body(w.me()),all=w.here(),close=all.filter(h=>gap(me,w.body(h))<2.3);
    return close.length>2&&all.every(h=>!w.live(h)||close.indexOf(h)>=0)?close:null
  }
  function offer(){
    const me=w.me(),a=w.body(me);
    if(!a||w.busy()||a.air||pause>0||!free(me))return null;
    const {h,d}=friend();
    if(!h)return null;
    const make=(id,to=h)=>({id,to,label:!w.winter&&named[id]||names[id],icon:!w.winter&&wild[id]||icons[id]||id});
    // Somebody holds out his paw to me: that comes first.
    if(raised&&raised.to===me&&time-raised.at<length.five&&w.here().indexOf(raised.h)>=0&&gap(a,w.body(raised.h))<2.4)return Object.assign(make('clap',raised.h),{now:true});
    if(d>near+(pal===h?.4:0)){
      pal='';
      // The finger may stay on this one: see grab().
      const to=w.throws&&d<=far?w.target():'';
      return to?Object.assign(make('ball',to),{hold:true}):null
    }
    pal=h;
    if(!free(h))return null;
    const b=w.body(h),all=menu(me,h).concat(w.throws&&w.duel(h,true)?['duel']:[]),list=all.filter(id=>id==='boo'?!(w.sly&&small(me)&&h==='dog')&&behind(a,b)&&a.pace<2:id==='bow'?!bow&&w.live(h):id==='belly'?b.pace<.3&&!(h==='dog'&&w.laden&&w.laden()):id==='tail'?!w.open||w.open(b,.95):true);
    // The two that need the right moment come first, but not all the time.
    if(list.indexOf('boo')>=0&&time-booed>7)return make('boo');
    if(time-hugged>30&&group())return make('heap');
    // The next one after the last: a tap never shows the same prank twice.
    for(let i=1;i<=all.length;i++){const id=all[(all.indexOf(last)+i)%all.length];if(list.indexOf(id)>=0&&id!=='boo')return make(id)}
    return null
  }
  // A free friend does not only put up with it: now and then he pays it back.
  function answer(kind,from,to){
    if(from!==w.me()||!to||w.live(to)||!w.mine(to)||['bow','heap','five','clap','brr'].indexOf(kind)>=0||chance()>.45)return;
    const list=(to==='girl'?['carry','hug']:to==='dog'?['lick','lick','sniff']:['rub','lick']).filter(id=>menu(to,from).indexOf(id)>=0&&id!==kind);
    if(list.length)back={kind:list[Math.floor(chance()*list.length)],from:to,to:from,at:time+length[kind]+.35}
  }
  const send=(kind,from,to,x=0)=>{start(kind,from,to,x);answer(kind,from,to);w.tell(kinds.indexOf(kind),other(from),to?other(to):9,x)};
  // What the pink button shows, and a finger on it: see steady.js.
  const lit=steady(()=>time,{ripe:()=>w.body(w.me()).pace>.3?0:2.4});
  // Once it says «Бу!» it says so until he has really turned round.
  let grasp=null;
  // A game that has my hero may have a use for the pink button as well: `pink()` in games.js.
  const lent=()=>w.pink?w.pink():null;
  const button=()=>{const q=lent();if(q){grasp=null;return q}if(grasp&&w.aiming&&w.aiming())return grasp;grasp=null;const o=lit.show(offer(),w.me()+(w.busy()?'!':'')+(free(w.me())?'':'.'));showing=o?o.id:'';return o};
  function use(){lit.free();return begin(offer())}
  const press=()=>{const q=lent();if(q)return !!q.tap();const o=lit.press(offer());return begin(o&&(w.busy()||!free(w.me())||w.here().indexOf(o.to)<0||o.id!=='ball'&&!free(o.to))?null:o)};
  // The finger stays on the snowball: the longer, the faster it flies. True: it was such a button.
  function grab(on){
    if(!on)return grasp&&w.grip?w.grip(false):false;
    if(grasp&&w.aiming())return true;
    const o=button();if(!o||!o.hold||!w.grip(true,o.to))return false;grasp=o;return true
  }
  function begin(o){
    if(!o)return false;
    const me=w.me(),{id,to}=o;
    if(id==='ball')return w.toss(to);
    if(id==='duel'){last=id;pause=.35;return w.duel(to)}
    // An answer comes at once, the paw is already in the air.
    if(id==='clap'){last='five';pause=.35;send('clap',me,to);turning[me]={to,t:.5};return true}
    if(id==='boo')booed=time;else if(id==='heap')hugged=time;else last=id;
    pause=.35;
    const x=id==='sniff'?+(chance()<.4):id==='lick'||id==='rub'?+(chance()<.5):id==='shake'?w.here().reduce((n,h)=>n+(h!==me&&gap(w.body(h),w.body(me))<2.3?1<<other(h):0),0):
      id==='heap'?(group()||[me,to]).reduce((n,h)=>n+(1<<other(h)),0):0;
    // Up to him first, nose to nose, then the film. For the paw and the fright he may stay where he is.
    return w.run({to,body:w.body(to),reach:id==='boo'||id==='five'?1.05:id==='heap'?.9:id==='tail'?.74:id==='shake'?1.1:.66,rear:id==='tail',time:length[id]*(id==='five'?.2:.9),
      go(){if(w.here().indexOf(to)<0||!free(to))return false;send(id,me,to,x)}})
  }

  // ---- Every frame
  function tick(dt){
    time+=dt;pause=max(0,pause-dt);
    for(const h of heroes){
      if(wet[h])wet[h]=max(0,wet[h]-dt);if(white[h])white[h]=max(0,white[h]-dt);if(kissed[h]&&(kissed[h].t-=dt)<=0)kissed[h]=null;
      const e=acts[h];
      if(e){
        e.t+=dt;if(w.body(h)&&!e.gone)cues(h,e);
        const he=e.to&&w.body(e.to);
        // The friend has gone, or he is carried off by something else: let go of him.
        if(close.indexOf(e.kind)>=0&&e.to&&!e.gone&&(!he||gap(he,w.body(h))>1.75||!w.there(h)||!w.there(e.to)||!acts[e.to]||acts[e.to].kind!==e.kind||acts[e.to].to!==h||
          e.kind==='belly'&&(h==='dog'||e.to==='dog')&&w.laden&&w.laden()))e.gone=1e-3;
        // Out of the big hug he runs on his own feet: turned away from the middle or a good way off he
        // is out of it, the others stay. They run up to it at first: that is no running away. When
        // the one in the middle goes, it is over for all.
        if(e.kind==='heap'&&!e.gone){
          const a=w.body(h),mid=e.to===h,q=acts[e.to];
          // Pushing on and on, with somebody or something in his way: he wants out as well.
          e.runs=a&&a.pace>.9?(e.runs||0)+dt:0;
          if(!a||mid?a&&e.t>.3&&a.pace>.9:!he||!q||q.kind!=='heap'||q.gone||e.t>.3&&a.pace>.9&&cos(turn(a.heading,atan2(he.x-a.x,he.z-a.z)))<.25||e.runs>1.1||e.t>1.6&&gap(he,a)>2.4)e.gone=1e-3
        }
        if(e.gone&&(e.gone+=dt)>.22)e.t=99;
        // Whoever walks away takes his paw down.
        if(acts[h]===e&&e.kind==='five'&&e.role==='a'&&e.t>1&&w.body(h).pace>.7){acts[h]=null;if(raised&&raised.h===h)raised=null}
        // Nor does anybody run about on his back or in her arms: he gets up at once.
        if(acts[h]===e&&(close.indexOf(e.kind)>=0||solo.indexOf(e.kind)>=0)&&!e.gone&&e.t>.3&&(w.body(h).pace>.9||w.body(h).air)){e.gone=1e-3;if(acts[e.to]&&acts[e.to].kind===e.kind)acts[e.to].gone=acts[e.to].gone||1e-3}
        if(acts[h]===e&&e.t>=length[e.kind])acts[h]=null
      }
      const q=turning[h];
      if(q){
        const a=w.body(h),b=w.body(q.to);q.t-=dt;
        // He looks round at his friend, unless he is on his way somewhere.
        if(a&&b&&w.mine(h)&&a.pace<.25&&!a.air&&acts[h]&&!(acts[h].kind==='boo'&&acts[h].t<.7))a.heading+=turn(a.heading,atan2(b.x-a.x,b.z-a.z))*(1-Math.exp(-dt*9));
        if(q.t<=0)turning[h]=null
      }
    }
    // A free hero answers by himself, his owner lifts the paw for him.
    if(raised&&time-raised.at>.55&&!w.live(raised.to)&&w.mine(raised.to)&&acts[raised.h]&&gap(w.body(raised.h),w.body(raised.to))<2.4)send('clap',raised.to,raised.h);
    if(raised&&time-raised.at>length.five)raised=null;
    if(back&&time>back.at){
      const q=back,a=w.body(q.from),b=w.body(q.to);back=null;
      if(a&&b&&w.mine(q.from)&&!w.live(q.from)&&w.here().indexOf(q.from)>=0&&gap(a,b)<1.35&&free(q.from)&&free(q.to)&&b.pace<.3&&!w.busy())send(q.kind,q.from,q.to,+(chance()<.5))
    }
    // Its wearer has gone, or a message was lost: every screen takes it off by itself.
    if(bow&&(!w.live(bow.h)||time-bow.since>bowFor+4)){bow=null;w.emit('antic-bow',{h:''})}
    if(bow){
      const a=w.body(bow.h);
      // The one who wears it gives it away by touch. After a while it flies off.
      if(a&&w.mine(bow.h)){
        if(time-bow.since>bowFor)send('bow',bow.h,'');
        else if(time-bow.at>1.7&&w.live(bow.h)&&free(bow.h))for(const h of w.here())if(h!==bow.h&&w.live(h)&&free(h)&&!(h===bow.from&&time-bow.at<3.2)&&gap(a,w.body(h))<.66){send('bow',bow.h,h);break}
      }
    }
  }
  // A friend whom nobody plays stays for the joke, or the tongue would lick the air.
  const kept=b=>heroes.some(h=>h!==w.me()&&acts[h]&&!acts[h].gone&&acts[h].kind!=='five'&&thrown.indexOf(acts[h].kind)<0&&w.body(h)===b);
  // The middle of a film that runs near b and is not his own: he keeps off that stage.
  const boards={x:0,z:0,axis:0};
  function stage(b){
    for(const h of heroes){
      const e=acts[h],a=e&&w.body(h),q=e&&e.to&&w.body(e.to);
      if(!a||!q||a===b||q===b||e.gone||close.indexOf(e.kind)<0||gap(a,b)>3.2)continue;
      boards.x=(a.x+q.x)/2;boards.z=(a.z+q.z)/2;boards.axis=atan2(q.x-a.x,q.z-a.z);return boards
    }
    return null
  }
  function release(){pal='';pause=max(pause,.2)}
  function reset(){for(const h of heroes)acts[h]=wet[h]=white[h]=kissed[h]=turning[h]=null;bow=raised=back=null;last=pal=''}
  // From another player, see signs in crew.js.
  // Two friends pressed at the same moment: on all screens the same one of the two counts.
  function hear(n,from,to,x=0){
    const kind=kinds[n],one=['clap','brr','bow'].concat(thrown);
    if(!kind||!heroes[from])return;
    const e=acts[heroes[to]];
    if(e&&e.t<.6&&to<from&&one.indexOf(kind)<0&&one.indexOf(e.kind)<0&&(e.role==='a'&&e.to===heroes[from]||e.kind==='heap'&&e.to===heroes[to]))return;
    start(kind,heroes[from],heroes[to]||'',x)
  }
  // A scene was broken off: its film ends softly.
  const quit=h=>{const e=acts[h];if(e&&!e.gone)e.gone=1e-3};
  // A game of the yard starts a film by itself, see games.js. Nobody pays that back.
  const act2=(kind,from,to,x)=>{if(kinds.indexOf(kind)>0&&w.there(from)&&(!to||w.there(to))&&free(from)&&(!to||free(to))){start(kind,from,to,x);w.tell(kinds.indexOf(kind),other(from),to?other(to):9,x);return true}return false};
  // On this screen only, `t` seconds after its beginning: the others have heard of it another way.
  function showing2(kind,from,to='',x=0,t=0){start(kind,from,to,x);if(t&&acts[from]&&acts[from].kind===kind)acts[from].t=t}
  return {offer,use,button,press,grab,film:act2,show:showing2,quit,tick,look,view,hear,kept,stage,release,reset,balls:()=>w.balls?w.balls():none,free,age:h=>acts[h]?acts[h].t:0,bow:()=>bow?bow.h:'',acting:h=>acts[h]?acts[h].kind:'',waiting:()=>!!raised&&raised.to===w.me()}
}

// What one hears and sees of it, the same out in the yard and at home. `play(name,at,gain)`
// is a sound at a place, `burst` the stickers of antic-props.js, `spot(hero,part)` a place
// on his model, `glass` the drops on the screen of whoever was hit.
const voice=h=>({voice:Math.max(0,heroes.indexOf(h))}),small=h=>h==='cat'||h==='red';
export const anticShow=({play,burst,hearts,flash,mine,winter,spot=()=>null,glass=()=>{},own=()=>''})=>(name,d)=>{
  const {x,y,z}=d,at=(h,part)=>spot(h,part)||d;
  switch(name){
    case 'antic':
      if(d.kind==='ball')play('whoosh',d);
      else if(thrown.indexOf(d.kind)>=0);
      else if(d.kind==='tail')play('boing',d,.5);
      else if(d.kind==='carry')play('rub',d,.7);
      else if(d.kind==='boo')play(d.h==='girl'?'giggle':'boing',d,.7,voice(d.h));
      break;
    case 'antic-sniffs':play('snuffle',d);break;
    case 'antic-sneeze':play('sneeze',d);burst('drops',x,y,z,.5);break;
    case 'antic-love':hearts(x,y+.15,z);break;
    // Any sound of the kitchen, for the films in films-more.js.
    case 'antic-play':play(d.sound,d,d.gain||1);if(d.burst){const q=d.part?at(d.h,d.part):d;burst(d.burst,q.x,q.y,q.z,.7)}break;
    case 'antic-giggle':play('giggle',d,1,voice(d.h));break;
    case 'antic-huff':play(small(d.h)?'gasp':'fluff',d,.5);break;
    case 'antic-purr':if(small(d.of))play('purr',d,.8);break;
    case 'antic-clap':play('clap',d);burst('stars',x,y,z,.7);break;
    case 'antic-smack':{const q=at(d.of,'nose');play('smooch',d,.8);burst('smack',q.x,q.y,q.z);break}
    case 'antic-lick':{
      const q=at(d.of,'tongue');play(d.big?'slurp':'lap',d,1,{voice:1,n:d.n});burst('slobber',q.x,q.y,q.z,d.big?1:.45);break}
    case 'antic-tuft':play('boing',d,.55);break;
    case 'antic-whirl':play('whirl',d);break;
    case 'antic-dizzy':play('dizzy',d);break;
    case 'antic-oof':play('oof',d);burst('puffs',x,.05,z,.7);break;
    case 'antic-kick':play('thump',d);break;
    case 'antic-up':play('gasp',d,.6);break;
    case 'antic-rub':play('rub',d,.8);break;
    case 'antic-proud':play('fluff',d,.7);break;
    // The wheel of drops itself is drawn from frame to frame, see `spray`.
    case 'antic-shower':play('brr',d);play('flaps',d);break;
    case 'antic-patter':play('patter',d);break;
    case 'antic-glass':if(d.h===own())glass(winter?'snow':'drops',1,d.from);break;
    case 'antic-fright':play('gasp',d);play('boing',d,.7);play('fluff',d,.7);burst('fluff',x,y,z,.6);break;
    case 'antic-splat':play(winter?'splat':'splash',d);burst(winter?'snow':'drops',x,y+.1,z);break;
    case 'antic-bow':if(d.h){play('giggle',d,.7,voice(d.h));burst('stars',x,y+.2,z,.6)}break;
    case 'antic-photo':if(mine(d)<4){play('shutter',d);flash()}
  }
};

// One child alone in the yard: the friends are led by the game, nobody has to be told.
export function lonely(walk){
  const me=()=>walk.who==='cat'?walk.skin:walk.who;
  return {me,skin:()=>walk.skin,body:h=>h==='girl'?walk.girl:h==='dog'?walk.dog:h===walk.skin?walk.cat:walk.mate,
    here:h=>h===me(),mine:()=>true,host:me,tell(){}}
}
// The yard as such a place. Who sits in the car, in the spruce or on Lili is left alone.
export function yardPlace({walk,crew,emit,winter,nav,random}){
  const out=h=>{
    const a=crew.body(h),j=h===crew.skin()?walk.tom:walk.mate;
    if(walk.car&&walk.car.out()&&(h==='girl'||h==='dog'))return false;
    // Up on something that belongs to a game: hands and paws are not free.
    if(a&&a.fun&&(a.fun.hip>.5||a.fun.aboard))return false;
    return h==='girl'||h==='dog'?!a.perch:!!j&&j.out&&!j.on&&!j.den&&!(j.arc&&h===crew.me())&&!a.perch&&!a.low
  };
  // Whoever is whirled round needs room on all sides.
  const open=(q,r)=>!nav||[0,1,2,3,4,5,6,7].every(i=>nav.valid(q.x+sin(i*PI/4)*r,q.z+cos(i*PI/4)*r,.12));
  // Snowballs are a game of their own. A yard without it has none.
  let of=null,snow=null;const snowy=()=>{if(walk.games!==of){of=walk.games;snow=of&&of.find('snow')||null;if(snow&&!snow.toss)snow=null}return snow};
  // `sly`: here a cat has a «Бу!» of his own for Lili, see play/cats.js.
  return {winter,random,get sly(){return !!walk.games&&!!walk.games.find&&!!walk.games.find('cats')},get throws(){return !!snowy()},toss:to=>snowy().toss(to),grip:(on,to)=>!!snowy()&&snow.grip(on,to),aiming:()=>!!snowy()&&!!snow.now.aim,target:()=>snowy().target(),duel:(h,ask)=>snowy().duel(h,ask),balls:()=>snowy()?snow.now.balls:none,open,emit,eye:()=>walk.glance,me:crew.me,body:crew.body,here:()=>heroes.filter(out),there:out,live:crew.here,mine:crew.mine,first:()=>crew.host()===crew.me(),
    busy:()=>walk.busy()||!!walk.games&&(walk.games.busy()||walk.games.mute())||walk.over||!!walk.treasure||!out(crew.me()),
    pink:()=>walk.games&&walk.games.pink?walk.games.pink():null,
    // With a cat on her back Lili does not roll over.
    laden:()=>!!(walk.tom&&walk.tom.on||walk.mate&&walk.mate.on),come(p){if(!walk.busy())walk.send(p)},run:o=>walk.prank(o),tell:(...n)=>crew.tell('antic',...n)}
}
