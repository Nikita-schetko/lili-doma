// What is painted in our stairwell: the pictures for the walls, the floor, the letter boxes and
// the lift. One block of 512×512 on the sheet of the front door in the yard (yard/door-parts.js)
// and on that of the flat (home-door-parts.js), so both halves of the house look the same. The
// light is not painted here, see stairs-parts.js.
import {seed} from './kit.js';
const {PI,sin,cos}=Math;
export const stairPlan=(x=0,y=0)=>[
  ['tiles',0,0,128,128],['oil',128,0,128,256],['lime',256,0,128,128],['slide',384,0,96,232],['call',480,0,32,80],
  ['board',0,128,128,96],['post',0,224,64,48],['stone',256,128,128,64],['cabin',256,192,128,128],['digits',0,272,252,42],
  ['padded',0,316,92,192],['window',96,316,156,192],['doormat',256,320,128,64],['glass',384,232,60,80]
].map(([id,a,b,w,h])=>[id,x+a,y+b,w,h]);
export const floors=9;
const oval=(c,x,y,a,b,f,t=0)=>{c.fillStyle=f;c.beginPath();c.ellipse(x,y,a,b,t,0,7);c.fill()};
const line=(c,f,w,...p)=>{c.strokeStyle=f;c.lineWidth=w;c.lineCap='round';c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()};
const speckle=(c,w,h,n,list,r,s)=>{const d=seed(s);for(let i=0;i<n;i++){c.fillStyle=list[i%list.length];c.fillRect(d()*w,d()*h,r*(.6+d()),r*(.6+d()))}};
// The faded blue-green that every stairwell here has, and the darker line above it.
const paint='#79aaa2',edge='#3f7772',lime='#e6e0d0';

