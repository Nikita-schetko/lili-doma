// Five made-up neighbours who walk their dogs in front of the house. They are
// cousins of the girl in walker.js, modelled once into a single skinned mesh:
// one draw call for a person with all the clothes.
//   makePerson(kind,season) → {root,hand,left,head,height,update(dt,s)}
//   s = {speed m/s, sit, wave, clap, pull, look (radians), read, throw, aim?}
// To sit, put `root` SEAT_GAP in front of the middle of a bench: the feet stay
// at the origin and the hips go back onto the boards.
import * as T from 'three';
import {texture,seed} from '../kit.js';

export const kinds=['granny','student','reader','boy','runner'];
export const SEAT_GAP=.4;
const SEAT=.48;

const {PI,sin,cos,abs,min,max,sqrt,exp,pow,acos,atan2,hypot}=Math;
const tau=2*PI,pair=[1,-1];
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
const mix=(a,b,t)=>a+(b-a)*t;
const ease=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)};
const turn=(a,b)=>atan2(sin(b-a),cos(b-a));
const num=x=>x===undefined||x!==x?0:+x;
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

const linear=knots=>x=>{
  let i=0;while(i<knots.length-2&&x>knots[i+1][0])i++;
  const a=knots[i],b=knots[i+1];return mix(a[1],b[1],clamp((x-a[0])/(b[0]-a[0])))
};

// ---- bones. All of them live in the space of the root, except the lower
// halves of the limbs, the face and the hair.
const PELVIS=0,CHEST=1,HEAD=2,LIDS=3,JAW=4,TAIL=5,TIP=6,ARM=7,FORE=8,THIGH=11,SHIN=12,FOOT=13,PAPER=17,PAGE=18;
const names=['Pelvis','Chest','Head','Lids','Jaw','Tail','Tail tip','Arm L','Forearm L','Arm R','Forearm R','Thigh L','Shin L','Foot L','Thigh R','Shin R','Foot R','Paper','Page L','Page R'];

// ---- clay ------------------------------------------------------------
// Small smooth grids poured into one buffer, every vertex held by its bones.
const P0=V(),P1=V(),P2=V(),P3=V(),N0=V(),tone=new T.Color();
function clay(blank){
  const pos=[],nor=[],rgb=[],uv=[],ids=[],bone=[],load=[];
  const frame={x:0,y:0,z:0,s:1};
  let hold=()=>PELVIS;
  function weigh(h){
    const l=(typeof h==='number'?[[h,1]]:h.filter(e=>e[1]>.004)).sort((a,b)=>b[1]-a[1]).slice(0,4);
    let sum=0;for(const e of l)sum+=e[1];
    for(let i=0;i<4;i++){bone.push(l[i]?l[i][0]:0);load.push(l[i]?l[i][1]/sum:0)}
  }
  // at(i,j,p,c) places a point, tints it and may answer with a shade.
  function sheet(color,n,m,at,o={}){
    const base=pos.length/3,cols=m+1,c=new T.Color(),own=new T.Color(color);
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const k=at(i,j,P0,c.copy(own)),f=k===undefined?1:k,t=o.uv?o.uv(i,j,P0):blank;
      P0.multiplyScalar(frame.s);P0.x+=frame.x;P0.y+=frame.y;P0.z+=frame.z;
      pos.push(P0.x,P0.y,P0.z);rgb.push(c.r*f,c.g*f,c.b*f);uv.push(t[0],t[1]);nor.push(0,0,0);
      weigh((o.hold||hold)(P0,i,j))
    }
    const get=(p,i,j)=>p.fromArray(pos,(base+i*cols+j)*3),{wrap,flip}=o;
    const tri=(a,b,d)=>{
      // The poles of an egg and hidden skin cost nothing.
      P0.fromArray(pos,a*3);P1.fromArray(pos,b*3);P2.fromArray(pos,d*3);
      if(P0.distanceToSquared(P1)>1e-12&&P1.distanceToSquared(P2)>1e-12&&P0.distanceToSquared(P2)>1e-12)ids.push(a,b,d)
    };
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      if(o.skip&&o.skip(i,j))continue;
      const a=base+i*cols+j,b=a+1,u=a+cols;
      if(flip){tri(a,u,b);tri(b,u,u+1)}else{tri(a,b,u);tri(b,u+1,u)}
    }
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const l=wrap?(j+m-1)%m:max(0,j-1),r=wrap?(j+1)%m:min(m,j+1);
      get(P0,i,r).sub(get(P1,i,l));get(P2,min(n,i+1),j).sub(get(P3,max(0,i-1),j));
      N0.crossVectors(P0,P2);if(flip)N0.negate();
      const k=N0.length();if(k>1e-12)N0.multiplyScalar(1/k);else N0.set(0,0,0);
      N0.toArray(nor,(base+i*cols+j)*3)
    }
    // Poles and corners borrow a direction from their neighbours.
    const none=k=>abs(nor[k])+abs(nor[k+1])+abs(nor[k+2])<.5;
    for(const [i,k] of [[0,1],[n,n-1]]){
      const q=(base+i*cols)*3;if(!none(q))continue;
      N0.set(0,0,0);for(let j=0;j<=m;j++)N0.add(P0.fromArray(nor,(base+k*cols+j)*3));
      N0.normalize();for(let j=0;j<=m;j++)N0.toArray(nor,q+j*3)
    }
    for(let i=0;i<=n;i++)for(const [j,k] of [[0,1],[m,m-1]]){
      const q=(base+i*cols+j)*3,r=(base+i*cols+k)*3;if(none(q))for(let e=0;e<3;e++)nor[q+e]=nor[r+e]
    }
    return base
  }
  // Rings [y,rx,rz,cz,cx], from the lowest to the highest, become one skin.
  function loft(color,rings,{axis='y',sides=12,steps=1,square=1,tune,uv:map,hold:h,skip}={}){
    // A sixth number shades a ring.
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
    // A half egg opens towards −Z: buttons only need the outer side.
    return sheet(color,rows,seg,(i,j,p,c)=>{
      const a=j%seg/seg*tau,b=(half?PI*.5:PI)*(1-i/rows),r=sin(b);
      if(half)p.set(r*sin(a)*rx,r*cos(a)*ry,cos(b)*rz);else p.set(r*sin(a)*rx,cos(b)*ry,r*cos(a)*rz);
      const k=tune&&tune(p,c);
      if(spin)p.applyQuaternion(spin);p.x+=x;p.y+=y;p.z+=z;return k
    },{wrap:true,flip:half,uv:map&&((i,j)=>map(j/seg,i/rows)),hold:h})
  }
  // A tube along points. `thin` below 1 turns it into a strap.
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
    },{wrap:true,flip:true,uv:map&&((i,j)=>map(j/sides,i/n)),hold:h&&((p,i)=>h(p,i/n))})
  }
  function geometry(){
    const geo=new T.BufferGeometry(),set=(k,data,size)=>geo.setAttribute(k,new T.Float32BufferAttribute(data,size));
    set('position',pos,3);set('normal',nor,3);set('color',rgb,3);set('uv',uv,2);set('skinWeight',load,4);
    geo.setAttribute('skinIndex',new T.Uint8BufferAttribute(bone,4));geo.setIndex(ids);return geo
  }
  return {sheet,loft,egg,cord,geometry,frame,
    at(x,y,z=0,s=1){Object.assign(frame,{x,y,z,s})},
    grip(h){hold=typeof h==='number'?()=>h:h}}
}

// ---- who is who ------------------------------------------------------
// Heights above the hip joint; `head` is the middle of the head over the neck.
const bodies={
  granny:{hip:.783,thigh:.357,shin:.356,ankle:.07,waist:.12,shoulder:.378,neck:.455,head:.178,big:1.1,span:.148,upper:.212,fore:.178,foot:.93,
    stoop:.13,step:1.12,jog:[3,4],swing:.55,width:.062},
  student:{hip:.818,thigh:.375,shin:.373,ankle:.07,waist:.13,shoulder:.398,neck:.478,head:.182,big:1.08,span:.13,upper:.228,fore:.195,foot:.98,
    stoop:0,step:1,jog:[1.7,2.6],swing:1,width:.056},
  reader:{hip:.888,thigh:.406,shin:.412,ankle:.07,waist:.14,shoulder:.436,neck:.522,head:.186,big:1.13,span:.172,upper:.252,fore:.212,foot:1.14,
    stoop:.05,step:.95,jog:[1.8,2.8],swing:.8,width:.074},
  boy:{hip:.718,thigh:.327,shin:.324,ankle:.067,waist:.09,shoulder:.25,neck:.302,head:.182,big:1.12,span:.103,upper:.176,fore:.156,foot:.86,
    stoop:0,step:1.05,jog:[1.1,2],swing:1.2,width:.054},
  runner:{hip:.884,thigh:.409,shin:.405,ankle:.07,waist:.13,shoulder:.398,neck:.475,head:.18,big:1.05,span:.13,upper:.236,fore:.203,foot:1,
    stoop:.02,step:.95,jog:[1.05,1.6],swing:1,width:.056}
};
// Faces. Sizes are measured from the middle of the head, metres.
const faces={
  granny:{skin:'255,222,206',iris:['#3f5f78','#7fa9c0','#a9cbd8'],ex:.0455,ey:-.011,half:.0215,up:.0135,lo:.0098,ir:.0133,brow:'150,146,150',thick:.75,lift:.026,bend:.007,tilt:-.1,lash:0x7a6a68,
    nose:[-.05,.0155,.0125,.0145],mouth:-.0865,mw:.0275,curl:.0125,open:.14,lip:[0xe39a92,0xe8a49b],rosy:.42,jaw:.07,chin:.7,age:1,hair:0xeceaf0,shade:'150,140,160'},
  student:{skin:'255,218,199',iris:['#33421f','#66824a','#9db36a'],ex:.0495,ey:-.0155,half:.0262,up:.018,lo:.0132,ir:.0162,brow:'92,58,44',thick:.95,lift:.0295,bend:.005,tilt:.05,lash:0x33211d,
    nose:[-.052,.0105,.0092,.0115],mouth:-.0845,mw:.0262,curl:.011,open:.3,lip:[0xe0736f,0xe98680],rosy:.26,jaw:-.02,chin:1,age:0,hair:0x7a4534,shade:'120,60,40'},
  reader:{skin:'247,205,180',iris:['#3a2a1c','#77532f','#a27b48'],ex:.0465,ey:-.009,half:.0212,up:.0132,lo:.0098,ir:.0135,brow:'92,78,70',thick:1.9,lift:.0265,bend:.004,tilt:.02,lash:0x4a3a34,
    nose:[-.049,.0188,.0152,.0195],mouth:-.0935,mw:.0265,curl:.01,open:.16,lip:[0xcf8a7c,0xd99788],rosy:.34,jaw:.09,chin:1.25,age:.6,hair:0x8b8380,shade:'110,80,64'},
  boy:{skin:'255,219,199',iris:['#24486b','#4f88b8','#86b9da'],ex:.0525,ey:-.018,half:.0272,up:.0186,lo:.0146,ir:.017,brow:'190,112,60',thick:1.15,lift:.031,bend:.0055,tilt:.0,lash:0x6b412c,
    nose:[-.0515,.0112,.0095,.0112],mouth:-.0835,mw:.029,curl:.0125,open:.44,lip:[0xe08a80,0xea9a8f],rosy:.34,jaw:.05,chin:.8,age:0,freckles:1,hair:0xd9783c,shade:'170,90,50'},
  runner:{skin:'240,196,166',iris:['#2a1c14','#5f4028','#8f6740'],ex:.0485,ey:-.0135,half:.0252,up:.0162,lo:.0118,ir:.0152,brow:'58,40,34',thick:1.05,lift:.0275,bend:.006,tilt:.08,lash:0x261a18,
    nose:[-.051,.0108,.01,.0125],mouth:-.0855,mw:.0285,curl:.0118,open:.36,lip:[0xc9655c,0xd6776c],rosy:.24,jaw:-.05,chin:1.1,age:.1,hair:0x4a3430,shade:'90,50,36'}
};

// ---- head ------------------------------------------------------------
const TOP=.1375,WIDE=.102;
const kw=curve([[-1,.86],[-.92,.89],[-.8,.97],[-.62,1.06],[-.42,1.07],[-.12,1.02],[.1,1],[.36,1.03],[.58,1.06],[.76,1.06],[.9,1.03],[1,1.02]]);
const kf=curve([[-1,1.12],[-.89,1.05],[-.76,.97],[-.62,.985],[-.44,1],[-.22,.995],[0,1.02],[.22,1.07],[.44,1.12],[.62,1.14],[.8,1.15],[1,1.15]]);
const kb=curve([[-1,1.15],[-.8,1.15],[-.65,1.06],[-.44,1.02],[-.15,1.01],[.15,1.06],[.44,1.1],[.65,1.1],[.84,1.08],[1,1.08]]);
const km=curve([[-1,.038],[-.87,.03],[-.65,.012],[-.36,-.004],[0,-.01],[.58,-.008],[1,-.004]]);
function makeSkull(F){
  const relief=(x,y)=>{
    const a=abs(x);
    return -.0044*bell(a-F.ex,.026)*bell(y-F.ey,.02)
      +.0022*bell(a-F.ex*.9,.028)*bell(y-F.ey-F.lift,.012)
      +.0048*bell(x,.013)*bell(y+.03,.022)
      +.004*bell(x,.032)*bell(y-F.mouth,.02)
      +(.009+.004*F.age)*bell(a-.052,.027)*bell(y+.06,.025)
      +.0055*F.chin*bell(x,.02)*bell(y+.121,.012)
  };
  const wide=q=>WIDE*kw(q)*(1+F.jaw*bell(q+.62,.34));
  const skull=(y,a,out)=>{
    const q=clamp(y/TOP,-1,1),s=sqrt(1-q*q),c=cos(a);
    out.x=wide(q)*s*sin(a);out.y=y;
    out.z=km(q)+(c>0?.1*s*kf(q)*c*(1.3-.3*c)+relief(out.x,y)*ease(.12,.55,c):.1*s*kb(q)*c);
    return out
  };
  const face=(x,y)=>{
    const q=clamp(y/TOP,-1,1),s=sqrt(1-q*q),k=clamp(x/(wide(q)*s||1),-1,1),c=sqrt(1-k*k);
    return km(q)+.1*s*kf(q)*c*(1.3-.3*c)+relief(x,y)*ease(.12,.55,c)
  };
  // A point over the skull in the direction d.
  const n=V(),scalp=(d,lift,out)=>{
    skull(d.y*TOP,atan2(d.x,d.z),out);
    n.set(out.x/(WIDE*WIDE),out.y/(TOP*TOP),(out.z-km(d.y))/.0105).normalize();
    return out.addScaledVector(n,lift)
  };
  // The same by the angle round the head and the height of a rim.
  const d=V(),over=(phi,rim,t,lift,out)=>{
    const o=acos(clamp(rim/TOP,-1,1))*t;
    return scalp(d.set(sin(o)*sin(phi),cos(o),sin(o)*cos(phi)),lift,out)
  };
  return {skull,face,scalp,over}
}
const MILK=new T.Color(1.17,1.05,1.1);
const skinOf=F=>{const [r,g,b]=F.skin.split(',');return new T.Color().setRGB(r/255,g/255,b/255,T.SRGBColorSpace).multiply(MILK)};

