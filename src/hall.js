import * as THREE from 'three';
import {group, box, ball, cyl, torus, rod, solid} from './kit.js';

const right = Math.PI/2;
const wood=0xe6ab72, pale=0xf8c997, dark=0x423332, cream=0xffefda, gold=0xe5993a;
const leather = 0xa96235, iron = 0x564b4b;

function suitcase(p) {
  const b = group(p,.205,.523,-.008,-.18);
  box(b,0xbd6e35,0,.101,0,.405,.202,.266,.027);
  box(b,0x874320,0,.154,0,.41,.015,.27,.007);
  for (const i of [-1,1]) {
    box(b,leather,i*.116,.102,0,.032,.21,.272,.009);
    for(const j of [-1,1]) for (const k of [.037,.171]) {
      box(b,gold,i*.179,k,.111*j,.052,.061,.053,.015);
    }
    box(b,0xffd499,i*.116,.154,.142,.023,.036,.009);
    box(b,iron,i*.116,.15,.147,.008,.017,.002);
    box(b,gold,i*.054,.097,.14,.02,.025,.03,.005);
  }
  box(b,0x773e28,0,.097,.159,.129,.02,.021,.008);
  box(b,0xffe9ad,-.206,.095,0,.006,.055,.087);
}

function intercom(p) {
  const q=group(p,-.281,1.472,-.19);
  box(q,0xf3d9bf,0,0,.021,.131,.328,.04,.012);
  box(q,cream,0,0,.063,.076,.302,.039,.017);
  for(const s of [-1,1]) {
    box(q,cream,0,.121*s,.056,.094,.07,.085,.02);
    for(let i=0;i<3;i++) box(q,0xc1987a,0,.122*s+(i-1)*.01,.099,.045,.004,.002);
  }
  const cord = t=>[.034*Math.cos(t)+.005*Math.sin(34*t),-.15-.204*Math.sin(t),.048+.007*Math.cos(t*34)];
  for(let i=0;i<42;i++) rod(q,cream,cord(i*Math.PI/42),cord((i+1)*Math.PI/42),.006);
  for(const x of [.064,.267]) {
    ball(p,gold,x,1.531,-.178,.035,.061,.024);
    cyl(p,leather,x,1.504,-.141,.011,.011,.063).rotation.x=right;
    torus(p,0xd0ad82,x,1.474,-.108,.034,.005);
    if (x<.1) {
      for(const i of [-1,1]){
        const key=group(p,x,1.442,-.105); key.rotation.z=.29*i;
        torus(key,0xa69c89,0,-.014,0,.016,.005);
        box(key,0xc8c8b9,0,-.061,0,.012,.075,.011);
        box(key,0x9a9387,.011,-.088,0,.018,.012,.01);
      }
    } else {
      box(p,dark,x,1.389,-.106,.064,.116,.034,.016);
      box(p,0xb3ada3,x,1.309,-.106,.015,.068,.008);
      ball(p,iron,x,1.403,-.085,.015,.015,.004);
    }
  }
}

function niche(g) {
  const p=group(g,-1.049,0,1.387,right);
  box(p,0xd39259,0,1.266,-.221,.921,2.513,.048);
  for(const i of [-1,1]) box(p,wood,i*.48,1.267,0,.046,2.535,.516,.005);
  for(const y of [.066,.352,2.193,2.51]) box(p,pale,0,y,0,.92,.043,.512,.005);
  box(p,wood,0,.034,.189,.923,.066,.099);
  box(p,0xccab95,0,.447,.026,.913,.153,.463,.042);
  box(p,0xad8173,0,.438,.25,.863,.008,.012,.004);
  for(const x of [-.075,.075]){
    const shoe=group(p,x+.134,.089,.017,x*1.24);
    box(shoe,0xffecd6,0,.024,0,.117,.047,.238,.021);
    box(shoe,0xfcdabc,0,.069,.019,.107,.071,.193,.035);
    box(shoe,0xe8bfa3,0,.089,-.049,.117,.087,.129,.035);
    ball(shoe,0xac846d,0,.129,-.054,.041,.012,.048);
    for(let j=0;j<4;j++) rod(shoe,cream,[-.042,.129-j*.007,.003+j*.016],[.042,.131-j*.007,.004+j*.016],.005);
  }
  suitcase(p);
  intercom(p);
  solid(g,-1.049,1.387,.516,1.006,2.534);
}

