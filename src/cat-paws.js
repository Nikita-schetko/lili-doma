import * as T from 'three';

// Dirty paws of a cat, for the yard and the flat alike, see yard/play/wash.js. No new mesh and no new draw: the colours of
// his own legs are mixed with mud, from the pads upwards, as high as the level says. Clean he is what he was. Lili has a
// coat of her own for that, see paw-mud.js.
const {abs,max,min,sin}=Math,smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};
// From which level on: the pads, the paw, the wrist, up to the elbow. [at the lower end, at the upper end]
const from={Paw:[.10,.24],Hock:[.26,.44],Forearm:[.46,1.04],Shin:[.46,1.04]};
const known=new Map();
function look(root){
  const list=[];
  root.traverse(o=>{
    const f=o.isMesh&&from[o.name],g=f&&o.geometry,c=g&&g.attributes.color,p=c&&g.attributes.position;if(!c||list.some(q=>q.c===c))return;
    let y0=1e9,y1=-1e9;for(let i=0;i<p.count;i++){y0=min(y0,p.getY(i));y1=max(y1,p.getY(i))}
    // The four corners of a lock go together, that makes the edge ragged.
    const at=new Float32Array(p.count),n=g.attributes.uv;for(let i=0;i<p.count;i++){const lock=n&&n.getX(i)>=0&&n.getY(i)>=.62,k=lock?i-i%4:i,u=(p.getY(min(k,p.count-1))-y0)/(y1-y0||1);at[i]=f[0]+(f[1]-f[0])*u+.05*sin(k*12.9898)*(lock?1:.4)}
    list.push({c,at,was:c.array.slice(0)})
  });
  return {list,level:0,winter:null}
}
const tone=new T.Color(),dry=new T.Color();
export function paintPaws(cat,level,winter){
  const root=cat&&cat.root;if(!root)return;let k=known.get(root);if(!k){if(level<.05)return;known.set(root,k=look(root))}
  if(level<.05)level=0;if(abs(level-k.level)<.03&&(level>0||!k.level)&&k.winter===winter)return;
  k.level=level;k.winter=winter;tone.setHex(winter?0x594a42:0x5c3d28);dry.setHex(winter?0x9a8c84:0x94704c);
  for(const {c,at,was} of k.list){
    const a=c.array,n=c.itemSize;
    for(let i=0;i<at.length;i++){
      const d=level-at[i],j=i*n,m=.93*smooth(d/.07+.3),w=smooth(d/.16),s=.75+.25*min(1,was[j]);
      a[j]=was[j]+((dry.r+(tone.r-dry.r)*w)*s-was[j])*m;a[j+1]=was[j+1]+((dry.g+(tone.g-dry.g)*w)*s-was[j+1])*m;a[j+2]=was[j+2]+((dry.b+(tone.b-dry.b)*w)*s-was[j+2])*m
    }
    c.needsUpdate=true
  }
}
