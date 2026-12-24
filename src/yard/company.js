import * as T from 'three';
import {shadowMap} from '../surfaces.js';
import {makeDog} from './dogs.js';
import {makePerson,SEAT_GAP} from './people.js';
import {makeCat} from './cats.js';
import {props} from './front.js';
import {floorY} from './layout.js';
import {heightAt} from './terrain.js';

// Puts the neighbours from friends.js on the stage: models, their straps, a
// soft shadow under everybody, the stick and the squeaky ball.
const {sin,cos,min,max,sqrt,hypot,PI}=Math;
const straps={puf:0xe2557d,bonya:0x3aa6a0,graf:0x3f6fc4,vjuga:0xf2b233,borya:0x8a5a3c},sides=5,knots=12;
const FAR=46;

export function makeCompany(scene,season){
  const winter=season==='winter',root=new T.Group();root.name='Company';scene.add(root);
  const cast=[],hand=new T.Vector3(),neck=new T.Vector3(),mouth=new T.Vector3(),other=new T.Vector3();
  // Seventeen little models take a while. They are made one by one, the nearest
  // first, while the player is still on the other side of the house.
  const jobs=[];
  const sizes={spitz:.42,dachshund:.44,corgi:.52,labrador:.78,husky:.76,bulldog:.62};
  function invite(friends){
    // A new walk brings new neighbours to the same models.
    const list=[];jobs.length=0;
    for(const a of friends.dogs){
      list.push({key:a.id,a,make:()=>makeDog(a.breed,season),size:sizes[a.breed]});
      if(a.master)list.push({key:a.master.kind,a:a.master,make:()=>makePerson(a.master.kind,season),size:.62,person:true})
    }
    for(const a of friends.cats)list.push({key:a.id,a,make:()=>makeCat(a.coat,season),size:.38,cat:true});
    for(const j of list){const was=cast.find(c=>c.key===j.key);if(was)was.a=j.a;else jobs.push(j)}
  }
  function next(lead){
    if(!jobs.length)return false;
    let best=0,d=Infinity;
    jobs.forEach((j,i)=>{const q=hypot(j.a.x-lead.x,j.a.z-lead.z);if(q<d){d=q;best=i}});
    const j=jobs.splice(best,1)[0],m=j.make();
    m.root.traverse(o=>{if(o.isMesh)o.castShadow=false});
    root.add(m.root);cast.push({...j,m,late:0});return true
  }

  // One soft spot for each of them, drawn together.
  const spots=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),
    new T.MeshBasicMaterial({map:shadowMap(),transparent:true,depthWrite:false,opacity:.55,color:winter?0x3d4a70:0x33402c}),24);
  spots.frustumCulled=false;spots.renderOrder=3;spots.count=0;spots.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(spots);
  const m4=new T.Matrix4(),q4=new T.Quaternion(),up=new T.Vector3(0,1,0),p3=new T.Vector3(),s3=new T.Vector3();

  // The straps are thin tubes with a parabola for a sag; nobody looks closer.
  const ids=Object.keys(straps),count=ids.length*knots*sides,strap=new T.BufferGeometry();
  const xyz=new T.BufferAttribute(new Float32Array(count*3),3);xyz.setUsage(T.DynamicDrawUsage);
  const rgb=new Float32Array(count*3),index=[],tone=new T.Color();
  ids.forEach((id,n)=>{
    tone.set(straps[id]);
    for(let i=0;i<knots;i++)for(let j=0;j<sides;j++){
      const k=(n*knots+i)*sides+j,l=(.72+.28*cos(j/sides*2*PI));
      rgb[k*3]=tone.r*l;rgb[k*3+1]=tone.g*l;rgb[k*3+2]=tone.b*l;
      if(i<knots-1){const a=k,b=(n*knots+i)*sides+(j+1)%sides;index.push(a,b,a+sides,b,b+sides,a+sides)}
    }
  });
  strap.setAttribute('position',xyz);strap.setAttribute('color',new T.BufferAttribute(rgb,3));strap.setIndex(index);
  const lines=new T.Mesh(strap,new T.MeshBasicMaterial({vertexColors:true}));
  lines.name='Straps';lines.frustumCulled=false;root.add(lines);
  const circle=Array.from({length:sides},(_,j)=>[cos(j/sides*2*PI)*.0085,sin(j/sides*2*PI)*.0085]);
  function hang(n,from,to,length){
    const d=from.distanceTo(to),fit=min(1,d/max(length,.01)),sag=min(sqrt(length*length*(1-fit*fit)*(.25-.0625*fit*fit)),(from.y+to.y)/2-floorY-.02);
    const dx=to.x-from.x,dz=to.z-from.z,flat=hypot(dx,dz)||1,nx=dz/flat,nz=-dx/flat;
    for(let i=0;i<knots;i++){
      const t=i/(knots-1),x=from.x+dx*t,y=from.y+(to.y-from.y)*t-max(0,sag)*4*t*(1-t),z=from.z+dz*t;
      for(let j=0;j<sides;j++)xyz.setXYZ((n*knots+i)*sides+j,x+nx*circle[j][0],y+circle[j][1],z+nz*circle[j][0])
    }
  }
  const fold=n=>{for(let i=0;i<knots*sides;i++)xyz.setXYZ(n*knots*sides+i,0,-9,0)};

  const stick=branch(winter),ball=squeaker();root.add(stick,ball);
  const bench=props.find(p=>p.kind==='bench'&&p.x===-20.4),post=new T.Vector3(bench.x+.7,.3,bench.z-.2);

  function update(dt,t,friends,lead,jaws){
    let n=0;
    for(const c of cast){
      const {a,m}=c,far=hypot(a.x-lead.x,a.z-lead.z),show=far<FAR&&!a.gone;
      m.root.visible=show;
      if(!show)continue;
      // The seat of a bench is behind the feet.
      const back=c.person&&a.sit?SEAT_GAP:0;
      // Ryzhik walks along the ridge of the shelter, in winter on top of the snow.
      const lift=c.key==='ryzhik'&&a.y>2.5?(winter?.1:.03)*min(1,max(0,(-23.35-a.x)/.5)):0;
      m.root.position.set(a.x+sin(a.heading)*back,c.cat?a.y+lift+(a.up||0):floorY,a.z+cos(a.heading)*back);m.root.rotation.y=a.heading;
      // On his back: he rolls about his own length and stays above the ground, see girl-friends.js.
      if(a.over>0){m.root.rotation.z=a.over*2.9;m.root.position.y+=.5*(1-cos(a.over*2.9))*c.m.back}else if(m.root.rotation.z)m.root.rotation.z=0;
      c.late+=dt;
      if(far<17||c.late>.045){m.update(c.late,a);c.late=0}
      // In the shade under the car or behind a bush one sees two eyes, see fright.js.
      if(c.cat)m.live.shade.value=a.dark||0;
      const y=c.cat?a.y:floorY,s=c.size*(c.cat?1-.4*(a.leap||0)-.5*(a.up||0):1);
      p3.set(m.root.position.x,(c.cat&&a.leap?floorY:y)+.007,m.root.position.z);
      spots.setMatrixAt(n++,m4.compose(p3,q4.setFromAxisAngle(up,a.heading),s3.set(s*(c.person?1:.72),1,s)))
    }
    // The kitten has no neighbour's life, but she needs a soft spot as well, see kitten.js.
    const tiny=friends.little;
    if(tiny&&tiny.seen&&!(tiny.on>.5)&&hypot(tiny.x-lead.x,tiny.z-lead.z)<FAR){
      const s=.26*(1-min(.5,(tiny.y+tiny.up-floorY)*1.4));
      p3.set(tiny.x,floorY+.007+(tiny.snow||0)+heightAt(tiny.x,tiny.z)*1.004,tiny.z);spots.setMatrixAt(n++,m4.compose(p3,q4.setFromAxisAngle(up,tiny.heading),s3.set(s*.8,1,s*1.15)))
    }
    spots.count=n;spots.instanceMatrix.needsUpdate=true;
    root.updateMatrixWorld();
    // Two noses really meet: where hers is, the played cat learns here, in his own space.
    const q=friends.contact&&friends.contact(),c=q&&cast.find(c=>c.a===q.to),spot=c&&c.m.root.visible&&(c.m[q.part]||c.m.points&&c.m.points[q.part]),f=q&&q.body.fun;
    if(spot&&f){
      spot.getWorldPosition(mouth);
      const b=q.body,x=mouth.x-b.x,y=mouth.y-b.y,z=mouth.z-b.z,s=sin(b.heading),o=cos(b.heading),ax=x*o-z*s,az=x*s+z*o;
      if(q.paw){f.px=ax;f.py=y;f.pz=az}else{f.ax=ax;f.ay=y+(q.dy||0);f.az=az+(q.dz||0)}
    }
    ids.forEach((id,i)=>{
      const d=friends.find(id),dog=cast.find(c=>c.a===d),man=cast.find(c=>c.a===d.master);
      if(!dog||!dog.m.root.visible||d.master&&!man){fold(i);return}
      dog.m.neck.getWorldPosition(neck);
      if(man)man.m.hand.getWorldPosition(hand);else hand.copy(post);
      if(hand.distanceTo(neck)>4){fold(i);return}
      hang(i,hand,neck,min(2.1,hand.distanceTo(neck)*1.05+.18))
    });
    xyz.needsUpdate=true;
    // Graf carries his stick, holds one end of it, or lends it to Lili.
    const graf=cast.find(c=>c.a.id==='graf'),borya=cast.find(c=>c.a.id==='borya');
    stick.visible=!!graf&&graf.m.root.visible;
    if(stick.visible){
      graf.m.mouth.getWorldPosition(mouth);
      if(friends.pulling()){
        jaws.getWorldPosition(other);
        stick.position.copy(mouth).lerp(other,.5);stick.rotation.set(0,Math.atan2(other.x-mouth.x,other.z-mouth.z)+PI/2,Math.atan2(mouth.y-other.y,max(.05,hypot(other.x-mouth.x,other.z-mouth.z))),'YXZ')
      }else if(graf.a.laid){const q=graf.a.laid;stick.position.set(q.x,floorY+.03,q.z);stick.rotation.set(0,q.heading,0)}
      else if(friends.lent()){jaws.getWorldPosition(other);stick.position.copy(other);stick.rotation.set(0,friends.holder().heading,0)}
      else{stick.position.copy(mouth);stick.rotation.set(0,graf.a.heading,0)}
    }
    const has=friends.ball();
    ball.visible=has!=='lost'||hypot(ball.position.x-lead.x,ball.position.z-lead.z)<FAR;
    if(has==='lili')jaws.getWorldPosition(ball.position);
    else if(has==='borya'&&borya)borya.m.mouth.getWorldPosition(ball.position);
    else if(has==='lost')ball.position.set(friends.lostBall.x,floorY+.075,friends.lostBall.z);
    else ball.visible=false
  }
  // After a jump cut everybody is already standing as they should.
  function settle(){for(const {a,m,person} of cast){m.reset&&m.reset();m.settle&&m.settle();if(person)for(let i=0;i<12;i++)m.update(.1,a)}}
  return {root,cast,invite,next,update,settle,left:()=>jobs.length}
}
// A good stick has a kink, a twig and one leaf.
function branch(winter){
  const g=new T.Group(),bark=new T.MeshLambertMaterial({color:winter?0x8d705c:0x9a6b45}),leaf=new T.MeshLambertMaterial({color:0x7cbc50,side:T.DoubleSide});
  const part=(x0,y0,x1,y1,r0,r1)=>{
    const l=hypot(x1-x0,y1-y0),m=new T.Mesh(new T.CylinderGeometry(r1,r0,l,7),bark);
    m.position.set((x0+x1)/2,(y0+y1)/2,0);m.rotation.z=Math.atan2(y1-y0,x1-x0)-PI/2;g.add(m)
  };
  part(-.33,.012,-.05,0,.021,.019);part(-.05,0,.34,.022,.019,.013);part(.12,.008,.2,.09,.01,.006);
  if(!winter){const m=new T.Mesh(new T.CircleGeometry(.035,7),leaf);m.position.set(.215,.11,0);m.scale.set(.62,1,1);m.rotation.z=-.6;g.add(m)}
  g.name='Stick';return g
}
// Red with a white belt: easy to see in the shade under a car.
function squeaker(){
  const o=new T.SphereGeometry(.075,18,12),c=[],p=o.attributes.position,a=new T.Color(0xff4b4b),b=new T.Color(0xfff6e0);
  for(let i=0;i<p.count;i++){const k=Math.abs(p.getY(i))<.022?b:a;c.push(k.r,k.g,k.b)}
  o.setAttribute('color',new T.Float32BufferAttribute(c,3));
  const m=new T.Mesh(o,new T.MeshLambertMaterial({vertexColors:true,emissive:0x401010}));m.name='Squeaker';return m
}