// ---- paint -----------------------------------------------------------
// A small atlas for each of them: the face, an eye, teeth, hair and cloth.
const SIZE=512,FACE=[0,0,320,372],EYE=[328,4,180,140],TEETH=[328,150,180,84],LOCK=[328,240,180,132],WOOL=[4,380,160,128],PRINT=[172,380,164,128],PLAID=[344,380,160,124],BLANK=[508,508];
const FX=.11,FY=.1175,FK=FACE[2]/(2*FX);
const spot=(r,u,v)=>[(r[0]+u*r[2])/SIZE,1-(r[1]+v*r[3])/SIZE];
// Patches of the atlas cannot repeat, so they are mirrored. The turn has to fall
// on a vertex: `u` runs through an even number, a divisor of the columns.
const zig=u=>{const k=abs(u)%2;return k>1?2-k:k};
const part=r=>(u,v)=>spot(r,mix(.015,.985,zig(u)),mix(.015,.985,zig(v)));
const inWool=part(WOOL),inPrint=part(PRINT),inPlaid=part(PLAID),inHair=part(LOCK);
const onFace=(x,y)=>spot(FACE,clamp((x+FX)/(2*FX),.006,.994),clamp((FY-y)*FK/FACE[3],.006,.994));
const blank=[BLANK[0]/SIZE,1-BLANK[1]/SIZE];

function paint(kind,F,winter){
  return texture(SIZE,SIZE,ctx=>{
    const rnd=seed(23+kinds.indexOf(kind));
    ctx.fillStyle='#fff';ctx.fillRect(0,0,SIZE,SIZE);ctx.lineCap=ctx.lineJoin='round';
    const inside=(r,draw)=>{ctx.save();ctx.beginPath();ctx.rect(...r);ctx.clip();ctx.translate(r[0],r[1]);draw(r[2],r[3]);ctx.restore()};
    const glow=(x,y,rx,ry,c,a,hard=0)=>{
      ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
      const g=ctx.createRadialGradient(0,0,hard,0,0,1);g.addColorStop(0,'rgba('+c+','+a+')');g.addColorStop(.5,'rgba('+c+','+a*.52+')');g.addColorStop(1,'rgba('+c+',0)');
      ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
    };
    inside(FACE,(w,h)=>{
      const X=x=>(x+FX)*FK,Y=y=>(FY-y)*FK,soft=(x,y,rx,ry,c,a)=>glow(X(x),Y(y),rx*FK,ry*FK,c,a);
      ctx.fillStyle='rgb('+F.skin+')';ctx.fillRect(0,0,w,h);
      soft(0,.05,.075,.05,'255,238,222',.5);
      for(const s of pair){
        soft(s*.1,-.02,.03,.11,'214,130,100',.34);
        soft(s*.057,-.058,.046,.034,winter?'240,104,96':'242,126,112',F.rosy+(winter?.12:0));
        soft(s*(F.ex-.008),F.ey+F.up*.7,.031,.015,'206,134,112',.26);soft(s*F.ex,F.ey-F.lo-.006,.028,.009,'214,138,124',.22);
        soft(s*.0105,F.nose[0]-F.nose[2]*.6,.009,.007,'190,104,86',.3)
      }
      soft(0,F.nose[0]-F.nose[2]-.004,.02,.006,'206,122,100',.35);
      soft(0,F.mouth-.0225,.017,.005,'210,130,110',.3);soft(0,-.124,.02,.012,'255,234,220',.4);
      soft(0,-.141,.07,.017,'196,112,86',.5);
      const line=(pts,c,wide)=>{ctx.strokeStyle='rgba('+c+')';ctx.lineWidth=wide;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(X(x),Y(y)):ctx.moveTo(X(x),Y(y)));ctx.stroke()};
      if(F.age>.3)for(const s of pair){
        // Lines of someone who has laughed a lot.
        const a=F.age,o=F.ex+F.half;
        for(const [dy,l] of [[.005,.012],[-.002,.014],[-.009,.011]])line([[s*(o+.004),F.ey+dy*.7],[s*(o+.004+l*.5),F.ey+dy*1.25],[s*(o+.004+l),F.ey+dy*2]],'188,112,92,'+.42*a,1.8);
        line([[s*.021,F.nose[0]-.001],[s*.031,F.nose[0]-.012],[s*.0385,F.mouth+.012],[s*.0405,F.mouth+.001]],'192,110,92,'+.4*a,2.3);
        line([[s*(F.ex-.017),F.ey-F.lo-.0045],[s*F.ex,F.ey-F.lo-.0075],[s*(F.ex+.015),F.ey-F.lo-.004]],'190,118,102,'+.38*a,1.8);
        line([[s*.004,.052],[s*.022,.0535],[s*.043,.0495]],'200,128,104,'+.3*a,1.8)
      }
      if(F.freckles)for(let i=0;i<54;i++){
        const x=(rnd()*2-1)*.068,y=-.046+(rnd()+rnd()-1)*.021-.12*abs(x),r=.75+rnd()*1.05;
        ctx.fillStyle='rgba(190,104,60,'+(.34+rnd()*.3)+')';ctx.beginPath();ctx.ellipse(X(x),Y(y),r*1.15,r,0,0,7);ctx.fill()
      }
      // Brows, stroke by stroke.
      const from=F.ex-F.half*.92,to=F.ex+F.half*.98,arch=t=>F.ey+F.lift+F.bend*sin(PI*pow(t,1.05)*.95)+F.tilt*.02*(t-.5);
      for(const s of pair)for(let i=0;i<64;i++){
        const t=(i+rnd())/64,x=mix(from,to,t),w=.0031*F.thick*pow(sin(PI*mix(.17,.96,t)),.7),o=(rnd()*2-1)*w,rise=mix(.8,-.2,ease(0,.55,t));
        ctx.strokeStyle='rgba('+F.brow+',.62)';ctx.lineWidth=1.5;
        ctx.beginPath();ctx.moveTo(X(s*x),Y(arch(t)+o));ctx.lineTo(X(s*(x+.0062)),Y(arch(t)+o+.003*rise*F.thick));ctx.stroke()
      }
      // Hair and hats throw a little shade on the forehead.
      for(const s of pair)soft(s*.092,.045,.03,.085,F.shade,.38);
      soft(0,.112,.08,.03,F.shade,.42)
    });
    inside(EYE,(w,h)=>{
      const K=w/.076,R=F.ir*K;ctx.translate(w/2,h/2);
      ctx.fillStyle='#fffaf5';ctx.fillRect(-w,-h,2*w,2*h);
      const ring=(r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill()};
      glow(0,-F.up*K,w*.5,F.up*K*.8,'150,110,100',.42);
      ring(R,F.iris[0]);
      const g=ctx.createRadialGradient(0,R*.25,R*.25,0,0,R*.94);g.addColorStop(0,F.iris[2]);g.addColorStop(.5,F.iris[1]);g.addColorStop(1,F.iris[0]);ring(R*.92,g);
      for(let i=0;i<60;i++){
        const a=rnd()*tau,b=.45+rnd()*.12,c=.66+rnd()*.26;ctx.strokeStyle=rnd()<.55?'rgba(255,240,190,.2)':'rgba(20,20,20,.18)';ctx.lineWidth=.9;
        ctx.beginPath();ctx.moveTo(cos(a)*R*b,sin(a)*R*b);ctx.lineTo(cos(a)*R*c,sin(a)*R*c);ctx.stroke()
      }
      ctx.save();ctx.beginPath();ctx.arc(0,0,R*.93,0,7);ctx.clip();glow(0,-R*.95,R*1.15,R*.75,'20,14,12',.7);ctx.restore();
      ring(R*.49,'#17100e');
      ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(R*.34,-R*.36,R*.26,R*.29,.3,0,7);ctx.fill();
      ctx.fillStyle='rgba(255,255,255,.75)';ctx.beginPath();ctx.arc(-R*.36,R*.42,R*.11,0,7);ctx.fill()
    });
    inside(TEETH,(w,h)=>{
      ctx.fillStyle='#6e222b';ctx.fillRect(0,0,w,h);glow(w/2,h*.98,w*.36,h*.38,'236,112,116',1,.3);
      // The boy is between two sets of teeth: one is still on its way.
      const boy=kind==='boy',list=boy?[[0,20,0],[21,17,30],[39,15,27],[55,13,24]]:[[0,18,30],[19,16,28],[36,14,28],[51,13,25]];
      for(const s of pair)list.forEach(([x,tw,th],i)=>{
        if(boy&&!i)th=s>0?33:13;
        const a=w/2+(s>0?x+.8:-x-tw+.8),t=ctx.createLinearGradient(0,0,0,th);t.addColorStop(0,'#e6d8cb');t.addColorStop(.4,'#fffaf0');t.addColorStop(1,'#fff6ea');
        ctx.fillStyle=t;ctx.beginPath();ctx.moveTo(a,0);ctx.lineTo(a,th-6);ctx.quadraticCurveTo(a,th,a+6,th);ctx.lineTo(a+tw-7,th);ctx.quadraticCurveTo(a+tw-1.6,th,a+tw-1.6,th-6);ctx.lineTo(a+tw-1.6,0);ctx.fill()
      });
      const dark=ctx.createLinearGradient(0,0,0,12);dark.addColorStop(0,'rgba(84,24,30,.7)');dark.addColorStop(1,'rgba(84,24,30,0)');ctx.fillStyle=dark;ctx.fillRect(0,0,w,12)
    });
    // Hair is grey here and gets its colour from the vertices.
    inside(LOCK,(w,h)=>{
      ctx.fillStyle='#dadada';ctx.fillRect(0,0,w,h);
      for(const [n,lw,a] of [[34,9,.3],[90,2.6,.34],[150,1,.4]])for(let i=0;i<n;i++){
        const x=rnd()*w,y=-20+rnd()*h*.6,l=h*(.3+rnd()*.6),k=(rnd()-.5)*5,c=rnd()<.5?'255,255,255':'120,112,110';
        const t=ctx.createLinearGradient(0,y,0,y+l);t.addColorStop(0,'rgba('+c+',0)');t.addColorStop(.3,'rgba('+c+','+a+')');t.addColorStop(.7,'rgba('+c+','+a+')');t.addColorStop(1,'rgba('+c+',0)');
        ctx.strokeStyle=t;ctx.lineWidth=lw*(.6+rnd()*.8);ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+k,y+l/2,x,y+l);ctx.stroke()
      }
    });
    // Winter wool is knitted, summer cloth has a fine grain.
    inside(WOOL,(w,h)=>{
      if(!winter){
        ctx.fillStyle='#f0f0f0';ctx.fillRect(0,0,w,h);
        for(let i=0;i<2600;i++){ctx.fillStyle=rnd()<.5?'rgba(255,255,255,.5)':'rgba(120,130,140,.2)';ctx.fillRect(rnd()*w,rnd()*h,1.2,1.5+rnd()*2.5)}
        return
      }
      ctx.fillStyle='#8a8a8a';ctx.fillRect(0,0,w,h);
      for(let j=-1;j<9;j++)for(let i=0;i<8;i++)for(const s of pair){
        const x=i*20+10,y=j*16,g=222+(rnd()*33|0);
        ctx.lineWidth=7.4;ctx.strokeStyle='rgba(70,70,70,.7)';ctx.beginPath();ctx.moveTo(x+s*7.5,y);ctx.quadraticCurveTo(x+s*5.5,y+10,x+s*2,y+17);ctx.stroke();
        ctx.lineWidth=5.4;ctx.strokeStyle='rgb('+g+','+g+','+g+')';ctx.stroke()
      }
    });
    inside(PRINT,(w,h)=>{
      if(kind==='granny'){
        // Little flowers for the skirt and the kerchief.
        ctx.fillStyle='#fffdfb';ctx.fillRect(0,0,w,h);
        for(let j=0;j<5;j++)for(let i=0;i<6;i++){
          const x=14+i*27+(j%2)*13,y=14+j*25,k=(i+j*2)%3,c=['#d8607f','#8a63c4','#5b8fd0'][k];
          ctx.strokeStyle='#7da866';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+4,y+4);ctx.lineTo(x+10,y+9);ctx.stroke();
          for(let q=0;q<5;q++){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x+cos(q*1.257)*4.2,y+sin(q*1.257)*4.2,3,0,7);ctx.fill()}
          ctx.fillStyle='#ffd766';ctx.beginPath();ctx.arc(x,y,2.4,0,7);ctx.fill()
        }
      }else if(kind==='reader'){
        // The morning paper: a page with a picture of a dog and a page of columns.
        ctx.fillStyle='#f4efe2';ctx.fillRect(0,0,w,h);
        const words=(x,y,n,l)=>{ctx.fillStyle='rgba(70,66,64,.6)';for(let k=0;k<n;k++){let q=x;while(q<x+l-3){const s=min(x+l-q,3+rnd()*7);ctx.fillRect(q,y+k*3.6,s,1.7);q+=s+1.6}}};
        ctx.fillStyle='#2f2d30';ctx.fillRect(7,6,68,10);ctx.fillStyle='#f4efe2';for(const x of [16,26,33,44,51,62])ctx.fillRect(x,6,1.6,10);
        ctx.fillRect(7,10,40,1);ctx.fillStyle='#b9c9c0';ctx.fillRect(7,21,68,42);ctx.fillStyle='#8fae86';ctx.fillRect(7,51,68,12);
        ctx.fillStyle='#4a4244';ctx.beginPath();ctx.ellipse(40,47,13,7.5,0,0,7);ctx.ellipse(53,36,7,6,0,0,7);ctx.fill();ctx.fillRect(29,48,4,11);ctx.fillRect(47,48,4,11);
        ctx.beginPath();ctx.ellipse(61,38,5,3,0,0,7);ctx.ellipse(48,38,3,7,.3,0,7);ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#4a4244';ctx.beginPath();ctx.moveTo(28,44);ctx.quadraticCurveTo(20,40,21,31);ctx.stroke();
        words(7,69,15,31);words(44,69,15,31);words(90,8,31,31);words(127,30,25,31);ctx.fillStyle='#c4b9a6';ctx.fillRect(127,8,31,17)
      }else if(kind==='boy'){
        const list=['#fbf7f0','#2f4c86','#fbf7f0','#d8473f'];
        for(let i=0;i<16;i++){ctx.fillStyle=list[i%4];ctx.fillRect(0,i*8,w,8.5)}
      }else{ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h)}
    });
    inside(PLAID,(w,h)=>{
      if(kind!=='reader'){ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);return}
      ctx.fillStyle='#f6f3ec';ctx.fillRect(0,0,w,h);
      for(let i=0;i<5;i++){ctx.fillStyle='rgba(74,120,166,.42)';ctx.fillRect(i*32+4,0,12,h);ctx.fillRect(0,i*31+4,w,12);ctx.fillStyle='rgba(196,84,70,.4)';ctx.fillRect(i*32+23,0,2.5,h);ctx.fillRect(0,i*31+23,w,2.5)}
    });
    ctx.fillStyle='#fff';ctx.fillRect(504,504,8,8)
  })
}

