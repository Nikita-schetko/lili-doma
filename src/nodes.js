// A yard has some 750 nodes, and three reckons the place of every one of them twice a frame, also of those that
// stand still or that nobody sees. swift(scene) goes round it more cleverly: a hidden branch is left out, and a
// node that is where it was keeps its matrix. Nothing else changes: whoever comes back, gets another parent or is
// moved by a parent is reckoned anew in the first round that sees him.
// It gives back a second, small round: `some([roots])` reckons only these children of the scene, seen or not. For
// the heroes, whose hands and noses are asked for in the middle of a frame.
import {Object3D} from 'three';
const usual=Object3D.prototype.updateMatrixWorld;
// All that is asked of a node in every round, side by side in one kind of object: meshes, groups and bones differ, and
// that alone made the round twice as slow. `n`: the last round that has seen it. Whoever was hidden or out of the
// scene missed one, and his parent may have moved meanwhile.
class Place{
  constructor(o){
    this.o=o;this.p=o.position;this.r=o.quaternion;this.s=o.scale;this.list=o.children;
    // Cameras and skins have a way of their own.
    this.own=o.updateMatrixWorld!==usual;this.above=null;this.n=-1;
    this.x=NaN;this.y=0;this.z=0;this.a=0;this.b=0;this.c=0;this.d=0;this.u=0;this.v=0;this.w=0
  }
}
const placeOf=o=>o.spot||(o.spot=new Place(o));
export function swift(scene){
  let round=0,last=0;
  function look(q,above,force){
    const {o,p,r,s}=q;
    if(q.n!==last||q.above!==above){force=true;q.above=above}
    q.n=round;
    if(q.own){o.updateMatrixWorld(force);return}
    if(!o.matrixAutoUpdate){if(o.matrixWorldNeedsUpdate)force=true}
    else if(p.x!==q.x||p.y!==q.y||p.z!==q.z||r._x!==q.a||r._y!==q.b||r._z!==q.c||r._w!==q.d||s.x!==q.u||s.y!==q.v||s.z!==q.w){
      q.x=p.x;q.y=p.y;q.z=p.z;q.a=r._x;q.b=r._y;q.c=r._z;q.d=r._w;q.u=s.x;q.v=s.y;q.w=s.z;o.updateMatrix();force=true
    }
    // The mark of three alone says nothing here: getWorldPosition() of any hand leaves it on everybody up to the scene.
    if(force){
      if(above)o.matrixWorld.multiplyMatrices(above.o.matrixWorld,o.matrix);else o.matrixWorld.copy(o.matrix);
      o.matrixWorldNeedsUpdate=false
    }
    const list=q.list;
    for(let i=0,l=list.length;i<l;i++){const c=list[i];if(c.visible)look(c.spot||placeOf(c),q,force)}
  }
  const root=placeOf(scene);root.own=false;
  scene.updateMatrixWorld=function(force){last=round++;look(root,null,!!force)};
  return {some(list){last=round;for(const o of list)if(o&&o.parent===scene)look(placeOf(o),root,false)}}
}
