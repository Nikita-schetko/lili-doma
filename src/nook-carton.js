import {go,bump,hold,mix,way,sin,cos,max,abs,PI,achoo} from './nook-acts.js';
import {carried,between} from './nook-a-kit.js';
import {carton as home} from './hall.js';

// The carton in the hall. Lili tosses it onto her head, walks into the wall and is sure that nobody
// can see her: her whole back half stands in the room and wags. The cats lift it with the nose and
// creep under: a carton that goes for a walk on four paws and drops flat when somebody looks. The
// girl puts it on and is a robot. Two eyes look out of the hole for the hands.
const x0=home.x,z0=2.6+home.z,spot={x:.52,z:z0,h:PI/2};
const time={in:h=>h==='girl'?2.7:h==='dog'?2.75:2.3,out:h=>h==='girl'?1.9:1.8};
// Which way they look while they are hidden: into the room, to the lens.
const heads={},face=1.98,aside=1.50,big=1.24;

// It is still in the air when they stand with it: up to where it wobbles, and down again.
function dog(q,o,f){
  const {t,phase,time:c}=q;let deep=-.02,side=0,yaw=aside;
  if(phase==='in'){
    // The nose under the edge, up with it, hop!, dark. Three steps: bonk. Round, and hush.
    const nose=hold(t,.05,.86,.25,.1),lift=go(t,.42,.8),blind=hold(t,1.28,1.72,.1,.05),bonk=bump(t,1.66,2.0);
    f.bow=.35*nose*(1-lift);f.aim=nose;f.ax=0;f.ay=mix(.035,.30,lift);f.az=.47+.04*lift;f.wag=1-hold(t,1.62,2.1,.05,.3);
    f.neck=.8*hold(t,.80,1.12,.1,.12)-.7*hold(t,1.2,1.42,.05,.15)-.5*bonk;f.hx=-.45*hold(t,.82,1.14,.08,.1);
    deep=way(t,[0,0],[.35,-.22],[.86,-.2],[1.28,-.2],[1.68,.17],[1.86,.02],[2.2,-.02]);
    f.squash=-.55*bump(t,1.19,1.46)-.35*bonk;o.pace=.75*blind+.6*hold(t,2.0,2.55,.1);o.roll+=.06*sin(t*24)*hold(t,1.24,1.6,.05,.2);
    f.sit=.6*hold(t,1.7,2.02,.08,.14);yaw=aside*go(t,2.0,2.6);
    q.box=go(t,.86,1.2);q.fly=.30*bump(t,.84,1.22);q.flip=2*PI*go(t,.86,1.2);q.tip=.34*lift*(1-q.box);q.jolt=.35*bonk+.14*bump(t,1.2,1.4)
  }else if(phase==='stay')q.box=1;
  else{
    // A shake of the head, off it flies. The nose is full of cardboard.
    const s=hold(t,.0,.5,.05,.12);f.hz=.42*sin(t*34)*s;f.hy=.35*sin(t*34+1)*s;q.box=1-go(t,.34,.78);q.fly=.42*bump(t,.34,.80);q.flip=-2*PI*go(t,.36,.78);
    f.wide=.6*hold(t,.45,.95,.1,.1);yaw=mix(aside,PI,go(t,.5,1.0));deep=-.02*(1-go(t,.6,1.0));o.pace=.4*hold(t,.5,1.0,.1);if(t>1.05)achoo('dog',t-1.05,o,f)
  }
  if(phase==='stay'||phase==='out'){
    const live=phase==='out'?1-go(t,0,.3):go(t,0,.5),still=1-q.near,p=q.peek,u=(c*.17)%1,walk=live*(1-p)*(1-q.found);
    // Three steps on tiptoe, a halt, a listening ear, and backwards again.
    const ahead=way(u,[0,0],[.10,0],[.17,.07],[.20,.07],[.27,.15],[.30,.15],[.37,.23],[.62,.23],[.80,0]);
    deep+=cos(aside)*.8*ahead*walk;side+=sin(aside)*.8*ahead*walk;o.pace+=.34*walk*(hold(u,.10,.37,.02)*max(0,sin((u-.10)*PI/.1*2+.6))+.7*hold(u,.62,.80,.03));
    f.hz+=(.20*sin(c*.9)+.16*q.wig)*live*(1-.8*q.near);f.hx+=.05*sin(c*1.7)*live;
    // When somebody stands there she does not breathe. Only the tail has not understood.
    f.wag=max(f.wag,live*mix(.75,.35+.65*(sin(c*2.1)>.55?1:0),q.near));f.neck-=.25*q.near*live*(1-p);f.droop=.2*q.near;
    f.squash-=.22*q.near*live*(1-p)*(.8+.2*sin(c*23)*still);
    if(phase==='stay'){
      yaw+=.10*sin(c*16)*q.stir;f.hz+=.30*sin(c*27)*q.stir;q.jolt=.10*q.stir*sin(c*27+1);f.neck+=.6*p;f.hx-=.18*p;f.wide=.7*p;f.mouth=.35*p;f.hy=.25*sin(c*1.2)*p;q.tip=0;
      q.hat=p;q.pop=q.knock;q.eyes=go(t,.2,.5)*(1-p)
    }
  }
  o.f+=deep;o.side+=side;o.yaw+=yaw
}

