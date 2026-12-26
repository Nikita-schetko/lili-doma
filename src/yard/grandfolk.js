// Grandma and grandpa. Cousins of the girl in walker.js and of the neighbours in people.js,
// but with faces that live and with real hands. One skinned mesh and one draw call for each.
//   makeGrand('gran'|'gramps',season) → {root,update(dt,p),settle(p),hand:{l,r},head,lap,book,points,height,gap,sitting}
// `root` stands on the ground and looks along +Z, her or his left is +X. Every number of `p` may be left
// out, everything melts into everything else:
//   speed m/s · look yaw of the head, radians · nod −1…1, + is down · twist yaw of the chest, radians
//   sit 0…1 with `seat`, the height of the cushion over the feet: .46 a chair, 0 the car (.27). The hips
//     go back by `gap`: root = top of the cushion + gap·(forward) − seat·(up), `sitting` {y,z} for the car
//   lean −1…1 sideways, + towards the other one: he sits on her left, she on his right · bend 0…1 down to a child · crouch 0…1
//   beside: with sit, nap and lean over .5 the head lies on the shoulder next to it. Either [x,y,z] of that
//     shoulder (points.shoulder of the other one) in the space of root, or how far the two roots are apart (.72)
//   reach {l:[x,y,z],r:[…]} targets for the palms in the space of root; body and hips help when it is far.
//     palm {l:[x,y,z],r:[…]} where the palm looks; without it a fist looks down, an open hand up
//   grip {l,r} 0 open, 1 fist · point {l,r} the forefinger stays straight
//   hug 0…1 with child {x,z,h} (0, .42, 1.32): both palms on the back of a child who faces root
//   wave −1…1 (+ the left hand, − the right one) · read 0…1 (a book hangs on `book`) · search 0…1 pats
//     the pockets · shh 0…1 a finger on the lips · slap 0…1 slaps the knee
//   laugh · nap · chew · talk · wonder 0…1 · smile −.4…1 (.35) · wink −1…1 (+ the left eye)
//   eyes 1 open, 0 shut, up to 2 wide · glasses 0 gone, 1 on (also when nothing is said), 2 on the forehead,
//     3 askew, 4 in the right hand. A free hand moves them, .8 s in all; if both are busy they wait up to .8 s.
//     Askew they slip by themselves, 0 and 4 change at once, swift 1 does everything at once. slip 0…1: somebody
//     pushes them from the forehead down to where they sit askew. fit 0…1: in the hand (4) they no longer hang
//     from it, he holds them level before his nose, by the hinge · hat 1 on, 0 gone, 2 in the left hand (winter, grandpa) · coat 0 without the jacket (summer)
//   shoes 0 leaves the white socks · soles 0…1, sitting on the ground (seat .12): heels down, toes up, one sees them from below ·
//     toes 0…1 they wriggle, 1 is being tickled · wind 0…1 in the tuft
// `points` are places for the others to touch: crown, face, nose, mouth, moustache, nape, chest, belly, back,
// hem and, the right one first, cheek, shoulder, side, pocket, knee, hand, sole. settle() after a jump in space.
// update() answers true when a foot comes down.
import * as T from 'three';
import {texture,seed} from '../kit.js';
import {addHand} from './hands.js';

export const kinds=['gran','gramps'];

const {PI,sin,cos,abs,min,max,sqrt,exp,pow,acos,atan2,hypot,round}=Math;
const tau=2*PI,pair=[1,-1];
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
const mix=(a,b,t)=>a+(b-a)*t;
const ease=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)};
const num=(x,d=0)=>typeof x==='number'&&x-x===0?x:x===true?1:d;
const bell=(x,s)=>exp(-x*x/(s*s));
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
// A smooth line through [x,value] knots that never overshoots them.
function curve(knots){
  const n=knots.length,d=[],m=[];
  for(let i=0;i<n-1;i++)d.push((knots[i+1][1]-knots[i][1])/(knots[i+1][0]-knots[i][0]));
  for(let i=0;i<n;i++)m.push(i===0?d[0]:i===n-1?d[n-2]:d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]));
  return x=>{
    if(x<=knots[0][0])return knots[0][1];
    if(x>=knots[n-1][0])return knots[n-1][1];
    let i=0;while(x>knots[i+1][0])i++;
    const h=knots[i+1][0]-knots[i][0],t=(x-knots[i][0])/h,u=t*t,w=u*t;
    return (2*w-3*u+1)*knots[i][1]+(w-2*u+t)*h*m[i]+(3*u-2*w)*knots[i+1][1]+(w-u)*h*m[i+1]
  }
}

// ---- bones. The upper halves of the limbs live in the space of the root.
const PELVIS=0,SPINE=1,CHEST=2,HEAD=3,TUFT=4,GLASS=5,HAT=6,FLAP=7,ARM=9,FORE=10,TWIST=11,HAND=12,THIGH=17,SHIN=18,FOOT=19,SHOE=20,BONES=25;
const names=['Pelvis','Spine','Chest','Head','Tuft','Glasses','Hat','Flap L','Flap R','Arm L','Forearm L','Twist L','Hand L','Arm R','Forearm R','Twist R','Hand R','Thigh L','Shin L','Foot L','Shoe L','Thigh R','Shin R','Foot R','Shoe R'];
const parents={7:HAT,8:HAT,4:HEAD,10:9,11:10,12:10,14:13,15:14,16:14,18:17,19:18,20:19,22:21,23:22,24:23};

// ---- clay ------------------------------------------------------------
// Small smooth grids poured into one buffer, every vertex held by its bones. `live` grids are
// asked again for their places whenever the face moves; they come first in the buffer.
const P0=V(),P1=V(),P2=V(),tone=new T.Color(),idle=new T.Color();
function place(g,pos){
  const cols=g.m+1,{fs,fx,fy,fz}=g;
  for(let i=0;i<=g.n;i++)for(let j=0;j<=g.m;j++){
    g.at(i,j,P0,idle);const o=(g.base+i*cols+j)*3;pos[o]=P0.x*fs+fx;pos[o+1]=P0.y*fs+fy;pos[o+2]=P0.z*fs+fz
  }
}
function relief(g,pos,nor){
  const {base,n,m,wrap}=g,cols=m+1,side=g.flip?-1:1;
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    const l=(base+i*cols+(wrap?(j+m-1)%m:max(0,j-1)))*3,r=(base+i*cols+(wrap?(j+1)%m:min(m,j+1)))*3,d=(base+max(0,i-1)*cols+j)*3,u=(base+min(n,i+1)*cols+j)*3,o=(base+i*cols+j)*3;
    const ax=pos[r]-pos[l],ay=pos[r+1]-pos[l+1],az=pos[r+2]-pos[l+2],bx=pos[u]-pos[d],by=pos[u+1]-pos[d+1],bz=pos[u+2]-pos[d+2];
    const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,k=sqrt(x*x+y*y+z*z),s=k>1e-12?side/k:0;
    nor[o]=x*s;nor[o+1]=y*s;nor[o+2]=z*s
  }
  // Poles and corners borrow a direction from their neighbours.
  for(let e=0;e<2;e++){
    const i=e?n:0,k=e?n-1:1,q=(base+i*cols)*3;if(abs(nor[q])+abs(nor[q+1])+abs(nor[q+2])>.5)continue;
    let x=0,y=0,z=0;for(let j=0;j<=m;j++){const o=(base+k*cols+j)*3;x+=nor[o];y+=nor[o+1];z+=nor[o+2]}
    const l=sqrt(x*x+y*y+z*z)||1;for(let j=0;j<=m;j++){nor[q+j*3]=x/l;nor[q+j*3+1]=y/l;nor[q+j*3+2]=z/l}
  }
  for(let i=0;i<=n;i++)for(let e=0;e<2;e++){
    const o=(base+i*cols+(e?m:0))*3,q=(base+i*cols+(e?m-1:1))*3;
    if(abs(nor[o])+abs(nor[o+1])+abs(nor[o+2])<.5){nor[o]=nor[q];nor[o+1]=nor[q+1];nor[o+2]=nor[q+2]}
  }
}
function clay(blank){
  const pos=[],nor=[],rgb=[],uv=[],ids=[],bone=[],load=[],live=[],parts=[],skirts=[],marks={};
  const frame={x:0,y:0,z:0,s:1};let hold=PELVIS;
  function weigh(h){
    const l=(typeof h==='number'?[[h,1]]:h.filter(e=>e[1]>.004)).sort((a,b)=>b[1]-a[1]).slice(0,4);
    let sum=0;for(const e of l)sum+=e[1];
    for(let i=0;i<4;i++){bone.push(l[i]?l[i][0]:0);load.push(l[i]?l[i][1]/sum:0)}
  }
  // at(i,j,p,c) places a point, tints it and may answer with a shade.
  function sheet(color,n,m,at,o={}){
    const g={base:pos.length/3,n,m,at,wrap:o.wrap,flip:o.flip,uv:o.uv,fs:frame.s,fx:frame.x,fy:frame.y,fz:frame.z,rim:o.rim},cols=m+1,c=new T.Color(),own=new T.Color(color),h=o.hold||hold;
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const k=at(i,j,P0.set(0,0,0),c.copy(own)),f=k===undefined?1:k,t=o.uv?o.uv(i,j,P0):blank;
      rgb.push(c.r*f,c.g*f,c.b*f);uv.push(t[0],t[1]);nor.push(0,0,0);
      P0.multiplyScalar(g.fs);P0.x+=g.fx;P0.y+=g.fy;P0.z+=g.fz;pos.push(P0.x,P0.y,P0.z);
      weigh(typeof h==='function'?h(P0,i,j):h)
    }
    const tri=(a,b,d)=>{
      // Poles and hidden skin cost nothing.
      if(!o.live){P0.fromArray(pos,a*3);P1.fromArray(pos,b*3);P2.fromArray(pos,d*3);if(P0.distanceToSquared(P1)<1e-12||P1.distanceToSquared(P2)<1e-12||P0.distanceToSquared(P2)<1e-12)return}
      ids.push(a,b,d)
    };
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      if(o.skip&&o.skip(i,j))continue;
      const a=g.base+i*cols+j,b=a+1,u=a+cols;
      if(o.flip){tri(a,u,b);tri(b,u,u+1)}else{tri(a,b,u);tri(b,u+1,u)}
    }
    relief(g,pos,nor);
    if(o.rim)o.rim((i,j,v)=>v.toArray(nor,(g.base+i*cols+j)*3));
    if(o.live)live.push(g);parts.push(g);if(h.long)skirts.push(g);return g
  }
  // Rings [y,rx,rz,cz,cx,shade], from the lowest to the highest, become one skin.
  function loft(color,rings,{axis='y',sides=12,steps=1,square=1,tune,uv:map,hold:h,skip}={}){
    const rows=[],last=rings.length-1,get=(r,k)=>r[k]===undefined?k===5?1:0:r[k],z=axis==='z';
    for(let i=0;i<last;i++)for(let s=0;s<steps;s++){
      const t=s/steps,a=rings[max(0,i-1)],b=rings[i],d=rings[i+1],e=rings[min(last,i+2)];
      rows.push([0,1,2,3,4,5].map(k=>{
        const p=get(a,k),q=get(b,k),r=get(d,k),u=get(e,k);
        return .5*(2*q+(r-p)*t+(2*p-5*q+4*r-u)*t*t+(3*q-p-3*r+u)*t*t*t)
      }))
    }
    rows.push([0,1,2,3,4,5].map(k=>get(rings[last],k)));
    const bend=x=>square===1?x:(x<0?-1:1)*pow(abs(x),square);
    return sheet(color,rows.length-1,sides,(i,j,p,c)=>{
      const r=rows[i],a=j%sides/sides*tau,x=max(0,r[1])*bend(sin(a)),w=max(0,r[2])*bend(cos(a));
      if(z)p.set(r[4]+x,r[3]+w,r[0]);else p.set(r[4]+x,r[0],r[3]+w);
      const k=tune?tune(p,a,i/(rows.length-1),c):1;return r[5]*(k===undefined?1:k)
    },{wrap:true,flip:z,uv:map&&((i,j)=>map(j/sides,rows[i][0],i/(rows.length-1))),hold:h,skip})
  }
  const e=new T.Euler(),q=new T.Quaternion();
  function egg(color,x,y,z,rx,ry=rx,rz=rx,{seg=8,rows=seg*.6|0,rot,half=false,tune,uv:map,hold:h}={}){
    const spin=rot&&q.setFromEuler(e.set(...rot)).clone();
    return sheet(color,rows,seg,(i,j,p,c)=>{
      const a=j%seg/seg*tau,b=(half?PI*.5:PI)*(1-i/rows),r=sin(b);
      if(half)p.set(r*sin(a)*rx,r*cos(a)*ry,cos(b)*rz);else p.set(r*sin(a)*rx,cos(b)*ry,r*cos(a)*rz);
      const k=tune&&tune(p,c);
      if(spin)p.applyQuaternion(spin);p.x+=x;p.y+=y;p.z+=z;return k
    },{wrap:true,flip:half,uv:map&&((i,j)=>map(j/seg,i/rows)),hold:h})
  }
  // A tube along points. `flat` below 1 turns it into a strap.
  function cord(color,points,r,{n=8,sides=5,flat=1,thin=1,up=V(0,1,0),tune,closed=false,uv:map,hold:h}={}){
    const line=new T.CatmullRomCurve3(points.map(p=>p.isVector3?p:V(...p)),closed),rows=[];
    for(let i=0;i<=n;i++){
      const at=line.getPoint(i/n),t=line.getTangent(i/n),b=V().crossVectors(t,up).normalize();
      rows.push([at,b,V().crossVectors(b,t)])
    }
    return sheet(color,n,sides,(i,j,p,c)=>{
      const [at,b,u]=rows[i],a=j%sides/sides*tau,k=typeof r==='function'?r(i/n):r;
      p.copy(at).addScaledVector(b,sin(a)*k*thin).addScaledVector(u,cos(a)*k*flat);
      return tune&&tune(p,i/n,a,c)
    },{wrap:true,flip:true,uv:map&&((i,j)=>map(j/sides,i/n)),hold:h})
  }
  // Remembers which vertices and triangles something takes.
  function mark(name,make){const a=pos.length/3,b=ids.length,k=parts.length;make();marks[name]={a,b:pos.length/3,from:b,to:ids.length,parts:parts.slice(k)}}
  function geometry(){
    const geo=new T.BufferGeometry(),set=(k,data,size)=>geo.setAttribute(k,new T.Float32BufferAttribute(data,size));
    set('position',pos,3);set('normal',nor,3);set('color',rgb,3);set('uv',uv,2);set('skinWeight',load,4);
    geo.setAttribute('skinIndex',new T.Uint8BufferAttribute(bone,4));
    // What the jacket hides comes first and the jacket itself last: one range is drawn, with it or without.
    const cut=k=>marks[k]?ids.slice(marks[k].from,marks[k].to):[],under=cut('under'),coat=cut('coat'),off=k=>marks[k]||{from:0,to:0},u=off('under'),w=off('coat');
    const rest=ids.filter((v,i)=>!(i>=u.from&&i<u.to)&&!(i>=w.from&&i<w.to));geo.setIndex(under.concat(rest,coat));
    geo.userData.dressed=[under.length,rest.length+coat.length];geo.userData.light=coat.length?[0,under.length+rest.length]:geo.userData.dressed;
    geo.setDrawRange(...geo.userData.dressed);geo.userData.rims=[marks.rimL,marks.rimR].filter(Boolean).map(m=>[m.a,m.b]);return geo
  }
  return {sheet,loft,egg,cord,geometry,mark,marks,live,skirts,pos,nor,
    at(x,y,z=0,s=1){frame.x=x;frame.y=y;frame.z=z;frame.s=s},
    grip(h){hold=h}}
}

// ---- who is who ------------------------------------------------------
// Heights above the hip joint; `head` is the middle of the head over the neck. The girl is 1.32 m
// tall: he is a head and a half taller, she just enough to lay a cheek on her hat.
const bodies={
  gramps:{hip:.905,thigh:.425,shin:.41,ankle:.07,waist:.12,chest:.26,shoulder:.394,neck:.490,head:.193,big:1.17,span:.163,upper:.262,fore:.228,width:.074,foot:1.1,palm:1.26,gap:.47,
    stoop:.035,step:.88,swing:.95,bend:.92,thick:.066,lap:.078},
  gran:{hip:.735,thigh:.338,shin:.327,ankle:.07,waist:.10,chest:.215,shoulder:.326,neck:.414,head:.171,big:1.18,span:.156,upper:.212,fore:.186,width:.080,foot:.93,palm:1.14,gap:.40,
    stoop:.03,step:1.22,swing:.62,bend:.62,thick:.075,lap:.092}
};
// Faces, measured from the middle of the head.
const faces={
  gramps:{skin:'240,194,168',iris:['#3b4a55','#7f98a5','#b4c8cf'],ex:.0452,ey:-.0085,half:.0226,up:.0146,lo:.0106,ir:.0146,brow:'186,178,172',thick:2.0,lift:.0285,bow:.0045,tilt:.02,lash:0x5b4a44,wing:0,
    ny:-.0440,nw:.0160,nz:.0250,mouth:-.0925,mw:.0275,curl:.0100,lip:[0xc9877a,0xd49386],rosy:.42,age:1,shade:'128,96,82',wide:.0985,chin:1.2},
  gran:{skin:'248,206,184',iris:['#40534e','#7b9789','#a9bfa9'],ex:.0470,ey:-.0070,half:.0218,up:.0116,lo:.0096,ir:.0134,brow:'190,146,106',thick:1.05,lift:.0258,bow:.0050,tilt:-.14,lash:0x8a6250,wing:0,hood:1,
    ny:-.0440,nw:.0158,nz:.0205,mouth:-.0835,mw:.0285,curl:.0120,lip:[0xcd8078,0xd68f86],rosy:.40,age:1,shade:'170,104,66',wide:.106,chin:.25}
};
const JACKET={gramps:0x31343f,gran:0x404a78},WHITE=0xf4f3ef,JEANS=0x707c96;
const MILK=new T.Color(1.17,1.05,1.1);
const skinOf=F=>{const [r,g,b]=F.skin.split(',');return new T.Color().setRGB(r/255,g/255,b/255,T.SRGBColorSpace).multiply(MILK)};
const bright=(c,k=1.2)=>new T.Color(c).multiplyScalar(k);

// ---- the head as one formula, so that eyes, lips and hair lie exactly on it
const TOP=.1375;
const shapes={
  gramps:{kw:[[-1,.90],[-.92,.95],[-.8,1.01],[-.62,1.035],[-.42,1.02],[-.12,.995],[.1,.99],[.36,1.01],[.58,1.05],[.76,1.07],[.9,1.05],[1,1.03]],
    kf:[[-1,1.10],[-.89,1.06],[-.76,1.0],[-.62,.99],[-.44,.995],[-.22,.99],[0,1.02],[.22,1.07],[.44,1.11],[.62,1.12],[.8,1.12],[1,1.12]]},
  gran:{kw:[[-1,1.14],[-.92,1.16],[-.8,1.19],[-.62,1.19],[-.42,1.15],[-.12,1.06],[.1,1.0],[.36,1.01],[.58,1.04],[.76,1.05],[.9,1.03],[1,1.02]],
    kf:[[-1,1.05],[-.89,1.02],[-.76,.985],[-.62,.99],[-.44,1],[-.22,.995],[0,1.02],[.22,1.07],[.44,1.12],[.62,1.14],[.8,1.15],[1,1.15]]}
};
const kb=curve([[-1,1.12],[-.8,1.13],[-.65,1.06],[-.44,1.02],[-.15,1.01],[.15,1.06],[.44,1.1],[.65,1.1],[.84,1.08],[1,1.08]]);
const km=curve([[-1,.036],[-.87,.029],[-.65,.012],[-.36,-.004],[0,-.01],[.58,-.008],[1,-.004]]);
function makeSkull(kind,F){
  const kw=curve(shapes[kind].kw),kf=curve(shapes[kind].kf),soft=kind==='gran'?1:0;
  const bumps=(x,y)=>{
    const a=abs(x);
    return -.0052*bell(a-F.ex,.025)*bell(y-F.ey,.018)
      +(.0026-.0008*soft)*bell(a-F.ex*.9,.030)*bell(y-F.ey-F.lift,.012)
      +.0045*bell(x,.012)*bell(y+.028,.022)
      +.0040*bell(x,.032)*bell(y-F.mouth,.020)
      +(.0115+.0035*soft)*bell(a-.053-.003*soft,.026)*bell(y+.054+.004*soft,.026)
      -.0022*bell(a-.041,.007)*bell(y-F.mouth-.012,.016)*F.age
      +.0060*F.chin*bell(x,.020)*bell(y+.121,.012)
      +soft*(.0040*bell(a-.060,.022)*bell(y+.092,.018)+.0024*bell(a-F.ex-.012,.015)*bell(y-F.ey-.0125,.0075))
  };
  const wide=q=>F.wide*kw(q);
  const skull=(y,a,out)=>{
    const q=clamp(y/TOP,-1,1),s=sqrt(1-q*q),c=cos(a);
    out.x=wide(q)*s*sin(a);out.y=y;
    out.z=km(q)+(c>0?.1*s*kf(q)*c*(1.3-.3*c)+bumps(out.x,y)*ease(.12,.55,c):.1*s*kb(q)*c);
    return out
  };
  const face=(x,y)=>{
    const q=clamp(y/TOP,-1,1),s=sqrt(1-q*q),k=clamp(x/(wide(q)*s||1),-1,1),c=sqrt(1-k*k);
    return km(q)+.1*s*kf(q)*c*(1.3-.3*c)+bumps(x,y)*ease(.12,.55,c)
  };
  const faceNormal=(x,y,out)=>{
    const e=.002;return out.set((face(x-e,y)-face(x+e,y))/(2*e),(face(x,y-e)-face(x,y+e))/(2*e),1).normalize()
  };
  // A point over the skull in the direction d.
  const n=V(),scalp=(d,lift,out)=>{
    skull(d.y*TOP,atan2(d.x,d.z),out);
    n.set(out.x/(F.wide*F.wide),out.y/(TOP*TOP),(out.z-km(d.y))/.0105).normalize();
    return out.addScaledVector(n,lift)
  };
  // The same by the angle round the head and the height of a rim.
  const d=V(),over=(phi,rim,t,lift,out)=>{
    const o=acos(clamp(rim/TOP,-1,1))*t;
    return scalp(d.set(sin(o)*sin(phi),cos(o),sin(o)*cos(phi)),lift,out)
  };
  return {skull,face,faceNormal,scalp,over}
}

