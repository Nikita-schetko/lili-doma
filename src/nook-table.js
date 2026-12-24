import {go,bump,hold,mix,way,sin,cos,max,abs,PI,clamp} from './nook-acts.js';
import {sheet,joint,every,fresh} from './nook-things.js';

// The tablecloth of the kitchen. It lies folded on the round table. A tug, it opens in the air,
// comes down, and now there is a ghost in the kitchen: a tail behind, or two feet below. It walks
// about without seeing anything, and as soon as somebody comes near it stands quite still and is
// a table. Whoever looks out lifts the hem over the brow and wears it like a headscarf.
// Two of them: one cloth with two humps.
// The table edge is .34 m before the spot, the folded cloth .72 m. He turns his side to the room:
// face and tail are both to be seen.
const time={in:h=>h==='girl'?2.7:h==='dog'?2.6:2.3,out:h=>h==='girl'?1.9:1.8};
// When the cloth leaves the table and when it falls over him; when it flies off again.
const grab=h=>h==='girl'?.62:h==='dog'?.92:.80,fall=h=>h==='girl'?1.12:h==='dog'?1.30:1.12,off=h=>h==='girl'?.42:.50;
const side={girl:1.78,dog:1.18,cat:1.22,red:1.22};
// What only the painter counts on: how far he has groped about, whether he goes under the cloth of a
// friend, and how near he has come to him.
const own={};for(const h of ['girl','dog','cat','red'])own[h]={way:0,walk:0,join:false,pair:0};

