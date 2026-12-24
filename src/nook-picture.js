import {go,bump,hold,mix,way,sin,cos,max,min,abs,PI,clamp,achoo} from './nook-acts.js';
import {joint,fresh} from './nook-things.js';

// The paper flowers on the wall of the corridor smell so good. A sniff, a-a-achoo, and the picture
// jumps off its nail and over the head: now he is the picture himself, with petals round the face.
// A picture does not move. Only when nobody comes too near it puts out its tongue.
const spots=[{x:7.43,z:1.20,h:0},{x:8.17,z:1.20,h:0}],nail={y:1.385,z:1.799};
const time={in:3.1,out:2.0},off=1.80,on=2.62;
const head={girl:1.17,dog:.72,cat:.48};
const kindOf=q=>q.girl?'girl':q.dog?'dog':'cat';

function pose(q,o,f){
  const {t,phase,time:c}=q,p=q.cats||{};let at=0,yaw=PI,sit=1,still=1;
  if(phase==='in'){
    // Up on tiptoe, the nose to the flower, and there it tickles.
    const up=hold(t,.10,1.98,.35,.14),sniff=hold(t,.55,1.42,.15),jolt=bump(t,1.76,2.02),hit=bump(t,on-.03,on+.34);
    at=way(t,[0,0],[.5,q.girl?.17:q.dog?.03:.09],[1.8,q.girl?.17:q.dog?.03:.09],[2.3,0]);yaw=PI*go(t,1.98,2.42);sit=go(t,2.25,2.6);still=go(t,2.75,3.05);
    if(q.girl){o.y+=.045*up;f.hx=-.24*up+.05*sin(t*17)*sniff;f.right=f.left=up;f.rx=-.17;f.lx=.17;f.ry=f.ly=1.18;f.rz=f.lz=.42;f.shut=.8*sniff}
    else{f.hands=up;f.rear=up;f.hh=q.dog?.86:.60;f.hd=q.dog?.50:.42;f.hx=-.38*up+.06*sin(t*19)*sniff;f.shut=.8*sniff;f.wag=up;p.perk=.5*up}
    if(t>1.36&&t<2.2)achoo(q.h,t-1.40,o,f);o.f-=.10*jolt;
    // What was that? And bonk.
    f.wide=max(.9*hold(t,2.05,on,.1,.04),.8*hold(t,on+.1,3.05,.1,.25));f.hx+=-.35*hold(t,2.3,on,.12,.05)+.22*hit;f.squash-=.4*hit;o.pace=.55*hold(t,1.95,2.42,.1)
  }else if(phase==='out'){
    sit=1-go(t,.1,.5);still=0;f.hx=.30*hold(t,.02,.42,.12,.15)-.25*hold(t,.5,1.05,.2);f.neck=-.6*hold(t,.02,.4,.12,.15);f.squash=-.25*hold(t,.05,.36,.1);
    f.twist=t>1.05?clamp((t-1.05)/.75,0,.999):0;if(q.girl){f.twist=0;f.laugh=.8*hold(t,.7,1.9,.2,.15)}else f.wag=1
  }
  const inside=phase==='stay',k=inside?q.peek:0,shy=q.near;
  if(inside||still>0){
    // Noble: half to the side, the chin up. Then nobody looks, blink, blep.
    const u=(c*.155+(q.slot?.5:0))%1,joke=inside?hold(u,.50,.94,.06,.05)*(1-shy)*(1-k):0,calm=still*(1-joke)*(1-k);
    f.hy+=calm*(q.slot?-.42:.42)*(1-.6*shy);f.hx-=.17*calm;f.shut=max(f.shut,.95*(bump(u,.20,.235)+bump(u,.46,.485))*calm*(1-shy));f.wide=max(f.wide,.75*shy*calm,.4*k);
    f.hz+=joke*.30*sin(c*2.6)+.26*k*sin(c*3.4);f.mouth=max(f.mouth,.55*joke,.5*k);if(!q.girl)f.tongue=max(joke,.7*k);else f.laugh=max(f.laugh,.55*joke,.9*k);f.puff=.35*shy*calm;
    // Too near: he holds his breath, and it nearly bursts out of him.
    f.hz+=.03*sin(c*31)*shy*calm;o.yaw+=.12*sin(c*14)*(inside?q.stir:0);o.side+=.04*q.wig;o.y+=.06*sin(PI*q.knock)
  }
  if(q.girl){if(inside||phase==='in'&&t>on||phase==='out'&&t<.4){const h=phase==='in'?go(t,on,2.95):phase==='out'?1-go(t,.12,.4):1;f.right=f.left=max(f.right,h);f.rx=-.36;f.lx=.36;f.ry=f.ly=1.02+.10*sin(PI*q.knock);f.rz=f.lz=.13}}
  else{f.sit=max(f.sit,sit);if(sit>.5&&inside)q.tail=[-1.1,0,(.5*sin(c*(q.dog?7:2))*(1-shy)+.3*q.wig)]}
  // 0 on the nail, 1 round the neck.
  q.off=phase==='in'?t:phase==='out'?-t:9;o.f+=at;o.yaw+=yaw;o.pitch+=0
}

