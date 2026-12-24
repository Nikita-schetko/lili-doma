import {sofaShelves} from './sofa-shelves.js';
import {kitchenSofa} from './kitchen-sofa.js';
import {group, box, ball, cyl, torus, rod, solid} from './kit.js';

const half = Math.PI / 2;
const snow = 0xfff7e9, cream = 0xf4e2c7, stone = 0xc6afa1, cocoa = 0x583a36;
const mint = 0x97c4a8, metal = 0xb6b9bd, ink = 0x37343e, honey = 0xe69a44;
function hoop(g, c, x, y, z, r, t = .004) {
  const ring = torus(g,c,x,y,z,r,t);
  ring.rotation.x = half;
  return ring;
}

function mug(g, x,y,z, c, inside = cocoa, mirror = false) {
  const h = group(g,x,y,z,mirror ? Math.PI : 0);
  cyl(h,c,0,.052,0,.051,.041,.102);
  cyl(h,inside,0,.103,0,.045,.045,.003);
  hoop(h,c,0,.106,0,.048,.004);
  torus(h,c,.055,.059,0,.028,.007).scale.x=.86;
}

function herb(g,x,y,z) {
  cyl(g,0xf2cb9c,x,y+.05,z,.069,.054,.1);
  cyl(g,cocoa,x,y+.1,z,.067,.067,.008);
  hoop(g,snow,x,y+.097,z,.068,.007);
  for (let i=0;i<7;i++) {
    const f=group(g,x,y+.102,z,i*2.4);
    ball(f,i%2?0x669455:0x95b752,.029,.045+i*.005,0,.025,.072,.017).rotation.z=-.84+i*.074;
    if (i%2) {
      ball(f,0xf78483,.064,.114,0,.022,.02,.021);
      ball(f,0xffb795,.046,.117,.015,.018);
    }
  }
}

function frame(g,x,y,z,size,kind) {
  // Tiny framed prints, all details are geometry, no text or downloaded artwork.
  const f=group(g,x,y,z);
  f.rotation.x=-.095;
  f.scale.setScalar(size);
  box(f,kind===2?cocoa:0xc7874f,0,.08,0,.211,.16,.016,.005);
  box(f,0xffedc6,0,.08,.009,.187,.138,.004);
  if (kind===0) {
    ball(f,0xffbf55,.032,.104,.014,.022,.022,.002);
    ball(f,0x90bca2,-.02,.053,.014,.068,.027,.002);
    ball(f,0x6b9780,.024,.04,.017,.057,.014,.002);
  } else if(kind===1) {
    for(const dir of [-1,1]){
      rod(f,0x638958,[0,.032,.014],[dir*.028,.093,.014],.003);
      ball(f,0xf38172,dir*.028,.095,.015,.023,.017,.003);
      ball(f,0x88a470,dir*.032,.061,.015,.019,.009,.004).rotation.z=dir*.44;
    }
  } else {
    rod(f,0x8a6650,[-.068,.046,.016],[.069,.058,.016],.003);
    for(let i=-1;i<=1;i++){
      const a=i*.046, b=.076+i*.004;
      ball(f,[0x85a8b9,0xf0c15c,0xd99081][i+1],a,b,.016,.019,.025,.004);
      ball(f,ink,a-.007,b+.01,.022,.003);
      ball(f,honey,a-.019,b+.002,.022,.007,.004,.003);
    }
  }
}

function tumbler(g,x,y,z,h=.115) {
  // Opaque pale glass with a rolled rim and stylized reflections.
  cyl(g,0xc8dcd9,x,y+h/2,z,.037,.031,h,12);
  cyl(g,0x9fbdbf,x,y+h,z,.033,.033,.002,12);
  hoop(g,0xeaf5eb,x,y+h+.001,z,.035,.0028);
  rod(g,0xeef5e7,[x-.011,y+h*.23,z+.031],[x-.012,y+h*.87,z+.034],.0025);
}

