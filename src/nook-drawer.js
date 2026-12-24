import {go,bump,hold,mix,way,sin,cos,max,abs,PI,clamp,toes} from './nook-acts.js';
import {pieces,place,joint,fresh,pair,pairs} from './nook-things.js';
import {group,box,cyl,ball,rod,torus} from './kit.js';

// The big drawer of the kitchen, full of pots and spoons. Lili pulls it open with her teeth and dives
// in: a tail is left, and a colander that comes up and slips over her eyes. A cat gets into it
// altogether and looks out from under the colander like a tortoise. The girl puts it on, down to
// her nose: whoever sees nobody is seen by nobody. Bonk!
// The front of the drawer is .656 m before the spot, .475 m high; it comes out by .40 m.
const front=.656,open=.40,rim=.475;
const time={in:h=>h==='girl'?3.1:h==='dog'?2.7:2.4,out:h=>h==='girl'?2.0:1.8};
// Towards the lens: from there one sees the drawer and his face.
const round=-1.86;
// Down it slips, up it goes again: 0 on the crown, 1 over the eyes.
const slip=c=>{const u=(c*.36)%1;return go(u,.42,.47)*(1-go(u,.86,.97))+.10*bump(u,.47,.56)};

// Where along the drawer: cats fit in beside each other, the big ones sit before it left and right.
const aside=q=>{const n=pair[q.h];return q.slot?q.cat?.50:mix(.50,q.girl?.12:.20,n):n*(q.cat?.13:q.girl?.30:.20)};

function dog(q,o,f){
  const {t,phase,time:c}=q;let at=0,yaw=0,low=0,s=0,deep=0;
  if(phase==='in'){
    // The teeth on the edge, three steps back, paws on it, a sniff, and in with the head: clatter!
    const bite=hold(t,.22,1.02,.2,.1),r=go(t,1.12,1.42);
    q.slide=go(t,.45,.98);at=way(t,[0,0],[.3,.12],[.45,.12],[.98,-.26],[1.4,-.13],[2.7,-.13]);
    f.aim=bite;f.ax=0;f.ay=rim-.03;f.az=front-open*q.slide-at-.01;f.mouth=.35*bite;f.wag=1;
    o.pace=.35*hold(t,.45,1.35,.08);s=r;deep=go(t,1.75,2.1);f.wide=.7*hold(t,1.35,1.8,.1);
    if(t>1.3){f.aim=go(t,1.35,1.55);f.ay=mix(.60,.27,deep);f.az=mix(.42,.50,deep)}
    q.busy=hold(t,2.0,2.65,.1)
  }else if(phase==='stay'){at=-.13;q.slide=1;s=1;deep=1}
  else{
    // Out with a jerk, a shake: the colander flies back into the drawer, the bottom shuts it.
    at=way(t,[0,-.13],[.3,-.2],[.8,-.05],[1.2,-.02],[1.5,0]);s=1-go(t,0,.22);deep=1-go(t,0,.2);yaw=PI*go(t,.62,1.05);q.slide=1-go(t,1.0,1.3);o.pace=.5*hold(t,.62,1.1,.1);
    f.twist=clamp((t-.05)/.75,0,.999);o.f+=.07*bump(t,1.1,1.4);f.squash=.2*bump(t,1.1,1.35);f.mouth=.4*hold(t,1.2,1.75,.12);f.wag=1
  }
  const inside=phase==='stay',out=inside?q.peek:0,k=go(out,.5,1),turned=go(out,0,.62);
  if(inside){
    // Rummaging: the tail tells how it goes.
    q.busy=.4+.6*max(0,sin(c*1.3));f.aim=1-go(out,0,.25);f.ax=.07*sin(c*2.3);f.ay=.27+.03*sin(c*5.1)*q.busy;f.az=.50;
    f.wag=1;f.hx=.1*sin(c*7)*q.busy;o.yaw+=.10*sin(c*14)*q.stir+.05*q.wig;o.y+=.05*sin(PI*q.knock);
    // She sits down and turns to us, a helmet on her head.
    yaw=round*turned;at+=-.14*turned;f.sit=.95*go(out,.35,.9);s*=1-go(out,0,.3);deep*=1-go(out,0,.35);
    if(k>0){const e=slip(c);f.hy=.55*sin(c*1.3)*(1-e)*k+.38*sin(c*9)*e*k;f.hx=(-.16*bump((c*.36)%1,.82,1)+.10*e)*k;f.hz=.16*sin(c*2.1)*k;f.mouth=(.25+.3*e)*k;f.wide=(1-e)*.7*k;f.neck=.2*k;o.pace+=0}
    o.pace+=.45*bump(turned,0,1)
  }
  f.hands=s;f.rear=.42*s*(1-.55*deep);f.hh=rim-.02;f.hd=front-open-at+.015;f.bow=.0;
  q.wear=phase==='in'?go(t,2.1,2.3):phase==='out'?1-go(t,.18,.28):1;q.slip=inside?slip(c)*k+.35*(1-k):.35;
  o.f+=at;o.yaw+=yaw
}

