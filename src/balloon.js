import * as T from 'three';
import {group,ball,cyl,bake,plane,texture} from './kit.js';
import {shadowMap} from './surfaces.js';

const {sin,cos,PI,min,max,exp}=Math;
const clamp=x=>max(0,min(1,x));
function ease(x){const t=clamp(x);return t*t*(3-2*t)}
const flight=1.85,pop=.85;

// A wrap printed on the rubber, so the face turns and stretches with it.
function print(c,w,h){
  const tint=c.createLinearGradient(0,0,0,h);
  tint.addColorStop(0,'#ffbb70');tint.addColorStop(.38,'#ff775f');
  tint.addColorStop(.61,'#ff5065');tint.addColorStop(.88,'#d92157');
  tint.addColorStop(1,'#a2194d');c.fillStyle=tint;c.fillRect(0,0,w,h);
  c.translate(w/2,h/2);
  function oval(x,y,a,b,color,angle=0){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,angle,0,PI*2);c.fill()
  }
  const cocoa='#462039';
  for(const side of [-1,1]){
    const x=side*32;
    oval(side*46,10,15,7,'#f23458');
    oval(side*46,9,13,5.6,'#ff9887');
    for(let k=-1;k<2;k++)oval(side*46+5*k,9,1,2.3,'#ffddbd',.32);
    oval(x,-5,9.8,11.6,cocoa);
    oval(x,-1,6.7,6,'#8b4150');
    oval(x,-5.6,7.5,8.1,'#371932');
    oval(x-3,-9,3.9,3.6,'#fffef9');
    oval(x+3.4,-2,1.85,1.8,'#fff7df')
  }
  c.beginPath();c.moveTo(-12,3);
  c.quadraticCurveTo(0,6,12,3);c.bezierCurveTo(9,23,-9,23,-12,3);
  c.closePath();c.lineJoin='round';c.strokeStyle=c.fillStyle=cocoa;
  c.lineWidth=3;c.stroke();c.fill();
  c.clip();oval(1,17,10,7,'#ff8591');
}

function envelope(g){
  // Narrow the lower hemisphere into the tied end. The seam is at the back.
  const geo=new T.SphereGeometry(1,40,28,-PI/2),p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),bottom=max(0,-y);
    const r=.223*(1+.17*y-.13*bottom**3);
    p.setXYZ(i,p.getX(i)*r,.24*y-.018*bottom**6,p.getZ(i)*r)
  }
  geo.computeVertexNormals();
  // A soft rim and two reflected window panes travel across the curved
  // surface without an environment map or a second transparent shell.
  const mat=new T.ShaderMaterial({
    uniforms:{ink:{value:texture(512,256,print)}},
    vertexShader:`
      varying vec2 st;
      varying vec3 n,v;
      void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        st=uv;n=normalMatrix*normal;v=-eye.xyz;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      uniform sampler2D ink;
      varying vec2 st;
      varying vec3 n,v;
      void main(){
        vec3 N=normalize(n),V=normalize(v);
        vec3 color=texture2D(ink,st).rgb;
        float edge=1.-clamp(dot(N,V),0.,1.);
        float light=dot(N,vec3(-.48,.71,.51));
        color*=.79+.29*light;
        color+=edge*edge*vec3(.96,.36,.23);
        vec2 p=N.xy-.45*V.xy;
        vec2 w=mat2(.8,-.6,.6,.8)*(p-vec2(-.41,.57));
        float shine=1.-smoothstep(.73,1.,length(w*vec2(5.,11.)));
        shine+=1.-smoothstep(.64,1.,length((w-vec2(.25,.018))*17.));
        float glint=1.-smoothstep(.0,1.,length((p-vec2(.64,.35))*vec2(9.,5.)));
        color+=vec3(1.,.95,.8)*(.88*shine+.4*glint);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`
  });
  g.add(new T.Mesh(geo,mat));
  const knot=group(g,0,-.255,0);
  cyl(knot,0xd82b56,0,-.018,0,.011,.031,.032,12);
  ball(knot,0xffce45,0,0,0,.026,.015,.026);
  bake(knot).castShadow=false
}

