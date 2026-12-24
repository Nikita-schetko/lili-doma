import {go,bump,hold,mix,way,sin,cos,max,min,abs,PI,achoo,toes} from './nook-acts.js';
import {sheet,to} from './nook-a-kit.js';

// Behind the curtain of the living room. It swings over whoever stands there, and then it has a big
// belly, four paws and a tail, or two clogs, and once in a while it sneezes. A head comes round the
// edge with the hem on it like a kerchief. Two behind it: one looks out on each side.
// The baked curtain is folded away meanwhile, and one that can be bent hangs in its place.
const wall=-5.257,rest={x0:-.793,x1:-.375,top:2.662,hem:.082},deep=-5.04;
const spots=[{x:-.30,z:-4.78,h:PI},{x:.27,z:-4.78,h:PI}];
const time={in:h=>h==='girl'?1.9:1.7,out:h=>h==='girl'?1.7:1.6};
// Which way he stands: the first one with his nose to the left, the second to the right.
const side=q=>q.slot?1:-1;
// The way of the cloth. It swings out beside him, sweeps over him from there and hangs; when he goes
// it slides off to that side again and falls back to the wall behind him. So it is always before
// him or beside him and nobody walks through it. `a`, `b`: where its edges hang while he is inside.
function cloth(q,cx,a,b,half,from=.58,till=1.08){
  const {t,phase}=q,last=q.two&&!q.slot;q.a=a;q.b=b;q.veil=1;q.flare=0;q.zf=deep+(q.dog?.25:q.girl?.29:.19);
  if(phase==='in'){
    const w=go(t,from,till),l=min(a,q.x-.55);q.veil=go(t,.08,.40);q.flare=q.veil*(1-go(t,till-.05,till+.35));
    if(last)q.a=mix(q.x+.30,a,w);else{q.a=mix(l,a,w);q.b=mix(l+.33,b,w)}
  }else if(phase==='out'){
    const w=go(t,0,.34),l=cx-half-.24;q.veil=1-go(t,.38,.68);q.flare=go(t,0,.12)*q.veil;
    if(last)q.a=mix(a,b+.06,w);else{q.a=mix(a,l,w);q.b=mix(b,l+.17,w)}
  }
  q.veil*=q.k
}

