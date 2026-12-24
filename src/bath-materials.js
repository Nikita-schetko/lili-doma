import * as T from 'three';
import {texture,seed} from './kit.js';

const {PI,exp,sin,cos,abs,min,max}=Math;
const sq=x=>x*x;

// Six by three medallions per tile, with another row offset by half a
// repeat. The four concave arcs expose lenses of the grained underglaze.
function tile(c,w){
  const rand=seed(119),quarter=PI/2;
  c.fillStyle='#9b846e';c.fillRect(0,0,w,w/2);
  for(let i=0;i<2700;i++){
    c.fillStyle=i%2?'#68543e32':'#fff7e747';
    c.fillRect(w*rand()-27,w/2*rand(),3+rand()*45,.3+rand())
  }
  c.save();c.scale(w/768,w/768);
  const radius=51.6,beta=PI/4-Math.acos(32*Math.SQRT2/radius);
  for(let row=0;row<=6;row++)for(let col=0;col<=6;col++){
    c.save();c.translate(col*128+(row%2)*64,row*64);
    c.fillStyle='#e2dacf';c.fillRect(56,-8,16,16);
    c.beginPath();
    for(let k=0;k<4;k++){
      c.arc(0,0,radius,-beta,beta);
      c.arc(64,64,radius,3*quarter-beta,PI+beta,true);
      c.rotate(quarter)
    }
    c.closePath();c.fill();
    // Four fleurons, each ending in a small point with a rounded shoulder.
    c.beginPath();c.moveTo(0,-39);
    for(let k=0;k<4;k++){
      c.bezierCurveTo(3,-39,4,-33,6,-30);
      c.quadraticCurveTo(15,-32,11,-26);
      c.bezierCurveTo(1,-15,12,-3,24,-10);
      c.quadraticCurveTo(32,-17,30,-6);
      c.bezierCurveTo(33,-4,39,-3,39,0);
      c.rotate(quarter)
    }
    c.closePath();c.fillStyle='#b5a18d';c.fill();
    c.fillStyle='#e9e2d7';c.beginPath();c.arc(0,0,8,0,2*PI);c.fill();
    c.restore()
  }
  c.restore();
  for(let i=0;i<8200;i++){
    c.fillStyle=i%3?'#fffcf424':'#63453113';
    c.fillRect(w*rand(),w/2*rand(),.5+2*rand(),.5+rand())
  }
}

function oak(c,w,h){
  const rand=seed(23);
  c.fillStyle='#b19a82';c.fillRect(0,0,w,h);
  for(let i=0;i<1350;i++){
    const x=w*rand()-80,y=h*rand(),length=30+rand()*w*.65;
    const bend=1.8*sin(y*.14)+1.6*sin(y*.077);
    c.strokeStyle=i%3?'#fff3dc25':'#60473235';
    c.lineWidth=i<105?.9+rand()*5:.3+rand()*.85;
    c.beginPath();c.moveTo(x,y);
    c.bezierCurveTo(x+length*.25,y+bend,x+length*.58,y-bend,x+length,y+.2);c.stroke()
  }
}

function panelMap(draw){
  const map=texture(512,256,(c,w,h)=>{
    draw(c,w,h);
    // Narrow warm grout with a diffuse highlight on the glazed edge.
    c.fillStyle='#766653aa';c.fillRect(0,0,w,1.6);c.fillRect(0,0,1.6,h);
    c.fillStyle='#fff8e474';c.fillRect(2,2,w,1);c.fillRect(2,2,1,h)
  });
  map.wrapS=map.wrapT=T.RepeatWrapping;
  return map
}