// ---- paint -----------------------------------------------------------
// One atlas for each: face, eye, teeth, hair, then the cloth: her big flowers or his jeans.
const WIDTH=1024,HEIGHT=512,FACE=[0,0,420,490],EYE=[426,4,200,152],TEETH=[426,162,200,92],LOCK=[426,260,200,248],PRINT=[632,4,388,252],WOOL=[632,262,188,118],FUR=[826,262,194,118],CLOTH=[632,386,138,122],WISP=[778,386,144,122],TASHES=[928,386,92,84],BLANK=[980,492];
const FX=.11,FY=.1175,FK=FACE[2]/(2*FX),EK=2630;
const spot=(r,u,v)=>[(r[0]+u*r[2])/WIDTH,1-(r[1]+v*r[3])/HEIGHT];
// Patches of an atlas cannot repeat, so they are mirrored. The turn has to fall on a vertex.
const zig=u=>{const k=abs(u)%2;return k>1?2-k:k};
const part=r=>(u,v)=>spot(r,mix(.012,.988,zig(u)),mix(.012,.988,zig(v)));
const inWool=part(WOOL),inFur=part(FUR),inPrint=part(PRINT),inCloth=part(CLOTH),inHair=part(LOCK),inTash=part(TASHES),inWisp=part(WISP);
const onFace=(x,y)=>spot(FACE,clamp((x+FX)/(2*FX),.005,.995),clamp((FY-y)*FK/FACE[3],.005,.995));
const blank=[BLANK[0]/WIDTH,1-BLANK[1]/HEIGHT];

// Large violet, pink and white flowers with turquoise leaves, one over the other.
function flowers(ctx,w,h,rnd){
  ctx.fillStyle='#1f9a95';ctx.fillRect(0,0,w,h);
  const petal=(l,b,c,line,tip)=>{
    ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(b,-l*.3,b*1.15,-l*.8,tip?0:b*.35,-l);if(!tip)ctx.quadraticCurveTo(0,-l*.92,-b*.35,-l);ctx.bezierCurveTo(-b*1.15,-l*.8,-b,-l*.3,0,0);ctx.fill();
    if(line){ctx.strokeStyle=line;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,-l*.25);ctx.lineTo(0,-l*.84);ctx.stroke()}
  };
  const ring=(n,l,b,c,line,turn=0,tip=false)=>{for(let i=0;i<n;i++){ctx.save();ctx.rotate(turn+i/n*tau);petal(l,b,c,line,tip);ctx.restore()}};
  const dot=(r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill()};
  const at=(x,y,k,a,draw)=>{ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(k,k);draw();ctx.restore()};
  const leaf=()=>{petal(27,8,'#35b7aa','#0f6f70',true);ctx.rotate(.9);petal(22,7,'#5fd0c0','#1a8683',true);ctx.rotate(-1.9);petal(23,7,'#249a96','#0f6f70',true)};
  const daisy=(a,b,line,eye)=>()=>{ring(13,31,5.6,'#3a1f58',null,.12,true);ring(13,30,4.9,a,line,0,true);ring(11,20,4,b,null,.2,true);dot(6,eye);dot(3,'#ffe08a')};
  const rose=(a,b,c)=>()=>{
    ring(6,27,13,a,null);ring(6,23,11,b,null,.5);ring(5,17,9,a,null,.2);ring(5,12,7,c,null,.7);dot(4.5,b);
    ctx.strokeStyle='rgba(74,28,96,.55)';ctx.lineWidth=1.3;for(const r of [6,11,16,21]){ctx.beginPath();ctx.arc(0,0,r,r*.7,r*.7+3.4);ctx.stroke()}
  };
  const blossom=(a,c)=>()=>{ring(5,17,8.5,'#5a3a86',null);ring(5,16,7.6,a,c);dot(4.2,'#d23f8f');dot(2,'#ffe9a8')};
  const kinds=[daisy('#a566cf','#c79be6','#6b3aa0','#4a2370'),rose('#8f6fd0','#b9a0ea','#e2d3fa'),daisy('#e85fae','#f59bd0','#b3307c','#5c1d58'),rose('#e06ab4','#f4a6d6','#fcd9ef'),blossom('#fff6fb','#d9b9e4'),blossom('#f7b9dd','#d9579f')];
  // Everything near an edge is drawn on both sides of the mirror by itself: the patch is folded there.
  const taken=[],lay=(n,r,list,k0,k1)=>{
    for(let i=0,q=0;i<n&&q<900;q++){
      const x=rnd()*w,y=rnd()*h;if(taken.some(t=>hypot(t[0]-x,t[1]-y)<(t[2]+r)*.68))continue;
      taken.push([x,y,r]);const j=list[i%list.length];at(x,y,mix(k0,k1,rnd()),rnd()*tau,typeof j==='number'?kinds[j|0]:j);i++
    }
  };
  for(let i=0;i<70;i++)at(rnd()*w,rnd()*h,.7+rnd()*.6,rnd()*tau,leaf);
  lay(17,30,[2,1,4.1,0,3],1.0,1.18);lay(22,17,[4,2,5,0,1],.60,.80);lay(60,10,[4,5,leaf,4,2],.42,.62)
}
function paint(kind,F,winter){
  const gran=kind==='gran';
  return texture(WIDTH,HEIGHT,ctx=>{
    const rnd=seed(gran?31:57);
    ctx.fillStyle='#fff';ctx.fillRect(0,0,WIDTH,HEIGHT);ctx.lineCap=ctx.lineJoin='round';
    const inside=(r,draw)=>{ctx.save();ctx.beginPath();ctx.rect(...r);ctx.clip();ctx.translate(r[0],r[1]);draw(r[2],r[3]);ctx.restore()};
    const glow=(x,y,rx,ry,c,a,hard=0)=>{
      ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
      const g=ctx.createRadialGradient(0,0,hard,0,0,1);g.addColorStop(0,'rgba('+c+','+a+')');g.addColorStop(.5,'rgba('+c+','+a*.52+')');g.addColorStop(1,'rgba('+c+',0)');
      ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
    };
    inside(FACE,(w,h)=>{
      const X=x=>(x+FX)*FK,Y=y=>(FY-y)*FK,soft=(x,y,rx,ry,c,a)=>glow(X(x),Y(y),rx*FK,ry*FK,c,a);
      ctx.fillStyle='rgb('+F.skin+')';ctx.fillRect(0,0,w,h);
      soft(0,.06,.08,.055,'255,236,220',gran?.5:.34);
      for(const s of pair){
        soft(s*.1,-.02,.03,.11,'208,122,94',.32);
        // Apple cheeks, a warm hollow over the eye and a soft shade under it.
        soft(s*.059,-.047,.043,.034,winter?'238,96,88':'240,118,104',F.rosy+(winter?.12:0));
        soft(s*(F.ex-.010),F.ey+F.up*.75,.030,.014,'198,122,100',.30);soft(s*F.ex,F.ey-F.lo-.008,.026,.009,'204,124,110',.24);
        soft(s*(F.ex-.029),F.ey-.002,.011,.015,'186,108,88',.22);
        soft(s*F.nw*.62,F.ny-.0100,.0052,.0036,'128,58,50',.62);
        soft(s*F.nw*1.25,F.ny-.004,.007,.010,'196,104,86',.26)
      }
      soft(0,F.ny+.001,.018,.014,'236,116,98',gran?.30:.40);soft(0,F.ny+.006,.007,.006,'255,246,238',.4);
      soft(0,F.ny-.0135,.018,.006,'190,102,84',.36);
      soft(0,F.mouth-.0225,.019,.005,'200,116,96',.32);soft(0,-.124,.02,.012,'255,232,218',.4);
      soft(0,-.141,.07,.017,'190,106,82',.5);
      const line=(pts,c,wide)=>{ctx.strokeStyle='rgba('+c+')';ctx.lineWidth=wide;ctx.beginPath();ctx.moveTo(X(pts[0][0]),Y(pts[0][1]));for(let i=1;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],e=i===pts.length-2;ctx.quadraticCurveTo(X(a[0]),Y(a[1]),X(e?b[0]:(a[0]+b[0])/2),Y(e?b[1]:(a[1]+b[1])/2))}ctx.stroke()};
      const wrinkle=(pts,a,wide)=>{line(pts,'214,136,114,'+a*.45,wide*2.6);line(pts,'186,106,86,'+a*.8,wide)};
      for(const s of pair){
        // Lines of someone who has laughed a lot.
        const o=F.ex+F.half,g=F.age;
        for(const [y0,y1,l] of [[.006,.013,.013],[-.001,.0015,.016],[-.008,-.012,.014]])wrinkle([[s*(o+.003),F.ey+y0*.6],[s*(o+.003+l*.5),F.ey+(y0+y1)*.5],[s*(o+.003+l),F.ey+y1]],.34*g,1.7);
        wrinkle([[s*F.nw*1.6,F.ny-.001],[s*(F.nw*1.6+.013),F.ny-.013],[s*(F.mw+.0135),F.mouth+.010],[s*(F.mw+.0135),F.mouth-.004]],gran?.26:.36,2.4);
        wrinkle([[s*(F.ex-.018),F.ey-F.lo-.0085],[s*(F.ex-.001),F.ey-F.lo-.0130],[s*(F.ex+.018),F.ey-F.lo-.0075]],.30*g,1.7);
        if(gran){wrinkle([[s*(F.ex-.017),F.ey+.0085],[s*(F.ex-.004),F.ey+.0158],[s*(F.ex+.014),F.ey+.0122],[s*(F.ex+.027),F.ey-.0005]],.46,2.0);soft(s*(F.ex+.012),F.ey+.0135,.018,.006,'255,232,214',.30);wrinkle([[s*(F.mw+.010),F.mouth-.010],[s*(F.mw+.0125),F.mouth-.020],[s*(F.mw+.0085),F.mouth-.030]],.10,2.4)}
        else wrinkle([[s*.0065,F.ey+.031],[s*.0085,F.ey+.024],[s*.0075,F.ey+.016]],.30,1.7)
      }
      if(!gran){
        wrinkle([[-.044,.0475],[-.022,.0525],[0,.0505],[.022,.0530],[.046,.0480]],.26,1.8);
        wrinkle([[-.034,.0650],[-.012,.0685],[.014,.0670],[.036,.0690]],.20,1.7);
        // Shaven cheeks are a little cooler.
        soft(0,-.112,.062,.030,'150,140,140',.20)
      }
      // Brows, stroke by stroke. The skin under them moves.
      const from=F.ex-F.half*1.0,to=F.ex+F.half*(gran?.98:1.10),arch=t=>F.ey+F.lift+F.bow*sin(PI*pow(t,1.05)*.95)+F.tilt*.02*(t-.5);
      for(const s of pair){
        for(let i=0;i<9;i++){const t=(i+.5)/9;soft(s*mix(from,to,t),arch(t),.0062,.0034*F.thick*pow(sin(PI*mix(.17,.96,t)),.7),F.brow,.45)}
        for(let i=0,n=gran?70:120;i<n;i++){
          const t=(i+rnd())/n,x=mix(from,to,t),w=.0030*F.thick*pow(sin(PI*mix(.17,.96,t)),.7),o=(rnd()*2-1)*w,rise=mix(.9,-.25,ease(0,.6,t)),l=gran?.0060:.0075;
          ctx.strokeStyle=gran?'rgba('+F.brow+',.60)':rnd()<.6?'rgba(236,232,228,.8)':'rgba(138,128,122,.55)';ctx.lineWidth=gran?1.5:1.7;
          ctx.beginPath();ctx.moveTo(X(s*x),Y(arch(t)+o));ctx.quadraticCurveTo(X(s*(x+l*.5)),Y(arch(t)+o+l*rise*.42),X(s*(x+l)),Y(arch(t)+o+l*rise*.45));ctx.stroke()
        }
      }
      // Hair and hats throw a little shade on the forehead.
      for(const s of pair)soft(s*.094,.045,.030,.085,F.shade,.40);
      if(gran||winter)soft(0,.112,.08,.03,F.shade,.42)
    });
    inside(EYE,(w,h)=>{
      const K=EK,R=F.ir*K;ctx.translate(w/2,h/2);
      ctx.fillStyle='#fffaf5';ctx.fillRect(-w,-h,2*w,2*h);
      const ring=(r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill()};
      glow(0,0,R*1.22,R*1.22,'120,100,90',.45,.72);
      ring(R,F.iris[0]);
      const g=ctx.createRadialGradient(0,R*.25,R*.25,0,0,R*.94);g.addColorStop(0,F.iris[2]);g.addColorStop(.5,F.iris[1]);g.addColorStop(1,F.iris[0]);ring(R*.93,g);
      for(let i=0;i<90;i++){
        const a=rnd()*tau,b=.45+rnd()*.12,c=.66+rnd()*.28;ctx.strokeStyle=rnd()<.55?'rgba(255,248,214,.22)':'rgba(20,24,28,.20)';ctx.lineWidth=1;
        ctx.beginPath();ctx.moveTo(cos(a)*R*b,sin(a)*R*b);ctx.lineTo(cos(a+.05)*R*c,sin(a+.05)*R*c);ctx.stroke()
      }
      ctx.save();ctx.beginPath();ctx.arc(0,0,R*.93,0,7);ctx.clip();glow(0,R*.66,R*.74,R*.46,'240,244,226',.35);glow(0,-R*.95,R*1.15,R*.75,'20,14,12',.68);ctx.restore();
      ring(R*.47,'#17100e');
      ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(R*.34,-R*.36,R*.26,R*.29,.3,0,7);ctx.fill();
      ctx.fillStyle='rgba(255,255,255,.75)';ctx.beginPath();ctx.arc(-R*.36,R*.42,R*.11,0,7);ctx.fill()
    });
    inside(TEETH,(w,h)=>{
      ctx.fillStyle='#6e222b';ctx.fillRect(0,0,w,h);glow(w/2,h*.98,w*.36,h*.40,'236,112,116',1,.3);
      for(const s of pair)[[0,20,33],[21,17,31],[39,16,31],[56,15,28],[72,14,25]].forEach(([x,tw,th])=>{
        const a=w/2+(s>0?x+.8:-x-tw+.8),t=ctx.createLinearGradient(0,0,0,th);t.addColorStop(0,'#e6d8cb');t.addColorStop(.4,'#fffaf0');t.addColorStop(1,'#fff6ea');
        ctx.fillStyle=t;ctx.beginPath();ctx.moveTo(a,0);ctx.lineTo(a,th-6);ctx.quadraticCurveTo(a,th,a+6,th);ctx.lineTo(a+tw-7,th);ctx.quadraticCurveTo(a+tw-1.6,th,a+tw-1.6,th-6);ctx.lineTo(a+tw-1.6,0);ctx.fill()
      });
      const dark=ctx.createLinearGradient(0,0,0,13);dark.addColorStop(0,'rgba(84,24,30,.7)');dark.addColorStop(1,'rgba(84,24,30,0)');ctx.fillStyle=dark;ctx.fillRect(0,0,w,13)
    });
    // Hair is grey here and gets its colour from the vertices.
    inside(LOCK,(w,h)=>{
      ctx.fillStyle='#d6d6d6';ctx.fillRect(0,0,w,h);
      for(const [n,lw,a] of [[30,9,.16],[120,2.6,.24],[320,1,.40]])for(let i=0;i<n;i++){
        const x=rnd()*w,y=-30+rnd()*h*.6,l=h*(.3+rnd()*.7),k=(rnd()-.5)*7,c=rnd()<.56?'255,255,255':'128,116,110';
        const t=ctx.createLinearGradient(0,y,0,y+l);t.addColorStop(0,'rgba('+c+',0)');t.addColorStop(.3,'rgba('+c+','+a+')');t.addColorStop(.7,'rgba('+c+','+a+')');t.addColorStop(1,'rgba('+c+',0)');
        ctx.strokeStyle=t;ctx.lineWidth=lw*(.6+rnd()*.8);ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+k,y+l/2,x,y+l);ctx.stroke()
      }
    });
    inside(PRINT,(w,h)=>{
      if(gran)return flowers(ctx,w,h,rnd);
      // Jeans: a dark blue twill, worn a little lighter in long upright streaks.
      ctx.fillStyle='#4a5f86';ctx.fillRect(0,0,w,h);
      for(let i=0;i<190;i++){const x=rnd()*w,y=rnd()*h,l=30+rnd()*150;ctx.strokeStyle=rnd()<.5?'rgba(150,172,206,.16)':'rgba(24,32,56,.17)';ctx.lineWidth=.8+rnd()*2;ctx.beginPath();ctx.moveTo(x,y-l/2);ctx.lineTo(x+(rnd()-.5)*3,y+l/2);ctx.stroke()}
      ctx.lineWidth=.8;for(let i=-h;i<w;i+=3.2){ctx.strokeStyle='rgba(206,218,238,.10)';ctx.beginPath();ctx.moveTo(i,h);ctx.lineTo(i+h,0);ctx.stroke()}
      // Mended with orange thread along the outer seam.
      for(const x of [5,11]){ctx.strokeStyle='rgba(196,140,84,.55)';ctx.lineWidth=1.3;ctx.setLineDash([5,3]);ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();ctx.setLineDash([])}
    });
    inside(WOOL,(w,h)=>{
      ctx.fillStyle='#8a8a8a';ctx.fillRect(0,0,w,h);
      for(let j=-1;j<9;j++)for(let i=0;i<9;i++)for(const s of pair){
        const x=i*21+10,y=j*15,g=222+(rnd()*33|0);
        ctx.lineWidth=7.4;ctx.strokeStyle='rgba(70,70,70,.7)';ctx.beginPath();ctx.moveTo(x+s*7.5,y);ctx.quadraticCurveTo(x+s*5.5,y+10,x+s*2,y+17);ctx.stroke();
        ctx.lineWidth=5.4;ctx.strokeStyle='rgb('+g+','+g+','+g+')';ctx.stroke()
      }
    });
    inside(FUR,(w,h)=>{
      ctx.fillStyle='#a2a2a2';ctx.fillRect(0,0,w,h);
      for(let i=0;i<900;i++){
        const x=rnd()*w,y=rnd()*h,a=PI/2+(rnd()-.5)*1.5,l=8+rnd()*11,g=i/900,c=round(mix(96,255,g*(.6+rnd()*.4)));
        ctx.strokeStyle='rgba('+c+','+c+','+c+',.75)';ctx.lineWidth=1+rnd()*1.4;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+cos(a)*l*.6,y+sin(a)*l*.5,x+cos(a+.4)*l,y+sin(a+.4)*l);ctx.stroke()
      }
    });
    // The jackets have a fine rib that catches the light.
    inside(CLOTH,(w,h)=>{
      ctx.fillStyle='#ececec';ctx.fillRect(0,0,w,h);
      for(let i=0;i<w;i+=2.4){ctx.fillStyle='rgba(255,255,255,.55)';ctx.fillRect(i,0,1.1,h)}
      for(let i=0;i<14;i++)glow(rnd()*w,rnd()*h,8+rnd()*22,20+rnd()*40,rnd()<.5?'255,255,255':'120,120,140',.20)
    });
    // Loose hair: thick at the roots above, single fine ends below with nothing between them. The
    // empty ground keeps a breath of the colour, or the cut would have a dark edge.
    ctx.clearRect(...WISP);
    inside(WISP,(w,h)=>{
      ctx.fillStyle='rgba(214,214,214,.06)';ctx.fillRect(0,0,w,h);
      for(let i=0;i<96;i++){
        const x=(i+rnd())/96*w,l=h*mix(.42,1,pow(rnd(),.8))*(1-.25*abs(x/w*2-1)),b=(rnd()-.5)*22,r=1.5+rnd()*2.3,c=i%3?224+rnd()*31|0:172+rnd()*30|0;
        ctx.fillStyle='rgb('+c+','+c+','+c+')';ctx.beginPath();ctx.moveTo(x-r,-2);ctx.quadraticCurveTo(x-r*.9+b*.25,l*.55,x+b,l);ctx.quadraticCurveTo(x+r*.9+b*.25,l*.55,x+r,-2);ctx.fill()
      }
    });
    if(gran)inside(TASHES,(w,h)=>{
      // Her neck: shade under the chin, a soft fold round the throat, two collar bones and a warm middle.
      const Y=y=>h*(.96-.92*(y-.309)/.146),fold=(pts,c,l)=>{ctx.strokeStyle=c;ctx.lineWidth=l;ctx.beginPath();ctx.moveTo(pts[0][0]*w,Y(pts[0][1]));ctx.quadraticCurveTo(pts[1][0]*w,Y(pts[1][1]),pts[2][0]*w,Y(pts[2][1]));ctx.stroke()};
      ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
      const g=ctx.createLinearGradient(0,Y(.455),0,Y(.366));g.addColorStop(0,'rgba(196,142,120,.60)');g.addColorStop(.28,'rgba(206,154,130,.34)');g.addColorStop(.52,'rgba(194,140,118,.36)');g.addColorStop(1,'rgba(214,150,124,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
      glow(w/2,Y(.352),w*.30,h*.22,'236,130,112',.20);glow(w/2,Y(.386),w*.07,h*.07,'150,84,68',.34);
      for(const [l,a] of [[9,.05],[5.5,.07],[3,.10]]){fold([[.10,.407],[.5,.394],[.90,.407]],'rgba(150,84,68,'+a*1.2+')',l);for(const s of pair)fold([[.5+s*.07,.3795],[.5+s*.24,.3765],[.5+s*.42,.3885]],'rgba(156,90,72,'+a+')',l)}
      for(const s of pair)fold([[.5+s*.08,.3835],[.5+s*.24,.3810],[.5+s*.42,.3930]],'rgba(255,255,255,.30)',2.4)
    });
    // White bristles, hardly darker between them.
    else inside(TASHES,(w,h)=>{
      ctx.fillStyle='#e4e2e0';ctx.fillRect(0,0,w,h);
      for(let i=0;i<260;i++){const x=rnd()*w,y=rnd()*h*.7-8,l=16+rnd()*34,k=(rnd()-.5)*9;ctx.strokeStyle=rnd()<.62?'rgba(255,255,255,.75)':'rgba(150,146,146,.30)';ctx.lineWidth=.9+rnd()*1.6;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+k*.3,y+l*.6,x+k,y+l);ctx.stroke()}
    });
    ctx.fillStyle='#fff';ctx.fillRect(BLANK[0]-12,BLANK[1]-12,24,24)
  })
}