function puss(q,o,f){
  const {t,phase,time:c,cats:p}=q,mid=front-open*.5+.015;let at=0,yaw=0,y=0,down=0;
  if(phase==='in'){
    // A paw hooks the edge and draws it out; a look round; hop, and he sinks out of sight.
    const hook=hold(t,.15,.98,.15,.12);
    q.slide=go(t,.42,.95);at=way(t,[0,0],[.2,.22],[.42,.23],[.95,-.13],[1.3,-.10],[1.72,mid],[2.4,mid]);
    f.paw=hook;f.px=.03;f.py=rim+.02;f.pz=front-open*q.slide-at-.02;f.wide=.6*hold(t,.9,1.4,.1);o.pace=.3*hold(t,.42,.95,.06);
    const aim=hold(t,1.0,1.34,.12,.05),j=clamp((t-1.32)/.42,0,1);p.crouch=aim;p.wiggle=aim;
    y=mix(0,.15,go(t,1.45,1.72))+.46*4*j*(1-j);p.rise=t>1.32&&t<1.75?1-j:0;p.reach=t>1.32&&t<1.75?go(j,.5,1):0;p.land=bump(t,1.7,1.95);
    yaw=round*go(t,1.72,2.15);down=go(t,1.95,2.3);q.busy=hold(t,1.75,2.2,.1)
  }else if(phase==='stay'){at=mid;y=.15;yaw=round;down=1;q.slide=1}
  else{
    // Out over the edge, helmet off, and the bottom shuts the drawer as if nothing had been.
    const j=clamp((t-.12)/.42,0,1);at=way(t,[0,mid],[.12,mid],[.54,.06],[.9,.02],[1.3,0]);y=mix(.15,0,go(t,.2,.54))+.40*4*j*(1-j);p.rise=t>.12&&t<.55?1-j:0;p.reach=t>.12&&t<.55?go(j,.5,1):0;p.land=bump(t,.52,.75);
    yaw=mix(round,-PI,go(t,.1,.55));q.slide=1-go(t,1.0,1.3);o.f+=.06*bump(t,1.1,1.4);f.squash=.25*bump(t,1.1,1.35);f.shut=.7*hold(t,1.2,1.7,.12);f.puff=.35*hold(t,.1,.9,.2)
  }
  const inside=phase==='stay',out=inside?q.peek:0,k=go(out,.2,.9);
  if(inside){
    // Like a periscope: up a little, round, down again. Or up on the edge, and it slips.
    const u=(c*.21+(q.red?.5:0))%1,up=hold(u,.10,.52,.08,.05)*(1-q.near*.6);
    q.busy=.15+q.stir;down=(1-.42*up)*(1-k);f.hy=(.9*sin(c*1.15)*up+.12*sin(c*.7))*(1-k*.4);f.wide=max(.5*up,.8*q.near);o.yaw+=.12*sin(c*15)*q.stir;o.y+=.06*sin(PI*q.knock);o.side+=.05*q.wig;
    if(k>0){const e=slip(c);f.hy=.6*sin(c*1.3)*(1-e)*k+.42*sin(c*10)*e*k;f.hz=.18*sin(c*2)*k;f.hx=(.08*e-.12*bump((c*.36)%1,.82,1))*k;f.wide=(1-e)*.8*k}
    q.tail=[-1.35+.06*sin(c*2),0,.3*sin(c*(2.4+2*q.near))]
  }
  const small=phase==='stay'?1:phase==='in'?go(t,1.35,1.75):1-go(t,.12,.6);
  // He makes himself as small as a drawer.
  f.sit=max(f.sit,.96*(phase==='stay'?1:down));f.neck=-1*down;f.squash-=.75*down;o.size*=1-.15*small;o.y+=y-.035*down;
  q.wear=phase==='in'?go(t,1.95,2.15):phase==='out'?1-go(t,.05,.2):1;q.slip=inside?slip(c)*k+.18*(1-k):.18;
  o.f+=at;o.yaw+=yaw;q.ground=y>.05?.14:0;q.shade=y>.1?0:1
}

