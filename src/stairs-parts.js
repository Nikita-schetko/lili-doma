import * as T from 'three';
import {group,box as brick,cyl} from './kit.js';
import {floors} from './stairs-paint.js';
import {hall,landing} from './stairs-hall.js';

// Our stairwell as one sees it through an open door: `below` the hall behind the entrance, for
// the yard, `above` the landing on the fourth floor, for the flat. Real shapes, all of them part
// of the one mesh of the door (yard/door-mesh.js), so that they shift against each other when one
// walks past and cost nothing extra. Everything is given as one looks in: x to the right, y up,
// the door hangs near z 0 and the room goes on into −z. `f` is the forge, `base` a group that
// stands where the door is.
//
// The light is worked out once for every corner: how much of the dusk, of the lamp on the
// ceiling and of the open lift falls on it. A shader mixes the three (`shine`), so the lamp can
// go on and the lift can open without a real light in the scene.
const {PI,exp,max,min,abs,sin,cos,hypot}=Math;
// Thin things need few corners: at this distance nobody counts them.
const forms={},form=(id,make)=>forms[id]||(forms[id]=make()),up=new T.Vector3(0,1,0);
const box=(g,c,x,y,z,w,h,d)=>brick(g,c,x,y,z,w,h,d);
function ball(g,c,x,y,z,a,b=a,d=a){const m=brick(g,c,x,y,z,1,1,1),n=max(a,b,d)>.12?9:max(a,b,d)>.045?7:5;m.geometry=form('ball'+n,()=>new T.SphereGeometry(1,n,n-2));m.scale.set(a,b,d);return m}
function rod(g,c,a,b,r){
  const m=brick(g,c,0,0,0,1,1,1),p=new T.Vector3(...a),v=new T.Vector3(...b).sub(p);m.geometry=form('rod',()=>new T.CylinderGeometry(1,1,1,5,1,true));
  m.position.copy(p).addScaledVector(v,.5);m.scale.set(r,v.length(),r);m.quaternion.setFromUnitVectors(up,v.normalize());return m
}
const sum=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];

