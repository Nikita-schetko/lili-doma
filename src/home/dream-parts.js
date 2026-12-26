import {dog,cat,girl} from './cinema-shows.js';
import {TALL,HX,TREAT,CLOCK,PILLOW,most,dozen} from './dream.js';

// How the dream looks, see dream.js: one canvas, a cloud whose inside is the sky he flies through. Only a 2d context comes
// in here. `dish(c,food,x,y,k,turn)` draws the good things.
export const DW=512,DH=400;
const {PI,sin,cos,min,max,floor}=Math,tau=PI*2,ink='#5f3a30',soft=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)},dice=(a,b=0)=>{const v=sin(a*127.1+b*311.7+7.3)*4375.85;return v-floor(v)};
const oval=(c,x,y,a,b,fill)=>{c.beginPath();c.ellipse(x,y,a,b,0,0,tau);if(fill){c.fillStyle=fill;c.fill()}};
// The picture lies inside the cloud: x 0…1 is 24…488, y 0 is near its lower edge.
const X=u=>24+u*464,Y=v=>345-v*464,edge=[[70,190,60],[120,110,72],[215,78,72],[315,76,74],[405,112,72],[448,198,58],[410,288,66],[310,322,68],[205,324,68],[108,286,66]];
const cloud=(c,grow,t)=>{c.beginPath();for(const [x,y,r] of edge){c.moveTo(x+r+grow,y);c.arc(x,y,r+grow+2*sin(t*1.6+x),0,tau)}c.rect(70,110,372,200);c.fill()};
const skies=[['#3a3f92','#b48be0','#ffd6ef'],['#ff9fc4','#ffd59a','#fff3c9'],['#1a1f5c','#3b6fc4','#8fe0ff']];
function sky(c,d,i){
  const s=skies[i],g=c.createLinearGradient(0,30,0,390);g.addColorStop(0,s[0]);g.addColorStop(.6,s[1]);g.addColorStop(1,s[2]);c.fillStyle=g;c.fillRect(0,0,DW,DH);
  for(let k=0;k<20;k++){const x=((dice(k)*560-d.far*70)%560+560)%560-24,y=20+dice(k,1)*250,r=1.5+1.6*dice(k,2)+.8*sin(d.t*3+k);oval(c,x,y,r,r,i===1?'#ffffffb0':'#fff')}
  if(i===2){oval(c,400,96,34,34,'#ffe9a0');oval(c,388,88,34,34,s[0])}
  if(i===1)for(let k=0;k<3;k++){const x=((k*230-d.far*120)%690+690)%690-90;for(const [j,q] of ['#ff6f91','#ffc94d','#6fd08a','#5fb8ff'].entries()){c.beginPath();c.arc(x,330,92-j*11,PI,tau);c.strokeStyle=q;c.lineWidth=11;c.stroke()}}
  // Soft hills of cloud, the near ones pass quicker.
  for(const [n,y,r,q,v] of [[7,356,54,'#ffffff80',150],[8,384,56,'#ffffffd8',330]])for(let k=0;k<n;k++){const w=n*86;oval(c,((k*86-d.far*v)%w+w)%w-50,y+8*dice(k,n),r,r*.62,q)}
}
function clock(c,x,y,k,t,near){
  c.save();c.translate(x+(near?2.5*sin(t*70):0),y);c.rotate(.16*sin(t*(near?46:9)));c.scale(k,k);c.lineWidth=4;c.strokeStyle=ink;c.lineJoin=c.lineCap='round';
  for(const s of [-1,1]){oval(c,s*15,-23,10,9,'#ffc62e');c.stroke();c.beginPath();c.moveTo(s*13,21);c.lineTo(s*19,30);c.stroke()}
  oval(c,0,0,25,25,'#ef4b4b');c.stroke();oval(c,0,1,18,18,'#fff6e2');c.stroke();
  // Cross eyebrows and a mouth that rings.
  c.lineWidth=3.4;c.beginPath();c.moveTo(-11,-8);c.lineTo(-3,-4);c.moveTo(11,-8);c.lineTo(3,-4);c.stroke();oval(c,-6,0,2.6,3.2,ink);oval(c,6,0,2.6,3.2,ink);oval(c,0,10,5,near?5:2.6,'#a8394d');
  c.lineWidth=3;c.strokeStyle='#fff';for(const s of [-1,1]){c.beginPath();c.arc(s*24,-22,9+3*sin(t*18),s>0?-1.1:PI-.5,s>0?.5:PI+1.1);c.stroke()}
  c.restore()
}
function pillow(c,x,y,t){c.save();c.translate(x,y);c.rotate(.2*sin(t*3));c.lineWidth=4;c.strokeStyle=ink;c.lineJoin='round';c.fillStyle='#bfe9ff';c.beginPath();c.moveTo(-24,-16);c.quadraticCurveTo(0,-10,24,-16);c.quadraticCurveTo(18,0,24,16);c.quadraticCurveTo(0,10,-24,16);c.quadraticCurveTo(-18,0,-24,-16);c.closePath();c.fill();c.stroke();c.restore();zed(c,x,y,15,'#2f6fc2')}
function zed(c,x,y,s,color,turn=0){c.save();c.translate(x,y);c.rotate(turn);c.lineJoin=c.lineCap='round';for(const [w,q] of [[s*.62,ink],[s*.34,color]]){c.lineWidth=w;c.strokeStyle=q;c.beginPath();c.moveTo(-s*.5,-s*.55);c.lineTo(s*.5,-s*.55);c.lineTo(-s*.5,s*.55);c.lineTo(s*.5,s*.55);c.stroke()}c.restore()}
// He himself, flat on the wind: a red cape behind him, a nightcap on his head.
function flier(c,h,x,y,k,d,lift){
  c.save();c.translate(x,y);c.rotate(-.42*d.v+(d.hurt<.8?.5*sin(d.hurt*26)*(1-d.hurt/.8):0));c.scale(k,k);const p=d.t*(lift?17:7),w=6*sin(d.t*13);
  c.lineWidth=4;c.strokeStyle=ink;c.lineJoin='round';c.fillStyle='#ef4b5e';c.beginPath();c.moveTo(12,-16);c.quadraticCurveTo(-30,-34+w,-74,-20-w);c.quadraticCurveTo(-60,-4,-72,10+w);c.quadraticCurveTo(-34,4,10,2);c.closePath();c.fill();c.stroke();
  if(h==='dog')dog(c,0,0,1,p,'#7b8094','#f1f3f8');else if(h==='girl'){c.rotate(.9);girl(c,6,4,.95,p,1,'#7fd3c4');c.rotate(-.9)}else cat(c,0,0,1.12,p,h==='red'?'#e69a45':'#d9d2dc',h==='red'?'#ffe9cc':'#fff');
  const [a,b,r]=h==='dog'?[26,-42,1]:h==='girl'?[36,-30,.9]:[28,-32,.86];c.translate(a,b);c.scale(r,r);c.rotate(-.35);c.fillStyle='#5fb8ff';c.beginPath();c.moveTo(-15,4);c.quadraticCurveTo(-10,-22,-34,-24+w);c.quadraticCurveTo(-4,-34,15,4);c.closePath();c.fill();c.stroke();oval(c,-34,-23+w,7,7,'#fff');c.stroke();c.fillStyle='#fff';c.beginPath();c.rect(-18,1,36,8);c.fill();c.stroke();
  c.restore()
}
// One sheet of my own dream. `pals`: who sleeps beside me flies along behind.
export function paintDream(c,d,h,pals,dish,food0){
  const t=d.t;c.save();c.clearRect(0,0,DW,DH);c.globalCompositeOperation='source-over';
  const shake=d.hurt<.5?9*(1-d.hurt/.5):0;c.translate(shake*sin(t*61),shake*cos(t*53));
  sky(c,d,d.sky);if(d.skyAt<.8){c.globalAlpha=1-soft(d.skyAt/.8);c.fillStyle='#fff';c.fillRect(-20,-20,DW+40,DH+40);c.globalAlpha=1}
  for(const q of d.items){
    const x=X(q.x),y=Y(q.y);
    if(q.gone){const u=q.gone/.45;c.globalAlpha=1-u;c.strokeStyle=q.kind===CLOCK?'#ffde5a':'#fff';c.lineWidth=5;for(let i=0;i<7;i++){const a=i*tau/7;c.beginPath();c.moveTo(x+cos(a)*(12+30*u),y+sin(a)*(12+30*u));c.lineTo(x+cos(a)*(18+44*u),y+sin(a)*(18+44*u));c.stroke()}c.globalAlpha=1;continue}
    if(q.kind===CLOCK)clock(c,x,y,.96,t+q.id,q.x<.62);else if(q.kind===PILLOW)pillow(c,x,y,t);else dish(c,q.food,x,y+4*sin(t*4+q.id),1.05,.18*sin(t*3+q.id))
  }
  pals.forEach((g,i)=>flier(c,g,X(HX)-58-44*i,Y(d.y)+20*sin(t*2.2+i*2)+(i?-34:40),.46,Object.assign({},d,{v:.4*cos(t*2.2+i*2),hurt:9}),false));
  if(d.up&&!d.over)for(let i=0;i<3;i++){const u=(t*2.6+i/3)%1;c.globalAlpha=.7*(1-u);oval(c,X(HX)-30-26*u,Y(d.y)+20+30*u,5+7*u,4+6*u,'#fff');c.globalAlpha=1}
  if(!(d.hurt<1.25&&floor(d.hurt*12)%2))flier(c,h,X(HX),Y(d.y),.86+.10*(d.ate<.2?sin(d.ate*PI/.2):0),d,d.up);
  // Its shape: whatever is not cloud goes, and a white rim comes round it.
  c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='destination-in';c.fillStyle='#000';cloud(c,-9,t);c.globalCompositeOperation='destination-over';c.fillStyle='#fff';cloud(c,0,t);c.fillStyle='#8a6f9e';cloud(c,5,t);
  c.globalCompositeOperation='source-over';
  // The Zs that are left, and how many good things: the pictures say it, the number is for whoever can read it.
  for(let i=0;i<most;i++){const on=i<d.z,fresh=i===d.z&&d.hurt<.7;c.globalAlpha=on?1:fresh?1-d.hurt/.7:.28;zed(c,150+i*36,60-i*6+(fresh?-40*d.hurt:0)+2*sin(t*2+i),18,on?'#fff':'#c9bfd6',.12*sin(t*2+i))}c.globalAlpha=1;
  dish(c,food0,300,54,.8,-.2);c.font='bold 40px "Arial Rounded MT Bold","Trebuchet MS",sans-serif';c.textAlign='left';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=9;c.strokeStyle=ink;const k=String(d.n);c.strokeText(k,328,56);c.fillStyle=d.record?'#ffd93d':'#fff';c.fillText(k,328,56);
  c.restore()
}
export const alarm=({tone})=>(t,g)=>{for(let i=0;i<9;i++){tone(t+i*.045,i%2?1568:1865,.04,.085*g,{type:'square',attack:.003});tone(t+i*.045,i%2?784:932,.04,.06*g,{type:'triangle',attack:.003})}};
