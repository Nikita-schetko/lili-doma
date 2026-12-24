import {go,bump,hold,mix,way,sin,cos,max,min,abs,PI,toes} from './nook-acts.js';
import {rolled,sheet,to} from './nook-a-kit.js';

// The striped rug on the balcony. Whoever wants to lies down at its end, pulls the edge over himself
// and rolls: once round, and he is a roulade. A head looks out at one end, at the other a tail or two
// feet. When a friend comes near, the head goes in like that of a tortoise. The stick rolls it to
// and fro; whoever tugs at the tail unrolls it all.
// The rug lies from `west` two metres to the east, `half` to both sides of `mid`.
const rug={x:4.13,z:-5.532,w:2.095,d:.902},west=rug.x-rug.w/2,mid=rug.z,start=3.42;
const spot={x:3.95,z:-5.50,h:PI/2};
// How thick a roll, how high the middle of the body over its feet, what of the rug's width is used.
const sizes={dog:{r:.225,mid:.176,k:.58,z:.07},cat:{r:.165,mid:.135,k:.44,z:.03},girl:{r:.195,mid:0,k:.76,z:.40,more:.12}};
const kind=q=>q.dog?'dog':q.girl?'girl':'cat';
const time={in:h=>h==='girl'?3.1:2.7,out:h=>h==='girl'?2.1:1.9};

