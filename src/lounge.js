import * as THREE from 'three';
import {group, box, ball, cyl, torus, rod, plant, rug, solid, bake} from './kit.js';

const milk = 0xffebce, pink = 0xf7718c, dark = 0x402935;
const TAU = Math.PI * 2;

function mandala(g) {
  const p = group(g, -.21, 1.94, -2.55);
  box(p, 0x545872, 0,0,0, .76,.76,.052,.015);
  if (typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const c = canvas.getContext('2d');
  c.fillStyle = '#606c89';
  c.fillRect(0,0,512,512);
  c.translate(256,256);
  c.strokeStyle = '#ffedcc';
  c.fillStyle = '#ffedcc';
  c.lineWidth = 5;
  c.lineJoin = 'round';
  for (const r of [16,51,61,102,114,170,184,192]) {
    c.beginPath(); c.arc(0,0,r,0,TAU); c.stroke();
  }
  for (const [n,inset,r,w] of [[8,19,48,9],[14,65,98,12],[18,118,165,19],[24,193,236,19]]) {
    for (let j=0;j<n;j++) {
      c.rotate(TAU/n);
      c.beginPath(); c.moveTo(0,inset);
      for (const s of [-1,1]) {
        c.moveTo(0,inset);
        c.bezierCurveTo(w*s,inset+6,w*s,r-17,0,r);
      }
      c.stroke();
      c.beginPath(); c.arc(0,inset + (r-inset)*.38,4,0,TAU); c.fill();
      c.beginPath(); c.arc(Math.sin(Math.PI/n)*r,r-11,3,0,TAU); c.fill();
    }
    c.rotate(Math.PI/n);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const art = new THREE.Mesh(new THREE.PlaneGeometry(.747,.747),new THREE.MeshBasicMaterial({map}));
  art.position.z=.027;
  p.add(art);
}

function guitar(p) {
  // Broad, asymmetric bouts traced in the plane of the soundboard.
  const g = group(p, .93,.732,.18,-.055);
  g.rotation.x=-.61;
  g.rotation.z=.046;
  const s = new THREE.Shape();
  s.moveTo(-.302,0);
  s.bezierCurveTo(-.302,.254,-.112,.125,-.044,.16);
  s.bezierCurveTo(.055,.189,.299,.342,.299,0);
  s.bezierCurveTo(.299,-.342,.055,-.189,-.044,-.16);
  s.bezierCurveTo(-.112,-.125,-.302,-.254,-.302,0);
  for(const [color,z,depth] of [[0x9d431c,-.076,.115],[0xfda336,.052,.007]]) {
    const geo = new THREE.ExtrudeGeometry(s,{depth,bevelSize:.006,bevelThickness:.006,bevelSegments:1,curveSegments:9});
    const body = new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color}));
    body.position.z=z; g.add(body);
  }
  cyl(g,0x341f25,-.101,0,.068,.059,.059,.004,28).rotation.x=Math.PI/2;
  torus(g,0x76321c,-.101,0,.067,.069,.008);
  torus(g,0xffe398,-.101,0,.072,.069,.002);
  box(g,0x81431e,-.447,0,.043,.564,.065,.052,.01);
  box(g,dark,-.445,0,.072,.566,.071,.012,.004);
  for (let i=0;i<17;i++) box(g,0xf6c889,-.727+.045*i-.0007*i*i,0,.08,.003,.073,.004);
  box(g,0x9c4b24,-.817,0,.057,.195,.11,.035,.014);
  box(g,0x582521,.122,0,.071,.046,.158,.018,.006);
  for(const y of [-1,1]) {
    box(g,0x57281a,-.832,y*.024,.075,.126,.018,.005,.002);
    for(let j=0;j<3;j++) {
      const x=-.88+.046*j;
      cyl(g,0xffe4aa,x,.056*y,.058,.01,.01,.029,8);
    }
  }
  for(let i=-2.5;i<3;i++) box(g,0xffdaa5,-.31,.010*i,.087,.888,.0021,.0022);
  // One movable batch for the whole instrument, independent of the sofa.
  g.name='Guitar';
  bake(g).userData.keep=true;
}

