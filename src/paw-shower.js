import * as T from 'three';
import {group,cyl,ball,bake} from './kit.js';

const {PI,cos,sin,min,max,sqrt,abs}=Math;
const clamp=(v,a,b)=>max(a,min(b,v));
const black=0x17171d,steel=0x39393f;
const ports=[];
for(let i=-2;i<=2;i++)for(const k of [-1,1])ports.push([i*.019,k*.008]);

// Two broad reflections, from the window and white enamel below. View-space
// highlights follow the round grip even when dragged across the whole bath.
function finish(){
  return new T.ShaderMaterial({
    vertexColors:true,
    vertexShader:`
      varying vec3 vN,vEye,vPaint;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        vN=normalMatrix*normal;
        vEye=-p.xyz;
        vPaint=color;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 vN,vEye,vPaint;
      void main(){
        vec3 n=normalize(vN),v=normalize(vEye);
        float side=1.-clamp(dot(n,v),0.,1.);
        float lit=smoothstep(-.25,.85,n.y-.42*n.x);
        float sky=smoothstep(.12,.38,side)*(1.-smoothstep(.39,.62,side));
        float stripe=1.-smoothstep(.0,.065,abs(side-.32));
        float bounce=smoothstep(.22,.71,side)*(1.-lit);
        vec3 base=vPaint*(.52+.67*lit);
        base+=vec3(.77,.88,1.)*(sky*.041+stripe*.061)*(.22+.78*lit);
        base+=vec3(.026,.022,.022)*bounce+vec3(.037)*side*side*side;
        gl_FragColor=vec4(base,1.);
        #include <colorspace_fragment>
      }`
  });
}

function handpiece(root,paint){
  const wand=group(root);
  function barrel(x,length,r,color){
    cyl(wand,color,x,0,0,r,r,length,22).rotation.z=PI/2;
  }
  barrel(-.086,.275,.023,black);
  ball(wand,black,.051,0,0,.005,.023,.023);
  barrel(-.209,.004,.0235,0x090910);
  barrel(-.216,.010,.0237,steel);
  barrel(-.221,.004,.0235,black);
  barrel(-.234,.022,.016,black);
  barrel(-.243,.003,.0165,0x787982);
  for(const [x,z] of ports){
    cyl(wand,0x575863,x,-.022,z,.0039,.0036,.004,7);
    cyl(wand,0x070811,x,-.024,z,.0021,.0021,.0006,7);
  }
  // Tiny drops clinging to the wet finish, baked into the existing draw.
  const bead=new T.SphereGeometry(1,7,4),wet=new T.MeshLambertMaterial({color:0x414452});
  for(let i=0;i<12;i++){
    const a=i*2.4,r=.0015+.0015*sin(i*8)**2;
    const m=new T.Mesh(bead,wet);
    m.position.set(.044-i*.021+.009*cos(i*5),.0226*cos(a),.0226*sin(a));
    m.scale.set(r*.86,r,r);wand.add(m);
  }
  bake(wand,paint).castShadow=false;
  return wand;
}

