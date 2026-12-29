import * as T from 'three';
import {group,box,ball,cyl,torus,rod,seed,bake} from '../kit.js';
import {makeShallows} from '../bath-water.js';
import {linen} from '../bath-linen.js';
import {SOAP,SHOWER,TOWEL,AIR,BRUSH,tub} from './spa.js';
import {spaPanel} from './spa-panel.js';
export {spaIcons} from './spa-icons.js';

const {sin,cos,exp,min,max,PI,hypot}=Math;
const count=mask=>(mask&1)+((mask>>1)&1)+((mask>>2)&1)+((mask>>3)&1);
const smooth=x=>(x=max(0,min(1,x)),x*x*(3-2*x));
export const spaGaps={'spa-pop':.14,'spa-stream':.33,'spa-rub':.24,'spa-air':.32,'spa-brush':.19,'spa-splash':1.65};
export const spaRecipes=({tone,puff})=>({
  'spa-pop'(t,g){tone(t,430,.106,.14*g,{to:980,attack:.008});tone(t+.07,590,.11,.085*g,{to:1240,attack:.007})},
  'spa-stream'(t,g){puff(t,3150,.55,.13*g,{q:.8,to:2500,attack:.09});puff(t,1070,.51,.09*g,{q:.93,to:1390,attack:.08})},
  'spa-rub'(t,g){puff(t,720,.22,.27*g,{to:1380,attack:.06});puff(t+.15,1450,.14,.12*g,{to:620,attack:.04})},
  'spa-air'(t,g){puff(t,740,.57,.19*g,{q:.42,to:1180,attack:.11});tone(t,265,.55,.031*g,{to:289,attack:.14,trill:21})},
  'spa-brush'(t,g){for(let i=0;i<5;i++)puff(t+i*.029,1290+i*96,.077,.11*g,{to:930,q:.92,attack:.012})},
  'spa-splash'(t,g){for(let j=0;j<6;j++){const at=t+.19+j*.134;puff(at,950+150*j,.21,.22*g,{to:525,attack:.035});tone(at+.08,310+j*56,.088,.055*g,{to:963,attack:.004})}}
});
const sounds=['','spa-pop','spa-stream','spa-rub','spa-air','spa-brush'];