// ---- the face --------------------------------------------------------
// `E` holds the mood. L and R are the own left (+X) and right side.
const calm=()=>({browL:0,browR:0,worry:0,joy:0,puffL:0,puffR:0,open:0,round:0,side:0,shutL:0,shutR:0,arc:0,wide:0,gx:0,gy:0,flutter:0,phase:0,tashL:0,tashR:0});
const ROWS=[-1,-.96,-.88,-.78,-.67,-.57,-.47,-.38,-.29,-.20,-.10,.0,.09,.17,.25,.34,.46,.62,.80,.93,1];
const HAIR={gran:0xecb67e,gramps:0xc2bab3},TASH=new T.Color(1.16,1.13,1.10);
function buildHead(c,kind,F,K,E,winter){
  const gran=kind==='gran',{skull,face,faceNormal}=K,skin=skinOf(F),n0=V(),D=V();
  // How far the mood moves the skin at x,y: [brow, inner brow, cheek, puff, jaw].
  const feel=(x,y,o)=>{
    const a=abs(x),b=bell(y-F.ey-F.lift,.0135);
    o[0]=b*bell(a-F.ex*.98,.034);o[1]=b*bell(a-F.ex*.5,.016);
    o[2]=bell(a-.054,.024)*bell(y+.046,.021);o[3]=bell(a-.058,.027)*bell(y+.074,.027);
    o[4]=ease(F.mouth+.004,F.mouth-.026,y)*ease(.105,.045,a)
  };
  // `xs[q]` is where it lies between the right cheek and the left one.
  const push=(o,k,xs,q,out)=>{
    const x=xs[q],s=x<0?-1:1,w=ease(-.012,.012,x),brow=E.browR+(E.browL-E.browR)*w,pf=E.puffR+(E.puffL-E.puffR)*w,ch=o[k+2],pu=o[k+3]*pf,j=o[k+4];
    out.x+=s*(ch*.0018*E.joy+pu*.0155)+j*.005*E.side;
    out.y+=o[k]*.0092*brow+o[k+1]*.0062*E.worry+ch*.0052*E.joy-j*.0205*E.open;
    out.z+=ch*.0052*E.joy+pu*.0145+o[k]*.0014*abs(brow);return out
  };
  const F5=[0,0,0,0,0];
  // A grid that is only pushed about: its resting places are worked out once.
  const pinned=(n,m,rest)=>{
    const at=new Float32Array((n+1)*(m+1)*8),o=V(),f=[0,0,0,0,0];
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const k=(i*(m+1)+j)*8,q=rest(i,j,o);feel(q?q[0]:o.x,q?q[1]:o.y,f);if(o.z<0)f[0]=f[1]=f[2]=f[3]=f[4]=0;
      at[k]=o.x;at[k+1]=o.y;at[k+2]=o.z;for(let e=0;e<5;e++)at[k+3+e]=f[e]
    }
    return (i,j,p)=>{const k=(i*(m+1)+j)*8;p.set(at[k],at[k+1],at[k+2]);push(at,k+3,at,k,p)}
  };
  const seam=(g,row,point)=>set=>{for(let j=0;j<=g;j++){const [x,y]=point(j);set(row,j,faceNormal(x,y,n0))}};

  // The skin of the head: fine in front, its back lies under the hair.
  const M=20,turnOf=j=>{const u=j/M*2-1;return PI*(.40*u+.60*u*u*u)},bare=curve(gran?[[0,.098],[.8,.075],[1.2,.05],[1.5,.045],[1.8,.030],[2.1,-.004],[2.5,-.040],[PI,-.046]]:[[0,1],[.9,1],[1.2,.1],[1.5,.07],[1.8,.038],[2.1,.0],[2.45,-.030],[PI,-.040]]);
  const lay=pinned(ROWS.length-1,M,(i,j,o)=>{skull(ROWS[i]*TOP,turnOf(j),o)});
  c.sheet(MILK,ROWS.length-1,M,(i,j,p,col)=>{lay(i,j,p);if(col!==idle)return mix(.80,1,ease(-1,-.66,ROWS[i]))},{live:true,
    uv:(i,j,p)=>onFace(cos(turnOf(j))>.02?p.x:(p.x<0?-1:1)*FX,ROWS[i]*TOP),
    skip:(i,j)=>ROWS[i]*TOP>bare(min(abs(turnOf(j)),abs(turnOf(j+1))))+.010});

  // The nose is a patch that rises out of the face, its edge has the light of the skin around.
  const {ny,nw,nz}=F,NM=12,NR=10,xs=j=>{const u=j/NM*2-1;return .0345*(.55*u+.45*u*u*u)},ys=i=>mix(ny-.0185,ny+.046,pow(i/NR,1.25));
  const bump=(x,y)=>{
    const a=abs(x),edge=ease(.0335,.0245,a)*ease(ny-.0180,ny-.0118,y)*ease(ny+.045,ny+.033,y);
    return edge*(.0068*bell(x,.0088)*ease(ny+.05,ny+.018,y)+nz*bell(x,nw*.86)*(y<ny?bell(y-ny,.0106):bell(y-ny,gran?.0165:.0200))+nz*.46*bell(a-nw*1.0,nw*.50)*bell(y-ny+.0050,.0084))
  };
  const nose=pinned(NR,NM,(i,j,o)=>{const x=xs(j),y=ys(i),h=bump(x,y);o.set(x*(1+4*h*(abs(x)>.004?.6:0)),y-.22*h*ease(ny+.012,ny-.004,y),face(x,y)+h+.0004);return [x,y]});
  c.sheet(MILK,NR,NM,(i,j,p,col)=>{nose(i,j,p);if(col===idle)return;const x=xs(j),y=ys(i),h=bump(x,y);col.lerp(tone.set(0xf2a08c).multiply(MILK),(gran?.16:.26)*bell(x,.016)*bell(y-ny,.012));return 1-.24*ease(ny-.004,ny-.0125,y)*ease(.001,.008,h)},
    {live:true,uv:(i,j)=>onFace(xs(j),ys(i)),rim:set=>{for(let i=0;i<=NR;i++)for(let j=0;j<=NM;j++)if(!i||!j||i===NR||j===NM)set(i,j,faceNormal(xs(j),ys(i),n0))}});

  // The parts that are drawn anew with every smile ask a small table for the depth of the face, and
  // whatever a column knows by itself is worked out once: nothing is left behind by a frame.
  const nx=61,ny2=81,x0=-.075,y0=-.150,dx=.0025,table=new Float64Array(nx*ny2);
  for(let i=0;i<ny2;i++)for(let j=0;j<nx;j++)table[i*nx+j]=face(x0+j*dx,y0+i*dx);
  // They hand their numbers over in one small list, XY = [x, y, depth]: a number that travels through a
  // call costs memory in every frame, one in a list does not.
  const XY=new Float64Array(3);
  const depth=()=>{
    const u=min(max((XY[0]-x0)/dx,0),nx-1.001),v=min(max((XY[1]-y0)/dx,0),ny2-1.001),j=u|0,i=v|0,a=u-j,b=v-i,o=i*nx+j;
    XY[2]=(table[o]*(1-a)+table[o+1]*a)*(1-b)+(table[o+nx]*(1-a)+table[o+nx+1]*a)*b
  };
  const each=(n,fn)=>{const o=new Float64Array(n);for(let j=0;j<n;j++)o[j]=fn(j);return o};
  // Eyes: a painted almond on a little bulge under two lids that travel.
  const {ex,ey,half}=F,N=10,small=F.up/.0194;
  const hood=F.hood||0,line=t=>mix(-.0028+.0008*hood,.0008-.0036*hood,t),upper=t=>line(t)+F.up*pow(sin(PI*pow(t,.92)),.72)*(1-.20*hood*ease(.45,.95,t)),lower=t=>line(t)-F.lo*pow(sin(PI*pow(t,1.10)),.8);
  const ball=()=>{depth();const u=(abs(XY[0])-ex)/(half*1.24),v=(XY[1]-ey)/.0225;XY[2]+=.0012+.0050*sqrt(max(0,1-u*u-v*v))};
  // One set of columns: where they are, the resting lids, how a laugh bends them.
  const columns=(n,s,T)=>({n,s,x:each(n,j=>s*(ex+mix(-half,half,T(j)))),arc:each(n,j=>sin(PI*min(1,T(j)))),up:each(n,j=>upper(min(1,T(j)))),lo:each(n,j=>lower(min(1,T(j)))),bow:each(n,j=>mix(-.0036,.0002,min(1,T(j)))+.0098*small*1.15*pow(max(0,sin(PI*min(1,T(j)))),.8))});
  const keen=gran?.5:1,lid=new Float64Array(2),slit=(c,j)=>{
    const arc=c.arc[j],shut=c.s>0?E.shutL:E.shutR,g=E.wide,h=max(E.arc,abs(E.shutL-E.shutR)>.3?shut:0),u=c.up[j]+.0052*g*arc;
    let low=c.lo[j]-.0022*g*arc+arc*(.0010+.0034*keen*E.joy+.0014*shut);
    // First the cheek lifts the lower lid, then the upper one comes to meet it: laughing eyes are bows.
    if(h)low+=(c.bow[j]-low)*h*(.42+.58*shut);
    const a=u-arc*.0024*keen*E.joy;lid[0]=a+(low+(u-low)*.02-a)*shut*(1-h*(1-shut)*.55);lid[1]=min(low,lid[0])
  };
  const felt=(n,x,y)=>{const o=new Float64Array(n*5);for(let j=0;j<n;j++){feel(x[j],y[j],F5);for(let e=0;e<5;e++)o[j*5+e]=F5[e]}return o};
  for(const s of pair){
    const T0=j=>s>0?j/N:1-j/N,q=columns(N+1,s,T0),corner=each(N+1,j=>mix(.88,1,ease(0,.16,min(T0(j),1-T0(j)))));
    c.sheet(new T.Color(1.2,1.08,1.16),4,N,(i,j,p,col)=>{
      const k=i/4,x=q.x[j];slit(q,j);const y=ey+lid[1]+(lid[0]-lid[1])*k;XY[0]=x;XY[1]=y;ball();p.x=x;p.y=y;p.z=XY[2];
      if(col!==idle)return mix(1.03,.80,ease(.62,1,k))*corner[j]
    },{live:true,uv:(i,j,p,o)=>{const u=.5+(p.x-s*(ex-.0012)-E.gx)*EK/EYE[2],v=.5-(p.y-ey-.0010-E.gy)*EK/EYE[3];if(!o)return spot(EYE,u,v);o.u=(EYE[0]+u*EYE[2])/WIDTH;o.v=1-(EYE[1]+v*EYE[3])/HEIGHT}});
    // `fold` is the far edge of a lid; it goes along with the brow or the cheek.
    const shut=(rows,fx,fy,over,tint,deep)=>{
      const W=felt(N+1,fx,fy);
      return c.sheet(MILK,rows,N,(i,j,p,col)=>{
        const k=over?i/rows:1-i/rows,x1=q.x[j];slit(q,j);const y1=ey+(over?lid[0]:lid[1]),x=x1+(fx[j]-x1)*k,y=y1+(over?-.0004:.0004)+(fy[j]-y1+(over?.0004:-.0004))*k,e=k*k*(3-2*k);XY[0]=x;XY[1]=y;depth();const z=XY[2];
        D.x=D.y=D.z=0;push(W,j*5,fx,j,D);XY[0]=x1;XY[1]=y1;ball();const near=max(XY[2]+(over?.0016:.0012),z+.001);
        p.x=x+D.x*k;p.y=y+D.y*k;p.z=near+(z+.0005-near)*e+D.z*k;
        if(col!==idle)col.lerp(tone.set(tint).multiply(MILK),deep(k))
      },{live:true,uv:(i,j)=>onFace(fx[j],fy[j]+(over?(i-rows)*.0009:0)),rim:seam(N,over?rows:0,j=>[fx[j],fy[j]])})
    };
    shut(3,each(N+1,j=>s*(ex+mix(-half,half,T0(j))*1.12+(T0(j)-.5)*.003)),each(N+1,j=>ey+upper(T0(j))+.0032+.0052*pow(max(0,sin(PI*T0(j))),.6)),true,0xeeb096,k=>.40*(1-k));
    shut(2,each(N+1,j=>s*(ex+mix(-half,half,T0(j))*1.08)),each(N+1,j=>ey+lower(T0(j))-.0048*pow(max(0,sin(PI*T0(j))),.5)-.0008),false,0xf0a898,k=>.45*(1-k)*(1-k));
    // The lash line rides on the edge of the lid; hers ends in a small wing.
    const far=F.wing?1.08:1.01,TL=j=>(s>0?j:N+1-j)/(N+1)*far,l=columns(N+2,s,TL),end=each(N+2,j=>s*(ex+mix(-half,half,min(1,TL(j))))),
      wide=each(N+2,j=>{const t=TL(j);return (F.wing?.0025:.0017)*pow(clamp(min(t*3.2+.14,(far+.02-t)*8)),.8)*mix(.6,1.12,min(1,t))});
    c.sheet(F.lash,1,N+1,(i,j,p)=>{
      const o=max(0,TL(j)-1),k=s>0?E.shutL:E.shutR;slit(l,j);
      p.x=l.x[j];p.y=ey+lid[0]-.0003+o*(.035-.045*k)+wide[j]*(1+.9*max(E.arc,k*.4))*(i-.22);XY[0]=end[j];XY[1]=ey+lid[0];ball();p.z=XY[2]+.0026-o*.03
    },{live:true})
  }

  // Mouth. Lips are modelled, the inside is painted and stretches; under his moustache only the lower one shows.
  const W=14,A={x:0,top:0,low:0,up:0,down:0},tt=each(W+1,j=>j/W*2-1),e1=each(W+1,j=>1-tt[j]*tt[j]),e6=each(W+1,j=>pow(e1[j],.66)),e7=each(W+1,j=>pow(e1[j],.7)*(gran?.0034:.0024)+(gran?.0008*bell(abs(tt[j])-.24,.16)-.0008*bell(tt[j],.1):0)*2*e1[j]+.0003),e8=each(W+1,j=>pow(e1[j],.72)*(gran?.0068:.0070)+.0002);
  const lip=j=>{
    const t=tt[j],e=e1[j],o=E.open,sm=.45+.75*E.joy,r=E.round,mid=F.mouth+F.curl*sm*t*t-.001*sm;
    A.x=t*(F.mw*(1+.14*E.joy)*(1-.46*r))+E.side*.0065;A.top=mid+(.0016*o+.004*r)*e;A.low=mid-(.0006+.0250*o+.003*r)*e6[j];A.up=A.top+e7[j];A.down=A.low-e8[j]
  };
  // Far down the lip hangs on the jaw, not on the face behind it.
  const skinZ=p=>{XY[0]=p.x;XY[1]=max(p.y,F.mouth-.022);depth();XY[2]-=.12*max(0,F.mouth-.022-p.y)};
  c.sheet(new T.Color(1.2,1.1,1.14),4,W,(i,j,p)=>{lip(j);p.x=A.x;p.y=A.low+(A.top-A.low)*i/4;skinZ(p);p.z=XY[2]+.0014},
    {live:true,uv:(i,j,p,o)=>{lip(j);const a=A.top-p.y,b=p.y-A.low,gap=A.top-A.low,u=.5+(A.x-E.side*.0065)/.078,v=a<gap*.70?min(.62,a/.0195+.42*E.round):1-min(.38,b/.016);if(!o)return spot(TEETH,u,v);o.u=(TEETH[0]+u*TEETH[2])/WIDTH;o.v=1-(TEETH[1]+v*TEETH[3])/HEIGHT}});
  const [l0,l1]=F.lip.map(v=>new T.Color(v).multiply(MILK)),pale=skin.clone().lerp(l1,.25);
  c.sheet(l0,2,W,(i,j,p,col)=>{lip(j);p.x=A.x;p.y=A.top-.0004+(A.up-A.top+.0004)*i/2;skinZ(p);p.z=XY[2]+(i===0?.0018:i===1?.0036:.0006);if(i===2)col.copy(pale)},{live:true});
  c.sheet(l1,3,W,(i,j,p,col)=>{
    lip(j);p.x=A.x;p.y=A.down+(A.low+.0004-A.down)*i/3;skinZ(p);p.z=XY[2]+(i===0?.0004:i===1?.0036:i===2?.0042:.0018);
    if(i===0)col.copy(pale);if(i===2&&col!==idle)col.lerp(tone.set(0xffd8ce).multiply(MILK),.32);if(i===3)return .84
  },{live:true});

  // The moustache: thick and white, every other lock a little longer. It flutters, chews and twitches.
  if(!gran){
    const m=20,n=6,span=.0430,top=a=>ny-.0125-.0170*pow(a,1.9)+.0018*bell(a-.34,.2)-.0014*bell(a,.09),deep=a=>.0262-.0195*pow(a,3.2)-.0024*bell(a,.10),rest=new Float64Array((n+1)*(m+1)*3),U5=each(m+1,j=>j/m*2-1),W5=felt(m+1,each(m+1,j=>(j/m*2-1)*span),each(m+1,()=>F.mouth+.012));
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const u=j/m*2-1,a=abs(u),s=u<0?-1:1,v=min(1,i/(n-1)),long=(j%2?1:-1)*.0021*(1-a*.5)+.0010*sin(j*1.9),x=u*span*(1+.10*v*(1-a*.6))+s*.0012*(j%4===1?v:0),y=top(a)-(deep(a)+long)*v;
      const thick=(.0178-.0060*a*a)*pow(sin(PI*mix(.05,.70,v)),.62)*(1-.80*pow(a,5)),k=(i*(m+1)+j)*3;
      // The last row turns under and closes it.
      rest[k]=x;rest[k+1]=y+(i===n?.0045:0);rest[k+2]=face(x,mix(y,F.mouth+.004,.35))+(i===n?.0012:.0014+thick)
    }
    c.sheet(TASH,n,m,(i,j,p,col)=>{
      const u=j/m*2-1,a=abs(u),v=min(1,i/(n-1)),w=v*v,k=(i*(m+1)+j)*3,f=E.flutter*w*(.45+.55*sin(E.phase+u*5.5+(j%3)*.7)),tw=u>0?E.tashL:E.tashR;
      D.x=D.y=D.z=0;push(W5,j*5,U5,j,D);
      p.x=rest[k]+D.x+E.side*.0065+u*.0030*E.joy+u*.004*E.flutter*w;
      p.y=rest[k+1]+D.y*.3+a*a*.0050*E.joy+a*.0068*tw+w*.0034*E.open*(1-a)+f*.0042-.0016*E.round*w;
      p.z=rest[k+2]+f*.0085+.0010*E.open*w+.0016*max(0,tw)*a;
      if(col!==idle)return (i===n?.62:mix(.90,1.06,ease(0,.55,v))*(.96+.04*(j%2?1:-1)))*(1-.08*bell(a,.05))
    },{live:true,uv:(i,j)=>inTash(j/m*2,.04+min(1,i/(n-1))*.92)})
  }

  // ---- what does not move by itself
  const rosy=skin.clone().lerp(tone.set(0xef8f7a),.24);
  for(const s of pair){
    const x=F.wide*(gran?1.0:1.02),y=gran?-.012:-.010,k=gran?.94:1.12;
    c.egg(skin,s*x,y,-.012,.0125*k,.0235*k,.0165*k,{seg:8,rows:6,rot:[0,s*.42,s*-.12]});
    c.egg(rosy,s*(x+.0076*k),y+.001,-.0075,.0055*k,.0150*k,.0092*k,{seg:7,rows:4,rot:[0,s*.42,s*-.12],tune:p=>p.y>.004?.90:.97});
    if(gran)c.egg(0xffcf62,s*(x+.0085),y-.0285,-.0045,.0040,.0050,.0040,{seg:6,rows:4})
  }
}

