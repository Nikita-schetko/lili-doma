import {turn,clamp} from '../navigation.js';
import {plain} from './antics.js';

// «Можно погладить?» The girl asks the PERSON first: she waves, the person nods. Then down on
// one knee, an open palm, a wet nose in it, a lick, and only then a hand on the curls. Every
// dog melts, and three of them in a way of their own: Pufik falls on his back, Baton turns his
// fluffy trousers to be scratched and sits down on her, Borya lays his chin on her legs and
// snores on. A cat is not touched, a cat comes by herself. And Lili, who has watched all this,
// pushes her head under the other arm.
//
// One film with one clock, `show()`: the screen of the girl plays it in a scene of its own, the
// other screens from one message with the same numbers (`echo`). It fills the same album as
// Lili's meetings, but her games with these dogs are still hers, see `byCat` in friends.js.
const {PI,sin,cos,abs,min,max,hypot,atan2}=Math;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const go=(t,a,b)=>smooth((t-a)/(b-a));
const bump=(t,a,b)=>t<=a||t>=b?0:sin(PI*(t-a)/(b-a));
const hold=(t,a,b,e=.2,f=e)=>go(t,a,a+e)*(1-go(t,b-f,b));
const mix=(a,b,k)=>a+(b-a)*k;
const ASK=1,FILM=2,OVER=3;
// From the middle of the body to the nose held out, and how high it is then.
const muzzle={puf:[.28,.20],bonya:[.47,.17],baton:[.43,.24],borya:[.41,.24],graf:[.66,.46],vjuga:[.61,.46],cat:[.28,.24]};
const tall={graf:1,vjuga:1};
// How long the film is without Lili's part, and where it begins with an old friend.
const lengths={puf:10.2,baton:10,borya:10.2,cat:9.4},short=3.05;
const lengthOf=a=>lengths[a.kind==='cat'?'cat':a.id]||9.6;
const jealous=2.7;