// Outside, seen from the fourth floor: the crowns of the yard and the house across.
function outlook(c,w,h,winter){
  const g=c.createLinearGradient(0,0,0,h);
  for(const [t,k] of winter?[[0,'#b9d3ea'],[.6,'#f2f6fb'],[1,'#ffffff']]:[[0,'#8fcdf0'],[.6,'#e3f5f7'],[1,'#d9f0d0']])g.addColorStop(t,k);
  c.fillStyle=g;c.fillRect(0,0,w,h);const d=seed(41);
  if(!winter){oval(c,w*.76,h*.17,w*.1,w*.1,'#fff3b8');for(const [x,y,r] of [[.24,.2,.1],[.34,.17,.13],[.45,.21,.09]])oval(c,w*x,h*y,w*r,w*r*.6,'#ffffff')}
  // The house over there, with a few windows in which somebody is at home.
  c.fillStyle=winter?'#c9676a':'#c65a55';c.fillRect(w*.5,h*.3,w*.5,h*.6);c.fillStyle=winter?'#fff':'#e8ddd0';c.fillRect(w*.48,h*.285,w*.52,h*.025);
  for(let i=0;i<5;i++)for(let j=0;j<4;j++){c.fillStyle=(i*3+j*5)%7===1?'#ffdf8e':winter?'#5b7894':'#6f9fbe';c.fillRect(w*(.55+j*.115),h*(.345+i*.085),w*.07,h*.05)}
  for(let i=0;i<26;i++){
    const x=d()*w,y=h*(.74+.2*d()),r=w*(.08+.07*d());
    oval(c,x,y,r,r*.85,winter?['#8f9fb0','#a7b5c4','#9aa9b9'][i%3]:['#5ea552','#74b85c','#4c9450'][i%3]);
    if(winter)oval(c,x-r*.1,y-r*.35,r*.8,r*.45,'#fbfdff');else oval(c,x-r*.25,y-r*.3,r*.45,r*.3,'#8ccb6b')
  }
  if(winter)for(let i=0;i<34;i++)oval(c,d()*w,d()*h,1.6+d()*1.4,1.6+d()*1.4,'#ffffff')
}
// Seven strokes make every number of the lift.
const strokes=['1110111','0010010','1011101','1011011','0111010','1101011','1101111','1010010','1111111','1111011'];
function number(c,n,x,y,w,h,f){
  const t=h*.13,on=strokes[n];c.fillStyle=f;
  [[x+t*.6,y,w-t*1.2,t],[x,y+t*.6,t,h/2-t],[x+w-t,y+t*.6,t,h/2-t],[x+t*.6,y+h/2-t/2,w-t*1.2,t],[x,y+h/2+t*.4,t,h/2-t],[x+w-t,y+h/2+t*.4,t,h/2-t],[x+t*.6,y+h-t,w-t*1.2,t]].forEach((r,i)=>{if(on[i]==='1')c.fillRect(...r)})
}
export const stairArt={
  // Small tiles as in all our halls: brown and cream, one of them a little newer than the rest.
  tiles(c,w,h){
    c.fillStyle='#8c7a69';c.fillRect(0,0,w,h);const d=seed(5),n=4,s=w/n;
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      const k=(i+j)%2,v=d()*14-7,rgb=k?[226,206,172]:[158,98,68];c.fillStyle='rgb('+rgb.map(q=>Math.round(q+v)).join(',')+')';c.fillRect(i*s+1.1,j*s+1.1,s-2.2,s-2.2);
      c.fillStyle='#ffffff20';c.fillRect(i*s+1.1,j*s+1.1,s-2.2,2.4)
    }
    speckle(c,w,h,90,['#5d453522','#fff6e522'],2,8)
  },
  // Oil paint up to the shoulder with its dark line, over a skirting of brown. 1.5 m high.
  oil(c,w,h){
    c.fillStyle=paint;c.fillRect(0,0,w,h);const d=seed(12);
    for(let i=0;i<60;i++){const x=d()*w;c.fillStyle=i%2?'#ffffff12':'#1f4c4a10';c.fillRect(x,h*.05,1+d()*3,h*(.2+d()*.7))}
    // Rubbed by shoulders and by the wheels of prams.
    for(let i=0;i<7;i++)oval(c,d()*w,h*(.35+d()*.5),8+d()*16,2+d()*3,'#a9cdc433',d()-.5);
    c.fillStyle=edge;c.fillRect(0,h*.016,w,h*.022);c.fillStyle=lime;c.fillRect(0,0,w,h*.016);
    c.fillStyle='#74503c';c.fillRect(0,h*.93,w,h*.07);c.fillStyle='#8d6650';c.fillRect(0,h*.93,w,h*.01)
  },
  // Whitewash: a cloud here and there, and nothing that ends at the edge of the picture.
  lime(c,w,h){
    c.fillStyle=lime;c.fillRect(0,0,w,h);speckle(c,w,h,200,['#ffffff3c','#cfc6ae22','#d9cfb422'],2,17);const d=seed(3);
    for(let i=0;i<9;i++){const r=w*(.1+.1*d()),x=r+d()*(w-2*r),y=r+d()*(h-2*r),g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,i%2?'#ffffff30':'#c9bfa622');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
  },
  stone(c,w,h){
    c.fillStyle='#b9afa2';c.fillRect(0,0,w,h);speckle(c,w,h,420,['#e9e2d6','#8d8074','#d8c7ae','#746b63','#c9beb0'],2.6,23);
    // The painted nose of a step.
    c.fillStyle='#8a5b45';c.fillRect(0,0,w,h*.17);c.fillStyle='#a87660';c.fillRect(0,0,w,h*.04)
  },
  // One leaf of the lift: grey-brown, brushed, and low down what somebody of six has stuck on it.
  slide(c,w,h){
    const g=c.createLinearGradient(0,0,w,0);for(const [t,k] of [[0,'#8d8379'],[.18,'#b3a99d'],[.42,'#a1978b'],[.7,'#beb4a7'],[1,'#8a8076']])g.addColorStop(t,k);
    c.fillStyle=g;c.fillRect(0,0,w,h);const d=seed(31);for(let i=0;i<70;i++){c.fillStyle=i%2?'#ffffff14':'#4a403816';c.fillRect(d()*w,0,1,h)}
    c.fillStyle='#6e655c';c.fillRect(0,h*.955,w,h*.045);c.fillStyle='#d5ccc0';c.fillRect(0,h*.95,w,h*.006);
    // A heart, a star and a paw.
    const x=w*.3,y=h*.66,r=w*.085;c.fillStyle='#ef6a72';c.beginPath();c.moveTo(x,y+r*1.1);c.bezierCurveTo(x-r*2,y-r*.3,x-r*.9,y-r*1.5,x,y-r*.45);c.bezierCurveTo(x+r*.9,y-r*1.5,x+r*2,y-r*.3,x,y+r*1.1);c.fill();
    c.fillStyle='#ffd34f';c.beginPath();for(let i=0;i<10;i++){const a=i*PI/5-PI/2+.2,q=(i%2?.45:1)*w*.105;c.lineTo(w*.63+q*cos(a),h*.74+q*sin(a))}c.fill()
  },
  // The plate beside the lift: a round button with a red light, and the number once more.
  call(c,w,h){
    c.fillStyle='#d7dbdc';c.fillRect(0,0,w,h);c.strokeStyle='#8c9598';c.lineWidth=2;c.strokeRect(1,1,w-2,h-2);
    c.fillStyle='#2a2022';c.fillRect(w*.16,h*.08,w*.68,h*.36);
    oval(c,w/2,h*.7,w*.34,w*.34,'#ff5a44');oval(c,w/2,h*.7,w*.235,w*.235,'#f4efe6');oval(c,w/2,h*.7,w*.1,w*.1,'#ff5a44')
  },
  digits(c,w,h){c.fillStyle='#241a1b';c.fillRect(0,0,w,h);const s=w/floors;for(let i=0;i<floors;i++){number(c,8,i*s+s*.26,h*.14,s*.48,h*.72,'#4a2a24');number(c,i+1,i*s+s*.26,h*.14,s*.48,h*.72,'#ff8a4a')}},
  // The notice board. The biggest sheet is a child's: it looks for nobody, it says hello.
  board(c,w,h){
    c.fillStyle='#a9744c';c.fillRect(0,0,w,h);c.fillStyle='#d9b58b';c.fillRect(4,4,w-8,h-8);
    const sheet=(x,y,a,b,f,t)=>{c.save();c.translate(x+a/2,y+b/2);c.rotate(t);c.fillStyle='#6b4a3026';c.fillRect(-a/2+2,-b/2+2,a,b);c.fillStyle=f;c.fillRect(-a/2,-b/2,a,b);c.translate(-a/2,-b/2);return ()=>c.restore()};
    let end=sheet(9,10,48,58,'#ffffff',-.05);oval(c,24,37,13,11,'#f0a04c');for(const k of [-1,1]){c.fillStyle='#f0a04c';c.beginPath();c.moveTo(24+k*12,33);c.lineTo(24+k*11,18);c.lineTo(24+k*3,28);c.fill();oval(c,24+k*5,35,1.9,2.4,'#33302c')}
    oval(c,24,40,1.8,1.3,'#d9574f');line(c,'#f0a04c',5,[36,44],[42,36],[40,28]);oval(c,41,9,5,5,'#ffd34f');line(c,'#69b257',3,[4,53],[44,53]);end();
    end=sheet(66,9,34,30,'#fff6c4',.06);for(let i=0;i<4;i++)line(c,'#9b9484',1.6,[4,7+i*5.4],[29-(i%2)*7,7+i*5.4]);end();
    end=sheet(66,46,30,38,'#ffffff',-.04);for(let i=0;i<3;i++)line(c,'#8e96a0',1.6,[4,6+i*5],[25-(i%2)*6,6+i*5]);for(let i=0;i<5;i++){c.fillStyle=i===2?'#d9b58b':'#eef1f4';c.fillRect(1+i*5.8,24,4.8,13)}end();
    end=sheet(101,42,20,26,'#bfe3f2',.08);oval(c,10,12,5,4.4,'#5b8fb5');end();
    for(const [x,y,f] of [[33,13,'#e2574c'],[83,12,'#4f9f57'],[81,49,'#e2574c'],[111,45,'#3f8fb5']])oval(c,x,y,2.6,2.6,f)
  },
  // The front of a letter box: a slot, a little lock, three holes through which one peeps.
  post(c,w,h){
    c.fillStyle='#5c8fb0';c.fillRect(0,0,w,h);c.fillStyle='#7fb0cd';c.fillRect(0,0,w,3);c.fillRect(0,0,3,h);c.fillStyle='#3f6c8a';c.fillRect(0,h-3,w,3);c.fillRect(w-3,0,3,h);
    c.fillStyle='#24445a';c.fillRect(w*.16,h*.17,w*.68,h*.11);c.fillStyle='#f3efe2';c.fillRect(w*.36,h*.42,w*.28,h*.17);oval(c,w*.84,h*.55,3,3,'#d9dfe0');for(const k of [-1,0,1])oval(c,w*(.5+k*.12),h*.8,2.5,2.5,'#24445a')
  },
  // The boards of the cabin, three of them side by side, and a dark skirting.
  cabin(c,w,h){
    const d=seed(9);c.fillStyle='#dcae78';c.fillRect(0,0,w,h);for(let i=0;i<46;i++){c.fillStyle=i%2?'#c58f4e2c':'#f3d3a433';c.fillRect(d()*w,0,1+d()*4,h)}
    for(const x of [0,1/3,2/3,1]){c.fillStyle='#8f6236';c.fillRect(w*x-1.2,0,2.4,h);c.fillStyle='#f6dcb4';c.fillRect(w*x+1.4,0,1,h)}
    c.fillStyle='#8a7a6c';c.fillRect(0,h*.94,w,h*.06);c.fillStyle='#c9bfb2';c.fillRect(0,h*.935,w,2)
  },
  // The door of the neighbours: padded, with buttons, an eye and a handle.
  padded(c,w,h){
    c.fillStyle='#7d4a35';c.fillRect(0,0,w,h);c.fillStyle='#94593f';c.fillRect(5,5,w-10,h-10);
    const n=4,m=8,p=(i,j)=>[10+(w-20)*i/n,12+(h-24)*j/m];
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const [x,y]=p(i,j);if(i<n&&j<m){line(c,'#6d3f2d',1.6,[x,y],p(i+1,j+1));line(c,'#a86a4c',1,p(i+1,j),p(i,j+1))}oval(c,x,y,1.9,1.9,'#e0b26a')}
    oval(c,w/2,h*.3,4,4,'#e0b26a');oval(c,w/2,h*.3,2.2,2.2,'#2a1c18');c.fillStyle='#e8bd6c';c.fillRect(w*.8,h*.5,5,16);c.fillRect(w*.66,h*.525,16,4)
  },
  window(c,w,h,winter){
    outlook(c,w,h,winter);const f='#fdfaf0',s='#d5d2c6';
    c.fillStyle=f;c.fillRect(0,0,w,8);c.fillRect(0,h-9,w,9);c.fillRect(0,0,8,h);c.fillRect(w-8,0,8,h);c.fillRect(w*.62,0,9,h);c.fillRect(0,h*.27,w*.64,7);
    c.fillStyle=s;c.fillRect(8,8,w-16,2);c.fillRect(8,8,2,h-16);c.fillRect(w*.62+9,8,2,h-16);
    c.fillStyle='#ffffff4a';for(const [x,k] of [[.12,.1],[.27,.03],[.75,.07]]){c.beginPath();c.moveTo(w*x,h-9);c.lineTo(w*(x+k),h-9);c.lineTo(w*(x+k)+h*.16,h*.3);c.lineTo(w*x+h*.16,h*.3);c.fill()}
    if(winter){c.fillStyle='#ffffffd0';for(const [x,k] of [[8,1],[w-8,-1]]){c.beginPath();c.moveTo(x,h-9);c.lineTo(x+k*30,h-9);c.quadraticCurveTo(x+k*5,h-14,x,h-42);c.fill()}}
  },
  doormat(c,w,h){c.fillStyle='#6d7f58';c.fillRect(0,0,w,h);c.fillStyle='#8aa06c';c.fillRect(6,6,w-12,h-12);speckle(c,w,h,260,['#a8bd86','#5e7049'],2.2,14);for(const x of [.3,.5,.7])oval(c,w*x,h*.5,8,8,'#e9dfb8')},
  // The mirror in the lift: a pale glimpse of the stairwell in it.
  glass(c,w,h){
    const g=c.createLinearGradient(0,0,w*.4,h);g.addColorStop(0,'#dfeef0');g.addColorStop(1,'#a9c6c4');c.fillStyle=g;c.fillRect(0,0,w,h);
    c.fillStyle='#ffffff66';for(const [x,k] of [[.1,.16],[.36,.06],[.7,.12]]){c.beginPath();c.moveTo(w*x,h);c.lineTo(w*(x+k),h);c.lineTo(w*(x+k)+h*.3,0);c.lineTo(w*x+h*.3,0);c.fill()}
  }
};