function pose(q,o,f){
  const {t,phase,time:c,h}=q,girl=q.girl,dog=q.dog,p=q.cats,G=grab(h),F=fall(h),inside=phase==='stay',out=inside?q.peek:0,face=side[h],mine=own[h],n=mine.pair;
  let yaw=face,at=0,k=1;
  q.over=1;
  if(phase==='in'){
    q.over=t<F?0:1;k=0;
    yaw=face*go(t,F+.35,F+.95);o.pace=.4*hold(t,F+.35,F+1.0,.12);
    if(mine.join){
      // It is taken already: he looks at the ghost, and in with him.
      q.over=go(t,1.0,1.5);yaw=(q.slot?-1.1:1.1)*hold(t,.1,1.2,.25,.4)+face*go(t,1.0,1.7);f.wide=.7*hold(t,.2,1.1,.12);f.neck=.5*hold(t,.2,1.1,.2);f.hz=.25*sin(t*5)*hold(t,.2,1.1,.2);
      if(girl)f.laugh=.5*hold(t,.5,1.3,.15);else if(!dog)p.crouch=.6*hold(t,.6,1.2,.2)
    }else if(girl){
      // Both hands to the cloth, up with it, and over her head.
      const r=hold(t,.05,F+.05,.3,.3),up=go(t,G,G+.3),g=go(t,F+.75,F+1.5);
      at=way(t,[0,0],[.3,.06],[F+.1,.02],[F+.7,0]);f.right=f.left=r;f.rx=-.13;f.lx=.13;f.ry=f.ly=mix(.84,1.30,up);f.rz=f.lz=mix(.42,.16,up);
      f.lean=.35*hold(t,.05,G+.1,.25,.2);f.hx=-.35*up*r;f.mouth=.5*bump(t,G,F+.1);f.laugh=.35*hold(t,.1,G,.15);f.squash=.25*bump(t,G+.05,F+.1);
      if(t>F+.5){f.right=f.left=max(r,g);f.rx=-.17;f.lx=.17;f.ry=f.ly=.90;f.rz=f.lz=mix(.12,.30,g)}
    }else if(dog){
      // Up with the paws on the edge of the table, the corner between the teeth, and down with it.
      const r=hold(t,.22,G+.22,.32,.22),tug=go(t,G-.08,G+.16);
      at=way(t,[0,0],[.25,-.16],[.6,-.13],[G,-.16],[G+.35,-.20],[F+.7,0]);f.rear=r;f.hands=r;f.hh=.79;f.hd=.35;
      f.aim=hold(t,.42,G+.06,.2,.1);f.ax=.03;f.ay=.84;f.az=mix(.50,.40,tug);f.mouth=.4*hold(t,.45,G+.1,.1);f.hx=-.3*bump(t,G,F);f.wag=1;f.wide=.5*hold(t,.1,.5,.1)
    }else{
      // The cats take it in the leap.
      const aim=hold(t,.05,.50,.2,.08),j=clamp((t-.5)/.52,0,1),air=t>.5&&t<1.02;
      at=way(t,[0,0],[.4,-.05],[.5,-.04],[.8,.10],[1.02,-.10],[F+.7,0]);p.crouch=aim;p.wiggle=aim;o.y+=.40*4*j*(1-j)*(air?1:0);
      if(air){p.rise=1-j;p.reach=go(j,.5,1);f.paw=bump(j,.05,.95);f.px=.02;f.py=.42;f.pz=.36}p.land=bump(t,1.0,1.25);f.wide=.6*hold(t,.1,F,.1)
    }
    // It is dark in there: a shake of the head.
    if(!mine.join)f.hy=.5*sin((t-F)*14)*hold(t,F+.1,F+.55,.12)
  }else if(phase==='out'){
    // A shake, and it flies back onto the table, folded.
    q.over=t<off(h)?1:0;yaw=mix(face,PI,go(t,.7,1.3));k=1-go(t,.1,.7);
    if(girl){const u=hold(t,.05,.62,.2,.2);f.right=f.left=u;f.rx=-.20;f.lx=.20;f.ry=f.ly=mix(.98,1.36,go(t,.1,.4));f.rz=f.lz=.05;f.laugh=.8*hold(t,.7,1.85,.15,.1);f.squash=.2*bump(t,.3,.7);f.hz=.2*sin(t*20)*hold(t,.7,1.2,.1)}
    else{f.twist=clamp((t-.05)/1.05,0,.999);f.mouth=.4*hold(t,1.15,1.7,.12)}
    o.pace=.4*hold(t,.65,1.35,.12);f.wag=1
  }
  if(inside){
    // By himself he gropes about, blind, and freezes when a friend is near.
    const s=sin(c*(dog?1.7:1.9));
    q.still=max(q.near,q.found,out);
    o.pace+=mine.walk*(girl?.15:.20)+.35*q.stir;at=-.02*q.wig;
    o.side+=.13*q.wig*(1-q.found);o.yaw+=.16*sin(c*15)*q.stir;o.y+=.09*sin(PI*q.knock)+.02*q.stir*abs(sin(c*15));
    if(girl){
      // «У-у-у!» Two arms before her. As a table she does not know where to put them.
      const g=(1-out)*(1-.9*q.near)*(1-q.found);f.right=f.left=g;const wave=.05*s;f.rx=-.17;f.lx=.17;f.ry=.90+wave;f.ly=.90-wave;f.rz=f.lz=.30;
      f.laugh=max(.7*q.found,.7*out*hold((c*.31)%1,.5,.95,.1));f.hz=.12*s*(1-q.near);f.lean=.10*(1-out);
      if(out>.4){f.hy=.45*sin(c*1.1)*out;f.wide=.4*out}
    }else{
      f.hy=.55*sin(c*1.25)*(1-q.near*.9);f.hx=dog?.10*sin(c*2.1):0;f.hz=.14*s*(1-q.near);f.neck=.25*q.near;
      f.wag=dog?max(out,.75*(1-q.near)+.35*max(0,sin(c*2.3))*q.near):0;
      // As a table he holds his breath, only the end of the tail cannot.
      f.squash=.25*q.near;f.wide=(.4+.4*q.near)*out;f.mouth=dog?.35*out:0;
      if(!dog)q.tail=[-1.05+.06*sin(c*2.2),0,.35*sin(c*(2.6+3*q.near))*(1-.5*q.near)]
    }
  }
  if(phase!=='in'){const w=k*(1-q.found)*(1-n);yaw+=(.50*sin(mine.way)-.12*(1-cos(mine.way)))*w;at+=.07*(1-cos(mine.way))*w;o.side+=.08*sin(mine.way)*w}
  // Two under one cloth, side by side.
  if(n>0){const v=n*(phase==='out'?1-go(t,.1,.7):1);const by=q.slot&&!girl&&q.mate==='girl'?1:0;at+=(q.slot?-.25-.05*by:.05)*v;o.side+=(q.slot?-.58-.20*by:-.02)*v;o.pace+=.5*sin(PI*n);if(girl)o.crouch=max(o.crouch,.85*v)}
  o.f+=at;o.yaw+=yaw
}

