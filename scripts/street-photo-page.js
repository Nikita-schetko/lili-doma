// The page behind street-photo.mjs: builds our own yard without heroes and takes the
// pictures for the windows of the flat. Everything is photographed alone, from the place
// of our balcony, so that near things may later move in front of the far ones.
import * as T from 'three';
import {raiseGround,makeSky} from '../src/yard/ground.js';
import {makeHouses} from '../src/yard/houses.js';
import {makeGreenery} from '../src/yard/greenery.js';
import {makeFurniture} from '../src/yard/furniture.js';
import {makeStreet} from '../src/yard/street.js';
import {makeFrontGreenery} from '../src/yard/front-greenery.js';
import {makeKadjar} from '../src/yard/kadjar.js';
import {makeMegane} from '../src/yard/megane.js';
import {kadjar,megane,cars} from '../src/yard/front.js';
import {makeWalker} from '../src/yard/walker.js';
import {makeLili} from '../src/lili.js';
import {makeWinter} from '../src/winter.js';
import {makeGinger} from '../src/yard/ginger.js';
import {makeDog} from '../src/yard/dogs.js';
import {makePerson} from '../src/yard/people.js';
import {makePigeons} from '../src/yard/pigeons.js';
import {pigeons} from '../src/yard/layout.js';
import {plain,W,H,paintStrip} from '../src/street-frame.js';
import {whole} from '../src/yard/greenery.js';
import {pieces,cast,leaves} from './street-photo-plan.js';

const CW=2400,CH=1700,ss=2,near=.4,far=260;
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(CW,CH,false);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
document.body.appendChild(renderer.domElement);
const gl=renderer.getContext(),shotOfDepth=new T.WebGLRenderTarget(CW,CH,{minFilter:T.NearestFilter,magFilter:T.NearestFilter}),deep={value:0};
let scene,parts,air,cards;

// Every material can also tell how far away it is, see `depth`.
function teach(m){
  if(m.userData.taught)return;
  m.userData.taught=true;
  const was=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.onBeforeCompile=(s,r)=>{
    was.call(m,s,r);s.uniforms.uDeep=deep;
    s.fragmentShader='uniform float uDeep;\n'+s.fragmentShader.replace(/\}\s*$/,'if(uDeep>.5){vec3 e=fract(gl_FragCoord.z*vec3(1.,255.,65025.));e-=e.yzz*vec3(1./255.,1./255.,0.);gl_FragColor=vec4(e,1.);}\n}')
  };
  m.customProgramCacheKey=()=>key+m.uuid;m.needsUpdate=true
}
function lights(winter){
  const hemi=new T.HemisphereLight(winter?0xf4f8ff:0xfffcf7,winter?0xdfe6f5:0xd9e8c4,winter?2:1.9);
  const sun=new T.DirectionalLight(winter?0xffeedd:0xfff0dc,winter?1.6:1.93),fill=new T.DirectionalLight(0xfffaff,.8);
  sun.position.set(-54.4,36,-22.8);sun.target.position.set(-30,0,0);sun.castShadow=true;sun.shadow.mapSize.setScalar(4096);
  Object.assign(sun.shadow.camera,{left:-46,right:46,top:46,bottom:-46,near:1,far:130});sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;
  fill.position.set(12,9,20);return [hemi,sun,sun.target,fill]
}
window.build=season=>{
  const winter=season==='winter';scene=new T.Scene();air=new T.Fog(winter?0xdce9f3:0xd9eef0,38,165);scene.fog=air;
  scene.add(...lights(winter));
  const land=raiseGround(season);let ground;for(;;){const {done,value}=land.next();if(done){ground=value;break}}
  const auto=makeKadjar(season);auto.root.position.set(kadjar.x,0,kadjar.z);auto.root.rotation.y=kadjar.ry;auto.update(0,{dirt:0,snow:winter?1:0});
  // The guests' car stands there as well, nobody drives it away.
  const guests=makeMegane(season);guests.root.position.set(megane.x,0,megane.z);guests.root.rotation.y=megane.ry;guests.update(0,{snow:winter?1:0});guests.root.traverse(o=>{if(o.isMesh)o.castShadow=o.name==='Megane body'});
  const sky=makeSky(season,true);
  parts={ground:ground.root,woods:sky.root.children[1],houses:makeHouses(season).root,furniture:makeFurniture(season).root,greenery:makeGreenery(season).root,
    street:makeStreet(season).root,verge:makeFrontGreenery(season).root,kadjar:auto.root,guests:guests.root};
  for(const k in parts)scene.add(parts[k]);
  parts.woods.visible=false;
  // The far trees of the yard are cards already, see `horizon` and `beyond` there.
  cards=[];for(const [k,name] of [['greenery','Cards'],['verge','Cards-front']])for(const o of parts[k].children)if(o.renderOrder===1&&o.geometry.attributes.aux){o.name=name;cards.push(o)}
  if(cards.length!==2)throw Error('where are the far trees?');
  scene.traverse(o=>{
    if(/^traffic-/.test(o.name))o.userData.never=true;
    o.frustumCulled=false;for(const m of [].concat(o.material||[]))teach(m)
  });
  scene.updateMatrixWorld();renderer.shadowMap.needsUpdate=true;return pieces.map(p=>p.id)
};