function puss(q,o,f){
  const {t,phase,time:c,cats:p}=q,inside=x0-spot.x;let deep=0,yaw=0,under=0,low=0,round=0;const look=PI/2-.02;
  if(phase==='in'){
    const aim=hold(t,.05,.6,.15,.12),lift=hold(t,.42,1.26,.2,.12);
    low=go(t,.02,.3);p.wiggle=aim;p.perk=.6*aim;deep=way(t,[0,0],[.3,-.16],[.6,-.14],[1.25,inside]);o.pace=.6*hold(t,.62,1.2,.08);
    f.hx=.25*hold(t,.45,.7,.12)-.3*hold(t,.62,.9,.1);q.tip=.95*lift;q.duck=go(t,.62,.95);under=go(t,.7,1.1);round=go(t,1.32,1.85);yaw=look*round;q.box=go(t,1.28,1.34);q.up=0;q.fly=.05*bump(t,1.24,1.42);q.jolt=.05*sin(t*40)*hold(t,1.3,1.85,.05,.1)
  }else if(phase==='stay'){deep=inside;low=under=round=q.box=q.duck=1;yaw=look}
  else{
    // The carton hops off, he sits there as if nothing had been.
    deep=way(t,[0,inside],[.12,inside],[.55,.02],[.8,0]);under=1-go(t,.12,.4);q.duck=1-go(t,.1,.34);low=1-go(t,.4,.8);yaw=mix(look,PI,go(t,.1,.7));q.box=1-go(t,.06,.3);q.tip=.75*hold(t,.02,.62,.12,.16);q.up=.1*hold(t,0,.35,.08);o.pace=.7*hold(t,.1,.7,.08);
    o.y+=.10*bump(t,.14,.5);f.puff=.5*hold(t,.2,1.4,.15,.3);if(t>1.0)achoo(q.h,t-1.0,o,f)
  }
  p.creep=low;
  if(phase!=='in'){
    const live=phase==='out'?1-go(t,0,.22):go(t,0,.4),u=(c*.15)%1,walk=live*(1-q.near)*(1-q.found)*(1-q.peek*.6);
    // On four paws once round the corner, down, and there it has always stood.
    const on=hold(u,.08,.46,.03,.02)+hold(u,.60,.90,.03,.02),go1=way(u,[0,0],[.12,0],[.44,.30],[.62,.30],[.88,0]);
    q.up=max(q.up||0,live*max(.095*on*(1-q.near)*(1-q.found),.07*q.stir+.05*q.found*(.5+.5*sin(c*31)),.07*sin(PI*q.knock)));
    deep-=.42*go1*walk+0;o.side+=.40*go1*walk;o.pace+=.42*on*walk*(hold(u,.12,.44,.03)+hold(u,.62,.88,.03))+.5*q.stir;yaw+=.10*sin(c*17)*q.stir+.25*go1*walk;
    q.jolt=.05*sin(c*13)*on*walk+.07*sin(c*31)*(q.stir+q.found*.7)
  }
  q.eyes=round*(phase==='out'?1-go(t,0,.1):1);
  o.size=mix(1,.74,under);o.f+=deep;o.yaw+=yaw;o.y+=under*((q.up||0)-.052-(phase==='in'?.045*(1-round):0));
  if(under>.2){
    // Everything under the lid, only the tail finds no room.
    const w=.5+.5*max(0,sin(c*.9))+q.stir+.5*q.near;p.flop=.35*under;p.perk=0;f.neck=-.6*under;f.hx+=.25*under;q.tail=[mix(-.125,-1.50,under)+.06*sin(c*3)*w-.2*q.found,0,(.42*sin(c*5.4)*w+.3*q.wig)*under]
  }
}