// Anything that lies on the skull: `rim` is the height of its edge by the angle from the face.
function cap(c,K,color,rim,lift,{n=6,m=20,uv,tune,shape,skip,hold}={}){
  const f=curve(rim),phi=j=>{const a=j/m*tau;return a>PI?a-tau:a};
  return c.sheet(color,n,m,(i,j,p,col)=>{
    const a=phi(j%m),t=i/n;K.over(a,f(abs(a)),t,typeof lift==='function'?lift(t,a):lift,p);shape&&shape(p,t,a);
    return tune&&tune(t,a,p,col)
  },{flip:true,wrap:true,uv:uv&&((i,j)=>uv(j/m,i/n,acos(clamp(f(abs(phi(j%m)))/TOP,-1,1))*i/n)),skip:skip&&((i,j)=>skip(i/n,min(abs(phi(j)),abs(phi(j+1)))||0)),hold})
}
function hem(c,K,color,rim,lift,r,{n=22,uv,thin=1,sides=5,tune}={}){
  const f=curve(rim),line=[];
  for(let i=0;i<n;i++){const a=i/n*tau;line.push(K.over(a,f(abs(a>PI?a-tau:a)),1,typeof lift==='function'?lift(a):lift,V()).clone())}
  c.cord(color,line,r,{n,sides,closed:true,thin,uv,tune})
}
// A lock of hair over the skull through [angle round the head, height angle, distance from the skin].
function lock(c,K,color,knots,wide,{n=8,m=4,thick=.006,shade=1,u0=0,ends=.10,from=0,to=1}={}){
  const way=new T.CatmullRomCurve3(knots.map(([a,e])=>V(sin(a)*cos(e),sin(e),cos(a)*cos(e)))),high=curve(knots.map((k,i)=>[i/(knots.length-1),k[2]])),d=V(),b=V(),side=V(),base=new T.Color(color);
  c.sheet(base,n,m,(i,j,p)=>{
    const t=i/n,x=j/m*2-1;way.getPoint(t,d).normalize();way.getTangent(t,b);side.crossVectors(b,d).normalize();
    const w=wide*pow(clamp(sin(PI*mix(ends,1-.03,t))),.60);
    d.addScaledVector(side,x*w/.118).normalize();K.scalp(d,high(t)+thick*(1-x*x)*pow(sin(PI*mix(.12,.95,t)),.5),p);
    return shade*(j===0||j===m?.84:1)*mix(from?1:.90,1.04,sin(PI*t))*(1+.16*bell(t-.42,.16))
  },{uv:(i,j)=>inHair(u0+j/m*.56,.05+i/n*.9),flip:true})
}
// The same with open ends: thin, flat, its hair ends one by one. `out` lifts the ends off the head.
function wisp(c,K,color,knots,wide,{n=4,m=2,u0=0,span=.5,shade=1,tip=1.16,out=0,bend=.003}={}){
  const way=new T.CatmullRomCurve3(knots.map(([a,e])=>V(sin(a)*cos(e),sin(e),cos(a)*cos(e)))),high=curve(knots.map((k,i)=>[i/(knots.length-1),k[2]])),d=V(),b=V(),side=V();
  c.sheet(color,n,m,(i,j,p)=>{
    const t=i/n,x=j/m*2-1;way.getPoint(t,d).normalize();way.getTangent(t,b);side.crossVectors(b,d).normalize();
    d.addScaledVector(side,x*wide*mix(1,.72,t*t)/.118).normalize();K.scalp(d,high(t)+bend*(1-x*x)+out*t*t,p);return shade*mix(.94,tip,t*t)
  },{uv:(i,j)=>inWisp(u0+j/m*span,i/n),flip:true})
}
function makeHair(c,kind,F,K,winter){
  const tint=bright(HAIR[kind],1.18),skin=skinOf(F);
  if(kind==='gramps'){
    // Short grey hair around the ears and the nape; the forehead goes on to the crown.
    const lo=curve([[.98,.004],[1.12,-.012],[1.30,-.016],[1.46,.006],[1.62,.017],[1.84,.008],[2.10,-.030],[2.45,-.060],[PI,-.070]]),hi=curve([[.98,.054],[1.12,.086],[1.35,.108],[1.7,.123],[2.2,.131],[PI,.135]]);
    const m=20,n=5,a0=.98,d=V(),near=tint.clone().lerp(skin,.72);
    c.sheet(tint,n,m,(i,j,p,col)=>{
      let a=mix(a0,tau-a0,j/m);const s=a>PI?-1:1;if(s<0)a=tau-a;const t=i/n,l=lo(a)-.0075*(.5+.5*sin(j*2.9+1))*ease(1.9,2.4,a),h=hi(a),top=asin1(h/TOP),low=asin1(l/TOP),el=mix(low,top,t),end=ease(a0,a0+.30,a);
      d.set(s*sin(a)*cos(el),sin(el),cos(a)*cos(el));
      K.scalp(d,.0008+(.0088*pow(sin(PI*mix(.16,.985,1-t)),.9)+.0008*sin(j*2.4+i))*mix(.15,1,end),p);
      col.lerp(near,max(ease(.55,1,t)*.8,1-end,ease(.24,0,t)*.60)*.85);return mix(.88,1.06,ease(0,.6,t))*mix(1,.94,ease(2.2,PI,a))
    },{uv:(i,j)=>inHair(j/m*5+.1+1.15*pow(i/n,2.2),.1+i/n*.6)});
    // Nowhere a hard edge: at the temples, over the ears and on the nape single hairs run out over the skin.
    const W=(k,w,o)=>wisp(c,K,tint,k,w,o);
    for(const s of pair){
      W([[s*1.42,-.06,.0070],[s*1.20,.20,.0052],[s*.93,.40,.0010]],.019,{n:3,u0:.3,span:.5,shade:1.04,tip:1.14});
      W([[s*1.46,.24,.0082],[s*1.18,.48,.0060],[s*.88,.62,.0010]],.021,{n:3,u0:.1,span:.5,shade:1.06,tip:1.14});
      W([[s*1.50,.54,.0085],[s*1.16,.76,.0066],[s*.84,.84,.0010]],.022,{n:3,u0:.48,span:.5,shade:1.04,tip:1.14});
      W([[s*2.10,.06,.0085],[s*2.04,-.16,.0045],[s*1.98,-.40,.0010]],.020,{n:3,u0:.2,span:.5,tip:1});
      W([[s*2.52,-.16,.0075],[s*2.50,-.42,.0026],[s*2.46,-.68,.0004]],.024,{n:4,bend:.0015,u0:.45,span:.5,tip:1});
    }
    W([[PI,-.22,.0070],[PI,-.50,.0022],[PI,-.74,.0004]],.026,{n:4,bend:.0015,u0:.1,span:.5,tip:1});
    // A grey breath of hair over the crown, combed forward and thinner and thinner.
    for(const [a,u] of [[-1.15,.1],[-.72,.5],[-.30,.25],[.12,.45],[.55,.05],[1.0,.4]])W([[a*1.35,1.30,.0075],[a*.95,1.17-.05*abs(a),.0065],[a*.72,.96-.04*abs(a),.0015]],.021,{n:3,u0:u,span:.5,shade:1.08,tip:1.2,bend:.002});
    // What the wind lifts out of it: soft, thin locks that bow when he moves.
    const root=K.scalp(d.set(0,.995,.06).normalize(),0,V()).clone(),tuft=p=>{const k=ease(root.y-.004,root.y+.030,(p.y-frameY)/frameS);return [[HEAD,1-k],[TUFT,k]]};
    let frameY=0,frameS=1;
    // [place on the crown, how long, how far it bows to the side and back]: short and uneven, all of them in one wind.
    const locks=[[.002,-.040,.066,.58,-.70],[-.026,-.030,.046,.30,-.34],[.028,-.036,.056,.95,-.55],[-.012,-.004,.036,.50,-.10],[.020,-.010,.032,.92,-.22],[-.046,-.040,.034,-.30,-.62],[.046,-.030,.038,1.20,-.45],[-.008,-.066,.052,.42,-.95],[.024,-.068,.042,.86,-1.10],[-.032,-.062,.040,.05,-.92],[-.016,-.050,.060,.36,-.62],[.040,-.054,.034,1.18,-.90],[-.054,-.056,.030,-.38,-.95],[.008,-.086,.036,.40,-1.30],[.012,-.024,.062,.80,-.45]];
    return {root,tuft(y,s){
      frameY=y;frameS=s;const w=V(),b=V(),q=V(),e=V();
      locks.forEach(([x,z,l,lean,back],k)=>{
        const at=K.scalp(w.set(x/.10,1,z/.10+.05).normalize(),-.003,V()).clone(),tall=l*(1-.22*abs(lean)),way=new T.QuadraticBezierCurve3(at,V(at.x+lean*l*.10,at.y+tall*.86,at.z+back*l*.08),V(at.x+lean*l*.98,at.y+tall*.98,at.z+back*l)),turned=k*1.9;
        c.sheet(tint,4,1,(i,j,p)=>{
          const t=i/4;way.getPoint(t,p);way.getTangent(t,b);e.set(cos(turned),0,sin(turned));q.copy(e).addScaledVector(b,-e.dot(b)).normalize();
          p.addScaledVector(q,(j-.5)*mix(.022,.014,t)*(k%3===1?.7:1));return mix(1.12,1.85,t)
        },{hold:tuft,uv:(i,j)=>inWisp(.04+k*.23%.62+j*.34,mix(.30,.93,i/4))})
      })
    }}
  }
  // Hers is thick and reddish, parted on her right and swept over the forehead to the left.
  const rim=winter?[[0,.088],[.5,.082],[.9,.050],[1.15,.004],[1.4,-.03],[1.8,-.06],[PI,-.09]]:[[0,.086],[.5,.082],[.85,.055],[1.08,.004],[1.26,-.022],[1.42,.004],[1.62,.014],[1.86,.004],[2.05,-.040],[2.5,-.070],[PI,-.076]];
  cap(c,K,tint,rim,(t,a)=>winter?.010:.0030+.0150*pow(sin(PI*mix(.38,.985,t)),.75)+.002*sin(a*5+t*4)*t,{n:6,m:16,uv:(u,v)=>inHair(u*4,v),skip:(t,a)=>winter&&(t<.5||a>1.6),tune:t=>mix(.92,1.05,1-t)*mix(1,.80,ease(.75,1,t))});
  if(winter){for(const [a,u] of [[-.34,.1],[-.05,.7],[.26,1.3]])lock(c,K,a===-.05?tint.clone().lerp(new T.Color(1.16,1.10,1.0),.24):tint,[[a-.35,.95,.004],[a-.05,.74,.009],[a+.32,.56,.003]],.022,{n:5,u0:u,shade:1.04});return null}
  const L=(k,w,o)=>lock(c,K,tint,k,w*1.06,Object.assign({thick:.0085},o)),W=(k,w,o)=>wisp(c,K,tint,k,w,o),P=-.62,ash=tint.clone().lerp(new T.Color(1.16,1.10,1.0),.19),A=(k,w,o)=>wisp(c,K,ash,k,w,o);
  // Behind it is short and airy: rows of thin locks, one over the other like shingles, lighter at the ends.
  for(const [e0,e1,h,w,l] of [[-.06,-.66,.0085,.030,[-2.95,-2.55,-2.18,2.2,2.58,2.98]],[.36,-.30,.0165,.032,[-3.10,-2.72,-2.34,-1.98,2.02,2.38,2.76]],[.86,.02,.0225,.034,[-2.92,-2.50,-2.10,-1.72,1.78,2.16,2.56,2.96]]])
    l.forEach((a,k)=>{const q=sin(k*2.7+e0*9),s=a<0?-1:1,far=abs(a)<2.2?.10:0;W([[a,e0+.05*q,h],[a+s*.03*q,(e0+e1)/2,h*.95],[a+s*(.07*q+.02),e1+far+.05*sin(k*1.9),h*.42]],w,{n:4,u0:(k*.37+e0)%.5+.02,shade:mix(.90,1.03,e0+.1)+.05*q,tip:1.24,out:k%3===1?.012:.003})});
  L([[P-.25,1.02,.016],[-1.05,.72,.021],[-1.26,.30,.016],[-1.27,-.10,.004]],.026,{n:7,shade:1.02,u0:.5});
  L([[P,1.20,.018],[.6,1.22,.030],[1.35,.75,.028],[1.55,.16,.010]],.032,{n:7,shade:.98,u0:.8});
  L([[P,1.10,.015],[.25,1.10,.029],[1.10,.72,.026],[1.30,.10,.008]],.030,{n:7,shade:1.05,u0:1.2});
  L([[P,.98,.012],[.05,.96,.026],[.80,.66,.023],[1.16,.16,.006]],.028,{n:7,shade:1.0,u0:.1});
  L([[P+.02,.86,.009],[-.08,.86,.021],[.50,.66,.018],[.92,.36,.005]],.024,{n:6,shade:1.07,u0:1.6});
  L([[P+.10,.78,.006],[-.18,.77,.014],[.20,.66,.013],[.56,.52,.004]],.018,{n:5,shade:1.02,u0:.6});
  // The crown is ruffled, a few hairs fall over the forehead and stand off at the sides.
  W([[2.9,1.32,.020],[2.4,1.05,.030],[2.0,.70,.027]],.032,{u0:.1,out:.010,tip:1.2});W([[-2.9,1.30,.020],[-2.5,1.02,.030],[-2.2,.66,.027]],.032,{u0:.45,out:.012,tip:1.2});W([[3.1,1.36,.020],[3.12,1.02,.031],[3.1,.62,.028]],.034,{u0:.25,out:.008,tip:1.2});
  W([[-.45,.92,.018],[.02,.80,.020],[.42,.56,.006]],.017,{u0:.3,span:.4,tip:1.22,out:.002});W([[.35,.90,.025],[.86,.66,.024],[1.20,.30,.010]],.022,{u0:.05,tip:1.22,out:.006});
  A([[-.80,.98,.018],[-1.12,.62,.0225],[-1.34,.18,.015]],.022,{u0:.4,tip:1.2,out:.008});A([[1.16,.66,.0275],[1.36,.32,.021],[1.44,-.04,.010]],.024,{u0:.2,tip:1.2,out:.006});A([[-1.40,.66,.025],[-1.56,.36,.020],[-1.66,.02,.010]],.024,{u0:.15,tip:1.2,out:.006});
  return null
}
const asin1=x=>Math.asin(clamp(x,-1,1));

// Glasses: his are black and square, hers a thin round wire. They hang on a bone of their own.
function makeGlasses(c,kind,F,K){
  const gran=kind==='gran',gy=F.ey-.002,gz=K.face(F.ex,F.ey)+(gran?.0165:.0200),frame=gran?0xb1853f:0x111014,rx=gran?.0325:.0338,ry=gran?.0285:.0250,sq=gran?1:.62;
  const bend=x=>(x<0?-1:1)*pow(abs(x),sq),r=gran?.0018:.0031;// thinner than this his black frame turns red before his cheeks on a small screen
  for(const s of pair){
    const ring=[];for(let i=0;i<16;i++){const a=i/16*tau,x=F.ex+bend(cos(a))*rx+(gran?0:.0080*max(0,-cos(a))*ease(.5,-.5,sin(a)));ring.push(V(s*x,gy+bend(sin(a))*ry+(gran?0:.0018*cos(a)),gz-.20*max(0,x-F.ex)-(gran?0:.0006)))}
    c.mark(s>0?'rimL':'rimR',()=>c.cord(frame,ring,r,{n:16,sides:gran?3:4,closed:true,up:V(0,0,1),flat:gran?1:.62,thin:gran?1:1.25,tune:(p,t)=>gran?1:1+.6*max(0,sin(t*tau))}));
    c.cord(frame,[[s*(F.ex+rx-.001),gy+.010,gz-.0068],[s*(F.wide+.004),gy+.010,gz-.040],[s*(F.wide+.011),gy+.007,.004],[s*(F.wide+.007),gy-.010,-.020]],gran?.0017:.0030,{n:5,sides:4,flat:gran?1:1.5})
  }
  c.cord(frame,[[-(F.ex-rx),gy+.006,gz],[0,gy+.0105,gz+.0026],[F.ex-rx,gy+.006,gz]],gran?.0018:.0034,{n:3,sides:4,up:V(0,0,1)});
  return [0,gy,gz]
}

// Where they sit: up, ahead, nod, roll, aside and turn, all from the nose. On the forehead they lie on
// whatever is there: his bare skin or the fur of the cap, her fringe or the edge of the kerchief.
const worn=(gran,winter,capped,wear)=>wear===2?(gran?winter?[.070,.012,-.30,0,0,0]:[.088,.016,-.30,0,0,0]:capped?[.084,.034,-.20,0,0,0]:[.086,-.007,-.50,0,0,0]):wear===3?gran?[-.0070,.003,.02,.27,-.0045,.06]:capped?[-.0110,.005,.02,.22,-.0040,.13]:[-.0020,.003,.03,.25,-.0040,.13]:[0,0,0,0,0,0];

// ---- clothes ----------------------------------------------------------
const linear=knots=>x=>{
  let i=0;while(i<knots.length-2&&x>knots[i+1][0])i++;
  const a=knots[i],b=knots[i+1];return mix(a[1],b[1],clamp((x-a[0])/(b[0]-a[0])))
};
function joints(b){
  const J={hip:b.hip,knee:b.hip-b.thigh,ankle:b.ankle,waist:b.hip+b.waist,chest:b.hip+b.chest,shoulder:b.hip+b.shoulder,neck:b.hip+b.neck,head:b.hip+b.neck+b.head,L:b.upper+b.fore};
  J.elbow=J.shoulder-b.upper;J.wrist=J.shoulder-J.L;return J
}
function tailor(c,B,J,F){
  const spine=p=>{const a=ease(J.waist-.07,J.waist+.06,p.y),b=ease(J.chest-.06,J.chest+.07,p.y);return [[PELVIS,1-a],[SPINE,a*(1-b)],[CHEST,a*b]]};
  // A hem goes along with both thighs, a long skirt also with the shins.
  const drape=(share=1,start=.03,reach=.17)=>Object.assign(p=>{
    const w=share*ease(J.hip+start,J.hip+start-reach,p.y);if(w<=0)return spine(p);
    const r=ease(-.085,.085,p.x),k=ease(J.knee+.09,J.knee-.09,p.y)*.9;
    return [[PELVIS,1-w],[THIGH,w*r*(1-k)],[THIGH+4,w*(1-r)*(1-k)],[SHIN,w*r*k],[SHIN+4,w*(1-r)*k]]
  },{long:share===1});
  const X={spine,drape};
  X.trunk=(color,rings,o={})=>{
    const list=rings.map(r=>[r[0]+B.hip,...r.slice(1)]);
    c.at(0,0,0);c.grip(o.hold||spine);c.loft(color,list,Object.assign({sides:20},o,{hold:undefined}));
    const solid=[];list.forEach((r,i)=>{if(i&&r[1]>.03&&(!solid.length||r[0]>solid[solid.length-1][0]+.001))solid.push(r)});
    const rx=linear(solid.map(r=>[r[0],r[1]])),rz=linear(solid.map(r=>[r[0],r[2]])),cz=linear(solid.map(r=>[r[0],r[3]||0]));
    const wall=(x,y)=>rz(y)*sqrt(max(.03,1-pow(x/rx(y),2)));
    return {front:(x,y)=>cz(y)+wall(x,y),round:(a,y,lift=0)=>V(sin(a)*(rx(y)+lift),y,cz(y)+cos(a)*(rz(y)+lift)),
      // Pushes a point out until it lies `lift` over the cloth.
      out:(p,lift)=>{const y=p.y,z=p.z-cz(y),e=hypot(p.x/(rx(y)+lift),z/(rz(y)+lift));if(e<1){p.x/=e;p.z=cz(y)+z/e}return p},
      ys:(lo,hi)=>[lo+B.hip,...solid.map(r=>r[0]).filter(y=>y>lo+B.hip+.006&&y<hi+B.hip-.006),hi+B.hip]}
  };
  X.quilt=(y0,y1,count,at,puff=.05)=>{
    const rows=[];
    for(let i=0;i<count;i++)for(const [k,f,sh] of [[0,-puff,.74],[.27,puff*.7,.98],[.73,puff*.7,1.04]]){
      const y=mix(y0,y1,(i+k)/count),r=at(y);rows.push([y,r[0]*(1+f),r[1]*(1+f),r[2]||0,0,sh])
    }
    return rows
  };
  // Shoulder to wrist: the top goes a little with the chest, the lower half turns with the hand.
  X.arm=i=>p=>{
    const q=i*4,k=ease(J.elbow+.05,J.elbow-.05,p.y),t=ease(J.elbow-.04,J.wrist+.02,p.y)*k,s=.55*ease(J.shoulder-.01,J.shoulder+.06,p.y);
    return [[CHEST,s],[ARM+q,(1-k)*(1-s)],[FORE+q,k-t],[TWIST+q,t]]
  };
  // Radii at the shoulder, the upper arm, the elbow and the wrist; `cuff` is a list [from, to, colour].
  X.sleeve=(i,color,[r0,r1,r2,r3],{bands=[],band=.03,uv,sides=10,quilt=0,short=0}={})=>{
    const s=pair[i],A=B.upper,L=J.L;c.at(s*B.span,J.shoulder,-.004);c.grip(X.arm(i));let rows;
    const crown=[[-.055,r1,r1*1.04],[-.012,r0*.97,r0*1.03],[r0*.34,r0*.84,r0*.95,0,-s*.004],[r0*.64,r0*.54,r0*.66,0,-s*.012],[r0*.80,0,0,0,-s*.016]];
    if(quilt){
      const f=curve([[-L,r3],[-A,r2],[-.08,r1],[0,r0]]);
      rows=[[-L+.02,r3*.7,r3*.7,0,0,.5],[-L-.004,r3*.96,r3*.96],[-L+.031,r3*.98,r3*.98],[-L+.034,r3*1.02,r3*1.02],...X.quilt(-L+.036,-.02,quilt,y=>{const r=f(y);return [r,r]},.07),...crown.slice(1)]
    }else if(short)rows=[[-short+.008,r2*.8,r2*.8,0,0,.5],[-short,r2,r2,0,0,.92],[-short+.02,r2*1.01,r2*1.01],...crown];
    else rows=[[-L+.012,r3*.66,r3*.66,0,0,.45],[-L-.004,r3*.97,r3*.97],...(bands.length&&bands[0][0]>.01?[[-L+bands[0][0]-.0015,r3*1.0,r3*1.0],[-L+bands[0][0],r3*1.01,r3*1.01]]:[]),[-L+band-.002,r3*1.02,r3*1.02],[-L+band+.002,r3*1.10,r3*1.10],[-L+band+.014,r3*1.20,r3*1.20],[mix(-L,-A,.5),mix(r3,r2,.62)*1.06,mix(r3,r2,.62)*1.06],[-A-.05,r2*1.02,r2*1.02],[-A-.014,r2,r2*1.04],[-A+.022,r2,r2*1.04],[-A+.07,mix(r2,r1,.55),mix(r2,r1,.55)],...crown];
    c.loft(color,rows,{sides,uv,tune(p,a,t,col){
      for(const [lo,hi,k] of bands)if(p.y>-L+lo-.0005&&p.y<-L+hi+.0005)col.set(k);
      const f=quilt||short?0:sin((p.y+A)*115+cos(a)*1.6)*bell(p.y+A,.05)+.6*sin((p.y+L)*150+a)*bell(p.y+L-.06,.035);p.x*=1+.03*f;p.z*=1+.03*f;
      return 1+.055*f
    }})
  };
  X.bare=(i,color,[r0,r1,r2,r3])=>{
    c.at(pair[i]*B.span,J.shoulder,-.004);c.grip(X.arm(i));const A=B.upper,L=J.L;
    c.loft(color,[[-L-.006,r3*.9,r3*.9],[-L+.03,r3*1.05,r3*1.05],[mix(-L,-A,.55),r2*1.10,r2*1.08,.002],[-A-.03,r2*1.06,r2*1.08],[-A,r2,r2*1.06,.002],[-A+.06,r1,r1*1.05],[-.10,r0,r0]],{sides:8})
  };
  // White stripes run from the collar over the shoulder and down the sleeve.
  X.stripes=(i,color,trunk,list,to,r)=>{
    const s=pair[i];c.at(0,0,0);
    for(const x of list){
      // First over the shoulder on the trunk, then along the outer side of the sleeve.
      const pts=[];
      for(const [dx,y] of [[.066,J.neck-.024],[.102,J.neck-.040],[B.span-.014,J.shoulder+r*.74],[B.span+r*.62,J.shoulder+r*.42],[B.span+r*.98,J.shoulder-.012]])pts.push(V(s*dx,y+.0030,x));
      for(let k=1;k<=3;k++)pts.push(V(s*(B.span+r*1.035),J.shoulder-.012-to*k/3,x*mix(1,.9,k/3)));
      const h=X.arm(i);c.cord(color,pts,t=>.0044*ease(1.01,.90,t),{n:9,sides:3,flat:.34,thin:1,up:V(0,0,1),hold:p=>{const k=ease(J.neck-.03,J.shoulder+.045,p.y)*0+ease(B.span-.05,B.span+.02,abs(p.x));return [[CHEST,1-k]].concat(h(p).map(([b,w])=>[b,w*k]))}})
    }
  };
  X.knee=i=>p=>{const k=ease(J.knee+.06,J.knee-.06,p.y),q=i*4;return [[THIGH+q,1-k],[SHIN+q,k]]};
  // Trouser radii: hip, thigh, knee, calf, hem.
  X.leg=(i,color,[r0,r1,r2,r3,r4],{low=.075,high,uv,sides=10,crease=1}={})=>{
    c.at(pair[i]*B.width,0,0);c.grip(X.knee(i));const K=J.knee,H=J.hip;
    const all=[[low+.012,r4*.7,r4*.7,0,0,.5],[low,r4,r4*1.06,-.002],[low+.03,r4*1.04,r4*1.12,-.002],[mix(low,K,.45),r3,r3*1.06,-.007],[K-.07,mix(r3,r2,.6),mix(r3,r2,.6)*1.05,-.002],[K-.024,r2,r2*1.06,.003],[K+.024,r2,r2*1.07,.003],[K+.08,r2*1.05,r2*1.11],[mix(K,H,.55),r1,r1*1.09],[H-.05,r0,r0*1.13],[H,r0,r0*1.1],[H+.03,r0*.75,r0*.85],[H+.05,0,0]];
    c.loft(color,high?all.filter(r=>r[0]<high).concat([[high,0,0]]):all,{sides,uv,tune(p,a){
      const f=crease*(sin((p.y-K)*95+cos(a+.4)*1.7)*bell(p.y-K,.06)+.7*sin((p.y-low)*130+cos(a)*2)*bell(p.y-low-.05,.05));p.x*=1+.025*f;p.z*=1+.025*f;return 1+.06*f
    }})
  };
  X.seat=(color,k=1,uv)=>{
    c.at(0,0,0);c.grip(drape(.5,0,.1));const w=B.width+B.span*.27,H=B.hip;
    c.loft(color,[[H-.085,0,0],[H-.08,w*.55,.05*k],[H-.055,w*1.02,.085*k],[H-.01,w*1.1,.1*k],[H+.05,w*1.02,.094*k],[H+.07,0,0]],{sides:12,uv})
  };
  // ---- shoes stand on the ground, their middle is under the ankle
  const shoe=(i,k,rows,color,o={},bone=SHOE)=>{c.at(pair[i]*B.width,0,0,B.foot*k);c.grip(bone+i*4);c.loft(color,rows,Object.assign({axis:'z',sides:8},o))};
  const sole=[[-.078,0,0,.014],[-.075,.022,.011,.014],[-.056,.033,.014,.014],[-.01,.0345,.0145,.0145],[.055,.0435,.0145,.0145],[.105,.041,.0135,.0155],[.138,.026,.011,.019],[.148,0,0,.021]];
  const vamp=[[-.072,0,0,.048],[-.069,.023,.028,.048],[-.05,.032,.045,.058],[-.012,.0335,.048,.061],[.022,.037,.040,.052],[.06,.041,.0295,.041],[.1,.037,.0215,.0325],[.128,.023,.013,.0265],[.14,0,0,.023]];
  X.sneaker=(i,base,color,accent,k=1)=>{
    shoe(i,k,sole,base,{square:.78});shoe(i,k,vamp,color,{tune:(p,a,t,col)=>{if(p.z>.098||p.z<-.06)col.set(accent)}});
    for(const [z,y] of [[.03,.0875],[.05,.0785]])c.cord(base,[[-.021,y-.0095,z],[0,y+.001,z],[.021,y-.0095,z]],.0042,{n:3,sides:3,up:V(0,0,1),flat:.7})
  };
  X.shoe=(i,base,color,k=1)=>{shoe(i,k,sole,base,{square:.85});shoe(i,k,vamp,color,{tune:p=>p.z>.09?1.08:1})};
  // The white sock is all there inside the shoe, he takes his shoes off in the house of the blanket.
  X.sock=(i,color,top,few=false)=>{
    shoe(i,.86,vamp.filter((r,k)=>k!==1&&k!==3&&!(few&&k===5)).map(r=>[r[0]+.004,r[1]*.94,r[2]*.90,r[3]*.86+.004]),color,{sides:few?4:7},FOOT);
    c.at(pair[i]*B.width,0,0);c.grip(p=>{const k=ease(J.ankle+.06,J.ankle,p.y);return [[SHIN+i*4,1-k],[FOOT+i*4,k]]});
    c.loft(color,few?[[.045,.030,.036,-.012],[.085,.0315,.036,-.008],[top,.036,.040,-.004]]:[[.045,.030,.036,-.012],[.085,.0315,.036,-.008],[top,.036,.040,-.004],[top+.006,.028,.030,-.004]],{sides:few?5:8,tune:p=>p.y>top-.03?.93:1})
  };
  const ankle=i=>p=>{const k=ease(J.ankle+.075,J.ankle+.01,p.y);return [[SHIN+i*4,1-k],[SHOE+i*4,k]]};
  X.boot=(i,base,color,{top=.2,r=.05,fur=0,k=1.06,felt=false,sides=8,uv}={})=>{
    shoe(i,k,sole.map(q=>[q[0],q[1]*1.08,q[2]*(felt?1.6:1.15),q[3]*(felt?1.45:1.1)]),base,{square:.8,sides});
    shoe(i,k,vamp.map(q=>[q[0],q[1]*1.1,q[2]*1.12,q[3]*1.04+.003]),color,{uv,sides});
    c.at(pair[i]*B.width,0,0);c.grip(ankle(i));
    c.loft(color,[[.045,r*.78,r*.84],[.09,r*.86,r*.94,-.002],[mix(.09,top,.5),r*.97,r*1.03,-.002],[top,r*1.04,r*1.08],[top+.004,r*.8,r*.84]],{sides:10,uv,tune:(p,a,t)=>t>.99?.5:t<.3?.93:1});
    if(fur)c.cord(bright(fur),[0,1,2,3,4,5].map(k=>{const a=k/6*tau;return V(sin(a)*r*1.05,top,cos(a)*r*1.08)}),r*.33,{n:9,sides:3,closed:true,uv:(u,t)=>inFur(t*3,u)})
  };
  X.neck=(r,chin)=>{
    c.at(0,0,0);c.grip(p=>{const k=ease(J.neck-.02,J.neck+.05,p.y);return [[CHEST,1-k],[HEAD,k]]});
    c.loft(skinOf(F),[[J.neck-.085,r*1.5,r*1.3,.004],[J.neck-.03,r*1.05,r*1.05],[J.neck+.03,r,r],[J.neck+.062,r*(1.06+chin*.30),r*(1.08+chin*.34),chin*.014],[J.neck+.092,r*(1.12+chin*.20),r*(1.12+chin*.25),chin*.012]].map(q=>[q[0],q[1],q[2],(q[3]||0)-.004]),{sides:12,tune:(p,a,t)=>mix(.95,.82,t)*(1-.05*max(0,cos(a))*t)})
  };
  // A strip that lies on the front, bent where the cloth is bent.
  X.strip=(color,at,lo,hi,r,o={})=>{
    const ys=at.ys(lo,hi),x=typeof o.x==='function'?o.x:()=>o.x||0;c.at(0,0,0);c.cord(color,ys.map(y=>V(x(y),y,at.front(x(y),y)+(o.lift||.001))),r,Object.assign({n:ys.length-1,sides:3,flat:.55,up:V(0,0,1)},o))
  };
  return X
}
// The hands of the girl, larger, with fewer rows: which row of a finger is left out is seen nowhere.
// hands.js draws them for an arm whose elbow looks to +Z, here it looks back: they are turned round.
const whole=[0,1,2,4,5,6,7,8,9],thinned={11:[0,2,4,6,8,10,11],9:[0,1,2,4,6,8,9],8:[0,2,4,6,7,8],16:[0,2,5,8,11,13,15,16]};
function pourHand(c,i,B,J,winter,form,color,rose){
  const s=pair[i],g={sheet(col,n,m,at,o){
    const rows=n===9&&m===16?whole:thinned[n];
    return c.sheet(col,rows.length-1,m,(i,j,p,q)=>{const k=at(rows[i],j,p,q);p.x=-p.x;p.z=-p.z;return k},{wrap:o.wrap,flip:o.flip,rim:set=>o.rim((i,j,v)=>{const k=rows.indexOf(i);if(k>=0){v.x=-v.x;v.z=-v.z;set(k,j,v)}})})
  }};
  c.at(s*B.span,J.wrist,-.004,B.palm);c.grip(p=>{const k=ease(J.wrist+.012,J.wrist-.012,p.y);return [[TWIST+i*4,1-k],[HAND+i*4,k]]});
  addHand(g,s,winter,form,0,color,rose)
}