function girl(q,o,f){
  const {t,phase,time:c}=q;let at=0,yaw=0,sit=0,kneel=0,h=0;
  if(phase==='in'){
    // On her knee before it, both hands to the edge; she rummages; there! And it is on her head.
    const pull=hold(t,.25,1.0,.2,.12),dig=hold(t,1.02,1.72,.14,.12);
    kneel=hold(t,.05,2.15,.3,.35);q.slide=go(t,.48,.98);at=way(t,[0,0],[.3,.06],[.5,.06],[1.0,-.08],[2.3,-.13]);
    const r=max(pull,dig),e=front-open*q.slide-at-.01;f.right=f.left=r;f.rx=-.13+.05*sin(t*17)*dig;f.lx=.13+.05*sin(t*15)*dig;
    f.ry=f.ly=mix(rim,.30,go(t,1.02,1.2));f.rz=f.lz=mix(e,e+.17,go(t,1.02,1.2));f.lean=.45*dig;f.mouth=.5*hold(t,1.55,2.0,.1);f.laugh=.3*hold(t,.4,1.0,.15);
    yaw=round*go(t,1.75,2.3);sit=go(t,1.72,2.12);h=go(t,1.72,2.05);q.busy=dig;o.crouch=.6*bump(t,1.6,2.3)
  }else if(phase==='stay'){at=-.13;yaw=round;sit=1;h=1;q.slide=1}
  else{
    // Off with it, back into the drawer, up, and her hip shuts it.
    at=way(t,[0,-.13],[.6,-.12],[1.3,.05],[1.55,.10],[2.0,0]);sit=1-go(t,.35,.8);h=1-go(t,.05,.35);yaw=mix(round,-PI,go(t,.45,1.05));q.slide=1-go(t,1.22,1.5);f.laugh=.8*hold(t,.1,1.9,.15,.15);o.roll+=.10*bump(t,1.2,1.6);o.pace=.35*hold(t,.7,1.3,.1);f.squash=.15*bump(t,1.25,1.5)
  }
  const inside=phase==='stay',out=inside?q.peek:0,k=go(out,.1,.75);
  // The hands hold it by its handles. Up with it: cuckoo! Down again.
  const up=inside?k:phase==='in'?hold(t,1.9,2.55,.2,.25):bump(t,0,.4),y=mix(.93,.70,sit)+.06*up;
  if(h>0){f.right=f.left=max(f.right,h);const w=h;f.rx=mix(f.rx,-.205,w);f.lx=mix(f.lx,.205,w);f.ry=mix(f.ry,y,w);f.ly=mix(f.ly,y-.01,w);f.rz=mix(f.rz,.035,w);f.lz=mix(f.lz,.035,w)}
  f.kneel=kneel;f.seat=sit;
  if(inside){
    f.wide=.9*hold(out,.55,1.1,.2);f.mouth=.45*k*(1-hold((c*.31)%1,.5,.95,.1));f.laugh=max(.6*hold((c*.23)%1,.6,.95,.1)*(1-k),.75*k*hold((c*.31)%1,.5,.95,.1),.7*q.found);
    f.hy=(.30*sin(c*.9))*(1-k)+.35*sin(c*1.2)*k;f.hz=.13*sin(c*1.4);f.hx=.05*(1-k)-.10*k;o.yaw+=.08*sin(c*15)*q.stir;o.y+=.05*sin(PI*q.knock);o.side+=.03*q.wig
  }
  q.toes=sit*(phase==='stay'?1:0);
  // 1: over the eyes, down to the tip of her nose.
  q.wear=phase==='in'?go(t,1.72,1.95):phase==='out'?1-go(t,.3,.42):1;q.slip=phase==='in'?go(t,2.42,2.52)+.12*bump(t,2.52,2.65):inside?1-k:1-go(t,0,.2);
  o.f+=at;o.yaw+=yaw;q.lay=h
}

