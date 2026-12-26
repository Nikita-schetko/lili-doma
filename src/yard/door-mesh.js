import * as T from 'three';

// Everything of a front door is one mesh with one picture: the leaf, the signs, the mat, the
// posts and the room one looks into. So it costs one draw call, also while the leaf swings:
// the video card turns those corners that carry `part.x`. `part.y` is a light of its own, from
// 0 (a wall in the shade) to 1 (a lamp). The yard and the flat use it, see door-parts.js and
// ../home-door-parts.js.
// Behind the door it is a house of its own: `part.y` 2 says that the light of the yard does not
// reach this corner. It has `shed` instead: how much of the dusk, of the lamp on the ceiling and
// of the open lift falls on it, worked out once in ../stairs-parts.js. The leaves of the lift
// slide (`part.x` 10±1), the number over it moves along its strip (`part.x` 20).
const point=new T.Vector3(),normal=new T.Vector3(),nm=new T.Matrix3(),tint=new T.Color();
// `rects[id]` are places in the picture as {x,y,w,h}, 0…1 from its upper left corner.
export function forge(rects){
  const pos=[],nor=[],uv=[],col=[],part=[],shed=[],idx=[],none=[0,0,0];
  const at=(id,s,t)=>{const r=rects[id];return [r.x+r.w*s,1-r.y-r.h*(1-t)]};
  // Shapes made with kit.js. They take the white corner of the picture and keep their colours.
  function solid(root,leaf=0,glow=0,light=null){
    root.updateWorldMatrix(true,true);const plain=at('white',.5,.5);
    root.traverse(m=>{
      if(!m.isMesh)return;
      const {position,normal:n}=m.geometry.attributes,index=m.geometry.index,from=pos.length/3;
      nm.getNormalMatrix(m.matrixWorld);tint.copy(m.material.color);
      for(let i=0;i<position.count;i++){
        point.fromBufferAttribute(position,i).applyMatrix4(m.matrixWorld);normal.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();
        pos.push(point.x,point.y,point.z);nor.push(normal.x,normal.y,normal.z);uv.push(plain[0],plain[1]);col.push(tint.r,tint.g,tint.b);part.push(leaf,glow);shed.push(...(light?light(point,normal):none))
      }
      for(let i=0;i<(index?index.count:position.count);i++)idx.push(from+(index?index.getX(i):i))
    })
  }
  // Four corners in a loop, seen from the front counter-clockwise, the first one is lower left.
  // `tone(i)` paints a corner: a number or a colour.
  function quad(corners,id,{leaf=0,glow=0,tone=1,color=0xffffff,map=null,light=null}={}){
    const from=pos.length/3,[a,b,c]=corners,u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    normal.set(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]).normalize();tint.set(color);
    corners.forEach((p,i)=>{
      const k=typeof tone==='function'?tone(i,p):tone,[s,t]=map?map(p):[[0,0],[1,0],[1,1],[0,1]][i],q=at(id,s,t);
      pos.push(p[0],p[1],p[2]);nor.push(normal.x,normal.y,normal.z);uv.push(q[0],q[1]);col.push(tint.r*k,tint.g*k,tint.b*k);part.push(leaf,glow);shed.push(...(light?light(point.set(p[0],p[1],p[2]),normal):none))
    });
    idx.push(from,from+1,from+2,from,from+2,from+3);return from
  }
  function build(material){
    const g=new T.BufferGeometry();
    for(const [name,list,n] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['color',col,3],['part',part,2],['shed',shed,3]])g.setAttribute(name,new T.Float32BufferAttribute(list,n));
    g.setIndex(pos.length/3>65535?new T.Uint32BufferAttribute(idx,1):new T.Uint16BufferAttribute(idx,1));
    const m=new T.Mesh(g,material);m.castShadow=false;m.frustumCulled=false;return m
  }
  return {solid,quad,build,get triangles(){return idx.length/3}}
}
// `hinge` is the line the leaf turns about, `material.userData.swing.value` the angle. The same
// way the stairwell is moved: `shine` (x the lamp, y the light out of the lift, both 0…1), `slide`
// (how far the leaves of the lift are apart, in metres), `digit` (which number, from 0).
// `along` is the way to the right, seen from the front, `strip` the width of one number.
export function doorMaterial(map,hinge,{along=[1,0],strip=0}={}){
  // WebGL 1 has no mipmaps for sRGB pictures, so the shader reads the colours itself.
  map.colorSpace=T.NoColorSpace;
  const m=new T.MeshLambertMaterial({map,vertexColors:true}),swing={value:0},line={value:new T.Vector3(hinge.x,0,hinge.z)};
  const shine={value:new T.Vector2()},slide={value:0},digit={value:0};
  Object.assign(m.userData,{swing,shine,slide,digit});
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{swing,hinge:line,shine,slide,digit,along:{value:new T.Vector2(...along)},strip:{value:strip}});
    s.vertexShader=s.vertexShader
      .replace('#include <common>','#include <common>\nattribute vec2 part;attribute vec3 shed;uniform float swing,slide,digit,strip;uniform vec2 along;uniform vec3 hinge;varying float vGlow;varying vec3 vShed;')
      .replace('#include <uv_vertex>','#include <uv_vertex>\nif(part.x>15.)vMapUv.x+=digit*strip;')
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvGlow=part.y;vShed=shed;float turns=part.x>5.?0.:part.x,glides=part.x>5.&&part.x<15.?part.x-10.:0.,sw=swing*turns;mat2 about=mat2(cos(sw),-sin(sw),sin(sw),cos(sw));objectNormal.xz=about*objectNormal.xz;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.xz=hinge.xz+about*(transformed.xz-hinge.xz)+along*glides*slide;');
    s.fragmentShader=s.fragmentShader
      .replace('#include <common>','#include <common>\nvarying float vGlow;varying vec3 vShed;uniform vec2 shine;')
      .replace('#include <map_fragment>','diffuseColor.rgb*=pow(texture2D(map,vMapUv).rgb,vec3(2.2));')
      .replace('#include <opaque_fragment>','outgoingLight=vGlow>1.5?diffuseColor.rgb*(vec3(.66,.8,.94)*vShed.x+vec3(1.,.76,.46)*(vShed.y*shine.x)+vec3(1.,.83,.56)*(vShed.z*shine.y)):mix(outgoingLight,diffuseColor.rgb,vGlow);\n#include <opaque_fragment>')
  };
  m.customProgramCacheKey=()=>'door';return m
}
// A lamp shines out of an open door: soft patches without a picture, black at the rim. The
// grid is fine enough that one sees no corners. `shape(s,t)` is a point, `light(s,t)` 0…1.
export function lightPatches(list,color){
  const pos=[],col=[],idx=[],C=new T.Color(color);
  for(const {shape,light,n=8,m=6} of list){
    const from=pos.length/3;
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const s=i/n,t=j/m,k=light(s,t);pos.push(...shape(s,t));col.push(C.r*k,C.g*k,C.b*k)}
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=from+j*(n+1)+i,b=a+n+1;idx.push(a,a+1,b+1,a,b+1,b)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,fog:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending}));
  // Or three.js draws both sides one after the other.
  mesh.material.forceSinglePass=true;
  mesh.renderOrder=2;mesh.frustumCulled=false;mesh.visible=false;return mesh
}
