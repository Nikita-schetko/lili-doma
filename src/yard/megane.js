// The car of Grandma and Grandpa: a blue-grey hatchback with a falling roof, thick rear
// pillars and a wide smile. Made like kadjar.js: one welded skin, one sheet of drawings,
// and "bones", small matrices in the vertex shader, for everything that moves.
//   makeMegane(season) → {root,update(dt,s),seats:{driver,front,child},height,roof(x,z),bonnet(x,z),...}
//   Nose towards +z, origin on the ground in the middle, the car's left is +x.
//   s = {doorL,doorR,backL,backR,trunk, windowL,windowR (1 is down), lights,
//        blink (1 left, -1 right, 2 both), wipers (0 parked .. 1 upright, just as given),
//        steer -1..1, bounce, lean (1 lowers the left side), snow}. A missing number is 0.
// A seat is the top of its cushion, where the hips rest; in front the carpet is .27 below it.
// Whoever is added to a seat rides on the springs. Two draw calls: everything solid, and
// everything one sees through (panes, shining lamps, the soft shade on the ground).
import * as T from 'three';
import {texture} from '../kit.js';
import {line,trace,fill,stroke,hole,clay,range,place,flipX,boneGLSL,skyGLSL} from './kadjar.js';

const {PI,sin,cos,abs,min,max,hypot,sign,pow,exp}=Math,tau=PI*2;
const clamp=(v,a=0,b=1)=>min(b,max(a,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=(v,a=0,b=1)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
const lerp3=(p,q,t)=>[mix(p[0],q[0],t),mix(p[1],q[1],t),mix(p[2],q[2],t)];
const blue=0x5f86a8,plastic=0x24272c,gloss=0x0d0f12,chrome=0xdfe4e9,silver=0xa4a9af,alloy=0x93949b,rubber=0x1a1b1f,seat=0x454953,cloth=0x656b78,trim=0x353942,red=0xc9302c;
// FRONT and PANE are followed by their twins on the right, see sheet() in kadjar.js.
const BODY=0,BACK=1,FRONT=3,WHEEL=5,WIPER=9,WIPEBACK=11,HELM=12,PANE=13,GATE=15,BONES=16;
const AF=1.26,AR=-1.32,R0=.32;

// ---- The shape ------------------------------------------------------------
// Outline from above, from the middle of the nose round the left side to the middle of the
// tail. `s` is the way along it in metres.
const outline=[[0,2.1],[.24,2.09],[.44,2.052],[.6,1.98],[.72,1.862],[.795,1.7],[.838,1.5],[.86,1.26],[.866,1],[.861,.65],[.857,.2],[.859,-.3],[.868,-.75],[.881,-1.15],[.882,-1.4],[.864,-1.64],[.812,-1.83],[.72,-1.955],[.56,-2.04],[.32,-2.087],[0,-2.1]];
const plan=(()=>{
  const fx=line(outline.map((p,i)=>[i,p[0]])),fz=line(outline.map((p,i)=>[i,p[1]])),raw=[],n=900;let len=0;
  for(let i=0;i<=n;i++){const t=i/n*(outline.length-1),x=fx(t),z=fz(t);if(i)len+=hypot(x-raw[i-1][0],z-raw[i-1][1]);raw.push([x,z,len])}
  // Where the number c of the line passes v between two of its points
  const cross=(c,v,a,b)=>{const up=raw[b][c]>raw[a][c];while(b-a>1){const m=(a+b)>>1;if(raw[m][c]>v===up)b=m;else a=m}const p=raw[a],q=raw[b];return p[2]+(q[2]-p[2])*clamp((v-p[c])/((q[c]-p[c])||1))};
  const at=s=>{
    s=clamp(s,0,len);let a=0,b=n;while(b-a>1){const m=(a+b)>>1;if(raw[m][2]>s)b=m;else a=m}
    const p=raw[a],q=raw[b],t=(s-p[2])/((q[2]-p[2])||1),l=hypot(q[0]-p[0],q[1]-p[1])||1;
    return {x:mix(p[0],q[0],t),z:mix(p[1],q[1],t),nx:-(q[1]-p[1])/l,nz:(q[0]-p[0])/l}
  };
  let wide=0;while(raw[wide+1][0]>=raw[wide][0])wide++;const last=raw.reduce((m,p,i)=>p[0]>raw[m][0]?i:m,0);
  return {len,at,ofZ:z=>cross(1,z,0,n),nose:x=>cross(0,x,0,wide),tail:x=>cross(0,x,last,n)}
})();
const L=plan.len,sz=plan.ofZ,sx=plan.nose,tx=x=>L-plan.tail(x),tz=z=>L-plan.ofZ(z);
// Where the side turns into the bonnet, the windows and the rear glass
const crest=line([[0,.735],[sx(.3),.742],[sx(.5),.757],[sx(.66),.784],[sz(1.8),.82],[sz(1.6),.868],[sz(1.4),.912],[sz(1.2),.944],[sz(.95),.966],[sz(.7),.968],[sz(.3),.974],[sz(-.2),.994],[sz(-.7),1.036],[sz(-1.1),1.074],[sz(-1.4),1.09],[sz(-1.62),1.082],[L-.75,1.055],[L-.5,1.026],[L-.25,1.006],[L,1]]);
const inset={
  nose:line([[.18,.12],[.27,.045],[.35,.014],[.44,0],[.54,0],[.62,.012],[.7,.036],[.8,.074],[.9,.118],[1,.172]]),
  side:line([[.18,.075],[.28,.026],[.36,.012],[.46,.016],[.6,0],[.72,0],[.82,.006],[.9,.018],[.96,.036],[1,.056]]),
  tail:line([[.18,.12],[.28,.045],[.4,.01],[.5,0],[.6,.008],[.7,.032],[.8,.066],[.88,.102],[.95,.146],[1,.19]])
};
const bump=v=>exp(-v*v);
function skirt(s,y,out=0){
  const p=plan.at(s),top=crest(s),Y=y>.6?.6+(y-.6)*.4/(top-.6):y,f=smooth(p.z,1.45,1.95),r=smooth(-p.z,1.5,1.94);
  let d=f*inset.nose(Y)+r*inset.tail(Y)+(1-f-r)*inset.side(Y);
  // Shoulders over the wheels, a hollow along the doors
  d-=.017*bump((abs(p.z+.03)-1.29)/.4)*bump((y-.72)/.17);d+=.013*bump(p.z/.8)*bump((y-.53)/.17);
  return [p.x-p.nx*(d-out),y,p.z-p.nz*(d-out)]
}
// The cut of the tailgate, measured from the middle of the tail
const cut=line([[.58,.6],[.68,.632],[.8,.655],[.9,.662],[1,.655],[1.07,.64]]);
let heel=L-.64;for(let i=0;i<4;i++)heel=L-cut(crest(heel));
const toe=skirt(heel,crest(heel)),HIP=-1.5;
// Edge of the roof seen from the side. Behind HIP it runs straight down to the lamps.
const hip=[.536,1.288,HIP],edgeY=line([[HIP,hip[1]],[-1.2,1.334],[-.9,1.366],[-.5,1.392],[-.1,1.396],[.06,1.382],[.2,1.346],[.42,1.256],[.6,1.166],[.78,1.066],[.95,.966]]);
const edgeX=line([[HIP,hip[0]],[-1.1,.562],[-.6,.583],[0,.588],[.2,.58],[.6,.664],[.95,.752]]);
const slope=(z,i)=>mix(toe[i],hip[i],clamp((z-toe[2])/(HIP-toe[2])));
const eaveY=z=>z<HIP?slope(z,1):edgeY(z),eaveX=z=>z<HIP?slope(z,0):edgeX(z);
const ridge=line([[HIP,1.342],[-1.2,1.392],[-.9,1.43],[-.5,1.462],[-.2,1.47],[.05,1.458],[.2,1.434],[.3,1.408]]);
const FOOT=.95,BROW=.2;
const roofPoint=(u,z)=>{const q=(BROW-z)/(BROW-HIP),c=z+.075*(1-u*u)*(1-q)*(1-q);return [u*eaveX(z),eaveY(z)+(ridge(c)-eaveY(z))*(1-pow(abs(u),2.7)),c]};
// The side with the windows: `v` climbs from the belt to the roof
const canopy=(s,v,out=0)=>{const b=skirt(s,crest(s)),z=b[2],k=v*(.78+.22*v);return [mix(b[0],eaveX(z),k)+out,mix(b[1],max(b[1],eaveY(z)),v),z]};
// A point of the side, wherever it is
const belt=z=>crest(sz(z));
const flank=(z,y,out=0)=>{const s=sz(z),c=crest(s);if(y<=c)return skirt(s,y,out);const e=eaveY(skirt(s,c)[2]);return canopy(s,clamp((y-c)/max(.001,e-c)),out)};
// Both big panes are stretched between four edges, so that they fit without a gap.
const wind=(u,v,out=0)=>{
  const b=1-u*u,z=mix(FOOT,BROW,v),x0=eaveX(FOOT),t=roofPoint(u,BROW),e=[eaveX(z)-mix(x0,eaveX(BROW),v),eaveY(z)-mix(eaveY(FOOT),eaveY(BROW),v)],k=sin(PI*v)*b*.026;
  return [mix(u*x0,t[0],v)+u*e[0],mix(eaveY(FOOT)+.03*b,t[1],v)+e[1]*u*u+k+out*.86,mix(FOOT+.215*b,t[2],v)+k*.8+out*.5]
};
const back=(u,v,out=0)=>{
  const s=L-abs(u)*(L-heel),a=skirt(s,crest(s)),b=[hip[0]*abs(u),hip[1]-.004*(1-u*u),mix(-1.63,HIP,u*u)],p=lerp3(a,b,v),k=.024*sin(PI*v)*(1-pow(abs(u),4));
  return [sign(u)*p[0],p[1]+k+out*.55,p[2]-k-out*.82]
};
// The roof ends in a lip over the rear glass.
const tip=u=>[hip[0]*u*(1.04-.04*u*u),1.312-(1.312-hip[1])*u*u,mix(-1.745,HIP,pow(abs(u),2.6))];
// The doors seen from the side. A is the seam at the front wing, B between the doors, C
// behind; `lid` is the upper edge of both.
const cutA=line([[.3,.63],[.335,.685],[.42,.728],[.6,.768],[.8,.792],[.968,.8]]),cutB=line([[.3,-.25],[.6,-.262],[.9,-.285],[1,-.3],[1.36,-.365]]);
const cutC=line([[.3,-.6],[.335,-.655],[.42,-.72],[.52,-.785],[.64,-.866],[.76,-.95],[.88,-1.022],[1,-1.075],[1.08,-1.098],[1.16,-1.098],[1.24,-1.066],[1.31,-1.0]]);
const lid=line([[-1.1,1.294],[-.9,1.321],[-.5,1.35],[-.1,1.353],[.06,1.339],[.2,1.303],[.42,1.209],[.6,1.116],[.8,.968]]);
const top=c=>{let z=c(1.3);for(let i=0;i<6;i++)z=c(lid(z));return z},topB=top(cutB),topC=top(cutC);
const levels=[.18,.3,.335,.42,.52,.6,.69,.79,.87,.93,.97,1],yAt=(s,Y)=>Y>.6?.6+(Y-.6)*(crest(s)-.6)/.4:Y;
const seamAt=(c,Y)=>{let s=sz(c(Y));for(let i=0;i<4;i++)s=sz(c(yAt(s,Y)));return s};
const gateAt=Y=>{let s=heel;for(let i=0;i<4;i++)s=L-cut(yAt(s,Y));return s};

// ---- One sheet of drawings ------------------------------------------------
const wide=2048,tall=1024,D=500,H=290,EDGE=8,low=.17;
const cell={nose:[14,12,1536,446],tail:[14,476,1260,472],hood:[1576,12,246,372],lamp:[1300,488,300,120],lampTail:[1300,632,290,112],glow:[1300,768,96,96],shade:[1420,768,160,96],dash:[1630,488,200,100],cover:[1630,620,96,96],hub:[1400,890,120,120]};
const uv=(x,y)=>[x/wide,1-y/tall];
const noseUV=(s,y)=>uv(cell.nose[0]+s*D,cell.nose[1]+cell.nose[3]-(y-low)*D);
const tailUV=(t,y)=>uv(cell.tail[0]+t*D,cell.tail[1]+cell.tail[3]-(y-low)*D);
const hoodUV=(x,z)=>uv(cell.hood[0]+abs(x)*H,cell.hood[1]+(z-.85)*H);
const cellUV=(n,u,v)=>uv(cell[n][0]+.5+u*(cell[n][2]-1),cell[n][1]+.5+(1-v)*(cell[n][3]-1));
const LAMP=300,lampUV=(s,y)=>uv(cell.lamp[0]+(s-sx(.36))*LAMP,cell.lamp[1]+cell.lamp[3]-(y-.57)*LAMP),lampTailUV=(t,y)=>uv(cell.lampTail[0]+(t-tx(.36))*LAMP,cell.lampTail[1]+cell.lampTail[3]-(y-.7)*LAMP);

const N=(x,y,k)=>[sx(x),y,k],S=(z,y,k)=>[sz(z),y,k],R=(x,y,k)=>[tx(x),y,k],B=(z,y,k)=>[tz(z),y,k];
const paint='#5f86a8',seam='#1c2632',ink='#15171b',deep='18,32,50',pale='214,232,248';
// A soft stroke of the airbrush: it comes and goes over the parts `e0` and `e1` of its way; 0 is
// for an end that lies out of sight. Its layers are the contour lines of that one soft hill; a
// layer thinner than .03 would be rounded to a wrong colour by the canvas.
const veil=(k,rgb,a,w,pts,e0=.25,e1=e0)=>{
  const n=pts.length-1,m=min(12,max(4,Math.round(a/.034))),fx=line(pts.map((p,i)=>[i,p[0]])),fy=line(pts.map((p,i)=>[i,p[1]])),q=range(60,t=>[fx(t*n),fy(t*n)]);
  const N=q.map((p,i)=>{const b=q[max(0,i-1)],c=q[min(60,i+1)],l=hypot(c[0]-b[0],c[1]-b[1])||1;return [(b[1]-c[1])/l,(c[0]-b[0])/l]});
  const full=q.map((p,i)=>(e0?smooth(i/60/e0):1)*(e1?smooth((1-i/60)/e1):1));k.fillStyle='rgba('+rgb+','+a/m+')';
  for(let i=0;i<m;i++){
    const h=full.map(f=>{const g=f>0?(i+.5)/m/f:1;return g<1?w/2*Math.sqrt(1-Math.sqrt(g)):0}),from=h.findIndex(v=>v>0);if(from<0)continue;let to=60;while(!h[to])to--;
    k.beginPath();for(let j=from;j<=to;j++)k.lineTo(q[j][0]+N[j][0]*h[j],q[j][1]+N[j][1]*h[j]);for(let j=to;j>=from;j--)k.lineTo(q[j][0]-N[j][0]*h[j],q[j][1]-N[j][1]*h[j]);k.closePath();k.fill()
  }
};
const arch=(z,r,f,from=-.6,to=PI+.6,n=30)=>{const a=[];for(let i=0;i<=n;i++){const q=mix(from,to,i/n);a.push([f(z+cos(q)*r),.325+sin(q)*r])}return a};
// Clear glass over a drawing: a little transparent on the sheet means polished to the shader.
const glaze=(k,pts)=>{k.save();k.globalCompositeOperation='destination-out';fill(k,'rgba(0,0,0,.2)',pts);k.restore()};
const seamline=(k,c,f,from,to)=>{const a=[];for(let i=0;i<=16;i++){const y=mix(from,to,i/16);a.push([f(c(y)),y])}return a};

const lampShape=[N(.385,.652,1),N(.5,.702),N(.62,.745),S(1.86,.778),S(1.72,.812),S(1.56,.856),S(1.395,.898,1),S(1.5,.826),S(1.62,.757),S(1.75,.686),S(1.865,.636),N(.64,.608),N(.53,.598),N(.44,.614)];
function headlamp(k,lit){
  const eyes=[[sx(.545),.652,.037],[sz(1.86),.704,.045]];
  if(!lit){
    fill(k,'#17191c',lampShape);k.save();trace(k,lampShape);k.clip();
    const g=k.createLinearGradient(sx(.4),0,sz(1.45),0);g.addColorStop(0,'#3a3d41');g.addColorStop(.45,'#6e7277');g.addColorStop(1,'#a3a7ab');
    k.fillStyle=g;k.fillRect(sx(.36),.55,1.4,.4);
    // The dark bowl behind the eyes, bright ribs above, amber in the corner
    stroke(k,'#26282c',.075,[N(.42,.638),N(.6,.672),S(1.84,.7),S(1.72,.735),S(1.6,.79)]);
    fill(k,'#d8862c',[S(1.68,.79),S(1.58,.832),S(1.47,.868),S(1.55,.815),S(1.63,.772)]);stroke(k,'#ffc27a',.007,[S(1.66,.79),S(1.57,.827),S(1.49,.856)]);
    stroke(k,'#eceff2',.011,[N(.42,.652),N(.52,.69),N(.63,.728),S(1.85,.762),S(1.72,.796),S(1.57,.839)]);
    stroke(k,'#c9cdd1',.007,[N(.46,.62),N(.56,.613),N(.65,.624),S(1.85,.652),S(1.74,.704),S(1.64,.758)])
  }
  for(const [s,y,r] of eyes){
    const o=(c,q,a=0,b=0)=>{k.fillStyle=c;k.beginPath();k.arc(s+a,y+b,q,0,7);k.fill()};
    if(lit){k.save();k.shadowColor='#d8ecff';k.shadowBlur=20;o('#fff',r*.8);k.restore()}
    else{o('#dfe2e5',r*1.12);o('#3b3e42',r*.98);o('#8d9196',r*.8);o('#1b1d20',r*.66);o('#5b6066',r*.42,-.006,.007);o('#f7fafc',r*.17,-.012,.014)}
  }
  if(lit)stroke(k,'rgba(255,255,255,.8)',.016,[N(.42,.65),N(.52,.688),N(.63,.726),S(1.85,.76),S(1.72,.793)]);
  else{k.restore();stroke(k,'#24282d',.007,lampShape,true);glaze(k,lampShape)}
}
const tailShape=[R(.385,.792,1),R(.5,.862),R(.63,.914),B(-1.93,.955),B(-1.8,.986),B(-1.6,1.008,1),B(-1.68,.93),B(-1.78,.848),B(-1.89,.776),R(.7,.738),R(.58,.724),R(.46,.742)];
const tailRing=[R(.635,.822),R(.7,.868),B(-1.91,.9),B(-1.8,.932),B(-1.73,.94),B(-1.79,.88),B(-1.88,.815),R(.7,.782)];
function taillamp(k,lit){
  k.save();
  if(lit){k.shadowColor='#ff2020';k.shadowBlur=16;fill(k,'#ff3026',tailRing);stroke(k,'#ff6a50',.02,[R(.43,.79),R(.52,.843),R(.63,.885)]);k.restore();return}
  fill(k,'#a30f17',tailShape);trace(k,tailShape);k.clip();
  stroke(k,'#d9262b',.034,[R(.41,.812),R(.52,.858),R(.65,.905),B(-1.9,.95),B(-1.78,.977),B(-1.6,1)]);stroke(k,'#6d0911',.026,[R(.42,.755),R(.58,.732),R(.7,.745),B(-1.88,.788),B(-1.78,.86),B(-1.68,.94)]);
  fill(k,'#e23a35',tailRing);stroke(k,'#ff8a78',.008,tailRing,true);stroke(k,'#b81a20',.03,[R(.69,.83),B(-1.92,.862),B(-1.84,.888)]);
  // The clear part on the tailgate
  fill(k,'#dfe1e3',[R(.43,.777),R(.52,.826),R(.6,.85),R(.605,.782),R(.52,.762)]);fill(k,'#f0a04a',[R(.45,.774),R(.52,.79),R(.6,.804),R(.603,.784),R(.52,.765)]);stroke(k,'#9da2a7',.004,[R(.44,.776),R(.53,.8),R(.6,.818)]);
  stroke(k,'#ff9a88',.005,[R(.45,.822),R(.58,.878),R(.68,.918),B(-1.86,.96)]);k.restore();
  stroke(k,'#3a0a0f',.006,tailShape,true);glaze(k,tailShape)
}
// Light and shade that every panel of the side has
function flanks(k,f){
  const g=k.createLinearGradient(0,.2,0,.72);g.addColorStop(0,'rgba('+deep+',.62)');g.addColorStop(.42,'rgba('+deep+',.2)');g.addColorStop(1,'rgba('+deep+',0)');k.fillStyle=g;k.fillRect(0,-.1,3.4,1.5);
  // The shoulder line climbs from lamp to lamp, a soft hollow lies below it. Both are drawn whole
  // on either sheet, so they meet at the seam between the doors.
  const way=(...p)=>p.map(([z,y])=>[f(z),y]);
  veil(k,pale,.36,.05,way([1.5,.85],[1.3,.857],[1,.859],[.6,.868],[.2,.88],[-.2,.892],[-.6,.908],[-1,.925],[-1.4,.94],[-1.72,.947]),.16,.12);
  veil(k,deep,.3,.095,way([1.46,.806],[1.3,.81],[1,.807],[.6,.814],[.2,.826],[-.2,.838],[-.6,.853],[-1,.87],[-1.4,.886],[-1.66,.897]),.18,.2)
}
const bow=(k,rgb,a,w,z,r,f)=>veil(k,rgb,a,w,arch(z,r,f,-.2,PI+.2),.3);
const recess=(k,s,y)=>{k.save();k.translate(s,y);k.scale(1,.42);const g=k.createRadialGradient(0,.01,.004,0,.01,.085);g.addColorStop(0,'rgba('+deep+',.75)');g.addColorStop(1,'rgba('+deep+',0)');k.fillStyle=g;k.fillRect(-.1,-.1,.2,.2);k.restore()};
// The point of the nose whose distance from the middle is x, for lines that come down from the bonnet
const across=(x,y)=>{let s=sx(x);for(let i=0;i<5;i++)s+=x-skirt(s,y)[0];return [s,y]};
// A fold pressed into the metal along `pts`, from the badge outwards: a crisp bright edge and a
// narrow shadow beside it on a soft swell. `map` brings its points to the sheet.
const crease=(k,pts,map,e0,e1)=>{
  const aside=o=>pts.map((p,i)=>{const a=pts[max(0,i-1)],b=pts[min(pts.length-1,i+1)],x=b[0]-a[0],y=b[1]-a[1],l=hypot(x,y);return map(p[0]-y/l*o,p[1]+x/l*o)});
  veil(k,deep,.14,.15,aside(-.05),e0,e1);veil(k,pale,.15,.1,aside(.034),e0,e1);veil(k,deep,.36,.036,aside(-.012),e0,e1);veil(k,pale,.62,.02,aside(.006),e0,e1)
};
// The gap between bonnet and wing, and where it comes over the edge of the bonnet
const shut=line([[1.05,.69],[1.25,.685],[1.45,.67],[1.62,.64],[1.8,.585],[1.92,.54]]);
const shutS=(()=>{let a=sx(.4),b=sz(1.3);for(let i=0;i<30;i++){const s=(a+b)/2,p=skirt(s,crest(s));if(p[0]<shut(p[2]))a=s;else b=s}return a})();
function drawNose(k){
  k.fillStyle=paint;k.fillRect(0,-.1,3.4,1.5);flanks(k,sz);
  bow(k,deep,.36,.11,AF,.42,sz);bow(k,pale,.36,.085,AF,.485,sz);
  // The folds of the bonnet run on as the edges of the beak round the badge; a slot on each side
  crease(k,[[.112,.8],[.114,.75],[.117,.71],[.124,.67],[.146,.63],[.196,.597],[.28,.576],[.4,.57],[.52,.578]],across,0,.55);
  fill(k,'#0b0c0f',[N(.127,.712,1),N(.24,.72),N(.36,.716,1),N(.352,.69),N(.3,.672),N(.2,.657),N(.14,.655,1)]);stroke(k,'#41464d',.006,[N(.137,.686),N(.24,.69),N(.345,.702)]);stroke(k,'#aeb6be',.006,[N(.142,.65),N(.2,.651),N(.3,.666),N(.355,.685)]);
  // The smile: wide, dark, with corners that go up
  const smile=[[0,.424,1],N(.2,.426),N(.38,.436),N(.52,.462),N(.625,.51,1),N(.6,.42),N(.52,.332),N(.4,.276),N(.22,.25),[0,.243,1]];
  veil(k,pale,.55,.036,[[0,.445],N(.2,.447),N(.38,.458),N(.53,.488),N(.63,.535),N(.67,.565)],0,.4);
  fill(k,'#0c0d10',smile);k.save();trace(k,smile);k.clip();
  for(let i=0;i<4;i++){const y=.392-i*.036;stroke(k,'#33373d',.013,[[0,y],N(.2,y+.002),N(.4,y+.01),N(.6,y+.034)]);stroke(k,'#596069',.003,[[0,y+.006],N(.2,y+.008),N(.4,y+.016),N(.6,y+.04)])}
  k.restore();stroke(k,'#2a3a4b',.006,smile);stroke(k,'rgba('+pale+',.65)',.007,[[0,.236],N(.22,.243),N(.41,.269),N(.535,.327),N(.618,.42)]);
  // Fog lamps in their pits, the dark lip
  fill(k,'#101215',[N(.672,.452),S(1.875,.47),S(1.8,.446),S(1.795,.372),S(1.86,.33),N(.68,.33),N(.655,.385)]);
  fill(k,'#1e2126',[[0,.21,1],N(.3,.214),N(.55,.236),N(.7,.268),S(1.75,.262),S(1.6,.26,1),S(1.6,.05,1),[0,.05,1]]);
  // The washer, the towing eye, the seam between bumper and wing
  k.strokeStyle='rgba(20,30,42,.55)';k.lineWidth=.0045;k.strokeRect(sx(.36),.486,.05,.05);
  // The gap beside the bonnet comes down to the lamp
  for(const [c,w,o] of [['rgba('+pale+',.34)',.006,-.012],[seam,.009,0]])stroke(k,c,w,[[shutS+o-.006,crest(shutS)+.03],[shutS+o,crest(shutS)],[shutS+o+.012,crest(shutS)-.05]]);
  headlamp(k);stroke(k,seam,.006,[S(1.772,.674),S(1.71,.626),S(1.63,.574),S(1.556,.534)]);
  // Doors
  fill(k,'#181a1e',[S(.93,.05,1),S(.93,.232,1),S(.3,.226),S(-.4,.226),[3.3,.226,1],[3.3,.05,1]]);
  const a=seamline(k,cutA,sz,.3,.98),b=seamline(k,cutB,sz,.3,1.02);
  stroke(k,'rgba('+pale+',.34)',.007,a.map(p=>[p[0]+.008,p[1]]));stroke(k,'rgba('+pale+',.34)',.007,b.map(p=>[p[0]+.008,p[1]]));stroke(k,seam,.009,a);stroke(k,seam,.011,b);
  stroke(k,seam,.01,[S(.63,.3),S(.2,.3),S(-.4,.3)]);recess(k,sz(-.15),.832);
  hole(k,arch(AF,.366,sz,0,tau));
  hole(k,[[-.1,0,1],[-.1,.196,1],N(.45,.2),S(1.72,.225,1),S(1.6,.24,1),[3.4,.196,1],[3.4,0,1]])
}
function drawTail(k){
  k.fillStyle=paint;k.fillRect(0,-.1,3.4,1.5);flanks(k,tz);
  bow(k,deep,.36,.11,AR,.42,tz);bow(k,pale,.36,.085,AR,.485,tz);
  // A round tail: a bright ledge above the bumper, a shade below the badge
  veil(k,pale,.55,.052,[[0,.61],R(.4,.612),R(.7,.622),B(-1.85,.64),B(-1.72,.652),B(-1.6,.66)],0,.42);veil(k,deep,.42,.075,[[0,.675],R(.3,.68),R(.6,.693),R(.72,.7),B(-1.86,.706),B(-1.76,.71)],0,.5);veil(k,pale,.34,.062,[[0,.93],R(.25,.93),R(.45,.932),R(.62,.945),B(-1.85,.995),B(-1.7,1.03),B(-1.5,1.045)],0,.45);
  // Bumper: a shelf for the plate, reflectors, the dark lip
  veil(k,deep,.36,.052,[[0,.545],R(.2,.545),R(.34,.543),R(.42,.52),R(.445,.46),R(.45,.4)],0,.45);
  fill(k,'#1e2126',[[0,.34,1],R(.4,.342),R(.62,.352),B(-1.9,.372),B(-1.76,.385),B(-1.66,.37,1),B(-1.6,.05,1),[0,.05,1]]);stroke(k,'#4c525b',.006,[[0,.342],R(.4,.344),R(.62,.354),B(-1.9,.374),B(-1.76,.387)]);
  fill(k,'#b51a20',[R(.6,.43,1),R(.7,.44),B(-1.88,.45,1),B(-1.9,.418),R(.7,.405),R(.61,.4,1)]);stroke(k,'#ff7a6c',.005,[R(.62,.423),R(.71,.431),B(-1.9,.439)]);
  taillamp(k);
  const g=[];for(let y=1.02;y>.6;y-=.05)g.push([cut(y),y]);g.push([cut(.6),.6]);
  stroke(k,seam,.009,g);stroke(k,seam,.009,[[0,.6],R(.4,.6),R(.585,.6)]);
  stroke(k,seam,.006,[B(-1.872,.764),B(-1.79,.702),B(-1.69,.615),B(-1.618,.54)]);
  fill(k,'#181a1e',[B(-.99,.05,1),B(-.99,.232,1),B(-.6,.226),B(0,.226),[3.4,.226,1],[3.4,.05,1]]);
  const c=seamline(k,cutC,tz,.3,1.1),b=seamline(k,cutB,tz,.3,1.02);
  stroke(k,'rgba('+pale+',.34)',.007,c.map(p=>[p[0]-.009,p[1]]));stroke(k,seam,.009,c);stroke(k,seam,.011,b);stroke(k,seam,.01,[B(-.6,.3),B(-.4,.3),B(0,.3)]);
  recess(k,tz(-.905),.876);
  hole(k,arch(AR,.366,tz,0,tau));
  hole(k,[[-.1,0,1],[-.1,.196,1],R(.5,.2),B(-1.78,.225,1),B(-1.66,.24,1),[3.4,.196,1],[3.4,0,1]])
}
// The bonnet from above, one half: two folds run together at the badge
function drawHood(k){
  k.fillStyle=paint;k.fillRect(0,.6,1,1.8);
  crease(k,[[.112,2.1],[.113,1.98],[.122,1.89],[.152,1.8],[.215,1.68],[.32,1.48],[.42,1.24],[.49,1.03]],(x,z)=>[x,z],0,.3);
  const gap=o=>range(8,t=>{const z=mix(1.92,1.05,t);return [shut(z)+o,z]});stroke(k,seam,.009,gap(0));stroke(k,'rgba('+pale+',.34)',.006,gap(-.013));
  const foot=[];for(let i=0;i<=8;i++){const u=i/8,p=wind(u,0);foot.push([p[0],p[2]+.05*(1-.75*u)])}
  k.fillStyle='#121418';trace(k,[[0,.6,1],[0,foot[0][1],1],...foot.slice(1),[.8,.92,1],[.8,.6,1]]);k.fill();
  stroke(k,'#2c3036',.005,foot.map(([x,z])=>[x*.93,z-.022]))
}
function sheetArt(c,W){
  c.clearRect(0,0,W,W/2);c.save();c.scale(W/wide,W/wide);
  const at=(name,ox,oy,s,f)=>{const [x,y,w,h]=cell[name];c.save();c.beginPath();c.rect(x-EDGE,y-EDGE,w+2*EDGE,h+2*EDGE);c.clip();c.translate(x-ox*s,y+h+oy*s);c.scale(s,-s);
    // The other half shows in the gutter, so the middle has no seam
    if(!ox){c.save();c.scale(-1,1);f(c);c.restore()}f(c);c.restore()};
  at('nose',0,low,D,drawNose);at('tail',0,low,D,drawTail);
  const h=cell.hood;c.save();c.beginPath();c.rect(h[0]-EDGE,h[1]-EDGE,h[2]+2*EDGE,h[3]+2*EDGE);c.clip();c.translate(h[0],h[1]-.85*H);c.scale(H,H);c.save();c.scale(-1,1);drawHood(c);c.restore();drawHood(c);c.restore();
  // Plain parts look at this white place, see `blank` in kadjar.js
  c.fillStyle='#fff';c.fillRect(1850,500,100,100);
  // Lamps that shine, on black: they are added to the picture
  for(const n of ['lamp','lampTail','glow','shade']){const r=cell[n];c.fillStyle='#000';c.fillRect(r[0]-3,r[1]-3,r[2]+6,r[3]+6)}
  at('lamp',sx(.36),.57,LAMP,k=>headlamp(k,true));at('lampTail',tx(.36),.7,LAMP,k=>taillamp(k,true));
  let [x,y,w,q]=cell.glow;const g=c.createRadialGradient(x+48,y+48,2,x+48,y+48,47);g.addColorStop(0,'#fff');g.addColorStop(.12,'#b8b8b8');g.addColorStop(.4,'#383838');g.addColorStop(1,'#000');c.fillStyle=g;c.fillRect(x,y,w,q);
  [x,y,w,q]=cell.shade;for(const [a,b,e,op] of [[w,0,.52,'source-over'],[0,q,.36,'multiply']]){const m=c.createLinearGradient(x,y,x+a,y+b);for(let i=0;i<=20;i++){const l=Math.round(255*(1-smooth(abs(i/10-1),e,1)));m.addColorStop(i/20,'rgb('+l+','+l+','+l+')')}c.save();c.globalCompositeOperation=op;c.fillStyle=m;c.fillRect(x,y,w,q);c.restore()}
  // The middle of a wheel: a rim of bolts round a plain cap
  [x,y,w,q]=cell.hub;{const m=c.createRadialGradient(x+60,y+60,6,x+60,y+60,64);m.addColorStop(0,'#9c9da4');m.addColorStop(.42,'#a7a8af');m.addColorStop(.5,'#6b6c74');m.addColorStop(.58,'#96979e');m.addColorStop(1,'#8f9098');c.fillStyle=m;c.fillRect(x-3,y-3,w+6,q+6);
    for(let i=0;i<7;i++){const a=i/7*tau+.2+PI/2,o=(z,e,r,s)=>{c.fillStyle=s;c.beginPath();c.arc(x+60+cos(a)*44+z,y+60-sin(a)*44+e,r,0,7);c.fill()};o(0,0,8.5,'#4e4f57');o(0,-.5,6.8,'#b9bac1');o(-1,-2,2.6,'#fafcfd')}
    c.strokeStyle='#d6d7dc';c.lineWidth=4;c.lineJoin='miter';c.beginPath();c.arc(x+60,y+60,15,0,7);c.stroke()}
  // Instruments, and the cover of the book with a cat on it
  [x,y,w,q]=cell.dash;c.fillStyle='#14161a';c.fillRect(x-3,y-3,w+6,q+6);for(const [a,r,t] of [[52,34,.4],[146,34,.15]]){c.strokeStyle='#cfd6dc';c.lineWidth=4;c.beginPath();c.arc(x+a,y+52,r,PI*.8,PI*2.2);c.stroke();c.strokeStyle='#ff7a59';c.beginPath();c.moveTo(x+a,y+52);c.lineTo(x+a-r*.8*cos(t),y+52-r*.8*sin(t));c.stroke()}
  [x,y,w,q]=cell.cover;c.fillStyle='#e9a63c';c.fillRect(x-3,y-3,w+6,q+6);c.fillStyle='#fff3da';c.fillRect(x+10,y+10,w-20,q-20);c.fillStyle='#3f4552';c.beginPath();c.ellipse(x+48,y+62,20,17,0,0,7);c.fill();c.beginPath();c.arc(x+48,y+40,13,0,7);c.fill();
  for(const e of [-1,1]){c.beginPath();c.moveTo(x+48+e*13,y+40);c.lineTo(x+48+e*12,y+21);c.lineTo(x+48+e*2,y+30);c.fill()}
  c.restore()
}

// ---- The body ---------------------------------------------------------------
const none={},mid=[0,.6,0],coat={shine:.42,kind:1},hue={...coat,c:blue},black={c:plastic,shine:.14,kind:.5},shiny={c:gloss,shine:.5,kind:.5},bright={c:chrome,shine:1,kind:.5},inn={shine:.05};
const wipers=[[.66,-.08],[-.03,-.7]],// from the hinge to the tip; PARK: how high on the glass hinge, blade and tip lie
  helm={at:[.36,.858,.5],tilt:-.46,r:.168};
const PARK=[.008,.03,.044],seatAt={driver:[.36,.42,-.03],front:[-.36,.475,-.03],child:[-.37,.6,-.7]};
// Along the doors in fractions, along the rear wing so that one column meets the corner of the roof
const doorF=[0,.13,.3,.5,.72,.88,1],doorR=[0,.22,.47,.72,.9,1];
const upC=sz(topC),tailF=[0,.13,.27,.4,.53,.66,.78,.89,1];
{let lo=upC,hi=heel;for(let i=0;i<30;i++){const s=(lo+hi)/2;if(skirt(s,crest(s))[2]>HIP)lo=s;else hi=s}
  const t=(lo-upC)/(heel-upC);let n=1;tailF.forEach((v,i)=>{if(i&&i<8&&abs(v-t)<abs(tailF[n]-t))n=i});tailF[n]=t}
const hipZ=tailF.map(t=>{const s=mix(upC,heel,t);return skirt(s,crest(s))[2]}),corner=hipZ.findIndex(z=>abs(z-HIP)<.02);
const us=[-1,-.9,-.74,-.52,-.27,0,.27,.52,.74,.9,1];
const pillarZ=[FOOT,.875,.8,.6,.42,.3,BROW],roofZ=[BROW,.1,-.05,topB,-.6,-.82].concat(hipZ.slice(0,corner+1));

// The windows of the doors: [outer edge, edge of the glass], from the front corner round
const frames=(()=>{
  const up=lid,z0=doorF.map(f=>mix(sz(.8),sz(cutB(belt(-.3))),f)).map(s=>plan.at(s).z),sB=z0[z0.length-1],c0=plan.at(seamAt(cutC,1)).z,z1=doorR.map(f=>plan.at(mix(sz(sB),sz(c0),f)).z);
  const front=[],rear=[],put=(l,a,b,c,d)=>l.push([[a,b],[c,d]]);
  z0.forEach((z,i)=>put(front,z,belt(z),[.61,.585][i]||(i===6?sB+.045:z),belt(z)+(i?.018:.03)));
  for(const y of [1.12,1.24])put(front,cutB(y),y,cutB(y)+.043,y);put(front,topB,up(topB),topB+.062,up(topB)-.038);
  for(const z of [-.05,.1,.2,.3,.42])put(front,z,up(z),z,up(z)-.034);put(front,.6,up(.6),.61,up(.6)-.045);front.push(front[0]);
  z1.forEach((z,i)=>put(rear,z,belt(z),i===0?sB-.045:i===5?z+.055:z,belt(z)+.018));
  for(const y of [1.14,1.2,1.26])put(rear,cutC(y),y,cutC(y)+.052,y-.006);put(rear,topC,up(topC),topC+.045,up(topC)-.04);
  for(const z of [-.82,-.6])put(rear,z,up(z),z,up(z)-.034);put(rear,topB,up(topB),topB-.058,up(topB)-.038);for(const y of [1.24,1.12])put(rear,cutB(y),y,cutB(y)-.045,y);rear.push(rear[0]);
  return {front,rear,sB,c0}
})();
// The openings, once round without the last point: `b` marks the side at the middle pillar
const loops=(()=>{
  const low=(c,a)=>levels.slice(1).map(Y=>{const s=seamAt(c,Y);return {z:plan.at(s).z,y:yAt(s,Y),...a}}),bottom=(a,b,f)=>f.slice(1,-1).map(t=>({z:mix(a,b,t),y:.3}));
  const A=low(cutA),b=low(cutB,{b:1}),C=low(cutC),f=frames,o=(l,i,j,a)=>l.slice(i,j).map(p=>({z:p[0][0],y:p[0][1],...a}));
  return {front:A.slice(0,1).concat(bottom(A[0].z,b[0].z,doorF),b,o(f.front,7,9,{b:1}),o(f.front,9,16),A.slice(1).reverse()),
    rear:b.slice(0,1).concat(bottom(b[0].z,C[0].z,doorR),C,o(f.rear,6,12),o(f.rear,12,13,{b:1}),[[cutB(1.24),1.24],[cutB(1.12),1.12]].map(([z,y])=>({z,y,b:1})),b.slice(1).reverse())}
})();
for(const key in loops){
  // Every second point is enough for the edges, but no corner may go
  const l=loops[key]=loops[key].filter((p,i,a)=>{const q=a[(i+a.length-1)%a.length],n=a[(i+1)%a.length],x=(p.z-q.z)*(n.y-p.y)-(p.y-q.y)*(n.z-p.z);return i%2===0||p.b!==n.b||p.b!==q.b||abs(x)>.18*hypot(p.z-q.z,p.y-q.y)*hypot(n.z-p.z,n.y-p.y)});
  const cz=l.reduce((a,p)=>a+p.z,0)/l.length,cy=l.reduce((a,p)=>a+p.y,0)/l.length;l.mid=[.7,cy,cz];
  l.forEach((p,i)=>{const a=l[(i+l.length-1)%l.length],b=l[(i+1)%l.length];let nz=-(b.y-a.y),ny=b.z-a.z;const q=hypot(nz,ny)||1,k=nz*(cz-p.z)+ny*(cy-p.y)<0?-1:1;p.nz=nz/q*k;p.ny=ny/q*k})
}
// The panes of the doors as rows from the sill up, a finger's width behind their frames
const panes={
  front:[0,.5,1].map(v=>range(6,t=>{const a=[mix(.64,frames.sB+.016,t),0],b=[mix(.64,topB+.02,t),0];a[1]=belt(a[0])-.02;b[1]=lid(b[0])-.012;return flank(mix(a[0],b[0],v),mix(a[1],b[1],v),-.004)})),
  rear:[0,.35,.7,1].map((v,i)=>range(5,t=>{const e=[0,.032,.03,0][i],a=[mix(frames.sB-.016,frames.c0+.03,t),0],b=[mix(topB-.02,topC+.02,t),0];a[1]=belt(a[0])-.02;b[1]=lid(b[0])-.012;return flank(mix(a[0],b[0],v)-e*t*t,mix(a[1],b[1],v),-.005)}))
};
const patch={};// Rows of the roof and of the bonnet, to stand on

function shapeBody(k,winter){
  const {sheet,puff,pipe,within,heal,count}=k,gate=levels.indexOf(.6),start=count(),last=levels.length-1;
  const half=f=>{f(1);within(flipX,()=>f(-1))},rows=(n,f)=>levels.slice(n).map((Y,i)=>f(Y,i+n));
  // Rows of the side between two seams; the picture is found by the same number `s`
  const wall=(from,to,left,right,fr,rear,o)=>{
    const S=rows(from,Y=>{const a=left(Y),b=right(Y);return fr.map(t=>mix(a,b,t))}).slice(0,to-from+1);
    sheet(S.map((r,i)=>r.map(s=>skirt(s,yAt(s,levels[i+from])))),{...coat,from:mid,map:(p,i,j)=>rear?tailUV(L-S[i][j],p[1]):noseUV(S[i][j],p[1]),...o})
  };
  const foot=sz(FOOT),cols=[0,.13,.27,.41,.53,.63,.72,.8,.89,.99,1.11,1.25,1.4,1.56,foot];
  const A=Y=>seamAt(cutA,Y),b=Y=>seamAt(cutB,Y),C=Y=>seamAt(cutC,Y);
  half(e=>{
    const back_=e>0?BACK:BACK+1;
    const S=levels.map(Y=>{const a=A(Y);return cols.concat([mix(foot,a,.5),a])});
    sheet(levels.map((Y,i)=>S[i].map(s=>skirt(s,yAt(s,Y)))),{...coat,from:mid,map:(p,i,j)=>noseUV(S[i][j],p[1])});
    // Sill, doors, the rear wing, the tail
    wall(0,1,()=>A(.3),()=>b(.3),doorF,false);wall(0,1,()=>b(.3),()=>C(.3),doorR,true);
    wall(1,last,A,b,doorF,false,{bone:FRONT});wall(1,last,b,C,doorR,true,{bone:back_});
    wall(0,last,C,gateAt,tailF,true);
    const G=us.slice(0,6).map(u=>1+u);wall(0,gate,gateAt,()=>L,G,true);wall(gate,last,gateAt,()=>L,G,true,{bone:GATE});
    // Bonnet: from its rim to the foot of the windscreen, and a little below it
    const n=cols.length-1,hood=range(5,t=>cols.map((s,j)=>{
      const p0=skirt(s,crest(s)),u=j===n?1:smooth(j/n)*.75+.25*j/n,p1=wind(u,0),p=lerp3(p0,p1,t),d=hypot(p0[0]-p1[0],p0[2]-p1[2]);
      p[1]+=.062*d*sin(PI*pow(t,.7));return p
    }));
    hood.push(hood[5].map(p=>[p[0]*.98,p[1]-.02,p[2]-.03]));if(e>0)patch.hood=hood.slice(0,6);
    sheet(hood,{...coat,from:mid,map:p=>hoodUV(p[0],p[2])});
    // Front pillar and the rail over the doors, then the thick pillar behind them
    const zs=pillarZ.concat(roofZ.slice(1,7));
    sheet([0,1].map(v=>zs.map(z=>v?[eaveX(z),max(belt(z),eaveY(z)),z]:flank(z,z>.8?belt(z):lid(z)))),{...hue,from:mid});
    const cy=levels.slice(-1).map(Y=>{const s=C(Y);return [s,0]}).concat([1.14,1.2,1.26,lid(topC)].map(y=>{const z=cutC(y),s=sz(z);return [s,(y-crest(s))/(eaveY(z)-crest(s))]}),[[upC,1]]);
    sheet(cy.map(([s,v])=>tailF.map(t=>canopy(mix(s,heel,t),v))),{...hue,from:mid})
  });
  sheet(roofZ.map(z=>us.map(u=>roofPoint(u,z))),{...hue,from:mid});patch.roof=roofZ.map(z=>us.map(u=>roofPoint(u,z)));
  // Over the rear glass the roof ends in a lip
  const wing=[u=>roofPoint(u,HIP),u=>{const a=roofPoint(u,HIP),q=tip(u);return [mix(a[0],q[0],.5),mix(a[1],q[1],.5)+.008*(1-u*u),mix(a[2],q[2],.5)]},tip];
  sheet(wing.map(f=>us.map(f)),{...hue,bone:GATE,from:[0,1.1,-1.4]});
  heal(start);
  const under=u=>{const q=tip(u);return [q[0],q[1]-.038*(1-u*u*u*u),q[2]+.014*(1-u*u)]};
  sheet([tip,under].map(f=>us.map(f)),{...hue,shine:.4,bone:GATE,from:[0,1.3,-1]});
  sheet([under,u=>back(u,1)].map(f=>us.map(f)),{...shiny,bone:GATE,from:[0,2,-1.4]});
  sheet([.006,.02].map(o=>[-.24,-.12,0,.12,.24].map(u=>{const p=tip(u);return [p[0],p[1]-o,p[2]-.003]})),{c:0xa5121a,shine:.5,kind:.5,bone:GATE,from:[0,1.3,-1]});

  // ---- Black frames: big panes, doors
  const pane=(f,vs,x,y0,y1,r,o)=>{
    const e=[],q=[],go=(u,v)=>{e.push(f(u,v));const U=u*(1-x),V=mix(y0,y1,v),cu=abs(u)>.85?(abs(u)-.85)/.15:0,cv=max(0,1-min(v,1-v)/.12);q.push(f(U*(1-r*cu*cv),mix(V,.5,r*cu*cv),.001))};
    us.forEach(u=>go(u,0));vs.slice(1,-1).forEach(v=>go(1,v));us.slice().reverse().forEach(u=>go(u,1));vs.slice(1,-1).reverse().forEach(v=>go(-1,v));go(-1,0);
    sheet([e,q],{...shiny,from:mid,wrap:true,...o})
  };
  const vw=pillarZ.map(z=>(FOOT-z)/(FOOT-BROW)),vb=hipZ.slice(corner).reverse().map(z=>clamp((z-toe[2])/(HIP-toe[2])));vb[0]=0;vb[vb.length-1]=1;
  pane(wind,vw,.045,.05,.975,.1);pane(back,vb,.09,.1,.93,.12,{bone:GATE});
  half(e=>{
    const back_=e>0?BACK:BACK+1,ring=(l,o)=>sheet([0,1].map(q=>l.map(p=>flank(p[q][0],p[q][1]))),{...shiny,from:mid,wrap:true,...o});
    ring(frames.front,{bone:FRONT});ring(frames.rear,{bone:back_});
    // The bar in the rear window, the black fin behind it
    sheet([-.012,.012].map(o=>[belt(-.86)+.01,1.18,lid(-.86)-.03].map(y=>flank(-.87+.14*(y-1.05)+o,y,.002))),{...shiny,bone:back_,from:mid});
    const fin=[1.312,1.26,1.2,1.14,1.1].map(y=>[cutC(y)+.003,y]).concat([[-1.122,1.09],[-1.158,1.104],[-1.196,1.136],[-1.226,1.172],[-1.247,1.21],[-1.254,1.243],[-1.243,1.27],[-1.21,1.289],[-1.15,1.303],[-1.08,1.314]]);fin.push(fin[0]);
    const shrink=(q,o)=>fin.map(([z,y])=>flank(mix(-1.16,z,q),mix(1.21,y,q),o));
    sheet([shrink(1,.002),shrink(.86,.008),shrink(0,.01)],{c:0x1d1f24,shine:.3,kind:.5,from:mid,wrap:true});
    // Dark strip where the roof meets the side
    sheet([[1,.0015],[.968,.003]].map(([u,o])=>roofZ.map(z=>{const p=roofPoint(u,z);return [p[0],p[1]+o,p[2]]})),{...black,from:mid});
    // The edges of the opening and of the door: paint, then rubber. Beside the windows all is black
    const rings=(l,steps,o)=>sheet(steps.map(([d,q,db=d])=>l.map(p=>{const a=flank(p.z+p.nz*q,p.y+p.ny*q);return [a[0]-(p.b?db:d),a[1],a[2]]})).map(r=>r.concat([r[0]])),{from:l.mid,wrap:true,...o,tint:(i,j)=>{const p=l[j%l.length];return p.y>belt(p.z)-.004?o.dark||1:1}});
    for(const [l,bone] of [[loops.front,FRONT],[loops.rear,back_]]){
      rings(l,[[.011,.0005,.046],[.045,.02,.05]],{...hue,flip:true,dark:.05});rings(l,[[.045,.02,.05],[.12,.05]],{c:0x17181c,shine:.1,flip:true});
      rings(l,[[.007,.001],[.06,.02]],{c:0x33485c,shine:.3,kind:.5,bone,dark:.25})
    }
    // Inside of the doors: a padded panel, a shelf for the arm, a handle, a pocket
    const inside=(a,c,bone,f0)=>{
      const ys=[.325,.46,.64,.8,1],P=ys.map(q=>range(4,t=>{const y=q===1?0:q,za=a(q===1?.96:y)-.02,zc=c(q===1?1:y)+.02,z=mix(za,zc,t),Y=q===1?belt(z)+.012:y,p=flank(z,min(Y,belt(z)+.012));return [p[0]-(q===1?.02:.052+.022*bump((y-.6)/.2)),Y,z]}));
      sheet(P,{c:trim,bone,from:[2,.6,0],...inn,tint:(i,j)=>i===2||i===3?1.5:1});
      const zm=mix(a(.6),c(.6),.5),x=flank(zm,.66)[0]-.095;
      puff(x,.665,zm,.075,.05,.42*f0,{c:0x565c68,bone,n:6,m:3,e:.5,...inn});if(f0===1)puff(x+.012,.42,zm+.04,.06,.14,.44,{c:0x24272d,bone,n:4,m:3,e:.25,...inn});
      puff(x+.02,.8,mix(a(.8),c(.8),.24),.016,.026,.11,{c:0x9aa0a6,shine:.4,bone,n:4,m:3,e:.4})
    };
    inside(cutA,cutB,FRONT,1);inside(cutB,cutC,back_,.8);
    // Handles
    for(const [z,y,bone] of [[-.15,.836,FRONT],[-.905,.88,back_]]){const a=skirt(sz(z),y,.014);within(place(a[0],a[1],a[2],-.06,0,.05),()=>puff(0,0,0,.028,.032,.2,{...hue,e:.42,n:8,m:3,bone}))}
    // Mirrors: a painted shell on a black foot
    puff(.952,1.03,.665,.205,.14,.125,{c:0x7a9fc6,shine:.16,kind:.5,e:.76,n:12,m:5,bone:FRONT});sheet([-1,1].map(i=>[-1,1].map(j=>[.955+j*.064,1.03+i*.042,.6005])),{c:0xa3b4c0,shine:1,kind:.5,bone:FRONT,from:[.952,1.03,.665]});
    sheet([.6005,.632].map(z=>[[1,1],[-1,1],[-1,-1],[1,-1],[1,1]].map(([j,i])=>[.955+j*.064,1.03+i*.042,z])),{...black,bone:FRONT,wrap:true,from:[.955,1.03,.62]});
    pipe([[.79,.99,.68],[.87,.992,.672]],.024,{...black,n:6,bone:FRONT});puff(.905,.973,.665,.12,.03,.09,{...black,n:6,m:2,bone:FRONT});
    // Ring and glass of the fog lamp
    const f=plan.at(sz(1.875)),q=skirt(sz(1.875),.4);
    within(place(q[0]-.004,.4,q[2]-.002,0,Math.atan2(f.nx,f.nz)*.92),()=>{
      sheet([[.047,-.012],[.044,.008],[.034,.004],[0,.006]].map(([r,z])=>range(10,t=>[cos(t*tau)*r,sin(t*tau)*r,z])),{...bright,wrap:true,from:[0,0,-.3],tint:i=>i<2?.75:1})
    });
    // The lips of the arches stand on the skin from the sill to the bumper; behind the rear wheel
    // and in front of the front one they are as dark as the bumper there
    for(const z of [AF,AR]){
      const turn=t=>mix(-.2,PI+.2,t);
      sheet([[.362,-.03],[.3655,.007],[.388,.0055]].map(([r,o])=>range(18,t=>{const a=turn(t);return skirt(sz(z+cos(a)*r),.325+sin(a)*r,o)})),{...hue,from:mid,
        tint:(i,j)=>{const a=turn(j/18);return (i?1:.12)*(cos(a)*z>0&&.325+sin(a)*.37<(z>0?.26:.37)?.06:1)}})
    }
  });

  // ---- Badges, plates, small things
  const nose=(x,y,o)=>skirt(sx(max(.0001,abs(x))),y,o);
  // A plain, smooth oval at both ends, no maker's mark
  const oval=(w,h,x,y,z,tilt,ry,o)=>within(place(x,y,z,tilt,ry),()=>sheet((o.bone?[[1,-.008],[0,.02]]:[[1,-.02],[.8,.014],[0,.022]]).map(([q,d])=>range(12,u=>[cos(u*tau)*w*q,sin(u*tau)*h*q,d])),{...bright,from:[0,0,-.12],wrap:true,...o}));
  {const lay=(s,y,h)=>{const a=skirt(s,y-h),b=skirt(s,y+h);return [(a[2]+b[2])/2,Math.atan2(b[2]-a[2],2*h)]};// Both lean with the metal below them, the front one stands up a little
    const [z,a]=lay(0,.66,.07);oval(.078,.052,0,.66,z+.024,a*.6,0,{});const [q,b]=lay(L,.845,.06);oval(.062,.042,0,.845,q-.014,-b,PI,{bone:GATE})}
  // Two light plates with nothing on them
  const plate=(y,z,ry,rx,o)=>within(place(0,y,z,rx,ry),()=>{puff(0,0,-.004,.476,.112,.02,{...black,e:.12,n:4,m:3,...o});sheet([1,-1].map(i=>[-1,1].map(j=>[j*.224,i*.044,.0085])),{c:0xeef0ee,shine:.2,kind:.5,from:[0,0,-1],...o})});
  plate(.492,nose(0,.492)[2]+.012,0,0);plate(.47,skirt(L,.47)[2]-.012,PI,0);
  // The filler cap, only on the right
  within(flipX,()=>{const s0=sz(-1.47),pts=range(18,t=>[cos(t*tau)*.082,sin(t*tau)*.078]);sheet([1,.94].map(q=>pts.map(([a,b])=>skirt(s0+a*q,.86+b*q,.002))),{c:0x2b3d50,shine:.2,kind:.5,from:mid,wrap:true})});
  // The aerial at the back of the roof
  {const p=roofPoint(0,-1.36);sheet([[.034,-.004],[.026,.014],[.011,.042],[.006,.055]].map(([r,h])=>range(6,t=>[cos(t*tau)*r*.7,p[1]+h,p[2]+sin(t*tau)*r*1.5-h*.5])),{...shiny,wrap:true,from:[0,p[1]+.01,p[2]]});pipe([[0,p[1]+.045,p[2]-.022],[0,p[1]+.17,p[2]-.115],[0,p[1]+.31,p[2]-.225]],t=>.006-.0028*t,{c:gloss,n:3,kind:.5})}
  wipers.forEach(([u,to],i)=>{
    pipe(range(3,t=>wind(mix(u,to,t),mix(PARK[0],PARK[2],t),.022)),t=>.011-.005*t,{c:rubber,shine:.25,n:3,bone:WIPER+i,kind:.5});
    pipe(range(4,t=>wind(mix(u,to,.3+.72*t),mix(PARK[1],PARK[2]-.004,t),.012)),.008,{c:rubber,n:3,bone:WIPER+i,squash:1.3})
  });
  {const a=back(-.03,.1,.024),c=back(.46,.15,.016);pipe([a,lerp3(a,c,.5),c],t=>.015-.006*t,{c:rubber,shine:.3,n:4,bone:WIPEBACK,kind:.5});puff(a[0],a[1],a[2],.05,.035,.04,{c:rubber,n:4,m:3,e:.25,bone:WIPEBACK})}

  // ---- Wheels: a round tyre, a silver cover with seven broad spokes
  for(const [i,sd,z] of [[0,1,AF],[1,-1,AF],[2,1,AR],[3,-1,AR]])within(place(sd*.805,R0,z,0,0,0,sd),()=>{
    const bone=WHEEL+i,lathe=(prof,o,m=24)=>sheet(prof.map(([r,x])=>range(m,t=>[x,sin(t*tau)*r,cos(t*tau)*r])),{bone,wrap:true,...o});
    lathe([[.212,.016],[.268,.034],[.311,.014],[.32,-.16]],{c:rubber,shine:.07,kind:.5,from:[-.08,0,0]});
    lathe([[.217,.004],[.208,.027],[.184,.026]],{c:alloy,shine:.34,kind:.5,from:[-.6,0,0]});
    lathe([[.2,-.03],[.07,-.02]],{c:0x15161a,shine:.1,from:[-.6,0,0]},10);
    lathe([[.092,.03],[.05,.044],[0,.047]],{shine:.34,kind:.5,from:[-.6,0,0],map:p=>cellUV('hub',.5+p[2]/.19,.5+p[1]/.19)},12);
    for(let s=0;s<7;s++){
      const a=s/7*tau+.2,p=(r,g,x)=>[x,sin(a+g)*r,cos(a+g)*r];
      // Broad at the rim, waisted near the middle, a soft fold along each
      sheet([[.072,.42,.034],[.135,.215,.042],[.19,.265,.026]].map(([r,g,x])=>[p(r,-g-.05,x-.045),p(r,-g,x-.005),p(r,0,x+.004),p(r,g,x-.005),p(r,g+.05,x-.045)]),{c:alloy,shine:.34,kind:.5,bone,from:p(.13,0,-.3),tint:(i,j)=>j%4?j===2?1:.74:.22});
    }
  });
  shapeInside(k,half);
  if(winter)shapeSnow(k)
}
function shapeInside({sheet,puff,pipe,within},half){
  const card=(n,x,y,z,w,h,ry,rx,o)=>within(place(x,y,z,rx,ry),()=>sheet([1,-1].map(i=>[-1,1].map(j=>[j*w/2,i*h/2,0])),{map:(p,i,j)=>cellUV(n,j,1-i),from:[0,0,-1],shine:.1,...o}));
  // Barrels over the wheels, the plate below, carpet
  for(const e of [-1,1])for(const z of [AF,AR]){
    sheet([0,1].map(i=>range(10,t=>{const a=mix(-.12,PI+.12,t),y=.325+sin(a)*.374,z1=z+cos(a)*.374,q=skirt(sz(z1),y,-.006);return i?[e*q[0],y,q[2]]:[e*.5,y,z1]})),{c:0x131417,from:[e*.6,.3,z],flip:true,...inn});
    sheet([0,1].map(i=>range(5,t=>{const a=mix(-.12,PI+.12,t);return [e*.5,.325+sin(a)*.374*i,z+cos(a)*.374*i]})),{c:0x0f1012,from:[0,.3,z],...inn})
  }
  // The belly hangs between the sills, deep enough for his feet, with a wall towards the front wheels
  sheet([[-1.84,.215,.42,.5],[-.93,.215,.42,.5],[-.88,.138,.7,.775],[.87,.138,.7,.775],[.888,.3,.72,.79],[.9,.215,.42,.5],[1.84,.215,.42,.5]].map(([z,y,w,W])=>[[-W,max(.225,y)],[-w,y],[w,y],[W,max(.225,y)]].map(([x,h])=>[x,h,z])),{c:0x15161a,from:[0,1,0],...inn});
  // The carpet. In front it goes down to a well for the feet, deeper on his side.
  for(const [e,y] of [[1,.148],[-1,.2]])sheet([[-.98,.292,.52],[-.6,.292,.8],[.24,.292,.8],[.36,y,.69],[.86,y,.69],[.98,.3,.52]].map(([z,y,w])=>[0,1].map(q=>[e*q*w,y,z])),{c:0x24262c,from:[0,0,0],...inn});
  // Dashboard with its shelf below the windscreen
  const D0=[[1.13,.95],[.9,.934],[.74,.926],[.67,.895],[.65,.8],[.74,.6],[.78,.3]];
  sheet(D0.map(([z,y])=>[-.8,-.42,0,.42,.8].map(x=>[x,y-(abs(x)>.7?.012:0),z-(z>1?.2*x*x:0)+.07*(z<.8?1-x*x*1.5:0)])),{c:trim,from:[0,.5,1.5],...inn});
  puff(.36,.94,.73,.32,.07,.14,{c:0x1f2126,n:10,m:3,...inn});card('dash',.36,.905,.675,.24,.115,PI,-.3);
  puff(0,.62,.62,.26,.42,.2,{c:0x363a42,n:6,m:3,e:.35,...inn});puff(0,.42,.12,.2,.26,.86,{c:0x1f2126,n:6,m:3,e:.3,...inn});
  for(const x of [-.62,0,.62])sheet([.885,.835].map(y=>[-.07,.07].map(q=>[x+q,y,.645])),{c:0x0d0e11,from:[x,.86,1],...inn});
  // Steering wheel
  within(place(...helm.at,helm.tilt),()=>{
    sheet(range(4,t=>range(15,q=>{const a=t*tau,g=q*tau,r=helm.r+cos(a)*.0145;return [cos(g)*r,sin(g)*r,sin(a)*.0145]})),{c:0x17191d,shine:.25,bone:HELM,from:[0,0,0]});
    puff(0,-.004,.012,.13,.105,.05,{c:0x262930,n:8,m:3,bone:HELM});for(const [x,y] of [[-.16,.01],[.16,.01],[0,-.16]])pipe([[x*.3,y*.3,.01],[x,y,0]],.013,{c:0x4b5058,shine:.3,n:4,bone:HELM});
    sheet([[[0,.019,-.018],[.013,0,-.018]],[[-.013,0,-.018],[0,-.019,-.018]]],{...bright,bone:HELM,from:[0,0,.3]})
  });
  // A cushion has flat ends with round rims: one sees a soft rectangle from every side. One that
  // `stands` on something has no lower end.
  const cushion=(x,y,z,w,h,d,{n=10,e=.5,lean=0,stands=false,...o})=>{
    const p=(v,q)=>sign(v)*pow(abs(v),q);
    sheet([[.86,-1],[1,-.66],[1,.62],[.84,.95],[0,1]].slice(stands?1:0).map(([r,q])=>range(n,(t,j)=>{const a=(j+.5)/n*tau,Y=q*h/2;return [x+p(cos(a),e)*r*w/2,y+Y,z+p(sin(a),e)*r*d/2+lean*Y]})),{...inn,...o,wrap:true,from:[x,y,z]})
  };
  // Seats. The top of the cushion is where `seatAt` says.
  for(const x of [.36,-.36]){
    const up=x<0?.015:-.04;// Grandma is the smaller one, he is tall and has a tuft: her cushion is higher
    puff(x,.385+up,.13,.49,.17,.54,{c:seat,n:12,m:3,e:.45});puff(x,.445+up,.15,.28,.07,.42,{c:cloth,n:8,m:2,e:.6});
    cushion(x,.735,-.245,.47,.66,.15,{c:seat,n:12,lean:-.2,stands:true});
    sheet([[.985,.09],[.95,.125],[.6,.135],[.52,.1]].map(([y,w])=>[-1,0,1].map(q=>[x+q*w,y,-.164-.2*(y-.735)+.006*(1-q*q)])),{c:cloth,from:[x,.7,-1],...inn});
    cushion(x,1.115,-.32,.26,.16,.095,{c:seat,n:8,lean:-.15});for(const e of [-1,1])pipe([[x+e*.05,1.0,-.3],[x+e*.05,1.08,-.312]],.007,{c:silver,shine:.5,n:3})
  }
  puff(0,.4,-.74,1.3,.2,.54,{c:seat,n:8,m:3,e:.3});puff(0,.76,-1.06,1.28,.62,.15,{c:seat,n:8,m:4,e:.3,lean:-.2});
  cushion(.4,1.1,-1.15,.24,.12,.08,{c:seat,n:8});
  // The child's seat is one big shell. Row by row from the hips to the top: height, half width,
  // how far its padded wings come forward. They hold the body, draw in at the neck, hold the head.
  // Red shows below the hips and in the gap between the two pairs of wings.
  const [X,,Z]=seatAt.child,spine=y=>Z-.16-.17*(y-.86),row=([y,w,f])=>{
    const half=[[w-.09,.003],[w-.062,f*.55],[w-.034,f],[w-.002,f*.5],[w-.028,-.08]],z=spine(y),at=e=>half.map(([x,q])=>[X+e*x,y,z+q]);
    return [[X,y,z],...at(1),[X,y,z-.095],...at(-1).reverse(),[X,y,z]]
  },wings=[1.7,1.7,1.7,1.5,1,.85,.85,.85,1,1.5,1.7,1.7,1.7],shell=(rows,o)=>sheet(rows.map(row),{c:0x3a3d46,wrap:true,from:[X,rows[0][0]+.06,Z-.2],...inn,tint:(i,j)=>wings[j],...o});
  shell([[.61,.216,.14],[.74,.226,.158],[.84,.216,.13],[.9,.196,.08]]);shell([[.955,.196,.08],[.985,.206,.12],[1.06,.216,.17],[1.15,.206,.16],[1.215,.172,.1],[1.24,.11,0]]);
  shell([[.55,.212,.1],[.625,.214,.12]],{c:red,tint:null});shell([[.89,.188,.06],[.965,.188,.06]],{c:red,tint:null});
  // Its thick cushion with a light seam, the bolsters beside the hips, grey belts, a bit of red
  cushion(X,.5,Z+.06,.45,.17,.47,{c:0x3d4049,n:12,e:.6,stands:true});puff(X,.578,Z+.08,.31,.05,.34,{c:0x5b5f6b,n:8,m:2,e:.7,...inn});
  pipe(range(7,(t,j)=>{const a=(j-.5)/12*tau,p=v=>sign(v)*pow(abs(v),.6);return [X+p(cos(a))*.2275,.546,Z+.06+p(sin(a))*.2375]}),.004,{c:0xc4c5ca,n:3,flip:true});
  for(const e of [-1,1]){
    puff(X+e*.2,.65,Z+.05,.075,.1,.3,{c:0x3d4049,n:8,m:3,e:.65,...inn});pipe([[X+e*.07,1.0,spine(1)+.012],[X+e*.078,.84,spine(.84)+.018],[X+e*.03,.62,Z+.1]],.015,{c:0x747883,n:3,squash:.5});
  }
  // Belts and the mirror. No sun visors: they would hide a forehead and a tuft from the path
  for(const e of [-1,1]){pipe([[e*.66,1.17,-.36],[e*.665,.85,-.34],[e*.665,.42,-.3]],.013,{c:0x3b3e45,n:3})}
  puff(0,1.33,.235,.2,.05,.03,{c:0x111317,n:4,m:3,e:.2,shine:.4});
  // On the shelf: a flask that has rolled into the corner, a book left open on its face
  within(place(-.1,.98,.985,0,.12),()=>{
    const tube=(prof,o)=>sheet(prof.map(([x,r])=>range(6,t=>[x,sin(t*tau)*r,cos(t*tau)*r])),{wrap:true,kind:.5,from:[prof[1][0],0,0],...o});
    tube([[.13,0],[.128,.032],[-.075,.034],[-.09,.026]],{c:0xc3c8cc,shine:.8});tube([[-.078,.036],[-.15,.034],[-.158,.026],[-.158,0]],{c:red,shine:.35})
  });
  within(place(-.46,.944,.86,0,-.25),()=>{
    for(const e of [-1,1]){sheet([[0,.052],[e*.085,.02],[e*.125,.004]].map(([x,y])=>[-1,1].map(j=>[x,y,j*.09])),{map:(p,i,j)=>cellUV('cover',mix(.5,e>0?1:0,i/2),1-j),from:[0,-.4,0]});
      sheet([[0,.036],[e*.118,.002]].map(([x,y])=>[-1,1].map(j=>[x,y,j*.082])),{c:0xf4efe2,from:[0,.4,0]})}
  });
  // Boot: carpet, walls, the black rim, the shelf over it, the inside of the tailgate
  sheet([-1.16,-1.6,-1.98].map(z=>[-.64,-.35,.35,.64].map(x=>z<-1.9?[x*.92,.598,abs(x)>.5?-1.87:-1.99]:[x,.6,z])),{c:0x33363d,from:[0,0,-1.6],...inn});
  for(const e of [-1,1])sheet([.6,.8,.99].map(y=>[-1.1,-1.55,-1.82].map(z=>[e*(.64-(y>.9?.03:0)),y,z])),{c:0x3d4149,from:[e*3,.8,-1.5],...inn});
  sheet([-1.16,-1.45,-1.72].map(z=>[-1,0,1].map(q=>[q*(z<-1.7?.56:.64),1,z])),{c:0x26282e,from:[0,0,-1.5],...inn});
  half(()=>{
    const ys=[.6,.7,.8,.9,1,1.02];sheet([0,.4,1].map(t=>ys.map(y=>{const s=L-cut(y),Y=min(y,crest(s)-.002);return lerp3(skirt(s,Y,-.006),[.575,max(Y,.61),-1.8],t)})),{c:0x17181c,shine:.08,from:[3,.9,-3]});
    sheet([0,1].map(i=>[0,.3,.6].map(q=>i?[q*.9,.6,-1.93]:skirt(L-q,.594,-.006))),{c:0x1d1f24,shine:.2,from:[0,0,-2]});
    const e=hipZ.slice(corner);sheet([0,1].map(i=>e.map(z=>i?[eaveX(z)-.07,eaveY(z)-.05,z+.05]:[eaveX(z)-.003,eaveY(z)-.001,z])),{c:0x17181c,shine:.08,from:[2,1,-3]})
  });
  sheet([0,1].map(i=>us.map(u=>{const p=roofPoint(u*.99,HIP);return i?[p[0]*.94,p[1]-.05,p[2]+.03]:[p[0],p[1]-.007,p[2]]})),{c:0x17181c,shine:.1,from:[0,1.6,0]});
  // The lining of the tailgate is one tray: its rim lies on the edge of the skin, so no gap is left
  sheet([.6,.63,.79,.955,1].map((Y,i)=>us.map(u=>{const s0=gateAt(Y),s=L-abs(u)*(L-s0),p=skirt(s,yAt(s,Y),i%4===0||abs(u)===1?-.002:-.04);return [u<0?-p[0]:p[0],p[1],p[2]]})),{c:0x686d78,bone:GATE,from:[0,.8,-4]})
}
// Snow swells out of the surface: kind 2 and more, the fraction is its turn. The bonnet stays
// free, the engine has kept it warm.
function shapeSnow({sheet,within}){
  const heap=(f,n,m,h,turn,o)=>{
    const E=(i,n)=>[0,.62,.94,1][min(3,min(i,n-i))];
    sheet(range(n,(a,i)=>range(m,(b,j)=>{const p=f(a,b),e=E(i,n)*E(j,m);return [p[0],p[1]+(e?h*e*(1+.16*sin(i*2.3+j*1.9)):-.012),p[2]]})),{c:0xf6f9ff,shine:0,kind:2+turn,from:[0,-3,0],tint:(i,j)=>.8+.2*E(i,n)*E(j,m),core:(p,i,j)=>{const q=f(i/n,j/m);return [q[0],q[1]-.02,q[2]]},...o})
  };
  heap((u,v)=>roofPoint((u*2-1)*.86,mix(.09,-1.44,v)),8,7,.085,.1);
  heap((u,v)=>{const p=tip((u*2-1)*.8);return [p[0],p[1]+.012-v*.012,p[2]+.1-v*.12]},7,3,.05,.2,{bone:GATE});
  heap((u,v)=>back((u*2-1)*.8,mix(.02,.22,v)),7,3,.04,.4,{bone:GATE});
  heap((u,v)=>wind((u*2-1)*.86,mix(-.05,.012,v)),7,3,.02,.45);// below the wipers
  const f=()=>heap((u,v)=>[.885+u*.135,1.09-.045*pow(abs(u*2-1),4),.617+v*.096],4,3,.034,.5,{bone:FRONT});f();within(flipX,f)
}

// ---- What one sees through. kind: 0 a pane, 1 a lamp that shines, 2 its halo, 3 the shade
// on the ground. Lamps: 0 head, 1 rear, 2 left and 3 right signal.
function shapeGlass(k){
  const {sheet,within}=k,o={shine:0,kind:0,from:mid};
  sheet([-1,1].map(i=>[-1,1].map(j=>[j*1.16,.03,i*2.36])),{shine:0,kind:3,bone:-1,from:[0,-1,0],map:(p,i,j)=>cellUV('shade',i,j)});
  sheet(range(4,v=>us.map(u=>wind(u*.99,mix(.012,.988,v),-.004))),{...o,c:0x5c7078,a:.07});
  sheet(range(3,v=>us.filter((u,i)=>i%2<1||i===5).map(u=>back(u*.955,mix(.05,.965,v),-.005))),{...o,c:0x10171a,a:.5,bone:GATE});
  const f=e=>{
    sheet(panes.front,{...o,c:0x3a4a50,a:.2,bone:PANE});sheet(panes.rear,{...o,c:0x10171a,a:.5,bone:e>0?BACK:BACK+1});
    // Smoky visors over the windows keep the rain out
    const visor=(zs,bone,w=1,a=.86)=>sheet([[-.008,.004],[-.008-.037*w,.022*w],[-.008-.07*w,.03*w]].map(([d,q])=>zs.map((z,i)=>flank(z,lid(z)+(i===0||i===zs.length-1?d*.55-.004:d),i===0||i===zs.length-1?q*.4:q))),{...o,c:0x101316,a,bone});
    visor([.53,.42,.3,.18,.04,-.12,-.3],FRONT,.62,.66);visor([-.42,-.55,-.7,-.85,-.95],e>0?BACK:BACK+1)
  };
  f(1);within(flipX,()=>f(-1));
  const lit=(ss,ys,ch,map,o={})=>sheet(ys.map(y=>ss.map(s=>skirt(s,min(y,crest(s)-.003),.007))),{from:mid,shine:ch,kind:1,map,...o});
  // A halo always faces the eye: `core` is its middle
  const halo=(p,r,c,ch,o={})=>sheet([-1,1].map(i=>[-1,1].map(j=>[p[0]+j*r,p[1]+i*r,p[2]])),{c,shine:ch,kind:2,map:(q,i,j)=>cellUV('glow',j,i),core:()=>p,from:[p[0],p[1],p[2]-1],...o});
  const side=e=>{
    const hs=range(7,t=>mix(sx(.375),sz(1.4),t)),ts=range(7,t=>mix(tx(.375),tz(-1.6),t)),n=ts.findIndex(t=>t>cut(.85)),sig=e>0?2:3;
    lit(hs,[.585,.72,.9],0,(p,i,j)=>lampUV(hs[j],p[1]),{c:0xfafcff});halo(skirt(sx(.545),.652,.05),.2,0xc9d6e6,0);halo(skirt(sz(1.86),.704,.05),.26,0xc9d6e6,0);
    for(const [l,bone] of [[ts.slice(0,n+1),GATE],[ts.slice(n),BODY]])lit(l.map(t=>L-t),[.72,.86,1.01],1,(p,i,j)=>lampTailUV(l[j],p[1]),{c:0xd8402e,bone});halo(skirt(L-tx(.7),.86,.05),.2,0xb01c14,1);
    const fs=range(3,t=>mix(sz(1.72),sz(1.47),t));lit(fs,[.74,.86],sig,(p,i,j)=>cellUV('glow',mix(.15,.85,j/3),mix(.15,.85,i)),{c:0xffa526});halo(skirt(sz(1.62),.8,.06),.34,0xff9a1c,sig);
    lit(range(3,t=>mix(plan.tail(.7),sz(-1.74),t)),[.8,.925],sig,(p,i,j)=>cellUV('glow',mix(.1,.9,j/3),mix(.1,.9,i)),{c:0xffb032});halo(skirt(sz(-1.88),.862,.06),.36,0xff9a1c,sig);
    sheet([1.02,1.036].map(y=>[.93,1.035].map(x=>[x,y,.731])),{from:[.9,1,0],shine:sig,kind:1,c:0xff9a1c,bone:FRONT,map:()=>cellUV('glow',.5,.5)});halo([1.0,1.03,.75],.1,0xff8c14,sig,{bone:FRONT})
  };
  side(1);within(flipX,()=>side(-1))
}

// ---- Shaders ---------------------------------------------------------------
const vars='varying vec3 vLook;varying vec3 vRest;varying vec3 vUp;uniform vec3 ground;\n';
const boned=(s,more,rest)=>s.replace('#include <common>','#include <common>\n'+boneGLSL+'attribute vec3 core;\n'+more)
  .replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(bend(vec4(normal,0.)));vLook=look;vRest=position;vUp=normal;')
  .replace('#include <begin_vertex>',rest);
// Blue-grey metal: bright where it looks at one, deep at its edges, with the sky in its lacquer
const metalGLSL=`{
  vec3 N=inverseTransformDirection(normal,viewMatrix),E=inverseTransformDirection(normalize(vViewPosition),viewMatrix),R_=reflect(-E,N);
  float ne=clamp(dot(N,E),0.,1.),rim=pow(1.-ne,4.);vec3 env=mirror(R_),sun=normalize(vec3(-.5,.74,-.47));float hot=max(dot(R_,sun),0.),lit=.25+.75*min(1.,dot(reflectedLight.directDiffuse,vec3(1.)));
  if(shine>.95)env=mix(env,vec3(pow(dot(env,vec3(.3,.55,.15)),1.5)),.7);
  outgoingLight=mix(outgoingLight,outgoingLight*mix(.6,.98,ne)+diffuseColor.rgb*env*mix(.5,.34,ne),metal);
  float F=shine>.95?.72:mix(shine*mix(.3,.2,metal),shine*mix(.95,1.35,metal),rim);
  outgoingLight=mix(outgoingLight,env*mix(vec3(1.),diffuseColor.rgb,step(.95,shine)*.6),F);
  outgoingLight+=(shine*(pow(hot,180.)*1.5+pow(hot,16.)*.1)+metal*diffuseColor.rgb*pow(hot,5.)*.5)*lit;
}
#include <opaque_fragment>`;

export function makeMegane(season='summer'){
  const winter=season==='winter',root=new T.Group();root.name='Megane';
  // Old tablets get the same drawings at half the size
  const weak=typeof navigator!=='undefined'&&navigator.hardwareConcurrency&&navigator.hardwareConcurrency<4,size=weak?wide/2:wide;
  const sheetMap=texture(size,size/2,c=>sheetArt(c,size));
  // The shader decodes the colours itself: WebGL 1 has no mipmaps for sRGB
  sheetMap.colorSpace=T.NoColorSpace;sheetMap.anisotropy=8;
  const bones=[];for(let i=0;i<BONES*3;i++)bones.push(new T.Vector4(i%3===0?1:0,i%3===1?1:0,i%3===2?1:0,0));
  const U={b:{value:bones},ground:{value:new T.Color(winter?0xd3dbe6:0x7d8288)},snow:{value:0},lamp:{value:[0,0,0,0]},shade_:{value:new T.Vector3(...(winter?[.24,.29,.44]:[.11,.13,.16]))}};

  const skin=new T.MeshLambertMaterial({map:sheetMap,vertexColors:true,side:T.DoubleSide,alphaTest:.5});
  skin.onBeforeCompile=s=>{
    Object.assign(s.uniforms,U);
    s.vertexShader=boned(s.vertexShader,'uniform float snow;\n',
      'vec3 seat_=position;if(look.z>1.5){float q=look.z-2.;seat_=mix(core,position,smoothstep(.98-q,1.2-q,snow*1.2+.0001));}vec3 transformed=bend(vec4(seat_,1.));');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+vars+skyGLSL)
      .replace('#include <map_fragment>','vec4 texel=texture2D(map,vMapUv);diffuseColor.rgb*=pow(texel.rgb,vec3(2.2));diffuseColor.a*=texel.a;')
      .replace('#include <color_fragment>',`diffuseColor.rgb*=vColor.rgb;
        float shine=vLook.y,kind=vLook.z,metal=0.;vec3 seen=pow(diffuseColor.rgb,vec3(.4545));
        if(!gl_FrontFacing){float roof=step(1.24,vRest.y)*step(.6,abs(vUp.y))*step(vLook.x,.5);diffuseColor.rgb=mix(vec3(.022,.024,.028),vec3(.31,.285,.335),roof);shine=0.;}
        else if(kind>.9&&kind<1.5){metal=smoothstep(.08,.17,seen.b-seen.r);float glassy=1.-smoothstep(.84,.95,texel.a);shine=mix(mix(.2,.42,glassy),shine,metal);}
        // It is darker down there between the seats
        else if(kind<.1)diffuseColor.rgb*=mix(.55,1.,smoothstep(.28,.9,vRest.y));`)
      .replace('#include <opaque_fragment>',metalGLSL)
  };
  // Panes lie over the picture, lamps are added to it, the shade darkens it: with the colour
  // multiplied by its alpha beforehand one call does all three.
  const clear=new T.MeshLambertMaterial({map:sheetMap,vertexColors:true,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor});
  clear.onBeforeCompile=s=>{
    Object.assign(s.uniforms,U);
    s.vertexShader=boned(s.vertexShader,'uniform float lamp[4];varying float vLamp;\n','float halo=step(1.5,look.z)*step(look.z,2.5);vec3 transformed=bend(vec4(mix(position,core,halo),1.));vLamp=look.z>.5&&look.z<2.5?lamp[int(look.y+.5)]:1.;')
      // Halos turn to the eye and come a little closer to it
      .replace('#include <project_vertex>','vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);if(look.z>.5&&look.z<2.5){mvPosition.xy+=(position-core).xy*halo*step(.004,vLamp);mvPosition.xyz*=1.-(.03+.04*halo)/max(.5,length(mvPosition.xyz));}gl_Position=projectionMatrix*mvPosition;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vLamp;\n'+vars+skyGLSL)
      .replace('#include <map_fragment>','vec4 texel=texture2D(map,vMapUv);float kind=vLook.z;')
      .replace('#include <opaque_fragment>',`if(kind<.5){
        vec3 N=inverseTransformDirection(normal,viewMatrix),E=inverseTransformDirection(normalize(vViewPosition),viewMatrix),R_=reflect(-E,N);
        float F=mix(.045,.75,pow(1.-clamp(dot(N,E),0.,1.),3.5));vec3 sun=normalize(vec3(-.5,.74,-.47));float hot=pow(max(dot(R_,sun),0.),420.)*.4;
        float a=diffuseColor.a,A=a+(1.-a)*F;outgoingLight=mix(outgoingLight*a,mirror(R_),F)/max(A,.01)+hot;diffuseColor.a=min(1.,A+hot);
      }
      #include <opaque_fragment>`)
      .replace('#include <premultiplied_alpha_fragment>',`float haze_=1.;
      #ifdef USE_FOG
      haze_=1.-smoothstep(fogNear,fogFar,vFogDepth);
      #endif
      if(kind>2.5)gl_FragColor=vec4(shade_,1.)*texel.r*.72*haze_;
      else if(kind>.5)gl_FragColor=vec4(pow(vColor.rgb,vec3(.4545))*(kind>1.5?pow(texel.rgb,vec3(1.35)):texel.rgb)*vLamp*haze_,0.);
      else gl_FragColor.rgb*=gl_FragColor.a;`)
      .replace('void main() {','uniform vec3 shade_;\nvoid main() {')
  };
  // What lies wholly inside the openings of the wheel arches is cut out on the sheet anyway
  const thin=g=>{
    const p=g.attributes.position.array,l=g.attributes.look.array,ix=g.index.array,out=[];
    const gone=i=>l[i*3]===BODY&&l[i*3+2]===1&&abs(p[i*3])>.7&&min(hypot(p[i*3+2]-AF,p[i*3+1]-.325),hypot(p[i*3+2]-AR,p[i*3+1]-.325))<.355;
    for(let i=0;i<ix.length;i+=3)if(!(gone(ix[i])&&gone(ix[i+1])&&gone(ix[i+2])))out.push(ix[i],ix[i+1],ix[i+2]);
    g.setIndex(new T.BufferAttribute(new Uint16Array(out),1));return g
  };
  const part=(shape,material,order,core)=>{const k=clay();shape(k,winter);const m=new T.Mesh(thin(k.build(core)),material);m.renderOrder=order;m.castShadow=false;m.userData.keep=true;root.add(m);return m};
  const body=part(shapeBody,skin,0,winter),glass=part(shapeGlass,clear,4,true);
  body.name='Megane body';body.receiveShadow=true;glass.name='Megane glass';

  // Whoever sits in here rides on the springs like the body
  const chassis=new T.Group();root.add(chassis);
  const spot=(name,p)=>{const o=new T.Object3D();o.name=name;o.position.set(...p);chassis.add(o);return o};
  const seats={driver:spot('Driver seat',seatAt.driver),front:spot('Front seat',seatAt.front),child:spot('Child seat',seatAt.child)};

  // ---- Motion
  const M=[];for(let i=0;i<BONES;i++)M.push(new T.Matrix4());
  const p3=new T.Vector3();
  const keep=i=>{const a=M[i].elements;for(let r=0;r<3;r++)bones[i*3+r].set(a[r],a[4+r],a[8+r],a[12+r])};
  // Turns bone i round a hinge, together with its parent
  const hinge=q=>{const m=M[q.i],{x,y,z}=q;q.make(m);p3.set(x,y,z).applyMatrix4(m);m.setPosition(x-p3.x,y-p3.y,z-p3.z);
    if(q.out){const l=sin(PI*sweep),e=m.elements;e[12]+=q.out.x*l;e[13]+=q.out.y*l;e[14]+=q.out.z*l}
    if(q.parent>=0)m.premultiply(M[q.parent]);keep(q.i)};
  const now={doorL:0,doorR:0,backL:0,backR:0,trunk:0,windowL:0,windowR:0,lights:0,steer:0,bounce:0,lean:0,snow:0},rate={doorL:9,doorR:9,backL:9,backR:9,trunk:6,windowL:6,windowR:6,bounce:22,snow:3,steer:8},keys=Object.keys(now);
  let beat=0,fresh=true,sweep=0;
  const joint=(i,parent,p,make)=>({i,parent,x:p[0],y:p[1],z:p[2],make}),za=cutA(.6)-.045,zb=cutB(.6)-.045,V=(...p)=>new T.Vector3(...p);
  const joints=[
    joint(FRONT,BODY,[.8,.6,za],m=>m.makeRotationY(-1.12*now.doorL)),joint(FRONT+1,BODY,[-.8,.6,za],m=>m.makeRotationY(1.12*now.doorR)),
    joint(BACK,BODY,[.8,.6,zb],m=>m.makeRotationY(-1.2*now.backL)),joint(BACK+1,BODY,[-.8,.6,zb],m=>m.makeRotationY(1.2*now.backR)),
    joint(GATE,BODY,[0,hip[1]+.03,HIP-.02],m=>m.makeRotationX(1.2*now.trunk))
  ];
  for(const [i,e,z] of [[0,1,AF],[1,-1,AF],[2,1,AR],[3,-1,AR]])joints.push(joint(WHEEL+i,-1,[e*.805,R0,z],m=>m.makeRotationY(z>0?.5*now.steer:0)));
  // The glass is round: look for the place on it where the tip stands when the arm is up, and
  // turn in the plane through both ends, a little higher on the way.
  wipers.forEach(([u,to],i)=>{
    const a=V(...wind(u,PARK[0],.022)),p=V(...wind(to,PARK[2],.022)).sub(a),R=p.length(),q=V(),end=V();let best=9;
    for(let k=0;k<=30;k++)for(let l=0;l<=30;l++){q.set(...wind(u-.5*k/30+.1,.2+.75*l/30,.022)).sub(a);const e=abs(q.length()-R)+.5*abs(q.angleTo(p)-1.4);if(e<best){best=e;end.copy(q)}}
    const angle=p.angleTo(end),n=p.clone().cross(end).normalize();
    joints.push(joint(WIPER+i,BODY,a.toArray(),m=>m.makeRotationAxis(n,angle*sweep)));joints[joints.length-1].out=n.clone().multiplyScalar(n.y<0?-.018:.018)
  });
  const helmAxis=V(0,sin(-helm.tilt),-cos(helm.tilt));joints.push(joint(HELM,BODY,helm.at,m=>m.makeRotationAxis(helmAxis,2.1*now.steer)));
  M[WIPEBACK]=M[GATE];
  // The sill of the front window as a plane, and how the glass leans above it
  const zA=.5,zB=-.25,sillB=(belt(zA)-belt(zB))/(zA-zB),sillA=belt(zA)-sillB*zA,leanX=(flank(.1,lid(.1))[0]-flank(.1,belt(.1))[0])/(lid(.1)-belt(.1));
  function update(dt,s=none){
    const jump=fresh;fresh=false;
    for(let i=0;i<keys.length;i++){const k=keys[i],to=+s[k]||0;now[k]+=(to-now[k])*(jump?1:1-exp(-dt*(rate[k]||10)));if(abs(now[k]-to)<.0005)now[k]=to}
    const blink=s.blink||0;beat=blink?(beat+dt*1.5)%1:0;
    const flash=blink?smooth(.5-abs(beat-.3)*1.9,0,.25):0;sweep=clamp(+s.wipers||0);U.snow.value=now.snow;
    chassis.position.set(0,.1*now.bounce,0);chassis.rotation.set(-.02*now.bounce,0,-.075*now.lean);chassis.updateMatrix();M[BODY].copy(chassis.matrix);keep(BODY);
    for(let i=0;i<joints.length;i++)hinge(joints[i]);
    keep(WIPEBACK);
    // A pane goes down into its door: what is left of it stays on its own slope.
    for(let e=1;e>-2;e-=2){
      const i=PANE+(e>0?0:1),m=M[i],w=e>0?now.windowL:now.windowR,x=w*e*leanX;
      m.set(1,-x,x*sillB,x*sillA,0,1-w,w*sillB,w*sillA,0,0,1,0,0,0,0,1);m.premultiply(M[FRONT+(e>0?0:1)]);keep(i)
    }
    const l=U.lamp.value;l[0]=l[1]=now.lights;l[2]=blink>0?flash:0;l[3]=blink<0||blink===2?flash:0
  }
  update(0);fresh=true;
  // How high the metal is below (x,z), with its snow; outside the panel, at its nearest corner.
  const level=(rows,thick)=>(x,z)=>{
    const p=[abs(x),z];let best=9,y=0;
    for(let i=0;i<rows.length-1;i++)for(let j=0;j<rows[0].length-1;j++){
      const q=[rows[i][j],rows[i][j+1],rows[i+1][j],rows[i+1][j+1]];
      for(const [a,b,c] of [[q[0],q[1],q[2]],[q[1],q[3],q[2]]]){
        const d=(b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]);if(abs(d)<1e-9)continue;
        const u=((p[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(p[1]-a[2]))/d,v=((b[0]-a[0])*(p[1]-a[2])-(p[0]-a[0])*(b[2]-a[2]))/d;
        if(u>=-1e-6&&v>=-1e-6&&u+v<=1+1e-6)return a[1]+u*(b[1]-a[1])+v*(c[1]-a[1])+thick()
      }
      for(const a of q){const d=hypot(a[0]-p[0],a[2]-p[1]);if(d<best){best=d;y=a[1]}}
    }
    return y+thick()
  };
  const roof=level(patch.roof,()=>winter?.085*now.snow:0),bonnet=level(patch.hood,()=>0);
  return {root,update,settle:()=>{fresh=true},shadow:body,seats,chassis,height:1.47,roof,bonnet,
    // Points in the space of the car: the windscreen (u from right -1 to left 1, v from the
    // cowl 0 to the roof 1), the tip of a wiper (0 on the driver's side), the steering wheel.
    // `side` is the skin of the left side at the length z and the height y.
    screen:(u,v,out=0)=>wind(u,v,out),side:(z,y,out=0)=>flank(z,y,out),helm,bones,
    wiper:i=>p3.set(...wind(mix(wipers[i][0],wipers[i][1],1.02),PARK[2]-.004,.02)).applyMatrix4(M[WIPER+i]).toArray(),
    dispose(){sheetMap.dispose();for(const m of [body,glass]){m.geometry.dispose();m.material.dispose()}}}
}
