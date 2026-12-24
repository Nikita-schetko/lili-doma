import {go,bump,hold,mix,way,sin,cos,max,min,abs,PI,clamp} from './nook-acts.js';
import {pieces,place,flyer} from './nook-things.js';
import {group,ball,rod} from './kit.js';

// Only for the cats: the top of the bookcase in the nursery. Up there he keeps soft things. One of
// them stands at the edge, and he pushes it, slowly, and looks you in the eye. Nudge. Nudge. Boop.
// Whoever wants him down gets it on the head. The top is `top` high, its edge at `edge`.
const top=2.168,edge=9.495,F=.60;
const spots=[{x:9.14,z:-4.36,h:PI/2},{x:9.14,z:-4.84,h:PI/2}];
const time={in:2.9,out:1.8},cycle=5.4,drop=3.25;
// On which side of him the thing stands: +1 is nearer to the lens.
const hand=[1,-1],lane=.175;
const own={cat:{c:0,was:0,n:0,boop:0},red:{c:0,was:0,n:0,boop:0}};

function pose(q,o,f){
  const {t,phase,time:c,cats:p}=q,s=q.slot,inside=phase==='stay',w=own[q.h]||own.cat,side=hand[s],dt=clamp(c-w.was,0,.1);w.was=c;
  let at=F,y=top,yaw=PI,pitch=0,sit=0,hin=.13;q.shelf=0;
  if(phase==='in'){
    // A look up, the tail lashes, hup: two paws catch the edge, the hind legs run on the books. Then he is up.
    const aim=hold(t,.05,.62,.2,.06),j=clamp((t-.62)/.42,0,1),hang=hold(t,.92,1.72,.12,.14),up=go(t,1.46,1.84),turn=go(t,1.95,2.45);
    at=way(t,[0,0],[.5,-.10],[.62,-.08],[1.04,.36],[1.52,.36],[1.95,F],[2.9,F]);y=mix(0,top-.40,go(j,0,1))+mix(0,.40,up)+.07*bump(t,1.60,2.02)+.035*sin(t*31)*hang*(1-up)-.03*bump(t,1.04,1.25);
    pitch=-1.32*go(t,.60,.92)*(1-go(t,1.62,1.95));yaw=(PI+turned)*turn;sit=go(t,2.2,2.6);
    p.crouch=aim;p.wiggle=aim;p.rise=hold(t,.62,1.0,.06,.1);p.reach=hang;o.pace=1.0*hold(t,1.05,1.75,.08,.1)+.35*turn*(1-sit);f.hx=-.5*aim+.4*hang;f.wide=max(hang*.8,aim*.4);f.neck=.5*aim;f.puff=.35*hang;
    q.tail=[-1,-1.05,-.32,go(t,1.95,2.45)];q.shelf=0;w.c=0
  }else if(inside){
    sit=1;w.c+=dt;if(q.stir>.6&&w.c<drop-.75&&w.c>.3)w.c=drop-.75;if(q.found&&w.c<drop-.02||q.found&&w.c>drop+1.2)w.c=drop-.02;if(w.c>=cycle){w.c-=cycle;w.n++}
  }else{
    // Down again as a cat does, front paws first, and nothing has happened.
    const j=clamp((t-.34)/.60,0,1),air=j>0&&j<1,off=go(t,.12,.36);yaw+=turned*(1-go(t,.1,.7));at=mix(F,0,go(j,0,1));y=mix(top,0,air||j>=1?j*j:0)+.10*bump(j,0,.5);pitch=(.28*off+.55*bump(j,0,.95))*(1-go(j,.8,1));
    sit=1-go(t,0,.2);q.tail=[mix(-1,-.3,go(t,0,.2)),-1.3,mix(-.42,0,go(t,0,.2)),1-go(t,.34,.6)];at-=.09*hold(t,0,.6,.15);p.crouch=.7*hold(t,.12,.4,.1);p.reach=air?go(j,.2,.9):0;p.land=bump(t,.90,1.2);f.puff=.3*hold(t,.3,1.1,.15);
    // One lick on the paw: who, me?
    const l=hold(t,1.22,1.78,.12,.1);f.paw=l;f.px=.05;f.py=.30;f.pz=.20;f.shut=.8*l;f.hx=.25*l
  }
  f.sit=sit;q.nudge=0;q.gone=0;q.show=phase==='in'?go(t,2.35,2.75):1;q.c=w.c;q.n=w.n;
  if(inside){
    const k=w.c,flat=q.two?0:go(q.peek,0,1),n1=bump(k,1.35,1.85),n2=bump(k,1.95,2.45),n3=hold(k,2.75,3.55,.35,.25),press=max(n1,n2,n3),show=hold(k,.95,3.9,.22,.3)*(1-flat);
    q.nudge=go(k,1.4,1.65)*.34+go(k,2.0,2.25)*.33+go(k,2.8,3.25)*.33;q.gone=k>=drop?1:0;
    // The paw goes out to it; the eyes stay on you.
    hin=mix(.075,.155,press)+.08*q.nudge;f.paw=show;f.px=reachX(side*.86,hin);f.py=.12+.03*sin(k*5)*(1-press);f.pz=reachZ(side*.86,hin);yaw+=turned;
    const watch=hold(k,3.35,4.15,.14,.2),hook=hold(k,.1,.95,.2);f.hy=side*(.5*hook+.42*watch)+(1-hook)*(1-watch)*lens();f.hx=.75*watch+.30*hook+.28*(1-hook)*(1-watch);
    f.wide=.55*hold(k,1.2,3.2,.3)*(1-watch)+.3*watch;f.shut=.95*(bump(k,4.35,4.62)+bump(k,4.72,4.99));f.hz=.10*side*press;f.neck=.25*watch;
    // Nobody pushes: he lies there and looks over the edge.
    if(flat>0){f.sit=1-flat;p.flop=flat;p.perk=.8*flat;at+=-.07*flat;f.hx=mix(f.hx,.62,flat);f.hy=mix(f.hy,.35*sin(c*1.1),flat);f.wide=max(f.wide,.7*flat);f.neck=.8*flat;f.hz=flat*.18*sin(c*.9)}
    // The wall is right behind him: the tail goes round to the lens, or straight up when he lies.
    q.tail=[mix(-1,-.32,flat)+.10*sin(c*1.3),mix(-1.05,-1.4,flat),mix(-.42,.0,flat)+.16*sin(c*2.1)-.08*abs(q.wig),1];y+=.07*sin(PI*q.knock);o.side+=.04*q.wig;if(q.found){f.wide=.9*q.found;p.perk=.6*q.found}
  }
  o.f+=at;o.y+=y;o.pitch+=pitch;o.yaw+=yaw;q.shade=phase==='in'&&t<.9||phase==='out'&&t>.75?1:0
}
// Half turned to the lens, which stands on the side of the first place, and the head the rest.
const turned=.34,lens=()=>.46;
// Where the thing is, seen from his chest: `n` of the way to the edge is done.
const reachX=(side,x)=>x*sin(turned)+side*lane*cos(turned),reachZ=(side,x)=>x*cos(turned)-side*lane*sin(turned);

