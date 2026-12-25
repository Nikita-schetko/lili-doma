import * as T from 'three';
import {texture,seed} from '../kit.js';
import {addHand,strap} from './hands.js';

const {PI,sin,cos,abs,min,max,sqrt,exp,pow,acos,atan2,hypot,round,ceil}=Math;
const tau=2*PI, pair=[-1,1];
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
const mix=(a,b,t)=>a+(b-a)*t;
const ease=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)};
const turn=(a,b)=>atan2(sin(b-a),cos(b-a));
const num=(x,d=0)=>x===undefined||x!==x?d:+x;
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

// ---- clay ------------------------------------------------------------
// Every part of her is a set of small smooth grids poured into one buffer.
// `blank` is a white texel, for things that need colour but no pattern.
const P0=V(),P1=V(),P2=V(),P3=V(),N0=V(),tone=new T.Color();
function shape(g,pos,nor){
  const {base,n,m,at,wrap,flip,rim}=g,cols=m+1;
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    at(i,j,P0,tone.setRGB(1,1,1));P0.toArray(pos,(base+i*cols+j)*3)
  }
  const get=(p,i,j)=>p.fromArray(pos,(base+i*cols+j)*3);
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    const l=wrap?(j+m-1)%m:max(0,j-1),r=wrap?(j+1)%m:min(m,j+1);
    get(P0,i,r).sub(get(P1,i,l));get(P2,min(n,i+1),j).sub(get(P3,max(0,i-1),j));
    N0.crossVectors(P0,P2);if(flip)N0.negate();
    const k=N0.length();if(k>1e-12)N0.multiplyScalar(1/k);else N0.set(0,0,0);
    N0.toArray(nor,(base+i*cols+j)*3)
  }
  // Poles have no direction of their own, they borrow one from the next ring.
  for(const [i,k] of [[0,1],[n,n-1]]){
    const o=(base+i*cols)*3;if(abs(nor[o])+abs(nor[o+1])+abs(nor[o+2])>.5)continue;
    N0.set(0,0,0);for(let j=0;j<=m;j++)N0.add(get(P0.set(0,0,0),k,j).fromArray(nor,(base+k*cols+j)*3));
    N0.normalize();for(let j=0;j<=m;j++)N0.toArray(nor,o+j*3)
  }
  // Corners of the eyes and the mouth collapse to a point in the same way.
  for(let i=0;i<=n;i++)for(const [j,k] of [[0,1],[m,m-1]]){
    const o=(base+i*cols+j)*3,q=(base+i*cols+k)*3;
    if(abs(nor[o])+abs(nor[o+1])+abs(nor[o+2])<.5)for(let e=0;e<3;e++)nor[o+e]=nor[q+e]
  }
  if(rim)rim((i,j,v)=>v.toArray(nor,(base+i*cols+j)*3))
}
function clay(blank){
  const pos=[],nor=[],rgb=[],uv=[],ids=[],live={},grids=[];
  // at(i,j,p,c) places a point and tints it; it may be asked again later.
  function sheet(color,n,m,at,opts={}){
    const g=Object.assign({base:pos.length/3,n,m,at},opts),cols=m+1,base=g.base,c=new T.Color(),own=new T.Color(color);
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const k=at(i,j,P0,c.copy(own)),f=k===undefined?1:k;
      pos.push(0,0,0);nor.push(0,0,0);rgb.push(c.r*f,c.g*f,c.b*f);
      const t=g.uv?g.uv(i,j,P0):blank;uv.push(t[0],t[1]);
      if(i<n&&j<m){
        const a=base+i*cols+j,b=a+1,u=a+cols;
        if(g.flip)ids.push(a,u,b,b,u,u+1);else ids.push(a,b,u,b,u+1,u)
      }
    }
    shape(g,pos,nor);grids.push(g);return g
  }
  // Rings [along,rx,rz,cz,cx] become one closed skin.
  function loft(color,rings,{axis='y',sides=16,steps=2,square=1,tune,uv:tile}={}){
    const rows=[],z=axis==='z',last=rings.length-1;
    const get=(r,k)=>r[k]||0;
    for(let i=0;i<last;i++)for(let s=0;s<steps;s++){
      const t=s/steps,a=rings[max(0,i-1)],b=rings[i],d=rings[i+1],e=rings[min(last,i+2)];
      rows.push([0,1,2,3,4].map(k=>{
        const p=get(a,k),q=get(b,k),r=get(d,k),u=get(e,k);
        return .5*(2*q+(r-p)*t+(2*p-5*q+4*r-u)*t*t+(3*q-p-3*r+u)*t*t*t)
      }))
    }
    rows.push([0,1,2,3,4].map(k=>get(rings[last],k)));
    const bend=x=>square===1?x:(x<0?-1:1)*pow(abs(x),square),lo=rows[0][0];
    return sheet(color,rows.length-1,sides,(i,j,p,c)=>{
      const r=rows[i],a=j%sides/sides*tau,x=max(0,r[1])*bend(sin(a)),w=max(0,r[2])*bend(cos(a));
      if(z)p.set(r[4]+x,r[3]+w,r[0]);else p.set(r[4]+x,r[0],r[3]+w);
      return tune&&tune(p,a,i/(rows.length-1),c)
    },{wrap:true,flip:z,uv:tile&&((i,j)=>[j/sides*tile[0],(rows[i][0]-lo)*tile[1]])})
  }
  const e=new T.Euler(),q=new T.Quaternion();
  function egg(color,x,y,z,rx,ry=rx,rz=rx,{seg=10,rot,half=false,rows=seg*.6|0,tune}={}){
    const spin=rot&&q.setFromEuler(e.set(...rot)).clone();
    // A half egg opens towards −Z: prints and buttons only need the outer side.
    return sheet(color,rows,seg,(i,j,p,c)=>{
      const a=j%seg/seg*tau,b=(half?PI*.5:PI)*(1-i/rows),r=sin(b);
      if(half)p.set(r*sin(a)*rx,r*cos(a)*ry,cos(b)*rz);else p.set(r*sin(a)*rx,cos(b)*ry,r*cos(a)*rz);
      const k=tune&&tune(p,c);
      if(spin)p.applyQuaternion(spin);p.x+=x;p.y+=y;p.z+=z;return k
    },{wrap:true,flip:half})
  }
  // A tube along points. `flat` below 1 turns it into a strap.
  function cord(color,points,r,{n=10,sides=6,flat=1,thin=1,up=V(0,1,0),tune,closed=false,uv:tile}={}){
    const line=new T.CatmullRomCurve3(points.map(p=>p.isVector3?p:V(...p)),closed),rows=[];
    for(let i=0;i<=n;i++){
      const at=line.getPoint(i/n),t=line.getTangent(i/n),b=V().crossVectors(t,up).normalize();
      rows.push([at,b,V().crossVectors(b,t)])
    }
    return sheet(color,n,sides,(i,j,p,c)=>{
      const [at,b,u]=rows[i],a=j%sides/sides*tau,k=typeof r==='function'?r(i/n):r;
      p.copy(at).addScaledVector(b,sin(a)*k*thin).addScaledVector(u,cos(a)*k*flat);
      return tune&&tune(p,i/n,a,c)
    },{wrap:true,flip:true,uv:tile&&((i,j)=>tile(j/sides,i/n))})
  }
  function mark(name,make){const a=pos.length/3;make();live[name]={a,b:pos.length/3}}
  function mesh(material,name){
    const geo=new T.BufferGeometry(),set=(k,data,size)=>geo.setAttribute(k,new T.Float32BufferAttribute(data,size));
    set('position',pos,3);set('normal',nor,3);set('color',rgb,3);set('uv',uv,2);geo.setIndex(ids);
    // The yard draws its shadow map once, a walking shadow would stay behind.
    const m=new T.Mesh(geo,material);m.name=name;m.receiveShadow=true;m.castShadow=false;return m
  }
  return {sheet,loft,egg,cord,mark,mesh,live,grids,pos,nor}
}
// Moving pieces are computed from an untouched copy of the shape.
function thaw(mesh){
  const {position,normal}=mesh.geometry.attributes;
  position.usage=normal.usage=T.DynamicDrawUsage;
  return {mesh,position,normal,p:position.array,n:normal.array,p0:position.array.slice(),n0:normal.array.slice()}
}

// ---- measurements, metres --------------------------------------------
const THIGH=.303,SHIN=.299,ANKLE=.066,HIP=THIGH+SHIN+ANKLE,HEEL=.055,BALL=.07;
const ARM=.17,FORE=.15,PALM=.036,SHOULDER=.256,SPAN=.093,NECK=.315,HEAD=.182,BIG=1.13;
const RUN=2.42;
// The draft of the gait was tuned on shorter limbs, its offsets are scaled up.
const LEG=1.33,REACH=1.14;

const MILK=new T.Color(1.17,1.05,1.1),SKIN=new T.Color(0xffdccb).multiply(MILK),SHADE=0xf6c6b0,HAIR=0x8f6d49,MINT=0xa5d6d3,RIB=0x97c9c7;
const FROG=0x688742,GREY=0x8d9099;

// ---- head ------------------------------------------------------------
// One formula for the whole skull, so that eyes, lids, lips and hair can be
// laid exactly on it. Coordinates are measured from the middle of the head.
const TOP=.1375,WIDE=.102;
const kw=curve([[-1,.86],[-.92,.89],[-.8,.97],[-.62,1.075],[-.42,1.085],[-.12,1.025],[.1,1],[.36,1.035],[.58,1.07],[.76,1.06],[.9,1.03],[1,1.02]]);
const kf=curve([[-1,1.12],[-.89,1.05],[-.76,.965],[-.62,.985],[-.44,1],[-.22,.995],[0,1.02],[.22,1.07],[.44,1.13],[.62,1.16],[.8,1.17],[1,1.17]]);
const kb=curve([[-1,1.15],[-.8,1.15],[-.65,1.06],[-.44,1.02],[-.15,1.01],[.15,1.06],[.44,1.1],[.65,1.1],[.84,1.08],[1,1.08]]);
const km=curve([[-1,.038],[-.87,.03],[-.65,.012],[-.36,-.004],[0,-.01],[.58,-.008],[1,-.004]]);
const EX=.0555,EY=-.0195,NOSE=-.0555,MOUTH=-.0855;
function features(x,y){
  const a=abs(x);
  return -.0068*bell(a-EX+.001,.026)*bell(y-EY,.018)
    +.0022*bell(a-.043,.026)*bell(y-EY-.029,.011)
    +.0028*bell(x,.012)*bell(y+.036,.018)
    +.0138*bell(x,.0136)*bell(y-NOSE,y<NOSE?.0098:.0118)
    +.0034*bell(a-.0125,.0068)*bell(y-NOSE+.0036,.0068)
    +.0042*bell(x,.03)*bell(y-MOUTH,.017)
    +.0092*bell(a-.054,.027)*bell(y+.064,.025)
    +.0046*bell(x,.017)*bell(y+.122,.011)
    -.0014*bell(x,.016)*bell(y+.108,.006)
}
function skull(y,a,out){
  const q=clamp(y/TOP,-1,1),s=sqrt(1-q*q),c=cos(a);
  out.x=WIDE*s*kw(q)*sin(a);out.y=y;
  out.z=km(q)+(c>0?.1*s*kf(q)*c*(1.3-.3*c)+features(out.x,y)*ease(.12,.55,c):.1*s*kb(q)*c);
  return out
}
function face(x,y){
  const q=clamp(y/TOP,-1,1),s=sqrt(1-q*q),k=clamp(x/(WIDE*s*kw(q)||1),-1,1),c=sqrt(1-k*k);
  return km(q)+.1*s*kf(q)*c*(1.3-.3*c)+features(x,y)*ease(.12,.55,c)
}
function faceNormal(x,y,out){
  const e=.002;
  return out.set((face(x-e,y)-face(x+e,y))/(2*e),(face(x,y-e)-face(x,y+e))/(2*e),1).normalize()
}

// ---- paint -----------------------------------------------------------
// One atlas for skin, eyes, teeth, hair and wool. Regions are [x,y,w,h] in px.
const SIZE=1024,FACE=[0,0,640,744],EYE=[660,8,336,256],TEETH=[660,284,336,160],LOCK=[660,464,344,544],KNIT=[16,776,232,232],BLANK=[600,900];
const FX=.11,FY=.1175,FK=640/.22,EK=4200;
const spot=(r,u,v)=>[(r[0]+u*r[2])/SIZE,1-(r[1]+v*r[3])/SIZE];
const onFace=(x,y)=>spot(FACE,clamp((x+FX)/(2*FX),.004,.996),clamp((FY-y)*FK/FACE[3],.004,.996));
const inEye=(x,y)=>spot(EYE,.5+x*EK/EYE[2],.5-y*EK/EYE[3]);
const zig=u=>{const k=abs(u)%2;return k>1?2-k:k};
const inHair=(u,v)=>spot(LOCK,mix(.02,.98,zig(u)),mix(.01,.99,clamp(v)));
const inKnit=(u,v)=>spot(KNIT,mix(.01,.99,zig(u)),mix(.01,.99,zig(v)));
const blank=[BLANK[0]/SIZE,1-BLANK[1]/SIZE];

