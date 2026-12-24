import * as T from 'three';
import {mergeGeometries, mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const sides = [-1, 1], {PI, cos, sin} = Math, tau = 2 * PI;
const ivory = 0xfff2d4, gold = 0xffbf25, coral = 0xf3435d, teal = 0x1dc6b5;
const ink = 0x352335;

// Model in millimetres. Bake all pieces, including highlights and seams,
// into a single indexed mesh with a little self-shading in its vertex colours.
function model() {
  const parts = [];
  function add(g, color) {
    const c = new T.Color(color);
    const n = g.attributes.normal, rgb = new Uint8Array(n.count*3);
    for (let i=0; i<n.count; i++) {
      const k = 255*(.89+.11*n.getY(i));
      rgb[i*3] = Math.round(c.r*k);
      rgb[i*3+1] = Math.round(c.g*k);
      rgb[i*3+2] = Math.round(c.b*k);
    }
    g.deleteAttribute('uv');
    g.setAttribute('color',new T.BufferAttribute(rgb,3,true));
    parts.push(g);
  }
  function oval(color,x,y,z,rx,ry,rz,u=10,v=7,tilt=0,yaw=0,roll=0) {
    add(new T.SphereGeometry(1,u,v).scale(rx,ry,rz)
      .rotateX(tilt).rotateY(yaw).rotateZ(roll).translate(x,y,z), color);
  }
  function cord(color,r,points,n,s=5,closed=false) {
    const path = new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed);
    add(new T.TubeGeometry(path,n,r,s,closed),color);
  }
  function finish(name,span,gloss=false) {
    const g = mergeGeometries(parts);
    for (const piece of parts) piece.dispose();
    if (span) g.center();
    g.computeBoundingBox();
    const size = g.boundingBox.getSize(new T.Vector3());
    const scale = span ? span/Math.max(size.x,size.y,size.z) : .001;
    g.scale(scale,scale,scale);
    const mat = new T.MeshPhongMaterial({
      vertexColors:true, shininess:gloss?44:12, specular:gloss?0x514236:0x120f0e
    });
    const mesh = new T.Mesh(g,mat);
    mesh.name = name;
    if (span) {
      const p=g.attributes.position;
      let r=0;
      for(let i=0; i<p.count; i++) r=Math.max(r, Math.hypot(p.getX(i),p.getZ(i)));
      mesh.userData.halfHeight = size.y*scale/2;
      mesh.userData.radius = r;
    }
    return mesh;
  }
  return {add,oval,cord,finish};
}

function duck({add,oval,cord}) {
  const yellow=0xffd32a, sunny=0xffe153;
  // Flatten the base and sweep the back up into a pointed rubber tail.
  const body=new T.SphereGeometry(1,18,12);
  const p=body.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
    const tail=Math.max(0,-z)**5;
    p.setXYZ(i,98*x*(1-.35*tail),65+65*y+66*tail,117*z-9-14*tail);
  }
  // Weld the original UV seam before smoothing the reshaped tail.
  body.deleteAttribute('uv');
  body.deleteAttribute('normal');
  const smooth=mergeVertices(body);
  body.dispose();
  smooth.computeVertexNormals();
  add(smooth,yellow);
  oval(yellow,0,150,49,77,75,75,18,12);
  oval(sunny,0,220,44,17,24,15,10,7,-.75);
  oval(yellow,0,216,22,13,19,14,9,6,-1.1);
  for(const s of sides) {
    oval(0xffad13,s*82,66,-13,24,42,69,13,9,-.22);
    oval(sunny,s*85,72,-12,25,39,67,13,9,.16);
    for(let i=0;i<2;i++) {
      const y=63+15*i;
      cord(0xf9b21d,2.4,[[s*109,y+2,-5],[s*106,y,-36],[s*99,y+5,-54]],5);
    }
    oval(0xff9552,s*54,137,101,12,7,4,9,6,0,s*.8);
    oval(ink,s*38,164,112,13,16,9,12,8,0,s*.46);
    oval(0xffffff,s*38-3,170,120+s*1.6,4.8,5,3.3,8,5);
    oval(0xffddac,s*42,158,119,2.1,2,1.8,6,4);
  }
  // Two soft lobes leave a dark smiling seam along the bill.
  oval(0xfc691e,0,121,125,43,14,35,14,8);
  oval(0xa33820,0,126,127,45,7,38,14,7);
  oval(0xff8322,0,134,127,48,13,40,16,9,-.05);
  for(const s of sides) oval(0xa74524,13*s,146,133,3,1.5,4.7,7,5);
}

