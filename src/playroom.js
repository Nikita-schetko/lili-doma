import {armchair} from './armchair.js';
import {bunk} from './bunk.js';
import * as THREE from 'three';
import {group, box, ball, cyl, torus, rod, plant, rug, solid} from './kit.js';

const half = Math.PI/2;
const ivory=0xfff3dc, milk=0xfff9ee, trim=0xe1c8a5, wood=0xd6a061, caramel=0xb7763f;
const rose=0xf46c83, cherry=0xc84f62, amber=0xffc64a, petrol=0x529da5, blue=0x85b7d0;
const grape=0x9e7abd, ink=0x473039, sage=0x99bd7b;
const crayons=[cherry,amber,petrol,rose,blue,caramel,sage,grape];

function extrude(g, points, depth,c,x,y,z) {
  const shape = new THREE.Shape();
  points.forEach(([a,b],i)=>i===0?shape.moveTo(a,b):shape.lineTo(a,b));
  shape.closePath();
  const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false});
  const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:c}));
  mesh.position.set(x,y,z);
  g.add(mesh);
  return mesh;
}

function flower(g,x,y,z,r,c) {
  for(let i=0;i<5;i++){
    const a=i*Math.PI*.4;
    ball(g,c,x+Math.cos(a)*r*.56,y+Math.sin(a)*r*.56,z,r*.44,r*.44,r*.13);
  }
  ball(g,amber,x,y,z+r*.08,r*.33,r*.33,r*.21);
}

function roof(g,width,rise,depth,y,z,c,edging) {
  const w=width/2;
  extrude(g,[[-w,0],[w,0],[0,rise]],depth,c,0,y,z-depth/2);
  const t=Math.min(.047,width*.043);
  for (const dir of [-1,1]) {
    box(g,edging,dir*w/2,y+rise/2,z,Math.hypot(w,rise)+t*1.38,t,depth+t*1.63,t*.15).rotation.z=-dir*Math.atan2(rise,w);
  }
}

function archedWindow(g,x,y,z,r,colour) {
  const points=[[-r,-r],[r,-r]];
  for(let i=0;i<=12;i++)points.push([Math.cos(i*Math.PI/12)*r,Math.sin(i*Math.PI/12)*r]);
  extrude(g,points,.006,colour,x,y,z);
  box(g,ivory,x,y,z+.009,r*2.05,r*.165,.013);
  box(g,ivory,x,y,z+.009,r*.155,r*2.02,.013);
  box(g,trim,x,y-r,z+.009,r*2.09,r*.127,.017);
}

function horse(g) {
  // Small painted rocking horse hanging from both wardrobe knobs.
  rod(g,caramel,[-.055,1.025,.605],[-.082,.792,.633],.004);
  rod(g,caramel,[.055,1.025,.605],[.076,.778,.633],.004);
  const h=group(g,0,.746,.63,-.06);
  h.rotation.z=.098;
  const outline=[[-.109,-.034],[-.121,.014],[-.144,.004],[-.126,.052],[-.052,.047],
    [.019,.04],[.034,.101],[.069,.125],[.088,.111],[.124,.083],[.124,.062],
    [.099,.051],[.071,.062],[.068,.006],[.098,-.046],[.074,-.057],[.028,-.012],
    [-.047,-.012],[-.071,-.055],[-.092,-.049],[-.081,-.016]];
  extrude(h,outline,.022,wood,0,0,-.01);
  ball(h,ink,.078,.092,.014,.006,.006,.004);
  box(h,0xe6624e,-.018,.04,.012,.076,.024,.014,.006);
  ball(h,petrol,-.022,.013,.013,.022,.021,.004);
  for(let i=-3;i<=3;i++){
    const a=i*.123;
    const v=t=>[.34*Math.sin(t),.262-.34*Math.cos(t),.004];
    rod(h,caramel,v(a-.062),v(a+.062),.012);
  }
}