function paint(){
  return texture(SIZE,SIZE,ctx=>{
    const rnd=seed(17);
    ctx.fillStyle='#fff';ctx.fillRect(0,0,SIZE,SIZE);
    ctx.lineCap=ctx.lineJoin='round';
    const glow=(x,y,rx,ry,color,a,hard=0)=>{
      ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
      const g=ctx.createRadialGradient(0,0,hard,0,0,1);g.addColorStop(0,'rgba('+color+','+a+')');g.addColorStop(.5,'rgba('+color+','+a*.52+')');g.addColorStop(1,'rgba('+color+',0)');
      ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
    };
    // Face, painted flat from the front.
    ctx.save();ctx.beginPath();ctx.rect(...FACE);ctx.clip();
    const X=x=>(x+FX)*FK,Y=y=>(FY-y)*FK,soft=(x,y,rx,ry,c,a)=>glow(X(x),Y(y),rx*FK,ry*FK,c,a);
    ctx.fillStyle='#ffdccb';ctx.fillRect(0,0,FACE[2],FACE[3]);
    soft(0,.055,.075,.05,'255,236,220',.6);
    for(const s of pair){
      soft(s*.1,-.02,.03,.11,'226,146,118',.34);
      soft(s*.06,-.064,.05,.036,'246,136,122',.25);
      // Around the eye: a warm hollow above, a rosy shade below.
      soft(s*(EX-.012),EY+.012,.03,.018,'224,158,136',.2);soft(s*EX,EY-.021,.03,.009,'232,158,146',.16);
      soft(s*(EX-.031),EY-.004,.012,.016,'216,146,124',.18);
      soft(s*.0125,NOSE-.002,.01,.012,'236,150,132',.2);
      soft(s*.0082,NOSE-.0098,.0052,.0034,'172,92,80',.45);
      soft(s*.037,MOUTH+.009,.013,.014,'232,142,126',.2)
    }
    soft(0,NOSE+.001,.016,.013,'246,146,130',.22);soft(0,NOSE+.005,.006,.006,'255,248,240',.4);
    soft(0,NOSE-.0125,.015,.005,'226,150,132',.24);
    soft(0,-.1075,.016,.005,'228,152,134',.22);soft(0,-.123,.016,.012,'255,234,222',.5);
    soft(0,-.139,.07,.016,'208,126,100',.5);
    // Thin fair brows, stroke by stroke.
    const arch=t=>EY+.0296+.0046*sin(PI*pow(t,1.05)*.95)-.0024*t;
    for(const s of pair)for(let k=0;k<3;k++){
      ctx.strokeStyle='rgba(178,140,100,.2)';ctx.lineWidth=[12,8,5][k];ctx.beginPath();
      for(let i=0;i<=14;i++){const t=mix(.03+.03*k,.97-.05*k,i/14);ctx.lineTo(X(s*mix(.028,.081,t)),Y(arch(t)))}
      ctx.stroke()
    }
    for(const s of pair)for(let i=0;i<78;i++){
      const t=(i+rnd())/78,x=mix(.028,.081,t),y=arch(t),w=.0029*pow(sin(PI*mix(.16,.97,t)),.7);
      const o=(rnd()*2-1)*w,l=.0062,rise=mix(.75,-.12,ease(0,.55,t));
      ctx.strokeStyle='rgba('+(rnd()<.5?'156,116,78':'182,142,100')+',.5)';ctx.lineWidth=2.1;
      ctx.beginPath();ctx.moveTo(X(s*x),Y(y+o));ctx.lineTo(X(s*(x+l)),Y(y+o+l*rise*.45));ctx.stroke()
    }
    // The hair throws a little shade on the forehead and temples.
    for(const s of pair){soft(s*.088,.05,.034,.075,'150,92,62',.42);soft(s*.05,.1,.05,.03,'150,92,62',.4)}
    soft(0,.116,.06,.022,'150,92,62',.42);
    ctx.restore();

    // Eye: hazel, amber around the pupil and olive outside.
    ctx.save();ctx.beginPath();ctx.rect(...EYE);ctx.clip();
    ctx.translate(EYE[0]+EYE[2]/2,EYE[1]+EYE[3]/2);
    ctx.fillStyle='#fffaf5';ctx.fillRect(-200,-200,400,400);
    const R=.0178*EK,ring=(r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill()};
    glow(0,0,R*1.22,R*1.22,'120,96,80',.5,.72);
    ring(R,'#3a301a');
    let g=ctx.createRadialGradient(0,R*.12,R*.3,0,0,R*.96);
    g.addColorStop(0,'#98602c');g.addColorStop(.42,'#84592d');g.addColorStop(.74,'#6d5d37');g.addColorStop(1,'#403a22');ring(R*.94,g);
    for(let i=0;i<120;i++){
      const a=rnd()*tau,b=.42+rnd()*.12,c=.62+rnd()*.32;
      ctx.strokeStyle=rnd()<.55?'rgba(226,178,92,.26)':'rgba(52,44,16,.26)';ctx.lineWidth=1.2+rnd()*1.4;
      ctx.beginPath();ctx.moveTo(cos(a)*R*b,sin(a)*R*b);ctx.lineTo(cos(a+.05)*R*c,sin(a+.05)*R*c);ctx.stroke()
    }
    // Light gathers at the bottom of the iris, the lid shades its top.
    ctx.save();ctx.beginPath();ctx.arc(0,0,R*.93,0,7);ctx.clip();
    glow(0,R*.66,R*.74,R*.46,'226,186,112',.5);glow(0,-R*.92,R*1.1,R*.72,'32,20,10',.72);ctx.restore();
    ring(R*.47,'#1a100c');
    ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(R*.33,-R*.36,R*.245,R*.275,.3,0,7);ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.75)';ctx.beginPath();ctx.arc(-R*.36,R*.42,R*.1,0,7);ctx.fill();
    ctx.restore();

    // Milk teeth above, tongue below; the middle may stretch.
    ctx.save();ctx.beginPath();ctx.rect(...TEETH);ctx.clip();ctx.translate(TEETH[0],TEETH[1]);
    ctx.fillStyle='#6e222b';ctx.fillRect(0,0,336,160);
    glow(168,150,120,58,'236,112,116',1,.3);
    const tooth=(x,y,w,h)=>{
      const t=ctx.createLinearGradient(0,y,0,y+h);t.addColorStop(0,'#e6d8cb');t.addColorStop(.4,'#fffaf0');t.addColorStop(1,'#fff6ea');
      ctx.fillStyle=t;ctx.beginPath();const r=11;ctx.moveTo(x,y);ctx.lineTo(x,y+h-r);ctx.quadraticCurveTo(x,y+h,x+r,y+h);ctx.lineTo(x+w-r,y+h);ctx.quadraticCurveTo(x+w,y+h,x+w,y+h-r);ctx.lineTo(x+w,y);ctx.fill()
    };
    [[169,37,58],[210,32,48],[246,30,51],[280,28,42]].forEach(([x,w,h],i)=>{tooth(x+1.5,-4,w,h+(i?0:3));tooth(336-x-w-1.5,-4,w,h)});
    const dark=ctx.createLinearGradient(0,0,0,22);dark.addColorStop(0,'rgba(84,24,30,.75)');dark.addColorStop(1,'rgba(84,24,30,0)');ctx.fillStyle=dark;ctx.fillRect(0,0,336,22);
    ctx.restore();

    // Straight hair: broad soft bands first, single hairs on top.
    ctx.save();ctx.beginPath();ctx.rect(...LOCK);ctx.clip();ctx.translate(LOCK[0],LOCK[1]);
    ctx.fillStyle='#9c7850';ctx.fillRect(0,0,LOCK[2],LOCK[3]);
    const hair=(n,w,colors,a)=>{for(let i=0;i<n;i++){
      const x=rnd()*LOCK[2],y=-40+rnd()*rnd()*300,h=170+rnd()*430,k=(rnd()-.5)*9;
      const t=ctx.createLinearGradient(0,y,0,y+h),c=colors[rnd()*colors.length|0],f=o=>'rgba('+c+','+o+')';
      t.addColorStop(0,f(0));t.addColorStop(.25,f(a));t.addColorStop(.7,f(a));t.addColorStop(1,f(0));
      ctx.strokeStyle=t;ctx.lineWidth=w*(.5+rnd());ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+k,y+h/2,x+k*.4,y+h);ctx.stroke()
    }};
    hair(60,19,['126,94,62','190,152,106','164,126,84'],.26);
    hair(200,4,['124,92,60','200,162,112','172,134,90','142,107,70'],.3);
    hair(420,1.3,['112,82,53','220,184,132','204,166,116'],.36);
    ctx.restore();

    // Knitting: rows of plump little V's, tinted by the vertices.
    ctx.save();ctx.beginPath();ctx.rect(...KNIT);ctx.clip();ctx.translate(KNIT[0],KNIT[1]);
    ctx.fillStyle='#8c8c8c';ctx.fillRect(0,0,232,232);
    for(let j=-1;j<11;j++)for(let i=0;i<8;i++)for(const s of pair){
      const x=i*29+14.5,y=j*23.2,tint=['238,238,226','214,226,190','250,246,214','206,218,196'][rnd()*4|0];
      ctx.lineWidth=11;ctx.strokeStyle='rgba(70,76,60,.75)';ctx.beginPath();ctx.moveTo(x+s*11,y);ctx.quadraticCurveTo(x+s*8,y+15,x+s*3,y+25);ctx.stroke();
      ctx.lineWidth=8;ctx.strokeStyle='rgb('+tint+')';ctx.stroke();
      ctx.lineWidth=2;ctx.strokeStyle='rgba(255,255,255,.4)';ctx.stroke()
    }
    ctx.restore();
    ctx.fillStyle='#fff';ctx.fillRect(BLANK[0]-24,BLANK[1]-24,48,48)
  })
}
// Hair ends in fine tips of different length. A separate mask keeps the colour
// under the cut, a cleared canvas would leave a dark fringe.
function tips(){
  const map=texture(SIZE/2,SIZE/2,ctx=>{
    const rnd=seed(5);
    ctx.fillStyle='#fff';ctx.fillRect(0,0,SIZE,SIZE);ctx.scale(.5,.5);
    ctx.beginPath();ctx.rect(LOCK[0],LOCK[1],LOCK[2]+40,LOCK[3]+40);ctx.clip();
    const end=LOCK[1]+LOCK[3];ctx.fillStyle='#000';ctx.fillRect(LOCK[0],end-82,LOCK[2]+40,130);
    ctx.fillStyle='#fff';
    for(let x=LOCK[0]-4;x<LOCK[0]+LOCK[2]+4;x+=2.6){
      const w=4+rnd()*7,h=82*(.2+.8*pow(rnd(),.8));
      ctx.beginPath();ctx.moveTo(x-w/2,end-90);ctx.quadraticCurveTo(x-w*.45,end-82+h*.5,x+(rnd()-.5)*5,end-82+h);ctx.quadraticCurveTo(x+w*.45,end-82+h*.5,x+w/2,end-90);ctx.fill()
    }
  });
  map.colorSpace=T.NoColorSpace;return map
}
// Fleece for the summer, a merry patchwork for the winter. Both repeat.
function fabric(winter){
  const n=winter?512:256,map=texture(n,n,ctx=>{
    const rnd=seed(29);
    if(!winter){
      ctx.fillStyle='#f3f3f3';ctx.fillRect(0,0,n,n);
      for(let i=0;i<5200;i++){
        const x=rnd()*n,y=rnd()*n,l=2+rnd()*4;ctx.fillStyle=rnd()<.5?'rgba(255,255,255,.5)':'rgba(150,170,172,.2)';
        for(const dx of [0,-n])ctx.fillRect(x+dx,y,1.4,l)
      }
      ctx.fillStyle='#fcfcfc';ctx.fillRect(0,0,6,6);return
    }
    const c=64,navy='#27408f',white='#fbf8f7',black='#1b1a22',sky='#86a8ea',pink='#f6bdd6',hot='#dc2f7c',lime='#a4db78',sun='#f8dc7c';
    const plan=['wnbsnwkh','nkwpbnws','swnhwbpw','bnkwsnwg','wpwnbkhn','nwhbwpnk','kbwsnwbw','pwkwkbgb'];
    const tone={w:white,n:navy,b:black,s:sky,k:pink,h:hot,g:lime,p:pink};
    const flower=(x,y,r,a,b,k=5)=>{
      ctx.fillStyle=a;for(let i=0;i<k;i++){const q=i/k*tau+.3;ctx.beginPath();ctx.arc(x+cos(q)*r*.62,y+sin(q)*r*.62,r*.44,0,7);ctx.fill()}
      ctx.fillStyle=b;ctx.beginPath();ctx.arc(x,y,r*.34,0,7);ctx.fill()
    };
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const x=i*c,y=j*c,k=plan[j][i],u=x+c/2,v=y+c/2,kind=(i*5+j*3)%8;
      ctx.fillStyle=tone[k];ctx.fillRect(x,y,c,c);
      if(!i&&!j)continue;
      if(kind===1||kind===6&&k!=='w')flower(u,v,27,k==='w'?hot:k==='n'?sun:k==='b'?lime:white,k==='w'?sun:hot);
      else if(kind===3){for(let q=0;q<9;q++){ctx.fillStyle=k==='h'||k==='n'||k==='b'?white:hot;ctx.beginPath();ctx.arc(x+13+q%3*19,y+13+(q/3|0)*19,4.6,0,7);ctx.fill()}}
      else if(kind===4&&k!=='s'){ctx.strokeStyle=k==='w'?navy:sky;ctx.lineWidth=5;for(const r of [24,14])ctx.strokeRect(u-r,v-r,r*2,r*2)}
      else if(kind===5){
        ctx.fillStyle=k==='h'||k==='k'||k==='p'?white:hot;ctx.beginPath();ctx.moveTo(u,v+20);ctx.bezierCurveTo(u-36,v-6,u-17,v-29,u,v-9);ctx.bezierCurveTo(u+17,v-29,u+36,v-6,u,v+20);ctx.fill()
      }else if(kind===7&&k!=='w')flower(u,v,20,sun,white,6)
    }
  });
  map.wrapS=map.wrapT=T.RepeatWrapping;return map
}
const plainCloth={summer:[.008,.992],winter:[.06,.94]};

// ---- trunk profile, shared by the clothes and by the hair lying on them
const HOODIE=[[-.07,.09,.08],[-.099,.108,.096],[-.094,.1145,.1025],[-.062,.1155,.1035],[-.056,.119,.107],[-.026,.126,.113],[.045,.122,.107],[.11,.116,.1],[.17,.111,.093],[.215,.107,.086],[.25,.096,.077],[.276,.076,.065],[.296,.055,.053],[.308,.042,.043],[.308,0,0]];
const JACKET=[[-.1,.1,.09],[-.12,.123,.111],[-.113,.131,.117],[-.06,.129,.115],[0,.126,.112],[.07,.122,.107],[.14,.118,.101],[.205,.113,.094],[.248,.1,.085],[.275,.081,.073],[.292,.067,.065],[.315,.063,.063],[.327,.059,.058],[.322,.052,.051],[.3,.05,.05],[.3,0,0]];
function outline(winter){
  const rings=(winter?JACKET:HOODIE).filter(r=>r[1]>.04).slice(1,winter?-3:-1);
  const rx=curve(rings.map(r=>[r[0],r[1]])),rz=curve(rings.map(r=>[r[0],r[2]]));
  // The lowered hood makes a soft hump under the hair.
  const hump=(x,y)=>winter?.004*bell(y-.3,.05):.05*bell(y-.235,.062)*sqrt(max(0,1-pow(x/.12,2)));
  const wall=(x,y)=>{const k=x/rx(y);return rz(y)*sqrt(max(.04,1-k*k))};
  return {back:(x,y)=>-wall(x,y)-hump(x,y),hang:(x,y)=>-wall(x,y)-hump(x,y<.235?mix(.235,y,.42):y),front:(x,y)=>wall(x,y)+(winter?.004:.026*bell(y-.256,.055))}
}

// ---- hair ------------------------------------------------------------
// A strand is named by its side, by the angle `phi` from the face to the nape
// and by `l`: −1 at the parting, 0 behind the ear, then metres of free fall.
const SEG=.083,NODES=6,FORE_EDGE=1.12,EAR=1.46,PART=-.08;
const crown=curve([[.4,.78],[1.05,.84],[1.5,1.18],[2.1,1.62],[PI,1.92]]);
const D0=V(),D1=V(),DN=V();
function scalp(d,lift,out,n=DN){
  skull(d.y*TOP,atan2(d.x,d.z),out);
  n.set(out.x/(WIDE*WIDE),out.y/(TOP*TOP),(out.z-km(d.y))/.0105).normalize();
  return out.addScaledVector(n,lift)
}
function strand(body,s,phi,l,lift,out,free=false){
  const t=min(1,1+l),el=mix(-.06,-.2,ease(1.2,2.6,phi)),q=crown(phi);
  D0.set(PART,sin(q),cos(q)).normalize();D1.set(s*sin(phi)*cos(el),sin(el),cos(phi)*cos(el));
  const w=acos(clamp(D0.dot(D1),-1,1)),k=sin(w)||1;
  D0.multiplyScalar(sin((1-t)*w)/k).addScaledVector(D1,sin(t*w)/k);
  // The last part of the way runs straight down, or there would be a corner.
  const v=ease(free?.64:.42,1,t),low=el+(1-t)*1.25;
  D0.lerp(D1.set(s*sin(phi)*cos(low),sin(low),cos(phi)*cos(low)),v).normalize();
  scalp(D0,lift*mix(.82,1,ease(0,.2,t)),out);
  if(l<=0)return out;
  // The fall is planned on the trunk and brought back to the size of the head.
  const y=out.y-l,yt=min(y*BIG+NECK+HEAD,.27);
  let x,z,f;
  if(phi<EAR){
    const g=clamp((phi-FORE_EDGE)/(EAR-FORE_EDGE),-.6,1.2);
    x=s*(mix(.07,.094,g)+.008*sin(l*17));z=body.front(x,yt)+.015+lift*.8;f=ease(0,.2,l)
  }else{
    x=s*(.07+.012*ease(.16,.38,l))*pow((PI-phi)/(PI-EAR),.9);z=body.hang(x,yt)-.012-lift*.8;f=ease(-.02,.24,l)
  }
  out.set(mix(out.x,x/BIG,f),y,mix(out.z,z/BIG,f));return out
}
function makeHair(winter,body,material){
  const c=clay(blank),rnd=seed(41),hang=[],above=[],honey=new T.Color(1.04,1.03,1.13);
  // A band of light lies around the head, as on any straight silky hair.
  const gloss=(l,phi)=>l<0?mix(.8,1,ease(-1,-.86,l))*(1+(.4+.1*sin(phi*23))*bell(l+.54,.14)):mix(1,.93,ease(0,.12,l))+.16*ease(.14,.36,l);
  const locks=(list)=>{for(const v of list)lock(...v)};
  const grid=(n,m,place,tint,uvs)=>{
    // `place` answers [side, phi, l, lift] for a corner of the grid.
    const memo=[];
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++)memo.push(place(i,j));
    const g=c.sheet(honey,n,m,(i,j,p)=>{
      const [s,phi,l,lift,free]=memo[i*(m+1)+j];strand(body,s,phi,l,lift,p,free);
      return tint(i,j,l,phi)
    },{uv:uvs});
    // Which guide moves a vertex: 0–4 across the back, 5 and 6 beside the face.
    // `above`: the vertex higher up on the same hair.
    const first=hang.length,rows=memo.length/(m+1),begin=memo.findIndex(q=>q[2]>0);let same=begin%(m+1)===0;
    memo.forEach(([s,phi,l],k)=>{if(l>0){const n=hang.length-first;above.push(same&&n>m&&rows>1?hang.length-m-1:-1)}if(l>0)hang.push([g.base+k,phi<EAR?(s<0?5:6):2+s*2*(PI-phi)/(PI-EAR),min(l/SEG,NODES-1)])});
    return g
  };
  const steps=[-1,-.955,-.89,-.8,-.7,-.59,-.47,-.36,-.26,-.17,-.08,0];
  const fall=[.13,.28,.42,.56,.7,.83,.92,1];
  const at=(i,len)=>i<12?steps[i]:fall[i-12]*len;
  // The smooth sheet over the back, uneven at the ends.
  const m=46,ends=[];for(let j=0;j<=m;j++)ends.push(.008*sin(j*.61)+.004*sin(j*1.3+1));
  grid(19,m,(i,j)=>{
    const q=j/m*2-1,s=q<0?-1:1,phi=PI-abs(q)*(PI-EAR-.001),len=.385-.045*q*q*q*q+ends[j]*(i>17?1:0);
    return [s,phi,at(i,len),mix(.0105,.0075,ease(.6,1,abs(q)))]
  },(i,j,l,phi)=>gloss(l,phi)*(1-.03*(j%3)),(i,j)=>inHair(j/m*3,i/19));
  // Two curtains beside the face.
  for(const s of pair){
    const k=9,tips=[];for(let j=0;j<=k;j++)tips.push(.005*sin(j*1.1+s));
    grid(19,k,(i,j)=>{
      const f=s<0?j/k:1-j/k,phi=mix(FORE_EDGE,EAR-.001,f),len=.27-.05*pow(abs(f*2-1),3)+(i>17?tips[j]:0);
      return [s,phi,at(i,len),mix(.0035,.0075,ease(0,.3,f))]
    },(i,j,l,phi)=>gloss(l,phi)*(1-.03*(j%2)),(i,j)=>inHair(.7*s+j/k*.8,i/19))
  }
  // Separate locks: convex, narrower towards the tip, laid like shingles.
  function lock(s,phi,wide,lift,len,shade,from=-1,free=false){
    const n=14,w=4,u0=rnd()*2;
    grid(n,w,(i,j)=>{
      const t=i/n,x=(s<0?1:-1)*(j/w*2-1);
      const l=len>0?(t<.5?mix(from,0,t*2):len*(t*2-1)):mix(from,len,t);
      const k=wide*pow(sin(PI*mix(.2,.93,t)),.62);
      return [s,phi+x*k,i===n?l-(len>0?.012:.03)*x*x:l,free?lift+.0022*(1-x*x):lift+.0068*(1-x*x)-.0045,free]
    },(i,j,l,ph)=>shade*gloss(l,ph)*(j===0||j===w?.93:1),(i,j)=>inHair(u0+j/w*.22,i/n))
  }
  const thick=[
    [-1,2.95,.17,.0125,.36,1.05],[1,2.9,.16,.013,.375,.96],[-1,2.55,.15,.013,.37,.95],[1,2.5,.16,.0125,.35,1.07],
    [-1,2.2,.16,.012,.345,1.06],[1,2.12,.15,.0125,.36,.96],[-1,1.86,.13,.011,.35,.97],[1,1.8,.13,.0105,.33,1.05],
    [-1,1.6,.08,.009,.3,1.05],[1,1.58,.07,.0095,.32,.97],
    [-1,1.36,.09,.0085,.25,.97],[1,1.38,.08,.0085,.24,1.05],
    // Long thin strands framing the forehead and the cheeks.
    [-1,1.17,.06,.0075,.27,1.1],[1,1.18,.065,.0075,.262,1.08]
  ];
  // The hat hides most of them.
  locks(winter?thick.filter((v,i)=>i<2||i>5):thick);
  if(!winter)locks([[-1,.72,.024,.0028,-.06,1.14,-.98,true],[-1,1.0,.05,.0055,.12,1.1,-1,true],[1,.98,.05,.0055,.09,1.1,-1,true]]);
  const plain=hang.length;
  if(winter)for(const s of pair){
    // Two knitted strings with tassels swing together with the hair.
    const line=[];for(let i=0;i<=9;i++){const l=.085+i/9*.235;line.push(V(s*mix(.079,.042,ease(0,.6,i/9)),-.012-l,mix(.036,body.front(.04,min(.27,NECK+HEAD-.012-l))+.012,ease(0,.55,i/9))))}
    const add=g=>{for(let i=0;i<=g.n;i++)for(let j=0;j<=g.m;j++)hang.push([g.base+i*(g.m+1)+j,s<0?5:6,(.085+min(1,g.a+i/g.n*g.b)*.235)/SEG])};
    const a=c.cord(FROG,line,t=>.0066+.0016*sin(t*44),{n:27,sides:6,uv:(u,t)=>inKnit(u*2,t*3)});a.a=0;a.b=1;add(a);
    const e=line[9],b=c.loft(0x6d9a4a,[[0,0,0],[.002,.013,.013],[.026,.0115,.0115],[.036,.006,.006],[.04,0,0]].map(r=>[e.y-.03+r[0],r[1],r[2],e.z,e.x]),{sides:8,steps:1,tune:(p,q)=>.85+.25*cos(q*4)});b.a=1;b.b=0;add(b)
  }
  const mesh=c.mesh(material,'Hair');mesh.geometry.boundingSphere=new T.Sphere(V(0,-.1,0),.75);
  // Resting nodes of the seven guides.
  const guides=[-2,-1,0,1,2,5,6].map(k=>{
    const front=k>2,s=front?(k===5?-1:1):k<0?-1:1,phi=front?1.24:PI-abs(k)/2*(PI-EAR-.001),nodes=[];
    for(let i=0;i<NODES;i++)nodes.push(strand(body,s,phi,i*SEG+1e-4,.011,V()));
    return {front,nodes}
  });
  return {mesh,guides,hang:new Float32Array([].concat(...hang)),above,count:hang.length,strings:plain*3}
}