// ---- The drawer, what is in it, and the colander
const cream=0xfff7e9,wood=0xd9b88c,red=0xf0604d,redLow=0xd94a3c,metal=0xb6b9bd,mint=0x8fcdb0,ink=0x4a3a3d,honey=0xe69a44;
function bowl(g,T,c,low,R=.17,H=.125){
  // A half ball, open below: outside, a rolled rim, inside.
  const line=[];for(let i=0;i<=7;i++){const a=i/7*PI/2;line.push(new T.Vector2(max(.0005,R*sin(a)),H*cos(a)))}
  const inner=line.slice().reverse().map(v=>new T.Vector2(max(.0005,v.x-.008),v.y-.007));
  const skin=(pts,color)=>{const m=new T.Mesh(new T.LatheGeometry(pts,22),new T.MeshLambertMaterial({color}));g.add(m)};
  skin(line.slice().reverse(),c);skin(inner.reverse(),low);
  torus(g,c,0,.002,0,R,.009).rotation.x=PI/2;torus(g,cream,0,H+.004,0,.05,.007).rotation.x=PI/2;
  for(const s of [-1,1]){const h=torus(g,cream,s*(R+.012),.012,0,.030,.007);h.rotation.x=PI/2}
  // The holes: a flower on every side.
  const dot=new T.CircleGeometry(.0098,7).rotateX(-PI/2),white=new T.MeshLambertMaterial({color:cream});
  const hole=(a,b)=>{const p=group(g,R*sin(b)*sin(a),H*cos(b),R*sin(b)*cos(a));p.rotation.order='YXZ';p.rotation.set(b,a,0);const m=new T.Mesh(dot,white);m.position.y=.0024;p.add(m)};
  for(let i=0;i<5;i++){const a=i/5*2*PI;hole(a,1.02);for(let j=0;j<5;j++){const b=j/5*2*PI;hole(a+.19*sin(b)/sin(1.02),1.02+.21*cos(b))}}
}
function things(kit){
  const T=kit.T,X=5.636,Z=-1.282,P=new T.Vector3(),M=new T.Matrix4();
  const set=pieces(kit.scene,[
    // The box behind the front, built where it stands when it is shut, and what lies in it.
    g=>{
      const b=group(g,X,0,Z);for(const s of [-1,1])box(b,wood,.29,.27,s*.303,.47,.26,.016);box(b,wood,.29,.142,0,.47,.014,.60);box(b,wood,.518,.27,0,.014,.26,.60);
      const pan=group(b,.30,.150,.17);cyl(pan,honey,0,.045,0,.100,.090,.09,18);cyl(pan,0xb87430,0,.091,0,.092,.092,.003,18);
      const lid=group(b,.36,.18,-.21);lid.rotation.z=.9;cyl(lid,metal,0,0,0,.03,.10,.022,18);ball(lid,ink,0,.024,0,.018);
      for(const [x,z,a,c] of [[.17,-.12,.55,honey],[.25,-.06,.3,0xd2976a],[.20,-.23,.75,mint]]){const s=group(b,x,.16,z);s.rotation.z=a*.5;s.rotation.x=a*.35;rod(s,c,[0,0,0],[0,.24,0],.008);ball(s,c,0,.262,0,.026,.038,.010)}
    },
    // The dark behind it.
    g=>box(g,0x5b4a44,5.6848,.295,Z,.008,.345,.632),
    g=>bowl(g,T,red,redLow),
    // A wooden spoon that flies.
    g=>{rod(g,honey,[0,-.12,0],[0,.10,0],.009);ball(g,honey,0,.135,0,.028,.042,.011)},
    // For the second one a saucepan.
    g=>{cyl(g,mint,0,.065,0,.150,.166,.13,22);cyl(g,0x5f8f7a,0,.0,0,.158,.158,.006,22);cyl(g,cream,0,.007,0,.172,.172,.013,22);cyl(g,cream,0,.131,0,.142,.148,.004,22);rod(g,ink,[.15,.05,-.06],[.36,.075,-.15],.014);ball(g,ink,.36,.075,-.15,.017)}
  ],'Nook drawer');
  const lid=kit.loose('kitchen',[1.2,.11,.84],[1.2646,.48,1.496]);
  let slide=0,v=0,on=false,last=0,spoon=-1;const cap=['',''],eyes=[0,0],hats=[2,4];
  // How it sits on everybody: [height over the joint of the head, ahead, size, how far it slips down and ahead, tilt up, tilt down]
  const fit={dog:[.075,-.012,.98,.012,.020,-.20,.52],cat:[.052,-.012,.80,-.018,.012,-.16,.34],girl:[.055,.004,1.06,-.045,.006,-.22,.10]};
  function update(list,dt,time){
    let to=0;for(const q of list)to=max(to,q.slide||0);pairs(list,dt,q=>q.phase!=='out');
    if(!list.length&&!on)return;on=true;
    // It runs a little further than it is pulled and comes back.
    v+=((to-slide)*420-v*26)*dt;slide+=v*dt;if(slide<0){slide=0;v=-v*.2}
    const d=-open*slide;
    for(const q of list)if(q.phase==='in'&&last<.05&&slide>=.05)kit.noise('drawer',X,.4,Z,.8);
    if(last>.12&&slide<=.12&&to<.5)kit.noise('thump',X,.3,Z,.6);last=slide;
    if(!list.length&&slide<.004&&abs(v)<.02){slide=v=0;on=false;last=0;lid.identity();set.clear();cap[0]=cap[1]='';spoon=-1;return}
    lid.makeTranslation(d,0,0);set.mesh.visible=true;set.at(0).makeTranslation(d,0,0);place(set.at(1),0,0,0);
    // The colander of the first and the saucepan of the second: in the drawer, on somebody's head,
    // and between the two in an arc.
    for(let i=0;i<2;i++){
      const m=set.at(hats[i]),rx=X+d+(i?.215:.235),ry=.30,rz=Z+(i?.12:-.075),q=list.filter(q=>q.slot===i&&q.model&&(q.wear||0)>0)[0];
      if(!q){cap[i]='';// Their handles along the drawer and away from the front of it.
        place(m,rx,ry-(i?.02:0),rz,i?-.25:PI/2+.06,PI-.18,i?0:.10,i?.72:.96);continue}
      const [y,z,s,dy,dz,a,b]=fit[q.girl?'girl':q.dog?'dog':'cat'],e=q.slip,k=go(q.wear,0,1);fresh(q.model);
      place(M,0,y+dy*e,z+dz*e,0,mix(a,b,e),0,s);M.premultiply(joint(q.model,'Head').matrixWorld);
      if(cap[i]!==q.h){cap[i]=q.h;eyes[i]=e}
      if(eyes[i]<.5&&e>=.5&&k>.9)kit.noise('pan-bonk',X-.6,.6,Z,.75);eyes[i]=e;
      if(k>=1)m.copy(M);else{P.setFromMatrixPosition(M);place(m,mix(rx,P.x,k),mix(ry,P.y,k)+.30*sin(PI*k),mix(rz,P.z,k),0,mix(PI,0,k),0,s)}
    }
    // Whoever rummages throws a spoon up now and then.
    let busy=0;for(const q of list)busy=max(busy,q.busy||0);
    if(spoon<0){if(busy>.85&&Math.floor(time*.9)%4===1&&Math.floor((time-dt)*.9)%4!==1&&slide>.8){spoon=0;kit.noise('pan-clatter',X-.2,.4,Z,.6)}}else if((spoon+=dt/.75)>=1){spoon=-1}
    if(spoon>=0)place(set.at(3),X+d+.17-.10*sin(PI*spoon),.34+1.35*spoon*(1-spoon)*1.5,Z+.10+.06*spoon,time*9,time*7,time*11);else set.hide(3)
  }
  return {update,reset(){slide=v=last=0;on=false;spoon=-1;cap[0]=cap[1]='';lid.identity();set.clear()}}
}