// ---- Where a body lifts it. All of it is taken from the model that has just been posed.
const cream='#fff8e4',blue='#6fa3c4',pale='#c9dfe6',red='#e8717a';
function paint(c,w,h){
  c.fillStyle=cream;c.fillRect(0,0,w,h);
  // The stripes of the folded one on the table, checked, and a red hem.
  const u=w/8;
  for(let i=0;i<8;i++){c.globalAlpha=.55;c.fillStyle=pale;c.fillRect(i*u+u*.12,0,u*.42,h);c.fillRect(0,i*u+u*.12,w,u*.42)}
  c.globalAlpha=1;c.fillStyle=blue;for(let i=0;i<8;i++)for(const d of [.10,.52]){c.fillRect(i*u+u*d,0,u*.06,h);c.fillRect(0,i*u+u*d,w,u*.06)}
  c.fillStyle=red;for(const d of [.018,.955]){c.fillRect(0,h*d,w,h*.027);c.fillRect(w*d,0,w*.027,h)}
}
function cloth(kit){
  const T=kit.T,s=sheet(kit.scene,{half:.74,paint,name:'Nook tablecloth'}),lies=kit.loose('kitchen',[-.83,.7812,-.60],[-.55,.83,-.355]);
  const balls=Array.from({length:22},()=>({x:0,y:0,z:0,r:0,k:1})),P=new T.Vector3(),table={x:3.736,y:.815,z:-2.93};
  let there=false,size=.55,worn='';const faces=[0,1].map(()=>({a:0,brow:0,open:0,wide:.6,far:0})),last={x:0,y:0,z:0,a:0};
  const away=on=>{if(on)lies.makeScale(0,0,0);else lies.identity()};
  function add(n,o,r,k=1,up=0){P.setFromMatrixPosition(o.matrixWorld);const b=balls[n];b.x=P.x;b.y=P.y+up;b.z=P.z;b.r=r;b.k=k;return n+1}
  function body(q,n){
    const m=q.model,a=m.points,head=joint(m,'Head');fresh(m);
    if(q.girl){n=add(n,a.crown,.115,1,-.115);n=add(n,head,.158);n=add(n,a.chest,.10);
      for(let i=0;i<2;i++){n=add(n,a.shoulder[i],.078,1,-.03);n=add(n,a.palm[i],.066,1,.008);const p=balls[n-1],s=balls[n-2],b=balls[n++];b.x=(p.x+s.x)/2;b.y=(p.y+s.y)/2;b.z=(p.z+s.z)/2;b.r=.072;b.k=1}
      // The hair down her back.
      for(const [y,z,r] of [[.02,-.07,.135],[-.16,-.10,.11],[-.34,-.10,.10]]){head.localToWorld(P.set(0,0,z));const b=balls[n++];b.x=P.x;b.y=P.y+y;b.z=P.z;b.r=r;b.k=1}
      return n}
    if(q.dog){n=add(n,a.crown,.12,1,-.075);n=add(n,head,.150);n=add(n,a.nose,.052);n=add(n,a.chest,.12);n=add(n,a.back,.115,1,-.03);
      for(const e of every(m,'Ear'))for(const h of [-.07,-.17]){e.localToWorld(P.set(0,h,0));const b=balls[n++];b.x=P.x;b.y=P.y;b.z=P.z;b.r=.108;b.k=1}return n}
    n=add(n,a.crown,.085,1,-.055);n=add(n,head,.125);n=add(n,a.nose,.03);n=add(n,a.chest,.10);n=add(n,a.back,.10,1,-.06);
    // Two ears that nobody could mistake.
    for(const e of every(m,'Ear'))for(const [h,r] of [[.015,.035],[.062,.024]]){e.localToWorld(P.set(0,h,.012));const b=balls[n++];b.x=P.x;b.y=P.y;b.z=P.z;b.r=r;b.k=1}
    return n
  }
  const wide={girl:1,dog:.80,cat:.62,red:.62};
  function update(list,dt,time){
    let over=null,fly=null,count=0,stir=0,knock=0;
    for(const q of list){
      if(!q.model)continue;
      // He walks a little, stops, and walks on.
      const e=own[q.h],mate=list.length>1&&list.some(p=>p!==q&&p.over>0),on=q.phase==='stay'&&q.still<.12&&!mate&&(time*.30+(q.slot?.4:0))%1<.62?1:0;
      e.walk+=(on-e.walk)*(1-exp(-dt*5));e.way+=e.walk*dt*1.25;if(q.phase==='in'){e.way=0;if(q.t<.2)e.join=mate}
      const near=mate&&q.phase!=='out'&&(q.phase==='stay'||e.join&&q.t>1)?1:0;if(q.phase!=='out')e.pair+=Math.max(-dt/.8,Math.min(dt/.8,near-e.pair));
      if(q.over>0){if(!over||q.model.points.crown.matrixWorld.elements[13]>over.model.points.crown.matrixWorld.elements[13])over=q;stir=max(stir,q.stir,.6*q.found);knock=max(knock,q.knock)}
      else if(!fly||q.phase==='in')fly=q
    }
    if(over){
      count=body(over,0);let both=false;
      for(const q of list)if(q!==over&&q.model&&q.over>0&&own[q.h].pair>.05){both=true;const from=count,e=own[q.h].pair;count=body(q,count);for(let i=from;i<count;i++)balls[i].k=go(e,.05,.8)}
      // The very top of the highest one is where it hangs from.
      let hi=0;for(let i=1;i<count;i++)if(balls[i].y+balls[i].r>balls[hi].y+balls[hi].r)hi=i;const x=balls[0];balls[0]=balls[hi];balls[hi]=x;
      let looks=0;for(const q of list)if(q.model&&q.over>0&&q.phase==='stay'&&q.peek>.05&&(q===over||own[q.h].pair>.6)){
        const e=joint(q.model,'Head').matrixWorld.elements,o=faces[looks++],n=q.model.points.nose.matrixWorld.elements,t=balls[0];
        o.a=q===over?Math.atan2(e[10],e[8]):Math.atan2(.5*(n[14]+e[14])-t.z,.5*(n[12]+e[12])-t.x);o.far=q===over?0:Math.hypot(e[12]-t.x,e[14]-t.z);o.brow=e[13]+(q.girl?.055:q.dog?.055:.045);o.open=go(q.peek,.1,1);o.wide=q!==over?.45:q.girl&&own[q.h].pair>.5?.22:.62
      }
      size+=((both?1.22:wide[over.h])-size)*(1-exp(-dt*6));
      s.show(true);away(true);there=true;
      // It goes along with him who wears it.
      const a=over.heading+over.o.yaw,c=over.model.points.crown.matrixWorld.elements;
      if(worn===over.h)s.carry(last.x,last.z,(c[12]-last.x)*.9,(c[13]-last.y)*.8,(c[14]-last.z)*.9,Math.atan2(sin(a-last.a),cos(a-last.a))*.96);
      worn=over.h;last.x=c[12];last.y=c[13];last.z=c[14];last.a=a;
      s.drape(balls,count,time,{size,faces,looks,stir:max(stir,.5*knock),pull:over.found*.10*(1+sin(time*21)*.4),to:Math.atan2(-cos(over.heading),-sin(over.heading)),floor:.028});
      s.settle(dt,false,34,over.phase==='in'?10:over.phase==='out'?30:12)
    }else if(fly&&(fly.phase==='in'&&fly.t>=grab(fly.h)||fly.phase==='out')){
      // In the air: out of its folds, over his head; or home again and folded.
      const m=fly.model;fresh(m);P.setFromMatrixPosition(m.points.crown.matrixWorld);
      const e=fly.phase==='in'?clamp((fly.t-grab(fly.h))/(fall(fly.h)-grab(fly.h)),0,1):0,u=fly.phase==='out'?clamp((fly.t-off(fly.h))/.55,0,1):0;
      s.show(u<1);away(u<1);there=u<1;worn='';
      if(u<1){
        const k=fly.phase==='in'?go(e,0,.9):1-go(u,.1,1),up=fly.girl?.16:.30,big=wide[fly.h]*mix(.13,.94,fly.phase==='in'?go(e,.05,1):1-go(u,.25,1));size=wide[fly.h];
        s.fly(mix(table.x,P.x,k),mix(table.y,P.y+up*.6,k)+.34*sin(PI*k)*(fly.phase==='in'?.7:1),mix(table.z,P.z,k),big,fly.phase==='in'?.25*(1-e):-.3*u,.16*sin(PI*k)*wide[fly.h],time);
        s.settle(dt,false,34,16)
      }
    }else if(there){there=false;worn='';s.show(false);away(false)}
  }
  return {update,reset(){there=false;worn='';s.reset();away(false);for(const h in own)Object.assign(own[h],{way:0,walk:0,join:false,pair:0})}}
}
const exp=Math.exp;

