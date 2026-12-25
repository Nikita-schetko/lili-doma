// What the children in the yard do with their arms, legs and faces, and what a hero does with them.
// Only numbers, no three: kids-model.js bends the bones. Arms are measured from the shoulder in lengths
// of the arm: (0,-1,0) hangs down, x is outwards, z forward. See kids.js for the codes.
import {LIFE,JUMP,BOO,PET,LICK,FIVE,HIDE,PEACE,LOOK,COPY,AHA,CALL,TAG,DOWN,GAV,MEW,HOP,WAVE} from './kids.js';
const {PI,sin,cos,min,max,abs}=Math;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,smooth=x=>{x=clamp(x);return x*x*(3-2*x)},go=(t,a,b)=>smooth((t-a)/(b-a)),hold=(t,a,b,e=.18)=>go(t,a,a+e)*(1-go(t,b-e,b));
export const rest={squat:0,sit:0,kneel:0,lean:0,roll:0,twist:0,hx:0,hy:0,hz:0,mouth:.2,shut:0,squash:0,ride:0,
  // The two arms: how much, and where to. `r` is his right one, on the side of −X.
  r:0,rx:0,ry:-1,rz:0,l:0,lx:0,ly:-1,lz:0,shake:0};
const arm=(o,s,k,x,y,z)=>{if(k<=0)return;const w=max(o[s],k);if(k>=o[s]*.5||!o[s]){const m=o[s]>0?k/(k+o[s]*(1-k)):1;o[s+'x']+=(x-o[s+'x'])*m;o[s+'y']+=(y-o[s+'y'])*m;o[s+'z']+=(z-o[s+'z'])*m}o[s]=w};
const both=(o,k,x,y,z)=>{arm(o,'r',k,x,y,z);arm(o,'l',k,x,y,z)};
// Laughing with the whole belly.
function laugh(o,k,t){if(k<=0)return;const b=sin(t*17);o.mouth=max(o.mouth,k*(.75+.25*b));o.shut=max(o.shut,.85*k);o.lean+=k*(.16+.07*b);o.hx-=k*(.22+.05*b);o.shake+=k*.012*b;both(o,k,-.30,-.52,.42)}
function clap(o,k,t){const p=abs(sin(t*9));both(o,k,-.22-.0+.22*p,-.28,.62);o.mouth=max(o.mouth,.6*k)}