// ---- Whoever is below: he stretches as high as he can, and then he has it on his head
export function boop(h,t,at,o,f){
  const want=hold(t,.02,1.06,.25,.08),hop=want*abs(sin(t*9.5)),hit=go(t,1.10,1.16),down=go(t,1.14,1.32)*(1-go(t,1.66,2.02)),stars=hold(t,1.12,1.72,.05,.2);
  o.y+=.10*hop*(h==='girl'?.8:1);f.hx=-.55*want+.35*bump(t,1.10,1.34);f.wide=max(.5*want,stars);f.mouth=.5*hold(t,1.1,1.4,.05,.15);f.squash=-.55*bump(t,1.08,1.36);f.wag=1;
  if(h==='girl'){f.right=f.left=max(want,hold(t,1.18,1.75,.12,.2));const k=go(t,1.08,1.2);f.rx=mix(-.12,-.13,k);f.lx=-f.rx;f.ry=f.ly=mix(1.62+.05*sin(t*13),1.20,k);f.rz=f.lz=mix(.18,.05,k);f.seat=down;f.laugh=hold(t,1.62,2.15,.14,.2)}
  else{f.hands=0;f.rear=.85*want;f.sit=max(down,.0);f.hz=.35*sin(t*14)*stars;f.droop=.6*stars}
  // Half to the lens, that one sees the face.
  o.pitch-=.10*down;o.yaw-=.55*hold(t,.1,2.1,.3,.3)+1.1*hold(t,1.12,2.1,.2,.3)
}

