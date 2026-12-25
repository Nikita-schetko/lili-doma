import * as T from 'three';

// Whoever comes between the lens and my hero melts away in a moment and comes back as softly.
// The strength is a constant of the blending, not of the shader: nothing is compiled anew, and a
// body that nobody has to look through costs nothing.
const smooth=x=>x*x*(3-2*x);
export function makeFade(){
  const all=new Map();
  function dress(g,k){
    if(!g.list){
      g.list=[];const met=new Set();
      g.root.traverse(o=>{for(const m of [].concat(o.material||[]))if(!met.has(m)&&!m.transparent){met.add(m);g.list.push([m,m.blending,m.blendSrc,m.blendDst,m.blendAlpha,m.forceSinglePass])}})
    }
    for(const [m] of g.list){m.transparent=m.forceSinglePass=true;m.blending=T.CustomBlending;m.blendSrc=T.ConstantAlphaFactor;m.blendDst=T.OneMinusConstantAlphaFactor;m.blendAlpha=k}
  }
  function bare(g){
    if(g.list)for(const [m,a,b,c,d,e] of g.list){m.transparent=false;m.blending=a;m.blendSrc=b;m.blendDst=c;m.blendAlpha=d;m.forceSinglePass=e}
    g.list=null
  }
  // One step for one body; `seen`: is it to be there? Gives how much of it is left.
  function step(root,seen,dt,cut=false){
    let g=all.get(root);
    if(!g){if(seen)return 1;all.set(root,g={root,k:1,list:null})}
    g.k=cut?+seen:Math.min(1,Math.max(0,g.k+(seen?dt/.24:-dt/.17)));
    if(g.k>=1){bare(g);all.delete(root);return 1}
    // Quite gone it is not drawn at all, and its paint is as ever for whoever looks elsewhere.
    if(g.k<=0){bare(g);root.visible=false;return 0}
    dress(g,smooth(g.k));return g.k
  }
  // He is thin air for a while, `k` of him is left: the ninja who does not move, see play/cats.js.
  const thin=new Map();
  function haunt(root,k){
    let g=thin.get(root);
    if(k>=1){if(g){bare(g);thin.delete(root)}return}
    if(all.has(root))return;if(!g)thin.set(root,g={root,k:1,list:null});dress(g,k)
  }
  function reset(){all.forEach(bare);all.clear();thin.forEach(bare);thin.clear()}
  return {step,reset,haunt,gone:root=>all.has(root)&&all.get(root).k<=0}
}