// Her neck and shoulders: half axes and middle by the height over the hip, wide below, narrow at the
// throat, and full again under the chin.
const bustOf=hip=>{
  const rx=curve([[.30,.168],[.312,.163],[.350,.146],[.372,.120],[.388,.090],[.402,.066],[.414,.060],[.428,.069],[.442,.076],[.46,.078]]),rz=curve([[.30,.137],[.312,.132],[.350,.110],[.372,.092],[.388,.078],[.402,.066],[.414,.064],[.428,.076],[.442,.086],[.46,.086]]),cz=curve([[.30,.010],[.312,.008],[.350,0],[.372,-.005],[.388,-.006],[.402,-.004],[.414,-.001],[.428,.007],[.442,.012],[.46,.013]]);
  return {rx,at:(y,a,lift,out)=>out.set(sin(a)*(rx(y)+lift),hip+y,cz(y)+cos(a)*(rz(y)*(cos(a)<0?.88:1)+lift))}
};

// ---- wardrobe ---------------------------------------------------------
const wardrobe={
  gramps(c,X,K,F,B,J,winter){
    const black=JACKET.gramps,tile=(u,y)=>inCloth(u*4,y*2.2),line=(p,a,k=1)=>{const f=sin(a*3+p.y*21)*cos(a*2-p.y*15)*k;p.x*=1+.016*f;p.z*=1+.020*f;return .97+.06*f};
    if(winter){
      // A padded jacket that keeps the white: hem, cuffs, collar, zip and the stripes on the shoulders.
      const f=curve([[-.15,.166],[-.05,.180],[.1,.180],[.26,.182],[.34,.178]]),g=curve([[-.15,.134],[-.05,.147],[.1,.144],[.26,.134],[.34,.119]]);
      const coat=X.trunk(black,[[-.185,.140,.112,0,0,.5],[-.195,.160,.130],[-.185,.166,.136],[-.140,.168,.137],[-.132,.176,.143],...X.quilt(-.122,.345,4,y=>[f(y),g(y)],.045),[.360,.174,.110,-.004],[.398,.164,.100,-.007],[.430,.130,.086,-.011],[.458,.086,.070,-.012],[.468,0,0]],{sides:16,hold:X.drape(.80,.0,.18),uv:(u,y)=>inCloth(u*4,y*2.2),
        tune:(p,a,t,col)=>{if(p.y<J.hip-.134)col.set(WHITE)}});
      c.grip(X.drape(.80,.0,.18));X.strip(WHITE,coat,-.19,.44,.0125,{lift:.003,flat:.34});X.strip(0xb9bcc6,coat,-.19,.44,.0030,{lift:.0085,flat:.9});
      for(let i=0;i<2;i++){
        X.sleeve(i,black,[.066,.066,.062,.050],{sides:8,bands:[[-.012,.032,WHITE]],quilt:4,uv:(u,y)=>inCloth(u*2,y*2.2)});X.stripes(i,WHITE,coat,[-.020,.002,.024],.10,.069);
        X.leg(i,JEANS,[.076,.072,.062,.057,.056],{sides:8,low:.17,high:J.hip+.01,uv:(u,y)=>inPrint(u*2,y*1.35)});X.boot(i,0x2a2624,0x5d4638,{top:.205,r:.058,fur:0xe9e2d6,k:1.04,sides:7});X.sock(i,0xf4f3f0,.20,true)
      }
      c.at(0,0,0);c.grip(CHEST);
      c.loft(WHITE,[[J.neck-.050,.090,.084,-.010],[J.neck-.014,.094,.088,-.008],[J.neck+.018,.090,.085,-.006],[J.neck+.022,.078,.074,-.005,0,.8],[J.neck-.01,.066,.064,-.006,0,.6]],{sides:14,tune:(p,a)=>1-.05*max(0,sin(p.y*130))});
      // A grey scarf his wife knitted.
      c.grip(p=>{const k=ease(J.neck+.03,J.neck+.1,p.y);return [[CHEST,1-k*.6],[HEAD,k*.6]]});
      const pts=[];for(let i=0;i<9;i++){const a=i/9*tau;pts.push(V(sin(a)*.058,J.neck+.034+.006*sin(a*2)-.006*cos(a),cos(a)*.056-.002))}
      c.cord(0xb2475a,pts,.026,{n:12,sides:5,closed:true,flat:1.2,uv:(u,t)=>inWool(t*6,u*2),tune:(p,t,a)=>.88+.14*max(0,cos(a))})
    }else{
      const shirt=0xeee4d3;
      c.mark('under',()=>{
        // Without the jacket: his cream T-shirt and bare arms.
        X.trunk(shirt,[[-.080,.128,.104,0,0,.5],[-.088,.158,.120],[-.03,.158,.122,.002],[.08,.152,.117,.003],[.17,.151,.114,.003],[.27,.157,.112,.002],[.34,.158,.103,-.002],[.385,.150,.092,-.006],[.418,.116,.076,-.010],[.440,.074,.062,-.010],[.436,.052,.050,-.010]],{sides:18,square:.88,hold:X.drape(.85,.0,.13),tune:(p,a)=>line(p,a,1.2)});
        for(let i=0;i<2;i++){X.sleeve(i,shirt,[.057,.058,.060,.05],{short:.205});X.bare(i,skinOf(F),[.044,.040,.036,.0285])}
      });
      c.mark('coat',()=>{
        const coat=X.trunk(black,[[-.128,.125,.102,0,0,.5],[-.136,.162,.127],[-.128,.166,.131],[-.068,.166,.130],[-.066,.167,.131],[.0,.168,.131,.002],[.08,.160,.122,.003],[.17,.160,.119,.003],[.27,.166,.117,.002],[.35,.168,.109,-.002],[.390,.163,.099,-.006],[.425,.136,.084,-.010],[.452,.096,.068,-.011],[.468,.062,.056,-.010],[.470,0,0]],{sides:20,square:.94,hold:X.drape(.85,.0,.13),uv:tile,
          tune(p,a,t,col){if(p.y<J.hip-.067){col.set(WHITE);return .95+.05*cos(a*22)}if(p.y>J.neck-.075){p.y-=.020*max(0,cos(a))*ease(J.neck-.075,J.neck-.04,p.y)}return line(p,a,clamp((J.neck-.06-p.y)*7)*clamp((p.y-J.hip+.05)*12))}});
        c.grip(X.drape(.85,.0,.13));X.strip(WHITE,coat,-.132,.436,.0098,{lift:.0016,flat:.42});X.strip(0xaab0bc,coat,-.128,.433,.0028,{lift:.0052,flat:.9});
        c.at(0,0,0);c.grip(CHEST);c.egg(0xc9cdd6,0,J.neck-.052,coat.front(0,J.neck-.05)+.010,.0042,.0100,.0030,{seg:6,rows:3});
        // The white collar stands up at the back and falls open in front.
        const n=18,gap=.24;c.sheet(WHITE,5,n,(i,j,p)=>{
          const a=mix(gap,tau-gap,j/n),f=ease(1.5,.3,abs(a>PI?tau-a:a)),[r,h,sh]=[[.058,.012,.70],[.060,.050,.86],[.066,.066,1],[.077,.056,1],[.084,.028,.98],[.082,.010,.80]][i];
          p.set(sin(a)*r*(1.04+.05*f),J.neck-.024+h*(1-.26*f)-.026*f,cos(a)*r*(1.0+.12*f)-.010+.006*f);return sh
        },{flip:true});
        for(let i=0;i<2;i++){X.sleeve(i,black,[.058,.057,.050,.0385],{sides:9,bands:[[-.02,.052,WHITE]],band:.052,uv:(u,y)=>inCloth(u*2,y*2.2)});X.stripes(i,WHITE,coat,[-.017,.002,.021],.075,.058)}
        // A slanted pocket on each side.
        c.at(0,0,0);c.grip(X.spine);for(const s of pair)c.cord(0x15161c,[[.104,.075],[.122,.02],[.128,-.03]].map(([x,y])=>V(s*x,J.hip+y,coat.front(s*x,J.hip+y)+.0008)),.0026,{n:4,sides:4,up:V(0,0,1)})
      });
      for(let i=0;i<2;i++){
        X.leg(i,JEANS,[.074,.070,.056,.050,.047],{low:.066,uv:(u,y)=>inPrint(u*2,y*1.35)});X.sneaker(i,0xeceae4,0x3b3f4d,0x2a2d38,1);X.sock(i,0xf4f3f0,.20)
      }
      X.seat(0x39435e);
      X.neck(.046,.12)
    }
  },
  gran(c,X,K,F,B,J,winter){
    const navy=JACKET.gran,skin=skinOf(F),low=J.hip-.43;
    // The flowers: the patch is folded at its edges, a ring of the dress lies on every fold.
    const print=(u,y)=>inPrint(u*2+.5,(y-low)/.405);
    const skirt=(top)=>[[-.421,.196,.176,.010,0,.45],[-.43,.226,.204,.012],[-.422,.229,.207,.012],[-.31,.222,.202,.013],[-.19,.214,.196,.015],[-.09,.207,.192,.017],[-.025,.202,.190,.019],[.05,.196,.186,.022],[.13,.188,.178,.024],[.20,.181,.168,.024],[.265,.172,.152,.018],[.312,.163,.132,.008],[.350,.146,.110,.0],[.372,.120,.092,-.005],[.362,.0,.0]].filter(r=>r[0]<=top);
    const pleat=(p,a)=>{const k=clamp((J.hip+.02-p.y)/.4),f=cos(a*7+.4)+.4*cos(a*3+1);p.x*=1+.026*f*k;p.z*=1+.026*f*k;return .96+.055*f*k};
    if(winter){
      X.trunk(0xffffff,skirt(-.31).map(r=>[r[0],r[1]*.985,r[2]*.985,...r.slice(3)]).concat([[-.30,0,0]]),{sides:24,hold:X.drape(),uv:print,tune:pleat});
      // A long quilted coat of the same blue, white at the hem, the cuffs and the collar.
      const f=curve([[-.32,.230],[-.15,.222],[0,.216],[.13,.205],[.27,.186],[.34,.170]]),g=curve([[-.32,.208],[-.15,.204],[0,.203],[.13,.194],[.27,.164],[.34,.136]]);
      const coat=X.trunk(navy,[[-.352,.198,.178,.012,0,.5],[-.362,.226,.204,.013],[-.352,.231,.209,.013],[-.315,.231,.209,.013],[-.306,.232,.209,.014],...X.quilt(-.296,.300,5,y=>[f(y),g(y),mix(.014,.022,ease(-.3,.1,y))*ease(.36,.2,y)],.035),[.315,.172,.140,.004],[.352,.152,.114,-.003],[.380,.118,.092,-.007],[.402,.08,.072,-.008],[.41,0,0]],{sides:20,hold:X.drape(),uv:(u,y)=>inCloth(u*4,y*2.2),tune:(p,a,t,col)=>{if(p.y<J.hip-.311)col.set(WHITE)}});
      c.grip(X.drape());X.strip(WHITE,coat,-.355,.385,.0068,{lift:.004,flat:.5,x:.012});
      for(let i=0;i<2;i++){
        const s=pair[i];c.at(0,0,0);c.grip(X.drape());c.cord(WHITE,[[.080,-.02],[.110,.010],[.142,.026],[.170,.030]].map(([x,y])=>V(s*x,J.hip+y,coat.front(s*x,J.hip+y)+.004)),.0042,{n:6,sides:4,up:V(0,0,1)});
        X.sleeve(i,navy,[.068,.068,.064,.050],{bands:[[-.012,.028,WHITE]],quilt:4,uv:(u,y)=>inCloth(u*2,y*2.2)});
        X.leg(i,0x6d6a78,[.055,.055,.055,.053,.048],{low:.2,high:.42,sides:8,crease:0});X.boot(i,0x33313a,0x9c98a0,{top:.255,r:.058,felt:true,k:1.03,uv:(u,y,v)=>inFur(u*2,v)})
      }
      c.at(0,0,0);c.grip(CHEST);c.loft(new T.Color(1.6,1.55,1.48),[[J.neck-.055,.100,.094,-.004,0,.7],[J.neck-.036,.126,.116,-.004],[J.neck-.004,.122,.112,-.006],[J.neck+.020,.098,.092,-.006],[J.neck+.018,.066,.066,-.006,0,.7]],{sides:16,uv:(u,y,v)=>inFur(u*4,v)})
    }else{
      // The part of the dress that the jacket hides is drawn only without it.
      const rings=skirt(1),lo=-.165,open=y=>mix(.62,.40,ease(-.16,.30,y))+.02*ease(.30,.40,y),hidden=(i,j)=>{const y=rings[i][0],z=rings[i+1][0],a=j/24*tau,b=(j+1)/24*tau,q=max(open(y),open(z))+.26;return y>-.13&&z<.33&&a>q&&b<tau-q};
      let dress=null;const sew=skip=>{dress=X.trunk(0xffffff,rings,{sides:24,hold:X.drape(),uv:print,tune:pleat,skip})};
      c.mark('under',()=>{
        sew((i,j)=>!hidden(i,j));
        for(let i=0;i<2;i++){X.sleeve(i,0xffffff,[.060,.066,.071,.05],{short:.150,uv:(u,y)=>inPrint(u,y*2+.4)});X.bare(i,skin,[.052,.048,.041,.033])}
      });
      sew(hidden);
      // From the neckline up to the soft second chin the skin is one piece: no step anywhere, its shades are painted.
      const bust=bustOf(J.hip),YS=[.309,.324,.341,.358,.374,.388,.399,.410,.421,.431,.442,.455],wideAt=y=>y<=.374?Math.asin(min(1,.080*pow(clamp((y-.306)/.068),.46)/bust.rx(y))):mix(.74,PI*.56,ease(.374,.402,y));
      const nape=p=>{const k=ease(J.neck-.015,J.neck+.030,p.y);return [[CHEST,1-k],[HEAD,k]]},tan=skin.clone().multiply(new T.Color(.82,.95,.955));
      c.at(0,0,0);c.sheet(tan,YS.length-1,10,(i,j,p)=>{const u=j/10*2-1,y=YS[i],a=wideAt(y)*u;bust.at(y,a,(.0028-.0050*pow(u,6)*ease(.33,.36,y))*ease(.40,.38,y),p)},{hold:nape,uv:(i,j)=>spot(TASHES,.04+j/10*.92,.96-.92*(YS[i]-.309)/.146)});
      c.sheet(tan.clone().multiply(new T.Color(.95,.86,.83)),5,6,(i,j,p)=>{const y=[.366,.388,.402,.416,.432,.462][i],b=sin(PI*j/6);bust.at(y,PI*(.52+j/6*.96),[0,0,0,-.002*b,-.014*b,-.050*b][i],p);return [1,1,.96,.92,.86,.8][i]},{hold:nape,uv:()=>blank});
      c.cord(0x2f9d97,[[-.080,.374],[-.066,.343],[-.036,.318],[0,.309],[.036,.318],[.066,.343],[.080,.374]].map(([x,y])=>bust.at(y,Math.asin(x/bust.rx(y)),.0022,V())),.0036,{n:10,sides:3,up:V(0,0,1)});
      c.mark('coat',()=>{
      // The jacket is worn open: a shell that leaves the flowers free in front.
      const ys=[lo+.010,lo,lo+.012,lo+.030,lo+.032,lo+.056,lo+.058,-.055,.03,.12,.20,.27,.322,.352,.386],n=18,R=ys.length-1;
      const edge=(i,a)=>{const y=ys[i]+J.hip,l=(i===0?.005:.016+.005*ease(-.12,-.04,ys[i])*ease(.30,.1,ys[i]))*(1-.60*ease(.335,.386,ys[i]));return dress.round(a,y,l)};
      c.grip(X.drape());c.sheet(navy,R,n,(i,j,p,col)=>{
        const a=mix(open(ys[i]),tau-open(ys[i]),j/n);p.copy(edge(i,a));if(i===4||i===5)col.set(WHITE);
        const k=ease(-.10,-.03,ys[i])*ease(.34,.2,ys[i]),f=sin(a*3+ys[i]*23)*cos(a*2-ys[i]*16)*k;p.x*=1+.014*f;p.z*=1+.018*f;return (i===0?.5:i<3||i===6?.94+.06*cos(j*PI):.98+.06*f)
      },{uv:(i,j)=>inCloth(j/n*4,ys[i]*2.2+1)});
      for(const s of pair){
        // The edges with a white zip, then the pocket with its white bow.
        const side=ys.slice(1,-1).map((y,k)=>{const q=edge(k+1,s*open(y));return V(q.x,q.y,q.z+.001)});
        c.grip(X.drape());c.at(0,0,0);c.cord(navy,side.map(q=>V(q.x-s*.004,q.y,q.z-.004)),.0088,{n:9,sides:3,flat:.8,up:V(0,0,1)});c.cord(WHITE,side.map(q=>V(q.x-s*.0050,q.y,q.z+.0042)),.0030,{n:9,sides:3,up:V(0,0,1)});
        const on=(a,y)=>dress.round(s*a,J.hip+y,.0215);
        c.cord(WHITE,[on(.72,.078),on(.80,.030),on(1.02,-.018),on(1.34,-.040),on(1.60,-.046)],.0026,{n:7,sides:3,up:V(0,1,0)});c.cord(WHITE,[on(.74,.080),on(1.0,.052),on(1.32,.030),on(1.58,.020)],.0022,{n:6,sides:3,up:V(0,1,0)})
      }
      c.grip(CHEST);
      // A turned-down collar, navy with a white line.
      c.sheet(navy,7,16,(i,j,p,col)=>{
        const a=mix(.46,tau-.46,j/16),s=j<8?1:-1,f=ease(1.5,.4,abs(a>PI?tau-a:a)),[r,h]=[[.062,.002],[.067,.032],[.080,.033],[.0965,.010],[.0970,.009],[.1045,-.002],[.1050,-.003],[.1175,-.030]][i];if(i===4||i===5)col.set(WHITE);
        p.set(sin(a)*r*(1.08+.10*f),J.neck-.012+h-.050*f*(.6+min(i,4)*.10),cos(a)*r*(1+.26*f)-.008);
        // In front it lies down on the jacket and ends in a round corner.
        const u=abs(j/8-1),lie=ease(.62,1,u);if(lie>0){const y=[.394,.400,.396,.374,.372,.359,.357,.343][i],g=s*[.50,.44,.41,.395,.395,.43,.44,.62][i];if(i<3)bust.at(y,g,[-.003,.011,.0175][i],P1);else P1.copy(dress.round(g,J.hip+y,[0,0,0,.0225,.0225,.0220,.0220,.0170][i]));p.lerp(P1,lie)}
        if(i>2)dress.out(p,i<7?.0215:.0165);
        return i<1?.7:1
      },{flip:true});
        for(let i=0;i<2;i++)X.sleeve(i,navy,[.063,.063,.056,.043],{sides:8,bands:[[.026,.050,WHITE]],band:.052,uv:(u,y)=>inCloth(u*2,y*2.2)})
      });
      for(let i=0;i<2;i++){
        X.leg(i,skin,[.055,.055,.052,.054,.038],{low:.066,high:J.knee+.12,sides:8,crease:0});X.shoe(i,0xe9e2d8,0x8f6fae,1);
        
      }
    }
  }
};
// Hats of the winter, in the space of the head.
function makeHat(c,kind,K,winter){
  if(!winter)return null;
  if(kind==='gramps'){
    // A fur cap: black cloth, grey fur in front and on the flaps. One flap always stands up.
    c.grip(HAT);const fur=bright(0xb3a698,1.3),puff=(p,k=.05)=>{const f=1+k*sin(p.x*310)*cos(p.y*270+p.z*200);p.multiplyScalar(f);return .9+2.2*(f-1)};
    cap(c,K,0x343741,[[0,.060],[.8,.050],[1.4,.022],[1.9,-.004],[PI,-.040]],(t,a)=>.021+.016*pow(sin(PI*mix(.25,.9,t)),2),{n:6,m:16,uv:(u,v)=>inCloth(u*4,v*2),tune:(t,a)=>.95+.08*cos(a*4)*t});
    hem(c,K,fur,[[0,.052],[.8,.040],[1.4,.012],[1.9,-.018],[PI,-.052]],.022,.0165,{n:18,sides:5,thin:.8,uv:(u,t)=>inFur(t*8,u*2),tune:(p,t,a)=>.93+.12*sin(t*150)*.5});
    // The front is folded up.
    c.sheet(fur,5,12,(i,j,p)=>{const a=(j/12*2-1)*.92,v=i/5,y=mix(.048,.122-.018*pow(j/6-1,4),v);K.over(a,y,1,.026+.016*sin(PI*mix(.10,.92,v)),p);return .86+.16*v+.05*sin(j*5+i*3)},{uv:(i,j)=>inFur(j/12*3,i/5),flip:false});
    return [0,.055,-.01]
  }
  return null
}
function makeFlaps(c,K){
  // Both flaps are modelled hanging from the edge of the cap, `update` lifts the left one.
  const fur=bright(0xb3a698,1.3),out=[];
  for(let i=0;i<2;i++){
    const s=pair[i],top=K.over(s*1.62,.012,1,.024,V()).clone();c.grip(FLAP+i);out.push([top.x,top.y,top.z]);
    c.sheet(fur,6,8,(k,j,p)=>{const v=k/6,a=j%8/8*tau,w=.046*mix(1,.62,pow(v,1.6))*pow(sin(PI*mix(.24,.985,v)),.42),h=.0135*pow(sin(PI*mix(.18,.97,v)),.5);p.set(top.x+s*(sin(a)*h*(1+.12*sin(k*4+j*3)))-s*.012*v*v,top.y+.010-.130*v,top.z+cos(a)*w*(1+.05*sin(k*5+j*7)));return .84+.18*v+.08*sin(k*3+j*5)},{wrap:true,flip:s<0,uv:(k,j)=>inFur(j/8*2,k/6)});
    c.cord(0x5a5f6e,[V(top.x-s*.012,top.y-.112,top.z),V(top.x-s*.014,top.y-.137,top.z+.004),V(top.x-s*.010,top.y-.162,top.z)],.0026,{n:3,sides:3,up:V(0,0,1)})
  }
  return out
}
function makeKerchief(c,K){
  // Her flowered kerchief, tied under the chin, with a corner over the back.
  c.grip(HEAD);const edge=[[0,.090],[.45,.083],[.8,.054],[1.05,.004],[1.28,-.060],[1.5,-.104],[1.8,-.122],[PI,-.116]],white=0xffffff;
  cap(c,K,white,edge,(t,a)=>.0165+.007*sin(PI*t)+.0026*sin(a*7+t*5)*t,{n:8,m:24,uv:(u,v,o)=>inPrint(u*4,o*.62),tune:(t,a)=>1-.12*bell(a,.5)*ease(.7,1,t)});
  hem(c,K,0x6f3fa0,edge,.0175,.0050,{n:26,sides:4});
  for(const s of pair){
    c.cord(white,[[s*.086,-.084,.026],[s*.060,-.121,.062],[s*.006,-.143,.085]],t=>mix(.023,.011,t),{n:5,sides:5,flat:.55,up:V(0,0,1),uv:(u,t)=>inPrint(u,t*.5)});
    c.sheet(white,4,3,(i,j,p)=>{const t=i/4,w=.006+.019*t;p.set(s*(.006+t*.040)+(j-1.5)*w*.66,-.147-.066*t-.004*sin(j*2),.090+.014*t-.004*abs(j-1.5));return .90+.10*t},{uv:(i,j)=>inPrint(.2+j/3*.3,i/4*.5)})
  }
  c.egg(0xe7d4f0,0,-.144,.090,.013,.0115,.011,{seg:7,rows:5,uv:(u,v)=>inPrint(.4+u*.1,v*.1)});
  c.grip(CHEST);
}

