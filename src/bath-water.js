import * as T from 'three';
import {plane,seed,texture} from './kit.js';

// Lay a thin film over the actual floor of the tub. The curved enamel
// clips the edges. One texture sample per layer on older WebGL devices.
function foamMap(){
  const rand=seed(1021);
  const map=texture(256,256,c=>{
    c.fillStyle='#000';c.fillRect(0,0,256,256);
    for(let i=0;i<550;i++){
      const x=rand()*256,y=rand()*256,r=3+rand()*24;
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,'rgba(255,0,0,.34)');g.addColorStop(1,'rgba(255,0,0,0)');
      for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
        const a=x+u*256,b=y+v*256;
        if(a+r<0||a-r>256||b+r<0||b-r>256)continue;
        c.save();c.translate(u*256,v*256);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()
      }
    }
    c.globalCompositeOperation='lighter';
    for(let i=0;i<1640;i++){
      const x=rand()*256,y=rand()*256,r=.45+Math.pow(rand(),3)*4.1;
      c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.strokeStyle='rgba(0,164,115,.65)';c.lineWidth=.91;c.stroke();
      c.fillStyle='rgba(0,38,68,.48)';c.fill();
      c.beginPath();c.arc(x,y,r,3.36,4.6);c.strokeStyle='rgb(0,120,230)';c.stroke()
    }
  });
  map.colorSpace=T.NoColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=1;
  return map
}

export function makeShallows(g){
  const impact=new T.Vector3(),foam=foamMap();
  const uniforms={clock:{value:0},impact:{value:impact},foam:{value:foam},wet:{value:0},murk:{value:new T.Vector4(0,0,0,0)}};
  const water=plane(g,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms,
    vertexShader:`varying vec2 p;
      void main(){
        vec4 point=modelMatrix*vec4(position,1.);
        p=point.xz;
        gl_Position=projectionMatrix*viewMatrix*point;
      }`,
    fragmentShader:`varying vec2 p;
      uniform float clock,wet;
      uniform vec4 murk;
      uniform vec3 impact;
      uniform sampler2D foam;
      void main(){
        vec2 uv=p-vec2(2.648,3.597);
        float t=clock;
        float d=length(p-impact.xy);
        float edge=smoothstep(.13,.214,abs(uv.y))+.7*smoothstep(.51,.71,abs(uv.x));
        float plume=impact.z*(1.-smoothstep(.022,.344,d));
        float crest=sin(d*113.-t*15.4);
        vec2 drift=vec2(sin(uv.y*24.-t*.53),cos(uv.x*23.+t*.63))*.0039;
        vec2 q=uv+drift+(p-impact.xy)*(.12*plume*crest);
        vec3 m=texture2D(foam,q*2.3+vec2(.016*t,.004*t)).rgb;
        float pool=texture2D(foam,uv*1.1+drift*1.7+vec2(.015*t,0.)).r;
        float froth=smoothstep(.48,.74,.5*pool+.43*m.r+.11*edge+.26*plume+.15*wet);
        float lace=froth*(.64*m.g+.38*m.b+.32);
        float glint=pow(max(0.,.5+.5*crest),8.)*plume;
        float beam=pow(.5+.5*sin(uv.x*18.+uv.y*25.+pool+1.5*m.r+.34*t),13.);
        vec3 tint=mix(vec3(.57,.81,.85),vec3(.90,.98,1.),.46*pool+.4*beam);
        tint=mix(tint,vec3(.99,1.,1.),clamp(lace+glint,0.,1.));
        // What comes off a dirty paw: a brown cloud under it that drifts along the tub to the drain.
        float cloud=0.;
        if(murk.w>.003){
          float along=1.-smoothstep(.04,.50,length((p-impact.xy-vec2(-.10,0.))*vec2(.62,1.15))+.10*pool+.03*sin(uv.x*31.-t*2.1));
          cloud=clamp(murk.w*(1.5*along+.45*smoothstep(.20,.62,pool)),0.,.95);
          tint=mix(tint,murk.rgb*(.82+.30*pool+.35*beam),cloud*(1.-.35*clamp(lace,0.,1.)));
        }
        gl_FragColor=vec4(tint,max(cloud*.86,min(.95,.115+.045*edge+.1*beam+.53*lace+.51*glint+.065*plume)));
      }`
  }),2.648,.249,3.597,1.53,.475,0,-Math.PI/2);
  water.renderOrder=2;
  // Low, irregular patches of real bubbles catch the light above the film.
  const rand=seed(492),geo=new T.BufferGeometry();
  const pts=[],size=[];
  for(const [x,z] of [[2.94,3.725],[2.575,3.405],[2.12,3.68],[2.004,3.54],[2.78,3.44],[2.344,3.596]]){
    for(let i=0;i<52;i++){
      const a=rand()*6.283,r=rand(),x0=x+.134*r*Math.cos(a),z0=z+.058*r*Math.sin(a);
      const radius=.002+rand()**2*.011;
      pts.push(x0,.248+.35*radius+rand()*.009*(1-r),z0);size.push(radius)
    }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('radius',new T.Float32BufferAttribute(size,1));
  const bubbles=new T.Points(geo,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
    vertexShader:`uniform float clock;attribute float radius;
    void main(){
      vec4 v=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*v;
      gl_PointSize=clamp((.97+.082*sin(clock*2.+position.x*41.))*radius*735.*projectionMatrix[1][1]/-v.z,1.5,23.);
    }`,
    fragmentShader:`void main(){
      vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);
      if(d>1.)discard;
      float rim=smoothstep(.38,.93,d);
      float shine=1.-smoothstep(.02,.27,length(q+vec2(.31,.44)));
      gl_FragColor=vec4(mix(vec3(.72,.90,.98),vec3(1.),.83*rim+shine+.24-q.y*.12),.25+.57*rim+.63*shine);
    }`}));
  bubbles.renderOrder=4;g.add(bubbles);
  return (w,point,power)=>{
    uniforms.clock.value=w.time%600;
    uniforms.wet.value=smoothStep(w.time*.38);
    // `w.mud`, see home-mud.js: it comes at once and takes its time to run off.
    const m=uniforms.murk.value,k=w.mud||0;
    if(k>0||m.w>0){m.x=w.slush?.47:.53;m.y=w.slush?.45:.33;m.z=w.slush?.44:.17;m.w+=(k-m.w)*(1-Math.exp(-w.dt*(k>m.w?7:1.35)));if(k===0&&m.w<.004)m.w=0}
    if(power>.02)impact.set(point.x,point.z,power);
    else impact.z*=Math.exp(-w.dt*6)
  }
}
const smoothStep=x=>Math.min(x,1)**2*(3-2*Math.min(x,1));