function pet(q,o,f){
  const {t,phase,time:c,cats:p,dog}=q,s=side(q),live=phase==='stay',cx=(q.slot?.30:-.36)-s*(dog?0:.02);
  let yaw=-s*PI/2,k=1,cover=1;const out=live?q.peek:0;
  if(phase==='in'){
    // A look up and down, nobody has seen it; round, and the cloth swishes over him.
    const spy=hold(t,.05,.5,.15,.12);f.hy=.6*sin(t*11)*spy;yaw*=go(t,.42,.95);k=go(t,.40,.95);cover=go(t,.58,1.1);o.pace=.55*hold(t,.42,.98,.08);f.wag=dog?1:0;f.wide=.5*spy;
    f.squash=-.25*bump(t,1.15,1.5)
  }else if(phase==='out'){
    k=1-go(t,.28,.80);cover=1-go(t,.1,.5);yaw=s<0?mix(PI/2,PI,go(t,.30,.84)):mix(-PI/2,-PI,go(t,.30,.84));o.pace=.5*hold(t,.28,.84,.08);if(t>.85)achoo(q.h,t-.85,o,f)
  }
  to(q,o,mix(q.x,cx,k),mix(q.z,deep,k));o.yaw+=yaw;
  const on=live?1:cover,a=c*(dog?8.5+3*q.near:4.6+2*q.near),w=.5+.4*sin(c*1.2)+q.stir+.5*q.near;
  // The tail did not fit in. And it cannot keep still. Of two of them the tails meet in the middle: down, under the hem.
  q.tail=on>.3?[(q.two?-2.42:dog?-.62:-.95)-.12*q.found,0,(dog?.50:.40)*sin(a)*w*on]:null;if(dog)f.wag=max(f.wag,.35*on);
  if(live){
    o.side+=.09*q.wig;o.yaw+=.12*sin(c*17)*q.stir;o.pace+=.35*q.stir;o.y+=.05*sin(PI*q.knock);
    // Whoever is near must not notice anything: he makes himself thin.
    f.squash+=.45*q.near*(1-out)-.2*q.stir;f.neck+=.3*q.near*(1-out);f.hy+=(.35*sin(c*.8)+.25*sin(c*1.9))*(1-out);f.hx+=.10*sin(c*1.3);
    const n=q.t-2.6;if(n>0&&n<.7)achoo(q.h,n,o,f);q.puff=n>.36&&n<.9?bump(n,.36,.9):0;
    if(out>0){
      // A step ahead, and round the edge, the cloth over his ears.
      const u=go(out,.1,.9);o.f+=0;o.side-=s*(dog?.16:.12)*u;o.pace+=.3*bump(out,.05,.95);const g=go(out,.45,1);
      f.hy=(-s*.95+.28*sin(c*1.1))*g;f.hz=(.16*s+.10*sin(c*.9))*g;f.hx=.05*g;f.wide=(.45+.3*sin(c*1.6))*g;f.mouth=(dog?.35:0)*g;f.neck=.35*g
    }
  }
  const head=(dog?.50:.36),tail=dog?.21:.17,nose=mix(head,dog?.11:.10,go(out,.2,.9));
  cloth(q,cx,cx-(s<0?nose:tail),cx+(s<0?tail:nose),head);q.show=dog?.155:.135
}
function girl(q,o,f){
  const {t,phase,time:c}=q,s=q.slot?1:q.two?-1:1,live=phase==='stay',cx=q.slot?.30:-.44,out=live?q.peek:0;let yaw=PI,k=1,cover=1;
  if(phase==='in'){
    const spy=hold(t,.05,.55,.15,.15);f.hy=.7*sin(t*10)*spy;f.right=hold(t,.1,.6,.18,.15);f.rx=0;f.ry=1.06;f.rz=.17;f.laugh=.3*spy;yaw=PI*go(t,.5,1.0);k=go(t,.45,1.0);cover=go(t,.7,1.25);o.pace=.4*hold(t,.5,1.05,.08);f.squash=-.2*bump(t,1.3,1.6)
  }else if(phase==='out'){k=1-go(t,.32,.86);cover=1-go(t,0,.36);o.pace=.4*hold(t,.30,.86,.08);f.laugh=.8*hold(t,.35,1.7,.12,.15);o.cheer=.6*hold(t,.45,1.2,.15,.25)}
  to(q,o,mix(q.x,cx,k),mix(q.z,deep-.01,k));o.yaw+=yaw;const on=live?1:cover;q.toes=on*(1-.4*out);
  if(live){
    o.side+=.10*q.wig;o.yaw+=.12*sin(c*15)*q.stir;o.y+=.05*sin(PI*q.knock);f.squash+=.35*q.near*(1-out);f.laugh=max(.6*q.stir,.5*hold((c*.23)%1,.5,.85,.1),.8*q.found);
    f.hy+=.45*sin(c*.8)*(1-out);const n=q.t-2.6;if(n>0&&n<.7)achoo('girl',n,o,f);q.puff=n>.36&&n<.9?bump(n,.36,.9):0;
    // Nobody here: both hands before her mouth.
    if(q.near>.01&&out<.5){const m=q.near*(1-out);f.right=f.left=m;f.rx=-.04;f.lx=.05;f.ry=f.ly=1.06;f.rz=f.lz=.17}
  }
  if(out>0){
    const u=go(out,.1,.95);o.side+=s*.16*u;o.roll+=-s*.30*u;o.y-=.01*u;f.hz=s*.34*u;f.hy=(.3*sin(c*1.1))*u;f.hx=.06*u;f.laugh=max(f.laugh*u,.6*u*hold((c*.31)%1,.4,.9,.1));f.wide=.5*u*(1-f.laugh);
    // One hand holds the edge aside.
    if(s>0){f.left=u;f.lx=.10;f.ly=.93;f.lz=.17}else{f.right=u;f.rx=-.10;f.ry=.93;f.rz=.17}
  }
  const u=go(out,.2,.9);cloth(q,cx,cx-(s<0?mix(.30,.07,u):.30),cx+(s>0?mix(.31,.07,u):.31),.30,.66,1.2);q.show=.17
}

