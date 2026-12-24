import {go,bump,hold,mix,way,sin,cos,max,min,abs,PI,clamp,toes} from './nook-acts.js';
import {pieces,place,joint,every,fresh,pair,pairs,flyer,tailEnd,skin} from './nook-things.js';
import {group,box,ball,cyl} from './kit.js';
import {basket,at as oval} from './laundry.js';

// The washing basket in the bathroom, see laundry.js. Lili wants to jump in and gets stuck half way:
// the legs run in the air, socks fly. A cat is gone at once: only a tail stands there like a periscope, and a sock on it.
// The girl tips over the rim head first, and two feet kick. Whoever looks out has a sock on the ear.
// Its middle is .53 m before the first spot and .60 m before the second, its rim .45 m high.
const mid=[.53,.60],edge=[.31,.33],rim=.45,middle={x:3.345,z:2.13};
const spots=[{x:3.30,z:2.66,h:PI},{x:2.76,z:2.26,h:1.79}];
const time={in:h=>h==='girl'?2.9:h==='dog'?2.7:2.2,out:h=>h==='girl'?2.0:1.8};
// Towards the lens, by the shorter way round.
const round=q=>q.slot?-2.64:2.22;
// Two of them sit beside each other as the lens sees it, so that both faces are free.
function apart(q,o){const n=(q.girl?.11:.145)*pair[q.h]*(q.slot?-1:1),h=spots[q.slot].h,x=.64*n,z=.70*n;o.f+=x*sin(h)+z*cos(h);o.side+=x*cos(h)-z*sin(h)}

function dog(q,o,f){
  const {t,phase,time:c}=q,s=q.slot,F=mid[s],E=edge[s];let at=0,y=0,pitch=0,yaw=0,stuck=0,kick=0;
  if(phase==='in'){
    // Paws on the rim, a long sniff; hup! hup! and over, but not quite.
    const r=hold(t,.08,1.12,.24,.1),sniff=hold(t,.22,1.0,.16,.1),try1=bump(t,1.02,1.26),over=go(t,1.36,1.78);
    f.hands=r;f.rear=.5*r;f.hh=rim+.01;f.hd=E-.02;at=way(t,[0,0],[.3,-.02],[1.0,-.03],[1.3,-.06],[1.78,E-.22],[2.7,E-.22]);
    f.aim=max(sniff,over);f.ax=.05*sin(t*7)*sniff;f.ay=mix(.56+.03*sin(t*19),.30,over);f.az=mix(E+.12,.39,over);f.wag=1;f.wide=.5*hold(t,.9,1.4,.1);
    y=.07*try1+mix(0,.345,over)+.16*bump(t,1.34,1.74);pitch=1.05*over;f.squash=-.3*bump(t,1.22,1.40);stuck=over;kick=go(t,1.7,1.9);q.dig=hold(t,1.75,2.6,.1)
  }else if(phase==='stay'){at=E-.22;y=.345;pitch=1.05;stuck=1;kick=1;f.aim=1;f.ay=.30;f.az=.39}
  else{
    // Backwards off the rim, a turn, a shake: the sock flies home.
    const off=go(t,.12,.5);at=mix(E-.22,-.02,go(t,.1,.55));y=.345*(1-off)+.05*bump(t,.1,.5);pitch=1.05*(1-off);stuck=1-off;f.aim=1-go(t,.05,.3);f.ay=.30;f.az=.39;kick=1-go(t,.1,.3);
    yaw=(s?-PI:PI)*go(t,.5,1.0);o.pace=.5*hold(t,.45,1.0,.1);f.squash=-.25*bump(t,.44,.68);f.twist=clamp((t-.85)/.8,0,.999)*(t>.85?1:0);f.wag=1
  }
  const inside=phase==='stay',out=inside?q.peek:0,k=go(out,.55,1),w=go(out,0,.7);
  if(inside){
    f.wag=1;f.ax=.06*sin(c*3.1);f.hx=.12*sin(c*6)*(1-w);o.yaw+=.13*sin(c*13)*q.stir*(1-w);q.dig=.25+q.stir;o.side+=.04*q.wig;
    kick=(.45+.55*max(0,sin(c*1.1))+q.stir+q.found)*(1-w);
    // In altogether, round, and up: a dog in a basket.
    pitch*=1-go(out,0,.45);at=mix(at,F,go(out,0,.45));y=mix(y,.10,go(out,0,.42));yaw=round(q)*go(out,.12,.62);stuck*=1-w;f.aim*=1-go(out,0,.3);f.sit=.95*go(out,.12,.5);
    // Both paws on the rim.
    f.hands=go(out,.22,.5);f.hh=rim-y+.04;f.hd=.245;
    if(k>0){f.hy=.45*sin(c*1.2)*k;f.hz=(.22+.10*sin(c*1.9))*k;f.mouth=.35*k;f.wide=(.4+.3*sin(c*1.7))*k;f.neck=.15*k;f.hx=-.05*k}
    y+=.06*sin(PI*q.knock)
  }
  o.pace+=.85*kick;f.bow=.25*stuck;
  q.tuck=inside?1-go(out,.22,.5):stuck;q.sock=phase==='in'?go(t,1.9,2.0):phase==='out'?1-go(t,1.05,1.1):1;q.ear=w;
  o.f+=at;o.y+=y;o.pitch+=pitch;o.yaw+=yaw;q.ground=y>.2?0:0;q.shade=inside||phase==='in'&&t>1.5?.35:1
}