// The foam hangs from the actual head and spine. Each style grows from the
// bottom of its bubbles, in the head's own axes, including during a shake.
function foam(dog){
  const head=dog.root.getObjectByName('Head'),back=dog.root.getObjectByName('Spine');
  const shade=[0xfffdf5,0xd9f6ff,0xffffff,0xe8faff,0xfdf6ff],rnd=seed(51239);
  const skin=new T.MeshPhongMaterial({vertexColors:true,shininess:52,specular:0x6990a0});
  function tuft(node,x,y,z,shape){
    const g=group(node,x,y,z);
    const dot=(x,y,z,r,col)=>ball(g,col||shade[Math.floor(rnd()*5)],x,y,z,r);
    shape(dot,g);bake(g,skin).castShadow=false;g.visible=false;g.userData.amount=0;
    return g
  }
  const suds=(w,h,d,count,r)=>(dot)=>{
    for(let i=0;i<count;i++){
      const a=i*2.39996,k=Math.sqrt(i/count);
      dot(w*k*sin(a),h*(1-k*k),d*k*cos(a),r*(.62+.56*rnd()))
    }
  };
  const parts=[
    tuft(head,0,.123,-.017,suds(.12,.067,.105,49,.032)),
    tuft(back,0,.085,.162,suds(.091,.048,.078,24,.034)),
    tuft(back,0,.071,0,suds(.095,.056,.119,34,.038)),
    tuft(back,0,.072,-.158,suds(.097,.053,.106,30,.034))
  ];
  const ears=tuft(head,0,.142,-.015,(dot,g)=>{
    for(const s of [-1,1]){
      const x=.069*s;
      ball(g,0xf6fcff,x*1.38,.115,0,.044,.123,.038).rotation.z=-s*.251;
      for(let i=0;i<34;i++){
        const u=i/34,a=i*2.4;
        dot(x+s*u*.06+.028*cos(a),.012+.205*u,.019*sin(a),.014+rnd()*.009)
      }
      ball(g,0xffaac6,x*1.4,.122,.037,.021,.078,.011).rotation.z=-s*.25
    }
  });
  const crown=tuft(head,0,.144,-.01,(dot,g)=>{
    for(let i=-2;i<=2;i++){
      const h=.095+.058*(1-Math.abs(i)/2)+.026*(1-Math.abs(i)%2),z=.035-.014*i*i;
      for(let k=0;k<7;k++)dot(i*(.047+.002*k),k*h/7,z,.04-.0022*k,k%2?0xfffacc:0xfff6b2);
      dot(.061*i,h,z,.025,i===0?0xff82ae:0xffbd37)
    }
    for(let i=-4;i<=4;i++)dot(.024*i,.044,.083-.003*i*i,.02,i%2?0xffdeb1:0xffb234)
  });
  const beard=tuft(head,0,-.073,.102,dot=>{
    for(let i=0;i<55;i++){
      const u=i/55;
      dot((1-u)*.074*sin(i*2.4),-u*.153,.036+.021*cos(i*2.4),(.02+.011*rnd())*(1-.42*u))
    }
    for(const s of [-1,1])for(let i=0;i<7;i++)dot(s*(.012+.014*i),.004+.021*sin(i*.9),.077-.01*i,.024)
  });
  const styles=[ears,crown,beard],all=parts.concat(styles),mounts=all.map(g=>g.parent);
  function show(g,k,dt,y=1){
    const a=g.userData.amount+=(k-g.userData.amount)*(1-exp(-dt*15));
    g.visible=a>.012;
    if(g.visible)g.scale.set(a,a*y,a)
  }
  function clear(){for(const g of all){g.visible=false;g.userData.amount=0;if(g.parent)g.parent.remove(g)}}
  function update(n,dt,t){
    if(!all[0].parent)all.forEach((g,i)=>mounts[i].add(g));
    parts.forEach((g,i)=>show(g,(n.foam>>i)&1,dt,1+.04*sin(6*t+i)));
    styles.forEach((g,i)=>show(g,n.style===i+1?1:0,dt,.47+n.size*.048+.037*sin(t*5)))
  }
  return {update,clear,head,back}
}

// All four hands use the same geometries. A comb, a dryer, a tiny shower head,
// a soft sponge and the little terry towel from the quick paw wash.
function instruments(){
  const models=[];
  function build(tool,f){
    const root=new T.Group();
    f(root);const m=bake(root);if(m)m.castShadow=false;models[tool]=root
  }
  build(SOAP,g=>{
    box(g,0xf49c36,0,0,0,.168,.073,.108,.032);
    box(g,0xffd557,0,.027,0,.172,.055,.119,.027);
    for(let i=0;i<9;i++)ball(g,0xe9ab38,(i%3-1)*.047,.054,(Math.floor(i/3)-1)*.032,.009,.003,.008);
    for(let i=0;i<8;i++)ball(g,i%2?0xe9faff:0xffffff,.071*sin(i*2.4),-.036,.046*cos(i*2.4),.019+.007*(i%2))
  });
  build(SHOWER,g=>{
    cyl(g,0x4698ad,0,0,0,.061,.071,.036,22);
    ball(g,0x83d6e1,0,.014,0,.061,.027,.061);
    torus(g,0xfff5da,0,-.013,0,.064,.008).rotation.x=PI/2;
    rod(g,0x3d929f,[-.04,0,0],[-.229,.063,0],.022);
    ball(g,0x83d6e1,-.229,.063,0,.023)
  });
  build(TOWEL,g=>linen(g));
  build(AIR,g=>{
    const violet=0x9271d0,pink=0xd8b8ff;
    rod(g,violet,[0,0,0],[0,.135,0],.033);
    box(g,0xff9183,.027,.073,.007,.021,.029,.026,.007);
    cyl(g,pink,0,.139,0,.069,.069,.143,20).rotation.z=PI/2;
    ball(g,violet,-.074,.139,0,.036,.069,.068);
    torus(g,0xffedc1,-.08,.139,0,.065,.008).rotation.y=PI/2;
    cyl(g,violet,.102,.139,0,.064,.037,.09,18).rotation.z=PI/2
  });
  build(BRUSH,g=>{
    rod(g,0xd88332,[0,0,0],[-.187,.027,0],.023);
    ball(g,0xffbb4e,-.172,.026,0,.056,.024,.03);
    ball(g,0xffc75e,0,0,0,.096,.038,.068);
    ball(g,0xffefe2,0,.019,0,.079,.024,.054);
    for(let j=-2;j<=2;j++)for(let i=-1;i<=1;i++)rod(g,0x765046,[j*.028,-.017,i*.029],[j*.028,-.068,i*.029],.005)
  });
  return models
}