function wardrobe(g) {
  // Front of the cupboard faces toward the centre of the room (+X).
  const f=group(g,-1.874,0,.092,half);
  box(f,trim,0,.975,.264,1.032,1.893,.527,.02);
  box(f,ivory,0,.083,.291,1.069,.14,.588,.012);
  box(f,ivory,0,1.915,.291,1.072,.068,.585,.012);
  box(f,milk,0,.17,.562,.992,.103,.048,.009);
  ball(f,trim,0,.17,.591,.023);
  for(const dir of [-1,1]) {
    const x=dir*.259;
    box(f,ivory,x,1.048,.545,.511,1.645,.061,.011);
    for(const t of [-.219,.219])box(f,milk,x+t,1.05,.578,.062,1.622,.023,.005);
    for(const y of [.271,1.031,1.824])box(f,milk,x,y,.58,.404,.063,.018,.005);
    ball(f,0xc49d79,dir*.058,1.034,.601,.033);
    ball(f,milk,dir*.058,1.034,.62,.039,.039,.029);
  }
  roof(f,1.087,.437,.51,1.944,.3,ivory,milk);
  archedWindow(f,0,2.08,.557,.107,0x8b6b53);
  horse(f);
  solid(g,-1.57,.092,.608,1.055,2.39);
}

function storage(g) {
  // Woven basket and small floral lidded box on the low shelf.
  box(g,caramel,.469,.288,.205,.251,.205,.285,.013);
  for(let i=0;i<6;i++)box(g,wood,.469,.211+i*.034,.206,.262,.018,.29,.004);
  for(const x of [.4,.48,.542])box(g,0xba7b43,x,.288,.352,.01,.197,.01);
  box(g,0xf8ddbb,.467,.284,.443,.267,.192,.188,.007);
  box(g,trim,.467,.393,.443,.283,.036,.203,.007);
  box(g,ivory,.467,.406,.443,.285,.017,.212,.006);
  for(let i=0;i<4;i++)flower(g,.373+i*.061,.279+(i%2-.5)*.062,.538,.022,i%2?rose:0xf6926d);
}

function readingLamp(f) {
  const b=group(f,.438,.757,.185,.18);
  cyl(b,0xad4a52,0,.013,0,.105,.105,.026,24);
  cyl(b,rose,0,.032,0,.076,.108,.018,24);
  const p0=[0,.04,0],p1=[.071,.312,0],p2=[-.16,.464,0];
  for(const t of [-.013,.013]){
    rod(b,cherry,[t,.04,0],[.071+t,.312,0],.008);
    rod(b,rose,[.071,.312+t,0],[-.16,.464+t,0],.0085);
  }
  for(const p of [p0,p1,p2]){
    ball(b,cherry,...p,.024);
    ball(b,0xf9c3b6,p[0],p[1],.023,.009);
  }
  const shade=group(b,-.195,.433,0,0);
  shade.rotation.z=-.465;
  cyl(shade,cherry,0,.052,0,.037,.049,.104);
  cyl(shade,rose,0,-.042,0,.053,.103,.103,24);
  cyl(shade,0xffd17f,0,-.095,0,.099,.099,.004,24);
  ball(shade,0xfff4ba,0,-.099,0,.047,.029,.047);
}

function desktop(f) {
  const b=group(f,.048,.763,.459,-.238);
  box(b,0xaa704e,0,.001,0,.39,.012,.233,.003);
  for (const d of [-1,1]){
    const t=group(b,d*.095,.01,0);
    t.rotation.z=d*.024;
    box(t,milk,0,.007,0,.187,.015,.224,.004);
    const print=group(t,0,.017,0);
    print.rotation.x=-half;
    flower(print,0,.026,.001,.043,d>0?rose:amber);
    box(print,sage,0,-.047,0,.006,.075,.002);
    ball(print,0x79b176,.017,-.044,.001,.024,.009,.002).rotation.z=.5;
  }
  const jar=group(f,.166,.762,.146);
  cyl(jar,0xfbe3ad,0,.063,0,.058,.046,.125,16);
  cyl(jar,caramel,0,.125,0,.053,.053,.003,16);
  torus(jar,0xebbb7b,0,.125,0,.056,.004).rotation.x=half;
  for(const x of [-.029,.002,.029])ball(jar,rose,x,.065,.052-x*x*11,.008,.008,.005);
  crayons.forEach((c,i)=>{
    const r=group(jar,0,.106,0,i*2.4);
    const tip=[.043+(i%3)*.008,.121+(i%4)*.011,0];
    rod(r,c,[.013,0,0],tip,.0075);
    cyl(r,wood,tip[0]+.002,tip[1]+.009,0,.002,.007,.02,8).rotation.z=-.31;
  });
  for(let i=0;i<3;i++){
    const p=group(f,-.29,.771,.376+.047*i,.16-.2*i);
    rod(p,[blue,rose,amber][i],[-.068,0,0],[.068,0,0],.01);
    rod(p,milk,[.037,0,0],[.054,0,0],.0105);
  }
  plant(f,-.269,.765,.147,.647,0xc3d6ac,true);
}