function sofa(g) {
  const p=group(g,-.42,0,-1.984);
  for(const i of [-1,1]) for(const j of [-1,1]) {
    const leg = cyl(p,0x4e3735,i*1.401,.12,j*.373,.052,.027,.248,10);
    leg.rotation.z=i*.24;
  }
  box(p,0x7dbfb1,0,.344,0,3.158,.298,1.01,.085);
  box(p,0x8fc9bb,0,.795,-.399,3.146,.792,.226,.081);
  for(let i=0;i<6;i++)
    box(p,i%2?0xa4dfc9:0xa8e1cb,0,.233+i*.056,.015,3.197,.081,1.07,.038);
  for(let i=0;i<12;i++)
    box(p,i%2?0xa2dac6:0xa5ddca,0,.571+i*.055,-.369-i*.005,3.177,.081,.274,.039);
  // Continue the piping over the seat, visible when looking down.
  for(let i=0;i<12;i++) box(p,0xafe3cb,0,.546,-.209+i*.062,3.143,.045,.079,.022);
  guitar(p);
  solid(g,-.42,-1.984,3.20,1.07,1.217);
}

function wardrobe(g) {
  const p=group(g,1.792,0,-2.214);
  const cream=0xfff2dc, shade=0xdfb999;
  for(const x of [-.468,.468]) for(const z of [-.232,.232])
    cyl(p,shade,x,.052,z,.051,.036,.104,8);
  box(p,shade,0,1.284,0,1.075,2.4,.643,.02);
  for (const x of [-.513,.513]) box(p,cream,x,1.28,.001,.06,2.409,.69,.009);
  for(const [y,w,h] of [[.128,1.096,.09],[2.481,1.119,.055],[2.534,1.166,.061]])
    box(p,cream,0,y,0,w,h,.743,.013);
  for(const [x,y,w,h] of [[-.243,1.517,.475,1.854],[.243,1.517,.475,1.854],[0,.379,.961,.394]]) {
    box(p,cream,x,y,.332,w,h,.052,.007);
    box(p,0xe4c2a4,x,y,.36,w-.111,h-.128,.014,.005);
    box(p,0xffedd8,x,y,.367,w-.137,h-.156,.014,.006);
  }
  for (const i of [-1,1]) for(const [x,y] of [[.057,1.475],[.264,.373]]) {
    cyl(p,0xbb8768,i*x,y,.395,.017,.017,.05).rotation.x=Math.PI/2;
    ball(p,cream,i*x,y,.422,.036);
  }
  solid(g,1.792,-2.214,1.087,.70,2.56);
}

function pram(g) {
  const p = group(g,2.088,0,-1.348,-.135);
  for (const z of [-.167,.167]) for(const i of [-1,1]) {
    const x = .198*i;
    rod(p,0xd19968,[x,.115,z],[-x,.30,z],.013);
    cyl(p,0xd6977e,x,.112,z,.094,.094,.032,16).rotation.x=Math.PI/2;
    torus(p,milk,x,.112,z,.092,.02);
    for(let j=0;j<4;j++) box(p,milk,x,.112,z*1.114,.165,.009,.009).rotation.z=j*Math.PI/4;
    ball(p,pink,x,.112,z*1.107,.029);
  }
  box(p,0xffb5ae,0,.392,0,.631,.259,.398,.081);
  for(let i=-4;i<=4;i++) box(p,milk,i*.059,.397,0,.029,.219,.405,.013);
  box(p,0xffeac5,0,.512,0,.667,.043,.429,.02);
  box(p,0xee9b90,0,.527,0,.59,.03,.379,.014);
  ball(p,milk,-.079,.556,0,.127,.046,.135);
  for (const sign of [-1,1]) {
    rod(p,milk,[.191,.117,.16*sign],[.428,.725,.17*sign],.014);
    ball(p,pink,.045*sign,.497,.22,.057,.048,.024).rotation.z=.48*sign;
  }
  ball(p,0xed536e,0,.494,.247,.025);
  rod(p,0xd8455f,[.428,.725,-.185],[.428,.725,.185],.023);
  // A striped quarter-dome with the lining facing the handle.
  const hood=group(p,-.114,.53,0);
  hood.rotation.x=-Math.PI/2;
  const arc=Math.PI*.54;
  for(let j=0;j<=7;j++) {
    const lining=j===7;
    const shape=new THREE.SphereGeometry(lining ? .219 : .226,lining?14:2,16,
      lining?0:arc*j/7,lining?arc:arc/7);
    if(lining) {
      const indices=shape.index.array;
      for(let k=0;k<indices.length;k+=3) {
        const a=indices[k]; indices[k]=indices[k+1]; indices[k+1]=a;
      }
      const n=shape.attributes.normal.array;
      for(let k=0;k<n.length;k++) n[k]*=-1;
    }
    const cloth=new THREE.Mesh(shape,new THREE.MeshLambertMaterial({color:lining?0xef917a:j%2?milk:0xff929e}));
    cloth.scale.y=.918;
    hood.add(cloth);
  }
  for(let j=0;j<=21;j++){
    const t=j*Math.PI/21;
    ball(hood,milk,-.223*Math.cos(arc)*Math.sin(t),.204*Math.sin(arc)*Math.sin(t),.223*Math.cos(t),.015,.019,.019);
  }
  solid(g,2.14,-1.345,.838,.532,.776);
}

