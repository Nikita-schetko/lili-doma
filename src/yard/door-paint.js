// What is painted on the front door and around it: the signs, the mat, the faces of those who
// are at home. In the way of the yard's own signs, see the arch in houses.js: enamel, a picture
// first, the word for those who can read. All of it goes onto one sheet, see `lay`.
import {stairArt} from '../stairs-paint.js';
const {PI,cos,sin}=Math;
const blue='#3f8fb5',green='#4f9f57',orange='#f0702f',red='#d2604c',ink='#3a4650',cream='#fff4dc';
const oval=(c,x,y,a,b,f,t=0)=>{c.fillStyle=f;c.beginPath();c.ellipse(x,y,a,b,t,0,7);c.fill()};
export function print(c,x,y,r,f=orange){
  oval(c,x,y+r*.35,r*.62,r*.5,f);for(const [a,b] of [[-.72,-.12],[-.27,-.6],[.27,-.6],[.72,-.12]])oval(c,x+a*r,y+b*r,r*.23,r*.3,f,a*.4)
}
function plate(c,w,h,color){
  c.fillStyle='#fdfefb';c.fillRect(0,0,w,h);c.strokeStyle=color;c.lineWidth=h*.05;c.strokeRect(h*.06,h*.06,w-h*.12,h-h*.12);
  for(const x of [h*.13,w-h*.13])for(const y of [h*.13,h-h*.13])oval(c,x,y,h*.022,h*.022,'#8b979d')
}
function word(c,text,x,y,size,most,f=ink){
  c.fillStyle=f;c.font='bold '+size+'px Arial,Helvetica,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y,most)
}
// A little house with a paw on it: `s` is as wide as its walls.
export function cabin(c,x,y,s){
  c.fillStyle='#a9483a';c.fillRect(x+s*.2,y-s*.72,s*.15,s*.3);
  c.fillStyle='#fff1d6';c.fillRect(x-s*.5,y-s*.34,s,s*.84);c.fillStyle='#ead3ab';c.fillRect(x-s*.5,y+s*.43,s,s*.07);
  c.fillStyle=red;c.beginPath();c.moveTo(x-s*.68,y-s*.24);c.lineTo(x,y-s*.88);c.lineTo(x+s*.68,y-s*.24);c.lineTo(x+s*.56,y-s*.12);c.lineTo(x,y-s*.64);c.lineTo(x-s*.56,y-s*.12);c.fill();
  c.fillStyle='#fff1d6';c.beginPath();c.moveTo(x-s*.5,y-s*.17);c.lineTo(x,y-s*.64);c.lineTo(x+s*.5,y-s*.17);c.lineTo(x+s*.5,y-s*.1);c.lineTo(x-s*.5,y-s*.1);c.fill();
  print(c,x,y+s*.08,s*.3)
}
export function tree(c,x,y,s,winter){
  c.fillStyle='#8a5a38';c.fillRect(x-s*.07,y+s*.28,s*.14,s*.24);
  for(let i=0;i<3;i++){
    const t=y-s*.55+i*s*.24,w=s*(.24+i*.11);c.fillStyle=['#4d9a58','#458f51','#3f8349'][i];c.beginPath();c.moveTo(x,t);c.lineTo(x-w,t+s*.42);c.lineTo(x+w,t+s*.42);c.fill();
    if(winter){c.fillStyle='#ffffff';c.beginPath();c.moveTo(x,t);c.lineTo(x-w*.45,t+s*.19);c.lineTo(x-w*.12,t+s*.14);c.lineTo(x+w*.15,t+s*.2);c.lineTo(x+w*.45,t+s*.19);c.fill()}
  }
}
export function arrow(c,x,y,r,f=blue){
  c.fillStyle=f;c.beginPath();c.moveTo(x-r,y-r*.3);c.lineTo(x+r*.1,y-r*.3);c.lineTo(x+r*.1,y-r*.85);c.lineTo(x+r*1.1,y);c.lineTo(x+r*.1,y+r*.85);c.lineTo(x+r*.1,y+r*.3);c.lineTo(x-r,y+r*.3);c.fill()
}
// Four round faces, seen from the yard: who is at home now.
const ring=(c,r,f)=>{oval(c,0,0,r,r,'#fffaf0');oval(c,0,0,r*.9,r*.9,f)};
const eyes=(c,r,dx,y,a,b,f)=>{for(const k of [-1,1]){oval(c,k*dx*r,y*r,a*r,b*r,f);oval(c,(k*dx+.03)*r,(y-.05)*r,a*r*.32,a*r*.32,'#fff')}};
const smile=(c,r,y,w,f='#5f3a30')=>{c.strokeStyle=f;c.lineWidth=r*.055;c.lineCap='round';c.beginPath();c.arc(0,y*r,w*r,.25,PI-.25);c.stroke()};
const ears=(c,r,f,inner)=>{for(const k of [-1,1]){c.fillStyle=f;c.beginPath();c.moveTo(k*r*.62,-r*.12);c.lineTo(k*r*.6,-r*.8);c.lineTo(k*r*.12,-r*.45);c.fill();c.fillStyle=inner;c.beginPath();c.moveTo(k*r*.53,-r*.3);c.lineTo(k*r*.53,-r*.64);c.lineTo(k*r*.27,-r*.45);c.fill()}};
const heads={
  girl(c,r){
    ring(c,r,'#ffe3b0');oval(c,0,r*.06,r*.68,r*.74,'#8b6a47');c.fillStyle='#8b6a47';c.fillRect(-r*.66,r*.05,r*1.32,r*.6);
    oval(c,0,r*.12,r*.47,r*.55,'#ffdcc3');
    c.fillStyle='#8b6a47';c.beginPath();c.moveTo(-r*.52,r*.1);c.quadraticCurveTo(-r*.42,-r*.38,r*.06,-r*.52);c.quadraticCurveTo(-r*.6,-r*.62,-r*.6,r*.1);c.fill();
    c.beginPath();c.moveTo(r*.52,r*.1);c.quadraticCurveTo(r*.42,-r*.34,-r*.02,-r*.52);c.quadraticCurveTo(r*.6,-r*.62,r*.6,r*.1);c.fill();
    eyes(c,r,.2,.08,.085,.1,'#5a4326');for(const k of [-1,1])oval(c,k*r*.32,r*.28,r*.09,r*.065,'#ffb0a3');smile(c,r,.25,.15,'#c9535c')
  },
  dog(c,r){
    ring(c,r,'#93e5d8');for(const k of [-1,1])oval(c,k*r*.56,r*.1,r*.2,r*.46,'#54495a',-k*.16);
    oval(c,0,r*.08,r*.47,r*.56,'#b9aeb6');for(const [x,y,q] of [[0,-.5,.27],[-.26,-.4,.22],[.26,-.4,.22],[-.12,-.62,.17],[.14,-.62,.17]])oval(c,x*r,y*r,q*r,q*r,'#d9d2d8');
    oval(c,0,r*.36,r*.3,r*.24,'#efe6e0');eyes(c,r,.2,-.02,.085,.1,'#342630');oval(c,0,r*.25,r*.11,r*.08,'#342630');oval(c,0,r*.53,r*.09,r*.1,'#ff8f9b');smile(c,r,.33,.13)
  },
  cat(c,r){
    ring(c,r,'#cfe6fb');ears(c,r,'#5f524f','#b08d84');oval(c,0,r*.1,r*.6,r*.52,'#f7ead6');oval(c,0,r*.18,r*.36,r*.36,'#8d7f7a');
    eyes(c,r,.24,.04,.11,.115,'#49aeea');for(const k of [-1,1])oval(c,k*r*.24,r*.05,r*.035,r*.08,'#20303c');oval(c,0,r*.24,r*.06,r*.045,'#3d2c2e');smile(c,r,.27,.1);whiskers(c,r)
  },
  red(c,r){
    ring(c,r,'#fbe0c0');ears(c,r,'#e58a35','#f8c79a');oval(c,0,r*.1,r*.6,r*.52,'#f19a45');
    c.strokeStyle='#c96d20';c.lineWidth=r*.07;c.lineCap='round';for(const x of [-.16,0,.16]){c.beginPath();c.moveTo(x*r,-r*.38);c.lineTo(x*r*.8,-r*.2);c.stroke()}for(const k of [-1,1])for(const y of [.12,.26]){c.beginPath();c.moveTo(k*r*.57,y*r);c.lineTo(k*r*.42,y*r+r*.02);c.stroke()}
    oval(c,0,r*.32,r*.26,r*.19,'#fff0dc');eyes(c,r,.24,.03,.105,.115,'#5fae54');for(const k of [-1,1])oval(c,k*r*.24,r*.04,r*.035,r*.08,'#1f2c1c');oval(c,0,r*.24,r*.055,r*.042,'#d9574f');smile(c,r,.27,.1);whiskers(c,r)
  }
};
function whiskers(c,r){c.strokeStyle='#fffdf6';c.lineWidth=r*.03;for(const k of [-1,1])for(const a of [-.06,.06]){c.beginPath();c.moveTo(k*r*.3,r*(.3+a*.5));c.lineTo(k*r*.72,r*(.27+a*2.2));c.stroke()}}