function chair(g) {
  const c=group(g,-.996,0,-1.357,half);
  for (const x of [-.206,.206]){
    box(c,ivory,x,.059,.031,.047,.079,.503,.013);
    rod(c,ivory,[x,.063,.242],[x,.796,-.124],.028);
    box(c,ivory,x,.469,.129,.043,.951,.077,.009).rotation.x=.349;
    for(let i=0;i<5;i++)
      cyl(c,0xb29170,x+Math.sign(x)*.023,.278+i*.078,.061+i*.029,.008,.008,.005,8).rotation.z=half;
  }
  box(c,ivory,0,.183,-.054,.417,.042,.201,.01);
  box(c,ivory,0,.484,.023,.432,.049,.36,.018);
  box(c,ivory,0,.83,.251,.428,.196,.039,.017).rotation.x=.287;
  // Draped raspberry cardigan: unequal sleeves, lower band and two folds.
  const j=group(c,.058,.928,.276,-.025);
  box(j,rose,0,-.17,.014,.266,.396,.078,.038).rotation.x=.216;
  box(j,cherry,0,-.348,-.024,.272,.042,.076,.013).rotation.x=.216;
  for(const d of [-1,1]){
    const sleeve=group(j,d*.123,-.154,.042,d*.14);
    sleeve.rotation.z=d*.108;
    box(sleeve,0xe64b6a,0,0,0,.099,.407,.087,.04);
    box(sleeve,cherry,0,-.189,0,.096,.046,.085,.014);
    rod(j,0xd04c62,[d*.056,-.031,.083],[d*.059,-.303,.03],.004);
  }
  solid(g,-.996,-1.357,.565,.503,.95);
}

function desk(g) {
  const f=group(g,-1.878,0,-1.357,half);
  box(f,ivory,0,.725,.313,1.374,.063,.625,.014);
  box(f,milk,0,.753,.313,1.37,.018,.619,.006);
  for(const x of [-.641,.641])for(const z of [.052,.561])
    box(f,ivory,x,.355,z,.054,.71,.051,.005);
  box(f,trim,0,.616,.053,1.283,.181,.048);
  box(f,ivory,0,.639,.52,1.29,.113,.063,.006);
  box(f,ivory,.304,.421,.304,.028,.545,.529);
  box(f,ivory,.479,.158,.304,.341,.038,.531,.006);
  box(f,trim,.467,.576,.297,.33,.201,.539);
  box(f,ivory,.465,.572,.576,.299,.163,.034,.007);
  ball(f,0xc4a377,.461,.573,.595,.018);
  ball(f,milk,.461,.573,.61,.024);
  storage(f);readingLamp(f);desktop(f);
  solid(g,-1.564,-1.357,.63,1.381,.763);
  chair(g);
}

