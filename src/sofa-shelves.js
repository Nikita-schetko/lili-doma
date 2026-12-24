import * as T from 'three';
import {group, box, cyl} from './kit.js';

const half=Math.PI/2, pearl=0xedece8, slate=0x2b303c, black=0x1b1a21;
const lower=1.7, upper=2.065;

function mesh(g,geometry,color,x=0,y=0,z=0){
  const obj=new T.Mesh(geometry,new T.MeshLambertMaterial({color}));
  obj.position.set(x,y,z);
  g.add(obj);
  return obj;
}

function disk(g,color,x,y,z,r,d,n=12){
  const m=cyl(g,color,x,y,z,r,r,d,n);
  m.rotation.x=half;
  return m;
}

function projector(f){
  // The optical centre on the front face is (0, 1.748, .274) in sofa space.
  const g=group(f,0,lower+.048,0);
  box(g,0xb3b0aa,.064,-.044,.155,.211,.008,.145);
  box(g,0xf1efe6,.064,0,.155,.23,.084,.189,.012);
  box(g,slate,.064,0,.249,.219,.075,.009,.009);
  disk(g,black,0,0,.254,.036,.008,16);
  disk(g,0xbac8c9,0,0,.259,.032,.006,16);
  disk(g,0x132636,0,0,.264,.029,.006,16);
  disk(g,0x518995,0,0,.268,.024,.004,16);
  disk(g,0x19384f,0,0,.272,.019,.004,16);
  disk(g,0xdffaff,-.009,.01,.274,.008,.002,9);
  disk(g,0x9adddd,.011,-.011,.274,.0035,.002,7);
  for(let i=0;i<6;i++) box(g,0x151921,.073+.014*i,-.003,.254,.006,.036,.002);
  box(g,0x8ae8d3,.155,.018,.254,.011,.004,.002);
  box(g,0xadaeac,.034,.042,.181,.081,.002,.024);
  for(let i=0;i<3;i++) box(g,pearl,.012+.022*i,.044,.181,.013,.003,.014);

  // The lead goes behind the shelf, then hangs loosely behind the backrest.
  const cord=new T.CatmullRomCurve3([
    [.139,1.744,.061],[.15,1.743,.043],[.175,1.71,.038],[.18,1.616,.039],
    [.183,1.532,.029],[.165,1.428,.041],[.205,1.368,.041],[.189,1.308,.034],
    [.216,1.237,.042],[.204,1.198,.035],[.22,1.11,.038],[.216,1.044,.035],
    [.225,.98,.041],[.218,.873,.037]
  ].map(p=>new T.Vector3(...p)));
  mesh(f,new T.TubeGeometry(cord,32,.0035,4),black);
}

function print(f,x,z,w,h,border,night){
  const g=group(f,x,lower,z,night?-.15:.09);
  g.rotation.x=-.13;
  // Anonymous miniature landscape prints, drawn directly on the mount.
  box(g,border,0,h/2,0,w,h,.017);
  box(g,pearl,0,h/2,.009,w-.026,h-.026,.004);
  box(g,night?0x657285:0xc4d4d5,0,h/2,.012,w*.69,h*.71,.002);
  disk(g,night?0xffefc8:0xd4a777,w*.11,h*.66,.014,w*.093,.002,10);
  const mountains=new T.BufferGeometry();
  mountains.setAttribute('position',new T.Float32BufferAttribute([
    -.346,.148,0, .185,.148,0, -.128,.555,0,
    -.098,.148,0, .346,.148,0, .148,.419,0
  ],3));
  mountains.scale(w,h,1);
  mountains.computeVertexNormals();
  mesh(g,mountains,night?0xb3c5c3:0x788983,0,0,.015);
}