// ---- The two pictures nearest to the nursery, out of the one batch of the corridor
const room={x:5.6875,z:.925},middle=[1.74,2.48],deep=.843;
function gallery(kit){
  const T=kit.T,at=middle.map(x=>kit.loose('passage',[x-.302,1.03,.775],[x+.302,1.74,.906])),P=new T.Vector3(),E=new T.Euler(0,0,0,'YXZ'),A=new T.Matrix4(),e=new T.Euler();
  const s=[0,1].map(()=>({swing:0,v:0,roll:0,rv:0,on:false,was:0,x:0,y:0,z:0,yaw:0}));let busy=false;
  function set(i,x,y,z,yaw,pitch,roll,size){at[i].makeRotationFromEuler(e.set(pitch,yaw,roll,'YXZ')).scale(P.set(size,size,size));at[i].setPosition(x-room.x,y,z-room.z);at[i].multiply(A.makeTranslation(-middle[i],-nail.y,-deep))}
  function update(list,dt,time){
    if(!list.length&&!busy)return;let any=false;
    for(let i=0;i<2;i++){
      const q=list.filter(q=>q.slot===i)[0],w=s[i],X=spots[i].x,Z=room.z+deep;let k=0,drop=0;
      if(q&&q.model){
        if(q.phase==='in'){k=go(q.off,off,2.36);drop=clamp((q.off-2.44)/(on-2.44),0,1);drop*=drop}
        else if(q.phase==='out'){k=1-go(-q.off,.40,.86);drop=1-go(-q.off,.08,.34)}
        else k=drop=1
      }
      if(k>0){
        // Over the head flat, like a collar; there it tips upright and the face looks out.
        fresh(q.model);const h=joint(q.model,'Head'),g=q.girl?1:0,D=q.dog?1:0;h.updateWorldMatrix(true,false);h.localToWorld(P.set(0,g?.02:D?.045:.03,g?-.02:D?-.055:-.035));E.setFromRotationMatrix(h.matrixWorld);
        const over=(head[kindOf(q)]+.40)*(q.phase==='stay'?1:1);
        w.x=P.x;w.z=P.z;w.y=P.y;w.yaw=Math.atan2(sin(E.y-PI),cos(E.y-PI))*.55;
        // It hangs loose: every shake of the head and every wriggle makes it swing.
        const want=.55*E.z+.5*q.wig+.30*sin(time*13)*q.stir;w.rv+=(want-w.roll)*130*dt-w.rv*7*dt;w.roll+=w.rv*dt;
        const y=mix(over+.10,w.y,drop),flat=(1-drop)*k,size=1+.14*drop;
        set(i,mix(X,w.x,k),mix(nail.y,y,k)+.34*sin(PI*k)*(k<1?1:0),mix(Z,mix(P.z+.04,w.z,drop),k),w.yaw*drop,-1.45*flat,w.roll*drop+(1-k)*k*4*.9*(q.phase==='in'?1:-1),size);
        w.swing=0;w.v=q.phase==='out'?4.4:0;w.on=true;any=true;if(drop>=1&&w.was<1&&q.phase==='in')kit.noise('frame-knock',w.x,w.y,w.z,1,'puffs');w.was=drop
      }else if(w.on){
        // Back on the nail, crooked; it swings till it hangs straight.
        if(w.was<9){w.was=9;w.swing=.05;w.roll=w.rv=0;kit.noise('frame-knock',X,nail.y,Z,.8)}
        w.v+=-w.swing*95*dt-w.v*2.6*dt;w.swing+=w.v*dt;const a=w.swing;
        if(abs(a)<.004&&abs(w.v)<.03){w.on=false;w.was=0;at[i].identity()}
        else{any=true;set(i,X-.30*sin(a)*-1,nail.y+.30*(1-cos(a)),Z-.004,0,0,a,1)}
      }
    }
    busy=any
  }
  function reset(){busy=false;for(let i=0;i<2;i++){Object.assign(s[i],{swing:0,v:0,roll:0,rv:0,on:false,was:0});at[i].identity()}}
  return {update,reset}
}

export const picture={
  id:'picture',room:'passage',label:'Я картина!',icon:'nook-picture',time,spots,near:.8,
  finger:[[7.43,1.385,1.78,.30],[8.17,1.385,1.78,.30],[8.91,1.385,1.78,.26]],
  finders:[[-.30,-.56],[-.30,.58],[-.72,-.16]],
  look:[[7.05,.45],[7.85,.42],[6.85,1.0],[8.95,.75]],
  grab:q=>[-.20,-.20,q.girl?.92:q.dog?.42:.30],pose,
  shot(q,wide){
    const k=q.crowd,m=(a,b)=>a+(b-a)*k,h=head[kindOf(q)],u=q.phase==='in'?1-go(q.t,1.95,2.5):q.phase==='out'?go(q.t,.35,.8):0,s=q.slot?1:0,two=q.two?1:0,x=q.slot?mix(8.14,7.85,two):mix(7.45,7.72,two);
    const y=mix(h*.86+.10,.94,u)+(q.two&&q.mate==='girl'&&!q.girl?.22:0),b=1-.10*k;
    return wide?[mix(7.24,7.40,s),mix(h*.62+.52,1.12,u)*b+.12*k,m(-.62,-.86),x-.06*k,m(y,y*.94+.03),1.20,mix(q.girl?38:35,51,u)+7*k+8*two]
      :[mix(7.24,7.40,s),mix(h*.62+.52,1.15,u)*b+.12*k,m(-.70,-.90),x-.04*k,m(y,y*.94+.03),1.20,min(74,mix(q.girl?46:44,58,u)+7*k+12*two)]
  },
  prop:gallery,
  cues:h=>[['in',.55,'snuffle',.7],['in',1.0,'snuffle',.6],['in',1.78,'sneeze',1,'fluff'],['in',2.75,h==='girl'?'giggle':'oof',.4],['out',.15,'rub',.5]]
};