export const curtain={
  id:'curtain',room:'lounge',label:'За штору!',icon:'nook-curtain',time,spots,near:.9,
  finger:[[-.58,.75,-5.18,.24],[-.58,1.15,-5.18,.24],[-.58,1.6,-5.18,.24]],
  finders:[[-.24,.02],[-.22,-.42],[-.28,.44]],
  look:[[-.55,-3.72],[.95,-4.72],[-1.62,-3.7],[.62,-3.55]],
  grab:q=>q.girl?[.32,0,.72]:[.22,side(q)*(q.dog?.30:.28),q.dog?.50:.30],
  pose(q,o,f){q.veil=q.puff=q.flare=0;(q.girl?girl:pet)(q,o,f)},after:toes,
  shot(q,wide){
    const k=q.crowd,m=(a,b)=>a+(b-a)*k,g=q.girl?1:0,b=q.two?1:0,x=b?.34:q.slot?.18:0,e=q.phase==='out'?go(q.t,.5,1.2):0;
    return wide?[m(.62,.85)+(b?-.1:x*.5),m(.72+.24*g,1.0+.1*g)+.10*b,m(-3.42+.42*b,-2.95+.05*b),m(-.38,-.30)+x,m(.40+.24*g,.44+.16*g)+.04*b-.10*g*e,-5.0,m(40+7*g+4*b,48)+5*e]:[m(.34,.42)+(b?.05:x*.7),m(.92+.2*g,1.15+.1*g)+.1*b,m(-3.15+.45*b,-2.75+.15*b),m(-.40-(1-g)*.10*q.peek*(1-b),-.30)+x-.12*b,m(.42+.22*g,.46+.16*g)+.04*b,-5.0,m(52+5*g+14*b,62+9*b)]
  },
  prop(kit){
    const T=kit.T,lo=(y0,y1)=>[[-2.618,y0,.584-.235],[-2.44,y1,.584+.235]],a=lo(.05,.13),b=lo(2.63,2.7),bottom=kit.loose('lounge',a[0],a[1]),top=kit.loose('lounge',b[0],b[1]);
    // Six folds as in world.js, five points across each of them.
    const per=5,folds=6,nx=per*folds,ny=30,material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),S=sheet(T,nx,ny,material),{pos}=S,colour=new Float32Array(nx*ny*3),out=new Float32Array(nx*ny),rows=[];
    const pale=new T.Color(0xfff5df),warm=new T.Color(0xffe5d0),V=new T.Vector3(),balls=Array.from({length:18},()=>({x:0,y:0,z:0,r:0,k:0})),heads={};
    for(let j=0;j<ny;j++){const u=j/(ny-1);rows.push(rest.top+(rest.hem-rest.top)*(u<.25?u*1.3:.325+(u-.25)*.9))}
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=Math.floor(i/per)%2?pale:warm,o=(j*nx+i)*3,s=.79+.21*min(1,rows[j]*2.3)*(1-.10*(i%per===0||i%per===per-1?1:0));colour[o]=k.r*s;colour[o+1]=k.g*s;colour[o+2]=k.b*s}
    S.geometry.setAttribute('color',new T.BufferAttribute(colour,3));S.mesh.name='Nook curtain';kit.scene.add(S.mesh);
    const bump3={dog:[[0,.42,-.19,.15],[0,.42,-.02,.16],[0,.44,.14,.17]],cat:[[0,.29,-.13,.115],[0,.29,0,.12],[0,.31,.12,.12]],girl:[[0,.30,.05,.15],[0,.62,.0,.16],[0,.78,.0,.17],[0,.95,.0,.16]]},hands=[[0,1.05,.18,.085],[-.16,.90,.10,.09],[.16,.90,.10,.09]];
    let on=false,x0=rest.x0,x1=rest.x1,hem=0,spread=0;
    function hide(v){if(on===v)return;on=v;S.mesh.visible=v;for(const q of [bottom,top])v?q.makeScale(0,0,0).setPosition(-2.6,-1,.58):q.identity()}
    return {
      update(list,dt,t){
        let a=9,b=-9,k=0,n=0,puff=0,show=0,stir=0,flare=0,zf=wall;
        for(const q of list){
          const m=q.model;if(!m||!(q.veil>0))continue;
          k=max(k,q.veil);a=min(a,q.a);b=max(b,q.b);puff=max(puff,q.puff||0,sin(PI*q.knock));show=max(show,q.show);stir=max(stir,q.stir,.8*q.found);if(q.flare>flare){flare=q.flare;zf=q.zf}
          m.root.updateMatrixWorld(true);
          for(const l of bump3[q.girl?'girl':q.dog?'dog':'cat']){V.set(l[0],l[1],l[2]).applyMatrix4(m.root.matrixWorld);const s=balls[n++];s.x=V.x;s.y=V.y;s.z=V.z;s.r=l[3];s.k=min(1,q.veil*3)}
          let h=heads[q.h];if(!h||h.of!==m)h=heads[q.h]={of:m,at:m.root.getObjectByName('Head')};
          V.setFromMatrixPosition(h.at.matrixWorld);const s=balls[n++];s.x=V.x;s.y=V.y+.02;s.z=V.z;s.z+=q.girl?.04:0;s.r=q.girl?.165:q.dog?.225:.165;s.k=min(1,q.veil*3)*(1-.9*go(q.peek||0,.45,.95));
          // Two hands before her mouth, and the elbows.
          if(q.girl&&q.near>.05)for(const l of hands){V.set(l[0],l[1],l[2]).applyMatrix4(m.root.matrixWorld);const w=balls[n++];w.x=V.x;w.y=V.y;w.z=V.z;w.r=l[3];w.k=q.near*q.veil*(1-q.peek)}
        }
        const e=1-Math.exp(-dt*(flare?26:8));spread+=(k-spread)*(1-Math.exp(-dt*22));
        x0+=((n?mix(rest.x0,a,k):rest.x0)-x0)*e;x1+=((n?mix(rest.x1,b,k):rest.x1)-x1)*e;hem+=(show*k-hem)*e;
        if(!n&&spread<.01&&abs(x0-rest.x0)+abs(x1-rest.x1)<.006&&hem<.004){hide(false);out.fill(0);spread=0;return}
        hide(true);
        const quick=1-Math.exp(-dt*60),slow=1-Math.exp(-dt*12),wide=(x1-x0)/folds,flat=spread;
        for(let i=0;i<nx;i++){
          const fold=Math.floor(i/per),al=PI*(1-(i%per)/(per-1));let hang=0;
          for(let j=0;j<ny;j++){
            const y0=rows[j],o=j*nx+i,p=o*3,v=(rest.top-y0)/(rest.top-rest.hem),r=.04+.016*v;
            // How far this height has let itself be pulled aside.
            const s=flat*Math.pow(min(1,v*1.75),1.3)*(2-min(1,v*1.75)*1),pull=min(1,s);
            const X=rest.x0+.057+fold*.061+r*cos(al),Z=wall+(fold%2)*.041+r*sin(al);
            const x=mix(X,x0+(x1-x0)*i/(nx-1),pull)+pull*(.010*sin(y0*5+t*1.7+i)+.02*stir*sin(y0*7-t*19));
            const z0=mix(Z,wall+.03+(.016+.020*v)*sin(al),pull),y=y0+hem*Math.pow(v,3)*1.05;
            let want=flare?(zf+.02*sin(i*.9+t*6)-z0)*flare*min(1,v*1.6):0;for(let c=0;c<n;c++){const q=balls[c],dx=x-q.x,dy=y-q.y,d=Math.sqrt(dx*dx+dy*dy),w=1.15*q.r,u=(q.z+q.r+.03-1.35*(Math.sqrt(d*d+w*w)-w)-z0+.02)*q.k;if(u>want)want=u}
            // Under the fattest place it simply hangs down.
            hang=max(want,hang-.05*(j?rows[j-1]-y0:0)*2);want=hang*pull;
            if(want>.02)want+=.010*sin(x*46+y*5)+.05*puff*v+.012*stir*sin(y*23-t*23+x*9);
            const was=out[o];out[o]=was+(want-was)*(want>was?quick:slow);
            pos[p]=x;pos[p+1]=y;pos[p+2]=z0+out[o]
          }
        }
        S.light()
      },
      reset(){spread=hem=0;x0=rest.x0;x1=rest.x1;out.fill(0);hide(false)}
    }
  },
  cues:h=>[['in',.6,'flap',.5],['in',1.0,'fluff',.6],['stay',2.96,'sneeze',.8],['out',.05,'flap',.6],['out',h==='girl'?.5:1.2,h==='girl'?'giggle':'sneeze',.7]]
};