function pencilCup(f,x,z,color) {
  const g=group(f,x,lower,z);
  cyl(g,color,0,.057,0,.042,.033,.114,10);
  cyl(g,0x645950,0,.115,0,.038,.038,.003,10);
  for(let i=0;i<4;i++) {
    const pen=box(g,[0xa3754d,0x77a68e,0xdd7f6a,0xecc763][i],
      (i-1.5)*.013,.134,(i%2-.5)*.019,.009,.096+.013*(i%3),.009);
    pen.rotation.z=(1.5-i)*.097;
  }
}

function speaker(f) {
  const g=group(f,.012,upper+.068,.152,-.025);
  box(g,slate,0,-.063,0,.203,.01,.055);
  cyl(g,0x24659a,0,0,0,.066,.066,.299,18).rotation.z=half;
  for(const s of [-1,1]) {
    cyl(g,0x192c46,s*.145,0,0,.067,.067,.027,16).rotation.z=half;
    cyl(g,0x112033,s*.16,0,0,.056,.056,.006,14).rotation.z=half;
    cyl(g,0x2c3948,s*.164,0,0,.041,.041,.004,12).rotation.z=half;
  }
  box(g,0xe65242,0,0,.066,.036,.029,.003);
  box(g,0xffddd2,-.004,0,.068,.004,.014,.001);
  box(g,0xffddd2,.005,.003,.068,.004,.008,.001);
  for(const x of [-.027,0,.027]) box(g,0x17456b,x,.066,0,.011,.003,.009);
}

export function sofaShelves(f) {
  // Two thin floating shelves. All accessories stay in the room's static batch.
  for(const top of [lower,upper]){
    box(f,0xcccacc,0,top-.01,.144,1.864,.02,.234);
    box(f,pearl,0,top-.01,.261,1.864,.02,.002);
    box(f,0xafadae,0,top-.013,.026,1.85,.017,.018);
  }
  print(f,-.622,.132,.191,.251,0xa5907c,false);
  pencilCup(f,-.431,.13,0xb6a485);
  box(f,black,-.303,lower+.084,.159,.075,.168,.066,.009);
  box(f,0x3b4047,-.303,lower+.058,.193,.065,.003,.002);
  box(f,0x50515a,-.185,lower+.038,.122,.118,.076,.125,.01);
  pencilCup(f,-.103,.103,0x608677);
  projector(f);
  for(let i=0;i<2;i++){
    const book=group(f,.346+i*.009,lower+i*.036,.14,i ? .04 : -.022);
    box(book,i?0xded5bd:0x528e89,0,.018,0,.222,.036,.134);
    box(book,0xffebc6,0,.018,.067,.188,.023,.002);
  }
  print(f,.66,.137,.247,.297,0x4a4647,true);

  // Pale bottle, shallow earthenware bowl and blue portable speaker.
  const profile=[[.036,0],[.043,.019],[.038,.128],[.018,.185],[.015,.261],[.02,.27]];
  mesh(f,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),10),0xc8d7d4,-.793,upper,.118);
  cyl(f,0x949f9e,-.793,upper+.269,.118,.016,.016,.003,10);
  const bowl=group(f,-.45,upper,.148);
  bowl.scale.z=.67;
  cyl(bowl,0xa49a90,0,.038,0,.128,.079,.076,16);
  cyl(bowl,0x706961,0,.076,0,.119,.119,.003,16);
  speaker(f);
  // Standing cards and a leaning black folio, then two small nested bowls.
  for(let i=0;i<3;i++) {
    const card=group(f,.284+i*.008,upper,.093+i*.012,.14*i);
    card.rotation.z=-(.05+i*.13);
    box(card,[0xceb9ad,pearl,0xf1e8da][i],0,.065,0,.075,.13,.005);
  }
  box(f,0xaea6a0,.307,upper+.018,.133,.143,.036,.094);
  box(f,0x292734,.523,upper+.079,.121,.159,.168,.022).rotation.x=-.52;
  for(let i=0;i<2;i++) {
    const y=upper+.034*i;
    cyl(f,i?0xc2c1ba:0x888f91,.796,y+.03,.146,.073,.049,.06,12);
    cyl(f,0x737777,.796,y+.06,.146,.065,.065,.002,12);
  }
}