export const drawer={
  id:'drawer',room:'kitchen',label:'В кастрюли!',icon:'nook-drawer',time,
  spots:[{x:4.98,z:-1.28,h:PI/2},{x:4.98,z:-.70,h:PI/2}],
  finger:[[5.62,.3,-1.28,.24],[5.62,.3,-1.05,.2],[5.62,.3,-1.5,.2]],
  finders:h=>h==='dog'?[[-.54,.46],[-.68,0],[-.58,-.42]]:[[-.68,0],[-.58,-.42],[-.56,.44]],
  look:[[4.12,-1.92],[4.98,-2.45],[5.22,-2.02],[4.45,-2.12]],
  grab:q=>{const s=aside(q);return q.girl?[-.36,-.36+s,.10]:q.dog?[-.44,s,.52]:[front-open-.04,s,.52]},
  pose(q,o,f){
    (q.girl?girl:q.dog?dog:puss)(q,o,f);
    // His place before the drawer: the second one comes over from the side, two of them share it.
    const k=q.phase==='in'?go(q.t,.1,.9):q.phase==='out'?1-go(q.t,q.T*.45,q.T*.85):1;
    const s=aside(q);o.side+=s*k;if(q.phase!=='stay')o.pace=max(o.pace,q.slot?.3*(q.phase==='in'?bump(q.t,.1,.9):bump(q.t,q.T*.45,q.T*.85)):0)
  },after:toes,
  shot(q,wide){
    const n=pair[q.h],k=q.crowd*(1-n),m=(a,b)=>a+(b-a)*k,g=q.girl?1-n:0,small=q.girl||q.dog?0:1,d=q.phase==='in'?1-go(q.t,.7,1.5):q.phase==='out'?go(q.t,.5,1.1):0;
    // Upright there is room for one: the cat is in the drawer, the others sit before it.
    const side=(1-n)*(1-d)*(small?.17:q.girl?-.17:-.13-.09*q.peek);
    // Somebody pulls at the tail: he belongs in the picture as well.
    const u=(1-n)*(small?0:max(q.found||0,q.phase==='out'&&q.how>=0?1-go(q.t,1.0,1.7):0));
    return wide?[m(4.40,4.28)-.08*d-.26*n,m(.98,1.12)+.12*g+.12*d+.18*n,m(-.24,-.20)+.04*g,m(5.10,5.0)-.04*small-.14*g-.05*d-.05*n-.13*u-(q.dog?.20*q.peek*(1-n):0),m(.42,.44)-.03*g+.13*d+(q.dog?.05*q.peek*(1-n):0),m(-1.26,-1.36)+.04*g+.08*n,m(42,50)+8*g-3*small+7*d+9*n]
      :[m(4.36,4.28),m(1.12,1.24)+.12*d,m(-.18,-.18),m(5.10,5.02)-.08*d+side-.17*u,m(.44,.46)+.10*d-.06*u,m(-1.24,-1.32)+.6*side,m(56,64)+5*g-4*small+4*d+6*n+4*u]
  },
  prop:things,
  cues:h=>[['in',h==='girl'?1.15:h==='dog'?2.0:1.8,'pan-clatter',.8],['in',h==='girl'?2.5:2.25,'pan-bonk',.7],['out',.25,'pan-clatter',.5],['out',h==='girl'?1.9:1.4,h==='girl'?'giggle':'snuffle',.5]]
};
