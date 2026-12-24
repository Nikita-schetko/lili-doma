import * as T from 'three';
import {seed,firm} from '../kit.js';
import {heightAt,gradeAt} from './terrain.js';
import {heap,mound,rim,place,down,long} from './sled-films.js';
import {floorY} from './layout.js';

// What one sees of «Горка»: two bright rings (in summer two pieces of cardboard), the rope between
// them and the soft heap at the bottom. All of it is one mesh and one draw call, moved by hand: at
// rest it costs nothing but that. Whatever flies about is the second one and is only drawn while
// something flies. The rules are in sled.js. No frame allocates anything.
const {PI,sin,cos,abs,min,max,hypot,sqrt,pow,exp,round,floor,random,atan2}=Math,tau=PI*2;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,ease=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)};
const rgb=c=>new T.Color(c);

// ---- One sheet of pictures for all of it
const W=1024,H=512;
// Where on the sheet, in pixels: x, y, width, height.
const spots={ringA:[4,4,184,184],ringB:[196,4,184,184],ringC:[388,4,120,184],ringD:[516,4,120,184],card:[4,196,300,312],heap:[312,196,308,312],rope:[644,4,120,24],plain:[644,36,24,24],cloth:[676,36,88,88],
  puff:[772,4,120,120],flake:[900,4,58,58],lump:[962,4,58,58],straw:[900,66,58,58],seedling:[962,66,58,58],petal:[772,132,58,58],blade:[836,132,58,58],tuft:[644,132,120,120],daisy:[772,196,100,100],clover:[876,196,100,100],ray:[900,132,58,58]};