// The mixer at local (-.88,.77,-.96) is (3.38,.77,3.91) before mirroring.
function hose(root,paint){
  const p=Array.from({length:11},()=>new T.Vector3());
  p[0].set(3.38,.77,3.91);
  p[1].set(3.371,.669,3.871);
  p[2].set(3.35,.536,3.763);
  const curve=new T.CatmullRomCurve3(p);
  const rings=50,sides=8;
  const centres=Array.from({length:rings+1},()=>new T.Vector3());
  const geo=new T.CylinderGeometry(1,1,1,sides,rings,true);
  const {position,normal}=geo.attributes;
  const colors=new Uint8Array(position.count*3);
  for(let i=0;i<position.count;i++){
    const tint=i<2*(sides+1)?6:2;
    colors[3*i]=colors[3*i+1]=tint;colors[3*i+2]=tint+1;
  }
  geo.setAttribute('color',new T.BufferAttribute(colors,3,true));
  position.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage);
  const mesh=new T.Mesh(geo,paint);
  mesh.frustumCulled=false;root.add(mesh);
  const axis=new T.Vector3(),across=new T.Vector3(),out=new T.Vector3();
  const lastGrip=new T.Vector3(),lastNeck=new T.Vector3();
  let lastLane=-1;
  const ax=[],az=[];
  for(let i=0;i<=sides;i++){ax.push(sin(i*2*PI/sides));az.push(cos(i*2*PI/sides))}
  return (wand,lane)=>{
    const grip=p[10].set(-.244,0,0).applyQuaternion(wand.quaternion).add(wand.position);
    const neck=p[9].set(-.303,0,0).applyQuaternion(wand.quaternion).add(wand.position);
    // A stationary finger or a change in water pressure doesn't move the hose.
    if(abs(lastLane-lane)<.001&&lastGrip.distanceToSquared(grip)<1e-7&&lastNeck.distanceToSquared(neck)<1e-7)return;
    lastLane=lane;lastGrip.copy(grip);lastNeck.copy(neck);
    const {x,z}=grip,line=3.418+.359*lane;
    // The enamel rolls inwards below the rim. Pass the overflow cover
    // before sweeping along the narrow flat part on either side of Lili.
    p[3].set(3.353,.398,3.553+.198*lane);
    p[4].set(3.264,.302,line);
    p[5].set(min(3.234,x+.084),.269,line);
    const span=neck.y-.265,wide=clamp((span-.135)*4,0,1);
    p[6].set(x-.091,.265+.019*wide,line);
    p[7].set(x-.091-min(.094,span*.48),.265+span*.45,clamp(z,3.391,3.799));
    p[8].set(x-.091-.054*wide,neck.y-.009-.05*wide,clamp(z,3.369,3.817));
    for(let j=0;j<=rings;j++)curve.getPoint(j/rings,centres[j]);
    across.set(1,0,0);
    for(let j=0;j<=rings;j++){
      const c=centres[j],r=j<3?.014:.009;
      axis.subVectors(centres[max(0,j-1)],centres[min(j+1,rings)]).normalize();
      across.addScaledVector(axis,-across.dot(axis)).normalize();
      out.crossVectors(across,axis);
      for(let k=0;k<=sides;k++){
        const n=j*(sides+1)+k;
        const dx=across.x*ax[k]+out.x*az[k],dy=across.y*ax[k]+out.y*az[k],dz=across.z*ax[k]+out.z*az[k];
        position.setXYZ(n,c.x+r*dx,c.y+r*dy,c.z+r*dz);
        normal.setXYZ(n,dx,dy,dz);
      }
    }
    position.needsUpdate=normal.needsUpdate=true;
  };
}