function kitchen(f,base,{lamps,cabin,day,room,fill=.05,dusk=.15}){
  base.updateWorldMatrix(true,true);
  const M=base.matrixWorld.clone(),I=M.clone().invert(),v=new T.Vector3(),n=new T.Vector3(),q=new T.Vector3();
  const world=p=>{v.set(p[0],p[1],p[2]).applyMatrix4(M);return [v.x,v.y,v.z]};
  // From one lamp onto a corner: nearer is brighter, and what faces it.
  const from=(p,m,l,soft)=>{const x=l[0]-p.x,y=l[1]-p.y,z=l[2]-p.z,d=hypot(x,y,z)||1e-3;return (l[3]||1)*max(0,(m.x*x+m.y*y+m.z*z)/d*.86+.14)/(1+d*d*soft)};
  // Corners of a room are a little darker.
  const nook=(p,m)=>{
    let k=1;const [x0,x1,y0,y1,z0,z1]=room;
    for(const [d,own] of [[p.x-x0,m.x],[x1-p.x,m.x],[p.y-y0,m.y],[y1-p.y,m.y],[p.z-z0,m.z],[z1-p.z,m.z]])if(abs(own)<.7)k*=1-.42*exp(-max(0,d)/.26);
    return k
  };
  const shed=(p,m)=>{
    const a=nook(p,m);let d=dusk*(.8+.2*m.y),l=fill*(.85+.15*m.y),c=0;
    for(const q of day)d+=.62*from(p,m,q,.34);for(const q of lamps)l+=from(p,m,q,.4);
    // Out of the lift the light falls to the front only, and widens.
    const z=p.z-cabin.z;if(z>-.02){const w=cabin.w*.5+z*.85,k=min(1,max(0,(w+.35-abs(p.x-cabin.x))/.6)),s=max(0,(-m.z)*.7+m.y*.8+.16);c=k*k*(3-2*k)*s*1.7/(1+z*z*.3)}
    return [d*a,l*a,c*a]
  };
  const lit=(p,m)=>shed(q.copy(p).applyMatrix4(I),n.copy(m).transformDirection(I));
  const own=(...s)=>()=>s;
  // A flat piece: `a`, `b`, `c` are lower left, lower right, upper left, cut into n by m. The
  // picture `id` is laid on every piece, or once over all of them with `whole`.
  function sheet(id,a,b,c,nx,ny,{color=0xffffff,light=lit,part=0,whole=false,hole=null,area=[0,0,1,1]}={}){
    const at=(s,t)=>[0,1,2].map(i=>a[i]+(b[i]-a[i])*s+(c[i]-a[i])*t);
    for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
      if(hole&&hole((i+.5)/nx,(j+.5)/ny))continue;
      const s=[i/nx,(i+1)/nx],t=[j/ny,(j+1)/ny],k=whole?[s[0],s[1],t[0],t[1]]:[0,1,0,1],[u0,v0,u1,v1]=area;let e=0;
      const uv=[[k[0],k[2]],[k[1],k[2]],[k[1],k[3]],[k[0],k[3]]].map(([x,y])=>[u0+(u1-u0)*x,v0+(v1-v0)*y]);
      f.quad([at(s[0],t[0]),at(s[1],t[0]),at(s[1],t[1]),at(s[0],t[1])].map(world),id,{leaf:part,glow:2,color,light,map:()=>uv[e++]})
    }
  }
  // Shapes of kit.js, drawn by `make` into a group of their own.
  function shapes(make,light=lit,part=0){const g=new T.Group();base.add(g);make(g);f.solid(g,part,2,light);base.remove(g)}
  return {sheet,shapes,own,inverse:I}
}
// A wall in its two paints: `a` and `b` are its ends [x,z] on the floor, seen from the front; a
// third number lifts an end, for the slanting line along the steps. The oil paint is one picture
// from the floor to its dark line at the shoulder, cut into three.
const line=1.5;
function strips(k,a,b,floor,n,opt){
  const p=(q,h)=>[q[0],floor+(q[2]||0)+h,q[1]];
  for(let j=0;j<3;j++)k.sheet('oil',p(a,line*j/3),p(b,line*j/3),p(a,line*(j+1)/3),n,1,Object.assign({area:[0,j/3,1,(j+1)/3]},opt))
}
function walls(k,a,b,floor,top,n,opt){
  strips(k,a,b,floor,n,opt);const y=floor+line,m=max(1,Math.round((top-y)/.8));
  k.sheet('lime',[a[0],y+(a[2]||0),a[1]],[b[0],y+(b[2]||0),b[1]],[a[0],top+(a[2]||0),a[1]],n,m,opt)
}