function girl(q,o,f){
  const {t,phase,time:c}=q;let yaw=face+.12,deep=.0,by=.0,bz=0,hands=0,tilt=0;const inside=x0-spot.x,w=.5*home.w*1.04;
  if(phase==='in'){
    // Down to it, up with it, hup!, over the head. A knock on the lid: anybody in?
    o.crouch=.74*hold(t,.02,.80,.3,.3);deep=way(t,[0,0],[.34,.13],[.5,.13],[.85,.02],[1.3,-.10],[1.8,-.10],[2.5,0]);
    by=way(t,[.40,.05],[.9,.55],[1.35,1.34],[1.62,1.11]);bz=way(t,[.42,inside-.13],[.62,.40],[.95,.33],[1.35,.06],[1.62,.0]);tilt=.25*bump(t,.5,1.3);
    hands=hold(t,.10,1.80,.28,.2);f.laugh=.35*hold(t,.9,1.4,.15)+.5*hold(t,1.9,2.5,.15);f.hx=.25*hold(t,.1,.7,.2)-.2*hold(t,1.0,1.5,.2);
    f.squash=-.3*bump(t,1.58,1.86);o.pace=.35*hold(t,2.0,2.55,.1);yaw=(face+.12)*go(t,1.95,2.6);q.box=go(t,.40,.46);q.worn=go(t,1.56,1.66);q.jolt=.10*bump(t,1.6,1.85)+.05*sin(t*45)*hold(t,1.66,1.9,.05)
  }else if(phase==='stay')q.box=q.worn=1;
  else{
    // Off with it and back to its place, and there she is.
    hands=hold(t,0,1.05,.2,.18);q.worn=1-go(t,.18,.26);q.box=1-go(t,1.0,1.12);by=way(t,[.18,1.11],[.42,1.36],[.72,.72],[1.0,.12],[1.1,0]);bz=way(t,[.18,0],[.42,.08],[.7,.36],[1.0,.40]);
    yaw=(face+.12)*(1-go(t,.12,.5));yaw=mix(yaw,PI,go(t,1.2,1.75));o.crouch=hold(t,.62,1.3,.25,.25);o.pace=.4*(hold(t,.12,.5,.08)+hold(t,1.2,1.75,.1));f.laugh=.8*hold(t,.36,1.7,.12,.2);tilt=.2*bump(t,.3,.9)
  }
  if(phase!=='in'){
    const live=phase==='out'?1-go(t,0,.2):go(t,0,.35),p=q.peek,on=live*(1-p),still=1-.92*q.near,k=c*1.15,n=Math.floor(k),u=k-n,s=go(u,.0,.28),step=v=>[-.5,.35,.0,.5,-.3,.1][(v%6+6)%6];
    // A robot moves by jerks: it turns, it stops, one arm up, the other one down.
    if(on>0){
      const a=mix(step(n-1),step(n),s),b=n&1?s:1-s;yaw+=a*.55*on*still;f.hy+=a*.3*on*still;o.pace+=.30*hold(u,0,.3,.05)*on*still;
      f.right=max(f.right,on);f.left=max(f.left,on);f.rx=-.155;f.lx=.155;f.ry=mix(.70,.93,mix(.5,b,still));f.ly=mix(.70,.93,mix(.5,1-b,still));f.rz=mix(.25,.21,b);f.lz=mix(.25,.21,1-b);
      q.jolt=.03*hold(u,.24,.42,.04)*sin(u*60)*still
    }
    f.laugh=max(f.laugh,.35*q.near*live*(.5+.5*sin(c*1.9))+.5*q.stir+.6*q.found);
    if(phase==='stay'){
      yaw+=.12*sin(c*15)*q.stir;o.crouch=max(o.crouch,.22*q.stir*(.5+.5*sin(c*15)));q.pop=q.knock;q.eyes=go(t,.2,.5)*(1-p);
      // She pushes it up and looks out from under it.
      if(p>0){const v=go(p,.3,1);hands=max(hands,go(p,.0,.45));q.lift1=v;by=1.11+.23*v;bz=-.02*v;f.laugh=max(f.laugh,.7*v);f.hy+=.3*sin(c*1.3)*v;f.wide=0}
    }
  }
  if(hands>.001){f.right=max(f.right,hands);f.left=max(f.left,hands);const k=f.right>hands?go(hands,0,1):1,y=by+.075+.045*(1-go(by,0,.3)),z=bz;f.rx=mix(f.rx,-w,k);f.lx=mix(f.lx,w,k);f.ry=mix(f.ry,y,k);f.ly=mix(f.ly,y,k);f.rz=mix(f.rz,z,k);f.lz=mix(f.lz,z,k)}
  q.by=by;q.bz=bz;q.tip=tilt;o.f+=deep;o.yaw+=yaw
}