function cupboardShelves(b) {
  for(const y of [1.555,1.951]) {
    box(b,0xb69d90,.29,y,.13,2.81,.042,.26,.008);
    for(const x of [-1.107,1.688]) {
      box(b,ink,x,y+.055,.023,.022,.22,.041);
      box(b,ink,x,y-.026,.132,.027,.022,.268);
    }
  }
  box(b,0xffcc73,.29,1.526,.226,2.72,.02,.022,.005);
  box(b,0xfff4ad,.29,1.523,.238,2.70,.011,.004);
  for(let i=0;i<3;i++) {
    tumbler(b,-.958+i*.111,1.576,.16,.106+i*.009);
    tumbler(b,.235+i*.112,1.576,.138,.123-i*.009);
    tumbler(b,-.78+i*.115,1.972,.16,.134-i*.014);
  }
  for(const [x,c] of [[-.375,0xffedce],[-.149,mint],[.84,0xf6bbb0],[1.065,0xffdf8a]]) {
    mug(b,x,1.576,.16,c,0xa79582,x<-.3);
  }
  for(const [x,h,c] of [[-.19,.197,0x9b5e3a],[.081,.225,0xfff0da],[.464,.177,0xe0aa5a],[1.035,.218,0xbd6d45],[1.33,.164,0xf9d678]]) {
    const jar=group(b,x,1.973,.124);
    cyl(jar,c,0,h*.48,0,.075,.075,h*.96);
    hoop(jar,cream,0,.008,0,.072,.005);
    cyl(jar,0xf4e2bf,0,h,0,.059,.076,.028);
    ball(jar,0xc28b4a,0,h+.029,0,.025,.023,.025);
    rod(jar,0xffefcf,[-.04,.037,.064],[-.04,h-.032,.064],.0034);
    box(jar,0xfff5de,.009,h*.51,.075,.052,.032,.004,.002);
  }
  herb(b,1.474,1.576,.15);
}

function range(g) {
  const oven=group(g,-.812,0,0);
  box(oven,cream,0,.478,.587,.635,.717,.054,.012);
  box(oven,0x302933,0,.444,.616,.59,.484,.024,.019);
  box(oven,0x574648,0,.444,.63,.508,.355,.012,.012);
  box(oven,0x756767,0,.314,.637,.454,.011,.006);
  box(oven,snow,0,.772,.616,.624,.136,.025,.009);
  box(oven,0x544952,0,.787,.63,.145,.043,.008);
  for(const x of [-.027,0,.024]) box(oven,0xf9c18a,x,.79,.636,.013,.012,.005);
  for (const x of [-.217,.217]) {
    cyl(oven,metal,x,.774,.639,.04,.04,.037).rotation.x=half;
    cyl(oven,snow,x,.774,.664,.036,.036,.025).rotation.x=half;
    box(oven,cocoa,x,.795,.678,.004,.014,.002);
    rod(oven,metal,[x,.668,.62],[x,.668,.68],.015);
  }
  rod(oven,stone,[-.284,.67,.686],[.284,.67,.686],.017);
  // Two diamonds hang by their loops next to the striped linen towel.
  for(let i=0;i<2;i++) {
    const x=-.19+i*.108, y=.508-i*.021;
    const c=i?0xde8b40:0xe8a459;
    torus(oven,0xb26b39,x,.661,.685,.031,.006).scale.y=1.32;
    const mitt=group(oven,x,y,.686+i*.036);
    mitt.rotation.z=Math.PI/4;
    box(mitt,c,0,0,0,.167,.167,.027,.014);
    for(const t of [-.04,0,.04]) {
      box(mitt,0xbf6c31,t,0,.014,.003,.146,.002);
      box(mitt,0xbf6c31,0,t,.014,.146,.003,.002);
    }
  }
  box(oven,0xfff4db,.154,.499,.701,.177,.381,.033,.013);
  for (const y of [.36,.38]) box(oven,0x7b9db7,.154,y,.718,.174,.009,.002);
  for (const x of [.094,.113]) box(oven,0x97aec9,x,.501,.718,.007,.37,.002);
  box(oven,0x34313b,0,.912,.323,.61,.014,.488,.006);
  for(const x of [-.139,.139]) for(const z of [.213,.438]) {
    hoop(oven,0x66646b,x,.921,z,.093,.0033);
  }
  for(let i=0;i<3;i++)cyl(oven,0xef9e85,.177+i*.029,.921,.544,.006,.006,.003,8);
  const pan=group(oven,-.12,.922,.338,.183);
  cyl(pan,0x69927a,0,.015,0,.129,.106,.028,24);
  cyl(pan,0xaacf98,0,.093,0,.137,.13,.143,24);
  hoop(pan,0x628364,0,.166,0,.136,.008);
  cyl(pan,0xd1e3ad,0,.178,0,.059,.141,.024,24);
  ball(pan,honey,0,.207,0,.028,.023,.028);
  rod(pan,0x79a271,[.122,.132,0],[.307,.172,0],.018);
  ball(pan,0x86a778,.307,.172,0,.019);
}