// ---- the head and what grows on it -----------------------------------
const rows=[-1,-.965,-.89,-.8,-.7,-.6,-.5,-.4,-.3,-.2,-.09,.03,.17,.33,.5,.68,.84,.95,1];
const OPEN=.35,GAPE=.0225;
// `fine`: columns of the skull, points along an eye and along the mouth. Small children far away need fewer.
function buildHead(c,F,K,bare,{hoops=false,girl=false,ears=true,fine:[m,M,W]=[24,10,10],ROWS=rows}={}){
  const {skull,face}=K;
  // Columns are denser in front. `bare` is the lowest hidden height by angle.
  const angle=j=>{const u=j/m*2-1;return PI*u-.42*sin(PI*u)};
  c.sheet(MILK,ROWS.length-1,m,(i,j,p)=>{skull(ROWS[i]*TOP,angle(j),p);return mix(.8,1,ease(-1,-.62,ROWS[i]))},{
    uv:(i,j,p)=>onFace(cos(angle(j))>.02?p.x:(p.x<0?-1:1)*FX,p.y),wrap:false,
    skip:(i,j)=>ROWS[i]*TOP>bare(min(abs(angle(j)),abs(angle(j+1))))+.012});
  const skin=skinOf(F),[ny,nx,nh,nz]=F.nose;
  const rosy=skin.clone().lerp(new T.Color(0xf0917c),.16);
  // The bridge of the nose sinks into the forehead, only its tip stands out.
  const old=F.age>.3;
  c.egg(MILK,0,ny+nh*.45,face(0,ny)-nz*(old?.12:.22),nx,nh*1.5,nz*1.12,{seg:10,rows:7,rot:[-.26,0,0],uv:(u,v)=>onFace(sin(u*tau)*.014,ny-.008+v*.026),tune:p=>p.y<-nh*.8?.86:p.y>0?.975:1});
  for(const s of pair){
    if(old)c.egg(MILK,s*nx*.86,ny-nh*.3,face(nx*.86,ny)-.0005,nx*.44,nh*.58,nz*.5,{seg:6,rows:4,uv:()=>onFace(s*.01,ny),tune:()=>.96});
    if(!ears)continue;
    c.egg(skin,s*.1005,-.014,-.012,.0125,.0235,.0165,{seg:8,rows:5,rot:[0,s*.35,s*-.1]});
    c.egg(rosy,s*.1082,-.013,-.008,.0055,.0145,.009,{seg:6,rows:4,rot:[0,s*.35,s*-.1]});
    if(hoops)c.egg(0xffcf62,s*.108,-.041,-.006,.0042,.0055,.0042,{seg:6,rows:4})
  }
  // Eyes: a painted almond on a little bulge, the lid slides over it.
  const {ex,ey,half}=F;
  const upper=t=>mix(-.0024,.001,t)+F.up*pow(sin(PI*pow(t,.9)),.72),lower=t=>mix(-.0024,.001,t)-F.lo*pow(sin(PI*pow(t,1.12)),.8);
  const gap=F.up+F.lo,shut=t=>clamp((upper(t)-lower(t))/gap);
  const bulge=(x,y)=>face(x,y)+.0022+.0036*sqrt(max(0,1-pow((abs(x)-ex)/(half*1.2),2)-pow((y-ey)/.0245,2)));
  for(const s of pair){
    const T0=j=>s>0?j/M:1-j/M,X=t=>s*(ex+mix(-half,half,t));
    c.sheet(new T.Color(1.2,1.08,1.16),4,M,(i,j,p)=>{
      const t=T0(j),y=ey+mix(lower(t),upper(t),i/4);p.set(X(t),y,bulge(X(t),y));
      return mix(1.03,.82,ease(.62,1,i/4))*mix(.9,1,ease(0,.16,min(t,1-t)))
    },{uv:(i,j,p)=>spot(EYE,.5+(p.x-s*(ex-.0012))/.076,.5-(p.y-ey-.0014)/.0591)});
    const fold=t=>[s*(ex+mix(-half,half,t)*1.12),ey+upper(t)+.003+.0055*pow(sin(PI*t),.6)];
    c.sheet(MILK,3,M,(i,j,p,col)=>{
      const t=T0(j),k=i/3,[fx,fy]=fold(t),x=mix(X(t),fx,k),y=mix(ey+upper(t)-.0004,fy,k);
      p.set(x,y,mix(bulge(X(t),ey+upper(t))+.0024,face(x,y)+.001,ease(0,1,k))+.0032*sin(PI*k)*shut(t));
      col.lerp(tone.set(0xf0b49a),.4*(1-k))
    },{uv:(i,j)=>{const [x,y]=fold(T0(j));return onFace(x,y+(i-3)*.001)},
      hold:(p,i,j)=>{const w=(1-i/3)*shut(T0(j));return [[LIDS,w],[HEAD,1-w]]}});
    // The lash line rides on the edge of the lid.
    const L=M+1,far=girl?1.09:1.02,thick=girl?.0031:.0021;
    c.sheet(F.lash,1,L,(i,j,p)=>{
      const t=(s>0?j:L-j)/L*far,k=min(1,t),o=max(0,t-1),y=ey+upper(k)-.0004+o*.03;
      const w=thick*pow(clamp(min(t*3.2+.14,(far+.02-t)*8)),.8)*mix(.6,1.12,k);
      p.set(s*(ex+mix(-half,half,t)),y+w*(i-.2),bulge(X(k),ey+upper(k))+.0032-o*.03)
    },{hold:(p,i,j)=>{const w=shut(min(1,(s>0?j:L-j)/L*far));return [[LIDS,w],[HEAD,1-w]]}})
  }
  // The mouth is modelled half open, the jaw bone moves its lower half.
  const drop=j=>pow(max(0,1-pow(j/W*2-1,2)),.66),lip=j=>{
    const t=j/W*2-1,e=1-t*t,mid=F.mouth+F.curl*t*t-.001,top=mid+.0016*OPEN*e,low=mid-.0006-GAPE*OPEN*drop(j);
    return {x:t*F.mw*1.06,top,low,up:top+.0036*pow(e,.7)+.0004+.0012*bell(abs(t)-.24,.16)*e,down:low-.0062*pow(e,.72)-.0002,e}
  };
  const jaw=k=>(p,i,j)=>{const w=k(i)*drop(j);return [[JAW,w],[HEAD,1-w]]};
  const part=[0,.25,.5,1],deep=[1,.72,.42,0];
  c.sheet(new T.Color(1.2,1.1,1.14),3,W,(i,j,p)=>{const q=lip(j),y=mix(q.low,q.top,part[i]);p.set(q.x,y,face(q.x,y)+.0016)},
    {uv:(i,j)=>spot(TEETH,.5+(j/W-.5)*.92,mix(.01,.99,deep[i])),hold:jaw(i=>1-part[i])});
  const [l0,l1]=F.lip;
  c.sheet(l0,2,W,(i,j,p,col)=>{
    const q=lip(j),y=mix(q.top-.0004,q.up,i/2);p.set(q.x,y,face(q.x,y)+[.002,.0038,.0008][i]);
    if(i===2)col.lerp(skin,.7)
  });
  c.sheet(l1,3,W,(i,j,p,col)=>{
    const q=lip(j),y=mix(q.down,q.low+.0004,i/3);p.set(q.x,y,face(q.x,y)+[.0006,.0036,.0042,.002][i]);
    if(i===0)col.lerp(skin,.75);if(i===2)col.lerp(tone.set(0xffd8ce),.25);if(i===3)return .86
  },{hold:jaw(()=>1)})
}
// Anything that lies on the skull: hair, hats, a kerchief. `rim` is the height
// of its edge by the angle from the face, `lift` the distance from the skin.
function cap(c,K,color,rim,lift,{n=6,m=20,uv,tune,shape,skip,hold}={}){
  const f=curve(rim),phi=j=>turn(0,j/m*tau);
  return c.sheet(color,n,m,(i,j,p,col)=>{
    const a=phi(j%m),t=i/n;K.over(a,f(abs(a)),t,typeof lift==='function'?lift(t,a):lift,p);shape&&shape(p,t,a);
    return tune&&tune(t,a,p,col)
  },{flip:true,wrap:true,uv:uv&&((i,j)=>uv(j/m,i/n,acos(clamp(f(abs(phi(j%m)))/TOP,-1,1))*i/n)),skip:skip&&((i,j)=>skip(i/n,min(abs(phi(j)),abs(phi(j+1)))||0)),hold})
}
function hem(c,K,color,rim,lift,r,{n=22,uv,thin=1,sides=5}={}){
  const f=curve(rim),line=[];
  for(let i=0;i<n;i++){const a=i/n*tau;line.push(K.over(a,f(abs(turn(0,a))),1,typeof lift==='function'?lift(a):lift,V()).clone())}
  c.cord(color,line,r,{n,sides,closed:true,thin,uv})
}
// A knitted hat: ribs, a turned-up edge and a ball of wool.
function knitHat(c,K,color,edge,ball,rim,stripe,room=0){
  cap(c,K,color,rim,(t,a)=>room+mix(.03,.0125,ease(.2,1,t))+.0012*cos(a*20)*t,{n:6,m:20,uv:(u,v)=>inWool(u*10,v*2),
    tune:(t,a,p,col)=>{if(stripe&&t>.42&&t<.62)col.set(stripe);return .96+.05*cos(a*20)}});
  hem(c,K,edge,rim.map(([a,y])=>[a,y+.012]),.0145+room,.0155,{thin:.62,uv:(u,t)=>inWool(u*2,t*10),n:20});
  const top=K.over(0,.1,0,.044+room,V());
  if(ball)c.egg(bright(ball),top.x,top.y+.008,top.z-.004,.037,.035,.037,{seg:9,rows:7,uv:(u,v)=>inHair(u*5,v*2),tune:p=>{const k=1+.09*sin(p.x*260)*cos(p.y*230+p.z*180);p.multiplyScalar(k);return .86+.2*k*(p.y>0?1:.85)}})
}
// Fur and hair share a grey picture, light colours need a push.
const bright=(c,k=1.2)=>new T.Color(c).multiplyScalar(k);
const hairTint=(F,k=1)=>new T.Color(F.hair).multiplyScalar(1.16*k);