// The wall, reveal and return meet at mitred edges. Bake the soft contact
// shading into a sparse grid so the tile and oak need just two draw calls.
export function bathWalls(g){
  function surface(map,segments,width=.60){
    const pos=[],uv=[],rgb=[],idx=[];
    const heights=[0,.13,.27,.518,.565,.574,.587,.617,.658,.728,.77,.816,.87,
      .916,.965,1.15,1.6,1.85,1.91,1.97,2.35,2.66,2.76,2.81,2.85];
    for(const [x0,z0,x1,z1,offset,cols,shadow] of segments){
      const start=pos.length/3,length=Math.hypot(x1-x0,z1-z0);
      for(let j=0;j<heights.length;j++)for(let i=0;i<=cols;i++){
        const y=heights[j],u=i/cols,x=x0+(x1-x0)*u,z=z0+(z1-z0)*u;
        const t=1-.18*exp(-y*6)-.104*exp((y-2.81)*13)-shadow(x,y,z);
        pos.push(x,y,z);uv.push((offset+u*length)/width,(y-.54)*2/width);
        rgb.push(t,t*.993,t*.983);
        if(j&&i){
          const b=start+j*(cols+1)+i,a=b-cols-2;
          idx.push(a,a+1,b,a,b,b-1)
        }
      }
    }
    const geo=new T.BufferGeometry();
    for(const [key,items,size] of [['position',pos,3],['uv',uv,2],['color',rgb,3]])
      geo.setAttribute(key,new T.Float32BufferAttribute(items,size));
    geo.setIndex(idx);
    g.add(new T.Mesh(geo,new T.MeshBasicMaterial({map,vertexColors:true})))
  }
  const lip=y=>.18*exp(-abs(y-.573)*24);
  const edge=x=>.17*exp(-abs(x)*17);
  surface(panelMap(tile),[[-1.14,-1.063,.833,-1.063,-1.673,58,(x,y)=>
    lip(y)+edge(x+1.14)+edge(.833-x)+.24*exp(-sq((x-.753)/.085)-sq((y-.66)/.16))+
    .21*exp(-sq((x-.576)/.126)-sq((y-.763)/.066))+
    (y>.76&&y<2.1?.12*exp(-sq((x-.568)/.045)):0)]],.678);
  surface(panelMap(oak),[
    [.833,-1.063,.833,-.25,.395,26,(_,y,z)=>lip(y)+edge(z+1.063)+
      .23*exp(-sq((z+.925)/.148)-sq((y-.654)/.142))],
    [.833,-.25,1.138,-.25,0,8,(x,y)=>edge(1.138-x)+.08*exp(-sq((y-.55)/.125))],
    [1.138,-.25,1.138,1.066,.305,16,(_,y,z)=>edge(z+.25)+edge(1.066-z)+
      .17*exp(-sq((z-.35)/.44)-sq((y-.81)/.28))]
  ])
}

// A tileable relief map for the tiny beads of water clinging to the inside.
// Red is transmitted light, green the specular cap. No particles or timers.
function beads(){
  const n=256,bytes=new Uint8Array(n*n*4),rand=seed(643);
  for(let i=0;i<bytes.length;i+=4)bytes[i]=128;
  for(let i=0;i<610;i++){
    const x=n*rand(),y=n*rand(),r=.63+3.16*rand()**3,t=r*(1+rand()*.32);
    for(let a=Math.floor(x-r);a<=x+r;a++)for(let b=Math.floor(y-t);b<=y+t;b++){
      const u=(a-x)/r,v=(b-y)/t,d=u*u+v*v;
      if(d>1)continue;
      const p=4*((a&255)+n*(b&255)),w=min(1,5*(1-d));
      bytes[p]=128-w*(27*v+33*d-6);
      bytes[p+1]=w*255*exp(-12*(sq(u+.31)+sq(v-.41)))
    }
  }
  const map=new T.DataTexture(bytes,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map
}

// Wide ceiling reflections and a narrow edge light in the polished acrylic.
// Keep contrast local and independent of the hard sunlight outside the room.
export function bathEnamel(){
  return new T.ShaderMaterial({
    uniforms:{drops:{value:beads()}},vertexColors:true,
    vertexShader:`
      varying vec3 tone,eye,norm;
      varying vec2 st;
      varying float wet;
      attribute float damp;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        eye=-p.xyz;norm=normalMatrix*normal;st=uv;wet=damp;
        float light=.82+.085*normal.y-.045*normal.x+.035*normal.z;
        tone=color*light;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D drops;
      varying vec3 tone,eye,norm;
      varying vec2 st;
      varying float wet;
      void main(){
        vec3 n=normalize(norm),v=normalize(eye);
        vec3 r=reflect(-v,n);
        vec2 b=texture2D(drops,st).rg;
        float soft=smoothstep(.74,1.,dot(r,vec3(-.45,.74,.5)));
        float gleam=smoothstep(.948,1.,dot(r,vec3(.66,.32,.68)));
        float edge=1.-clamp(dot(n,v),0.,1.);
        vec3 c=tone+vec3(.11,.10,.095)*soft+.17*gleam+.105*edge*edge;
        c+=wet*((b.r-.502)*1.26+b.g*.37);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  })
}

// Fine woven loops, a bound edge and two narrow pairs of oat-coloured stripes.
export function wovenMat(){
  const map=texture(512,256,(c,w,h)=>{
    const rand=seed(683);
    c.fillStyle='#bcb4a6';c.fillRect(0,0,w,h);
    for(const y of [17,31,220,234]){
      c.fillStyle='#ece2cd';c.fillRect(0,y,w,5);
      c.fillStyle='#897769';c.fillRect(0,y+6,w,1)
    }
    for(let y=0;y<h;y+=4){
      c.fillStyle='#60463822';c.fillRect(0,y,w,1.5);
      c.fillStyle='#fffce333';c.fillRect(0,y+2,w,1)
    }
    for(let i=0;i<18500;i++){
      c.fillStyle=i%2?'#fff6e33b':'#53351f20';c.fillRect(rand()*w,rand()*h,1,3*rand())
    }
    c.strokeStyle='#77635385';c.lineWidth=1.8;c.strokeRect(6,6,w-12,h-12);
    c.strokeStyle='#fff1cc94';c.setLineDash([3,2]);c.strokeRect(8,8,w-16,h-16)
  });
  return new T.MeshLambertMaterial({map})
}