// ---- the head itself -------------------------------------------------
function buildHead(winter){
  const c=clay(blank),q=V();
  const rows=[-.1375,-.1366,-.1335,-.129,-.1235];
  for(let y=-.1175;y<.034;y+=.0053)rows.push(y);
  rows.push(.044,.06,.08,.102,.122,.135,.1375);
  const M=54;
  c.sheet(0xffffff,rows.length-1,M,(i,j,p,col)=>{
    const u=j/M*2-1;skull(rows[i],1.78*(.42*u+.58*u*u*u),p);col.copy(MILK)
  },{uv:(i,j,p)=>onFace(p.x,p.y)});
  // The back of the head only shows between moving strands.
  c.sheet(0x6f5338,14,12,(i,j,p,col)=>{
    const y=-TOP*cos(i/14*PI);skull(y,mix(1.76,tau-1.76,j/12),p);col.lerp(tone.set(SHADE).multiply(MILK),ease(-.052,-.078,y))
  });
  for(const s of pair){
    c.egg(SKIN,s*.0965,-.012,-.012,.011,.024,.0165,{seg:10,rot:[0,s*.35,s*-.1]});
    c.egg(0xf2ab93,s*.1035,-.011,-.008,.0055,.015,.009,{seg:8,rot:[0,s*.35,s*-.1]});
    // Tiny golden hoops.
    const hoop=[];for(let i=0;i<10;i++){const a=i/10*tau;hoop.push(V(s*.1035+cos(a)*.002,-.043+sin(a)*.0072,-.006+cos(a)*.0072))}
    c.cord(0xffcf62,hoop,.0017,{n:12,sides:5,closed:true,up:V(1,0,0)})
  }
  if(!winter)return c;

  // The frog hat: chunky knitting down to the brows, with long ear flaps.
  const rim=curve([[0,.066],[.45,.057],[.85,.03],[1.08,-.022],[1.3,-.094],[1.5,-.108],[1.75,-.098],[2.3,-.076],[PI,-.07]]);
  const d=V(),wool=(phi,k,lift,out)=>{
    const a=abs(turn(0,phi)),o=acos(clamp(rim(a)/TOP,-1,1))*k;
    d.set(sin(o)*sin(phi),cos(o),sin(o)*cos(phi));return scalp(d,lift,out)
  };
  c.sheet(FROG,16,60,(i,j,p,col)=>{
    const t=i/16,a=j/60*tau;wool(a,t,mix(.0235,.0125,ease(.35,1,t))+.0115*ease(.9,1.9,abs(turn(0,a)))*t+.0008*cos(a*24),p);
    return .82+.3*(.5+.5*sin(i*2.1+sin(j*.7)*1.3))*(.6+.4*sin(j*1.7+i))
  },{uv:(i,j)=>inKnit(j/60*6,i/16*2),flip:true,wrap:true});
  const edge=[];for(let i=0;i<40;i++)edge.push(wool(i/40*tau,1,.0115+.0105*ease(.9,1.9,abs(turn(0,i/40*tau))),V()).clone());
  c.cord(0x7d9a4c,edge,.0088,{n:60,sides:6,closed:true,tune:(p,t)=>.9+.16*cos(t*tau*30),uv:(u,t)=>inKnit(u*2,t*12)});
  for(const s of pair){
    const at=scalp(d.set(s*.62,.92,.36).normalize(),.024,V()),spin=[-.2,s*.34,0];
    c.egg(FROG,at.x,at.y,at.z-.006,.0315,.0315,.0215,{seg:16,rows:8,rot:spin});
    q.set(0,0,1).applyEuler(new T.Euler(...spin));
    const disc=(color,r,lift,h,k=0)=>c.egg(color,at.x+q.x*lift+k,at.y+q.y*lift+k,at.z-.006+q.z*lift,r,r,h,{seg:16,rows:2,half:true,rot:spin});
    disc(0x1e2319,.0268,.0135,.0105);disc(0xfdfaf0,.0215,.0208,.005);disc(0x15161a,.0125,.0252,.0026);disc(0xffffff,.0036,.0272,.0012,.0038)
  }
  return c
}

// ---- eyes and mouth: small grids that are computed anew when she blinks
const HALF=.0294;
const upper=t=>mix(-.0036,.0012,t)+.0194*pow(sin(PI*pow(t,.9)),.72);
const lower=t=>mix(-.0036,.0012,t)-.0156*pow(sin(PI*pow(t,1.12)),.8);
// `arc` bends a closed eye upwards, as laughing eyes are, `wide` opens it in surprise.
const MOOD={blink:0,joy:0,open:0,gx:0,gy:0,arc:0,wide:0,grin:0,wink:0};
const eyeball=(x,y)=>{
  const u=abs(x)-EX;
  return face(x,y)+.0012+.0056*sqrt(max(0,1-pow(u/.036,2)-pow((y-EY)/.026,2)))
};
function opening(t,s){
  // The upper lid travels, the lower one only helps; a smile lifts it.
  let u=upper(t),l=lower(t);const wink=s>0?MOOD.wink:0,k=max(MOOD.blink,wink),arc=sin(PI*t),h=max(MOOD.arc,wink),g=MOOD.wide;
  if(g){u+=.0062*g*arc;l-=.0028*g*arc}
  let low=l+arc*(.0014+.005*MOOD.joy+.0016*k);
  // First the cheek lifts the lower lid, then the upper one comes to meet it.
  if(h)low+=(mix(-.0046,.0002,t)+.0098*pow(arc,.8)-low)*h*(.42+.58*k);
  const up=mix(u-arc*.0022*MOOD.joy,mix(low,u,.02),k);
  return [up,min(low,up)]
}
function makeFace(material){
  const c=clay(blank),M=14,n0=V();
  const seam=(g,row,point)=>{g.rim=set=>{for(let j=0;j<=g.m;j++){const [x,y]=point(j);set(row,j,faceNormal(x,y,n0))}}};
  for(const s of pair){
    // Columns run in the same direction on both sides, so faces look outward.
    const T0=j=>s>0?j/M:1-j/M,X=t=>s*(EX+mix(-HALF,HALF,t));
    c.sheet(new T.Color(1.2,1.08,1.16),6,M,(i,j,p)=>{
      const t=T0(j),[u,l]=opening(t,s),k=i/6,y=EY+mix(l,u,k);
      p.set(X(t),y,eyeball(X(t),y));
      // The lid throws a shadow on the eyeball, the corners are rosy.
      return mix(1.04,.8,ease(.62,1,k))*mix(.9,1,ease(0,.16,min(t,1-t)))
    },{uv:(i,j,p)=>inEye(p.x-s*(EX-.0012)-MOOD.gx,p.y-EY-.0014-MOOD.gy),live:true});
    // Upper lid from its edge to the fold, then the lower one.
    const fold=t=>[s*(EX+mix(-HALF,HALF,t)*1.12+(t-.5)*.003),EY+upper(t)+.0035+.0058*pow(sin(PI*t),.6)];
    const lid=c.sheet(0xffffff,4,M,(i,j,p,col)=>{
      const t=T0(j),k=i/4,[u]=opening(t,s),[fx,fy]=fold(t),x=mix(X(t),fx,k),y=mix(EY+u-.0004,fy,k);
      p.set(x,y,mix(max(eyeball(X(t),EY+u)+.0016,face(x,y)+.001),face(x,y)+.0005,ease(0,1,k)));
      col.copy(MILK).lerp(tone.set(0xf6c8b2),.4*(1-k))
    },{uv:(i,j)=>{const [x,y]=fold(T0(j));return onFace(x,y+(i-4)*.0009)}});
    seam(lid,4,j=>fold(T0(j)));
    const sill=t=>[s*(EX+mix(-HALF,HALF,t)*1.08),EY+lower(t)-.0052*pow(sin(PI*t),.5)-.0008];
    const bag=c.sheet(0xffffff,3,M,(i,j,p,col)=>{
      const t=T0(j),k=i/3,[,l]=opening(t,s),[fx,fy]=sill(t),x=mix(fx,X(t),k),y=mix(fy,EY+l+.0004,k);
      p.set(x,y,mix(face(x,y)+.0005,max(eyeball(X(t),EY+l)+.0012,face(x,y)+.001),ease(0,1,k)));
      col.copy(MILK).lerp(tone.set(0xf6b8a8),.45*k*k)
    },{uv:(i,j)=>{const [x,y]=sill(T0(j));return onFace(x,y)}});
    seam(bag,0,j=>sill(T0(j)));
    // Lash line, thicker to the outside, with a little wing.
    const line=t=>{const k=min(1,t),[u]=opening(k,s),o=max(0,t-1),y=EY+u-.0003+o*mix(.03,-.01,MOOD.blink);return [s*(EX+mix(-HALF,HALF,t)),y,eyeball(X(k),EY+u)+.0022-o*.03]};
    c.sheet(0x4a3026,2,M+1,(i,j,p)=>{
      const t=(s>0?j:M+1-j)/M,a=line(t),w=.0027*pow(clamp(min(t*3.2+.12,(1.075-t)*9)),.8)*mix(.55,1.12,clamp(t))*(1+.8*MOOD.arc);
      p.set(a[0],a[1]+w*(i/2-.22),a[2]+(i===1?.0011:0))
    });
    // A few soft lashes grow out of its outer end.
    for(const [t,l,a] of [[.82,.004,.8],[.91,.005,.56],[.985,.0056,.32]]){
      c.sheet(0x4a3026,3,2,(i,j,p)=>{
        const b=line(t),e=line(t-.05),k=i/3,q=mix(a,-.4,MOOD.blink)+k*.3,w=.0021*(1-k)*(j-1),n=hypot(b[0]-e[0],b[1]-e[1])||1;
        p.set(b[0]+s*cos(q)*l*k+(b[0]-e[0])/n*w,b[1]+.0006+sin(q)*l*k+(b[1]-e[1])/n*w,b[2]+.0008+.0034*k*(1-.5*k))
      },{flip:s<0})
    }
  }
  // Mouth. Lips are modelled, the inside is painted and stretches.
  const W=18,lip=j=>{
    const t=j/W*2-1,e=1-t*t,o=MOOD.open,sm=mix(.72,1,max(MOOD.joy,o*.6))+.22*MOOD.grin;
    const mid=MOUTH+.0118*sm*t*t-.001*sm,bow=.0008*bell(abs(t)-.24,.16)-.0008*bell(t,.1);
    const top=mid+.0016*o*e,low=mid-(.0006+.0255*o)*pow(e,.66);
    return {t,x:t*(.0268+.004*sm+.0008*o+.0028*MOOD.grin),top,low,up:top+.0036*pow(e,.7)+bow*2*e+.0003,down:low-.0069*pow(e,.72)-.0002}
  };
  c.sheet(new T.Color(1.2,1.1,1.14),5,W,(i,j,p)=>{
    const m=lip(j),y=mix(m.low,m.top,i/5);p.set(m.x,y,face(m.x,y)+.0014)
  },{uv:(i,j,p)=>{
    const m=lip(j),a=m.top-p.y,b=p.y-m.low,gap=m.top-m.low;
    return spot(TEETH,.5+m.x/.076,a<gap*.72?min(.62,a/.019):1-min(.38,b/.016))
  },live:true});
  const up=c.sheet(0xffffff,3,W,(i,j,p,col)=>{
    const m=lip(j),k=i/3,y=mix(m.top-.0004,m.up,k);p.set(m.x,y,face(m.x,y)+[.0018,.0033,.0026,.0004][i]);
    col.set([0xd98d86,0xf0ab9f,0xf4b5a7,0xfbd0c0][i]).multiply(MILK)
  },{});
  seam(up,3,j=>{const m=lip(j);return [m.x,m.up]});
  const down=c.sheet(0xffffff,4,W,(i,j,p,col)=>{
    const m=lip(j),k=i/4,y=mix(m.down,m.low+.0004,k);p.set(m.x,y,face(m.x,y)+[.0004,.0026,.0041,.0037,.0018][i]);
    col.set([0xf8c6b6,0xf0a99c,0xf0a399,0xec9d95,0xd88b84][i]);
    if(i===2)col.lerp(tone.set(0xffd8ce),.5*bell(abs(m.t)-.28,.22));col.multiply(MILK)
  },{});
  seam(down,0,j=>{const m=lip(j);return [m.x,m.down]});
  const mesh=c.mesh(material,'Face');
  for(const k of ['position','normal','uv'])mesh.geometry.attributes[k].usage=T.DynamicDrawUsage;
  mesh.geometry.boundingSphere=new T.Sphere(V(0,-.03,.08),.15);
  const {position,normal,uv}=mesh.geometry.attributes,p=V();
  return {mesh,redraw(){
    for(const g of c.grids){
      shape(g,position.array,normal.array);
      if(g.live)for(let i=0;i<=g.n;i++)for(let j=0;j<=g.m;j++){const o=g.base+i*(g.m+1)+j,t=g.uv(i,j,p.fromArray(position.array,o*3));uv.array[o*2]=t[0];uv.array[o*2+1]=t[1]}
    }
    position.needsUpdate=normal.needsUpdate=uv.needsUpdate=true
  }}
}

