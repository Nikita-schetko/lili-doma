import * as T from 'three';
import {group,box,plane,cyl,ball,torus,bake,texture} from './kit.js';

const pvc=0xf8f8f6,seal=0x8c9298;
const doorX=.063, doorWidth=1.067;
export const opening=[[-.91,.755,'glass'],[doorX,doorWidth,'balcony']];

export function patioWindow(f,width){
  const w=width;
  // A single narrow casement next to the full-height balcony door.
  for(const dir of [-1,1]){
    box(f,pvc,dir*(w/2-.039),1.704,.011,.078,1.723,.122,.006);
    box(f,seal,dir*(w/2-.082),1.698,.023,.012,1.558,.032);
    box(f,pvc,dir*(w/2+.01),1.703,.105,.025,1.78,.135,.005);
  }
  for(const y of [.884,2.516]){
    box(f,pvc,0,y,.01,w,.084,.119,.007);
    box(f,seal,0,y+(y<1?.046:-.046),.023,w-.159,.01,.032);
  }
  box(f,pvc,0,.827,.104,w+.115,.058,.35,.008);
  box(f,pvc,.328,1.68,.09,.035,.127,.047,.009);
  box(f,pvc,.326,1.625,.134,.029,.159,.035,.013);
  // Low steel panel radiator and its vent grille.
  box(f,0xf3f3f2,-.026,.418,.115,w-.044,.51,.149,.013);
  box(f,0xd6d7d6,-.026,.668,.114,w-.064,.018,.127);
  for(let j=-16;j<=16;j++){
    box(f,0xfffefb,j*.02-.026,.678,.114,.011,.01,.122);
    box(f,0xe0dedc,j*.02-.026,.418,.19,.002,.446,.001);
  }
  for(const x of [-.22,.186])cyl(f,0xe1dcd7,x,.101,.119,.018,.018,.198,10);
  // A small faceted vase and a pebble on the sill.
  const vase=group(f,-.215,.859,.147);
  cyl(vase,0xc4d5d9,0,.047,0,.077,.049,.092,10);
  cyl(vase,0xe1eaeb,0,.113,0,.037,.077,.04,10);
  torus(vase,0xdbe7ec,0,.14,0,.036,.005).rotation.x=Math.PI/2;
  for(let i=0;i<10;i++){
    const z=group(vase,0,0,0,i*Math.PI/5);
    ball(z,0xe9f5fa,0,.068,.065,.006,.027,.006).rotation.x=.27;
  }
  ball(f,pvc,.201,.871,.161,.054,.016,.033);
}

// A moving sash stays separate from the baked apartment. The hinge swings
// clear before the dog reaches the threshold, also when approaching from outside.
export function patioDoor(scene,kitchen){
  const right=kitchen.x+doorX+doorWidth/2-.057, z=kitchen.z-kitchen.d/2;
  const hinge=group(scene,right,0,z-.069), w=doorWidth-.111;
  for(const x of [-w+.039,-.039]){
    box(hinge,pvc,x,1.285,0,.078,2.46,.072,.006);
    box(hinge,seal,x+(x<-.3?.042:-.042),1.29,0,.012,2.301,.033);
  }
  for(const y of [.097,.84,2.472])box(hinge,pvc,-w/2,y,0,w-.102,.088,.069,.005);
  for(const y of [.145,.794,.886,2.425])box(hinge,seal,-w/2,y,0,w-.159,.011,.033);
  for(const y of [.225,1.334,2.285])cyl(hinge,pvc,-.007,y,-.042,.016,.016,.123,10);
  box(hinge,pvc,-w+.038,1.125,.053,.042,.168,.035,.011);
  box(hinge,pvc,-w+.038,1.157,.086,.036,.035,.057,.009);
  box(hinge,pvc,-w+.038,1.085,.121,.031,.167,.034,.014);
  const batch=bake(hinge);batch.castShadow=false;
  const shine=texture(64,128,(c,w,h)=>{
    c.fillStyle='#e4f9ff0e';c.fillRect(0,0,w,h);
    c.transform(1,0,-.51,1,30,0);c.fillStyle='#ffffff29';
    c.fillRect(9,0,10,h);c.fillRect(21,0,3,h);
  });
  const glass=new T.MeshBasicMaterial({map:shine,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
  plane(hinge,glass,-w/2,1.29,0,w-.166,2.285);
  const mid=kitchen.x+doorX;
  return function update(p,camera,ball){
    const near=q=>Math.hypot(Math.max(0,Math.abs(q.x-mid)-.48)*.73,Math.max(0,q.z-z));
    const d=Math.min(near(p),near(camera),ball?near(ball):Infinity);
    const t=Math.min(1,Math.max(0,(1.53-d)/.96));
    hinge.rotation.y=-2.996*t*t*(3-2*t);
  };
}