// ---- a living person ---------------------------------------------------
const Xa=V(),Ya=V(),Za=V(),D=V(),A=V(),C=V(),H=V(),G=V(),N=V(),basis=new T.Matrix4(),Q=new T.Quaternion(),R=new T.Quaternion(),qp=new T.Quaternion(),qs=new T.Quaternion(),qc=new T.Quaternion(),qh=new T.Quaternion(),qa=new T.Quaternion(),qb=new T.Quaternion(),still=new T.Quaternion();
const axisX=V(1,0,0),axisY=V(0,1,0),euler=new T.Euler(0,0,0,'YXZ');
const spin=(q,x,y,z)=>q.setFromEuler(euler.set(x,y,z,'YXZ'));
// Two bones towards a target in the space of the root; `pole` is where the joint looks.
function reach(upper,lower,from,to,pole,L,M){
  D.subVectors(to,from);const d=clamp(D.length(),.06,(L+M)*.9985);
  if(D.lengthSq()<1e-8)D.set(0,-1,0);D.normalize();
  Ya.copy(D).negate();Xa.crossVectors(Ya,pole);if(Xa.lengthSq()<1e-6)Xa.set(1,0,0);Xa.normalize();Za.crossVectors(Xa,Ya);
  Q.setFromRotationMatrix(basis.makeBasis(Xa,Ya,Za));
  const a=acos(clamp((L*L+d*d-M*M)/(2*L*d),-1,1)),b=acos(clamp((L*L+M*M-d*d)/(2*L*M),-1,1));
  upper.position.copy(from);upper.quaternion.copy(Q).multiply(R.setFromAxisAngle(axisX,-a));lower.rotation.x=PI-b
}
const SIDE=12;
// This three.js reads the bones with WebGL 2 functions only. An old tablet gets the same lookup
// in the older language; the texture is SIDE pixels wide for 17 to 36 bones.
const oldBones=(shader,renderer)=>{
  if(renderer.capabilities.isWebGL2)return;
  shader.vertexShader=shader.vertexShader.replace('#include <skinning_pars_vertex>',`
    uniform mat4 bindMatrix;uniform mat4 bindMatrixInverse;uniform highp sampler2D boneTexture;
    vec4 bonePixel(const in float k){return texture2D(boneTexture,(vec2(mod(k,SIDE),floor(k/SIDE))+.5)/SIDE);}
    mat4 getBoneMatrix(const in float i){float j=floor(i+.5)*4.;return mat4(bonePixel(j),bonePixel(j+1.),bonePixel(j+2.),bonePixel(j+3.));}`.replace(/SIDE/g,SIDE+'.'))
};
// Behind the glass of the car, under its roof, the two shine a little by themselves: `glow`.
const cloth=map=>{
  const m=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.40}),glow=m.userData.glow={value:0};
  m.onBeforeCompile=(shader,renderer)=>{
    oldBones(shader,renderer);shader.uniforms.glow=glow;
    shader.fragmentShader='uniform float glow;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*glow;')
  };
  return m
};
const none={};
// How a sleeping head lies on the shoulder beside it: roll towards it, nod, turn towards it, then where
// its middle is from the top of that shoulder: away from the other one, up and ahead.
const RESTS={gramps:{summer:[.95,.04,.15,.166,.014,.030],winter:[.95,.06,.10,.180,.036,.030]},gran:{summer:[.85,.08,.10,.150,.047,.030],winter:[.85,.08,.10,.165,.050,.040]}};
const moods=['browL','browR','worry','joy','puffL','puffR','open','round','side','shutL','shutR','arc','wide','gx','gy','flutter','phase','tashL','tashR'];