// ---- body ------------------------------------------------------------
const RIBS=(n,k=.035)=>(p,a)=>{const w=cos(a*n);p.x*=1+k*.35*w;p.z*=1+k*.35*w;return 1+k*2.6*w};
function buildTrunk(winter,body){
  const c=clay(plainCloth[winter?'winter':'summer']);
  const trouser=winter?GREY:MINT,melange=winter?undefined:[3,8];
  c.mark('skirt',()=>{
    // Hips first, then the hem that hides where the legs begin.
    c.loft(trouser,[[-.088,0,0],[-.086,.05,.055],[-.074,.086,.08],[-.05,.101,.09],[-.02,.102,.09],[.02,.095,.085],[.03,0,0]],{sides:20,steps:1,uv:melange});
    const rings=(winter?JACKET:HOODIE).slice(0,winter?5:6);
    if(winter){
      c.loft(0xffffff,rings,{sides:36,steps:2,uv:[3,3.85],tune(p,a,t,col){
        if(t<.3)col.set(0x6f93dc);const f=cos(a*7+.6)*clamp((.02-p.y)/.13);p.x*=1+.018*f;p.z*=1+.018*f;return t<.12?.5:.95+.07*f
      }});
      // The sky-blue zip bends together with the hem.
      const front=[[-.113,.1235],[-.06,.1225],[0,.121],[.08,.116],[.16,.111],[.205,.1],[.248,.0905],[.275,.0785],[.3,.0695],[.322,.064]].map(([y,z])=>V(0,y,z+.0005));
      c.cord(0x86a8ea,front,.0095,{n:18,sides:6,flat:.3,up:V(0,0,1)});
      c.cord(0xf7f4ff,front.map(v=>v.clone().add(V(0,0,.0022))),.003,{n:18,sides:4,up:V(0,0,1)});
    }else c.loft(MINT,rings,{sides:44,steps:1,uv:[6,8],tune(p,a,t,col){
      if(t<.1)return .5;
      if(p.y<-.059){col.set(RIB);return RIBS(22)(p,a)}
      const f=cos(a*9+.5)*clamp((.02-p.y)/.06);p.x*=1+.02*f;p.z*=1+.02*f;return .97+.06*f
    }})
  });
  if(!winter){
    c.loft(MINT,HOODIE.slice(5),{sides:36,steps:2,uv:[6,8],tune(p,a,t){
      // Loose fleece: slow folds from the armpits to the belly.
      const f=sin(a*3+p.y*26)*cos(a*2-p.y*17)*clamp((.27-p.y)*6)*clamp((p.y+.02)*14);
      p.x*=1+.02*f;p.z*=1+.026*f;
      // The hood shades the back below it.
      return .985+.055*f-.2*ease(0,-.05,p.z)*ease(.105,.05,abs(p.x))*bell(p.y-.165,.04)
    }});
    // The hood lies on the back: a thick crescent with a sagging pouch.
    const N=30,ring=i=>{
      const a=mix(-PI*.985,PI*.985,i/N),b=(1+cos(a))/2,end=ease(0,.09,i/N)*ease(0,.09,1-i/N),w=mix(.35,1,end)*mix(.0125,.038,pow(b,1.3)),h=mix(.4,1,end)*mix(.0175,.076,pow(b,1.25));
      return {a,b,w,h,x:sin(a)*(.052+.058*sin(PI*pow(b,.8))),y:mix(.246,.25,b)+.03*sin(PI*pow(b,.62)),z:-cos(a)*mix(.07,.058,min(1,b*2))-.022*b*b+.009*(1-b)}
    };
    c.sheet(MINT,12,N,(i,j,p)=>{
      const r=ring(j),t=i/12*tau,o=cos(t),u=sin(t),n=hypot(r.x,r.z)||1;
      // Outside it bulges and hangs, inside a dark fold runs along the edge.
      const f=.0022*sin(r.a*11)*r.b*max(0,o);
      const out=r.w*(o>0?o*(1.05-.25*u*r.b):o*.8)+f;
      const shut=o<-.2&&u>-.5;p.set(r.x*(1+out/n),r.y+u*r.h*(u>0?.72:1)-.012*r.b*max(0,o),r.z*(1+out/n));
      return (shut?.8:1)*(1-.22*max(0,-u))*(1+.05*sin(r.a*11)*r.b)
    },{uv:(i,j)=>[j/N*3,i/12],flip:true});
    // Seam along the middle of the hood.
    const seamAt=t=>{const r=ring(N/2),o=cos(t),u=sin(t);return V(0,r.y+u*r.h*(u>0?.72:1)-.012*max(0,o),r.z-(r.w*o*(1.05-.25*u)+.0012))};
    c.cord(0x8fc0be,[1.2,.7,.2,-.3,-.8,-1.2].map(seamAt),.0022,{n:10,sides:4,up:V(1,0,0)});
    // A small paw on the chest.
    const print=(x,y,rx,ry,roll=0)=>{c.egg(0xfdf6ee,x,y,body.front(x,y)-.0032,rx,ry,.0052,{seg:12,rows:3,half:true,rot:[-.05,x*4.2,roll]})};
    print(.0,.123,.0165,.0132);for(const [x,y,r,o] of [[-.0205,.1385,.0062,.4],[-.0076,.147,.0068,.12],[.0076,.147,.0068,-.12],[.0205,.1385,.0062,-.4]])print(x,y,r,r*1.3,o);
    c.mark('throat',()=>c.loft(SKIN,[[.27,.03,.03],[.3,.029,.029],[.35,.0285,.0285],[.42,.032,.032]].map(r=>[...r,-.008]),{sides:14,steps:1,tune:(p,a,t)=>mix(.82,.93,t)}))
  }else{
    c.loft(0xffffff,JACKET.slice(4),{sides:36,steps:2,uv:[3,3.85],tune(p,a,t,col){
      if(p.y>.3115&&t>.72&&p.x*p.x+p.z*p.z<.0036)col.set(0x86a8ea);
      const f=sin(a*3+p.y*24)*cos(a*2-p.y*15)*clamp((.28-p.y)*6);p.x*=1+.018*f;p.z*=1+.022*f;return .97+.05*f
    }});
    c.egg(0xdc2f7c,0,.24,.0985,.005,.012,.004,{seg:8});
    for(const s of pair)c.cord(0x86a8ea,[[.06,.04],[.074,.008],[.087,-.024]].map(([x,y])=>V(s*x,y,body.front(x,y)-.0035)),.0042,{n:4,sides:5,up:V(0,0,1)});
    c.mark('throat',()=>c.loft(SKIN,[[.28,.032,.032],[.38,.032,.032],[.43,.034,.034]].map(r=>[...r,-.008]),{sides:12,steps:1,tune:()=>.86}))
  }
  return c
}

// Limbs meet in half balls of one radius around the joint, so a bend shows no step.
const ball=(at,h,r,rz=r)=>[1,.92,.71,.38,0].map(k=>[at+h*k,r*sqrt(1-k*k),rz*sqrt(1-k*k)]);
// The wrist: where a hand begins, just inside the cuff.
const CUFF=-FORE-.010,MITTEN=new T.Color(0xf49dbd),DEEP=new T.Color(0xdb7aa2),ROSE=new T.Color(0xe98f7c).multiply(MILK);
function buildArm(s,winter){
  const base=plainCloth[winter?'winter':'summer'],up=clay(base),fore=clay(base);
  const cloth=winter?0xffffff:MINT,tile=winter?[1,3.4]:[2.5,8];
  const crease=(at,k)=>(p,a,t)=>{const f=sin((p.y-at)*150+cos(a)*1.4)*bell(p.y-at,.032);p.x*=1+k*f;p.z*=1+k*f;return 1+.05*f};
  up.loft(cloth,[...ball(-ARM,-.0465,.0465).map(r=>[-ARM+(r[0]+ARM)*.88,r[1],r[2]]),[-ARM+.03,.0465,.0465],[-ARM*.5,.0485,.049],[-.04,.051,.053],[.0,.0495,.053],[.024,.041,.045],[.04,.023,.027],[.046,0,0]].map(r=>[r[0],r[1]*.88,r[2]*.88]),{sides:16,steps:2,uv:tile});
  fore.loft(cloth,[[-FORE+.012,.03,.03],[-FORE+.018,.0385,.0385],[-FORE+.034,.0435,.0435],[-.07,.0465,.0465],[-.03,.0465,.0465],...ball(0,.0465,.0462,.0462).map(r=>[r[0]*(winter?.905:.88),r[1],r[2]]).reverse()].map(r=>[r[0],r[1]*(winter?.905:.88),r[2]*(winter?.905:.88)]),{sides:16,steps:2,uv:tile,tune:crease(-FORE+.04,.035)});
  // Ribbed cuff.
  fore.loft(winter?0x27408f:RIB,[[-FORE-.004,.02,.02],[-FORE-.012,.0285,.0285],[-FORE-.004,.0305,.0305],[-FORE+.018,.0305,.0305],[-FORE+.022,.026,.026]],{sides:28,steps:1,tune:(p,a,t)=>t<.1?.55:RIBS(14)(p,a)});
  // Local +Z is the elbow side, so the thumb points to −Z and the palms look at each other. The
  // hands are in hands.js: the open one is drawn, the closed and the flat one wait in `forms`.
  if(winter)fore.loft(0xfff3f6,[[-FORE-.024,.024,.026],[-FORE-.022,.032,.034],[-FORE-.006,.0345,.0365],[-FORE+.004,.032,.034],[-FORE+.006,.026,.027]],{sides:16,steps:1,tune:RIBS(8)});
  const pour=(g,kind)=>addHand(g,s,winter,kind,CUFF,winter?MITTEN:SKIN,winter?DEEP:ROSE);
  fore.mark('hand',()=>pour(fore,'rest'));
  const forms=['hold','flat'].map(kind=>{const g=clay(base);pour(g,kind);return {pos:new Float32Array(g.pos),nor:new Float32Array(g.nor)}});
  return {upper:up,fore,forms}
}

function buildLeg(s,winter){
  const base=plainCloth[winter?'winter':'summer'],thigh=clay(base),shin=clay(base),foot=clay(base);
  const c=winter?GREY:MINT,tile=winter?undefined:[3,8],k=winter?.84:.89;
  const fold=(at,w,n,d)=>(p,a)=>{const f=sin((p.y-at)*n+cos(a+.4)*1.7)*bell(p.y-at,w);p.x*=1+d*f;p.z*=1+d*f;return .985+.075*f};
  thigh.loft(c,[...ball(-THIGH,-.0545,.052,.0545),[-THIGH+.045,.0525,.0555],[-.17,.0555,.059],[-.09,.0605,.067],[-.02,.061,.07],[.025,.05,.058],[.05,.026,.03],[.056,0,0]].map((r,i)=>[i<5?-THIGH+(r[0]+THIGH)*k:r[0],r[1]*k,r[2]*k]),{sides:16,steps:2,uv:tile});
  shin.loft(c,[[-SHIN+.034,.03,.031],[-SHIN+.036,.0445,.046],[-SHIN+.055,.0535,.055],[-SHIN+.1,.0535,.056],[-.12,.0525,.055],[-.045,.052,.0545],...ball(0,.0541,.0517,.0541).reverse().map(r=>[r[0]*k,r[1],r[2]])].map(r=>[r[0],r[1]*k,r[2]*k]),{sides:16,steps:2,uv:tile,tune:fold(-SHIN+.075,.04,120,.035)});
  shin.loft(winter?0x7d8089:RIB,[[-SHIN+.008,.024,.026],[-SHIN+.004,.0325,.0345],[-SHIN+.012,.035,.037],[-SHIN+.034,.0355,.0375],[-SHIN+.04,.031,.033]],{sides:28,steps:1,tune:(p,a,t)=>t<.1?.5:RIBS(14)(p,a)});
  if(winter){
    // White stripe to the knee, pink below it, on the outer side.
    const stripe=(g,color,lo,hi,rx)=>g.sheet(color,6,2,(i,j,p)=>{const y=mix(lo,hi,i/6);p.set(s*(rx(y)+(j===1?.0042:.0022)),y,s*(1-j)*.0125)});
    const rt=curve([[-THIGH-.02,.0385],[-THIGH+.03,.0433],[-.17,.0475],[-.09,.0508],[-.02,.0512],[.02,.043]]),rs=curve([[-SHIN+.04,.0385],[-SHIN+.055,.045],[-SHIN+.1,.045],[-.12,.0433],[-.05,.0428],[.01,.041]]);
    stripe(thigh,0xfaf6f4,-THIGH-.015,.02,rt);stripe(shin,0xf7b7bd,-SHIN+.042,.005,rs)
  }
  const g=-ANKLE,Z=rows=>rows.map(([z,x,h,yy])=>[z,x,h,g+yy]);
  if(!winter){
    shin.loft(SKIN,[[-SHIN-.022,.022,.0245],[-SHIN-.004,.021,.023],[-SHIN+.03,.0225,.0245]],{sides:12,steps:1});
    foot.egg(SKIN,0,g+.034,-.026,.0225,.026,.03,{seg:12});foot.egg(SKIN,0,g+.04,.012,.0245,.02,.045,{seg:12});
    for(const k of pair)foot.egg(SKIN,k*.0225,g+.064,-.004,.006,.0085,.008,{seg:8});
    // Clogs: thick sole, round toe with air holes, a lilac strap at the heel.
    const aqua=0x3fc3cf;
    foot.loft(0x35b4c4,Z([[-.068,0,0,.012],[-.067,.02,.009,.012],[-.058,.032,.0125,.0125],[-.015,.0345,.013,.013],[.04,.0425,.013,.013],[.09,.0415,.013,.014],[.112,.027,.011,.016],[.121,.012,.007,.018],[.122,0,0,.018]]),{axis:'z',steps:1,sides:16,square:.7});
    foot.loft(aqua,Z([[-.064,0,0,.026],[-.062,.022,.01,.026],[-.045,.034,.0135,.027],[-.01,.0375,.017,.029],[.012,.0405,.029,.032],[.034,.0425,.034,.0335],[.06,.0435,.031,.032],[.086,.0405,.025,.0285],[.106,.029,.0175,.025],[.117,.014,.009,.0225],[.12,0,0,.021]]),{axis:'z',steps:1,sides:18});
    foot.cord(0x7fdfe4,[[-.0385,g+.041,.006],[-.03,g+.058,.02],[0,g+.0675,.028],[.03,g+.058,.02],[.0385,g+.041,.006]],.0042,{n:10,sides:5});
    for(const [x,z] of [[0,.05],[-.017,.056],[.017,.056],[-.0095,.071],[.0095,.071],[-.024,.074],[.024,.074],[0,.088],[-.0145,.092],[.0145,.092]]){
      const h=z<.086?mix(.0335+.034,.032+.031,ease(.034,.06,z))+mix(0,-.0095,ease(.06,.086,z)):mix(.0535,.0425,ease(.086,.106,z)),r=z<.086?.0430:.037;
      const lift=sqrt(max(0,1-pow(x/r,2)));foot.egg(0x187b8b,x,g+.031+(h-.031)*lift-.0012,z,.0038,.0022,.0042,{seg:6,rows:3})
    }
    foot.cord(0xcf95d6,[[-.0405,g+.04,.008],[-.0385,g+.049,-.022],[-.026,g+.056,-.052],[0,g+.058,-.0635],[.026,g+.056,-.052],[.0385,g+.049,-.022],[.0405,g+.04,.008]],.0082,{n:16,sides:6,thin:.36,up:V(0,1,0)});
    for(const k of pair)foot.egg(0xb87cc4,k*.0415,g+.04,.008,.004,.0078,.0078,{seg:10})
  }else{
    // Pale pink boots with two straps, white dots on the sock left to dreams.
    const rose=0xf6cfc9;
    foot.loft(0xf4e6d3,Z([[-.066,0,0,.013],[-.065,.022,.01,.013],[-.055,.034,.0135,.0135],[-.012,.0355,.014,.014],[.045,.0425,.014,.014],[.09,.04,.014,.0145],[.112,.025,.011,.016],[.12,0,0,.017]]),{axis:'z',steps:1,sides:16,square:.75});
    foot.loft(rose,Z([[-.062,0,0,.045],[-.06,.022,.024,.046],[-.045,.0335,.038,.05],[-.005,.0355,.044,.052],[.03,.0385,.034,.043],[.062,.0395,.0265,.037],[.09,.034,.0195,.032],[.11,.018,.011,.027],[.116,0,0,.025]]),{axis:'z',steps:2,sides:16});
    for(const [z,x,h,yy] of [[.014,.0372,.0385,.0472],[.038,.0388,.0322,.0412]])
      foot.cord(0xfff0ec,[-1.9,-1.35,-.8,-.25,.25,.8,1.35,1.9].map(q=>V(sin(q)*(x+.0042),g+yy+cos(q)*(h+.0036),z)),.0092,{n:14,sides:6,thin:.3,up:V(0,0,1)});
    shin.loft(rose,[[-SHIN-.016,.0305,.0345],[-SHIN+.002,.0315,.0355],[-SHIN+.02,.031,.034]],{sides:16,steps:1});
  }
  return {thigh,shin,foot}
}

// ---- the girl --------------------------------------------------------
// She is 1.35 m tall and looks along +Z, so her right hand is at −X.
const X=V(),Y=V(),Z=V(),D=V(),A=V(),B=V(),C=V(),P=V(),basis=new T.Matrix4(),Q=new T.Quaternion(),R=new T.Quaternion(),back=new T.Quaternion();
const axisX=V(1,0,0),euler=new T.Euler(0,0,0,'YXZ');