// Tinted mirror panels. Static glints avoid expensive realtime reflection passes.
function mirrors(g) {
  const p=group(g,-1.044,0,-.795,right);
  box(p,wood,0,1.266,-.027,3.34,2.532,.446,.006);
  for(const y of [.049,2.506]) box(p,pale,0,y,0,3.346,.065,.534,.005);
  for (let j=-2;j<=2;j++) {
    const x=.664*j;
    box(p,iron,x,1.274,.22,.664,2.393,.048,.004);
    box(p,0xc4c4be,x,1.274,.242,.646,2.382,.01);
    const dx=x+(j%2===0 ? .274 : -.274);
    for(const y of [.937,1.24]) box(p,dark,dx,y,.282,.026,.02,.071);
    box(p,dark,dx,1.09,.319,.036,.374,.035,.009);
  }
  if (typeof document !== 'undefined') {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=512;
    const c=canvas.getContext('2d');
    const grad=c.createLinearGradient(0,0,4,512);
    for(const [t,color] of [[0,'#b5a99d'],[.32,'#ebd1be'],[.67,'#f8dcc1'],[.68,'#c0987a'],[1,'#dec0a3']]) grad.addColorStop(t,color);
    c.fillStyle=grad; c.fillRect(0,0,512,512);
    c.fillStyle='#fff8ef55'; c.strokeStyle='#725d5755'; c.lineWidth=3;
    c.fillRect(93,89,130,249); c.strokeRect(93,89,130,249);
    c.strokeStyle='#fffcf366'; c.strokeRect(87,83,142,261);
    c.fillStyle='#99775f80'; c.fillRect(110,216,25,5);
    c.fillStyle='#fff8ef72'; c.fillRect(297,69,197,269);
    c.fillStyle='#f7dbb09c'; c.fillRect(302,323,192,16);
    c.strokeStyle='#73442e3b'; c.lineWidth=2;
    for(let j=-8;j<=8;j++){
      c.beginPath(); c.moveTo(255+j*46,348); c.lineTo(255+j*97,512); c.stroke();
    }
    for(let j=0;j<5;j++) c.fillRect(0,350+j*28+j*j,512,2);
    c.rotate(.38);
    for(const x of [32,138,219,330,421,479,562]){
      c.fillStyle='#ffffff54'; c.fillRect(x,-224,19,830);
      c.fillStyle='#ffffff49'; c.fillRect(x+25,-224,6,830);
    }
    const map=new THREE.CanvasTexture(canvas); map.colorSpace=THREE.SRGBColorSpace;
    const face=new THREE.Mesh(new THREE.PlaneGeometry(3.304,2.382),new THREE.MeshBasicMaterial({map}));
    face.position.set(0,1.274,.25);p.add(face);
    for(let j=-2;j<2;j++) box(p,iron,.664*(j+.5),1.274,.253,.014,2.384,.008);
  }
  solid(g,-1.044,-.795,.532,3.346,2.539);
}

function chair(g) {
  const q=group(g,-.984,0,2.18,.21);
  const p=group(q,0,.171,0);
  p.rotation.z=right;
  const pear=0xbccb40;
  for(const i of [-1,1]) {
    for(const j of [-1,1]) box(p,pear,.142*i,.146,j*.136,.045,.29,.046,.007);
    box(p,pear,i*.142,.415,-.136,.045,.294,.044,.007);
    box(p,0x9da933,i*.142,.105,0,.028,.037,.261,.004);
  }
  box(p,0xcadb4c,0,.267,0,.34,.043,.326,.009);
  box(p,0xcadb4c,0,.533,-.136,.32,.066,.043,.007);
  box(p,0xb3c32d,0,.413,-.136,.304,.032,.033,.004);
  // Align the fallen chair to the left wall.
  p.position.x=.284;
  solid(g,-.984,2.151,.615,.371,.341);
}

function petCorner(g) {
  const p=group(g,.997,0,.243);
  const cocoa=0x915e49;
  box(p,cocoa,0,.065,0,.574,.129,.818,.061);
  box(p,0xefbd92,0,.122,0,.504,.119,.722,.059);
  for(let i=-1;i<=1;i++) for(let j=-2;j<=2;j++)
    ball(p,0xe7b58d,i*.118,.158,j*.118,.074,.025,.078);
  for(const i of [-1,1]){
    box(p,cocoa,.245*i,.164,0,.116,.187,.819,.057);
    box(p,0xb17b59,.242*i,.251,0,.068,.021,.734,.01);
    box(p,cocoa,0,.148,i*.351,.508,i===1?.117:.215,.126,.057);
  }
  solid(g,.997,.243,.606,.819,.256);
  const b=group(g,.996,0,.978,.036);
  for(const i of [-1,1]){
    for (const j of [-1,1]) box(b,iron,.21*i,.049,.101*j,.012,.098,.013);
    box(b,dark,0,.093,.101*i,.439,.013,.014);
    box(b,dark,i*.21,.093,0,.012,.013,.209);
    cyl(b,0x73acc1,i*.103,.107,0,.095,.08,.073,24);
    torus(b,0xb1dae8,i*.103,.145,0,.089,.009).rotation.x=right;
    cyl(b,i>0?0x529ac4:leather,i*.103,.143,0,.083,.083,.004,24);
    if (i<0) for(let j=0;j<11;j++) {
      const a=j*2.4, r=.019*Math.sqrt(j);
      ball(b,j%2?0x9e5429:0xd68949,-.103+Math.sin(a)*r,.149,Math.cos(a)*r,.015,.011,.014);
    }
  }
  solid(g,.996,.978,.444,.221,.154);
}

