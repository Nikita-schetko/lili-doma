import * as T from 'three';
import {group, box, cyl} from './kit.js';

const tau = 2 * Math.PI;
const rounded = (v, power) => Math.sign(v) * Math.abs(v) ** power;

function fabric(parent, color, points, faces) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  parent.add(new T.Mesh(geo, new T.MeshLambertMaterial({color})));
}

// Each contour runs counterclockwise as seen from the front of the fabric.
function join(faces, front, back) {
  for (let i = 0; i < front.length; i++) {
    const j = (i + 1) % front.length;
    faces.push(front[i], back[i], front[j], front[j], back[i], back[j]);
  }
}

function cushion(parent, side) {
  const part = group(parent, side * .421, .708, .21);
  part.rotation.x = -.174;
  part.rotation.z = side * .009;
  const nx = 32, ny = 22, points = [], faces = [];
  const index = (i,j) => j * (nx + 1) + i;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const u = i * 2 / nx - 1, v = j * 2 / ny - 1;
    const corner = Math.abs(u * v) ** 5;
    const x = u * (.406 - .017 * corner);
    const y = v * (.264 - .019 * corner) + .004 * Math.sin(5*u + side) * v**4;
    let z = .101 - .045 * u**6 - .042 * v**6 - .007 * (u*u + v*v) + .016 * corner;
    // Two deep tucks. The folds narrow as they converge on the stitching.
    for (const sign of [-1,1]) {
      const dx = x - sign*.1776, dy = y - .01 * side * sign;
      const r = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);
      z -= .054 * Math.exp(-r*r/.0034) + .019 * Math.exp(-r*r/.00042);
      z -= .023 * Math.exp(-r*r/.013) * Math.sin(2*angle + side*.19 + sign*.47)**6;
      z += .006 * Math.cos(5*angle + sign) * Math.exp(-r*r/.014);
    }
    // Small puckers along the top edge and the two ends.
    z += .01 * v**4 * Math.sin(32*u + 3*v + side) + .006 * u**6 * Math.cos(23*v + 4*u);
    points.push(x, y, z);
    if (i && j) {
      const a = index(i-1, j-1), b = index(i-1, j);
      faces.push(a, a+1, b, b, a+1, b+1);
    }
  }
  const edge = [];
  for (let i=0; i<nx; i++) edge.push(index(i, 0));
  for (let j=0; j<ny; j++) edge.push(index(nx, j));
  for (let i=nx; i>0; i--) edge.push(index(i, ny));
  for (let j=ny; j>0; j--) edge.push(index(0, j));
  let ring = edge;
  for (const [scale, depth] of [[1.031, -.009], [1.019, -.056], [.96, -.09]]) {
    const next = edge.map(k => {
      const x = points[3*k], y = points[3*k+1];
      const crease = .003 * Math.sin(60*x + 75*y + side);
      return points.push(x*scale, y*scale + crease, depth + crease)/3 - 1;
    });
    join(faces, ring, next);
    ring = next;
  }
  const center = points.push(0,0,-.091)/3 - 1;
  for (let i=0; i<ring.length; i++) faces.push(center, ring[(i+1)%ring.length], ring[i]);
  fabric(part, 0xa59087, points, faces);
}

// Lathed sections with rounded rectangular cross-sections, from front to back.
function padded(parent, color, steps, sections) {
  const points = [], faces = [];
  let prev;
  for (const [z, rx, ry, centerY, power] of sections) {
    const ring = [];
    for (let i = 0; i < steps; i++) {
      const angle = tau * i / steps;
      ring.push(points.push(rx * rounded(Math.cos(angle),power),
                           centerY + ry * rounded(Math.sin(angle),power), z)/3 - 1);
    }
    if (prev) join(faces, prev, ring);
    else {
      const center = points.push(0,centerY,z)/3 - 1;
      for (let i=0; i<steps; i++) faces.push(center, ring[i], ring[(i+1)%steps]);
    }
    prev = ring;
  }
  const center = points.push(0,sections[sections.length-1][3],sections[sections.length-1][0])/3 - 1;
  for (let i=0; i<steps; i++) faces.push(center, prev[(i+1)%steps], prev[i]);
  fabric(parent, color, points, faces);
}

function remote(parent) {
  const r = group(parent, -.65, .479, .547, -.19);
  r.rotation.z = .035;
  r.rotation.x = .016;
  const dark = 0x49494c;
  box(r, 0xfaf8ef, 0,0,0, .049,.017,.161,.008);
  cyl(r, dark, 0,.009,-.028, .016,.016,.003,16);
  cyl(r, 0x827d7a, 0,.011,-.028, .009,.009,.002,12);
  for (const x of [-.011,.011]) {
    cyl(r, x < 0 ? 0xad4940 : dark, x,.009,-.061, .005,.005,.003,8);
    box(r, dark, x,.009,.014, .008,.003,.023);
  }
  cyl(r, dark, 0,.009,-.003, .004,.004,.003,8);
}

export function kitchenSofa(f) {
  for (const x of [-.843,.843]) for (const z of [.114,.709])
    cyl(f, 0x4d3934, x,.067,z, .035,.027,.134,8);
  box(f, 0x70615c, 0,.173,.371, 1.811,.127,.658,.039);
  box(f, 0x958079, 0,.515,.078, 1.872,.798,.15,.061);
  for (const side of [-1,1]) {
    const seat = group(f, side * .421, 0, .464);
    seat.rotation.x = -Math.PI/2;
    // A pinched seam in the front roll separates the seat from its skirt.
    padded(seat, 0xa28e86, 32, [
      [.473,.218,.164,0,.4], [.465,.358,.285,0,.31],
      [.453,.396,.318,0,.24], [.431,.414,.334,0,.21],
      [.401,.419,.34,0,.18], [.302,.419,.34,0,.18],
      [.287,.414,.333,0,.18], [.28,.417,.338,0,.18],
      [.215,.417,.338,0,.18], [.151,.416,.334,0,.18],
      [.124,.409,.324,0,.18], [.117,.392,.31,0,.22]
    ]);
    const arm = group(f, side*.904, 0, 0);
    padded(arm, 0x99847c, 20, [
      [.791,.022,.161,.363,.56], [.782,.046,.212,.373,.55],
      [.764,.058,.239,.386,.51], [.738,.063,.256,.395,.46],
      [.702,.064,.264,.401,.41], [.61,.064,.268,.404,.39],
      [.34,.064,.277,.41,.4], [.133,.064,.293,.422,.44],
      [.077,.063,.297,.426,.47], [.046,.055,.281,.426,.52],
      [.027,.032,.243,.426,.6]
    ]);
    cushion(f, side);
  }
  remote(f);
}