// ---- clothes ----------------------------------------------------------
// Joints of a person, metres from the ground.
function joints(b){
  const J={hip:b.hip,knee:b.hip-b.thigh,ankle:b.ankle,waist:b.hip+b.waist,shoulder:b.hip+b.shoulder,neck:b.hip+b.neck,head:b.hip+b.neck+b.head,L:b.upper+b.fore};
  J.elbow=J.shoulder-b.upper;return J
}
function tailor(c,B,J,kind){
  const spine=p=>{const k=ease(J.waist-.07,J.waist+.07,p.y);return [[PELVIS,1-k],[CHEST,k]]};
  // A hem goes along with both thighs, a long skirt also with the shins.
  const drape=(share=1,start=.03,reach=.17)=>p=>{
    const w=share*ease(J.hip+start,J.hip+start-reach,p.y);if(w<=0)return spine(p);
    const r=ease(-.075,.075,p.x),k=ease(J.knee+.08,J.knee-.08,p.y);
    return [[PELVIS,1-w],[THIGH,w*r*(1-k)],[THIGH+3,w*(1-r)*(1-k)],[SHIN,w*r*k],[SHIN+3,w*(1-r)*k]]
  };
  const X={spine,drape};
  // Rings are measured from the hip joint. Answers where the surface is.
  X.trunk=(color,rings,o={})=>{
    const list=rings.map(r=>[r[0]+B.hip,...r.slice(1)]);
    c.at(0,0,0);c.grip(o.hold||spine);c.loft(color,list,Object.assign({sides:20},o,{hold:undefined}));
    const solid=list.filter((r,i)=>r[1]>.03&&(!i||r[0]>list[i-1][0]+.001));
    const rx=linear(solid.map(r=>[r[0],r[1]])),rz=linear(solid.map(r=>[r[0],r[2]])),cz=linear(solid.map(r=>[r[0],r[3]||0]));
    const wall=(x,y)=>rz(y)*sqrt(max(.03,1-pow(x/rx(y),2)));
    return {front:(x,y)=>cz(y)+wall(x,y),back:(x,y)=>cz(y)-wall(x,y),
      // A point on the surface by the angle, and the heights of the rings between
      // two others: a strip bent in the same places never sinks.
      round:(a,y,lift=0)=>V(sin(a)*(rx(y)+lift),y,cz(y)+cos(a)*(rz(y)+lift)),
      ys:(lo,hi)=>[lo+B.hip,...solid.map(r=>r[0]).filter(y=>y>lo+B.hip+.006&&y<hi+B.hip-.006),hi+B.hip]}
  };
  // Tubes of down between seams. `at` answers [rx,rz,cz] at a height.
  X.quilt=(y0,y1,count,at,puff=.055)=>{
    const rows=[];
    for(let i=0;i<count;i++)for(const [k,f,sh] of [[0,-puff,.74],[.27,puff*.7,.98],[.73,puff*.7,1.04]]){
      const y=mix(y0,y1,(i+k)/count),r=at(y);rows.push([y,r[0]*(1+f),r[1]*(1+f),r[2]||0,0,sh])
    }
    return rows
  };
  // The side is told and not guessed: a thick boot crosses the middle.
  X.elbow=s=>p=>{const k=ease(J.elbow+.045,J.elbow-.045,p.y),q=s>0?0:2;return [[ARM+q,1-k],[FORE+q,k]]};
  X.knee=s=>p=>{const k=ease(J.knee+.055,J.knee-.055,p.y),q=s>0?0:3;return [[THIGH+q,1-k],[SHIN+q,k]]};
  // Sleeve radii: shoulder, upper arm, elbow, wrist.
  X.sleeve=(s,color,[r0,r1,r2,r3],{cuff=color,band=.02,uv,tune,sides=10,short=0,quilt=0,stripe}={})=>{
    const A=B.upper,L=J.L;c.at(s*B.span,J.shoulder,-.004);c.grip(X.elbow(s));
    let rows;
    if(quilt){
      sides=min(sides,8);
      const f=curve([[-L,r3],[-A,r2],[-.08,r1],[0,r0]]);
      rows=[[-L+.004,r3*.7,r3*.7,0,0,.5],...X.quilt(-L-.008,.012,quilt,y=>[f(y),f(y)],.07),[r0*.42,r0*.86,r0*.9],[r0*.8,r0*.52,r0*.57],[r0*.94,0,0]]
    }else if(short)rows=[[-short+.006,r2*.7,r2*.7,0,0,.5],[-short,r2,r2,0,0,.9],[-short+.02,r2,r2],[-.06,r1,r1*1.02],[0,r0*.94,r0],[r0*.42,r0*.82,r0*.88],[r0*.7,r0*.5,r0*.57],[r0*.8,0,0]];
    else rows=[[-L+.006,r3*.66,r3*.66,0,0,.45],[-L-.008,r3,r3],[-L-.008+band,r3*1.03,r3*1.03],[-L-.002+band,r3*1.12,r3*1.12],[mix(-L,-A,.55),mix(r3,r2,.6)*1.05,mix(r3,r2,.6)*1.05],[-A-.045,r2*1.02,r2*1.02],[-A-.012,r2,r2*1.03],[-A+.02,r2,r2*1.03],[-A+.06,mix(r2,r1,.5),mix(r2,r1,.5)],[-.06,r1,r1*1.02],[0,r0*.94,r0],[r0*.42,r0*.82,r0*.88],[r0*.7,r0*.5,r0*.57],[r0*.8,0,0]];
    c.loft(color,rows,{sides,uv,tune(p,a,t,col){
      if(!short&&!quilt&&p.y<-L-.004+band)col.set(cuff);
      const f=quilt?0:sin((p.y+A)*120+cos(a)*1.4)*bell(p.y+A,.045);p.x*=1+.03*f;p.z*=1+.03*f;
      return (1+.05*f)*(tune?tune(p,a,t,col)||1:1)
    }});
    // A sporty stripe on the outer side.
    if(stripe)c.sheet(stripe,9,1,(i,j,p)=>{
      const y=mix(-L+.03,.0,i/9),r=curve([[-L,r3*1.1],[-A,r2],[-.06,r1],[0,r0]])(y);p.set(s*(r+.0024),y,s*(.5-j)*.02)
    })
  };
  // Hands are measured from the wrist; the thumb looks to −Z, as the elbow
  // side of a hanging arm is +Z, and `m` is the side of the palm.
  X.hand=(s,color,{glove=0,k=1}={})=>{
    const L=J.L;c.at(s*B.span,J.shoulder-L,-.004,k);c.grip(FORE+(s>0?0:2));const m=s;
    if(glove){
      c.egg(color,0,-.045,0,.026,.05,.037,{seg:8,rows:6,uv:glove>1?(u,v)=>inWool(u*4,v*2):undefined});
      c.egg(color,m*.012,-.034,-.034,.0135,.027,.0145,{seg:6,rows:4,rot:[-.45,0,m*.3]});
      c.loft(glove>1?tone.set(color).clone().multiplyScalar(.86):color,[[-.012,.024,.026],[-.008,.032,.034],[.012,.034,.036],[.016,.028,.03]],{sides:8});return
    }
    const finger=(rad,...points)=>c.cord(color,points.map(([x,y,z])=>V(m*x,y,z)),t=>t>.99?0:rad*(1-.18*t),{n:4,sides:5,up:V(0,0,1)});
    c.loft(color,[[-.066,0,0],[-.063,.0085,.02],[-.05,.0125,.0275],[-.03,.0135,.0265],[-.01,.0135,.02],[.01,.0155,.0175]],{sides:8});
    if(s>0){
      for(let i=0;i<4;i++){const z=(i-1.5)*-.0132,l=[.82,.95,1,.9][i];finger(.0076,[0,-.054,z],[.001,-.054-.027*l,z*1.1],[.006,-.054-.044*l,z*1.1],[.012,-.054-.058*l,z*1.05])}
      finger(.0084,[.002,-.014,-.014],[.006,-.034,-.032],[.009,-.05,-.0385],[.012,-.063,-.04])
    }else{
      for(let i=0;i<4;i++){const z=(i-1.5)*-.0134;finger(.0088,[-.003,-.052,z],[0,-.077,z*1.04],[.0185,-.074,z],[.021,-.054,z*.96])}
      finger(.0086,[.004,-.016,-.016],[.018,-.034,-.029],[.028,-.05,-.024],[.03,-.06,-.01])
    }
  };
  // Trouser radii: hip, thigh, knee, calf, hem.
  X.leg=(s,color,[r0,r1,r2,r3,r4],{low=.075,high,uv,tune,sides=10,open=false}={})=>{
    c.at(s*B.width,0,0);c.grip(X.knee(s));const K=J.knee,H=J.hip;
    const all=[[low+.012,r4*.7,r4*.7,0,0,.5],[low,r4,r4*1.04],[low+.03,r4*1.06,r4*1.1],[low+.034,r4*1.04,r4*1.08],[mix(low,K,.5),r3,r3*1.05,-.006],[K-.06,mix(r3,r2,.6),mix(r3,r2,.6)*1.04],[K-.022,r2,r2*1.05,.003],[K+.022,r2,r2*1.05,.003],[K+.07,r2*1.04,r2*1.1],[mix(K,H,.55),r1,r1*1.08],[H-.05,r0,r0*1.12],[H,r0,r0*1.1],[H+.03,r0*.75,r0*.85],[H+.05,0,0]];
    const rows=open?[[low+.012,r2*.8,r2*.8,0,0,.45],[low,r2*1.08,r2*1.12],[low+.03,r2*1.06,r2*1.12],...all.slice(9)]:high?all.filter(r=>r[0]<high).concat([[high,0,0]]):all;
    c.loft(color,rows,{sides,uv,tune(p,a,t,col){
      const f=sin((p.y-K)*95+cos(a+.4)*1.7)*bell(p.y-K,.06);p.x*=1+.02*f;p.z*=1+.02*f;return (1+.05*f)*(tune?tune(p,a,t,col)||1:1)
    }})
  };
  X.seat=(color,k=1,uv)=>{
    c.at(0,0,0);c.grip(drape(.5,0,.1));const w=B.width+B.span*.28,H=B.hip;
    c.loft(color,[[H-.085,0,0],[H-.08,w*.55,.05*k],[H-.055,w*1.02,.085*k],[H-.01,w*1.1,.1*k],[H+.05,w*1.02,.094*k],[H+.07,0,0]],{sides:12,uv})
  };
  // ---- shoes stand on the ground, their middle is under the ankle
  const shoe=(s,k,rows,color,o={})=>{
    c.at(s*B.width,0,0,B.foot*k);c.grip(FOOT+(s>0?0:3));
    c.loft(color,rows,Object.assign({axis:'z',sides:10},o))
  };
  const sole=[[-.078,0,0,.014],[-.075,.022,.011,.014],[-.056,.033,.014,.014],[-.01,.0345,.0145,.0145],[.055,.0435,.0145,.0145],[.105,.041,.0135,.0155],[.138,.026,.011,.019],[.148,0,0,.021]];
  const upper=[[-.072,0,0,.048],[-.069,.023,.028,.048],[-.05,.032,.047,.06],[-.012,.0335,.05,.063],[.022,.037,.041,.053],[.06,.041,.0295,.041],[.1,.037,.0215,.0325],[.128,.023,.013,.0265],[.14,0,0,.023]];
  X.sneaker=(s,base,color,accent,lace=0xffffff,k=1)=>{
    shoe(s,k,sole,base,{square:.78});
    shoe(s,k,upper,color,{tune:(p,a,t,col)=>{if(p.z>.098||p.z<-.06)col.set(accent)}});
    for(const [z,y] of [[.03,.0915],[.05,.081]])c.cord(lace,[[-.021,y-.0105,z],[0,y+.001,z],[.021,y-.0105,z]],.0042,{n:4,sides:4,up:V(0,0,1),flat:.7})
  };
  X.shoe=(s,base,color,k=1)=>{shoe(s,k,sole,base,{square:.85});shoe(s,k,upper,color,{tune:p=>p.z>.09?1.08:1})};
  const ankle=s=>p=>{const k=ease(J.ankle+.075,J.ankle+.01,p.y),q=s>0?0:3;return [[SHIN+q,1-k],[FOOT+q,k]]};
  // Winter boots with a shaft; `fur` rims it.
  X.boot=(s,base,color,{top=.2,r=.05,fur=0,k=1.06,felt=false,uv}={})=>{
    shoe(s,k,sole.map(q=>[q[0],q[1]*1.08,q[2]*(felt?1.6:1.15),q[3]*(felt?1.45:1.1)]),base,{square:.8,sides:8});
    shoe(s,k,upper.map(q=>[q[0],q[1]*1.1,q[2]*1.12,q[3]*1.04+.003]),color,{uv});
    c.at(s*B.width,0,0);c.grip(ankle(s));
    c.loft(color,[[.045,r*.78,r*.84],[.09,r*.86,r*.94,-.002],[mix(.09,top,.5),r*.97,r*1.03,-.002],[top,r*1.04,r*1.08],[top+.004,r*.8,r*.84]],{sides:10,uv,tune:(p,a,t)=>t>.99?.5:t<.3?.93:1});
    if(fur)c.cord(bright(fur),[0,1,2,3,4,5].map(i=>{const a=i/6*tau;return V(sin(a)*r*1.05,top,cos(a)*r*1.08)}),r*.33,{n:9,sides:4,closed:true,uv:(u,t)=>inHair(t*8,u)})
  };
  // ---- things round the neck
  X.scarf=(color,{r=.032,rx=.072,rz=.066,z=0,y=J.neck-.012,tail=.2,stripe,front}={})=>{
    c.at(0,0,0);c.grip(p=>{const k=ease(y-.02,y+.05,p.y);return [[CHEST,1-k*.5],[HEAD,k*.5]]});
    const pts=[];for(let i=0;i<9;i++){const a=i/9*tau;pts.push(V(sin(a)*rx,y+.006*sin(a*2)-.008*cos(a),z+cos(a)*rz))}
    c.cord(color,pts,r,{n:12,sides:6,closed:true,flat:1.15,uv:(u,t)=>inWool(t*6,u*2),tune:(p,t,a)=>.9+.12*max(0,cos(a))});
    c.grip(CHEST);
    if(tail)for(const [x,l] of [[.028,tail],[-.012,tail*.74]]){
      const line=[0,.3,.65,1].map(k=>{const q=y-.012-l*k;return V(x*(1+k*.5),q,k?front(x,q)+.012:z+rz+r*.5)});
      c.cord(color,line,t=>t>.99?.02:.024,{n:6,sides:4,thin:1,flat:.32,uv:(u,t)=>inWool(u,t*3),up:V(0,0,1),tune:(p,t,a,col)=>{if(stripe&&(t>.6&&t<.8))col.set(stripe);return t>.95?.86:1}})
    }
  };
  X.collar=(color,rings,uv)=>{c.at(0,0,0);c.grip(CHEST);c.loft(color,rings.map(r=>[r[0]+B.hip,...r.slice(1)]),{sides:14,uv})};
  X.neck=(F)=>{
    c.at(0,0,0);c.grip(p=>{const k=ease(J.neck-.02,J.neck+.05,p.y);return [[CHEST,1-k],[HEAD,k]]});
    const r=kind==='reader'?.043:B.hip>.7?.036:.031;c.loft(skinOf(F),[[J.neck-.075,r*1.25,r*1.1],[J.neck-.02,r,r],[J.neck+.05,r,r],[J.neck+.085,r*1.12,r*1.12]].map(q=>[...q,-.004]),{sides:10,tune:(p,a,t)=>mix(.97,.8,t)})
  };
  X.placket=(color,at,lo,hi,r,o={})=>{
    const ys=at.ys(lo,hi);c.at(0,0,0);c.cord(color,ys.map(y=>V(o.x||0,y,at.front(o.x||0,y)+(o.lift||.001))),r,Object.assign({n:ys.length-1,sides:4,flat:.4,up:V(0,0,1)},o))
  };
  X.buttons=(color,list,at,r=.0085,lift=0)=>{c.at(0,0,0);c.grip(spine);for(const [x,y] of list)c.egg(color,x,y+B.hip,at.front(x,y+B.hip)-.001+lift,r,r,.005,{seg:7,rows:2,half:true})};
  return X
}