// ---- What he keeps up there
const wool=0xff8f7d,dark=0xe06c62,teal=0x6cc2b8,cream=0xfff7e2,plum=0xa98bd6,honey=0xffc95a,ink=0x5f3a30;
function stash(kit){
  const T=kit.T,small=new T.SphereGeometry(1,7,4),mesh=(g,geo,c)=>{const m=new T.Mesh(geo,new T.MeshLambertMaterial({color:c}));g.add(m);return m};
  const dot=(g,c,x,y,z,a,b=a,d=a)=>{const m=mesh(g,small,c);m.position.set(x,y,z);m.scale.set(a,b,d);return m},ring=(g,c,r,t)=>mesh(g,new T.TorusGeometry(r,t,4,16),c);
  const set=pieces(kit.scene,[
    // A ball of wool, a fish that is a cushion, a mouse of plush, a honey-coloured star.
    g=>{mesh(g,new T.SphereGeometry(.105,14,9),wool);for(let i=0;i<4;i++)ring(g,i%2?dark:0xffab9a,.102,.0105).rotation.set(i*1.1,i*1.9,i*.7);rod(g,dark,[.07,-.07,.05],[.15,-.098,.09],.008);rod(g,dark,[.15,-.098,.09],[.19,-.099,.03],.008)},
    g=>{ball(g,teal,0,0,0,.085,.075,.13);ball(g,teal,0,0,-.14,.022,.075,.045);for(const s of [-1,1]){dot(g,cream,s*.062,.022,.075,.028,.030,.028);dot(g,ink,s*.082,.024,.082,.014,.016,.014);dot(g,0x4fa79e,s*.075,-.02,-.02,.018,.028,.045).rotation.y=s*.4}dot(g,wool,0,-.012,.130,.020,.014,.012);for(let i=0;i<2;i++){const r=ring(g,cream,.078-.012*i,.007);r.position.z=-.012-.05*i;r.scale.set(1.02,.90,1)}},
    g=>{ball(g,plum,0,0,0,.080,.074,.104);for(const s of [-1,1]){ball(g,plum,s*.058,.070,.040,.040,.044,.014);dot(g,0xffc2c8,s*.058,.070,.050,.026,.030,.008);dot(g,ink,s*.030,.020,.096,.010,.012,.007)}dot(g,0xff8f9d,0,0,.108,.014,.012,.012);rod(g,0xffb0ba,[0,-.03,-.09],[.05,-.055,-.17],.010);rod(g,0xffb0ba,[.05,-.055,-.17],[-.01,-.055,-.23],.009)},
    g=>{ball(g,honey,0,0,0,.070,.070,.050);for(let i=0;i<5;i++){const a=i*2*PI/5,r=group(g,.068*sin(a),.068*cos(a),0);r.rotation.z=-a;ball(r,honey,0,.012,0,.038,.056,.036)}for(const s of [-1,1]){dot(g,ink,s*.024,.010,.049,.008,.010,.005);dot(g,wool,s*.044,-.012,.044,.013,.009,.006)}}
  ],'Nook stash');
  const high=[.100,.076,.074,.082],fly=[0,1,2,3].map(i=>flyer(set,i)),state=[0,0,0,0],wait=[0,0,0,0];let on=false;
  const X=[.36,.30,.42,.33];
  function update(list,dt,time){
    if(!list.length&&!on)return;on=true;let any=false;
    for(let slot=0;slot<2;slot++){
      const q=list.filter(q=>q.slot===slot)[0];if(!q)continue
      const i=slot*2+(q.n&1),z=spots[slot].z+hand[slot]*lane;
      if(q.phase==='out'){if(!fly[i].state)set.hide(i);continue}
      if(!q.gone&&(fly[i].state===''||fly[i].state==='lie'&&wait[i]>2)){
        // Hooked out from behind, then a finger's breadth, and another.
        fly[i].state='';state[i]=0;const come=q.phase==='in'?q.show:q.n?go(q.c,.15,.95):1,x=mix(9.84,9.605,come)-.082*q.nudge,lean=.62*go(q.nudge,.86,1);
        const m=set.at(i);place(m,x-.03*lean,top+high[i]-.02*lean+.02*sin(PI*come),z,-PI/2+.35*hand[slot]+.12*sin(time*30)*bump(q.nudge%.335,.02,.3),0,lean);state[i]=1;any=true
      }
      if(q.gone&&state[i]===1&&fly[i].state===''){
        // It goes. On somebody's head, if there is a head.
        const b=q.found&&q.by&&kit.body(q.by),h=b?(q.by==='girl'?1.36:q.by==='dog'?.86:.62):0;state[i]=b?3:2;wait[i]=0;
        if(b)fly[i].go(9.47,top+.05,z,b.x+.03,h,b.z,.5,(top-h)/4+.05,'lie',1);else fly[i].go(9.47,top+.05,z,9.30-.10*(i&1),high[i],z+.05*hand[slot],.62,(top)/4+.03,'lie',1)
      }
    }
    for(let i=0;i<4;i++){
      const q=fly[i];q.update(dt);if(!q.state)continue;any=true;
      if(q.state==='lie'){
        // Boop. Once more, lower, and away from the bookcase; later it hops into the basket of the toys.
        if(state[i]===3){state[i]=4;kit.noise('plush-boop',q.x,q.y,q.z,1,'puffs');q.go(q.x,q.y,q.z,q.x-.42,high[i],q.z+.30,.55,.34,'lie',1)}
        else if(state[i]===2||state[i]===4){state[i]=5;kit.noise('plush-boop',q.x,.1,q.z,.7,'puffs');q.go(q.x,q.y,q.z,q.x-X[i],high[i],q.z+.16*(i&1?1:-1),.36,.13,'lie',1)}
        else{wait[i]+=dt;if(wait[i]>(list.length?3.4:1.1)){state[i]=6;q.home(9.68,.72,-3.67,.55)}}
      }
    }
    set.mesh.visible=any;if(!any&&!list.length)reset()
  }
  function reset(){on=false;for(let i=0;i<4;i++){fly[i].away();state[i]=wait[i]=0}set.clear()}
  return {update,reset}
}