export const carton={
  id:'carton',room:'hall',label:'В коробку!',icon:'nook-carton',time,
  spots:[spot],near:.85,finger:[[x0,.1,z0,.24]],
  finders:[[-.02,-.62],[-.50,-.28],[-.62,.10]],
  look:[[-.18,3.72],[-.20,4.72],[.78,4.86],[-.32,4.28]],
  grab:q=>q.girl?[.02,.14,.72]:q.dog?[.12,-.34,.45]:[.62,-.20,.12],
  pose(q,o,f){q.box=q.worn=q.fly=q.flip=q.tip=q.jolt=q.up=q.pop=q.hat=q.eyes=q.lift1=q.duck=0;(q.dog?dog:q.girl?girl:puss)(q,o,f)},
  // Under the lid the head has to go in between the shoulders.
  after(q,m){if(!q.duck)return;const h=heads[q.h]&&heads[q.h].of===m?heads[q.h].at:(heads[q.h]={of:m,at:m.root.getObjectByName('Head')}).at;h.position.y-=.19*q.duck;h.position.z-=.10*q.duck},
  shot(q,wide){
    const k=q.crowd,g=q.girl?1:0,m=(a,b)=>a+(b-a)*k,p=q.peek;
    return wide?[m(q.dog?.10:-.16,-.30),m(mix(q.dog?.94:.86,1.12,g),mix(1.05,1.30,g)),m(mix(q.dog?2.62:2.86,2.50,g),mix(2.62,2.30,g)),m(mix(q.dog?.50:.62,.46,g),q.dog?.40:.5),m(mix(.47,.80,g),mix(.48,.76,g))+(g?.10:-.02)*p,4.14,m(mix(q.dog?48:42,48,g),50)]:
      [m(q.dog?.06:.16,-.10),m(mix(1.0,1.25,g),mix(1.2,1.4,g)),m(mix(2.52,2.2,g),mix(2.4,2.05,g)),m(q.dog?.52:g?.48:q.phase==='out'?mix(.74,.42,go(q.t,.2,.7)):.74,.46),m(mix(q.dog?.42:.30,.78,g),mix(.44,.74,g)),4.14,m(q.dog?61:57,63)]
  },
  prop(kit){
    const T=kit.T,box=carried(kit,'hall',{x:home.x,y:0,z:home.z,turn:home.turn},[[[home.x-.205,-.02,1.34],[1.22,.21,1.81]]]),mid=between(T);
    const W=new T.Matrix4(),A=new T.Matrix4(),B=new T.Matrix4(),P=new T.Vector3(),Q=new T.Quaternion(),S=new T.Vector3(),e=new T.Euler(),one=new T.Vector3(1,1,1);
    let k=0,moved=false;
    // Two eyes in the hole. They are drawn only as long as somebody looks out of it.
    const eyes=pair(T);eyes.visible=false;kit.scene.add(eyes);
    function headOf(q){const m=q.model;let h=heads[q.h];if(!h||h.of!==m)h=heads[q.h]={of:m,at:m.root.getObjectByName('Head')};return h.at}
    return {
      update(list,dt,t){
        const q=list[0];
        if(!q||!q.model){
          if(moved){k=max(0,k-dt/.22);if(k>0){mid(B,box.stand,W,k);box.set(B)}else{moved=false;box.rest()}}
          eyes.visible=false;return
        }
        const root=q.model.root;root.updateMatrixWorld(true);const s=q.girl?1.06:big,j=q.jolt||0;k=q.box*q.k;
        if(q.dog||q.girl&&q.worn>0){
          // On the head: it goes along with every nod.
          headOf(q).matrixWorld.decompose(P,Q,S);
          const hat=q.hat||0,pop=sin(PI*(q.pop||0));
          A.compose(P,Q,one);P.set(0,q.girl?-.066+.02*j:mix(-.066,.045,hat)+.12*pop,q.girl?.0:mix(.055,-.035,hat));if(q.girl)P.y+=.10*pop;
          B.compose(P,Q.setFromEuler(e.set((q.dog?-.06-.62*hat:0)-j*.8,0,j)),S.setScalar(s));A.multiply(B);
          if(q.girl&&q.worn<1||q.lift1)hold2(q,s,mix(q.worn,0,q.lift1||0))
        }else if(q.girl)hold2(q,s,0);
        else{
          // Over the whole cat, right side to the front.
          A.copy(root.matrixWorld);A.decompose(P,Q,S);P.y=.018+(q.up||0);{const k=q.box*.07,a=q.heading+q.o.yaw;P.x+=k*sin(a);P.z+=k*cos(a)}A.compose(P,Q,S.setScalar(s));B.makeRotationFromEuler(e.set(j,PI,j*.6));A.multiply(B)
        }
        mid(W,box.stand,A,k,q.fly||0);
        if(q.flip){B.makeTranslation(0,.09,0);W.multiply(B);B.makeRotationX(-q.flip);W.multiply(B);B.makeTranslation(0,-.09,0);W.multiply(B)}
        // Lifted at the near edge, it stands on the far one.
        if(q.tip&&k<1||q.cat&&q.tip){B.makeTranslation(home.w/2,0,0);W.multiply(B);B.makeRotationZ(-q.tip);W.multiply(B);B.makeTranslation(-home.w/2,0,0);W.multiply(B)}
        moved=true;box.set(W);
        const open=(q.eyes||0)*q.k;eyes.visible=open>.02;
        if(eyes.visible){
          // They look to and fro and blink, and grow big when somebody is near.
          const blink=1-.94*max(0,1-abs((t*.37%1)-.5)*34),w=mix(.8,1.12,q.near)*blink*open;
          B.copy(W);if(q.cat)B.multiply(A.makeRotationY(PI));eyes.matrix.copy(B);eyes.look(.008*sin(t*1.3)+.006*sin(t*.47),w)
        }
      },
      reset(){k=0;moved=false;box.rest();eyes.visible=false}
    };
    // In her two hands.
    function hold2(q,s,worn){
      B.copy(q.model.root.matrixWorld);B.multiply(W.makeTranslation(0,q.by||0,q.bz||0));B.multiply(W.makeRotationX(-(q.tip||0)));B.multiply(W.makeScale(s,s,s));q.tip=0;
      if(worn>0)mid(A,B,A,worn);else A.copy(B)
    }
  },
  cues:h=>h==='dog'?[['in',.45,'rub',.4],['in',.86,'whoosh',.5],['in',1.2,'thump',.7,'puffs'],['in',1.68,'thump',.9,'stars',[.62,.0,.74]],['in',1.8,'oof',.4],['out',.36,'whoosh',.5],['out',.8,'thump',.6,'puffs'],['out',1.41,'sneeze',.8]]:
    h==='girl'?[['in',.5,'rub',.4],['in',1.0,'whoosh',.35],['in',1.62,'thump',.6,'puffs'],['in',1.75,'thump',.35],['out',.25,'rub',.4],['out',.45,'giggle',.6],['out',1.08,'thump',.5,'puffs']]:
    [['in',.62,'rub',.4],['in',1.3,'thump',.7,'puffs'],['in',1.5,'rub',.4],['out',.1,'rub',.5],['out',.62,'thump',.6,'puffs'],['out',1.36,'sneeze',.7]]
};