// The lift stands in the back wall: `x` its middle, `y` the floor before it, `z` the wall.
export const cage={w:.84,h:1.96,go:.37};
const q0=new T.Vector3();
function lift(k,x,y,z){
  const {w,h}=cage,l=x-w/2,r=x+w/2,t=y+h,deep=1.05,own=k.own;
  // The cabin: honey-coloured boards, a mirror over the rail, a warm lid, a floor of rubber. It is
  // dark as long as the doors are shut.
  const in0=z-.1,back=in0-deep,a=l-.13,b=r+.13,lid=t+.12;
  const glow=s=>(p,m)=>{q0.copy(p).applyMatrix4(k.inverse);const h=(q0.y-y)/(lid-y),d=(in0-q0.z)/deep;return [.04,.015,s*(.42+.62*h)*(.62+.38*d)]};
  const side=(x,za,zb)=>k.sheet('cabin',[x,y,za],[x,y,zb],[x,lid,za],2,3,{light:glow(1),whole:true});
  k.sheet('cabin',[a,y,back],[b,y,back],[a,lid,back],4,4,{light:glow(1.5),whole:true});side(a,in0,back);side(b,back,in0);
  k.sheet('white',[a,y+.002,in0+.1],[b,y+.002,in0+.1],[a,y+.002,back],1,1,{color:0x6f5d50,light:own(.05,.02,.62)});
  k.sheet('white',[a,lid,back],[b,lid,back],[a,lid,in0],1,1,{color:0xffe9bd,light:own(.06,.02,1.6)});
  k.sheet('glass',[l+.1,y+1.02,back+.012],[r-.1,y+1.02,back+.012],[l+.1,y+1.8,back+.012],1,1,{light:own(.07,.03,1.3)});
  k.shapes(g=>{for(const d of [-1,1])box(g,0x9a6a3a,x+d*(w/2-.09),y+1.41,back+.02,.03,.82,.03);for(const h of [1.01,1.81])box(g,0x9a6a3a,x,y+h,back+.02,w-.15,.03,.03);rod(g,0xf4ead2,[l,y+.88,back+.07],[r,y+.88,back+.07],.02)},own(.04,.015,.85));
  k.shapes(g=>box(g,0xffffff,x,lid-.02,in0-deep/2,.5,.03,.5),own(.08,.03,1.9));
  // Its two leaves, each slides behind its half of the wall.
  for(const s of [-1,1]){
    const a=s<0?l:x,b=s<0?x:r;
    k.sheet('slide',[a,y+.012,z-.05],[b,y+.012,z-.05],[a,t,z-.05],1,3,{part:10+s,whole:true,area:s<0?[0,0,1,1]:[1,0,0,1]})
  }
  // The portal, the sill with its groove, the number above.
  k.shapes(g=>{
    const c=0xc9c0b2;for(const s of [-1,1])box(g,c,x+s*(w/2+.055),y+h/2+.05,z+.012,.11,h+.1,.13);box(g,c,x,t+.06,z+.012,w+.22,.12,.13);
    box(g,0x8d857b,x,y+.004,z-.01,w,.016,.16);box(g,0x4d4742,x,y+.013,z-.045,w,.004,.03);
    box(g,0x2a2022,x,t+.235,z+.035,.3,.17,.05)
  });
  numbers(k,x-.1,t+.165,z+.062,.2,.14)
}
function numbers(k,x,y,z,w,h){k.sheet('digits',[x,y,z],[x+w,y,z],[x,y+h,z],1,1,{part:20,light:k.own(1.25,.35,.1),area:[0,0,1/floors,1]})}
function plate(k,x,y,z){k.sheet('call',[x-.075,y,z],[x+.075,y,z],[x-.075,y+.36,z],1,1,{light:k.own(.72,.5,.25)});numbers(k,x-.045,y+.215,z+.003,.09,.1)}
// A round lamp of milk glass under the ceiling.
function lamp(k,x,y,z,own=1){k.shapes(g=>{cyl(g,0xffffff,x,y-.02,z,.12,.12,.04,12)});k.shapes(g=>{ball(g,0xfff4dc,x,y-.1,z,.15,.115,.15)},k.own(.55*own,1.35,0))}
function radiator(k,x,y,z,along,n=7){
  k.shapes(g=>{for(let i=0;i<n;i++){const d=(i-(n-1)/2)*.105;box(g,0xe9e3d4,along?x:x+d,y+.4,along?z+d:z,along?.13:.082,.56,along?.082:.13)}for(const h of [.18,.62])along?box(g,0xd9d2c1,x,y+h,z,.05,.05,n*.105+.1):box(g,0xd9d2c1,x,y+h,z,n*.105+.1,.05,.05)})
}
const leaves=[0x5f9c57,0x7db368,0x4b8550];
function geranium(g,x,y,z,s=1,bloom=0xf2596a){
  cyl(g,0xc9724a,x,y+.075*s,z,.085*s,.06*s,.15*s,9);cyl(g,0xdd8a60,x,y+.15*s,z,.095*s,.095*s,.03*s,9);
  for(let i=0;i<7;i++){const a=i*2.4,r=(.04+.035*(i%3))*s;ball(g,leaves[i%3],x+r*cos(a),y+(.2+.035*(i%3))*s,z+r*sin(a),.062*s,.03*s,.055*s)}
  for(let i=0;i<4;i++){const a=i*1.9+.5,r=.055*s;ball(g,i%2?bloom:0xff8c98,x+r*cos(a),y+(.33+.035*(i%2))*s,z+r*sin(a),.042*s)}
}
// A tabby, curled up and asleep on her cushion: she belongs to the whole house.
function sleeper(g,x,y,z){
  brick(g,0xcf6f63,x,y+.035,z,.32,.07,.5,.03);box(g,0xf0d9bd,x,y+.066,z,.26,.02,.42,.008);
  const f=0x9c8f82,d=0x6f6359,w=0xefe7da;
  ball(g,f,x,y+.13,z+.01,.115,.085,.165);for(let i=0;i<4;i++){const s=box(g,d,x-.02,y+.196-.006*i*i,z-.06+i*.045,.13,.02,.018,.006);s.rotation.z=.12}
  ball(g,f,x-.05,y+.135,z+.15,.075,.066,.07);ball(g,w,x-.1,y+.115,z+.16,.034,.028,.034);ball(g,0xe08a86,x-.132,y+.122,z+.16,.009);
  for(const k of [-1,1]){const e=cyl(g,d,x-.045,y+.2,z+.15+k*.042,.004,.03,.055,5);e.rotation.x=k*.2}
  for(const k of [-1,1])box(g,0x3f3631,x-.112,y+.147,z+.156+k*.03,.012,.007,.024);
  rod(g,f,[x-.04,y+.095,z-.13],[x-.115,y+.09,z-.04],.024);rod(g,d,[x-.115,y+.09,z-.04],[x-.12,y+.09,z+.06],.024)
}

