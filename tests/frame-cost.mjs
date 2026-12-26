// What makes a picture of the yard cheap must not change it: the places of the nodes (src/nodes.js) and the steps of games that
// rest (tick() in src/yard/games.js). Two seconds, no page.
import assert from 'node:assert/strict';
import * as T from 'three';
import {swift} from '../src/nodes.js';
import {makeGames} from '../src/yard/games.js';

let seed=7;const random=()=>(seed=seed*16807%2147483647)/2147483647,pick=l=>l[Math.floor(random()*l.length)];
// ---- A wood of nodes to which everything happens that happens in the yard. After every picture whoever is seen stands exactly
// where three itself would have put him.
{
  const scene=new T.Scene(),all=[],free=[],{some}=swift(scene),tree=o=>{let n=o;while(n.parent)n=n.parent;return n===scene},under=(o,q)=>{for(let n=o;n;n=n.parent)if(n===q)return true;return false};
  for(let i=0;i<140;i++){const o=i%9===4?new T.PerspectiveCamera():i%2?new T.Group():new T.Mesh();o.name='n'+i;(i<12?scene:pick(all.concat(scene))).add(o);all.push(o)}
  const place=o=>{const h=[];for(let n=o;n;n=n.parent)h.unshift(n);const M=new T.Matrix4(),own=new T.Matrix4();for(const n of h){if(n.matrixAutoUpdate)own.compose(n.position,n.quaternion,n.scale);else own.copy(n.matrix);M.multiply(own)}return M},v=new T.Vector3();
  const same=(o,why)=>{const a=o.matrixWorld.elements,b=place(o).elements;for(let i=0;i<16;i++)assert(Math.abs(a[i]-b[i])<1e-6*(1+Math.abs(b[i])),why+': '+o.name+' is not in its place')};
  const seen=o=>{for(let n=o;n;n=n.parent)if(!n.visible)return false;return tree(o)};
  let hidden=0,moved=0;
  for(let round=0;round<900;round++){
    for(let k=0;k<random()*5;k++){
      const o=pick(all),what=random();
      if(what<.45){o.position.set(random()*9,random()*3,random()*9);moved++}else if(what<.6)o.rotation.y=random()*6;else if(what<.65)o.scale.setScalar(.2+random());
      else if(what<.8){o.visible=!o.visible;hidden++}
      else if(what<.88){const p=pick(all);if(!under(p,o))p.add(o)}
      else if(what<.92){o.removeFromParent();free.push(o)}
      else if(what<.96&&free.length){const q=free.pop();if(!q.parent)scene.add(q)}
      else if(what<.98)o.getWorldPosition(v);
      else if(!o.isCamera){o.matrixAutoUpdate=false;o.matrix.makeTranslation(random()*4,0,random()*4);o.matrixWorldNeedsUpdate=true}
    }
    // In the middle of a picture somebody turns one of them, has him and all his limbs reckoned by three itself, and turns him
    // back: that is how a girl who hung head down without stirring was drawn standing.
    if(round%2){const o=pick(all),y=o.rotation.x;o.rotation.x=y+1+random();if(round%4===1)T.Object3D.prototype.updateMatrixWorld.call(o,true);else o.updateWorldMatrix(true,random()<.5);o.rotation.x=y}
    // The small round is for heroes, hidden or not.
    if(round%3===0){const h=scene.children.slice(0,3);some(h);for(const o of h)same(o,'hero')}
    scene.updateMatrixWorld();for(const o of all)if(seen(o))same(o,'round '+round)
  }
  assert(moved>300&&hidden>100);
  // Nobody has moved: nothing is reckoned.
  const mul=T.Matrix4.prototype.multiplyMatrices;let n=0;scene.updateMatrixWorld();T.Matrix4.prototype.multiplyMatrices=function(a,b){n++;return mul.call(this,a,b)};scene.updateMatrixWorld();T.Matrix4.prototype.multiplyMatrices=mul;assert(n<=16+2*all.filter(o=>o.isCamera).length*8,'at rest '+n+' matrices');
  console.log('ok 900 pictures of a wood that is moved, hidden and planted anew; at rest '+n+' matrices for '+all.length+' nodes')
}
// ---- The time of a game that rests is all there, only in bigger pieces; whoever is needed is asked in every step.
{
  const body=(x,z)=>({x,z,y:0,heading:0,pace:0}),girl=body(0,0),dog=body(1,0),cat=body(2,0),log={},mk=(name,more)=>[name,()=>{const q=log[name]={n:0,t:0,most:0,held:null,on:false};return Object.assign({tick(dt){q.n++;q.t+=dt;q.most=Math.max(q.most,dt)},has:b=>q.held===b,busy:()=>q.on,hear(){q.heard=true}},more)}];
  const walk={who:'girl',girl,dog,cat,tom:{out:true},me:()=>'girl',lead:()=>girl,busy:()=>false,away:()=>false,stop(){}},games=makeGames({walk,nav:null,season:'winter',random,games:[mk('here',{}),mk('far',{place:{x:60,z:0,r:15}}),mk('near',{place:{x:6,z:0,r:15}}),['rounds',()=>({})]]});
  const picture=(n,dt)=>{for(let i=0;i<n;i++)games.tick(dt,0,{x:0,z:0,more:i<n-1})},clear=()=>{for(const k in log)log[k].n=log[k].t=log[k].most=0};
  picture(1,.02);clear();for(let i=0;i<100;i++)picture(3,.0166);
  assert.equal(log.here.n,100,'once for a picture');assert(Math.abs(log.here.t-4.98)<1e-6,'no time is lost');assert(log.here.most<.051);
  assert(log.far.n>=25&&log.far.n<=52&&log.far.most<.2&&Math.abs(log.far.t-4.98)<.2,'far away, in bigger steps '+JSON.stringify(log.far));assert.equal(log.near.n,100);
  // One of them has the dog now: from the next picture on every step is his.
  log.here.held=dog;picture(3,.0166);clear();for(let i=0;i<20;i++)picture(3,.0166);assert.equal(log.here.n,60,'every step for whoever has somebody');assert.equal(log.near.n,20);log.here.held=null;
  log.near.on=true;picture(3,.0166);clear();picture(3,.0166);assert.equal(log.near.n,3,'and for whoever is busy');log.near.on=false;
  // Somebody comes near, or a word from another screen: it is awake.
  picture(1,.02);girl.x=52;for(let i=0;i<14;i++)picture(1,.02);clear();for(let i=0;i<10;i++)picture(1,.02);assert.equal(log.far.n,10,'awake as soon as somebody is there');
  girl.x=0;for(let i=0;i<20;i++)picture(1,.02);games.hear('dog',[0,1]);clear();picture(3,.0166);assert.equal(log.here.n,3,'a word wakes it');
  // Without the word `more`, as in all the other tests, every step counts.
  clear();for(let i=0;i<50;i++)games.tick(.025,0,null);assert.equal(log.here.n,50);
  console.log('ok a game that rests loses no time, and wakes at once')
}