// Eyeballs of a drawing: white, a big dark pupil, a gleam.
function pair(T){
  const parts=[],colour=[],index=[],pos=[],nor=[],ball=(x,y,z,rx,ry,rz,c,tag)=>{const g=new T.SphereGeometry(1,12,8),p=g.attributes.position,n=pos.length/3,k=new T.Color(c);for(let i=0;i<p.count;i++){pos.push(x+p.getX(i)*rx,y+p.getY(i)*ry,z+p.getZ(i)*rz);nor.push(p.getX(i),p.getY(i),p.getZ(i));colour.push(k.r,k.g,k.b);parts.push(tag)}for(const i of g.index.array)index.push(n+i);g.dispose()};
  const y=.098,z=home.d/2-.002;for(const s of [-1,1]){ball(.042*s,y,z,.029,.026,.012,0xffffff,0);ball(.042*s,y,z+.0085,.0165,.0185,.006,0x241a2a,1);ball(.042*s-.006,y+.008,z+.0135,.005,.005,.002,0xffffff,1)}
  const g=new T.BufferGeometry(),at=new Float32Array(pos),rest=at.slice();g.setAttribute('position',new T.BufferAttribute(at,3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(nor),3));g.setAttribute('color',new T.BufferAttribute(new Float32Array(colour),3));g.setIndex(index);
  const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true}));m.name='Nook eyes';m.frustumCulled=false;m.matrixAutoUpdate=false;
  m.look=(x,open)=>{for(let i=0;i<at.length;i+=3){at[i]=rest[i]+(parts[i/3]?x:0);at[i+1]=y+(rest[i+1]-y)*open}g.attributes.position.needsUpdate=true};
  return m
}