export function makeWalker(season='summer'){
  const winter=season==='winter',body=outline(winter);
  const atlas=paint();
  const skin=new T.MeshLambertMaterial({map:atlas,vertexColors:true}),silk=new T.MeshLambertMaterial({map:atlas,alphaMap:tips(),alphaTest:.45,vertexColors:true,side:T.DoubleSide});
  const cloth=new T.MeshLambertMaterial({map:fabric(winter),vertexColors:true});
  const root=new T.Group();root.name='Girl';
  const joint=(parent,part,name,x=0,y=0,z=0)=>{const g=new T.Group();g.name=name;g.position.set(x,y,z);g.add(part.mesh(cloth,name));parent.add(g);return g};
  const torso=buildTrunk(winter,body),trunk=joint(root,torso,'Trunk'),soft=thaw(trunk.children[0]),skirt=torso.live.skirt;
  soft.mesh.geometry.boundingSphere=new T.Sphere(V(0,.1,0),.4);
  const neck=new T.Group(),crest=new T.Group();neck.position.set(0,NECK,.004);crest.position.y=HEAD;crest.scale.setScalar(BIG);
  trunk.add(neck);neck.add(crest);
  const hair=makeHair(winter,body,silk),mimic=makeFace(skin);
  const skull0=buildHead(winter),shell=skull0.mesh(skin,'Head');shell.skin=skull0.grids[1].base;crest.add(shell,mimic.mesh,hair.mesh);
  const arms=pair.map(s=>{
    const a=buildArm(s,winter),upper=joint(trunk,a.upper,'Upper arm',s*SPAN,SHOULDER),fore=joint(upper,a.fore,'Forearm',0,-ARM);
    const palm=new T.Object3D();palm.position.set(s*strap.x,CUFF-strap.d,0);fore.add(palm);
    return {s,upper,fore,palm,at:V(s*.02,-.33,.04),top:V(),elbow:V(),w0:V(),w1:V(),built:a}
  });
  // Inside a bent knee or elbow the normals of both halves lean towards each
  // other, otherwise the light would break in a hard line across the cloth.
  // Outside the two half balls already agree.
  const bends=[];
  const bend=(upper,lower,at,far=.085)=>{
    const near=(g,y,k,far)=>{
      const o=thaw(g.children[0]),list=[];
      for(let i=1;i<o.p0.length;i+=3){const w=.5*ease(far,.012,k*(o.p0[i]-y))*ease(.018,-.028,o.p0[i+1]);if(w>.001)list.push(i-1,w*k)}
      return {n:o.n,n0:o.n0,normal:o.normal,list}
    };
    bends.push({lower,last:9,parts:[near(upper,-at,1,.085),near(lower,0,-1,far)]})
  };
  function relax(){
    for(const b of bends){
      const a=b.lower.rotation.x;if(abs(a-b.last)<.01)continue;b.last=a;
      for(const {n,n0,normal,list} of b.parts){
        for(let i=0;i<list.length;i+=2){
          const o=list[i],w=a*list[i+1],c=cos(w),s=sin(w);
          n[o+1]=n0[o+1]*c-n0[o+2]*s;n[o+2]=n0[o+1]*s+n0[o+2]*c
        }
        normal.needsUpdate=true
      }
    }
  }
  const [right,leftArm]=arms;
  right.palm.name='Leash hand';leftArm.palm.name='Left hand';
  // The middle of a ball that lies in the palm, see items.js.
  leftArm.palm.userData.ball=V(.062,-.012,0);
  const legs=pair.map(s=>{
    const l=buildLeg(s,winter),thigh=joint(root,l.thigh,'Thigh'),shin=joint(thigh,l.shin,'Shin',0,-THIGH),foot=joint(shin,l.foot,'Foot',0,-SHIN);
    return {s,thigh,shin,foot,knee:V(),flex:0}
  });

  for(const a of arms)bend(a.upper,a.fore,ARM,.05);
  for(const l of legs)bend(l.thigh,l.shin,THIGH);

  // Two bones towards a target in the space of the root. `pole` is where the joint points.
  function reach(upper,lower,from,to,pole,L,M,parent,knee){
    D.subVectors(to,from);
    const d=clamp(D.length(),.06,(L+M)*.9985);
    if(D.lengthSq()<1e-8)D.set(0,-1,0);D.normalize();
    Y.copy(D).negate();X.crossVectors(Y,pole);
    if(X.lengthSq()<1e-6)X.set(1,0,0);X.normalize();Z.crossVectors(X,Y);
    basis.makeBasis(X,Y,Z);Q.setFromRotationMatrix(basis);
    const a=acos(clamp((L*L+d*d-M*M)/(2*L*d),-1,1)),b=acos(clamp((L*L+M*M-d*d)/(2*L*M),-1,1));
    upper.quaternion.copy(Q).multiply(R.setFromAxisAngle(axisX,-a));
    if(knee)knee.copy(from).addScaledVector(D,L*cos(a)).addScaledVector(Z,L*sin(a));
    if(parent)upper.quaternion.premultiply(parent);
    lower.rotation.x=PI-b
  }

  let time=0,stride=0,hopTime=0,blinkAt=1.9;
  const S={hold:0,grab:0,bar:0,lap:0,speed:0,pull:0,aim:0,crouch:0,throw:0,wave:0,cheer:0,look:0,pet:0,gx:0,gy:0};
  const shown={blink:-1,joy:-1,open:-1,gx:0,gy:0,arc:0,wide:0,grin:0,puff:0,wink:0,full:0};

  function faceShape(blink,joy,open,gx,gy,arc,wide,grin,puff,wink,full){
    // Eyes and mouth are still for most of the time.
    const o=shown;
    if(abs(blink-o.blink)+abs(joy-o.joy)+abs(open-o.open)+(abs(gx-o.gx)+abs(gy-o.gy))*400+abs(arc-o.arc)+abs(wide-o.wide)+abs(grin-o.grin)+abs(puff-o.puff)+abs(wink-o.wink)+abs(full-o.full)<.012)return;
    const live=arc+wide+grin+puff+abs(full)+o.arc+o.wide+o.grin+o.puff+abs(o.full)>0;
    o.blink=blink;o.joy=joy;o.open=open;o.gx=gx;o.gy=gy;o.arc=arc;o.wide=wide;o.grin=grin;o.puff=puff;o.wink=wink;o.full=full;Object.assign(MOOD,o);
    if(live)pull(o);mimic.redraw()
  }
  // Brows and cheeks are painted on the head. In a film the skin under them moves.
  const mask=thaw(shell),spots=[];
  for(let o=0,e=shell.skin*3;o<e;o+=3){
    const x=mask.p0[o],y=mask.p0[o+1],a=abs(x),brow=bell(y-.013,.013)*bell(a-.054,.034),inner=bell(y-.013,.013)*bell(a-.034,.016),cheek=bell(a-.064,.021)*bell(y+.071,.021),jaw=ease(-.1,-.128,y)*ease(.075,.03,a),sweet=bell(a-.066,.030)*bell(y+.070,.029)*ease(.012,.034,a);
    if(mask.p0[o+2]>0&&brow+cheek+jaw+sweet>.01)spots.push(o,brow,inner,cheek,jaw,x<0?-1:1,sweet)
  }
  // `full`: something sweet in one cheek, + is her left one.
  function pull({arc,wide,grin,puff,open,full}){
    const {p,p0,position}=mask,joy=max(0,grin),jaw=.028*max(0,open-.75)*min(1,joy+wide);
    for(let i=0;i<spots.length;i+=7){
      const o=spots[i],b=spots[i+1],n=spots[i+2],c=spots[i+3],j=spots[i+4],s=spots[i+5],q=spots[i+6]*max(0,s*full);
      p[o]=p0[o]+s*(c*(.0125*puff+.0012*joy)+.0215*q);
      p[o+1]=p0[o+1]+b*(.0078*wide+.0026*joy)-n*.0022*arc*(1-min(1,joy))+c*.0022*joy-j*jaw;
      p[o+2]=p0[o+2]+c*(.0095*puff+.0026*joy)+.0095*q
    }
    position.needsUpdate=true
  }

  // ---- Hair: seven guide strands of six points. They live in the world, so
  // walking, turning and hopping move them without any special cases.
  const strands=hair.guides.map(g=>({front:g.front,rest:g.nodes,p:g.nodes.map(()=>V()),v:g.nodes.map(()=>V()),d:g.nodes.map(()=>V())}));
  const flow=thaw(hair.mesh),anchor=V(),shift=V(),facing=new T.Quaternion(),inTrunk=new T.Matrix4(),inHead=new T.Matrix4(),over=new T.Matrix4(),tucked=new Float32Array(hair.count),goal=V(),was=V();
  let loose=false;
  function sway(dt,sigh){
    root.updateWorldMatrix(false,false);
    trunk.updateWorldMatrix(true,false);neck.updateWorldMatrix(false,false);crest.updateWorldMatrix(false,false);
    const H=crest.matrixWorld;inTrunk.copy(trunk.matrixWorld).invert();inHead.copy(H).invert();
    // Hair hangs down whatever the head does, only its heading follows.
    A.set(0,0,1).transformDirection(H);facing.setFromAxisAngle(B.set(0,1,0),atan2(A.x,A.z));
    anchor.setFromMatrixPosition(H);
    const jump=shift.subVectors(anchor,was).length();was.copy(anchor);
    // Thrown onto a saddle in a single frame, as for a friend who comes in later, she takes her hair along.
    if(!loose||jump>(film.fresh&&film.legs>0?.25:.7)){
      for(const g of strands)for(let i=0;i<NODES;i++){g.p[i].copy(g.rest[i]).sub(g.rest[0]).multiplyScalar(BIG).applyQuaternion(facing).add(A.copy(g.rest[0]).applyMatrix4(H));g.v[i].set(0,0,0)}
      loose=true
    }
    for(const a of arms){a.w0.copy(a.top).applyMatrix4(root.matrixWorld);a.w1.copy(a.elbow).applyMatrix4(root.matrixWorld)}
    const n=max(1,ceil(dt*110)),h=dt/n;
    for(const g of strands){
      const first=g.p[0];B.copy(g.rest[0]).applyMatrix4(H);C.subVectors(B,first).multiplyScalar(1/n);
      for(let k=0;k<n;k++){
        first.add(C);
        for(let i=1;i<NODES;i++){
          const p=g.p[i],v=g.v[i],f=i/(NODES-1),K=mix(300,g.front?90:58,pow(f,.6));
          goal.subVectors(g.rest[i],g.rest[0]).multiplyScalar(BIG).applyQuaternion(facing).add(first);
          goal.x+=sigh*.012*f*f;
          // The wind of a ride lifts it off her back, each strand flutters for itself.
          if(film.gale>0){const w=film.gale*f,q=time*17-f*5+g.rest[0].x*40;goal.addScaledVector(A.set(.10*sin(q*.7),.55+.22*sin(q),-1).applyQuaternion(facing),.17*w);goal.y+=.03*w*sin(q)}
          X.copy(p);
          if(h>0){
            // Damped against the head, dragged by the still air.
            const damp=9,air=g.front?1:mix(1.6,3.6,f);
            v.x+=((goal.x-p.x)*K-(v.x-C.x/h)*damp-v.x*air)*h;
            v.y+=((goal.y-p.y)*K-(v.y-C.y/h)*damp-v.y*air)*h;
            v.z+=((goal.z-p.z)*K-(v.z-C.z/h)*damp-v.z*air)*h;
            p.addScaledVector(v,h)
          }
          // Fixed length from the root down.
          Y.subVectors(p,g.p[i-1]);const l=Y.length()||1,rest=BIG*Z.subVectors(g.rest[i],g.rest[i-1]).length();
          p.copy(g.p[i-1]).addScaledVector(Y,rest/l);
          if(h>0)v.subVectors(p,X).multiplyScalar(1/h).clampLength(0,6);
          // Clothes push the strand out, front or back. A push is not a kick: it
          // moves the point and takes speed away, so nothing starts to bounce.
          let hit=false;
          // Near the roots the head and the neck are in the way.
          if(i<3){
            const o=g.rest[i],side=o.x<0?-1:1,room=.03*i;D.copy(p).applyMatrix4(inHead);
            const x=g.front?side*max(side*o.x-.012,side*D.x):clamp(D.x,o.x-room,o.x+room),z=g.front?D.z:min(D.z,o.z+.008);
            if(x!==D.x||z!==D.z){D.x=x;D.z=z;p.copy(D.applyMatrix4(H));hit=true}
          }
          D.copy(p).applyMatrix4(inTrunk);
          if(D.y<(g.front?.35:.33)&&abs(D.x)<.15){
            const edge=g.front?body.front(D.x,min(D.y,.285))+.026-.45*max(0,D.y-.285):body.back(D.x,min(D.y,.3))-.013;
            if(g.front?D.z<edge:D.z>edge){D.z=edge;p.copy(D.applyMatrix4(trunk.matrixWorld));hit=true}
          }
          // So does a sleeve that comes near, but only sideways.
          const a=arms[g.rest[0].x<0?0:1];
          Y.subVectors(a.w1,a.w0);Z.subVectors(p,a.w0);
          const u=clamp(Y.dot(Z)/Y.lengthSq());Z.addScaledVector(Y,-u);
          const gap=Z.length(),wide=hypot(Z.x,Z.z);
          if(gap<.05&&wide>.004){const k=(.05-gap)/wide;p.x+=Z.x*k;p.z+=Z.z*k;hit=true}
          if(hit)v.multiplyScalar(exp(-26*h))
        }
      }
      for(let i=0;i<NODES;i++)g.d[i].copy(g.p[i]).applyMatrix4(inHead).sub(g.rest[i])
    }
    const {p,p0}=flow,list=hair.hang;
    // Bent low she has hair on her back, over her shoulder and in between. Only the guides keep out
    // of the clothes, so what lies between two of them is tidied here, strand by strand.
    const low=film.on?film.k*(1-film.sat)*ease(.2,.36,trunk.rotation.x)/(crest.scale.x*crest.scale.x):0,m=over.multiplyMatrices(inTrunk,H).elements;
    for(let k=0;k<list.length;k+=3){
      const o=list[k]*3,g=list[k+1],l=list[k+2],i=min(NODES-2,l|0),t=l-i;
      let a=g|0,w=g-a;if(g>4)w=0;else if(a>3){a=3;w=1}
      const d=strands[a].d,x=d[i],y=d[i+1];
      let dx=x.x+(y.x-x.x)*t,dy=x.y+(y.y-x.y)*t,dz=x.z+(y.z-x.z)*t;
      if(w>0){
        const e=strands[a+1].d,q=e[i],r=e[i+1];
        dx+=(q.x+(r.x-q.x)*t-dx)*w;dy+=(q.y+(r.y-q.y)*t-dy)*w;dz+=(q.z+(r.z-q.z)*t-dz)*w
      }
      if(film.on&&g<4.5&&abs(g-2)>.9){
        // Bent low, her hair would part over the ear. The sheet at the back goes with the curtain in front.
        const e=strands[g<2?5:6].d,q=e[i],r=e[i+1],f=ease(.9,2,abs(g-2))*film.k*(winter?.35:.78);
        dx+=(q.x+(r.x-q.x)*t-dx)*f;dy+=(q.y+(r.y-q.y)*t-dy)*f;dz+=(q.z+(r.z-q.z)*t-dz)*f
      }
      if(film.on&&k>=hair.strings){
        // Tilted far, the strings must not come off the flaps of the hat.
        const e=(1-clamp((l*SEG-.085)/.235))*film.k,f=.085/SEG-1;
        dx-=(d[1].x+(d[2].x-d[1].x)*f)*e;dy-=(d[1].y+(d[2].y-d[1].y)*f)*e;dz-=(d[1].z+(d[2].z-d[1].z)*f)*e
      }
      if(low>0&&k<hair.strings&&l>.4){
        const x=p0[o]+dx,y=p0[o+1]+dy,z=p0[o+2]+dz,X=m[0]*x+m[4]*y+m[8]*z+m[12],Y1=m[1]*x+m[5]*y+m[9]*z+m[13],Z=m[2]*x+m[6]*y+m[10]*z+m[14];
        const n=k/3,up=hair.above[n],mid=clamp((1.7-abs(g-2))*2),s=low*min(1,(l-.4)/.5);
        // At the side it goes in between the arm and the body. What is in there stays in there, to the
        // very tip: nothing looks out of the clothes again further down.
        const deep=mid<1?(1-mid)*max(up<0?0:tucked[up],Y1>-.12&&Y1<.29?ease(1.16,.96,hypot(X/.122,Z/.108)):0):0;
        let qx=0,qy=0,qz=0;tucked[n]=deep;
        if(deep>0){qx=(clamp(X*.5,-.055,.055)-X)*deep;qy=(max(Y1,-.04)-Y1)*deep;qz=(clamp(Z*.5,-.05,.05)-Z)*deep}
        // In the middle it lies on her back.
        if(mid>0&&Y1>-.12&&Y1<.29&&abs(X)<.13){const lie=body.back(X,Y1)-.012-Z;if(lie<0&&Z<0)qz+=lie*mid}
        dx+=(qx*m[0]+qy*m[1]+qz*m[2])*s;dy+=(qx*m[4]+qy*m[5]+qz*m[6])*s;dz+=(qx*m[8]+qy*m[9]+qz*m[10])*s
      }
      p[o]=p0[o]+dx;p[o+1]=p0[o+1]+dy;p[o+2]=p0[o+2]+dz
    }
    flow.position.needsUpdate=true
  }

  // Cloth over the thighs: the hem follows the raised knee in front and the
  // trailing one behind.
  function hem(drag){
    const {p,p0,n,n0}=soft,fr=legs[0].flex,fl=legs[1].flex;
    for(let j=skirt.a*3;j<skirt.b*3;j+=3){
      const x=p0[j],y=p0[j+1],z=p0[j+2],h=clamp(((winter?.005:-.022)-y)/(winter?.12:.075));
      if(!h)continue;
      const flex=mix(fr,fl,ease(-.1+.06*film.w,.1-.02*film.w,x)),w=ease(-.09,.1-.07*film.w,z);
      const a=h*h*(mix(min(0,flex)*.42,max(0,flex)*(.62+.14*film.w),w)+drag*(1-w*.6));
      const c=cos(a),s=sin(a);
      p[j+1]=y*c+z*s;p[j+2]=-y*s+z*c;p[j]=x*(1+.04*h*min(1,abs(flex)));
      // On one knee it is pushed up by the thigh and lies on it.
      if(film.w&&a>0)p[j+2]+=.016*film.w*h*min(1,a);
      n[j+1]=n0[j+1]*c+n0[j+2]*s;n[j+2]=-n0[j+1]*s+n0[j+2]*c
    }
    soft.position.needsUpdate=soft.normal.needsUpdate=true
  }

  // ---- Pranks. `fun` brings the numbers of a little film, see antics.js. They are laid
  // over the finished pose. Without them nothing here is touched, not even a rounding.
  const EASY=.6,SEAT=winter?.135:.118,WRIST=FORE+.004,KNEE=winter?.047:.05,kneeX=-.082,kneeZ=.115;
  const cloak=trunk.children[0],trunkQ=trunk.quaternion;
  // How far the skin of the palm is from the wrist: to its side and downwards. Open, closed, stretched.
  const grips=winter?[[.022,.050],[.036,.048],[.021,.052]]:[[.0165,.050],[.031,.048],[.0155,.052]];
  arms.forEach(a=>{
    const o=thaw(a.fore.children[0]),list=[],hand=a.built.fore.live.hand,cut=(x,t)=>x.slice(t.a*3,t.b*3);
    for(let k=0;k<o.p0.length;k+=3){const y=o.p0[k+1];if(y<-.05)list.push(k,ease(-.05,-.135,y),ease(-FORE+.024,-FORE-.014,y))}
    o.mesh.geometry.boundingSphere=new T.Sphere(V(0,-.1,0),.2);
    a.touch=new T.Object3D();a.touch.name='Palm';a.fore.add(a.touch);
    Object.assign(a,{m:a.s,skin:o,list,hand,forms:a.built.forms,open:{pos:cut(o.p0,hand),nor:cut(o.n0,hand)},hold:0,flat:0,W:V(),E:V(),q:new T.Quaternion(),w:0,bent:false,tw:-a.s*EASY,bx:0,bz:0,was:[9,0,0],out:V(),
      rest:a.palm.position.clone()});
    a.touch.position.set(a.s*grips[0][0],-WRIST-grips[0][1],0);a.built=null
  });
  const U=V(),N=V(),H=V(),M=V(),J=V(),G=V(),hq=new T.Quaternion(),fq=new T.Quaternion(),tq=new T.Quaternion(),tq2=new T.Quaternion(),still0=new T.Quaternion();
  const headAt=V(),headQ=new T.Quaternion(),cheekAt=V(),kneeAt=V();
  // The way from the pose of the walk to the pose of the film.
  const film={k:0,w:0,s:0,on:false,pitch:0,yaw:0,roll:0,x:0,y:0,z:0,p:0,h:0,t:0,sway:0,hunch:0,laugh:0,open:0,sq:0,wipe:0,brush:0,look:0,near:1,fresh:false,neck:new T.Quaternion(),at:V(),sat:0,hang:0,feet:0,hy:0,hz:0,gale:0};

  // From the wrist to the middle of the palm.
  const offset=(a,open,out)=>out.set(a.m*mix(mix(grips[0][0],grips[1][0],a.hold),grips[2][0],open),-mix(mix(grips[0][1],grips[1][1],a.hold),grips[2][1],open),0);
  // How the fingers stand: closed around the strap, stretched, or open and at ease.
  function form(a,hold,flat){
    hold=round(clamp(hold)*40)/40;flat=round(clamp(flat)*40)/40;
    if(hold===a.hold&&flat===a.flat)return;
    a.hold=hold;a.flat=flat;a.was[0]=9;
    const {p,p0,n,n0,position,normal}=a.skin,[H,F]=a.forms,O=a.open,e=a.hand.a*3;
    for(let i=0;i<O.pos.length;i++){
      const x=O.pos[i]+(H.pos[i]-O.pos[i])*hold,y=O.nor[i]+(H.nor[i]-O.nor[i])*hold;
      p[e+i]=p0[e+i]=x+(F.pos[i]-x)*flat;n[e+i]=n0[e+i]=y+(F.nor[i]-y)*flat
    }
    position.needsUpdate=normal.needsUpdate=true
  }
  // The wrist has no joint of its own, that would be two more meshes to draw. The hand
  // turns inside the mesh: the sleeve twists along its length, the cuff bends.
  const about=(o,ax,ay,az,c,s)=>{
    const d=(ax*o.x+ay*o.y+az*o.z)*(1-c),x=o.x*c+(ay*o.z-az*o.y)*s+ax*d,y=o.y*c+(az*o.x-ax*o.z)*s+ay*d,z=o.z*c+(ax*o.y-ay*o.x)*s+az*d;
    o.x=x;o.y=y;o.z=z
  };
  // `q` is the wished turn of the hand against the forearm. It is taken apart into a twist
  // and a bend, both within the limits of a wrist. No hand flips over between two frames:
  // where the short way round would change its side, it goes back through the middle.
  function wrist(a,q,open,step){
    if(q.w<0)q.set(-q.x,-q.y,-q.z,-q.w);
    let to=clamp(2*atan2(q.y,q.w),-2.1,2.1);
    hq.copy(q).multiply(tq.set(0,-q.y,0,q.w).normalize());if(hq.w<0)hq.set(-hq.x,-hq.y,-hq.z,-hq.w);
    const l=hypot(hq.x,hq.z),big=l<1e-6?0:min(1.4,2*atan2(l,hq.w))/l;
    twist(a,to,hq.x*big,hq.z*big,open,step)
  }
  function twist(a,to,bx,bz,open,step){
    const q=tq2;
    a.tw+=clamp(to-a.tw,-step,step);a.bx+=clamp(bx-a.bx,-step,step);a.bz+=clamp(bz-a.bz,-step,step);
    const tw=a.tw,sw=hypot(a.bx,a.bz),ax=sw>1e-6?a.bx/sw:1,ay=0,az=sw>1e-6?a.bz/sw:0;
    q.setFromAxisAngle(U.set(ax,ay,az),sw).multiply(tq.setFromAxisAngle(U.set(0,1,0),tw));
    // What hangs on the hand goes with it, the leash above all.
    a.palm.quaternion.copy(q);a.palm.position.copy(a.rest);a.palm.position.y+=WRIST;a.palm.position.applyQuaternion(q).y-=WRIST;
    a.touch.quaternion.copy(q);a.touch.position.copy(offset(a,open,U)).applyQuaternion(q).y-=WRIST;a.bent=true;
    // A quiet hand need not be bent anew.
    if(abs(tw-a.was[0])+abs(a.bx-a.was[1])+abs(a.bz-a.was[2])<.004)return;
    a.was[0]=tw;a.was[1]=a.bx;a.was[2]=a.bz;
    const {p,p0,n,n0,position,normal}=a.skin,{list}=a;
    for(let i=0;i<list.length;i+=3){
      const o=list[i],ft=list[i+1],fs=list[i+2];
      M.set(p0[o],p0[o+1],p0[o+2]);J.set(n0[o],n0[o+1],n0[o+2]);
      let c=cos(tw*ft),s=sin(tw*ft);about(M,0,1,0,c,s);about(J,0,1,0,c,s);
      if(fs>0){c=cos(sw*fs);s=sin(sw*fs);M.y+=WRIST;about(M,ax,ay,az,c,s);M.y-=WRIST;about(J,ax,ay,az,c,s)}
      p[o]=M.x;p[o+1]=M.y;p[o+2]=M.z;n[o]=J.x;n[o+1]=J.y;n[o+2]=J.z
    }
    position.needsUpdate=normal.needsUpdate=true
  }
  // At ease her palms look back a little, so one sees the backs of her hands and both thumbs
  // from the front. In some poses a palm has to look somewhere: at whom she waves to, at the
  // fur she strokes. x, y, z is that way in the space of the root, the answer a twist of the wrist.
  function toward(a,x,y,z){
    fq.copy(trunkQ).multiply(a.upper.quaternion).multiply(a.fore.quaternion).invert();U.set(x,y,z).applyQuaternion(fq);
    return atan2(-a.m*U.z,a.m*U.x)
  }
  function easy(a,dt){
    const {wave,cheer,pet,crouch}=S,s=a.s,left=s>0;let to=-s*EASY*(1-S.hold*(left?0:.8)),w=cheer;
    if(cheer>.01)to=mix(to,clamp(toward(a,-s*.35,.1,1),-1.9,1.9),cheer);
    if(left&&wave>.01){
      // The hand comes a little later than the arm.
      to=mix(to,clamp(toward(a,-.12,.05,1),-1.9,1.9),wave);w=max(w,wave)
    }
    if(left&&pet>.01)to=mix(to,clamp(toward(a,0,-1,.1),-1.9,1.9),pet);
    to=mix(to,-s*1.5,max(S.bar,S.lap*(left?1-wave:1)));
    // A little bent towards the palm; waving it wags from side to side.
    const bent=a.m*.12*(1-w),wag=left?a.m*.32*wave*cos(time*9.5-.5):0,bx=bent*sin(to)+wag*cos(to),bz=bent*cos(to)-wag*sin(to);
    // Loose fingers are never quite still, and a running child closes them a little.
    const loose=(1-w)*(1-pet)*mix(.05+.04*sin(time*.7+s*2.1),.42,ease(.45,.95,S.speed));
    form(a,max(loose,left?S.grab:S.hold,.92*S.bar),.85*w);twist(a,to,bx,bz,0,13*dt)
  }

  // Trunk: bent by p, the hips moved by h, turned by t, all on top of the pose of the film.
  function place(){
    const g=film,w=g.w,q=trunk.position;
    trunk.rotation.set(g.pitch+g.p,g.yaw+g.t,g.roll);
    q.set(g.x,g.y-.1*g.p*g.p*(1-w)-.12*abs(g.h)*(1-w),g.z+g.h-.09*g.p*(1-w));
    if(w>0){
      // On one knee the hips turn round the knee on the ground, so she never floats.
      U.set(-.053,-.005,0).applyQuaternion(trunkQ);
      const dx=q.x+U.x-kneeX,dz=q.z+U.z-kneeZ;
      q.y=mix(q.y,KNEE+sqrt(max(.012,THIGH*THIGH*.997-dx*dx-dz*dz))-U.y,w)
    }
    if(g.s>0)q.y=mix(q.y,SEAT,g.s);
    if(g.feet>0)q.y=mix(q.y,g.stand,g.feet);
    // On a saddle, a chair, a swing. The snow suit is thicker than the light one.
    if(g.sat>0){q.x=mix(q.x,0,g.sat);q.y=mix(q.y,g.hy+SEAT-.118,g.sat);q.z=mix(q.z,g.hz,g.sat)}
    if(g.hang>0)q.lerp(under(M),g.hang)
  }
  // Where the hips are when she hangs on her hands: straight below them. On one hand below that one,
  // and while the other hand lets go or takes hold she is on her way there.
  const HOLD=.355,holds=[V(),V()];
  function under(out){
    const [R,L]=holds,r=film.wr,l=film.wl,least=min(r,l)/max(r,l,1e-6);
    U.set(0,SHOULDER+.02*film.hunch,0).applyQuaternion(trunkQ);
    out.copy(R).setX(R.x+SPAN);N.copy(L).setX(L.x-SPAN);
    if(l>r){H.copy(out);out.copy(N);N.copy(H)}
    const high=(v,y)=>y-sqrt(max(.01,HOLD*HOLD-(v.x-J.x)*(v.x-J.x)-(v.z-J.z)*(v.z-J.z)));
    J.copy(out).lerp(N,.5*least);const a=high(out,out.y),b=high(N,N.y);
    return out.set(J.x-U.x,max(a,mix(a,b,least))-U.y,J.z-U.z)
  }
  const shoulder=(s,out)=>out.set(s*SPAN,SHOULDER+.02*film.hunch,.012*film.hunch).applyQuaternion(trunkQ).add(trunk.position);
  // The arms of a child are short: what they cannot reach the back and the hips bring nearer.
  function stretch(f,k){
    const g=film,r=k*clamp(f.right),l=k*clamp(f.left),h=k*clamp(f.hug);
    const all=max(r,l,h),both=1-.4*max(min(r,l),h);
    if(all<.001)return;
    for(let i=0;i<7;i++){
      place();let ex=0,ey=0,ez=0,et=0;
      for(const a of arms){
        const w=a.s<0?r:l,b=max(w,h)/all;if(b<.001)continue;
        shoulder(a.s,M);
        if(w>=h)a.s<0?J.set(f.rx,f.ry,f.rz):J.set(f.lx,f.ly,f.lz);else J.set(f.gx-a.s*.01,f.gy,f.gz+.05);
        J.sub(M);const d=J.length(),far=max(0,d-(w>=h?.332:.29))*b/d;
        ey+=J.y*far;ez+=J.z*far;et-=a.s*J.z*far
      }
      const c=cos(g.pitch+g.p),s=sin(g.pitch+g.p);
      g.h=clamp(g.h+.42*ez*both*mix(.25,1,g.w)*(1-g.s),-.04,mix(.05,.235,g.w));
      g.p=clamp(g.p+(ez*c-ey*s)*2.6*both,0,1.12);
      g.t=clamp(g.t+et*2.2*both*(1-h),-.5,.5)
    }
    const free=all*(1-g.hang);g.p*=free;g.h*=free;g.t*=free;place()
  }
  // Everything below the neck, before the legs and the arms look for their places.
  function stoop(f,k){
    const g=film,q=trunk.position,r=trunk.rotation,sat=k*clamp(f.seat),w=k*clamp(f.kneel)*(1-sat),stand=(1-w)*(1-sat);
    // Which shoulder her head goes over in a hug: 1 to her left, −1 to her right.
    g.near=f.over<0?-1:1;
    const lean=k*clamp(f.lean,-1,1),away=k*clamp(f.turnaway,-1,1),neckOut=k*clamp(f.neck,-1,1),hug=k*clamp(f.hug),cuddle=k*clamp(f.cuddle),shield=k*clamp(f.shield);
    const wipe=bell01(f.wipe)*k,brush=bell01(f.brush,.79)*k,laugh=k*clamp(f.laugh),sq=k*clamp(f.squash,-1,1);
    g.k=k;g.w=w;g.s=sat;g.laugh=laugh;g.p=g.h=g.t=0;g.sq=sq;g.wipe=wipe;g.brush=brush;
    // Whoever sits on something or hangs has no gait in her back: `bend` alone says how it leans.
    const off=max(g.sat,g.hang),rx=mix(r.x,num(f.bend),off),ry=r.y*(1-off),rz=r.z*(1-off),yawn=k*clamp(num(f.yawn)),whee=k*clamp(num(f.whee));
    if(g.hang||g.feet){holds[0].set(num(f.rx),num(f.ry),num(f.rz));holds[1].set(num(f.lx),num(f.ly),num(f.lz))}
    g.sway=sin(time*1.75)*cuddle;
    const shake=sin(time*29)*laugh,rock=sin(time*7.3)*laugh;
    g.hunch=clamp(.95*shield+.55*laugh*(.6+.4*sin(time*29))+.35*cuddle+.7*max(0,-neckOut)+.5*k*clamp(f.shut)*(1-.5*laugh)+.45*brush+.9*g.hang+.5*yawn);
    // A push at the head goes on through the whole back, softer.
    g.pitch=mix(rx,.13,w)+.4*max(0,lean)+.34*min(0,lean)+.1*neckOut+.2*k*f.hx-.1*laugh+.022*shake-.16*shield*stand-.13*cuddle*stand+.03*wipe-.09*yawn-.05*whee;
    g.yaw=mix(ry,.06,w)+.72*away+.16*k*f.hy+.07*g.sway-.5*shield+.05*rock+.12*wipe;
    g.roll=mix(rz,.0,w)-.07*shield+.2*k*f.hz+.045*g.sway+.03*rock-.22*hug*g.near-.07*brush;
    g.x=mix(q.x,.0,w)+.075*hug*g.near-.02*away+.012*g.sway;
    g.y=q.y-.095*shield*stand-.012*laugh*stand+(sq<0?.075:.03)*sq*stand-.03*abs(lean)*stand;
    // Down on her bottom she leans back a little, against the weight of whoever sits on her.
    if(sat){g.pitch=mix(g.pitch,g.pitch-rx-.08,sat);g.x*=1-sat}
    g.z=mix(q.z,-.04,max(w,sat))-.05*max(0,lean)*stand-.045*min(0,lean)*stand-.03*min(0,lean)*w-.03*shield+.004*shake;
    if(sq){const y=1+(sq<0?.15:.11)*sq,x=1/sqrt(y);cloak.scale.set(x,y,x);crest.scale.set(BIG*mix(1,x,.6),BIG*mix(1,y,.6),BIG*mix(1,x,.6))}
    else{cloak.scale.set(1,1,1);crest.scale.setScalar(BIG)}
    stretch(f,k);place()
  }
  const bell01=(t,e=.83)=>{t=clamp(t);return ease(0,1-e,t)*ease(1,e,t)};

  // Where the face looks is a wish for the world, whatever the back does under it.
  function nod(f,k,pitch0,yaw0,roll0,down,gaze){
    const g=film,w=g.w,sq=g.sq,neckOut=k*clamp(f.neck,-1,1),hug=k*clamp(f.hug),shield=k*clamp(f.shield),away=k*clamp(f.turnaway,-1,1),cuddle=k*clamp(f.cuddle);
    const shake=sin(time*29+.7)*g.laugh,rock=sin(time*7.3+.6)*g.laugh;
    const off=1-max(g.sat,g.hang),yawn=k*clamp(num(f.yawn)),whee=k*clamp(num(f.whee));pitch0*=off;yaw0*=off;roll0*=off;
    const x=mix(.18*pitch0+down,.1,w)-.34*yawn-.13*whee+k*f.hx+.02*shake+.1*rock-.13*g.laugh*(1-hug)+.2*shield+.1*cuddle+.1*hug+.1*g.wipe+.05*g.brush,
      y=gaze+.15*yaw0*(1-w)+k*f.hy+.95*away-.42*shield-.3*hug*g.near+.25*g.wipe*sin(clamp(f.wipe)*tau*2)+.1*g.sway-.5*g.brush*(1-1.5*ease(.4,.6,clamp(f.brush))),
      z=.2*roll0*(1-w)+k*f.hz+.05*rock+.16*shield+.36*hug*g.near-.12*cuddle-.1*g.sway-.22*g.brush*ease(.4,.6,f.brush)+.12*g.wipe;
    headQ.setFromEuler(euler.set(clamp(x,-1.1,1.1),clamp(y,-1.9,1.9),clamp(z,-.8,.8)));
    // A neck has its limits.
    tq.copy(trunkQ).invert().multiply(headQ);const a=2*acos(clamp(abs(tq.w),0,1));
    if(a>1.12){hq.identity().slerp(tq,1.12/a);tq.copy(hq);headQ.copy(trunkQ).multiply(tq)}
    neck.position.set(.012*hug*g.near,NECK*cloak.scale.y+.008*max(0,neckOut)+.024*min(0,neckOut)-.014*g.hunch,.004+.05*max(0,neckOut)+.026*min(0,neckOut));
    headAt.copy(neck.position).applyQuaternion(trunkQ).add(trunk.position).add(U.set(0,HEAD,0).applyQuaternion(headQ));
    film.neck.copy(tq);film.at.copy(neck.position);film.look=euler.y
  }

  // One wish for a hand: the palm at a point and facing n, its fingers along f, the
  // elbow towards e. Wishes are laid one over the other, each with its weight.
  function want(a,w,px,py,pz,nx,ny,nz,fx,fy,fz,ex,ey,ez){
    if(w<.001)return;
    Y.set(fx,fy,fz).normalize().negate();N.set(nx,ny,nz);X.copy(N).addScaledVector(Y,-N.dot(Y)).normalize().multiplyScalar(a.m);Z.crossVectors(X,Y);
    basis.makeBasis(X,Y,Z);hq.setFromRotationMatrix(basis);
    offset(a,film.open,U).applyQuaternion(hq);
    a.W.lerp(H.set(px,py,pz).sub(U),w);a.q.slerp(hq,w);
    a.E.lerp(H.set(ex,ey,ez).normalize(),w);a.w=1-(1-a.w)*(1-w)
  }
  // The same for a hand that simply wants to touch a point.
  function touch(a,w,x,y,z,flat,up=0){
    const s=a.s,o=a.top;U.set(x,y,z).sub(o);const l=U.length()||1,below=clamp((o.y-y)/.22),cup=ease(.045,.14,s*x)*.75;
    const fx=U.x/l,fy=U.y/l,fz=U.z/l;
    want(a,w,x,y,z,mix(-s*cup,-s*.04,flat),mix(mix(-.15,-1,below)*(1-.6*cup),.12,flat),mix(mix(1,.32,below)*(1-.7*cup),1,flat),
      mix(fx-s*.12*(1-cup),s*.05,flat),mix(fy+.12,1,flat),mix(fz,-.1,flat),s*mix(.75,.62,flat),mix(-.75,-1,flat),mix(-.35,-.15,flat));
    // An open palm that looks up at the sky: «give me your paw», «come and smell».
    if(up>.001)want(a,w*up,x,y,z,s*.12,1,-.16,-s*.18,-.06,1,s*.5,-1,-.55)
  }
  function handle(f,k,a,C,dt){
    const g=film,s=a.s,w=g.w,q=trunk.position;
    fq.copy(trunkQ).multiply(a.upper.quaternion).multiply(a.fore.quaternion);
    // A film begins with the elbows where they are.
    if(film.fresh)a.out.copy(a.elbow).sub(a.top);
    a.W.copy(a.elbow).add(U.set(0,-WRIST,0).applyQuaternion(fq));a.E.copy(C).normalize();a.q.copy(fq).multiply(tq.setFromAxisAngle(U.set(0,1,0),-s*EASY*(1-a.hold)));a.w=0;
    a.upper.position.set(s*(SPAN-.006*g.hunch),SHOULDER*cloak.scale.y+.024*g.hunch,.014*g.hunch+.036*k*clamp(f.cuddle));
    a.top.copy(a.upper.position).applyQuaternion(trunkQ).add(q);
    // `offer` and `fist` below zero are the left one.
    g.open=k*max(clamp(f.flat),.8*clamp(-s*f.offer))*clamp(s<0?f.right:f.left);g.fist=k*clamp(-s*f.fist)*clamp(s<0?f.right:f.left);const shut=clamp(num(f.grip),-1,1);form(a,max(s<0?S.hold:S.grab,g.fist,k*abs(shut)*clamp(s<0?f.right:f.left)),g.open);
    const T0=a.top,lift=(s>0?.1:.07)*g.laugh*(1+.3*sin(time*7.3+s));
    if(w>.001){
      // On one knee: the left hand on the raised knee, the other one easy at her side.
      if(s>0)want(a,w,kneeAt.x-.004+.03*g.p,kneeAt.y+.046+lift,kneeAt.z-.03-.5*lift+.02*g.p,-.1,-1,.12,-.5,-.12,1,.95,-.25-.6*g.laugh,-.5);
      else want(a,w,T0.x-.075,T0.y-.245+lift,T0.z+.125,.85,-.4,-.1,.25,-.55,.8,-.6,-.35,-1)
    }
    const cuddle=k*clamp(f.cuddle),hug=k*clamp(f.hug),shield=k*clamp(f.shield);
    if(cuddle>.001){
      // A bear hug: both arms round the big soft fellow, one hand above the other. The palms lie on
      // his belly from outside, the fingers towards the middle; both cats are measured in yard-touch.cjs.
      s<0?H.set(-.056,.142,.340):H.set(.07,.086,.355);H.applyQuaternion(trunkQ).add(q);const {x,y,z}=H;
      s<0?want(a,cuddle,x,y,z,.5,0,-.86,.9,.08,.4,-1,-.12,-.1):want(a,cuddle,x,y,z,-.5,.1,-.86,-.8,-.3,.45,1,-.2,-.1)
    }
    if(hug>.001)want(a,hug,f.gx-s*.012,f.gy+s*.022,f.gz+.066,s*.1,0,-1,-s,.05*s,-.25,s,-.35,-.05);
    if(shield>.001){
      const c=headAt;H.set(s*.03,s<0?.062:.028,s<0?.205:.185).applyQuaternion(headQ).add(c);
      const {x,y,z}=H,j=.012*sin(time*9+s)*shield;want(a,shield,x,y+j,z,.0,.12,1,-s*.42,1,-.12,s*.75,-1,.15)
    }
    if(s>0&&g.wipe>.001){
      // The back of the sleeve goes over the left cheek, twice, from the ear to the nose.
      const t=clamp(f.wipe),u=.5-.5*cos(clamp((t-.14)/.72)*tau*2);
      H.set(mix(.112,-.01,u),mix(-.05,-.064,u),mix(.092,.18,u)).applyQuaternion(headQ).add(headAt);
      want(a,g.wipe,H.x,H.y,H.z,.15,-.15,1,-1,.3,mix(.35,-.1,u),1,-.45,.35)
    }
    if(s>0&&g.brush>.001){
      // First the shoulder, twice outwards, then the top of the hat.
      const t=clamp(f.brush),up=ease(.4,.54,t),u=.5-.5*cos(clamp((t-.1)/.34)*tau*2),v=.5-.5*cos(clamp((t-.52)/.32)*tau*2);
      H.set(mix(-.035,-.15,u),mix(.315,.262,u)+.012*sin(PI*u),.055).applyQuaternion(trunkQ).add(q);
      const x=H.x,y=H.y,z=H.z;H.set(.105,.118+.02*v,mix(.075,-.02,v)).applyQuaternion(headQ).add(headAt);
      want(a,g.brush,mix(x,H.x,up),mix(y,H.y,up),mix(z,H.z,up)+.1*sin(PI*up)+.17*sin(PI*g.brush)*(1-up),mix(.3,-.6,up),-1,mix(-.25,-.1,up),mix(-1,-.45,up),mix(-.1,.5,up),mix(-.1,-.6,up),mix(.6,1,up),mix(-.7,-.1,up),mix(.5,.3,up))
    }
    const go=k*clamp(s<0?f.right:f.left);
    if(go>.001)s<0?touch(a,go,f.rx,f.ry,f.rz,clamp(f.flat),k*clamp(f.offer)):touch(a,go,f.lx,f.ly,f.lz,clamp(f.flat),k*clamp(-f.offer));
    // Round a stick: the thumb is up, the fingers go across in front of her.
    if(g.fist>.001)s<0?want(a,go*g.fist,f.rx,f.ry,f.rz,.75,0,-.65,.60,.30,.72,-.62,-1,-.15):want(a,go*g.fist,f.lx,f.ly,f.lz,-.75,0,-.65,-.60,.30,.72,.62,-1,-.15);
    if(shut&&go>.001){
      // Closed round a bar that lies across, whatever its height: the palm goes with the arm, over
      // her head it looks ahead, below her shoulder down. Round a rope or a pole: thumb up, palm inwards.
      s<0?H.set(f.rx,f.ry,f.rz):H.set(f.lx,f.ly,f.lz);const {x,y,z}=H,e=atan2(y-T0.y,max(.02,z-T0.z)),c=cos(e),i=sin(e);
      shut>0?want(a,go*shut,x,y,z,0,-c,i,-s*.06,i,c,s*.75,-.75,-.35):want(a,-go*shut,x,y,z,-s*.88,.05,-.3,-s*.25,.42,.86,s*.6,-1,-.25)
    }
    // The elbow swings round the line from the shoulder to the hand, it never jumps across.
    // Bent low over a cat her shoulder is where the hand should rest: then the hand goes down and ahead.
    U.subVectors(a.W,T0);
    if(w>.001&&U.lengthSq()<.0256){H.set(.25*s,-.8,.55).normalize();const b=U.dot(H),c=U.lengthSq()-.0256;a.W.addScaledVector(H,-b+sqrt(max(0,b*b-c)))}
    D.subVectors(a.W,T0).normalize();a.E.addScaledVector(D,-a.E.dot(D));a.out.addScaledVector(D,-a.out.dot(D)).normalize();
    if(a.E.lengthSq()>1e-4){
      a.E.normalize();const to=atan2(U.crossVectors(a.out,a.E).dot(D),a.out.dot(a.E)),by=clamp(to,-16*dt,16*dt);
      a.out.applyAxisAngle(D,by)
    }
    a.E.copy(a.out);
    reach(a.upper,a.fore,T0,a.W,a.E,ARM,WRIST,back,a.elbow);
    if(a.w<.001&&!a.bent)return;
    fq.copy(trunkQ).multiply(a.upper.quaternion).multiply(a.fore.quaternion).invert().multiply(a.q);
    wrist(a,fq,g.open,28*dt);
    // Whatever the wrist could not do the arm makes good, so that the palm really arrives.
    offset(a,g.open,H).applyQuaternion(a.q).add(a.W);
    U.copy(a.touch.position).applyQuaternion(a.fore.quaternion);U.y-=ARM;U.applyQuaternion(tq.copy(trunkQ).multiply(a.upper.quaternion)).add(T0);
    H.sub(U);if(H.lengthSq()>1e-6)reach(a.upper,a.fore,T0,a.W.add(H),a.E,ARM,WRIST,back,a.elbow)
  }
  // The throat belongs to the trunk. Bent far, it would come out beside the chin, so its
  // upper end goes with the head.
  const throat=torso.live.throat;
  function swallow(on){
    const {p,p0,n,n0}=soft,q=neck.quaternion;
    for(let o=throat.a*3;o<throat.b*3;o+=3){
      M.set(p0[o],p0[o+1],p0[o+2]);J.set(n0[o],n0[o+1],n0[o+2]);
      if(on){
        const e=ease(.3,.4,M.y);hq.identity().slerp(q,e);
        M.y-=NECK;M.applyQuaternion(hq).addScaledVector(neck.position,e);M.y+=NECK*(1-e);J.applyQuaternion(hq)
      }
      p[o]=M.x;p[o+1]=M.y;p[o+2]=M.z;n[o]=J.x;n[o+1]=J.y;n[o+2]=J.z
    }
  }
  // Back to the walk, without a trace.
  function undo(){
    film.on=false;film.w=film.s=film.sat=film.hang=film.feet=film.legs=film.gale=0;swallow(false);for(const a of arms)a.upper.position.set(a.s*SPAN,SHOULDER,0);
    neck.position.set(0,NECK,.004);cloak.scale.set(1,1,1);for(const l of legs)l.shin.children[0].scale.set(1,1,1);crest.scale.setScalar(BIG);shown.blink=-1
  }

  // ---- Riding and hanging. `ride` reads what a game wants of her hips and feet, before anything moves.
  // LOW is how far a foot hangs below the hips of somebody who sits. The sole is a point under the ball
  // of the foot: there a pedal is, or a rung.
  const LOW=.334,SPLAY=.1,sole=V(0,-ANKLE,.045),ankles=[V(),V()],pend={a:0,b:0,va:0,vb:0,at:V(),v:V(),on:false};
  function ride(f,k,dt){
    const g=film,r=clamp(num(f.right)),l=clamp(num(f.left)),loose=k*clamp(num(f.dangle));
    g.sat=k*clamp(num(f.hip));g.hang=loose*max(r,l)*(1-clamp(num(f.hip)));g.feet=k*clamp(num(f.feet));g.legs=max(g.sat,g.hang,g.feet);
    g.wr=r;g.wl=l;g.hy=num(f.hipy);g.hz=num(f.hipz);g.gale=k*clamp(num(f.whee));
    if(g.feet>0){
      g.stand=9;
      for(let i=0;i<2;i++){
        const s=pair[i],a=ankles[i];i?a.set(num(f.vx),num(f.vy),num(f.vz)):a.set(num(f.ux),num(f.uy),num(f.uz));
        a.sub(P.copy(sole).applyQuaternion(Q.setFromEuler(euler.set(num(f.toe),s*SPLAY,0))));
        // Without a seat she stands on them: as high as the lower foot lets her.
        const x=a.x-s*.053;g.stand=min(g.stand,a.y+.005+sqrt(max(.06,.346-x*x-a.z*a.z)))
      }
    }
    // Legs that hang are two pendulums on one string: what the body does they do a little later.
    if(!loose){pend.on=false;pend.a=pend.b=pend.va=pend.vb=0;return g.legs}
    root.updateWorldMatrix(true,false);const m=root.matrixWorld.elements;
    H.copy(trunk.position).applyMatrix4(root.matrixWorld);
    if(!pend.on||H.distanceTo(pend.at)>.6){pend.on=true;pend.at.copy(H);pend.v.set(0,0,0)}
    if(dt>0){
      U.subVectors(H,pend.at).multiplyScalar(1/dt);N.subVectors(U,pend.v).multiplyScalar(1/dt).clampLength(0,14);pend.v.copy(U);pend.at.copy(H);
      const n=ceil(dt*90),h=dt/n,az=(N.x*m[8]+N.y*m[9]+N.z*m[10])/.55,ax=(N.x*m[0]+N.y*m[1]+N.z*m[2])/.55;
      // How far the body itself is tilted: they hang straight down in the world.
      const ta=clamp(-m[9],-.9,.9),tb=clamp(-m[1],-.9,.9);
      for(let i=0;i<n;i++){
        pend.va+=(21*(ta-pend.a)-2.2*pend.va-az)*h;pend.a=clamp(pend.a+pend.va*h,-.85,.85);
        pend.vb+=(21*(tb-pend.b)-2.6*pend.vb-ax)*h;pend.b=clamp(pend.b+pend.vb*h,-.5,.5)
      }
    }
    return g.legs
  }

  const none={};
  // Returns true when a foot comes down.
  function update(dt,pose){
    pose=pose||none;const F=pose.fun&&pose.fun.k>0?pose.fun:null,K=F?clamp(F.k):0;
    if(F){film.fresh=!film.on;film.on=true}else if(film.on)undo();
    dt=clamp(num(dt),0,.1);time+=dt;
    const afoot=F?1-ride(F,K,dt):1;
    const k=r=>1-exp(-dt*r);
    S.speed+=(clamp(num(pose.speed))*afoot-S.speed)*k(14);
    // What is in her hands: `hold` the strap of the leash in the right one, `grab` something in the
    // left one, 1 a closed hand, .3 around a ball, `bar` the handle of the seesaw in both. Without
    // them her hands are open. Sitting in the car they lie in her `lap`.
    S.hold+=(clamp(num(pose.hold))-S.hold)*k(16);S.grab+=(clamp(num(pose.grab))-S.grab)*k(16);S.bar+=(clamp(num(pose.bar))-S.bar)*k(16);S.lap+=(clamp(num(pose.lap))-S.lap)*k(16);
    S.pull+=(clamp(num(pose.pull))-S.pull)*k(9);
    S.crouch+=(clamp(max(num(pose.crouch),num(pose.pet)))-S.crouch)*k(7.5);
    S.pet+=(clamp(num(pose.pet))-S.pet)*k(7);
    S.wave+=(clamp(num(pose.wave))-S.wave)*k(9);
    S.cheer+=(clamp(num(pose.cheer))-S.cheer)*k(11);
    S.look+=(clamp(num(pose.look),-1.25,1.25)-S.look)*k(8);
    S.aim=turn(0,S.aim+turn(S.aim,num(pose.aim))*k(10));
    S.throw=clamp(num(pose.throw));
    const {speed,pull,crouch,pet,wave,cheer}=S,stand=1-crouch;
    const m=ease(.015,.13,speed)*(1-.8*crouch),run=ease(.3,.85,speed),still=1-m;

    // Gait. A planted foot travels exactly as far back as she moves forward.
    const hz=1.0+1.12*pow(speed,.7),duty=.63-.27*speed,travel=RUN*speed*duty/hz*(1-.8*crouch);
    const before=stride;stride=(stride+dt*hz*min(1,speed*40))%1;
    hopTime=cheer>.02?hopTime+dt:0;
    const beat=hopTime*1.62%1,hopUp=beat<.3?0:4*(beat-.3)*(1-beat)/.49,squat=beat<.3?sin(beat/.3*PI):0;
    const hop=.17*hopUp*cheer,dip=squat*cheer;
    const swing=stride*tau,bounce=cos(2*swing-duty*tau);
    const breath=sin(time*2.1);

    // Hips and torso.
    const brace=pull*stand;
    const hipY=mix(HIP-LEG*(.004+.026*m+.014*run+.022*brace)+.0025*breath*still+LEG*bounce*(.007*m*(1-run)-.024*run)*(1-crouch),.318+.003*breath,crouch)-.09*dip+hop;
    const act=S.throw,wind=ease(.02,.34,act)*(1-ease(.42,.6,act)),fling=ease(.42,.62,act)*(1-ease(.74,.99,act)),busy=ease(.01,.12,act)*(1-ease(.86,1,act));
    const aimed=clamp(S.aim,-1.5,1.1);
    trunk.position.set(.010*cos(swing-duty*PI)*m*(1-run*.5)+.006*sin(time*.7)*still*stand,hipY,-.13*crouch-.055*brace-.02*wind+.03*fling);
    let pitch=(.05*m+.13*run)*(1-.5*brace)-.3*brace+.34*crouch+.12*pet*crouch+.1*dip-.06*cheer*hopUp-.12*wind+.2*fling;
    let yaw=-.13*cos(swing)*m*(1-.5*brace)+.26*brace*aimed+.45*wind-.4*fling+.42*pet*aimed+.1*S.look*still;
    let roll=.035*cos(swing-duty*PI)*m+.012*sin(time*.7)*still-.05*brace*sin(aimed)+.06*wave;
    trunk.rotation.order='YXZ';trunk.rotation.set(pitch,yaw,roll);
    if(F){
      const down=.05+.1*pull*stand+.16*crouch+.1*pet;
      stoop(F,K);nod(F,K,pitch,yaw,roll,down,clamp(S.look+pet*(1-abs(S.look))*aimed*.6,-1.2,1.2));
      pitch=trunk.rotation.x;yaw=trunk.rotation.y;roll=trunk.rotation.z
    }
    back.copy(trunk.quaternion).invert();

    // Legs.
    const amp=travel/2,lift=(.042+.11*run)*m,strike=.3*m,roll0=(.42+.34*run)*m;
    for(const l of legs){
      const t=(stride+(l.s>0?0:.5))%1;
      let z,p,y=0;
      if(t<duty){
        const s=t/duty;z=amp*(1-2*s);p=-strike*pow(1-min(1,s/.22),2)+roll0*pow(ease(.42,1,s),1.4)
      }else{
        const s=(t-duty)/(1-duty),g=-amp*(1-duty)/duty;
        const s2=s*s,s3=s2*s;
        z=amp*(4*s3*-1+6*s2-1)+g*(2*s3-3*s2+s);
        p=roll0*(1-s)*(1-s)*(1+2.6*s)*(1+.5*run*sin(PI*s))-strike*s2;
        y=lift*pow(sin(PI*pow(s,.8)),1.3)
      }
      // Braced against the dog one foot goes forward. Down in the squat both
      // feet stay flat enough to look stable, with the heels raised.
      z+=still*(brace*(l.s>0?.16:-.04)+stand*(l.s>0?.014:-.01))+crouch*(l.s>0?.09:.0)-.026*crouch;
      p+=.42*crouch*(l.s>0?.55:1.25)-.12*brace*still*(l.s>0?1:0);
      y+=hop;p+=.75*hopUp*cheer;z-=.06*hopUp*cheer;
      // Stretched like a rubber band she stands on tiptoe.
      if(F)p+=.4*max(0,film.sq)*(1-film.w);
      const a=p>0?BALL:-HEEL;
      const ay=ANKLE*cos(p)+a*sin(p),az=ANKLE*sin(p)-a*cos(p)+a;
      let splay=l.s*(.1*still+.22*crouch);
      A.set(l.s*.053,-.005,0).applyQuaternion(trunk.quaternion).add(trunk.position);
      B.set(l.s*mix(.056-.01*run,.088,max(crouch,brace*.6)),y+ay,z+az);
      C.set(splay+l.s*.06,0,1);
      if(film.w>0){
        // Down on the right knee. First the left foot steps forward, then the right one slides back on its toes.
        const u=l.s>0?ease(0,.62,film.w):ease(.14,.92,film.w),up=sin(PI*u);
        if(l.s>0){B.lerp(P.set(.132,ANKLE,.205),u);B.y+=.045*up;C.lerp(P.set(.42,0,1),u);p*=1-u;splay=mix(splay,.3,u)}
        else{B.lerp(P.set(-.074,.131,kneeZ-.286),u);B.y+=.018*up;C.lerp(P.set(kneeX,KNEE,kneeZ).sub(A),u);p=mix(p,1.17,u);splay=mix(splay,.06,u)}
      }
      if(film.s>0){
        // Sitting on the ground: both legs out in front, heels down, toes up, knees a little bent.
        const u=ease(0,.9,film.s);B.lerp(P.set(l.s*.128,.088,.505),u);C.lerp(P.set(l.s*.3,1,.15),u);p=mix(p,-.72,u);splay=mix(splay,l.s*.2,u)
      }
      if(film.legs>0){
        // Her legs are led by a saddle, a rung or nothing at all.
        const i=l.s>0?1:0,u=film.sat;
        if(u>0){
          // Nobody says where the feet go: on the ground, if it is near enough, or they hang from the knee.
          const free=max(1-film.sat,num(F.dangle)*K),drop=mix(clamp(A.y-ANKLE,.03,LOW),LOW,free),d=mix(.50,.425,ease(.05,LOW,drop)),off=ease(LOW,LOW+.05,A.y-ANKLE);
          P.set(l.s*.078,A.y-drop,A.z+sqrt(d*d-drop*drop));
          const swing=pend.a*.8+.05*sin(time*1.7+l.s)*max(free,off);P.z+=SHIN*sin(swing);P.y+=SHIN*(1-cos(swing));
          B.lerp(P,u);p=mix(p,mix(mix(-.62,0,ease(.02,.17,drop)),.38+.5*swing,max(free,off)),u);splay=mix(splay,l.s*.12,u)
        }
        if(film.hang>0){
          // Down from the hips, a little bent, each leg swings in its own time.
          const a=.06+pend.a+.05*sin(time*1.9+l.s*.8)+l.s*.04,b=pend.b+.02*sin(time*1.3),r=.578-.012*(1+l.s);
          B.lerp(P.set(A.x+l.s*.012+r*sin(b),A.y-r*cos(a)*cos(b),A.z+r*sin(a)),film.hang);p=mix(p,.72,film.hang);splay=mix(splay,l.s*.14,film.hang)
        }
        if(film.feet>0){B.lerp(ankles[i],film.feet);p=mix(p,num(F.toe),film.feet);splay=mix(splay,l.s*SPLAY,film.feet)}
        // The knee always bends ahead: below her it looks forward, in front of her it looks up.
        D.subVectors(B,A);const n=hypot(D.y,D.z)||1;C.lerp(P.set(splay*.8+l.s*.05,D.z/n,-D.y/n),film.legs)
      }
      reach(l.thigh,l.shin,A,B,C,THIGH,SHIN,null,l.knee);
      l.thigh.position.copy(A);
      Q.copy(l.thigh.quaternion).multiply(l.shin.quaternion).invert();
      l.foot.quaternion.copy(Q).multiply(R.setFromEuler(euler.set(p,splay,0)));
      P.copy(l.knee).sub(A).applyQuaternion(back);
      l.flex=atan2(P.z,-P.y)
    }
    if(F){
      // Folded this far both halves of a knee lie in one another: the lower one gives way.
      const thin=1-.04*film.w;for(const l of legs)l.shin.children[0].scale.set(thin,1,thin);
      kneeAt.copy(legs[1].knee)
    }

    // Arms. Offsets are measured from the shoulder.
    for(const a of arms){
      const s=a.s,o=P;
      const beatArm=cos(swing)*-s;
      // Free swing, elbows bent for a run.
      o.set(s*(.058+.012*run-.02*m),mix(-.278,-.185,run)*REACH+.06*abs(beatArm)*run,.036+m*(.06*run+beatArm*mix(.16,.21,run)));
      // Nobody hangs both arms alike: one is a little ahead, and each sways on its own.
      const idle=still*stand;o.x+=s*.004*sin(time*.61+s)*idle;o.y+=(s<0?.012:.004)*idle;o.z+=(s<0?.026:.002)*idle+.007*sin(time*.83+s*1.3)*idle;
      // What hangs in her hand keeps clear of her leg.
      if(s>0)o.x+=.034*min(1,S.grab*3.3);
      if(s<0){
        const ang=clamp(S.aim>2.5?S.aim-tau:S.aim,-1.9,.95);
        const r=mix(.2,.36,pull),h=mix(-.225+.012*bounce*m,-.095,pull);
        // Never closer than the belly, the strap has to hang in front of it.
        A.set(sin(ang)*r-.03,h,max(cos(ang)*r,winter?.178:.165)+.03*beatArm*m*(1-pull));
        o.lerp(A,.92*S.hold)
      }
      if(crouch>.001){A.set(s*-.005,-.21,.25);if(s<0)A.lerp(B.set(-.025+.06*sin(aimed),-.15,.265),S.hold);o.lerp(A,crouch)}
      if(s>0){
        // Reach down to the grass, or stroke the dog in the direction of aim.
        const busyDown=crouch*(1-pet);
        if(busyDown>.001){A.set(-.02,-.33+.014*sin(time*7),.165);o.lerp(A,busyDown)}
        if(pet>.001){
          const q=sin(time*4.6),far=.326+.03*q;
          A.set(sin(aimed)*far-.03*cos(aimed),.045-.02*q*q,cos(aimed)*far+.03*sin(aimed)+.025);o.lerp(A,pet)
        }
        if(wave>.001){A.set(.175+.07*sin(time*9.5),.25-.035*abs(sin(time*9.5)),.085);o.lerp(A,wave)}
        if(busy>.001){
          A.set(.12,.125,-.19).lerp(B.set(.025,.25,.25),fling);
          if(act>.62)A.lerp(B.set(-.11,-.19,.265),ease(.62,.86,act));
          o.lerp(A,busy)
        }
      }
      if(cheer>.001){A.set(s*(.125+.035*sin(time*11)),.295,.06);o.lerp(A,cheer*(s<0?.93:1))}
      if(S.bar+S.lap>.001){
        // The handle is where the plank has it, however she bends: 28 cm in front of her seat.
        A.set(s*SPAN,SHOULDER,0).applyQuaternion(trunk.quaternion).add(trunk.position);o.lerp(B.set(s*.098-A.x,trunk.position.y+.118-A.y,.284-A.z),S.bar);
        o.lerp(B.set(s*.072-A.x,trunk.position.y+(s<0?.082:.088)-A.y,(s<0?.15:.17)-A.z),S.lap*(s>0?1-max(wave,busy):1))
      }
      // Throwing is quick by itself, everything else may trail a little.
      a.at.lerp(o,s>0&&busy>.02?k(34):k(17));
      A.set(s*SPAN,SHOULDER,0).applyQuaternion(trunk.quaternion).add(trunk.position);
      B.copy(A).add(a.at);
      // Elbows turn with the arm: back when it hangs, down when it points ahead.
      const f=atan2(a.at.z,-a.at.y),up=ease(.02,.2,a.at.y);
      C.set(s*mix(.38,1,up),mix(-sin(f),-.75,up),mix(-cos(f),-.1,up));
      a.top.copy(A);reach(a.upper,a.fore,A,B,C,ARM,FORE+PALM-.008,back,a.elbow);
      if(F)handle(F,K,a,C,dt);else easy(a,dt)
    }

    // The head stays level and curious while the body works.
    const down=.05+.1*pull*stand+.16*crouch+.1*pet;
    const lookYaw=clamp(S.look+pet*(1-abs(S.look))*aimed*.6+.1*sin(time*.53)*sin(time*.31)*still*stand,-1.2,1.2);
    neck.rotation.order='YXZ';
    neck.rotation.set(-pitch*.82+down+.02*bounce*m-.2*cheer*hopUp+.012*breath*still,lookYaw-yaw*.85,-roll*.8+.05*sin(time*.61)*still+.09*wave-.1*pet);
    neck.position.y=NECK+.004*bounce*m;
    if(F){neck.position.copy(film.at);neck.quaternion.slerp(film.neck,K);swallow(true)}

    if(time>blinkAt+.17)blinkAt=time+2.4+1.3*sin(time*2.7);
    let blink=pow(max(0,1-abs(time-blinkAt-.085)/.085),.7);
    let joy=clamp(max(cheer*ease(.1,.5,hopUp)*.8,pet*ease(.2,.9,sin(time*.9)+.5)*.8));
    // Eyes run ahead of the head and drop to the dog while she is stroked.
    let gx=clamp(.0035*sin(S.look)+.0016*sin(time*.37)*sin(time*.83)*still+.003*pet*sin(aimed),-.004,.004),gy=-.0024*max(pet,crouch*.6);
    S.gx+=(gx-S.gx)*k(12);S.gy+=(gy-S.gy)*k(12);
    let open=clamp(.5+.5*cheer+.4*pet+.45*wave+.25*run+.2*pull),lx=S.gx,arc=0,wide=0,grin=0,puff=0,wink=0,full=0;
    if(F){
      const laugh=K*clamp(F.laugh),mouth=K*clamp(F.mouth),shut=max(K*clamp(F.shut),ease(.08,.55,laugh));
      puff=K*clamp(F.puff);wide=K*clamp(F.wide)*(1-shut);arc=ease(.08,.62,shut);
      blink=max(blink*(1-K)*(1-wide),ease(.3,.8,shut));joy=max(joy,.9*laugh,.55*shut,.35*mouth)*(1-puff)*(1-.8*wide);
      open=mix(mix(open,.34,K*clamp(F.shut)),1.12,max(mouth,laugh*(.82+.16*sin(time*14.6))))*(1-puff);grin=max(laugh,.6*mouth*(1-wide),.5*shut)*(1-puff)-1.9*puff;
      // Whatever pushes her head, her eyes stay with the friend in front of her.
      lx=mix(lx,clamp(-.0062*sin(film.look)-.004*film.brush*(clamp(F.brush)<.5?1:0),-.0045,.0045),K);
      // The eye closes under her own sleeve.
      wink=ease(.3,.95,film.wipe);full=K*clamp(F.cheek,-1,1);
      const yawn=K*clamp(num(F.yawn)),whee=K*clamp(num(F.whee));
      if(whee){
        // Joy at speed: a wide open laugh and shining eyes. With `shut` she squeezes them for joy.
        open=mix(open,1.08+.05*sin(time*9),whee);grin=mix(grin,1,whee);joy=mix(joy,max(joy,.55),whee);wide=max(wide,.55*whee*(1-shut))
      }
      if(yawn){
        const y=ease(0,.7,yawn);blink=max(blink,ease(.1,.55,yawn));arc=max(arc,y);wide*=1-y;joy*=1-.7*y;open=mix(open,1.62,yawn);grin=mix(grin,-2.6,y)
      }
      // With something in the mouth one keeps it shut.
      if(full){open*=1-.8*abs(full);grin*=1-.45*abs(full)}
    }
    faceShape(round(blink*24)/24,round(joy*24)/24,round(open*24)/24,round(lx*5000)/5000,round(S.gy*5000)/5000,arc,wide,grin,puff,wink,round(full*24)/24);
    relax();sway(dt,sin(time*1.1)*still);hem(-.05*m-.1*run+.03*bounce*m);
    return m>.3&&(before<.5)!==(stride<.5)
  }
  for(let i=0;i<12;i++)update(.05);
  time=0;blinkAt=1.9;
  // What the others may touch. The knee is the one that stays up when she kneels.
  const spotOn=(parent,x,y,z)=>{const o=new T.Object3D();o.position.set(x,y,z);parent.add(o);return o},sides=f=>[f(-1),f(1)];
  const points={mouth:spotOn(crest,0,MOUTH,face(0,MOUTH)+.004),nose:spotOn(crest,0,NOSE+.003,face(0,NOSE+.003)+.001),crown:spotOn(crest,0,TOP+(winter?.024:.012),-.004),
    cheek:sides(s=>spotOn(crest,s*.06,-.056,face(.06,-.056)+.002)),neck:spotOn(trunk,0,winter?.325:.33,winter?.06:.03),chest:spotOn(trunk,0,.17,body.front(0,.17)),
    shoulder:sides(s=>spotOn(trunk,s*(SPAN+.008),SHOULDER+.044,0)),knee:spotOn(legs[1].thigh,0,-THIGH+.012,winter?.047:.05),palm:arms.map(a=>a.touch),cradle:spotOn(trunk,0,-.235,.2),
    // Under the balls of her feet, the right one first: where `ux uy uz` and `vx vy vz` lead them.
    sole:legs.map(l=>spotOn(l.foot,0,sole.y,sole.z)),knees:legs.map(l=>spotOn(l.shin,0,0,0))};
  return {root,hand:right.palm,left:leftArm.palm,points,update,settle(){loose=false}}
}