// Where the newspaper lies while the figure is being modelled.
const PAPERS=[0,1,.5];
// ---- wardrobe ---------------------------------------------------------
// Everyone answers where the hair or the ponytail hangs, if it can swing.
const wardrobe={
  granny(c,X,K,F,B,J,winter){
    const grey=hairTint(F),lilac=0xb79ad6,skin=skinOf(F);
    if(winter){
      // A long lilac coat with a fur collar, felt boots in rubber galoshes.
      const coat=X.trunk(lilac,[[-.405,.17,.145,.016,0,.55],[-.415,.184,.156,.018],[-.39,.186,.157,.018],[-.25,.176,.15,.016],[-.1,.17,.146,.012],[.02,.166,.146,.011],[.12,.16,.143,.012],[.23,.154,.134,.01],[.32,.151,.118,0],[.378,.149,.106,-.003],[.41,.137,.096,-.006],[.426,.106,.085,-.007],[.44,.07,.07,-.008],[.446,0,0]],{sides:22,hold:X.drape(),
        tune(p,a,t){const k=clamp((J.hip-p.y)/.4),f=cos(a*6+.5)*k;p.x*=1+.022*f;p.z*=1+.022*f;return .96+.06*f}});
      c.grip(X.drape());X.placket(0x9b7dbd,coat,-.39,.35,.007,{x:.012});
      X.buttons(0x6f4f94,[[.034,.28],[.034,.17],[.034,.06],[.034,-.06]],coat,.012);
      for(const s of pair){
        c.grip(X.drape());c.egg(0xa98bc9,s*.1,J.hip-.03,coat.front(s*.1,J.hip-.03)-.004,.034,.01,.009,{seg:8,rows:4,rot:[0,s*.6,0]});
        X.sleeve(s,lilac,[.057,.057,.054,.047],{cuff:0xf1e6d8,band:.04});X.hand(s,0x8a4f7d,{glove:2,k:.95});
        X.leg(s,0x6b6673,[.05,.05,.05,.05,.046],{low:.25,high:.52,sides:8});X.boot(s,0x2f2e36,0x8d8a92,{top:.3,r:.056,felt:true,k:1.02})
      }
      X.collar(bright(0xf6ecdf,1.25),[[.36,.09,.09,-.004,0,.7],[.375,.128,.118,-.004],[.41,.125,.115,-.006],[.442,.098,.094,-.006],[.44,.066,.066,-.006,0,.7]],(u,y,v)=>inHair(u*6,v*2));
      X.scarf(0x7d4b86,{r:.03,rx:.066,rz:.064,tail:0,y:J.neck-.005})
    }else{
      const flower=(u,y)=>inPrint(u*4,(y-J.hip+.42)/.24);
      X.trunk(0xf0d8ea,[[-.43,.15,.13,.012,0,.5],[-.44,.176,.147,.014],[-.42,.178,.149,.014],[-.3,.172,.145,.012],[-.18,.166,.142,.011],[-.06,.158,.138,.008],[0,.14,.128,.004],[.02,0,0]],{sides:24,hold:X.drape(),uv:flower,
        tune(p,a){const k=clamp((J.hip-p.y)/.4),f=cos(a*7);p.x*=1+.035*f*k;p.z*=1+.035*f*k;return .95+.07*f*k}});
      const knit=X.trunk(lilac,[[-.135,.15,.132,.008,0,.55],[-.14,.168,.147,.009],[-.11,.171,.149,.01],[-.03,.17,.149,.01],[.06,.162,.147,.012],[.15,.153,.138,.013],[.24,.147,.128,.01],[.325,.148,.115,0],[.378,.147,.104,-.003],[.41,.135,.094,-.006],[.426,.103,.083,-.007],[.44,.064,.066,-.008],[.446,0,0]],{sides:22,hold:X.drape(.8),
        tune:(p,a,t,col)=>{if(p.y<J.hip-.1)col.set(0xa586c8)}});
      // A cream blouse shows between the bands of the open cardigan.
      const ys=knit.ys(-.13,.437),open=y=>.013+.034*pow(clamp((y-ys[0])/.567),1.4);
      c.at(0,0,0);c.grip(X.drape(.8));c.sheet(0xfff4e4,ys.length-1,4,(i,j,p)=>{const y=ys[i],x=open(y)*(j/2-1);p.set(x,y,knit.front(x,y)+.004)});
      for(const s of pair){
        c.grip(X.drape(.8));c.at(0,0,0);c.cord(0xa07fc6,ys.map(y=>{const x=s*(open(y)+.004);return V(x,y,knit.front(x,y)+.003)}),.0105,{n:ys.length-1,sides:4,flat:.45,up:V(0,0,1)});
        X.sleeve(s,lilac,[.054,.054,.05,.041],{cuff:0xa586c8,band:.03,uv:(u,y)=>inWool(u*10,(y+.45)*2)});X.hand(s,skin,{k:.97});
        X.leg(s,0xe9c9ae,[.05,.05,.047,.045,.034],{low:.06,high:.5,sides:8});X.shoe(s,0x6b4a3c,0xa0617a,1);
        c.at(s*B.width,0,0,B.foot);c.grip(FOOT+(s>0?0:3));c.egg(0xf6d7e2,0,.066,.056,.013,.008,.009,{seg:6,rows:4})
      }
      X.buttons(0x7c5aa6,[[.028,.12],[.022,.02],[.019,-.075]],knit,.0095);X.neck(F)
    }
    c.at(0,J.head,.006,B.big);c.grip(HEAD);
    // Round glasses.
    const gy=F.ey-.002,gz=K.face(F.ex,F.ey)+.0165,frame=0x8a5a8f;
    for(const s of pair){
      const ring=[];for(let i=0;i<12;i++){const a=i/12*tau,x=F.ex+cos(a)*.0325;ring.push(V(s*x,gy+sin(a)*.0295,gz-.16*max(0,x-F.ex)))}
      c.cord(frame,ring,.0024,{n:16,sides:4,closed:true,up:V(0,0,1)});
      c.cord(frame,[[s*(F.ex+.032),gy+.007,gz-.006],[s*.096,gy+.01,.058],[s*.106,gy+.008,.005]],.0022,{n:4,sides:4})
    }
    c.cord(frame,[[-.0135,gy+.006,gz],[0,gy+.0105,gz+.003],[.0135,gy+.006,gz]],.0022,{n:3,sides:4,up:V(0,0,1)});
    const rim=winter?[[0,.086],[.4,.08],[.8,.05],[1.12,.0],[1.45,-.05],[1.8,-.085],[PI,-.09]]:[[0,.074],[.4,.069],[.8,.044],[1.1,-.005],[1.45,-.05],[PI,-.05]];
    // Grey waves, combed back.
    cap(c,K,grey,rim,(t,a)=>(winter?.012:.0075)*ease(1.15,.85,t)*(1+.35*cos(a*11))+.001,{n:6,m:24,uv:(u,v)=>inHair(u*6,v),skip:(t,a)=>winter?t<.45:a>1.5||t<.55});
    if(winter){
      c.egg(grey,0,-.035,-.128,.043,.04,.036,{seg:9,rows:6,uv:(u,v)=>inHair(u*3,v)});
      // The beret sits a little to one side.
      const plum=0x8a4f7d;
      cap(c,K,plum,[[0,.076],[.8,.066],[1.6,.05],[PI,.03]],(t,a)=>.012+.043*pow(sin(PI*pow(t,1.25)),1.1),{n:9,m:24,uv:(u,v)=>inWool(u*8,v*3),
        shape(p,t,a){p.y-=.024*pow(1-t,1.5);p.x+=.022*sin(PI*t)+.01*(1-t);p.y-=.12*max(0,p.x-.02)*(1-t*t)},tune:t=>1-.18*ease(.8,1,t)});
      hem(c,K,0x74406a,[[0,.074],[.8,.064],[1.6,.048],[PI,.028]],.0115,.0095,{uv:(u,t)=>inWool(u*2,t*10)});
      c.cord(plum,[[.012,.146,-.005],[.013,.158,-.006],[.018,.167,-.008]],t=>t>.99?0:.005,{n:3,sides:5});
      return
    }
    // A flowery kerchief is tied under the chin.
    const edge=[[0,.092],[.45,.086],[.8,.06],[1.05,.008],[1.25,-.055],[1.5,-.112],[1.8,-.128],[PI,-.118]],white=0xfff6fa;
    cap(c,K,white,edge,(t,a)=>.0135+.004*sin(PI*t)+.0022*sin(a*7+t*5)*t,{n:8,m:24,uv:(u,v,o)=>inPrint(u*4,o*1.25),tune:(t,a,p,col)=>{if(t>.97)col.set(0xb79ad6);return 1-.12*bell(a,.5)*ease(.7,1,t)}});
    for(const s of pair)c.cord(white,[[s*.066,-.098,.04],[s*.04,-.128,.062],[s*.004,-.143,.074]],t=>mix(.02,.009,t),{n:4,sides:5,flat:.5,up:V(0,0,1),uv:(u,t)=>inPrint(u,t)});
    c.egg(0xf0e0f2,0,-.144,.078,.012,.0105,.01,{seg:7,rows:5});
    for(const s of pair)c.sheet(white,3,2,(i,j,p)=>{const t=i/3;p.set(s*(.004+t*.034)+(j-1)*(.004+.011*t),-.146-.05*t,.083+.012*t-.004*abs(j-1));return .92+.08*t},{uv:(i,j)=>inPrint(j/3,i/4),flip:true});
    // Its long corner lies on the back.
    c.grip(p=>{const k=ease(J.head-.13,J.head-.24,p.y);return [[HEAD,1-k],[CHEST,k]]});
    c.sheet(white,5,8,(i,j,p,col)=>{
      const t=i/5,u=j/4-1,w=mix(.074,.004,pow(t,.9));p.set(u*w*(1+.25*t),-.085-.155*t,mix(-.074,-.118,ease(0,.75,t))-.018*(1-u*u)*(1-t*.6)+.004*sin(u*5+t*3));if(t>.95||abs(u)>.98)col.set(0xb79ad6)
    },{uv:(i,j)=>inPrint(j/8*1.2,i/5)})
  },

  student(c,X,K,F,B,J,winter){
    const skin=skinOf(F),yellow=winter?0xffc93a:0xffd23f,dark=winter?0xe9a928:0xf0b429,teal=0x2f9c9a;
    X.seat(0x5b7fae);
    let coat;
    if(winter){
      const f=curve([[-.16,.158],[0,.152],[.16,.146],[.3,.143],[.395,.138],[.435,.112],[.46,.07]]),g=curve([[-.16,.138],[0,.134],[.16,.128],[.3,.118],[.4,.092],[.46,.066]]);
      coat=X.trunk(yellow,[[-.155,.13,.115,0,0,.5],...X.quilt(-.175,.43,5,y=>[f(y),g(y),.012*ease(.1,-.1,y)]),[.45,.07,.066,-.004],[.455,0,0]],{sides:16,hold:X.drape(1,.05,.15)});
    }else{
      coat=X.trunk(yellow,[[-.235,.15,.125,.016,0,.5],[-.245,.178,.14,.018],[-.23,.178,.14,.018],[-.1,.163,.13,.012],[.02,.149,.121,.006],[.13,.137,.112,.003],[.25,.133,.106,.002],[.335,.131,.1,-.002],[.395,.13,.091,-.003],[.428,.12,.083,-.005],[.444,.094,.073,-.006],[.456,.062,.06,-.006],[.462,0,0]],{sides:20,hold:X.drape(.85),
        tune(p,a,t,col){const k=clamp((J.hip+.05-p.y)/.25),f=cos(a*6+.8)*k;p.x*=1+.024*f;p.z*=1+.024*f;return .97+.06*f}});
      X.collar(yellow,[[.39,.082,.075,-.004,0,.75],[.4,.096,.09,-.004],[.44,.086,.084,-.004],[.47,.078,.078,-.002],[.465,.062,.062,-.002,0,.6]]);
      // The hood lies on the back.
      const N=14,ring=i=>{
        const a=mix(-PI*.76,PI*.76,i/N),b=(1+cos(a))/2,end=ease(0,.12,i/N)*ease(0,.12,1-i/N);
        return {a,b,w:mix(.4,1,end)*mix(.012,.036,pow(b,1.3)),h:mix(.4,1,end)*mix(.016,.07,pow(b,1.25)),x:sin(a)*(.056+.056*sin(PI*pow(b,.8))),y:J.hip+.4+.024*sin(PI*pow(b,.62)),z:-cos(a)*mix(.068,.054,min(1,b*2))-.02*b*b+.008*(1-b)}
      };
      c.at(0,0,0);c.grip(CHEST);c.sheet(yellow,7,N,(i,j,p)=>{
        const r=ring(j),t=i/7*tau,o=cos(t),u=sin(t),n=hypot(r.x,r.z)||1,out=r.w*(o>0?o*(1.05-.25*u*r.b):o*.8);
        p.set(r.x*(1+out/n),r.y+u*r.h*(u>0?.72:1)-.012*r.b*max(0,o),r.z*(1+out/n));return (o<-.2&&u>-.5?.78:1)*(1-.2*max(0,-u))
      },{flip:true})
    }
    c.at(0,0,0);c.grip(X.drape(.8));
    X.placket(dark,coat,winter?-.17:-.235,.44,winter?.009:.015,{flat:winter?.5:.24,lift:winter?.004:.002});
    if(!winter)X.buttons(0xffffff,[[0,.36],[0,.24],[0,.12],[0,0],[0,-.12]],coat,.0105,.0045);
    for(const s of pair){
      // Patch pockets with flaps.
      c.at(0,0,0);c.grip(X.drape(.8));const y=J.hip-(winter?.06:.085);
      c.sheet(dark,1,3,(i,j,p)=>{const x=s*.088+(j/3-.5)*.074,yy=y+(i-.5)*.028;p.set(x,yy,coat.front(x,yy)+(winter?.013:.006)*(i?1:1.15))});
      if(winter){X.sleeve(s,yellow,[.056,.056,.052,.046],{quilt:4});X.hand(s,teal,{glove:2,k:.95});X.boot(s,0xf0e4cf,0xb27a4e,{top:.215,r:.05,fur:0xfbf1e0})}
      else{X.sleeve(s,yellow,[.047,.048,.046,.042],{cuff:dark,band:.022});X.hand(s,skin,{k:.95});X.sneaker(s,0xffffff,0xf4f6fa,0x35b3ae,0xffc93a)}
      X.leg(s,winter?0x44587c:0x6b8fc0,[.064,.064,.053,.046,.041],{low:winter?.19:.078,uv:(u,y)=>winter?blank:inWool(u*10,y*1.1),sides:winter?8:10,
        tune:(p,a,t,col)=>{if(!winter&&p.y<.11)col.set(0x9bbbe0)}})
    }
    // A round backpack; its straps run over the shoulders.
    const bz=-.125-(winter?.03:.012),by=J.hip+.235;
    c.at(0,by,bz);c.grip(CHEST);
    c.loft(teal,[[-.145,0,0],[-.142,.08,.03],[-.12,.108,.056],[-.03,.115,.064,-.004],[.07,.108,.058],[.115,.085,.044,.004],[.135,.045,.022,.008],[.138,0,0,.008]],{sides:12,square:.72,tune:p=>p.y>.06&&p.y<.075?.8:1});
    c.loft(0x27817f,[[-.115,0,0],[-.112,.06,.012],[-.09,.08,.022],[-.03,.082,.024],[-.005,.076,.018],[.0,.06,0]].map(r=>[r[0],r[1],r[2],-.056]),{sides:10,square:.7});
    c.egg(0xffd23f,0,-.045,-.079,.017,.017,.007,{seg:8,rows:4});c.cord(0x27817f,[[-.022,.13,.006],[0,.158,.004],[.022,.13,.006]],.007,{n:5,sides:4});
    c.at(0,0,0);
    for(const s of pair)c.cord(0x27817f,[[.06,.36,-1],[.071,.425,-.8],[.077,.449,0],[.08,.425,.85],[.083,.37,1],[.088,.27,1],[.097,.17,1],[.122,.1,.45],[.108,.09,-1]].map(([x,y,k])=>{
      const h=y+B.hip,f=coat.front(s*x,h),b=coat.back(s*x,h),o=winter?.012:.006;return V(s*x,h+(y>.4?o:0),k>0?mix(0,f,k)+o:mix(0,b,-k)-o)
    }),.0165,{n:13,sides:4,thin:.34,up:V(1,0,0)});
    if(winter)X.scarf(teal,{r:.03,tail:.19,stripe:0xffffff,front:(x,y)=>coat.front(x,y)+.01});else X.neck(F);
    // ---- head: a bob with a fringe, big headphones
    c.at(0,J.head,.006,B.big);c.grip(HEAD);
    const brown=hairTint(F),tip=new T.Color(0x9e5c42).multiplyScalar(1.2);
    const rim=curve([[0,.031],[.5,.026],[.85,.018],[1.05,.0],[1.3,-.02],[1.7,-.05],[PI,-.06]]),fall=a=>.112*ease(.98,1.26,a)-.03*ease(1.5,PI,a),m=28,n=6,k=4;
    c.sheet(brown,n+k,m,(i,j,p,col)=>{
      // Columns crowd where the fringe turns into the long sides.
      const u=j%m/m*2-1,a=PI*u-.3*sin(tau*u),b=abs(a),t=min(1,i/n),l=max(0,(i-n)/k),wave=.0022*sin(a*13)*t;
      K.over(a,rim(b),t,mix(.017,.0135,t)+wave+.004*ease(1.1,1.6,b),p);
      const g=l*fall(b),r=1+.17*sin(PI*min(1,l*.75))*ease(1,1.4,b)-.1*l*l*ease(1,1.3,b);
      p.y-=g+.004*sin(a*9)*l;p.x*=r;p.z=mix(p.z,p.z*r,ease(1.3,2,b));if(b<1.8)p.z-=.01*l;
      col.lerp(tip,.7*ease(.2,1,l)*ease(1,1.2,b));
      return mix(.82,1,ease(0,.3,t))*(1+.28*bell(t-.5,.17))*(1-.1*l)*(t>.95&&!l?.9:1)
    },{flip:true,skip:i=>winter&&i<4,uv:(i,j)=>inHair(j/m*7,i/(n+k)),hold(p,i,j){const w=clamp((i-n)/k)*.9;return [[HEAD,1-w],[TAIL,w]]}});
    if(winter){
      knitHat(c,K,0xf6f1e6,teal,0xffffff,[[0,.052],[.8,.046],[1.4,.03],[PI,-.006]],teal,.008)
    }
    const pink=0xf06c86,arc=[],o=winter?.036:.026;
    for(let i=0;i<=8;i++){const a=mix(-1,1,i/8)*1.52;arc.push(V(sin(a)*(.103+o),.016+cos(a)*(.121+o),-.014))}
    c.cord(pink,arc,.0115,{n:14,sides:5,flat:.55,up:V(0,0,1)});
    for(const s of pair){
      const x=s*(.117+(winter?.012:.004)+(o-.026)*.4);
      c.egg(0x3a3540,x-s*.006,-.008,-.012,.014,.037,.034,{seg:9,rows:5});c.egg(pink,x+s*.006,-.008,-.012,.0135,.032,.03,{seg:9,rows:5});
      c.egg(0xffffff,x+s*.0165,-.008,-.012,.0045,.014,.013,{seg:7,rows:3})
    }
    return {tail:[0,.0,-.02],tip:[0,-.08,-.02],soft:.35}
  },

  reader(c,X,K,F,B,J,winter){
    const skin=skinOf(F),brown=0x7a5a45,hair=hairTint(F);
    X.seat(winter?0x4a4c57:0x867a6a,1.1);
    let coat;
    if(winter){
      const green=0x4f7358,f=curve([[-.15,.176],[0,.182],[.14,.184],[.3,.18],[.42,.178],[.465,.15],[.5,.08]]),g=curve([[-.15,.152],[0,.163],[.12,.168],[.3,.142],[.42,.108],[.5,.074]]);
      coat=X.trunk(green,[[-.15,.15,.13,0,0,.5],...X.quilt(-.17,.46,5,y=>[f(y),g(y),.016*bell(y-.1,.16)]),[.48,.08,.074,-.002],[.485,0,0]],{sides:18,hold:X.drape(.75)});
      X.collar(0x8a6a50,[[.41,.1,.1,-.004,0,.7],[.425,.138,.124,-.004],[.46,.132,.12,-.006],[.495,.104,.1,-.004],[.49,.07,.07,-.004,0,.7]],(u,y,v)=>inHair(u*7,v*2));
      X.scarf(0xc8463c,{r:.032,rx:.07,rz:.072,tail:.22,stripe:0xf3d9a4,front:(x,y)=>coat.front(x,y)+.012,y:J.neck-.004})
    }else{
      const check=(u,y)=>inPlaid(u*6,(y-J.hip)*5);
      const shirt=X.trunk(0xffffff,[[.3,.14,.108],[.38,.158,.113,-.002],[.436,.168,.108,-.004],[.466,.155,.098,-.006],[.482,.12,.086,-.006],[.497,.07,.07,-.006],[.503,0,0]],{sides:18,uv:check});
      // The vest is buttoned over a well-fed belly.
      const vest=coat=X.trunk(brown,[[-.085,.15,.13,0,0,.55],[-.095,.172,.15],[-.07,.176,.156,.004],[.0,.178,.168,.014],[.08,.177,.174,.02],[.17,.173,.163,.016],[.27,.17,.142,.006],[.36,.169,.129,-.002],[.412,.167,.124,-.003],[.44,.171,.117,-.004],[.443,.15,.1,-.004,0,.8]],{sides:22,hold:X.drape(.35),uv:(u,y)=>inWool(u*22,(y-J.hip+.1)*1.8)});
      c.at(0,0,0);c.grip(CHEST);
      const ys=vest.ys(.235,.4405),open=y=>.074*pow(clamp((y-ys[0])/.2055),.85);
      c.sheet(0xffffff,ys.length-1,4,(i,j,p)=>{const y=ys[i],x=(j/2-1)*open(y);p.set(x,y,vest.front(x,y)+.0035)},{uv:(i,j,p)=>inPlaid(p.x/.157+5,(p.y-J.hip)*5)});
      for(const s of pair)c.cord(0x5f4235,ys.map(y=>V(s*(open(y)+.003),y,vest.front(open(y)+.003,y)+.002)),.009,{n:ys.length-1,sides:4,flat:.45,up:V(0,0,1)});
      c.grip(X.drape(.35));X.placket(0x5f4235,vest,-.09,.235,.005,{flat:.5});
      X.buttons(0xe8c98a,[[.017,.19],[.017,.115],[.017,.04],[.017,-.035]],coat,.0092);
      for(const s of pair){
        // A soft shirt collar with two points.
        c.at(0,0,0);c.grip(CHEST);c.sheet(0xffffff,3,5,(i,j,p)=>{
          const u=j/5,a=s*mix(.13,2.5,u),y=mix(.508,.474-.05*bell(u-.1,.2),i/3)+B.hip;p.copy(shirt.round(a+s*.1*i/3*bell(u,.3),min(y,.4965+B.hip),.0045+.006*sin(PI*i/3)));p.y=y;return i===3?.9:1.02
        },{uv:(i,j)=>inPlaid(j/3,i/4),flip:s>0})
      }
      X.neck(F)
    }
    for(const s of pair){
      if(winter){X.sleeve(s,0x4f7358,[.062,.064,.06,.053],{quilt:4});X.hand(s,0x5a4238,{glove:1,k:1.1});X.boot(s,0x2f2a2c,0x6d4b38,{top:.2,r:.056,fur:0xd8c3a5,k:1.02})}
      else{X.sleeve(s,0xffffff,[.056,.057,.053,.044],{cuff:0xdfe6ee,band:.03,uv:(u,y)=>inPlaid(u*2,y*5)});X.hand(s,skin,{k:1.12});X.shoe(s,0x3a2c26,0x6f452f)}
      X.leg(s,winter?0x4a4c57:0x867a6a,[.083,.077,.061,.055,.052],{low:winter?.17:.072,uv:(u,y)=>inWool(u*10,y*1.05)})
    }
    c.at(0,J.head,.006,B.big);c.grip(HEAD);
    // Short grey hair and a proud moustache.
    cap(c,K,hair,[[0,.09],[.6,.075],[.95,.03],[1.2,-.02],[1.34,.0],[1.45,.013],[1.68,.013],[1.85,-.06],[PI,-.092]],(t,a)=>.0065*ease(1.1,.9,t)+.0005,{n:7,m:32,uv:(u,v)=>inHair(u*8,v),skip:t=>t<.5});
    for(const s of pair)for(const [k,lift] of [[1,.0065],[.62,.0125]])c.cord(hair,[[0,-.0715],[.017,-.0725],[.036,-.0795],[.051,-.0865],[.0625,-.0805]].map(([x,y])=>V(s*x*mix(.86,1,k),y+(1-k)*.012,K.face(x,y)+lift)),t=>.0118*k*pow(sin(PI*mix(.3,.985,t)),.75),{n:9,sides:6,flat:.8,up:V(0,0,1),uv:(u,t)=>inHair(t*2,u),tune:(p,t,a)=>.9+.2*max(0,cos(a))});
    if(winter){
      // An ushanka with the ears down.
      const fur=0x8a6a50,cloth=0x3f4a56;
      cap(c,K,cloth,[[0,.05],[PI,.02]],(t)=>mix(.036,.02,t),{n:6,m:20,shape(p,t){p.y=min(p.y,.158)}});
      hem(c,K,fur,[[0,.074],[.7,.066],[1.5,.045],[PI,.026]],.017,.031,{n:18,sides:7,thin:.6,uv:(u,t)=>inHair(t*9,u*2)});
      for(const s of pair)c.loft(fur,[[-.108,0,0],[-.104,.012,.018],[-.085,.0165,.031],[-.045,.019,.038],[.0,.02,.041],[.05,.018,.038],[.07,0,0]].map(r=>[...r,-.014,s*.1165+s*min(0,r[0]+.03)*.1]),{sides:9,uv:(u,y)=>inHair(u*3,y*9)});
    }else{
      // A flat tweed cap: the top leans over a short peak.
      const tweed=0x8f8478,rim=[[0,.072],[.8,.062],[1.5,.038],[PI,.018]];
      cap(c,K,tweed,rim,(t,a)=>.014+.024*pow(sin(PI*pow(t,1.3)),1.2)*(1.1-.35*(a/PI)),{n:8,m:24,uv:(u,v)=>inWool(u*8,v*3),shape(p,t,a){const k=bell(a,1);p.y-=.016*(1-t);p.z+=.026*k*sin(PI*t*.8)},tune:t=>1-.16*ease(.8,1,t)});
      hem(c,K,0x776d62,rim,.0135,.008,{n:20});
      c.sheet(tweed,3,10,(i,j,p)=>{const u=j/5-1,a=u*.95,o=K.over(a,.07-.01*abs(u),1,.012,V()),e=sqrt(1-u*u);p.copy(o);p.z+=i/3*(.047*e);p.x*=1+.02*i;p.y-=.02*i/3*e+.006*u*u;return i===3?.8:1},{uv:(i,j)=>inWool(j/3,i/3)});
      c.sheet(0x554c45,3,10,(i,j,p)=>{const u=j/5-1,a=u*.95,o=K.over(a,.07-.01*abs(u),1,.012,V()),e=sqrt(1-u*u);p.copy(o);p.z+=i/3*(.047*e);p.x*=1+.02*i;p.y-=.02*i/3*e+.006*u*u+.0045},{flip:true});
      c.egg(0x776d62,.0,.1395,-.004,.009,.005,.009,{seg:7,rows:4})
    }
    // The newspaper: two leaves that open like a book. The first page looks at
    // the world, the reader gets the columns.
    c.at(...PAPERS);
    for(const s of pair){
      c.grip(PAGE+(s>0?0:1));
      for(const outer of [true,false])c.sheet(0xffffff,3,3,(i,j,p)=>{
        const u=s>0?j/3:1-j/3;p.set(s*u*.245,(i/3-.5)*.335,.013*sin(PI*u)*(1-.15*i)+(outer?.0016:-.0016));return .95+.05*u
      },{flip:!outer,uv(i,j){
        const u=s>0?j/3:1-j/3,x=outer?s>0?u*.5:1-u*.5:s>0?1-u*.5:.5+u*.5;return spot(PRINT,mix(.008,.992,x),mix(.99,.01,i/3))
      }})
    }
  },

  boy(c,X,K,F,B,J,winter){
    const skin=skinOf(F),blue=0x2f5fa8,hair=hairTint(F);
    let top;
    if(winter){
      const orange=0xf2793a,navy=0x2f5fa8,f=curve([[-.1,.134],[.06,.13],[.18,.122],[.25,.114],[.277,.095],[.3,.064]]),g=curve([[-.1,.122],[.06,.118],[.18,.106],[.26,.084],[.3,.062]]);
      X.seat(0x4a5468,.9);
      top=X.trunk(navy,[[-.095,.11,.1,0,0,.5],...X.quilt(-.115,.27,5,y=>[f(y),g(y)],.06),[.285,.066,.062],[.29,0,0]],{sides:18,hold:X.drape(.6),tune:(p,a,t,col)=>{if(p.y>J.hip+.115)col.set(orange);else if(p.y>J.hip+.035)col.set(0xfdf6ea)}});
      c.grip(X.drape(.6));X.placket(0xffd84f,top,-.11,.28,.007,{flat:.6,lift:.002});
      X.collar(orange,[[.24,.07,.068,0,0,.7],[.25,.08,.078],[.285,.076,.076],[.31,.07,.07],[.305,.054,.054,0,0,.6]]);
      X.scarf(0x6cbf5a,{r:.026,rx:.06,rz:.06,tail:.14,stripe:0xfff3c9,front:(x,y)=>top.front(x,y)+.01,y:J.neck-.004})
    }else{
      X.seat(0x4e74a6,.92);
      top=X.trunk(0xffffff,[[-.075,.104,.094,0,0,.5],[-.082,.123,.11],[-.06,.123,.11],[0,.118,.106,.002],[.07,.111,.098,.003],[.14,.11,.094,.002],[.2,.109,.088,-.001],[.25,.106,.078,-.003],[.272,.094,.07,-.004],[.283,.07,.06,-.004],[.29,.044,.046,-.004,0,.8]],{sides:18,hold:X.drape(.45),uv:(u,y)=>inPrint(u*2,(y-J.hip+.09)/.37),
        tune(p,a,t){const f=sin(a*3+p.y*26)*.5;p.x*=1+.012*f;return .98+.05*f}});
      c.at(0,0,0);c.grip(CHEST);const ring=[];for(let i=0;i<10;i++){const a=i/10*tau;ring.push(V(sin(a)*.05,J.hip+.28-.014*cos(a),-.003+cos(a)*.05))}
      c.cord(0xd8473f,ring,.0075,{n:14,sides:4,closed:true});X.neck(F)
    }
    for(const s of pair){
      if(winter){
        X.sleeve(s,0xf2793a,[.051,.05,.047,.042],{quilt:4});X.hand(s,0x6cbf5a,{glove:2,k:.86});
        X.leg(s,0x4a5468,[.07,.066,.056,.054,.052],{low:.15});X.boot(s,0x2c3038,blue,{top:.17,r:.048,fur:0xf7f1e6})
      }else{
        X.sleeve(s,0xffffff,[.041,.043,.044,.04],{short:B.upper*.72,uv:(u,y)=>inPrint(u*2,(y+B.shoulder+.09)/.37)});
        // Bare arms continue under the short sleeves.
        const L=J.L,A=B.upper;
        c.at(s*B.span,J.shoulder,-.004);c.loft(skin,[[-L-.004,.0165,.0185],[-L+.03,.019,.021],[mix(-L,-A,.65),.025,.026],[-A-.03,.026,.027],[-A,.0265,.0275],[-A+.03,.026,.028],[-A+.09,.029,.03]],{sides:9,hold:X.elbow(s)});
        X.hand(s,skin,{k:.86});
        // Shorts, bare knees, white socks.
        X.leg(s,0x4e74a6,[.056,.062,.063,0,0],{low:J.knee+.055,open:true,uv:(u,y)=>inWool(u*10,y*1.4)});
        X.leg(s,skin,[.045,.046,.039,.038,.03],{low:.1,high:J.knee+.14,sides:9});
        X.leg(s,0xfaf8f4,[0,0,0,.0405,.0335],{low:.07,high:.185,sides:9});
        X.sneaker(s,0xffffff,0xd8473f,0xfaf8f4,0xffffff,1.04)
      }
    }
    if(!winter){
      // Somebody fell off a scooter yesterday.
      c.at(-B.width,J.knee-.012,0);c.grip(SHIN+3);
      for(const r of [.6,-.6])c.sheet(0xf3c98e,1,4,(i,j,p)=>{const u=(j/2-1)*.021,v=(i-.5)*.013,x=u*cos(r)-v*sin(r),y=u*sin(r)+v*cos(r);p.set(x,y,sqrt(max(0,.0425*.0425-x*x))+.0028+(r>0?.0012:0))})
    }
    c.at(0,J.head,.006,B.big);c.grip(HEAD);
    // Ginger hair sticks out from under the cap.
    cap(c,K,hair,[[0,.07],[.5,.064],[.9,.034],[1.15,-.01],[1.33,.004],[1.45,.013],[1.68,.013],[1.85,-.05],[PI,-.09]],(t,a)=>(.009+.004*abs(sin(a*8)))*ease(1.1,.86,t)+.0005,{n:7,m:32,uv:(u,v)=>inHair(u*8,v),skip:t=>t<.3,shape(p,t,a){p.y-=.006*abs(sin(a*8))*ease(.8,1,t)}});
    const tuft=(x,y,dx,dy,l=.03)=>c.cord(hair,[V(x,y,K.face(x,y)+.008),V(x+dx*.5,y+dy*.5,K.face(x,y)+.021),V(x+dx,y+dy,K.face(x+dx,min(.09,y+dy))+.012)],t=>t>.99?0:mix(.0135,.004,t),{n:4,sides:5,up:V(0,0,1),flat:.55,uv:(u,t)=>inHair(u*2,t)});
    for(const [x,dx,dy] of [[-.034,-.02,-.026],[-.012,-.02,-.033],[.01,.012,-.036],[.03,.022,-.027]])tuft(x,winter?.07:.088,dx,winter?dy*.8:dy);
    if(winter)knitHat(c,K,blue,0xffd84f,0xffd84f,[[0,.07],[.8,.06],[1.4,.022],[1.7,-.01],[PI,-.02]],0xf2793a);
    else{
      const red=0xe0453c,rim=[[0,.081],[.45,.075],[1,.052],[1.5,.034],[PI,.016]];
      // Six panels, a button on top; the peak looks backwards.
      const dome=t=>.0155+.011*sin(PI*t)+.004*(1-t);
      cap(c,K,red,rim,dome,{n:7,m:24,tune:(t,a)=>(abs(sin(a*3))<.14?.88:1)*(t>.96?.86:1)});
      // Hair looks out of the gap over the strap.
      const f=curve(rim),gap=(u,k,lift)=>{const a=-cos(PI*u)*.29*k,t=mix(.87,.87-.29*pow(sin(PI*u),.75),k);return K.over(a,f(abs(a)),t,dome(t)+lift,V())};
      c.sheet(hair,2,8,(i,j,p)=>{p.copy(gap(j/8,i/2,.0035));return .8+.1*(j%2)+.1*i},{uv:(i,j)=>inHair(j/8,i/2),flip:false});
      c.cord(0xc23830,[0,1,2,3,4,5,6,7,8].map(i=>gap(i/8,1,.003)),.0045,{n:8,sides:4,up:V(0,0,1)});
      hem(c,K,0xc23830,rim,.0155,.006,{n:20,thin:.7});c.egg(0xc23830,0,.1605,-.005,.0085,.0055,.0085,{seg:7,rows:4});
      const peak=(i,j,p,d)=>{const u=j/5-1,a=PI+u*.85,o=K.over(a,.018,1,.014,V()),e=sqrt(1-u*u);p.copy(o);p.z-=i/3*.066*e;p.y-=i/3*.03*e+.012*u*u-d};
      c.sheet(red,3,10,(i,j,p)=>{peak(i,j,p,0);return i===3?.86:1});c.sheet(0x9e2c26,3,10,(i,j,p)=>peak(i,j,p,-.004),{flip:true})
    }
  },

  runner(c,X,K,F,B,J,winter){
    const skin=skinOf(F),coral=0xff6f5e,sea=winter?0x2f6f93:0x39b0b4,navy=0x2e4766,white=0xffffff,hair=hairTint(F,1.5);
    X.seat(navy);
    const rings=[[-.07,.11,.1,0,0,.5],[-.078,.133,.114],[-.05,.138,.118],[-.035,.142,.121],[.03,.131,.11,.002],[.12,.118,.1,.003],[.21,.122,.105,.004],[.285,.129,.106,.002],[.287,.129,.106,.002],[.35,.13,.097,-.001],[.398,.129,.088,-.003],[.428,.119,.08,-.005],[.443,.092,.071,-.005],[.455,.058,.058,-.004],[.461,0,0]];
    const top=X.trunk(sea,winter?rings.slice(8):rings,{sides:20,hold:X.drape(.4),tune(p,a,t,col){if(p.y<J.hip-.045)col.set(navy);else if(p.y>J.hip+.286)col.set(winter?sea:white);const f=sin(a*3+p.y*24)*.5;return .98+.04*f}});
    X.collar(winter?sea:navy,[[.415,.056,.056,-.003,0,.7],[.425,.062,.062,-.003],[.46,.058,.059,-.003],[.485,.056,.057,-.002],[.48,.042,.042,-.002,0,.6]]);
    if(!winter){c.grip(X.drape(.4));X.placket(white,top,-.07,.455,.0055,{flat:.6,lift:.002});c.grip(CHEST);c.cord(white,[[0,.455,.057],[0,.47,.059],[0,.485,.057]].map(([x,y,z])=>V(x,y+B.hip,z)),.0055,{n:2,sides:4,flat:.6,up:V(0,0,1)})}
    if(winter){
      // A down vest over the tracksuit.
      const f=curve([[-.1,.156],[.05,.147],[.18,.139],[.32,.14],[.39,.138],[.42,.128]]),g=curve([[-.1,.138],[.05,.128],[.18,.12],[.32,.116],[.38,.1],[.42,.086]]);
      const vest=X.trunk(coral,[[-.085,.13,.112,0,0,.5],...X.quilt(-.1,.375,5,y=>[f(y),g(y)],.06),[.398,.137,.1],[.43,.126,.09,-.003],[.448,.096,.08,-.003],[.46,.07,.07,-.003,0,.9],[.462,.06,.06,-.003,0,.6]],{sides:18,hold:X.drape(.5)});
      c.grip(X.drape(.5));X.placket(white,vest,-.095,.45,.0065,{flat:.6,lift:.002});
      X.scarf(0x7a5fb0,{r:.026,rx:.06,rz:.061,tail:0,y:J.neck+.004})
    }else X.neck(F);
    for(const s of pair){
      X.sleeve(s,sea,[.045,.045,.043,.037],{cuff:navy,band:.03,stripe:white});
      if(winter)X.hand(s,navy,{glove:1,k:.92});else X.hand(s,skin,{k:.95});
      X.leg(s,navy,[.068,.062,.051,.047,.038],{low:.085,tune:(p,a,t,col)=>{if(p.y<.115)col.set(sea)}});
      // Side stripe, to the knee and below it.
      c.at(s*B.width,0,0);c.grip(X.knee(s));
      const r=curve([[.12,.042],[.28,.049],[J.knee-.05,.0505],[J.knee+.07,.0535],[J.hip-.2,.0625],[J.hip-.05,.0685]]);
      c.sheet(white,10,1,(i,j,p)=>{const y=mix(.12,J.hip-.06,i/10);p.set(s*(r(y)+.0026),y,s*(.5-j)*.022)});
      X.sneaker(s,white,coral,winter?navy:0xffd84f,white,winter?1.06:1);
    }
    c.at(0,J.head,.006,B.big);c.grip(HEAD);
    cap(c,K,hair,[[0,.082],[.5,.075],[.9,.044],[1.18,-.004],[1.34,.006],[1.45,.014],[1.68,.014],[1.85,-.045],[PI,-.084]],(t,a)=>.0085*ease(1.08,.9,t)+.0005+.001*sin(a*15),{n:8,m:32,uv:(u,v)=>inHair(u*8,v),tune:t=>1+.3*bell(t-.55,.16),skip:t=>winter&&t<.4});
    // A strand by each ear.
    for(const s of pair)c.cord(hair,[[s*.082,.052,.062],[s*.094,.012,.052],[s*.0955,-.03,.046],[s*.089,-.062,.05]],t=>t>.99?0:mix(.0065,.003,t),{n:6,sides:4,up:V(0,0,1),uv:(u,t)=>inHair(u,t)});
    const base=winter?[0,-.03,-.112]:[0,.062,-.112];
    if(winter)knitHat(c,K,0x7a5fb0,0x6a4f9e,0xf6f1e6,[[0,.064],[.8,.052],[1.2,.012],[1.5,-.026],[1.8,-.034],[PI,-.02]],white);
    else{
      // The band goes over the hair and keeps the forehead dry.
      const lo=curve([[0,.055],[.9,.046],[1.5,.03],[PI,.0]]),hi=curve([[0,.083],[.9,.076],[1.5,.062],[PI,.034]]);
      c.sheet(coral,5,26,(i,j,p,col)=>{const a=j%26/26*tau,b=abs(turn(0,a)),k=[0,.32,.36,.64,.68,1][i];K.over(a,mix(hi(b),lo(b),k),1,.0105+.0065*sqrt(max(0,1-pow(k*2-1,2))),p);if(i===2||i===3)col.set(white)},{flip:true,wrap:true})
    }
    c.egg(coral,base[0],base[1],base[2]-.008,.021,.021,.015,{seg:9,rows:5});
    const y=base[1],z=base[2],line=winter?[[0,y,z],[0,y-.02,z-.04],[0,y-.09,z-.055],[0,y-.17,z-.045],[0,y-.235,z-.03]]:[[0,y,z],[0,y+.022,z-.035],[0,y-.005,z-.078],[0,y-.085,z-.092],[0,y-.17,z-.078],[0,y-.245,z-.058]];
    c.cord(hair,line,t=>t>.99?0:.036*pow(sin(PI*mix(.12,.94,pow(t,.8))),.7),{n:12,sides:8,up:V(1,0,0),flat:.8,uv:(u,t)=>inHair(u*4,t),tune:(p,t,a)=>1+.25*bell(t-.3,.13),
      hold(p,t){const a=ease(0,.18,t),b=ease(.4,.8,t);return [[HEAD,1-a],[TAIL,a*(1-b)],[TIP,a*b]]}});
    return {tail:base,tip:[0,y-.06,z-.08],soft:1}
  }
};