// Along the basket, the back to the lens: so he stands on his head in it.
const along=q=>q.slot?-3.36:PI/2;
function puss(q,o,f){
  const {t,phase,time:c,cats:p}=q,s=q.slot,F=mid[s];let at=0,y=0,yaw=0,deep=0,dive=0;
  if(phase==='in'){
    const aim=hold(t,.05,.55,.2,.06),j=clamp((t-.55)/.46,0,1),air=t>.55&&t<1.01;
    at=way(t,[0,0],[.45,-.10],[.55,-.08],[1.01,F],[2.2,F]);y=mix(0,.10,go(t,.7,1.01))+.42*4*j*(1-j);p.crouch=aim;p.wiggle=aim;p.rise=air?1-j:0;p.reach=air?go(j,.5,1):0;
    deep=go(t,.96,1.12);yaw=along(q)*go(t,1.0,1.4);dive=go(t,1.12,1.5)+.12*bump(t,1.4,1.7);q.dig=hold(t,1.0,1.95,.08)
  }else if(phase==='stay'){at=F;y=.10;yaw=along(q);deep=dive=1}
  else{
    const j=clamp((t-.3)/.46,0,1),air=t>.3&&t<.76;at=way(t,[0,F],[.3,F],[.76,.05],[1.1,0]);y=mix(.10,0,go(t,.45,.76))+.44*4*j*(1-j);p.rise=air?1-j:0;p.reach=air?go(j,.5,1):0;p.land=bump(t,.74,.98);
    yaw=mix(along(q),s?-PI:PI,go(t,.1,.6));dive=1-go(t,0,.28);deep=1-go(t,.12,.32);f.twist=t>1?clamp((t-1)/.8,0,.999):0;f.puff=.4*hold(t,.3,1.1,.2)
  }
  const inside=phase==='stay',out=inside?q.peek:0,k=go(out,.35,.9);
  if(inside){
    // A tail like a periscope: it turns to whoever comes. Then the other end, and that has a sock on too.
    dive=1-go(out,0,.6);yaw=mix(along(q),round(q),go(out,.1,.8));q.dig=.12+q.stir;
    f.hy=.5*sin(c*1.2)*k;f.hz=(.20+.10*sin(c*1.7))*k;f.wide=.7*k;o.yaw+=.14*sin(c*15)*q.stir;o.side+=.04*q.wig;y+=.06*sin(PI*q.knock)
  }
  // Folded up small, head down, the hind end at the rim.
  const pitch=1.12*dive;p.flop=dive;deep*=1-dive;f.sit=.95*max(deep,inside?k:0);f.neck=-.9*deep*(1-k);f.squash-=.5*deep*(1-k);
  const back=.21*go(dive,0,.55);y+=.17*dive;at-=back*cos(yaw);o.side-=back*sin(yaw);f.neck=min(f.neck,-dive);f.hx+=.7*dive;
  if(dive>0||inside||deep>0)q.tail=[mix(phase==='in'?-.55:-1.5,-1.0,dive)+.06*sin(c*2.3)*dive,0,(.34*sin(c*(2.1+3*q.near))+.35*q.wig)*dive,inside?1:phase==='in'?go(t,.60,.84):go(dive,0,.5)];
  q.tuck=dive;q.sock=phase==='in'?go(t,1.55,1.65):phase==='out'?1-go(t,1.05,1.1):1;q.ear=k;
  o.f+=at;o.y+=y;o.pitch+=pitch;o.yaw+=yaw;o.size*=1-.10*(inside?1:phase==='in'?go(t,.9,1.1):1-go(t,.3,.7));q.shade=y>.05?.2:1
}
function girl(q,o,f){
  const {t,phase,time:c}=q,s=q.slot,F=mid[s],E=edge[s];let at=0,y=0,pitch=0,yaw=0,tip=0,down=0,dig=0,kick=0;
  // Over the rim: her hips lie on it, the more she tips the higher go her feet.
  const over=1.95,lie=a=>{at=E-.09-(.62*sin(a)+.08*cos(a));y=max(0,.49-(.62*cos(a)-.08*sin(a)));pitch=a};
  if(phase==='in'){
    dig=hold(t,.25,1.5,.3,.2);tip=way(t,[0,0],[.3,.05],[1.25,.55],[1.42,.50],[1.95,2.12],[2.2,over],[2.9,over]);down=go(t,.3,1.5);
    lie(max(tip,.001));at=mix(way(t,[0,0],[.4,E-.42]),at,go(t,.5,1.3));kick=go(t,1.6,1.9);f.laugh=.4*hold(t,.7,1.4,.2);f.mouth=.5*bump(t,1.4,1.9);q.dig=max(.7*hold(t,.6,1.3,.1),hold(t,1.9,2.8,.1))
  }else if(phase==='stay'){lie(over);down=1;kick=1}
  else{
    // The feet find the floor, up she comes, the hair full of socks.
    lie(max(.001,over*(1-go(t,.05,.62))));at=mix(at,0,go(t,.45,1.2));down=1-go(t,.2,.8);kick=1-go(t,0,.35);yaw=(s?-PI:PI)*go(t,.85,1.5);o.pace=.4*hold(t,.8,1.45,.12);f.laugh=.8*hold(t,1.0,1.95,.2,.1);f.hz=.25*sin(t*18)*hold(t,.75,1.35,.12)
  }
  const inside=phase==='stay',out=inside?q.peek:0,k=go(out,.5,1),w=go(out,0,.7);
  if(inside){
    q.dig=.3+q.stir;kick=(.55+.45*max(0,sin(c*.9))+q.stir+q.found)*(1-w);o.yaw+=.06*sin(c*14)*q.stir*(1-w);o.roll+=.04*sin(c*4.3)*(1-w);o.side+=.04*q.wig;
    // A somersault among the towels, and there she squats and looks out.
    pitch=mix(pitch,0,go(out,.0,.5));at=mix(at,F,go(out,0,.5));y=mix(y,.02,go(out,0,.5))+.25*bump(out,.02,.58);yaw=round(q)*go(out,.1,.6);down*=1-w;o.crouch=go(out,.0,.2);
    if(k>0){f.hy=.4*sin(c*1.1)*k;f.hz=(.10+.10*sin(c*1.6))*k;f.wide=.6*hold(out,.8,1.2,.15)*(1-hold((c*.31)%1,.5,.95,.1));f.laugh=.8*k*hold((c*.31)%1,.5,.95,.1);f.right=f.left=k;f.rx=-.15;f.lx=.15;f.ry=f.ly=.50;f.rz=f.lz=.24}
    y+=.06*sin(PI*q.knock)
  }
  if(down>0&&k<=0){f.right=f.left=down;f.rx=-.10+.04*sin(c*11)*(q.dig||0);f.lx=.10+.04*sin(c*9)*(q.dig||0);const h=go(tip||(inside?over:over*(1-go(t,.05,.6))),.5,1.8);f.ry=f.ly=mix(mix(.60,.46,down),1.0,h);f.rz=f.lz=mix(.40,.41,h);f.lean=down*mix(1,.65,h);f.neck=-.3*down;f.hx=.5*down}
  o.pace+=.75*kick;q.toes=inside?.6*(1-w):0;q.sock=phase==='in'?go(t,1.7,1.8):phase==='out'?1-go(t,1.05,1.1):1;q.ear=1;
  o.f+=at;o.y+=y;o.pitch+=pitch;o.yaw+=yaw;q.shade=phase==='in'&&t<1.6||phase==='out'&&t>.5?1:.4
}