function pictures(winter,light){
  const k=light?.5:1,c=document.createElement('canvas');c.width=W*k;c.height=H*k;const g=c.getContext('2d'),rnd=seed(515);g.scale(k,k);
  const on=(name,f)=>{const [x,y,w,h]=spots[name];g.save();g.beginPath();g.rect(x-3,y-3,w+6,h+6);g.clip();g.translate(x,y);f(w,h);g.restore()};
  const soft=(x,y,r,color,a=1)=>{const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,color+a+')');q.addColorStop(1,color+'0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)};
  // Rubber full of air: a gleam along the top, a welded seam at each end, and a paw or a star on it.
  const paw=(x,y,s)=>{g.beginPath();g.ellipse(x,y+s*.28,s*.42,s*.34,0,0,tau);g.fill();for(const [a,b,r] of [[-.5,-.1,.17],[-.19,-.4,.19],[.19,-.4,.19],[.5,-.1,.17]]){g.beginPath();g.ellipse(x+a*s,y+b*s,r*s*.85,r*s*1.1,a*.6,0,tau);g.fill()}};
  const star=(x,y,s)=>{g.beginPath();for(let i=0;i<10;i++){const a=i/10*tau-PI/2,r=i%2?s*.45:s;g.lineTo(x+cos(a)*r,y+sin(a)*r)}g.closePath();g.lineJoin='round';g.lineWidth=s*.3;g.stroke();g.fill()};
  const rubber=(name,a,b,sign,mark)=>on(name,(w,h)=>{
    const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,b);q.addColorStop(.3,a);q.addColorStop(.72,a);q.addColorStop(1,b);g.fillStyle=q;g.fillRect(-3,-3,w+6,h+6);
    // Round the tube a picture grows long: it is drawn flat, so that it comes out round.
    g.fillStyle=g.strokeStyle=mark;g.save();g.translate(w/2,h*.43);g.scale(1,.42);sign(0,0,w*.26);g.restore();
    g.fillStyle='rgba(255,255,255,.34)';g.beginPath();g.ellipse(w*.5,h*.62,w*.40,h*.035,0,0,tau);g.fill();g.fillStyle='rgba(255,255,255,.6)';g.beginPath();g.ellipse(w*.36,h*.62,w*.14,h*.018,0,0,tau);g.fill();
    for(const x of [0,w]){const s=g.createLinearGradient(x-9,0,x+9,0);s.addColorStop(0,'rgba(20,40,70,0)');s.addColorStop(.5,'rgba(20,40,70,.42)');s.addColorStop(1,'rgba(20,40,70,0)');g.fillStyle=s;g.fillRect(x-9,-3,18,h+6)}
  });
  rubber('ringA','#17b3c4','#0c8297',paw,'#fffdf4');rubber('ringB','#ffc62e','#f09a18',star,'#fff7dc');
  rubber('ringC','#f4574f','#c93238',star,'#fff3ea');rubber('ringD','#fff1d8','#e8cfa8',paw,'#f4574f');
  on('cloth',(w,h)=>{g.fillStyle='#2c4a86';g.fillRect(-3,-3,w+6,h+6);g.strokeStyle='rgba(255,255,255,.09)';g.lineWidth=1;for(let i=-w;i<w*2;i+=5){g.beginPath();g.moveTo(i,0);g.lineTo(i+h,h);g.moveTo(i+h,0);g.lineTo(i,h);g.stroke()}
    g.strokeStyle='#ffd66a';g.lineWidth=2;g.setLineDash([5,4]);g.beginPath();g.arc(w/2,h/2,w*.44,0,tau);g.stroke();g.setLineDash([])});
  on('plain',(w,h)=>{g.fillStyle='#fff';g.fillRect(-3,-3,w+6,h+6)});
  on('rope',(w,h)=>{g.fillStyle='#ffd34d';g.fillRect(-3,-3,w+6,h+6);g.lineWidth=5;for(let i=-4;i<14;i++){g.strokeStyle=i%2?'#ef5148':'#fff4cf';g.beginPath();g.moveTo(i*10,-3);g.lineTo(i*10+h+6,h+3);g.stroke()}});
  // ---- The cardboard of a big box: two arrows, an umbrella, brown tape, and the marks of many rides.
  on('card',(w,h)=>{
    g.fillStyle='#c99a62';g.fillRect(-3,-3,w+6,h+6);
    for(let i=0;i<w;i+=4){g.fillStyle=i%8?'rgba(120,76,34,.055)':'rgba(255,236,200,.075)';g.fillRect(i,-3,3,h+6)}
    for(let i=0;i<420;i++){g.fillStyle=i%2?'rgba(90,56,24,.10)':'rgba(255,240,214,.10)';g.fillRect(rnd()*w,rnd()*h,2+rnd()*18,1.2)}
    // Folds: here the walls of the box were.
    for(const y of [h*.24,h*.76]){g.fillStyle='rgba(84,50,20,.5)';g.fillRect(0,y-1.5,w,3);g.fillStyle='rgba(255,238,206,.45)';g.fillRect(0,y+2,w,2)}
    g.fillStyle='rgba(222,190,142,.9)';g.fillRect(w*.455,-3,w*.09,h*.25);g.fillRect(w*.455,h*.77,w*.09,h*.25);g.fillStyle='rgba(255,255,255,.22)';g.fillRect(w*.47,-3,w*.012,h*.25);
    const ink='#6b4022';g.strokeStyle=g.fillStyle=ink;g.lineCap='round';g.lineJoin='round';
    const arrow=(x,y,s)=>{g.lineWidth=s*.24;g.beginPath();g.moveTo(x,y+s);g.lineTo(x,y-s*.4);g.stroke();g.beginPath();g.moveTo(x,y-s*1.25);g.lineTo(x+s*.62,y-s*.3);g.lineTo(x-s*.62,y-s*.3);g.closePath();g.fill()};
    arrow(w*.20,h*.60,22);arrow(w*.35,h*.60,22);g.lineWidth=5;g.beginPath();g.moveTo(w*.12,h*.70);g.lineTo(w*.43,h*.70);g.stroke();
    // An umbrella: please keep dry.
    g.save();g.translate(w*.74,h*.545);g.beginPath();g.arc(0,0,30,PI,0);for(let i=0;i<3;i++)g.arc(20-i*20,0,10,0,PI,true);g.closePath();g.fill();g.lineWidth=5;g.beginPath();g.moveTo(0,-34);g.lineTo(0,30);g.arc(8,30,8,PI,0,true);g.stroke();g.restore();
    // Somebody has drawn a sun on it.
    g.strokeStyle='rgba(233,92,60,.8)';g.lineWidth=4;g.beginPath();g.arc(w*.24,h*.38,15,0,tau);g.stroke();for(let i=0;i<9;i++){const a=i/9*tau;g.beginPath();g.moveTo(w*.24+cos(a)*20,h*.38+sin(a)*20);g.lineTo(w*.24+cos(a)*28,h*.38+sin(a)*28);g.stroke()}
    g.strokeStyle='rgba(110,150,60,.34)';for(let i=0;i<16;i++){g.lineWidth=2+rnd()*5;const x=rnd()*w;g.beginPath();g.moveTo(x,rnd()*h*.4);g.lineTo(x+(rnd()-.5)*14,h*(.6+rnd()*.4));g.stroke()}
  });
  // ---- The heap from above: snow with a little blue in every hollow, or mown grass that is half hay.
  on('heap',(w,h)=>{
    g.fillStyle=winter?'#f6f9fe':'#b9bb52';g.fillRect(-3,-3,w+6,h+6);
    if(winter)for(let i=0;i<150;i++){const x=rnd()*w,y=rnd()*h,r=6+rnd()*24,up=rnd()<.5;soft(x,y,r,up?'rgba(255,255,255,':'rgba(203,222,247,',up?.6:.42)}
    else{const tint=['#dfd27a','#c9c25c','#a9b84a','#8fae44','#e9dc97','#b7a146','#79a03f'];g.lineCap='round';for(let i=0;i<2600;i++){const x=rnd()*w,y=rnd()*h,a=rnd()*PI,l=(.5+rnd())*13,b=(rnd()-.5)*8;g.strokeStyle=tint[floor(rnd()*7)];g.globalAlpha=.6+.4*rnd();g.lineWidth=1+rnd()*1.5;g.beginPath();g.moveTo(x-cos(a)*l,y-sin(a)*l);g.quadraticCurveTo(x+b*sin(a),y-b*cos(a),x+cos(a)*l,y+sin(a)*l);g.stroke()}g.globalAlpha=1}
  });
  // ---- What flies
  // White on white is nothing at all: every puff has its blue shade below.
  on('puff',(w,h)=>{const [low,col]=winter?['rgba(142,178,228,','rgba(255,255,255,']:['rgba(150,128,72,','rgba(236,224,172,'];for(const [x,y,r,a] of [[.5,.62,.36,.85],[.32,.62,.26,.7],[.70,.62,.26,.7]])soft(x*w,y*h,r*w,low,a);for(const [x,y,r,a] of [[.5,.44,.36,1],[.34,.50,.25,1],[.67,.50,.25,1],[.5,.32,.24,1]])soft(x*w,y*h,r*w,col,a)});
  on('flake',(w,h)=>{soft(w/2,h*.56,w*.42,'rgba(120,162,220,',.95);soft(w/2,h*.46,w*.30,'rgba(255,255,255,',1);soft(w/2,h*.46,w*.24,'rgba(255,255,255,',1)});
  on('lump',(w,h)=>{g.fillStyle='#ffffff';g.beginPath();g.arc(w/2,h/2,w*.4,0,tau);g.fill();const q=g.createLinearGradient(0,h*.1,0,h*.9);q.addColorStop(0,'rgba(180,208,246,0)');q.addColorStop(.35,'rgba(170,202,244,.25)');q.addColorStop(1,'rgba(112,156,218,.95)');g.fillStyle=q;g.beginPath();g.arc(w/2,h/2,w*.4,0,tau);g.fill()});
  g.lineCap='round';
  on('straw',(w,h)=>{g.strokeStyle='#e8d98a';g.lineWidth=5;g.beginPath();g.moveTo(w*.1,h*.82);g.quadraticCurveTo(w*.45,h*.4,w*.92,h*.2);g.stroke();g.strokeStyle='#bfae55';g.lineWidth=2;g.beginPath();g.moveTo(w*.12,h*.85);g.quadraticCurveTo(w*.47,h*.45,w*.92,h*.24);g.stroke()});
  on('blade',(w,h)=>{g.fillStyle='#8fbf4d';g.beginPath();g.moveTo(w*.12,h*.86);g.quadraticCurveTo(w*.3,h*.3,w*.9,h*.12);g.quadraticCurveTo(w*.5,h*.55,w*.12,h*.86);g.fill()});
  // A dandelion clock comes apart: one little parachute.
  on('seedling',(w,h)=>{g.strokeStyle='rgba(255,255,255,.95)';g.lineWidth=2;for(let i=0;i<11;i++){const a=PI+(i/10)*PI,x=w/2+cos(a)*w*.36,y=h*.42+sin(a)*h*.3;g.beginPath();g.moveTo(w/2,h*.46);g.lineTo(x,y);g.stroke();soft(x,y,5,'rgba(255,255,255,',.9)}g.strokeStyle='rgba(255,255,255,.9)';g.beginPath();g.moveTo(w/2,h*.46);g.lineTo(w/2,h*.8);g.stroke();g.fillStyle='#8a6a40';g.beginPath();g.ellipse(w/2,h*.84,3,6,0,0,tau);g.fill()});
  on('petal',(w,h)=>{g.fillStyle='#ffffff';g.beginPath();g.ellipse(w/2,h/2,w*.4,h*.17,.5,0,tau);g.fill()});
  on('ray',(w,h)=>{const q=g.createLinearGradient(0,0,w,0);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(.5,'rgba(255,255,255,.9)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.beginPath();g.ellipse(w/2,h/2,w*.48,3.4,0,0,tau);g.fill()});
  const flower=(name,n,petal,heart)=>on(name,(w,h)=>{g.fillStyle=petal;for(let i=0;i<n;i++){const a=i/n*tau;g.beginPath();g.ellipse(w/2+cos(a)*w*.29,h/2+sin(a)*h*.29,w*.19,h*(n>12?.055:.095),a,0,tau);g.fill()}g.fillStyle=heart;g.beginPath();g.arc(w/2,h/2,w*.15,0,tau);g.fill()});
  if(!winter){flower('daisy',11,'#ffffff','#ffc21a');flower('clover',22,'#e88fc0','#f7c4df');
    on('tuft',(w,h)=>{for(let i=0;i<30;i++){const a=(i/29-.5)*2.2+(rnd()-.5)*.14,l=(.7+.3*rnd())*h*.98*(1-.34*abs(a));g.strokeStyle=['#dfd27a','#a9b84a','#e9dc97','#8fae44'][floor(rnd()*4)];g.lineWidth=2+rnd()*1.6;g.beginPath();g.moveTo(w/2+a*9,h);g.quadraticCurveTo(w/2+sin(a)*l*.4,h-cos(a)*l*.7,w/2+sin(a*1.25)*l*.56,h-cos(a)*l);g.stroke()}})}
  const map=new T.CanvasTexture(firm(c));map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.onUpdate=()=>{c.width=c.height=1};return map
}
const uvOf=(name,u,v,out)=>{const [x,y,w,h]=spots[name];out[0]=(x+1+(w-2)*u)/W;out[1]=(y+1+(h-2)*v)/H;return out};

// ---- The shapes, each round its own middle, z is the way they slide
function makeSheet(){
  const pos=[],nor=[],col=[],uv=[],idx=[],q=[0,0];
  const o={pos,nor,col,uv,idx,get n(){return pos.length/3},
    v(x,y,z,nx,ny,nz,name,u,w,shade=1,alpha=1,tint=null){const l=1/(hypot(nx,ny,nz)||1);pos.push(x,y,z);nor.push(nx*l,ny*l,nz*l);uvOf(name,u,w,q);uv.push(q[0],q[1]);if(tint)col.push(tint.r*shade,tint.g*shade,tint.b*shade,alpha);else col.push(shade,shade,shade,alpha);return pos.length/3-1},
    quad(a,b,c,d){idx.push(a,b,c,a,c,d)}};
  return o
}
// `R` from the middle to the middle of the tube, `r` its thickness.
function ring(s,R,r,sectors,names,each=7,rows=11){
  // Close together at the seams, where the rubber is pinched, and wide apart on the round belly.
  const first=s.n,flat=.94,dark=rgb(0xffffff),along=i=>{const x=2*i/each-1;return .5+.5*sin(x*PI/2)*(1-.12*(1-x*x))};
  for(let k=0;k<sectors;k++)for(let i=0;i<=each;i++){
    const e=along(i),a=(k+e)/sectors*tau,pinch=1-.085*pow(abs(2*e-1),9),c=cos(a),n=sin(a);
    for(let j=0;j<=rows;j++){
      const p=j/rows*tau-PI*.5,x=cos(p),y=sin(p),q=r*pinch,A=R+x*q,shade=mix(.52,1.03,ease(-1.05,.35,y))*(x<0?1-.16*ease(.2,-1,y)*1:1);
      s.v(n*A,max(.004,r*flat+y*q*flat),c*A,n*x,y/flat,c*x,names[k%2],e,j/rows,shade,1,dark)
    }
  }
  const row=rows+1;for(let k=0;k<sectors*(each+1)-1;k++){if((k+1)%(each+1)===0)continue;for(let j=0;j<rows;j++){const a=first+k*row+j;s.idx.push(a,a+row,a+1,a+1,a+row,a+row+1)}}
  // The cloth one sits on.
  const m=20,mid=s.v(0,r*.34,0,0,1,0,'cloth',.5,.5,.80),in2=s.n;for(let j=0;j<2;j++)for(let i=0;i<m;i++){const a=i/m*tau,f=j?R-r*.55:(R-r)*.62;s.v(sin(a)*f,j?r*.62:r*.36,cos(a)*f,-sin(a)*(j?.5:.2),1,-cos(a)*(j?.5:.2),'cloth',.5+.5*sin(a)*(j?1:.62),.5+.5*cos(a)*(j?1:.62),j?.55:.74)}
  for(let i=0;i<m;i++){const k=(i+1)%m;s.idx.push(mid,in2+i,in2+k);s.idx.push(in2+i,in2+m+i,in2+k,in2+k,in2+m+i,in2+m+k)}
  // Two handles, red straps with a bow in them.
  const strap=rgb(0xef5148);for(const side of [-1,1]){const n=6,w=r*.16,f=s.n;for(let i=0;i<=n;i++){const e=i/n-.5,a=side*PI/2+e*.62,lift=.05+.055*cos(e*PI),A=R-r*.38,y=r*flat*1.90+lift-.05*(abs(e)>.45?1:0)-.045;for(const t of [-1,1])s.v(sin(a)*(A+t*w),y,cos(a)*(A+t*w),0,1,0,'plain',.5,.5,.86+.14*cos(e*PI),1,strap)}for(let i=0;i<n;i++){const b=f+i*2;s.idx.push(b,b+1,b+2,b+2,b+1,b+3)}}
}
// A big box, cut open and laid flat. Its front edge is bent up from many rides.
function carton(s,wide,far,curl,tile){
  const nx=9,nz=15,first=s.n,y=(x,z)=>{const e=clamp((z/far*2-.52)/.48),b=clamp((-z/far*2-.8)/.2);return .026+curl*pow(e,1.75)+.05*curl*b+.010*sin(x*7+z*3)*sin(z*5+1)+.05*curl*pow(abs(x/wide*2),6)*(1-e)};
  const at=(i,j)=>{const u=i/nx,v=j/nz;let x=(u-.5)*wide,z=(v-.5)*far;const e=clamp((z/far*2-.52)/.48);z-=.10*curl/.3*e*e*far*.3;
    // The flaps have slits between them.
    const slit=abs(abs(u-.5)-.5)<.01&&(abs(v-.24)<.05||abs(v-.76)<.05)?.045*wide:0;x-=Math.sign(x)*slit;return [x,y(x,z),z]};
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const p=at(i,j),a=at(min(nx,i+1),j),b=at(max(0,i-1),j),c=at(i,min(nz,j+1)),d=at(i,max(0,j-1)),ax=a[0]-b[0],ay=a[1]-b[1],cz=c[2]-d[2],cy=c[1]-d[1];s.v(p[0],p[1],p[2],-ay/ax,1,-cy/cz,'card',i/nx*tile,1-j/nz*tile,1)}
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=first+j*(nx+1)+i,b=a+nx+1;s.idx.push(a,b,a+1,a+1,b,b+1)}
  // Its edge: one sees the waves inside.
  const around=[];for(let i=0;i<nx;i++)around.push([i,0]);for(let j=0;j<nz;j++)around.push([nx,j]);for(let i=nx;i>0;i--)around.push([i,nz]);for(let j=nz;j>0;j--)around.push([0,j]);
  const e=s.n,light=rgb(0xe9c793);for(const [i,j] of around){const p=at(i,j),x=i?i===nx?1:0:-1,z=j?j===nz?1:0:-1;s.v(p[0],p[1],p[2],x,.1,z,'plain',.5,.5,.95,1,light);s.v(p[0]*.996,p[1]-.022,p[2]*.996,x,-.2,z,'plain',.5,.5,.55,1,light)}
  const m=around.length;for(let i=0;i<m;i++){const a=e+i*2,b=e+(i+1)%m*2;s.idx.push(a,b,a+1,a+1,b,b+1)}
}
// Soft shade on the ground below it, so that it does not float.
function shade(s,a,b,color,most){
  const m=18,c=rgb(color),mid=s.v(0,0,0,0,1,0,'plain',.5,.5,1,most,c),f=s.n;for(const [k,al] of [[.40,most],[.74,most],[1,.0]])for(let i=0;i<m;i++){const q=i/m*tau;s.v(sin(q)*a*k,0,cos(q)*b*k,0,1,0,'plain',.5,.5,1,al,c)}
  for(let i=0;i<m;i++){const k=(i+1)%m;s.idx.push(mid,f+i,f+k);for(let j=0;j<2;j++){const o=f+j*m;s.idx.push(o+i,o+m+i,o+k,o+k,o+m+i,o+m+k)}}
}
export const sizes={big:{R:.71,r:.235},small:{R:.47,r:.165},carton:{wide:1.16,far:1.98,curl:.34},lid:{wide:.86,far:1.04,curl:.2}};

export function makeSledParts({season='winter',lightDevice=false,reduced=false,models={}}){
  const winter=season==='winter',root=new T.Group();root.name='Sled';
  const s=makeSheet(),parts={},part=(name,make)=>{const v=s.n,i=s.idx.length;make();parts[name]={v0:v,v1:s.n,i0:i,i1:s.idx.length}};
  const {big,small,carton:box,lid}=sizes;
  part('shade0',()=>shade(s,winter?1.24:.80,winter?1.24:1.18,winter?0x34508a:0x24401c,.42));part('shade1',()=>shade(s,winter?.86:.58,winter?.86:.68,winter?0x34508a:0x24401c,.40));
  // The heap comes before the rings: whatever of it is soft lies behind them.
  part('heap',()=>{
    const rows=[0,.13,.26,.38,.5,.61,.71,.80,.88,.95,1.04,1.16],N=lightDevice?28:32,put=(a,r)=>{const x=sin(a)*r*heap.across,z=cos(a)*r*heap.along;s.v(x,0,z,0,1,0,'heap',.5+.42*sin(a)*min(1.16,r),.5+.42*cos(a)*min(1.16,r),1,1)};
    const f=s.n;put(0,0);for(let j=1;j<rows.length;j++)for(let i=0;i<N;i++){const a=i/N*tau;put(a,rows[j]*(1+.05*sin(3*(PI/2-a)+1.4)+.035*sin(5*(PI/2-a)+.6)))}
    for(let i=0;i<N;i++){const k=(i+1)%N;s.idx.push(f,f+1+i,f+1+k);for(let j=0;j<rows.length-2;j++){const p=f+1+j*N,q=p+N;s.idx.push(p+i,q+i,p+k,p+k,q+i,q+k)}}
    parts.edge={first:f+1+(rows.length-3)*N,n:N}
  });
  part('v0',()=>winter?ring(s,big.R,big.r,8,['ringA','ringB']):carton(s,box.wide,box.far,box.curl,1));
  part('v1',()=>winter?ring(s,small.R,small.r,6,['ringC','ringD'],6,9):carton(s,lid.wide,lid.far,lid.curl,.6));
  // The rope: a thin round string of a few pieces.
  const RN=12;part('rope',()=>{const f=s.n;for(let i=0;i<=RN;i++)for(let j=0;j<3;j++)s.v(0,-9,0,0,1,0,'rope',i%2?.98:.02,j/2,1);for(let i=0;i<RN;i++)for(let j=0;j<3;j++){const a=f+i*3+j,b=f+i*3+(j+1)%3;s.idx.push(a,a+3,b,b,a+3,b+3)}});
  // On the cardboard she has reins, like the driver of a sleigh: from its front edge to her hands.
  const LN=5,flapAt=[1,8];if(!winter)part('reins',()=>{for(let k=0;k<2;k++){const f=s.n;for(let i=0;i<=LN;i++)for(let j=0;j<3;j++)s.v(0,-9,0,0,1,0,'rope',i%2?.5:.02,j/2,1);for(let i=0;i<LN;i++)for(let j=0;j<3;j++){const a=f+i*3+j,b=f+i*3+(j+1)%3;s.idx.push(a,a+3,b,b,a+3,b+3)}}});
  const n=s.n,P0=new Float32Array(s.pos),N0=new Float32Array(s.nor),P=P0.slice(),Q=N0.slice(),C=new Float32Array(s.col),geo=new T.BufferGeometry();
  const position=new T.BufferAttribute(P,3).setUsage(T.DynamicDrawUsage),normal=new T.BufferAttribute(Q,3).setUsage(T.DynamicDrawUsage),color=new T.BufferAttribute(C,4).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',position);geo.setAttribute('normal',normal);geo.setAttribute('color',color);geo.setAttribute('uv',new T.Float32BufferAttribute(s.uv,2));geo.setIndex(s.idx);geo.boundingSphere=new T.Sphere(new T.Vector3(27.6,2,26),16);
  const map=pictures(winter,lightDevice),mat=new T.MeshLambertMaterial({map,vertexColors:true,transparent:true,alphaTest:.02,side:T.DoubleSide,forceSinglePass:true});
  const mesh=new T.Mesh(geo,mat);mesh.name='SledThings';mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;root.add(mesh);

  // ---- Laying a part where it belongs: turned, tilted, squashed, and along the slope
  const m4=new T.Matrix4(),q4=new T.Quaternion(),eul=new T.Euler(),v3=new T.Vector3(),s3=new T.Vector3();
  const r4=new T.Quaternion(),upward=new T.Vector3(0,1,0);
  function lay(name,x,y,z,h,tilt,bank,sx,sy,sz,roll=0){
    const soft1=!winter&&y<.6;
    const {v0,v1}=parts[name],g=gradeAt(x,z,.5),e=m4.compose(v3.set(x,y,z),q4.setFromEuler(eul.set(tilt,h,bank,'YXZ')).multiply(r4.setFromAxisAngle(upward,roll)),s3.set(sx,sy,sz)).elements,up=heightAt(x,z);
    for(let i=0;i<12;i+=4)e[i+1]+=g.x*e[i]+g.z*e[i+2];e[13]+=up;
    for(let i=v0*3;i<v1*3;i+=3){
      const a=P0[i],b=P0[i+1],c=P0[i+2],k=N0[i],l=N0[i+1],m=N0[i+2];
      P[i]=e[0]*a+e[4]*b+e[8]*c+e[12];P[i+1]=e[1]*a+e[5]*b+e[9]*c+e[13];P[i+2]=e[2]*a+e[6]*b+e[10]*c+e[14];
      // Cardboard is soft: where the ground is higher, it lies on the ground.
      if(soft1){const g1=heightAt(P[i],P[i+2])+.03+b*.25;if(P[i+1]<g1)P[i+1]=g1}
      Q[i]=e[0]*k+e[4]*l+e[8]*m;Q[i+1]=e[1]*k+e[5]*l+e[9]*m;Q[i+2]=e[2]*k+e[6]*l+e[10]*m
    }
  }
  // A shade lies on the ground, whatever shape that has. The second one a little higher: where they
  // meet, neither shall cut a piece out of the other.
  function spread(name,x,z,h,k,lift){const {v0,v1}=parts[name],c=cos(h)*k,q=sin(h)*k;for(let i=v0*3;i<v1*3;i+=3){const a=P0[i],b=P0[i+2],X=x+c*a+q*b,Z=z-q*a+c*b;P[i]=X;P[i+1]=heightAt(X,Z)+lift;P[i+2]=Z}}
  // From the edge of the ring to a hand, to a mouth, to the small one behind, or curled up on the ground.
  const way=[];for(let i=0;i<=RN;i++)way.push([0,0,0]);
  function string(game,t){
    const o=game.rings[0],w=game.run.tow,r=game.run.ride,c0=place(o.s,o.u,p),cx=c0.x,cz=c0.z,edge=winter?big.R+big.r-.02:box.far/2-.03,high=winter?big.r*.95:.085;
    let ex,ey,ez,sag=.12;const b=w&&game.body(w.by);
    if(b){const h=w.by,f=h==='girl'?-.10:h==='dog'?.44:.26,l=h==='girl'?-.12:0;ex=b.x+sin(b.heading)*f+cos(b.heading)*l;ez=b.z+cos(b.heading)*f-sin(b.heading)*l;ey=heightAt(b.x,b.z)+b.y+(h==='girl'?.80:h==='dog'?.60:.27)}
    else if(r&&r.tail&&game.rings[1].where==='ride'){const q=place(game.rings[1].s,game.rings[1].u,p),dx=cx-q.x,dz=cz-q.z,l=hypot(dx,dz)||1,e1=small.R+small.r-.02;ex=q.x+dx/l*(winter?e1:lid.far/2-.05);ez=q.z+dz/l*(winter?e1:lid.far/2-.05);ey=heightAt(ex,ez)+game.rings[1].y+(winter?small.r:.08);sag=.05}
    const lies=ex===undefined,ride=lies&&r&&r.v===0&&r.phase!=='call',a0=down+o.h;let dx,dz;
    if(lies){const a=ride?down+PI+.12*sin(t*5):a0+PI*.86;dx=sin(a);dz=cos(a)}else{dx=ex-cx;dz=ez-cz;const l=hypot(dx,dz)||1;dx/=l;dz/=l}
    const sx=cx+dx*edge,sz=cz+dz*edge,sy=heightAt(sx,sz)+max(0,o.y)+high,hide=o.y>.5||o.bank>.5;
    for(let i=0;i<=RN;i++){
      const k=i/RN,q=way[i];
      if(hide){q[0]=cx;q[1]=heightAt(cx,cz)+o.y+.05;q[2]=cz}
      else if(!lies){q[0]=mix(sx,ex,k);q[2]=mix(sz,ez,k);q[1]=max(heightAt(q[0],q[2])+.03,mix(sy,ey,k)-4*sag*k*(1-k))}
      else if(ride){const l=1.05*k,v=.10*sin(k*7-t*15)*k;q[0]=sx+dx*l+dz*v;q[2]=sz+dz*l-dx*v;q[1]=max(heightAt(q[0],q[2])+.03,mix(sy,heightAt(q[0],q[2])+.16,k)+.06*sin(k*9-t*19)*k)}
      // It lies in a loop, as somebody has dropped it.
      else{const c=max(0,(k-.34)/.66)*5.3,l=.36*min(1,k/.34)+.15*sin(c),v=.15*(1-cos(c));q[0]=sx+dx*l+dz*v;q[2]=sz+dz*l-dx*v;q[1]=heightAt(q[0],q[2])+mix(high,.028,ease(winter?0:.12,winter?.18:.30,k))}
    }
    thread(way,RN,parts.rope.v0,.017)
  }
  // Three-sided, round the points of a way.
  function thread(way,N,v0,R){
    for(let i=0;i<=N;i++){
      const q=way[i],a=way[max(0,i-1)],b1=way[min(N,i+1)],tx=b1[0]-a[0],tz=b1[2]-a[2],l=hypot(tx,tz)||1,nx=tz/l,nz=-tx/l;
      for(let j=0;j<3;j++){const A=j/3*tau,c=cos(A)*R,u=sin(A)*R,m=(v0+i*3+j)*3;P[m]=q[0]+nx*c;P[m+1]=q[1]+u;P[m+2]=q[2]+nz*c;Q[m]=nx*cos(A);Q[m+1]=sin(A);Q[m+2]=nz*cos(A)}
    }
  }
  // The reins: in her hands as long as she holds them, else they lie on the cardboard.
  const lane=[];for(let i=0;i<=LN;i++)lane.push([0,0,0]);let held=0;
  function reins(walk,dt){
    held+=((walk.girl.rein||0)-held)*(1-exp(-dt*14));const box=parts.v0.v0,palms=models.girl&&models.girl.points&&models.girl.points.palm;
    for(let k=0;k<2;k++){
      const f=(box+15*10+flapAt[k])*3,E=palms&&palms[k].matrixWorld.elements,h=E?held:0;
      for(let i=0;i<=LN;i++){
        const e=i/LN,o=(box+(15-i)*10+flapAt[k])*3,q=lane[i],sag=.10*e*(1-e)*4*.5;
        q[0]=P[o];q[1]=P[o+1]+.032;q[2]=P[o+2];
        if(h>.01){q[0]=mix(q[0],mix(P[f],E[12],e),h);q[1]=mix(q[1],mix(P[f+1],E[13],e)-sag,h);q[2]=mix(q[2],mix(P[f+2],E[14],e),h)}
      }
      thread(lane,LN,parts.reins.v0+k*(LN+1)*3,.013)
    }
  }
  const p={x:0,z:0},felt=['s','u','y','h','tilt','bank','roll','squash'],was=[0,1].map(()=>new Float32Array(8).fill(NaN));
  // Has it moved at all since it was laid down?
  function stirred(o,w){let k=false;for(let i=0;i<8;i++)if(!(abs(o[felt[i]]-w[i])<.002)){k=true;break}if(k)for(let i=0;i<8;i++)w[i]=o[felt[i]];return k}
  // ---- The heap. It gives way, and whoever has come out of it leaves a dent.
  const D={flat:1,busy:0,wob:0,dent:[]};
  function heapUp(){
    const {v0,v1}=parts.heap,c=cos(down),q=sin(down),e=.06;
    const top=(x,z)=>{let y=mound(x,z)*D.flat+(winter?.012*sin(x*9+z*4)*sin(z*8-1):.022*sin(x*17+3*z)*sin(z*19+1)+.012*sin(x*31-z*23))*clamp(mound(x,z)*5);for(const o of D.dent){const d=(x-o.x)*(x-o.x)+(z-o.z)*(z-o.z);y-=min(y*.8,o.k*exp(-d*9))}return y};
    for(let i=v0;i<v1;i++){
      const a=P0[i*3],b=P0[i*3+2],x=heap.x+c*a+q*b,z=heap.z-q*a+c*b,r=rim(x,z),y=top(x,z),nx=(top(x-e,z)-top(x+e,z))/(2*e),nz=(top(x,z-e)-top(x,z+e))/(2*e),l=1/hypot(nx,1,nz);
      P[i*3]=x;P[i*3+1]=heightAt(x,z)+.012+y;P[i*3+2]=z;Q[i*3]=nx*l;Q[i*3+1]=l;Q[i*3+2]=nz*l;
      const dim=(winter?.10:.26)*ease(.55,1,r);C[i*4]=1-dim;C[i*4+1]=1-dim*(winter?.7:.9);C[i*4+2]=1-dim*(winter?.15:1);C[i*4+3]=ease(1.15,winter?.86:.99,r)
    }
  }
  heapUp();

  function update(dt,t,game,walk,camera){
    if(!game||!walk)return;
    if(camera)game.now.aspect=camera.aspect;game.now.calm=reduced;
    let moved=false;
    for(const o of game.rings){
      if(!stirred(o,was[o.i]))continue;moved=true;
      place(o.s,o.u,p);const k=1+.16*o.squash,w=1-.07*o.squash;
      lay('v'+o.i,p.x,o.y+floorY-.012,p.z,down+o.h,o.tilt,o.bank,w,winter?max(.3,1-.16*o.squash):1,w,o.roll);
      const f=1/(1+o.y*1.1);spread('shade'+o.i,p.x,p.z,down+o.h,1+.25*o.y,.022+.006*o.i);
      const {v0,v1}=parts['shade'+o.i];for(let i=v0;i<v1;i++)C[i*4+3]=s.col[i*4+3]*f
    }
    if(moved||game.run.tow||game.run.ride){string(game,t);if(!winter)reins(walk,dt);moved=true}
    // The heap comes back to its shape like a cushion.
    if(D.busy>0){
      D.busy-=dt;D.vel=(D.vel||0)+((1-D.flat)*90-(D.vel||0)*9)*dt;D.flat+=D.vel*dt;if(D.wob>0)D.wob=max(0,D.wob-dt*2);const st=D.wob?.05*sin(t*40)*D.wob:0;D.flat+=st;heapUp();D.flat-=st;
      if(D.busy<=0){D.flat=1;D.vel=0;heapUp()}moved=true
    }else if(D.dent.length&&!game.run.ride){
      // With nobody near it, it closes again.
      let k=0;for(const o of D.dent){o.k*=exp(-dt*.12);k=max(k,o.k)}if((D.slow=(D.slow||0)+dt)>.25){D.slow=0;if(k<.012)D.dent.length=0;heapUp();moved=true}
    }
    // Snow and grass spray from both sides of it, all the way down.
    const r=game.run.ride;
    if(r&&r.phase==='ride'&&r.t>r.wait&&dt>0){
      const o=game.eyeNow(),fast=clamp(D.rush||0);D.due=(D.due||0)+dt*(lightDevice?26:58)*fast;
      while(D.due>1){D.due--;if(o.y>.12)continue;const side=random()<.5+.3*clamp(r.vu,-1,1)*-1?1:-1,w=r.v===2?.24:winter?.80:.56,back=-.1-.5*random(),c=cos(down),n=sin(down),v=2.4*fast,q=random()<(winter?.42:.16)?'puff':!winter&&random()<.22?'seedling':any(),sx=c*side*w+n*back,sz=-n*side*w+c*back;
        toss(q,o.x+sx,.04,o.z+sz,n*v+c*side*(.7+random()),q==='puff'?.5:.7+1.3*random(),c*v-n*side*(.7+random()),q==='puff'?(winter?.27:.19):q==='seedling'?.085:size(q),q==='seedling'?1.8:.62,0)}
    }
    if(!winter)hats(game);
    if((live>0||worn>0)&&camera)drift(dt,camera);else if(air.visible)air.visible=false;
    if(moved){position.needsUpdate=normal.needsUpdate=color.needsUpdate=true}
  }

  // ---- What flies: snow and lumps of it, or blades of grass, straw and dandelion fluff. One mesh of
  // small cards that look at the lens. It is only drawn while something is in the air.
  const M=lightDevice?100:190,HATS=winter?0:24,all=M+HATS,bits=[];for(let i=0;i<M;i++)bits.push({on:false,x:0,y:0,z:0,vx:0,vy:0,vz:0,r:0,a:0,s:0,age:0,life:1,wait:0,kind:'flake',drag:1,fall:6,grow:0,see:1});
  const LP=new Float32Array(all*12),LU=new Float32Array(all*8),LC=new Float32Array(all*16),LI=new Uint16Array(all*6);for(let i=0;i<all;i++)LI.set([i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3],i*6);
  const loose=new T.BufferGeometry(),lp=new T.BufferAttribute(LP,3).setUsage(T.DynamicDrawUsage),lu=new T.BufferAttribute(LU,2).setUsage(T.DynamicDrawUsage),lc=new T.BufferAttribute(LC,4).setUsage(T.DynamicDrawUsage);
  loose.setAttribute('position',lp);loose.setAttribute('uv',lu);loose.setAttribute('color',lc);loose.setIndex(new T.BufferAttribute(LI,1));
  const lmat=new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,depthWrite:false}),air=new T.Mesh(loose,lmat);air.name='SledLoose';air.frustumCulled=false;air.visible=false;air.renderOrder=4;root.add(air);
  let next=0,live=0;const uvBox={};for(const n in spots)uvBox[n]=[...uvOf(n,0,0,[0,0]),...uvOf(n,1,1,[0,0])];
  // `y` counts from the ground below it.
  function toss(kind,x,y,z,vx,vy,vz,r,life=1,wait=0){
    const b=bits[next];next=(next+1)%M;live=max(live,wait+life+.05);b.on=true;b.kind=kind;b.x=x;b.y=y+heightAt(x,z);b.z=z;b.vx=vx;b.vy=vy;b.vz=vz;b.r=r*(.75+.5*random());const seed1=kind==='seedling';b.a=seed1?(random()-.5)*1.1:random()*tau;b.s=(random()-.5)*(kind==='puff'?1.2:seed1?1.4:12);b.age=0;b.life=life;b.wait=wait;
    const soft=kind==='puff',fluff=kind==='seedling';b.drag=soft?3.4:fluff?1.5:.5;b.fall=soft?.7:fluff?.5:6.4;b.grow=soft?1.3:0;b.see=soft?winter?.85:.5:1
  }
  const grains=winter?['flake','lump','flake','lump']:['straw','blade','petal','blade'],any=()=>grains[floor(random()*4)],size=k=>winter?k==='lump'?.058:.085:k==='petal'?.05:.10;
  // A crown of it all round, `out` how far, `up` how high.
  function crown(n,x,y,z,out,up,big=1,wait=0){for(let i=0;i<n;i++){const a=(i+random())/n*tau,v=out*(.45+.75*random()),k=any();toss(k,x+cos(a)*.12,y,z+sin(a)*.12,cos(a)*v,up*(.5+.7*random()),sin(a)*v,size(k)*big,.75+.5*random(),wait+random()*.05)}}
  function cloud(n,x,y,z,out,big=1,from=.15){for(let i=0;i<n;i++){const a=(i+random())/n*tau,v=out*(.4+.7*random());toss('puff',x+cos(a)*from,y+.1*random(),z+sin(a)*from,cos(a)*v,.5+.7*random(),sin(a)*v,.34*big,.75+.4*random(),random()*.06)}}
  // In summer it is hay: whoever has been in the heap wears a wig of it with a flower, and has some
  // of it on his back. Cards on his head, they go where it goes.
  const wigs=[],heads=['girl','dog','cat','red'],flowers={girl:'clover',dog:'daisy',cat:'clover',red:'daisy'},big1={girl:1.08,dog:1.12,cat:.84,red:.84};let worn=0;for(let i=0;i<HATS;i++)wigs.push({kind:'tuft',x:0,y:0,z:0,a:0,r:0,up:0,nx:0,ny:1,nz:0,turn:0});
  function put(at,kind,r,turn,side,up,ahead){
    if(worn>=HATS)return;const E=at.matrixWorld.elements,o=wigs[worn++],k=1/(hypot(E[4],E[5],E[6])||1);o.kind=kind;o.r=r;o.turn=turn;o.nx=E[4]*k;o.ny=E[5]*k;o.nz=E[6]*k;
    o.x=E[12]+(E[0]*side+E[4]*up+E[8]*ahead)*k;o.y=E[13]+(E[1]*side+E[5]*up+E[9]*ahead)*k;o.z=E[14]+(E[2]*side+E[6]*up+E[10]*ahead)*k
  }
  function hats(game){
    worn=0;
    for(const h of heads){
      const b=game.body(h),x=b&&b.fx;if(!x||!(x.hay>.03||x.straw>.03))continue;
      const m=h==='red'?models.red&&models.red():models[h],q=m&&m.points;if(!q||!q.crown||!m.root.visible)continue;
      const g=big1[h];
      if(x.hay>.03){const k=pow(min(1,x.hay),.45)*g;put(q.crown,'tuft',.125*k,.34,.02,.075*k,-.03);put(q.crown,'tuft',.145*k,-.22,0,.095*k,.0);put(q.crown,flowers[h],.052*k,.3,.075*k,.045*k,.075)}
      if(x.straw>.03&&q.back&&q.nape){const k=min(1,x.straw)*g;put(q.back,'straw',.085*k,.5,.02,.05,0);put(q.nape,'blade',.075*k,-.7,-.03,.04,0)}
    }
  }
  function card(n,kind,x,y,z,r,c0,s0,al,e){
    const c=c0*r,s1=s0*r,q=n*12,u=n*8,B=uvBox[kind],ax=e[0]*c+e[4]*s1,ay=e[1]*c+e[5]*s1,az=e[2]*c+e[6]*s1,bx=e[4]*c-e[0]*s1,by=e[5]*c-e[1]*s1,bz=e[6]*c-e[2]*s1;
    LP[q]=x-ax-bx;LP[q+1]=y-ay-by;LP[q+2]=z-az-bz;LP[q+3]=x+ax-bx;LP[q+4]=y+ay-by;LP[q+5]=z+az-bz;LP[q+6]=x+ax+bx;LP[q+7]=y+ay+by;LP[q+8]=z+az+bz;LP[q+9]=x-ax+bx;LP[q+10]=y-ay+by;LP[q+11]=z-az+bz;
    LU[u]=B[0];LU[u+1]=B[3];LU[u+2]=B[2];LU[u+3]=B[3];LU[u+4]=B[2];LU[u+5]=B[1];LU[u+6]=B[0];LU[u+7]=B[1];for(let i=n*16;i<n*16+16;i+=4){LC[i]=LC[i+1]=LC[i+2]=1;LC[i+3]=al}
  }
  function drift(dt,camera){
    live=max(0,live-dt);const e=camera.matrixWorld.elements;let n=0;
    // A wig stands up along the head below it, however that is turned to the lens.
    for(let i=0;i<worn;i++){const o=wigs[i],a=-(o.nx*e[0]+o.ny*e[1]+o.nz*e[2]),b=o.nx*e[4]+o.ny*e[5]+o.nz*e[6],w=atan2(a,b)+o.turn;card(n++,o.kind,o.x,o.y,o.z,o.r,cos(w),sin(w),1,e)}
    for(const b of bits){
      if(!b.on)continue;if(b.wait>0){b.wait-=dt;continue}b.age+=dt;if(b.age>=b.life){b.on=false;continue}
      const d=exp(-b.drag*dt);b.vx*=d;b.vz*=d;b.vy=b.vy*d-b.fall*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.a+=b.s*dt;const g=heightAt(b.x,b.z)+(b.kind==='puff'?b.r*(1+b.grow*b.age/b.life)*.80:.03);if(b.y<g){b.y=g;b.vx*=.5;b.vz*=.5;b.vy=0;b.s=0}
      const w=b.age/b.life;card(n++,b.kind,b.x,b.y,b.z,b.r*(1+b.grow*w)*min(1,b.age*16+.3),cos(b.a),sin(b.a),b.see*(1-w*w)*ease(.55,1.5,hypot(b.x-e[12],b.y-e[13],b.z-e[14])),e)
    }
    air.visible=n>0;if(n){loose.setDrawRange(0,n*6);lp.needsUpdate=lu.needsUpdate=lc.needsUpdate=true}
  }
  function dent(x,z,k){let o=D.dent.length<5?null:D.dent.shift();o=o||{};o.x=x;o.z=z;o.k=k;D.dent.push(o);D.busy=3}

  const voiceOf={girl:0,dog:1,cat:2,red:3};
  function event(what,d,k){
    const {x=0,y=.2,z=0}=d,who=d.who,own=who&&who===k.own(),box=!winter,v=voiceOf[who]||0;
    switch(what){
      case 'call':k.play('hup',d,.8);break;
      case 'hop':k.play('hup',d,.35);break;
      case 'sit':k.play('sled-sit',d,.9,{n:box?1:0});cloud(5,x,.05,z,.8,.7,1);break;
      case 'ready':break;
      case 'eager':case 'hurry':k.play('sled-sit',d,.35,{n:box?1:0});break;
      case 'off':k.play('sled-sit',d,.4,{n:1});break;
      case 'plop':k.play('plop',d,.8);k.play('sled-push',d,.5);cloud(5,x,.05,z,1,.8);crown(8,x,.05,z,1,1.4);break;
      case 'wiggle':k.play('sled-wiggle',d,.8);break;
      case 'gulp':k.play('sled-gulp',d,.8);break;
      case 'push':k.play('sled-push',d,1);cloud(7,x,.05,z,1,.9,1);crown(12,x,.05,z,1.3,1.6);break;
      case 'squeal':k.play('sled-whee',d,d.n?.7:1,{voice:v,n:d.n});break;
      case 'rush':k.play('sled-rush',d,1,{n:round(9*d.k)});D.rush=d.k;D.lean=d.lean;break;
      case 'lift':k.play('sled-lift',d,d.big?1:.5);crown(d.big?12:6,x,.05,z,1.2,1.2);break;
      case 'land':k.play('sled-land',d,d.big?1:.5);crown(d.big?18:8,x,.05,z,1.8,d.big?2.2:1.3);cloud(d.big?8:4,x,.05,z,1.2,1,d.v===2?.3:1);if(d.big&&k.glass&&winter&&k.loud(d)>.5)k.glass(.25);break;
      case 'crash':break;
      case 'up':k.play('sled-rope',d,.9);k.play('hup',d,.3);break;
      case 'bump':k.play('slide-shuh',d,.45);crown(8,x-d.nx*.2,.1,z-d.nz*.2,.8,1.2,.8);break;
      case 'film':film(d,k,x,y,z,who,v)
    }
  }
  function film(d,k,x,y,z,who,v){
    const {play}=k,hx=heap.x,hz=heap.z,puffs=winter?'snow':'leaves';
    switch(d.what){
      case 'crash':play('sled-crash',d,1);D.flat=.72;D.to=1;D.busy=9;crown(winter?26:34,hx-.1,.4,hz-.3,2.1,3.1,1.25);cloud(10,hx,.35,hz-.3,1.9,1.5);k.burst(puffs,hx,.5,hz,1.2);if(k.glass&&winter&&k.loud(d)>.4)k.glass(.45);break;
      case 'plop':play('plop',d,.7);crown(9,x,.25,z,1.1,1.8);cloud(3,x,.2,z,1,.9);break;
      case 'whump':play('slide-flump',d,.8);D.flat=min(D.flat,.86);D.busy=9;if(who){crown(14,x,.4,z,1.3,1.8,1.1);cloud(5,x,.4,z,1.1,1.1)}break;
      case 'stir':play('sled-stir',d,.9);D.wob=1;D.busy=9;break;
      case 'pop':play('sled-pop',d,1,{n:D.pops=(D.pops||0)+1&3});crown(13,x,y-.1,z,.9,2.1,1);cloud(3,x,y-.1,z,.8,.8);dent(x,z,.10);break;
      case 'tada':play('sled-tada',d,.9);k.hearts(x,y+.7,z);D.pops=0;break;
      case 'laugh':play('giggle',d,.75,{voice:v});break;
      case 'out':play('slide-hop',d,.7);crown(5,x,.1,z,.7,1.1,.8);break;
      case 'land':play('thump',d,.4);cloud(3,x,.05,z,.8,.7);break;
      case 'shake':if(who==='girl')play('slide-shuh',d,.5);else{play('brr',d,.8);play('flaps',d,.5)}for(let i=0;i<14;i++){const a=random()*tau,s=.8+random()*1.2,q=any();toss(q,x+cos(a)*.15,y+.1*random(),z+sin(a)*.15,cos(a)*s,.8+random()*1.4,sin(a)*s,size(q)*.8,.8,.12+i*.03)}break;
      case 'yell':play('sled-whee',d,.9,{voice:v});break;
      case 'belly':play('slide-flump',d,.9);crown(16,x,.05,z,1.6,1.7,1.1);cloud(6,x,.05,z,1.4,1);break;
      case 'glide':play('sled-glide',d,.9);for(let i=0;i<8;i++){const q=any();toss(q,x+(random()-.5)*.5,.05,z+(random()-.5)*.5,(random()-.5)*1.6,.9*random()+.4,(random()-.5)*1.6,size(q)*.8,.7,i*.05)}break;
      case 'blink':play('slide-blink',d,.8);break;
      case 'whirl':play('swoop',d,.7);break;
      case 'oof':play('oof',d,.6);crown(12,x,.05,z,1.4,1.6,1.1);cloud(6,x,.05,z,1.4,1.1);break;
      case 'hoop':play('sled-hoop',d,1);crown(12,x,.05,z,1.9,1.1);cloud(7,x,.05,z,1.9,1.1);k.burst('stars',x,.9,z,.8);break;
      case 'spin':play('sled-spin',d,.9);for(let i=0;i<26;i++){const a=i*.7,q=any();toss(q,x+cos(a)*.8,.05,z+sin(a)*.8,cos(a+1.2)*2,.7+random(),sin(a+1.2)*2,size(q),.8,i*.03)}break;
      case 'stop':play('sled-land',d,.6);cloud(5,x,.05,z,1.4,1);break;
      case 'dizzy':play('sled-dizzy',d,.9);break;
      case 'sit':play('thump',d,.5);crown(5,x,.05,z,.8,.9,.8);break;
      case 'lost':play('sled-lost',d,1);play('sled-lift',d,.6);crown(12,x,.05,z,1.6,1.9);break;
      case 'climb':play('sled-glide',d,.6);D.flat=min(D.flat,.93);D.busy=9;break;
      case 'boing':play('boing',d,.7);crown(9,x,y-.2,z,1.1,1.7);break;
      case 'roll':play('sled-roll',d,.9);break;
      case 'coin':play('sled-coin',d,1);break;
      case 'skid':play('sled-skid',d,1);for(let i=0;i<24;i++){const q=any();toss(q,x+(random()-.5)*.9,.05,z+(random()-.5)*.9,(heap.x-x)*.5+(random()-.5)*1.6,1.2+1.4*random(),(heap.z-z)*.5+(random()-.5)*1.6,size(q)*1.1,.9,i*.012)}break;
      case 'wave':cloud(8,x,.3,z,1.8,1.3);crown(18,x,.3,z,2.2,2.3,1.1);break;
      case 'wet':play('splat',d,.6);play('giggle',d,.6,{voice:0});if(k.glass&&winter&&k.loud(d)>.4)k.glass(.5);crown(16,x,.5,z,1.8,1.6)
    }
  }
  function clear(){for(const b of bits)b.on=false;live=worn=held=0;air.visible=false}
  return {root,update,event,clear,dispose(){geo.dispose();mat.dispose();map.dispose();loose.dispose();lmat.dispose()},cost:()=>({things:geo.index.count/3,loose:air.visible?loose.drawRange.count/3:0})}
}
