import * as T from 'three';
import {group, ball, cyl, solid} from './kit.js';

const rose = 0xe78993, blush = 0xffacac, plum = 0xbf6577;
const rounded = (t, power) => Math.sign(t) * Math.abs(t) ** power;

function fabric(parent, geometry, color) {
  geometry.computeVertexNormals();
  parent.add(new T.Mesh(geometry, new T.MeshLambertMaterial({color})));
}

// A single upholstered shell curves from one arm up around the back to the
// other arm. Seven shallow channels pinch the fabric at the crest.
function shell(f) {
  const points = [], faces = [];
  const contour = [[1,.57],[.96,.81],[.84,.926],[.62,.975],[.32,.995],
    [0,1],[-.32,.995],[-.62,.975],[-.84,.926],[-.97,.81],[-1,.57],
    [-.94,.22],[-.79,.056],[-.52,.008],[0,0],[.52,.008],[.79,.056],[.94,.22]];
  const n = contour.length;
  function section(a, z, height, scale, tuck = 0) {
    const start = points.length/3;
    for (const [u, v] of contour) {
      const r = .343 + .019*v + u * (.089 - tuck * .014*v) * scale;
      const y = .12 + (height - .12 - .011*tuck) * (.5 + (v-.5)*scale);
      points.push(Math.sin(a)*r, y, z - Math.cos(a)*r);
    }
    if (start) for (let i=0; i<n; i++) {
      const a = start + i, b = start + (i+1)%n;
      faces.push(a-n, b-n, a, a, b-n, b);
    }
  }
  const arm = [[.373,.506,.27],[.358,.517,.62],[.331,.533,.88],
    [.29,.541,.978],[.222,.55,1],[.105,.554,1]];
  for (const args of arm) section(-Math.PI/2,...args);
  for (let i=0; i<=35; i++) {
    const a = Math.PI * (i/35 - .5);
    const rise = Math.cos(a);
    section(a, -.008, .566 + .327 * rise**1.59, 1, i%5===0 ? rise : 0);
  }
  for (let i=arm.length-1; i>=0; i--) section(Math.PI/2,...arm[i]);
  const last = points.length/3 - n;
  for (let i=1; i<n-1; i++) faces.push(0, i+1, i, last, last+i, last+i+1);
  const geo = new T.BufferGeometry();
  geo.setIndex(faces);
  geo.setAttribute('position', new T.Float32BufferAttribute(points,3));
  fabric(f,geo,rose);
}

// Horizontal contours describe the padded base, the seat and the loose pillow.
function pad(f, color, w, h, d, power, segments, levels, piping) {
  const geo = new T.SphereGeometry(1,segments,levels);
  const p = geo.attributes.position;
  for (let i=0; i<p.count; i++) {
    p.setXYZ(i, rounded(p.getX(i),power)*w,
      rounded(p.getY(i),.62)*h, rounded(p.getZ(i),power)*d);
  }
  fabric(f,geo,color);
  if (!piping) return;
  const trim = new T.TorusGeometry(1,.004,5,segments);
  const q = trim.attributes.position;
  for (let i=0; i<q.count; i++) {
    const a = Math.PI*2 * (i%(segments+1)) / segments;
    const x = Math.cos(a), z = Math.sin(a);
    q.setXYZ(i, rounded(x,power)*w + q.getX(i)-x,
      -q.getZ(i), rounded(z,power)*d + q.getY(i)-z);
  }
  fabric(f,trim,piping);
}

function daisy(f) {
  const pillow = group(f,-.058,.533,-.168,-.135);
  pillow.rotation.x = -.413;
  pillow.rotation.z = -.158;
  const cushion = group(pillow);
  cushion.rotation.x = Math.PI/2;
  pad(cushion,0x68b8b5,.159,.069,.153,.47,20,12,0xb8e2d7);
  for (let i=0; i<7; i++) {
    const a = 2*Math.PI*i/7;
    const petal = ball(pillow,0xfff9e9,.059*Math.cos(a),.059*Math.sin(a),.066,.038,.024,.008);
    petal.rotation.z = a;
  }
  ball(pillow,0xffc54a,0,0,.071,.033,.033,.013);
}

export function armchair(g, x=1.37, z=-.14) {
  const f = group(g,x,0,z,-Math.PI/2-.158);
  for (const sx of [-1,1]) for (const sz of [-1,1]) {
    const leg = cyl(f,0xca8850,sx*.244,.0872,sz*.23,.038,.027,.169,10);
    leg.rotation.z = -sx*.097;
    leg.rotation.x = sz*.086;
  }
  pad(group(f,0,.19,.01),plum,.402,.101,.39,.63,24,10);
  shell(f);
  pad(group(f,0,.301,.079),blush,.302,.094,.353,.56,28,12,0xffdbbf);
  daisy(f);
  solid(g,x,z-.018,.905,.93,.893);
}
