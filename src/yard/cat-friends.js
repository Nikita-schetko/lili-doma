import {floorY} from './layout.js';
import {turn,clamp} from '../navigation.js';
import {plain} from './antics.js';

// The played cat makes friends himself: noses, a rub, a game of paws, a big wet lick
// of a dog. Little films like those of Lili in friends.js, which lends its own steps
// here. No polygons: the hero acts through `cat.fun` (see `plain` in antics.js), the
// neighbours through the numbers they always have.
const {PI,sin,cos,abs,min,max,hypot,atan2}=Math;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const ease=(dt,k)=>1-Math.exp(-dt*k);
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const ramp=(t,a,b)=>smooth((t-a)/(b-a));
const bump=(t,a,b)=>t<=a||t>=b?0:sin(PI*(t-a)/(b-a));
const hold=(t,a,b,e=.18,f=e)=>ramp(t,a,a+e)*(1-ramp(t,b-f,b));
const mix=(a,b,t)=>a+(b-a)*t;
const curve=(u,a,b,c,d)=>{const v=1-u;return v*v*v*a+3*v*v*u*b+3*v*u*u*c+u*u*u*d};
// How far apart two bodies stand when the noses touch: his own neck, stretched, and
// what the other one adds (nose out, see `reach` in dogs.js).
const own=.36;
const muzzle={cat:.28,puf:.28,bonya:.47,baton:.43,borya:.41,graf:.66,vjuga:.61};
// Those whose chin is higher than his back.
const tall=new Set(['graf','vjuga']);
const run=2.42;