// Where the roll is: `x` of its middle, how far it is turned, how much the edge is curled over him.
function place(q){
  const {t,phase,time:c}=q,s=sizes[kind(q)],turn=2*PI*s.r*(1+(s.more||0)),g=q.girl;let run=0,curl=0,down=0;
  if(phase==='in'){down=g?go(t,.25,.95):go(t,.15,.6);curl=g?go(t,.95,1.45):go(t,.55,1.0);run=g?way(t,[1.4,0],[2.65,1.04],[2.9,.985],[3.1,1]):way(t,[.95,0],[2.1,1.05],[2.35,.98],[2.6,1])}
  else if(phase==='stay'){down=curl=run=1}
  else{run=1-go(t,.05,g?.95:.85);curl=1-go(t,g?.82:.74,g?1.12:1.0);down=1-go(t,g?1.0:.9,g?1.5:1.3)}
  let extra=0;
  if(phase==='stay')extra=.5*q.wig+.05*sin(c*1.1)*(1-q.found)+.07*sin(c*26)*q.found+.12*sin(c*13)*q.stir;
  q.run=run;q.curl=curl;q.down=down;q.turned=-(run*2*PI*(1+(s.more||0))+extra);q.cx=start+run*turn+extra*s.r;q.r=s.r;
  // On the flat rug he lies lower than in the roll.
  q.cy=mix(s.mid||.105,s.r+.012,curl)+.10*sin(PI*q.knock)+.03*abs(sin(c*13))*q.stir;
  return s
}
function pet(q,o,f){
  const {t,phase,time:c,cats:p,dog}=q,s=place(q),k=q.down,inside=phase==='stay';let yaw=PI/2,x=q.cx,z=mix(q.z,mid,k);
  const spin=phase==='in'?bump(t,1.0,2.3):phase==='out'?bump(t,0,.9):0,dizzy=phase==='in'?hold(t,2.0,2.7,.15,.01):inside?1-go(t,.8,2.6):0;
  if(phase==='in'){yaw=PI/2*go(t,.02,.4);x=mix(q.x,q.cx,go(t,.02,.5));if(!dog){p.wiggle=hold(t,.1,.55,.15)}o.pace=.5*hold(t,.02,.4,.08);f.wag=1}
  else if(phase==='out'){yaw=mix(PI/2,PI,go(t,1.05,1.5));x=mix(q.cx,q.x,go(t,.9,1.3));
    // On his feet, but the balcony goes on turning.
    const w=hold(t,1.1,1.85,.15,.12);o.roll+=.10*sin(t*9)*w;f.hz=.35*sin(t*9+1)*w;f.wide=.8*w;o.side+=.05*sin(t*9)*w;o.pace=.45*w}
  if(dog)f.low=k;else{p.creep=k;p.flop=.75*k}
  // Level with the roll while it turns, afterwards the head comes up.
  const near=inside?q.near*(1-q.peek):0,out=inside?q.peek:0,flat=k*max(spin,dizzy*.55,phase==='out'?1-go(t,.5,1):0,phase==='in'?1-go(t,2.1,2.6):0);
  const back=dog?.27:.19,pull=back*near+(dog?-.03:-.02)*out,deep=pull*k;
  f.aim=k*mix(1,.0,go(1-flat,.2,1)*(1-near));f.ax=0;f.ay=s.mid+.035;f.az=(dog?.64:.42);f.neck=-.3*near+.5*out;
  if(k>.5){
    // He looks to where one looks at him.
    const live=(1-flat)*(1-near);f.hy=(dog?.80:.62)*live*(1-.25*out)+(.30*sin(c*.9)+.2*q.wig)*live;f.hz=(.5*sin(c*5.2)*dizzy+.12*sin(c*1.3))*live+.25*sin(c*30)*q.stir;f.hx=(dog?.20:.0)*live-.25*out;
    f.wide=max(f.wide,.85*dizzy,.6*q.near,.5*out);f.mouth=max(f.mouth,.4*spin,.28*live*(1-dizzy));f.tongue=dog?.75*live*go(t,1.2,2)*(inside?1:0):0;f.shut=.35*spin
  }
  const a=c*(dog?8.5+4*q.near:5),w=.5+.3*sin(c*1.2)+.7*q.stir+.5*q.near;
  if(k>.3)q.tail=[mix(-.4,dog?-1.12:-1.62,k)-.15*q.found,0,((dog?.44:.38)*sin(a)*w)*k];
  const phi=q.turned*k;
  to(q,o,x+s.mid*sin(phi),z+deep);o.y+=(q.cy-s.mid*cos(phi))*k;o.yaw=yaw;o.roll+=-phi;q.ground=0;q.shade=1-.4*k
}
function girl(q,o,f){
  const {t,phase,time:c}=q,s=place(q),inside=phase==='stay';let yaw=PI/2,x=q.cx,z=mid,pitch=0,y=0,lie=1,kneel=0,hands=0;const feet=mid+s.z+.05,tip=-.52;
  if(phase==='in'){
    // On her knees, on her tummy, a tug at the edge, and off.
    yaw=PI/2*go(t,0,.35);kneel=hold(t,.2,.78,.25,.2);lie=go(t,.45,.98);x=mix(q.x,q.cx,go(t,0,.5));z=mix(q.z,feet,go(t,.42,1.0));o.pace=.4*hold(t,0,.35,.08);
    hands=hold(t,.42,1.25,.2,.25);f.laugh=.5*hold(t,1.35,2.6,.2,.2);f.mouth=.5*hold(t,1.5,2.5,.2)
  }else if(phase==='stay')z=feet;
  else{
    lie=1-go(t,.98,1.45);kneel=hold(t,1.12,1.75,.25,.25);z=mix(feet,q.z,go(t,1.0,1.55));yaw=mix(PI/2,PI,go(t,1.45,1.95));x=mix(q.cx,q.x,go(t,1.0,1.5));hands=hold(t,.85,1.4,.12,.25);f.laugh=.8*hold(t,.1,2.0,.1,.1);
    const w=hold(t,1.45,2.05,.15,.08);o.roll+=.07*sin(t*9)*w;f.hz=.25*sin(t*9+1)*w;o.pace=.4*w
  }
  const spin=phase==='in'?hold(t,1.35,2.6,.2,.3):phase==='out'?hold(t,0,.9,.08,.2):0,near=inside?q.near*(1-q.peek):0,out=inside?q.peek:0,dizzy=phase==='in'?hold(t,2.4,3.1,.2,.01):inside?1-go(t,.6,2.2):0;
  pitch=1.46*lie;f.kneel=kneel;
  // The arms stay outside: stretched over her head while it turns, then on the floor before her.
  const free=phase==='in'?go(t,.95,1.35):phase==='out'?1-go(t,.75,1):1;hands=max(hands,free);
  if(hands>0){f.right=f.left=hands;f.rx=-mix(.17,mix(.15,.06,spin),free);f.lx=-f.rx;f.ry=f.ly=mix(mix(.62,1.0,lie),mix(1.10+.02*sin(c*1.3),1.22,spin),free);f.rz=f.lz=mix(mix(.32,.09,lie),mix(.15,.03,spin),free);
    // Rolled up she lies half on her side: the lower hand props her, the upper one holds the rug before
    // her chest, and waves from there when she looks out.
    const u=free*(1-spin)*(inside?1:phase==='in'?go(t,2.5,2.95):1-go(t,0,.15));
    if(u>0){const w=go(out,.2,.8),n=near*(1-w);f.lx=mix(f.lx,mix(mix(.07,.04,n),.17+.055*sin(c*10),w),u);f.ly=mix(f.ly,mix(mix(.835,1.03,n),.875+.02*cos(c*10),w),u);f.lz=mix(f.lz,mix(mix(.205,.17,n),.315,w),u);f.rz=mix(f.rz,.115,u);f.rx=mix(f.rx,-.13,u);f.ry=mix(f.ry,1.06,u)}}
  if(lie>.5){
    const up=(lie-.5)*2*(1-spin);f.neck=.5*up*(1-near);f.lean=-.7*up*(1-.8*near);f.hx=-.85*up*(1-.55*near)+.1*sin(c*1.7)*up*(1-.6*near);f.hy=(1.02+.14*sin(c*.9)+.2*q.wig)*up*(1-.12*near);f.hz=(tip*(1-.7*near)+.16*sin(c*5)*dizzy+.07*sin(c*.8))*up;
    if(inside){f.laugh=max(.55*hold((c*.27)%1,.5,.9,.1),.7*q.stir,.8*q.found,.3*out);f.wide=max(.5*dizzy,.45*out);f.shut=.95*near*(1-q.found)*(1-.7*hold((c*.31)%1,.70,.86,.04));f.mouth=max(f.mouth,.16*near*(1-q.found)*(.5+.5*sin(c*2.2)));z+=.07*near-.04*out}
  }
  q.toes=lie*(phase==='in'?go(t,2.7,3.1):phase==='out'?1-go(t,0,.2):1);o.pace+=.12*q.found;
  y=q.cy*lie;to(q,o,x,z);o.y+=y;const w=o.roll;
  if(lie>.02)rolled(q,o,q.turned*lie,q.heading+yaw,pitch,w);else{o.yaw=yaw;o.pitch=pitch}
  q.shade=1-.4*lie
}