export function girlFriends({walk,nav,random=Math.random,emit=()=>{},tell=()=>{},taken=()=>false}){
  const {girl,dog}=walk,act=Object.assign({k:0},plain),her={k:0};
  // Where her hands are: girl-parts.js asks the models for the point and leaves it in `at`, in
  // her own space. `w` is how much of it counts.
  const hand=side=>({side,who:null,part:'',next:'',u:0,w:0,x:0,y:0,z:0,at:{x:0,y:0,z:0},seen:false}),hands=[hand('right'),hand('left')];
  const tired={};
  // The one who is being stroked on this screen, by me or by another player.
  let host=null,echo=null,time=0,H=0,O={x:0,z:0},cue=0,side=1;
  const kit=()=>walk.guests&&walk.guests.kit,kid=()=>walk.who==='girl';
  // The mother of the kitten in the middle of their film.
  const engaged=a=>!!walk.games&&walk.games.has(a);
  const foot={x:0,z:0},local=(x,z,out={})=>{out.x=O.x+cos(H)*x+sin(H)*z;out.z=O.z-sin(H)*x+cos(H)*z;return out};

  // ---- Of the neighbour
  const bare={nose:0,lick:0,fond:0,sit:0,lie:0,sleep:0,sniff:0,look:0,over:0,shake:0,howl:0,play:0,bark:0,shy:0};
  function own(a){
    if(host&&host!==a)free();
    const g=kit(),sleeps=a.sleep;
    host=a;
    if(a.kind==='dog'){g.take(a);g.lay(a);Object.assign(a,bare);a.mind=null;if(a.id==='borya'){a.lie=1;a.sleep=sleeps}}
    else{a.act=null;a.stroll=a.guest=a.wash=a.arch=0;a.speed=0;a.alert=null}
    // While I lead him he has no ideas of his own.
    const mine=a.act=(function*(){while(host===a&&a.act===mine)yield})()
  }
  function free(done){
    const a=host,g=kit();host=null;if(!a)return;
    hands[0].w=hands[1].w=0;
    if(a.kind==='dog'){
      Object.assign(a,bare);if(a.id==='borya')a.lie=1;
      a.act=null;a.hold=done?2.6:.6;if(done)a.joy=max(a.joy,3);if(a.laid)a.act=g.pick(a);
      if(a.master){a.master.nod=0;a.master.wave=0}
    }else{
      a.nose=a.purr=a.snug=0;
      a.act=a.leap?g.land(a):a.place==='ground'?done?g.visit(a):g.back(a,'perch'):null
    }
  }
  // On his own paws from where he is to where the film wants him.
  function put(a,x,z,dt,h,k=8,fast=2.4){
    const g=kit(),dx=x-a.x,dz=z-a.z,l=hypot(dx,dz),n=min(l,fast*dt,l*(1-Math.exp(-dt*9))+.05*dt),v=l>1e-4?n/max(dt,.004):0;
    if(n>0&&l>1e-4){const q={x:a.x+dx/l*n,z:a.z+dz/l*n};if(nav.valid(q.x,q.z,.1)||!nav.valid(a.x,a.z,.1)){a.x=q.x;a.z=q.z}}
    const back=l>.01&&cos(turn(a.heading,atan2(dx,dz)))<-.2?-1:1;
    a.speed+=((v>.04?v*(a.kind==='cat'?1:back):0)-a.speed)*(1-Math.exp(-dt*14));if(abs(a.speed)<.02)a.speed=0;
    if(h!==undefined)a.heading+=turn(a.heading,h)*(1-Math.exp(-dt*k))
  }
  // What sounds or flies, once each. The numbers of the list only grow.
  let cues=null;
  function sound(t,first){
    if(first||!cues){cue=0;while(cues&&cue<cues.length&&cues[cue][0]<t-.12)cue++}
    while(cues&&cue<cues.length&&t>=cues[cue][0]){const [,what,more]=cues[cue++];if(host)emit(what,Object.assign({id:host.id,cat:host.kind==='cat',x:host.x,y:host.y||0,z:host.z},more))}
  }
  const calls={
    dog:[[.15,'kneel'],[1.55,'sniff'],[2.05,'tickle'],[2.85,'lick'],[3.15,'giggle'],[4.3,'fluff'],[4.75,'love']],
    puf:[[6.5,'flop'],[7.1,'giggle'],[7.6,'fluff'],[8.4,'fluff'],[9.72,'shake']],
    baton:[[6.3,'patter'],[7.1,'fluff'],[7.7,'fluff'],[8.3,'fluff'],[8.85,'sit'],[9.05,'giggle']],
    borya:[[1.2,'snore'],[5.0,'snore'],[7.35,'sit'],[8.0,'snore'],[8.5,'giggle']],
    other:[[6.1,'fluff'],[6.7,'fluff'],[7.3,'giggle'],[7.95,'lick'],[8.3,'giggle']],
    cat:[[.15,'kneel'],[1.7,'sniff'],[2.3,'tickle'],[2.9,'purr'],[4.1,'love'],[5.0,'fluff'],[6.6,'purr'],[7.2,'giggle']],
    lili:[[.35,'nudge'],[.95,'giggle'],[1.2,'mine']]
  };
  function score(a,jeal){
    const e=lengthOf(a),l=(a.kind==='cat'?calls.cat:calls.dog.filter(q=>a.id!=='borya'||!/sniff|lick/.test(q[1])).concat(calls[a.id]||calls.other)).slice();
    if(jeal)for(const [t,...v] of calls.lili)l.push([e-1+t,...v]);
    return l.sort((p,q)=>p[0]-q[0])
  }

  // ---- The film. `t` seconds, `jeal`: with Lili's part at the end. Sets the girl (`act`), her
  // hands, the neighbour and, if she is led here, Lili (`her`).
  const grip=(h,who,part,w,x=0,y=0,z=0,next='',u=0)=>{if(h.who!==who)h.seen=false;h.who=who;h.part=part;h.w=w;h.x=x;h.y=y;h.z=z;h.next=next;h.u=u};
  function show(a,t,dt,jeal){
    const cat=a.kind==='cat',key=cat?'cat':a.id,[M,low]=muzzle[key]||muzzle.puf,big=!!tall[a.id],E=lengthOf(a),T=E+(jeal?jealous:0),S=E-1;
    const [R,L]=hands,f=Object.assign(act,plain),purr=.5-.5*cos((t-3.6)*3.1),fx=sin(H),fz=cos(H);
    R.w=L.w=0;
    f.k=hold(t,-.05,T,.3,.32);f.kneel=hold(t,0,T-.02,.5,.5);
    f.lean=(big?.10:.14)*f.kneel;f.hx=(big?-.06:-.10)*f.kneel;
    // An open palm, and patience.
    const palm=hold(t,.35,3.45,.4,.35);f.offer=palm;f.right=hold(t,.35,T-.35,.4,.4);
    f.rx=-.05;f.ry=max(.2,low-.05);f.rz=big?.44:.37;f.wide=.55*hold(t,.5,1.9,.25,.3);f.neck=.1*f.kneel;
    const tickle=hold(t,1.95,3.5,.15,.4);f.laugh=max(.85*tickle,.55*hold(t,4.1,T-.2,.5,.3));f.squash=.08*tickle*sin(t*17);f.shut=.5*bump(t,2.8,3.5);
    // The way of the neighbour: he looks, he comes, he comes closer.
    const D1=(big?.43:.36)+M,D2=(big?.40:.30)+M*(big?.72:.80),near=mix(mix(D1+.38,D1,go(t,.95,1.6)),D2,go(t,3.45,3.95));
    let x=0,d=near,h=H+PI,rate=8;
    a.nose=hold(t,1.35,2.6,.15,.25);a.lick=clamp((t-2.75)/.75,0,1)%1;
    if(cat){
      // She comes and smells the fingers, then her cheek along them, her whole side under the
      // hand and round again, and at last she sits down against the knee and hums.
      const r=clamp((t-2.9)/3.7,0,1),w=PI*2*smooth(r),sat=go(t,6.7,7.1);
      a.lick=0;a.pose=t<.9?'sit':sat>.4?'sit':'stand';a.look=0;a.purr=t>2.7?1:0;a.turn=0;
      x=-.02+.21*sin(w);d=mix(t<2.9?near:.60-.17*(1-cos(w))*.9,.47,sat);if(t>=2.9&&r<1){const vx=.21*cos(w),vd=-.153*sin(w);h=H+atan2(vx,vd);rate=11;if(r<.04)h=H+PI}
      if(r>=1)h=H+PI-.55;x=mix(x,-.06,sat);a.snug=sat*.5;
      const s=hold(t,3.0,T-.35,.35,.35);grip(R,a,t<3?'nose':'crown',max(hold(t,1.45,3.05,.2,.3),s),0,t<3?-.03:.035,t<3?-.05:0,'back',t<3?0:sat>0?.25+.25*purr:.35+.3*purr);
      f.lean=.18*f.kneel;f.hx=-.06*f.kneel
    }else if(a.id==='borya'){
      // He sleeps through all of it. The nose works by itself.
      const move=go(t,6.6,7.5),down=go(t,5.9,6.4);
      a.lie=1;a.sleep=mix(1,.42,go(t,6.3,6.9));a.sniff=0;a.nose=0;a.lick=0;a.fond=move;a.wag=.4*hold(t,4,9);
      d=mix(mix(D1+.1,D2,go(t,3.45,3.95)),.58,move);
      f.kneel*=1-down;f.seat=down*(1-go(t,T-.62,T-.12));if(f.seat<down)f.kneel=go(t,T-.6,T-.3)*(1-go(t,T-.25,T-.02));f.lean*=1-.75*down;
      f.ry=.12;grip(R,a,'crown',hold(t,3.5,T-.35,.35,.35),0,.015,0,'back',.15+.45*purr);
      f.laugh=max(.3*hold(t,1.4,3.4,.3),.75*hold(t,7.7,T-.2,.4));f.shut=.4*bump(t,8,9.4)
    }else{
      a.fond=hold(t,4,E+(jeal?jealous:0)-.3,.35,.3);a.wag=t>1.9?1:.5;a.look=.35*bump(t,.3,1);
      const s=hold(t,3.55,T-.35,.35,.35);
      grip(R,a,t<3.45?'nose':'crown',max(hold(t,1.5,3.5,.22,.25),s),0,t<3.45?-.045:.012,t<3.45?-.05:0,'back',t<3.45?0:.62*purr);
      if(a.id==='puf'){
        // …and then he is so happy that his legs give way.
        const roll=hold(t,6.15,9.6,.75,.5),rub=t*6.4;a.over=roll;a.lie=go(t,5.7,6.1)*(1-go(t,9.45,9.7));a.sleep=.8*roll;a.fond*=1-roll;d=mix(d,.50,roll);h=H+PI-1.15*roll;x=-.03*roll;rate=5;
        a.shake=bump(t,9.6,10.3);a.wag=1;a.look=0;
        if(roll>.5){grip(R,a,'belly',go(t,6.6,7),-.03+.05*cos(rub),.012,.045*sin(rub));grip(L,a,'belly',hold(t,6.8,9.3,.3),.05+.04*cos(rub+2),.012,.045*sin(rub+2));f.left=L.w}
        f.lean=mix(f.lean,.3,roll);f.laugh=max(f.laugh,roll);f.shut=.5*bump(t,7.4,8.6)
      }else if(a.id==='baton'){
        // «And now here, please!» He backs up step by step, looks round, and sits down on her.
        const about=go(t,6.0,6.75)*(1-go(t,T+9,T+10)),sat=go(t,8.75,9.05),wig=hold(t,6.9,8.8,.2)*sin(t*15);
        h=H+PI+PI*about;rate=16;d=mix(mix(d,.62,about),mix(.50,.37,sat),go(t,6.75,7.5));x=-.02;if(about>.5)h+=.16*wig;
        a.look=(about>.5?1.15*hold(t,6.9,T-.3,.4):0);a.sit=sat;a.fond*=1-.55*about;
        if(about>.45)grip(R,a,'rump',go(t,6.8,7.15),.05*sin(t*11),.012,.03*cos(t*11));
        f.wide=max(f.wide,.9*hold(t,8.85,9.5,.08,.3));f.laugh=max(f.laugh,go(t,9.0,9.3))*(1-hold(t,8.85,9.05,.05)*.6);f.squash=max(f.squash,.2*bump(t,8.8,9.15));f.lean=mix(f.lean,.3,about)
      }else{
        // His whole face between two hands, and then a kiss for it.
        const face=hold(t,5.75,T-(jeal?1.9:.4),.35,.3),rub=.022*sin(t*10.5);a.sit=go(t,4.3,4.8);a.lick=t>7.7?clamp((t-7.8)/.8,0,1)%1:a.lick;a.look=face*.22*sin(t*5.2);
        if(face>.02){grip(R,a,'cheekR',max(face,s),-.012,rub,-.012+rub);grip(L,a,'cheekL',face,.012,-rub,-.012-rub);f.left=face}
        const kiss=hold(t,7.6,8.7,.3,.35);f.lean=mix(f.lean,big?.34:.66,kiss);f.shut=max(f.shut,.95*hold(t,7.9,8.75,.12));f.laugh=max(f.laugh,kiss);f.hx+=.14*kiss;f.hz=.16*kiss
      }
      if(a.id!=='puf')a.lie=0
    }
    // And I? Her head comes from below and lifts the arm.
    if(jeal){
      const q=t-S,in0=hold(q,.25,jealous+.75,.3,.3),up=go(q,.35,.8);
      if(a.id==='baton'||a.id!=='puf'&&a.id!=='borya'&&!cat)L.w*=1-in0;
      // One hand for her, the other one on the knee: so one sees them both.
      const knee=go(q,.1,.6);R.w*=1-knee;f.offer=0;f.rx=mix(f.rx,-.10,knee);f.ry=mix(f.ry,.43,knee);f.rz=mix(f.rz,.24,knee);
      if(in0>.02){grip(L,dog,'nape',max(L.w,in0),0,.02+.03*sin(q*6)*in0,0,'crown',.35+.35*sin(q*3.4));f.left=max(f.left,in0)}
      f.hy=.62*hold(q,.7,jealous+.8,.35,.35);f.hx=mix(f.hx,.06,go(q,.5,.9));f.laugh=max(f.laugh,.95*hold(q,.7,jealous+.8,.3));f.wide=max(f.wide,.6*hold(q,.45,.95,.1));f.shut=max(f.shut,.8*hold(q,1.3,2.5,.2));f.lean*=1-in0;
      her.k=1;her.low=.5*hold(q,-.15,.75,.25,.4);her.neck=.35*up;her.hx=mix(.12,-.42,up);her.hz=-.22*up;her.wag=1;her.mouth=.4*up;her.tongue=.4*go(q,1.1,1.4);her.shut=.85*hold(q,1.4,2.6,.2);her.squash=-.12*bump(q,.35,.9);her.sit=0
    }
    // The lens is on her other side: the same with the other hand, so that one always sees it.
    if(side<0){
      let n=f.right;f.right=f.left;f.left=n;n=f.rx;f.rx=-f.lx;f.lx=-n;n=f.ry;f.ry=f.ly;f.ly=n;n=f.rz;f.rz=f.lz;f.lz=n;f.offer=-f.offer;f.hy=-f.hy;f.hz=-f.hz;x=-x;h=2*(H+PI)-h;her.hz=-her.hz;a.look=-(a.look||0);
      R.side='left';L.side='right';R.x=-R.x;L.x=-L.x
    }else{R.side='right';L.side='left'}
    // The stroking hand goes there from the open palm, the other one starts right there.
    for(const q of hands)if(q.w>0&&q.seen){
      const w=q===R?q.w:1,X=q.at.x+q.x,Y=q.at.y+q.y,Z=q.at.z+q.z;
      if(q.side==='right'){f.rx=mix(f.rx,X,w);f.ry=mix(f.ry,Y,w);f.rz=mix(f.rz,Z,w)}else{f.lx=mix(f.lx,X,w);f.ly=mix(f.ly,Y,w);f.lz=mix(f.lz,Z,w)}
    }
    const p=local(x,d,foot);put(a,p.x,p.z,dt,h,rate);
    return t<T
  }
  const wait={sit:1,hx:-.06,hz:0,wag:.35,wide:.4,neck:.15};
  // Lili sits a little aside and looks on, with growing doubts.
  function seat(){
    let best=null;
    for(const [x,z] of [[1.15,.42],[1.25,.12],[1.35,.6],[1.05,-.35],[.8,-.85],[.2,-1.3],[-.5,-1.4]]){const q=local(x*side,z);if(nav.valid(q.x,q.z,.28)&&(!host||gap(q,host)>.9)&&(!host||!host.master||gap(q,host.master)>.6)){best=q;break}}
    return best
  }

  // ---- My own screen: a scene like those of friends.js. The stick may end it at any time.
  // Where she kneels: on her own side, where there is room, and never behind his person.
  function spot(a,g,D){
    const first=atan2(girl.x-g.x,girl.z-g.z),m=a.master,all=[];
    for(let i=0;i<24;i++){
      const k=first+i*PI/12,dx=sin(k),dz=cos(k),q={x:g.x+dx*D,z:g.z+dz*D},c={x:g.x+dx*D/2,z:g.z+dz*D/2};
      if(!nav.valid(q.x,q.z,.24)||!nav.clear(q,{x:g.x+dx*.3,z:g.z+dz*.3}))continue;
      let n=abs(turn(first,k))*.8+(nav.clear(girl,q)?0:.7);
      // Room for the lens on one side of her and for Lili on the other.
      let room=0;for(const s of [1,-1])room=max(room,min(2,nav.cameraSpace(c,dz*s,-dx*s,2,.9))*.5+(nav.valid(q.x-dz*.6*s-dx*.34,q.z+dx*.6*s-dz*.34,.24)?1:0));
      n+=1.6*(2-room);
      if(m&&gap(c,m)<D/2+.35)n+=3;
      for(const d of walk.guests.dogs)if(d!==a&&(gap(d,c)<1.1||d.master&&d.master!==m&&gap(d.master,c)<.9))n+=2;
      all.push({q,n})
    }
    // Of the good places the first one from which the picture shows two faces, and not her back,
    // because a sapling or a fence stands where the lens wants to be.
    all.sort((p,q)=>p.n-q.n);let best=null,cost=Infinity;
    for(const p of all.slice(0,10)){
      if(p.n>=cost)break;
      const n=p.n+max(0,kit().side({a:g,b:Object.assign({},p.q),far:big(a)?2.05:1.6,y:big(a)?.5:.40,high:big(a)?.98:.86},null,girl).cost-.5)*1.3;
      if(n<cost){cost=n;best=p.q}
    }
    return best
  }
  let owed=null;
  function pay(){const a=owed,g=kit(),w=girl.cheer;owed=null;if(!g||!a)return;g.friend(a,true);g.greet(a);girl.cheer=w}
  function* pet(a,k){
    const g=kit(),cat=a.kind==='cat',again=!!a.known,m=a.master&&a.master,key=cat?'cat':a.id;
    if(!g)return;
    const mine=walk.alone(dog)&&gap(dog,girl)<7&&!/^girl-/.test(walk.aide.name)||walk.alone(dog)&&gap(dog,girl)<3;
    // While she plays with a ball she is not jealous at all.
    const lili=mine&&!taken(dog)&&(/^girl-/.test(walk.aide.name)||!walk.due(dog))&&!dog.carry&&!walk.toy&&!walk.treasure;
    k.lock(true,lili,6,true);if(lili)walk.clip=false;girl.goal=null;own(a);let done=false,ok=false;
    const i=walk.guests.everyone.indexOf(a),look=dt=>{if(m){if(!m.sit&&gap(m,a)>1.7)g.stride(m,a,.9,dt,.2);else{g.still(m,dt);if(!m.sit)g.face(m,girl,dt,4)}m.look=m.sit?clamp(turn(m.heading,atan2(girl.x-m.x,girl.z-m.z)),-1,1):0;m.read=0;m.wave=max(0,m.wave-dt/1.5);m.clap=0}};
    const lead=dt=>{if(!lili)return;if(k.go(dog,post||dog,2.4,dt,.14)){k.face(dog,a,dt,5);k.mime(dog,wait)}else k.mime(dog,null)};
    let post=null;
    try{
      // First of all: his person.
      if(m&&!again){
        const n=m.sit?m.heading:atan2(girl.x-m.x,girl.z-m.z);let q=null;
        for(const u of [0,.45,-.45,.9,-.9,1.4,-1.4]){const p={x:m.x+sin(n+u)*1.12,z:m.z+cos(n+u)*1.12};if(nav.valid(p.x,p.z,.24)&&gap(p,a)>.45){q=p;break}}
        tell(ASK,i,a.x,a.z);
        if(q)for(let t=0;t<6;){const dt=yield;t+=dt;look(dt);put(a,a.x,a.z,dt,atan2(girl.x-a.x,girl.z-a.z),4);if(lili)k.rest(dog,dt);if(k.go(girl,q,2.4,dt,.12))break}
        if(gap(girl,m)>2.4)return;
        g.frame(m,2.3,girl,{y:.74,high:1.14});emit('hello',{x:girl.x,z:girl.z});girl.wave=1;let said=0;
        const beg=Object.assign({},plain,{k:1,wide:.5,laugh:.3,hx:-.12});
        for(let t=0;t<1.95;){
          const dt=yield;t+=dt;look(dt);k.rest(girl,dt);k.face(girl,m,dt,10);put(a,a.x,a.z,dt,atan2(girl.x-a.x,girl.z-a.z),4);a.wag=1;if(lili)k.rest(dog,dt);
          // «May I?» One hand to the dog, a look up to him: of course you may.
          const p=atan2(a.x-girl.x,a.z-girl.z)-girl.heading,w=hold(t,.55,1.7,.22,.3);beg.right=w;beg.offer=w;beg.rx=clamp(.42*sin(p),-.42,.1);beg.ry=.66;beg.rz=max(.12,.42*cos(p));beg.mouth=.5*max(bump(t,.1,.4),bump(t,.6,.85),bump(t,.9,1.2));beg.hy=.5*clamp(sin(p),-1,1)*hold(t,.55,1.05,.15);
          k.mime(girl,beg);m.nod=max(bump(t,1.05,1.4),bump(t,1.42,1.76));if(!said)g.say({id:a.id,icon:'cmd-pet',tone:'ask'});if(t>1.02&&!said){said=1;g.say({id:a.id,icon:'heart',tone:'love'});emit('yes',{who:m.kind,x:m.x,z:m.z})}
        }
        k.mime(girl,null);m.nod=0;m.wave=.6
      }
      // Now to him. A cat up on her roof is called first, and she is the one who comes.
      const base=cat?safe(a)||(a.place==='ground'&&!a.leap?{x:a.x,z:a.z}:a.ground):a,far=.43+(muzzle[key]||muzzle.puf)[0]+(cat?.75:.36);
      const q=spot(a,base,far);if(!q)return;
      for(let t=0;t<8;){const dt=yield;t+=dt;look(dt);if(!cat){if(!a.sleep)put(a,a.x,a.z,dt,atan2(girl.x-a.x,girl.z-a.z),4);if(m&&!m.sit)g.giveWay(m,{x:(a.x+q.x)/2,z:(a.z+q.z)/2},far/2+.6,dt)}if(lili){const l=gap(q,base)||1,x=(q.x-base.x)/l,z=(q.z-base.z)/l,p={x:q.x+x*.95+z*.3,z:q.z+z*.95-x*.3};if(nav.valid(p.x,p.z,.28))k.go(dog,p,2.6,dt,.15);else k.rest(dog,dt)}if(k.go(girl,q,2.3,dt,.07))break}
      if(gap(girl,base)>far+.7)return;
      O={x:girl.x,z:girl.z};H=atan2(base.x-O.x,base.z-O.z);girl.goal=null;g.say(null);
      yield* k.wait(.18,(u,dt)=>{look(dt);k.face(girl,base,dt,16);lead(dt)});
      const high=cat&&a.place!=='ground'&&a.y>2;
      g.frame(cat?{x:base.x,z:base.z,id:a.id,kind:'cat'}:a,high?4:big(a)?2.05:cat?2.3:1.6,girl,high?null:{y:big(a)?.5:.40,high:big(a)?.98:.86});const lens=g.lens();
      // The stage chooses the side with the next picture.
      for(let t=0;t<.3&&lens&&lens.yaw===null;){const dt=yield;t+=dt;look(dt);k.face(girl,base,dt,16);k.rest(girl,dt)}
      side=lensSide();post=lili?seat():null;
      if(cat){
        tell(ASK,i,base.x,base.z);emit('kis',{x:girl.x,z:girl.z});
        const call={kneel:1,lean:.45,right:1,offer:1,rx:-.05,ry:.26,rz:.42,mouth:.2,wide:.3,hx:high?-.45:0};
        const each=dt=>{lead(dt);k.face(girl,a.place==='ground'?a:base,dt,6);call.rz=.42+.02*sin(time*13);call.hx=a.y>1?-.4:0;k.mime(girl,call)};
        for(let t=0;t<.9;){const dt=yield;t+=dt;each(dt)}
        yield* arrive(a,base,each);
        if(lens){lens.a=a;lens.y=.36;lens.high=.86}
      }
      // The film.
      const beside=[[.60,.34],[.58,.05],[.43,-.27]].map(([x,z])=>local(x*side,z)).find(q=>nav.valid(q.x,q.z,.2)&&(!m||gap(q,m)>.42)),jeal=lili&&!!post&&!!beside;H=atan2(a.x-O.x,a.z-O.z);
      tell(FILM,i,O.x,O.z,H,again?1:0,side,jeal?1:0);
      cues=score(a,jeal);const from=again?short:0;let first=true;
      for(let t=from;;){
        const dt=yield;t+=dt;look(dt);
        if(m&&!m.sit)g.giveWay(m,{x:(a.x+O.x)/2,z:(a.z+O.z)/2},.95,dt);
        if(cat&&lens&&lens.far>1.6)lens.far=max(1.6,lens.far-(lens.far>2.4?3:.7)*dt);
        k.rest(girl,dt);girl.heading+=turn(girl.heading,H)*(1-Math.exp(-dt*9));
        const on=show(a,t,dt,jeal);k.mime(girl,act);sound(t,first);first=false;
        const E=lengthOf(a);
        if(jeal&&t>E-1.75){
          // Enough is enough.
          const n=beside,at=k.go(dog,n,2.3,dt,.05);if(gap(dog,n)<.3)k.face(dog,local(-.3*side,.12),dt,11);k.mime(dog,at||t>E-1?her:null);if(lens&&lens.far<2.1)lens.far+=.3*dt
        }else lead(dt);
        // Friends they are from here on, but the card would hide the best of it: it comes at the end.
        if(!ok&&t>4.75){ok=true;owed=a;tired[a.id]=time+24}
        if(owed===a&&t>E-.55)pay();
        if(!on)break
      }
      done=true
    }finally{
      g.say(null);k.mime(girl,null);if(lili)k.mime(dog,null);if(ok&&!done)done=true;
      if(host===a)free(done);tell(OVER,i)
    }
  }
  const big=a=>!!tall[a.id];
  // On which side of her the lens hangs. Lili comes from the other one, and never stands in the picture.
  function lensSide(){const q=kit().lens();return q&&q.yaw!==null?sin(-q.yaw-H)<0?1:-1:random()<.5?1:-1}
  // From the roof, the bonnet or the branch down to the ground, then two steps nearer. Those who live
  // by a car come over to the lawn: nobody kneels down in front of one.
  const safe=a=>a.lawn&&gap(a,a.lawn)<8?a.lawn:null;
  function* arrive(a,base,each=()=>{}){
    const g=kit();
    for(let t=0;a.leap&&t<3;){const dt=yield;t+=dt;each(dt)}
    if(a.place!=='ground'){a.look=1;for(let t=0;t<.5;){const dt=yield;t+=dt;each(dt)}yield* g.hop(a,safe(a)?a.ground:base,.018,each);a.place='ground'}
    a.pose='stand';for(let t=0;safe(a)&&t<4&&gap(a,base)>.08;){const dt=yield;t+=dt;each(dt);put(a,base.x,base.z,dt,atan2(base.x-a.x,base.z-a.z),9,1.9)}
    a.speed=0;a.pose='sit';a.look=0;
    for(let t=0;t<.35;){const dt=yield;t+=dt;each(dt);a.heading+=turn(a.heading,atan2(girl.x-a.x,girl.z-a.z))*(1-Math.exp(-dt*9))}
  }

  // ---- The same on the other screens. My own play with him comes first.
  const busyHere=a=>!!a.act&&a!==host&&a.hold>50||walk.busy()&&walk.act==='guest'&&!walk.away(girl)||!!walk.guests.host()&&walk.guests.host()===a;
  function hear(hero,what,i,x,z,h,again,s,jeal){
    if(hero!=='girl'||!walk.away(girl)||!walk.guests)return;
    const a=walk.guests.everyone[i];if(!a)return;
    if(what===OVER){if(echo&&echo.a===a)quit(echo.t>4.75);return}
    if(![x,z].every(isFinite)||busyHere(a))return;
    if(what===ASK){
      if(host!==a){quit();own(a)}
      echo={a,t:0,film:false,x,z,late:9,step:a.kind==='cat'?arrive(a,{x,z}):null};if(echo.step)echo.step.next()
    }else if(what===FILM&&isFinite(h)){
      if(host!==a){quit();own(a);if(a.kind==='cat'&&a.place!=='ground'){a.place='ground';a.y=.018;a.leap=0;a.x=x+sin(h)*1.1;a.z=z+cos(h)*1.1}}
      if(echo&&echo.step&&a.place!=='ground'){a.place='ground';a.y=.018;a.leap=0}
      O={x,z};H=h;side=s<0?-1:1;echo={a,t:again?short:0,film:true,jeal:!!jeal,first:true,late:0};cues=score(a,!!jeal)
    }
  }
  function quit(done){if(!echo)return;const a=echo.a;echo=null;if(girl.fun===act)girl.fun=null;if(dog.fun===her)dog.fun=null;act.k=0;if(host===a)free(done)}
  function follow(dt){
    const e=echo,a=e.a;
    if(!walk.away(girl)||host!==a||busyHere(a)){quit(false);return}
    if(!e.film){
      if((e.late-=dt)<0){quit(false);return}
      if(e.step){if(e.step.next(dt).done)e.step=null}else if(a.kind==='dog')put(a,e.x,e.z,dt,atan2(girl.x-a.x,girl.z-a.z),4,1.6);
      return
    }
    e.t+=dt;
    if(gap(girl,O)>1.3&&(e.late+=dt)>.8){quit(e.t>4.75);return}
    const on=show(a,e.t,dt,e.jeal);girl.fun=act;
    // Lili is led by the player of the girl: her body comes over the line, her face is played here.
    if(e.jeal&&walk.away(dog)&&e.t>lengthOf(a)-1&&gap(dog,girl)<1)dog.fun=her;
    sound(e.t,e.first);e.first=false;
    if(!on)quit(true)
  }

  return {hear,
    // A small finger that slips over the grass does not end it: that is what the stick is for.
    busy:()=>!!host&&!echo&&kid()&&walk.act==='guest',tap(){emit('giggle',{x:girl.x,y:0,z:girl.z});return true},
    contacts:()=>host&&act.k>0?hands:null,host:()=>host,
    // She walked off in the middle: he is her friend all the same.
    tick(dt){time+=dt;if(owed&&host!==owed)pay();if(echo)follow(dt)},
    offers(lead){
      if(!kid()||girl.air||!kit()||walk.mess||walk.bag||taken(girl))return [];
      const list=[];
      for(const a of walk.guests.everyone){
        if(a===host||a.gone||tired[a.id]>time||a.hold>50||engaged(a))continue;
        const cat=a.kind==='cat';
        if(cat&&(a.place==='safe'||a.arch||a.fr||a.act&&!a.known&&!a.stroll&&!a.guest))continue;
        // Not greeted yet on this walk: that is an errand.
        const met=a.known&&walk.guests.greeted.has(a.id),at=cat&&(a.place!=='ground'||a.leap)?a.ground:a,m=a.master,here=!cat&&m&&!a.known&&gap(m,lead)<gap(a,lead)?m:at;
        list.push({id:cat?'pet-cat':'pet',label:cat||a.known||!m?'Погладить':'Можно погладить?',icon:cat?'cmd-puss':'cmd-pet',face:a.icon,at:here,range:met?2.6:3.6,bias:met?.5:-3,scene:k=>pet(a,k)})
      }
      return list
    },
    release(){if(host&&!echo)free(false)},
    greet(){}
  }
}