export function makeCatFriends(s){
  const {walk,nav,dogs,random,emit,face,stride,still,voice,friend,take,giveWay,frame,lens,hop,lay,follow}=s,{girl,dog,cat}=walk;
  // Whom he is with, and what his nose or his paw is after: company.js knows where that is.
  let host=null,aim=null,posts=null,last='';
  const mime={},touch={body:cat,to:null,part:'nose',paw:false};
  const free=(q,r=.16)=>nav.valid(q.x,q.z,r);
  const act=o=>Object.assign(mime,o);
  const reach=(to,part='nose',paw=false)=>{aim=to;touch.to=to;touch.part=part;touch.paw=paw};
  // On his own feet, with a place that is really there.
  function put(a,x,z,dt,h,k=9){
    const v=hypot(x-a.x,z-a.z)/max(dt,.004);
    if(free({x,z},.13)){a.x=x;a.z=z}
    if(h!==undefined)a.heading+=turn(a.heading,h)*ease(dt,k);
    if(a===cat){cat.pace=min(v,3.4);cat.speed=min(1,v/run)}else a.speed+=(min(v,3.4)-a.speed)*ease(dt,14)
  }
  // The person at the other end of the lead: not between the two of them, and not in front of the lens.
  function clear(m,c,r,dt){
    giveWay(m,c,r,dt);
    const l=lens();if(!l||l.yaw===null)return;
    const dx=sin(-l.yaw),dz=cos(-l.yaw),x=m.x-c.x,z=m.z-c.z,t=x*dx+z*dz,o=x*dz-z*dx,w=1.15;
    if(t<.1||t>l.far+.4||abs(o)>w)return;
    const v=(o<0?-1:1)*min(1.1*dt,w-abs(o));nav.move(m,dz*v,-dx*v,.2);m.speed=.5
  }
  const stop=a=>{if(a===cat)cat.pace=cat.speed=0;else a.speed=0};

  // ---- The others look on from outside the picture
  function seats(c,q){
    posts=[];
    for(const a of [girl,dog]){
      const l=gap(a,c),far=l>1.75&&l<4&&gap(a,q)>1.3;
      let best=far?{x:a.x,z:a.z}:null;
      const h=atan2(a.x-c.x,a.z-c.z);
      if(!far)for(const r of [2.05,2.4,1.75])for(const k of [0,.4,-.4,.8,-.8,1.3,-1.3,1.9,-1.9,2.6]){
        const p={x:c.x+sin(h+k)*r,z:c.z+cos(h+k)*r};
        if(!best&&free(p,.28)&&gap(p,q)>1.2&&posts.every(o=>gap(o.p,p)>.75)&&dogs.every(d=>gap(d,p)>.6&&(!d.master||gap(d.master,p)>.6)))best=p
      }
      posts.push({a,p:best||{x:a.x,z:a.z}})
    }
  }
  function crowd(k,dt){
    const at=host||cat;
    for(const {a,p} of posts||[])if(!walk.away(a)&&k.go(a,p,2.2,dt,.16))k.face(a,at,dt,5)
  }
  // Where he stands: on his own side if there is room, never behind the other one's person.
  function spot(g,far,m){
    const first=atan2(cat.x-g.x,cat.z-g.z);let best=null,cost=Infinity;
    for(let i=0;i<24;i++){
      const a=first+i*PI/12,dx=sin(a),dz=cos(a),q={x:g.x+dx*far,z:g.z+dz*far},c={x:g.x+dx*far/2,z:g.z+dz*far/2};
      if(!free(q,.21)||!nav.clear(q,{x:g.x+dx*.3,z:g.z+dz*.3}))continue;
      let n=abs(turn(first,a))+(nav.clear(cat,q)?0:.8);
      for(let j=0;j<8;j++)if(!free({x:c.x+sin(j*PI/4)*.75,z:c.z+cos(j*PI/4)*.75}))n+=.35;
      if(m&&hypot(c.x-m.x,c.z-m.z)<far/2+.45)n+=3;
      for(const d of dogs)if(d!==g.a&&(gap(d,c)<1.1||d.master&&d.master!==m&&gap(d.master,c)<.9))n+=2;
      if(n<cost){cost=n;best=q}
    }
    return best||{x:g.x+sin(first)*far,z:g.z+cos(first)*far}
  }
  function start(a){
    // Nobody is shy of him.
    if(a.kind==='dog')a.shy=0;
    host=a;aim=null;Object.assign(mime,plain);cat.fun=mime
  }
  function end(){host=aim=posts=null;touch.to=null;if(cat.fun===mime)cat.fun=null}

  // ---- Up to the other one. The stick may still change his mind here.
  function* gather(k,a,far,each){
    const g={x:a.x,z:a.z,a};if(a.kind==='cat'&&(a.place!=='ground'||a.leap))Object.assign(g,a.ground);
    start(a);k.lock(true,true,6,true,true);
    const m=a.master&&!a.master.sit?a.master:null,q=spot(g,far,m);seats({x:(g.x+q.x)/2,z:(g.z+q.z)/2},q);
    cat.goal=girl.goal=dog.goal=null;
    for(let t=0;t<9;){
      const dt=yield;t+=dt;crowd(k,dt);
      if(a.kind==='dog'){still(a,dt);if(!a.sleep)face(a,cat,dt,5);if(m)giveWay(m,{x:(a.x+q.x)/2,z:(a.z+q.z)/2},far/2+.62,dt)}
      each&&each(dt,g);
      if(k.go(cat,q,2.5,dt,.07))break
    }
    // A fence or somebody's feet: then not today.
    if(gap(cat,q)>.75){if(a.kind==='dog')a.hold=.5;return null}
    k.lock(true,true,6,false,true);cat.way=[];cat.goal=null;
    return g
  }
  // One timeline for a whole film, so that nothing jumps between two beats.
  // It fades in from whatever he was just doing; the last one fades out.
  function* film(k,T,each,cues=[],last=true){
    const was=Object.assign({},mime);let n=0;
    yield* k.wait(T,(u,dt)=>{
      const t=u*T,q=ramp(t,0,.2);crowd(k,dt);
      Object.assign(mime,plain).k=last?1-ramp(t,T-.22,T):1;each(t,dt);
      if(q<1)for(const key in was)mime[key]=mix(was[key],mime[key],q);
      while(n<cues.length&&t>=cues[n][0])cues[n++][1]()
    })
  }

  // From down in the grass: their faces, not their backs.
  const low={y:.3,high:.86},higher={y:.42,high:1.05},level=d=>tall.has(d.id)?higher:{y:.32,high:.88};
  // ---- With a cat
  // One up on a roof is called: he sits down below and says so.
  function* invite(c,k,far){
    const down=c.place==='ground'&&!c.leap;
    if(down){c.act=null;c.speed=c.go=0;c.pose='sit'}
    const g=yield* gather(k,c,far,dt=>{if(c.place==='ground'&&!c.leap&&!c.act){still(c,dt);face(c,cat,dt,5)}else c.look=1});
    if(!g)return false;
    // Up there she has to be in the picture as well.
    const high=!down&&c.y>.7;
    frame(down?c:{...g,kind:'cat',id:c.id},high?c.y>2?4:2.8:1.6,cat,high?null:low);const shot=lens();
    const up=dt=>{
      crowd(k,dt);if(c.place==='ground'&&!c.leap)face(c,cat,dt,6);k.face(cat,c,dt,9);
      act({k:min(1,mime.k+dt*5),sit:mime.sit+((down?0:c.leap?.25:1)-mime.sit)*ease(dt,7),wag:.5,wide:c.leap?.9:0,hx:-atan2(max(0,c.y+.25-.47),max(.4,gap(cat,c)))*.85})
    };
    // Nobody is caught in the middle of a leap.
    for(let t=0;c.leap&&t<3;){const dt=yield;t+=dt;up(dt)}
    c.act=null;c.stroll=c.guest=0;c.wash=0;c.look=1;
    if(c.place!=='ground'){
      emit('meow',{x:cat.x,z:cat.z});
      yield* k.wait(.85,(u,dt)=>{up(dt);mime.neck=.4*bump(u,0,1)});
      yield* hop(c,g,floorY,up);c.place='ground';c.speed=0;c.pose='crouch'
    }
    // The lens comes down to the grass.
    if(shot&&high)Object.assign(shot,{far:1.6,a:c},low);else if(shot)shot.a=c;
    if(!down)yield* k.wait(.2,(u,dt)=>up(dt));
    return true
  }
  // Nose to nose; then she slides along his side and both come up to the lens, shoulder
  // to shoulder. Cats say everything with their flanks.
  function* greet(c,k){
    if(!(yield* invite(c,k,1)))return;
    const h0=atan2(c.x-cat.x,c.z-cat.z),fx=sin(h0),fz=cos(h0),H={x:cat.x,z:cat.z},C={x:c.x,z:c.z},D=gap(H,C),near=own+muzzle.cat;
    // They meet a little nearer to where she was: he is the one who has come.
    const go=(D-near)*.6,back=D-near-go,N={x:H.x+fx*go,z:H.z+fz*go};
    // `p` points to the side of the lens, if there is room.
    let side=0,px=fz,pz=-fx,look=0;
    const choose=()=>{
      const l=lens(),q=l&&l.yaw!==null?-l.yaw:h0+PI/2;
      const room=k=>[[-.28,.44],[-.03,.44],[.2,.22],[-.2,.25]].every(([f,p])=>free({x:N.x+fx*f+fz*p*k,z:N.z+fz*f-fx*p*k}));
      side=abs(turn(q,h0+PI/2))<PI/2?1:-1;if(!room(side))side=room(-side)?-side:0;
      px*=side;pz*=side;look=side?h0+side*PI/2:h0;if(side)look+=clamp(turn(look,q),-.5,.5)
    };
    const a=[.5,.27],b=[-.26,.1];
    yield* film(k,6.3,(t,dt)=>{
      // Two brave little steps with a stop after each.
      const s=.5*ramp(t,.3,.66)+.5*ramp(t,.84,1.22),u=ramp(t,2.3,4.05)*.5+.5*clamp((t-2.3)/1.75,0,1),v=ramp(t,3.05,4.35),sat=ramp(t,4.4,4.85);
      if(t<2.3){
        put(cat,H.x+fx*go*s,H.z+fz*go*s,dt,h0,12);put(c,C.x-fx*back*s,C.z-fz*back*s,dt,h0+PI,12);
        if(t>1.25)stop(c)
      }else if(side){
        const f=curve(u,near,a[0],b[0],-.27),p=curve(u,0,a[1],b[1],.42),x=N.x+fx*f+px*p,z=N.z+fz*f+pz*p,l=hypot(x-c.x,z-c.z);
        put(c,x,z,dt,l>.002&&u<.97?atan2(x-c.x,z-c.z):look+side*.24,u<.97?12:7);
        const f1=curve(v,0,.15,.03,-.035),p1=curve(v,0,.02,.22,.43),x1=N.x+fx*f1+px*p1,z1=N.z+fz*f1+pz*p1,l1=hypot(x1-cat.x,z1-cat.z);
        put(cat,x1,z1,dt,l1>.002&&v<.9?atan2(x1-cat.x,z1-cat.z):v<=0?h0:look-side*.24,v<.9?9:7)
      }else{stop(cat);stop(c)}
      c.pose=t<.3||t>4.15?t<.3?'crouch':'sit':'stand';c.look=t<1.1||t>4.3?1:0;c.nose=hold(t,1,2.25,.2)>.3?1:0;c.wag=.6;
      c.purr=t>2.5?1:t>1.5&&t<1.95?.7:0;
      // Which side she is on: first the lens side, and in the end his other shoulder.
      const w=side||1,late=ramp(t,3,3.7);
      c.snug=-w*.9*ramp(t,4.5,5);
      const sniff=hold(t,.95,2.3,.28,.2);
      if(t>.95&&t<2.3)reach(c);else reach(null);
      act({wide:.9*hold(t,.05,.6,.1,.3),neck:-.35*hold(t,.02,.36,.1,.14)+.75*hold(t,.35,2.3,.3)+.02*sin(t*19)*sniff,aim:sniff,ax:0,ay:.3,az:own,
        shut:max(bump(t,1.5,2),ramp(t,4.75,5),hold(t,2.6,3.5)*.8),
        rub:w*.95*(1-late)*hold(t,2.3,3.7,.3)+w*.8*late*hold(t,3.1,4.5,.3),
        sit:sat,hz:-w*.3*ramp(t,4.6,5.05),hx:-.06*sat,wag:.4+.6*ramp(t,1.2,1.5),squash:-.25*bump(t,1.32,1.58)+.12*bump(t,4.8,5.15)})
    },[[1.27,()=>emit('nose',{x:(cat.x+c.x)/2,z:(cat.z+c.z)/2,soft:true})],[2.2,choose],[2.6,()=>emit('purr',c)],
      [4.8,()=>friend(c,true)]]);
    c.snug=0;c.pose='sit';last='greet';c.sated=6
  }
  // Paws in the air, once round each other, a leap right over her, and then both of them
  // wash as if nothing had ever happened.
  function* romp(c,k){
    if(!(yield* invite(c,k,.72)))return;
    k.lock(true,true,6,true,true);
    const h0=atan2(c.x-cat.x,c.z-cat.z),fx=sin(h0),fz=cos(h0),H={x:cat.x,z:cat.z},C={x:c.x,z:c.z},near=.6,s=(gap(H,C)-near)/2;
    yield* film(k,3.5,(t,dt)=>{
      const q=ramp(t,.1,.45);
      put(cat,H.x+fx*s*q,H.z+fz*s*q,dt,h0,12);put(c,C.x-fx*s*q,C.z-fz*s*q,dt,h0+PI,12);if(t>.5){stop(cat);stop(c)}
      const crouch=hold(t,.05,.62,.2),sit=ramp(t,.55,.8),his=max(bump(t,.82,1.12),bump(t,1.36,1.62)*.9,bump(t,1.7,1.94)),boop=hold(t,2.5,2.86,.07,.2);
      // She keeps her paw in the air. What has she got there? He has to have a look, and gets it on the nose.
      const curious=hold(t,1.98,2.68,.3,.08);
      c.pose=t<.6?'crouch':'sit';c.look=1;c.wag=1;c.box=max(bump(t,1.08,1.4),bump(t,1.56,1.8)*.9,.5*hold(t,1.94,2.6,.16,.1),boop);c.nose=0;
      if(t<1.96)reach(c,'nose',true);else reach(c,'paw');
      act({bow:.7*crouch,wag:1,sit,paw:his,px:-.03,py:.31,pz:.36,aim:.9*curious,ax:0,ay:.34,az:.34,wide:max(.5*crouch,.35*curious,ramp(t,2.56,2.62)*(1-ramp(t,3.15,3.45))),
        squash:-.45*bump(t,2.58,2.85)-.2*crouch+.15*bump(t,.6,.85),neck:.3*curious-.9*hold(t,2.66,3.3,.1,.3),hx:-.34*hold(t,2.66,3.2,.1,.3)+.1*his,hz:.1*sin(t*9)*sit*(1-ramp(t,1.8,2))+.3*curious*(1-boop)+.16*sin(t*24)*hold(t,2.7,3.2,.05,.3),mouth:.5*hold(t,.8,1.95,.2),droop:.7*hold(t,2.58,3.2,.08,.3)})
    },[[.95,()=>emit('puss-pat',c)],[1.24,()=>emit('puss-pat',cat)],[1.5,()=>emit('puss-pat',c)],[1.68,()=>emit('puss-pat',cat)],[1.82,()=>emit('puss-pat',c)],
      [2.58,()=>emit('puss-boop',{x:cat.x+sin(cat.heading)*.33,y:.36,z:cat.z+cos(cat.heading)*.33})]],false);
    c.box=0;reach(null);
    // ---- Round each other: who is chasing whom?
    const m={x:(cat.x+c.x)/2,z:(cat.z+c.z)/2},a0=atan2(cat.x-m.x,cat.z-m.z),r0=gap(cat,m);
    let R=0,way=random()<.5?1:-1;
    for(const r of [.64,.5])if(!R&&Array.from({length:16},(_,i)=>i*PI/8).every(a=>free({x:m.x+sin(a)*r,z:m.z+cos(a)*r},.17)))R=r;
    if(R){
      emit('puss-dash',cat);const l=lens();if(l)Object.assign(l,{far:2.35,high:1.1});
      const T=2.9;
      yield* film(k,T,(t,dt)=>{
        // Round, a skid, and back the other way: now it is his turn to run.
        const w=(PI*2*1.12*ramp(t,.05,1.75)-PI*2*.55*ramp(t,1.95,2.85))*way,r=mix(r0,R,ramp(t,.05,.4)),d=t<1.85?way:-way;
        const a=a0+w,v=t>.03&&t<1.8||t>1.95;
        put(cat,m.x+sin(a)*r,m.z+cos(a)*r,dt,v?a+d*PI/2:undefined,13);put(c,m.x-sin(a)*r,m.z-cos(a)*r,dt,v?a+PI+d*PI/2:undefined,13);
        c.pose='stand';c.look=0;c.wag=.5;
        act({wag:1,mouth:.55,squash:-.3*bump(t,1.72,2),wide:.4*hold(t,1.7,2.05,.1),droop:.35*hold(t,.2,1.7)})
      },[[1.95,()=>emit('puss-dash',c)]],false)
    }
    stop(cat);stop(c);
    // ---- Right over her back
    const h1=atan2(c.x-cat.x,c.z-cat.z),to={x:c.x+sin(h1)*.52,y:floorY,z:c.z+cos(h1)*.52};
    if(free(to,.2)&&nav.clear(cat,to)&&walk.tom&&!cat.air){
      c.pose='crouch';c.look=1;
      yield* k.wait(.24,(u,dt)=>{crowd(k,dt);k.face(cat,c,dt,16);face(c,cat,dt,8);act({k:1-smooth(u),squash:-.3*sin(PI*u)})});
      k.lock(true,true,6,false,true);act({k:0});emit('puss-dash',cat);
      walk.tom.leap(to,.5,.52);while(walk.tom.arc){const dt=yield;crowd(k,dt)}
      k.lock(true,true,6,true,true)
    }
    // ---- Nothing has happened at all
    const l=lens(),q=l&&l.yaw!==null?-l.yaw:h0+PI/2;if(l)Object.assign(l,{far:1.7},low);
    const line=atan2(cat.x-c.x,cat.z-c.z),w=turn(line,q)>0?1:-1,mine=q+clamp(turn(q,line),-.5,.5),hers=q+clamp(turn(q,line+PI),-.5,.5);
    yield* film(k,3.5,(t,dt)=>{
      cat.heading+=turn(cat.heading,mine)*ease(dt,7);c.heading+=turn(c.heading,hers)*ease(dt,7);stop(cat);stop(c);
      const wash=hold(t,.5,2.05,.3),peek=hold(t,2.1,2.75,.14,.2),glad=ramp(t,2.75,3);
      c.pose='sit';c.look=0;c.wash=t>.4&&t<2?1:0;c.turn=0;c.purr=t>2.7?1:0;c.snug=.7*peek*-w;
      const lick=.5+.5*sin(t*11);
      act({sit:ramp(t,.05,.45),paw:.9*wash,px:-.03,py:.4+.02*lick,pz:.2,tongue:.55*wash*lick,lap:mix(-.6,1,lick)*wash,hx:.38*wash-.12*wash*lick,hz:.12*wash,shut:max(.8*wash,glad),
        wide:.8*peek,hy:-w*.9*peek,wag:.3+.5*glad})
    },[[2.9,()=>{emit('love',c);emit('purr',c)}]]);
    c.wash=0;c.snug=0;c.sated=16;c.joy=2;c.played=true;last='romp'
  }

  // ---- With a dog
  // He blows himself up like a cat in a cartoon; the dog only wants to play. Then nose to
  // nose, one big wet lick over the whole head, and a good shake.
  function* meet(d,k){
    take(d);const big=tall.has(d.id),dozes=d.sleep>0,near=own+(dozes?.33:muzzle[d.id]),far=near+.42;
    if(!(yield* gather(k,d,far)))return;
    frame(d,big?2.15:1.75,cat,level(d));
    const m=d.master&&!d.master.sit?d.master:null;
    const h0=atan2(d.x-cat.x,d.z-cat.z),fx=sin(h0),fz=cos(h0),H={x:cat.x,z:cat.z},go=gap(cat,d)-near;
    const hopBack=free({x:H.x-fx*.16,z:H.z-fz*.16})?.16:0;let w=1;
    // Before a small dog he bows, or the tongue would end at his chin. In the end he stands
    // behind the small one: seen from the lens nobody hides anybody.
    const T=10,home=big?.57:.36+.3*muzzle[d.id],aside=big?.05:-.18,nod=big?0:d.id==='puf'||d.id==='bonya'?1:.7;
    yield* film(k,T,(t,dt)=>{
      still(d,dt);if(m){still(m,dt);face(m,d,dt,3);clear(m,{x:(d.x+cat.x)/2,z:(d.z+cat.z)/2},gap(m,d)<.7||gap(m,cat)<.8?near/2+.6:0,dt)}
      if(!dozes||t>.9)face(d,cat,dt,8);
      // One hop back, up on his toes and sideways, as big as a cat can be.
      const up=ramp(t,.42,.54)*(1-ramp(t,2.15,2.6)),side=ramp(t,.42,.7)*(1-ramp(t,2.3,2.75));
      const s=.45*ramp(t,2.75,3.1)+.55*ramp(t,3.3,3.75),b=hopBack*ramp(t,.42,.62)*(1-ramp(t,2.75,3.1))-(big?0:.045)*hold(t,4.4,5.9,.3);
      if(t<=7.7)put(cat,H.x+fx*(go*s-b),H.z+fz*(go*s-b),dt,h0+w*.34*side,12);
      // The dog: what is this? How nice! Let us play!
      if(dozes){d.sleep=t<.55?1:0;d.lie=t<1.1?1:0;d.sit=t>1.1?1:0}
      d.nose=t<.42&&!dozes||t>3.4&&t<5.5?1:0;d.sniff=big&&t>3.4&&t<4.5?.16:0;
      d.look=.6*w*hold(t,.75,1.35,.15);d.play=!dozes&&t>1.4&&t<2.75?1:0;d.wag=t>1.2?1:.4;
      d.lick=clamp((t-4.55)/1.05,0,1);if(d.lick>=1)d.lick=0;
      if(!dozes)d.sit=t>7.6?1:0;d.shake=.35*hold(t,6.6,7.3,.2);d.fond=hold(t,8.1,9.7,.3);
      const nose=hold(t,3.35,4.62,.35,.2),wet=ramp(t,4.78,5),stroke=ramp(t,4.75,5.3),dazed=hold(t,5.55,6.05,.1,.16),shake=clamp((t-6.05)/1.6,0,1);
      if(nose>.01)reach(d);else reach(null);
      act({arch:up*(1-.12*abs(sin(t*15))*hold(t,.5,1.4)),puff:max(up,ramp(t,.42,.54)*(1-ramp(t,2.5,3))),wide:max(hold(t,.36,2.2,.08,.4),dazed),squash:-.4*bump(t,.3,.44)+.18*bump(t,.44,.7)+.1*bump(t,.95,1.15)+.1*bump(t,1.25,1.45)-.3*bump(t,2.2,2.7)-.45*hold(t,4.8,5.6,.14,.2)+.15*bump(t,7.6,7.95),
        // Oh. He only wants to play. How embarrassing.
        hy:-w*.2*side-w*.55*hold(t,2.35,2.85,.15),bow:.5*nod*hold(t,4.45,5.75,.22,.3),neck:.8*hold(t,2.8,4.6,.35,.2)-(big?.5:.15)*hold(t,4.75,5.6,.12),aim:nose,ax:0,ay:big?.5:.34,az:own,
        shut:max(bump(t,3.95,4.3),hold(t,4.72,5.55,.08,.1),ramp(t,8.2,8.5)),hx:mix(big?.32:.55,big?-.42:.1,stroke)*hold(t,4.6,5.6,.14,.2)-.08*ramp(t,8.1,8.5),hz:.24*sin(t*7)*dazed+w*.16*ramp(t,8.2,8.6),
        droop:max(.75*up,hold(t,4.75,6.1,.1,.2)),mouth:.45*dazed,twist:shake>0&&shake<1?shake:0,sit:0,rub:-w*.9*hold(t,7.9,9.6,.4),wag:max(.2,ramp(t,3.7,4.2))});
      // And in the end he slips in under the big chin, or cheek to cheek with a small one, his
      // face to the lens.
      if(t>7.7){const u=ramp(t,7.7,8.5),x=H.x+fx*(go+(near-home)*u)+w*fz*aside*u,z=H.z+fz*(go+(near-home)*u)-w*fx*aside*u;put(cat,x,z,dt,h0+w*(big?.95:.6)*u,8)}
      if(wet)d.wag=1
    },[[.05,()=>{if(dozes)emit('snore',{x:d.x,z:d.z})}],
      // The lens has chosen its side by now, see shot() in friends.js.
      [.36,()=>{const l=lens();w=l&&l.yaw!==null?turn(h0,-l.yaw)>0?1:-1:1}],[.44,()=>emit('puss-arch',{x:cat.x,y:.42,z:cat.z})],[1.6,()=>{lay(d);voice(d,true)}],
      [3.78,()=>emit('nose',{x:(cat.x+d.x)/2,z:(cat.z+d.z)/2,soft:true})],[4.85,()=>emit('puss-lick',{x:cat.x+fx*.2,y:.62,z:cat.z+fz*.2})],[5.55,()=>emit('puss-wet',{x:cat.x+fx*.27,y:.6,z:cat.z+fz*.27})],
      [6.4,()=>emit('puss-shake',{x:cat.x,y:.42,z:cat.z})],[8.35,()=>friend(d,true)]]);
    calmDog(d);d.hold=2;d.sated=10;last='meet'
  }
  // Under the chin and back again. The big ones lay the chin on his head, the small
  // ones get a cheek and have to sit down.
  function* nuzzle(d,k){
    take(d);const big=tall.has(d.id),reachZ=muzzle[d.id];
    if(!(yield* gather(k,d,own+reachZ+.22)))return;
    d.sleep=d.lie=0;k.lock(true,true,6,true,true);
    lay(d);frame(d,big?2.15:1.75,cat,level(d));
    const m=d.master&&!d.master.sit?d.master:null;
    const h=atan2(cat.x-d.x,cat.z-d.z),fx=sin(h),fz=cos(h),D={x:d.x,z:d.z},H={x:cat.x,z:cat.z};
    // In front of his chest for the big ones, along the nose for the small ones.
    const z0=big?reachZ-.2:reachZ+.02,z1=reachZ*.9-.15,at=(f,p,w)=>({x:D.x+fx*f+w*fz*p,z:D.z+fz*f-w*fx*p});
    let w=0,facing=0;
    const front=[[z0,-.42],[z0,.42],[z0,0],[z0+.3,.4]],round=[[-.2,.45],[-.54,.13],[-.49,-.2],[z1,-.21]];
    const room=q=>(big?front:front.concat(round)).every(([f,p])=>free(at(f,p,q),.14));
    const f0=(H.x-D.x)*fx+(H.z-D.z)*fz;
    const T=7.2;
    yield* film(k,T,(t,dt)=>{
      // From here on the lens stays where it is, however he runs about.
      if(!w&&t>.28){const l=lens(),q=l&&l.yaw!==null?turn(h,-l.yaw):PI/2;w=q>0?1:-1;facing=clamp(q,big?-.9:-1.2,big?.9:1.2);if(!room(w))w=room(-w)?-w:0;if(!w)w=2;if(l)l.b={x:D.x+fx*.45,z:D.z+fz*.45}}
      still(d,dt);face(d,{x:D.x+fx,z:D.z+fz},dt,8);if(m){still(m,dt);face(m,d,dt,3);clear(m,D,1.1,dt)}
      const one=clamp((t-.35)/1.9,0,1),two=clamp((t-2.3)/1.95,0,1),sat=ramp(t,4.1,4.55);
      if(w&&w<2){
        // From the far side past the chin towards the lens. Then back to a big one's chest, or
        // once round the whole of a small one, flank along flank, and up beside him.
        let f,p;
        if(t<2.3){const u=.35*smooth(one)+.65*one;f=curve(u,f0,f0,z0,z0+.02);p=curve(u,0,-.55,-.4,.42)}
        else{const u=.35*smooth(two)+.65*two;f=big?curve(u,z0+.02,z0+.02,z0+.42,z0-.02):curve(u,z0+.02,-.5,-1.1,z1);p=big?curve(u,.42,.72,.42,.03):curve(u,.42,.85,-.55,-.21)}
        const q=at(f,p,w),l=hypot(q.x-cat.x,q.z-cat.z),moves=l>.0015&&two<.96;
        put(cat,q.x,q.z,dt,moves?atan2(q.x-cat.x,q.z-cat.z):h+facing,moves?11:6)
      }else stop(cat);
      const s=w===2||!w?1:w;
      d.wag=1;d.nose=t<.5?1:0;d.sniff=0;d.play=0;
      d.fond=max(hold(t,1,2.3,.3),ramp(t,3.1,3.5)*(1-ramp(t,5.5,5.7)),ramp(t,6.7,7));d.sit=!big&&t>1.9||t>4.4?1:0;d.look=.35*s*hold(t,1.2,2.4)-.3*s*hold(t,3,4.2);
      d.lick=clamp((t-5.65)/.95,0,1);if(d.lick>=1)d.lick=0;
      reach(null);
      act({wag:1,rub:-s*.95*hold(t,.8,2.3,.3)+s*.95*(big?hold(t,2.9,4.3,.3):-hold(t,2.4,3.1,.3)-ramp(t,3.5,4.1)),neck:big?-.35*hold(t,.8,4.2,.3):.2*hold(t,.8,4.2,.3),hx:big?-.18*sat:-.05*sat,shut:max(.9*hold(t,1,2.2),.9*hold(t,3.1,4.2),ramp(t,4.6,4.9)),
        sit:sat,hz:-s*.2*sat*(1-ramp(t,5.6,5.8)),squash:-.35*bump(t,5.85,6.4),droop:.7*hold(t,5.8,6.5,.12),mouth:.35*ramp(t,6.3,6.6)})
    },[[1.2,()=>emit('purr',d)],[4.6,()=>emit('love',d)],[5.95,()=>emit('puss-lick',{x:cat.x,y:.6,z:cat.z})]]);
    calmDog(d);d.joy=3;d.hold=2;d.sated=16;d.rubbed=true;last='nuzzle'
  }
  function calmDog(d){Object.assign(d,{nose:0,sniff:0,look:0,play:0,shake:0,lick:0,fond:0,sit:0,tug:0})}

  // Called off half way: everybody stands as he did before.
  function release(){
    const a=host;end();
    if(!a)return;
    if(cat.y<.3&&!cat.air)cat.y=cat.floor=floorY;
    if(a.kind==='dog')calmDog(a);else{a.box=a.snug=a.nose=0;a.speed=0}
  }
  const wrap=(scene,a)=>Object.assign(function*(k){let whole=false;try{yield* scene(a,k);whole=true}finally{release();if(whole&&(a.kind==='dog'||a.place==='ground'&&a.known))follow(a)}},{tom:true});
  return {greet:c=>wrap(greet,c),romp:c=>wrap(romp,c),meet:d=>wrap(meet,d),nuzzle:d=>wrap(nuzzle,d),release,
    host:()=>host,contact:()=>aim&&cat.fun===mime?touch:null,last:()=>last}
}
