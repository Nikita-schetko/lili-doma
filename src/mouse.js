import * as T from 'three';
import {group, ball, cyl, rod, torus, bake} from './kit.js';

const tau=Math.PI*2, {sin,cos}=Math;
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const stops=[[4.57,-3.01],[5.04,-4.08],[4.15,-1.22],[5.19,-2.24],[4.58,-3.84],[3.92,-1.68]];
const times=[1.30,1.62,1.29,1.43,1.55];
const routes=[
  [[4.98,-3.32],[4.76,-3.74]],
  [[4.64,-3.46],[5.05,-2.71],[4.32,-2.12],[4.62,-1.62]],
  [[4.65,-1.40],[4.65,-1.92]],
  [[4.66,-2.57],[5.00,-3.14]],
  [[5.05,-3.30],[4.69,-2.80],[4.93,-2.21],[4.35,-1.64]]
].map((via,i)=>{
  const curve=new T.CatmullRomCurve3([stops[i],...via,stops[i+1]].map(([x,z])=>new T.Vector3(x,0,z)));
  curve.arcLengthDivisions=54;
  return curve;
});

// Soft contact shadow and luminous target rim share one small alpha mesh.
function marker(parent){
  const xyz=[],rgba=[],index=[],sides=36;
  for(const [r,tint,alpha] of [[0,0x411737,.5],[.13,0x411737,.32],[.22,0x411737,0],
    [.243,0x13cfc8,0],[.264,0x13cfc8,.9],[.284,0xfffee2,1],[.294,0xfffee2,.9],[.32,0xffca4a,0]]){
    const color=new T.Color(tint),start=xyz.length/3;
    for(let i=0;i<sides;i++){
      const a=tau*i/sides,n=start+i,m=start+(i+1)%sides;
      xyz.push(r*cos(a),0,r*sin(a));
      rgba.push(color.r,color.g,color.b,alpha);
      if(start)index.push(n-sides,m-sides,n,m-sides,m,n);
    }
  }
  const mesh=new T.BufferGeometry();
  mesh.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  mesh.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
  mesh.setIndex(index);
  const disc=new T.Mesh(mesh,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}));
  disc.position.y=.021;
  parent.add(disc);
  return disc;
}