// Head down in a basket the forelegs have to go somewhere: along the body, and there they dig.
const arms={};
function fold(q,m){
  if(q.girl)return toes(q,m);
  const k=q.tuck||0;if(!(k>0))return;
  const legs=arms[m.root.uuid]||(arms[m.root.uuid]=every(m,'Shoulder').map(o=>{const l=[];while(o){l.push(o);o=o.children.filter(n=>/^(Forearm|Pastern|Paw)$/.test(n.name))[0]}return l})),want=q.dog?[-1.45,-.35,.25,.3]:[-1.0,-1.65,.5];
  legs.forEach((l,i)=>l.forEach((n,j)=>{const r=n.rotation,a=want[j]+(j<2?(j?-.35:.22)*sin(q.time*13+i*PI)*min(1,q.dig||0):0);r.x+=(a-r.x)*k;r.y-=r.y*k;r.z-=r.z*k}))
}

// ---- The basket rocks, the heap boils, socks fly
const coral=0xf58377,cream=0xfffbef,sky=0x7fb9d8,honey=0xffcb5c,mint=0x8fd3bd,plum=0x9a6fae;
// A sock, the opening at zero, the toe away from it along −Y and then ahead.
function sock(g,a,b,toe){for(let i=0;i<6;i++)cyl(g,i%2?b:a,0,-.012-.022*i,0,i?.0255:.0275,.0255,.0235,14).scale.z=.0165;ball(g,b,0,-.142,.004,.027,.024,.019);ball(g,toe,0,-.150,.034,.025,.020,.036)}
function washing(kit){
  const T=kit.T,set=pieces(kit.scene,[g=>sock(g,coral,cream,coral),g=>sock(g,sky,cream,honey),g=>sock(g,honey,cream,plum),
    // Swimming trunks with dots.
    g=>{box(g,mint,0,0,0,.18,.085,.036,.014);for(const s of [-1,1]){const l=group(g,s*.053,-.060,0);l.rotation.z=s*.20;box(l,mint,0,0,0,.088,.085,.038,.014);box(l,cream,0,-.040,0,.092,.012,.042,.004)}box(g,coral,0,.044,0,.184,.020,.042,.007);
      for(const s of [-1,1])for(const [x,y] of [[0,.004],[-.058,-.040],[.058,-.040]])ball(g,cream,x,y,s*.018,.014,.014,.004)}],'Nook washing');
  // The whole basket (not the mat below .018), and in it the heap.
  const all=kit.loose('bath',[-1.16,.0185,.56],[-.54,.62,1.075]),heap=kit.loose('bath',[-1.051,.345,.654],[-.639,.62,.986]);
  const fly=[0,1,2,3].map(i=>flyer(set,i)),P=new T.Vector3(),V=new T.Vector3(),Q=new T.Quaternion(),S=new T.Vector3(),up=new T.Vector3(0,1,0),turn=new T.Matrix4(),go1=new T.Matrix4(),e=new T.Euler();
  // A skin of the basket, five centimetres wider: elbows and ears do not come through the wicker.
  const veil=(()=>{
    const n=36,pos=[],idx=[],far=.05;for(const y of [.0,basket.h+.035])for(let i=0;i<n;i++){const p=oval(i/n*2*PI,min(y,basket.h),far);pos.push(basket.x+p[0],y,basket.z+p[2])}
    for(let i=0;i<n;i++){const a=i,b=(i+1)%n;idx.push(a,a+n,b,b,a+n,b+n)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);return skin(kit.scene,g,'Nook basket')
  })(),deep=[],room={x:middle.x-basket.x,z:middle.z-basket.z};
  set.mesh.renderOrder=20;
  const X=-.845,Z=.82,owner=['',''];let far=.36,sink=0,tip=0,v=0,on=false,next=0,nth=0;
  // Where a flying one comes down: on the mat, before the tub, on the edge of the tub.
  const lands=[[2.62,.045,2.72],[2.30,.045,2.42],[2.95,.045,2.90],[2.25,.60,3.24]];
  function wear(q,i){
    const m=q.model,at=set.at(i);fresh(m);
    if(q.girl){
      // On the crown like a nightcap, and it nods.
      at.compose(P.set(.050,.128,.010),Q.setFromEuler(e.set(.16*sin(q.time*2.3)-.1,0,PI-.42+.10*sin(q.time*1.7))),S.set(1.7,1.0,2.4)).premultiply(joint(m,'Head').matrixWorld)
    }else if(q.ear>.5){
      // Over an ear: with Lili it hangs, on a cat it stands and nods.
      if(q.dog)at.compose(P.set(0,-.055,0),Q.setFromEuler(e.set(0,.4,0)),S.set(2.1,.98,2.7));
      else at.compose(P.set(0,.004,0),Q.setFromEuler(e.set(.10*sin(q.time*2.3),0,PI-.22+.10*sin(q.time*1.7))),S.set(1.35,.74,1.5));
      at.premultiply(every(m,'Ear')[1].matrixWorld)
    }else{
      // Pulled over the end of the tail, the toe flaps.
      const t=joint(m,'Tail');
      const e=tailEnd(t),u=t.material.uniforms;P.copy(e.tip);V.copy(e.way).multiplyScalar(-1);
      // Hers bends in the painter, not in the numbers.
      if(q.dog&&u&&u.limber.value){P.applyQuaternion(u.bend.value);V.applyQuaternion(u.bend.value)}
      Q.setFromUnitVectors(up,V);at.compose(P.addScaledVector(V,q.dog?.075:.07),Q,q.dog?S.set(2.5,1.12,3.4):S.set(1.6,.95,2)).premultiply(t.matrixWorld)
    }
  }
  function update(list,dt,time){
    if(!list.length&&!on)return;on=true;set.mesh.visible=true;pairs(list,dt);
    let dig=0,busy=0,knock=0;for(const q of list){dig=max(dig,q.dig||0);knock=max(knock,q.knock);if(q.phase==='stay'||q.phase==='in'&&q.t>.95||q.phase==='out'&&q.t<.4)busy=1}
    // Whoever is in it makes a hole in the heap; it closes again.
    sink+=(busy-sink)*(1-Math.exp(-dt*(busy?13:5)));v+=((busy&&dig>.2?.055*sin(time*13)*clamp(dig,0,1):0)-tip)*180*dt-v*9*dt;tip+=v*dt;
    const hop=.05*sin(PI*knock);turn.makeRotationFromEuler(e.set(tip*.7,0,tip));go1.makeTranslation(-X,0,-Z);all.makeTranslation(X,hop+.25*abs(tip),Z).multiply(turn).multiply(go1);
    heap.makeTranslation(X,.345-.10*sink+.012*sin(time*17)*clamp(dig,0,1),Z).multiply(turn.makeScale(1+.04*sink,1-.35*sink,1+.04*sink)).multiply(go1.makeTranslation(-X,-.345,-Z));
    deep.length=0;for(const q of list)if(q.model&&(q.phase==='stay'||(q.phase==='in'?q.t>(q.cat?.86:q.dog?1.5:.7):q.t<(q.cat?.5:.25))))deep.push(q.model);
    veil.wear(deep);
    // As long as Lili's legs hang out of it, it lies closer.
    far+=((list.some(q=>q.dog&&(q.phase!=='stay'||q.peek<.5))?0:.36)-far)*(1-Math.exp(-dt*9));veil.mesh.matrix.copy(all).multiply(turn.makeScale(1+far,1+far*.26,1+far)).multiply(go1.makeTranslation(-basket.x*far/(1+far),0,-basket.z*far/(1+far)));veil.mesh.matrix.elements[12]+=room.x;veil.mesh.matrix.elements[14]+=room.z;
    // Out with it! Every other second a sock flies when somebody rummages.
    next-=dt*(dig>.6?1.6:dig>.2?.5:0);
    if(busy&&next<0){const i=2+nth%2;if(!fly[i].state){const d=lands[nth%4];fly[i].go(middle.x,.5,middle.z,d[0],d[1],d[2],.75,.55);kit.noise('whoosh',middle.x,.5,middle.z,.35)}nth++;next=1.5}
    for(let i=0;i<2;i++){
      const q=list.filter(q=>q.slot===i&&q.model&&(q.sock||0)>=1)[0];
      if(q){owner[i]=q.h;fly[i].state='';wear(q,i)}
      else if(owner[i]){owner[i]='';P.setFromMatrixPosition(set.at(i));fly[i].go(P.x,P.y,P.z,middle.x,.44,middle.z,.5,.3,'')}
    }
    if(!list.some(q=>q.phase!=='out'))for(let i=2;i<4;i++)fly[i].home(middle.x,.42,middle.z);
    let any=false;for(const q of fly){q.update(dt);if(q.state)any=true}
    if(!list.length&&!any&&sink<.01&&abs(tip)<.0015&&abs(v)<.01){on=false;sink=tip=v=0;all.identity();heap.identity();set.clear()}
  }
  return {update,reset(){on=false;deep.length=0;veil.wear(deep);sink=tip=v=next=0;owner[0]=owner[1]='';for(const q of fly)q.away();all.identity();heap.identity();set.clear()}}
}