// ---- a living person ---------------------------------------------------
const X=V(),Y=V(),Z=V(),D=V(),A=V(),C=V(),E=V(),basis=new T.Matrix4(),Q=new T.Quaternion(),R=new T.Quaternion(),qp=new T.Quaternion(),qc=new T.Quaternion(),qh=new T.Quaternion();
const axisX=V(1,0,0),euler=new T.Euler(0,0,0,'YXZ');
const spin=(q,x,y,z)=>q.setFromEuler(euler.set(x,y,z,'YXZ'));
// Two bones towards a target in the space of the root; `pole` is where the joint looks.
function reach(upper,lower,from,to,pole,L,M){
  D.subVectors(to,from);const d=clamp(D.length(),.06,(L+M)*.9985);
  if(D.lengthSq()<1e-8)D.set(0,-1,0);D.normalize();
  Y.copy(D).negate();X.crossVectors(Y,pole);if(X.lengthSq()<1e-6)X.set(1,0,0);X.normalize();Z.crossVectors(X,Y);
  Q.setFromRotationMatrix(basis.makeBasis(X,Y,Z));
  const a=acos(clamp((L*L+d*d-M*M)/(2*L*d),-1,1)),b=acos(clamp((L*L+M*M-d*d)/(2*L*M),-1,1));
  upper.position.copy(from);upper.quaternion.copy(Q).multiply(R.setFromAxisAngle(axisX,-a));lower.rotation.x=PI-b
}
const SIDE=12;
// This three.js reads the bones with WebGL 2 functions only. An old tablet gets
// the same lookup in the older language; the texture is SIDE pixels wide.
const oldBones=side=>(shader,renderer)=>{
  if(renderer.capabilities.isWebGL2)return;
  shader.vertexShader=shader.vertexShader.replace('#include <skinning_pars_vertex>',`
    uniform mat4 bindMatrix;uniform mat4 bindMatrixInverse;uniform highp sampler2D boneTexture;
    vec4 bonePixel(const in float k){return texture2D(boneTexture,(vec2(mod(k,SIDE),floor(k/SIDE))+.5)/SIDE);}
    mat4 getBoneMatrix(const in float i){float j=floor(i+.5)*4.;return mat4(bonePixel(j),bonePixel(j+1.),bonePixel(j+2.),bonePixel(j+3.));}`.replace(/SIDE/g,side+'.'))
};
const cloth=(map,side=SIDE)=>{const m=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide});m.onBeforeCompile=oldBones(side);
  // three tells programs apart by the text of that function, and the text is the same for every width: the children of the yard
  // got the shader of the neighbours, and on an old tablet they lay in long rags all over the snow.
  m.customProgramCacheKey=()=>'bones '+side;return m};

