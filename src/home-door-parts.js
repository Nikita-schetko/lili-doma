import * as T from 'three';
import {group,box,ball,cyl,rod} from './kit.js';
import {forge,doorMaterial,lightPatches} from './yard/door-mesh.js';
import {lay} from './yard/door-paint.js';
import {stairPlan,floors} from './stairs-paint.js';
import {above,cage} from './stairs-parts.js';

// The leaf of the front door as one sees it from the hall, with the sign that leads out, and
// behind it our landing on the fourth floor with the lift, a window and the neighbours' door, see
// stairs-parts.js. One mesh that is always there; a second one for the lamplight on the floor only
// while the door is open. The frame around the hole is part of the wall, `frontFrame` is called by
// world.js.
const PI=Math.PI,at=5.2,half=.552,top=2.05;
const wood=0xd8604c,pale=0xfff1dd,trim=0xe9cfae,brass=0xe5a94a;
const plan={w:1024,h:512,parts:[...stairPlan(0,0),['out',520,0,480,182],['mat',520,200,300,166],['white',990,480,30,30]]};

export function frontFrame(g){
  for(const k of [-1,1])box(g,0xc59475,k*(half+.075),1.1,.05,.13,2.2,.07,.02);box(g,0xc59475,0,top+.085,.05,2*half+.28,.14,.07,.02);
  for(const k of [-1,1])box(g,0xfff4e4,k*(half+.016),1.03,.03,.034,top,.09,.006);box(g,0xfff4e4,0,top+.012,.03,2*half+.06,.034,.09,.006);
  box(g,0x8f6a52,0,.012,.03,2*half,.024,.1,.004)
}
export function makeHallDoor(scene,lightDevice,winter=false){
  const size=lightDevice?.5:1,paint=lay(plan,size,winter),f=forge(paint.rects);
  // As one looks out: x to the right, the landing goes on into −z.
  above(f,group(new T.Group(),0,0,at,PI));
  {
    const g=group(new T.Group(),0,0,at,PI),z=.0;
    // Wall-local: x to the right, z into the room. Outside it is as red as in the yard.
    for(const k of [-1,1]){box(g,pale,k*(half-.06),(top+.03)/2,z+.012,.12,top-.03,.03,.004);box(g,wood,k*(half-.06),(top+.03)/2,z-.02,.12,top-.03,.03)}
    for(const [a,b] of [[.03,.2],[.86,1.44],[1.94,top]]){box(g,pale,0,(a+b)/2,z+.012,2*half-.22,b-a,.03);box(g,wood,0,(a+b)/2,z-.02,2*half-.22,b-a,.03)}
    box(g,trim,0,.53,z+.004,2*half-.24,.68,.026);box(g,wood,0,.53,z-.02,2*half-.24,.68,.026);box(g,pale,0,.53,z+.012,2*half-.42,.5,.03,.01);
    box(g,pale,0,1.69,z+.008,.03,.52,.034);for(const k of [-1,1])box(g,trim,k*.437,1.69,z+.02,.016,.52,.022);for(const y of [1.437,1.943])box(g,trim,0,y,z+.02,.89,.016,.022);
    // The handle, on the free side of the leaf.
    box(g,brass,.47,1.0,z+.034,.055,.2,.014,.005);rod(g,brass,[.47,1.03,z+.04],[.47,1.03,z+.085],.013);rod(g,brass,[.47,1.03,z+.083],[.35,1.03,z+.083],.014);ball(g,brass,.35,1.03,z+.083,.016);cyl(g,brass,.47,.94,z+.043,.012,.012,.012,10).rotation.x=PI/2;
    // The sign that leads out.
    box(g,0xdfe5e8,-.02,1.155,z+.036,.83,.33,.022,.006);
    f.solid(g,1,0);
    const W=(x,y,q)=>[-x,y,at-q];
    f.quad([W(-.425,1.0,z+.049),W(.385,1.0,z+.049),W(.385,1.31,z+.049),W(-.425,1.31,z+.049)],'out',{leaf:1,glow:.3});
    // The mat: here they stand when they have come home.
    f.quad([W(-.5,.0285,.61),W(.5,.0285,.61),W(.5,.0285,.09),W(-.5,.0285,.09)],'mat',{glow:.06})
  }
  const texture=new T.CanvasTexture(paint.canvas),material=doorMaterial(texture,{x:half,z:at-.02},{along:[-1,0],strip:paint.rects.digits.w/floors}),mesh=f.build(material);
  texture.anisotropy=4;mesh.name='HallDoor';mesh.receiveShadow=true;scene.add(mesh);
  // From the other rooms it is not drawn. The leaf swings out of its place: a little more room.
  mesh.geometry.computeBoundingSphere();mesh.geometry.boundingSphere.radius+=.6;mesh.frustumCulled=true;
  const beam=lightPatches([
    {n:8,m:9,shape:(u,t)=>[(u-.5)*(1.0+.7*t),.031,at-.03-2.5*t],light:(u,t)=>.2*Math.sin(PI*u)**.8*(1-t)**1.4}
  ],0xffc887);
  scene.add(beam);
  const {shine,slide,digit,swing}=material.userData;let shown=winter;
  return {mesh,beam,reduced:matchMedia('(prefers-reduced-motion:reduce)').matches,
    // `ride` is the state of the lift, see lift.js.
    update(open,winter,ride){
      // In the window on the landing it is the season of the yard.
      if(winter!==shown){shown=winter;paint.again('window',winter);texture.needsUpdate=true}
      swing.value=1.75*open;shine.value.set(ride.lamp,ride.cabin);slide.value=ride.open*cage.go;digit.value=ride.digit;
      beam.visible=open>.02;beam.material.opacity=open*(.45+.55*Math.max(ride.lamp,ride.cabin))
    },
    // A little after the start, so that nothing is held up.
    rest(){if(beam.visible){beam.visible=false;swing.value=0;shine.value.set(0,0);slide.value=0}}}
}
