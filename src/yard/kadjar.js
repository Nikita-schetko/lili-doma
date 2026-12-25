// The Renault Kadjar of the game: one welded skin with a single
// sheet of drawings, and a few numbers that move it (see KADJAR in YARD.md).
//   Nose towards +z, origin on the ground in the middle, the car's left is +x.
// Everything solid is one draw call: doors, wheels, mirrors and wipers follow
// "bones", small matrices in the vertex shader.
import * as T from 'three';
import {texture,seed} from '../kit.js';
import {shadowMap} from '../surfaces.js';
import {badge} from '../own.js';

const {PI,sin,cos,abs,min,max,hypot,sqrt,sign,floor,round,pow,exp}=Math,tau=PI*2;
const clamp=(v,a=0,b=1)=>min(b,max(a,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=(v,a=0,b=1)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
const lerp3=(p,q,t)=>[mix(p[0],q[0],t),mix(p[1],q[1],t),mix(p[2],q[2],t)];
const white=0xffffff,plastic=0x26292f,gloss=0x0d0f13,chrome=0xdfe4e9,silver=0xaab1b9,rubber=0x1b1d22,seat=0x41454f,trim=0x2a2d35,pale=0x8d929b;
const BODY=0,DOOR=1,SHELF=2,MIRROR=3,WHEEL=5,WIPER=9,WIPEBACK=11,HELM=12,PANE=13,LID=15,BONES=16;

// A smooth line through points, first coordinate rising
const line=pts=>x=>{
  let i=1;while(i<pts.length-1&&x>pts[i][0])i++;
  const [a,p]=pts[i-1],[b,q]=pts[i],h=b-a,t=clamp((x-a)/h),o=pts[i-2],e=pts[i+1];
  const m=o?(q-o[1])/(b-o[0])*h:q-p,n=e?(e[1]-p)/(e[0]-a)*h:q-p,u=1-t;
  return p*u*u*(1+2*t)+m*t*u*u+q*t*t*(3-2*t)-n*t*t*u
};

// ---- The shape ------------------------------------------------------------
// Outline from above, from the middle of the nose round the left side to the
// middle of the tail. `s` is the way along it in metres.
const outline=[[0,2.085],[.25,2.075],[.45,2.04],[.6,1.975],[.71,1.87],[.785,1.72],[.828,1.5],[.848,1.25],[.845,.95],[.833,.6],[.828,.1],[.83,-.4],[.845,-.85],[.862,-1.25],[.855,-1.55],[.82,-1.78],[.745,-1.93],[.62,-2.02],[.4,-2.075],[0,-2.1]];
const plan=(()=>{
  const fx=line(outline.map((p,i)=>[i,p[0]])),fz=line(outline.map((p,i)=>[i,p[1]])),raw=[],n=900;
  let len=0;for(let i=0;i<=n;i++){const t=i/n*(outline.length-1),x=fx(t),z=fz(t);if(i)len+=hypot(x-raw[i-1][0],z-raw[i-1][1]);raw.push([x,z,len])}
  const at=s=>{
    s=clamp(s,0,len);let a=0,b=n;while(b-a>1){const m=(a+b)>>1;if(raw[m][2]>s)b=m;else a=m}
    const p=raw[a],q=raw[b],t=(s-p[2])/((q[2]-p[2])||1),l=hypot(q[0]-p[0],q[1]-p[1])||1;
    return {x:mix(p[0],q[0],t),z:mix(p[1],q[1],t),nx:-(q[1]-p[1])/l,nz:(q[0]-p[0])/l}
  };
  const find=(ok,from=0,to=n)=>{for(let i=from;i<=to;i++)if(ok(raw[i]))return raw[i][2];return raw[to][2]};
  const half=raw.findIndex(p=>p[1]<0);
  return {len,at,ofZ:z=>find(p=>p[1]<=z),nose:x=>find(p=>p[0]>=x,0,half),tail:x=>find(p=>p[0]<=x,half,n)}
})();
const L=plan.len,sz=plan.ofZ,sx=plan.nose,tx=x=>L-plan.tail(x),tz=z=>L-plan.ofZ(z),GAP=sz(-.229);
// Where the side turns into the bonnet, the windows and the rear glass
const crest=line([[0,.885],[sx(.5),.893],[sz(1.8),.915],[sz(1.5),.95],[sz(1.2),.984],[sz(.87),1.002],[sz(.6),.99],[sz(.2),.996],[sz(-.23),1.028],[sz(-.78),1.09],[sz(-1.15),1.145],[sz(-1.49),1.172],[sz(-1.7),1.152],[L-.7,1.105],[L-.3,1.085],[L,1.08]]);
const inset={
  nose:line([[.2,.11],[.27,.045],[.36,.012],[.46,0],[.56,0],[.66,.016],[.76,.04],[.86,.074],[.94,.112],[1,.155]]),
  side:line([[.2,.07],[.28,.03],[.36,.014],[.46,.016],[.6,0],[.72,0],[.82,.006],[.9,.018],[.96,.034],[1,.052]]),
  tail:line([[.2,.11],[.28,.05],[.4,.012],[.5,0],[.575,0],[.61,.028],[.7,.034],[.8,.054],[.88,.084],[.95,.125],[1,.165]])
};
const bump=v=>exp(-v*v);
function skirt(s,y,out=0){
  const p=plan.at(s),top=crest(s),Y=y>.6?.6+(y-.6)*.4/(top-.6):y,f=smooth(p.z,1.45,1.95),r=smooth(-p.z,1.5,1.93);
  let d=f*inset.nose(Y)+r*inset.tail(Y)+(1-f-r)*inset.side(Y);
  // Strong shoulders over the wheels, a hollow along the doors
  d-=.016*bump((abs(p.z)-1.25)/.42)*bump((y-.76)/.16);
  d+=.016*bump(p.z/.75)*bump((y-.56)/.1);
  return [p.x-p.nx*(d-out),y,p.z-p.nz*(d-out)]
}
// The cut of the tailgate, measured from the middle of the tail
const cut=line([[.585,.7],[.65,.735],[.8,.765],[.95,.752],[1.03,.725],[1.12,.685]]);
// Edge of the roof seen from the side, with the pillars of both big windows
const heel=L-cut(crest(L-.69)),toe=skirt(heel,crest(heel));
const eaveY=line([[toe[2],toe[1]],[-1.75,mix(toe[1],1.398,.36)],[-1.6,1.318],[-1.46,1.398],[-1,1.428],[-.5,1.437],[0,1.427],[.15,1.415],[.28,1.39],[.42,1.32],[.57,1.232],[.7,1.147],[.86,1.043]]);
const eaveX=line([[toe[2],toe[0]],[-1.6,mix(toe[0],.552,.68)],[-1.46,.552],[-1,.562],[-.5,.572],[0,.571],[.28,.563],[.6,.645],[.86,.715]]);
const ridge=line([[-1.46,1.455],[-1,1.487],[-.6,1.5],[-.2,1.499],[.1,1.481],[.35,1.44]]);
const roofAt=(u,q)=>{const z=mix(.28,-1.46,q),c=z+.07*(1-u*u)*(1-q)*(1-q);return [u*eaveX(z),eaveY(z)+(ridge(c)-eaveY(z))*(1-pow(abs(u),2.7)),c]};
// The side with the windows: `v` climbs from the belt to the roof
const canopy=(s,v,out=0)=>{const b=skirt(s,crest(s)),z=b[2],k=v*(.78+.22*v);return [mix(b[0],eaveX(z),k)+out,mix(b[1],max(b[1],eaveY(z)),v),z]};
const wind=(u,v,out=0)=>{
  const ze=mix(.86,.28,v),b=1-u*u,top=roofAt(0,0),c=[0,mix(1.035,top[1],v)+.024*sin(PI*v),mix(1.06,top[2],v)+.02*sin(PI*v)];
  return [u*eaveX(ze),mix(eaveY(ze),c[1],b)+out*.8,mix(ze,c[2],b)+out*.6]
};
const back=(u,v,out=0)=>{
  const s=L-abs(u)*(L-heel),a=skirt(s,crest(s)),b=[.548*abs(u),1.372-.012*u*u,-1.625+.13*u*u],p=lerp3(a,b,v),k=.02*sin(PI*v);
  return [sign(u)*p[0],p[1]+k+out*.5,p[2]-k-out*.85]
};

// ---- One sheet of drawings ------------------------------------------------
const side=2048,D=690,Q=480,H=290,EDGE=12;
const cell={
  nose:[14,12,2020,600],tail:[14,636,1740,704],blank:[1800,1000,200,200],
  canopy:[14,1364,1330,240],wind:[1372,1364,640,240],back:[14,1630,520,230],hood:[560,1630,250,364],
  plate:[836,1630,480,104],name:[836,1750,480,80],lamp:[836,1846,570,190],lampTail:[1440,1630,510,176],
  glow:[1440,1830,128,128],dash:[1590,1830,256,128],beam:[1870,1830,128,128]
};
const low=.17;
const uv=(x,y)=>[x/side,1-y/side];
const noseUV=(s,y)=>uv(cell.nose[0]+s*D,cell.nose[1]+cell.nose[3]-(y-low)*D);
const tailUV=(t,y)=>uv(cell.tail[0]+t*D,cell.tail[1]+cell.tail[3]-(y-low)*D);
const canopyUV=(z,y)=>uv(cell.canopy[0]+(.88-z)*Q,cell.canopy[1]+cell.canopy[3]-(y-.95)*Q);
const hoodUV=(x,z)=>uv(cell.hood[0]+abs(x)*H,cell.hood[1]+(z-.8)*H);
const cellUV=(n,u,v)=>uv(cell[n][0]+.5+u*(cell[n][2]-1),cell[n][1]+.5+(1-v)*(cell[n][3]-1));
const blank=cellUV('blank',.5,.5);

// A path through points; a third number makes a corner
function trace(k,pts,closed=true){
  const n=pts.length,at=i=>closed?pts[(i+n)%n]:pts[clamp(i,0,n-1)];
  k.beginPath();k.moveTo(pts[0][0],pts[0][1]);
  for(let i=0;i<(closed?n:n-1);i++){
    const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2),m=b[2]?0:1/6,w=c[2]?0:1/6;
    k.bezierCurveTo(b[0]+(c[0]-a[0])*m,b[1]+(c[1]-a[1])*m,c[0]-(d[0]-b[0])*w,c[1]-(d[1]-b[1])*w,c[0],c[1])
  }
  if(closed)k.closePath()
}
const fill=(k,c,pts)=>{trace(k,pts);k.fillStyle=c;k.fill()};
const stroke=(k,c,w,pts,closed=false)=>{trace(k,pts,closed);k.strokeStyle=c;k.lineWidth=w;k.lineCap='round';k.lineJoin='round';k.stroke()};
// A line without edges
const haze=(k,rgb,a,w,pts)=>{for(let i=1;i<=7;i++)stroke(k,'rgba('+rgb+','+a/7+')',w*i/7,pts)};
const hole=(k,pts)=>{k.save();k.globalCompositeOperation='destination-out';fill(k,'#000',pts);k.restore()};
const arch=(z,r,f,from=-.6,to=PI+.6,n=30)=>{const a=[];for(let i=0;i<=n;i++){const q=mix(from,to,i/n);a.push([f(z+cos(q)*r),.325+sin(q)*r])}return a};
const N=(x,y,k)=>[sx(x),y,k],S=(z,y,k)=>[sz(z),y,k],R=(x,y,k)=>[tx(x),y,k],B=(z,y,k)=>[tz(z),y,k];
const paint='#eef2f8',seam='#4b5159',ink='#22252b';

const lampShape=[N(.497,.802,1),N(.535,.862),N(.66,.889),S(1.78,.905),S(1.6,.926),S(1.445,.935,1),S(1.55,.862),S(1.69,.775),S(1.81,.738),N(.655,.72),N(.552,.733,1)];
const ledShape=[N(.585,.757),N(.665,.75),S(1.82,.764),S(1.71,.805),S(1.6,.868),S(1.515,.915)];
function headlamp(k,lit){
  if(!lit){
    fill(k,'#14171c',lampShape);k.save();trace(k,lampShape);k.clip();
    const g=k.createLinearGradient(sx(.5),0,sz(1.5),0);g.addColorStop(0,'#2b3038');g.addColorStop(.5,'#3d444e');g.addColorStop(1,'#5b636e');
    k.fillStyle=g;k.globalAlpha=.75;k.fillRect(sx(.48),.7,1,.3);k.globalAlpha=1;
    stroke(k,'#0b0d11',.03,[N(.52,.862),N(.66,.892),S(1.78,.908),S(1.6,.93),S(1.44,.94)]);
    // Side reflector
    fill(k,'#8f98a3',[S(1.7,.83),S(1.62,.885),S(1.53,.918),S(1.6,.86),S(1.68,.815)]);
    fill(k,'#6b3f24',[N(.565,.742),N(.65,.734),N(.65,.752),N(.575,.758)]);
    stroke(k,'#aeb7c1',.007,[N(.535,.842),N(.66,.868),S(1.78,.884),S(1.62,.905)])
  }
  // Two square eyes with bright brackets
  for(const [s,y] of [[sx(.605),.806],[sz(1.835),.826]]){
    const w=.052,h=.032,q=(a,b,c)=>[s+a*w,y+b*h+a*.006,c];
    if(!lit){fill(k,'#0a0c12',[q(-1,.7,1),q(.9,1,1),q(1.05,-.4,1),q(.5,-1,1),q(-.6,-1,1)]);fill(k,'#26324a',[q(-.5,.4),q(.5,.6),q(.5,-.3),q(-.4,-.4)])}
    stroke(k,lit?'#ffffff':'#eef3f8',.011,[q(-1,.35,1),q(-.6,-.85,1),q(.45,-.85,1),q(1.05,-.1,1)]);
    k.fillStyle=lit?'#fff':'#9fb4d2';k.beginPath();k.arc(s-.008,y+.008,lit?.02:.009,0,7);k.fill()
  }
  if(lit){k.save();k.shadowColor='#bfe0ff';k.shadowBlur=26;stroke(k,'#ffffff',.026,ledShape);k.restore()}
  else{stroke(k,'#aab3bd',.034,ledShape);stroke(k,'#f6f9fc',.024,ledShape);k.restore();stroke(k,'#3a3f47',.006,lampShape,true)}
}
const tailShape=[R(.505,.962,1),R(.62,1.008),R(.72,1.036),B(-1.86,1.058),B(-1.72,1.062),B(-1.575,1.05,1),B(-1.69,.982),B(-1.82,.915),R(.73,.877),R(.62,.872),R(.545,.895)];
const tailRing=[R(.588,.955,1),R(.68,.99),R(.77,1.012),B(-1.85,1.02),B(-1.8,.99),B(-1.85,.937),R(.75,.912),R(.65,.908)];
function taillamp(k,lit){
  k.save();
  if(lit){
    k.shadowColor='#ff2020';k.shadowBlur=30;fill(k,'#ff2a22',tailShape);k.shadowBlur=0;fill(k,'#5c0508',tailRing);stroke(k,'#ff8a70',.012,tailRing,true)
  }else{
    fill(k,'#b80f18',tailShape);trace(k,tailShape);k.clip();
    stroke(k,'#ee2f33',.03,[R(.56,.985),R(.74,1.028),B(-1.88,1.046),B(-1.7,1.04)]);stroke(k,'#7e0a12',.022,[R(.55,.885),R(.7,.873),B(-1.86,.895),B(-1.7,.955)]);
    fill(k,'#3b1a1f',tailRing);stroke(k,'#ff5148',.01,tailRing,true);
    fill(k,'#8d7f84',[R(.64,.956),R(.79,.972),R(.79,.95),R(.64,.938)]);stroke(k,'#d8cfd2',.006,[R(.65,.95),R(.79,.964)]);
    stroke(k,'#4a060b',.006,[R(cutX(.9),.86),R(cutX(.98),1.06)]);k.restore();k.save();stroke(k,'#3c0508',.007,tailShape,true)
  }
  k.restore()
}
const cutX=y=>plan.at(L-cut(y)).x;

function drawNose(k){
  k.fillStyle=paint;k.fillRect(0,-.1,3,1.5);
  // Soft light on the big smooth panels
  const g=k.createLinearGradient(0,.3,0,1.02);g.addColorStop(0,'rgba(96,110,130,.32)');g.addColorStop(.34,'rgba(120,134,152,.13)');g.addColorStop(.55,'rgba(255,255,255,0)');
  k.fillStyle=g;k.fillRect(0,-.1,3,1.5);
  haze(k,'84,100,124',.26,.075,arch(1.25,.475,sz,.2,PI-.1));haze(k,'255,255,255',.8,.07,arch(1.25,.54,sz,.3,PI-.2));
  // Black grille, wide at the lamps and pointed below
  const grille=[[0,.9,1],N(.3,.884),N(.51,.874,1),N(.5,.795,1),N(.42,.735),N(.3,.662),N(.21,.604),N(.12,.588,1),[0,.588,1]];
  fill(k,'#0e1014',grille);k.save();trace(k,grille);k.clip();
  for(let i=0;i<5;i++){
    const y=.80-i*.044;stroke(k,'#343941',.019,[[0,y-.008],N(.25,y),N(.5,y+.012)]);stroke(k,'#585f69',.004,[[0,y+.001],N(.25,y+.009),N(.5,y+.021)]);
    for(let j=0;j<6;j++){const x=.17+j*.062+(i%2)*.03;fill(k,'#0e1014',[N(x,y-.024,1),N(x+.012,y-.024,1),N(x+.022,y+.018,1),N(x+.01,y+.018,1)])}
  }
  k.restore();
  stroke(k,'#c9d0d7',.008,[N(.495,.79),N(.42,.731),N(.3,.657),N(.21,.599),N(.12,.583),[0,.583]]);
  stroke(k,'rgba(90,104,122,.35)',.012,[N(.48,.768),N(.4,.71),N(.29,.64),N(.2,.584),N(.1,.57),[0,.57]]);
  // Everything below is plastic: pods for the fog lamps, the smile, the skid plate
  const edge=[[0,.446,1],N(.3,.447),N(.45,.452),N(.55,.476),N(.66,.525),N(.735,.545),S(1.76,.515),S(1.665,.41,1)];
  fill(k,'#24272d',[...edge,S(1.6,.1,1),[0,.1,1]]);stroke(k,'rgba(70,82,98,.5)',.006,edge.map(p=>[p[0],p[1]+.004]));
  fill(k,'#0c0e11',[[0,.436,1],N(.44,.44),N(.56,.45,1),N(.47,.372),N(.4,.345),[0,.34,1]]);
  for(let i=0;i<3;i++)stroke(k,'#3a3f48',.008,[[0,.417-i*.025],N(.3,.418-i*.025),N(.5-i*.03,.422-i*.024)]);
  fill(k,'#7d848f',[[0,.335,1],N(.4,.34),N(.47,.367),N(.56,.443),N(.615,.455,1),N(.6,.35),N(.545,.265),N(.4,.245),[0,.24,1]]);
  fill(k,'#626974',[[0,.29,1],N(.4,.292),N(.5,.33),N(.545,.265),N(.4,.245),[0,.24,1]]);stroke(k,'#a5adb7',.006,[[0,.33],N(.4,.335),N(.48,.366),N(.565,.44)]);
  // Fog lamps in their pits
  const f=sx(.712);k.fillStyle='#08090c';k.beginPath();k.ellipse(f,.405,.058,.05,0,0,7);k.fill();
  // The cover of the washer and the towing eye
  k.strokeStyle='rgba(70,80,94,.55)';k.lineWidth=.004;k.strokeRect(sx(.7),.622,.052,.055);stroke(k,'rgba(70,80,94,.4)',.004,[N(.27,.45),N(.32,.488),N(.38,.49),N(.42,.452)]);
  headlamp(k);
  stroke(k,seam,.005,[S(1.7,.742),S(1.63,.7),S(1.555,.61)]);
  // Doors, sills and arches
  const clad=[S(.84,.1,1),S(.84,.372,1),S(.5,.418),S(.1,.487),S(-.25,.525,1),[3,.525,1],[3,.1,1]];
  fill(k,'#24272d',clad);stroke(k,'rgba(80,92,108,.5)',.006,[S(.83,.378),S(.5,.424),S(.1,.493),S(-.24,.531)]);
  k.lineWidth=.007;stroke(k,seam,.007,[S(.831,.36),S(.836,.6),S(.818,.82),S(.778,.95),S(.765,1.01)]);stroke(k,'rgba(255,255,255,.95)',.005,[S(.822,.38),S(.827,.6),S(.809,.82),S(.769,.95)]);
  stroke(k,'#1a1c21',.012,[S(-.229,.1,1),S(-.229,1.1,1)]);
  recess(k,sz(-.06),.848);
  k.fillStyle='#565d66';k.fillRect(sz(.945),.775,.09,.02);k.fillStyle='#d6dbe0';k.fillRect(sz(.94),.779,.08,.012);
  fill(k,'#24272d',[...arch(1.25,.42,sz,-.62,PI+.62),S(1.25,.05)]);hole(k,arch(1.25,.36,sz,0,tau));
  hole(k,[[-.1,0,1],[-.1,.222,1],N(.45,.224),S(1.72,.246,1),S(1.6,.256,1),[3.1,.254,1],[3.1,0,1]])
}
const recess=(k,s,y)=>{const g=k.createRadialGradient(s,y+.008,.005,s,y+.008,.075);g.addColorStop(0,'rgba(88,100,118,.6)');g.addColorStop(1,'rgba(120,134,152,0)');k.save();k.translate(0,y*.55);k.scale(1,.45);k.fillStyle=g;k.fillRect(s-.1,y-.1,.2,.2);k.restore()};
function drawTail(k){
  k.fillStyle=paint;k.fillRect(0,-.1,3,1.5);
  const g=k.createLinearGradient(0,.3,0,1.1);g.addColorStop(0,'rgba(96,110,130,.32)');g.addColorStop(.34,'rgba(120,134,152,.13)');g.addColorStop(.55,'rgba(255,255,255,0)');
  k.fillStyle=g;k.fillRect(0,-.1,3,1.5);
  haze(k,'84,100,124',.26,.075,arch(-1.25,.475,tz,.2,PI-.2));haze(k,'255,255,255',.8,.07,arch(-1.25,.54,tz,.2,PI-.3));
  // A crease above the bumper and the shade under the glass
  haze(k,'84,100,124',.42,.08,[[0,.65],R(.45,.656),R(.72,.68),B(-1.8,.73)]);haze(k,'255,255,255',.9,.06,[[0,.71],R(.45,.716),R(.72,.735),B(-1.8,.79)]);
  // Bumper
  fill(k,'#24272d',[[0,.586,1],R(.45,.586),R(.68,.587),B(-1.9,.582),B(-1.78,.548),B(-1.655,.49,1),B(-1.6,.1,1),[0,.1,1]]);
  fill(k,'#16181c',[[0,.575,1],R(.44,.575,1),R(.4,.5),R(.3,.452),[0,.448,1]]);
  fill(k,'#4d535d',[[0,.352,1],R(.34,.35),R(.46,.325),R(.6,.262,1),R(.56,.2),[0,.2,1]]);stroke(k,'#868e99',.008,[[0,.354],R(.34,.352),R(.46,.327),R(.6,.264)]);
  fill(k,'#c21a20',[R(.62,.572,1),R(.73,.57),B(-1.87,.54,1),B(-1.9,.5),R(.73,.486),R(.64,.494,1)]);stroke(k,'#ff6a5c',.006,[R(.64,.556),R(.73,.553),B(-1.89,.53)]);
  taillamp(k);
  // Tailgate, doors, sills
  const gap=[];for(let y=1.13;y>.58;y-=.05)gap.push([cut(y),y]);gap.push([cut(.585),.585]);
  stroke(k,'#3e444c',.009,gap);stroke(k,'#24272d',.01,[[0,.585],R(.62,.585)]);
  stroke(k,seam,.005,[B(-1.86,.88),B(-1.78,.76),B(-1.66,.62)]);
  fill(k,'#24272d',[[3,.1,1],[3,.525,1],B(-.229,.525,1),B(-.5,.508),B(-.73,.447),B(-.86,.42,1),B(-.86,.1,1)]);
  stroke(k,seam,.007,[B(-1.15,1.2),B(-1.196,1.06),B(-1.221,.95),B(-1.2,.82),B(-1.165,.71)]);
  stroke(k,'rgba(255,255,255,.95)',.005,[B(-1.158,1.2),B(-1.205,1.06),B(-1.23,.95),B(-1.209,.82)]);stroke(k,'#1a1c21',.012,[B(-.229,.1,1),B(-.229,1.2,1)]);
  recess(k,tz(-1.005),.905);
  fill(k,'#24272d',[...arch(-1.25,.42,tz,-.62,PI+.62),B(-1.25,.05)]);hole(k,arch(-1.25,.36,tz,0,tau));
  hole(k,[[-.1,0,1],[-.1,.232,1],R(.5,.236),B(-1.75,.256,1),[3.1,.254,1],[3.1,0,1]])
}
const sash=[[.815,1.008,1],[.6,1.004],[.2,1.01],[-.23,1.042],[-.78,1.104],[-1.15,1.159],[-1.478,1.188,1],[-1.43,1.262],[-1.325,1.33],[-1.17,1.367],[-.98,1.386],[-.65,1.398],[-.23,1.392],[.1,1.362],[.33,1.302],[.55,1.196],[.72,1.085]];
const panes=[
  [[.64,1.026,1],[.2,1.03],[-.185,1.058,1],[-.25,1.374,1],[.08,1.346],[.315,1.286],[.5,1.198],[.64,1.115,1]],
  [[-.335,1.072,1],[-.78,1.122],[-1,1.153,1],[-.885,1.374,1],[-.65,1.38],[-.375,1.378,1]],
  [[-1.15,1.178,1],[-1.435,1.206,1],[-1.395,1.265],[-1.305,1.318],[-1.17,1.348],[-1.01,1.366,1]]
];
function drawCanopy(k){
  k.fillStyle=paint;k.fillRect(-2.2,.8,3.4,.9);
  fill(k,'#17191e',sash);stroke(k,'#7d868f',.018,sash,true);stroke(k,'#eef2f5',.011,sash,true);
  fill(k,'#dfe5ea',[[-1.468,1.196,1],[-1.427,1.264],[-1.32,1.333],[-1.17,1.37],[-1.3,1.327],[-1.405,1.262],[-1.44,1.2,1]]);
  for(const p of panes)hole(k,p);
  stroke(k,'#050607',.008,[[-.229,1.03],[-.31,1.4]]);stroke(k,'#050607',.007,[[-1.08,1.13],[-.95,1.4]]);
  stroke(k,seam,.005,[[.86,1.04],[.7,1.144],[.57,1.229],[.42,1.317],[.28,1.387]])
}
// The bonnet from above, one half
function drawHood(k){
  k.fillStyle=paint;k.fillRect(0,.6,1,1.7);
  haze(k,'84,100,124',.3,.15,[[.12,1.92],[.23,1.7],[.36,1.4],[.5,1.1],[.56,.95]]);haze(k,'255,255,255',.9,.1,[[.2,1.93],[.31,1.7],[.44,1.4],[.575,1.1]]);
  stroke(k,seam,.008,[[.655,1.86],[.69,1.7],[.7,1.5],[.715,1.3],[.71,1.14],[.665,1.0],[.66,.93]]);
  k.fillStyle='#17191e';trace(k,[[0,.6,1],[0,1.104,1],[.1,1.103],[.28,1.09],[.5,1.02],[.64,.935],[.69,.86,1],[.69,.6,1]]);k.fill()
}
function drawGlass(k){
  const [x,y,w,h]=cell.wind,b=cell.back;
  k.fillStyle='#101216';k.fillRect(x-EDGE,y-EDGE,w+2*EDGE,h+2*EDGE);k.fillRect(b[0]-EDGE,b[1]-EDGE,b[2]+2*EDGE,b[3]+2*EDGE);
  k.save();k.globalCompositeOperation='destination-out';k.fillStyle='#000';
  const pane=(x,y,w,h,r)=>{k.beginPath();k.moveTo(x+r,y);k.lineTo(x+w-r,y);k.quadraticCurveTo(x+w,y,x+w,y+r);k.lineTo(x+w,y+h-r);k.quadraticCurveTo(x+w,y+h,x+w-r,y+h);k.lineTo(x+r,y+h);k.quadraticCurveTo(x,y+h,x,y+h-r);k.lineTo(x,y+r);k.quadraticCurveTo(x,y,x+r,y);k.fill()};
  pane(x+24,y+14,w-48,h-50,34);pane(b[0]+26,b[1]+16,b[2]-52,b[3]-44,40);k.restore();
  // Where the mirror and the camera sit
  k.fillStyle='#101216';k.beginPath();k.moveTo(x+w/2-42,y+8);k.lineTo(x+w/2+42,y+8);k.lineTo(x+w/2+26,y+44);k.lineTo(x+w/2-26,y+44);k.fill()
}
function sheetArt(c,W){
  c.clearRect(0,0,W,W);c.save();c.scale(W/side,W/side);
  const at=(name,ox,oy,s,f)=>{const [x,y,w,h]=cell[name];c.save();c.beginPath();c.rect(x-EDGE,y-EDGE,w+2*EDGE,h+2*EDGE);c.clip();c.translate(x-ox*s,y+h+oy*s);c.scale(s,-s);
    // The other half shows in the gutter, so the middle has no seam
    if(!ox){c.save();c.scale(-1,1);f(c);c.restore()}f(c);c.restore()};
  at('nose',0,low,D,drawNose);at('tail',0,low,D,drawTail);
  const m=cell.canopy;c.save();c.beginPath();c.rect(m[0]-EDGE,m[1]-EDGE,m[2]+2*EDGE,m[3]+2*EDGE);c.clip();c.translate(m[0]+.88*Q,m[1]+m[3]+.95*Q);c.scale(-Q,-Q);drawCanopy(c);c.restore();
  const h=cell.hood;c.save();c.beginPath();c.rect(h[0]-EDGE,h[1]-EDGE,h[2]+2*EDGE,h[3]+2*EDGE);c.clip();c.translate(h[0],h[1]-.8*H);c.scale(H,H);c.save();c.scale(-1,1);drawHood(c);c.restore();drawHood(c);c.restore();
  drawGlass(c);
  c.fillStyle='#fff';c.fillRect(...cell.blank);
  // The number plate, with her name on it. At its edge a paw, or what own.js brings instead
  let [x,y,w,q]=cell.plate;c.fillStyle='#15171b';c.fillRect(x-2,y-2,w+4,q+4);c.fillStyle='#fbfcfb';c.fillRect(x+6,y+6,w-12,q-12);
  if(badge){let v=y+20;for(const [color,h] of badge.stripes){c.fillStyle='#'+color;c.fillRect(x+16,v,44,h);v+=h}}
  else{c.fillStyle='#f0705c';for(const [u,v,a,b] of [[0,11,14,11],[-15,-2,5.4,7],[-5.4,-11,5.4,7.4],[5.4,-11,5.4,7.4],[15,-2,5.4,7]]){c.beginPath();c.ellipse(x+38+u,y+52+v,a,b,0,0,7);c.fill()}}
  c.fillStyle='#1b1d22';c.textAlign='center';c.textBaseline='middle';
  if(badge){c.font='700 28px Arial,sans-serif';c.fillText(badge.letters,x+38,y+70)}c.font='700 82px "Arial Narrow",Arial,sans-serif';c.fillText('ЛИЛИ 17',x+268,y+56,372);
  [x,y,w,q]=cell.name;c.font='700 74px Arial,sans-serif';
  [...'KADJAR'].forEach((l,i)=>{const X=x+44+i*78;c.save();c.translate(X,y+42);c.scale(1.22,.8);c.lineJoin='round';c.lineWidth=7;c.strokeStyle='#59616b';c.strokeText(l,0,0);const g=c.createLinearGradient(0,-30,0,30);g.addColorStop(0,'#f2f5f8');g.addColorStop(.5,'#8d96a1');g.addColorStop(1,'#dfe4ea');c.fillStyle=g;c.fillText(l,0,0);c.restore()});
  // Lamps that shine, on black: they are added to the picture
  for(const n of ['lamp','lampTail','glow','beam']){const r=cell[n];c.fillStyle='#000';c.fillRect(r[0]-2,r[1]-2,r[2]+4,r[3]+4)}
  at('lamp',sx(.45),.7,D,k=>headlamp(k,true));at('lampTail',tx(.47),.84,D,k=>taillamp(k,true));
  [x,y,w,q]=cell.glow;let g=c.createRadialGradient(x+64,y+64,2,x+64,y+64,62);g.addColorStop(0,'#fff');g.addColorStop(.12,'#b8b8b8');g.addColorStop(.4,'#383838');g.addColorStop(1,'#000');c.fillStyle=g;c.fillRect(x,y,w,q);
  [x,y,w,q]=cell.beam;for(let i=0;i<w;i+=2)for(let j=0;j<q;j+=2){const u=i/w*2-1,v=j/q,b=pow(max(0,1-u*u),2)*smooth(v,0,.4)*pow(1-v,1.4)*1.7;c.fillStyle='rgb('+[255,255,255].map(e=>round(e*b)).join()+')';c.fillRect(x+i,y+j,2,2)}
  // Instruments
  [x,y,w,q]=cell.dash;c.fillStyle='#15181d';c.fillRect(x,y,w,q);c.fillStyle='#4fb7c9';c.fillRect(x+150,y+18,92,66);c.fillStyle='#e9fbff';c.font='700 26px Arial,sans-serif';c.fillText('ГАВ!',x+196,y+52);
  c.strokeStyle='#8fe3ef';c.lineWidth=5;c.beginPath();c.arc(x+72,y+62,42,PI*.8,PI*2.2);c.stroke();c.strokeStyle='#ff7a59';c.beginPath();c.moveTo(x+72,y+62);c.lineTo(x+48,y+40);c.stroke();
  c.restore()
}
// Splashes of mud, paw prints and soap bubbles, one per channel
function messArt(c,W){
  const rnd=seed(612),r=c.getImageData(0,0,W,W),d=r.data;
  const layer=(f)=>{c.globalCompositeOperation='source-over';c.fillStyle='#000';c.fillRect(0,0,W,W);f();return c.getImageData(0,0,W,W).data};
  const wrap=(x,y,q,f)=>{for(const a of [0,-W,W])for(const b of [0,-W,W])if(x+a>-q&&x+a<W+q&&y+b>-q&&y+b<W+q)f(x+a,y+b)};
  const mud=layer(()=>{
    for(let i=0;i<70;i++){const x=rnd()*W,y=rnd()*W,q=30+rnd()*70;wrap(x,y,q,(x,y)=>{const g=c.createRadialGradient(x,y,0,x,y,q);g.addColorStop(0,'rgba(255,255,255,.3)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(x-q,y-q,2*q,2*q)})}
    for(let i=0;i<520;i++){const x=rnd()*W,y=rnd()*W,q=1+pow(rnd(),4)*8,l=.35+rnd()*.5;wrap(x,y,q*3,(x,y)=>{c.fillStyle='rgba(255,255,255,'+l+')';c.beginPath();c.ellipse(x,y,q,q*(1+rnd()*.7),rnd()*3,0,7);c.fill()})}
  });
  const paws=layer(()=>{
    c.fillStyle='#fff';
    for(const [x,y,a] of [[70,120,.3],[150,190,.45],[225,130,.2],[330,215,.5],[400,140,.3],[470,250,.6],[120,380,.1],[215,440,.4],[300,370,.2],[395,450,.5]]){
      c.save();c.translate(x*W/512,y*W/512);c.rotate(a);c.scale(W/512*.82,W/512*.82);
      const o=(x,y,r,q=r,t=0)=>{c.beginPath();c.ellipse(x,y,r,q,t,0,7);c.fill()};o(0,12,19,16);o(-11,18,9);o(11,18,9);for(const [x,y,t] of [[-26,-9,-.5],[-9,-23,-.15],[10,-23,.15],[27,-9,.5]])o(x,y,8.5,12,t);c.restore()
    }
  });
  const soap=layer(()=>{
    for(let i=0;i<620;i++){const x=rnd()*W,y=rnd()*W,q=5+pow(rnd(),2)*26;wrap(x,y,q,(x,y)=>{const g=c.createRadialGradient(x-q*.3,y+q*.3,q*.1,x,y,q);g.addColorStop(0,'#fff');g.addColorStop(.72,'#c4c4c4');g.addColorStop(1,'#5e5e5e');c.fillStyle=g;c.beginPath();c.arc(x,y,q,0,7);c.fill()})}
  });
  for(let i=0;i<d.length;i+=4){d[i]=mud[i];d[i+1]=paws[i];d[i+2]=soap[i];d[i+3]=255}
  c.putImageData(r,0,0)
}

// ---- The clay --------------------------------------------------------------
function clay(){
  const P=[],V=[],U=[],C=[],K=[],E=[],I=[],col=new T.Color(),v=new T.Vector3(),n3=new T.Matrix3();
  let M=null;
  // A sheet through rows of points. `look` is bone, shine, kind: 0 inside, 1 paint, .5 other outside.
  function sheet(rows,{c=white,bone=BODY,shine=.1,kind=0,map=null,from=null,wrap=false,flip=false,a=1,core=null,tint=null}={}){
    const n=rows.length,m=rows[0].length,base=P.length/3,N=[];col.set(c);
    // The right side has its own mirror and window
    if((bone===MIRROR||bone===PANE)&&M&&M.determinant()<0)bone++;
    const at=(i,j)=>rows[clamp(i,0,n-1)][wrap?(j+m-1)%(m-1):clamp(j,0,m-1)];
    let turn=0;
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const p=rows[i][j],a=at(i-1,j),b=at(i+1,j),d=at(i,wrap&&j===0?m-2:j-1),e=at(i,wrap&&j===m-1?1:j+1);
      const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=e[0]-d[0],w=e[1]-d[1],q=e[2]-d[2];
      let nx=y*q-z*w,ny=z*u-x*q,nz=x*w-y*u;const l=hypot(nx,ny,nz);
      if(l<1e-9){nx=ny=nz=0}else{nx/=l;ny/=l;nz/=l}
      N.push([nx,ny,nz]);if(from){turn+=nx*(p[0]-from[0])+ny*(p[1]-from[1])+nz*(p[2]-from[2])}
    }
    let s=turn<0?-1:1;if(flip)s=-s;
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const p=rows[i][j],q=N[i*m+j];let nn=q;
      // The tip of a cone borrows from its neighbours
      if(!q[0]&&!q[1]&&!q[2]){const o=N[(i?i-1:i+1)*m+j];nn=[0,0,0];for(let g=0;g<m;g++){const h=N[(i?i-1:min(n-1,i+1))*m+g];nn[0]+=h[0];nn[1]+=h[1];nn[2]+=h[2]}const l=hypot(nn[0],nn[1],nn[2]);nn=l>1e-6?nn.map(e=>e/l):o}
      v.set(p[0],p[1],p[2]);if(M)v.applyMatrix4(M);P.push(v.x,v.y,v.z);
      const k0=core?core(p,i,j):p;v.set(k0[0],k0[1],k0[2]);if(M)v.applyMatrix4(M);E.push(v.x,v.y,v.z);
      v.set(nn[0]*s,nn[1]*s,nn[2]*s);if(M)v.applyMatrix3(n3).normalize();V.push(v.x,v.y,v.z);
      const t=map?map(p,i,j):blank;U.push(t[0],t[1]);const l=tint?tint(i,j):1;C.push(col.r*l,col.g*l,col.b*l,typeof a==='function'?a(i,j):a);
      K.push(bone,shine,kind)
    }
    const mirrored=M&&M.determinant()<0,f=(s<0)!==!!mirrored;
    for(let i=0;i<n-1;i++)for(let j=0;j<m-1;j++){
      const p=base+i*m+j,q=p+m,same=(g,h)=>{for(let e=0;e<3;e++)if(abs(P[g*3+e]-P[h*3+e])>1e-6)return false;return true};
      const tri=(a,b,c)=>{if(same(a,b)||same(b,c)||same(a,c))return;if(f)I.push(a,c,b);else I.push(a,b,c)};
      tri(p,q,p+1);tri(p+1,q,q+1)
    }
  }
  // Runs f with everything placed by a matrix
  function within(m,f){const was=M;M=was?was.clone().multiply(m):m.clone();n3.getNormalMatrix(M);f();M=was;if(M)n3.getNormalMatrix(M)}
  // A pillow: a box with round edges, `e` near 1 is an egg
  function puff(x,y,z,w,h,d,o={}){
    const {e=.45,n=12,m=5,lean=0}=o,p=(v,q)=>sign(v)*pow(abs(v),q),rows=[];
    for(let i=0;i<=m;i++){const b=-PI/2+PI*i/m,Y=p(sin(b),e),r=p(cos(b),e);rows.push([]);for(let j=0;j<=n;j++){const a=(j+.5)/n*tau;const yy=Y*h/2;rows[i].push([x+p(cos(a),e)*r*w/2,y+yy,z+p(sin(a),e)*r*d/2+lean*yy])}}
    sheet(rows,{...o,from:[x,y,z],wrap:true})
  }
  // A pipe along points
  function pipe(pts,r,o={}){
    const n=o.n||6,rows=pts.map((p,i)=>{
      const a=pts[max(0,i-1)],b=pts[min(pts.length-1,i+1)],t=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(),up=abs(t.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0);
      const s=new T.Vector3().crossVectors(t,up).normalize(),q=new T.Vector3().crossVectors(s,t),R=typeof r==='function'?r(i/(pts.length-1)):r,row=[];
      for(let j=0;j<=n;j++){const g=j/n*tau;row.push([p[0]+(s.x*cos(g)+q.x*sin(g))*R,p[1]+(s.y*cos(g)+q.y*sin(g))*R*(o.squash||1),p[2]+(s.z*cos(g)+q.z*sin(g))*R])}
      return row
    });
    const mid=pts[pts.length>>1];sheet(rows,{...o,wrap:true,from:mid})
  }
  // Panels of one smooth surface share their normals along the joints
  function heal(from=0){
    const cells=new Map(),key=i=>round(P[i*3]*1500)+','+round(P[i*3+1]*1500)+','+round(P[i*3+2]*1500);
    for(let i=from;i<P.length/3;i++){const k=key(i),c=cells.get(k)||[0,0,0];c[0]+=V[i*3];c[1]+=V[i*3+1];c[2]+=V[i*3+2];cells.set(k,c)}
    for(let i=from;i<P.length/3;i++){const c=cells.get(key(i)),l=hypot(c[0],c[1],c[2]);if(l>.2){V[i*3]=c[0]/l;V[i*3+1]=c[1]/l;V[i*3+2]=c[2]/l}}
  }
  function build(core=false){
    const g=new T.BufferGeometry(),set=(n,a,k)=>g.setAttribute(n,new T.BufferAttribute(new Float32Array(a),k));
    set('position',P,3);set('normal',V,3);set('uv',U,2);set('color',C,4);set('look',K,3);if(core)set('core',E,3);
    g.setIndex(new T.BufferAttribute(P.length/3>65535?new Uint32Array(I):new Uint16Array(I),1));
    g.boundingSphere=new T.Sphere(new T.Vector3(0,.9,-.1),2.9);return g
  }
  return {sheet,puff,pipe,within,heal,build,count:()=>P.length/3}
}
const range=(n,f)=>{const a=[];for(let i=0;i<=n;i++)a.push(f(i/n,i));return a};
const place=(x,y,z,rx=0,ry=0,rz=0,sx=1)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),new T.Vector3(sx,1,1));
const flipX=new T.Matrix4().makeScale(-1,1,1);

function shapeBody(k){
  const {sheet,puff,pipe,within,heal,count}=k,mid=[0,.6,0];
  const levels=[.2,.27,.35,.45,.53,.585,.64,.72,.79,.85,.9,.94,.975,1],yAt=(s,Y)=>Y>.6?.6+(Y-.6)*(crest(s)-.6)/.4:Y;
  const gate=levels.indexOf(.585),coat={shine:.42,kind:1};
  const start=count();
  // Skin, first the left half, then the same mirrored
  const cols=[0,.1,.2,.32,.44,.54,.63,.71,.79,.87,.96,1.06,1.18,1.32];const last=cols[cols.length-1];
  for(let i=1;i<=12;i++)cols.push(mix(last,GAP,i/12));
  const s0=L-1.2,rear=range(9,t=>mix(GAP,s0,t)),half=f=>{f();within(flipX,f)};
  half(()=>{
    sheet(levels.map(Y=>cols.map(s=>skirt(s,yAt(s,Y)))),{...coat,from:mid,map:(p,i,j)=>noseUV(cols[j],p[1])});
    // The rear corner ends exactly at the cut of the tailgate
    const edge=(j,Y)=>{if(j<rear.length)return rear[j];const t=[.16,.34,.54,.76,1][j-rear.length];let s=mix(s0,L-.72,t);for(let q=0;q<3;q++)s=mix(s0,L-cut(yAt(s,Y)),t);return s};
    const wide=rear.length+5,S=levels.map(Y=>range(wide-1,(t,j)=>edge(j,Y)));
    sheet(levels.map((Y,i)=>S[i].map(s=>skirt(s,yAt(s,Y)))),{...coat,from:mid,map:(p,i,j)=>tailUV(L-S[i][j],p[1])});
    const inner=[0,.18,.4,.62,.82,1],G=levels.map((Y,i)=>inner.map(t=>mix(S[i][wide-1],L,t)));
    sheet(levels.slice(0,gate+1).map((Y,i)=>G[i].map(s=>skirt(s,yAt(s,Y)))),{...coat,from:mid,map:(p,i,j)=>tailUV(L-G[i][j],p[1])});
    sheet(levels.slice(gate).map((Y,i)=>G[i+gate].map(s=>skirt(s,yAt(s,Y)))),{...coat,bone:DOOR,from:mid,map:(p,i,j)=>tailUV(L-G[i+gate][j],p[1])});
    // Bonnet: from its rim to the foot of the windscreen
    const rim=cols.concat([]).filter(s=>s<sz(.9)).concat([sz(.87)]),n=rim.length-1;
    sheet(range(8,t=>rim.map((s,j)=>{
      const a=skirt(s,crest(s)),u=j===n?1:smooth(j/n)*.75+.25*j/n,b=wind(u,0),p=lerp3(a,b,t),d=hypot(a[0]-b[0],a[2]-b[2]);
      p[1]+=.055*d*sin(PI*pow(t,.72));return p
    })),{...coat,from:mid,map:p=>hoodUV(p[0],p[2])});
    // Windows with their pillars
    const zs=[.87,.78,.68,.57,.45,.34,.24,.1,-.1,-.3,-.5,-.72,-.94,-1.14,-1.3,-1.4,-1.5,-1.62].map(sz).concat([.35,.7,1].map(t=>mix(sz(-1.62),heel,t)));
    sheet(range(5,v=>zs.map(s=>canopy(s,v))),{...coat,from:mid,map:p=>canopyUV(p[2],p[1])})
  });
  const us=[-1,-.96,-.88,-.72,-.5,-.25,0,.25,.5,.72,.88,.96,1];
  sheet(range(9,q=>us.map(u=>roofAt(u,q))),{...coat,from:mid});
  heal(start);
  // Frames of the windscreen and of the rear glass
  const vs=range(6,v=>v),ws=range(10,u=>u*2-1),art=n=>(p,i,j)=>cellUV(n,j/10,i/6);
  sheet(vs.map(v=>ws.map(u=>wind(u,v,.002))),{shine:.26,kind:.5,from:mid,map:art('wind')});
  sheet(vs.map(v=>ws.map(u=>back(u,v,.002))),{shine:.26,kind:.5,bone:DOOR,from:mid,map:art('back')});
  // Spoiler: a white wing with the third brake light, black below
  const lip=u=>[.558*u,1.428-.045*u*u,-1.765+.17*u*u],wing=u=>{const a=roofAt(u,1),b=lip(u);return [a,lerp3([a[0],a[1]+.006,a[2]],b,.5),b]};
  sheet(range(2,(t,i)=>us.map(u=>wing(u)[i])),{...coat,bone:DOOR,from:[0,1.2,-1.5]});
  sheet([0,1].map(i=>us.map(u=>{const p=lip(u);return [p[0],p[1]-i*.026*(1-.6*u*u),p[2]+i*.004]})),{...coat,bone:DOOR,from:[0,1.4,-1]});
  sheet([0,1].map(i=>us.map(u=>{if(i)return back(u*.999,1);const p=lip(u);return [p[0],p[1]-.026*(1-.6*u*u),p[2]+.004]})),{c:gloss,shine:.4,bone:DOOR,from:[0,2,-1.4]});
  sheet([0,1].map(i=>[-.2,-.1,0,.1,.2].map(u=>{const p=lip(u);return [p[0],p[1]-.005-i*.018,p[2]-.003]})),{c:0xb5141c,shine:.4,bone:DOOR,from:[0,1.4,-1]});

  // ---- Trim that catches the light
  const on=(s,y,o)=>skirt(s,y,o),chromed={c:chrome,shine:1,kind:.5},black={c:plastic,shine:.12,kind:.5};
  const strip=(pts,w,o,opt)=>sheet([[1,.001],[.45,o],[-.45,o],[-1,.001]].map(([q,l])=>pts.map(([s,y,W=1])=>on(s,y+q*w*W/2,l))),{from:mid,...opt});
  const ribs=(z,sgn)=>half(()=>sheet([[.356,-.03],[.36,.012],[.378,.021],[.405,.018],[.423,.001]].map(([r,o])=>range(14,t=>{const a=mix(-.17,PI+.17,t),y=.325+sin(a)*r;return on(sz(z+cos(a)*r),y,o)})),{...black,from:mid}));
  ribs(1.25);ribs(-1.25);
  half(()=>{
    // Chrome along the doors and below the windows
    strip([.76,.5,.2,-.1,-.222].map((z,i)=>[sz(z),mix(.352,.432,i/4),[.3,.8,1,1,1][i]]),.026,.012,chromed);
    strip([-.236,-.4,-.56,-.68,-.75].map((z,i)=>[sz(z),mix(.433,.442,i/4),[1,1.25,1.7,1.4,.2][i]]),.026,.012,chromed);
    // Bright line from the badge to the lamps
    strip([.135,.22,.32,.42,.498].map((x,i)=>[sx(x),mix(.82,.853,i/4)]),.015,.014,chromed);
    // Ring and glass of the fog lamp
    const f=plan.at(sx(.712)),q=on(sx(.712),.405,0);
    within(place(q[0]+.004,.405,q[2]+.01,0,Math.atan2(f.nx,f.nz)*.5),()=>{
      sheet([[.049,-.012],[.048,.006],[.042,.008],[.038,-.004]].map(([r,z])=>range(14,t=>[cos(t*tau)*r*1.08,sin(t*tau)*r,z])),{...chromed,wrap:true,from:[0,0,-.3]});
      sheet([[.038,-.016],[.025,-.004],[0,.0]].map(([r,z])=>range(10,t=>[cos(t*tau)*r,sin(t*tau)*r,z])),{c:0xb9c4d0,shine:.9,kind:.5,wrap:true,from:[0,0,-.3]})
    });
    // Door handles
    for(const [z,y] of [[-.06,.842],[-1.005,.899]]){const a=on(sz(z),y,.012);within(place(a[0],a[1],a[2],-.06,0,.05),()=>puff(0,0,0,.026,.03,.21,{c:white,e:.42,n:8,m:4,shine:.42,kind:1}))}
    // Roof rails grow out of the roof and go back in
    const rail=(q,o)=>{const p=roofAt(.9,q);return [p[0],p[1]+o,p[2]]};
    pipe([.05,.12,.24,.42,.6,.78,.88,.94].map((q,i)=>rail(q,[-.012,.012,.026,.03,.03,.026,.012,-.012][i])),.014,{c:0xe3e7eb,shine:.6,kind:.5,n:6});
    // Mirrors: a glossy black shell on a stalk
    const w=.893,h=1.078,z=.66;
    puff(w,h,z,.2,.14,.122,{c:gloss,e:.72,n:12,m:6,shine:.5,kind:.5,bone:MIRROR});
    sheet([-1,1].map(i=>[-1,1].map(j=>[w+j*.074,h+i*.049,z-.0622])),{c:0x9fb6c8,shine:1,kind:.5,bone:MIRROR,from:[w,h,z]});
    pipe([[.79,1.035,.66],[.85,1.035,.66]],.022,{...black,n:6,bone:MIRROR});puff(.782,1.035,.69,.03,.055,.13,{...black,n:8,m:4})
  });
  // The badge: black shield, then the big rhomb
  const shield=[[0,.898],[.062,.896],[.095,.862],[.135,.838],[.138,.79],[.105,.7],[.062,.618],[0,.606]],ring=shield.concat(shield.slice(1,-1).reverse().map(([x,y])=>[-x,y]));ring.push(ring[0]);
  const nose=(x,y,o)=>{const p=on(sx(abs(x)),min(y,.884),o);return [x,y,y>.884?p[2]-(y-.884)*1.4:p[2]]};
  sheet([[1.04,-.01],[1,.014],[.86,.02],[0,.022]].map(([q,o])=>ring.map(([x,y])=>nose(x*q,mix(.75,y,q),o))),{c:0x0c0d10,shine:.2,kind:.5,from:mid,wrap:true});
  const rhomb=(w,h,x,y,z,tilt,ry,o)=>within(place(x,y,z,tilt,ry),()=>{
    const c=[[0,1],[1,0],[0,-1],[-1,0],[0,1]],r=(q,Q,z)=>c.map(([a,b])=>[a*w*q,b*h*Q,z]);
    // Flat facets: each arm is a little roof
    for(let i=0;i<4;i++){const f=l=>[l[i],l[i+1]],R=[r(1,1,-.004),r(.98,.98,.008),r(.68,.70,.022),r(.37,.42,.006),r(.36,.41,-.004)];for(let j=0;j<4;j++)sheet([f(R[j]),f(R[j+1])],{c:chrome,shine:1,kind:.5,from:j===3?[c[i][0]*w+c[i+1][0]*w,c[i][1]*h+c[i+1][1]*h,-.3]:[0,0,-.12],...o,tint:()=>i===0||i===3?1:.84})}
  });
  {const p=nose(0,.745,.022);rhomb(.083,.116,0,.745,p[2],-.2,0,{});const q=on(L,.955,.004);rhomb(.054,.074,0,.955,q[2]-.004,-.42,PI,{bone:DOOR})}
  // Plates, letters, the green badge
  const card=(n,x,y,z,w,h,ry,rx,o)=>within(place(x,y,z,rx,ry),()=>sheet([1,-1].map(i=>[-1,1].map(j=>[j*w/2,i*h/2,0])),{map:(p,i,j)=>cellUV(n,j,1-i),from:[0,0,-1],kind:.5,shine:.2,...o}));
  const tray=(y,z,ry)=>within(place(0,y,z,0,ry),()=>puff(0,0,0,.47,.122,.028,{c:0x17191d,e:.12,n:4,m:3,shine:.2,kind:.5}));
  tray(.302,2.064,0);card('plate',0,.305,2.0795,.45,.0975,0,0);
  tray(.518,-2.098,PI);card('plate',0,.521,-2.1135,.45,.0975,PI,0);
  {const p=on(L-.1,.835,.006);card('name',0,.835,p[2],.4,.0667,PI,-.24,{bone:DOOR,shine:.7});
   const e=on(L-.6,.79,.004),q=plan.at(L-.6);within(place(-e[0],.79,e[2],-.2,PI+.35),()=>sheet([1,-1].map(i=>[-1,1].map(j=>[j*.045,i*.0125,0])),{c:0x93a599,shine:.5,kind:.5,bone:DOOR,from:[0,0,-1]}))}
  // Filler cap, only on the right
  within(flipX,()=>{const s=sz(-1.4),w=.092,h=.08,y=.935,o=.0015,pts=range(16,t=>{const a=t*tau,p=v=>sign(v)*pow(abs(v),.35);return [s+p(cos(a))*w,y+p(sin(a))*h]});sheet([1,.945].map(q=>pts.map(([a,b])=>on(s+(a-s)*q,y+(b-y)*q,o))),{c:0x6c747e,shine:.2,kind:.5,from:mid,wrap:true})});
  // Antenna and wipers
  {const p=roofAt(0,.955);sheet([[.026,0],[.02,.012],[.008,.05],[.004,.06]].map(([r,h])=>range(6,t=>[cos(t*tau)*r,p[1]+h-.003,p[2]+sin(t*tau)*r*1.4-h*.3])),{c:gloss,shine:.3,kind:.5,wrap:true,from:[0,p[1]+.01,p[2]]});pipe([[0,p[1]+.05,p[2]-.015],[0,p[1]+.22,p[2]-.15]],.003,{c:gloss,n:3})}
  wipers.forEach(([u,to],i)=>{
    const a=wind(u,.035,.024),b=wind(to,.075,.02),m=lerp3(a,b,.5);pipe([a,[m[0],m[1]+.008,m[2]+.012],b],t=>.011-.006*t,{c:rubber,shine:.2,n:4,bone:WIPER+i,kind:.5});
    pipe(range(5,t=>wind(mix(u,to,.3+.72*t),.06+.01*t,.012)),.008,{c:rubber,n:3,bone:WIPER+i,squash:1.3})
  });
  {const a=back(-.06,.08,.03),b=back(.42,.13,.018);pipe([a,lerp3(a,b,.5),b],t=>.017-.007*t,{c:rubber,shine:.3,n:5,bone:WIPEBACK});puff(a[0],a[1],a[2],.06,.045,.04,{c:rubber,n:6,m:3,bone:WIPEBACK})}

  // ---- Wheels: a rounded tyre, a bright rim with five double spokes
  for(const [i,sd,z] of [[0,1,1.25],[1,-1,1.25],[2,1,-1.25],[3,-1,-1.25]])within(place(sd*.79,.325,z,0,0,0,sd),()=>{
    const bone=WHEEL+i,n=26,lathe=(prof,o,m=n)=>sheet(prof.map(([r,x])=>range(m,t=>[x,sin(t*tau)*r,cos(t*tau)*r])),{bone,wrap:true,...o});
    lathe([[.226,.012],[.262,.03],[.302,.026],[.322,.002],[.325,-.06],[.318,-.16],[.24,-.18]],{c:rubber,shine:.06,kind:.5,from:[-.08,0,0]});
    lathe([[.23,.012],[.224,.024],[.21,.02],[.2,-.045]],{c:silver,shine:.7,kind:.5,from:[-.6,0,0]});
    lathe([[.206,-.05],[.09,-.06],[0,-.06]],{c:0x23262c,shine:.1,from:[-.6,0,0]},14);
    lathe([[.05,-.03],[.046,.012],[.03,.018],[0,.02]],{c:silver,shine:.7,kind:.5,from:[-.6,0,0]},10);
    lathe([[.016,.021],[0,.0215]],{c:0x6a7079,shine:.8,from:[-.6,0,0]},4);
    for(let s=0;s<5;s++)for(const e of [-1,1]){
      const a=s/5*tau+.31,c=cos(a),d=sin(a),p=(r,w,x)=>[x,d*r+c*w,c*r-d*w];
      const A=e*.016,W=e*.043,h=.011,H=.0235;
      sheet([[.04,A,h,.012],[.12,mix(A,W,.4),mix(h,H,.4),.008],[.214,W,H,.016]].map(([r,w,q,x])=>[p(r,w-q,x-.035),p(r,w-q,x),p(r,w+q,x),p(r,w+q,x-.035)]),{c:silver,shine:.6,kind:.5,bone,from:p(.12,0,-.3)})
    }
    for(let s=0;s<5;s++){const a=s/5*tau+.31+PI/5;latheDot(a)}
    function latheDot(a){const y=sin(a)*.034,z=cos(a)*.034;sheet([[y-.006,z],[y+.006,z]].map(([q,w])=>[-1,1].map(j=>[.0185,q,w+j*.006])),{c:0x3a3f47,bone,from:[-1,0,0]})}
  });

  // ---- Inside
  const inn={shine:.05};
  for(const e of [-1,1])for(const z of [1.25,-1.25]){
    sheet([.5,.83].map(x=>range(9,t=>{const a=mix(-.08,PI+.08,t);return [e*x,.325+sin(a)*.385,z+cos(a)*.385]})),{c:0x16181c,from:[e*.6,.3,z],flip:true,...inn});
    sheet([0,1].map(i=>range(9,t=>{const a=mix(-.08,PI+.08,t);return [e*.5,.325+sin(a)*.385*i,z+cos(a)*.385*i]})),{c:0x121418,from:[0,.3,z],...inn})
  }
  sheet([-1.95,-1.7,-.86,.86,1.7,1.9].map(z=>[-1,1].map(q=>[q*(abs(z)>1.8?.4:abs(z)>.8?.52:.72),.275,z])),{c:0x1a1c20,from:[0,1,0],...inn});
  sheet([-1.98,-1.64,-.86,.86,1.1].map(z=>[-1,1].map(q=>[q*(z<-.8?.52:.78),.33,z])),{c:0x2b2e35,from:[0,0,0],...inn});
  // Dashboard, wheel, tablet
  sheet([[.86,1.0],[.74,1.0],[.66,.965],[.62,.84],[.7,.6],[.72,.34]].map(([z,y])=>[-.76,-.4,0,.4,.76].map(x=>[x,y-(abs(x)>.7?.02:0),z+.1*(1-x*x*1.7)])),{c:trim,from:[0,.6,1.4],...inn});
  sheet([[1.05,1.0],[.93,1.002]].map(([z,y])=>[-.74,0,.74].map(x=>[x,y,x?z-.17:z])),{c:0x24272d,from:[0,0,.9],...inn});
  puff(.38,1.0,.74,.3,.09,.14,{c:0x24272d,n:10,m:4,...inn});puff(0,.55,.42,.24,.42,.78,{c:trim,n:8,m:4,...inn});
  card('dash',0,.93,.68,.42,.17,PI,-.25,{kind:0});
  within(place(...helm.at,helm.tilt),()=>{
    sheet(range(5,(t,i)=>range(18,q=>{const a=t*tau,g=q*tau,r=.172+cos(a)*.0145;return [cos(g)*r,sin(g)*r,sin(a)*.0145]})),{c:0x1d2026,shine:.25,bone:HELM,from:[0,0,0]});
    puff(0,0,.012,.13,.1,.05,{c:0x262a31,n:8,m:4,bone:HELM});rhombDot();
    for(const [x,y] of [[-.16,0],[.16,0],[0,-.16]])pipe([[x*.3,y*.3,.01],[x,y,0]],.014,{c:silver,shine:.5,n:4,bone:HELM});
    function rhombDot(){sheet([[[0,.02,-.016],[.014,0,-.016]],[[-.014,0,-.016],[0,-.02,-.016]]],{c:chrome,shine:1,bone:HELM,from:[0,0,.3]})}
  });
  // Seats
  const chair=(x,z)=>{
    puff(x,.5,z+.22,.5,.17,.52,{c:seat,n:12,m:4,e:.5});puff(x,.84,z-.06,.47,.62,.15,{c:seat,n:12,m:5,e:.5,lean:-.22});
    puff(x,1.225,z-.145,.25,.17,.095,{c:seat,n:10,m:4,e:.6,lean:-.15});puff(x,.86,z+.03,.27,.44,.05,{c:0x555b68,n:8,m:4,e:.6,lean:-.22})
  };
  chair(.38,.02);chair(-.38,.02);
  puff(0,.49,-.72,1.24,.18,.52,{c:seat,n:12,m:4,e:.4});puff(0,.83,-1.03,1.24,.58,.14,{c:seat,n:12,m:4,e:.35,lean:-.2});
  for(const x of [.42,0])puff(x,1.17,-1.1,.24,.14,.085,{c:seat,n:8,m:4,e:.6});
  // The child seat: a bright shell with ears, a soft pad and red straps
  const X=child.x,Z=child.z;
  puff(X,.6,Z+.05,.45,.13,.44,{c:0xe8615c,n:12,m:4,e:.6});puff(X,.92,Z-.2,.44,.68,.11,{c:0xe8615c,n:12,m:5,e:.6,lean:-.16});
  puff(X,.655,Z+.06,.32,.06,.36,{c:0xfff0d8,n:10,m:3,e:.7});puff(X,.9,Z-.135,.3,.52,.05,{c:0xfff0d8,n:10,m:4,e:.7,lean:-.16});
  for(const e of [-1,1]){puff(X+e*.19,1.13,Z-.15,.06,.24,.2,{c:0xe8615c,n:8,m:4,e:.7});puff(X+e*.215,.72,Z+.02,.06,.09,.34,{c:0xc94c4f,n:8,m:3,e:.6});pipe([[X+e*.08,1.12,Z-.13],[X+e*.085,.9,Z-.095],[X+e*.03,.71,Z+.08]],.013,{c:0x3f8fd0,n:4,squash:.6})}
  // Belts of the grown-ups' seats
  for(const e of [-1,1])pipe([[e*.62,1.2,-.24],[e*.6,.9,-.2],[e*.61,.5,-.16]],.014,{c:0x2a2d33,n:4});
  for(const e of [-1,1]){pipe([[e*.74,1.02,-.25],[e*.575,1.38,-.33]],.034,{c:0x4b4f58,n:4});pipe([[e*.77,1.13,-1.08],[e*.565,1.37,-.96]],.034,{c:0x4b4f58,n:4})}
  puff(0,1.345,.32,.2,.06,.03,{c:0x15171b,n:8,m:3,shine:.4});
  // Boot: carpet, walls, black rim round the opening, the shelf
  sheet([-1.14,-1.6,-2.045].map(z=>[-.62,-.35,.35,.62].map(x=>z<-2?[x*.9,.599,abs(x)>.5?-1.93:-2.03]:[x,.6,z])),{c:0x3c4049,from:[0,0,-1.6],...inn});
  for(const e of [-1,1])sheet([.6,.8,1.03].map(y=>[-1.1,-1.6,-1.9].map(z=>[e*(.62-(y>.9?.02:0)),y,z])),{c:0x4a4f59,from:[e*3,.8,-1.5],...inn});
  sheet([.6,1.06].map(y=>[-.62,.62].map(x=>[x,y,-1.12])),{c:0x434852,from:[0,.8,-1],...inn});
  half(()=>{
    const ys=[.585,.65,.75,.85,.95,1.03,1.1];sheet([0,.4,1].map(t=>ys.map(y=>lerp3(on(L-cut(y),y,-.006),[.57,max(y,.6),-1.84-(y<.7?.06:0)],t))),{c:0x17191d,shine:.06,from:[3,.9,-3]});
    sheet([0,1].map(i=>[0,.35,.7].map(q=>i?[q*.8,.598,-1.97]:on(L-q,.578,-.006))),{c:0x1d2025,shine:.2,from:[0,0,-2]});
    sheet([0,1].map(i=>[-1.46,-1.6,-1.72,toe[2]+.01].map(z=>i?[eaveX(z)-.075,eaveY(z)-.045,z+.05]:[eaveX(z)-.002,eaveY(z),z])),{c:0x17191d,shine:.06,from:[2,1,-3]})
  });
  sheet([0,1].map(i=>us.map(u=>{const p=roofAt(u*.99,1);return i?[p[0]*.94,p[1]-.05,p[2]+.02]:[p[0],p[1]-.002,p[2]]})),{c:0x17191d,shine:.2,from:[0,1.6,0]});
  // The inside of the tailgate is grey plastic with a grip
  sheet([.64,.74,.86,.98,1.05].map(y=>[-.6,-.3,0,.3,.6].map(x=>{const p=on(L-abs(x),min(y,crest(L-abs(x))-.01),-.045);return [x,p[1],p[2]]})),{c:0x6d737d,bone:DOOR,from:[0,.9,-4]});
  puff(-.3,.7,-1.99,.16,.03,.03,{c:0x24272d,n:6,m:3,bone:DOOR});
  sheet([-1.14,-1.45,-1.72].map(z=>[-1,0,1].map(q=>[q*(z<-1.7?.55:.62),1.035,z])),{c:0x33373f,from:[0,0,-1.5],bone:SHELF});
  // The eyelid for a wink, folded away under the bonnet
  const lid=[[.51,.80,.866],[.6,.72,.89],[.68,.712,.9],[1.83,.73,.91],[1.74,.752,.919],[1.62,.83,.931],[1.47,.93,.94]];
  sheet([0,.33,.67,1].map(t=>lid.map(([q,a,b],i)=>on(i<3?sx(q):sz(q),mix(b,a,t),.014-.006*abs(t*2-1)))),{...coat,bone:LID,from:mid});
  sheet([-.007,.007].map(o=>lid.map(([q,a],i)=>on(i<3?sx(q):sz(q),a+o,.016))),{c:0x2b2f38,bone:LID,from:mid});
  for(const [z,y] of [[1.77,.742],[1.68,.79],[1.585,.853]]){const a=on(sz(z),y,.016),b=on(sz(z-.045),y-.06,.05);sheet([[a,on(sz(z-.02),y+.012,.016)],[b,b]],{c:0x2b2f38,bone:LID,from:mid})}
}
const wipers=[[.62,-.12],[-.06,-.72]],helm={at:[.38,.925,.5],tilt:-.42},child={x:-.38,z:-.74};

function shapeGlass(k){
  const {sheet,within}=k,mid=[0,.6,0],o={shine:.9,kind:.5,from:mid},dark=0x0d1518,soft=0x16262a;
  const ws=range(8,u=>(u*2-1)*.985);
  sheet(range(4,v=>ws.map(u=>wind(u,mix(.03,.985,v),-.006))),{...o,c:soft,a:.36});
  sheet(range(4,v=>ws.map(u=>back(u,mix(.03,.97,v),-.006))),{...o,c:dark,a:.68,bone:DOOR});
  const pane=(zs,opt)=>sheet(range(3,v=>zs.map(z=>canopy(sz(z),mix(.01,.97,v),-.011))),{...o,...opt});
  const f=()=>{pane([.68,.55,.4,.25,.1,-.08,-.27],{c:soft,a:.5,bone:PANE});pane([-.27,-.5,-.75,-1.04],{c:dark,a:.62});pane([-1.04,-1.2,-1.33,-1.47],{c:dark,a:.78})};
  f();within(flipX,f)
}
// Lamps: 0 head, 1 rear, 2 brake, 3 reverse, 4 left and 5 right signal, 6 beams
function shapeLamps(k){
  const {sheet,within}=k,mid=[0,.6,0];
  const lit=(ss,ys,map,ch,o={})=>sheet(ys.map(y=>ss.map(s=>skirt(s,y,.007))),{from:mid,shine:ch,map,...o});
  const from=sx(.45),tl=tx(.47),lampUV=(s,y)=>uv(cell.lamp[0]+(s-from)*D,cell.lamp[1]+cell.lamp[3]-(y-.7)*D),backUV=(t,y)=>uv(cell.lampTail[0]+(t-tl)*D,cell.lampTail[1]+cell.lampTail[3]-(y-.84)*D);
  // A halo always faces the eye: `core` is its middle, the corner goes to `normal`
  const halo=(p,r,c,ch,o={})=>sheet([-1,1].map(i=>[-1,1].map(j=>[p[0]+j*r,p[1]+i*r,p[2]])),{c,shine:ch,kind:r,map:(q,i,j)=>cellUV('glow',j,i),core:()=>p,...o});
  const one=e=>()=>{
    const hs=range(9,t=>mix(sx(.49),sz(1.43),t)),hy=[.71,.76,.82,.88,.945],ts=range(8,t=>mix(tz(-1.56),tx(.495),t)),ty=[.86,.92,.98,1.075],sig=e>0?4:5;
    const h=(s,y)=>{const p=min(y,crest(s)-.004);return p};
    sheet(hy.map(y=>hs.map(s=>skirt(s,h(s,y),.007))),{from:mid,shine:0,map:(p,i,j)=>lampUV(hs[j],p[1]),c:0xfafcff});
    halo(skirt(sx(.605),.806,.05),.2,0xe8f2ff,0);halo(skirt(sz(1.835),.826,.05),.2,0xe8f2ff,0);
    for(const [ch,c] of [[1,0x8a1512],[2,0xff3a2a]])for(const [a,b,bone] of [[0,5,BODY],[5,8,DOOR]]){const t2=ts.slice(a,b+1);sheet(ty.map(y=>t2.map(t=>skirt(L-t,min(y,crest(L-t)-.004),.007))),{from:mid,shine:ch,bone,c,map:(p,i,j)=>backUV(t2[j],p[1])})}
    halo(skirt(L-tx(.72),.96,.05),.17,0x8c1712,1);halo(skirt(L-tx(.72),.96,.05),.26,0xff3324,2);
    // White reversing light and amber signals
    const rev=range(3,t=>mix(tx(.6),tx(.7),t));sheet([.915,.995].map(y=>rev.map(t=>skirt(L-t,y,.01))),{from:mid,shine:3,bone:DOOR,c:0xffffff,map:(p,i,j)=>cellUV('glow',mix(.1,.9,j/3),mix(.2,.8,i))});halo(skirt(L-tx(.65),.956,.05),.2,0xf4f7ff,3,{bone:DOOR});
    const fs=range(4,t=>mix(sx(.56),sz(1.86),t));sheet([.70,.79].map(y=>fs.map(s=>skirt(s,y,.011))),{from:mid,shine:sig,c:0xffa526,map:(p,i,j)=>cellUV('glow',mix(.15,.85,j/4),mix(.15,.85,i))});halo(skirt(sx(.66),.742,.05),.24,0xff8c14,sig);
    sheet([.86,.96].map(y=>range(3,t=>skirt(L-mix(tx(.73),tz(-1.7),t),y+t*.03,.011))),{from:mid,shine:sig,c:0xffa526,map:(p,i,j)=>cellUV('glow',mix(.15,.85,j/3),mix(.15,.85,i))});halo(skirt(L-tx(.79),.91,.05),.24,0xff8c14,sig);
    sheet([1.018,1.034].map(y=>[.86,.985].map(x=>[x,y,.724])),{from:[.9,1,0],shine:sig,c:0xff9a1c,bone:MIRROR});halo([.95,1.03,.74],.12,0xff8c14,sig,{bone:MIRROR});
    // Beams lie on the ground
    sheet([0,1].map(i=>[-1,1].map(j=>[.55+j*(i?.95:.4),.04,2.15+i*2.6])),{shine:6,c:0xfff4d2,from:[0,-1,3],map:(p,i,j)=>cellUV('beam',j,1-i),bone:-1})
  };
  one(1)();within(flipX,one(-1));
  sheet([0,1].map(i=>[-.2,0,.2].map(u=>[.558*u,1.4235-i*.018,-1.772])),{c:0xff3a2a,shine:2,bone:DOOR,from:[0,1.4,0]});halo([0,1.41,-1.79],.16,0xff3324,2,{bone:DOOR})
}
// Snow and foam swell out of the surface. shine: 0 snow, 1 foam; kind: their turn.
function shapeFluff(k){
  const {sheet,puff,within}=k,snow=0xf6f9ff,rnd=seed(77),flat=(f,n,m,h,o)=>{
    const E=(i,n)=>[0,.62,.94,1][min(3,min(i,n-i))];
    sheet(range(n,(a,i)=>range(m,(b,j)=>{const p=f(a,b),e=E(i,n)*E(j,m);return [p[0],p[1]+(e?h*e*(1+.16*sin(i*2.3+j*1.9)):-.012),p[2]]})),{c:snow,shine:0,from:[0,-3,0],tint:(i,j)=>.8+.2*E(i,n)*E(j,m),core:(p,i,j)=>{const q=f(i/n,j/m);return [q[0],q[1]-.02,q[2]]},...o})
  };
  for(const [a,b,t] of [[.03,.5,.0],[.46,.97,.16]])flat((u,v)=>roofAt((u*2-1)*.82,mix(a,b,v)),10,6,.115,{kind:t});
  const hood=(x,z)=>{const t=clamp((1.9-z)/.85),e=1-pow(abs(x)/.8,3);return [x,mix(.9,1.035,pow(t,.62))+.018*e-.012,z-.24*x*x]};
  flat((u,v)=>hood((u*2-1)*.6,mix(1.88,1.5,v)),10,5,.085,{kind:.5});flat((u,v)=>hood((u*2-1)*.62,mix(1.54,1.13,v)),10,5,.1,{kind:.36});
  flat((u,v)=>wind((u*2-1)*.8,mix(.03,.3,v)),9,4,.05,{kind:.62});
  flat((u,v)=>{const p=roofAt((u*2-1)*.8,1);return [p[0],p[1]-v*.02,p[2]-v*.24]},8,3,.055,{kind:.26,bone:DOOR});
  within(new T.Matrix4(),()=>{const f=()=>{flat((u,v)=>[.835+u*.14,1.128-.05*pow(abs(u*2-1),4),.612+v*.096],6,4,.03,{kind:.74,bone:MIRROR});flat((u,v)=>{const s=mix(sz(1.6),sz(.98),v),p=skirt(s,crest(s));return [p[0]-.02+u*.05-.03,p[1]-.012+(1-u)*.012,p[2]]},3,6,.035,{kind:.7})};f();within(flipX,f)});
  // Foam: heaps of round suds, sliding down in tongues
  const suds=(p,r,t,o={})=>{for(const [x,z,q] of [[0,0,1],[1,.4,.72],[-.55,.95,.6]])puff(p[0]+x*r,p[1]+(q-1)*r*.3,p[2]+z*r,r*2*q,r*1.7*q,r*2*q,{e:1,n:7,m:4,c:0xffffff,shine:1,kind:min(1,t+(1-q)*.3),core:()=>p,...o})};
  for(let i=0;i<9;i++){const u=rnd()*1.7-.85,q=(i+rnd())/9;suds(roofAt(u,q),.08+rnd()*.07,rnd()*.7)}
  for(let i=0;i<8;i++){const x=(i%2?-1:1)*rnd()*.62;suds(hood(x,1.15+rnd()*.68),.065+rnd()*.06,rnd()*.7)}
  for(let i=0;i<10;i++){const e=i%2?1:-1,z=1.6-(i+rnd())*.3,s=sz(z),y=mix(.62,crest(s),pow(rnd(),.6)),p=skirt(s,y,-.01);suds([e*p[0],p[1],p[2]],.045+rnd()*.03,.2+rnd()*.7)}
  for(let i=0;i<4;i++){const p=skirt(L-rnd()*.6,mix(.68,1.06,rnd()),-.01);suds([(i%2?1:-1)*p[0],p[1],p[2]],.05+rnd()*.05,.3+rnd()*.6,{bone:DOOR})}
}

// ---- Shaders ---------------------------------------------------------------
const boneGLSL='attribute vec3 look;uniform vec4 b['+BONES*3+'];varying vec3 vLook;varying vec3 vRest;varying vec3 vUp;\n'+
  'vec3 bend(vec4 p){int k=int(max(look.x,0.)+.5)*3;return look.x<-.5?p.xyz:vec3(dot(b[k],p),dot(b[k+1],p),dot(b[k+2],p));}\n';
// What the paint and the glass mirror: sky, a dark row of houses, the ground
const skyGLSL='vec3 mirror(vec3 r){float h=r.y,a=atan(r.z,r.x+.0001);vec3 c=mix(ground,vec3(.86,.92,.97),smoothstep(-.1,.02,h));'+
  'float roofs=.13+.035*sin(a*4.)+.03*sin(a*11.+1.);c=mix(c,vec3(.30,.35,.40),(1.-smoothstep(roofs,roofs+.07,h))*smoothstep(-.07,.01,h)*.8);'+
  'c=mix(c,vec3(.46,.68,.95),smoothstep(.22,.75,h));c+=.4*smoothstep(.1,.9,sin(r.x*3.4+r.z*2.1)*sin(r.z*3.7-r.x+.6))*smoothstep(.2,.6,h);return c;}\n';
// Suds run down in tongues; the tops are covered first and rinsed last
const filmGLSL='float film(vec2 at,float y){float run=sin(at.x*8.+2.*sin(at.x*3.7))*.5+sin(at.x*17.+at.y*2.)*.22,rag=texture2D(mess,at*1.1+.21).b;return smoothstep(0.,.1,foam*1.36-1.02+(y-.62)*.85+run*.17+(rag-.5)*.16);}\n';
const ends=(s,U)=>{Object.assign(s.uniforms,U)};

export function makeKadjar(season='summer'){
  const winter=season==='winter',root=new T.Group();root.name='Kadjar';
  // Old tablets get the same drawings at half the size
  const weak=typeof navigator!=='undefined'&&navigator.hardwareConcurrency&&navigator.hardwareConcurrency<4,size=weak?1024:2048;
  const sheetMap=texture(size,size,c=>sheetArt(c,size)),mess=texture(512,512,c=>messArt(c,512));
  // The shader decodes the colours itself: WebGL 1 has no mipmaps for sRGB
  // The dirt lives in the shader only, so the stage cannot find it by itself.
  root.userData.dispose=()=>mess.dispose();
  sheetMap.colorSpace=mess.colorSpace=T.NoColorSpace;mess.wrapS=mess.wrapT=T.RepeatWrapping;sheetMap.anisotropy=8;
  const bones=[];for(let i=0;i<BONES*3;i++)bones.push(new T.Vector4(i%3===0?1:0,i%3===1?1:0,i%3===2?1:0,0));
  const U={b:{value:bones},mess:{value:mess},ground:{value:new T.Color(winter?0xd3dbe6:0x7d8288)},dirt:{value:0},foam:{value:0},snow:{value:0},disco:{value:0},time:{value:0},lamp:{value:[0,0,0,0,0,0,0]}};
  const boned=s=>s.replace('#include <common>','#include <common>\n'+boneGLSL)
    .replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(bend(vec4(normal,0.)));vLook=look;vRest=position;vUp=normal;')
    .replace('#include <begin_vertex>','vec3 transformed=bend(vec4(position,1.));');
  const decode='vec4 texel=texture2D(map,vMapUv);diffuseColor.rgb*=pow(texel.rgb,vec3(2.2));diffuseColor.a*=texel.a;';
  const vars='varying vec3 vLook;varying vec3 vRest;varying vec3 vUp;uniform sampler2D mess;uniform vec3 ground;uniform float dirt;uniform float foam;uniform float disco;uniform float time;uniform float snow;\n'+skyGLSL+filmGLSL;

  const skin=new T.MeshLambertMaterial({map:sheetMap,vertexColors:true,side:T.DoubleSide,alphaTest:.5});
  skin.onBeforeCompile=s=>{
    ends(s,U);s.vertexShader=boned(s.vertexShader);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+vars)
      .replace('#include <map_fragment>',decode)
      .replace('#include <color_fragment>',`diffuseColor.rgb*=vColor.rgb;
        float shine=vLook.y,out_=vLook.z,light=dot(texel.rgb,vec3(.333));
        if(!gl_FrontFacing){diffuseColor.rgb=vRest.y>1.36?vec3(.42,.42,.43):vec3(.035,.037,.042);shine=0.;out_=0.;}
        else if(out_>.9)shine=mix(.16,shine,smoothstep(.2,.8,light));
        vec2 at=abs(vUp.x)>.55?vRest.zy:abs(vUp.y)>.62?vRest.xz:vRest.xy;float wet=1.;
        if(out_>.9&&disco>.01){vec3 rain=.5+.5*cos(6.2832*(vRest.z*.22+vRest.y*.35-time*.45)+vec3(0.,2.1,4.2));diffuseColor.rgb*=mix(vec3(1.),rain*1.15+.08,disco*smoothstep(.55,.85,light)*.92);}
        if(out_>.1&&dirt>.01){vec3 m=texture2D(mess,at*.62).rgb;float splash=texture2D(mess,at*1.3+.37).r;
          float low=1.05-vRest.y,k=smoothstep(.38,.72,m.r*.42+splash*.3+low*.62+.02)*smoothstep(.0,.3,dirt);
          k=max(k*(.55+.35*m.r),smoothstep(.3,.7,m.g)*step(.5,vRest.y)*.95)*smoothstep(0.,.55,dirt+m.r*.2-.12);
          k*=out_>.9?1.:.55;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.165,.09)*(.75+.5*splash),clamp(k,0.,.93));wet=1.-.85*k;}
        if(out_>.1&&foam>.01){float s1=texture2D(mess,at*3.4).b,k=film(at,vRest.y)*(out_>.9?1.:.6);
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.74,.87,.98),vec3(1.),smoothstep(.05,.8,s1)),k*.95);wet*=1.-k*.7;}`)
      .replace('#include <opaque_fragment>',`{
        vec3 N=inverseTransformDirection(normal,viewMatrix),E=inverseTransformDirection(normalize(vViewPosition),viewMatrix),R_=reflect(-E,N);
        float rim=pow(1.-clamp(dot(N,E),0.,1.),3.),F=shine>.95?.72*wet:wet*mix(shine*.42,shine*.95,rim);
        vec3 sun=normalize(vec3(-.5,.74,-.47)),env=mirror(R_);float hot=max(dot(R_,sun),0.);
        if(shine>.95)env=mix(env,vec3(pow(dot(env,vec3(.3,.55,.15)),1.5)),.7);
        outgoingLight=mix(outgoingLight,env*mix(vec3(1.),diffuseColor.rgb,step(.95,shine)*.6),F);
        // A white car stays white in the green shade of the yard
        if(out_>.9){float l=dot(outgoingLight,vec3(.3,.55,.15));outgoingLight=mix(outgoingLight,l*vec3(.975,1.,1.06),.75*max(smoothstep(.4,.8,light)*wet,film(at,vRest.y))*(1.-disco));}
        outgoingLight+=shine*wet*(pow(hot,160.)*1.4+pow(hot,14.)*.12)*(.25+.75*min(1.,dot(reflectedLight.directDiffuse,vec3(1.))));
      }
      #include <opaque_fragment>`)
  };
  const pane=new T.MeshLambertMaterial({map:sheetMap,vertexColors:true,transparent:true,depthWrite:false});
  pane.onBeforeCompile=s=>{
    ends(s,U);s.vertexShader=boned(s.vertexShader);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+vars)
      .replace('#include <map_fragment>','')
      .replace('#include <opaque_fragment>',`{
        vec3 N=inverseTransformDirection(normal,viewMatrix),E=inverseTransformDirection(normalize(vViewPosition),viewMatrix),R_=reflect(-E,N);
        float F=mix(.05,.8,pow(1.-clamp(dot(N,E),0.,1.),3.));vec3 sun=normalize(vec3(-.5,.74,-.47));float hot=pow(max(dot(R_,sun),0.),220.);
        vec2 at=abs(vUp.x)>.55?vRest.zy:vRest.xy;
        float a=diffuseColor.a,A=a+(1.-a)*F;outgoingLight=mix(outgoingLight*a,mirror(R_),F)/max(A,.01)+hot;diffuseColor.a=min(1.,A+hot);
        if(dirt>.01){float m=texture2D(mess,at*1.3+.37).r,k=smoothstep(.42,.75,m+.28*(1.15-vRest.y))*dirt*.6;outgoingLight=mix(outgoingLight,vec3(.2,.13,.08),k);diffuseColor.a=max(diffuseColor.a,k);}
        if(foam>.01){float m=texture2D(mess,at*3.4).b,k=film(at,vRest.y-.1)*.93;outgoingLight=mix(outgoingLight,mix(vec3(.7,.82,.95),vec3(1.),m),k);diffuseColor.a=max(diffuseColor.a,k);}
        if(snow>.01){float m=texture2D(mess,at*.9+.6).r+.5*texture2D(mess,at*3.).r,k=smoothstep(.45,.85,m+snow*.62-.6*smoothstep(1.0,1.36,vRest.y)-.5*smoothstep(.6,.95,abs(vUp.x)))*snow*.85;outgoingLight=mix(outgoingLight,vec3(.93,.96,1.),k);diffuseColor.a=max(diffuseColor.a,k);}
      }
      #include <opaque_fragment>`)
  };
  const glow=new T.MeshBasicMaterial({map:sheetMap,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false});
  glow.onBeforeCompile=s=>{
    ends(s,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 core;uniform float lamp[7];varying float vLamp;\n'+boneGLSL)
      .replace('#include <begin_vertex>','vec3 transformed=look.z>.001?bend(vec4(core,1.)):bend(vec4(position,1.));vLamp=lamp[int(look.y+.5)];')
      // Halos turn to the eye and come a little closer to it
      .replace('#include <project_vertex>','vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);if(look.z>.001){vec2 q=(position-core).xy;mvPosition.xy+=q;mvPosition.xyz*=1.-.07/max(.5,length(mvPosition.xyz));}gl_Position=projectionMatrix*mvPosition;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vLamp;')
      .replace('#include <map_fragment>','vec4 texel=texture2D(map,vMapUv);diffuseColor.rgb*=pow(texel.rgb,vec3(1.6))*vLamp;')
  };
  const cloud=new T.MeshLambertMaterial({vertexColors:true});
  cloud.onBeforeCompile=s=>{
    ends(s,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 core;uniform float snow;uniform float foam;uniform float time;\n'+boneGLSL)
      .replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(bend(vec4(normal,0.)));vLook=look;vRest=position;vUp=normal;')
      .replace('#include <begin_vertex>','float grow=look.y>.5?smoothstep(look.z*.75,look.z*.75+.25,foam)*(1.+.06*sin(time*3.+look.z*40.)):smoothstep(.98-look.z,1.2-look.z,snow*1.2+.0001);vec3 transformed=bend(vec4(mix(core,position,grow),1.));');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLook;varying vec3 vRest;varying vec3 vUp;')
      .replace('#include <color_fragment>','diffuseColor.rgb*=vColor.rgb;if(vLook.y>.5)diffuseColor.rgb*=.965+.035*cos(vec3(0.,2.,4.)+vUp*3.+vRest.z*9.);')
      .replace('#include <opaque_fragment>','if(vLook.y>.5)outgoingLight=mix(outgoingLight,vec3(.96,.98,1.),.5);\n#include <opaque_fragment>')
  };
  const part=(shape,material,order=0,core=false)=>{
    const k=clay();shape(k);const m=new T.Mesh(k.build(core),material);m.castShadow=false;m.receiveShadow=!material.isMeshBasicMaterial;m.renderOrder=order;m.userData.keep=true;root.add(m);return m
  };
  const body=part(shapeBody,skin);body.name='Kadjar body';
  const fluff=part(shapeFluff,cloud,0,true);
  // One soft spot below, so that the car stands on the ground
  const shade=new T.Mesh(new T.PlaneGeometry(2.5,5).rotateX(-PI/2),new T.MeshBasicMaterial({map:shadowMap(),transparent:true,depthWrite:false,opacity:.75,color:winter?0x3d4a70:0x20262c}));
  shade.position.y=.03;shade.renderOrder=3;shade.name='Kadjar shade';root.add(shade);
  const glass=part(shapeGlass,pane,4),lamps=part(shapeLamps,glow,5,true);

  // Places for people and things; they ride on the springs like the body
  const chassis=new T.Group();root.add(chassis);
  const spot=(name,x,y,z)=>{const o=new T.Object3D();o.name=name;o.position.set(x,y,z);chassis.add(o);return o};
  const seats={driver:spot('Driver seat',.38,.585,.2),child:spot('Child seat',child.x,.685,child.z+.03)},trunk=spot('Trunk',0,.61,-1.62),roof=spot('Roof',0,1.5,-.45);

  // ---- Motion
  const M=[];for(let i=0;i<BONES;i++)M.push(new T.Matrix4());
  const e3=new T.Euler(),p3=new T.Vector3(),axis=new T.Vector3(),I=new T.Matrix4();
  const keep=i=>{const a=M[i].elements;for(let r=0;r<3;r++)bones[i*3+r].set(a[r],a[4+r],a[8+r],a[12+r])};
  // Turns bone i round a hinge, together with its parent
  const hinge=(i,parent,x,y,z,make)=>{const m=M[i];make(m);p3.set(x,y,z).applyMatrix4(m);m.setPosition(x-p3.x,y-p3.y,z-p3.z);if(parent>=0)m.premultiply(M[parent]);keep(i)};
  const wa=wipers.map(([u])=>{const a=wind(u,.035,.02),c=wind(u-.02,.035),d=wind(u+.02,.035),f=wind(u,.3);return {p:a,n:new T.Vector3(d[0]-c[0],d[1]-c[1],d[2]-c[2]).cross(new T.Vector3(f[0]-a[0],f[1]-a[1],f[2]-a[2])).normalize()}});
  const wb={p:back(-.06,.08,.02),n:new T.Vector3(0,.42,-.9).normalize()},helmAxis=new T.Vector3(0,sin(-helm.tilt),-cos(helm.tilt));
  // The lid folds towards the upper edge of the lamp
  const la=skirt(sx(.51),.866,.014),lb=skirt(sz(1.47),.94,.014),lc=skirt(sx(.68),.712,.014),edge=new T.Vector3(lb[0]-la[0],lb[1]-la[1],lb[2]-la[2]).normalize(),down=new T.Vector3(lc[0]-la[0],lc[1]-la[1],lc[2]-la[2]);down.addScaledVector(edge,-down.dot(edge)).normalize();
  const now={steer:0,trunk:0,mirrors:0,lights:0,blink:0,brake:0,reverse:0,wipers:0,window:0,dirt:0,foam:0,snow:0,bounce:0,lean:0,disco:0,wink:0};
  const rate={trunk:5,window:5,mirrors:6,dirt:4,foam:5,snow:5,disco:4,bounce:22,wink:16,brake:16,steer:7};
  let spin=0,wipe=0,time=0,beat=0,fresh=true;
  function update(dt,s={}){
    time+=dt;
    for(const k in now)if(k!=='blink'){const to=s[k]||0;now[k]+=(to-now[k])*(fresh?1:1-exp(-dt*(rate[k]||10)));if(abs(now[k]-to)<.0005)now[k]=to}
    fresh=false;
    const blink=s.blink||0;beat=blink?(beat+dt*1.5)%1:0;
    const flash=blink?smooth(.5-abs(beat-.3)*1.9,0,.25):0,speed=s.speed||0;
    spin=(spin+speed*dt/.325)%tau;
    if(now.wipers>.05||wipe>.02)wipe=(wipe+dt*5.2)%tau;if(now.wipers<=.05&&(wipe<.15||wipe>tau-.15))wipe=0;
    const swing=(1-cos(wipe))/2,party=now.disco;
    U.time.value=time;U.dirt.value=now.dirt;U.foam.value=now.foam;U.snow.value=now.snow;U.disco.value=party;
    // Springs: the body hops, nods when it brakes and dances at the disco
    const lift=.1*now.bounce+party*.018*abs(sin(time*6)),nod=.014*now.brake*clamp(abs(speed))-.02*now.bounce,roll=-.075*now.lean+party*.02*sin(time*6);
    chassis.position.set(0,lift,0);chassis.rotation.set(nod,0,roll);chassis.updateMatrix();M[BODY].copy(chassis.matrix);keep(BODY);
    hinge(DOOR,BODY,0,1.45,-1.46,m=>m.makeRotationX(1.22*now.trunk));
    hinge(SHELF,BODY,0,1.035,-1.14,m=>m.makeRotationX(.42*smooth(now.trunk)));
    for(const e of [1,-1])hinge(MIRROR+(e>0?0:1),BODY,e*.835,1.05,.66,m=>m.makeRotationY(e*1.2*now.mirrors));
    [[1,1.25],[-1,1.25],[1,-1.25],[-1,-1.25]].forEach(([e,z],i)=>hinge(WHEEL+i,-1,e*.79,.325,z,m=>m.makeRotationFromEuler(e3.set(spin,z>0?.5*now.steer:0,0,'YXZ'))));
    wa.forEach((w,i)=>hinge(WIPER+i,BODY,w.p[0],w.p[1],w.p[2],m=>m.makeRotationAxis(w.n,-1.5*swing)));
    hinge(WIPEBACK,DOOR,wb.p[0],wb.p[1],wb.p[2],m=>m.makeRotationAxis(wb.n,-1.5*swing));
    hinge(HELM,BODY,...helm.at,m=>m.makeRotationAxis(helmAxis,2.1*now.steer));
    for(const e of [1,-1]){const m=M[PANE+(e>0?0:1)];if(now.window>.97)m.makeScale(0,0,0);else m.makeTranslation(e*.13*now.window,-.37*now.window,0);m.premultiply(M[BODY]);keep(PANE+(e>0?0:1))}
    {// Squash along `down`, and hide inside while the eye is open
      const q=now.wink-1,d=down,m=M[LID],k=q;m.set(1+k*d.x*d.x,k*d.x*d.y,k*d.x*d.z,0,k*d.y*d.x,1+k*d.y*d.y,k*d.y*d.z,0,k*d.z*d.x,k*d.z*d.y,1+k*d.z*d.z,0,0,0,0,1);
      p3.set(...la).applyMatrix4(m);const hide=now.wink<.02?.06:0;m.setPosition(la[0]-p3.x-hide,la[1]-p3.y-hide,la[2]-p3.z-hide);m.premultiply(M[BODY]);keep(LID)
    }
    const l=U.lamp.value,beatUp=party*(.5+.5*sin(time*12));
    l[0]=max(now.lights,beatUp);l[1]=max(now.lights,beatUp*.8);l[2]=now.brake;l[3]=now.reverse;l[4]=blink>0?flash:0;l[5]=blink<0||blink===2?flash:0;l[6]=now.lights*(winter?.15:.1);
    lamps.visible=l[0]+l[1]+l[2]+l[3]+l[4]+l[5]>.01;fluff.visible=now.snow>.01||now.foam>.01
  }
  update(0);fresh=true;
  // After a jump cut nothing swings over from the old state
  return {root,update,settle:()=>{fresh=true},seats,trunk,roof,height:1.56,chassis,shade}
}
// The guests' car in megane.js is made of the same clay, with the same pens and the same sky.
export {line,trace,fill,stroke,hole,clay,range,place,flipX,boneGLSL,skyGLSL};