// Pearly bubbles, water drops and brush sparkles share one draw call.
function flecks(root){
  const count=136,geo=new T.BufferGeometry();
  for(const k of ['position','props'])geo.setAttribute(k,new T.BufferAttribute(new Float32Array(3*count),3).setUsage(T.DynamicDrawUsage));
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:`attribute vec3 props;varying vec2 style;
      void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(props.x*projectionMatrix[1][1]*740./max(.1,-v.z),2.,115.);style=props.yz;}`,
    fragmentShader:`varying vec2 style;void main(){
      vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(r>1.)discard;
      float f=style.y,h=1.-smoothstep(.09,.19,length(p+vec2(.34,.45)));
      if(style.x<.5){
        float band=(1.-smoothstep(.03,.13,abs(r-.76)))*smoothstep(.25,.8,-p.y);
        float rim=smoothstep(.65,1.,r);
        vec3 col=mix(vec3(.44,.88,.98),vec3(1.,.71,.91),.5+.5*cos(p.y*6.+p.x*1.7));
        gl_FragColor=vec4(mix(col,vec3(1.),max(max(h,band),rim*.7)),(.14+rim*.75+h+.65*band)*f);
      }else if(style.x<1.5){
        float a=pow(abs(p.y),.57)+pow(abs(p.x),.57);
        gl_FragColor=vec4(1.,1.-r*.09,1.-r*.52,f*(1.-smoothstep(.78,1.,a)));
      }else{
        gl_FragColor=vec4(mix(vec3(.33,.79,1.),vec3(1.),max(h,r*.8)),f*.91);
      }}`
  });
  const m=new T.Points(geo,mat);m.frustumCulled=false;m.renderOrder=11;root.add(m);
  const pop=[],pearls=[],spot=new T.Vector3();
  let used=0;
  function burst(x,y){
    // Airborne bubbles are toys, like the suds on the glass. Never steal
    // a touch on a paw or a child's swipe across the back.
    const i=pearls.findIndex(b=>hypot(b.x-x,b.y-y)<b.r);
    if(i<0||pop[i]>.01)return false;
    pop[i]=1;return true
  }
  function add(x,y,z,r,kind,a){
    if(used>=count||a<.01||r<.001)return;
    geo.attributes.position.setXYZ(used,x,y,z);geo.attributes.props.setXYZ(used++,r,kind,a)
  }
  function draw(n,t,dt,camera){
    const wash=n.foam?22:9;
    for(let i=0;i<wash;i++){
      const u=(.24*t+i*.3721)%1,r=sin(PI*u);
      const x=2.51+sin(8.1*i)*.51+.033*sin(t*2+i),y=.55+.87*u,z=3.56+.24*cos(4.5*i),size=.014+.009*(i%4);
      const b=pearls[i]||(pearls[i]={});
      if(n.inside){
        spot.set(x,y,z).project(camera);b.x=innerWidth*(1+spot.x)*.5;b.y=innerHeight*(1-spot.y)*.5;
        b.r=r>.35?max(19,size*770):0
      }
      if(pop[i]>.01){
        pop[i]-=dt*1.6;
        if(pop[i]>.45)for(let j=0;j<5;j++){
          const a=j*PI*.4,d=(1-pop[i])*.22;
          add(x+sin(a)*d,y+cos(a)*d,z,.012,1,(pop[i]-.45)*1.8)
        }
      }else add(x,y,z,size,0,r)
    }
    pearls.length=wash
    if(n.shake<1.7)for(let i=0;i<45;i++){
      const u=n.shake-.25-i%11*.073;
      if(u>0&&u<.62)add(2.46+.22*sin(i)+1.23*u*cos(i*2.4),.93+u*(1.61+.12*(i%5))-4.1*u*u,3.55+u*1.03*sin(i*2.4),.014+.006*(i%3),i%2?2:0,1-u/.62)
    }
    m.visible=!!used;
    geo.setDrawRange(0,used);geo.attributes.position.needsUpdate=geo.attributes.props.needsUpdate=true;used=0
  }
  return {add,draw,burst,clear(){pop.length=pearls.length=0}}
}

