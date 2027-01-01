import * as T from 'three';
import {swift} from '../nodes.js';
import {plane,firm} from '../kit.js';
import {shadowMap} from '../surfaces.js';
import {poseFor} from '../leap.js';
import {makeAnticProps} from './antic-props.js';
import {calm,lay,swipe,funOf,acted} from './antics.js';
import {makeTouch} from './touch.js';
import {followCamera} from '../follow.js';
import {clamp,turn} from '../navigation.js';
const {sin}=Math;
import {kadjar} from './front.js';
import {spruce,home,roofs,trees,props,floorY,front,water,house,wildwood} from './layout.js';
import {raiseGround,makeSky,snowAt} from './ground.js';
import {makeHouses} from './houses.js';
import {makeSill} from './fright-show.js';
import {makeFurniture} from './furniture.js';
import {makeGreenery} from './greenery.js';
import {makeHill} from './hill.js';
import {heightAt,gradeAt,hidden,crest} from './terrain.js';
import {makeWalker} from './walker.js';
import {makeArtHouse} from '../home/art-house.js';
import {outfit} from '../home/art-outfit.js';
import {makeRope,makeLeashMesh,makeCollar} from './leash.js';
import {makeItems} from './items.js';
import {makePigeons,makePlume} from './pigeons.js';
import {wear,sail} from './hunt.js';
import {pigeons as spots} from './layout.js';
import {makeStreet} from './street.js';
import {makeFrontGreenery} from './front-greenery.js';
import {makeCompany} from './company.js';
import {makeKadjar} from './kadjar.js';
import {makeCarProps} from './kadjar-props.js';
import {makeWinterProps} from './winter-props.js';
import {makeParts,parts as allParts} from './game-parts.js';
import {rules as laterGames} from './play/rules.js';
import {shutters} from '../calendar.js';
import {overSill} from './door.js';
import {makeEyeline,makeBow,shapes} from './eyeline.js';
import {makeFade} from './fade.js';
import {makeSight,chart} from './sight.js';

