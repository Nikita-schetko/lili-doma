import {site,blocks as fixed,rounds as posts,floorY} from './layout.js';

// Walking around the yard. The interface matches ../navigation.js, with two
// differences: the ground is bounded by `site`, and trunks are round.
const step=.3,margin=.305,radius=.252;
const cols=Math.floor((site.x1-site.x0)/step)+1,rows=Math.floor((site.z1-site.z0)/step)+1,size=cols*rows;

export function yardNavigation(blocks=fixed,rounds=posts){
  // Two hundred shapes are too many to ask on every step of a search, so each
  // square of the ground knows its own neighbours, as far as `wide` around.
  const cell=2,wide=.62,across=Math.ceil((site.x1-site.x0)/cell),near=[];
  const register=(list,s,x0,x1,z0,z1)=>{
    for(let j=Math.floor((z0-wide-site.z0)/cell);j<=(z1+wide-site.z0)/cell;j++)
      for(let i=Math.floor((x0-wide-site.x0)/cell);i<=(x1+wide-site.x0)/cell;i++)
        if(i>=0&&j>=0&&i<across){const k=j*across+i;(near[k]||(near[k]={blocks:[],rounds:[]}))[list].push(s)}
  };
  for(const b of blocks)register('blocks',b,b.x0,b.x1,b.z0,b.z1);
  for(const c of rounds)register('rounds',c,c.x-c.r,c.x+c.r,c.z-c.r,c.z+c.r);
  const all={blocks,rounds},none={blocks:[],rounds:[]};
  function valid(x,z,R=radius){
    if(!(x>=site.x0+R&&x<=site.x1-R&&z>=site.z0+R&&z<=site.z1-R))return false;
    const here=R>wide?all:near[Math.floor((z-site.z0)/cell)*across+Math.floor((x-site.x0)/cell)]||none;
    for(const b of here.blocks)if(x>b.x0-R&&x<b.x1+R&&z>b.z0-R&&z<b.z1+R)return false;
    for(const c of here.rounds)if(Math.hypot(x-c.x,z-c.z)<c.r+R)return false;
    return true
  }
  // Whoever was nudged a little way into a long wall must not come out at its
  // far end: they leave by the near side, or slide on until the other axis does it.
  const out=(at,low,high,step)=>{
    const to=step>0?low:high,other=step>0?high:low;
    // Pushed in from behind by a bush: back to the side they came from, not through the rail.
    if(Math.abs(other-at)<.3&&Math.abs(other-at)<Math.abs(to-at)-2*Math.abs(step))return other;
    return Math.abs(to-at)<=1.5+Math.abs(step)?to:Math.abs(other-at)<.3?other:at
  };
  // Slide along walls and around trunks. Returns the height underfoot, so a
  // jump can land on a bench or on the rim of the sandbox.
  function move(p,dx,dz,R=radius){
    const y=p.y||0;
    if(dx){
      p.x+=dx;
      for(const b of blocks)if(b.h>y+.046&&p.x>b.x0-R&&p.x<b.x1+R&&p.z>b.z0-R+1e-5&&p.z<b.z1+R-1e-5)
        p.x=out(p.x,b.x0-R,b.x1+R,dx)
    }
    if(dz){
      p.z+=dz;
      for(const b of blocks)if(b.h>y+.046&&p.z>b.z0-R&&p.z<b.z1+R&&p.x>b.x0-R+1e-5&&p.x<b.x1+R-1e-5)
        p.z=out(p.z,b.z0-R,b.z1+R,dz)
    }
    for(const c of rounds){
      if(c.h<=y+.046)continue;
      const ox=p.x-c.x,oz=p.z-c.z,d=Math.hypot(ox,oz),r=c.r+R;
      if(d<r){
        const k=d>1e-6?r/d:0;
        p.x=k?c.x+ox*k:c.x+r;p.z=k?c.z+oz*k:c.z
      }
    }
    p.x=Math.max(site.x0+R,Math.min(site.x1-R,p.x));
    p.z=Math.max(site.z0+R,Math.min(site.z1-R,p.z));
    let ground=floorY;
    for(const b of blocks)if(b.h<=y+.05&&p.x>b.x0-R+1e-4&&p.x<b.x1+R-1e-4&&p.z>b.z0-R+1e-4&&p.z<b.z1+R-1e-4)ground=Math.max(ground,b.h+.01);
    return ground
  }
  // Only solid walls can hide the pets. One can see through bars and mesh.
  // Cars are lower than the usual lens and matter for close views alone.
  const walls=blocks.filter(b=>['house','booth','shed','tower','playhouse','shelter','car'].includes(b.id));
  function cameraSpace(p,dx,dz,dist,height){
    const gap=.16;
    for(const b of walls){
      if(b.h<height-.1)continue;
      const x0=(b.x0-gap-p.x)/(dx||1e-6),x1=(b.x1+gap-p.x)/(dx||1e-6),
        z0=(b.z0-gap-p.z)/(dz||1e-6),z1=(b.z1+gap-p.z)/(dz||1e-6);
      const t=Math.max(Math.min(x0,x1),Math.min(z0,z1)),end=Math.min(Math.max(x0,x1),Math.max(z0,z1));
      if(t<=end&&end>0&&t<dist)dist=Math.max(.08,t)
    }
    // The boughs of the spruce hide them just as well as a wall does.
    for(const c of rounds){
      if(c.r<1)continue;
      const R=c.r+gap,x=c.x-p.x,z=c.z-p.z,t=x*dx+z*dz,off=x*dz-z*dx;
      if(t>0&&Math.abs(off)<R)dist=Math.min(dist,Math.max(.08,t-Math.sqrt(R*R-off*off)))
    }
    return dist
  }
  const nodes=new Array(size),parent=new Int32Array(size),cost=new Float32Array(size),done=new Int32Array(size);
  let run=0;
  for(let i=0;i<size;i++){
    const x=site.x0+(i%cols)*step,z=site.z0+Math.floor(i/cols)*step;
    if(valid(x,z,margin))nodes[i]={x,z}
  }
  function closest(p){
    const cx=Math.round((p.x-site.x0)/step),cz=Math.round((p.z-site.z0)/step);
    for(let r=0;r<Math.max(cols,rows);r++){
      let best=Infinity,at=-1;
      for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
        if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;
        const x=cx+i,z=cz+j;
        if(x<0||z<0||x>=cols||z>=rows)continue;
        const n=nodes[z*cols+x];
        if(!n)continue;
        const d=(n.x-p.x)**2+(n.z-p.z)**2;
        if(d<best){best=d;at=z*cols+x}
      }
      if(at>=0)return at
    }
    return -1
  }
  // `lumps`: round things {x,z,r} that a game has put on the ground, a drift or a snowman. They are
  // soft, so valid() and move() know nothing of them, but nobody's way leads right through one,
  // unless it ends there. Whoever stands in one goes out of it on her side, and then round.
  const pad=.22,open=[],inside=(q,x,z)=>Math.hypot(x-q.x,z-q.z)<q.r+pad;
  const soft=(x,z,list)=>{for(const q of list)if(inside(q,x,z))return true;return false};
  // Who stands close beside one, or wants to go there, still goes round it, only nearer: it counts as
  // small as that. It is left out only for whoever is right in the middle of it.
  function others(list,p,goals){
    if(!list||!list.length)return open;
    let out=list;
    list.forEach((q,i)=>{
      let d=Math.hypot(p.x-q.x,p.z-q.z);for(const g of goals)d=Math.min(d,Math.hypot(g.x-q.x,g.z-q.z));
      if(d>=q.r+pad)return;
      if(out===list)out=list.slice();out[i]=d<q.r*.7?null:{x:q.x,z:q.z,r:d-pad-.01}
    });
    return out===list?list:out.filter(Boolean)
  }
  const through=(q,p,g)=>inside(q,p.x,p.z)&&!inside(q,g.x,g.z)&&(p.x-q.x)*(g.x-p.x)+(p.z-q.z)*(g.z-p.z)<0;
  function clear(p,q,lumps){
    if(lumps)for(const c of lumps)if(through(c,p,q))return false;
    return free(p,q,others(lumps,p,[q]))
  }
  function outside(p,goals,lumps){
    let o=null;
    for(let n=0;n<4;n++)for(const c of lumps)if(o?inside(c,o.x,o.z):goals.every(g=>through(c,p,g))){
      const a=o||p,x=a.x-c.x,z=a.z-c.z,l=Math.hypot(x,z)||1,r=c.r+pad+.03;o={x:c.x+(l>.01?x/l:1)*r,z:c.z+z/l*r}
    }
    return o&&valid(o.x,o.z,margin)?o:null
  }
  function free(p,q,lumps){
    const n=Math.ceil(Math.hypot(p.x-q.x,p.z-q.z)/.1);
    for(let i=1;i<n;i++){const x=p.x+(q.x-p.x)*i/n,z=p.z+(q.z-p.z)*i/n;if(!valid(x,z,margin-.006)||lumps.length&&soft(x,z,lumps))return false}
    return true
  }
  // Same promise as the flat: walkable corners, straightened, ending at the
  // reachable node nearest to the goal. Several goals pick the closest one.
  function path(p,goals,lumps){
    if(!goals.length)return [];
    const first=lumps&&lumps.length?outside(p,goals,lumps):null;
    if(first)return [first].concat(search(first,goals,others(lumps,first,goals)));
    return search(p,goals,others(lumps,p,goals))
  }
  // The node to go to. The nearest one may lie in the rim of a drift though the goal itself does not.
  function aim(g,lumps){
    const at=closest(g);if(at<0||!lumps.length||!soft(nodes[at].x,nodes[at].z,lumps))return at;
    let best=-1,d=1;for(let i=0;i<nodes.length;i++){const n=nodes[i],l=n?Math.hypot(n.x-g.x,n.z-g.z):9;if(l<d&&!soft(n.x,n.z,lumps)){d=l;best=i}}
    return best<0?at:best
  }
  function beside(p,lumps,from){
    let any=false;
    for(let i=0;i<nodes.length;i++){
      const n=nodes[i],d=n?Math.hypot(n.x-p.x,n.z-p.z):9;if(d>.95||soft(n.x,n.z,lumps))continue;
      let open=true;for(let k=1;k<8&&open;k++)open=valid(p.x+(n.x-p.x)*k/8,p.z+(n.z-p.z)*k/8,.17);
      if(open){any=true;from(i,Math.round(d/step*2)/2)}
    }
    return any
  }
  function search(p,goals,lumps){
    // Across open ground there is nothing to search for.
    const straight=goals.length===1&&valid(goals[0].x,goals[0].z,margin)&&free(p,goals[0],lumps);
    if(straight)return [{x:goals[0].x,z:goals[0].z}];
    const targets=new Set(goals.map(g=>aim(g,lumps))),start=closest(p);
    if(start<0)return [];
    const ends=[...targets].map(i=>[i%cols,Math.floor(i/cols)]);
    // Steps cost 1 and 1.5, so this estimate never exceeds the real distance.
    const ahead=i=>{
      const x=i%cols,z=Math.floor(i/cols);
      let best=Infinity;
      for(const [ex,ez] of ends){
        const a=Math.abs(x-ex),b=Math.abs(z-ez);
        best=Math.min(best,Math.max(a,b)+.5*Math.min(a,b))
      }
      return best
    };
    run++;parent.fill(-1);cost.fill(Infinity);
    const buckets=[],from=(i,c)=>{parent[i]=i;cost[i]=c;const b=Math.round((c+ahead(i))*2);(buckets[b]||(buckets[b]=[])).push(i)};
    // Squeezed in between a wall and a drift the nearest node may lie in the drift: then any free one round about.
    if(!lumps.length||!soft(nodes[start].x,nodes[start].z,lumps)||!beside(p,lumps,from))from(start,0);
    for(let d=0;d<buckets.length;d++){
      const row=buckets[d];
      if(!row)continue;
      for(let k=0;k<row.length;k++){
        const i=row[k];
        if(done[i]===run)continue;
        done[i]=run;
        if(targets.has(i)){
          const seq=[nodes[i]];
          for(let j=i;j!==parent[j];){j=parent[j];seq.push(nodes[j])}
          let at=p;const out=[];
          while(seq.length){
            let j=0;
            while(j<seq.length-1&&!free(at,seq[j],lumps))j++;
            at=seq[j];out.push(at);seq.length=j
          }
          return out
        }
        const x=i%cols;
        for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
          if(!dx&&!dz||x+dx<0||x+dx>=cols)continue;
          const j=i+dz*cols+dx;
          if(!nodes[j]||dx&&dz&&(!nodes[i+dx]||!nodes[i+dz*cols]))continue;
          if(lumps.length&&soft(nodes[j].x,nodes[j].z,lumps))continue;
          const c=cost[i]+(dx&&dz?1.5:1);
          if(c<cost[j]){
            cost[j]=c;parent[j]=i;
            const b=Math.round((c+ahead(j))*2);(buckets[b]||(buckets[b]=[])).push(j)
          }
        }
      }
    }
    return []
  }
  return {valid,move,path,clear,cameraSpace,blocks,rounds}
}