// One small, reusable vertex buffer for the two-sided satin ribbon,
// four-point sparkles and the final shower of coloured paper.
function trim(parent){
  const geo=new T.BufferGeometry(),capacity=600;
  const xyz=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
  const rgb=new T.BufferAttribute(new Uint8Array(capacity*3),3,true).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',xyz);geo.setAttribute('color',rgb);
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}));
  mesh.frustumCulled=false;parent.add(mesh);
  const palette=[0xffca2a,0xff6857,0x16d4b7,0xffe991,0xac75ff,0x49baff].map(c=>new T.Color(c));
  const gold=new T.Color(0xf79026),cream=new T.Color(0xfff6bb);
  const tip=new T.Vector3();
  let count=0;
  function vertex(x,y,z,c){
    xyz.setXYZ(count,x,y,z);rgb.setXYZ(count,c.r,c.g,c.b);count++
  }
  function star(x,y,z,r,c){
    for(const i of [-1,1])for(const j of [-1,1]){
      const a=x+i*r*.24,b=y+j*r*.26;
      vertex(x,y,z,cream);vertex(x+i*r*.79,y,z,c);vertex(a,b,z,cream);
      vertex(x,y,z,cream);vertex(a,b,z,cream);vertex(x,y+j*r,z,c)
    }
  }
  function ribbon(body,age,dir,drift){
    tip.set(0,-.267*body.scale.y,0).applyQuaternion(body.quaternion).add(body.position);
    let x=tip.x,y=tip.y,z=tip.z,w=.008;
    const drop=clamp((tip.y-.033)/.25);
    for(let i=1;i<=20;i++){
      const u=i/20,phase=13*u-age*6;
      const a=tip.x+dir*u*(.032*sin(phase)-.105*drift+.14*(1-drop));
      const b=tip.y-u*.245*drop;
      const d=tip.z+.032*u*cos(phase)+.108*u*(1-drop);
      const v=.009+.004*sin(phase-.6);
      vertex(x-w,y,z,gold);vertex(a-v,b,d,gold);vertex(a+v,b,d,cream);
      vertex(a+v,b,d,cream);vertex(x+w,y,z,cream);vertex(x-w,y,z,gold);
      x=a;y=b;z=d;w=v
    }
  }
  function draw(body,age,dir,drift,burst){
    count=0;
    const p=body.position;
    if(burst<0){
      ribbon(body,age,dir,drift);
      for(let i=0;i<6;i++){
        const t=(age*1.87+i/6)%1,side=i%2?1:-1;
        const r=(.015+.032*drift)*sin(PI*t);
        star(p.x+side*(.236+.093*t)-dir*.16*t*drift,p.y+.26*t-.06+.095*sin(i*2.4),
          p.z+.109,r,i%3?palette[0]:cream)
      }
    }else{
      const t=burst/(2-pop),spread=1-exp(-3.8*t),fade=1-ease((t-.65)/.35);
      for(let i=0;i<42;i++){
        const a=i*2.4,spin=a+t*(6+i%9);
        const x=p.x+spread*(.5+i%8*.118)*cos(a)+.064*sin(spin);
        const y=p.y+.36*sin(a)*spread+.55*t-2.85*t*t;
        const z=p.z+spread*.54*sin(i*5.4);
        if(y<.075)continue;
        const c=palette[i%6],r=(.029+.004*(i%4))*fade;
        if(i%4===0){star(x,y,z,r*1.54,c);continue}
        const dx=r*cos(spin),dy=r*sin(spin),w=.53*cos(i+13*t);
        vertex(x-dx-dy*w,y-dy+dx*w,z,c);vertex(x+dx-dy*w,y+dy+dx*w,z,c);
        vertex(x+dx+dy*w,y+dy-dx*w,z,c);vertex(x+dx+dy*w,y+dy-dx*w,z,c);
        vertex(x-dx+dy*w,y-dy-dx*w,z,c);vertex(x-dx-dy*w,y-dy+dx*w,z,c)
      }
    }
    geo.setDrawRange(0,count);xyz.needsUpdate=rgb.needsUpdate=true
  }
  return draw
}

export function makeBalloon(scene){
  const root=group(scene),body=group(root),point=body.position;
  root.name='Balloon';envelope(body);
  const shade=plane(root,new T.MeshBasicMaterial({
    map:shadowMap(),color:0x652036,transparent:true,depthWrite:false
  }),0,.023,0,.71,.58,0,-PI/2);
  shade.renderOrder=3;
  const draw=trim(root);
  function reset(){root.visible=false}
  function update(age,score,finished=false){
    if(finished&&age>=2){reset();return}
    root.visible=true;
    age=max(0,age);
    const dir=score%2?-1:1,start=dir>0?-.78:.69;
    const burst=finished?age-pop:-1;
    const t=clamp(age/flight),land=max(0,age-flight);
    const lift=1-(1-clamp(t/.47))**2.12,fall=clamp((t-.47)/.53);
    const arc=lift*(1-.91*ease(fall)-.09*fall*fall);
    const drift=finished?1:sin(PI*t);
    if(finished){
      const up=clamp(age/pop);
      point.set(start*(1-ease(up)),.32+1.31*(1-(1-up)**2),-2.56+.088*sin(PI*up))
    }else{
      const bob=.022*exp(-land*6)*sin(land*16)+.006*sin(land*3.7);
      point.set(start+dir*1.47*(t+.045*drift),.32+1.33*arc+bob,
        -2.56+.09*drift*cos(t*4.6+score*1.73))
    }
    const squash=.155*exp(-age*14)*cos(25*age)+.078*exp(-Math.abs(age-flight)*14);
    const size=finished?1+.17*ease((age-.6)/.25):1;
    body.scale.set(size*(1+squash*.6),size*(1-squash),size*(1+squash*.45));
    body.rotation.set((point.y-1.04)*.34,-.36*point.x+.081*sin(age*4),
      dir*(-.24*drift+.09*sin(age*6.1)));
    shade.position.x=point.x;shade.position.z=point.z;
    shade.scale.setScalar(1+.38*(point.y-.32));
    shade.material.opacity=.57/(1+1.58*(point.y-.32));
    body.visible=shade.visible=burst<0;
    draw(body,age,dir,drift,burst)
  }
  reset();
  return {update,reset,point}
}