export const table={
  id:'table',room:'kitchen',label:'В привидение!',icon:'nook-table',time,
  spots:[{x:4.46,z:-2.98,h:-PI/2},{x:4.50,z:-2.42,h:-PI/2}],
  finger:[[3.73,.8,-2.93,.16],[3.9,.78,-3.1,.24],[3.6,.78,-3.25,.24]],
  finders:[[-.66,-.36],[-.72,.02],[-.62,.46]],
  look:[[4.55,-1.55],[5.28,-3.62],[5.32,-2.62],[5.05,-3.62]],
  grab:q=>{const n=own[q.h].pair;return q.girl?[-.20-.3*n,(q.slot?-.46:0)*n,.50]:[-.13-.28*n,(q.dog?-.40:-.34)-(q.slot?.42:0)*n,q.dog?.46:.36]},
  pose,
  shot(q,wide){
    const k=q.crowd,p=q.peek,m=(a,b)=>a+(b-a)*k,g=q.girl||q.mate==='girl'?1:0,n=q.two?p:0,small=q.girl||q.dog||g?0:1-n,d=q.phase==='in'?1-go(q.t,.9,1.7):q.phase==='out'?go(q.t,.2,.8):0,z=q.slot&&!q.two?.42:0;
    return wide?[m(5.10,5.33)+.04*g,m(.92,1.08)+.26*g+.1*d,m(-1.60,-1.64)+.10*g+.12*n+z,m(4.52,4.66)-.08*d+.10*n,m(.40,.40)+.32*g-.07*small+.1*d,m(-2.98,-2.95)+z,m(41,48)+7*g-6*small+7*d+5*n]
      :[m(5.08,5.20),m(1.10,1.24)+.24*g,m(-1.22,-1.16)+z,m(4.38,4.54)+.08*d+.08*n,m(.42,.42)+.26*g+.1*d,m(-2.94,-2.92)+z,m(54,62)+6*g-6*small+3*d+3*n]
  },
  prop:cloth,
  cues:h=>[['in',grab(h)-.05,'whoosh',.8],['in',fall(h)+.02,'fluff',.9],['in',fall(h)+.5,h==='girl'?'giggle':'snuffle',.6],['out',.08,'fluff',.6],['out',off(h),'whoosh',.8],['out',off(h)+.5,'thump',.35]]
};