const art=Object.assign({
  // Four shoes would be too much: a word, two prints that walk towards it.
  sign(c,w,h){plate(c,w,h,blue);word(c,'Домой',w*.655,h*.53,h*.58,w*.6)},
  // The front of the little house on the sign, `cabin` in relief.
  paw(c,w,h){c.fillStyle='#fff1d6';c.fillRect(0,0,w,h);print(c,w*.5,h*.52,w*.36)},
  plankR(c,w,h){plate(c,w,h,blue);cabin(c,h*.72,h*.56,h*.62);word(c,'Домой',w*.527,h*.53,h*.46,w*.395);arrow(c,w-h*.54,h*.5,h*.27)},
  plankL(c,w,h){plate(c,w,h,blue);cabin(c,w-h*.72,h*.56,h*.62);word(c,'Домой',w*.473,h*.53,h*.46,w*.395);c.save();c.translate(h*.54,h*.5);c.scale(-1,1);arrow(c,0,0,h*.27);c.restore()},
  mat(c,w,h){
    c.fillStyle='#9c6b41';c.fillRect(0,0,w,h);c.fillStyle='#c08a58';c.fillRect(h*.07,h*.07,w-h*.14,h-h*.14);
    for(let i=0;i<900;i++){c.fillStyle=i%2?'#d9a87455':'#7d532f44';c.fillRect((i*37.7)%w,(i*i*.613)%h,2,1)}
    print(c,w*.5,h*.55,h*.3,'#6d4427');for(const x of [.15,.85])print(c,w*x,h*.56,h*.12,'#7a4e2d')
  },
  // The way out: a tree, a paw and the word. It hangs on the inside of the door in the flat.
  out(c,w,h,winter){plate(c,w,h,green);tree(c,w*.17,h*.5,h*.66,winter);print(c,w*.375,h*.53,h*.17);word(c,'Гулять!',w*.7,h*.53,h*.34,w*.44)}
},stairArt);
export const faces=['girl','dog','cat','red'];
// `plan.parts` says what is wanted, `size` how sharp: 1 or .5. Returns the canvas and where on it
// everything is, 0…1. `again(id,winter)` paints one of them anew.
export function lay(plan,size,winter){
  const W=plan.w,H=plan.h,can=document.createElement('canvas');can.width=W*size;can.height=H*size;
  const c=can.getContext('2d'),rects={};c.fillStyle='#fff';c.fillRect(0,0,can.width,can.height);
  function draw([id,x,y,w,h],winter){
    c.save();c.beginPath();c.rect(x*size,y*size,w*size,h*size);c.clip();c.translate(x*size,y*size);c.scale(size,size);
    if(heads[id]){c.fillStyle='#fffaf0';c.fillRect(0,0,w,h);c.translate(w/2,h/2);heads[id](c,w/2)}else if(art[id])art[id](c,w,h,winter);
    c.restore()
  }
  for(const p of plan.parts){
    const [id,x,y,w,h]=p;
    // Half a pixel stays free at the rim, or the neighbour would shine through from afar.
    rects[id]={x:(x+1)/W,y:(y+1)/H,w:(w-2)/W,h:(h-2)/H};draw(p,winter)
  }
  return {canvas:can,rects,again:(id,winter)=>plan.parts.forEach(p=>{if(p[0]===id)draw(p,winter)})}
}