export function makePerson(kind='student',season='summer'){
  if(!bodies[kind])kind='student';
  const winter=season==='winter',B=bodies[kind],F=faces[kind],J=joints(B),K=makeSkull(F),c=clay(blank),tight=tailor(c,B,J,kind);
  const mild=wardrobe[kind](c,tight,K,F,B,J,winter)||{tail:[0,0,0],tip:[0,-.1,0],soft:0};
  c.at(0,J.head,.006,B.big);c.grip(HEAD);
  // Skin under a hat or thick hair is never seen.
  const hidden={granny:winter?[[0,.085],[.8,.05],[1.12,.0],[1.45,-.06],[PI,-.09]]:[[0,.08],[.8,.045],[1.1,-.02],[1.45,-.1],[PI,-.115]],student:[[0,.035],[.9,.02],[1.2,-.02],[1.5,-.05],[PI,-.06]],
    reader:[[0,.08],[.9,.04],[1.25,.0],[1.8,-.07],[PI,-.09]],boy:[[0,.075],[.9,.034],[1.25,.0],[1.8,-.066],[PI,-.09]],runner:[[0,.085],[.9,.05],[1.25,.02],[1.8,-.06],[PI,-.084]]}[kind];
  buildHead(c,F,K,curve(hidden),{ears:!(kind==='student'||winter&&kind!=='granny'&&kind!=='boy'||!winter&&kind==='granny'),hoops:kind==='granny'||kind==='runner',girl:kind==='granny'||kind==='student'||kind==='runner'});

  const root=new T.Group();root.name='Person '+kind;
  const at=(x,y,z=.006)=>[x*B.big,J.head+y*B.big,z*B.big+.006];
  const place=[[0,J.hip,0],[0,J.waist,0],[0,J.neck,0],[0,J.head,.006],[0,J.head,.006],at(...mild.tail),at(...mild.tip),
    ...pair.reduce((l,s)=>l.concat([[s*B.span,J.shoulder,-.004],[s*B.span,J.elbow,-.004]]),[]),
    ...pair.reduce((l,s)=>l.concat([[s*B.width,J.hip,0],[s*B.width,J.knee,0],[s*B.width,J.ankle,0]]),[]),
    PAPERS,PAPERS,PAPERS].slice(0,kind==='reader'?20:17);
  const parent={[LIDS]:HEAD,[JAW]:HEAD,[TAIL]:HEAD,[TIP]:TAIL,8:7,10:9,12:11,13:12,15:14,16:15,18:17,19:17};
  const bones=place.map((p,i)=>{
    const b=new T.Bone(),o=parent[i];b.name=names[i];b.position.set(...p);
    if(o===undefined)root.add(b);return b
  });
  place.forEach((p,i)=>{const o=parent[i];if(o!==undefined){bones[o].add(bones[i]);bones[i].position.sub(A.set(...place[o]))}});
  root.updateMatrixWorld(true);
  const mesh=new T.SkinnedMesh(c.geometry(),cloth(paint(kind,F,winter)));mesh.name='Neighbour';
  root.add(mesh);mesh.updateMatrixWorld(true);mesh.bind(new T.Skeleton(bones));
  // The yard draws its shadow map once, a walking shadow would stay behind.
  mesh.castShadow=false;mesh.receiveShadow=true;
  mesh.boundingSphere=new T.Sphere(V(0,J.head*.6,0),J.head*.85);
  const palm=s=>{const o=new T.Object3D();o.position.set(s*.016,-B.fore-.055*(kind==='reader'?1.12:.95),0);bones[FORE+(s>0?0:2)].add(o);return o};
  const left=palm(1),hand=palm(-1);hand.name='Leash hand';left.name='Left hand';

  const L=J.L+.05,leg=B.thigh+B.shin,lid0=bones[LIDS].position.y,jaw0=bones[JAW].position.y,GAP=(F.up+F.lo)*B.big;
  const targets=pair.map(s=>V(s*.05,-L*.9,.05)),tail0=bones[TAIL].quaternion.clone();
  const cadence=B.step*sqrt(.85/B.hip),seat=SEAT+(kind==='boy'?.075:kind==='student'?.108:.095),lap={granny:.1,student:.1,reader:winter?.09:.05,boy:winter?.075:.035,runner:.055}[kind],quirk=kinds.indexOf(kind);
  const S={speed:0,sit:0,wave:0,clap:0,pull:0,look:0,read:0,nod:0,aim:0,open:F.open,joy:0,tx:0,tz:0,vx:0,vz:0};
  let time=quirk*1.7,stride=0,blinkAt=time+1.4,heading=0,thrown=0,flying=false;
  const none={};

  // Returns true when a foot comes down.
  function update(dt,s){
    s=s||none;dt=clamp(num(dt),0,.1);time+=dt;
    const k=r=>1-exp(-dt*r),go=(name,x,r)=>S[name]+=(x-S[name])*k(r);
    go('speed',clamp(num(s.speed),0,4),10);go('sit',clamp(num(s.sit)),6);go('wave',clamp(num(s.wave)),9);go('clap',clamp(num(s.clap)),9);
    go('pull',clamp(num(s.pull)),9);go('look',clamp(num(s.look),-1.4,1.4),7);go('nod',clamp(num(s.nod)),14);go('read',kind==='reader'?clamp(num(s.read)):0,6);
    S.aim+=turn(S.aim,num(s.aim))*k(8);
    // `throw` is the progress of the swing. A plain 1 plays the whole of it.
    const order=clamp(num(s.throw));
    if(order>=1&&thrown===0)flying=true;
    if(flying){thrown+=dt/.85;if(thrown>=1){thrown=1;flying=false}}else if(order<1)thrown=order;
    const act=thrown>=1?0:thrown;
    const {speed,wave,clap,pull,read}=S,sit=ease(0,1,S.sit),up=1-sit;
    const m=ease(.03,.32,speed)*up,run=ease(B.jog[0],B.jog[1],speed),still=1-m,breath=sin(time*1.9);

    // A planted foot travels exactly as far back as the body moves forward.
    const hz=cadence*(.62+.5*min(speed,2.7)),duty=mix(.62,.4,run),travel=min(leg*1.05,speed*duty/hz)*m,amp=travel/2;
    const before=stride;stride=(stride+dt*hz*min(1,speed*8))%1;
    const swing=stride*tau,bounce=cos(2*swing-duty*tau);
    // Small habits: the student nods to her music, the boy cannot stand still,
    // the runner keeps warm.
    const beat=time*(kind==='student'?1.85:kind==='runner'?1.5:1.15)*tau,fidget=still*up*(1-pull)*(kind==='boy'?ease(.2,.8,sin(time*.5)):kind==='runner'?.35:0);
    const tiptoe=fidget*max(0,sin(beat))*.02;

    const wind=ease(.02,.34,act)*(1-ease(.42,.6,act)),fling=ease(.42,.62,act)*(1-ease(.74,.99,act)),busy=ease(.01,.12,act)*(1-ease(.86,1,act));
    const drop=.005+(leg-sqrt(max(0,leg*leg-amp*amp)))*.3+.034*run+.018*pull;
    const hipY=mix(J.hip-drop+(.014*(1-run)-.026*run)*bounce*m+.0018*breath*still+tiptoe,seat,sit)+.055*sin(PI*S.sit)*sit*(1-sit);
    const hipZ=-SEAT_GAP*sit-.03*pull*up;
    const shift=sin(time*.55+quirk)*still*up,lean=B.stoop;
    // Pelvis, then the chest on it.
    const yaw=-.1*cos(swing)*m;
    spin(qp,.03*m+.1*run-.1*sit-.06*pull*up,yaw,.035*cos(swing-duty*PI)*m+.02*shift);
    const pelvis=bones[PELVIS];pelvis.position.set(.012*cos(swing-duty*PI)*m*(1-.6*run)+.012*shift,hipY,hipZ);pelvis.quaternion.copy(qp);
    spin(R,lean+.05*run+.012*breath*still+.13*sit+.05*read-.07*pull-.1*wind+.16*fling+.04*clap,-yaw*2.1+.42*wind-.36*fling+.09*S.look,-.05*cos(swing-duty*PI)*m-.028*shift+.05*wave);
    qc.copy(qp).multiply(R);
    const chest=bones[CHEST];chest.position.set(0,B.waist,0).applyQuaternion(qp).add(pelvis.position);chest.position.y+=.0022*breath;chest.quaternion.copy(qc);

    // Legs.
    const strike=.28*m,push=(.42+.3*run)*m,lift=(.045+.1*run)*m;
    for(let i=0;i<2;i++){
      const s=pair[i],t=(stride+(i?.5:0))%1;let z,p,y=0;
      if(t<duty){const q=t/duty;z=amp*(1-2*q);p=-strike*pow(1-min(1,q/.22),2)+push*pow(ease(.42,1,q),1.4)}
      else{
        const q=(t-duty)/(1-duty),g=-amp*(1-duty)/duty,q2=q*q,q3=q2*q;
        z=amp*(6*q2-4*q3-1)+g*(2*q3-3*q2+q);p=push*(1-q)*(1-q)*(1+2.6*q)-strike*q2;y=lift*pow(sin(PI*pow(q,.8)),1.3)
      }
      const jog=kind==='runner'?fidget*max(0,sin(beat*.5+(i?PI:0))):0;
      z+=up*still*(pull*(s>0?.15:-.05)+s*.012);p+=up*still*(jog*.5+tiptoe*9);y+=.03*jog;
      // Short legs do not reach the ground from a bench, they swing.
      const kneeY=seat-B.thigh*.3,dangle=max(0,kneeY-B.shin-B.ankle),sway=dangle>.05?sin(time*3.1+(i?PI:0)):0;
      z=mix(z,hipZ+B.thigh*.955+(dangle>.05?.045:.07)+.05*sway,sit);y=mix(y,dangle+.008*abs(sway),sit);p=mix(p,dangle>.02?.22-.2*sway:0,sit);
      const a=p>0?.085*B.foot:-.058*B.foot,splay=s*(.13*still+.02);
      A.set(s*B.width,-.004,0).applyQuaternion(qp).add(pelvis.position);
      E.set(s*mix(B.width+.006*still-.012*run,B.width+.02,sit),y+B.ankle*cos(p)+a*sin(p),z+B.ankle*sin(p)-a*cos(p)+a);
      C.set(splay+s*.05,sit*.8,1);
      const thigh=bones[THIGH+i*3],shin=bones[SHIN+i*3];reach(thigh,shin,A,E,C,B.thigh,B.shin);
      Q.copy(thigh.quaternion).multiply(shin.quaternion).invert();bones[FOOT+i*3].quaternion.copy(Q).multiply(spin(R,p,splay,0))
    }

    // The newspaper waits in a side pocket.
    const book=ease(.05,.95,read);
    if(kind==='reader'){
      const b=bones[PAPER];
      A.set(.012,.0,.355).applyQuaternion(qc).add(chest.position);A.y+=.105+.004*breath;
      E.set(B.span+.028,.05,.02).applyQuaternion(qp).add(pelvis.position);
      b.position.lerpVectors(E,A,book);b.position.z+=.12*sin(PI*book);
      spin(Q,-.42,.03*sin(time*.4),0);b.quaternion.copy(qp).multiply(spin(R,.12,PI/2,.1)).slerp(Q,book);
      const fold=mix(PI/2-.02,-.3+.02*sin(time*.9),ease(.35,1,book)),thin=mix(.6,1,book);
      bones[PAGE].rotation.y=fold;bones[PAGE+1].rotation.y=-fold;b.scale.set(1,mix(.86,1,book),1);bones[PAGE].scale.x=bones[PAGE+1].scale.x=thin
    }

    // Arms, measured from the shoulders.
    const beatW=sin(time*9),pat=.5+.5*sin(time*13);
    for(let i=0;i<2;i++){
      const s=pair[i],o=E,arm=cos(swing)*-s*B.swing;
      A.set(s*B.span,J.shoulder-J.waist,-.004).applyQuaternion(qc).add(chest.position);
      o.set(s*(.055+.02*still-.03*run),-L*mix(.925,.62,run)+.05*abs(arm)*run,.03+m*(.05+.13*run+arm*mix(.2,.24,run)*L/.45));
      if(s<0){
        // The leash hand rests in front of the hip.
        const g=clamp(S.aim,-1.5,.9);C.set(sin(g)*L*.42-.03,-L*.7+.012*bounce*m,max(.16,cos(g)*L*.52)+.05*arm*m);o.lerp(C,.9*(1-.6*run));
        C.set(sin(g)*L*.85+.02,-L*.36,cos(g)*L*.86);o.lerp(C,pull)
      }
      if(sit>.001){C.set(s*(B.width+.03),seat+lap,hipZ+B.thigh*(s>0?.62:.7)).sub(A);C.y=max(C.y,-L*.97);o.lerp(C,sit*(s<0?1-pull:1))}
      if(book>.001&&kind==='reader'){
        C.set(s*.222,-.1,-.052).applyQuaternion(bones[PAPER].quaternion).add(bones[PAPER].position).sub(A);o.lerp(C,ease(.1,.8,book)*(s>0?1:1-pull))
      }
      if(clap>.001){C.set(s*(.028+.085*pat),mix(J.shoulder,J.waist,.32)-J.shoulder+chest.position.y-J.waist+.02*(1-pat),L*.72);C.x-=A.x;C.z+=chest.position.z-A.z;C.y+=chest.position.y+J.shoulder-J.waist-A.y-(chest.position.y-J.waist);o.lerp(C,clap)}
      if(s>0){
        if(wave>.001){C.set(.36*L+.17*L*beatW,L*.74-.05*L*abs(beatW),.2*L);o.lerp(C,wave)}
        if(busy>.001){
          C.set(.28*L,.36*L,-.5*L).lerp(D.set(.05*L,.72*L,.66*L),fling);if(act>.62)C.lerp(D.set(-.2*L,-.5*L,.7*L),ease(.62,.86,act));o.lerp(C,busy)
        }
      }
      const t=targets[i];t.lerp(o,busy>.02&&s>0?k(32):k(15));
      E.copy(A).add(t);
      // Elbows look back when the arm hangs and out when it is raised.
      const f=atan2(t.z,-t.y),h=ease(.02,.45*L,t.y);
      C.set(s*mix(.3+.35*max(sit*.4,read*.7,clap),1,h),mix(-sin(f),-.75,h),mix(-cos(f),-.1,h));
      const upper=bones[ARM+i*2];reach(upper,bones[FORE+i*2],A,E,C,B.upper,B.fore+.045)
    }

    // The head stays level and looks about by itself when nobody calls.
    const idle=(1-min(1,abs(S.look)*3))*still*(1-.75*read)*(.24*sin(time*.41+quirk)*sin(time*.23+1));
    const face=clamp(S.look+idle,-1.25,1.25),awake=1-min(1,abs(S.look)*2.4);
    const nod=kind==='student'?.035*sin(beat)*still*(1-wave):0;
    spin(qh,.03+.5*S.nod+lean*.3+.26*read*awake+nod+.02*bounce*m-.04*wave+.03*fling+.008*breath,face+.25*yaw,.035*sin(time*.37+quirk)*still+.07*wave*sin(time*2.4)-.02*shift);
    const head=bones[HEAD];head.position.set(0,J.neck-J.waist,0).applyQuaternion(qc).add(chest.position);head.quaternion.copy(qh);

    // Eyelids and mouth.
    if(time>blinkAt+.17)blinkAt=time+2.2+1.5*sin(time*2.7+quirk);
    const joy=max(wave,clap)*.24,blink=max(joy,.32*read*awake,pow(max(0,1-abs(time-blinkAt-.085)/.085),.7));
    bones[LIDS].position.y=lid0-GAP*.97*blink;bones[LIDS].position.z=.0062*ease(.1,.5,blink);
    // A few happy syllables while waving.
    const hello=wave*(.35+.3*sin(time*11)*sin(time*4.3)),open=clamp(F.open*(1-.6*read)+hello+.4*clap+.25*run*m+.3*busy,.05,1);
    go('open',open,16);bones[JAW].position.y=jaw0+(OPEN-S.open)*GAPE*B.big;

    // Hair lags behind the turns of the head.
    if(mild.soft){
      const now=root.rotation.y+face,w=dt>0?clamp(turn(heading,now)/dt,-5,5):0;heading=now;
      const n=dt>.034?2:1,h=dt/n;
      for(let i=0;i<n;i++){
        S.vx+=((.1*m+.42*run+.13*(.4+run)*bounce*m-S.tx)*70-S.vx*7)*h;S.tx+=S.vx*h;
        S.vz+=((clamp(-w*.2,-.6,.6)+.12*cos(swing)*m*(1+run)-S.tz)*60-S.vz*6)*h;S.tz+=S.vz*h
      }
      bones[TAIL].quaternion.copy(tail0).multiply(spin(R,S.tx*mild.soft,0,S.tz*mild.soft));spin(bones[TIP].quaternion,S.tx*.8*mild.soft,0,S.tz*.9*mild.soft)
    }
    return m>.3&&(before<.5)!==(stride<.5)
  }
  for(let i=0;i<14;i++)update(.05);
  blinkAt=time+1.4;
  return {root,hand,left,head:bones[HEAD],height:J.head+TOP*B.big,update}
}
// The workshop is lent to the children of kids-model.js, who are cheaper: all of them are one mesh.
export {clay,tailor,joints,makeSkull,buildHead,cap,hem,curve,paint,cloth,reach,skinOf,hairTint,bright,inHair,inPrint,inWool,blank,OPEN,GAPE};