// ---- Behind the entrance. z is `u` of `spot` in yard/door.js.
export function below(f,base,{winter,front,floor}){
  const {foot,top,back,rise,x0,x1}=hall,y0=floor,y1=floor+rise,low=2.9,high=3.5,n=5,run=(foot-top)/(n-1),up=rise/n;
  const k=kitchen(f,base,{room:[x0,x1,y0,high,back,front+.4],cabin:{x:0,z:back,w:cage.w},
    lamps:[[0,low-.2,-1.95,.78],[0,high-.2,-4.45,.36],[1.2,3.7,-6.5,.5]],day:[[-.9,1.3,front+.1,.5],[0,1.3,front+.1,.5],[.9,1.3,front+.1,.5]]});
  // Floor, steps and landing.
  k.sheet('tiles',[x0,y0,front],[x1,y0,front],[x0,y0,foot],8,5);
  for(let i=0;i<n;i++){
    const z=foot-run*i,y=y0+up*i;
    k.sheet('stone',[x0,y,z],[x1,y,z],[x0,y+up,z],4,1,{area:[0,.62,1,1]});
    if(i<n-1)k.sheet('stone',[x0,y+up,z],[x1,y+up,z],[x0,y+up,z-run],4,1,{area:[0,0,1,.8]})
  }
  k.sheet('tiles',[x0,y1,top],[x1,y1,top],[x0,y1,back],8,4);
  // Walls. Over the steps the ceiling is higher.
  for(const s of [-1,1]){
    const x=s<0?x0:x1,side=(a,b,y,h,m,to=0)=>s<0?walls(k,[x,a],[x,b,to],y,h,m):walls(k,[x,b,to],[x,a],y,h,m);
    side(front,foot,y0,low,4);side(foot,top,y0,high,2,rise);side(top,back,y1,high,3);
    const e=s<0?[foot,top,0,rise]:[top,foot,rise,0];k.sheet('white',[x,y0-.2+e[2],e[0]],[x,y0-.2+e[3],e[1]],[x,y0+e[2],e[0]],2,1,{color:0x74503c})
  }
  k.sheet('lime',[x0,low,foot],[x1,low,foot],[x0,low,front],6,4);k.sheet('lime',[x0,high,back],[x1,high,back],[x0,high,foot],4,3);
  // The back wall around the lift, and to the right of it the flight that goes on up.
  const w=cage.w/2,go=.72;
  walls(k,[x0,back],[-w,back],y1,high,3);walls(k,[w,back],[go,back],y1,high,1);k.sheet('lime',[-w,y1+cage.h,back],[w,y1+cage.h,back],[-w,high,back],3,1);
  k.sheet('lime',[go,y1+2.24,back],[x1,y1+2.24,back],[go,high,back],2,1);
  for(let i=0;i<7;i++){const z=back-.06-i*.26,y=y1+i*.15;k.sheet('stone',[go,y,z],[x1,y,z],[go,y+.15,z],1,1,{area:[0,.62,1,1]});k.sheet('stone',[go,y+.15,z],[x1,y+.15,z],[go,y+.15,z-.26],1,1,{area:[0,0,1,.8]})}
  strips(k,[x1,-7.1,1.05],[x1,back],y1,3);k.sheet('lime',[x1,y1+line+1.05,-7.1],[x1,y1+line,back],[x1,5.2,-7.1],2,2);k.sheet('lime',[go-.02,y1+1,-7.08],[x1+.02,y1+1,-7.08],[go-.02,5.2,-7.08],2,3);
  k.sheet('stone',[go,y1,back+.01],[x1,y1,back+.01],[go,y1,back-.07],2,1,{area:[0,0,1,.8]});k.sheet('white',[x1,y1+.85,-7.1],[x1,y1-.2,back],[x1,y1+1.06,-7.1],3,1,{color:0x74503c});
 k.sheet('lime',[go,y1,back],[go,y1,-7.1],[go,4.6,back],3,3);
  lift(k,0,y1,back);plate(k,w+.2,y1+1.02,back+.006);
  k.shapes(g=>{
    // The rail between the steps and the way for prams, and the two irons on which these roll.
    const c=0x4f8a86,h=.86,x=.78,a=[x,y0+h,foot+.12],b=[x,y1+h,top-.1];
    rod(g,0x9a5f3c,a,b,.026);rod(g,0x9a5f3c,b,[x,y1+h,top-.42],.026);
    for(let i=0;i<5;i++){const t=i/4,p=sum(a,sum(b,a,-1),t),y=y0+rise*max(0,t*1.02);box(g,c,x,(p[1]+y)/2,p[2],.028,p[1]-y,.028)}
    box(g,c,x,y1+h/2,top-.42,.03,h,.03);
    for(const i of [1.02,1.42]){const m=box(g,0x9aa2a4,i,(y0+y1)/2+.055,(foot+top)/2+.03,.13,.02,hypot(foot-top+.2,rise));m.rotation.x=Math.atan2(rise,foot-top+.2)}
    // The rail of the flight behind.
    for(let i=0;i<4;i++)box(g,c,go+.05,y1+.5+i*.3,back-.2-i*.5,.026,.9,.026);rod(g,0x9a5f3c,[go+.05,y1+.92,back-.1],[go+.05,y1+1.94,back-1.75],.026)
  });
  // Left: the letter boxes, one of them never quite shuts, and the board with the notices.
  const px=x0+.13,pz=-2.42,pw=.29,ph=.2;
  k.shapes(g=>{box(g,0x4a7a98,x0+.062,y0+1.31,pz+pw*1.5,.124,ph*3+.03,pw*4+.03);box(g,0x7fb0cd,x0+.07,y0+1.635,pz+pw*1.5,.15,.02,pw*4+.07)});
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){
    const z=pz+i*pw+pw/2,y=y0+1.01+j*ph;
    if(i===2&&j===1){
      // Something colourful has come for somebody.
      k.shapes(g=>{const q=group(g,px+.0,y+.01,z,0);box(q,0x16303f,.0,ph/2-.01,-pw/2,.004,ph-.03,pw-.03);const e=box(q,0xfff3c9,.018,.075,-pw*.45,.05,.1,.16);e.rotation.x=.16;box(q,0xef6a72,.046,.1,-pw*.42,.004,.035,.05).rotation.x=.16});
      const t=.95,s=sin(t)*pw,c=cos(t)*pw,o=[px,y+.01,z-pw];k.sheet('post',[px+s,y-.004,z-pw+c],[px,y+.006,z-pw],[px+s,y-.004+ph-.012,z-pw+c],1,1);k.sheet('post',o,[px+s,y-.004,z-pw+c],[px,y+.004+ph,z-pw],1,1,{color:0xb9c9d2});continue
    }
    k.sheet('post',[px,y+.004,z],[px,y+.004,z-pw+.008],[px,y+ph-.004,z],1,1)
  }
  k.sheet('board',[x0+.02,y1+1.02,top-.18],[x0+.02,y1+1.02,back+.34],[x0+.02,y1+1.7,top-.18],2,1,{whole:true});
  // Right: the radiator, over it a shelf with the plant and the cat of the house.
  radiator(k,x1-.12,y0+.02,-1.95,true,8);
  k.shapes(g=>{box(g,0xd8b083,x1-.17,y0+.93,-1.95,.34,.035,1.16);for(const z of [-1.45,-2.45])box(g,0xa9784c,x1-.05,y0+.84,z,.08,.16,.03);geranium(g,x1-.17,y0+.945,-1.5);sleeper(g,x1-.18,y0+.945,-2.12)});
  // On the landing somebody's pram, and what children leave behind in the hall.
  k.shapes(g=>pram(group(g,-1.18,y1,-4.62,.75)));
  k.shapes(g=>winter?sledge(group(g,x0+.16,y0,-1.72,0)):scooter(group(g,x0+.2,y0,-1.75,0)));
  lamp(k,0,low,-1.95);lamp(k,0,high,-4.45);return k
}
function pram(g){
  const mint=0x7cc4b4,dark=0x5b625f,pale=0xfff1dc;
  brick(g,mint,0,.56,.02,.36,.2,.66,.05);box(g,pale,0,.665,.09,.33,.05,.48,.02);
  // The hood, open to the front, with a scalloped rim.
  for(let i=0;i<4;i++){const a=.15+i*.42,b=box(g,i%2?0x69b3a3:mint,0,.68+.19*sin(a+.25),-.12-.22*cos(a+.25)+.02,.37,.035,.17,.012);b.rotation.x=PI/2-a-.25}
  for(const s of [-1,1])box(g,mint,s*.178,.73,-.16,.012,.2,.26,.005);
  for(const s of [-1,1])for(const z of [-.22,.25]){const w=cyl(g,dark,s*.19,.14,z,.14,.14,.03,12);w.rotation.z=PI/2;const h=cyl(g,pale,s*.208,.14,z,.075,.075,.012,7);h.rotation.z=PI/2}
  for(const s of [-1,1]){rod(g,0xb9c0bf,[s*.16,.16,-.22],[s*.16,.48,.2],.012);rod(g,0xb9c0bf,[s*.16,.16,.25],[s*.16,.48,-.18],.012);rod(g,0xb9c0bf,[s*.15,.6,.3],[s*.15,.95,.56],.012)}
  rod(g,0x4a4038,[-.16,.95,.56],[.16,.95,.56],.018);ball(g,0xffb84d,.06,.73,.22,.055);ball(g,0xffb84d,.06,.79,.25,.036)
}
// A wooden sledge, stood up against the wall under the letter boxes.
function sledge(g){
  const q=group(g,.02,0,0,0);q.rotation.z=.16;
  for(const z of [-.17,.17]){rod(q,0xd2574b,[0,.05,z],[0,.82,z],.014);rod(q,0xd2574b,[0,.82,z],[.09,.9,z],.014);for(const y of [.22,.62])box(q,0xd2574b,.045,y,z,.09,.02,.018)}
  for(let i=0;i<4;i++)box(q,i%2?0xf0c078:0xe3ab62,.095,.42,-.15+i*.1,.018,.66,.082,.006);
  rod(q,0x5a86c4,[.09,.9,-.17],[.16,.6,0],.008);rod(q,0x5a86c4,[.16,.6,0],[.09,.9,.17],.008)
}
function scooter(g){
  const q=group(g,.04,0,0,0);q.rotation.z=.1;
  box(q,0x57b6d6,0,.09,.02,.11,.03,.5,.01);for(const z of [-.27,.3]){const w=cyl(q,0x44484d,0,.07,z,.07,.07,.03,8);w.rotation.z=PI/2;const h=cyl(q,0xfff3dc,0,.07,z,.035,.035,.036,6);h.rotation.z=PI/2}
  rod(q,0xf4c84a,[0,.1,-.24],[0,.74,-.16],.018);rod(q,0x44484d,[0,.74,-.16],[.16,.76,-.16],.016);rod(q,0x44484d,[0,.74,-.16],[-.05,.76,-.16],.016);
  ball(g,0xef6a5a,.03,.11,.52,.11);box(g,0xfff3dc,.03,.11,.52,.224,.03,.03)
}