function boot(g,x,z,angle) {
  const q=group(g,x,0,z,angle);
  const p=group(q,0,.135,-.159);
  p.rotation.x=right;
  box(p,0x4c4648,0,.043,.018,.124,.047,.233,.021);
  box(p,0x63524c,0,.085,.024,.115,.074,.211,.036);
  cyl(p,0x67564c,0,.186,-.02,.078,.053,.227,16);
  torus(p,0x8a7361,0,.297,-.02,.076,.009).rotation.x=right;
  cyl(p,0x413437,0,.299,-.02,.068,.068,.005,16);
  for(let j=0;j<5;j++) box(p,0x302825,0,.019,.043*j-.074,.112,.007,.012);
  torus(p,0x917960,0,.263,-.02,.075,.005).rotation.x=right;
  solid(g,x,z,angle<-.2 ? .285 : .17,.299,.24);
}

// Upside down, its open side on the floor. Whoever wants to can wear it, see nook-carton.js, and
// so can everybody else find it: the walls are the box `carton` in the coordinates of the hall.
export const carton={x:.998,z:1.57,turn:.1,w:.36,h:.186,d:.40};
function packageToys(g) {
  const {x,z,turn,w,h,d}=carton,bag=group(g,x,0,z,turn),pale=0xe7aa60,brown=0xc78143,tape=0xf6d9a0;
  for(const i of [-1,1]) {
    box(bag,brown,i*(w/2-.004),h/2,0,.008,h,d);
    box(bag,pale,0,h/2,i*(d/2-.004),w-.016,h,.008);
    const paw=group(bag,i*(w/2+.0005),.088,0);paw.rotation.z=right;
    cyl(paw,0x8f5629,-.022,0,0,.042,.042,.002,11).scale.x=.034;
    for(let j=0;j<4;j++)cyl(paw,0x8f5629,.024+.014*(j%3?1:0),0,(j-1.5)*.03,.0145,.0145,.002,7);
    // The holes for the hands.
    box(bag,0x4a2c22,0,.098,i*(d/2+.0005),.176,.062,.002);
    box(bag,tape,0,.158,i*(d/2+.0008),.066,.055,.002);
  }
  box(bag,0xefb56c,0,h-.003,0,w,.007,d);
  box(bag,tape,0,h+.0012,0,.066,.002,d+.004);
  for(const i of [-1,1])box(bag,0xc98a4b,.09*i,h+.0008,0,.003,.0015,d*.96);
  solid(g,.998,1.575,.413,.449,.19);
  for(const [x,z,r] of [[.73,1.289,.045],[.67,1.469,.029],[.71,1.855,.037]]) {
    const scrap = new THREE.Mesh(new THREE.DodecahedronGeometry(r),new THREE.MeshStandardMaterial({color:0xe7b676,flatShading:true}));
    scrap.scale.set(1.31,.61,1);scrap.position.set(x,r*.54,z);
    g.add(scrap);
  }
  const rope=group(g,.95,0,1.885,-.23);
  rod(rope,0xffc348,[-.105,.028,0],[.105,.028,0],.016);
  for(const x of [-.102,.102]) {
    ball(rope,0xfab83a,x,.035,0,.036);
    for (let j=0;j<3;j++) torus(rope,0xffdc71,x,.035,0,.033,.005).rotation.y=j;
  }
}

export function hall(g) {
  mirrors(g);
  niche(g);
  chair(g);
  petCorner(g);
  boot(g,.989,-.419,-.715);
  boot(g,-.692,1.632,.038);
  packageToys(g);
  box(g,0x74615f,0,.009,2.264,1.062,.017,.565,.008);
  box(g,0xaa8c70,0,.018,2.264,.99,.004,.5);
  box(g,0x897266,0,.021,2.264,.953,.003,.463);
  for(let i=-4;i<=4;i++) box(g,0x76635e,0,.023,2.264+i*.048,.949,.002,.009);
}
