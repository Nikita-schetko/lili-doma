import {turn,clamp} from '../navigation.js';
import {floorY} from './layout.js';
import {kinds,plain} from './antics.js';

// «Гав!» and every cat of the yard is off: four stiff legs up in the air, a tail like a chimney
// brush, a moment of running on the spot, and away. From behind the next bush two eyes look out.
// Then she comes back as if nothing had been, and sits down with her back to Lili. Offended.
// A friend comes sooner and lets himself be licked, and all is well. Nobody is lost, nothing is
// counted. Only Lili's bark does this; what Winter and Рыжик say frightens nobody.
//
// No polygons and no page: friends.js lends its steps, the numbers are drawn by cats.js
// (zap, crest, wide, droop, nod …) and company.js (`up` above the ground, `dark` in the shade).
// Every screen plays it for its own cats, from the bark alone. A cat in the middle of a scene
// only flinches. Whoever takes a frightened cat for a scene simply takes her: tidy() sees that
// she has another `act` now and puts her face back.
const {PI,sin,cos,min,max,abs,hypot,atan2,exp}=Math;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const ease=(dt,k)=>1-exp(-dt*k);
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const go=(t,a,b)=>smooth((t-a)/(b-a));
const bump=(t,a,b)=>t<=a||t>=b?0:sin(PI*(t-a)/(b-a));
const hold=(t,a,b,e=.18,l=e)=>smooth((t-a)/e)*smooth((b-t)/l);
const mix=(a,b,k)=>a+(b-a)*k;
export const near=7;
// How long it has to be quiet before one dares to come out: a friend, a stranger.
const waits=[[5,2],[8.5,5.5]];
const face={zap:0,crest:0,wide:0,droop:0,up:0,dark:0,nod:0,tilt:0,shut:0,mouth:0,twist:0};
export const unruffled=()=>Object.assign({},face);
// Two strokes of a tongue: when each begins and how long it takes.
const licks=[[1.35,.8],[2.45,.8]];
const none=[];