// The yard has its own scene and shares only the renderer and Lili herself.
// Everything static is lit once: the shadow map is drawn on arrival.
// Building takes a while on a tablet, so it stops for breath between the parts:
// `raiseYardStage` is a generator, whoever runs it lets the curtain move on.
export function makeYardStage(options){
  const work=raiseYardStage(options);
  for(;;){const {done,value}=work.next();if(done)return value}
}
// A drop of light for the trail, and the arrow that says «turn round». Drawn, like all pictures here.
const drawn=(S,draw)=>{const c=document.createElement('canvas');c.width=c.height=S;draw(c.getContext('2d'),S);const map=new T.CanvasTexture(firm(c));map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;return map};
const bead=winter=>drawn(128,(c,S)=>{
  const m=S/2,g=c.createRadialGradient(m,m,m*.5,m,m,m),b=c.createRadialGradient(m*.84,m*.76,m*.04,m,m,m*.62);
  g.addColorStop(0,winter?'rgba(255,150,40,.55)':'rgba(255,214,70,.6)');g.addColorStop(1,'rgba(255,200,60,0)');c.fillStyle=g;c.fillRect(0,0,S,S);
  b.addColorStop(0,'#fffdf0');b.addColorStop(.3,winter?'#ffd076':'#ffea86');b.addColorStop(1,winter?'#f98a1f':'#f9b91c');c.fillStyle=b;c.beginPath();c.arc(m,m,m*.6,0,7);c.fill()
});
const bentArrow=winter=>drawn(256,(c,S)=>{
  c.scale(S/100,S/100);c.lineCap=c.lineJoin='round';
  // To the right and back down towards whoever looks.
  const way=()=>{c.beginPath();c.moveTo(22,66);c.bezierCurveTo(18,20,74,14,76,58);c.stroke();c.beginPath();c.moveTo(59,50);c.lineTo(76,72);c.lineTo(91,49);c.stroke()};
  c.shadowColor=winter?'rgba(255,140,30,.9)':'rgba(255,190,40,.95)';c.shadowBlur=S*.07;c.strokeStyle=winter?'#f07f1c':'#f0a010';c.lineWidth=19;way();
  c.shadowBlur=0;c.strokeStyle='#fff6d8';c.lineWidth=13;way();c.strokeStyle=winter?'#ffb04a':'#ffd24a';c.lineWidth=8;way()
});
// `red` is Ryzhik as a hero, only made for a yard with several players.
export function* raiseYardStage({renderer,canvas,dog,tom,red=null,season,reduced,lightDevice}){
  const winter=season==='winter';
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.06,190);
  scene.background=new T.Color(winter?0xcfe3f2:0xa9ddf3);
  scene.fog=new T.Fog(winter?0xdce9f3:0xd9eef0,38,165);
  const hemi=new T.HemisphereLight(winter?0xf4f8ff:0xfffcf7,winter?0xdfe6f5:0xd9e8c4,winter?2:1.9);
  const sun=new T.DirectionalLight(winter?0xffeedd:0xfff0dc,winter?1.6:1.93);
  // The same side of the sky as in the flat; the coat shader relies on it.
  sun.position.set(-24.4,36,-22.8);sun.castShadow=true;
  sun.shadow.mapSize.setScalar(lightDevice?1024:2048);
  Object.assign(sun.shadow.camera,{left:-36,right:36,top:36,bottom:-36,near:1,far:110});
  sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;
  const fill=new T.DirectionalLight(0xfffaff,.8);fill.position.set(12,9,20);
  scene.add(hemi,sun,sun.target,fill);
  // The still shadows cover one part of the world at a time, sharp enough to
  // step over. Their middle moves on when the walk does, see `lit`.
  const middles=[[0,0],[-20,16],[-12,46],[21,22]],from={x:-24.4,y:36,z:-22.8};let middle=0;
  // The house stands between the two sides. Each is drawn only where a passage
  // or a corner lets one look at it.
  function lit(p){
    const {x,z}=p,yard=x>-20.3&&z<31.1;
    // From the hill and from beside the end of the house one sees both. Nearer to the doors the wall
    // still hides all of the street, and what stands right of the wall belongs to the hill.
    const east=x>16.2,over=!yard||z<-7||x<-1.5||z>4&&x<1||east,back=yard||x<-20.3&&z<-6||Math.abs(x+10.6)<7||x>15.6;
    if(over!==street.root.visible||back!==furniture.root.visible){
      street.root.visible=verge.root.visible=over;furniture.root.visible=back;renderer.shadowMap.needsUpdate=true
    }
    const d=([x1,z1])=>Math.hypot(x-x1,z-z1);
    let best=middle;middles.forEach((m,i)=>{if(d(m)<d(middles[best])-(best===middle?4:0))best=i});
    if(best===middle)return;
    middle=best;const [mx,mz]=middles[middle];
    sun.position.set(from.x+mx,from.y,from.z+mz);sun.target.position.set(mx,0,mz);renderer.shadowMap.needsUpdate=true
  }

  const sky=makeSky(season,reduced);yield;
  const houses=makeHouses(season),sill=makeSill(houses.sitter);yield;
  const furniture=makeFurniture(season);yield;
  const greenery=makeGreenery(season);yield;
  // WebGL 1 has no mipmaps for sRGB pictures, so there the shader decodes the
  // walls and the knitted things itself.
  const plain=root=>{if(!renderer.capabilities.isWebGL2)root.traverse(({material:m})=>{
    if(!m||!m.isMeshLambertMaterial||!m.map)return;
    for(const q of [m.map,m.emissiveMap])if(q)q.colorSpace=T.NoColorSpace;
    // Its own changes stand in the key, or all that come through here would share one shader, see cloth() in people.js.
    const own=m.onBeforeCompile,key='plain '+m.customProgramCacheKey();m.customProgramCacheKey=()=>key;
    m.onBeforeCompile=s=>{own.call(m,s);s.fragmentShader=s.fragmentShader
      .replace('#include <map_fragment>','diffuseColor.rgb*=pow(texture2D(map,vMapUv).rgb,vec3(2.2));')
      .replace('#include <emissivemap_fragment>','#ifdef USE_EMISSIVEMAP\ntotalEmissiveRadiance*=pow(texture2D(emissiveMap,vEmissiveMapUv).rgb,vec3(2.2));\n#endif')}
  })};
  plain(houses.root);
  const street=makeStreet(season);yield;
  const verge=makeFrontGreenery(season);yield;
  const land=yield* raiseGround(season);yield;
  const hill=makeHill(season,lightDevice);plain(hill.root);yield;
  scene.add(land.root,sky.root,houses.root,furniture.root,greenery.root,street.root,verge.root,hill.root);
  // The heavy ones among all that stands still. Behind the house or out of the picture they are not
  // drawn, see sight.js. The still shadows are of everybody: in the frame that draws them nothing is left out.
  scene.updateMatrixWorld();
  const heavy=[],unseen=[],sight=makeSight(),pane=new T.Matrix4(),origin=new T.Matrix4();
  for(const root of [land.root,houses.root,furniture.root,greenery.root,street.root,verge.root,hill.root])root.traverse(m=>{
    if(!m.isMesh||m.isInstancedMesh||!m.frustumCulled||!m.matrixWorld.equals(origin))return;
    const g=m.geometry,p=g.attributes.position;if((g.index||p).count>7500)heavy.push({mesh:m,root,at:0,squares:chart(p.array,g.index&&g.index.array)})
  });
  // What belongs to the games, once their parts are made: `small` in the same way. A mesh is as big as its ball; one
  // that three may not judge by itself says in `userData.spots` where it is, six numbers for every place as in
  // sight.js, or it is always drawn. `userData.only(list)` hears which of these places are in the picture,
  // `userData.hid` stays behind: nobody sees it now, its limbs need not be reckoned in every frame.
  const small=[],ball=new T.Sphere(),cube=new Float32Array(6),seenAt=new Uint8Array(16);
  // Nothing of it was in the last picture: neither hidden by itself nor left out by hideSmall().
  const missed=new Set(),unseen_=o=>{if(!o.visible)return true;if((o.isMesh||o.isPoints||o.isLine)&&!missed.has(o)&&!(o.isInstancedMesh&&!o.count))return false;for(const c of o.children)if(!unseen_(c))return false;return true};
  function hideSmall(){
    missed.clear();
    for(const m of small){
      let v=m.visible;for(let o=m.parent;v&&o&&o!==scene;o=o.parent)v=o.visible;if(!v)continue;
      const spots=m.userData.spots;let any=false;
      if(spots){for(let i=0,n=spots.length/6;i<n;i++){seenAt[i]=+sight.shown(spots,i*6);if(seenAt[i])any=true}m.userData.hid=!any;if(any&&m.userData.only)m.userData.only(seenAt)}
      else{
        if(!m.frustumCulled||m.isInstancedMesh||m.isSkinnedMesh)continue;
        const g=m.geometry;if(!g.boundingSphere)g.computeBoundingSphere();const {center:c,radius:r}=ball.copy(g.boundingSphere).applyMatrix4(m.matrixWorld);
        cube[0]=c.x-r;cube[1]=c.x+r;cube[2]=c.y-r;cube[3]=c.y+r;cube[4]=c.z-r;cube[5]=c.z+r;any=sight.shown(cube,0)
      }
      if(!any){m.visible=false;unseen.push(m);missed.add(m)}
    }
  }
  function paint(){
    // Everybody is reckoned now, before anybody is left out: a thing that is out of the picture moves on and has to be found again.
    scene.updateMatrixWorld();
    if(!renderer.shadowMap.needsUpdate){
      camera.updateMatrixWorld();sight.look(pane.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements,camera.position);
      for(const q of heavy)if(q.root.visible&&q.mesh.visible&&!sight.sees(q)){q.mesh.visible=false;unseen.push(q.mesh)}
      hideSmall()
    }
    scene.matrixWorldAutoUpdate=false;
    try{renderer.render(scene,camera)}finally{scene.matrixWorldAutoUpdate=true;for(const m of unseen)m.visible=true;unseen.length=0}
  }
  const girl=makeWalker(season);plain(girl.root);scene.add(girl.root);yield;
  // Just the clothes. Neither the album nor the furniture travels to the yard.
  const clothes=makeArtHouse({scene,models:{girl,dog},lightDevice,winter,wardrobe:true},outfit);
  const rope=overSill(makeRope()),leash=makeLeashMesh(),collar=makeCollar();scene.add(leash.root);
  const items=makeItems(scene,season),birds=makePigeons(scene,spots,season),company=makeCompany(scene,season);yield;
  // The family car, and everything funny around it.
  const auto=makeKadjar(season),extras=makeCarProps(season);yield;
  scene.add(auto.root,extras.root);
  // What falls from the spruce when Winter hides in it.
  const snowfall=makeWinterProps(season);yield;
  scene.add(snowfall.root);
  // The pictures of the later games, see game-parts.js.
  const doors=shutters('yard',laterGames),parts=makeParts({season,lightDevice,reduced,models:{girl,dog,cat:tom,red:()=>red,cast:()=>company.cast},shake:greenery.shake},allParts.filter(p=>doors.drawn(p[0])));yield;
  for(const r of parts.roots){scene.add(r);r.traverse(m=>{if(m.isMesh)small.push(m)})}
  const nodes=swift(scene),movers=[auto.root,dog.root,girl.root,null,null];
  const head=dog.root.getObjectByName('Head'),spine=dog.root.getObjectByName('Spine'),ears=[],paws=[];
  dog.root.traverse(o=>{if(o.name==='Ear')ears.push(o);if(o.name==='Shoulder')paws.push(o)});
  auto.seats.child.add(extras.belt);
  // The car is too lively for the still shadow map. While it stands at home, two
  // boxes nobody sees throw the shadow for it.
  const parkedShade=new T.Group(),dim=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false});
  for(const [y,z,w,h,d] of [[.62,0,1.62,.64,4],[1.2,-.35,1.3,.6,2.5]]){
    const m=new T.Mesh(new T.BoxGeometry(w,h,d),dim);m.position.set(0,y,z);m.castShadow=true;parkedShade.add(m)
  }
  parkedShade.position.set(kadjar.x,0,kadjar.z);parkedShade.rotation.y=kadjar.ry;scene.add(parkedShade);
  // Static nodes keep their transform. Moving parts update their own matrices.
  const soft=shadowMap();
  const blob=(w,d,o)=>{
    const m=plane(scene,new T.MeshBasicMaterial({map:soft,transparent:true,color:winter?0x3d4a70:0x33402c,depthWrite:false,opacity:o}),0,0,0,w,d,0,-Math.PI/2);
    m.renderOrder=3;return m
  };
  const catShade=blob(.62,.86,.56),mateShade=blob(.62,.86,.56),dogShade=blob(.81,1.03,.6),girlShade=blob(.86,.86,.62);
  const feet=dog.feet.map(paw=>({paw,m:blob(.142,.19,.7)}));
  // One mesh for the whole trail: thirty little lights, one draw call. Each faces the lens, so
  // it is round from anywhere and close by as well.
  const crumbs=30,crumb=new T.Matrix4(),trail=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:bead(winter),transparent:true,depthWrite:false,fog:false}),crumbs);
  trail.name='Trail';trail.renderOrder=4;trail.frustumCulled=false;trail.count=0;trail.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(trail);
  // The wish lies behind the lens: at that edge of the picture a bent arrow of light says «turn round».
  const bow=makeBow(),arrow=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:bentArrow(winter),transparent:true,depthTest:false,depthWrite:false,fog:false,opacity:0,side:T.DoubleSide,forceSinglePass:true}));
  arrow.name='Turn round';arrow.renderOrder=60;arrow.visible=false;arrow.frustumCulled=false;scene.add(arrow);arrow.matrixAutoUpdate=false;
  const signal={k:0,side:1,y:-.17},heights=[-.17,.05,-.36];let bowed=0,strewn=0;

  const view={follow:true,yaw:0,heading:0,tilt:0,projecting:false};
  // On a ride the lens follows the car by itself. A finger may turn it, and the
  // stick means the pedals whatever the lens looks at.
  const walking=followCamera(view),drive={on:false,k:0,bend:0,side:0,swing:0,rest:0,far:6.2,heading:0};
  const follow=Object.assign({},walking,{
    orbit(delta){if(drive.on){drive.swing+=delta;drive.rest=2.2}else{stay();way.hand=1.6;walking.orbit(delta)}},
    center(){if(drive.on)drive.rest=0;else walking.center()},
    // Up on the stick is up in the picture, also while the lens leans past a lamp post.
    basis(side,forward,from){
      if(drive.on)return Math.PI-drive.heading;
      if(from!==undefined)return walking.basis(side,forward,from);
      view.yaw+=way.lean;const yaw=walking.basis(side,forward);view.yaw-=way.lean;return yaw
    },
    update(...args){if(!drive.on)walking.update(...args)}
  });
  const hand=new T.Vector3(),neck=new T.Vector3(),look=new T.Vector3(),v3=new T.Vector3();
  let near=0,seen=null,flank=1,cutAt=null,back=3.4,room=3.4,lift=1,focusX=0,focusZ=0,rise=0,bush=0,fresh=true,mounted=false,intro=0,ringAt=0,placed=false,warming=false,ready=false,aside=0,wind=0;

  // Behind the curtain everything meets the video card, a little at a time:
  // neighbours, pictures, shaders, shapes, shadows. Otherwise the first look
  // around and the first way through the arch would stutter. When it is done the
  // canvases are let go: Safari counts them against a small limit, and a page
  // that loses WebGL starts anew anyway (see main.js).
  function pictures(root,list){
    root.traverse(o=>{for(const m of [].concat(o.material||[])){
      for(const key in m)if(m[key]&&m[key].isTexture)list.add(m[key]);
      const {uniforms}=renderer.properties.get(m);
      for(const key in uniforms)for(const v of [].concat(uniforms[key]&&uniforms[key].value||[]))if(v&&v.isTexture)list.add(v)
    }})
  }
  function* prepare(lead){
    warming=true;
    const was=[],lamps=[hemi,sun,fill];
    try{
      while(company.next(lead))yield;
      if(ready)return;
      clothes.clear(); // The warm-up below would shrink their canvases.
      scene.updateMatrixWorld();
      const list=new Set(),kept=new Set(),shapes=[];
      pictures(scene,list);if(dog.root.parent)pictures(dog.root,kept);for(const q of [tom,red])if(q)pictures(q.root,kept);
      for(const map of list)if(map.image&&!map.isRenderTargetTexture){renderer.initTexture(map);yield}
      scene.traverse(o=>{
        was.push([o,o.visible,o.frustumCulled]);o.visible=true;o.frustumCulled=false;
        if(o.geometry)shapes.push(o)
      });
      // One pixel is enough for the card to fetch a shape and finish a shader.
      const lens=camera.clone(),glance=eye=>{
        renderer.setScissorTest(true);renderer.setScissor(0,0,1,1);
        try{renderer.render(scene,eye)}finally{renderer.setScissorTest(false)}
      };
      lens.layers.set(9);for(const l of lamps)l.layers.enable(9);
      renderer.shadowMap.needsUpdate=false;
      for(const o of shapes){o.layers.enable(9);glance(lens);o.layers.disable(9);yield}
      renderer.shadowMap.needsUpdate=true;glance(camera);
      for(const map of list)if(!kept.has(map)){const c=map.image;if(c&&c.getContext)c.width=c.height=1}
      ready=true;yield
    }finally{
      for(const [o,v,f] of was){o.visible=v;o.frustumCulled=f}
      for(const l of lamps)l.layers.disable(9);
      warming=false;fresh=true;renderer.shadowMap.needsUpdate=true
    }
  }
  // Ryzhik may come later than the yard was built.
  function adopt(m){
    if(m&&m!==red){red=m;ready=false;m.update(0);dress()}
  }
  // Bow, tuft, snowballs, a feather, leaves from a bush. Nothing to show costs nothing.
  let toys=makeAnticProps({scene,season,lightDevice}),staged='';
  const dress=()=>{for(const [h,q] of [['girl',girl],['dog',dog],['cat',tom],['red',red]])if(q)toys.adopt(h,q.root,q.points)};
  // Measured standing, not in the middle of a prank that was paused.
  dog.update(0);for(const q of [tom,red])if(q)q.update(0);
  dress();
  function tricks(walk,dt,t){
    if(!toys)return;
    const a=walk.antics;
    if(a){
      const b=a.bow();if(b!==staged)toys.bow((staged=b)||null);
      for(const h of ['girl','dog','cat','red']){
        const o=a.look(h),b=friend(h),c=h==='girl'?walk.girl:h==='dog'?walk.dog:h===(walk.skin||'cat')?walk.cat:walk.mate,x=c&&c.fx||calm;
        toys.tuft(h,h==='girl'?0:o.wet);toys.cap(h,Math.max(o.white,x.white));toys.kiss(h,o.kiss,1);
        toys.sprinkle(h,Math.max(o.snow,x.snow));toys.spray(h,o.spray||x.spray,b?b.root.rotation.y:0);toys.dizzy(h,Math.max(o.dizzy,x.dizzy))
      }
      toys.balls(a.balls())
    }
    toys.update(dt,t,camera)
  }
  function warm(lead){const work=prepare(lead);while(!work.next().done);}
  function mount(){
    if(mounted)return;
    mounted=true;scene.add(dog.root);head.add(extras.glasses);if(land.snow)land.snow.heal();
    spine.add(collar);
    for(const q of [tom,red])if(q){q.root.visible=false;q.root.scale.setScalar(1);scene.add(q.root)}
    // At home whoever is not there is switched off, and Lili's model is the same one in both places.
    girl.root.visible=dog.root.visible=true;
    dog.root.scale.setScalar(1);renderer.shadowMap.needsUpdate=true;fresh=true
  }
  function unmount(){
    clothes.clear();
    if(!mounted)return;
    mounted=false;stand();fade.reset();level3();girl.root.visible=dog.root.visible=true;collar.removeFromParent();extras.glasses.removeFromParent();scene.remove(dog.root);
    // Not a hair of him may stay on Lili's back when she comes home.
    for(const q of [tom,red])if(q){q.root.removeFromParent();q.root.visible=false}
    // Nor any trace of a prank.
    for(const q of [dog,tom,red])if(q){q.root.rotation.set(0,0,0,'XYZ');q.root.scale.setScalar(1)}
    if(toys)toys.reset();staged=''
  }
  function aim(heading){near=0;level();view.yaw=Math.PI-heading;view.heading=heading;view.tilt=0;follow.reset();fresh=true}
  // Another hero for the same child. The bearing stays, and with it «up» on the stick. Only
  // far away, or where a wall is in the way, the picture is cut.
  const parting=new T.Vector3(),aimed=new T.Vector3();let glide=0;
  function shift(nav,lead){
    if(Math.hypot(lead.x-focusX,lead.z-focusZ)>9){const y=openSide(nav,lead);near=0;view.yaw=y;glide=0;level()}
    else{parting.copy(camera.position);aimed.copy(look);glide=1}
    follow.reset();turning=0;view.heading=lead.heading;fresh=true
  }
  // Into a yard where friends are already. The game may have left my hero with his nose to the door: then he turns
  // to where there is something to see, a friend if there is one, and where the lens has room behind him.
  function face(nav,lead,pals){
    let best=-9,yaw=view.yaw;
    for(let i=0;i<24;i++){
      const y=view.yaw+i*Math.PI/12,x=Math.sin(y),z=-Math.cos(y);
      const back=Math.min(space(nav,lead,-x,-z,3.7,1.78),hoods(nav,lead,-x,-z,3.7,1.78));
      // With a wall right behind it the lens would look down on his back.
      let q=1.6*back/3.7-(back<2.8?1.2:0)+1.4*space(nav,lead,x,z,16,1.2)/16-.1*Math.abs(turn(y,view.yaw));
      for(const p of pals){const u=p.x-lead.x,v=p.z-lead.z,l=Math.hypot(u,v);if(l>.7&&l<14&&(u*x+v*z)/l>.86){q+=.5;break}}
      if(q>best+1e-6){best=q;yaw=y}
    }
    aim(Math.PI-yaw);return Math.PI-yaw
  }
  // After a jump cut nothing may swing over from the old place.
  function settle(){placed=true;company.settle();auto.settle()}
  // ---- In the car
  // Both ride on the springs, so they hang on the body of the car, not in the yard.
  function stand(){
    for(const o of [girl.root,dog.root])if(o.parent&&o.parent!==scene)scene.add(o);
    drive.on=false;drive.k=0;driver(false)
  }
  // Glasses on; the forepaws are behind the door and would only come through it.
  function driver(on){
    if(extras.glasses.visible===on)return;
    extras.glasses.visible=on;for(const o of paws)o.visible=!on
  }
  const bones={};
  girl.root.traverse(o=>{if(o.isGroup&&o.name)(bones[o.name]||(bones[o.name]=[])).push(o)});
  function sitGirl(){
    // From a standing girl to a sitting one: hips on the cushion, knees over its edge.
    if(girl.root.parent!==auto.chassis)auto.chassis.add(girl.root);
    girl.root.position.copy(auto.seats.child.position);girl.root.position.y-=bones.Trunk[0].position.y-.02;girl.root.rotation.y=0;
    for(const l of bones.Thigh)l.rotation.set(-1.42,0,0);
    for(const l of bones.Shin)l.rotation.x=1.25;
    for(const l of bones.Foot)l.rotation.set(.1,0,0)
  }
  // Lying on her back she has a back: it rests on the ground and does not sink into it.
  const spine3=new T.Vector3();
  function rest(pitch){
    const k=clamp((-sin(pitch)-.35)/.5,0,1);if(!k)return;
    spine3.copy(bones.Trunk[0].position).applyQuaternion(girl.root.quaternion);
    girl.root.position.y+=Math.max(0,floorY+.04-girl.root.position.y-spine3.y)*k*k*(3-2*k)
  }
  // On the seat of the seesaw: hips on the board, feet on the bar, both legs out in the air.
  const bent=new T.Euler(),knee=new T.Quaternion();
  function swingGirl(p){
    const k=p.sit,f=p.fly,q=(o,x,z)=>o.quaternion.slerp(knee.setFromEuler(bent.set(x,0,z)),k);
    // She leans about her seat, not about her feet: otherwise the handle would slip out of her hands.
    const h=bones.Trunk[0].position.y,a=girl.root.rotation.y,s=-h*sin(p.lean);
    girl.root.position.x+=sin(a)*s;girl.root.position.z+=Math.cos(a)*s;girl.root.position.y+=h*(1-Math.cos(p.lean));
    girl.root.position.y-=(h-.03)*k;girl.root.rotation.x+=p.lean;girl.root.rotation.y+=2*Math.PI*p.flip;
    bones.Thigh.forEach((l,i)=>{const s=l.position.x<0?-1:1;q(l,-1.28-.12*p.dip+.15*f,s*(.1+.34*f));q(bones.Shin[i],1.12-.55*f+.2*p.dip,0);q(bones.Foot[i],.12+.3*f,0)});
  }
  function sitDog(speed,t,dt){
    // Lili drives with her head out of the window and her ears in the wind.
    if(dog.root.parent!==auto.chassis)auto.chassis.add(dog.root);
    const w=Math.min(1,speed/5);wind+=(w-wind)*(1-Math.exp(-dt*3));
    dog.root.position.copy(auto.seats.driver.position);dog.root.position.x+=.17;dog.root.position.y+=.06;dog.root.position.z-=.1;dog.root.rotation.y=.85;
    head.rotation.y-=.62;head.rotation.x-=.12*wind;
    ears.forEach((e,i)=>{
      const f=sin(t*17+i*1.9)*.16+sin(t*29+i)*.07;
      e.rotation.x+=wind*(1.1+f);e.rotation.z+=(i?1:-1)*wind*(.25+f*.8)
    })
  }
  // A tall picture is narrow: as long as two who are filmed are still apart, it takes them both.
  const apart=q=>{const f=q&&near>.3&&q.film,far=f&&f.a&&f.b?Math.hypot(f.a.x-f.b.x,f.a.z-f.b.z):0;return clamp((Math.min(far,1.7)+.55)/.62/(q&&q.far||3),1.13,1.75)};
  function arrive(){intro=reduced?0:1}
  function skipIntro(){intro=0;fresh=true}
  const arriving=()=>intro>0;

  const palm=new T.Vector3(),still={contact:false,flew:0},none=[],idle={dirt:winter?.14:1,snow:winter?1:0},shot1={};
  // A scene at the car, in the words of the meetings.
  function scenic(f){
    if(!f)return null;
    return Object.assign(shot1,{x:f.x,z:f.z,yaw:f.yaw,far:f.far,free:f.free,film:f.id||f,y:f.y,high:f.high,soft:!!f.soft,own:!!f.own,melt:!!f.melt,side:f.side,sky:!!f.sky})
  }
  function board(on,car,lead,nav){
    drive.on=on;drive.k=0;drive.swing=drive.rest=0;
    if(on){drive.bend=Math.PI-car.heading;drive.heading=car.heading;leaving.copy(camera.position);gaze.copy(look)}
    else{
      // Next to the car again: look from where there is room, not from its roof.
      let best=-1;
      for(const a of [0,.5,-.5,1,-1,1.6,-1.6]){
        const yaw=Math.PI-lead.heading+a,x=-Math.sin(yaw),z=Math.cos(yaw),q=Math.min(space(nav,lead,x,z,3.7,1.78),hoods(nav,lead,x,z,3.7,1.78))-.3*Math.abs(a);
        if(q>best){best=q;view.yaw=yaw}
      }
      view.tilt=0;walking.reset();near=0;fresh=true;placed=true;level()}
  }
  let filmed=false,stalked=0,wider=0,turning=0,turnTo=0,turnedTo=0,funny=0,intimate=0;
  const close={far:1.6,eye:.5};
  function openSide(nav,lead){
    let best=-9,yaw=view.yaw;stems=stems||nav.rounds.concat(posts);
    for(const a of [0,.4,-.4,.8,-.8,1.2,-1.2,1.7,-1.7]){
      const y=view.yaw+a,x=-Math.sin(y),z=Math.cos(y);let q=Math.min(space(nav,lead,x,z,3.7,1.78),hoods(nav,lead,x,z,3.7,1.78))-.35*Math.abs(a);
      for(const c of stems){const u=c.x-lead.x,v=c.z-lead.z,t=u*x+v*z;if(c.h>=1.45&&c.r<=1&&t>.3&&t<4.1&&Math.abs(u*z-v*x)<c.r+.75)q-=2}
      if(q>best){best=q;yaw=y}
    }
    return yaw
  }
  // Behind the car, late in every bend like a kite on a string.
  const leaving=new T.Vector3(),gaze=new T.Vector3(),signs=front.props.filter(p=>p.kind==='sign').map(p=>[p.x,p.z]).concat([[1.3,66.95],[-5.3,79]]);
  function ride(car,film,nav,dt,portrait){
    const ease=k=>1-Math.exp(-dt*k),aim=(film&&film.side||0)*(1-.5*Math.min(1,Math.abs(car.speed)/3));
    // Beside the car when it stands, nearly behind it on the way: there are other cars left and right.
    drive.side=drive.k?drive.side+(aim-drive.side)*ease(2):aim;
    drive.heading=car.heading;
    drive.bend+=turn(drive.bend,Math.PI-car.heading)*ease(2.6);
    if((drive.rest-=dt)<0)drive.swing+=turn(drive.swing,0)*ease(1.1);
    const yaw=view.yaw=drive.bend+drive.side+drive.swing,dx=-Math.sin(yaw),dz=Math.cos(yaw),dist=portrait?7.4:6.2;
    const high=2.7+(portrait?.5:0)+view.tilt*1.9,open=space(nav,car,dx,dz,dist,high);
    drive.far=drive.k?drive.far+(open-drive.far)*ease(open<drive.far?9:2):open;
    const r=drive.far,low=1-r/dist;
    camera.position.set(car.x+dx*r,Math.max(.6,high+low*1.6),car.z+dz*r);
    look.set(car.x-dx*1.2,.95-low*.3,car.z-dz*1.2);
    // A road sign must not cover the picture: the lens rises over it.
    for(const p of signs){const k=Math.max(0,1-Math.hypot(camera.position.x-p[0],camera.position.z-p[1])/2.6);camera.position.y+=1.7*k*k*(3-2*k)}
    // Close pictures are cuts, the lens above goes on following meanwhile.
    const close=film&&film.close||'';
    if(close){
      const s=Math.sin(car.heading),c=Math.cos(car.heading),put=(v,x,y,z)=>v.set(car.x+c*x+s*z,y,car.z-s*x+c*z);
      drive.k=1;
      if(close==='ducks'){camera.position.set(portrait?1.5:.5,portrait?1.05:.8,72);look.set(-4,portrait?.75:.62,74.3)}
      else if(close==='seats'){put(camera.position,portrait?3.1:2.2,1.46,portrait?.1:-.02);put(look,0,portrait?1:1.06,portrait?-.12:-.16)}
      else if(close==='girl'){put(camera.position,portrait?-2.9:-2.2,1.5,portrait?.55:.4);put(look,-.2,1.08,-.55)}
      else{put(camera.position,portrait?2.7:2.2,1.45,portrait?1.9:1.6);put(look,.5,1.14,.08)}
      return
    }
    // From the meadow to the back of the car in one soft move.
    drive.k=Math.min(1,drive.k+dt/1.3);
    if(drive.k<1){
      const u=drive.k,s=u*u*(3-2*u);camera.position.lerp(leaving,1-s);look.lerp(gaze,1-s)
    }
  }
  // Winter: on his own paws, on a bough, or flat on Lili's back.
  // He is nearly as big as Lili: up there he makes himself a little smaller.
  const saddle={x:0,y:.1,z:-.085,scale:.84},sizes=new Map();
  const friend=h=>h==='girl'?girl:h==='dog'?dog:h==='red'?red:tom,touch=makeTouch(friend);
  const antic=(walk,h,dt)=>walk.antics?touch.reach(h,walk.antics.look(h),dt):calm,put=(root,a,o,size=1)=>lay(root,a.x,a.y+.45*(a.gone||0),a.z,a.heading,o,size*(1-.98*(a.gone||0)));
  // The ground under a body. `position` stays what the logic says, metres over the ground; only the
  // matrix knows of the hill. Whatever is further up is drawn higher, as if one pushed a pack of
  // cards: every paw stands on the slope and a back lies along it, whatever pose or prank it is.
  const slopes=new Map();
  function onEarth(root,dt){
    let q=slopes.get(root);if(!q)slopes.set(root,q={x:0,z:0});
    const p=root.position,on=root.parent===scene,g=on?gradeAt(p.x,p.z):null;
    if(!g||!g.x&&!g.z&&Math.abs(q.x)+Math.abs(q.z)<.004&&!heightAt(p.x,p.z)){q.x=q.z=0;root.matrixAutoUpdate=true;return}
    const e=placed||fresh?1:1-Math.exp(-dt*16),m=root.matrix.elements;
    q.x+=(clamp(g.x,-.6,.6)-q.x)*e;q.z+=(clamp(g.z,-.6,.6)-q.z)*e;
    root.matrixAutoUpdate=false;root.updateMatrix();
    for(let i=0;i<12;i+=4)m[i+1]+=q.x*m[i]+q.z*m[i+2];
    m[13]+=heightAt(p.x,p.z);root.matrixWorldNeedsUpdate=true
  }
  const level3=()=>{for(const [root] of slopes)root.matrixAutoUpdate=true};
  // A flat spot of shade lies on the slope as well. `y`: over the ground.
  function shadeAt(m,x,y,z,ry){
    m.position.set(x,y,z);m.rotation.y=ry;const g=gradeAt(x,z),h=heightAt(x,z);
    if(!h&&!g.x&&!g.z){m.matrixAutoUpdate=true;return}
    m.position.y+=.012;m.matrixAutoUpdate=false;m.updateMatrix();const e=m.matrix.elements;
    for(let i=0;i<12;i+=4)e[i+1]+=g.x*e[i]+g.z*e[i+2];
    e[13]+=h;m.matrixWorldNeedsUpdate=true
  }
  // On the seesaw they lean with the plank. Whoever is thrown up turns over once about
  // the middle of his body, `c` metres over his paws. After put().
  function swung(root,a,p,c){
    if(!p)return;
    const round=2*Math.PI*p.flip,s=sin(round)*c;
    // The forepaws hold on to the handle.
    root.rotation.x+=p.lean+round-p.rear;root.position.y+=c*(1-Math.cos(round))+.1*Math.sin(p.rear);
    root.position.x-=sin(a.heading)*s;root.position.z-=Math.cos(a.heading)*s
  }
  // Up there one sits on the haunches, and flies with all paws spread.
  const perched={};
  function seated(q,p){
    if(!p)return q;
    const k=1-p.fly;
    Object.assign(perched,q);
    perched.crouch=Math.max(q.crouch,p.haunch)*k;perched.land=Math.max(q.land,.45*p.dip*p.sit)*k;perched.rise=Math.max(q.rise*k,p.fly);
    perched.launch=q.launch*k;perched.tuck=q.tuck*k;perched.reach=q.reach*k;return perched
  }
  // The girl and Lili too: on a slope, askew on a ring or head over heels, see sled.js. `c` metres
  // over the feet is the middle of the body.
  function slung(root,a,c){
    if(a.tumble)tumble(root,a,c);
    if(a.tilt||a.bank){root.rotation.x+=a.tilt||0;root.rotation.z+=a.bank||0}
    // `sink`: so deep in a heap of snow. Only the picture, the body stays on the ground.
    if(a.sink)root.position.y-=a.sink;
  }
  const astride={ride:true},flat={low:true},mark={x:0,y:0,z:0,heading:0};
  // One of the two cats: the model `m` where the walk says `c`, with what he is doing in `j`.
  function pet(m,c,j,shade,walk,dt,hero){
    const out=!!m&&!!j&&j.out;
    shade.visible=out&&!j.on&&!j.den;
    if(m)m.root.visible=out;
    if(!out)return false;
    const home=j.on?spine:scene,o=j.on?calm:antic(walk,hero,dt),up2=j.on||!walk.see?null:walk.see.pose(c);
    if(m.root.parent!==home)home.add(m.root);
    m.update(dt,Math.max(c.speed,o.pace),j.on?walk.dog.air:c.air,c.meow,j.on?astride:j.den&&!j.arc||o.low?flat:acted(swipe(seated(prowl(c),up2),o),funOf(o,c)));
    const up=j.on||!!j.arc&&typeof j.arc.to==='function',was=sizes.has(m)?sizes.get(m):1,size=was+((up?saddle.scale:1)-was)*(1-Math.exp(-dt*9));
    sizes.set(m,size);
    if(j.on){m.root.position.set(saddle.x,saddle.y,saddle.z);m.root.rotation.set(0,0,0);m.root.scale.setScalar(size)}
    else{put(m.root,c,o,size);swung(m.root,c,up2,.27);touch.carried(m.root,girl,Math.max(o.carry,c.cradle||0))}
    shadeAt(shade,o.on?m.root.position.x:c.x,(up2?floorY:c.floor)+.008,o.on?m.root.position.z:c.z,c.heading+o.yaw);
    if(c.tumble&&!j.on)tumble(m.root,c);
    // On a slope, hanging from an edge or head down in a drift, see slide.js.
    if(!j.on&&(c.tilt||c.bank)){m.root.rotation.x+=c.tilt||0;m.root.rotation.z+=c.bank||0}
    if(c.sink)m.root.position.y-=c.sink;
    onEarth(m.root,dt);
    feather(m,c,dt,time);
    // The ninja melts into the snow. Whoever plays him still sees where he is.
    if(c.ghost!==undefined)fade.haunt(m.root,1-c.ghost*(walk.who==='cat'&&c===walk.cat?.62:.9));
    shade.material.opacity=(.56-Math.min(.34,Math.max(0,c.y+o.y+.8*o.carry-c.floor)*.45))*(c.fun&&c.fun.held>0?1-c.fun.held*c.fun.k:1);
    return true
  }
  // On the hunt he is flat, on his belly or in the middle of a somersault, see hunt.js.
  // These numbers come with his body, so another player's cat does the same.
  function prowl(c){
    const p=poseFor(c,true);
    p.creep=c.creep||0;p.flop=c.flop||0;p.wiggle=c.wiggle||0;p.perk=c.perk||0;p.sneeze=c.sneeze||0;return p
  }
  function tumble(root,c,r=.24){
    // Round the middle of his belly, not round his paws.
    const a=c.tumble*Math.PI*2;
    root.rotation.x+=a;root.position.y+=r*(1-Math.cos(a));
    root.position.x-=Math.sin(c.heading)*r*Math.sin(a);root.position.z-=Math.cos(c.heading)*r*Math.sin(a)
  }
  // The feather sails down in wide swings, settles across his nose and stays for a while.
  const nibs=new Map(),nose=new T.Vector3(),across=new T.Quaternion(),swing=new T.Quaternion(),tilt=new T.Euler();
  function feather(m,c,dt,t){
    let q=nibs.get(m);
    // In a film of any game he needs his face: the feather flies off as it begins.
    if(c.plume>.9&&c.fun&&c.fun.k>.2)c.plume=.9;
    if(!(c.plume>0)||!m.root.visible){if(q)q.visible=false;return}
    if(!q){
      q=new T.Mesh(makePlume(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
      q.name='NoseFeather';q.frustumCulled=false;scene.add(q);nibs.set(m,q);q.userData.face=m.root.getObjectByName('Head')
    }
    const face=q.userData.face,u=Math.max(0,(c.plume-wear)/sail),e=clamp(1-c.plume/.9,0,1),s=c.sneeze<0?sin(Math.PI*Math.min(1,-c.sneeze)):0;
    face.updateWorldMatrix(true,false);face.getWorldQuaternion(across);nose.set(0,-.016,.136+.42*Math.sqrt(e));face.localToWorld(nose);
    const x=Math.cos(c.heading),z=-Math.sin(c.heading),w=.36*Math.min(1,u*1.7)*sin(u*15);
    q.visible=true;q.position.set(nose.x+x*(w+.12*e),nose.y+1.25*u+.24*s+.16*sin(Math.PI*e)-.34*e*e,nose.z+z*(w+.12*e));
    // It balances on the tip of his nose and trembles with his breath. Upright it is seen
    // from behind as well, and it leaves his eyes free.
    across.multiply(swing.setFromEuler(tilt.set(.30+.05*sin(t*3.1)-.3*s,0,.04+.12*sin(t*2.3)+.5*s,'ZXY')));
    swing.setFromEuler(tilt.set(.5,c.heading,1.35*Math.cos(u*15),'YXZ'));
    q.quaternion.copy(across).slerp(swing,Math.min(1,u*5));q.scale.setScalar(1.22*(1-e*e))
  }
  function puss(walk,dt,mode){
    // Whoever is played stands in the place of the cat. With Ryzhik there, Winter is the other one.
    const c=walk.cat,j=walk.tom,q=walk.mate,ginger=walk.skin==='red',own=ginger?red:tom,other=ginger?tom:red;
    const out=pet(own,c,j,catShade,walk,dt,ginger?'red':'cat'),second=pet(other,q,q,mateShade,walk,dt,ginger?'cat':'red');
    houses.sitter.visible=!(ginger?second:out);if(houses.sitter.visible)sill.update(dt);
    if(!out&&!second)return snowfall.update(dt,time,null,null);
    if(out&&walk.who==='cat'&&!mode&&!(walk.hunt&&walk.hunt.on)&&!j.on&&!j.den&&!j.arc&&!c.perch&&!(walk.games&&walk.games.has(c))){const r=own.root;mark.x=r.position.x;mark.y=c.floor;mark.z=r.position.z;mark.heading=c.heading;mark.on=!(walk.antics&&walk.antics.look(ginger?'red':'cat').carry>.05)}else mark.on=false;
    // One heap of snow at a time is enough.
    snowfall.update(dt,time,second&&(q.den||q.fall||q.heap)&&!(j.den||j.fall||j.heap)?q:j,mark.on?mark:null)
  }
  // ---- Nothing solid between the lens and those one wants to see, see eyeline.js.
  // `lean`: the turn beside what stands there, on top of `view.yaw`; `pull`: nearer; `room`: a step
  // back, when two who belong together do not fit into a narrow picture.
  const eyeline=makeEyeline(),fade=makeFade(),way={lean:0,to:0,pull:1,near:1,room:1,want:1,wait:0,bad:0,hand:0,rest:0,id:0};
  const cast=['girl','dog','cat','red'].map(h=>({h,a:null,m:null,there:false,seen:false,late:0})),sights=[],others=[],pairs=[];
  function level(){way.lean=way.to=way.bad=way.hand=way.rest=0;way.id=-1;way.pull=way.near=way.room=way.want=1}
  // From now on this is simply where one looks from. The picture does not move.
  function stay(){view.yaw+=way.lean;way.lean=way.to=0}
  function gather(walk,lead,fun,film,fx,fz,dx,dz,far){
    const ginger=walk.skin==='red',tm=walk.tom,mt=walk.mate;
    for(const q of cast){
      const h=q.h,own=h===walk.skin;q.a=h==='girl'?walk.girl:h==='dog'?walk.dog:own?walk.cat:mt;q.m=h==='girl'?girl:h==='dog'?dog:h==='red'?red:tom;
      q.there=!!q.m&&!!q.a&&(h==='girl'||h==='dog'||(own?!!tm&&tm.out&&!tm.on:!!mt&&mt.out&&!mt.on));
      if(!q.there||q.a===lead){q.seen=true;continue}
      const x=q.a.x-fx,z=q.a.z-fz,d=Math.hypot(x,z),plays=!!walk.antics&&!!walk.antics.acting(h)||!!walk.games&&walk.games.has(q.a)||!!walk.given&&walk.given(q.a)||!!walk.aide&&walk.aide.busy(h);
      // Who plays along belongs into the picture. So does whoever stands beside or behind it.
      // `far`: a look over her shoulder at somebody who runs or waits over there.
      q.seen=(fun||film)?d<1.8&&plays||film&&d<1.5&&x*dx+z*dz<.35||far&&h==='dog'&&d<9:false
    }
  }
  function eyes(walk,lead,fun,film,fx,fz){
    sights.length=others.length=pairs.length=0;
    // With his tail up and his head he reaches higher than his back.
    const alike=(of,x,z,r,y1,y0)=>pairs.push({of,x,z,r,y0,y1:y1+.3});
    const look=(of,x,y,z,half,w)=>sights.push({of,x,y,z,half,w}),thing=(of,x,z,r,y1,y0=0)=>others.push({of,x,z,r,y0,y1});
    for(const q of cast){
      if(!q.there)continue;
      // Where one sees him: in a film that is up to a metre beside where he stands on the plan.
      const a=q.a,o=shapes[q.h],{x:px,z:pz}=q.m.root.position,up=(a.y||0)+heightAt(px,pz),ry=q.m.root.rotation.y,s=sin(ry),c=Math.cos(ry);
      if(q.seen){
        const p=q.m.points,w=a===lead?1:.8;
        if(p&&p.nose&&p.chest){v3.setFromMatrixPosition(p.nose.matrixWorld);look(a,v3.x,v3.y,v3.z,.13,.6*w);v3.setFromMatrixPosition(p.chest.matrixWorld);look(a,v3.x,v3.y,v3.z,.17,.4*w);
          // An animal is long: its back half counts as well.
          if(o.l)look(a,px-s*o.l*1.2,up+o.h*.45,pz-c*o.l*1.2,.2,.3*w)}
        else look(a,a.x,up+o.h*.7,a.z,.18,w);
        if(film||fun)for(const k of o.l?[-o.l,o.l]:[0])alike(a,px+s*k,pz+c*k,o.r,up+o.h,up)
      // Whoever only walks past does not swing the whole picture: he melts away, see veil().
      }else if(!film&&!fun&&a.pace>.4)continue;
      else if(o.l)for(const k of [-o.l,o.l])thing(a,px+s*k,pz+c*k,o.r,up+o.h,up);
      else thing(a,px,pz,o.r,up+o.h,up)
    }
    const n=film&&seen.film&&typeof seen.film==='object'?seen.film:null;
    if(n)for(const a of [n.a,n.b])if(a&&!sights.some(q=>q.of===a)){const u=(a.y||floorY)+heightAt(a.x,a.z),m=a.kind==='cat';look(a,a.x,u+(m?.26:.38),a.z,.18,.9);alike(a,a.x,a.z,m?.16:.24,u+(m?.42:.66),u)}
    if(film&&!sights.some(q=>q.of!==lead))look(null,fx,(seen.y||.5)+heightAt(fx,fz),fz,.3,.5);
    if(walk.guests)for(const a of walk.guests.everyone){
      const near=q=>Math.hypot(q.x-fx,q.z-fz)<6;
      if(!a.gone&&near(a)&&!sights.some(q=>q.of===a))thing(a,a.x,a.z,a.kind==='cat'?.14:.24,(a.y||0)+(a.kind==='cat'?.4:.62),a.y||0);
      if(a.master&&near(a.master))thing(a.master,a.master.x,a.master.z,.25,a.master.sit?1.3:1.7)
    }
    // Snowballs and drifts. In a film they belong to it.
    if(walk.games)for(const q of walk.games.lumps())if(Math.hypot(q.x-lead.x,q.z-lead.z)>q.r+.3&&!(film&&Math.hypot(q.x-fx,q.z-fz)<1.6)){const h=heightAt(q.x,q.z);thing(null,q.x,q.z,q.r,h+(q.h||Math.min(1.5,q.r*2.1)),h)}
  }
  const walls=(nav,p,over)=>(yaw,far,high)=>{const x=-sin(yaw),z=Math.cos(yaw),up=high-heightAt(p.x,p.z),r=space(nav,p,x,z,far,up);return over?r:Math.min(r,hoods(nav,p,x,z,far,up))};
  // `fx`, `fz`: the middle of the picture, `yaw`: where the lens is on its way to.
  function steer(walk,dt,lead,fun,shot,fx,fz,yaw,far,high,portrait,off){
    const film=!!shot,id=shot?shot.film:fun?fun.id:0;
    gather(walk,lead,fun,film||near>.3,fx,fz,-sin(view.yaw+way.lean),Math.cos(view.yaw+way.lean),!!shot&&shot.side===false);
    if(way.hand>0)way.hand-=dt;
    if(off){way.to=0;way.near=way.want=1;way.id=id}
    else if((way.wait-=dt)<=0||id!==way.id){
      const cut=id!==way.id,moving=!film&&!fun&&lead.pace>.5;way.wait=.12;way.id=id;
      eyes(walk,lead,fun,film,fx,fz);
      const tall=Math.tan(camera.fov*Math.PI/360),wide=tall*camera.aspect;
      // Two who meet have to fit in: on a tall screen the lens steps back until they are together.
      way.want=1;
      if((film||fun)&&sights.length>1){
        const rx=Math.cos(yaw),rz=sin(yaw),half=wide*.9*far;let out=0;
        // Nose to nose it may come so near that a tail or a back is cut off. The film of a game has
        // measured its picture itself: whoever is well outside of it there, is so on purpose.
        for(const q of sights)if(q.of&&Math.hypot(q.x-fx,q.z-fz)<1.8){const o=Math.abs((q.x-fx)*rx+(q.z-fz)*rz),e=o+(q.of===walk.girl||q.of.kind==='person'?.22:q.of.breed||q.of.master?.1+.28*clamp((o-.2)/.35,0,1):.18);if(shot!==shot1||e<half*1.2)out=Math.max(out,e)}
        way.want=clamp(out/half,1,1.75)
      }
      if(way.hand>0){way.to=way.lean;way.near=1}
      else{
        const at={x:fx,z:fz,y:heightAt(fx,fz)+(film?seen.y||.5:fun?fun.eye:lead===walk.girl?1:(lead.y||0)+.4)};
        const r=eyeline.lean(at,yaw,far*way.want,high,sights,{more:others,both:film||fun?pairs:null,room:walls(walk.nav,film||fun?at:lead,film),wide,tall,most:film||fun?1.35:moving?.55:1.7,now:way.to,held:way.near,step:moving?.95:.55,tight:film||fun?1.7:1});
        // On the run a post only flits by. For that the lens does not leave its way.
        way.bad=moving&&Math.abs(r.lean-way.to)>.01?way.bad+.12:0;
        if(!moving||way.bad>.2){way.to=r.lean;way.near=r.pull;way.bad=0}
      }
      if(cut&&fresh){way.lean=way.to;way.pull=way.near;way.room=way.want}
    }
    const e=1-Math.exp(-dt*(film||fun?3.6:2.6));
    way.lean+=(way.to-way.lean)*e;way.pull+=(way.near-way.pull)*e;way.room+=(way.want-way.room)*e;
    way.rest=!film&&!fun&&!near&&lead.pace<.05?way.rest+dt:0;
    if(way.rest>1.6&&Math.abs(way.lean)>.001&&Math.abs(way.to-way.lean)<.01&&!off)stay()
  }
  // Whoever is still in the way melts away until he is out of it: at once right before the lens,
  // further off only after a moment, when the lens has found no way round him.
  const body={x:0,z:0,r:0,y0:0,y1:0};
  // A film that turns the lens itself (`off`) may still ask for the first half of it: `melt`.
  function veil(walk,lead,film,dt,off,melt){
    const p=camera.position,x=lead.x-p.x,z=lead.z-p.z,D=Math.hypot(x,z)||1,tall=Math.tan(camera.fov*Math.PI/360),wide=tall*camera.aspect;
    for(const q of cast){
      if(!q.m||q.h!=='girl'&&q.h!=='dog'&&!q.m.root.visible)continue;
      const {root}=q.m,gone=fade.gone(root);if(gone&&(q.h==='girl'||q.h==='dog'))root.visible=true;
      let hidden=false;
      if((!off||melt)&&q.there&&!q.seen){
        const a=q.a,o=shapes[q.h],at=root.position,ax=at.x-p.x,az=at.z-p.z,d=Math.hypot(ax,az),k=gone?1.25:1;
        const close=d<(q.h==='girl'?1.12:.78)*k&&ax*x+az*z>-.25*D;
        body.x=at.x;body.z=at.z;body.r=o.r+(o.l||0)*.5;body.y0=(a.y||0)+heightAt(at.x,at.z);body.y1=body.y0+o.h;
        let c=0;if(!off)for(const s of sights)if(s.of===lead)c=Math.max(c,eyeline.cover(p,s,body,s.half));
        const much=!off&&(c>.5/k||d<D*.7&&eyeline.fill(p,look,body,wide,tall)>.17/k);
        q.late=much?q.late+dt:0;hidden=close||much&&(gone||q.late>.3)
      }else q.late=0;
      // After a clean cut nobody comes back slowly: half a body there would look like a ghost.
      const left=fade.step(root,!hidden,dt,way.cut);
      if(q.h==='girl'){if(left<=0){girlShade.visible=false;if(!(walk.games&&walk.games.busy()))leash.root.visible=false}}
      else if(left<=0){if(q.h==='dog'){dogShade.visible=false;for(const f of feet)f.m.visible=false}else(q.a===walk.cat?catShade:mateShade).visible=false}
    }
    way.cut=false
  }
  // ---- The banks beside the paths give way under whoever is there, see trample() in ground.js.
  // Standing it is the feet. Lying, sitting, on her knees: whatever of her is near the ground.
  const lowest=(m,names,h,r,at)=>{let n=0;for(const k of names)for(const o of [].concat(m.points[k]||[])){v3.setFromMatrixPosition(o.matrixWorld);if(v3.y-heightAt(v3.x,v3.z)<h)n+=at(v3.x,v3.z,r)}return n};
  let flurry=0;
  function plough(walk,dt){
    const {tread,near:close}=land.snow;let gone=0,gx=0,gz=0;
    const at=(x,z,r)=>{const n=close(x,z)?tread(x,z,r):0;if(n>.02){gx=x;gz=z}return n};
    for(const {h,a,m,there} of cast)if(there&&m.root.visible&&m.root.parent===scene&&!(a.floor>.1)&&!(a.y>.3)){
      const {x,z}=m.root.position,o=shapes[h],s=sin(m.root.rotation.y),c=Math.cos(m.root.rotation.y);
      if(!close(x,z)&&!close(x+s*.7,z+c*.7)&&!close(x-s*.7,z-c*.7))continue;
      if(!o.l){gone+=at(x,z,.2);for(const f of bones.Foot.concat(bones.Shin)){v3.setFromMatrixPosition(f.matrixWorld);if(v3.y-heightAt(v3.x,v3.z)<.3)gone+=at(v3.x,v3.z,.13)}gone+=lowest(m,['crown','neck','chest','cradle','palm','knee','shoulder'],.42,.2,at)}
      else{for(const k of [-o.l,0,o.l])gone+=at(x+s*k,z+c*k,o.r*.9);gone+=lowest(m,['crown','nose','back','belly','tail','hands'],.32,o.r*.75,at)}
    }
    for(const {a,m,person,cat} of company.cast)if(m.root.visible&&close(a.x,a.z)&&!(cat&&a.y>.1))at(a.x,a.z,person?.2:.18);
    flurry=Math.max(0,flurry-dt);
    if(gone>.09&&!flurry&&dt){flurry=.28;items.puffs.dust(gx,.06,gz,Math.min(.9,.35+gone))}
    land.snow.show()
  }
  // The travel bowl goes with her two hands as long as the film says so, see films-roles.js.
  const left2=new T.Vector3(),right2=new T.Vector3();let slack=0,bearing=false,strapped=false;
  const strapGround=(x,z)=>heightAt(x,z)+floorY+.016;
  const nozzle={x:water.x,y:1.355,z:water.z-.07};
  function bowlOf(walk,o){
    const held=o.on&&o.fun.held>0&&girl.points&&!!(walk.pouring||walk.bowl);
    if(held){
      girl.root.updateMatrixWorld(true);left2.setFromMatrixPosition(girl.points.palm[0].matrixWorld);right2.setFromMatrixPosition(girl.points.palm[1].matrixWorld);
      left2.add(right2).multiplyScalar(.5);left2.y-=.055+heightAt(left2.x,left2.z);left2.y=Math.max(floorY,left2.y);items.bowl.carry(left2);
      // The nozzle of the machine, as long as she stands below it.
      items.bowl.tap=walk.pouring&&left2.y>.7&&Math.hypot(left2.x-nozzle.x,left2.z-nozzle.z)<.2?nozzle:null
    }else if(bearing){items.bowl.carry(null);items.bowl.tap=null;const b=walk.bowl||walk.bowlAt;if(b)items.bowl.position.set(b.x,floorY,b.z)}
    bearing=held
  }
  birds.lens=camera.position;
  let time=0;
  function render(walk,dt,t,{route,mode}){
    time=t;
    // The curtain is down and the parts are on their way to the video card.
    if(warming)return still;
    const g=walk.girl,d=walk.dog,c=walk.cat,lead=walk.lead(),cat=lead===c;
    camera.aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
    const portrait=camera.aspect<=1;
    // Characters
    const toDog=Math.atan2(d.x-g.x,d.z-g.z);
    const play=walk.car,car=play&&play.car,riding=!!car&&play.riding(),inside=!!car&&play.girlSeat.on,wheel=!!car&&play.dogSeat.at==='wheel';
    if(riding!==drive.on)board(riding,car,lead,walk.nav);
    auto.root.position.set(car?car.x:kadjar.x,car?car.y:0,car?car.z:kadjar.z);auto.root.rotation.y=car?car.heading:kadjar.ry;
    auto.update(dt,car||idle);
    const driven=!!car&&play.out();
    if(parkedShade.visible===driven){parkedShade.visible=!driven;renderer.shadowMap.needsUpdate=true}
    if(!inside&&girl.root.parent!==scene){scene.add(girl.root);placed=true}
    if(!wheel&&mounted&&dog.root.parent!==scene){scene.add(dog.root);placed=true}
    const og=inside?calm:antic(walk,'girl',dt),od=wheel?calm:antic(walk,'dog',dt);
    const sg=inside||!walk.see?null:walk.see.pose(g),sd=wheel||!walk.see?null:walk.see.pose(d);
    put(girl.root,g,og);
    // Whoever goes in a puff takes the strap along, see `leaves` in crew.js.
    if(g.gone||d.gone)slack=Math.max(slack,Math.min(1,1.08*Math.sqrt(g.gone||d.gone)));
    if(placed){girl.settle();ringAt=toDog-d.heading}
    // No wind in the back seat: her hair hangs quietly.
    if(inside)girl.settle();
    const fg=inside||sg?undefined:funOf(og,g);
    girl.update(dt,{speed:Math.max(g.speed,og.pace),pull:clamp((walk.pull-.35)*1.4,0,1),aim:Math.atan2(Math.sin(toDog-g.heading),Math.cos(toDog-g.heading)),
      crouch:sg?.6*sg.sit*(1-sg.fly):Math.max(g.crouch,og.crouch),throw:Math.max(g.throw,og.throw),wave:Math.max(g.wave,g.reachUp||0,inside?g.cheer:0,og.wave),cheer:inside?0:sg&&sg.sit>.3?sg.fly:Math.max(g.cheer,og.cheer),pet:Math.max(g.pet,og.pet),
      look:inside?play.girlSeat.peek*1.2:g.look?-2*Math.sign(Math.sin(toDog-g.heading)||1):0,fun:fg,hold:+strapped,grab:items.bag.visible&&items.bag.parent===girl.left?1:items.ball.mouth===girl.left?.3:play&&play.wash.on?winter?.9:.2:0,
      // Both hands on the handle, as long as she sits.
      bar:sg?sg.sit*(1-sg.fly):0,lap:+inside});
    if(inside)sitGirl();
    else if(og.pitch)rest(og.pitch);
    if(sg)swingGirl(sg);
    if(!inside&&!sg)slung(girl.root,g,.42);
    // Uphill she leans into it, downhill she holds back a little.
    if(!inside&&!og.on&&!sg){const u=gradeAt(g.x,g.z);girl.root.rotation.x+=clamp(.42*(u.x*sin(g.heading)+u.z*Math.cos(g.heading)),-.1,.17)}
    onEarth(girl.root,dt);
    bowlOf(walk,og);
    extras.belt.visible=inside&&play.girlSeat.belt>.02;
    lit(riding?car:lead);
    const contact=dog.update(dt,Math.max(d.speed,od.pace),d.air,d.bark,false,d.carry,Math.max(d.dip,od.dip),d.shake+od.shake,acted(swipe(seated(squat(running(poseFor(d),d),d.sit),sd),od),wheel?undefined:funOf(od,d)));
    put(dog.root,d,od);swung(dog.root,d,sd,.36);if(!wheel&&!sd)slung(dog.root,d,.3);
    if(wheel)sitDog(Math.abs(car.speed),t,dt);
    onEarth(dog.root,dt);
    if(mounted)clothes.update(dt);
    driver(wheel);
    puss(walk,dt,mode);
    const free=toDog-d.heading-ringAt;ringAt+=Math.atan2(Math.sin(free),Math.cos(free))*(1-Math.exp(-dt*6));collar.userData.turn(ringAt);
    // Only whoever has been put somewhere so far: the round that draws them comes at the end. Also when he has melted away.
    movers[3]=tom&&(walk.skin==='red'?walk.mate||calm:walk.tom).out?tom.root:null;movers[4]=red&&(walk.skin==='red'?walk.tom:walk.mate||calm).out?red.root:null;nodes.some(movers);
    if(land.snow)plough(walk,dt);
    girl.hand.getWorldPosition(hand);collar.getWorldPosition(neck);
    // Unclipped the strap flies back to her hand, clipped on again it runs out to the collar.
    // So it does when she needs that hand for a friend or the bowl: nobody strokes with a fist.
    const off=!!walk.loose&&walk.loose()||!!walk.games&&walk.games.loose()||!!fg&&fg.k>0&&Math.max(fg.kneel,fg.right,fg.hug,fg.cuddle,fg.shield)>.04;
    slack=placed?+off:clamp(slack+(off?dt/.34:-dt/.26),0,1);
    if(slack>0){const k=slack*slack*(3-2*slack);neck.lerp(v3.set(hand.x,hand.y-.16,hand.z),k);neck.y+=.3*sin(Math.PI*k)}
    // The reel keeps the strap short, so it does not trail underfoot or through Lili.
    const reel=Math.min(walk.length,hand.distanceTo(neck)*1.04+.2);
    // On the hill the strap lies on the slope.
    const earth=hand.x>17||neck.x>17?strapGround:floorY+.012;
    if(placed){rope.reset(hand,neck,reel,earth);placed=false}
    // Nor across a face while the two of them are nose to nose.
    leash.root.visible=!inside&&!wheel&&!sg&&!sd&&!(og.on&&od.on)&&slack<1;
    if(sg||sd||og.on&&od.on||slack===1)rope.reset(hand,neck,reel,earth);
    // Her fingers close around the strap only while one sees it.
    strapped=leash.root.visible;
    if(leash.root.visible){rope.step(dt,hand,neck,reel,earth);leash.update(rope.points,walk.pull,girl.hand)}
    // In a prank they are drawn a little beside their place, and the shade goes along.
    const px=od.on?dog.root.position.x:d.x,pz=od.on?dog.root.position.z:d.z;
    shadeAt(dogShade,px,(sd?floorY:d.floor)+.009,pz,d.heading+od.yaw);
    dogShade.material.opacity=.6-Math.min(.32,(d.y+od.y-d.floor)*.45);
    shadeAt(girlShade,og.on?girl.root.position.x:g.x,floorY+.007,og.on?girl.root.position.z:g.z,0);girlShade.visible=!inside;dogShade.visible=!wheel;
    const s=Math.sin(d.heading+od.yaw),q=Math.cos(d.heading+od.yaw);
    for(const f of feet){
      shadeAt(f.m,px+q*f.paw.x+s*f.paw.z,d.floor+.011,pz-s*f.paw.x+q*f.paw.z,0);
      f.m.material.opacity=.7*Math.max(0,1-(f.paw.y-.03)*12);f.m.visible=!d.air&&d.y+od.y-d.floor<.1&&!wheel&&!sd
    }
    sky.update(dt,t,camera);furniture.update(dt,t,walk.see);greenery.update(dt,t);items.update(dt,t);tricks(walk,dt,t);parts.update(dt,t,walk,camera,unseen_);street.update(dt,t,riding);verge.update(dt,t,walk.threats);
    if(walk.guests)company.update(dt,t,walk.guests,lead,dog.grip);
    // The sponge and the brush are in her hand.
    if(play){play.wash.hand=girl.left.getWorldPosition(palm);extras.update(dt,t,play)}
    const flew=birds.update(dt,t,walk.threats,walk.hunt?walk.hunt.guests:null);
    // Golden breadcrumbs towards the current wish, never across a scene. Lili has her nose
    // instead, see paws-parts.js; the arrow is for both.
    const quiet=riding||!!mode||near>.3||intimate>.3||intro>0,goal=quiet?none:walk.scent||route||none,p=camera.position;
    const e4=camera.matrixWorld.elements,line=bow.trace(lead,lead.heading,p,goal);
    if(bowed!==bow.side){bowed=bow.side;strewn=0}
    strewn=Math.min(1,strewn+dt/.3);
    let a=lead,j=0,passed=0;
    for(const b of walk.scent?none:line||none){
      const n=Math.hypot(b.x-a.x,b.z-a.z);
      for(let k=.42-passed;k<n&&j<crumbs;k+=.42){
        const x=a.x+(b.x-a.x)*k/n,z=a.z+(b.z-a.z)*k/n,d=Math.hypot(x-p.x,z-p.z);
        const u=clamp((d-.7)/1.5,0,1),r=(.17+.05*Math.cos(t*5-j-1))*(.35+.65*u)*strewn,y=.12+heightAt(x,z)+(winter?snowAt(x,z):0)+.015*Math.sin(t*5-j);
        crumb.set(e4[0]*r,e4[4]*r,e4[8]*r,x, e4[1]*r,e4[5]*r,e4[9]*r,y, e4[2]*r,e4[6]*r,e4[10]*r,z, 0,0,0,1);
        trail.setMatrixAt(j++,crumb)
      }
      passed=(passed+n)%.42;a=b;if(j>=crumbs)break
    }
    trail.count=j;trail.visible=j>0;trail.instanceMatrix.needsUpdate=true;
    // Camera
    const nav=walk.nav,small=lead!==g,up=cat?0:walk.who==='cat'?.16:walk.roams&&small?.62:0;
    // On a bench the cat takes the lens up with him.
    rise+=((cat?Math.max(0,c.floor-floorY)*.85:up)-rise)*(1-Math.exp(-dt*5));
    // Meetings with the neighbours are filmed from the side, see friends.js.
    const shot=!mode&&!intro&&!riding&&(walk.guests&&walk.guests.shot(view.yaw)||play&&scenic(play.view())||walk.tom&&scenic(walk.tom.view())||walk.hunt&&scenic(walk.hunt.view())||walk.see&&scenic(walk.see.view(camera.aspect))||walk.games&&scenic(walk.games.view(camera.aspect))||walk.view&&scenic(walk.view()))||null;
    // After a scene at the car the lens finds a side without a lamp in the way.
    // A soft one only leans in and stays where it was looking from.
    // One of its `own` turns the lens itself and leaves it where it belongs.
    if(shot===shot1&&shot&&!shot.soft&&!shot.own)filmed=true;
    else if(filmed&&!shot){filmed=false;turnTo=openSide(nav,lead);turning=1.1;turnedTo=view.yaw}
    if(turning>0){
      turning-=dt;
      // Her own finger is stronger.
      if(shot||riding||Math.abs(turn(turnedTo,view.yaw))>.02)turning=0;
      else turnedTo=view.yaw+=turn(view.yaw,turnTo)*(1-Math.exp(-dt*4))
    }
    if(shot)seen=shot;
    // Creeping he is seen from behind with the birds before him.
    const prey=!shot&&!mode&&!intro&&!riding&&walk.hunt?walk.hunt.gaze(portrait?.4:1):null;
    // `orbit` takes the held stick along: up on the stick stays towards the birds.
    if(prey!==null)walking.orbit(turn(view.yaw,prey)*(1-Math.exp(-dt*2.6)));
    stalked+=((prey!==null?1:0)-stalked)*(1-Math.exp(-dt*3));if(stalked<.004)stalked=0;
    // In the leap it steps back: the birds are all around him. A parade needs room as well.
    wider+=((walk.hunt&&!shot?walk.hunt.phase==='leap'?1:walk.hunt.parade()?1.5:0:0)-wider)*(1-Math.exp(-dt*5));if(wider<.004)wider=0;
    // To the far side of the pair the film cuts, or the lens would fly through a car.
    if(shot&&shot.film!==cutAt){cutAt=shot.film;if(shot.soft&&shot===shot1){follow.reset()}else if(shot===shot1||Math.abs(turn(view.yaw,shot.yaw))>1.7){view.yaw=shot.yaw;near=1;fresh=true;if(shot.sky)walking.reset()}}
    near+=((shot?1:0)-near)*(1-Math.exp(-dt*(shot?2.6:3.4)));if(near<.004&&!shot)near=0;
    if(shot&&!shot.free)view.yaw+=turn(view.yaw,shot.yaw)*(1-Math.exp(-dt*2.8));
    const mix=(a,b)=>a+(b-a)*near;
    const wide=mix(cat?2.5-.35*stalked+wider:up?3.05:small?2.4+.4*((walk.dash||1)-1):3.7,near?seen.far:0)*(portrait?shot===shot1||near&&seen===shot1?1.38:apart(seen):1),eye=mix(((cat?.42:up?.55:small?.44:1.08)+rise)*(1-intimate)+(close.eye+rise)*intimate,near?seen.y||.5:0);
    let dist=wide+(close.far*(portrait?1.62:1)-wide)*intimate;
    // Keep the pair in frame by leaning the focus towards the companion.
    // In a prank that is the friend, and the lens looks at both from the side.
    const fun=!mode&&walk.antics&&walk.antics.view();
    let dx=-Math.sin(view.yaw),dz=Math.cos(view.yaw);
    if(fun&&fun.id!==funny){
      const a=Math.atan2(fun.x-lead.x,fun.z-lead.z),l=Math.PI-a+1.38,r=Math.PI-a-1.38;
      const free=yaw=>space(nav,lead,-Math.sin(yaw),Math.cos(yaw),2.8,1.2)-.5*Math.abs(turn(view.yaw,yaw))-(shrub(-Math.sin(yaw),Math.cos(yaw),2.8)?1.5:0);
      turnTo=free(l)>free(r)?l:r;turning=.9;turnedTo=view.yaw;walk.glance={x:-Math.sin(turnTo),z:Math.cos(turnTo)}
    }else if(!fun)walk.glance={x:camera.position.x-lead.x,z:camera.position.z-lead.z};
    funny=fun?fun.id:0;
    // Nose to nose the lens comes closer and down to them.
    if(fun){close.far=fun.far;close.eye=fun.eye}
    intimate+=((fun&&!near?1:0)-intimate)*(1-Math.exp(-dt*3));if(intimate<.004)intimate=0;
    // Behind the lens her big friend counts for nothing, see `escort` in walk.js.
    // In a game without the strap everybody is by himself: his own body stands in the middle, and in «Прятки» the
    // lens must not lean towards where she hides.
    const mate=fun||(small?g:d),ahead=!fun&&walk.games&&walk.games.loose()?0:fun||!small||cat?1:clamp(.6-((g.x-lead.x)*dx+(g.z-lead.z)*dz)*.9,0,1),k=(fun?.5:.22)*ahead*Math.min(1,2.4/Math.max(.1,Math.hypot(mate.x-lead.x,mate.z-lead.z)));
    let fx=lead.x+(mate.x-lead.x)*k,fz=lead.z+(mate.z-lead.z)*k;
    // Straight behind her nobody would see whom she is chasing: look past her
    // shoulder, on the side where Lili is not.
    const rx=-dz,rz=dx,mateSide=(mate.x-lead.x)*rx+(mate.z-lead.z)*rz;
    if(Math.abs(mateSide)>.25)flank=mateSide>0?-1:1;
    const past=!mode&&walk.guests&&walk.guests.playing()==='baton'&&nav.valid(fx+rx*flank,fz+rz*flank,.3)?flank:0;
    aside+=(past-aside)*(1-Math.exp(-dt*2.5));if(Math.abs(aside)<.004&&!past)aside=0;
    fx+=rx*aside;fz+=rz*aside;
    if(near){fx=mix(fx,seen.x);fz=mix(fz,seen.z)}
    // Past whatever stands in the way, and with room for both of them.
    const fixed=!!mode||intro>0||riding||!!(shot&&shot.own);
    steer(walk,dt,lead,fun,shot,fun||near>.3?fx:lead.x,fun||near>.3?fz:lead.z,shot&&!shot.free?shot.yaw:fun&&turning>0?turnTo:view.yaw,dist,fresh?eye+(small&&!cat&&!up?.68:small?.95:1.02)+heightAt(lead.x,lead.z):camera.position.y,portrait,fixed||prey!==null);
    if(way.lean){dx=-Math.sin(view.yaw+way.lean);dz=Math.cos(view.yaw+way.lean)}
    dist*=way.pull*way.room;
    const film=near>.3,from=film?{x:fx,z:fz}:lead;
    // Scenes at the car are seen over its roof: there it is no wall.
    const safe=space(nav,from,dx,dz,dist,film&&seen.high?seen.high+.2:eye+.7),over=film?dist:hoods(nav,lead,dx,dz,dist,eye+.7),open=Math.min(safe,over);
    if(fresh){placedLens=false;rise=cat?Math.max(0,c.floor-floorY)*.85:up;back=room=open;lift=1+view.tilt;focusX=fx;focusZ=fz;fresh=false;way.cut=true}
    const e=1-Math.exp(-dt*9);
    focusX+=(fx-focusX)*e;focusZ+=(fz-focusZ)*e;
    const want=Math.min(open,trunks(nav,dx,dz,dist),film?dist:Math.min(people(walk.guests,dx,dz,dist),heaps(walk,lead,dx,dz,dist)));
    // Quickly out of a wall, slowly back again, but never in one jump.
    back+=(want-back)*(1-Math.exp(-dt*(back>safe+.05?18:want<back?7:3)));
    // Only a wall or a car behind her lifts the lens. A trunk does not: its crown is up there.
    room+=(open-room)*(1-Math.exp(-dt*(open<room?12:3)));
    const tight=1-Math.min(1,room/dist);
    // Over a bush that hides the cat the lens looks from higher up.
    bush+=((small&&!film&&shrub(dx,dz,dist)?.95:0)-bush)*(1-Math.exp(-dt*4));
    lift+=((small&&!cat&&!up?.68:small?.95:1.02)*(1-.62*intimate)-.40*stalked+view.tilt*1.9+tight*1.25+bush-lift)*(1-Math.exp(-dt*10));
    const height=Math.min(Math.max(.32,near&&seen.high?mix(eye+lift,seen.high+tight*.8+view.tilt):eye+lift),near&&seen.sky?99:ceiling(focusX+dx*back,focusZ+dz*back,1.4,lead.floor||0));
    if(mode==='end'){
      // Face to face for the last picture. The card takes the right side of a
      // wide screen and the lower half of a tall one.
      const a=(home.side==='x'?Math.PI/2:Math.PI)-.42+.1*Math.sin(t*.4),r=portrait?4.3:3.5;
      const cx=(g.x+d.x)/2,cz=(g.z+d.z)/2,aside=portrait?0:.95;
      camera.position.set(cx+Math.sin(a)*r,1.3,cz+Math.cos(a)*r);
      look.set(cx+Math.cos(a)*aside,portrait?-.12:.78,cz-Math.sin(a)*aside)
    }else if(mode==='photo'){
      // The whole company in two rows, with the sun on their faces.
      // A tall screen needs more distance; from the side the sign stays out of it.
      const {x,z}=front.party;
      camera.position.set(x+.35*sin(t*.3)-(portrait?2.7:0),portrait?2:1.55,z-(portrait?8.1:5.3));look.set(x,portrait?.5:.62,z)
    }else{
      camera.position.set(focusX+dx*back,height,focusZ+dz*back);
      // Sills, flower boxes and bays stick out of the wall above the walkers' heads.
      // Softly at every edge, and not in front of the passage.
      const c=camera.position,k=clamp((c.y-1.5)/.3,0,1);
      if(c.x>-20.78&&c.x<-19.2&&c.z>-17.6&&c.z<40.28)c.x+=(-20.78-c.x)*k*clamp((-19.2-c.x)/.7,0,1)*clamp((40.4-c.z)*3,0,1);
      if(c.z<40.28&&c.z>38.9&&c.x>-20.9&&c.x<17.2)c.z+=(40.28-c.z)*k*clamp((c.z-38.9)/.7,0,1)*clamp((Math.abs(c.x+10.6)-1.3)/.7,0,1);
      // The windows of the end wall have sills too.
      if(c.x<17.7&&c.x>16.3&&c.z>house.short.z0-.7&&c.z<40.28)c.x+=(17.7-c.x)*k*clamp((c.x-16.3)/.6,0,1)*clamp((c.z-house.short.z0+.7)*3,0,1);
      look.set(focusX-dx*(.9-.8*tight),eye-.12*tight,focusZ-dz*(.9-.8*tight));
      climbLens(dt,lead);
      if(intro>0){
        // Look over the whole yard from above, come down in front of the
        // canopy, then slide back over her head and find the two friends.
        intro=Math.max(0,intro-dt/3.1);
        const v=1-intro,smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
        const down=smooth(v/.62),far=1-smooth((v-.48)/.52),r=back+(-1.4-back)*far;
        const x=focusX+dx*r,z=focusZ+dz*r;
        camera.position.set(x,Math.min(height+(7-height)*(1-down),ceiling(x,z,60)),z);
        look.x+=(lead.x-dx*10-look.x)*far;look.z+=(lead.z-dz*10-look.z)*far;look.y+=(.5-look.y)*far
      }
    }
    // Another hero: the lens does not swing round, it glides over to her.
    if(glide>0){
      glide=Math.max(0,glide-dt/.75);
      const u=1-glide,s=u*u*(3-2*u);camera.position.lerpVectors(parting,camera.position,s);look.lerpVectors(aimed,look,s);
      if(!glide||mode||riding||shot)glide=0
    }
    if(riding)ride(car,play.view(),nav,dt,portrait);
    camera.fov=(portrait?68:58)-(portrait?4:6)*intimate+(riding?0:tight*8);
    veil(walk,lead,fun||shot,dt,fixed,!!shot&&shot.melt);
    camera.lookAt(look);camera.updateProjectionMatrix();
    beckon(dt,t,goal.length?bow.side:0);
    paint();
    return {contact,flew}
  }
  // So far everything was thought out on flat ground. Now the lens and what it looks at go up with
  // the hill. Uphill it stays low behind her and shows the way, downhill it looks over her head, and
  // on the top it rises a little: the whole yard lies below.
  const earth={here:0,there:0,over:0,top:0};
  function climbLens(dt,lead){
    const c=camera.position,h0=heightAt(focusX,focusZ),h1=heightAt(c.x,c.z);
    if(!h0&&!h1&&earth.here<.004&&earth.there<.004&&earth.over<.004){earth.here=earth.there=earth.over=earth.top=0;return}
    const e=placedLens?1-Math.exp(-dt*7):1,f=placedLens?1-Math.exp(-dt*1.8):1,high=clamp((h0-3.5)/.4,0,1)*clamp((4.6-Math.hypot(focusX-crest.x,focusZ-crest.z))/2,0,1)*(1-near)*(1-intimate);
    placedLens=true;
    earth.here+=(h0-earth.here)*e;earth.there+=((h1>h0?h1:(h0+h1)/2)-earth.there)*e;earth.top+=(high-earth.top)*f;
    c.y+=earth.there+.75*earth.top;look.y+=earth.here+.4*(heightAt(look.x,look.z)-h0)-.1*earth.top;
    // Not in the crown of a tree, never in the earth, and no hump before her.
    for(const q of wildwood.trees){const d=Math.hypot(c.x-q.x,c.z-q.z);if(d<4)c.y=Math.min(c.y,heightAt(q.x,q.z)+1.65+Math.max(0,d-1.05)*.5)}
    c.y=Math.max(c.y,h1+.42);
    const want=hidden(c.x,c.y,c.z,lead.x,heightAt(lead.x,lead.z)+(lead.y||0)+.2,lead.z);
    earth.over+=(want-earth.over)*(1-Math.exp(-dt*(want>earth.over?12:3)));c.y+=earth.over
  }
  let placedLens=false;
  // Nor behind a big ball of snow, and never inside it.
  function heaps(walk,lead,dx,dz,dist){
    let r=dist;
    if(walk.games)for(const q of walk.games.lumps()){const x=q.x-lead.x,z=q.z-lead.z,t=x*dx+z*dz,off=Math.abs(x*dz-z*dx);if(t>.8+q.r&&t<r+q.r+.3&&off<q.r+.12)r=Math.max(.8,t-q.r-.3)}
    return r
  }
  // It floats a hand's breadth before the glass, beside the buttons, and swings gently outwards.
  function beckon(dt,t,side){
    if(side&&signal.k<=0)signal.side=side;
    signal.k=clamp(signal.k+(side&&side===signal.side?dt/.4:-dt/.25),0,1);
    arrow.visible=signal.k>0;if(!arrow.visible)return;
    camera.updateMatrixWorld();
    const s=signal.side,tall=Math.tan(camera.fov*Math.PI/360),px=2*tall/Math.max(1,canvas.clientHeight),w=canvas.clientWidth,size=clamp(w*.09,54,84)*px,k=signal.k*signal.k*(3-2*signal.k),beat=.5+.5*sin(t*4.2);
    const x=s*((w/2-(s>0?clamp(w*.13,74,118):clamp(w*.075,44,70)))*px+beat*7*px);
    // Over the grass at the edge, never over the face of a friend who stands there.
    let y=-.17;
    for(const at of heights){
      y=at;let clear=true;
      for(const q of cast)if(q.there&&q.m.points&&q.m.points.nose){v3.setFromMatrixPosition(q.m.points.nose.matrixWorld).project(camera);if(v3.z<1&&Math.abs(v3.x*tall*camera.aspect-x)<size&&Math.abs(v3.y-at)*tall<size)clear=false}
      if(clear)break
    }
    signal.y=signal.k<.1?y:signal.y+(y-signal.y)*(1-Math.exp(-dt*6));y=signal.y*tall;
    arrow.matrix.makeScale(s*size*(.94+.08*beat),size*(.94+.08*beat),1).setPosition(x,y,-1).premultiply(camera.matrixWorld);arrow.matrixWorld.copy(arrow.matrix);
    arrow.material.opacity=k*(.78+.22*beat)
  }
  // Come closer when a trunk stands between the lens and the pair. A trunk right
  // beside them stays: from there the camera would be too close.
  const posts=props.concat(front.props).filter(p=>p.kind==='lamp'||p.kind==='dogsign'||p.kind==='sign').map(p=>({x:p.x,z:p.z,r:p.kind==='sign'?.27:p.w/2,h:p.h}));
  let stems=null;
  function trunks(nav,dx,dz,dist){
    let far=dist;
    stems=stems||nav.rounds.concat(posts);
    for(const c of stems){
      // The spruce is a wall already, see cameraSpace.
      if(c.h<1.45||c.r>1)continue;
      const x=c.x-focusX,z=c.z-focusZ,t=x*dx+z*dz;
      if(t>1.75&&t<dist+.35&&Math.abs(x*dz-z*dx)<c.r+.3)far=Math.min(far,t-c.r-.3)
    }
    return far
  }
  let low=null;
  function shrub(dx,dz,dist){
    low=low||stems.filter(c=>c.h>.6&&c.h<1.45&&c.r>.3);
    for(const c of low){
      const x=c.x-focusX,z=c.z-focusZ,t=x*dx+z*dz;
      if(t>.2&&t<dist-.2&&Math.abs(x*dz-z*dx)<c.r+.1)return true
    }
    return false
  }
  // Room behind her. Rays to both sides see a corner coming, so that the lens
  // starts to draw near before the wall is really there.
  const fan=[-.62,-.46,-.32,-.2,-.09,.09,.2,.32,.46,.62];
  function space(nav,p,dx,dz,dist,height){
    let far=nav.cameraSpace(p,dx,dz,dist,height);
    for(const a of fan){
      const s=Math.sin(a),c=Math.cos(a),more=6*Math.abs(a);
      if(more<far)far=Math.min(far,nav.cameraSpace(p,dx*c-dz*s,dz*c+dx*s,dist,height)+more)
    }
    return far
  }
  // Cars, the bus stop and the old lime are too low or too thin for a wall. When
  // they would hide her, the lens comes closer and looks down from above.
  let parked=null;
  function hoods(nav,p,dx,dz,dist,height){
    parked=parked||nav.blocks.filter(b=>b.id==='car').concat({x0:-21.9,x1:-18.1,z0:66.7,z1:68.1,h:2.4},
      {x0:front.lime.x-.3,x1:front.lime.x+.3,z0:front.lime.z-.3,z1:front.lime.z+.3,h:9});
    let far=dist;
    for(const b of parked){
      const x0=(b.x0-.16-p.x)/(dx||1e-6),x1=(b.x1+.16-p.x)/(dx||1e-6),z0=(b.z0-.16-p.z)/(dz||1e-6),z1=(b.z1+.16-p.z)/(dz||1e-6);
      const t=Math.max(Math.min(x0,x1),Math.min(z0,z1)),end=Math.min(Math.max(x0,x1),Math.max(z0,z1));
      if(t<=end&&end>0&&t<far&&.7+(height-.4)*Math.max(0,t)/dist<b.h-.25)far=Math.max(.3,t)
    }
    return far
  }
  // Behind Lili the lens is as high as a face: do not let anybody walk into it.
  function people(guests,dx,dz,dist){
    let far=dist;
    if(guests)for(const {master:m} of guests.dogs){
      if(!m)continue;
      const x=m.x-focusX,z=m.z-focusZ,t=x*dx+z*dz;
      if(t>1.2&&t<far+.5&&Math.abs(x*dz-z*dx)<.5)far=t-.5
    }
    return far
  }
  // How high the lens may be here: below every roof, and lower on the way to it.
  // `under` is the floor the hero stands on: a roof below his feet is no lid over the lens.
  function ceiling(x,z,slope,under=0){
    let top=Infinity;
    for(const r of roofs){
      if(r.y<under+.45)continue;
      const d=Math.hypot(Math.max(0,r.x0-x,x-r.x1),Math.max(0,r.z0-z,z-r.z1));
      top=Math.min(top,r.y+d*slope)
    }
    for(const c of [trees,front.trees][z>38||x<-20.3?1:0])top=Math.min(top,1.65+Math.max(0,Math.hypot(x-c.x,z-c.z)-1.05)*slope*.3);
    // The crown of the old lime starts above a grown-up's head.
    return Math.min(top,2.4+Math.max(0,Math.hypot(x-front.lime.x,z-front.lime.z)-2.9)*slope)
  }
  const posed={};
  // Faster than a trot Lili gallops, see `run` in lili.js. The pace comes with her body.
  function running(p,a){p.run=a.pace;return p}
  // Settling on the haunches reuses the wind-up of a jump.
  function squat(p,sit){
    if(!sit)return p;
    Object.assign(posed,p);posed.crouch=Math.max(p.crouch,sit);return posed
  }
  function project(x,y,z){
    v3.set(x,y+heightAt(x,z),z).project(camera);
    return {x:(v3.x+1)*canvas.clientWidth/2,y:(1-v3.y)*canvas.clientHeight/2,front:v3.z>0&&v3.z<1}
  }
  const ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0),point=new T.Vector2();
  function groundPoint(x,y){
    ray.setFromCamera(point.set(x/canvas.clientWidth*2-1,1-y/canvas.clientHeight*2),camera);
    const {origin:o,direction:d}=ray.ray,flat=ray.ray.intersectPlane(ground,v3),end=flat?o.distanceTo(v3):70;
    // The hill may come first, also under a finger that points a little upwards.
    if(o.x>17||o.x+d.x*end>17){
      const above=k=>o.y+d.y*k-heightAt(o.x+d.x*k,o.z+d.z*k);
      for(let k=0,was=0;k<end;){
        k=Math.min(end,k+.16+.02*k);if(above(k)>0){was=k;continue}
        let a=was,b=k;for(let i=0;i<12;i++){const m=(a+b)/2;above(m)>0?a=m:b=m}
        return {x:o.x+d.x*b,z:o.z+d.z*b}
      }
    }
    return flat?{x:v3.x,z:v3.z}:null
  }
  function dispose(){
    unmount();if(toys)toys.dispose();toys=null;parts.dispose();scene.add(collar,extras.glasses);auto.root.userData.dispose();
    scene.traverse(o=>{
      if(o.geometry)o.geometry.dispose();
      if(o.isInstancedMesh)o.dispose();
      if(o.isSkinnedMesh)o.skeleton.dispose();
      for(const m of [].concat(o.material||[])){
        // Safari counts every canvas against a small limit until it is collected.
        for(const key in m)if(m[key]&&m[key].isTexture){
          const c=m[key].image;m[key].dispose();
          if(c&&c.getContext)c.width=c.height=1
        }
        m.dispose()
      }
    });
    sun.shadow.map&&sun.shadow.map.dispose()
  }
  return {scene,camera,view,adopt,parts,shift,way,get toys(){return toys},
    // A place on somebody's model, for a star or a drop. Its y is over the ground, as everywhere.
    spot(h,part,n=0){const m=friend(h),a=m&&m.points&&m.points[part],q=Array.isArray(a)?a[n]:a;if(!q)return null;v3.setFromMatrixPosition(q.matrixWorld);v3.y-=heightAt(v3.x,v3.z);return v3},catWindow:houses.catWindow,sill,follow,items,birds,greenery,company,street,rope,face,hand:girl.left,girl,mount,prepare,warm,unmount,aim,settle,arrive,arriving,skipIntro,snow:land.snow&&{at:snowAt,near:land.snow.near},render,project,groundPoint,dispose,
    treeTop:()=>greenery.tree.top||{x:spruce.x,y:spruce.h,z:spruce.z}}
}
