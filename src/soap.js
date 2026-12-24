import * as T from 'three';
import {ball,group,bake,seed} from './kit.js';

const {sin,cos,PI}=Math;
const clamp=x=>Math.min(1,Math.max(x,0));
const ease=x=>clamp(x)**2*(3-2*clamp(x));

// One draw for the cap and one for all travelling bubbles, twinkles and
// little hearts. All positions are in the same 3D bath as the nozzle.
export function makeSoap(root,dog){
  const head=dog.root.getObjectByName('Head');
  const cap=group(head,0,.086,-.02),rand=seed(742);
  const shades=[0xf8fcff,0xe0f4f9,0xfffaf1,0xd0eef6];
  for(let i=0;i<65;i++){
    const phase=i*2.39996,r=.111*Math.sqrt(i/65),x=cos(phase)*r,z=sin(phase)*r;
    const h=.089-.088*(r/.111)**1.2;
    const size=(.017+.016*rand())*(1.15-r*2.6);
    ball(cap,shades[i%4],x,h+rand()*.009,z*.882,size,size*.94,size);
    if(i%4===1)ball(cap,0xffffff,x+.016,h+.019,z*.882,.009)
  }
  const mesh=bake(cap,new T.MeshPhongMaterial({vertexColors:true,shininess:58,specular:0x95b7c9}));
  mesh.castShadow=false;
  const pos=new Float32Array(42*3),info=new Float32Array(42*3),geo=new T.BufferGeometry();
  for(const [key,values] of [['position',pos],['props',info]]){
    geo.setAttribute(key,new T.BufferAttribute(values,3).setUsage(T.DynamicDrawUsage))
  }
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`attribute vec3 props;varying vec2 kind;
    void main(){
      kind=props.yz;vec4 p=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*p;gl_PointSize=clamp(props.x*700.*projectionMatrix[1][1]/-p.z,2.,122.);
    }`,
    fragmentShader:`varying vec2 kind;
    void main(){
      vec2 p=2.*gl_PointCoord-1.;float r=length(p);float f=kind.y;
      if(r>1.)discard;
      if(kind.x<.5){
        float rim=smoothstep(.63,.99,r),shine=1.-smoothstep(.08,.164,length(p+vec2(.34,.49)));
        float band=(1.-smoothstep(.025,.10,abs(r-.79)))*smoothstep(.15,.69,-p.y);
        vec3 color=mix(vec3(.54,.88,1.),vec3(1.,.73,.89),.5+.5*cos(6.*p.y+2.*p.x));
        gl_FragColor=vec4(mix(color,vec3(1.),max(max(shine,band),rim*.68)),(.118+.77*rim+shine+.7*band)*f);
      }else if(kind.x<1.5){
        vec2 a=abs(p);float d=pow(a.x,.58)+pow(a.y,.58);
        gl_FragColor=vec4(1.,1.-r*.14,1.-r*.64,f*(1.-smoothstep(.77,1.,d)));
      }else{
        p.y=-p.y+.225-.48*sqrt(abs(p.x));p.x*=1.07;
        float alpha=1.-smoothstep(.708,.781,length(p));
        vec3 col=mix(vec3(.99,.29,.39),vec3(1.,.72,.69),smoothstep(-.4,.8,-p.y));
        float hi=1.-smoothstep(.03,.14,length(p+vec2(.30,.425)));
        gl_FragColor=vec4(mix(col,vec3(1.),hi),alpha*f);
      }
    }`
  });
  const bubbles=new T.Points(geo,mat),crown=new T.Vector3();
  bubbles.frustumCulled=false;bubbles.renderOrder=7;root.add(bubbles);
  const origin=new T.Vector3(1.76,.785,3.804);
  return w=>{
    cap.visible=false;
    if(!w)return;
    const {time:t,dry,soap:age}=w;
    let n=0;
    const stamp=(x,y,z,r,k,a=1)=>{
      if(a<=0||r<=.001||n>=42)return;
      geo.attributes.position.setXYZ(n,x,y,z);geo.attributes.props.setXYZ(n,r,k,a);n++
    };
    crown.set(0,.142,-.012).applyMatrix4(head.matrixWorld);
    if(age<6&&!dry){
      const f=ease((age-.28)*2.8)*ease((5.9-age)*2.8);
      cap.visible=f>0;
      cap.scale.setScalar(f*(1+.045*sin(6*age)));
      for(let i=0;i<17;i++){
        const q=clamp((age-.029*i)*1.89);
        const a=i*2.39996;
        const h=sin(q*PI);
        if(q>0&&q<1)stamp(origin.x+(crown.x-origin.x)*q+.055*cos(a)*h,
          origin.y+(crown.y-origin.y)*q+(.20+.036*(i%3))*h,
          origin.z+(crown.z-origin.z)*q+.07*sin(a)*h,.015+.007*(i%4),0,Math.min(1,h*3))
      }
      for(let i=0;i<12;i++){
        const life=age-.42-i*.089;
        if(life<0)continue;
        const a=i*2.4,u=life/3.8;
        const opacity=ease(life*2.3)*ease(5-5*u);
        stamp(crown.x+(.15+.28*u)*cos(a)+.036*sin(3*life+a),
          crown.y+.035+u*.35+.04*sin(a*3+t),
          crown.z+.148*sin(a)-.08,.021+.011*(i%4),0,opacity)
      }
    }else if(!dry&&w.mask!==15){
      // A glint on the pump hints that it is touchable.
      const k=(t+1.3)%3.5;
      if(k<1)stamp(origin.x,.793+.015*sin(k*PI),3.76,.039*sin(k*PI),1)
    }
    if(w.paw>=0&&w.rinse>.76){
      const tip=w.tips[w.paw],u=(w.rinse-.76)/.66;
      for(let i=0;i<6;i++)stamp(tip.x+cos(i*2.4)*(.06+.072*u),tip.y+.02+u*(.1+.05*(i%2)),tip.z+sin(i*2.4)*.081-.024,.029*sin(u*PI),1)
    }
    if(dry>1.91){
      for(let i=0;i<8;i++){
        const u=clamp((dry-1.91-i*.068)*1.41),k=i%2?1:-1;
        const r=sin(PI*u);
        stamp(crown.x+k*(.22+u*.073),crown.y-.026+.21*u,crown.z+k*.137,
         r*(i%3===0?.057:.027),i%3===0?2:1)
      }
    }
    bubbles.visible=n>0;
    if(n){
      geo.setDrawRange(0,n);
      geo.attributes.position.needsUpdate=geo.attributes.props.needsUpdate=true
    }
  }
}