export function makeFright({walk,nav,cats,emit,run,stride,around,still,turnTo,hop,visit,back,frame,lens,busy}){
  const {girl,dog}=walk;
  let time=0,shrubs=null,mending=null,hot=null;
  const touch={body:dog,to:null,part:'crown',paw:false},mime={};
  const mine=c=>!!c.fr&&c.fr.act===c.act,step=c=>mine(c)?c.fr.step:'';
  function* pause(seconds,each){for(let t=0;t<seconds;){const dt=yield;t+=dt;each&&each(min(1,t/seconds),dt)}}

  // ---- Where to: behind a bush, away from the noise. `B` the bush, `x,z` the place behind it.
  function behind(b,from,out,r=b.r+.3){const x=b.x-from.x,z=b.z-from.z,l=hypot(x,z)||1;out.x=b.x+x/l*r;out.z=b.z+z/l*r;return out}
  function bush(start,from){
    shrubs=shrubs||nav.rounds.filter(c=>c.h>.6&&c.h<1.45&&c.r>.4);
    const list=[];
    for(const b of shrubs){
      const d=gap(b,start);if(d>15||d<1.5||gap(b,from)<4.4)continue;
      // Not right past her nose.
      const ux=(b.x-start.x)/d,uz=(b.z-start.z)/d,along=clamp((from.x-start.x)*ux+(from.z-start.z)*uz,0,d),off=hypot(from.x-start.x-ux*along,from.z-start.z-uz*along);
      list.push({b,cost:d-.35*min(12,gap(b,from))+(along>.4&&off<1.7?9:0)})
    }
    list.sort((p,q)=>p.cost-q.cost);
    for(const {b} of list.slice(0,3)){const q=behind(b,from,{});if(nav.valid(q.x,q.z,.13)&&nav.path(start,[q]).length)return Object.assign(q,{b})}
    return null
  }
  const shady=c=>c.perch.y<.1;          // He lives under a car: there is a lid on his fright.
  const high=c=>c.place!=='ground';

  // ---- The bark. Gives back whom it has frightened first, or null.
  function bark(from){
    let first=null,n=0;
    for(const c of cats){
      if(c.gone||gap(c,from)>near)continue;
      if(busy(c)){c.jolt=.8;continue}
      const now=step(c),f=c.fr;
      if(now){
        f.quiet=0;f.from={x:from.x,z:from.z};
        // One who is in the air or on the run hears nothing else.
        if(now==='fly'||now==='mend')continue;
        if(now==='hide'){if(f.level||!further(c,f))f.duck=1.1;else if(!first)first=c;continue}
      }
      begin(c,from,n++);if(!first)first=c
    }
    if(first)hot=first;
    return first
  }
  function begin(c,from,n=0){
    c.stroll=c.guest=c.wash=c.purr=c.nose=c.box=c.snug=c.look=0;c.alert=null;c.mew=0;
    const f=c.fr={from:{x:from.x,z:from.z},step:'fly',level:0,quiet:0,duck:0,to:null,sorry:false,late:.05*n,act:null};
    Object.assign(c,face);f.act=c.act=flee(c,f)
  }
  // The second bark: that was not far enough.
  function further(c,f){
    const to=shady(c)&&high(c)?null:bush(high(c)&&!f.to?c.ground:c,f.from);
    if(!to||f.to&&to.b===f.to.b)return false;
    if(f.to)c.place='ground';
    f.level=1;f.step='fly';f.next=to;f.act=c.act=flee(c,f);return true
  }

  function* flee(c,f){
    c.speed=0;
    // Out of the middle of a leap he comes down first.
    if(c.leap>0&&c.y>floorY+.05){
      const {x,y,z}=c,g=c.ground;yield* pause(.1+.1*max(.5,y),u=>{c.x=x+(g.x-x)*u;c.z=z+(g.z-z)*u;c.y=y+(floorY-y)*u*u});
      c.y=floorY;c.place='ground'
    }
    c.leap=c.arch=0;
    const low=shady(c)&&high(c),up=high(c);
    for(let t=0;t<f.late;)t+=yield;
    // Where he runs to. Up on his roof he has a place of his own; whoever stands on the ground takes
    // that one or a bush, whichever is nearer and not beside her.
    let to=f.next||null;f.next=null;
    if(!to&&!up){
      const home=gap(c,c.ground),b=bush(c,f.from);
      if(b&&(home>gap(c,b)-1||gap(c.ground,f.from)<2.6||home>7))to=b
    }
    f.to=to;
    const goal=to||(up?c.safe:c.ground),h0=c.heading,h1=atan2(goal.x-c.x,goal.z-c.z)||0,rise=low?.07:f.level?.26:.44;
    // Up in the air, there he hangs, and turns round.
    emit('cat-yikes',{x:c.x,y:c.y,z:c.z,id:c.id,low,again:f.level});
    c.pose=low?'crouch':'stand';c.crest=1;c.wide=1;let bonk=false;
    // `slow`: the lens is on its way to him, see glimpse() in friends.js. So long he stays up there.
    const T=f.level?.42:f.slow?1.05:.6,top=1-.24/T;
    yield* pause(T,(u,dt)=>{
      c.up=rise*(u*T<.15?sin(u*T/.15*PI/2):u<top?1+.03*sin(u*T*54):1-((u-top)/(1-top))**2);
      c.zap=low?0:u<1-.09/T?1:0;c.mouth=.55*bump(u,0,.7);c.droop=low?1:0;
      if(!low)c.heading=h0+turn(h0,h1)*go(u*T,T-.36,T-.03);
      if(low&&!bonk&&u>.2){bonk=true;emit('cat-bonk',{x:c.x,y:.5,z:c.z})}
    });
    c.up=c.zap=c.mouth=0;emit('cat-thud',{x:c.x,y:c.y,z:c.z});
    if(!low){
      if(!f.level)yield* pause(.32,(u,dt)=>{c.arch=1;c.turn=clamp(turn(c.heading,atan2(f.from.x-c.x,f.from.z-c.z)),-1.1,1.1);c.droop=.6});
      // The legs are off already, the cat is not.
      c.arch=c.turn=0;c.droop=1;emit('cat-scamper',{x:c.x,y:c.y,z:c.z});
      yield* pause(.34,(u,dt)=>{c.speed=3.3;c.up=.025*abs(sin(u*24));c.heading+=turn(c.heading,h1)*ease(dt,16)})
    }
    c.up=0;c.place='safe';
    if(up&&!to)yield* bolt(c,c.safe,c.safe.y);
    else{
      if(up){yield* bolt(c,c.ground,floorY);c.place='safe'}
      c.pose='stand';yield* run(c,to||c.ground,4.1,.16);
      if(to){emit('cat-skid',{x:c.x,y:c.y,z:c.z});yield* pause(.16,(u,dt)=>still(c,dt))}else yield* bolt(c,c.safe,c.safe.y)
    }
    c.speed=0;c.place='safe';
    yield* hide(c,f);yield* home(c,f)
  }
  // Like hop() in friends.js, only without a second thought.
  function* bolt(c,p,y){
    const x=c.x,z=c.z,y0=c.y,far=hypot(p.x-x,p.z-z),flat=abs(y-y0)<.05,T=flat?far/3:.26+.1*max(far,abs(y-y0)),h=atan2(p.x-x,p.z-z);
    if(far<.02&&flat)return;
    const low=shady(c)&&flat;c.pose=low?'crouch':'stand';
    yield* pause(T,(u,dt)=>{
      // Under the car he goes backwards: his eyes stay on the noise.
      if(!low)c.heading+=turn(c.heading,h)*ease(dt,16);
      c.x=x+(p.x-x)*u;c.z=z+(p.z-z)*u;c.y=flat?y:y0+(y-y0)*u+4*(y>y0?max(.25,y-y0+.3)*.5:.22)*u*(1-u);
      c.leap=flat?0:sin(PI*u)**.5;c.speed=flat?low?1.4:3:0
    });
    c.leap=c.speed=0;c.x=p.x;c.z=p.z;c.y=y
  }

  // ---- Two eyes. They come up, look to the left, look to the right, and are gone again.
  function* hide(c,f){
    f.step='hide';f.quiet=0;const low=shady(c)&&!f.to,n=cats.indexOf(c),w=waits[c.known?0:1],wait=w[0]+(n*2.3+f.level*1.7)%w[1],P=2.9;
    c.pose='crouch';c.crest=.5;const q={x:c.x,z:c.z},p={},side=n%2?1:-1;let out=0;
    for(let t=0;f.quiet<wait||out>.5;){
      const dt=yield;t+=dt;f.quiet+=dt;f.duck=max(0,f.duck-dt);
      const u=t%P,see=f.duck>0?0:hold(u,.7,P-.12,.28,.1);
      out+=(see-out)*ease(dt,see>out?9:22);
      c.crest+=((f.duck>0?1:.25)-c.crest)*ease(dt,5);
      c.wide=out;c.droop=1-out;c.nod=mix(-.5,f.to?.05:.32,out);c.turn=.5*sin((u-.7)*2.7)*out*(u<2?1:.15);c.look=out>.6?1:0;
      c.dark+=((low?.96:f.to?.45*(1-out):0)-c.dark)*ease(dt,6);
      if(f.to){
        // The bush always stands between him and her: when she walks round it, so does he.
        const b=f.to.b,d={x:b.x-dog.x,z:b.z-dog.z},l=hypot(d.x,d.z)||1,ux=d.x/l,uz=d.z/l,r=b.r+.3;
        const a=atan2(c.x-b.x,c.z-b.z),want=atan2(ux,uz)+side*mix(.1,1.32,out),k=a+clamp(turn(a,want),-3*dt,3*dt);
        p.x=b.x+sin(k)*r;p.z=b.z+cos(k)*r;
        if(l>.9&&nav.valid(p.x,p.z,.1)){const v=hypot(p.x-c.x,p.z-c.z)/max(dt,.004);c.x=p.x;c.z=p.z;c.speed+=(min(1,v)-c.speed)*ease(dt,10)}else still(c,dt);
        turnTo(c,dog,dt,9)
      }else{c.speed=0;turnTo(c,dog,dt,8);c.x=q.x;c.z=q.z}
    }
    c.speed=c.turn=c.look=0
  }

  // The side of Lili where he will sit, as an angle; null: no room at all.
  function place(c,r){
    // The lens leans towards the girl: on her side he is in the middle of the picture.
    const e=walk.glance,near2=!walk.away(girl)&&gap(girl,dog)<5?girl:c,own=atan2(near2.x-dog.x,near2.z-dog.z),ahead=e&&(e.x||e.z)?atan2(-e.x,-e.z):own,s=turn(ahead,own)<0?-1:1;
    for(const w of [.52,-.52,.75,-.75,.2,1.15,-1.15,1.7,-1.7,2.4,-2.4,PI]){
      const a=ahead+w*s,q={x:dog.x+sin(a)*r,z:dog.z+cos(a)*r};
      if(nav.valid(q.x,q.z,.2)&&nav.clear(dog,q)&&(walk.away(girl)||gap(girl,q)>.6))return a
    }
    return null
  }
  // ---- Back again, very upright. Who? Me? I only wanted to look at that bush.
  function* home(c,f){
    f.step='home';Object.assign(c,{crest:0,wide:0,droop:.25,nod:.18,dark:0,duck:0});
    if(c.known&&gap(c,dog)<13&&!shady(c)||c.known&&f.to&&gap(c,dog)<13){
      c.pose='stand';if(!f.to){yield* hop(c,c.ground,floorY)}
      c.place='ground';c.pose='stand';
      // Near her, but not to her.
      // On the far side of the lens, a little to one side: there one sees his back at once.
      const r=1.6,to={x:0,z:0};let way=none,plan=0,a=place(c,r);
      for(let t=0;a!==null&&t<9;){
        const dt=yield;t+=dt;to.x=dog.x+sin(a)*r;to.z=dog.z+cos(a)*r;if(gap(c,to)<.16)break;
        if((plan-=dt)<=0||!way.length){
          plan=.9;if(!nav.valid(to.x,to.z,.16)){a=place(c,r);if(a===null)break;to.x=dog.x+sin(a)*r;to.z=dog.z+cos(a)*r}
          way=nav.path(c,[to]);if(!way.length)break
        }
        if(stride(c,around(c,way[0]),1.25,dt,.13)||gap(c,way[0])<.14)way.shift()
      }
      yield* sulk(c,f,15);
      // She has said that she is sorry, or he has simply forgotten it.
      if(gap(c,dog)<5){c.pose='stand';yield* pause(.5,(u,dt)=>turnTo(c,dog,dt,7));c.pose='sit';c.look=c.purr=1;if(!f.sorry)emit('love',{x:c.x,y:.2,z:c.z});yield* pause(1.6,(u,dt)=>turnTo(c,dog,dt,5));c.look=c.purr=0;c.fr=null;Object.assign(c,face);yield* visit(c);return}
      c.pose='stretch';yield* pause(1);c.fr=null;Object.assign(c,face);yield* back(c,'perch');return
    }
    c.pose='stand';
    if(f.to){c.place='ground';yield* back(c,'perch')}
    else{
      if(shady(c))c.pose='crouch';
      if(abs(c.perch.y-c.y)>.05)yield* hop(c,c.perch,c.perch.y);
      else for(let t=0;t<9;){const dt=yield;t+=dt;if(stride(c,c.perch,.55,dt))break}
    }
    c.speed=0;c.place='perch';c.stroll=1;
    yield* sulk(c,f,7.5);
    c.stroll=0;Object.assign(c,face);c.pose=c.home
  }
  // His back to her, wherever she goes. Now and then a look over the shoulder: does she see it?
  function* sulk(c,f,seconds){
    f.step='sulk';f.since=time;c.speed=0;const low=shady(c)&&c.place!=='ground';let round=false,side=1;
    emit('cat-huff',{x:c.x,y:c.y,z:c.z,id:c.id,known:c.known,on:c.place==='ground'});
    for(let t=0;t<seconds&&!f.sorry&&gap(c,dog)<16;){
      const dt=yield;t+=dt;
      const away=atan2(c.x-dog.x,c.z-dog.z),d=turn(c.heading,away),u=t%3.6,peep=hold(u,1.7,2.65,.16,.09);
      if(abs(d)>(round?.12:.55))round=true;else round=false;
      c.pose=low?'crouch':round?'stand':'sit';c.speed=round?.3:0;
      if(round)c.heading+=clamp(d*6,-2.6,2.6)*dt;
      if(peep<.02)side=turn(c.heading,atan2(dog.x-c.x,dog.z-c.z))>0?1:-1;
      c.wag=1;c.droop=.42*(1-peep);c.shut=.42*(1-peep);c.nod=mix(.30,.06,peep);c.turn=side*1.15*peep-side*.35*hold(u,2.7,3.5,.1,.3)
    }
    c.speed=c.turn=0;c.wag=.3;c.shut=c.nod=c.droop=0;c.pose='sit'
  }

  // ---- «Прости!» One big wet lick from the nape over the crown, and one more.
  // `lead`: Lili is played here, or she is led by whoever plays the girl.
  function offers(lead,list){
    if(lead!==dog&&lead!==girl||walk.away(dog)||walk.mess||walk.bag||dog.carry||walk.tom&&walk.tom.on||gap(dog,lead)>6)return list;
    for(const c of cats)if(!c.gone&&c.known&&step(c)==='sulk'&&c.place==='ground')
      list.push({id:'mend',label:'Помириться',icon:'cat-mend',at:c,range:4.6,bias:-16,hop:2,scene:k=>mend(c,k)});
    return list
  }
  function* mend(c,k){
    const f=c.fr;if(!mine(c)||f.step!=='sulk')return;
    f.step='mend';const act=f.act=c.act=(function*(){while(mending===c&&c.act===act)yield})();mending=c;let done=false;
    c.speed=0;c.pose='sit';
    try{
      k.lock(true,true,6,true);dog.goal=girl.goal=null;
      // Behind him, a little to one side, where there is room for her.
      const D=.72,H=c.heading,spots=[.32,-.32,0,.7,-.7,1.1,-1.1,1.6,-1.6,2.3,-2.3,PI].map(a=>({a,x:c.x-sin(H+a)*D,z:c.z-cos(H+a)*D})).filter(q=>nav.valid(q.x,q.z,.24)&&nav.valid(q.x-sin(H+q.a)*.3,q.z-cos(H+q.a)*.3,.2));
      if(!spots.length)return;
      const at=spots.slice().sort((p,q)=>gap(p,dog)+.5*abs(p.a)-gap(q,dog)-.5*abs(q.a))[0],aside={x:girl.x,z:girl.z};
      // The girl looks on, not in the middle of it.
      if(!walk.away(girl)&&gap(girl,c)<1.35)for(const a of [2.2,-2.2,1.6,-1.6,2.8]){const q={x:c.x-sin(H+at.a+a)*1.6,z:c.z-cos(H+at.a+a)*1.6};if(nav.valid(q.x,q.z,.27)){aside.x=q.x;aside.z=q.z;break}}
      const looks=dt=>{if(!walk.away(girl)&&k.go(girl,aside,2,dt,.15))k.face(girl,c,dt,5);c.wag=1;c.shut=.42;c.droop=.4;c.nod=.3;c.turn=0};
      let there=false;for(let t=0;t<5&&!there;){const dt=yield;t+=dt;looks(dt);there=k.go(dog,at,2.2,dt,.05)}
      if(gap(dog,at)>.4)return;
      k.lock(true,true,6);frame(c,1.4,dog,{y:.32,high:.74});
      dog.goal=null;Object.assign(mime,plain,{ay:.42,az:.55});dog.fun=mime;touch.to=null;let cue=0,w=1,lit=false;
      const T=6.4,X={x:c.x,z:c.z},Y={x:dog.x,z:dog.z},R=gap(c,dog),a0=atan2(X.x-dog.x,X.z-dog.z);
      const sounds=[[.12,()=>emit('cat-sorry',{x:dog.x,y:.6,z:dog.z})],[1.5,()=>emit('cat-lick',{x:c.x,y:.42,z:c.z})],[2.6,()=>emit('cat-lick',{x:c.x,y:.42,z:c.z})],[3.35,()=>emit('cat-shake',{x:c.x,y:.35,z:c.z})],[4.35,()=>emit('nose',{x:(c.x+dog.x)/2,z:(c.z+dog.z)/2,soft:true})],[4.75,()=>{emit('love',c);emit('purr',c)}]];
      yield* k.wait(T,(v,dt)=>{
        const t=v*T;looks(dt);k.face(dog,X,dt,12);k.rest(dog,dt);
        while(cue<sounds.length&&t>=sounds[cue][0])sounds[cue++][1]();
        let u=-1,last=0;for(const [a,d] of licks){if(t>=a&&t<a+d)u=(t-a)/d;if(t>=a+d)last=a+d}
        const on=u<0?0:sin(PI*u),sorry=hold(t,.05,1.2,.25,.3),lean=hold(t,.95,3.3,.35,.3),glad=go(t,4.0,4.5);
        // She: small and very sorry, a step nearer, and then with the whole tongue.
        if(t>.4&&!lit){lit=true;const l=lens();if(l&&l.yaw!==null)w=cos(a0)*sin(-l.yaw)-sin(a0)*cos(l.yaw)<0?-1:1}
        const in1=clamp(R-.47,0,.3)*go(t,.85,1.35)*(1-go(t,3.35,3.95))+clamp(R-.70,0,.12)*go(t,3.95,4.3),nx=Y.x+sin(a0)*in1,nz=Y.z+cos(a0)*in1;
        dog.pace=min(1.2,hypot(nx-dog.x,nz-dog.z)/max(dt,.004));dog.speed=dog.pace/2.42;dog.x=nx;dog.z=nz;
        // Where his crown is company.js has written into `mime` with the last picture.
        const {ax,ay,az}=mime;Object.assign(mime,plain);mime.k=min(go(t,0,.2),1-go(t,T-.25,T));mime.ax=ax;mime.ay=ay;mime.az=az;
        mime.bow=.55*sorry;mime.droop=.9*sorry+.3*lean;mime.hz=.3*sorry*sin(t*3);mime.hx=.16*sorry;mime.wag=t>.9?1:.25;mime.shut=.6*lean;
        mime.aim=lean;mime.tongue=lean*(u<0?.55:1);mime.lap=u<0?-.6:mix(-1,1,smooth(u*1.05));mime.mouth=.35*lean;mime.neck=.35*lean;
        mime.mouth=max(mime.mouth,.45*glad);mime.tongue=max(mime.tongue,.5*go(t,4.6,4.9));mime.hx+=.20*go(t,5.0,5.4);mime.shut=max(mime.shut,.75*go(t,5.1,5.4));mime.hz+=.16*w*go(t,5.0,5.5);
        // Nose to nose, on his height.
        const kiss=hold(t,4.1,4.95,.25);mime.aim=max(lean,kiss);touch.part=t>3.8?'nose':'crown';
        if(kiss>.02){touch.to=c;touch.dy=.01;touch.dz=0}
        else if(lean>.02){touch.to=c;touch.dy=u<0?-.02:mix(-.07,.075,u);touch.dz=u<0?0:mix(-.03,.03,u)}else touch.to=null;
        // He: not at all interested. Then squashed. Then combed the wrong way. And then, well.
        c.pose=t<3.95||t>5.5?'sit':'stand';
        c.turn=(-.8*hold(t,.15,1.15,.2,.2))*w;c.nod=mix(.3,-.55*on+.12,go(t,1.2,1.4))*(1-glad);c.shut=t<1.2?.42:t<3.25?1:0;c.droop=t<3.3?max(.4,on):0;c.tilt=.16*w*on;
        c.wide=hold(t,3.22,4.0,.06,.2);c.crest=.8*hold(t,1.6,3.9,.3,.3);c.twist=hold(t,3.36,3.95,.08,.1);c.wag=t<3.3?1:.6;
        // Round to her, nose to nose, and along her chest.
        const turnIn=go(t,3.95,4.4),rub=go(t,4.75,5.7),face1=atan2(dog.x-c.x,dog.z-c.z);
        if(t>3.95){
          // Out to the side of the lens, in under her chin, and there he sits, his face to us.
          const s=(.30*sin(PI*rub)+.20*rub)*w,q=.30*smooth(rub),x=X.x+cos(a0)*s-sin(a0)*q,z=X.z-sin(a0)*s-cos(a0)*q,v1=hypot(x-c.x,z-c.z)/max(dt,.004);
          if(nav.valid(x,z,.1)){c.x=x;c.z=z}c.speed=max(min(1,v1),.35*bump(t,3.95,4.4));
          c.heading+=turn(c.heading,rub>0?a0+PI+w*mix(-.75,-1.15,rub):face1)*ease(dt,turnIn<1?11:7)
        }
        c.nose=hold(t,4.25,4.8,.15);c.purr=t>4.6?1:0;c.look=t>4?1:0;c.snug=-.8*w*go(t,5.55,5.9);if(t>4.6){c.shut=0;c.nod=.1}
      });
      done=true
    }finally{
      touch.to=null;if(dog.fun===mime)dog.fun=null;if(mending===c)mending=null;
      if(c.act===act||c.act===null){Object.assign(c,face);c.speed=c.snug=c.nose=c.turn=c.look=0;c.pose='sit';c.fr=null;c.y=floorY;c.act=done?visit(c):f&&!f.sorry?again(c,f):visit(c)}
    }
  }
  // Called off half way: he goes on sulking.
  function again(c,f){f.step='sulk';c.fr=f;const act=f.act=(function*(){yield* sulk(c,f,9);c.fr=null;Object.assign(c,face);yield* back(c,'perch')})();return act}
  // On another screen she has made it up with him: he need not be cross here either.
  function soothe(x,z){for(const c of cats)if(step(c)==='sulk'&&hypot(c.x-x,c.z-z)<3)c.fr.sorry=true}

  function tick(dt){
    time+=dt;
    for(const c of cats){
      if(c.fr){if(!mine(c)){c.fr=null;Object.assign(c,face);c.arch=0}}
      // In the middle of a scene: only a start, nothing else.
      else if(c.jolt>0){c.jolt=max(0,c.jolt-dt);const k=min(1,c.jolt*4);c.crest=k;c.wide=k}
    }
  }
  // `fresh`: whom the last bark has frightened, for whoever wants to look at him. Only once.
  return {bark,tick,offers,soothe,step,contact:()=>mending&&touch.to?touch:null,fresh(){const c=hot;hot=null;return c}}
}