// ---- The landing on the fourth floor, seen from our hall.
export function above(f,base,{front=-.06,floor=-.012}={}){
  const {back,x0,x1,lift:at}=landing,y=floor,high=2.62,w=cage.w/2,wx=-.62,ww=.86,w0=y+.92,w1=y+2.12;
  const k=kitchen(f,base,{room:[x0,x1,y,high,back,front+.3],cabin:{x:at,z:back,w:cage.w},lamps:[[.0,high-.2,-1.35,1.05]],day:[[wx,1.5,back+.25,.85],[wx,1.4,-1.2,.3]],dusk:.24});
  k.sheet('tiles',[x0,y,front],[x1,y,front],[x0,y,back],8,7);k.sheet('lime',[x0,high,back],[x1,high,back],[x0,high,front],5,5);
  walls(k,[x0,front],[x0,back],y,high,5);walls(k,[x1,back],[x1,front],y,high,5);
  walls(k,[x0,back],[wx-ww/2,back],y,high,1);k.sheet('oil',[wx-ww/2,y,back],[wx+ww/2,y,back],[wx-ww/2,w0,back],2,2,{whole:true,area:[0,0,1,.61]});k.sheet('lime',[wx-ww/2,w1,back],[wx+ww/2,w1,back],[wx-ww/2,high,back],2,1);
  walls(k,[wx+ww/2,back],[at-w,back],y,high,1);walls(k,[at+w,back],[x1,back],y,high,2);k.sheet('lime',[at-w,y+cage.h,back],[at+w,y+cage.h,back],[at-w,high,back],3,1);
  lift(k,at,y,back);plate(k,at-w-.18,y+1.0,back+.006);
  // The window with our own season in it, the sill, the plant; the warmth comes from below.
  k.sheet('window',[wx-ww/2,w0,back-.03],[wx+ww/2,w0,back-.03],[wx-ww/2,w1,back-.03],1,1,{light:k.own(1.18,.12,0)});
  k.shapes(g=>{box(g,0xfdfaf0,wx,w0-.02,back+.09,ww+.14,.045,.26);geranium(g,wx-.22,w0,back+.1,1.05);box(g,0xf3ead6,wx,w1+.04,back+.02,ww+.12,.08,.05);for(const s of [-1,1])box(g,0xf3ead6,wx+s*(ww/2+.03),(w0+w1)/2,back+.02,.06,w1-w0,.05)});
  radiator(k,wx,y+.02,back+.12,false,7);
  // The neighbours: a padded door, a mat, a pair of small boots.
  for(const [x,s] of [[x1-.004,1],[x0+.004,-1]]){
    const a=s>0?-2.35:-1.45,b=s>0?-1.45:-2.35;
    k.sheet('padded',[x,y,a],[x,y,b],[x,y+2,a],2,3,{whole:true});k.shapes(g=>{for(const z of [-2.39,-1.41])box(g,0xa9784c,x-s*.012,y+1.02,z,.05,2.06,.08);box(g,0xa9784c,x-s*.012,y+2.05,-1.9,.05,.08,1.06)});
    k.sheet('doormat',s>0?[x-.62,y+.012,-1.6]:[x+.08,y+.012,-1.6],s>0?[x-.08,y+.012,-1.6]:[x+.62,y+.012,-1.6],s>0?[x-.62,y+.012,-2.2]:[x+.08,y+.012,-2.2],1,1)
  }
  k.shapes(g=>{for(const z of [-2.5,-2.62])box(g,0xf2b53c,x1-.12,y+.09,z,.2,.18,.085,.03)});
  lamp(k,0,high,-1.35);return k
}