function bag(g) {
  const p=group(g,-2.291,0,-1.783,.155);
  box(p,milk,0,.202,0,.405,.406,.31,.044);
  box(p,0xc38957,0,.405,0,.367,.012,.267,.006);
  for(const z of [-.112,.112]) {
    const handle=torus(p,0xffe2a4,0,.402,z,.108,.012);
    handle.scale.y=1.63;
  }
  for(const [x,y] of [[-.082,.254],[.079,.157],[-.079,.079]]) {
    ball(p,0xffb813,x,y,.154,.041,.056,.01).rotation.z=-.4;
    ball(p,0x689838,x-.032,y+.05,.155,.038,.015,.008).rotation.z=-.6;
  }
  solid(g,-2.29,-1.78,.434,.358,.42);
}

function blocks(g) {
  const p=group(g,-1.88,.02,.857,.249);
  const colors=[0xf43a50,0xfeb720,0x198ed6,0x8cc145,0xf26994];
  box(p,0xf5bb91,0,.113,0,.482,.224,.399,.019);
  for(const i of [-1,1]){
    box(p,milk,0,.133,i*.209,.518,.272,.031,.012);
    box(p,milk,i*.245,.133,0,.031,.269,.399,.012);
    for(let j=0;j<12;j++) {
      const y=.046+.084*(j%3),k=Math.floor(j/3);
      cyl(p,colors[(j+k)%5],.116*(k-1.5),y,.225*i,.017,.017,.003,8).rotation.x=Math.PI/2;
      cyl(p,colors[(j+k+1)%5],.261*i,y,.094*(k-1.5),.016,.016,.003,8).rotation.z=Math.PI/2;
    }
  }
  const pieces=[[.41,.046,.03,-.6],[.326,.046,.291,.26],[.59,.046,.287,-.4],
    [.559,.046,.528,.31],[.809,.046,.414,.95]];
  for(let j=0;j<6;j++) pieces.push([.138*(j%3-1),.265+.011*(j%2),j<3?-.086:.075,.25*Math.sin(j*5)]);
  pieces.forEach(([x,y,z,a],j)=>{
    const b=group(p,x,y,z,a),color=colors[j%5];
    if(j>=5)b.rotation.z=.27*Math.sin(2*j);
    box(b,color,0,0,0,.122,.072,.065,.005);
    for(const dx of [-.031,.031]) cyl(b,color,dx,.045,0,.02,.02,.019,10);
  });
  solid(g,-1.88,.857,.606,.556,.34);
}

export function lounge(g) {
  rug(g,0,.62,4.38,2.791,'pastel');
  mandala(g);
  sofa(g);
  wardrobe(g);
  pram(g);
  bag(g);
  blocks(g);
  plant(g,-2.489,.855,-.922,1.047,0x92ced3,true);
}