// ---- The heroes among the cats do not run: one hop with a tail like a brush, and a look. Lili
// puts her head to one side: what have I done? These are pictures only, see films-calm.js;
// every screen starts them by itself, nobody has to be told.
export function makeAlarm(walk){
  const {dog}=walk,rested={},all=['girl','dog','cat','red'];let last=-9;
  const film=(kind,h,x=0)=>{const a=walk.antics;if(a&&!a.acting(h))a.hear(kinds.indexOf(kind),all.indexOf(h),9,x)};
  return (scared,known)=>{
    const t=walk.time,scene=walk.busy()||walk.games&&walk.games.busy();
    const pets=[[walk.skin||'cat',walk.cat,walk.tom]].concat(walk.mate?[[walk.skin==='red'?'cat':'red',walk.mate,walk.mate]]:none);
    for(const [h,a,j] of pets){
      if(!a||!j||!j.out||j.on||j.den||j.arc||a.air||a.perch||a.low||a.y>1||a.pace>1.6||a.fun||gap(a,dog)>near-1||rested[h]>t||walk.games&&walk.games.has(a)||scene&&a===walk.cat)continue;
      rested[h]=t+14;film('yikes',h,clamp(turn(a.heading,atan2(dog.x-a.x,dog.z-a.z)),-2.6,2.6))
    }
    const kitten=walk.games&&walk.games.find('kitten');if(kitten&&kitten.bark)kitten.bark(dog);
    if(scared&&t-last>3.5&&!scene&&!dog.fun&&!dog.air&&dog.pace<.4){last=t;film('puzzled','dog',clamp(turn(dog.heading,atan2(scared.x-dog.x,scared.z-dog.z)),-.9,.9))}
  }
}