function makeScene(root,dog,reduced){
  const suds=foam(dog),models=instruments(),hands={},fx=flecks(root);
  // A full bath, a moving frothy film just above the water, and the shadow
  // of the belly. The same ripples as the quick wash, raised with the surface.
  const surface=group(root,-2.648*.29,.278,-3.597*.54);
  surface.scale.set(1.29,1,1.54);
  const water=makeShallows(surface),wave={time:0,dt:0};
  const film=new T.Mesh(new T.PlaneGeometry(.98,.48),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;
      void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
      void main(){float r=length(p);gl_FragColor=vec4(.04,.24,.35,.35*(1.-smoothstep(.12,1.,r)));}`
  }));
  film.position.set(tub.x,.525,tub.z);film.rotation.x=-PI/2;film.renderOrder=1;root.add(film);
  const ears=suds.head.children.filter(c=>c.name==='Ear'),puff=suds.back.material.uniforms.puff;
  const target=[dog.points.brow,dog.points.chest,dog.points.back,dog.root.getObjectByName('Tail')];
  const anchors=target.map(()=>new T.Vector3()),points=target.map(()=>({x:0,y:0})),v=new T.Vector3();
  function hand(h){
    if(hands[h])return hands[h];
    const holder=group(root),tools=[];
    for(let i=1;i<=5;i++){const tool=models[i].clone();holder.add(tool);tools[i]=tool}
    return hands[h]={holder,tools,last:0}
  }
  let wet=.38,wind=0,first=true,brushed=0,glint=0;
  function work(h,q,t,dt){
    const a=hand(h),o=a.holder,p=anchors[q.target],tool=q.tool;
    const k=smooth((.65-q.age)*3.3),rub=sin(t*15),x=p.x,y=p.y,z=p.z;
    const dir=h==='dog'||h==='red'?1:-1;
    let ox=x,oy=y+.056,oz=z-.055;
    if(tool===SHOWER){
      ox+=dir*.065;oy+=.177;oz+=.019;
      o.rotation.set(0,dir>0?PI:0,-.14*dir)
    }else if(tool===AIR){
      ox+=dir*.274;oy-=.09;oz-=.027;
      o.rotation.set(.15,dir>0?PI:0,.07*dir)
    }else{
      ox+=.041*rub;oy+=.014*cos(12*t);oz-=.033;
      o.rotation.set(-.19,dir>0?PI:0,.13*rub)
    }
    const hit=q.target===0;
    if(hit&&tool!==SHOWER&&tool!==AIR)oy+=.066;
    if(a.last!==tool||!o.visible)o.position.set(ox,oy,oz);
    else o.position.lerp(v.set(ox,oy,oz),1-exp(-dt*19));
    o.visible=true;a.last=tool;o.scale.setScalar(k);
    a.tools.forEach((b,i)=>{b.visible=i===tool});
    if(tool===SHOWER||tool===AIR||tool===BRUSH||tool===SOAP){
      const s=o.position;
      for(let i=0;i<(tool===SHOWER?24:10);i++){
        const u=(t*(tool===SHOWER?3.9:2.1)+i*.371)%1,angle=i*2.4;
        const alpha=sin(u*PI)*k,side=cos(angle),l=sin(angle);
        if(tool===SHOWER)fx.add(s.x+(x-s.x)*u+.049*side,s.y+(y-s.y)*u*u,s.z+(z-s.z)*u+.041*l,.008,2,alpha);
        else if(tool===AIR)fx.add(s.x-dir*.136+(x-s.x+dir*.136)*u,y+.05*side+.021*sin(t*8+i),s.z+.043*l,.007,2,alpha);
        else fx.add(x+.108*side,y+.14*u+.074,z+.118*l,.016+.008*(i%2),tool===SOAP?0:1,alpha)
      }
    }
  }
  function clear(){
    fx.clear();suds.clear();puff.value=wind=brushed=glint=0;wet=.38;first=true;
    for(const h in hands)hands[h].holder.visible=false
  }
  function update(n,dt,t,camera){
    const shake=n.shake<1.31?n.shake/1.31:0;
    let air=0;
    for(const h in n.working)if(n.working[h].tool===AIR)air=1;
    wind+=(air-wind)*(1-exp(-dt*9));
    wet+=((n.wet?.35+.16*count(n.wet):0)-wet)*(1-exp(-dt*4));
    dog.wash(n.pose<1.43?n.paw:-1,shake,dt,wet<.003?0:wet);
    const lean=smooth(n.pose*6)*smooth((1.5-n.pose)*2.5)*n.tilt;
    suds.head.rotation.z+=lean*.5;
    suds.head.rotation.x-=.2*Math.abs(lean);
    for(let i=0;i<ears.length;i++){
      const e=ears[i],side=i?1:-1;
      e.rotation.x+=wind*(.38+.22*sin(t*16+i));
      e.rotation.z+=side*(wind*(1.1+.21*sin(t*21+i))+.43*max(0,lean*side))
    }
    puff.value=wind*(.92+.18*sin(t*20));
    dog.root.updateMatrixWorld(true);camera.updateMatrixWorld();camera.updateProjectionMatrix();
    for(let i=0;i<4;i++){
      const a=anchors[i].setFromMatrixPosition(target[i].matrixWorld);
      if(i===1){a.y+=.025;a.z-=.075}
      if(i===2)a.y+=.025;
      v.copy(a).project(camera);points[i].x=innerWidth*(1+v.x)*.5;points[i].y=innerHeight*(1-v.y)*.5
    }
    n.points=points;
    suds.update(n,first?.45:dt,t);first=false;
    for(const h in hands)if(!n.working[h]||n.working[h].tool>BRUSH)hands[h].holder.visible=false;
    for(const h in n.working)if(n.working[h].tool<=BRUSH)work(h,n.working[h],t,dt);
    let rinse;
    for(const h in n.working)if(n.working[h].tool===SHOWER)rinse=n.working[h];
    wave.time=reduced?1:t;wave.dt=dt;
    water(wave,rinse?anchors[rinse.target]:tub,rinse?.82:shake>0?.75:0);
    if(n.brushed!==brushed){if(n.brushed&~brushed)glint=1.16;brushed=n.brushed}
    if(glint>0&&(glint-=dt)>0){
      for(let i=0;i<4;i++)if(brushed&(1<<i)){
        const p=anchors[i];
        for(let j=0;j<4;j++){
          const u=1-glint/1.16-.095*j;
          if(u>0)fx.add(p.x+cos(j*2.4)*.122,p.y+.11+u*.17,p.z+sin(j*2.4)*.094,.024,1,sin(u*PI))
        }
      }
    }
    fx.draw(n,reduced?0:t,dt,camera)
  }
  return {update,clear,burst:fx.burst}
}

export function spaParts({scene,models,tools,reduced}){
  const root=group(scene);root.name='Spa';root.visible=false;
  let stage=null,panel=null,waiting=false;
  function clear(){
    if(stage&&root.visible)stage.clear();
    root.visible=waiting=false;if(panel)panel.close()
  }
  return {root,clear,
    event(what,d){
      if(what==='close'){if(panel)panel.close()}
      if(what==='invite')tools.say(tools.called(d.h)+' зовёт Лили купаться!',3);
      if(what==='away')tools.say('Позови Лили домой!',2.5);
      if(what==='stroke')tools.play(sounds[d.tool],tub,.8);
      if(what==='shake')tools.play('spa-splash',tub,.9)
    },
    update(dt,t,g,w,camera){
      const n=g.now;
      if(n.waiting&&!waiting)tools.say(w.live('dog')?'Зову Лили купаться!':'Лили уже бежит!',2.6);
      waiting=n.waiting;n.aspect=camera.aspect;
      if(!n.id){if(root.visible)clear();return}
      if(!stage)stage=makeScene(root,models.dog,reduced);
      root.visible=true;stage.update(n,dt,t,camera);
      // The view at the edge of the tub is that of the helpers themselves.
      if(n.inside){
        for(const h of ['girl','cat','red'])if(models[h]&&w.here(h))models[h].root.visible=false;
        if(!panel)panel=spaPanel(tools,stage.burst)
      }
      if(panel)panel.update(g,dt)
    }
  }
}
