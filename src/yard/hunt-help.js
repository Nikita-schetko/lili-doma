// The hunt for pigeons is his alone, see hunt.js. In here is what the others can do for him, one game
// among the others (games.js): the girl throws crumbs and the flock runs to them and does not look up,
// Lili says a small «вуф» and they walk away from her. So a cat may have them brought to his nose.
// Also the card in the window of games, the scale, and all words to the other screens. When nobody
// hunts she may simply feed them, and a free cat who sees that gets ideas of his own.
// No page and no polygons in here: Node plays it, see tests/yard-hunt.mjs.
const {min,max,hypot}=Math;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
// So far she can throw, and so long there is something to pick up.
export const throwing=5,meal=7;
const none=[];
export function makeHuntHelp({walk,nav,random=Math.random,emit=()=>{},tell=()=>{},taken=()=>false}){
  const {girl,dog,cat}=walk,now={crumbs:[]};
  let cool=0,idea=6,joined=null,plotted=-99,time=0,fed=0;
  const birds=()=>walk.birds,hunt=()=>walk.hunt,mine=a=>!walk.away(a);
  // What hunt.js has to say to the page. Two of its words are deeds of the friends.
  const line={tell,emit(what,d){
    if(what==='crumbs')spill(d.x,d.z,girl);
    else if(what==='drive')wuff(d.x,d.z);
    else emit(what,d)
  }};
  const firm=q=>nav.valid(q.x,q.z,.55);

  // ---- Crumbs, from her hand to x z. Every screen sees them, and every flock that is free comes.
  function land(x,z,fx,fz){now.crumbs.push({x,z,fx,fz,t:0});if(now.crumbs.length>3)now.crumbs.shift();const h=hunt();return h&&h.crumbs?h.crumbs(x,z,meal):null}
  function spill(x,z,by){
    let q={x,z};if(!firm(q)){const f=birds()&&birds().nearest&&birds().nearest(q);if(f)q={x:f.x,z:f.z}}
    emit('crumbs',{x:q.x,z:q.z,fx:by.x,fz:by.z});tell(9,q.x,q.z,by.x,by.z);return land(q.x,q.z,by.x,by.z)
  }
  // Between them and him if he is hunting, else before her own feet.
  function target(f,prey){
    if(prey){
      const c=prey.cat,d=gap(c,f)||1,far=min(1.7,max(0,d-2.2));let q={x:f.x+(c.x-f.x)/d*far,z:f.z+(c.z-f.z)/d*far};
      const l=gap(girl,q);if(l>throwing)q={x:girl.x+(q.x-girl.x)/l*throwing,z:girl.z+(q.z-girl.z)/l*throwing};
      if(firm(q))return q
    }
    const l=gap(girl,f)||1;
    for(const r of [min(2.1,l*.6),1.6,min(3,l*.8),l]){const q={x:girl.x+(f.x-girl.x)/l*r,z:girl.z+(f.z-girl.z)/l*r};if(firm(q))return q}
    return {x:f.x,z:f.z}
  }
  const flockFor=(a,far)=>{
    const h=hunt(),b=birds();if(!h||!b||!h.prey)return null;
    const p=h.prey();if(p&&p.cat!==a&&!p.f.alone&&p.f.grounded&&gap(a,p.f)<far)return {f:p.f,prey:p};
    const f=b.feed&&b.nearest(a);return f&&f.grounded&&f.state==='ground'&&gap(a,f)<far?{f,prey:null}:null
  };
  const toss=function*(k){
    const w=flockFor(girl,9);if(!w)return;
    k.lock(true,false,9,false);cool=w.prey?3.5:5;
    const q=target(w.f,w.prey);yield* k.look(girl,q,.18);let gone=false;
    yield* k.wait(.66,u=>{girl.throw=u;if(u>.55&&!gone){gone=true;spill(q.x,q.z,girl);fed++}});
    girl.throw=0;if(!w.prey)yield* k.wait(.3,u=>{girl.cheer=max(girl.cheer,.6*Math.sin(Math.PI*u))});
    if(gone&&!w.prey)plot(w.f,1.4)
  };
  // «Вуф», with her chest on the ground: small enough that nobody flies away.
  function wuff(x,z){emit('drive',{x,z});tell(10,x,z);const h=hunt();if(h&&h.drive)h.drive(x,z)}
  const herd=function*(k){
    const w=flockFor(dog,8);if(!w||!w.prey)return;
    k.lock(false,true,9,false);cool=1.6;yield* k.look(dog,w.f,.16);
    let said=false;yield* k.wait(.7,u=>{dog.dip=.7*Math.sin(Math.PI*min(1,u*1.2));if(u>.3&&!said){said=true;wuff(dog.x,dog.z)}});dog.dip=0
  };
  const beside=(l,c)=>{const d=gap(l,c)||1;for(const s of [1,1.4,.8,1.9]){const q={x:c.x+(l.x-c.x)/d*s,z:c.z+(l.z-c.z)/d*s};if(nav.valid(q.x,q.z,.25))return q}return {x:c.x,z:c.z}};
  // He is cross with me: up to him, and the film that fits the two of us. See peace() in hunt.js.
  function offers(lead){
    if(walk.over||walk.treasure)return none;
    const h=hunt(),q=h&&h.cross&&h.cross(),l=walk.lead();
    if(q&&walk.prank&&mine(l)&&!l.perch&&!l.air&&!taken(l)&&!taken(q.cat)&&!q.cat.perch&&q.cat.y<.3&&gap(l,q.cat)<14&&!walk.busy())
      return [{id:'hunt-peace',label:'Мир!',icon:'hunt-peace',at:q.cat,range:14.2,bias:-18,hop:2,soon:true,tap(){const up=()=>walk.prank({to:q.id,body:q.cat,reach:.66,time:.4,go(){const c=h.cross();if(!c||c.n!==q.n)return false;h.peace(q.n,['girl','dog','cat','red'].indexOf(walk.me?walk.me():walk.who==='cat'?walk.skin||'cat':walk.who))}});
        // A long way: first there.
        const d=gap(l,q.cat);if(d<4.4)up();else walk.send(beside(l,q.cat),()=>{const c=h.cross();if(c&&c.n===q.n)up()});return true}}];
    if(cool>0)return none;
    if(walk.who==='girl'){
      if(!mine(girl)||girl.perch||taken(girl)||walk.bag||walk.fetched)return none;
      const w=flockFor(girl,6.6);if(!w||gap(girl,w.f)<1)return none;
      return [{id:'hunt-crumbs',label:'Крошки!',icon:'hunt-crumbs',at:w.f,range:6.8,bias:w.prey?-9:fed?4.2:2.4,hop:w.prey?2:0,soon:!!w.prey,scene:toss}]
    }
    if(walk.who==='dog'){
      if(!mine(dog)||dog.perch||dog.air||taken(dog)||dog.carry)return none;
      const w=flockFor(dog,6.6);if(!w||!w.prey)return none;
      return [{id:'hunt-drive',label:'Загоняй!',icon:'hunt-drive',at:w.f,range:6.8,bias:-9,hop:2,soon:true,scene:herd}]
    }
    return none
  }

  // ---- He is free, he sees them eat, and he cannot help it.
  let plotAt=0,plotF=null;
  function plot(f,after){if(!plotF&&time-plotted>24){plotF=f;plotAt=time+after}}
  function scheme(){
    const f=plotF,h=hunt();plotF=null;
    if(!f||!h||!h.alone||walk.who==='cat'||!walk.tom||!walk.tom.out||!walk.alone||!walk.alone(cat)||walk.due&&walk.due(cat)||taken(cat)||h.prey()||!h.ready()||!f.grounded||gap(cat,f)>8.6||!walk.aide)return;
    if(walk.busy()||walk.over||walk.games&&(walk.games.busy()||walk.games.only()))return;
    if(walk.aide.start(h.alone(),'cat',{far:9,loose:true,name:'hunt'}))plotted=time
  }

  // ---- The window of games
  // Not into the middle of them: one goes as far as he begins to creep, or to where her crumbs reach them.
  function close(a,f,r){
    const way=nav.path(a,[f]);let p={x:f.x,z:f.z},left=r;
    for(let i=way.length-1;i>=0;i--){const q=i?way[i-1]:a,l=gap(p,q);if(l>=left)return {x:p.x+(q.x-p.x)*left/l,z:p.z+(q.z-p.z)*left/l};left-=l;p=q}
    return {x:a.x,z:a.z}
  }
  // At his own door the wall is right behind him and the lens has no room: first to a place as far from
  // them, with two free metres at his back.
  const porch=a=>!!walk.threshold&&gap(a,walk.threshold)<2.6;
  function roomy(a,f){
    let best=null,least=1e9;
    for(let i=0;i<32;i++){const s=Math.sin(i*Math.PI/16),c=Math.cos(i*Math.PI/16),q={x:f.x+s*5.4,z:f.z+c*5.4},b={x:f.x+s*7.6,z:f.z+c*7.6},l=gap(a,q);if(l<least&&nav.valid(q.x,q.z,.3)&&nav.valid(b.x,b.z,.3)&&!porch(q)&&nav.clear(q,f)&&nav.clear(b,q)){least=l;best=q}}
    return best
  }
  function menu(){
    const h=hunt(),b=birds(),a=walk.lead(),f=b&&b.nearest?b.nearest(a):null,out=[],cats=walk.who==='cat'&&!!walk.tom&&!walk.tom.on;
    const start=()=>{const o=h.offers(true)[0];if(o)walk.play('guest',o.scene)};
    if(h&&h.offers){
      const card={id:'hunt',title:'Охота на голубей',icon:'antic-hunt',who:'cat'};
      if(!cats)card.off='cat';else if(!f)card.off='Они улетели! Подожди.';else if(gap(a,f)<8&&h.offers(true).length&&!(porch(a)&&roomy(a,f)))card.go=start;else{card.at=porch(a)&&roomy(a,f)||close(a,f,5.5);card.then=start}
      out.push(card);
      if(walk.who==='girl'){const c={id:'hunt-crumbs',title:'Кормить голубей',icon:'hunt-crumbs',who:'girl'},go=()=>{if(flockFor(girl,8)&&!walk.busy())walk.play('guest',toss)};if(!f)c.off='Они улетели! Подожди.';else if(gap(a,f)<5.5)c.go=go;else{c.at=close(a,f,3.6);c.then=go}out.push(c)}
    }
    return out
  }
  function tick(dt){
    time+=dt;cool=max(0,cool-dt);
    const h=hunt();if(h&&h.join&&joined!==h){joined=h;h.join(line)}
    for(let i=now.crumbs.length;i--;)if((now.crumbs[i].t+=dt)>meal+1)now.crumbs.splice(i,1);
    if(plotF&&time>plotAt)scheme();
    // Whoever stands there for a while and looks at them: perhaps he is already on his way.
    if(!plotF&&h&&(idea-=dt)<0){idea=4;const l=walk.lead(),f=walk.who!=='cat'&&l.pace<.1&&birds()&&birds().nearest&&birds().nearest(l);if(f&&gap(l,f)<7&&gap(l,f)>2.3&&random()<.3)plot(f,.1)}
  }
  return {offers,menu,tick,now,
    gauge:()=>hunt()&&hunt().gauge?hunt().gauge():null,
    // Another player hunts near me: the bubble shows what I can do for him.
    wish(){
      const q=hunt()&&hunt().cross&&hunt().cross();if(q&&gap(walk.lead(),q.cat)<16)return {id:'hunt-peace',icon:'hunt-peace',at:q.cat,rank:0,say:(q.id==='red'?'Рыжик':'Винтер')+' обиделся! Помиримся?'};
      if(walk.who==='cat'||!hunt()||!hunt().prey)return null;const p=hunt().prey(),l=walk.lead();
      return p&&!p.f.alone&&gap(l,p.f)<15&&mine(l)?{id:'hunt-help',icon:walk.who==='girl'?'hunt-crumbs':'hunt-drive',at:p.f,rank:1,say:walk.who==='girl'?'Кинь голубям крошек!':'Подгони голубей к коту!'}:null
    },
    hear(h,op,...v){
      if(!Number.isFinite(op))return;const c=hunt();
      if(op===9){if(v.length<4||!v.every(Number.isFinite))return;emit('crumbs',{x:v[0],z:v[1],fx:v[2],fz:v[3]});land(v[0],v[1],v[2],v[3])}
      else if(op===10){if(v.length<2||!v.every(Number.isFinite))return;emit('drive',{x:v[0],z:v[1]});if(c&&c.drive)c.drive(v[0],v[1])}
      else if(c&&c.word)c.word(op,...v)
    }}
}
