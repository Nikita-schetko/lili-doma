// A pancake is cut *after* we take its portrait for the book. All three pieces
// share the cook's texture. The little biscuits for the animals are separate.
import * as T from 'three';
import {ball,box,cyl,group,torus,bake} from '../kit.js';
import {cooks,table} from './pancakes.js';

const {min,max,PI,cos,sin}=Math,third=2*PI/3;
const first=PI*1.36;
function ease(t,a,b){const v=max(0,min(1,(t-a)/(b-a)));return v*v*(3-2*v)}
function sector(parent,i,skin,own){
  const a=first+third*i,start=a-third/2;
  const slice=group(parent),crust=group(slice);
  // CircleGeometry and the cylinder's top start at right angles to one another.
  const top=new T.Mesh(own(new T.CircleGeometry(.149,24,start,third)),skin);
  top.rotation.x=-PI/2;top.position.y=.007;slice.add(top);
  const body=new T.CylinderGeometry(.149,.147,.012,24,1,false,start+PI/2,third);
  const toast=new T.Mesh(body,new T.MeshLambertMaterial({color:0xd88b3e}));
  crust.add(toast);
  for(const direction of [start,start+third]){
    const edge=group(crust,0,0,0,direction);
    box(edge,0xffcf77,.074,0,0,.148,.012,.001);
    box(edge,0xe39537,.074,-.004,0,.148,.002,.0012)
  }
  own(bake(crust).geometry);body.dispose();toast.material.dispose();
  const trail=group(parent);
  for(let j=0;j<9;j++){
    const r=.04+.088*((j*7+i)%11)/11;
    ball(trail,j%3?0xe0a047:0xf2bf79,r*cos(a+.58*sin(7*j)),.002,-r*sin(a+.58*sin(7*j)),.0019+.001*(j%3),.002,.0029)
  }
  if(i!==1)blueberry(trail,.116*cos(a+.44),.013,-.116*sin(a+.44),.014);
  own(bake(trail).geometry);
  return {slice,trail,a}
}
function blueberry(p,x,y,z,r){
  ball(p,0x48367e,x,y,z,r,.93*r,r);
  ball(p,0x24224e,x,y+r*.87,z,r*.44,r*.13,r*.44);
  ball(p,0xc7cffd,x-r*.5,y+r*.55,z+r*.55,r*.19)
}
function fruit(p,type){
  if(type===0){
    ball(p,0xe53043,0,.028,.006,.024,.018,.021);
    for(let i=-2;i<=2;i++)ball(p,0xffde8a,i*.007,.037+i%2*.003,.021-.001*i*i,.00175);
    for(const k of [-1,1])ball(p,0x6dbe43,k*.012,.045,.002,.016,.004,.007).rotation.z=k*.3
  }else if(type===1){
    blueberry(p,.01,.032,.005,.016);blueberry(p,-.015,.026,-.001,.014)
  }else{
    cyl(p,0xffdc72,0,.025,0,.026,.026,.012,18);
    cyl(p,0xfff1ba,0,.031,0,.022,.022,.002,18);
    for(let i=0;i<6;i++)ball(p,0xbb8235,.009*sin(i*PI/3),.032,.009*cos(i*PI/3),.002)
  }
}
// The slice rolls into a bite with a sliver of jam inside each end.
function crepe(p,type){
  const jam=type===1?0x743273:0xd93047;
  cyl(p,0xffb34e,0,0,0,.024,.024,.093,20).rotation.z=PI/2;
  for(const k of [-1,1]){
    cyl(p,jam,k*.047,0,0,.020,.020,.002,20).rotation.z=PI/2;
    torus(p,0xffd679,k*.048,0,0,.014,.003).rotation.y=PI/2;
    ball(p,0xbc6528,-.025*k,-.005,.023,.006,.003,.0015)
  }
  box(p,0xf4ce77,0,-.012,.019,.092,.008,.007,.003);
  fruit(p,type)
}
function heart(p,color){
  for(const k of [-1,1])ball(p,color,k*.011,.004,0,.016,.026,.009).rotation.z=-k*.68;
  ball(p,color,0,-.011,0,.016,.012,.008)
}
function biscuit(p,type){
  const toast=0xd28a45,baked=0xffc273;
  if(!type){
    box(p,toast,0,0,0,.092,.027,.018,.008);
    for(const x of [-1,1])for(const y of [-1,1])ball(p,baked,x*.038,y*.012,0,.016,.016,.011)
  }else if(type===1){
    ball(p,toast,.006,0,0,.039,.026,.013);
    for(const k of [-1,1])ball(p,baked,-.035,k*.008,0,.009,.023,.009).rotation.z=.51*k;
    ball(p,0x573631,.026,.007,.011,.0045)
  }else{
    const box=group(p);box.scale.setScalar(1.45);heart(box,baked);
    heart(group(p,0,0,.009),0xb75d38)
  }
  for(let i=-1;i<=1;i++)ball(p,0x955329,i*.009,0,type===2?.018:.011,.0021)
}
function snacks(parent,own){
  const templates=[];
  function model(index,build){
    if(!templates[index]){
      const shape=new T.Group();build(shape);
      const mesh=bake(shape);own(mesh.geometry);templates[index]=mesh
    }
    const mesh=templates[index].clone();parent.add(mesh);return mesh
  }
  return cooks.map((h,i)=>{
    const morsel=group(parent);
    for(let j=0;j<3;j++){
      const mesh=model(j+(i?3:0),p=>i?biscuit(p,j):crepe(p,j));morsel.add(mesh)
    }
    const joy=model(6,p=>heart(p,0xff546e));
    const crumbs=Array.from({length:6},(_,k)=>ball(parent,k%2?0xffcf79:0xe49e4f,0,0,0,.004));
    return {morsel,joy,crumbs}
  })
}
// The kitchen workbench faces across the room. Its local XYZ axes are Z,Y,-X.
const point=(v,target)=>target.set(v.z,v.y,-v.x);
export function breakfastDishes(parent,cake,models){
  const disposable=[],own=geometry=>{disposable.push(geometry);return geometry};
  const set=group(parent),tray=group(set,table.z,table.y+.017,-table.x);
  const slices=[0,1,2].map(i=>sector(tray,i,cake.skin,own)),servings=snacks(set,own);
  const hand=new T.Vector3(),mouth=new T.Vector3(),start=new T.Vector3(),v=new T.Vector3();
  function update(g,w,on){
    const m=g.meal;
    set.visible=!!(on&&m&&m.phase!=='idle');
    if(!set.visible)return;
    const {phase,t,round}=m,bite=phase==='bite',gift=phase==='gift',busy=bite||gift;
    if(!gift)cake.root.visible=false;
    for(let i=0;i<3;i++){
      const {slice,trail,a}=slices[i],gone=!gift&&(phase==='done'||i<round);
      const lift=bite&&i===round?ease(t,.14,.70):0;
      slice.visible=!gift&&!gone&&lift<1;
      trail.visible=gone||lift>.46;
      if(!slice.visible)continue;
      const split=round===0&&phase==='pick'?ease(t,.02,.5):1;
      const d=.004*split+.07*lift;
      slice.position.set(cos(a)*d,.007+.066*lift,-sin(a)*d);
      slice.scale.setScalar(1-lift);slice.rotation.z=.24*lift
    }
    const diners=g.diners&&g.diners();
    for(let i=0;i<cooks.length;i++){
      const h=cooks[i],model=models[h],b=w.body(h),seat=1<<i;
      const {morsel,joy,crumbs}=servings[i];
      const selected=!!((busy?m.mask:phase==='pick'?m.ready:0)&seat)&&!!model&&!!b&&(!diners||diners.includes(h));
      const active=selected&&busy,chew=active&&t>=1.5&&t<2.04;
      morsel.visible=selected&&(!busy||t<1.75);
      joy.visible=active&&t>=2.36&&t<3.21;
      for(const c of crumbs)c.visible=chew;
      if(!morsel.visible&&!joy.visible&&!chew)continue;
      const angle=Math.atan2(b.x-table.x,b.z-table.z),pet=i!==0;
      model.root.updateMatrixWorld(true);
      if(!pet){
        point(model.points.palm[0].getWorldPosition(v),hand);hand.y+=.03;
        point(model.points.mouth.getWorldPosition(v),mouth)
      }else{
        if(i===1)model.grip.localToWorld(v.set(0,.004,-.031*ease(t,1.32,1.57)));
        else model.points.nose.localToWorld(v.set(0,-.026,-.010));
        point(v,mouth)
      }
      if(morsel.visible){
        const flavour=g.wish(h);
        for(let j=0;j<3;j++)morsel.children[j].visible=j===flavour;
        const a=pet||gift?angle:first+third*round;
        const radius=pet||gift?.182:.084;
        start.set(table.z+radius*cos(a),table.y+(pet||gift?.056:.058),-table.x-radius*sin(a));
        // The biscuit turns on a short ballistic toss. It arrives while
        // the jaw is open and then rides the muzzle during the bite.
        const fly=!active?0:pet?max(0,min(1,(t-.96)/.42)):ease(t,.19,.56);
        const biteIn=active?ease(t,1.47,1.75):0;
        morsel.position.copy(start).lerp(pet?mouth:hand,fly);
        morsel.position.y+=pet?(i===1?.11:.085)*4*fly*(1-fly):.046*sin(PI*fly);
        if(!pet&&active)morsel.position.lerp(mouth,.59*ease(t,1.16,1.47)+.41*biteIn);
        const squeeze=active?ease(t,1.24,1.5):0;
        morsel.rotation.set(pet?-.45*(1-fly):.64+.32*fly,-.38,pet?(i===2?-1:1)*(.83*sin(PI*fly)-.22*fly):.13*sin(PI*fly));
        morsel.scale.setScalar((1-biteIn)*(1-squeeze*(pet?.4:.46)))
      }
      if(chew){
        const u=(t-1.5)/.54;
        for(let j=0;j<crumbs.length;j++){
          const c=crumbs[j],d=u*(.05+.014*j),a=j*2.4;
          c.position.set(mouth.x+d*cos(a),mouth.y+u*(.20+.035*(j%3)-.45*u),mouth.z+d*sin(a));
          c.scale.setScalar(.0055*(1-u))
        }
      }
      if(joy.visible){
        const u=(t-2.36)/.85;
        joy.position.set(mouth.x+.14+.025*sin(PI*2*u),mouth.y+.13+.24*u,mouth.z+.025);
        joy.rotation.set(-.22,-.4,.2*sin(PI*2*u));joy.scale.setScalar(1.55*sin(PI*u))
      }
    }
  }
  return {update,dispose(){for(const geo of disposable)geo.dispose()}}
}