// The lens stands level, so that upright walls stay upright. `mid` moves the picture.
function lens(p){
  const c=new T.PerspectiveCamera(),f=p.f*ss,[mx,my]=p.mid||[0,0];
  c.position.set(...p.eye);c.up.set(0,1,0);if(p.look[1]<0&&!p.look[0]&&!p.look[2])c.up.set(-1,0,0);
  c.lookAt(p.eye[0]+p.look[0],p.eye[1]+p.look[1],p.eye[2]+p.look[2]);c.updateMatrixWorld();
  const l=(mx-CW/2/f)*near,r=(mx+CW/2/f)*near,b=(my-CH/2/f)*near,t=(my+CH/2/f)*near;
  c.projectionMatrix.makePerspective(l,r,t,b,near,far);c.projectionMatrixInverse.copy(c.projectionMatrix).invert();c.updateProjectionMatrix=()=>{};
  // From a point of the yard to its pixel: (u,v,w), the pixel is u/w, v/w.
  const e=c.matrixWorldInverse.elements,F=p.f,row=i=>[e[i],e[4+i],e[8+i],e[12+i]],X=row(0),Y=row(1),Z=row(2);
  const ox=CW/2/ss-mx*F,oy=CH/2/ss+my*F;
  const m=[X.map((v,i)=>v*F-Z[i]*ox),Y.map((v,i)=>-v*F-Z[i]*oy),Z.map(v=>-v)];
  return {c,m,at:(x,y,z)=>{const q=m.map(r=>r[0]*x+r[1]*y+r[2]*z+r[3]);return [q[0]/q[2],q[1]/q[2],q[2]]}}
}
const planes=b=>[new T.Plane(new T.Vector3(1,0,0),-b[0]),new T.Plane(new T.Vector3(-1,0,0),b[1]),new T.Plane(new T.Vector3(0,1,0),-b[2]),new T.Plane(new T.Vector3(0,-1,0),b[3]),new T.Plane(new T.Vector3(0,0,1),-b[4]),new T.Plane(new T.Vector3(0,0,-1),b[5])];
function draw(p,c,back,depth){
  const seen=[];
  scene.traverse(o=>{if(o===scene)return;seen.push([o,o.visible]);if(o.userData.never||o.material&&o.material.isShaderMaterial&&!(p.ground&&o.name==='street-spots')||depth&&o.material&&(o.material.transparent||o.material.isShaderMaterial)||p.no&&p.no.test(o.name))o.visible=false});
  renderer.setClearColor(back,1);deep.value=+!!depth;
  renderer.setRenderTarget(depth?shotOfDepth:null);renderer.autoClear=false;renderer.clear();
  if(p.woods&&!depth){for(const k in parts)parts[k].visible=k==='woods';parts.woods.position.set(...p.eye);parts.woods.updateMatrixWorld();renderer.render(scene,c)}
  for(const k in parts)parts[k].visible=p.only?p.only.includes(k):k!=='woods';
  for(const b of p.boxes){renderer.clippingPlanes=planes(b);renderer.render(scene,c)}
  renderer.clippingPlanes=[];renderer.setRenderTarget(null);deep.value=0;for(const [o,v] of seen)o.visible=v
}
// Two pictures, on black and on white, tell exactly how much one sees through.
const board=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';return x};
function matte(render,x0,y0,w,h,k=ss,grow=0){
  const take=back=>{render(back);const b=board(w,h);b.drawImage(renderer.domElement,x0*k,y0*k,w*k,h*k,0,0,w,h);return b.getImageData(0,0,w,h)};
  const black=take(0),white=take(0xffffff),a=black.data,b=white.data,alpha=new Uint8ClampedArray(w*h);
  for(let i=0,j=0;i<w*h;i++,j+=4){
    const q=1-((b[j]-a[j])+(b[j+1]-a[j+1])+(b[j+2]-a[j+2]))/765;alpha[i]=q<.012?0:q>.985?255:q*255;
    if(q>.012)for(let n=0;n<3;n++)a[j+n]=a[j+n]/q;a[j+3]=255
  }
  bleed(a,alpha,w,h);
  // Walls reach a little over their edge, otherwise the sky shines through a corner.
  for(let n=0;n<grow;n++){const was=alpha.slice();for(let y=0;y<h;y++)for(let x=0;x<w;x++){let m=0;for(const [u,v] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])if(x+u>=0&&y+v>=0&&x+u<w&&y+v<h)m=Math.max(m,was[(y+v)*w+x+u]);alpha[y*w+x]=m}}
  return {rgb:black,alpha}
}
// Colours run on under the transparent rim, otherwise every edge gets a dark line.
function bleed(a,alpha,w,h){
  let done=Uint8Array.from(alpha,v=>v>90?1:0);
  for(let n=0;n<14;n++){
    const next=done.slice();
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=y*w+x;if(done[i])continue;
      let r=0,g=0,b=0,k=0;
      for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){const X=x+u,Y=y+v,q=Y*w+X;if(X<0||Y<0||X>=w||Y>=h||!done[q])continue;r+=a[q*4];g+=a[q*4+1];b+=a[q*4+2];k++}
      if(k){a[i*4]=r/k;a[i*4+1]=g/k;a[i*4+2]=b/k;next[i]=1}
    }
    done=next
  }
  let r=0,g=0,b=0,k=0;for(let i=0;i<w*h;i++)if(done[i]){r+=a[i*4];g+=a[i*4+1];b+=a[i*4+2];k++}
  if(k)for(let i=0;i<w*h;i++)if(!done[i]){a[i*4]=r/k;a[i*4+1]=g/k;a[i*4+2]=b/k}
}
function bounds(alpha,w,h,list){
  let x0=w,x1=-1,y0=h,y1=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(alpha[y*w+x]>10){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  return [x0,y0,x1+1,y1+1]
}
function photo(p){
  const l=lens(p),FW=CW/ss,FH=CH/ss;
  let x0=0,y0=0,x1=FW,y1=FH;
  const shapes=(p.quads||[]).map(q=>q.map(v=>l.at(...v)));
  if(shapes.length){
    const xs=[].concat(...shapes).map(q=>q[0]),ys=[].concat(...shapes).map(q=>q[1]);
    x0=Math.max(0,Math.floor(Math.min(...xs)-1));x1=Math.min(FW,Math.ceil(Math.max(...xs)+1));y0=Math.max(0,Math.floor(Math.min(...ys)-1));y1=Math.min(FH,Math.ceil(Math.max(...ys)+1))
  }else if(p.rect){
    // Slopes of the wished picture: left, right, bottom, top.
    const [a,b,c,d]=p.rect,[mx,my]=p.mid||[0,0],X=s=>Math.round((s-mx)*p.f+FW/2),Y=s=>Math.round((my-s)*p.f+FH/2);x0=Math.max(0,X(a));x1=Math.min(FW,X(b));y0=Math.max(0,Y(d));y1=Math.min(FH,Y(c))
  }else{
    const all=matte(back=>draw(p,l.c,back),0,0,FW,FH),[a,b,c,d]=bounds(all.alpha,FW,FH);if(c<=a)throw Error('nothing in '+p.id);x0=a;y0=b;x1=c;y1=d
  }
  const w=x1-x0,h=y1-y0,shot=matte(back=>draw(p,l.c,back),x0,y0,w,h,ss,p.quads?2:0),v=[],t=[];
  const back=(px,py,far)=>{const q=new T.Vector3((px*ss/CW)*2-1,1-(py*ss/CH)*2,.5).applyMatrix4(l.c.projectionMatrixInverse);q.multiplyScalar(far/-q.z).applyMatrix4(l.c.matrixWorld);return q};
  if(p.ground){
    // The picture lies on the ground: far and near edge of the rectangle, cut into strips.
    const e=l.c.position,on=(px,py)=>{const q=back(px,py,1).sub(e),k=(p.ground-1-e.y)/q.y;return [e.x+q.x*k,p.ground-1,e.z+q.z*k]};
    const n=p.strips||4;for(let j=0;j<=n;j++)for(const X of [x0,x1]){v.push(...on(X,y0+(y1-y0)*Math.pow(j/n,1.6)))}
    for(let j=0;j<n;j++){const a=j*2;t.push(a,a+2,a+1,a+1,a+2,a+3)}
  }else if(p.wall){
    // A backdrop: upright, square to the lens, at a distance of its own.
    for(const [X,Y] of [[x0,y1],[x1,y1],[x0,y0],[x1,y0]]){const q=back(X,Y,p.wall);v.push(q.x,q.y,q.z)}t.push(0,1,2,2,1,3)
  }else if(p.plane){
    // Upright at one distance from the houses: posts stay straight.
    const e=l.c.position;for(const [X,Y] of [[x0,y1],[x1,y1],[x0,y0],[x1,y0]]){const q=back(X,Y,1).sub(e),k=(p.plane-e.x)/q.x;v.push(p.plane,e.y+q.y*k,e.z+q.z*k)}t.push(0,1,2,2,1,3)
  }else if(p.card){
    // Always turned to the lens: steps to the side and heights at the place of the thing.
    const [mx,my]=p.mid||[0,0],far=Math.hypot(p.card[0]-p.eye[0],p.card[1]-p.eye[2]),X=x=>((x-FW/2)/p.f+mx)*far,Y=y=>p.eye[1]+((FH/2-y)/p.f+my)*far;
    for(const [x,y] of [[x0,y1],[x1,y1],[x0,y0],[x1,y0]])v.push(X(x),Y(y),0);t.push(0,1,2,2,1,3)
  }else if(shapes.length){
    for(let q of p.quads){
      // Its face looks at the lens.
      const A=new T.Vector3(...q[0]),N=new T.Vector3(...q[1]).sub(A).cross(new T.Vector3(...q[2]).sub(A));if(N.dot(l.c.position.clone().sub(A))<0)q=q.slice().reverse();
      const n=v.length/3;for(const c of q)v.push(...c);for(let i=2;i<q.length;i++)t.push(n,n+i-1,n+i)}
  }else relief(p,l,back,shot,x0,y0,w,h,v,t);
  const m=l.m.map(r=>r.slice());for(let i=0;i<4;i++){m[0][i]-=x0*m[2][i];m[1][i]-=y0*m[2][i]}
  return {id:p.id,see:p.see||0,m,v,t,w,h,shot,card:p.card,also:p.also}
}
// A net of points over the picture, each as far away as what is seen there. The clear rim must
// not sink into the ground.
function relief(p,l,back,shot,x0,y0,w,h,v,t){
  draw(p,l.c,0xffffff,true);
  const raw=new Uint8Array(w*ss*h*ss*4);renderer.readRenderTargetPixels(shotOfDepth,x0*ss,CH-(y0+h)*ss,w*ss,h*ss,raw);
  const way=new Float32Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=((h*ss-1-y*ss)*w*ss+x*ss)*4,z=raw[i]/255+raw[i+1]/65025+raw[i+2]/16581375;
    way[y*w+x]=raw[i]===255&&raw[i+1]===255?0:2*far*near/(far+near-(2*z-1)*(far-near))
  }
  const [nx,ny]=p.net||[8,6],rx=w/nx/2,ry=h/ny/2,node=new Float32Array((nx+1)*(ny+1));
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const cx=i/nx*w,cy=j/ny*h,list=[];
    for(let y=Math.max(0,Math.floor(cy-ry));y<Math.min(h,cy+ry);y++)for(let x=Math.max(0,Math.floor(cx-rx));x<Math.min(w,cx+rx);x++)if(way[y*w+x]&&shot.alpha[y*w+x]>120)list.push([Math.hypot((x-cx)/rx,(y-cy)/ry),way[y*w+x]]);
    if(!list.length)continue;
    list.sort((a,b)=>a[0]-b[0]);const best=list.slice(0,Math.max(1,Math.ceil(list.length*.12))).map(q=>q[1]).sort((a,b)=>a-b);node[j*(nx+1)+i]=best[Math.floor(best.length*.4)]
  }
  for(let n=0;n<nx+ny;n++){
    const was=node.slice();let left=0;
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const k=j*(nx+1)+i;if(was[k])continue;let s=0,c=0;
      for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const I=i+a,J=j+b;if(I<0||J<0||I>nx||J>ny)continue;const q=was[J*(nx+1)+I];if(q){s+=q;c++}}
      if(c)node[k]=s/c;else left++
    }
    if(!left)break
  }
  const id=[];
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    let any=false;for(let y=Math.floor(j/ny*h);y<Math.ceil((j+1)/ny*h)&&!any;y++)for(let x=Math.floor(i/nx*w);x<Math.ceil((i+1)/nx*w);x++)if(shot.alpha[y*w+x]>8){any=true;break}
    if(!any)continue;
    const at=(I,J)=>{const k=J*(nx+1)+I;if(id[k]===undefined){id[k]=v.length/3;const q=back(x0+I/nx*w,y0+J/ny*h,node[k]),e=l.c.position;if(q.y<-.3)q.sub(e).multiplyScalar((-.3-e.y)/q.y).add(e);v.push(q.x,q.y,q.z)}return id[k]};
    const a=at(i,j),b=at(i+1,j),c=at(i,j+1),d=at(i+1,j+1);t.push(a,c,b,b,c,d)
  }
}