export function makeMouse(scene){
  const root=group(scene),yaw=group(root),body=group(yaw,0,.16),disc=marker(root);
  const paint=new T.MeshPhongMaterial({vertexColors:true,shininess:36,specular:0x47414c});
  const finish=g=>{bake(g,paint).castShadow=false};
  const fur=0x8392ef,cream=0xfff2d6,pink=0xff8294,ink=0x33233e,gold=0xffbb2e;
  const torso=group(body);
  ball(torso,fur,0,-.012,-.047,.116,.109,.149);
  ball(torso,cream,0,-.048,-.028,.107,.078,.130);
  cyl(torso,0xb35528,0,.09,-.089,.029,.035,.018);
  ball(torso,0xff6946,0,-.104,.090,.038,.047,.046);
  finish(torso);
  const head=group(body,0,.012,.087);
  ball(head,fur,0,0,0,.111,.101,.103);
  for(const s of [-1,1]){
    const ear=group(head,s*.087,.068,-.026,s*.34);
    ball(ear,fur,0,0,0,.070,.074,.032);
    ball(ear,pink,0,.001,.012,.055,.057,.026);
    ball(ear,0xffbfae,0,-.021,.023,.036,.031,.016);
    ball(head,ink,s*.054,.028,.081,.025,.031,.022);
    ball(head,0xffffff,s*.054-.006,.039,.099,.0085);
    ball(head,cream,s*.028,-.012,.088,.044,.037,.041);
    ball(head,pink,s*.078,-.011,.063,.018,.009,.013);
    for(const k of [-1,1])rod(head,ink,[s*.039,-.008,.112],[s*.148,k*.031,.126],.0027);
  }
  ball(head,0xee4168,0,.005,.124,.026,.021,.022);
  ball(head,0xffd8cb,-.007,.013,.142,.006);
  finish(head);
  const key=group(body,0,0,-.089),wheels=group(body,0,-.094,-.066);
  cyl(key,gold,0,.129,0,.011,.014,.077,10);
  for(const s of [-1,1]){
    torus(key,gold,s*.035,.186,0,.035,.010);
    cyl(wheels,0xf44d3b,s*.106,0,0,.056,.056,.033).rotation.z=Math.PI/2;
    cyl(wheels,gold,s*.124,0,0,.036,.036,.009).rotation.z=Math.PI/2;
    ball(wheels,cream,s*.129,.018,0,.005,.010,.010);
  }
  finish(key);finish(wheels);
  const tail=group(body,0,-.01,-.177);
  const curl=new T.CatmullRomCurve3([[0,0,0],[.025,-.043,-.075],[.083,-.028,-.142],[.054,.024,-.199],[-.014,.041,-.199]]
    .map(p=>new T.Vector3(...p)));
  tail.add(new T.Mesh(new T.TubeGeometry(curl,16,.010,6,false),new T.MeshLambertMaterial({color:pink})));
  ball(tail,0xfe5879,-.014,.041,-.199,.017);
  finish(tail);

  const sparks=group(root);
  for(let i=0;i<5;i++){
    const a=i*tau/5,star=group(sparks,.245*cos(a),.16+.07*sin(a*2),.245*sin(a));
    star.rotation.x=-.83;
    for(let j=0;j<2;j++){
      const ray=new T.Mesh(new T.OctahedronGeometry(),new T.MeshLambertMaterial({color:i%2?0xffc43c:0xfffbd6}));
      ray.scale.set(.013,.048,.013);ray.rotation.z=j*Math.PI/2;
      star.add(ray);
    }
  }
  bake(sparks,new T.MeshBasicMaterial({vertexColors:true})).castShadow=false;

  const point=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3();
  let parked=null;
  function reset(){root.visible=false;parked=null}
  reset();
  function update(age,score,finished){
    const won=finished||score>=5;
    if(won&&age>=2){reset();return}
    root.visible=true;
    // The network clock stops at ten seconds. Keep idle animation alive locally.
    if( age<10 )parked=null;
    else if(parked===null)parked=performance.now();
    const t=age+(parked===null?0:(performance.now()-parked)*.001);
    const i=won?4:score,path=routes[i],u=won?1:smooth(age/times[i]);
    const drive=won?0:smooth(age/.14)*smooth((times[i]-age)/.22);
    path.getPointAt(u,root.position);
    const idle=(4.53-root.position.x)*.80+.15*sin(3*t);
    let heading=idle;
    if(drive>0){
      path.getPointAt(Math.max(0,u-.012),a);
      path.getPointAt(Math.min(1,u+.012),b);
      const delta=Math.atan2(b.x-a.x,b.z-a.z)-idle;
      heading+=drive*Math.atan2(sin(delta),cos(delta));
    }
    yaw.rotation.y=heading;
    const flip=won?Math.min(1,age/.84):0,bounce=won?Math.max(0,Math.min(1,(age-.84)/.32)):0;
    const lift=2.22*flip*(1-flip)+.42*bounce*(1-bounce);
    const scale=won?1-smooth((age-1.57)/.43):1;
    yaw.scale.setScalar(scale);
    body.position.y=.16+lift+.006*drive*(1+sin(33*t));
    body.rotation.set(tau*smooth(flip),0,.044*sin(22*t)*drive+.025*sin(4*t));
    head.rotation.set(-.49+.24*drive+.073*sin(14*t),.14*sin(5*t),.09*cos(3*t));
    tail.rotation.set(.19*sin(7*t),.48*sin(9*t+u*9),0);
    key.rotation.y=tau*(u*3+smooth(flip))+.30*sin(6*t);
    wheels.rotation.x=u*path.getLength()/.056;
    disc.scale.setScalar(scale*(1+.048*sin(5*t)));
    disc.material.opacity=.95-.9*lift;
    const burst=won?smooth(age/.21)*(1-smooth((age-.55)/1.35)):1-smooth(age/.52);
    sparks.visible=burst>0;
    sparks.scale.setScalar((won?2:1.29)*burst);
    sparks.rotation.y=t*3.2;
    sparks.position.y=lift*.74;
    point.copy(root.position);point.y=body.position.y*scale;
  }
  return {point,update,reset};
}
