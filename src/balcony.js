import {plant,group, box, ball, cyl, torus, rod, rug, solid} from './kit.js';

const tau = Math.PI * 2;
const white = 0xffeed3;
const greens=[0x539331,0x95bf35,0x719f27,0x387c3c,0x92b941];

function geranium(g) {
  const p=group(g,.09,.73,-.627);
  p.scale.set(.96,.78,.76);
  // Two hangers hold the pot at rail height.
  box(g,0x909893,.09,.73,-.674,.358,.043,.28,.009);
  for(const s of [-1,1]){
    box(g,0x69737d,.09+s*.128,.746,-.705,.024,.028,.267);
    box(g,0x69737d,.09+s*.128,.968,-.79,.024,.468,.022);
  }
  const blue=0x61a1bb, sky=0x91cbdb;
  cyl(p,blue,0,.204,0,.189,.137,.399,32);
  cyl(p,0x824e33,0,.412,0,.178,.178,.019,32);
  for(let i=0;i<32;i++) {
    const h=group(p,0,0,0,i*tau/32);
    rod(h,i%2?sky:0x76b2ca,[.138,.027,0],[.184,.368,0],.005);
  }
  for (const [y,r,w,color] of [[.018,.137,.012,sky],[.376,.186,.009,sky],[.39,.192,.01,white],[.412,.194,.016,white]])
    torus(p,color,0,y,0,r,w).rotation.x=Math.PI/2;
  for(const sign of [-1,1]) {
    const h=group(p,sign*.185,.378,.067,sign*.86);
    ball(h,0xb07534,0,0,0,.022);
    const ring=torus(h,0xe49839,0,-.061,.021,.043,.009);
    ring.scale.y=1.49;
    for(let j=0;j<13;j++){
      ball(h,0xfbb759,.043*Math.cos(j*tau/13),-.061+.064*Math.sin(j*tau/13),.022,.01,.012,.01);
    }
  }
  // Scalloped leaves with contrasting veins.
  for(let i=0;i<27;i++){
    const a=i*2.39996;
    const reach=.285-(i%4)*.039;
    const y=.487+.194*i/27;
    const q=group(p,0,0,0,a);
    const leaf=group(q,reach,y,0);
    leaf.rotation.z=.48-.98*Math.cos(a*3);
    const color=greens[i%5];
    rod(q,0x528129,[0,.391,0],[reach,y,0],.007);
    for(let j=-1;j<=1;j++){
      ball(leaf,color,.021,j===0?.004:0,.038*j,.077,.021,.049).rotation.y=-j*.62;
      rod(leaf,0xa6c640,[-.026,.018,0],[.069,.02,.055*j],.003);
    }
  }
  const heads=[[-.294,.687,.015],[-.165,.806,-.06],[-.057,.722,.181],[.029,.909,-.129],
    [.132,.807,.115],[.282,.753,-.041],[.358,.667,.037]];
  for(const [i,[x,y,z]] of heads.entries()){
    const h=group(p,x,y,z,x*2.8);
    h.rotation.x=-.46;
    h.scale.setScalar(i===6?.71:i===0?.85:1);
    rod(p,0x578934,[0,.417,0],[x,y,z],.009);
    const rose=i%2?0xee2356:0xfb4b75;
    ball(h,0xd31f52,0,0,0,.085,.078,.069);
    for(let j=0;j<9;j++){
      const a=tau*j/9;
      ball(h,rose,.072*Math.cos(a),.068*Math.sin(a),.022,.042,.038,.032).rotation.z=a;
    }
    for(let j=0;j<6;j++) {
      const a=tau*j/6+.32;
      ball(h,i%2?0xfd6184:0xff7694,.032*Math.cos(a),.032*Math.sin(a),.065,.034,.021,.019).rotation.z=a;
    }
    ball(h,0xffcc6e,0,0,.077,.015);
  }
  for(const [x,z] of [[-.223,.111],[-.191,.168],[.185,.146],[.221,.211]]) {
    ball(g,0xff7080,x+.09,.01,z-.58,.023,.007,.016).rotation.y=x*10;
  }
  solid(g,.09,-.627,.38,.33,1.42);
  plant(g,-.36,.01,-.664,.79,0x8bbfbc,false);
  plant(g,-.14,.01,-.673,.57,0xf7eddc,false);
}

function chair(g) {
  const c=group(g,1.371,0,-.295,-.414);
  for(const sign of [-1,1]) {
    for(const d of [-1,1]) {
      rod(c,white,[sign*.224,0,d*.227],[sign*.198,.458,d*.189],.016);
      cyl(c,0x53434b,sign*.224,.011,d*.227,.02,.02,.022,10);
    }
    rod(c,white,[sign*.197,.441,-.19],[sign*.218,.792,-.23],.017);
  }
  // One bent tube joins both uprights.
  const arch = t=>[.218*Math.cos(t),.792+.174*Math.sin(t),-.23-.023*Math.sin(t)];
  for(let i=0;i<18;i++){
    const a=arch(Math.PI*i/18),b=arch(Math.PI*(i+1)/18);
    rod(c,white,a,b,.017);
    ball(c,white,...b,.017);
  }
  for(let j=-2;j<=2;j++) {
    const pt=arch(Math.acos(j/3));
    rod(c,white,[j*.057,.443,-.188],pt,.009);
  }
  box(c,white,0,.45,0,.465,.042,.465,.021);
  box(c,0x315d94,0,.504,0,.479,.084,.464,.042);
  box(c,0x5786bd,0,.509,0,.483,.008,.471,.004);
  for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) {
    box(c,0x4978af,i*.143,.536,j*.139,.155,.042,.151,.021);
    if(i&&j)ball(c,0x2e5686,i*.073,.554,j*.069,.014,.005,.014);
  }
  solid(g,1.371,-.295,.617,.617,.96);
}

function dill(g) {
  const p=group(g,1.302,.008,.041,.401);
  box(p,white,0,0,0,.481,.009,.306,.004);
  for(const i of [-1,1]) {
    box(p,0xdeb994,0,.006,i*.139,.479,.003,.003);
    box(p,0xdeb994,i*.225,.006,0,.003,.003,.304);
  }
  for(let i=0;i<3;i++){
    const q=group(p,.149,.013,.046*(i-1),.16*(1-i));
    rod(q,0x98b349,[0,0,0],[-.292,.011,0],.004);
    for(let j=0;j<7;j++) {
      const sign=j%2?-1:1;
      const sprig=group(q,-.074-j*.031,.007,0,sign*.803);
      rod(sprig,0x6f952f,[0,0,0],[-.094,.014,0],.0028);
      for(let k=1;k<=5;k++) for(const s of [-1,1]) {
        rod(sprig,k%2?0x6e932c:0x97ad36,[-.016*k,.003*k,0],[-.016*k-.031,.003*k+.003,.016*s],.0021);
      }
    }
  }
}

export function balcony(g) {
  const x=-.295,z=.293,w=2.095,d=.902;
  rug(g,x,z,w,d,'stripe');
  for (const side of [-1,1]) for(let j=0;j<37;j++){
    const a=x+side*w*.499,b=z-d*.48+j*.024;
    rod(g,j%3===0?0xe3bf92:white,[a,.009,b],[a+side*(.045+.009*Math.sin(j*1.8)),.006,b+.006*Math.cos(j)],.006);
  }
  geranium(g);
  chair(g);
  dill(g);
}
