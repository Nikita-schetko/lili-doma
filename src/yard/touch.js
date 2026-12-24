import * as T from 'three';
import {heightAt} from './terrain.js';

// Where a tongue, a paw or an arm has to go. A film says «the tongue on her left cheek»;
// here that becomes a point, seen from the feet of whoever reaches out, and the model
// bends towards it, see `aim`, `hands`, `paw`, `hug` in the models. What is still missing
// after that, the whole body moves up by. Everything is measured in the picture before
// this one, so the order in which the heroes are drawn does not matter.
const p=new T.Vector3(),q=new T.Vector3(),turned=new T.Matrix4(),R=new T.Quaternion(),S=new T.Vector3(),E=new T.Euler(),turns=new Map();
const spots={aim:['ax','ay','az'],paw:['px','py','pz'],right:['rx','ry','rz'],left:['lx','ly','lz'],hug:['gx','gy','gz']};
export function makeTouch(who){
  const moved={};
  const spot=(m,name,n)=>{const a=m&&m.points&&m.points[name];return Array.isArray(a)?a[n<0?0:n]:a||null};
  const visible=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};
  // Which part of me does the touching.
  const mine=(m,by,f)=>by==='aim'?spot(m,f.tongue>.2?'tongue':'nose',0):by==='paw'?spot(m,'paw',0):by==='right'?spot(m,'palm',0):null;
  function reach(h,o,dt){
    const s=moved[h]||(moved[h]={x:0,z:0}),me=who(h),f=o.fun;let wx=0,wz=0,pull=0;
    if(o.on&&f&&me&&me.points)for(const t of o.touch){
      if(!(t.k>0))continue;
      const he=who(t.to);
      if(!he||!he.points||!visible(he.root)){t.k=0;continue}
      if(t.at==='mid'){p.setFromMatrixPosition(me.root.matrixWorld);q.setFromMatrixPosition(he.root.matrixWorld);p.add(q).multiplyScalar(.5);p.y=Math.min(p.y,q.y)+t.dy}
      else if(t.at==='collar'){
        // Arms go round the middle of the neck.
        const a=spot(he,'neck',0),b=spot(he,'nape',0);if(!a||!b){t.k=0;continue}
        p.setFromMatrixPosition(a.matrixWorld).add(q.setFromMatrixPosition(b.matrixWorld)).multiplyScalar(.5);p.y+=t.dy
      }else{
        const at=spot(he,t.at,t.n);if(!at){t.k=0;continue}
        p.setFromMatrixPosition(at.matrixWorld);p.y+=t.dy;
        if(t.dz){const e=he.root.matrixWorld.elements;p.x+=e[8]*t.dz;p.z+=e[10]*t.dz}
      }
      // The rest of the way for the first touch, without a jump and never far.
      const tip=t===o.touch[0]&&mine(me,t.by,f);
      if(tip&&t.k>.5){q.setFromMatrixPosition(tip.matrixWorld);wx=p.x-q.x;wz=p.z-q.z;pull=1}
      p.applyMatrix4(turned.copy(me.root.matrixWorld).invert());
      if(t.by==='hands'){f.hh=p.y;f.hd=Math.max(.12,p.z);f.hands=Math.max(f.hands,0)}
      else{const k=spots[t.by];if(!k)continue;f[t.by]=t.k;f[k[0]]=p.x;f[k[1]]=p.y;f[k[2]]=p.z}
    }
    const e=1-Math.exp(-dt*(pull?9:7));
    if(pull){s.x+=wx*e;s.z+=wz*e;const l=Math.hypot(s.x,s.z);if(l>.17){s.x*=.17/l;s.z*=.17/l}}
    else{s.x-=s.x*e;s.z-=s.z*e;if(Math.abs(s.x)+Math.abs(s.z)<1e-4)s.x=s.z=0}
    o.dx+=s.x;o.dz+=s.z;return o
  }
  // Up in her arms: his place is where the girl holds him, and he turns with her.
  function carried(root,holder,k){
    const at=spot(holder,'cradle',0);
    if(!at||!(k>0)){turns.delete(root);return}
    at.updateWorldMatrix(true,false);at.matrixWorld.decompose(p,R,S);p.y-=heightAt(p.x,p.z);
    root.position.lerp(p,k);
    // He faces her and has to look the way she does: half a turn. Which way round is
    // decided once, or he would flip over in the middle.
    E.setFromQuaternion(root.quaternion,'YXZ');const x=E.x,y=E.y,z=E.z;
    E.setFromQuaternion(R,'YXZ');
    let d=E.y-y;const was=turns.has(root)?turns.get(root):Math.atan2(Math.sin(d),Math.cos(d));
    d+=2*Math.PI*Math.round((was-d)/(2*Math.PI));turns.set(root,d);
    root.rotation.set(x+(E.x-x)*k,y+d*k,z+(E.z-z)*k,'YXZ')
  }
  return {reach,carried,reset(){for(const h in moved)moved[h].x=moved[h].z=0}}
}