function sink(g) {
  const f=group(g,.571,0,.305);
  // Recessed sink, modelled in the gap between the slabs.
  box(f,0x9fa5a6,0,.791,.009,.51,.016,.397,.006);
  for (const dir of [-1,1]) {
    box(f,0xacb5b4,dir*.239,.843,.013,.016,.116,.388);
    box(f,0x9ba6a8,0,.843,dir*.19+.013,.479,.116,.014);
    box(f,0xdbdcda,dir*.249,.904,.013,.036,.012,.425,.005);
    box(f,0xe2ddcd,0,.904,dir*.199+.013,.516,.012,.024,.005);
  }
  cyl(f,0x606e70,0,.803,0,.038,.038,.006);
  hoop(f,0xd4c9b4,0,.807,0,.032,.004);
  cyl(f,snow,.037,1.004,-.234,.029,.035,.205);
  cyl(f,cream,.037,.924,-.234,.044,.044,.031);
  rod(f,snow,[.037,1.045,-.234],[.111,1.045,-.234],.019);
  rod(f,snow,[.108,1.045,-.234],[.11,1.138,-.234],.009);
  for(let i=0;i<10;i++) {
    const p=(u)=>[.037,1.098+Math.sin(u)*.127,-.116-Math.cos(u)*.118];
    rod(f,snow,p(i*Math.PI/10),p((i+1)*Math.PI/10),.016);
    if(i>0)ball(f,snow,...p(i*Math.PI/10),.016);
  }
  cyl(f,0xd5c6ae,.037,1.088,.002,.017,.017,.032);
  const soap=group(f,-.222,.907,-.203);
  cyl(soap,0xf15548,0,.069,0,.038,.041,.137);
  cyl(soap,0xf39a73,0,.15,0,.023,.038,.03);
  cyl(soap,snow,0,.177,0,.017,.017,.04);
  box(soap,snow,-.019,.198,0,.071,.01,.015,.004);
  box(soap,0xffbf8a,-.017,.082,.037,.006,.061,.003);
}

function counter(g) {
  const b=group(g,1.807,0,0,-half);
  // All coordinates run from the balcony toward the entrance.
  box(b,0xae9b90,.178,.119,.258,3.923,.212,.508,.011);
  box(b,0xd6c6b8,.178,.447,.272,3.949,.665,.538,.012);
  for(let i=0;i<6;i++){
    if(i===1)continue;
    const x=-1.472+i*.66;
    if(i===3) {
      for(const dir of [-1,1])box(b,snow,x+dir*.164,.483,.568,.321,.734,.049,.008);
    } else {
      for(const [y,h] of [[.295,.36],[.576,.187],[.77,.182]]) {
        box(b,snow,x,y,.57,.649,h,.052,.009);
      }
    }
  }
  for(const [u,v] of [[-1.814,.322],[.819,2.168]])
    box(b,0xd7c5b1,(u+v)/2,.883,.306,v-u,.05,.612,.009);
  for(const [z,d] of [[.06,.12],[.566,.092]])box(b,0xd7c5b1,.57,.883,z,.496,.05,d,.004);
  box(b,0xc3af99,.177,.941,.013,3.97,.069,.026,.006);
  range(b);sink(b);cupboardShelves(b);
  const kettle=group(b,-.171,.909,.22);
  torus(kettle,cream,.094,.134,0,.071,.014).scale.y=1.21;
  cyl(kettle,ink,0,.015,0,.113,.116,.03,24);
  cyl(kettle,metal,0,.139,0,.077,.107,.228,24);
  cyl(kettle,cream,0,.262,0,.045,.08,.019,24);
  ball(kettle,0x777071,0,.276,0,.022,.009,.022);
  rod(kettle,0xeee9d8,[-.065,.19,0],[-.121,.25,0],.023);
  rod(kettle,0xf6f1d9,[-.038,.052,.093],[-.025,.229,.079],.004);
  cyl(b,cream,-.436,.985,.208,.056,.051,.15);
  frame(b,.109,.91,.073,1.08,2);
  herb(b,1.925,.91,.182);
  solid(g,1.502,.177,.614,3.982,.91);
}

function fridge(g){
  const f=group(g,-1.802,0,.424,half);
  box(f,0x777475,0,.072,.293,.617,.141,.577,.018);
  box(f,0xe5e6e5,0,1.048,.294,.676,1.987,.587,.009);
  box(f,0x998986,0,.642,.611,.645,.059,.042,.01);
  for(const [y,h] of [[.355,.565],[1.344,1.387]]) {
    box(f,0xfafbf9,0,y,.609,.679,h,.111,.011);
  }
  box(f,0x8f7668,0,2.041,.333,.665,.013,.634);
  box(f,0xe9e9e7,0,2.439,.292,.676,.782,.585,.012);
  box(f,0xfafbf9,0,2.439,.613,.679,.78,.102,.012);
  solid(g,-1.47,.424,.666,.682,2.83);
}