function bookcase(g) {
  // The visible end is solid. Books face the desk, never the doorway.
  const shelf=group(g,1.855,0,-1.94,-half);
  shelf.scale.set(1.435,1,1.40);
  box(shelf,0xdbc098,0,1.071,.018,.844,2.142,.036);
  for(const dir of [-1,1])box(shelf,ivory,dir*.419,1.083,.177,.033,2.166,.357,.007);
  for(let i=0;i<=6;i++){
    box(shelf,ivory,0,.077+i*.346,.179,.85,.033,.363,.005);
    if(i===6)continue;
    const base=.094+i*.346;
    if(i===2){
      for(const dir of [-1,1]){
        box(shelf,dir===1?0xf1c29e:0x9ac4ac,dir*.2,base+.094,.184,.342,.182,.284,.012);
        box(shelf,dir===1?0xe4988c:0x789f94,dir*.2,base+.183,.184,.353,.024,.289,.004);
        box(shelf,milk,dir*.2,base+.103,.33,.11,.052,.009,.003);
        box(shelf,trim,dir*.2,base+.103,.336,.067,.006,.003);
      }
      continue;
    }
    for(let j=0;j<(i===3?5:9);j++){
      const h=.18+(i*37+j*61)%102*.001;
      const b=group(shelf,-.349+j*.074,base,.204);
      if(j>6)b.rotation.z=-.265;
      const col=crayons[(j*5+2*i)%crayons.length];
      box(b,col,0,h/2,0,.06,h,.202);
      box(b,0xffeac7,0,h-.001,0,.052,.005,.186);
      box(b,trim,0,.032,.102,.051,.011,.003);
      box(b,ivory,0,h-.043,.102,.048,.016,.003);
    }
    if(i===3){
      const f=group(shelf,.186,base,.246);
      box(f,ivory,0,.078,0,.135,.156,.121);
      roof(f,.146,.096,.127,.154,0,ivory,trim);
      archedWindow(f,0,.087,.062,.036,0xffb251);
    }
  }
  solid(g,1.60,-1.94,.51,1.25,2.168);
}

function beadEyes(g,y,z,width,r) {
  for(const d of [-1,1]){
    ball(g,ink,d*width,y,z,r,r*1.175,r*.76);
    ball(g,milk,d*width-r*.245,y+.33*r,z+r*.674,r*.293);
  }
}

function rabbit(g) {
  const t=group(g,-.078,.546,.017,-.39);
  t.rotation.z=.114;
  ball(t,ivory,0,-.033,.002,.089,.116,.075);
  ball(t,ivory,0,.071,.009,.096,.094,.089);
  for(const dir of [-1,1]){
    const ear=group(t,dir*.07,.122,.01,0);
    ear.rotation.z=dir*.962;
    ball(ear,ivory,-dir*.051,.081,0,.032,.094,.032);
    ball(ear,0xffc1b0,-dir*.051,.082,.02,.019,.073,.02);
  }
  beadEyes(t,.075,.093,.037,.0075);
  ball(t,0xa05646,0,.056,.1,.011,.008,.006);
}

function teddy(g) {
  const t=group(g,.082,.639,-.067,-.511);
  t.rotation.z=-.218;
  ball(t,wood,0,-.076,0,.1,.137,.086);
  ball(t,0xeab069,0,.04,0,.105,.099,.089);
  for(const dir of [-1,1]) {
    ball(t,wood,dir*.086,.117,.003,.042,.04,.027);
    ball(t,0xc28959,dir*.086,.117,.025,.027,.027,.009);
  }
  beadEyes(t,.038,.082,.036,.008);
  ball(t,0xffd697,0,.008,.078,.046,.035,.02);
  ball(t,0x613d32,0,.015,.099,.017,.012,.011);
}

function octopus(g) {
  const t=group(g,.037,.454,.158,-.419);
  ball(t,grape,.012,.094,.004,.115,.111,.103);
  for(let i=0;i<5;i++){
    const arm=group(t,-.007,.025,.003,-1.25+i*.557);
    const end=i%2===1?-.092:-.149;
    ball(arm,grape,0,.015,.083,.033,.031,.099).rotation.x=.025;
    rod(arm,grape,[0,.015,.155],[0,end,.165],.03);
    ball(arm,grape,0,end,.166,.03,.04,.03);
    for(let j=0;j<3;j++){
      ball(arm,0xd6a5d3,0,end+.022+j*.028,.194,.011,.012,.006);
    }
  }
  beadEyes(t,.092,.106,.043,.011);
  for(const d of [-1,1]){
    ball(t,0xe690b4,d*.068,.072,.088,.017,.009,.007);
    rod(t,ink,[0,.057,.102],[d*.014,.065,.104],.0036);
  }
}