// ---- The far trees: one small picture of each kind, and where they stand
function leafShot(p,winter){
  const [cx,cy,cw,ch]=whole.cells[p.id],wood=p.id==='wood',crop=p.crop||0,g=new T.BufferGeometry(),pos=[],uv=[],nor=[],col=[],aux=[],grove=new T.Scene();
  // The same corners of the atlas as in the yard, with its light and without its fog.
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
    pos.push(wood?u-.5:0,v-.5,0);aux.push(wood?0:u-.5,0);nor.push(...(wood?[-.3,.9,-.3]:[-.35,.85,-.4]));col.push(1,1,1);
    uv.push((cx+5+u*(cw-10))/whole.W,wood?(cy+50+(1-v)*(ch-62))/whole.H:(cy+4+(crop+(1-crop)*(1-v))*(ch-8))/whole.H)
  }
  for(const [n,a,s] of [['position',pos,3],['uv',uv,2],['normal',nor,3],['color',col,3],['aux',aux,2]])g.setAttribute(n,new T.BufferAttribute(new Float32Array(a),s));g.setIndex([0,1,2,0,2,3]);
  const m=new T.Mesh(g,cards[0].material),c=new T.OrthographicCamera(-.5,.5,.5,-.5,.1,40),k=wood?4:6;m.frustumCulled=false;c.position.set(0,0,12);
  const l=lights(winter);l[1].castShadow=false;grove.add(...l,m);
  return matte(back=>{renderer.setClearColor(back,1);renderer.autoClear=false;renderer.setScissorTest(false);renderer.clear();renderer.setViewport(0,CH-p.h*k,p.w*k,p.h*k);renderer.render(grove,c);renderer.setViewport(0,0,CW,CH)},0,0,p.w,p.h,k)
}
// Every card of the yard: picture and whether it is turned over, place and size in centimetres,
// tint in hundredths. The woods: a ring of upright quads, `q` tells which quarter of the picture.
function plant(){
  const trees=[],ring=[],{W:aw,H:ah,cells}=whole,c2=v=>Math.round(v*100);
  for(const o of cards){
    const a=o.geometry.attributes,at=(n,i)=>[a.position.getX(n+i),a.position.getY(n+i),a.position.getZ(n+i)];
    for(let n=0;n<a.position.count;n+=4){
      const [x,y,z]=at(n,0),u=[0,1].map(i=>a.uv.getX(n+i)*aw),top=a.uv.getY(n+2)*ah,left=Math.min(...u),turned=u[0]>u[1],w=a.aux.getX(n+1)-a.aux.getX(n);
      const id=Object.keys(cells).find(k=>{const [cx,cy,cw,ch]=cells[k];return left>=cx&&left<cx+cw&&top>=cy&&top<cy+ch});
      if(id==='wood'){
        const [x1,,z1]=at(n,1),q=u.map(v=>Math.round((v-cells.wood[0]-5)/(cells.wood[2]-10)*4));
        // Behind the houses of the south it is on their picture.
        if(z<66&&x<36)ring.push([x,z,x1,z1].map(c2).concat(q));continue
      }
      const k=leaves.findIndex(p=>p.id===id);if(k<0)throw Error('a tree like '+id+'?');
      trees.push({x,z,data:[k*2+turned,c2(x),c2(z),c2(w),c2(at(n,2)[1]-y),c2(y)].concat([0,1,2].map(i=>c2(a.color.array[n*3+i]))),far:Math.hypot(x+16.5,z+9.5)})
    }
  }
  return {trees,ring}
}