function sofa(g) {
  const f=group(g,-1.804,0,-.995,half);
  // Light stone wall panels and two floating shelves.
  for(let i=0;i<4;i++)box(f,i%2?0xc7c4c4:0xcac8c7,.178,.356+i*.713,.018,2.516,.711,.023);
  const couch=group(f);couch.scale.x=1.11;
  kitchenSofa(couch);
  sofaShelves(f);
  solid(g,-1.399,-.995,.81,2.15,1.04);
}

function teaTable(g) {
  const t=group(g,-.698,0,-.675);
  cyl(t,0xa7876b,0,.729,0,.409,.403,.04,48);
  cyl(t,0xffebcf,0,.757,0,.419,.42,.048,48);
  for(let i=0;i<4;i++){
    const leg=group(t,0,0,0,Math.PI/4+half*i);
    rod(leg,0xa49a8c,[-.201,.714,0],[.213,.028,0],.019);
    ball(leg,0x82695b,.213,.023,0,.023);
  }
  cyl(t,0x807469,0,.364,0,.053,.053,.062);
  // A small plate of three custard buns.
  const p=group(t,.114,.782,-.095);
  cyl(p,0xfbf2dc,0,.015,0,.132,.095,.027,32);
  hoop(p,0xfffaf1,0,.029,0,.128,.005);
  for(let i=0;i<3;i++){
    const bun=group(p,Math.cos(i*2.09)*.058,.054,Math.sin(i*2.09)*.058);
    ball(bun,0xf4a745,0,.007,0,.046,.038,.044);
    ball(bun,0x7c432a,0,.029,0,.043,.019,.041);
    for (const [u,v] of [[.014,-.008],[-.013,.005],[.012,.017]])ball(bun,0xffdd63,u,.047,v,.006,.004,.006);
  }
  // Tea and folded striped napkin.
  mug(t,-.136,.781,-.106,0xd05237,0xb32f20);
  hoop(t,0xebded0,-.136,.887,-.106,.048,.004);
  const n=group(t,.009,.781,.195,-.21);
  box(n,0xc9b599,0,.008,0,.213,.015,.139,.006);
  box(n,0xfff7da,0,.02,0,.213,.014,.139,.006);
  for (const z of [-.05,-.038,.038,.05])box(n,0x70a5c3,0,.027,z,.209,.002,.004);
  for (const x of [-.075,.075])box(n,0x92b9c0,x,.028,0,.009,.002,.131);
  solid(g,-.698,-.675,.839,.839,.781);
  const step=group(g,-.874,0,-.014,-.121);
  box(step,snow,0,.169,0,.278,.055,.236,.024);
  for(const i of [-1,1])for(const j of [-1,1]){
    const leg=box(step,snow,i*.111,.081,j*.092,.058,.156,.047,.013);
    leg.rotation.z=i*.158;leg.rotation.x=-j*.138;
    box(step,cream,i*.121,.01,j*.102,.067,.018,.053,.006);
  }
  for(const x of [-.099,-.033,.033,.099])for(const z of [-.067,0,.067]){
    cyl(step,0x9fb951,x,.197,z,.016,.016,.003,10);
  }
  solid(g,-.874,-.014,.326,.282,.199);
}

export function kitchen(g) {
  counter(g);
  fridge(g);
  sofa(g);
  teaTable(g);
  // Recessed ceiling spots.
  for(const z of [-1.35,0,1.35]){
    cyl(g,0xb8aca2,0,2.84,z,.098,.094,.019);
    cyl(g,0xfffef5,0,2.827,z,.079,.077,.009);
    hoop(g,0xf8f5f1,0,2.827,z,.089,.006);
  }
  // Portrait beside the balcony door.
  const portrait=group(g,1.562,1.733,-2.421);
  box(portrait,cocoa,0,0,0,.261,.33,.031,.006);
  box(portrait,0xffe5b4,0,0,.017,.237,.306,.005);
  ball(portrait,0xb5723b,-.036,.037,.02,.044,.047,.004);
  ball(portrait,0xa05b2e,-.071,.063,.021,.023,.023,.004);
  ball(portrait,0xd2884b,-.036,-.058,.02,.042,.084,.005);
  rod(portrait,0xbb7145,[-.032,-.088,.022],[.054,-.025,.022],.01);
  ball(portrait,0xef8265,.061,.006,.023,.023,.017,.005);
}