function basket(g) {
  const t=group(g,1.53,.016,-.967);
  cyl(t,0xe7cfaf,0,.223,0,.266,.226,.438,40);
  // Chevron fabric follows the actual taper, so the weave meets at the seam.
  const vertices=[];
  for(let j=0;j<3;j++){
    function v(i,offset){
      const h=.046+j*.125+offset+(i%2)*.055;
      const a=i*Math.PI/10;
      const r=.228+h*.0913;
      return [Math.sin(a)*r,h,Math.cos(a)*r];
    }
    for(let i=0;i<20;i++){
      vertices.push(...v(i,0),...v(i+1,0),...v(i,.062),...v(i,.062),...v(i+1,0),...v(i+1,.062));
    }
  }
  const chevron=new THREE.BufferGeometry();
  chevron.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  chevron.computeVertexNormals();
  t.add(new THREE.Mesh(chevron,new THREE.MeshLambertMaterial({color:0x493b44})));
  torus(t,0xa98166,0,.443,0,.262,.012).rotation.x=half;
  cyl(t,0x766054,0,.437,0,.248,.248,.009,32);
  rabbit(t); teddy(t); octopus(t);
  const star=group(t,-.172,.479,.114,-.715);
  const pts=[];
  for(let i=0;i<10;i++){
    const angle=i*Math.PI/5+half, r=i%2===0?.091:.056;
    pts.push([r*Math.cos(angle),r*Math.sin(angle)]);
  }
  extrude(star,pts,.054,amber,0,0,-.021);
  beadEyes(star,.006,.036,.019,.0064);
  solid(g,1.53,-.967,.55,.565,.809);
}

function dollhouse(g) {
  const h=group(g,-1.61,.016,.93,.77);
  box(h,0xffdeb0,0,.142,0,.353,.284,.231,.007);
  roof(h,.357,.142,.252,.282,0,0xffdeb0,rose);
  archedWindow(h,0,.316,.129,.033,0x66858c);
  for (const d of [-1,1]){
    archedWindow(h,d*.099,.201,.117,.037,0x86a7ae);
    flower(h,d*.118,.078,.118,.028,cherry);
    box(h,sage,d*.118,.041,.119,.006,.047,.004);
  }
  box(h,rose,0,.068,.12,.09,.136,.011,.003);
  ball(h,amber,.032,.063,.131,.009);
  solid(g,-1.61,.93,.39,.40,.426);
}

function blocks(g) {
  const b=group(g,-.995,0,-2.197,.178);
  for(let i=0;i<2;i++) {
    const c=i===0?petrol:amber;
    const f=group(b,0,i*.12,0,i*.096);
    f.scale.setScalar(i===0?1:.812);
    const arc=[[-.101,0],[-.044,0]];
    for(let j=0;j<=10;j++)arc.push([-.044*Math.cos(j*Math.PI/10),.041+.044*Math.sin(j*Math.PI/10)]);
    arc.push([.044,0],[.101,0],[.101,.12],[-.101,.12]);
    extrude(f,arc,.084,c,0,0,-.042);
  }
  extrude(b,[[-.093,0],[.093,0],[0,.079]],.08,cherry,0,.217,-.042);
  cyl(b,wood,.169,.057,.072,.044,.044,.114);
  box(b,0xf1b24b,.116,.027,.199,.134,.053,.069,.004).rotation.y=-.281;
  box(b,rose,-.202,.041,.123,.082,.082,.082,.008).rotation.y=.152;
  box(b,blue,-.159,.037,-.024,.066,.074,.066,.005);
  solid(g,-.995,-2.15,.487,.286,.295);
}

export function playroom(g) {
  wardrobe(g);
  desk(g);
  rug(g,1,-.8,1.22,2.10,'floral');
  bookcase(g);
  basket(g);
  armchair(g);
  dollhouse(g);
  blocks(g);
  bunk(g);
}
