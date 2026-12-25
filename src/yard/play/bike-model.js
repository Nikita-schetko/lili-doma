import * as T from 'three';
import {sculpt} from '../items.js';
import {bike as B,ramps,ramp,chalk} from './bike-places.js';

// The bicycle, a rubber duck, a stick of chalk and the two ramps, all of them our own shapes. The bicycle
// is a small one for a child: a low red frame, a white fork, a high white bar with red grips, thick
// black tyres on red rims. At rest it is one mesh, on the way five, so that the wheels, the pedals and the bar can turn. The measures stand in bike-places.js.
const {PI,sin,cos}=Math,V=(x,y,z)=>new T.Vector3(x,y,z);
const RED=0xe5283a,DEEP=0xb81a2c,WHITE=0xf8f8f4,PALE=0xdfe3e6,INK=0x2c2e36,TYRE=0x34363e,STEEL=0xc3cbd2,SUN=0xffcf45,WOOD=0xd99a55;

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
  // Thick and small: a tyre with a tread, a red rim, six stout red spokes.
  const R=B.wheel;m.add(new T.TorusGeometry(R-.032,.032,6,18).rotateY(PI/2),TYRE);
  // The tread: three sides of each lump are enough, the rest is in the rubber.
  for(let i=0;i<18;i++){const a=(i+.5)/18*2*PI,s=i%2?1:-1,g=new T.CylinderGeometry(.007,.013,.012,4,1,true).rotateY(PI/4).scale(1.9,1,.9);m.add(g.rotateZ(-s*.42).translate(s*.012,R-.004,0).rotateX(a),INK)}
  m.add(new T.TorusGeometry(R-.066,.0135,4,16).rotateY(PI/2),RED);
  for(let i=0;i<6;i++){const a=i/6*2*PI;m.add(new T.BoxGeometry(.017,R-.078,.026).translate(0,(R-.078)/2,0).rotateX(a),i%2?RED:DEEP)}
  m.add(new T.CylinderGeometry(.027,.027,.050,8).rotateZ(PI/2),INK);for(const s of [-1,1])m.add(new T.CylinderGeometry(.012,.012,.012,5).rotateZ(PI/2).translate(s*.030,0,0),STEEL)
}
function fork(m){
  const z=v=>v-B.axle,f=z(B.front);
  // Two white legs that bend forward, joined by a crown.
  for(const s of [-1,1]){pipe(m,WHITE,[[s*.047,B.wheel,f],[s*.050,.29,f-.022],[s*.050,.385,z(.415)],[s*.030,.435,z(.375)]],.0165,6,6);egg(m,PALE,s*.047,B.wheel,f,.020,.024,.024,6,4)}
  egg(m,WHITE,0,.432,z(.375),.056,.024,.032,8,4);
  // The round reflector.
  m.add(new T.CylinderGeometry(.037,.037,.014,14).rotateX(PI/2).translate(0,.512,z(.418)),INK);m.add(new T.CylinderGeometry(.030,.030,.012,14).rotateX(PI/2).translate(0,.512,z(.425)),0xeaf3f8);egg(m,0xffffff,-.009,.521,z(.431),.009,.007,.004,5,3);
  // The black stem, and from it a white bar that goes up high and out to both sides.
  rod(m,INK,[0,.555,z(.342)],[0,.640,z(.330)],.0185,9);box(m,INK,0,.640,z(.345),.060,.042,.058);
  pipe(m,WHITE,[[-.214,.786,z(.330)],[-.165,.784,z(.350)],[-.118,.768,z(.368)],[-.070,.690,z(.366)],[-.032,.644,z(.358)],[.032,.644,z(.358)],[.070,.690,z(.366)],[.118,.768,z(.368)],[.165,.784,z(.350)],[.214,.786,z(.330)]],.0135,16,6);
  for(const s of [-1,1]){
    pipe(m,RED,[[s*.132,.777,z(.363)],[s*.170,.785,z(.349)],[s*.222,.786,z(.326)]],.0205,3,7);egg(m,DEEP,s*.224,.786,z(.325),.010,.025,.025,7,4)
  }
  // A little bell, for the round button.
  m.add(new T.SphereGeometry(.024,9,4,0,2*PI,0,PI/2).translate(.088,.742,z(.385)),STEEL);m.add(new T.CylinderGeometry(.024,.022,.008,9).translate(.088,.740,z(.385)),INK);rod(m,INK,[.088,.745,z(.39)],[.112,.752,z(.40)],.004,4)
}
function frame(m,whole){
  const {y,z}=B.crank;
  // One thick beam, low between her knees, a second one below it, and between them a dark gap.
  const beam=(c,points,r,flat)=>{const g=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),7,r,7);g.scale(flat,1,1);m.add(g,c)};
  beam(RED,[[0,.545,.340],[0,.455,.290],[0,.355,.170],[0,.300,.045],[0,.305,-.045]],.034,.74);
  beam(RED,[[0,.455,.330],[0,.345,.250],[0,.245,.185],[0,y+.005,z-.01]],.027,.80);
  beam(DEEP,[[0,.40,.300],[0,.31,.215],[0,.262,.140]],.011,.9);
  // The head of the frame, white rings on both ends.
  rod(m,RED,[0,.440,.368],[0,.565,.341],.033,10);for(const [a,b] of [[.434,.4405],[.562,.569]])rod(m,WHITE,[0,a,.3695],[0,b,.3405+.029*(a<.5)],.0345,10);
  // Behind: a red heart of the frame round the crank, two arms to the hind wheel.
  egg(m,RED,0,.262,.020,.036,.078,.105,8,6);egg(m,DEEP,0,y,z-.005,.042,.046,.046,8,5);
  for(const s of [-1,1]){pipe(m,RED,[[s*.022,.285,-.02],[s*.050,.262,-.13],[s*.052,B.wheel,B.rear]],.0165,5,5);pipe(m,RED,[[s*.024,y,z-.04],[s*.050,.198,-.10],[s*.052,B.wheel,B.rear]],.0125,4,4);egg(m,INK,s*.055,B.wheel,B.rear,.012,.020,.020,7,4)}
  rod(m,RED,[0,.28,-.030],[0,.405,-.036],.0235,9);rod(m,INK,[0,.400,-.036],[0,.412,-.036],.028,9);rod(m,STEEL,[0,.40,-.036],[0,B.saddle-.012,-.040],.013,8);
  // Saddle: black and low, broad behind, narrow in front.
  egg(m,INK,0,B.saddle+.006,-.062,.074,.027,.066,10,5);egg(m,INK,0,B.saddle+.006,.024,.031,.021,.080,8,5);egg(m,0x4a4d58,0,B.saddle+.016,-.055,.052,.020,.050,8,3);
  // The white tail over the hind wheel, a seat for ducks, with a red light at its end.
  mudguard(m,WHITE,B.rear,.78,2.62,B.guard,.074);mudguard(m,PALE,B.rear,.80,2.60,B.guard-.010,.070);for(const s of [-1,1])rod(m,PALE,[s*.056,B.wheel,B.rear],[s*.034,B.wheel+B.guard*.80,B.rear-.140],.0055,5);
  egg(m,0xff4a3a,0,B.wheel+sin(2.62)*B.guard+.012,B.rear+cos(2.62)*B.guard-.010,.022,.018,.012,8,5);
  // Chain guard, on her right: black, with a red line.
  box(m,INK,-.050,.205,-.070,.014,.058,.36);egg(m,INK,-.050,y,z,.011,.064,.064,10,4);egg(m,INK,-.050,B.wheel+.004,B.rear,.010,.040,.040,9,4);box(m,RED,-.0585,.208,-.070,.003,.012,.30);
  // The stand is only down when nobody rides.
  if(whole){rod(m,INK,[.040,.185,-.06],[.158,.012,-.095],.0095,6);egg(m,TYRE,.160,.012,-.096,.020,.011,.020,6,3)}
}
function crank(m){
  const {r,half}=B.crank;m.add(new T.CylinderGeometry(.040,.040,.008,10).rotateZ(PI/2).translate(-.060,0,0),STEEL);
  for(const s of [-1,1]){const y=s<0?r:-r;rod(m,INK,[s*.050,0,0],[s*.062,y,0],.0105,6);box(m,RED,s*(half+.018),y,0,.070,.020,.066);for(const q of [-1,1])box(m,DEEP,s*(half+.018),y,q*.030,.072,.026,.010);box(m,WHITE,s*(half+.018),y,.0355,.036,.011,.004)}
}
// A stick of chalk as high as a cat, one shape for all four of them: the colour comes from outside.
export function chalkShape(){
  const m=sculpt(),{r,high}=chalk;m.add(new T.CylinderGeometry(r*.82,r,high-.10,10).translate(0,(high-.10)/2,0),0xffffff);m.add(new T.CylinderGeometry(r*.34,r*.80,.10,12).translate(0,high-.05,0),0xf2f2f2);
  // It is wrapped in paper with a wavy edge, and it smiles.
  m.add(new T.CylinderGeometry(r*.905,r*1.03,.24,12).translate(0,.155,0),0xfff6e4);for(const k of [.036,.274])m.add(new T.CylinderGeometry(r*1.05-k*.06,r*1.05-k*.06,.016,12).translate(0,k,0),0x9a8f86);
  for(const h of [0,PI])for(const s of [-1,1]){const g=new T.SphereGeometry(1,7,5).scale(.013,.018,.007).translate(s*.034,.40,r*.90);m.add(g.rotateY(h),0x2d2430)}
  for(const h of [0,PI])m.add(new T.TorusGeometry(.026,.006,4,8,PI).rotateZ(PI).translate(0,.375,r*.91).rotateY(h),0x2d2430);
  return m.merge()
}
// Somebody small and green who has found a dry place on her head.
export function frogShape(){
  const m=sculpt(),G=0x74c23f,L=0xb9e37a;egg(m,G,0,.040,0,.062,.040,.062,12,7);egg(m,L,0,.028,.020,.050,.030,.048,9,6);
  for(const s of [-1,1]){egg(m,G,s*.030,.080,.026,.021,.022,.021,9,6);egg(m,0xffffff,s*.031,.084,.040,.0135,.0145,.010,8,5);egg(m,0x26231f,s*.031,.084,.049,.0065,.009,.004,6,4);egg(m,G,s*.056,.016,-.012,.030,.014,.034,7,5);egg(m,0x5da82f,s*.050,.006,.040,.020,.006,.024,6,4)}
  pipe(m,0x3f6b1f,[[-.030,.046,.057],[-.012,.038,.0635],[.012,.038,.0635],[.030,.046,.057]],.0035,5,4);egg(m,0xff9aa8,-.040,.046,.045,.009,.007,.005,5,3);egg(m,0xff9aa8,.040,.046,.045,.009,.007,.005,5,3);
  // It sits in her hair, not on top of it.
  return m.merge().translate(0,-.022,0)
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
    ramps(){const o=new T.Mesh(rampShape(),matte);o.receiveShadow=true;o.name='Ramps';return o},duck:duckShape,chalk:chalkShape,
    cost(){let still_=0,on=0;whole.traverse(o=>{if(o.geometry)still_+=o.geometry.index.count/3});live.traverse(o=>{if(o.geometry)on+=o.geometry.index.count/3});return {rest:still_,riding:on}}}
}
