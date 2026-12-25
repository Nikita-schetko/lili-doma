import * as T from 'three';
import {sculpt} from '../items.js';
import {bike as B,ramps,ramp} from './bike-places.js';

// The bicycle, a rubber duck and the two ramps, all of them our own shapes. The bicycle is a merry
// little animal: two eyes and a smile on the front of its basket. At rest it is one mesh, on the way
// five, so that the wheels, the pedals and the bar can turn. The measures stand in bike-places.js.
const {PI,sin,cos}=Math,V=(x,y,z)=>new T.Vector3(x,y,z);
const RED=0xee4d68,DEEP=0xc9304f,SUN=0xffcf45,TYRE=0x3b4150,RIM=0xfff3dc,STEEL=0xc9d2da,WICKER=0xdba868,DARKW=0xb98046,GRIP=0x35b7b0,WOOD=0xd99a55;

const pipe=(m,c,points,r=.013,n=8,sides=7,paint)=>m.add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),n,r,sides),c,paint);
const rod=(m,c,a,b,r=.012,sides=6)=>{
  const d=V(...b).sub(V(...a)),g=new T.CylinderGeometry(r,r,d.length(),sides,1,sides<6);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()));const o=V(...a).addScaledVector(d,.5);return m.add(g.translate(o.x,o.y,o.z),c)
};
const box=(m,c,x,y,z,w,h,d,rx=0,rz=0)=>m.add(new T.BoxGeometry(w,h,d).rotateX(rx).rotateZ(rz).translate(x,y,z),c);
const egg=(m,c,x,y,z,rx,ry=rx,rz=rx,u=10,v=7)=>m.oval(c,x,y,z,rx,ry,rz,u,v);
// A strip over a wheel, from one angle to another. 0 is straight ahead, PI/2 up.
function mudguard(m,c,z,from,to,r=.212,w=.052){
  const n=9,pos=[],idx=[];
  for(let i=0;i<=n;i++){const a=from+(to-from)*i/n;for(const [s,q] of [[-1,-.008],[-.6,0],[.6,0],[1,-.008]])pos.push(s*w/2,B.wheel+sin(a)*(r+q),z+cos(a)*(r+q))}
  for(let i=0;i<n;i++)for(let k=0;k<3;k++){const a=i*4+k,b=a+4;idx.push(a,b,a+1,a+1,b,b+1,a,a+1,b,a+1,b+1,b)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);
  const nor=[];for(let i=0;i<=n;i++){const a=from+(to-from)*i/n;for(let k=0;k<4;k++)nor.push(0,sin(a),cos(a))}g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));return m.add(g,c)
}
function wheel(m){
  m.add(new T.TorusGeometry(B.wheel-.021,.021,5,20).rotateY(PI/2),TYRE);
  m.add(new T.TorusGeometry(B.wheel-.043,.0085,3,16).rotateY(PI/2),RIM);
  for(let i=0;i<8;i++){const a=i/8*2*PI;rod(m,STEEL,[i%2?.012:-.012,0,0],[0,sin(a)*(B.wheel-.045),cos(a)*(B.wheel-.045)],.0028,3)}
  m.add(new T.CylinderGeometry(.017,.017,.05,8).rotateZ(PI/2),SUN);
  // A flower of card between the spokes: one sees that it turns.
  for(let i=0;i<5;i++){const a=i/5*2*PI;egg(m,i%2?0xffffff:0xffe3ec,.006,sin(a+.4)*.092,cos(a+.4)*.092,.006,.024,.024,5,3)}
}
// A clipped rectangle of wicker, seen from above.
const loop=(y,k)=>{const w=B.basket.w/2*k,d=B.basket.d/2*k,z=B.basket.z-B.axle,r=.05,p=[];for(const [sx,sz] of [[1,1],[-1,1],[-1,-1],[1,-1]]){const a=[sx*(w-r),y,z+sz*d],b=[sx*w,y,z+sz*(d-r)];p.push(...(sx*sz>0?[b,a]:[a,b]))}return p.map(q=>V(...q))};
function basket(m){
  const y0=B.basket.y-.025,h=B.basket.h;
  for(const [y,k,r,c] of [[0,.80,.011,DARKW],[.045,.86,.009,WICKER],[.085,.905,.009,DARKW],[.125,.95,.009,WICKER],[h,1,.0145,DARKW]])m.add(new T.TubeGeometry(new T.CatmullRomCurve3(loop(y0+y,k),true,'catmullrom',.25),k===1?16:12,r,k===1?4:3,true),c);
  // The wall between the hoops, thin, seen from both sides.
  const a=loop(y0,.80),b=loop(y0+h,1),pos=[],idx=[],nor=[];a.forEach((p,i)=>{const q=b[i],x=p.x,z=p.z-(B.basket.z-B.axle),l=Math.hypot(x,z);pos.push(p.x,p.y,p.z,q.x,q.y,q.z);nor.push(x/l,.2,z/l,x/l,.2,z/l)});
  for(let i=0;i<8;i++){const p=i*2,q=(i+1)%8*2;idx.push(p,q,p+1,p+1,q,q+1,p,p+1,q,p+1,q+1,q)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(32),2));g.setIndex(idx);m.add(g,0xe9bd80);
  box(m,DARKW,0,y0,B.basket.z-B.axle,B.basket.w*.76,.012,B.basket.d*.74);
  // Its face.
  const zf=B.basket.z-B.axle+B.basket.d/2-.006,ye=y0+.088;
  for(const s of [-1,1]){
    egg(m,0xffffff,s*.062,ye,zf,.038,.042,.016,10,5);egg(m,0x2d2430,s*.056,ye-.004,zf+.012,.019,.024,.0085,8,4);egg(m,0xffffff,s*.056+.008,ye+.009,zf+.0195,.0065,.0065,.003,5,3);
    egg(m,0xff9aa8,s*.122,ye-.040,zf-.010,.021,.014,.010,7,3)
  }
  pipe(m,0x7a2436,[[-.042,ye-.050,zf+.006],[-.018,ye-.066,zf+.009],[.018,ye-.066,zf+.009],[.042,ye-.050,zf+.006]],.0062,6,4)
}
function fork(m){
  const z=v=>v-B.axle,f=z(B.front);
  for(const s of [-1,1])pipe(m,RED,[[s*.034,B.wheel,f],[s*.036,.33,f-.055],[s*.026,.425,z(.372)]],.0115,4,5);
  egg(m,DEEP,0,.43,z(.368),.034,.022,.026,7,4);rod(m,STEEL,[0,.43,z(.365)],[0,.72,z(.335)],.0135,8);
  mudguard(m,SUN,f,.35,2.45);rod(m,STEEL,[0,.51,z(.40)],[0,B.basket.y-.02,z(B.basket.z)-.05],.008,5);
  // The bar, two grips with ribbons, and the bell.
  pipe(m,STEEL,[[-.205,.782,z(.325)],[-.165,.782,z(.357)],[-.09,.772,z(.382)],[0,.735,z(.372)],[.09,.772,z(.382)],[.165,.782,z(.357)],[.205,.782,z(.325)]],.0115,10,4);
  for(const s of [-1,1]){
    pipe(m,GRIP,[[s*.120,.779,z(.378)],[s*.165,.782,z(.357)],[s*.214,.782,z(.318)]],.0175,3,6);
    [[RED,-.02,.0],[SUN,.0,-.012],[0xffffff,.018,.006]].forEach(([c,a,b],i)=>pipe(m,c,[[s*.215,.782,z(.317)],[s*(.236+.006*i),.768-.01*i,z(.294)+b],[s*(.240+a),.722+.012*i,z(.276)+b*1.6]],.0046,3,3))
  }
  m.add(new T.SphereGeometry(.029,9,3,0,2*PI,0,PI/2).translate(.082,.790,z(.392)),0xf4f7fa);egg(m,SUN,.082,.820,z(.392),.007,.006,.007,6,4);rod(m,STEEL,[.082,.79,z(.392)],[.118,.796,z(.40)],.005,5);
  basket(m)
}
function frame(m,whole){
  const {y,z}=B.crank;
  pipe(m,RED,[[0,.585,.338],[0,.47,.315],[0,.32,.235],[0,y+.005,z]],.0205,8,7);
  pipe(m,RED,[[0,.50,.330],[0,.385,.235],[0,.335,.10],[0,.345,-.005]],.0145,7,6);
  rod(m,DEEP,[0,.40,.362],[0,.625,.336],.0235,8);rod(m,RED,[0,y,z],[0,.40,-.012],.0175,8);rod(m,STEEL,[0,.39,-.010],[0,B.saddle-.004,-.024],.0115,6);
  for(const s of [-1,1]){pipe(m,RED,[[s*.018,y,z-.01],[s*.034,.196,-.10],[s*.036,B.wheel,B.rear]],.0095,4,5);pipe(m,RED,[[s*.014,.372,-.01],[s*.032,.29,-.14],[s*.036,B.wheel,B.rear]],.0085,4,5)}
  // Saddle: broad behind, narrow in front.
  egg(m,0x5a3a32,0,B.saddle+.010,-.046,.070,.030,.064,8,5);egg(m,0x5a3a32,0,B.saddle+.008,.030,.030,.022,.070,7,5);egg(m,SUN,0,B.saddle-.006,-.040,.060,.020,.054,8,5);
  mudguard(m,SUN,B.rear,.62,3.0);
  // The rack where a duck may sit, and a red lamp below it.
  const R=B.rack;for(const s of [-1,1]){rod(m,STEEL,[s*.042,R.y-.022,-.18],[s*.042,R.y-.022,-.46],.0075,5);rod(m,STEEL,[s*.040,B.wheel,B.rear],[s*.042,R.y-.022,-.40],.0065,5)}
  for(let i=0;i<4;i++)box(m,WOOD,0,R.y-.012,-.21-.075*i,.115,.012,.052);egg(m,0xff5b4a,0,R.y-.045,-.468,.024,.018,.013,8,5);
  // Chain guard with a stripe, on her right.
  box(m,RED,-.043,.205,-.07,.012,.052,.38);egg(m,RED,-.043,y,z,.009,.056,.056,9,4);box(m,RIM,-.0505,.206,-.07,.003,.014,.34);
  // The stand is only down when nobody rides.
  if(whole){rod(m,STEEL,[.028,.185,-.05],[.150,.012,-.085],.0085,6);egg(m,TYRE,.152,.012,-.086,.018,.010,.018,7,4)}
}
function crank(m){
  const {r,half}=B.crank;m.add(new T.CylinderGeometry(.034,.034,.008,12).rotateZ(PI/2).translate(-.030,0,0),STEEL);
  for(const s of [-1,1]){rod(m,STEEL,[-s*.052*-1,0,0],[s*.052,s<0?r:-r,0],.0085,5);box(m,GRIP,s*half,s<0?r:-r,0,.066,.016,.058);box(m,SUN,s*half,s<0?r:-r,.031,.05,.012,.006)}
}
export function duckShape(){
  const m=sculpt(),Y=0xffd83a,O=0xff8a2a;
  m.oval(Y,0,.080,-.012,.090,.076,.118,10,6,(p,n,c)=>{if(p.y<.03)c.offsetHSL(0,0,-.05)});m.oval(Y,0,.200,.062,.064,.062,.062,9,6);
  m.oval(Y,0,.124,-.122,.030,.034,.042,5,4);for(const s of [-1,1]){m.oval(0xffc61c,s*.080,.092,-.020,.019,.040,.064,6,3);m.oval(0x2b2430,s*.038,.218,.112,.0125,.0155,.0085,6,3);m.oval(0xffffff,s*.036,.224,.1195,.0045,.0045,.003,4,2)}
  m.oval(O,0,.190,.126,.034,.011,.028,7,4);m.oval(0xf07418,0,.178,.120,.026,.009,.022,6,3);return m.merge()
}
function rampShape(){
  const m=sculpt(),{half,long,top,high}=ramp,l=long-top,s=Math.hypot(l,high),a=Math.atan2(high,l),n=7;
  for(const q of ramps){
    for(const d of [-1,1]){
      for(let i=0;i<n;i++){
        const u=(i+.5)/n,z=d*(long-u*l),y=u*high;m.add(new T.BoxGeometry(half*2,.026,s/n-.010).rotateX(d*a).translate(q.x,y-.004,q.z+z),i%2?0xe9b26b:0xd99a55);
        // Arrows point up to the top.
        if(i%2===0)for(const k of [-1,1])m.add(new T.BoxGeometry(.055,.006,.235).rotateY(k*.95).rotateX(d*a).translate(q.x+k*.088,y+.0135,q.z+z),i===0?0xffffff:i===2?SUN:RED,null,.02)
      }
      // The sides are painted like a clown's trousers.
      for(const k of [-1,1]){const g=new T.BufferGeometry(),x=q.x+k*(half-.02);g.setAttribute('position',new T.Float32BufferAttribute([x,0,q.z+d*long,x,0,q.z,x,high-.01,q.z+d*top,x,high-.01,q.z],3));g.setIndex(d*k>0?[0,2,1,1,2,3]:[0,1,2,1,3,2]);g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(8),2));g.computeVertexNormals();m.add(g,k>0?0x4bb8c9:0xee6f86)}
    }
    m.add(new T.BoxGeometry(half*2+.03,.032,top*2+.02).translate(q.x,high-.006,q.z),RED);
    for(const k of [-1,1]){m.add(new T.CylinderGeometry(.013,.016,.52,6).translate(q.x+k*(half+.05),.26,q.z),0xffffff);const w=new T.BoxGeometry(.012,.13,.20).translate(q.x+k*(half+.05),.46,q.z-.10);m.add(w,k>0?SUN:RED)}
  }
  return m.merge()
}
export function makeBikeModel(){
  const matte=new T.MeshLambertMaterial({vertexColors:true}),mesh=f=>{const m=sculpt();f(m);const o=new T.Mesh(m.merge(),matte);o.receiveShadow=true;return o};
  const root=new T.Group(),whole=new T.Group(),live=new T.Group();root.name='Bicycle';root.rotation.order='YXZ';
  const add=(g,o,x,y,z)=>{o.position.set(x,y,z);g.add(o);return o};
  // At rest: everything in one.
  const all=sculpt(),steer=.25,part=(f,m)=>{const q=sculpt();f(q);for(const g of q.parts){g.applyMatrix4(m);all.parts.push(g)}},M=()=>new T.Matrix4();
  frame(all,true);part(fork,M().makeRotationY(steer).setPosition(0,0,B.axle));part(wheel,M().makeTranslation(0,B.wheel,B.rear));
  part(wheel,M().makeRotationY(steer).setPosition(sin(steer)*(B.front-B.axle),B.wheel,B.axle+cos(steer)*(B.front-B.axle)));part(crank,M().makeRotationX(.6).setPosition(0,B.crank.y,B.crank.z));
  const still=new T.Mesh(all.merge(),matte);still.receiveShadow=true;whole.add(still);
  const body=add(live,mesh(m=>frame(m,false)),0,0,0),bar=new T.Group();add(live,bar,0,0,B.axle);bar.add(mesh(fork));
  const hind=add(live,mesh(wheel),0,B.wheel,B.rear),front=add(bar,new T.Mesh(hind.geometry,matte),0,B.wheel,B.front-B.axle),pedals=add(live,mesh(crank),0,B.crank.y,B.crank.z);
  root.add(whole,live);live.visible=false;
  return {root,still,body,matte,
    // `b` as in bike.js. `riding`: somebody is on it, or it comes by itself.
    pose(b,riding){
      const r=(b.tumble||0)*2*PI,h=b.h+(b.whirl||0),s=.42*sin(r);whole.visible=!riding;live.visible=riding;
      root.position.set(b.x-sin(h)*s,.018+(b.y||0)+(b.rise||0)+.42*(1-cos(r)),b.z-cos(h)*s);root.rotation.set((b.tilt||0)+r,h,b.bank||0);
      if(riding){bar.rotation.y=b.steer;hind.rotation.x=front.rotation.x=b.roll;pedals.rotation.x=b.pedal}
    },
    ramps(){const o=new T.Mesh(rampShape(),matte);o.receiveShadow=true;o.name='Ramps';return o},duck:duckShape,
    cost(){let still_=0,on=0;whole.traverse(o=>{if(o.geometry)still_+=o.geometry.index.count/3});live.traverse(o=>{if(o.geometry)on+=o.geometry.index.count/3});return {rest:still_,riding:on}}}
}