export const laundry={
  id:'laundry',room:'bath',label:'В корзину!',icon:'nook-laundry',time,spots,
  finger:[[3.345,.42,2.13,.24],[3.345,.2,2.25,.2]],
  // The tail is over the basket: there one kneels in the doorway. Her feet are on this side of it.
  finders:h=>(h==='girl'?[]:[[.55,.66]]).concat([[.40,.54],[-.05,.44],[-.42,.10]]),
  look:[[2.50,1.72],[2.36,2.36],[2.55,1.30],[2.42,2.80]],
  grab:q=>q.girl?[-.23,0,.74]:q.dog?[.50,0,.86]:q.slot?[.79,-.04,.68]:[.53,-.10,.68],
  pose(q,o,f){(q.girl?girl:q.dog?dog:puss)(q,o,f);apart(q,o)},after:fold,
  shot(q,wide){
    const k=q.crowd,p=q.peek,m=(a,b)=>a+(b-a)*k,g=q.girl?1:0,d=q.phase==='in'?1-go(q.t,.7,1.5):q.phase==='out'?go(q.t,.4,1.0):0;
    return wide?[m(2.22,2.12),m(1.10,1.22)+.10*d+.08*g*d,m(3.06,3.10),m(3.20,3.10)-.08*d,m(.50,.50)+(.04+.10*g)*p+.06*d+.16*g*d+(q.cat?.14*d:0),m(2.24,2.24)+.06*d,m(46,54)+6*g+8*d+(q.cat?5*d:0)]
      :[m(2.20,2.12),m(1.22,1.32),m(3.10,3.12),m(3.20,3.12)-.06*d+.20*g*(1-p),m(.50,.50)+.06*d,m(2.24,2.24)+.26*g*(1-p),min(74,m(58,66)+4*g+4*d+8*g*(1-p))]
  },
  prop:washing,
  cues:h=>[['in',.15,'wicker',.6],['in',h==='girl'?1.75:h==='dog'?1.55:1.0,'wicker',.9,'puffs'],['in',h==='girl'?2.1:h==='dog'?2.0:1.5,h==='girl'?'giggle':'rub',.6],['out',.15,'wicker',.7],['out',h==='girl'?.62:.5,'thump',.4]]
};
