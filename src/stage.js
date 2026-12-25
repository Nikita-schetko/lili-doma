import {makeBathWater} from './bath.js';
import {makeWashScene,shakeAt} from './wash-scene.js';
import {bedCentre} from './nursery-layout.js';
import {patioDoor} from './patio.js';
import * as T from 'three';
import {group,ball,cyl,plane,bake} from './kit.js';
import {rooms,buildWorld,localPoint} from './world.js';
import {makeWinter} from './winter.js';
import {calm,lay,swipe,acted,funOf} from './yard/antics.js';
import {makeTouch} from './yard/touch.js';
import {makeGinger} from './yard/ginger.js';
import {makeWalker} from './yard/walker.js';
import {makeLens} from './home-lens.js';
import {makeStreetView} from './street-view.js';
import {makeBoxes} from './hide-boxes.js';
import {makeHideDetails} from './hide-details.js';
import {makeChaseFX} from './chase-fx.js';
import {hideouts} from './race-rules.js';
import {roomAt} from './world.js';
import {turn} from './navigation.js';
import {makeLili} from './lili.js';
import {poseFor} from './leap.js';
import {shadowMap} from './surfaces.js';
import {clamp} from './navigation.js';

export function stage(canvas){
  const reduced=window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  // An opaque drawing buffer lets multisampling soften the very fine coat without
  // exposing the page behind the canvas on Safari.
  const options={antialias:true,powerPreference:'low-power',alpha:false};
  const context=canvas.getContext('webgl2',options)||canvas.getContext('webgl',options)||
    canvas.getContext('experimental-webgl',options);
  const renderer=new T.WebGLRenderer({canvas,context,...options});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.032,26);

  const lightDevice=!renderer.capabilities.isWebGL2 || (navigator.hardwareConcurrency||4)<4;
  const shadowSize=lightDevice?1024:2048;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;
  const hemi=new T.HemisphereLight(0xfffcf7,0xfedce1,1.9);
  const sun=new T.DirectionalLight(0xfff0dc,1.93);
  sun.position.set(-2.5,9,-6.5);sun.target.position.set(3.6,0,-.8);
  sun.castShadow=true;sun.shadow.mapSize.set(shadowSize,shadowSize);
  Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.7,far:26});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.00026;sun.shadow.normalBias=.015;
  const fill=new T.DirectionalLight(0xfffaff,.89);fill.position.set(3,2.2,5);
  scene.background=new T.Color(0xb6e7ed);
  scene.fog=new T.FogExp2(0xffead9,.036);
  scene.add(hemi,sun,sun.target,fill);
  const rugs=[],panes=[],blocks=buildWorld(scene,rugs,panes);
  const street=makeStreetView({scene,panes,lightDevice,reduced,load:s=>'street-'+s+'.jpg'});
  const updateDoor=patioDoor(scene,rooms.find(r=>r.id==='kitchen'));
  const dog=makeLili(context.getContextAttributes().antialias,lightDevice);scene.add(dog.root);
  const bathWater=makeBathWater(scene);
  let washScene,winterHead,washIn=0,duet=0;
  const soft=shadowMap();
  const shade=plane(scene,new T.MeshBasicMaterial({map:soft,transparent:true,color:0x4b2434,depthWrite:false}),0,.03,0,.81,1.03,0,-Math.PI/2);
  shade.renderOrder=3;
  const bones=[];
  for(const room of rooms.filter(r=>r.bone)){
    const p=localPoint(room,...room.bone),g=group(scene,p.x,.4,p.z);
    const r=.064,gold=0xffb21e;
    cyl(g,gold,0,0,0,.053,.053,.339,12).rotation.z=Math.PI/2;
    for(const dir of [-1,1])for(const k of [-1,1])ball(g,0xffbf24,dir*.157,.045*k,0,r,r,r);
    for(const side of [-1,1])ball(g,0xffffb1,-.172,.061,.046*side,.03,.019,.014);
    const mat=new T.MeshPhongMaterial({vertexColors:true,emissive:0x873100,shininess:28,specular:0xffde6f});
    const bone=bake(g,mat);bone.castShadow=bone.receiveShadow=false;
    const halo=plane(scene,new T.MeshBasicMaterial({color:0xffd235,map:soft,transparent:true,opacity:.77,depthWrite:false,blending:T.AdditiveBlending}),p.x,.028,p.z,.8,.8,0,-Math.PI/2);
    const sparks=group(g);
    for(let i=0;i<4;i++){
      const star=new T.Mesh(new T.OctahedronGeometry(.025),new T.MeshBasicMaterial({color:0xfff3a5}));sparks.add(star);
      star.position.set(Math.sin(i*1.7)*.245,.18*Math.cos(i*3.93),Math.cos(i)*.048)
    }
    bones.push({...p,g,halo,sparks,room:room.id});
  }
  const sparkMat=new T.MeshBasicMaterial({color:0xffc432});
  const sparkShape=new T.OctahedronGeometry(.034);
  const trailShape=new T.SphereGeometry(.045,8,5);
  const trailMat=new T.MeshBasicMaterial({color:0xffdf56});
  const dots=[],particles=[];
  for(let i=0;i<21;i++){
    const dot=new T.Mesh(trailShape,trailMat);dot.visible=false;scene.add(dot);dots.push(dot)
  }
  for(let i=0;i<19;i++){
    const mesh=new T.Mesh(sparkShape,i%2?sparkMat:trailMat);mesh.visible=false;scene.add(mesh);particles.push({mesh})
  }
  let lastBurst=-10,burstX=0,burstZ=0;
  function burst(p,t){
    lastBurst=t;burstX=p.x;burstZ=p.z;
  }
  let width,height,scale=lightDevice?.96:1.55;
  // The whole flat goes dark, for the cinema of a game (home/play.js): one sheet over the picture, multiplied.
  // Windows and lamps that stay bright are drawn after it, and so is every transparent thing of a game with a
  // renderOrder of 62. While the lights are on it costs nothing.
  let night=null;const lamps=[];
  function dim(k,{windows=false,lamps:lit=false}={}){
    if(!night){
      if(!(k>0))return;
      night=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:T.MultiplyBlending,uniforms:{uTone:{value:new T.Color()}},
        vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform vec3 uTone;void main(){gl_FragColor=vec4(uTone,1.);}'}));
      night.frustumCulled=false;night.renderOrder=58;night.name='Night';scene.add(night);
      for(const r of rooms)r.decor.traverse(m=>{if(m.userData.lamp)lamps.push(m)})
    }
    night.visible=k>.002;night.material.uniforms.uTone.value.setRGB(1-.87*k,1-.85*k,1-.74*k);
    const on=night.visible;street.over(on&&windows);
    for(const m of lamps){const bright=on&&lit;if(m.material.transparent!==bright){m.material.transparent=bright;m.material.needsUpdate=true}m.renderOrder=bright?61:0}
  }
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight;
    camera.aspect=width/Math.max(1,height);
    renderer.setPixelRatio(Math.min(devicePixelRatio,scale,Math.sqrt((lightDevice?780000:1900000)/Math.max(1,width*height))));
    renderer.setSize(width,height,false);
  }
  const model=h=>h==='dog'?dog:h==='cat'?winter:h==='red'?red:h==='girl'?girl:null,touch=makeTouch(model);
  // The girl and Ryzhik are made only when somebody from the common yard brings them in.
  let red,girl,lens,hadHouse=false;
  let camBack=2.35,camLift=1,currentY=0,winter,catShadow,wasMenu=true;
  let boxes,details,fx,tail,watchYaw=0,watching=false,hadDuo=false,hadBoxes=false,bent=false;
  const feet=[];
  for(const paw of dog.feet){
    const m=plane(scene,new T.MeshBasicMaterial({map:soft,transparent:true,color:0x4f2031,depthWrite:false}),0,0,0,.142,.19,0,-Math.PI/2);
    m.renderOrder=4;feet.push({paw,m})
  }
  // Look between the two faces when Lili finds Winter. The hallway and
  // balcony are narrow, so prefer an angle with room for the camera.
  function frameDistance(spot,nav,dx,dz,dist){
    // The front edge sits inside the margin of the furniture collider.
    // Start the camera ray just outside, so it cannot collapse onto the cat.
    if(!spot.kind)return nav.cameraSpace(spot,dx,dz,dist,.53);
    const step=.29;
    return step+nav.cameraSpace({x:spot.x+dx*step,z:spot.z+dz*step},dx,dz,dist-step,.53)
  }
  function revealAngle(spot,pet,nav){
    const approach=Math.atan2(pet.x-spot.x,pet.z-spot.z);
    let best=-Infinity,angle=spot.angle-.385;
    for(const shift of [-.8,.8,-.66,.66,-.53,.53,-.4,.4,-.26,.26]){
      const candidate=spot.angle+shift;
      const arm=frameDistance(spot,nav,Math.sin(candidate),Math.cos(candidate),1.81);
      const separation=Math.abs(turn(candidate,approach));
      const score=arm*1.58-Math.abs(.94-separation)-Math.abs(shift)*.17;
      if(score>best){best=score;angle=candidate}
    }
    return angle
  }
  let stable=0,avg=.02,framing=0;
  // Fewer pixels when the frames come too slowly. The yard asks for the same.
  function adapt(dt){
    avg+=.034*(dt-avg);
    if(++stable>120&&avg>.041&&scale>.73){scale*=.81;resize();stable=0;avg=.027}
  }
  function sharpness(value){
    if(value&&value!==scale){scale=value;resize()}
    stable=0;avg=.02;return scale
  }
  // One Winter for the flat and for the yard, like Lili: he is made when somebody asks.
  function cat(){return winter||(winter=makeWinter(lightDevice))}
  // Ryzhik as a hero, for a yard with several players.
  function ginger(){return red||(red=makeGinger(lightDevice))}
  // The girl in her light suit: nobody wears a snow suit indoors.
  function kid(){
    if(girl)return girl;
    girl=makeWalker('summer');
    // As in yard-stage.js: WebGL 1 has no mipmaps for sRGB pictures.
    if(!renderer.capabilities.isWebGL2)girl.root.traverse(({material:m})=>{
      if(!m||!m.isMeshLambertMaterial||!m.map)return;
      m.map.colorSpace=T.NoColorSpace;
      m.onBeforeCompile=q=>{q.fragmentShader=q.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb*=pow(texture2D(map,vMapUv).rgb,vec3(2.2));')}
    });
    return girl
  }
  // ---- Up to four in the flat, see home-crew.js. Lili is drawn below, as in every game.
  const shades={},look={};
  function shadeOf(h){
    if(shades[h])return shades[h];
    const m=shades[h]=shade.clone();m.material=shade.material.clone();m.scale.setScalar(h==='girl'?.78:.8);scene.add(m);return m
  }
  // A body on a slope, askew, head over heels or higher than it stands, in the words of slung() in
  // yard-stage.js: `tilt` ahead and `bank` sideways in radians, `tumble` in turns about the middle of
  // the body, `c` metres over its feet, `sink` metres down or, below zero, up. After lay().
  const slant=a=>a&&(a.tilt||a.bank||a.tumble||a.sink)?a:null;
  function slung(root,a,heading,c){
    if(!slant(a))return false;
    const r=(a.tumble||0)*Math.PI*2,n=c*Math.sin(r);
    root.position.x-=Math.sin(heading)*n;root.position.z-=Math.cos(heading)*n;root.position.y+=c*(1-Math.cos(r))-(a.sink||0);
    root.rotation.x+=r+(a.tilt||0);root.rotation.z+=a.bank||0;return true
  }
  function family(s,house,dt){
    const washing=s.wash,mate=washing&&washing.winter?house.hero==='dog'?house.partner():house.hero==='girl'?house.crew.here('red')&&!house.crew.here('cat')?'red':'cat':house.hero:'';
    for(const h of ['girl','cat','red']){
      const out=house.here(h),m=out?h==='girl'?kid():h==='red'?ginger():cat():model(h);
      if(!m)continue;
      const dark=shadeOf(h);m.root.visible=dark.visible=out;
      if(!out)continue;
      if(m.root.parent!==scene){scene.add(m.root);m.root.scale.setScalar(1);if(m.settle)m.settle()}
      // In a nook, see nooks.js: it draws him by itself.
      if(s.nooks&&!(washing&&h===mate)&&s.nooks.draw(h,m,dt,dark))continue;
      const a=house.body(h),c=h===house.hero?s:a,o=s.antics?touch.reach(h,s.antics.look(h),dt):calm;
      if(h==='girl'){
        lay(m.root,a.x,a.y,a.z,a.heading,o);slung(m.root,a,a.heading,.42);
        look.speed=Math.max(a.speed*(h===house.hero?1:1.1),o.pace);look.crouch=Math.max(a.crouch,o.crouch);look.throw=Math.max(a.throw,o.throw);look.wave=Math.max(Math.min(1,a.wave),o.wave);
        look.cheer=Math.max(a.cheer>.02?1:0,o.cheer);look.pet=Math.max(a.pet,o.pet);look.fun=funOf(o,a);m.update(dt,look)
      }else if(h===mate){
        const recoil=shakeAt(washing.dry),flick=washing.paw>=0?Math.sin(Math.PI*clamp(washing.rinse,0,1))**2:0;
        m.update(dt,0,false,0,{swat:.52*flick,crouch:Math.sin(recoil*Math.PI)*.91});
        m.root.scale.setScalar(.89);m.root.position.set(3.296,.63,3.647);m.root.rotation.set(0,-1.99,0);m.root.getObjectByName('Head').rotation.x+=.4;
        dark.position.set(3.29,.635,3.647);dark.rotation.y=-1.99;dark.material.opacity=.6;continue
      }else{
        m.update(dt,Math.max(c.speed,o.pace),c.air,c.bark,acted(swipe(poseFor(c,true),o),funOf(o,a)));
        lay(m.root,a.x,a.y,a.z,a.heading,o);slung(m.root,a,a.heading,.24);if(girl)touch.carried(m.root,girl,o.carry)
      }
      dark.position.set(o.on?m.root.position.x:a.x,a.floor+.008,o.on?m.root.position.z:a.z);dark.rotation.y=a.heading+o.yaw;
      dark.material.opacity=.6-Math.min(.34,Math.max(0,a.y+o.y+.8*o.carry-a.floor)*.45)
    }
  }
  // The others on this floor who may stand before the lens.
  const near=[];
  const company=house=>{near.length=0;for(const h of house.present())if(h!==house.hero&&Math.abs(house.body(h).y-house.body(house.hero).y)<.5)near.push(house.body(h));return near};
  // Whoever is so close to the lens that he would fill the picture is not drawn for that moment.
  function veil(house){
    const c=camera.position,me=house.body(house.hero);
    for(const b of company(house)){
      const x=b.x-c.x,z=b.z-c.z,d=Math.hypot(x,z),mx=me.x-c.x,mz=me.z-c.z,l=Math.hypot(mx,mz)||1;
      if(d<(b.hero==='girl'?.8:.72)&&d<l-.2&&(x*mx+z*mz)/l>-.1&&c.y-b.y<(b.hero==='girl'?1.9:1.5)){const m=model(b.hero);if(m)m.root.visible=false}
    }
  }
  function goodbye(){
    for(const h of ['girl','cat','red']){
      const m=model(h);if(m){m.root.visible=false;m.root.rotation.set(0,0,0,'XYZ');m.root.scale.setScalar(1)}
      if(shades[h])shades[h].visible=false
    }
    dog.root.visible=shade.visible=true;if(lens)lens.reset()
  }
  function render(s,dt,t,nav,route,ballPosition){
    const house=s.house;
    if(!house&&hadHouse)goodbye();
    hadHouse=!!house;
    const menu=s.mode==='menu',duo=(s.mode==='chase'||s.mode==='watch'),asCat=duo&&s.role==='cat';
    const inBox=duo&&s.boxIndex>=0,watch=asCat&&inBox&&s.watchDog;
    const p=watch?s.other:s.p;
    if(watch){
      const target=Math.PI-s.other.heading;
      watchYaw=watching?watchYaw+turn(watchYaw,target)*(1-Math.exp(-dt*6)):target;
    }
    if(watching!==watch)s.resetCamera=true;
    watching=watch;
    const cameraRoom=inBox&&s.revealBox?roomAt(hideouts[s.boxIndex].x,hideouts[s.boxIndex].z)?.id:
      watch?roomAt(p.x,p.z)?.id:s.room;
    const tilt=watch?0:s.tilt;
    const aspect=camera.aspect, portrait=aspect<=1;
    if(dt>0&&!menu)adapt(dt);
    if(duo&&!fx){
      cat();
      fx=makeChaseFX(scene,reduced);
      tail=winter.root.getObjectByName('Tail');winterHead=winter.root.getObjectByName('Head');
      catShadow=shade.clone();catShadow.material=shade.material.clone();
      scene.add(winter.root,catShadow)
    }
    if(duo&&winter.root.parent!==scene)scene.add(winter.root);
    // His tail is hidden in a box. The yard borrows him whole.
    if(!duo&&hadDuo){winter.root.visible=catShadow.visible=false;tail.visible=true;fx.reset()}
    hadDuo=duo;
    const place=inBox?hideouts[s.boxIndex]:null;
    if(duo&&s.hideMode){
      if(!boxes)boxes=makeBoxes(scene,hideouts.filter(h=>!h.kind),reduced);
      boxes.update(dt,s.revealBox?place:p,s.highlight,inBox&&s.peek?s.boxIndex:-1,hideouts[s.highlight]);
      if(place?.kind&&!details)details=makeHideDetails(scene,reduced);
      if(details){
        const seeker=asCat?s.other:s.p;
        details.update(dt,place,s.peek,!!place&&Math.hypot(seeker.x-place.x,seeker.z-place.z)<1.8)
      }
      hadBoxes=true
    }else if(hadBoxes){boxes.reset();details?.reset();hadBoxes=false}
    const washing=!menu&&s.wash;
    if(house){family(s,house,dt);catShadow.visible=false}
    else if(duo){
      const c=asCat?s:s.other,cp=asCat?s.p:c,oc=s.antics?touch.reach('cat',s.antics.look('cat'),dt):calm;
      winter.root.visible=!inBox||s.peek;catShadow.visible=!inBox||s.peek&&place.kind==='table';
      tail.visible=!inBox;
      const nook=!inBox&&!washing?.winter&&!!s.nooks&&!!s.nooks.draw('cat',winter,dt,catShadow);
      const pose=place?.pose;
      if(!nook)winter.root.scale.setScalar(pose?pose[3]:inBox?.86:1);
      if(washing?.winter){
        const recoil=shakeAt(washing.dry);
        const flick= washing.paw>=0?Math.sin(Math.PI*clamp(washing.rinse,0,1))**2:0;
        winter.update(dt,0,false,0,{swat:.52*flick,crouch:Math.sin(recoil*Math.PI)*.91})
      }else if(winter.root.visible&&!nook)winter.update(dt*(s.dash>0?1.28:1),inBox?0:Math.max(c.speed,oc.pace),!inBox&&c.air,c.bark,
        !inBox?acted(swipe(poseFor(c,true),oc),funOf(oc,c)):place.kind==='sofa'||place.kind==='bed'?{low:true}:undefined);
      if(washing?.winter){
        winter.root.scale.setScalar(.89);
        winter.root.position.set(3.296,.63,3.647);
        winter.root.rotation.set(0,-1.99,0);
        winterHead.rotation.x+=.4;
      }else if(inBox){
        if(pose)winter.root.position.set(pose[0],pose[1],pose[2]);
        else winter.root.position.set(place.x,.112,place.z);
        winter.root.rotation.set(0,place.angle,0);
      }else if(!nook){
        if(s.antics)lay(winter.root,cp.x,cp.y,cp.z,c.heading,oc);
        else{winter.root.position.set(cp.x,cp.y,cp.z);winter.root.rotation.set(0,c.heading,0)}
      }
      fx.update(dt,cp,asCat?s.other:s.p,s.dash||0,s.sniff||0);
      if(!nook){
        catShadow.position.set(pose?pose[0]:cp.x,c.floor+.008,pose?pose[2]:cp.z);
        catShadow.rotation.y=c.heading;
        catShadow.material.opacity=.6-Math.min(.34,(cp.y-c.floor)*.45)
      }
      if(oc.on&&!inBox&&!nook){catShadow.position.x=winter.root.position.x;catShadow.position.z=winter.root.position.z;catShadow.rotation.y+=oc.yaw}
      if(washing?.winter){
        catShadow.position.set(3.29,.635,3.647);catShadow.rotation.y=-1.99
      }
    }
    const d=asCat?s.other:s,od=s.antics&&!washing&&!menu?touch.reach('dog',s.antics.look('dog'),dt):calm;
    const lili=!house||house.here('dog');
    if(house){dog.root.visible=shade.visible=lili}
    const nook=lili&&!washing&&!menu&&s.nooks?s.nooks.draw('dog',dog,dt,shade):0;
    const contact=nook?nook===2:dog.update(dt,menu?0:Math.max(d.speed,od.pace),!menu&&d.air,menu?0:d.bark,menu,!menu&&s.carry,menu?0:Math.max(s.dip,od.dip),menu?0:s.shake+od.shake,menu?undefined:acted(swipe(poseFor(d),od),washing?undefined:funOf(od,house?house.body('dog'):d)));
    let x=p.x,y=p.y,z=p.z,rot=watch?s.other.heading:s.heading;
    if(!washing?.focus){washIn=0;duet=0}
    if(washing?.focus){
      // Ease in without rotating the controls underneath a finger. The
      // wider framing also keeps Winter clear of the paw buttons.
      if(!washIn||reduced)duet=Number(washing.winter);
      else duet+=(Number(washing.winter)-duet)*(1-Math.exp(-5*dt));
      washIn=Math.min(1,washIn+dt*1.33);
      const settle=reduced?0:(1-washIn)**3;
      const close=reduced?0:Math.min(1,Math.max(0,(washing.dry-1.89)*2.6));
      const tall=clamp((1.13-aspect)/.54,0,1);
      camera.position.set(3.017-.18*duet+.297*tall,1.82+.16*settle+.05*tall,2.868-.17*duet-.18*settle+.126*tall);
      camera.lookAt(2.47+.20*duet-.053*close,.582+.062*close,3.568);
      camera.fov=Math.max(47+6*duet,Math.min(109,2*Math.atan((.44+duet*.183-.073*tall)/aspect)*180/Math.PI))+6*settle-3.2*close;
    }else if(menu){
      // In the lounge the window is on the left and the sofa faces west.
      x=-.28;z=portrait?-2.7:-2.08;y=.018;rot=-Math.PI/2-(portrait?.53:.88);
      const wobble=reduced?0:.022*Math.sin(t*.62);
      const dist=portrait?2.33:1.76;
      camera.fov=portrait?Math.max(52,2*Math.atan(.446/(aspect*dist))*180/Math.PI):44;
      const axis=portrait?z:z-Math.min(.75,aspect*.316);
      camera.position.set(x-dist,.689+wobble,axis);
      camera.lookAt(x,portrait?.515:.449,axis);
    }else if(inBox&&(asCat&&!watch||s.revealBox)){
      // The lid opens away from the room. Frame the face from the open side.
      const spot=hideouts[s.boxIndex],pet=asCat?s.other:s.p;
      const together=s.revealBox&&Math.hypot(pet.x-spot.x,pet.z-spot.z)<1.32;
      if(spot.camera&&!together){
        const [x,y,z,eye,fov]=spot.camera;
        camera.position.set(x,y,z);
        camera.lookAt(spot.x,eye,spot.z);
        camera.fov=portrait?fov+18:fov
      }else{
        const azimuth=together?revealAngle(spot,pet,nav):spot.angle-.385;
        const dx=Math.sin(azimuth),dz=Math.cos(azimuth);
        const arm=frameDistance(spot,nav,dx,dz,together?1.81:portrait?1.63:1.52);
        const lift=together?1.24+Math.max(0,1.78-arm):1.06+Math.max(0,1.47-arm)*.45;
        camera.position.set(spot.x+dx*arm,spot.camera?spot.camera[3]+.41:lift,spot.z+dz*arm);
        const blend=together?.31:0;
        const focusY=spot.camera?spot.camera[3]*.68+.145:.39;
        camera.lookAt(spot.x+(pet.x-spot.x)*blend,focusY,spot.z+(pet.z-spot.z)*blend);
        camera.fov=portrait?61:48
      }
    }else if(duo&&s.stroll&&s.activity){
      // Give both pets and the whole trajectory a place in the frame.
      if(s.activity===1){
        camera.position.set(0,1.31,-.245);
        camera.lookAt(0,.95,-2.56);
        camera.fov=Math.max(59,Math.min(119,2*Math.atan(.743/aspect)*180/Math.PI))
      }else if(s.activity===2){
        camera.position.set(4.50,2.725,-.87);
        camera.lookAt(4.50,0,-2.47);
        camera.fov=Math.max(73,Math.min(100,2*Math.atan(.45/aspect)*180/Math.PI))
      }else{
        camera.position.set(8.17,1.44,-1.32);
        camera.lookAt(8.17,.483,-3.45);
        camera.fov=Math.max(62,Math.min(119,2*Math.atan(.755/aspect)*180/Math.PI))
      }
    }else if(s.projecting){
      // A fixed, oblique view keeps all three patches of light in sight, even behind Lili.
      const near=Math.max(0,z+1.5)*.61;
      camera.position.set(4.51,2.78,-1.18+near);
      camera.lookAt(4.51,0,-2.52+near*.76);
      camera.fov=portrait?89:82;
    }else if(house&&house.hero==='girl'){
      if(!lens)lens=makeLens(blocks);
      const e=lens.girl(p,s.yaw,s.tilt,portrait,dt,rot,s.follow?s.speed:0,wasMenu||s.resetCamera,s);s.resetCamera=false;
      camera.position.set(e.x,e.y,e.z);camera.fov=e.fov;camera.lookAt(e.tx,e.ty,e.tz)
    }else{
      camera.fov=portrait?69:62;
      const dist=portrait?2.48:2.42;
      // With friends in the flat the lens looks over them, or goes round, see home-lens.js.
      if(house&&!lens)lens=makeLens(blocks);
      const beside=house&&!washing?lens.pet(s,company(house),dist,dt,wasMenu||s.resetCamera):0,over=house&&!washing?lens.over:0;
      const yaw=watch?watchYaw:s.yaw+beside;
      const dx=-Math.sin(yaw),dz=Math.cos(yaw);
      const safe=nav.cameraSpace(p,dx,dz,dist,y+.46,tilt);
      // Ease in before a door frame reaches the lens, then release slowly.
      // The centre ray is always a hard limit so the camera cannot enter a wall.
      let desired=safe;
      if(s.follow&&s.speed>.05){
        const next={x:x+Math.sin(rot)*.28,z:z+Math.cos(rot)*.28};
        desired=Math.min(safe,.45*safe+.55*nav.cameraSpace(next,dx,dz,dist,y+.46,tilt))
      }
      if(wasMenu||s.resetCamera){camBack=safe;currentY=y;camLift=.94+tilt;s.resetCamera=false}
      camBack=Math.min(safe,camBack+(desired-camBack)*(1-Math.exp(-dt*(desired<camBack?12:4.7))));
      const tight=1-Math.min(1,camBack/2.28);
      camera.fov+=tight*7;
      // Follow the landing surface rather than bouncing with every jump.
      const focus=watch?s.other:s;
      const level=focus.air?focus.floor+(y-focus.floor)*.34:y;
      currentY+=(level-currentY)*(1-Math.exp(-dt*8));
      const aim=Math.max(currentY*.68,y-.56)+.48-.135*tight;
      const rise=.94+tilt+Math.max(0,tight)*1.04;
      camLift+=((rise-camLift)*(1-Math.exp(-dt*12)));
      const extra=Math.min(2.55-aim,Math.max(.24+tight*1.59,camLift));
      const height=aim+extra+(over?Math.max(0,Math.min(over,lens.ceiling(x+dx*camBack,z+dz*camBack)-aim-extra)):0);
      camera.position.set(x+dx*camBack,height,z+dz*camBack);
      // Give the upper bunk headroom as we approach. Under the slats, look in from the open side.
      const bx=bedCentre.x-x,bz=bedCentre.z-z;
      const toward=cameraRoom==='playroom'?clamp(((-dx*bx-dz*bz)/Math.max(.1,Math.hypot(bx,bz))-.45)*2,0,1):0;
      camera.fov+=toward*4;
      if(cameraRoom==='playroom'&&(watch?p.floor:s.floor)>.6){
        camera.position.set(bedCentre.x-.32,1.21,bedCentre.z-2.54);camera.lookAt(x,1.09,z);
      }else{
        // Move through the narrow doorway while the two pets play together.
        // A turn away from the activity gives control straight back to the player.
        const bath=cameraRoom==='bath',small=bath||cameraRoom==='wc';
        const cx=bath?2.5:4.475;
        const face=clamp((-dz-.84)/.14,0,1);
        const frame=small&&s.follow&&s.roomGame===cameraRoom&&!watch&&Math.abs(tilt)<.2&&
          Math.abs(x-cx)<.65&&z>2.07&&z<3.23;
        framing=small?framing+((frame?face:0)-framing)*(1-Math.exp(-dt*7)):0;
        const f=framing*face;
        camera.position.x+=(cx-camera.position.x)*f;
        camera.position.y+=((bath?1.38:1.3)-camera.position.y)*f;
        camera.position.z+=(1.28-camera.position.z)*f;
        camera.fov+=((portrait?81:70)-camera.fov)*f;
        const tx=x-dx*(.49-.44*tight),ty=aim+.41*toward*(1-tight),tz=z-dz*(.49-.44*tight);
        camera.lookAt(tx+(cx-tx)*f,ty+((bath?.89:.51)-ty)*f,tz+(2.96-tz)*f);
      }
    }
    wasMenu=menu;
    const film=s.antics&&s.antics.view()||s.games&&s.games.pair();
    if(house&&(s.antics||film)&&!washing&&!s.activity){
      // Nose to nose: from the side, so that one sees who licks whom.
      if(!lens)lens=makeLens(blocks);
      const e=lens.pair(p,film,aspect,reduced?1:dt,camera.position);
      if(e.k>0){
        const k=e.k*e.k*(3-2*e.k);eyeQ.copy(camera.quaternion);camera.position.lerp(eyeP.set(e.x,e.y,e.z),k);
        eyeP.copy(camera.position);camera.position.set(e.x,e.y,e.z);camera.lookAt(e.tx,e.ty,e.tz);eyeQ.slerp(camera.quaternion,k);
        camera.quaternion.copy(eyeQ);camera.position.copy(eyeP);camera.fov+=(e.fov-camera.fov)*k
      }
    }
    // In at the front door or out of it, see home-door.js.
    if(s.door&&!menu)s.door.lens(camera,aspect);
    // The nooks: what hops and bulges there, and the lens while my hero is in one.
    if(s.nooks&&!menu)s.nooks.frame(dt,t);
    // The later games: their lens, their light and all that moves, see home/play.js.
    if(s.games&&!menu)s.games.draw(dt,t);
    if(house&&!washing&&!s.activity&&!(s.games&&s.games.close()))veil(house);
    updateDoor(p,camera.position,house?nearDoor(house):duo?s.other:ballPosition);
    camera.updateProjectionMatrix();
    if(asCat){x=d.x;y=d.y;z=d.z;rot=d.heading}
    if(washing){
      x=2.486;y=.235;z=3.57;rot=-Math.PI/2;
      dog.wash(washing.paw,shakeAt(washing.dry),dt);
      if(!washScene)washScene=makeWashScene(scene,dog)
    }
    // A prank with a friend, see home-antics.js. Afterwards she stands as straight as before.
    // Alone in the flat there is no household: a game leaves the slant of Lili in `s.slung`.
    const askew=menu||washing?null:slant(house?house.body('dog'):duo?null:s.slung);
    if(nook){bent=true;x=dog.root.position.x;z=dog.root.position.z}
    else if(od.on||bent||askew){lay(dog.root,x,y+(menu||washing?0:s.hop||0),z,rot,od);bent=od.on||slung(dog.root,askew,rot,.3);rot+=od.yaw;x+=od.dx;z+=od.dz}
    else{dog.root.position.set(x,y+(menu||washing?0:s.hop||0),z);dog.root.rotation.y=rot}
    if(washScene)washScene(washing);
    if(!nook)shade.position.set(x,washing?.244:menu?.024:d.floor+.008,z);
    for (const f of feet){
      f.m.position.set(x+Math.cos(rot)*f.paw.x+Math.sin(rot)*f.paw.z,shade.position.y+.002,z-Math.sin(rot)*f.paw.x+Math.cos(rot)*f.paw.z);
      f.m.material.opacity=.79*Math.max(0,1-(f.paw.y-.03)*12);
      f.m.visible=lili&&!nook&&(menu||(!d.air&&!s.hop&&od.y<.05&&!askew))
    }
    if(!nook){shade.rotation.y=rot;shade.material.opacity=washing?.45:.67-Math.min(.32,(y-shade.position.y)*.45)}
    for(const b of bones){
      b.g.visible=b.halo.visible=!menu&&!b.found&&Math.hypot(b.x-p.x,b.z-p.z)<6;
      if(!b.g.visible) continue;
      b.g.position.y=.40+(reduced?0:.047*Math.sin(t*2.9+b.x));
      b.g.rotation.order='YXZ';b.g.rotation.y=Math.atan2(camera.position.x-b.x,camera.position.z-b.z)+.4*Math.sin(t*1.53);
      b.g.rotation.z=.43+.13*Math.sin(t*2.5);
      b.sparks.children.forEach((m,i)=>{m.scale.setScalar(reduced?.64:.62+.51*Math.sin(t*5.5+i*2.71));m.scale.y*=1.52});
    }
    const age=t-lastBurst;
    particles.forEach(({mesh},i)=>{
      mesh.visible=!menu&&age<.78&&!reduced;
      if(!mesh.visible)return;
      const v=age*(.26+i%4*.25);mesh.position.set(burstX+Math.sin(i*2.4)*v,.34+(2.4+i%4*.53)*age-4.1*age*age,burstZ+Math.cos(i*2.4)*v);
      mesh.rotation.z=age*2+i;mesh.scale.setScalar(1.2-age);mesh.scale.y*=1.72;
    });
    let a=p,j=0;
    for(const b of route){
      const d=Math.hypot(b.x-a.x,b.z-a.z);
      for(let k=.22;k<d&&j<dots.length;k+=.21){
        const m=dots[j++];m.visible=!menu;m.position.set(a.x+(b.x-a.x)*k/d,.082,a.z+(b.z-a.z)*k/d);
        m.scale.setScalar(.85+.33*Math.cos(t*5-j));
      }
      a=b;if(j>=dots.length)break;
    }
    while(j<dots.length)dots[j++].visible=false;
    // Furniture hidden behind closed apartment walls need not be submitted every frame.
    const id=menu?'lounge':washing?.focus?'bath':cameraRoom;
    bathWater.visible=!washing&&(id==='bath'||id==='hall'||id==='passage'||id==='kitchen');
    for(const r of rooms)r.decor.visible=renderer.shadowMap.needsUpdate||r.id===id||
      (id==='hall'&&['lounge','passage','bath'].includes(r.id))||
      (id==='passage'&&Math.abs(p.x-r.x)<4.98)||
      (id==='lounge'&&r.id==='hall')||(r.id==='passage'&&!menu)||
      (id==='kitchen'&&['bath','balcony','wc'].includes(r.id))||
      (id==='balcony'&&r.id==='kitchen')||(['wc','bath'].includes(id)&&['kitchen','hall'].includes(r.id));
    street.update(dt,camera,s);
    renderer.render(scene,camera);
    return contact&&lili;
  }
  // The patio door opens for everybody.
  const eyeP=new T.Vector3(),eyeQ=new T.Quaternion(),mark=new T.Vector3();
  const nearDoor=house=>{let q=null,d=9;for(const h of house.present()){const b=house.body(h),k=Math.hypot(b.x-4.49,b.z+4.9);if(h!==house.hero&&k<d){d=k;q=b}}return q};
  // Where a point of the flat is on the screen, and whether no wall stands before it.
    function project(x,y,z){
    mark.set(x,y,z);const far=Math.max(.1,camera.position.distanceTo(mark));mark.project(camera);
    return {x:(mark.x+1)*width/2,y:(1-mark.y)*height/2,front:mark.z>0&&mark.z<1,far}
  }
  function sees(x,y,z){
    const c=camera.position,dx=x-c.x||1e-6,dy=y-c.y,dz=z-c.z||1e-6;
    for(const b of blocks)if(b.h>1.3){
      const x0=(b.x0-c.x)/dx,x1=(b.x1-c.x)/dx,z0=(b.z0-c.z)/dz,z1=(b.z1-c.z)/dz;
      const t=Math.max(Math.min(x0,x1),Math.min(z0,z1)),end=Math.min(Math.max(x0,x1),Math.max(z0,z1));
      if(t<=end&&end>0&&t<1&&(b.wall||c.y+dy*Math.max(0,t)<b.h))return false
    }
    return true
  }
  resize();
  const ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0);
  function groundPoint(x,y){
    ray.setFromCamera(new T.Vector2(x/width*2-1,1-y/height*2),camera);
    return ray.ray.intersectPlane(ground,new T.Vector3());
  }
  function pickBox(x,y,from){
    let selected=-1,nearest=Infinity;
    for(let i=0;i<hideouts.length;i++){
      const box=hideouts[i],middle=new T.Vector3(box.x,box.hitY||.29,box.z);
      const distance=camera.position.distanceTo(middle);
      if(distance>=nearest||Math.hypot(from.x-box.x,from.z-box.z)>7)continue;
      const v=middle.project(camera);
      const size=clamp((box.kind?.48:.34)*height/distance,31,box.kind?158:128);
      if(v.z>0&&v.z<1&&Math.hypot((v.x+1)*width/2-x,(1-v.y)*height/2-y)<size){
        selected=i;nearest=distance
      }
    }
    return selected
  }
  function hitWinter(x,y,c){
    const middle=new T.Vector3(c.x,c.y+.38,c.z);
    const radius=clamp(.43*height/camera.position.distanceTo(middle),35,130);
    const v=middle.project(camera);
    return v.z>0&&v.z<1&&Math.hypot((v.x+1)*width/2-x,(1-v.y)*height/2-y)<radius
  }
  function pick(x,y,ball){
    const targets=ball?[new T.Vector3(ball.x,.18,ball.z)]:bones.filter(b=>b.g.visible).map(b=>b.g.position);
    for(const v of targets){
      const p=v.clone().project(camera);
      if(p.z>1||p.z<0)continue;
      const radius=Math.max(39,Math.min(105,height*.18/camera.position.distanceTo(v)));
      if(Math.hypot((p.x+1)*width/2-x,(1-p.y)*height/2-y)<radius)return v;
    }
  }
  return {dim,street,dog,cat,ginger,kid,model,project,sees,lightDevice,adapt,sharpness,blocks,rugs,bones,render,pickBox,hitWinter,resize,burst,groundPoint,pick,camera,renderer,scene,grip:dog.grip};
}