function bunny({oval,cord}) {
  const lilac=0xb697e7, light=0xd0b6f4, rose=0xff9bc4;
  for(const s of sides) {
    const lean=s<0?.37:-.21, y=s<0?235:239;
    oval(lilac,s*40,y,-6,20,59,16,12,8,-.12,0,lean);
    oval(rose,s*40,y,5,12,46,8,10,7,-.12,0,lean);
  }
  oval(lilac,0,72,-3,57,65,48,14,9);
  oval(ivory,0,66,32,38,43,16,12,8);
  oval(ivory,0,49,-49,24,23,23,10,7);
  for(const s of sides){
    oval(light,s*55,76,13,19,36,23,10,7,-.47,0,.3*s);
    oval(light,s*38,26,29,28,26,36,11,8,.16);
    oval(rose,s*38,25,61,15,13,6,9,6);
    for(let j=-1;j<=1;j++) oval(0xffdae0,s*38+8*j,38-Math.abs(j)*2,57,3.4,4.7,4,6,4);
  }
  oval(light,0,160,4,72,60,56,18,12);
  for(const s of sides){
    oval(rose,s*48,147,45,11,6,5,9,5,0,s*.65);
    oval(ink,s*31,165,54,9,11,7,11,8,0,s*.34);
    oval(0xffffff,s*31-2.6,169,60+s,3.2,3.5,2.4,7,5);
    oval(ivory,11*s,145,56,17,13,10,10,7);
    cord(ink,1.7,[[0,150,66],[0,144,66],[s*7,141,66],[s*13,144,66]],6);
    // Berry-pink bow and a small gold bell under the chin.
    oval(0xef3f7b,s*16,108,50,17,13,9,10,7,0,0,s*.19);
    oval(0xff84a9,s*17,111,57,9,3,2,7,5,0,0,s*.23);
  }
  oval(0xe95481,0,151,66,8,5.7,5,10,6);
  oval(gold,0,108,57,9,10,8,10,7);
  oval(ivory,-2,112,64,2,2,1,6,4);
}

function rope({add,oval,cord}) {
  const colors=[teal,coral,gold];
  // Three continuous strands twisted around a slightly drooping centre line.
  for (let i=0;i<3;i++) {
    const points=[];
    for(let k=0;k<=36;k++){
      const t=k/18-1, a=t*tau*2+i*tau/3;
      points.push([t*112,10*sin(a)+11*t*t-5,10*cos(a)]);
    }
    cord(colors[i],11,points,36,6);
  }
  for (const s of sides) {
    const tint=s>0?teal:coral;
    oval(tint,116*s,6,0,31,32,32,10,7);
    // Wrap a three-lobed overhand knot around the core.
    const loop=[];
    for(let i=0;i<36;i++) {
      const a=tau*i/36, r=23+8*cos(3*a);
      loop.push([s*(116+17*sin(3*a)),6+r*cos(2*a),r*sin(2*a)]);
    }
    cord(s>0?coral:teal,10,loop,42,6,true);
    add(new T.CylinderGeometry(18,18,20,12).rotateZ(PI/2).translate(151*s,5,0),gold);
    for (const x of [146,157]) {
      add(new T.TorusGeometry(17,3,5,10).rotateY(PI/2).translate(x*s,5,0),ivory);
    }
    for (let i=0;i<9;i++) {
      const a=i*tau/9, reach=192+8*cos(a*3);
      const y=26*sin(a)-5, z=26*cos(a);
      cord(colors[i%3],6,[[s*155,5+10*sin(a),10*cos(a)],
        [s*174,5+18*sin(a+.2),18*cos(a+.2)],[s*reach,y,z]],4);
      oval(colors[i%3],s*reach,y,z,6,6,6,6,4);
    }
  }
}

export function makeToy(id) {
  const m=model();
  if (id==='duck') duck(m);
  else if (id==='bunny') bunny(m);
  else if (id==='rope') rope(m);
  else throw new RangeError('Unknown fetch toy ' + id);
  const span = id==='rope' ? .4 : id==='bunny' ? .296 : .284;
  return m.finish(id,span,id==='duck');
}

export function makeBasket() {
  const {add,oval,finish}=model();
  const mint=0x73d2c4, lagoon=0x48abac, lining=0x92ded0;
  // A soft pad supports the toys high enough for a puppy to reach them.
  oval(0x9be2d9,0,82,0,313,73,313,24,10);
  add(new T.TorusGeometry(289,14,6,28).rotateX(PI/2).translate(0,116,0),0xb6eee0);
  add(new T.CylinderGeometry(316,311,17,32).translate(0,8.5,0),lining);
  const profile=[[311,3],[319,10],[366,194],[343,194],[297,16]].map(p=>new T.Vector2(...p));
  add(new T.LatheGeometry(profile,32),lagoon);

  // Each course passes alternately in front of and behind the uprights.
  for(let i=0;i<16;i++){
    const a=tau*i/16;
    add(new T.CylinderGeometry(11,11,179,6,1,true).rotateZ(-.244)
      .translate(341,96,0).rotateY(a),0x89dece);
  }
  for(let row=0;row<5;row++){
    const y=25+34*row, radius=317+.25*y;
    const ring=new T.TorusGeometry(radius,16,6,40).rotateX(PI/2);
    const p=ring.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i), z=p.getZ(i), a=Math.atan2(z,x);
      const offset=7*cos(a*8+PI*row);
      p.setXYZ(i,x+offset*cos(a),y+p.getY(i)*1.33,z+offset*sin(a));
    }
    add(ring,row%2 ? 0x60c6bf : mint);
  }
  add(new T.TorusGeometry(363,27,8,36).rotateX(PI/2).translate(0,193,0),ivory);

  // An appliqué follows the slope of the basket's front.
  oval(ivory,0,95,361,70,65,15,16,9,.235);
  oval(0xff7b78,0,82,373,31,21,7,10,6,.23);
  oval(0xff7b78,0,95,375,19,17,7,9,6,.23);
  for (const s of sides) {
    oval(0xff7b78,s*15,127,380,11,14,7,8,6,.23,0,-s*.18);
    oval(0xff7b78,s*38,109,376,10,13,7,8,6,.23,0,-s*.47);
  }
  return finish('Basket');
}