export function kidPose(o,k,core,t){
  Object.assign(o,rest);const {i,code:c,t:T,arg}=k,winter=core.winter,small=i===2,moving=clamp(k.speed*2.2);
  if(c===LIFE){
    if(i===0){
      // Both hands on the bar. While he looks at somebody one of them waves.
      const on=k.rest>0&&k.look?hold(k.rest,.4,4,.4):0;arm(o,'l',1,-.12,-.36,.80);arm(o,'r',1-on,-.12,-.36,.80);o.ride=winter?0:1;o.lean=winter?.24*moving:.12*moving;
      if(on)arm(o,'r',on,.42+.2*sin(t*9),.62,.24);o.mouth=.35+.2*sin(t*3)*moving
    }else if(i===1){
      const work=k.there&&(winter||k.work<1);
      if(work){o.squat=1;o.lean=.36;o.hx=.36;
        if(winter){const p=sin(t*5.2);both(o,1,-.18,-.52-.10*p,.68);o.mouth=.25}
        else{arm(o,'r',1,-.12+.30*sin(t*4.1),-.74,.62+.12*sin(t*2.7));arm(o,'l',1,-.02,-.45,.42);o.hz=.12*sin(t*.8);o.mouth=.18+.14*sin(t*2)}
        // Now and then she looks up at whoever has come.
        if(k.look){const u=.5+.5*sin(t*.9+1);o.hx-=.5*smooth(u*1.6-.4)}
      }else if(k.there){both(o,1,.38,.72,.10);o.mouth=.8;o.hx=-.1}
    }else{
      // The cone in his hand, in winter the bucket.
      const has=core.time>k.had;
      if(!winter&&has){const lick=smooth(sin(t*1.7)*1.5-.3)*(1-moving);arm(o,'r',1,-.24,-.30+.13*lick,.62-.10*lick);o.hx=.10*lick;o.mouth=.2+.3*lick;o.shut=.5*lick}
      else if(winter)both(o,.55,.42,-.78,.12);
      if(!k.pal&&k.there){o.lean=.22;o.hx=.25}
    }
    laugh(o,hold(k.glee,0,2.6,.35),t)
  }else if(c===JUMP||c===BOO){
    const up=hold(T,0,.62,.08),d=c===BOO?.95:.75;both(o,up,.42,d,.12);o.mouth=max(.2,up);o.squash=.22*hold(T,.48,.78,.08);o.hx=-.14*up;o.wide=up;
    // First the big eyes, then he sees who it was.
    const gasp=hold(T,.55,1.2,.12);arm(o,'l',gasp,-.24,-.34,.34);o.mouth=max(o.mouth,.45*gasp);
    laugh(o,hold(T,1.1,c===BOO?3.3:2.9,.2),t);if(c===BOO){const p=hold(T,1.7,2.7,.2);arm(o,'r',p,.02,-.12,.86);o.roll=.05*sin(t*8)*p}
  }else if(c===PET){const k1=hold(T,.05,3.3,.3);o.squat=k1*(small?.5:.85);o.lean=.26*k1;o.hx=.30*k1;arm(o,'r',k1,-.10,-.66,.60+.16*sin(t*4.6));o.mouth=.4;o.shut=.35*k1*(.5+.5*sin(t*1.5));o.hz=.12*k1}
  else if(c===LICK){const w=hold(T,.45,1.9,.15);o.squat=.35*hold(T,.05,2.6,.25);o.hx=-.16*w;o.shut=max(o.shut,w);both(o,w*.9,-.34,-.02,.40);o.roll=.09*sin(t*13)*w;laugh(o,hold(T,1.7,2.8,.2),t);o.mouth=max(o.mouth,.85*w)}
  else if(c===FIVE){const u=hold(T,.1,1.05,.2);o.squat=.14*u;arm(o,'r',u,.02,.10,.90);o.mouth=.6;o.twist=.24*u;const f=hold(T,1.0,2.1,.18);both(o,f,.30,.82,.06);o.shut=.6*f}
  else if(c===HIDE){if(k.there){o.squat=.86-.62*smooth(sin(T*1.5)*2.2-.9);both(o,1,-.20,-.22,.46);o.hx=-.05;o.wide=1;o.mouth=.15}else{both(o,1,.35,.5,.25);o.mouth=.8}}
  else if(c===PEACE){const h=hold(T,.2,2.6,.3);both(o,h,-.02,-.06,.86);o.lean=.16*h;o.shut=.7*h;o.mouth=.5;o.roll=.08*sin(t*3.4)*h}
  else if(c===LOOK){if(i===0||i===2&&winter||k.t>2.5)both(o,hold(T,.4,5.2),.34,.80+.1*sin(t*11),.1);else clap(o,hold(T,.3,5.2),t);o.mouth=.8;o.hx=-.12}
  else if(c===COPY){
    const s=hold(T,.35,1.15,.12);
    if(arg===GAV){both(o,hold(T,.1,1.2,.15),-.16,-.38,.44);o.lean=.30*s;o.hx=-.34*s;o.mouth=s*(.6+.4*sin(T*26));o.squat=.3*hold(T,.1,1.3)}
    else if(arg===MEW){arm(o,'r',hold(T,.1,1.6,.2),-.24,-.02+.10*sin(T*12),.40);o.hz=.24*s;o.mouth=.8*s;o.shut=.7*s}
    else if(arg===HOP){both(o,hold(T,.2,.8,.12),.46,.66,.08);o.squat=.45*hold(T,.05,.38,.1);o.squash=.3*hold(T,.74,1.1,.08);o.sit=hold(T,.72,1.5,.12);o.mouth=.7}
    else{arm(o,'r',hold(T,.1,1.6,.2),.40+.2*sin(T*11),.66,.16);o.mouth=.6}
    laugh(o,hold(T,1.2,1.8,.15),t)
  }else if(c===AHA){both(o,hold(T,.05,.85,.12),.30,-.55,.02);o.lean=.16*hold(T,.05,.85,.12);o.hx=-.10;o.hz=.16*hold(T,.05,.9);o.mouth=.6;laugh(o,hold(T,.85,2,.15),t)}
  else if(c===CALL){both(o,k.speed<.6?1:.4,.36,.78,.1);o.mouth=.8}
  else if(c===DOWN){o.sit=go(T,0,.25);laugh(o,1,t);o.roll=.10*sin(t*4.3)}
  else if(c===TAG){
    if(k.shy>0){const h=go(2.6-k.shy,0,.2);both(o,h,-.36,.05,.40);o.squat=.38*h;o.hx=.14*h;o.shut=h;o.mouth=.12}
    else if(k.puff>0){if(core.time-(k.scared||-9)<2)laugh(o,1,t);else{const p=sin(t*10);o.lean=.56;o.squat=.30;both(o,1,-.02,-.72,.40);o.mouth=.55+.35*p;o.shake=.01*p;o.hx=-.42}}
    else if(k.win>0||core.tag.key==='bow'||core.tag.key==='swap'){both(o,1,.36,.82+.08*sin(t*12),.08);o.mouth=.9}
    else if(core.tag.key==='flee'){both(o,.9,-.02,-.02+.12*sin(t*13),.86);o.mouth=.7;o.lean=.12}
    else if(k.speed<.7){arm(o,'r',1,.36+.2*sin(t*10),.70,.2);arm(o,'l',1,-.05,-.4,.3);o.mouth=.7;o.hz=.14*sin(t*5)}
    else{o.mouth=.75;both(o,.5,.52,-.30,.20)}
  }
  // His head turns to whoever he looks at.
  if(k.look&&!o.shut||k.look&&c!==LIFE)o.look=1;else o.look=0;
  o.hx+=0;o.bucket=0;return o
}