// ---- Somebody small out there: friends, a neighbour with his dog, a pigeon
const stage=new T.Scene();
function portrait(p,n){
  const f=p.f||60,w=p.w,h=p.h,c=new T.OrthographicCamera(-w/2/f,w/2/f,h/2/f,-h/2/f,.1,40),d=new T.Vector3(...(typeof p.from==='function'?p.from(n):p.from||[0,.36,1])).normalize();
  c.position.copy(d).multiplyScalar(12);c.position.y+=p.y||.6;c.lookAt(0,p.y||.6,0);
  // The picture is one part of the big canvas.
  const k=6;
  return matte(back=>{renderer.setClearColor(back,1);renderer.autoClear=false;renderer.setScissorTest(false);renderer.clear();renderer.setViewport(0,CH-h*k,w*k,h*k);renderer.render(stage,c);renderer.setViewport(0,0,CW,CH)},0,0,w,h,k)
}
function actors(season){
  const winter=season==='winter';
  while(stage.children.length)stage.remove(stage.children[0]);
  const l=lights(winter);l[1].castShadow=false;l[1].position.set(-6,9,6);l[1].target.position.set(0,0,0);stage.add(...l);
  const q={T,season,winter,makeWalker,makeLili,makeWinter,makeGinger,makeDog,makePerson,makePigeons,places:pigeons,strap},list=[];
  for(const p of cast){
    if(p.season&&p.season!==season)continue;
    const g=new T.Group(),m={};stage.add(g);
    for(let k=0;k<p.frames;k++){p.pose(k,g,m,q);list.push({id:p.id+k,w:p.w,h:p.h,f:p.f,low:+((typeof p.y==='number'?p.y:0)-p.h/2/p.f).toFixed(3),shot:portrait(p,k),actor:true})}
    stage.remove(g)
  }
  return list
}
function strap(hand,neck,color){
  const a=hand.getWorldPosition(new T.Vector3()),b=neck.getWorldPosition(new T.Vector3()),c=a.clone().lerp(b,.5);c.y-=.16;
  return new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(a,c,b),14,.014,5),new T.MeshBasicMaterial({color}))
}