// Keep the stream transparent against both dark fur and white porcelain.
// A reflected highlight travels down each filament from the port to the paw.
function streams(root){
  const steps=11,sides=5,indices=[],uv=[],ax=[],az=[];
  for(let k=0;k<sides;k++){ax.push(cos(k*2*PI/sides));az.push(sin(k*2*PI/sides))}
  for(let i=0;i<ports.length;i++)for(let j=0;j<=steps;j++)for(let k=0;k<sides;k++){
    const n=uv.length/2,m=n+(k===sides-1?1-sides:1);
    uv.push(j/steps,i);
    if(j<steps)indices.push(n,m,n+sides,m,m+sides,n+sides);
  }
  const geo=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(uv.length*1.5),3).setUsage(T.DynamicDrawUsage);
  const norm=new T.BufferAttribute(new Float32Array(pos.array.length),3).setUsage(T.DynamicDrawUsage);
  geo.setIndex(indices);geo.setAttribute('position',pos);geo.setAttribute('normal',norm);
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const uniforms={clock:{value:0},pressure:{value:1}};
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 vN;
      varying vec2 coord;
      void main(){
        coord=uv;
        vN=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 vN;
      varying vec2 coord;
      uniform float clock,pressure;
      void main(){
        vec3 n=normalize(vN);
        float u=coord.x,seed=coord.y;
        float phase=u*31.-clock*(27.+seed)+3.79*seed;
        float wave=.5+.5*sin(phase+.45*sin(phase*2.));
        float rim=1.-smoothstep(.16,.87,n.z);
        float light=smoothstep(-.4,.55,n.y-.64*n.x);
        float glint=smoothstep(.75,.98,wave)*(.28+.72*light);
        float breakup=1.-smoothstep(.44,1.,u)*(.80-.63*wave);
        vec3 water=mix(vec3(.34,.45,.52),vec3(.87,.94,.98),.25+.65*light);
        water=mix(water,vec3(1.),glint);
        float alpha=(.20+.16*rim+.20*wave+.26*glint)*breakup*pressure;
        gl_FragColor=vec4(water,alpha);
      }`
  });
  const mesh=new T.Mesh(geo,material);
  mesh.frustumCulled=false;root.add(mesh);
  const port=new T.Vector3(),across=new T.Vector3(),out=new T.Vector3(),axis=new T.Vector3();
  return (wand,target,strength,t,fall,bead)=>{
    uniforms.clock.value=t%(2*PI);uniforms.pressure.value=strength;
    let n=0;
    for(let i=0;i<ports.length;i++){
      const [u,v]=ports[i];
      port.set(u,-.024,v).applyQuaternion(wand.quaternion).add(wand.position);
      const dx=target.x+u*1.37-port.x,dy=target.y-port.y,dz=target.z+v*3.9-port.z;
      axis.set(-dx,-dy,-dz).normalize();
      across.set(axis.y,-axis.x,0).normalize();out.crossVectors(across,axis);
      const phase=t*(17+i*.34)+i*3.79;
      for(let j=0;j<=steps;j++){
        const q=j/steps,bow=q*(1-q),flutter=sin(q*17-phase);
        const r=.00255*strength*(1-.17*q+.13*flutter);
        const px=port.x+dx*q+.004*bow*flutter;
        const py=port.y+dy*q+fall*bow;
        const pz=port.z+dz*q+.005*bow*cos(q*14-phase);
        for(let k=0;k<sides;k++,n++){
          const x=ax[k]*across.x+az[k]*out.x,y=ax[k]*across.y+az[k]*out.y,z=az[k]*out.z;
          pos.setXYZ(n,px+x*r,py+y*r,pz+z*r);
          norm.setXYZ(n,x,y,z);
        }
      }
      const q=(t*(2.43+.096*i)+i*.618)%1;
      const r=.0043*strength*min(1,q*6,(1-q)*9);
      bead(port.x+dx*q,port.y+dy*q+fall*q*(1-q),port.z+dz*q,r,1.56);
    }
    pos.needsUpdate=norm.needsUpdate=true;
  };
}

// The airborne drops, beads on the streams, and thin soap films share one
// transparent batch. The smaller drops need fewer facets than the bubbles.
function foam(root){
  const spray=16,soap=5,drops=ports.length+spray;
  const small=new T.SphereGeometry(1,6,4),large=new T.SphereGeometry(1,11,8);
  const geo=new T.BufferGeometry(),indices=[],normals=[],film=[];
  for(let i=0;i<drops+soap;i++){
    const shape=i<drops?small:large,base=film.length;
    for(const index of shape.index.array)indices.push(index+base);
    for(const v of shape.attributes.position.array)normals.push(v);
    for(let j=0;j<shape.attributes.position.count;j++)film.push(i<drops?0:1);
  }
  const pos=new T.BufferAttribute(new Float32Array(normals.length),3).setUsage(T.DynamicDrawUsage);
  geo.setIndex(indices);geo.setAttribute('position',pos);
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geo.setAttribute('film',new T.Float32BufferAttribute(film,1));
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clock:{value:0},murk:{value:new T.Vector4(0,0,0,0)}},
    vertexShader:`
      attribute float film;
      varying vec3 viewN;
      varying float soap;
      void main(){
        viewN=normalMatrix*normal;
        soap=film;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float clock;
      uniform vec4 murk;
      varying vec3 viewN;
      varying float soap;
      void main(){
        vec3 n=normalize(viewN);
        float edge=1.-smoothstep(.12,.70,n.z);
        float sparkle=dot(n,vec3(-.39,.56,.73));
        float glint=smoothstep(.91,.975,sparkle);
        float arc=smoothstep(.73,.95,dot(n,vec3(.36,-.74,.57)));
        vec3 tint=.84+.16*cos(vec3(.2,2.3,4.5)+clock+n.y*4.+n.z*5.);
        vec3 water=mix(vec3(.51,.65,.72),vec3(.89,.95,.99),.5+.5*n.y);
        water=mix(water,murk.rgb*(1.1+.5*n.y),murk.w);
        vec3 shell=mix(water,tint,soap*(.26+.69*edge));
        float alpha=mix(.35+.45*murk.w,.065,soap)+.49*edge+.36*arc+.83*glint;
        gl_FragColor=vec4(mix(shell,vec3(1.),max(glint,arc*.81)),min(1.,alpha));
      }`
  });
  const mesh=new T.Mesh(geo,material);
  mesh.frustumCulled=false;mesh.renderOrder=1;root.add(mesh);
  let n=0;
  function bead(x,y,z,r,stretch=1){
    const vertices=n<drops*small.attributes.position.count?small.attributes.position:large.attributes.position;
    for(let j=0;j<vertices.count;j++)pos.setXYZ(n++,x+r*vertices.getX(j),y+r*stretch*vertices.getY(j),z+r*vertices.getZ(j));
  }
  function update(target,strength,t,side){
    material.uniforms.clock.value=t*1.8%(2*PI);
    const floor=max(0,target.y-.247);
    for(let i=0;i<spray;i++){
      const a=i*2.4,vy=(.61+.23*(i%4))*strength;
      const lifetime=max(.1,(vy+sqrt(vy*vy+19.62*floor))/9.81);
      // Keep phase independent of pressure and paw height while dragging.
      const q=(t*(2.31+.082*i)+i*.618)%1,age=q*lifetime;
      const r=(.0032+.001*(i%4))*min(1,q*9,(1-q)*7)*strength;
      const reach=.021+age*(.16+.057*(i%5));
      const x=target.x+cos(a)*reach;
      const y=target.y+.006+age*(vy-4.905*age);
      const z=clamp(target.z+sin(a)*reach*.68,3.384,3.80);
      bead(x,y,z,r,1+.48*abs(vy-9.81*age));
    }
    for(let i=0;i<soap;i++){
      const q=(t*(.57+.052*i)+i*.618)%1,a=i*2.4;
      const r=(.014+.005*(i%4))*min(1,q*7,(1-q)*6)*strength;
      const x=target.x+cos(a)*(.046+q*.089)+.013*sin(q*6+i);
      const y=target.y+.012+q*(.15+.051*(i%3));
      const z=target.z+side*(.019+sin(a)*(.036+.037*q)+.024*q);
      bead(x,y,z,r);
    }
    n=0;pos.needsUpdate=true;
  }
  return {bead,update,murk:material.uniforms.murk.value};
}

export function makePawShower(parent){
  const root=group(parent),paint=finish(),wand=handpiece(root,paint),tube=hose(root,paint),water=group(root);
  const jets=streams(water),spray=foam(water);
  root.visible=false;
  // `mud` 0…1: what splashes off a dirty paw is brown, see home-mud.js.
  return (target,power,time,side,wandCenter=null,mud=0,slush=false)=>{
    if(slush)spray.murk.set(.46,.43,.41,mud);else spray.murk.set(.48,.28,.13,mud);
    root.visible=!!target;
    if(!target)return;
    if(wandCenter)wand.position.copy(wandCenter);
    else{
      const x=min(3.334,target.x+(target.x>2.90?.174:-.184));
      const z=clamp(target.z+side*.111,3.377,3.789);
      wand.position.set(x,target.y+.275+.005*sin(time*4.3),z);
    }
    const {x,y,z}=wand.position,dx=x-target.x,dy=y-target.y,dz=z-target.z;
    const fall=clamp(.046+.12*max(0,dx*dx+dy*dy+dz*dz-.12),0,max(0,dy*.65));
    const drop=max(.025,dy-fall);
    // Leave space for the connector when a finger drags the nozzle low
    // against the inward slope of the enamel. Never move the finger target.
    const clearance=.349+1.57*max(0,abs(z-3.597)-.19);
    const tilt=min(-Math.atan2(dx,drop),Math.asin(clamp((y-clearance)/.303,0,.94)));
    wand.rotation.set(Math.atan2(dz,Math.hypot(drop,dx)),0,tilt,'ZXY');
    // Moving the finger between near and far paws slides the loop across
    // the tub instead of switching its entire path on the paw boundary.
    const q=clamp((z-3.418)/.359,0,1);
    tube(wand,wandCenter?q*q*(3-2*q):side<0?0:1);
    water.visible=power>0;
    if(!water.visible)return;
    const strength=sqrt(min(1,power));
    jets(wand,target,strength,time,fall,spray.bead);
    spray.update(target,strength,time,side);
  };
}