// ---- The heroes: hands up for «Бу!», a palm for a palm, a tongue, a cheek. `f` is a set of `plain`.
export function heroPose(f,h,code,t,T,a,k){
  f.k=clamp(min(t/.16,(T-t)/.28));const s=smooth(t/.2),pet=h!=='girl',sc=1,dx=k.x-a.x,dz=k.z-a.z,ch=cos(a.heading),sh=sin(a.heading),x=dx*ch-dz*sh,z=dx*sh+dz*ch;
  if(code===BOO){f.mouth=1;f.wide=1;if(pet){f.rear=.55*s;if(h!=='dog')f.arch=.5}else{const w=.05*sin(t*30);f.right=f.left=1;f.rx=-.24-w;f.lx=.24+w;f.ry=f.ly=1.06;f.rz=f.lz=.24;f.lean=.16}}
  else if(code===FIVE){f.right=1;const c=clamp(1-abs(t-.62)/.4);f.rx=-.06;f.ry=.80+.20*(t<.62?smooth(t/.4):1);f.rz=.16+.20*c;f.flat=1;f.mouth=.5;f.laugh=t>.7?1:0}
  else if(code===LICK){f.tongue=1;f.lap=1;f.mouth=.4;f.wag=1;f.rear=.30*s}
  else if(code===PET){f.rub=1;f.shut=.9;f.arch=.35;f.lefty=0}
  else if(code===PEACE){if(pet){f.sit=1;f.hx=-.2;f.shut=.6;f.wag=1}else{f.right=f.left=1;f.rx=-.16;f.lx=.16;f.ry=f.ly=.86;f.rz=f.lz=.30;f.shut=.8;f.mouth=.3}}
  else if(code===95){f.laugh=1;f.mouth=.9;f.shut=.9;f.hz=.16*sin(t*22);if(!pet){f.right=f.left=1;f.rx=-.09;f.lx=.09;f.ry=f.ly=.74;f.rz=f.lz=.17}else f.squash=.10+.08*sin(t*20)}
  else{f.wide=1;f.mouth=.5;if(pet)f.rear=.35;else{f.right=f.left=1;f.rx=-.12;f.lx=.12;f.ry=f.ly=.84;f.rz=f.lz=.36;f.lean=.2}}
  return f
}