export const roll={
  id:'rug',room:'balcony',label:'Рулетик!',icon:'nook-rug',time,
  spots:[spot],near:.9,finger:[[3.3,.02,mid,.24],[3.75,.02,mid,.24],[4.2,.02,mid,.24],[4.7,.02,mid,.24]],
  finders:[[1.45,-.28],[1.45,.02],[1.15,.36]],
  // The roll lies right across the balcony. Whoever looks for him does it behind it, whoever looks on
  // stands in the door: nobody walks to and fro through him.
  look:[[5.74,-5.32],[5.40,-5.50],[4.5,-4.66],[3.0,-5.30]],
  grab:q=>[q.cx?q.cx-spot.x:.8,(q.girl?-.02:q.dog?-.0:-.0)+(q.girl?-.52:q.dog?-.46:-.34),.18],
  pose(q,o,f){(q.girl?girl:pet)(q,o,f)},after:toes,
  shot(q,wide){
    const k=q.crowd,m=(a,b)=>a+(b-a)*k,g=q.girl?1:0,e=g&&q.phase==='out'?go(q.t,.9,1.6):0,r=q.phase==='stay'?1:q.phase==='in'?go(q.t,1,2.2):1-go(q.t,0,.45),x=mix(3.62,4.62,r);
    return wide?[m(mix(2.80,3.24,r),2.95-.12*e),m(mix(1.12+.22*g,.80-.16*g,r),1.15+.15*e),m(-6.30,-6.30),x+.08*g,m(mix(.22+.16*g,.25,r),.3)+.16*e,m(mix(-5.62,-5.76,r),-5.66),m(mix(56,q.dog||g?44:39,r)+(4-r)*g,50)]:[m(mix(2.76,3.0,r),2.85),m(mix(1.30,1.05,r)+.1*g,1.35),m(-6.32,-6.32),x-.10*g,m(mix(.25+.16*g,.24,r),.3)+.16*e,m(-5.70-(.10+.22*g)*r,-5.70),m(mix(68,60,r)+4*g,67)]
  },
  prop(kit){
    const T=kit.T,decor=kit.decor('balcony'),cx=rug.x-4.425,cz=rug.z+5.825,end=cx+rug.w/2;
    const lie=decor.children.filter(m=>m.isMesh&&m.material.map)[0],gone=kit.loose('balcony',[cx-rug.w/2-.1,-.02,cz-.475],[end-.0105,.021,cz+.475]);
    // The painted rug itself, only that this one can be bent.
    const material=new T.MeshLambertMaterial({map:lie&&lie.material.map,side:T.DoubleSide}),nx=62,nz=15,S=sheet(T,nx,nz,material),{pos,uv}=S;kit.scene.add(S.mesh);S.mesh.name='Nook rug';
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const o=j*nx+i;uv[2*o]=i/(nx-1);uv[2*o+1]=1-j/(nz-1)}
    let on=false;
    function hide(v){if(on===v)return;on=v;if(lie)lie.visible=!v;S.mesh.visible=v;v?gone.makeScale(0,1,1).setPosition(end-.008,0,0):gone.identity()}
    return {
      update(list,dt,t){
        const q=list[0];if(!q||!(q.curl>.001)&&!(q.run>.001)){hide(false);return}
        hide(true);
        const s=sizes[kind(q)],curl=max(.002,q.curl)*q.k,R=s.r,uc=q.cx-west,layer=.017,top=.0165,wild=q.stir+.6*q.found,high=q.cy-R-.012;
        for(let i=0;i<nx;i++){
          const u=rug.w*i/(nx-1),d=uc-u,a=d>0?curl*d/(R+layer):0,r=d>0?(R-layer*d/(2*PI*R)*curl)/curl:0,wound=d>0?curl*min(1,d/.42):0,near=d>0?curl:curl*max(0,1+d/.16);
          const x=d>0?q.cx-r*sin(a):west+u,y=d>0?r*(1-cos(a)):0,w=wound*wound*(3-2*wound);
          for(let j=0;j<nz;j++){
            const v=2*j/(nz-1)-1,o=(j*nx+i)*3,k=mix(1,s.k,w),z=mid+v*rug.d/2*k;
            // Narrow at the neck and the hips, folds where it is pushed together, a breath.
            const e=abs(v),slim=(1-.16*e*e*e*e+.05*(1-e))*(1+.012*sin(t*3)*(1-e)),fold=(1-s.k)*.022*cos(v*nz*.5*PI)+.004*sin(v*9+u*23)+.006*wild*sin(v*7+t*26);
            const px=x-q.cx,py=y-R;pos[o]=d>0?q.cx+px*(1+w*(slim-1)+w*fold/R):x;
            pos[o+1]=top+max(0,(d>0?R+py*(1+w*(slim-1)+w*fold/R):y)+high*(d>0?w:near*near*.8));pos[o+2]=z
          }
        }
        S.light()
      },
      reset(){hide(false)}
    }
  },
  cues:h=>h==='girl'?[['in',.7,'fluff',.5],['in',1.1,'rub',.5],['in',1.5,'whirl',.7],['in',1.6,'giggle',.6],['in',2.65,'dizzy',.6,'stars',[.84,.66,.52]],['out',.05,'whirl',.8,'fluff'],['out',.95,'thump',.6,'puffs'],['out',1.4,'dizzy',.5]]:
    [['in',.3,'rub',.4],['in',.75,'fluff',.6],['in',1.05,'whirl',.7],['in',2.1,'dizzy',.6,'stars',h==='dog'?[.88,.52,.58]:[.52,.38,.40]],['out',.05,'whirl',.8,'fluff'],['out',.85,'thump',.6,'puffs'],['out',1.15,'dizzy',.5]]
};