// All at once behind a curtain. In the middle of a game `raiseGrand` is run a step for every frame: he takes as
// long as ten of them on an old tablet.
export function makeGrand(kind,season){
  const work=raiseGrand(kind,season);for(;;){const {done,value}=work.next();if(done)return value}
}
export function* raiseGrand(kind='gran',season='summer'){
  if(!bodies[kind])kind='gran';
  const winter=season==='winter',gran=kind==='gran',B=bodies[kind],F=faces[kind],J=joints(B),K=makeSkull(kind,F),E=calm(),c=clay(blank),tight=tailor(c,B,J,F),big=B.big;
  const head=()=>{c.at(0,J.head,.006,big);c.grip(HEAD)};
  yield;head();buildHead(c,kind,F,K,E,winter);yield;
  const palmC=winter?new T.Color(gran?0xd0528f:0x646b80):skinOf(F),rose=winter?new T.Color(gran?0xa03a72:0x4a5063):new T.Color(gran?0xe98f7c:0xd98068).multiply(MILK);
  c.mark('hands',()=>{for(let i=0;i<2;i++)pourHand(c,i,B,J,winter,'rest',palmC,rose)});yield;
  wardrobe[kind](c,tight,K,F,B,J,winter);yield;
  head();const hair=makeHair(c,kind,F,K,winter);if(hair)hair.tuft(J.head,big);
  head();c.grip(GLASS);const glassAt=makeGlasses(c,kind,F,K);
  head();const hatAt=makeHat(c,kind,K,winter),flapAt=hatAt?makeFlaps(c,K):null;
  if(gran&&winter){head();makeKerchief(c,K)}
  yield;

  // ---- bones
  const root=new T.Group();root.name=gran?'Grandma':'Grandpa';
  const at=q=>[q[0]*big,J.head+q[1]*big,q[2]*big+.006],zero=[0,J.head,0],spots=[];
  spots[PELVIS]=[0,J.hip,0];spots[SPINE]=[0,J.waist,0];spots[CHEST]=[0,J.chest,0];spots[HEAD]=[0,J.neck,0];
  spots[TUFT]=hair?at([hair.root.x,hair.root.y,hair.root.z]):zero;spots[GLASS]=at(glassAt);spots[HAT]=hatAt?at(hatAt):zero;
  for(let i=0;i<2;i++){
    const s=pair[i],q=i*4;spots[FLAP+i]=flapAt?at(flapAt[i]):zero;
    spots[ARM+q]=[s*B.span,J.shoulder,-.004];spots[FORE+q]=spots[TWIST+q]=[s*B.span,J.elbow,-.004];spots[HAND+q]=[s*B.span,J.wrist,-.004];
    spots[THIGH+q]=[s*B.width,J.hip,0];spots[SHIN+q]=[s*B.width,J.knee,0];spots[FOOT+q]=spots[SHOE+q]=[s*B.width,J.ankle,0]
  }
  const bones=spots.map((p,i)=>{const b=new T.Bone();b.name=names[i];b.position.set(...p);if(parents[i]===undefined)root.add(b);return b});
  spots.forEach((p,i)=>{const o=parents[i];if(o!==undefined){bones[o].add(bones[i]);bones[i].position.sub(A.set(...spots[o]))}});
  // A hanging arm looks back with its elbow, see `reach`: the mesh is modelled that way round.
  for(let i=0;i<2;i++)bones[ARM+i*4].quaternion.setFromAxisAngle(axisY,PI);
  root.updateMatrixWorld(true);
  const geo=c.geometry();yield;
  const mesh=new T.SkinnedMesh(geo,cloth(paint(kind,F,winter)));yield;
  mesh.name=gran?'Grandma':'Grandpa';
  root.add(mesh);mesh.updateMatrixWorld(true);mesh.bind(new T.Skeleton(bones));
  // The yard draws its shadow map once, a walking shadow would stay behind.
  mesh.castShadow=false;mesh.receiveShadow=true;mesh.boundingSphere=new T.Sphere(V(0,J.hip,0),1.25);

  // ---- the living part of the buffer: the face first, then the hands
  const {position,normal,uv}=geo.attributes,lastLive=c.live[c.live.length-1],faceEnd=lastLive.base+(lastLive.n+1)*(lastLive.m+1),hands=c.marks.hands;
  for(const a of [position,normal,uv])a.usage=T.DynamicDrawUsage;
  for(const g of c.live)if(g.rim){const o=[],v=[];g.rim((i,j,n)=>{o.push((g.base+i*(g.m+1)+j)*3);v.push(n.x,n.y,n.z)});g.edge=new Uint32Array(o);g.edgeN=new Float32Array(v)}
  const span3={face:{start:0,count:faceEnd*3},hands:{start:hands.a*3,count:(hands.b-hands.a)*3},uv:{start:0,count:faceEnd*2}};
  const send=(a,range)=>{if(a.updateRanges.indexOf(range)<0)a.updateRanges.push(range);a.needsUpdate=true};
  const uvOut={u:0,v:0};
  function redraw(){
    const p=position.array,n=normal.array,t=uv.array;
    for(let k=0;k<c.live.length;k++){
      const g=c.live[k];place(g,p);relief(g,p,n);
      if(g.edge)for(let e=0;e<g.edge.length;e++){const o=g.edge[e];n[o]=g.edgeN[e*3];n[o+1]=g.edgeN[e*3+1];n[o+2]=g.edgeN[e*3+2]}
      if(g.uv&&g.uv.length>3)for(let i=0;i<=g.n;i++)for(let j=0;j<=g.m;j++){
        const q=g.base+i*(g.m+1)+j;P0.set((p[q*3]-g.fx)/g.fs,(p[q*3+1]-g.fy)/g.fs,0);g.uv(i,j,P0,uvOut);t[q*2]=uvOut.u;t[q*2+1]=uvOut.v
      }
    }
    send(position,span3.face);send(normal,span3.face);send(uv,span3.uv)
  }

  // A skirt is a bell. When she sits down it falls flat over her thighs and hangs from the knees.
  const folds=c.skirts.map(g=>{
    const rest=position.array.slice(g.base*3,(g.base+(g.n+1)*(g.m+1))*3),flat=new Float32Array(rest.length);
    for(let e=0;e<rest.length;e+=3){const w=ease(J.hip+.03,J.hip-.15,rest[e+1]),z=rest[e+2]-.012;flat[e]=-.07*w*rest[e];flat[e+2]=-w*z*(z>0?.46:.60)}
    return {g,rest,flat}
  }),hem0=folds.reduce((a,f)=>min(a,f.g.base*3),Infinity),hem1=folds.reduce((a,f)=>max(a,f.g.base*3+f.rest.length),0);
  if(folds.length)span3.cloth={start:hem0,count:hem1-hem0};let folded=0;
  function fold(k){
    if(!folds.length||abs(k-folded)<.03&&!(k!==folded&&(k<.001||k>.999)))return;folded=k;const p=position.array;
    for(let q=0;q<folds.length;q++){
      const f=folds[q],o=f.g.base*3,l=f.rest,d=f.flat;
      for(let e=0;e<l.length;e+=3){p[o+e]=l[e]+d[e]*k;p[o+e+2]=l[e+2]+d[e+2]*k}
      relief(f.g,p,normal.array)
    }
    send(position,span3.cloth);send(normal,span3.cloth)
  }

  // ---- hands: three attitudes, melted finger by finger, so that one may point
  const per=hands.parts.length/2,forms=['hold','flat'].map(form=>{const g=clay(blank);for(let i=0;i<2;i++)pourHand(g,i,B,J,winter,form,palmC,rose);return {pos:new Float32Array(g.pos),nor:new Float32Array(g.nor)}});yield;
  const openP=position.array.slice(hands.a*3,hands.b*3),openN=normal.array.slice(hands.a*3,hands.b*3);
  function form(a,hold,flat,point){
    hold=round(clamp(hold)*40)/40;flat=round(clamp(flat)*40)/40;point=round(clamp(point)*40)/40;
    if(hold===a.hold&&flat===a.flat&&point===a.point)return;
    a.hold=hold;a.flat=flat;a.point=point;
    const p=position.array,n=normal.array,Hd=forms[0],Fl=forms[1],o=hands.a*3;
    for(let k=0;k<per;k++){
      const g=hands.parts[a.i*per+k],from=(g.base-hands.a)*3,to=from+(g.n+1)*(g.m+1)*3,fore=winter?k===0:k===1,h=fore?hold*(1-point):hold,f=fore?max(flat,point):flat;
      for(let e=from;e<to;e++){
        const x=openP[e]+(Hd.pos[e]-openP[e])*h,y=openN[e]+(Hd.nor[e]-openN[e])*h;
        p[o+e]=x+(Fl.pos[e]-x)*f;n[o+e]=y+(Fl.nor[e]-y)*f
      }
    }
    send(position,span3.hands);send(normal,span3.hands)
  }
  // From the wrist to the skin of the palm, or into the middle of the fist.
  const grips=winter?[.022,.050,.0125,.0445]:[.0170,.050,.0125,.0445],WR=B.fore;
  const socket=(a,out)=>out.set(a.s*mix(grips[0],grips[2],a.grip)*B.palm,-mix(grips[1],grips[3],a.grip)*B.palm,0);
  const spotOn=(parent,x,y,z,name)=>{const o=new T.Object3D();o.position.set(x,y,z);if(name)o.name=name;parent.add(o);return o};
  const arms=pair.map((s,i)=>({i,s,upper:bones[ARM+i*4],fore:bones[FORE+i*4],twist:bones[TWIST+i*4],hand:bones[HAND+i*4],sock:spotOn(bones[HAND+i*4],0,0,0,i?'Right hand':'Left hand'),
    hold:0,flat:0,point:0,grip:0,gr:0,open:0,aim:0,k:0,kv:0,pk:0,pv:0,gv:0,goal:V(),palm:V(0,1,0),W:V(),E:V(s,-.5,-.5),q:new T.Quaternion(),out:V(s*.3,-.1,-1).normalize(),top:V(),tw:0,bx:0,bz:0}));
  const legs=pair.map((s,i)=>({i,s,thigh:bones[THIGH+i*4],shin:bones[SHIN+i*4],foot:bones[FOOT+i*4],knee:V(),hip:V()}));
  const book=spotOn(root,0,1.1,.35,'Book'),lap=spotOn(root,0,.6,0,'Lap');
  const face3=(x,y,lift=.002)=>[x*big,B.head+y*big,(K.face(x,y)+lift)*big+.006];
  // Of two the right one comes first, as with the girl.
  const sides=f=>[f(-1),f(1)],points={mouth:spotOn(bones[HEAD],...face3(0,F.mouth)),nose:spotOn(bones[HEAD],...face3(0,F.ny,F.nz)),crown:spotOn(bones[HEAD],0,B.head+(TOP+(winter?.03:.018))*big,-.004),
    face:spotOn(bones[HEAD],...face3(0,F.ey,.01)),moustache:spotOn(bones[HEAD],...face3(0,F.ny-.026,gran?.004:.016)),nape:spotOn(bones[HEAD],0,B.head-.05*big,-.095*big),
    cheek:sides(s=>spotOn(bones[HEAD],...face3(s*.058,-.05))),chest:spotOn(bones[CHEST],0,.06,gran?.175:.135),belly:spotOn(bones[SPINE],0,-.02,gran?.215:.145),back:spotOn(bones[CHEST],0,.05,gran?-.165:-.130),
    shoulder:sides(s=>spotOn(bones[CHEST],s*(B.span+.012),B.shoulder-B.chest+.058,-.004)),side:sides(s=>spotOn(bones[SPINE],s*(gran?.205:.168),0,.02)),knee:sides(s=>spotOn(legs[s>0?0:1].thigh,0,-B.thigh+.012,.066)),pocket:sides(s=>spotOn(bones[PELVIS],s*(gran?.17:.125),gran?.0:.03,gran?.16:.115)),hem:spotOn(bones[PELVIS],0,gran?-.33:-.10,gran?.22:.13),hand:[arms[1].sock,arms[0].sock],sole:sides(s=>spotOn(legs[s>0?0:1].foot,0,-B.ankle+.012,.05*B.foot))};

  // ---- the pose
  // The glasses: `on` is where they are now, `held` how much a hand has them. A change of place is a small
  // film: a hand comes up to the bow, brings them there and goes back. `t` runs, `w` is the weight of the hand.
  const wears=[1,2,3,4].map(n=>worn(gran,winter,winter,n)),bald=[2,3].map(n=>worn(gran,winter,false,n)),LG={on:1,to:1,from:1,t:-1,w:0,wait:0,arm:1,held:0,at:[0,0,0,0,0,0],was:[0,0,0,0,0,0]},UP=.28,MOVE=.24,TUCK=.24;
  const S={speed:0,look:0,nod:0,twist:0,sit:0,seat:.46,lean:0,bend:0,crouch:0,wl:0,wr:0,read:0,search:0,shh:0,slap:0,hug:0,laugh:0,nap:0,chew:0,talk:0,wonder:0,smile:.35,wink:0,eyes:1,wind:.25,gx:0,gy:0,
    glass:1,fit:0,hat:1,hathand:0,shoes:1,soles:0,toes:0,tx:0,tz:0,vx:0,vz:0,flap:0,fv:0},pose={hx:0,hy:0,hz:0,pitch:0,yaw:0,roll:0,py:0,pr:0,p:0,t:0,h:0,d:0,sl:0,ro:0,pi:0,sit:0};
  const mood=new Float32Array(moods.length),shown=new Float32Array(moods.length).fill(9),child=V(0,.42,1.32);
  const leg=B.thigh+B.shin,Lh=J.L+.05*B.palm,cadence=B.step*sqrt(.85/B.hip),quirk=gran?2.3:0;
  let DT=0,time=quirk,lungs=quirk,tickled=0,stride=0,blinkAt=time+1.4,heading=0,searchT=0,slapT=0,fresh=true;
  // Everything starts softly and ends softly: a spring that never swings over, exact for any step.
  const k=r=>1-exp(-DT*r),pace={};for(const n in S)pace[n]=0;
  const after={v:0},spring=(x,v,to,r)=>{const w=r*1.85,d=x-to,j=v+d*w,e=exp(-w*DT);after.v=(v-j*w*DT)*e;return to+(d+j*DT)*e};
  const go=(name,to,r)=>{const w=r*1.85,v=pace[name],d=S[name]-to,j=v+d*w,e=exp(-w*DT);S[name]=to+(d+j*DT)*e;pace[name]=(v-j*w*DT)*e};
  const three=(q,out)=>{if(!q||typeof q!=='object')return false;const x=q[0],y=q[1],z=q[2];if(!(x-x===0&&y-y===0&&z-z===0))return false;out.set(clamp(x,-3,3),clamp(y,-3,3),clamp(z,-3,3));return true};

  // Pelvis, spine and chest, one on the other. `p`, `t`, `h` are what the arms ask for when they are too short.
  function trunk(){
    const g=pose,w=mix(.42,.06,g.sit),p=g.pitch+g.p,y=g.yaw+g.t,r=g.roll;
    spin(qp,p*w-.10*g.sit,g.py+y*.18*(1-g.sit),g.pr+r*mix(.22,.08,g.sit));
    const a=bones[PELVIS],b=bones[SPINE],d=bones[CHEST];
    a.position.set(g.hx,g.hy-.05*g.p*g.p-g.d-.30*g.sl,g.hz+g.h);a.quaternion.copy(qp);
    const l=1-w;
    qs.copy(qp).multiply(spin(R,p*l*.52+.04*g.sit,y*.38,r*.42));b.position.set(0,B.waist-.25*g.sl,0).applyQuaternion(qp).add(a.position);b.quaternion.copy(qs);
    qc.copy(qs).multiply(spin(R,p*l*.48+.03*g.sit,y*.44,r*.40));d.position.set(0,B.chest-B.waist-.45*g.sl,0).applyQuaternion(qs).add(b.position);d.quaternion.copy(qc)
  }
  const shoulder=(s,out)=>out.set(s*B.span,B.shoulder-B.chest,-.004).applyQuaternion(qc).add(bones[CHEST].position);
  const throat=out=>out.set(0,B.neck-B.chest,0).applyQuaternion(qc).add(bones[CHEST].position);
  // Asleep he leans on the shoulder beside him: `rest` is how the head lies there, the back finds a way
  // to bring the neck to that place. On narrow seats it slumps a little, on wide ones it bends over.
  const rest=RESTS[kind][season==='winter'?'winter':'summer'],Pb=V(),Nk=V(),qn=new T.Quaternion(),aside=gran?1:-1,other=bodies[gran?'gramps':'gran'];
  function pillow(p,w){
    const g=pose,d=num(p.beside,.72);
    if(!(p.beside&&three(p.beside,N)))N.set(aside*(clamp(d,.4,.9)-other.span-.012),S.seat+other.lap+other.shoulder+.058+(gran?-.055:.055),-B.gap-.004);
    if(w<.02||fresh)Pb.copy(N);else Pb.lerp(N,k(18));
    if(w<.001){g.sl=g.ro=g.pi=0;return}
    const b=sin(time*1.35);spin(qn,rest[1]+.012*b,aside*rest[2],-aside*(rest[0]+.010*b));
    Nk.set(0,B.head,.006).applyQuaternion(qn).negate().add(Pb);Nk.x-=aside*rest[3];Nk.y+=rest[4];Nk.z+=rest[5];
    // The way of the frame before is the first guess, so that two steps are enough.
    const r0=g.roll,p0=g.pitch,sl=g.sl,first=g.ro===0&&g.pi===0;
    if(w<.999){g.sl=0;trunk();throat(N);Nk.lerp(N,1-w);g.sl=sl}
    g.roll+=g.ro;g.pitch+=g.pi;
    for(let n=fresh||first?8:3;n>0;n--){
      trunk();throat(N);const ex=Nk.x-N.x,ey=Nk.y-N.y,ez=Nk.z-N.z;
      g.roll=clamp(g.roll-ex*2.4,-1.1,1.1);g.pitch=clamp(g.pitch+ez*2.4,-.6,1);g.sl=clamp(g.sl-ey,0,.11)
    }
    g.ro=g.roll-r0;g.pi=g.pitch-p0
  }
  // What the arms cannot reach the back and the hips bring nearer.
  function stretch(){
    const g=pose;g.p=g.t=g.h=g.d=0;const w0=max(arms[0].k,S.hug),w1=max(arms[1].k,S.hug);if(max(w0,w1)<.001)return;
    for(let n=0;n<8;n++){
      trunk();let ex=0,ey=0,ez=0,et=0;
      for(let i=0;i<2;i++){
        const a=arms[i],w=i?w1:w0;if(w<.001)continue;
        shoulder(a.s,A);aimAt(a,H);H.sub(A);const d=H.length(),far=max(0,d-(J.L+.035*B.palm)*.955)*w/(d||1);
        ex+=H.x*far;ey+=H.y*far;ez+=H.z*far;et-=a.s*H.z*far
      }
      const both=1-.4*min(w0,w1),q=g.pitch+g.p;
      g.h=clamp(g.h+.45*ez*both*(1-g.sit),-.06,.10);
      g.d=clamp(g.d-.35*ey*both*(1-g.sit),0,.15);
      g.p=clamp(g.p+(ez*cos(q)-ey*sin(q))*2.1*both,-.25,1.15-g.pitch);
      g.t=clamp(g.t+et*2.0*both,-.6,.6);g.hx=clamp(g.hx+.3*ex*both*(1-g.sit),-.08,.08)
    }
    trunk()
  }
  // Where the palm of this arm should be: the wish of the game or the back of the child.
  function aimAt(a,out){
    const h=S.hug*(1-a.k);out.copy(a.goal);
    if(h>.001){
      const f=child.z/1.32,pat=a.s<0?.012*max(0,sin(time*5.2))*ease(.8,1,S.hug):0;
      N.set(child.x-a.s*.004,(a.s>0?.945:.845)*f,child.y+.120*mix(1,f,.5)+pat);out.lerp(N,h/(h+a.k))
    }
    return out
  }

  const Ga=V(),Gq=new T.Quaternion(),busy=(a,p)=>(p.reach&&three(p.reach[a.s>0?'l':'r'],N)||a.k>.35||S.hug>.15||S.read>.3||S.search>.3||S.slap>.3||(a.s>0?S.wl:S.wr)>.15||a.s<0&&S.shh>.2);
  // A hand that the game leads to the face by itself needs no second one.
  const near=a=>a.k>.35&&hypot(a.goal.x-Ga.x,a.goal.y-Ga.y,a.goal.z-Ga.z)<.24;
  function specs(p){
    const wear=p.glasses===undefined?1:round(clamp(num(p.glasses,1),0,4)),g=LG,bare=hatAt&&round(clamp(num(p.hat,1),0,2))!==1;
    if(fresh){g.on=g.to=wear;g.t=-1;g.w=g.wait=0;g.held=wear===4?1:0;g.arm=1}
    if(g.t<0&&wear!==g.on){
      const from=g.on,swift=fresh||num(p.swift)>.5;
      // By a jolt they slip askew, and whoever is handed his glasses just has them: no hand is needed.
      if(swift||wear===3&&from&&from!==4||!(from%4)&&!(wear%4)){g.on=wear;if(!(from%4)||swift)g.held=wear===4||(!wear&&g.held>.5)?1:0;if(wear===4)g.arm=1}
      else{
        const hand=!(from%4)&&from||wear===4||near(arms[1])||!busy(arms[1],p)?1:near(arms[0])||!busy(arms[0],p)?0:(g.wait+=DT)>.8?1:-1;
        if(hand>=0){g.arm=hand;g.from=from;g.to=wear;g.wait=0;g.t=g.w*UP;if(!from)g.held=1;for(let i=0;i<6;i++)g.was[i]=g.at[i]}
      }
    }else if(g.t<0)g.wait=0;
    let e=1,hold=0;
    if(g.t>=0){
      const from=g.from%4,to0=!(wear%4);g.t+=DT;if(g.t<UP*.7&&wear!==g.from&&!(wear%4)===!(g.to%4)&&(from||!to0))g.to=wear;
      const to=g.to%4;e=from?ease(UP,UP+MOVE,g.t):1;
      g.held=from&&to?0:from?ease(UP,UP+MOVE,g.t):1-ease(UP*.9,UP+MOVE,g.t);
      hold=g.t<UP+MOVE+(g.to?0:TUCK)?1:0;if(!hold){g.on=g.to;g.t=-1;g.held=to?0:1}
    }
    g.w=fresh?0:clamp(g.w+clamp(hold-g.w,-DT/.31,DT/UP));
    // Where they are on the head: on the way from one place to the other, else drawn to their place.
    const now=g.t<0?g.on:g.to,o=now%4?now>1&&bare?bald[now-2]:wears[now-1]:g.t<0?wears[0]:null;
    const slip=now===2&&g.t<0?clamp(num(p.slip)):0,low=slip>0?bare?bald[1]:wears[2]:null;
    if(low)for(let i=0;i<6;i++)g.at[i]=mix(o[i],low[i],slip);
    else if(o)for(let i=0;i<6;i++)g.at[i]=g.t<0?fresh||g.held>.9?o[i]:g.at[i]+(o[i]-g.at[i])*k(16):g.from%4?mix(g.was[i],o[i],e):o[i];
    go('glass',g.t<0?g.on?1:0:g.to||g.t<UP+MOVE+TUCK*.55?1:0,fresh?60:g.t>=0&&!g.from?26:18)
  }
  // The place on the head, and the hand that goes along with it.
  function glassesAt(headB){
    const o=LG.at;Ga.set((glassAt[0]+o[4])*big,B.head+(glassAt[1]+o[0]+.0024*E.joy)*big,(glassAt[2]+o[1]+.0030*max(0,E.joy))*big+.006).applyQuaternion(qh).add(headB.position);Gq.copy(qh).multiply(spin(R,o[2],o[5],o[3]))
  }
  function bring(a){
    const w=ease(0,1,LG.w);if(w<.001||a.i!==LG.arm)return;
    const s=a.s,l=.058*B.palm,off=LG.held,tuck=LG.to?0:LG.t<0?1:ease(UP+MOVE,UP+MOVE+TUCK*.8,LG.t);
    // The finger tips on the hinge of the frame, the palm beside the cheek.
    a.grip=max(a.grip,.42*w);H.set(s*(F.ex+(gran?.0325:.0338)+.004)*big,.008*big,-.010*big).applyQuaternion(Gq).add(Ga);
    C.set(-s*.22,.92,-.28).applyQuaternion(qh).normalize();N.set(-s*.86,-.1,-.42).applyQuaternion(qh).normalize();
    H.addScaledVector(C,-l).addScaledVector(N,-.012);
    // It stays outside the head, whatever hair or cloth lies there.
    A.set(0,B.head,.006).applyQuaternion(qh).add(bones[HEAD].position);H.sub(A);Q.copy(qh).conjugate();H.applyQuaternion(Q);
    const rx=F.wide*big+.036,rz=.105*big+.036,e=hypot(H.x/rx,H.z/rz)/sqrt(max(.1,1-pow(H.y/(TOP*big+.036),2)));if(e<1){H.x/=max(.6,e);H.z/=max(.6,e)}
    H.applyQuaternion(qh).add(A);H.x+=s*.07*off;H.y-=.05*off;H.z+=.13*off;
    const x=H.x,y=H.y,z=H.z,fx=C.x,fy=C.y,fz=C.z,nx=N.x,ny=N.y,nz=N.z;
    if(tuck>0){H.set(s*(gran?.17:.125),gran?.02:.045,gran?.20:.135).applyQuaternion(qp).add(bones[PELVIS].position)}else H.set(x,y,z);
    want(a,w,mix(x,H.x,tuck),mix(y,H.y,tuck),mix(z,H.z,tuck),nx,ny,nz,fx,mix(fy,-.6,tuck),mix(fz,.5,tuck),s*.95,-.75,-.1);a.open*=1-w
  }

  // One wish for a hand: the palm at a point and facing n, its fingers along f, the elbow
  // towards e. Wishes are laid one over the other, each with its weight.
  function want(a,w,px,py,pz,nx,ny,nz,fx,fy,fz,ex,ey,ez){
    if(w<.001)return;
    Ya.set(fx,fy,fz).normalize().negate();N.set(nx,ny,nz);Xa.copy(N).addScaledVector(Ya,-N.dot(Ya));if(Xa.lengthSq()<1e-6)Xa.set(1,0,0);Xa.normalize().multiplyScalar(a.s);Za.crossVectors(Xa,Ya);
    qa.setFromRotationMatrix(basis.makeBasis(Xa,Ya,Za));
    socket(a,G).applyQuaternion(qa);a.W.lerp(H.set(px,py,pz).sub(G),w);a.q.slerp(qa,w);a.E.lerp(H.set(ex,ey,ez).normalize(),w)
  }
  function bow(a){
    // The elbow swings round the line from the shoulder to the hand, it never jumps across.
    const T0=a.top;D.subVectors(a.W,T0);if(D.lengthSq()<1e-6)D.set(0,-1,0);D.normalize();
    a.E.addScaledVector(D,-a.E.dot(D));a.out.addScaledVector(D,-a.out.dot(D));if(a.out.lengthSq()<1e-6)a.out.copy(a.E);a.out.normalize();
    if(a.E.lengthSq()>1e-4){a.E.normalize();const to=atan2(H.crossVectors(a.out,a.E).dot(D),a.out.dot(a.E));a.out.applyAxisAngle(D,fresh?to:clamp(to,-11*DT,11*DT))}
    reach(a.upper,a.fore,T0,a.W,a.out,B.upper,WR);
    qa.copy(a.upper.quaternion).multiply(a.fore.quaternion);
    // The turn of the hand against the forearm: a twist and a bend, both within the limits of a wrist.
    qb.copy(qa).invert().multiply(a.q);if(qb.w<0)qb.set(-qb.x,-qb.y,-qb.z,-qb.w);
    const to=clamp(2*atan2(qb.y,qb.w),-2.3,2.3);R.set(0,-qb.y,0,qb.w).normalize();qb.multiply(R);if(qb.w<0)qb.set(-qb.x,-qb.y,-qb.z,-qb.w);
    const l=hypot(qb.x,qb.z),b=l<1e-6?0:min(1.46,2*atan2(l,qb.w))/l,step=fresh?9:20*DT;
    a.tw+=clamp(to-a.tw,-step,step);a.bx+=clamp(qb.x*b-a.bx,-step,step);a.bz+=clamp(qb.z*b-a.bz,-step,step);
    const m=hypot(a.bx,a.bz);if(m>1e-6)Q.setFromAxisAngle(H.set(a.bx/m,0,a.bz/m),m);else Q.copy(still);
    a.hand.quaternion.copy(Q).multiply(R.setFromAxisAngle(axisY,a.tw));a.twist.quaternion.setFromAxisAngle(axisY,a.tw*.6)
  }
  function handle(a){
    bow(a);
    // Whatever the wrist could not do the arm makes good, so that the palm really arrives.
    socket(a,G).applyQuaternion(a.q).add(a.W);
    for(let n=0;n<2;n++){
      socket(a,H).applyQuaternion(a.hand.quaternion);H.y-=WR;H.applyQuaternion(a.fore.quaternion);H.y-=B.upper;H.applyQuaternion(a.upper.quaternion).add(a.top);
      A.subVectors(G,H);if(A.lengthSq()<1e-7)break;
      a.W.add(A);reach(a.upper,a.fore,a.top,a.W,a.out,B.upper,WR)
    }
    a.sock.position.copy(socket(a,H))
  }

  function update(dt,p){
    p=p||none;DT=dt=clamp(num(dt),0,.1);time+=dt;
    go('speed',clamp(num(p.speed),0,2.4),10);go('look',clamp(num(p.look),-1.5,1.5),7);go('nod',clamp(num(p.nod),-1,1),8);go('twist',clamp(num(p.twist),-1,1),6);
    go('sit',clamp(num(p.sit)),3.6);go('seat',clamp(num(p.seat)||(p.seat===0?.27:.46),.12,.8),8);go('lean',clamp(num(p.lean),-1,1)*(gran?1:-1),4);go('bend',clamp(num(p.bend)),5);go('crouch',clamp(num(p.crouch)),3.6);
    const wave=clamp(num(p.wave),-1,1);go('wl',max(0,wave),5.6);go('wr',max(0,-wave),5.6);go('read',clamp(num(p.read)),5);go('search',clamp(num(p.search)),5);go('shh',clamp(num(p.shh)),6);go('slap',clamp(num(p.slap)),6);go('hug',clamp(num(p.hug)),4.5);
    go('laugh',clamp(num(p.laugh)),7);go('nap',clamp(num(p.nap)),3.5);go('chew',clamp(num(p.chew)),8);go('talk',clamp(num(p.talk)),10);go('wonder',clamp(num(p.wonder)),9);go('smile',clamp(num(p.smile,.35),-.4,1),6);go('wink',clamp(num(p.wink),-1,1),16);go('eyes',clamp(num(p.eyes,1),0,2),12);go('fit',clamp(num(p.fit)),9);go('wind',clamp(num(p.wind,.25)),2);go('soles',clamp(num(p.soles)),6);go('toes',clamp(num(p.toes)),10);
    const near=p.child;if(near&&typeof near==='object'){N.set(clamp(num(near.x),-.4,.4),clamp(num(near.z,.42),.2,.7),clamp(num(near.h,1.32),.6,1.7));child.lerp(N,S.hug<.02?1:k(12))}
    for(let i=0;i<2;i++){
      const a=arms[i],n=i?'r':'l',there=p.reach?three(p.reach[n],N):false;
      if(there){if(a.k<.02)a.goal.copy(N);else{const l=H.subVectors(N,a.goal).length();a.goal.addScaledVector(H,min(k(30),l>1e-6?3.6*dt/l:1))}}
      a.k=clamp(spring(a.k,a.kv,there?1:0,there?7:5));a.kv=after.v;if(there&&a.k>.9995)a.k=1;if(!there&&a.k<.0005)a.k=0;
      const looks=p.palm?three(p.palm[n],N):false;if(looks&&N.lengthSq()>1e-6){N.normalize();if(a.pk<.02)a.palm.copy(N);else a.palm.lerp(N,k(12)).normalize()}a.pk=clamp(spring(a.pk,a.pv,looks?1:0,8));a.pv=after.v;
      a.grip=clamp(spring(a.gr,a.gv,clamp(p.grip?num(p.grip[n]):0),9));a.gv=after.v;a.gr=a.grip;a.aim+=(clamp(p.point?typeof p.point==='object'?num(p.point[n]):i?num(p.point):0:0)-a.aim)*k(11)
    }
    const {speed,laugh,nap,bend,crouch,slap,search,read}=S,hug=S.hug,sit=ease(0,1,S.sit),up=1-sit,awake=1-nap,cabin=sit*ease(.42,.30,S.seat);
    const m=ease(.03,.30,speed)*up*(1-.7*crouch),run=ease(1.5,2.4,speed),calmly=1-m,breath=sin(lungs+=dt*mix(1.9,1.35,nap)),deep=mix(1,2.6,nap);
    const shake=sin(time*(gran?27:23))*laugh,rock=sin(time*6.6+quirk)*laugh;

    // A planted foot travels exactly as far back as the body moves forward.
    const hz=cadence*(.62+.5*min(speed,2.4)),duty=mix(.62,.46,run),travel=min(leg*1.05,speed*duty/hz)*m,amp=travel/2;
    const before=stride;stride=(stride+dt*hz*min(1,speed*8))%1;
    const swing=stride*tau,bounce=cos(2*swing-duty*tau),side=cos(swing-duty*PI);
    slapT=slap>.02?slapT+dt:0;searchT=search>.02?searchT+dt:0;
    const beat=slapT*1.9%1,clapped=beat<.55?sin(beat/.55*PI):0;

    // Body. He bends in the back and is loose in the hips, she rolls from one foot to the other.
    const g=pose,shift=sin(time*.55+quirk)*calmly*up*(1-crouch),low=B.ankle+leg*mix(.44,.42,gran?1:0);
    const drop=.006+(leg-sqrt(max(0,leg*leg-amp*amp)))*.3+.02*run+.045*bend+.095*slap+.012*laugh;
    g.sit=sit;g.hx=(.012+.010*(gran?1:0))*side*m+.013*shift+(gran?.055:.030)*hug*(1-sit);
    g.hy=mix(mix(J.hip-drop+(.013*(1-run)-.018*run)*bounce*m+.0016*breath*calmly+.004*shake,low+.003*breath,crouch),S.seat+B.lap-(gran?0:.034)*cabin,sit)+.05*sin(PI*S.sit)*sit*up*2;
    g.hz=mix(-.105*bend*(gran?.8:1)-.10*crouch-.03*slap-.05*hug,-B.gap,sit);
    g.pitch=mix(B.stoop+.03*m+.08*run,.02,sit)+bend*B.bend+crouch*.34*(1-.4*bend)+.50*slap*up-.09*laugh*(1-slap)*(1-bend*.6)+.022*shake+.012*breath*deep*.6+.05*read+.10*nap*(1-.7*abs(S.lean))+.05*hug;
    g.yaw=S.twist*.75+.10*S.look*calmly+.04*rock-yawOf(swing,m)*1.9;
    g.py=yawOf(swing,m);g.pr=(gran?.050:.028)*side*m+.02*shift;
    g.roll=-S.lean*(gran?mix(.62,.36,sit):.62)-(gran?.085:.045)*side*m-.028*shift+.025*rock-(gran?.24:.17)*hug*(1-.5*sit);
    // Beside the other one a head that sleeps really lies on the shoulder.
    const rests=nap*sit*ease(.10,.55,S.lean*aside);pillow(p,rests);
    stretch();if(max(arms[0].k,arms[1].k,hug)<.001)trunk();
    // Breathing and laughing lift the chest.
    const chest=bones[CHEST],pelvis=bones[PELVIS];chest.position.y+=.0022*breath*deep+.004*abs(shake);

    // Legs.
    const strike=.28*m,push=(.42+.2*run)*m,lift=(.045+.07*run)*m;
    for(let i=0;i<2;i++){
      const l=legs[i],s=l.s,t=(stride+(i?.5:0))%1;let z,q0,y=0;
      if(t<duty){const q=t/duty;z=amp*(1-2*q);q0=-strike*pow(1-min(1,q/.22),2)+push*pow(ease(.42,1,q),1.4)}
      else{
        const q=(t-duty)/(1-duty),b=-amp*(1-duty)/duty,q2=q*q,q3=q2*q;
        z=amp*(6*q2-4*q3-1)+b*(2*q3-3*q2+q);q0=push*(1-q)*(1-q)*(1+2.6*q)-strike*q2;y=lift*pow(sin(PI*pow(q,.8)),1.3)
      }
      z+=up*calmly*(s*.012+bend*(s>0?.055:-.03)+crouch*(s>0?.10:-.03)+slap*(s>0?-.03:.07));
      q0+=up*crouch*(s>0?.14:.80);
      // On a chair the feet stand under the knees, in a car they are further in front.
      const hipY=S.seat+B.lap,far=leg*mix(.90,.80,ease(.24,.44,S.seat)),dy=hipY-B.ankle,zs=-B.gap+max(B.thigh*.86,sqrt(max(.01,far*far-dy*dy)))+(s>0?.02:-.01);
      z=mix(z,zs,sit);q0=mix(q0,-.10*ease(.44,.24,S.seat),sit);y*=up;
      // On the ground with his legs out: the toes look up, and whoever tickles them makes them dance.
      if(S.soles>.001){const e=S.soles*sit,w=S.toes;tickled+=dt*(1.1+6.5*w)/* half of it for each foot */;q0=mix(q0,-1.22+(.10+.30*w)*sin(tickled+i*2.4)*(.35+.65*w),e);z+=.05*e-.10*w*e*max(0,sin(time*11+i*PI));y+=.10*w*e*max(0,sin(time*11+i*PI))}
      const a=q0>0?.124*B.foot:-.062*B.foot,splay=s*(.15*calmly*(1-.4*sit)+.02+.18*crouch);
      l.hip.set(s*B.width,-.004,0).applyQuaternion(qp).add(pelvis.position);
      H.set(s*mix(B.width+.008*calmly+.035*crouch+.012*bend,B.width+.025,sit),y+B.ankle*cos(q0)+a*sin(q0),z+B.ankle*sin(q0)-a*cos(q0)+a);
      A.copy(H);C.set(splay+s*(.05+.35*crouch),sit*.8,1);
      reach(l.thigh,l.shin,l.hip,A,C,B.thigh,B.shin);
      l.knee.set(0,-B.thigh,0).applyQuaternion(l.thigh.quaternion).add(l.hip);
      qa.copy(l.thigh.quaternion).multiply(l.shin.quaternion).invert();l.foot.quaternion.copy(qa).multiply(spin(R,q0,splay,0))
    }
    mesh.material.userData.glow.value=.26*cabin;fold(sit<.001?0:sit>.999?1:sit);
    lap.position.addVectors(legs[0].knee,legs[1].knee).multiplyScalar(.5).lerp(pelvis.position,.45);lap.position.y+=.085+(gran?.05:.02)*sit;

    specs(p);
    // The head stays level and looks about by itself when nobody calls.
    const about=(1-min(1,abs(S.look)*3))*calmly*awake*(1-.8*read)*(1-hug)*(.20*sin(time*.41+quirk)*sin(time*.23+1)),lean=S.lean*(1+.35*nap);
    const pitch=.02+.55*S.nod+.16*bend+.10*crouch+.30*read+nap*(.30-.16*abs(S.lean))+.012*breath*deep-.16*laugh*(1-slap)*(1-.5*bend)+.03*shake+.02*bounce*m+.10*slap+.06*S.shh+.05*hug,
      yaw=clamp(S.look+about,-1.35,1.35)+.25*g.py+.10*rock-.16*hug,roll=-lean*(gran?mix(.66,.10,sit*awake):.66)-(gran?.10:.24)*hug+.035*sin(time*.37+quirk)*calmly*awake+.05*rock-.02*shift+.06*(S.wl-S.wr)*sin(time*2.4)+.10*S.wink+.07*S.wonder;
    spin(qh,pitch,yaw,roll);
    // A neck has its limits.
    qa.copy(qc).invert().multiply(qh);if(qa.w<0)qa.set(-qa.x,-qa.y,-qa.z,-qa.w);const bent=2*acos(clamp(qa.w,-1,1));if(bent>1.15){Q.copy(still).slerp(qa,1.15/bent);qh.copy(qc).multiply(Q)}
    const headB=bones[HEAD];headB.position.set(0,B.neck-B.chest-.012*laugh,.010*bend+.012*crouch).applyQuaternion(qc).add(chest.position);if(rests>.001){qh.slerp(qn,rests);headB.position.lerp(Nk,rests)}headB.quaternion.copy(qh);

    glassesAt(headB);
    // The book waits in front of the chest.
    A.set(0,-.02+B.neck*.10,(gran?.36:.38)).applyQuaternion(qc).add(chest.position);A.y+=.004*breath;book.position.copy(A);spin(book.quaternion,-.62+.02*sin(time*.7),0,.02*sin(time*.5));

    // Arms.
    const laughing=laugh*(1-slap)*(1-bend*.8)*(1-hug);
    for(let i=0;i<2;i++){
      const a=arms[i],s=a.s,T0=shoulder(s,a.top),arm=-side*s*B.swing;T0.y+=.010*abs(shake)+.012*hug+.006*breath*nap;
      a.open=0;const wv=i?S.wr:S.wl,free=1-max(a.k,hug);
      // Hanging: palms at the thighs, one hand a little ahead of the other.
      a.W.set(0,0,0);a.q.copy(still);
      want(a,1,T0.x+s*(gran?.092:.050)+s*.004*sin(time*.61+s)*calmly,T0.y-Lh*(gran?.965:.975)+.03*abs(arm)*m,T0.z+.035+.02*(s<0?1:0)*calmly+m*(.05+arm*.23*Lh/.45),-s*.86,0,-.50,0,-1,.12+.25*max(0,arm)*m,s*.25,-.1,-1);
      if(sit>.001){const e=.70;want(a,sit,mix(l3(legs[i].hip.x,legs[i].knee.x,e),0,.12)-s*.012,l3(legs[i].hip.y,legs[i].knee.y,e)+(gran?winter?.158:.138:.078),l3(legs[i].hip.z,legs[i].knee.z,e)-.01,-s*.12,-1,.12,-s*.42,-.12,1,s*.75,-.35,-.6)}
      if(crouch>.001)want(a,crouch*up*(1-bend*.5),legs[i].knee.x-s*.02,legs[i].knee.y+(gran?winter?.112:.092:.072),legs[i].knee.z+.015,-s*.2,-1,.1,-s*.55,-.45,.8,s*.8,-.2,-.6);
      if(read>.001){H.set(s*(gran?.105:.115),-.045,-.012).applyQuaternion(book.quaternion).add(book.position);const x=H.x,y=H.y,z=H.z;want(a,read,x,y,z,-s*.15,.38,-.92,-s*.55,.8,.30,s*.75,-1,-.25);a.open=max(a.open,.3*read)}
      if(search>.001){
        // First the pockets of the jacket, then the breast, then behind the ear and at the back.
        const u=searchT*.27%1,w1=win(u,.0,.36),w2=win(u,.34,.66),w3=win(u,.64,1.02),pat=.026*max(0,sin(searchT*13+(i?1.6:0)));
        H.set(s*(gran?.165:.122),gran?.02:.045,(gran?.200:.128)+pat).applyQuaternion(qp).add(pelvis.position);let x=H.x,y=H.y,z=H.z;
        want(a,search*max(w1,1-w2-w3),x,y,z,-s*.45,0,-.9,-s*.30,-.95,.05,s*1,-.15,-.55);
        H.set(s*.070,B.shoulder-B.chest-.085,(gran?.172:.118)+pat).applyQuaternion(qc).add(chest.position);x=H.x;y=H.y;z=H.z;
        want(a,search*w2,x,y,z,0,-.1,-1,-s*.75,.7,0,s*1,-.75,-.1);
        if(i){H.set(s*.105,-.045,-.125-pat).applyQuaternion(qp).add(pelvis.position);x=H.x;y=H.y;z=H.z;want(a,search*w3,x,y,z,.2,0,1,.15,-1,0,s*.9,.1,-.8)}
        else{H.set(s*.115,B.head+.075,.035+.012*sin(searchT*11)).applyQuaternion(qh).add(headB.position);x=H.x;y=H.y;z=H.z;want(a,search*w3,x,y,z,-s*.95,-.35,-.1,-s*.15,1,-.35,s*1,-.25,.25)}
        a.open=max(a.open,.55*search)
      }
      if(slap>.001){
        if(i){
          // The palm comes down on the thigh above the knee and bounces off.
          A.subVectors(legs[i].hip,legs[i].knee).normalize();H.copy(legs[i].knee).addScaledVector(A,.045);G.set(0,1,0).addScaledVector(A,-A.y).normalize();G.z=max(G.z,.25);G.normalize();const up3=.078+.17*clapped*slap;
          want(a,slap,H.x-.01,H.y+G.y*up3+.05*clapped,H.z+G.z*up3,-G.x,-G.y,-G.z,-.10,-A.y,-A.z+.2,s*.9,.25,-.5);a.open=max(a.open,.7*slap)
        }else{H.set(.035,.075,(gran?.215:.150)+.006*shake).applyQuaternion(qp).add(pelvis.position);want(a,slap,H.x,H.y,H.z,0,.1,-1,-1,-.12,.15,s,-.25,-.35)}
      }
      // Laughing she lays a hand on her heart, he holds his belly.
      if(laughing>.001&&(gran?i===0:i===1)&&sit<.5){
        if(gran)H.set(.030,B.shoulder-B.chest-.060,.170+.004*shake).applyQuaternion(qc).add(chest.position);else H.set(-.015,.030,.128+.006*shake).applyQuaternion(qs).add(bones[SPINE].position);
        const w=ease(.25,.8,laughing)*(1-2*sit);want(a,max(0,w),H.x,H.y,H.z,0,.05,-1,-s,gran?.45:-.05,.12,s,-.55,-.1);a.open=max(a.open,.35*w)
      }
      if(wv>.001){const q=sin(time*8.6),e=1-.25*sit;want(a,wv,T0.x+s*(.215+.045*q)*e,T0.y+(gran?.235:.265)*e-.015*abs(q),T0.z+.15,-s*.05,.02,1,s*(.10+.30*sin(time*8.6-.5)),1,-.05,s*1,-.85,-.05);a.open=max(a.open,.9*wv)}
      if(i&&S.shh>.001){
        // The tip of the forefinger rests on the lips.
        points.mouth.getWorldPosition(G);H.copy(points.mouth.position).applyQuaternion(qh).add(headB.position);const w=B.palm*1.06;
        want(a,S.shh,H.x+.002,H.y-.050*w+.004,H.z+.024*w+.012,.96,.0,-.22,.05,1,-.12,s*1,-.9,.15);a.grip=max(a.grip,.92*S.shh);a.aim=max(a.aim,S.shh)
      }
      const h=hug*(1-a.k);
      if(h>.001){const was=a.k;a.k=0;aimAt(a,C);a.k=was;want(a,h,C.x,C.y,C.z,-s*.10,0,-1,-s,a.s>0?.16:-.10,-.18,s,-.42,.05);a.open=max(a.open,.45*h)}
      if(a.k>.001){
        // An open hand looks up and carries, a fist looks down; between them it turns inwards.
        const e=PI*ease(.15,.9,a.grip);N.set(-s*sin(e)*.9-s*.10,cos(e),-.10).normalize();if(a.pk>.001)N.lerp(a.palm,a.pk).normalize();
        C.copy(N);H.subVectors(a.goal,T0).normalize();H.y=mix(H.y,H.y*.4,1-a.pk);H.addScaledVector(C,-H.dot(C));if(H.lengthSq()<.02)H.set(-s*.4,.8,.1).addScaledVector(C,-(-s*.4*C.x+.8*C.y+.1*C.z));H.normalize();
        const fx=H.x,fy=H.y,fz=H.z;want(a,ease(0,1,a.k),a.goal.x,a.goal.y,a.goal.z,C.x,C.y,C.z,fx,fy,fz,s*.72,-.85,-.35);a.open=max(a.open,.35*a.k*(1-a.grip))
      }
      bring(a);
      // Loose fingers are never quite still.
      form(a,max(a.grip,(1-a.open)*(1-a.k)*(.10+.05*sin(time*.7+s*2.1)+.12*m)),a.open*(1-a.grip),a.aim);
      handle(a)
    }

    // Glasses: on the head as the film says, or hanging in the hand.
    const lens=bones[GLASS],full=max(.0001,ease(.02,.95,S.glass));
    A.copy(Ga);qb.copy(Gq);
    if(LG.held>.001){
      const a=arms[LG.arm],m=-a.s;qa.copy(a.upper.quaternion).multiply(a.fore.quaternion).multiply(a.hand.quaternion);
      H.copy(a.sock.position).applyQuaternion(a.hand.quaternion);H.y-=WR;H.applyQuaternion(a.fore.quaternion);H.y-=B.upper;H.applyQuaternion(a.upper.quaternion).add(a.top);
      // Held by one bow the rest hangs below and swings.
      const e=ease(0,1,LG.held),f=S.fit;spin(Q,.80+.38*sin(time*3.1),.35*m,-.25*m+.18*sin(time*2.3));if(f>.001)Q.slerp(qh,f);N.set(m*(F.wide+mix(.008,.014,f))*big,mix(.008,.004,f)*big,mix(.108,.030,f)*big).applyQuaternion(Q);A.lerp(H.add(N),e);qb.slerp(Q,e)
    }
    lens.position.copy(A);lens.quaternion.copy(qb);lens.scale.setScalar(full);

    // The fur cap, on the head or in the hand.
    if(hatAt){
      const h=p.hat===undefined?1:round(clamp(num(p.hat,1),0,2));go('hat',h?1:0,14);go('hathand',h===2?1:0,8);
      const b=bones[HAT];A.set(hatAt[0]*big,B.head+hatAt[1]*big+.004*abs(shake),hatAt[2]*big+.006).applyQuaternion(qh).add(headB.position);qb.copy(qh).multiply(spin(R,.03*shake,0,.02*rock));
      if(S.hathand>.001){
        const a=arms[0],e=ease(0,1,S.hathand);qa.copy(a.upper.quaternion).multiply(a.fore.quaternion).multiply(a.hand.quaternion);
        H.set(a.s*.02,-.10*B.palm,0).applyQuaternion(a.hand.quaternion);H.y-=WR;H.applyQuaternion(a.fore.quaternion);H.y-=B.upper;H.applyQuaternion(a.upper.quaternion).add(a.top);
        A.y+=.18*sin(PI*e);A.lerp(H.add(N.set(0,-.05,0)),e);qb.slerp(qa,e)
      }
      b.position.copy(A);b.quaternion.copy(qb);b.scale.setScalar(max(.0001,ease(.02,.95,S.hat)));
      const pull=(-.9*bounce*m-2.2*shake*.2-S.flap)*60-S.fv*5;S.fv+=clamp(pull,-60,60)*dt;S.flap+=S.fv*dt;
      spin(bones[FLAP].quaternion,0,0,2.18+.10*clamp(S.flap,-2,2)+.03*sin(time*1.3)).multiply(R.setFromAxisAngle(axisY,-.95));spin(bones[FLAP+1].quaternion,-.05*m,0,-.10-.05*clamp(S.flap,-2,2)-.12*S.lean)
    }
    if(!winter){const q=num(p.coat,1)<.5?geo.userData.light:geo.userData.dressed;if(geo.drawRange.start!==q[0])geo.setDrawRange(q[0],q[1])}
    if(!gran){go('shoes',p.shoes===undefined?1:clamp(num(p.shoes,1)),12);const z=max(.0001,S.shoes);bones[SHOE].scale.setScalar(z);bones[SHOE+4].scale.setScalar(z)}

    // The tuft leans back when he walks and never stands quite still.
    if(hair){
      const now=root.rotation.y+S.look,w=dt>0?clamp(turn(heading,now)/dt,-5,5):0;heading=now;
      const gust=S.wind*(.5+.5*sin(time*.9)*sin(time*.37+1)),n=dt>.034?2:1,h=dt/n;
      for(let i=0;i<n;i++){
        S.vx+=((-.20*speed-.42*gust+.10*gust*sin(time*9.7)+.10*bounce*m+.22*shake-S.tx)*150-S.vx*9)*h;S.tx+=S.vx*h;
        S.vz+=((clamp(-w*.16,-.6,.6)+.30*gust*sin(time*2.3)+.09*gust*sin(time*13)-S.tz)*150-S.vz*9)*h;S.tz+=S.vz*h
      }
      const t=bones[TUFT];spin(t.quaternion,clamp(S.tx,-1,1)-.75*cabin*awake-.5*rests,0,clamp(S.tz,-1,1));
      // Under the roof of a car it has to bow.
      const z=winter?max(.0001,1-S.hat*(1-S.hathand)):1;t.scale.set(z,z*(1-.35*cabin*awake),z)
    }

    // ---- the face
    if(time>blinkAt+.17)blinkAt=time+2.3+1.4*sin(time*2.7+quirk);
    const eyes=S.eyes,shutLaugh=ease(gran?.20:.12,.62,laugh),blink=pow(max(0,1-abs(time-blinkAt-.085)/.085),.7)*(1-shutLaugh)*awake,shut=max(blink,nap,shutLaugh,1-min(1,eyes),.30*read*awake);
    const out3=max(0,sin(time*1.35-.6))*nap,chewing=S.chew*(1-laugh),jaws=sin(time*6.4),smile=S.smile*(1-.75*nap)*(1-.6*S.wonder),winkL=max(0,S.wink),winkR=max(0,-S.wink);
    const M=mood;
    M[0]=clamp(.85*S.wonder+.45*max(0,eyes-1)+.35*laugh+.30*winkR-.45*winkL-.18*nap+.35*search*max(0,sin(searchT*1.7))+.10*read,-1,1);M[1]=clamp(M[0]+(winkL-winkR)*.75+.30*search*sin(searchT*1.1),-1,1);
    M[2]=clamp(.5*search+.25*S.wonder-.2*laugh,-1,1);M[3]=clamp(smile*.95+laugh+.35*abs(S.wink)+.25*hug,-.35,1.05);
    M[4]=chewing*(.62+.22*jaws);M[5]=chewing*(.10-.10*jaws);
    M[6]=clamp(laugh*(.78+.17*sin(time*13.4))+S.talk*(.30+.30*sin(time*11)*sin(time*4.3))*(1-laugh)+.42*S.wonder*(1-laugh)+nap*(.05+.13*out3)+chewing*.05*max(0,jaws)+.05*max(0,smile),0,1.05);
    M[7]=clamp(.80*S.wonder*(1-laugh)+.55*nap+.55*S.shh+.25*S.talk*sin(time*7.1)*sin(time*2.9),0,1);M[8]=chewing*.85*sin(time*3.2);
    M[9]=max(shut,winkL);M[10]=max(shut,winkR);M[11]=max(shutLaugh,.5*hug*shut);M[12]=clamp(.80*S.wonder+max(0,eyes-1),0,1.1)*(1-shut);
    // The eyes run ahead of the head and wander a little.
    go('gx',clamp((num(p.look)-S.look)*.006+.0016*sin(time*.37+quirk)*sin(time*.83)*(1-read),-.0052,.0052),12);go('gy',clamp(-.0030*read-.0022*max(0,S.nod)+.0012*sin(time*.53)*(1-read),-.004,.004),12);
    M[13]=S.gx;M[14]=S.gy;
    M[15]=gran?0:clamp(1.15*out3+.55*laugh*(.5+.5*sin(time*13.4))+.20*S.talk);M[16]=time*(nap>.3?41:19)%tau;
    const twitch=gran?0:pow(max(0,sin(time*.47+1)*sin(time*1.31)),14);
    M[17]=clamp(.75*laugh*sin(time*8.2)+chewing*.9*jaws+twitch*sin(time*17)+.7*winkL,-1,1);M[18]=clamp(-.75*laugh*sin(time*8.2+.8)-chewing*.9*jaws+.6*twitch*sin(time*17+2)+.7*winkR,-1,1);
    let far=0;for(let i=0;i<M.length;i++)if(i!==16)far+=abs(M[i]-shown[i])*(i===13||i===14?160:1);
    if(M[15]>.03&&abs(M[16]-shown[16])>.2)far+=1;
    if(far>.022){for(let i=0;i<M.length;i++)shown[i]=M[i];for(let i=0;i<moods.length;i++)E[moods[i]]=M[i];redraw()}
    fresh=false;return m>.3&&(before<.5)!==(stride<.5)
  }
  const settle=p=>{fresh=true;for(let i=0;i<24;i++)update(.06,p);fresh=true;update(.001,p)};
  fresh=true;for(let i=0;i<24;i++){update(.06);if(i%6===5)yield}fresh=true;update(.001);time=quirk;blinkAt=time+1.4;
  return {root,hand:{l:arms[0].sock,r:arms[1].sock},head:bones[HEAD],lap,book,points,height:J.head+TOP*big,gap:B.gap,sitting:{y:-.27,z:B.gap},update,settle}
}
const yawOf=(swing,m)=>-.09*cos(swing)*m,l3=(a,b,t)=>a+(b-a)*t,win=(u,a,b)=>ease(a,a+.05,u)*ease(b,b-.05,u),turn=(a,b)=>atan2(sin(b-a),cos(b-a));