// ---- One sheet for everything: a skyline, filled in several orders until one of them fits.
function pack(list){
  const pad=4,floor=H-plain,put=(line,w,h)=>{
    let best=null;
    for(let i=0;i<line.length;i++)for(const x of [line[i][0],line[i][0]+line[i][2]-w]){
      if(x<0||x+w>W)continue;let y=floor;
      for(const [a,top,n] of line)if(a<x+w&&a+n>x)y=Math.min(y,top);
      if(y-h<0)continue;if(!best||y-h>best.y||y-h===best.y&&x<best.x)best={x,y:y-h}
    }
    if(!best)return null;
    const next=[[best.x,best.y,w]];
    for(const [a,top,n] of line){if(a<best.x)next.push([a,top,Math.min(n,best.x-a)]);if(a+n>best.x+w){const l=Math.max(a,best.x+w);next.push([l,top,a+n-l])}}
    line.length=0;line.push(...next.sort((p,q)=>p[0]-q[0]));return best
  };
  // The first orders are plain, the later ones shuffle them a little more each time.
  const ranks=[q=>q.h,q=>q.w*q.h,q=>Math.max(q.w,q.h),q=>q.w,q=>q.w+q.h*2,q=>q.w+q.h];let left='',n=77;const dice=()=>(n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296;
  for(let i=0;i<900;i++){
    const line=[[0,floor,W]],key=new Map(),k=i<6?0:.15+.5*(i%7)/7;left='';for(const q of list)key.set(q,ranks[i%6](q)*(1+k*(dice()-.5)));
    for(const q of list.slice().sort((a,b)=>key.get(b)-key.get(a))){const at=put(line,q.w+2*pad,q.h+2*pad);if(!at){left=q.id;break}q.x=at.x+pad;q.y=at.y+pad}
    if(!left)return
  }
  throw Error('The sheet is full at '+left+': '+list.map(q=>q.id+' '+q.w+'x'+q.h).join(', '))
}
window.take=season=>{
  const {trees,ring}=plant(),order=pieces.map(p=>{
    if(p.ring)return {id:p.id,ring:[].concat(...ring)};
    if(!p.grow)return photo(p);
    // Every tree goes to the first grove that wants it, the farthest is drawn first.
    const mine=trees.filter(t=>!t.taken&&p.grow(t.x,t.z));mine.forEach(t=>{t.taken=true});
    return {id:p.id,trees:[].concat(...mine.sort((a,b)=>b.far-a.far).map(t=>t.data))}
  }),list=order.filter(q=>q.shot).concat(leaves.map(p=>({id:p.id,w:p.w,h:p.h,leaf:true,shot:leafShot(p,season==='winter')})),actors(season));pack(list);
  const color=board(W,H),veil=board(W,H);color.fillStyle='#b9c7b4';color.fillRect(0,0,W,H);veil.fillStyle='#000';veil.fillRect(0,0,W,H);
  paintStrip(color,veil,season==='winter');let used=plain*W;
  for(const q of list){
    used+=q.w*q.h;const {rgb,alpha}=q.shot,one=board(q.w,q.h),two=board(q.w,q.h),mask=two.createImageData(q.w,q.h);
    one.putImageData(rgb,0,0);for(let i=0;i<alpha.length;i++){mask.data[i*4]=mask.data[i*4+1]=mask.data[i*4+2]=alpha[i];mask.data[i*4+3]=255}two.putImageData(mask,0,0);
    // The rim is drawn once more a little larger, so that small copies of the sheet do not mix neighbours.
    color.drawImage(one.canvas,q.x-3,q.y-3,q.w+6,q.h+6);color.drawImage(one.canvas,q.x,q.y);
    veil.drawImage(two.canvas,q.x-3,q.y-3,q.w+6,q.h+6);veil.drawImage(two.canvas,q.x,q.y)
  }
  const report=order.filter(q=>q.trees).map(q=>q.id+' '+q.trees.length/9+' trees, ').join('')+list.map(q=>q.id+' '+q.w+'x'+q.h+(q.t?' '+q.t.length/3:'')).join(', ');
  const data=order.concat(list.filter(q=>q.actor||q.leaf)).map(q=>q.trees||q.ring?q:q.leaf?{id:q.id,leaf:1,at:[q.x,q.y,q.w,q.h]}:q.actor?{id:q.id,at:[q.x,q.y,q.w,q.h],f:q.f,low:q.low}:{id:q.id,see:q.see||undefined,card:q.card,also:q.also,at:[q.x,q.y],m:q.m.map((r,i)=>r.map((v,j)=>+(v+(i===0?q.x*q.m[2][j]:i===1?q.y*q.m[2][j]:0)).toPrecision(8))),v:q.v.map(x=>Math.round(x*100)),t:q.t,size:q.card?[q.w,q.h]:undefined});
  return {color:color.canvas.toDataURL('image/png'),veil:veil.canvas.toDataURL('image/png'),data,report,used:used/(W*H)}
};
window.ready=true;