export const high={
  id:'high',room:'playroom',who:['cat','red'],label:'На шкаф!',icon:'nook-high',time,spots,near:.8,
  finger:[[9.62,2.25,-4.5,.3],[9.5,1.85,-4.65,.42]],
  finders:[[-.30,-.36],[-.62,-.10],[-.30,.40],[-.55,-.55]],
  look:[[8.35,-4.05],[8.55,-4.55],[7.75,-4.35],[8.2,-3.6]],
  grab:()=>[-.02,-.17,top],pose,finder:boop,
  // On a level with his eyes; when it falls, a look down after it. Somebody below wants him down:
  // from the side then, the one stretches up, the other sits up there.
  shot(q,wide){
    const u=q.found||0,k=max(.5*q.crowd,u),m=(a,b)=>a+(b-a)*u,d=q.phase==='in'?1-go(q.t,.40,.95):q.phase==='out'?go(q.t,.2,.75)*(1-.6*u):0,p=q.phase==='stay'&&!q.two?q.peek:0,z=q.slot?-.22:q.two?-.14:0,l=q.phase==='stay'&&!p?hold(q.c||0,3.2,4.3,.25,.35)*(1-u):0;
    return wide?[m(8.62,8.36)-.16*d,m(2.05,1.30)-.55*d*(1-u),m(-2.88,-2.30)+.10*d,m(9.56,9.12)-.22*d,m(2.24,1.36)+(q.two?.11:0)-1.08*d*(1-u*.6)-.15*l-.05*p,m(-4.38,-4.26)+z,m(43,64)+3*k*(1-u)+(q.two?7:0)+17*d*(1-u)+9*l-3*p]
      :[m(8.60,8.34)-.14*d,m(2.05,1.34)-.50*d*(1-u),m(-2.86,-2.26)+.08*d,m(9.54,9.08)-.22*d,m(2.22,1.38)+(q.two?.09:0)-1.02*d*(1-u*.6)-.18*l-.05*p,m(-4.38,-4.26)+z,min(74,m(56,73)+3*k*(1-u)+(q.two?6:0)+12*d*(1-u)+6*l-3*p)]
  },
  prop:stash,
  cues:()=>[['in',.62,'boing',.5],['in',1.02,'thump',.5],['in',1.1,'rub',.7],['in',2.0,'tap',.3],['out',.32,'whoosh',.4],['out',.93,'thump',.5]]
};
