// What each hero sees who counts in «Прятки»: her own paws or hands before the eyes, for makeVeil() in
// ../paws-veil.js. Lili has hers there already.
const {PI,sin,cos}=Math;
// Two mittens of skin with four fingers, whose tips lie where the pads of a paw would be.
function hand(sleeve,stripe){return (c,W,H,tips)=>{
  const skin='#ffd9c4',shade='#f0ae98',line='#d98f7c';
  const root=[[176,560,60],[262,540,63],[372,540,63],[460,560,58]];
  c.lineCap=c.lineJoin='round';
  // The wrist goes into a knitted sleeve.
  const g=c.createLinearGradient(0,520,0,980);g.addColorStop(0,skin);g.addColorStop(1,'#f8c3ad');
  const finger=(x,y,X,Y,w)=>{
    c.strokeStyle=line;c.lineWidth=w*2+9;c.beginPath();c.moveTo(X,Y);c.quadraticCurveTo((x+X)/2+(x-X)*.12,(y+Y)/2,x,y);c.stroke();
    c.strokeStyle=skin;c.lineWidth=w*2;c.stroke();
    // Light on one side, a crease at each joint.
    c.strokeStyle='#fff0e6';c.globalAlpha=.55;c.lineWidth=w*.5;c.beginPath();c.moveTo(X-w*.42,Y-20);c.quadraticCurveTo((x+X)/2+(x-X)*.12-w*.42,(y+Y)/2,x-w*.4,y+8);c.stroke();c.globalAlpha=1
  };
  c.fillStyle=line;c.beginPath();c.moveTo(118,600);c.quadraticCurveTo(96,860,150,1010);c.lineTo(490,1010);c.quadraticCurveTo(548,850,520,600);c.closePath();c.fill();
  // The thumb lies across.
  finger(566,560,470,800,52);
  root.forEach(([X,Y,w],i)=>finger(tips[i][0],tips[i][1]-26,X,Y+60,w));
  c.fillStyle=g;c.beginPath();c.moveTo(124,585);c.quadraticCurveTo(320,520,514,585);c.quadraticCurveTo(540,850,484,1010);c.lineTo(156,1010);c.quadraticCurveTo(102,850,124,585);c.fill();
  c.strokeStyle=shade;c.lineWidth=7;c.globalAlpha=.75;
  for(const [a,b,d,e] of [[205,640,300,700],[330,650,455,640],[230,800,330,930]]){c.beginPath();c.moveTo(a,b);c.quadraticCurveTo((a+d)/2+18,(b+e)/2+34,d,e);c.stroke()}
  for(let i=0;i<4;i++){const [x,y]=tips[i];for(const k of [88,176]){const X=x+(root[i][0]-x)*k/290,Y=y+k;c.beginPath();c.moveTo(X-26,Y);c.quadraticCurveTo(X,Y+9,X+26,Y);c.stroke()}}
  c.globalAlpha=1;
  // Rosy finger tips.
  for(let i=0;i<4;i++){const [x,y]=tips[i],q=c.createRadialGradient(x,y-20,4,x,y-20,60);q.addColorStop(0,'rgba(255,150,140,.5)');q.addColorStop(1,'rgba(255,150,140,0)');c.fillStyle=q;c.fillRect(x-60,y-80,120,120)}
  // Ribs of the cuff.
  c.fillStyle=stripe;c.beginPath();c.moveTo(92,955);c.quadraticCurveTo(320,915,552,955);c.lineTo(575,H+10);c.lineTo(70,H+10);c.closePath();c.fill();
  c.strokeStyle=sleeve;c.lineWidth=19;for(let i=0;i<15;i++){const x=100+i*32.5;c.beginPath();c.moveTo(x+(320-x)*.03,948-16*sin(PI*i/14));c.lineTo(x-(320-x)*.05,H+10);c.stroke()}
}}
export const looks=winter=>({
  girl:{paint:winter?hand('#7fb9b5','#a5d6d3'):hand('#8fbf6a','#b7dc93')},
  cat:{under:'#5e5a62',wool:'#827a77',tones:['#827a77','#a89f98','#cfc3b7','#f2e4d4','#fff4e4'],edge:'#8d5a5c',pad:['#ffc4bd','#ef9a98','#cf7577'],shine:'#fff0ee'},
  red:{under:'#a94c1b',wool:'#c8682a',tones:['#c8682a','#e68a3a','#f0a14e','#fbc27e','#fff0da'],edge:'#9c4c40',pad:['#ffc0b0','#f0968a','#c9685f'],shine:'#fff0ea'}
});
