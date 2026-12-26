import * as T from 'three';
import {texture,seed} from '../kit.js';
import {house,paving,rubber,court,meadow,blocks,props,trees,thujas,spruce,bushes,sniffs,toilets,pigeons,outside,courtyard as site,home,front,hillside,wildwood,opening} from './layout.js';
import {backdrop} from './far.js';
import {bank,run,crest,tracks,fan,swell,post,rim as edgeOf,xs as bankX,zs as bankZ,heightAt} from './terrain.js';

// The ground is cut into pieces that never overlap, so nothing can flicker.
// Fine repeating tiles give the texture underfoot; one large map of the yard
// adds tone (red), dryness or cold (green) and earth or snow on top (blue).
// The street side has two such maps of its own, as sharp as the one of the yard.
const {PI,sin,cos,min,max,abs,floor,ceil,round,hypot,sqrt,pow}=Math;
const clamp=(x,a=0,b=1)=>max(a,min(b,x)),mix=(a,b,k)=>a+(b-a)*k;
const ease=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const yard={x:-22,z:-32,w:38,d:64},reach=95,land={x:-reach,z:-reach,w:2*reach,d:2*reach};
const west={x:-37,z:-24,w:18,d:57},south={x:-37,z:31,w:56,d:38};
// The hill and the way round the end of the house have a sharp map too, and meshes of their own
// from this line on: beyond the hoops of the eastern path.
const height={x:15.6,z:1,w:19,d:47},seam=15.6;
const {pitch,hill}=outside,{arch,party,lime}=front;

const area=(k,x0,x1,z0,z1,more)=>({k,x0,x1,z0,z1,along:x1-x0>z1-z0,...more});
const lawn=area('lawn',-reach,reach,-reach,reach),north=backdrop.road.lanes;
const mats={green:0x587363,sand:0xd9c3a0,wine:0x856263};
const road=(x0,x1,z0,z1,more)=>area('road',x0,x1,z0,z1,{color:0x878d98,...more});
const slab=(x0,x1,z0,z1)=>area('slab',x0,x1,z0,z1,{color:0xd2cfc8});
// The joints of the plates lie under the cars and at the ends of the places.
const plates=(x,z)=>x<-20?[(x+27.4)/4.5,(z+16.2)/5.2]:[(z-47.2)/4.6,(x+4.6)/5.2];
// Paving and concrete share one kerb, so the hand's breadth between them goes.
const snug=z=>z===47.4?47.2:z;
const lanes=front.roads.filter(p=>p.id!=='street'),street=front.roads.find(p=>p.id==='street');
// Where cars cross a pavement its kerb lies flush.
const mouths=lanes.filter(p=>p.z1===street.z0);
const pavement=p=>{
  if(p.z1!==street.z0)return [area('path',p.x0,p.x1,p.z0,p.z1)];
  const cuts=[p.x0].concat(...mouths.map(m=>[m.x0,m.x1]),p.x1);
  return cuts.slice(1).map((x,i)=>area('path',cuts[i],x,p.z0,p.z1,{flush:i%2===1}))
};
const grounds=[
  lawn,
  // The road past the meadow, its lanes stand in far.js, and the way from it to the car park.
  ...north.map(([a,b])=>road(-reach,reach,a,b)),
  ...north.slice(1).map((q,i)=>area('path',-6.4,-4.4,north[i][1],q[0])),area('path',-6.4,-4.4,-38.6,-32),
  area('path',-66,-36.4,-23.3,-21.2),
  road(-26.4,-23,-38.6,-21.2),road(-36.4,-26.4,-23.3,-21.2),road(-36.4,-27.4,-21.2,-20),
  // The street side: concrete for the cars, asphalt behind the fence.
  ...lanes.map(p=>slab(p.x0,p.x1,snug(p.z0),snug(p.z1))),
  road(street.x0,street.x1,street.z0,street.z1,{kerbed:true}),
  ...[].concat(...front.sidewalks.map(pavement)),
  area('hill',hill.x0,hill.x1,bank.z0,bank.cut.z),area('hill',bank.cut.x,hill.x1,bank.cut.z,hill.z1),
  area('rubber',pitch.x0,pitch.x1,pitch.z0,pitch.z1,{color:mats.wine}),
  ...front.paving.map(p=>area('path',p.x0,p.x1,p.z0,p.z1)),
  // Paths do not end in the grass: on to the shelter, the fence, the neighbours.
  area('path',-27.4,-25.6,47.2,49.4),area('path',-17.4,-15.8,66,66.6),area('path',-7.4,-4.6,62.4,64),
  ...paving.map(p=>area('path',p.x0,p.x1,p.z0,p.z1)),
  area('path',-12.3,-10.9,-18,-17.5),
  ...rubber.map(p=>area('rubber',p.x0,p.x1,p.z0,p.z1,{color:mats[p.color],id:p.id})),
  area('court',court.x0,court.x1,court.z0,court.z1,{color:mats.wine}),
  area('house',house.long.x0,house.long.x1,house.long.z0,house.long.z1),
  // The passage cuts the short wing in two.
  area('house',house.short.x0,arch.x0,house.short.z0,house.short.z1),area('house',arch.x1,house.short.x1,house.short.z0,house.short.z1)
];
const groundAt=(x,z)=>{
  for(let i=grounds.length;i--;){const g=grounds[i];if(x>=g.x0&&x<=g.x1&&z>=g.z0&&z<=g.z1)return g}
  return lawn
};

// Cut the plan along every edge, round the corners of lawns and paths as
// kerbs do, then join equal cells back into long strips.
function survey(){
  const line=k=>[...new Set([].concat(...grounds.map(g=>[g[k+0],g[k+1]])))].sort((a,b)=>a-b);
  const soft={lawn:1,path:1,rubber:1,road:1,slab:1},e=.01,corners=[];
  let xs=line('x'),zs=line('z');
  for(const x of xs)for(const z of zs){
    if(abs(x)===reach||abs(z)===reach)continue;
    const q=[[-1,-1],[1,-1],[-1,1],[1,1]].map(([sx,sz])=>({sx,sz,g:groundAt(x+sx*e,z+sz*e)}));
    const one=q.find(a=>q.filter(b=>b.g.k!==a.g.k).length===3);
    if(!one)continue;
    const rest=q.filter(a=>a!==one);
    if(!soft[one.g.k]||!soft[rest[0].g.k]||rest.some(a=>a.g.k!==rest[0].g.k))continue;
    const same=r=>[[r,r],[r,e],[e,r]].every(([a,b])=>groundAt(x+one.sx*a,z+one.sz*b).k===one.g.k)&&
      groundAt(x-one.sx*e,z+one.sz*r).k===rest[0].g.k&&groundAt(x+one.sx*r,z-one.sz*e).k===rest[0].g.k;
    let r=.8;while(r>.1&&!same(r+.05))r-=.05;
    if(r>.14)corners.push({x,z,r,sx:one.sx,sz:one.sz,one:one.g,rest:rest[0].g});
  }
  const uniq=a=>a.sort((p,q)=>p-q).filter((v,i)=>!i||v-a[i-1]>1e-6);
  xs=uniq(xs.concat(corners.map(c=>c.x+c.sx*c.r)));zs=uniq(zs.concat(corners.map(c=>c.z+c.sz*c.r)));
  const nx=xs.length-1,nz=zs.length-1,cells=[],round=new Uint8Array(nx*nz);
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const x=(xs[i]+xs[i+1])/2,z=(zs[j]+zs[j+1])/2;
    cells.push(groundAt(x,z));
    if(corners.some(c=>abs(x-c.x-c.sx*c.r/2)<c.r/2&&abs(z-c.z-c.sz*c.r/2)<c.r/2))round[j*nx+i]=1;
  }
  const pieces=[],used=round.slice();
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const at=j*nx+i;if(used[at])continue;
    const g=cells[at];let w=1,h=1;
    while(i+w<nx&&!used[at+w]&&cells[at+w]===g&&xs[i+w]!==seam)w++;
    grow:while(j+h<nz){
      for(let k=0;k<w;k++)if(used[at+h*nx+k]||cells[at+h*nx+k]!==g)break grow;
      h++
    }
    for(let b=0;b<h;b++)for(let a=0;a<w;a++)used[at+b*nx+a]=1;
    pieces.push({g,fan:[[xs[i],zs[j]],[xs[i],zs[j+h]],[xs[i+w],zs[j+h]],[xs[i+w],zs[j]]]});
  }
  const kerbs=[];
  for(const c of corners){
    const cx=c.x+c.sx*c.r,cz=c.z+c.sz*c.r,n=c.r>.5?5:3;
    const arc=Array.from({length:n+1},(_,i)=>[cx-c.r*c.sx*cos(i*PI/2/n),cz-c.r*c.sz*sin(i*PI/2/n)]);
    pieces.push({g:c.one,fan:[[cx,cz],...arc]},{g:c.rest,fan:[[c.x,c.z],...arc]});
    if(edge(c.one,c.rest))kerbs.push({line:arc,a:c.one,b:c.rest});
  }
  // Kerbstones follow every border between two different grounds.
  const trace=(n,m,at,cell)=>{
    for(let i=1;i<n;i++){
      let run=null;
      for(let j=0;j<=m;j++){
        const p=j<m&&cell(i-1,j),q=j<m&&cell(i,j);
        const on=j<m&&!round[p]&&!round[q]&&edge(cells[p],cells[q]);
        if(run&&(!on||run.a!==cells[p]||run.b!==cells[q])){run.line.push(at(i,j));kerbs.push(run);run=null}
        if(on&&!run)run={line:[at(i,j)],a:cells[p],b:cells[q]};
      }
    }
  };
  trace(nx,nz,(i,j)=>[xs[i],zs[j]],(i,j)=>j*nx+i);
  trace(nz,nx,(i,j)=>[xs[j],zs[i]],(i,j)=>i*nx+j);
  return {pieces,kerbs}
}
const plain={house:1,hill:1};
function edge(a,b){
  if(a.k===b.k||plain[a.k]||plain[b.k]||a.flush||b.flush)return false;
  const pair=a.k+b.k;
  return pair==='roadpath'||pair==='pathroad'?!!(a.kerbed||b.kerbed):pair!=='roadslab'&&pair!=='slabroad'
}

// A growing list of triangles with colours and texture coordinates.
const tone=new T.Color();
class Sheet{
  constructor(alpha){this.p=[];this.n=[];this.c=[];this.t=[];this.i=[];this.alpha=alpha}
  get size(){return this.p.length/3}
  dot(x,y,z,c,u=0,v=0,nx=0,ny=1,nz=0,a=1){
    this.p.push(x,y,z);this.n.push(nx,ny,nz);this.t.push(u,v);
    c.isColor||(c=tone.set(c));this.c.push(c.r,c.g,c.b);if(this.alpha)this.c.push(a);
    return this.size-1
  }
  // Turns the triangle over when it would face the ground.
  tri(a,b,c){
    const p=this.p,ux=p[3*b]-p[3*a],uz=p[3*b+2]-p[3*a+2],vx=p[3*c]-p[3*a],vz=p[3*c+2]-p[3*a+2];
    uz*vx-ux*vz<0?this.i.push(a,c,b):this.i.push(a,b,c)
  }
  mesh(root,material){
    const g=new T.BufferGeometry();
    for(const [k,a,n] of [['position',this.p,3],['normal',this.n,3],['uv',this.t,2],['color',this.c,this.alpha?4:3]])
      g.setAttribute(k,new T.BufferAttribute(new Float32Array(a),n));
    g.setIndex(this.size>65535?new T.BufferAttribute(new Uint32Array(this.i),1):this.i);
    const m=new T.Mesh(g,material);m.receiveShadow=true;m.frustumCulled=false;m.matrixAutoUpdate=false;
    root.add(m);return m
  }
}

// Tiles and maps hold plain numbers. The shader decodes them itself, because
// WebGL 1 would otherwise lose the small mip levels and shimmer.
function data(w,h,draw){
  const map=texture(w,h,draw);map.colorSpace=T.NoColorSpace;map.flipY=false;return map
}
function tile(size,draw,sharp=4){
  const map=data(size,size,draw);map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=sharp;return map
}
// Repeat a stroke on the opposite side when it crosses the border of a tile.
// Each copy starts from the same seed, or the halves would not match.
function wrap(c,S,n,space,r,draw){
  const k=seed(n*92821+space*7919);k();
  const x=k()*S,y=k()*S;
  for(const a of x<r?[0,S]:x>S-r?[0,-S]:[0])for(const b of y<r?[0,S]:y>S-r?[0,-S]:[0]){
    const own=seed(n*6151+space);own();c.save();c.translate(x+a,y+b);draw(own,x,y);c.restore()
  }
}

function grassTile(){
  return tile(1024,(c,S)=>{
    c.fillStyle='#5f8f42';c.fillRect(0,0,S,S);
    for(let i=0;i<120;i++)wrap(c,S,i,1,150,k=>{
      const s=60+k()*90,g=c.createRadialGradient(0,0,0,0,0,s),t=['#4e8039','#6f9c47','#5a8c45'][i%3];
      g.addColorStop(0,t+'b0');g.addColorStop(1,t+'00');c.fillStyle=g;c.fillRect(-s,-s,2*s,2*s)
    });
    // Locks of soft blades, combed by a slow swirl; the light ones on top.
    const greens=[['#447734b0','#4d8139c0','#3c6d33a0'],['#669842','#5e9141','#6fa049'],['#80ad53','#76a54e','#8cb75d']];
    for(const [layer,count] of [[0,620],[1,1150],[2,620]])for(let i=0;i<count;i++)wrap(c,S,i,10+layer,60,(k,x,y)=>{
      const n=3+floor(k()*3),f=2*PI/S;
      c.rotate(1.1*sin(x*f+1)+1.2*cos(y*f*2)+.9*sin((x+y)*f)+(k()-.5)*1.5);
      for(let q=0;q<n;q++){
        const l=22+k()*22,w=2.3+k()*1.5,b=(k()-.5)*18,o=(q-n/2)*(5+k()*3),d=k()*12;
        c.fillStyle=greens[layer][floor(k()*3)];
        c.beginPath();c.moveTo(o-w*.6,d);c.quadraticCurveTo(o+b*.3-w,d+l*.5,o+b,d+l);c.quadraticCurveTo(o+b*.3+w,d+l*.45,o+w*.6,d);c.fill()
      }
    })
  },8)
}
function snowTile(){
  return tile(1024,(c,S)=>{
    const r=seed(88);
    c.fillStyle='#e9eef7';c.fillRect(0,0,S,S);
    for(let i=0;i<230;i++)wrap(c,S,i,3,125,k=>{
      const s=30+k()*95,g=c.createRadialGradient(0,0,0,0,0,s),t=i%2?'#fafcff':'#d3dff1';
      c.scale(1,.55);g.addColorStop(0,t+'70');g.addColorStop(1,t+'00');c.fillStyle=g;c.fillRect(-s,-s,2*s,2*s)
    });
    // Loose grains and a few sparkles.
    for(let i=0;i<5200;i++){
      c.fillStyle=i%3?'#c9d8ee66':'#ffffff90';const s=1+r()*1.5;c.fillRect(r()*S,r()*S,s,s)
    }
    c.fillStyle='#ffffff';
    for(let i=0;i<150;i++){
      const x=6+r()*(S-12),y=6+r()*(S-12),s=2+r()*2.6;
      c.beginPath();c.moveTo(x-s,y);c.lineTo(x,y-s);c.lineTo(x+s,y);c.lineTo(x,y+s);c.fill()
    }
  })
}
// Grey rectangular pavers with thin sandy joints. Their long sides follow the
// path, every next row is shifted by half a stone.
function paverTile(){
  return tile(1024,(c,S)=>{
    const w=128,h=64;
    c.fillStyle='#7f7a6f';c.fillRect(0,0,S,S);
    const colors=['#a8a8a8','#aeaeac','#a3a4a6','#abaaa6','#a6a7a9','#b1b0ad','#9fa0a2'];
    for(let j=0;j<16;j++)for(let i=0;i<=8;i++){
      const n=(i%8)+j*8,k=seed(n*97+5);k();k();
      const x=i*w-(j%2?w/2:0),y=j*h,gap=1.7,a=x+gap+k()*1.1,b=y+gap+k()*1.1,W=w-2*gap-k()*1.2,H=h-2*gap-k()*1.2,q=4;
      const stone=(dx,dy,color)=>{
        c.fillStyle=color;c.beginPath();c.moveTo(a+q+dx,b+dy);
        c.arcTo(a+W+dx,b+dy,a+W+dx,b+H+dy,q);c.arcTo(a+W+dx,b+H+dy,a+dx,b+H+dy,q);
        c.arcTo(a+dx,b+H+dy,a+dx,b+dy,q);c.arcTo(a+dx,b+dy,a+W+dx,b+dy,q);c.fill()
      };
      stone(0,0,'#8d8c8a');stone(-.8,-1,'#c3c2be');
      c.save();c.beginPath();c.rect(a+1.4,b+1.4,W-3.4,H-3.8);c.clip();stone(0,0,colors[floor(k()*7)]);
      for(let p=0;p<44;p++){
        c.fillStyle=p%2?'#ffffff20':'#4a4a4c1e';const s=1+k()*2.6;c.fillRect(a+k()*W,b+k()*H,s,s*.8)
      }
      c.restore()
    }
  },12)
}
// Half-metre rubber mats. The colour comes from the vertices; red and green hold
// the tone, blue tells where sand or snow settles first.
function matTile(){
  return tile(1024,(c,S)=>{
    const r=seed(301),a=128;
    for(let i=0;i<64;i++){
      const v=212+floor(r()*36),x=i%8*a,y=(i>>3)*a;c.fillStyle='rgb('+v+','+v+','+v+')';c.fillRect(x,y,a,a);
      const g=c.createRadialGradient(x+a*r(),y+a*r(),0,x+64,y+64,100);g.addColorStop(0,'#ffffff40');g.addColorStop(1,'#ffffff00');
      c.fillStyle=g;c.fillRect(x,y,a,a)
    }
    for(let i=0;i<17000;i++){
      const s=1.4+r()*2.4;c.fillStyle=['#ffffff66','#c4c4c470','#a2a2a254','#fff4e090'][floor(r()*4)];c.fillRect(r()*S,r()*S,s,s)
    }
    // Worn light rims, then dark seams. Here and there a mat has shifted.
    for(let i=0;i<=8;i++)for(let j=0;j<8;j++){
      const k=seed((i%8)*31+j*7+3);k();
      for(const up of [0,1]){
        const x=i*a,y=j*a,w=k()<.05?7:2.4+k()*1.4,o=k()*1.6-.8;
        const line=(d,t,color)=>{c.fillStyle=color;up?c.fillRect(x+o+d-t/2,y,t,a):c.fillRect(y,x+o+d-t/2,a,t)};
        line(0,w+7,'#ffffff38');line(1,w+2,'#55555560');line(0,w,'#383838e0')
      }
    }
    c.globalCompositeOperation='multiply';
    for(const [n,size,v] of [[70,90,150],[300,34,130]])for(let i=0;i<n;i++)wrap(c,S,i,20+size,size,k=>{
      const q=size*(.4+k()*.6),g=c.createRadialGradient(0,0,0,0,0,q);c.scale(1,.5+k()*.5);
      g.addColorStop(0,'rgba(255,255,'+v+',.9)');g.addColorStop(1,'rgba(255,255,'+v+',0)');c.fillStyle=g;c.fillRect(-q,-q,2*q,2*q)
    });
    // Single grains break up the rim of every drift.
    for(let i=0;i<60000;i++){
      const q=1+r()*2.4;c.fillStyle=i%3?'rgba(255,255,80,.34)':'rgba(255,255,40,.55)';c.fillRect(r()*S,r()*S,q,q)
    }
  },12)
}
// Asphalt.
function grainTile(){
  return tile(512,(c,S)=>{
    const r=seed(301);
    c.fillStyle='#e9e9e9';c.fillRect(0,0,S,S);
    for(let i=0;i<9500;i++){
      const s=1.6+r()*3;
      c.fillStyle=['#ffffff70','#cfcfcf80','#b4b4b45c','#fbf6ee90'][floor(r()*4)];
      c.beginPath();c.arc(s+r()*(S-2*s),s+r()*(S-2*s),s*.62,0,7);c.fill()
    }
  })
}

// Concrete plates with tarred joints, broomed while still wet.
function concreteTile(){
  return tile(1024,(c,S)=>{
    const r=seed(517);
    c.fillStyle='#e2e1de';c.fillRect(0,0,S,S);
    for(let i=0;i<110;i++)wrap(c,S,i,41,170,k=>{
      const q=50+k()*120,g=c.createRadialGradient(0,0,0,0,0,q),t=i%2?'#f6f4ef':'#c6c5c2';
      c.scale(1,.6);g.addColorStop(0,t+'5a');g.addColorStop(1,t+'00');c.fillStyle=g;c.fillRect(-q,-q,2*q,2*q)
    });
    for(let i=0;i<3000;i++){
      const x=r()*S,y=r()*S,w=24+r()*110;c.fillStyle=i%2?'#ffffff34':'#9b99942c';
      c.fillRect(x,y,w,1.3);if(x+w>S)c.fillRect(x-S,y,w,1.3)
    }
    for(let i=0;i<9000;i++){
      const s=1+r()*2.2;c.fillStyle=['#ffffff66','#a9a8a45a','#8b89855a','#efe6d670'][floor(r()*4)];c.fillRect(r()*S,r()*S,s,s)
    }
    // A thin crack, and corners that broke off long ago.
    const crack=(x,y,n)=>{
      c.strokeStyle='#8a8782';c.lineWidth=1.6;c.beginPath();c.moveTo(x,y);
      for(let i=0;i<n;i++){x+=12+r()*20;y+=(r()-.42)*34;c.lineTo(x,y)}c.stroke()
    };
    crack(3,310,8);
    const joint=(at,w,color,rim)=>{for(const up of [0,1])for(const o of at?[at]:[0,S]){
      const line=(d,t,k)=>{c.fillStyle=k;up?c.fillRect(o+d-t/2,0,t,S):c.fillRect(0,o+d-t/2,S,t)};
      if(at&&up)continue;
      line(0,w+rim,'#ffffff4c');line(1.5,w+3,'#83807a90');line(0,w,color)
    }};
    joint(S/2,4,'#827f7a',6);joint(0,6,'#66635f',8);
    c.fillStyle='#6a6763';for(const [x,y,q] of [[7,7,11],[S-7,520,9]]){c.beginPath();c.moveTo(x-q,y);c.lineTo(x+q*.4,y-q);c.lineTo(x+q,y+q*.3);c.lineTo(x,y+q);c.fill()}
  },12)
}

// A brush that measures in metres and touches one channel at a time.
const add=['255,0,0','0,255,0','0,0,255'],take=['0,255,255','255,0,255','255,255,0'];
// Thousands of soft strokes would hold the page up for a second. The brush only
// writes them down, and the canvas gets them in portions, a few in every frame.
function* chart(zone,W,H,draw){
  const list=[];let real;
  const map=data(W,H,q=>{
    real=q;
    const c=new Proxy({},{get:(o,k)=>k.slice(0,6)==='create'?(...a)=>q[k](...a):(...a)=>{list.push([k,a])},set(o,k,v){list.push([k,null,v]);return true}});
    c.scale(W/zone.w,H/zone.d);c.translate(-zone.x,-zone.z);
    const pots=new Map(),mode=v=>c.globalCompositeOperation=v>0?'lighter':'multiply';
    const paint=(ch,v)=>'rgba('+(v>0?add:take)[ch]+','+abs(v).toFixed(3)+')';
    const b={c,
      fill(r,g,bl){c.globalCompositeOperation='source-over';c.fillStyle=`rgb(${r*255|0},${g*255|0},${bl*255|0})`;c.fillRect(zone.x,zone.z,zone.w,zone.d)},
      dab(x,z,rx,rz,ch,v,turn=0){
        const key=ch+'/'+round(v*50);
        if(!pots.has(key)){
          const g=c.createRadialGradient(0,0,0,0,0,1),q=round(v*50)/50||.01;
          g.addColorStop(0,paint(ch,q));g.addColorStop(.45,paint(ch,q*.72));g.addColorStop(1,paint(ch,q>0?.001:-.001).replace(/[\d.]+\)$/,'0)'));
          pots.set(key,g)
        }
        mode(v);c.save();c.translate(x,z);c.rotate(turn);c.scale(rx,rz);c.fillStyle=pots.get(key);c.fillRect(-1,-1,2,2);c.restore()
      },
      // A rectangle with a blurred rim. The rectangle itself stays off the canvas.
      slab(x0,x1,z0,z1,ch,v,blur){
        mode(v);c.save();
        // Only its own piece of the canvas: without this fence the browser blurs all of it, five milliseconds for each of three hundred.
        const mx=blur*1.8,mz=mx*(W/zone.w)/(H/zone.d);c.beginPath();c.rect(x0-mx,z0-mz,x1-x0+2*mx,z1-z0+2*mz);c.clip();
        c.shadowColor=paint(ch,v);c.shadowBlur=blur*W/zone.w;c.shadowOffsetX=3*W;c.fillStyle='#000';
        c.fillRect(x0-3*zone.w,z0,x1-x0,z1-z0);c.restore()
      },
      rect(x0,x1,z0,z1,ch,v){mode(v);c.fillStyle=paint(ch,v);c.fillRect(x0,z0,x1-x0,z1-z0)},
      line(pts,w,ch,v){
        mode(v);c.strokeStyle=paint(ch,v);c.lineWidth=w;c.lineCap=c.lineJoin='round';
        c.beginPath();pts.forEach(([x,z],i)=>i?c.lineTo(x,z):c.moveTo(x,z));c.stroke()
      },
      only(pieces,kinds,paint){
        c.save();c.beginPath();
        for(const p of pieces)if(kinds.includes(p.g.k)){
          p.fan.forEach(([x,z],i)=>i?c.lineTo(x,z):c.moveTo(x,z));c.closePath()
        }
        c.clip();paint();c.restore()
      }
    };
    draw(b)
  });
  for(let i=0;i<list.length;i++){
    const [k,a,v]=list[i];if(a)real[k](...a);else real[k]=v;
    // Reading one point back makes the browser really paint what it was told.
    if(i%250===249){real.getImageData(0,0,1,1);yield}
  }
  real.getImageData(0,0,1,1);yield;
  map.anisotropy=4;return map
}

const curve=pts=>new T.CatmullRomCurve3(pts.map(([x,z])=>new T.Vector3(x,0,z)));
const busy=blocks.filter(b=>!['house','fence','edge'].includes(b.id));
function yardChart(pieces,winter){
  return chart(yard,1024,2048,b=>{
    const r=seed(winter?73:12),lx=()=>yard.x+r()*yard.w,lz=()=>yard.z+r()*yard.d;
    const inside=(a,m=0)=>[a.x0+m+r()*(a.x1-a.x0-2*m),a.z0+m+r()*(a.z1-a.z0-2*m)];
    b.fill(.5,winter?.1:.16,0);
    // Broad, quiet patches first.
    for(let i=0;i<120;i++)b.dab(lx(),lz(),1.4+r()*3.4,1.2+r()*2.4,0,i%2?.05:-.1,r()*3);
    for(let i=0;i<150;i++)b.dab(lx(),lz(),.7+r()*2.4,.6+r()*1.5,1,winter?.2+r()*.14:i%3?.16:-.35,r()*3);
    if(winter){
      // Low hollows with blue shade along the lee side.
      for(let i=0;i<170;i++){
        const x=lx(),z=lz(),s=.6+r()*1.1;b.dab(x+.2,z+.16,s*1.5,s*.5,1,.22,.5);b.dab(x-.15,z-.16,s*1.4,s*.42,0,.05,.5)
      }
      // Trodden places around the things children use.
      for(const p of props)if(['swing','carousel','seesaw'].includes(p.kind))
        for(let i=0;i<9;i++)b.dab(p.x+(r()-.5)*p.w*1.2,p.z+(r()-.5)*(p.d+1.2),.5,.36,2,.2,r()*3);
      for(let i=0;i<20;i++)b.dab(3+r()*2,-8+r()*7,.4,.3,2,.1,r()*3);
    }else{
      // Clover and drier crowns on the meadow, never the same green twice.
      for(let i=0;i<90;i++){const [x,z]=inside(meadow);b.dab(x,z,.5+r()*1.3,.4+r()*.8,1,i%2?.24:-.5,r()*3)}
      for(let i=0;i<46;i++){const [x,z]=inside(meadow);b.dab(x,z,.4+r()*.7,.3+r()*.5,0,i%2?.09:-.17,r()*3)}
      for(const p of props){
        const wear={swing:[1.1,.55,16,.4],carousel:[1,1,12,.36],seesaw:[1.4,.5,12,.32]}[p.kind];
        if(wear)for(let i=0;i<wear[2];i++)b.dab(p.x+(r()-.5)*p.w*wear[0],p.z+(r()-.5)*(p.d+wear[1]),.32+r()*.4,.24+r()*.24,2,wear[3],r()*3);
        if(p.kind==='bench')for(let i=0;i<5;i++)
          b.dab(p.x+sin(p.ry)*.45+(r()-.5)*p.w,p.z+cos(p.ry)*.45+(r()-.5)*p.d*.7,.3,.22,2,.3,r()*3)
      }
      for(const t of trees)b.dab(t.x,t.z,.52,.46,2,.86);
      for(const t of thujas)b.dab(t.x,t.z,.36,.32,2,.7);
      sandRun(b);
      for(let i=0;i<14;i++)b.dab(spruce.x+(r()-.5)*1.9,spruce.z+(r()-.5)*1.9,.6,.5,2,.32,r()*3);
      // Feet cut the corners of a lawn; the soil shows by the kerb.
      for(const p of paving)for(let i=0;i<(p.x1-p.x0+p.z1-p.z0)*.34;i++){
        const v=r()<.5,x=v?r()<.5?p.x0:p.x1:mix(p.x0,p.x1,r()),z=v?mix(p.z0,p.z1,r()):r()<.5?p.z0:p.z1;
        const n=.22+r()*.4;b.dab(x,z,v?n*.8:n*1.6,v?n*1.6:n*.8,2,.4+r()*.46)
      }
    }
    const dark=winter?.6:1;
    // Things rest on the ground, and walls keep it a little darker.
    b.slab(house.long.x0,house.long.x1,house.long.z0,house.long.z1,0,-.5*dark,1.1);
    b.slab(house.short.x0,house.short.x1,house.short.z0,house.short.z1,0,-.5*dark,1.1);
    for(const p of busy)b.slab(p.x0-.04,p.x1+.04,p.z0-.04,p.z1+.04,0,-(p.h<.4?.18:.3)*dark,p.h>2.8?.5:.16);
    for(const t of trees)b.dab(t.x,t.z,.9,.9,0,-.26*dark);
    for(const t of bushes)b.dab(t.x,t.z,1,1,0,-.55*dark);
    for(const t of thujas)b.dab(t.x,t.z,.5,.5,0,-.34*dark);
    b.dab(spruce.x,spruce.z,2.5,2.5,0,-.75*dark);

    b.only(pieces,['path'],()=>{
      if(winter){
        // Swept by a broom: snow stays at the kerbs and in the joints.
        b.fill(.5,0,.78);
        for(const p of paving)sweep(b,p,r);
        for(let i=0;i<260;i++)b.dab(lx(),lz(),.25+r()*.7,.2+r()*.35,2,i%2?.14:-.2,r()*3);
        for(let i=0;i<120;i++)b.dab(lx(),lz(),.6+r()*1.6,.5+r(),0,i%2?.04:-.12,r()*3)
      }else{
        b.c.globalCompositeOperation='multiply';b.c.fillStyle='rgb(255,60,150)';b.c.fillRect(yard.x,yard.z,yard.w,yard.d);
        for(let i=0;i<260;i++)b.dab(lx(),lz(),.35+r()*1.7,.3+r()*.9,0,i%2?.05:-.13,r()*3);
        for(let i=0;i<70;i++)b.dab(lx(),lz(),.2+r()*.5,.2+r()*.3,2,.16,r()*3);
        // Sand carried out by small shoes, thickest between the hill and the swings.
        for(let i=0;i<150;i++)b.dab(12.7+r()*2.6,7+(r()-.5)*(6+r()*26),.25+r()*.9,.2+r()*.8,2,.1+r()*.12,r()*3);
        for(let i=0;i<90;i++)b.dab(3.9+r()*9,i%2?5.6+r()*.9:-10.8+r()*1.2,.3+r()*.9,.2+r()*.5,2,.1+r()*.12,r()*3)
      }
    });
    b.only(pieces,['rubber','court'],()=>{
      b.c.globalCompositeOperation='multiply';b.c.fillStyle=winter?'#fff':'rgb(255,70,0)';b.c.fillRect(yard.x,yard.z,yard.w,yard.d);
      if(winter){
        // An even dusting: the lines of the court still show through it.
        b.c.globalCompositeOperation='lighter';b.c.fillStyle='rgb(0,0,176)';b.c.fillRect(yard.x,yard.z,yard.w,yard.d);
        for(let i=0;i<260;i++)b.dab(lx(),lz(),.8+r()*2.2,.5+r()*1.1,2,i%2?.14:-.2,r()*3)
      }else{
        for(let i=0;i<240;i++)b.dab(lx(),lz(),.4+r()*1.5,.3+r()*.8,0,i%2?.05:-.12,r()*3);
        // Ginger sand drifts over the mats: along the rims and round the play
        // tower. The sports corner is dusty all over.
        const drift=(x,z,s,v)=>{for(let i=0;i<4;i++)b.dab(x+(r()-.5)*s,z+(r()-.5)*s,s*(.4+r()*.5),s*(.25+r()*.4),2,v,r()*3)};
        for(const g of [...rubber,court]){
          const n=g.color==='sand'?12:g.color?26:16;
          for(let i=0;i<n;i++){
            const v=r()<.5,rim=r()*r()*(g.color?1.6:.8),x=v?r()<.5?g.x0+rim:g.x1-rim:mix(g.x0,g.x1,r()),z=v?mix(g.z0,g.z1,r()):r()<.5?g.z0+rim:g.z1-rim;
            drift(x,z,.5+r()*.9,(g.color==='sand'?.05:.12)+r()*.1)
          }
        }
        for(const g of rubber)if(g.color==='sand')b.slab(g.x0,g.x1,g.z0,g.z1,2,.4,.3);
        for(const p of props)if(['sandbox','tower','carousel'].includes(p.kind))for(let i=0;i<7;i++)
          drift(p.x+(r()-.5)*(p.w+.8),p.z+(r()-.5)*(p.d+.8),.5+r()*.6,.13)
      }
    });
    // A thin line of shade where the grass or the paving meets its kerb.
    b.only(pieces,['lawn','path','rubber','court'],()=>{
      b.c.globalCompositeOperation='multiply';b.c.lineWidth=.3;b.c.strokeStyle=winter?'rgba(120,255,255,.16)':'rgba(70,255,255,.3)';
      b.c.beginPath();for(const k of plan.kerbs)k.line.forEach(([x,z],i)=>i?b.c.lineTo(x,z):b.c.moveTo(x,z));b.c.stroke()
    })
  })
}

// ---- The street side.
// Nobody paved these: from the passage over the lawn to the place where the
// dogs meet, on to the stump, and a few shortcuts.
const trails=[
  [[-11.3,47.3],[-12.6,48.4],[-14.5,50.5],[-16.4,52.2],[-18.4,54.3]],
  [[-19.3,55.1],[-20.4,56.4],[-21.8,57]],
  [[-21.7,53.1],[-20.4,53.4],[-19.2,54.2]],
  [[-15.9,58],[-13.6,57.7],[-11,57.8]],
  [[-18.9,55.6],[-18.8,58.2],[-19.4,60.2],[-19,62.3]],
  [[-25.5,42.9],[-24.8,44.2],[-23.9,45.3]],
  [[-26.6,54.3],[-28,57],[-28.2,60],[-27.4,62.3]]
];
const worn=trails.map(t=>{const c=curve(t);return c.getSpacedPoints(ceil(c.getLength()/.24))});
// A hollow by the trunk of the old lime, where somebody likes to lie.
const lair={x:lime.x+.42,z:lime.z+1.12};
const digs=[[-20.6,51.3],[-12.2,61.6],[-26,61.4]];
const trodden=(x,z,r=0)=>hypot(x-party.x,(z-party.z)*1.15)<1.95+r||hypot(x-lime.x,z-lime.z)<.85+r||hypot(x-lair.x,z-lair.z)<.7+r||
  digs.some(d=>hypot(x-d[0],z-d[1])<.4+r)||worn.some(l=>l.some(p=>hypot(p.x-x,p.z-z)<.3+r));
const glade={x0:-31.2,x1:-7.8,z0:47.6,z1:65.8};

// Places for cars: three rows, noses to the path or to the lawn.
export const stalls=[];
for(let i=0;i<21;i++)stalls.push({x:-29.5,z:-16.2+i*2.6,ry:PI/2});
for(let i=0;i<9;i++)stalls.push({x:-4.6+i*2.6,z:49.5,ry:PI});
for(let i=0;i<6;i++)stalls.push({x:3.2+i*2.6,z:58.9,ry:0});
for(const s of stalls)s.taken=front.cars.concat(front.kadjar,front.megane).some(c=>hypot(c.x-s.x,c.z-s.z)<.6);
// Where the two wheels of an axle go when the middle of a car follows a line.
const ruts=pts=>[-.72,.72].map(o=>{
  const c=curve(pts),n=ceil(c.getLength()/.4),p=c.getSpacedPoints(n);
  return p.map((q,i)=>{const a=p[max(0,i-1)],e=p[min(n,i+1)],l=hypot(e.x-a.x,e.z-a.z);return [q.x+(e.z-a.z)/l*o,q.z-(e.x-a.x)/l*o]})
});
const ways=[
  [[-34.6,69],[-34.4,52],[-34.3,44],[-34.3,20],[-34.3,-20]],
  [[-1.6,69],[-1.6,61],[-.4,56.4],[4,54.3],[18,54.2]]
];
const turns=stalls.map((s,i)=>{
  const back=i%3?1:-1;
  if(s.ry===PI/2)return [[-34.2,s.z+back*3.6],[-33.9,s.z+back*1.7],[-32.6,s.z+back*.25],[-31.4,s.z],[-28.2,s.z]];
  const m=s.ry?1:-1;return [[s.x-back*3.4,54.2],[s.x-back*1.6,54+.1*m],[s.x-back*.2,s.z+m*2.6],[s.x,s.z+m*1.6],[s.x,s.z-m*1.3]]
});

function streetChart(zone,W,H,pieces,winter){
  const {long,short}=house;
  return chart(zone,W,H,b=>{
    // Both maps are drawn by the same hand, so they agree where they meet.
    const r=seed(winter?417:171),dark=winter?.6:1;
    const any=()=>r()<.32?[mix(-37,-19,r()),mix(-24,31,r())]:[mix(-37,19,r()),mix(31,69,r())];
    const lawnAt=()=>[mix(glade.x0,glade.x1,r()),mix(glade.z0,glade.z1,r())];
    const many=(n,pick,act)=>{for(let i=0;i<n;i++){const [x,z]=pick();act(x,z,i)}};
    b.fill(.5,winter?.1:.16,0);
    many(160,any,(x,z,i)=>b.dab(x,z,1.4+r()*3.4,1.2+r()*2.4,0,i%2?.05:-.1,r()*3));
    many(200,any,(x,z,i)=>b.dab(x,z,.7+r()*2.4,.6+r()*1.5,1,winter?.2+r()*.14:i%3?.16:-.35,r()*3));
    if(winter){
      many(220,any,(x,z)=>{const s=.6+r()*1.1;b.dab(x+.2,z+.16,s*1.5,s*.5,1,.22,.5);b.dab(x-.15,z-.16,s*1.4,s*.42,0,.05,.5)});
      // Paws and boots pressed the snow into narrow paths, full of clods.
      const lumps=(x,z,q,n)=>{for(let i=0;i<n;i++){const a=r()*6.3,d=q*sqrt(r()),k=.05+r()*.09,u=x+d*cos(a),v=z+d*.85*sin(a);b.dab(u,v,k*1.4,k,2,i%3?-.6:.3,r()*3);b.dab(u+.04,v+.04,k*1.2,k*.8,i%2,i%2?.6:.1,r()*3)}};
      for(const l of worn)l.forEach((p,i)=>{
        b.dab(p.x+(r()-.5)*.2,p.z+(r()-.5)*.2,.36,.32,2,.36,r()*3);if(i%2)b.dab(p.x+(r()-.5)*.6,p.z+(r()-.5)*.6,.3,.22,2,.14,r()*3);
        lumps(p.x,p.z,.45,5)
      });
      for(let i=0;i<90;i++){const a=r()*6.3,d=sqrt(r())*2;b.dab(party.x+d*cos(a),party.z+d*.85*sin(a),.3+r()*.45,.24+r()*.3,2,.26,r()*3)}
      lumps(party.x,party.z,2.1,230);
      b.dab(lime.x,lime.z,1.5,1.4,2,.3);b.dab(lair.x,lair.z,.7,.5,2,.5,.4)
    }else{
      many(170,lawnAt,(x,z,i)=>b.dab(x,z,.5+r()*1.4,.4+r()*.9,1,i%2?.24:-.5,r()*3));
      many(80,lawnAt,(x,z,i)=>b.dab(x,z,.4+r()*.8,.3+r()*.6,0,i%2?.09:-.17,r()*3));
      // Pebbles and clods, light and dark.
      const crumbs=(x,z,q,n)=>{for(let i=0;i<n;i++){const a=r()*6.3,d=q*sqrt(r()),k=.03+r()*.05;b.dab(x+d*cos(a),z+d*.85*sin(a),k*1.3,k,0,i%3?-.42:.2,r()*3)}};
      // The dry rim of a path, then the soil, then darker prints in it.
      for(const l of worn)l.forEach((p,i)=>{
        const k=min(1,.55+min(i,l.length-1-i)*.12);
        b.dab(p.x,p.z,.72,.66,1,.2);
        for(let j=0;j<3;j++)b.dab(p.x+(r()-.5)*.34,p.z+(r()-.5)*.34,.24+r()*.2,.2+r()*.16,2,.3*k,r()*3);
        if(i%2)b.dab(p.x+(r()-.5)*.3,p.z+(r()-.5)*.3,.26,.2,0,-.18,r()*3);
        crumbs(p.x,p.z,.3,4);
        if(i%3===0)b.dab(p.x+(r()-.5)*1.1,p.z+(r()-.5)*1.1,.3,.2,2,.2,r()*3)
      });
      for(let i=0;i<30;i++){const a=r()*6.3,d=1.2+r()*1.7;b.dab(party.x+d*cos(a),party.z+d*.85*sin(a),.8,.6,1,.2,r()*3)}
      for(let i=0;i<86;i++){const a=r()*6.3,d=pow(r(),.6)*1.95;b.dab(party.x+d*cos(a),party.z+d*.85*sin(a),.26+r()*.5,.2+r()*.32,2,.3,r()*3)}
      for(let i=0;i<34;i++){const a=r()*6.3,d=sqrt(r())*1.7;b.dab(party.x+d*cos(a),party.z+d*.85*sin(a),.2+r()*.4,.16+r()*.24,0,i%3?-.17:.07,r()*3)}
      crumbs(party.x,party.z,1.7,190);
      // Under the lime the grass gave up; the hollow is dark and a bit damp.
      for(let i=0;i<34;i++){const a=r()*6.3,d=r()*1.05;b.dab(lime.x+d*cos(a),lime.z+d*sin(a),.3+r()*.4,.24+r()*.3,2,.34,r()*3)}
      b.dab(lime.x,lime.z,1.5,1.3,0,-.3);
      b.dab(lair.x,lair.z,.95,.72,2,.85,.4);b.dab(lair.x,lair.z,.74,.54,0,.16,.4);for(const q of [.6,.46])b.dab(lair.x,lair.z,q,q*.68,0,-.46,.4);
      for(const [x,z] of digs){
        b.dab(x,z,.42,.34,2,.8);b.dab(x-.38,z+.2,.44,.26,2,.5,.7);b.dab(x,z,.24,.2,0,-.62);
        for(let i=0;i<9;i++)b.dab(x-.2-r()*.8,z+(r()-.4)*.8,.07+r()*.1,.05+r()*.07,2,.7,r()*3)
      }
      for(const p of front.props){
        if(p.kind==='bench')for(let i=0;i<7;i++)b.dab(p.x+sin(p.ry)*.45+(r()-.5)*p.w,p.z+cos(p.ry)*.45+(r()-.5)*p.d*.7,.32,.24,2,.32,r()*3);
        if(p.kind==='log'||p.kind==='stump')for(let i=0;i<12;i++)b.dab(p.x+(r()-.5)*(p.w+.6),p.z+(r()-.5)*(p.d+.6),.28+r()*.2,.22+r()*.14,2,.24,r()*3);
        if(p.kind==='dogsign'||p.kind==='bags'||p.kind==='lamp')b.dab(p.x,p.z,.34,.3,2,.6)
      }
      for(const t of front.trees)b.dab(t.x,t.z,.52,.46,2,.86);
      for(const f of front.flowerbeds)b.slab(f.x-f.w/2,f.x+f.w/2,f.z-f.d/2,f.z+f.d/2,2,.95,.12);
      // Shoes cut the corners of the lawn and tyres brush its kerbs.
      for(const g of grounds)if(g.k==='path'&&(g.x0<-20.4||g.z0>39.5))for(let i=0,n=min(60,g.x1-g.x0+g.z1-g.z0)*.42;i<n;i++){
        const v=r()<.5,x=v?r()<.5?g.x0:g.x1:mix(g.x0,g.x1,r()),z=v?mix(g.z0,g.z1,r()):r()<.5?g.z0:g.z1;
        const q=.2+r()*.38;b.dab(x,z,v?q*.8:q*1.6,v?q*1.6:q*.8,2,.36+r()*.44)
      }
      for(let i=0;i<60;i++)b.dab(-36.5-r()*.3,mix(-20,69,r()),.2+r()*.3,.5+r()*1.1,2,.3+r()*.3);
      for(let i=0;i<40;i++)b.dab(mix(-7,19,r()),61.1+r()*.2,.5+r(),.18+r()*.26,2,.3+r()*.3)
    }
    // The street side of the house is always in the shade. Only a soft band by
    // the wall may show it, or the lawns would look like a cellar.
    for(const [x0,x1,z0,z1] of [[long.x0,long.x1,long.z0,long.z1],[long.x1-1,arch.x0,short.z0,short.z1],[arch.x1,short.x1,short.z0,short.z1]])b.slab(x0,x1,z0,z1,0,-.36*dark,1.5);
    for(const p of busy)b.slab(p.x0-.04,p.x1+.04,p.z0-.04,p.z1+.04,0,-(p.h<.4?.18:.3)*dark,p.h>1.6?.5:.16);
    for(const t of front.trees)b.dab(t.x,t.z,.9,.9,0,-.26*dark);
    for(const t of front.bushes)b.dab(t.x,t.z,1,1,0,-.55*dark);
    b.dab(lime.x,lime.z,2.6,2.6,0,-.3*dark);b.dab(lime.x,lime.z,.8,.8,0,-.45*dark);

    b.only(pieces,['path'],()=>{
      if(winter){
        b.fill(.5,0,.78);
        for(const g of grounds)if(g.k==='path'&&g.z1>-24&&g.z1<76&&(g.x0<-20.4||g.z0>31))sweep(b,g,r);
        many(330,any,(x,z,i)=>b.dab(x,z,.25+r()*.7,.2+r()*.35,2,i%2?.14:-.2,r()*3));
        many(150,any,(x,z,i)=>b.dab(x,z,.6+r()*1.6,.5+r(),0,i%2?.04:-.12,r()*3));
        // No snow falls under the house.
        b.slab(arch.x0,arch.x1,arch.z0+.2,arch.z1-.2,2,-.96,1.1)
      }else{
        b.c.globalAlpha=.8;b.fill(.5,.04,.02);b.c.globalAlpha=1;
        many(330,any,(x,z,i)=>b.dab(x,z,.35+r()*1.7,.3+r()*.9,0,i%2?.05:-.13,r()*3));
        many(80,any,(x,z)=>b.dab(x,z,.2+r()*.5,.2+r()*.3,2,.16,r()*3));
        // Everybody carries some soil from the lawn where a path begins.
        for(const l of worn)for(const p of [l[0],l[l.length-1]])for(let i=0;i<12;i++)b.dab(p.x+(r()-.5)*1.9,p.z+(r()-.5)*1.7,.2+r()*.5,.16+r()*.3,2,.13,r()*3);
        for(let i=0;i<30;i++)b.dab(-16.8+r()*1.2,party.z+(r()-.5)*5,.2+r()*.5,.2+r()*.4,2,.12,r()*3);
        // Drips by the dustbins.
        for(let i=0;i<34;i++)b.dab(mix(-28.4,-21.8,r()),mix(49.6,54.2,r()),.12+r()*.5,.1+r()*.3,0,-.16,r()*3);
        // Dry leaves and dust gather along the walls of the passage.
        for(let i=0;i<40;i++)b.dab(i%2?arch.x0+r()*.3:arch.x1-r()*.3,mix(arch.z0+.6,arch.z1,r()),.14+r()*.2,.3+r()*.7,2,.2,0)
      }
      b.slab(arch.x0-.4,arch.x1+.4,arch.z0+.6,arch.z1-.6,0,-.3,1.6);
      for(const x of [arch.x0,arch.x1])b.slab(x-.2,x+.2,arch.z0,arch.z1,0,-.34,.5)
    });
    b.only(pieces,['slab','road'],()=>{
      b.fill(.5,winter?0:.2,winter?.88:.05);
      // No two plates were cast on the same day.
      for(let i=0;i<2;i++)for(let j=-2;j<34;j++)b.rect(-31.9-4.5*i,-27.4-4.5*i,-16.2+2.6*j,-13.6+2.6*j,0,(r()-.55)*.14);
      for(let i=0;i<5;i++)for(let j=-1;j<10;j++)b.rect(-4.6+2.6*j,-2+2.6*j,47.2+4.6*i,51.8+4.6*i,0,(r()-.55)*.14);
      many(260,any,(x,z,i)=>b.dab(x,z,.5+r()*2,.4+r()*1.1,0,i%2?.05:-.1,r()*3));
      if(winter){
        many(200,any,(x,z,i)=>b.dab(x,z,.5+r()*1.4,.3+r()*.6,2,i%2?.12:-.16,r()*3));
        // Every car has pressed its own two ruts, the lane has many.
        ways.forEach(w=>{for(const o of [0,.22,-.26])for(const l of ruts(w.map(([x,z])=>[x+o,z+o*.6])))b.line(l,.34,2,-.34)});
        turns.forEach((t,i)=>{if(stalls[i].taken||i%3===0)for(const l of ruts(t)){
          b.line(l,.5,2,-.16);b.line(l,.34,2,-.2);b.line(l,.2,2,-.5);
          // Loose snow falls back from both sides, most of it at the end.
          l.forEach(([x,z],j)=>{if(r()<.5||j>l.length-3)b.dab(x+(r()-.5)*.4,z+(r()-.5)*.4,.1+r()*.22,.08+r()*.14,2,.5,r()*3)})
        }});
        for(const c of front.cars.concat(front.kadjar,front.megane)){const v=c.ry===PI/2;b.slab(c.x-c.w/2+.1,c.x+c.w/2-(v?.1:.1),c.z-c.d/2+.1,c.z+c.d/2-.1,2,-.8,.5)}
        many(170,any,(x,z,i)=>b.dab(x,z,.2+r()*.6,.14+r()*.3,2,i%3?.22:-.2,r()*3));
        // The kept places are swept, so that their signs can be seen.
        b.slab(-31.7,-27.7,-9.4,-4.8,2,-.62,.45);
        // Where a car has just left, its dark place stays for an hour.
        for(const i of [6,14,24])b.slab(stalls[i].x-(i<21?1.9:.75),stalls[i].x+(i<21?1.9:.75),stalls[i].z-(i<21?.75:1.9),stalls[i].z+(i<21?.75:1.9),2,-.6,.6)
      }else{
        ways.forEach(w=>{for(const o of [0,.3,-.34])for(const l of ruts(w.map(([x,z])=>[x+o,z+o*.6])))b.line(l,.3,0,-.055)});
        turns.forEach((t,i)=>{if(i%4!==2)for(const l of ruts(t)){b.line(l,.26,0,-.07);if(i%5===1)b.line(l.slice(0,12),.17,0,-.2)}});
        // The family car has its own place: a little shade stays there.
        b.slab(front.kadjar.x-1.95,front.kadjar.x+1.95,front.kadjar.z-.7,front.kadjar.z+.7,0,-.2,.5);
        // Old drops of oil where the engines stand, dust where nobody drives.
        stalls.forEach((s,i)=>{
          const nx=sin(s.ry),nz=cos(s.ry);
          for(let k=0;k<4+i%4;k++){const a=.4+r()*1.2,o=(r()-.5)*.7;b.dab(s.x+nx*a+nz*o,s.z+nz*a-nx*o,.08+r()*.26,.07+r()*.2,0,-.3-r()*.2,r()*3)}
          for(let k=0;k<4;k++)b.dab(s.x+nx*2+nz*(r()-.5)*2.4,s.z+nz*2-nx*(r()-.5)*2.4,.2+r()*.4,.14+r()*.2,2,.2,r()*3)
        });
        for(let i=0;i<90;i++)b.dab(-36.4+r()*.5,mix(-20,69,r()),.2+r()*.4,.5+r()*1.3,2,.14+r()*.16);
        for(let i=0;i<60;i++)b.dab(mix(-6,19,r()),i%2?60.7+r()*.3:47.3+r()*.3,.4+r()*1.2,.15+r()*.25,2,.14+r()*.14);
        many(60,any,(x,z)=>b.dab(x,z,.3+r()*.9,.2+r()*.5,2,.12,r()*3))
      }
    });
    b.only(pieces,['lawn','path','slab'],()=>{
      b.c.globalCompositeOperation='multiply';b.c.lineWidth=.3;b.c.strokeStyle=winter?'rgba(120,255,255,.16)':'rgba(70,255,255,.3)';
      b.c.beginPath();for(const k of plan.kerbs)k.line.forEach(([x,z],i)=>i?b.c.lineTo(x,z):b.c.moveTo(x,z));b.c.stroke()
    })
  })
}
function sweep(b,p,r){
  const w=p.x1-p.x0,d=p.z1-p.z0,l=max(w,d),s=min(w,d);
  for(let i=0;i<l*2.6;i++){
    const u=(i+r())/2.6,v=s*(.5+(r()-.5)*.34),x=p.x0+(w>d?u:v),z=p.z0+(w>d?v:u);
    b.dab(x,z,w>d?1:s*.42,w>d?s*.42:1,2,-.2-r()*.16)
  }
}
// The neighbourhood is seen from afar, so 19 cm per pixel are enough.
// Children run up the hill by one sandy track, and its sand spreads over the path below, where a
// hoop is missing. The sledges have their own way down, see `run` in terrain.js.
const slide=tracks.steps.slice().reverse(),descent=[[run.from.x+.2,run.from.z-.8],[run.from.x,run.from.z],[(run.from.x+run.to.x)/2,(run.from.z+run.to.z)/2],[run.to.x,run.to.z],[run.to.x-.5,run.to.z+1.7]];
function sandRun(b){
  const r=seed(808),line=curve(slide),p=line.getSpacedPoints(60);
  p.forEach((q,i)=>{
    const k=i/60,w=.5+1.25*k*k;
    for(let j=0;j<3;j++)b.dab(q.x+(r()-.5)*w*.6,q.z+(r()-.5)*w,w*(.6+r()*.5),w*(.6+r()*.5),2,.42,r()*3)
  });
  for(let i=3;i<57;i++)b.dab(p[i].x+(r()-.5)*.8,p[i].z+(r()-.5)*1.6,.3+r()*.5,.4+r()*.6,0,i%2?.07:-.16,r()*3);
  for(let i=0;i<46;i++)b.dab(15.4+r()*2.6,9.05+(r()-.5)*(2.2+r()*2),.35+r()*.9,.3+r()*.7,2,.3,r()*3)
}
function landChart(pieces,winter){
  return chart(land,1024,1024,b=>{
    const r=seed(5),any=()=>-reach+r()*2*reach;
    b.fill(.5,winter?.12:.2,0);
    for(let i=0;i<320;i++)b.dab(any(),any(),3+r()*11,2+r()*6,0,i%2?.05:-.1,r()*3);
    for(let i=0;i<300;i++)b.dab(any(),any(),2+r()*9,2+r()*5,1,winter?.2:i%3?.16:-.3,r()*3);
    if(!winter){
      // Ripe fields past the bank, a strip of ploughed soil between them.
      for(const [x0,x1,z0,z1,n,v] of [[50,95,-62,30,90,.3],[26,95,-95,-54,60,.24],[-95,-52,56,95,30,.24],[20,45,-33,38,60,.26]])
        for(let i=0;i<n;i++)b.dab(mix(x0,x1,r()),mix(z0,z1,r()),4+r()*8,3+r()*5,1,v,r()*3);
      b.slab(62,67,-60,28,2,.5,1.5);b.slab(80,84,-60,28,2,.42,1.5);
      // Sandy scars on the slope towards the yard.
      for(let i=0;i<70;i++){const z=-32+r()*68,x=20+r()*r()*20;b.dab(x,z,.5+r()*1.2,.8+r()*2,2,.14+r()*.18,(r()-.5)*.7)}
      for(let i=0;i<60;i++)b.dab(19+r()*26,-33+r()*70,1+r()*2,1+r()*2,1,i%2?.2:-.4,r()*3);
      sandRun(b);
      for(let i=0;i<60;i++)b.dab(-48+r()*27,-38+r()*80,.6+r(),.5+r()*.8,2,.2,r()*3)
    }else for(let i=0;i<110;i++)b.dab(19+r()*26,-33+r()*70,1+r()*2.6,.6+r(),1,.2,.4);
    b.slab(house.long.x0,house.long.x1,house.long.z0,house.long.z1,0,-.4,1.4);
    b.only(pieces,['path','road','slab','rubber','court'],()=>{
      b.fill(.5,0,winter?.7:.08);
      for(let i=0;i<700;i++)b.dab(any(),any(),1+r()*3,.6+r()*1.4,0,i%2?.05:-.1,r()*3);
      if(winter){
        for(const g of grounds)if(g.k==='path'&&(g.z1<0||g.z0>66||g.x1>40))sweep(b,g,r);
        // Tyres clear two lanes on every street.
        for(const g of grounds)if(g.k==='road'){
          const s=min(g.x1-g.x0,g.z1-g.z0),m=(g.along?g.z0+g.z1:g.x0+g.x1)/2;
          for(const k of g.kerbed?[-.37,-.16,.16,.37]:[-.22,.22])g.along?b.slab(g.x0,g.x1,m+k*s-.4,m+k*s+.4,2,-.75,.7):b.slab(m+k*s-.4,m+k*s+.4,g.z0-.5,g.z1+.5,2,-.75,.7)
        }
        for(let i=0;i<500;i++)b.dab(any(),any(),.6+r()*2,.5+r(),2,i%2?.15:-.2,r()*3)
      }else{
        // Wheels polish the street and push the sand to its kerbs.
        for(const k of [-.37,-.16,.16,.37])b.slab(-reach,reach,73+k*8-.35,73+k*8+.35,0,-.1,.5);
        for(let i=0;i<260;i++)b.dab(any(),i%2?69.2+r()*.5:76.8-r()*.5,1+r()*3,.2+r()*.4,2,.12+r()*.2);
        for(let i=0;i<26;i++){const x=any(),z=70+r()*6;b.rect(x,x+1+r()*4,z,z+.8+r()*1.2,0,-.12-r()*.1)}
      }
    })
  })
}

// ---- The hill and the way round the end of the house, 4 cm per pixel.
export const trodUp=[tracks.gully,tracks.steps,tracks.foot].map(t=>{const c=curve(t);return c.getSpacedPoints(ceil(c.getLength()/.24))});
// Sand or trodden snow: here grows nothing.
export const onTrack=(x,z,r=0)=>hypot(x-fan.x,z-fan.z)<fan.r+r||trodUp.some((l,k)=>l.some((p,i)=>hypot(p.x-x,p.z-z)<(k?.4:.62-.2*i/l.length)+r));
const lane=(x,z)=>{const u=x-run.from.x,v=z-run.from.z,l=hypot(run.to.x-run.from.x,run.to.z-run.from.z),a=(run.to.x-run.from.x)/l,b=(run.to.z-run.from.z)/l;return {s:u*a+v*b,t:abs(u*b-v*a),l}};
export const onRun=(x,z,r=0)=>{const q=lane(x,z);return q.s>-1&&q.s<q.l+1&&q.t<run.half+r};
// Pale sand, rosy in the sun: narrow above, a fan three metres wide below, and hundreds of small
// dents of shoes and paws in it.
function gullySand(b,r){
  const l=trodUp[0],n=l.length;
  l.forEach((p,i)=>{
    const u=i/n,w=.62-.26*u;
    b.dab(p.x,p.z,w*1.7,w*1.6,1,.3);
    for(let j=0;j<4;j++)b.dab(p.x+(r()-.5)*w,p.z+(r()-.5)*w,w*(.6+r()*.35),w*(.5+r()*.35),2,.44,r()*3);
    // Frayed edges, where the grass holds on.
    if(i%2)b.dab(p.x+(r()-.5)*w*3.4,p.z+(r()-.5)*w*3.4,.2+r()*.3,.14+r()*.2,2,.4,r()*3)
  });
  for(let i=0;i<120;i++){const a=r()*6.3,d=sqrt(r())*fan.r;b.dab(fan.x+d*cos(a)*.85,fan.z+d*sin(a)*1.05,.3+r()*.45,.22+r()*.34,2,.42,r()*3)}
  for(let i=0;i<34;i++){const a=r()*6.3,d=fan.r*(.95+r()*.6);b.dab(fan.x+d*cos(a)*.85,fan.z+d*sin(a)*1.1,.16+r()*.3,.12+r()*.2,2,.4,r()*3)}
  const dents=(x,z)=>{const t=r()*3,k=.07+r()*.05;b.dab(x,z,k*1.7,k,0,-.3,t);b.dab(x+.05,z+.06,k*1.5,k*.7,0,.2,t)};
  for(let i=0;i<260;i++){const a=r()*6.3,d=sqrt(r())*fan.r*.95;dents(fan.x+d*cos(a)*.85,fan.z+d*sin(a))}
  l.forEach((p,i)=>{for(let j=0;j<4;j++)dents(p.x+(r()-.5)*.9,p.z+(r()-.5)*.9)})
}
function hillChart(pieces,winter){
  return chart(height,512,1024,b=>{
    const r=seed(winter?911:707),dark=winter?.6:1,lx=()=>height.x+r()*height.w,lz=()=>height.z+r()*height.d,{short}=house;
    const near=p=>p.x>height.x-2&&p.x<height.x+height.w+1&&p.z>height.z-1&&p.z<height.z+height.d+1;
    b.fill(.5,winter?.1:.16,0);
    for(let i=0;i<60;i++)b.dab(lx(),lz(),1.4+r()*3.4,1.2+r()*2.4,0,i%2?.05:-.1,r()*3);
    for(let i=0;i<80;i++)b.dab(lx(),lz(),.7+r()*2.4,.6+r()*1.5,1,winter?.2+r()*.14:i%3?.16:-.35,r()*3);
    const down=(u,side)=>[mix(run.from.x,run.to.x,u)+side,mix(run.from.z,run.to.z,u)];
    if(winter){
      for(let i=0;i<110;i++){const x=lx(),z=lz(),s=.6+r()*1.1;b.dab(x+.2,z+.16,s*1.5,s*.5,1,.22,.5);b.dab(x-.15,z-.16,s*1.4,s*.42,0,.05,.5)}
      const lumps=(x,z,q,n)=>{for(let i=0;i<n;i++){const a=r()*6.3,d=q*sqrt(r()),k=.05+r()*.09,u=x+d*cos(a),v=z+d*.85*sin(a);b.dab(u,v,k*1.4,k,2,i%3?-.6:.3,r()*3);b.dab(u+.04,v+.04,k*1.2,k*.8,i%2,i%2?.6:.1,r()*3)}};
      for(const l of trodUp)l.forEach((p,i)=>{
        b.dab(p.x+(r()-.5)*.2,p.z+(r()-.5)*.2,.4,.36,2,.36,r()*3);if(i%2)b.dab(p.x+(r()-.5)*.7,p.z+(r()-.5)*.7,.3,.22,2,.14,r()*3);lumps(p.x,p.z,.5,5)
      });
      // The gully has been worn shiny, and at its foot everybody has stamped about.
      trodUp[0].forEach((p,i,l)=>{const q=l[min(l.length-1,i+2)],o=l[max(0,i-2)],turn=Math.atan2(q.z-o.z,q.x-o.x);b.dab(p.x,p.z,.62,.46,1,.3,turn);b.dab(p.x,p.z,.5,.2,0,.12,turn);if(i%2)b.dab(p.x,p.z,.7,.1,1,.3,turn)});
      lumps(fan.x+.3,fan.z,1.7,170);for(let i=0;i<26;i++){const a=r()*6.3,d=sqrt(r())*fan.r;b.dab(fan.x+d*cos(a),fan.z+d*sin(a),.3+r()*.4,.24+r()*.3,2,.26,r()*3)}
      // The run is polished: bluish and smooth, with the churned snow of many boots at its end.
      for(let i=0;i<60;i++){const [x,z]=down(r(),(r()-.5)*2.2);b.dab(x,z,.5+r()*.5,1.1+r()*1.4,1,.14,-.28)}
      for(let i=0;i<40;i++){const a=r()*6.3,d=sqrt(r())*2.4;b.dab(run.to.x+d*cos(a),run.to.z+1.4+d*.8*sin(a),.3+r()*.5,.24+r()*.3,2,.24,r()*3)}
      lumps(run.to.x-.2,run.to.z+1.6,2.2,190);lumps(crest.x-1,crest.z,2.1,200);
      for(let i=0;i<30;i++){const a=r()*6.3,d=sqrt(r())*2.2;b.dab(crest.x-.9+d*cos(a),crest.z+d*.9*sin(a),.3+r()*.4,.24+r()*.3,2,.24,r()*3)}
    }else{
      for(let i=0;i<120;i++)b.dab(lx(),lz(),.5+r()*1.3,.4+r()*.9,1,i%2?.24:-.5,r()*3);
      for(let i=0;i<60;i++)b.dab(lx(),lz(),.4+r()*.8,.3+r()*.6,0,i%2?.09:-.17,r()*3);
      // The top is dry and warm.
      for(let i=0;i<26;i++)b.dab(crest.x+(r()-.5)*7,crest.z+(r()-.5)*8,.8+r()*1.4,.7+r()*1.2,1,.3,r()*3);
      const crumbs=(x,z,q,n)=>{for(let i=0;i<n;i++){const a=r()*6.3,d=q*sqrt(r()),k=.03+r()*.05;b.dab(x+d*cos(a),z+d*.85*sin(a),k*1.3,k,0,i%3?-.42:.2,r()*3)}};
      for(const l of trodUp.slice(1))l.forEach((p,i)=>{
        const k=min(1,.6+min(i,l.length-1-i)*.1);
        b.dab(p.x,p.z,.9,.84,1,.2);
        for(let j=0;j<3;j++)b.dab(p.x+(r()-.5)*.46,p.z+(r()-.5)*.46,.28+r()*.22,.24+r()*.18,2,.34*k,r()*3);
        if(i%2)b.dab(p.x+(r()-.5)*.3,p.z+(r()-.5)*.3,.26,.2,0,-.16,r()*3);
        crumbs(p.x,p.z,.4,4);
        if(i%3===0)b.dab(p.x+(r()-.5)*1.3,p.z+(r()-.5)*1.3,.34,.24,2,.22,r()*3)
      });
      sandRun(b);gullySand(b,r);
      // Cardboard has pressed the grass flat: a pale even lane with a few bare streaks.
      for(let i=0;i<150;i++){const u=r(),[x,z]=down(u,(r()-.5)*2.1);b.dab(x,z,.42+r()*.5,1.2+r()*1.5,1,.13,-.28);if(i%3===0)b.dab(x,z,.3+r()*.4,1+r(),0,.05,-.28)}
      for(let i=0;i<34;i++){const u=.08+r()*.84,[x,z]=down(u,(r()-.5)*1.5);b.dab(x,z,.09+r()*.13,.5+r()*.9,2,.3+r()*.22,-.28)}
      for(let i=0;i<46;i++){const a=r()*6.3,d=sqrt(r())*2;b.dab(run.to.x-.1+d*cos(a),run.to.z+1.5+d*.8*sin(a),.26+r()*.5,.2+r()*.32,2,.2,r()*3)}
      for(let i=0;i<40;i++){const a=r()*6.3,d=sqrt(r())*1.9;b.dab(crest.x-.8+d*cos(a),crest.z+.3+d*.9*sin(a),.26+r()*.5,.2+r()*.34,2,.2,r()*3)}
      for(const p of hillside)if(p.kind==='bench')for(let i=0;i<8;i++)b.dab(p.x+sin(p.ry)*.45+(r()-.5)*p.w,p.z+(r()-.5)*p.d*.7,.32,.24,2,.32,r()*3);else b.dab(p.x,p.z,.36,.32,2,.6);
      for(const t of wildwood.trees)b.dab(t.x,t.z,.52,.46,2,.86);
      for(const g of grounds)if(g.k==='path'&&g.x1>16&&g.z1>20&&g.z0<48&&g.x1<49)for(let i=0,n=min(40,g.x1-g.x0+g.z1-g.z0)*.6;i<n;i++){
        const v=r()<.5,x=v?r()<.5?g.x0:g.x1:mix(g.x0,min(g.x1,36),r()),z=v?mix(g.z0,g.z1,r()):r()<.5?g.z0:g.z1,q=.2+r()*.38;b.dab(x,z,v?q*.8:q*1.6,v?q*1.6:q*.8,2,.36+r()*.44)
      }
    }
    b.slab(arch.x1,short.x1,short.z0,short.z1,0,-.36*dark,1.5);
    for(const p of busy)if(near({x:p.x0,z:p.z0}))b.slab(p.x0-.04,p.x1+.04,p.z0-.04,p.z1+.04,0,-.3*dark,p.h>1.6?.5:.16);
    for(const t of wildwood.trees)b.dab(t.x,t.z,.9,.9,0,-.26*dark);
    for(const t of wildwood.bushes)b.dab(t.x,t.z,1,1,0,-.55*dark);
    b.only(pieces,['path'],()=>{
      if(winter){
        b.fill(.5,0,.78);
        for(const g of grounds)if(g.k==='path'&&g.x1>16&&g.z1>20&&g.z0<48)sweep(b,g,r);
        for(let i=0;i<140;i++)b.dab(lx(),lz(),.25+r()*.7,.2+r()*.35,2,i%2?.14:-.2,r()*3);
        for(let i=0;i<70;i++)b.dab(lx(),lz(),.6+r()*1.6,.5+r(),0,i%2?.04:-.12,r()*3)
      }else{
        b.c.globalAlpha=.8;b.fill(.5,.04,.02);b.c.globalAlpha=1;
        for(let i=0;i<170;i++)b.dab(lx(),lz(),.35+r()*1.7,.3+r()*.9,0,i%2?.05:-.13,r()*3);
        // Shoes carry the sand of the hill along.
        // It lies in thin veils before the bench, and gets thinner on the way.
        for(let i=0;i<70;i++){const d=r()*r()*2.8;b.dab(19.8-d,fan.z-.3+(r()-.5)*(3.4+d),.3+r()*.7,.14+r()*.3,2,.3*(1-d/3.2),r()*.6-.3)}
        for(let i=0;i<40;i++){const z=27+r()*18;b.dab(17.9+r()*1.9,z,.2+r()*.6,.2+r()*.5,2,.13,r()*3)}
      }
    });
    b.only(pieces,['lawn','path'],()=>{
      b.c.globalCompositeOperation='multiply';b.c.lineWidth=.3;b.c.strokeStyle=winter?'rgba(120,255,255,.16)':'rgba(70,255,255,.3)';
      b.c.beginPath();for(const k of plan.kerbs)k.line.forEach(([x,z],i)=>i?b.c.lineTo(x,z):b.c.moveTo(x,z));b.c.stroke()
    })
  })
}

const num=v=>v.toFixed(2),over=(map,{x,z,w,d},more='')=>`at=vGround-vec2(${num(x)},${num(z)});rim=min(at,vec2(${num(w)},${num(d)})-at);${more}
        place=mix(place,texture2D(${map},at/vec2(${num(w)},${num(d)})).rgb,smoothstep(0.,1.1,min(rim.x,rim.y)));`;
// One shader for every ground: tile, map of the yard, and a cover that first
// fills the joints and gaps of the tile, then hides it.
// `side`: where the third map lies, west of the house or on the hill.
function surface(map,maps,{cover,tint,knee,wild,dust,soft=.24},side=west){
  const m=new T.MeshLambertMaterial({map,vertexColors:true});
  // Whoever clears the scene looks for textures among the fields of a material.
  m.yardMap=maps[0];m.landMap=maps[1];m.westMap=maps[2];m.southMap=maps[3];
  if(wild)m.defines={WILD:''};if(dust)m.defines={DUST:''};
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{yardMap:{value:maps[0]},landMap:{value:maps[1]},westMap:{value:maps[2]},southMap:{value:maps[3]},cover:{value:new T.Color(cover)},
      tint:{value:new T.Vector3(...tint)},knee:{value:new T.Vector2(...knee)}});
    s.vertexShader='varying vec2 vGround;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGround=position.xz;');
    s.fragmentShader='varying vec2 vGround;uniform sampler2D yardMap,landMap,westMap,southMap;uniform vec3 cover,tint;uniform vec2 knee;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`
        vec3 fine=texture2D(map,vMapUv).rgb;float grit=dot(fine,vec3(.3333));
        #ifdef DUST
          grit=fine.b;fine=fine.rrr;
        #endif
        #ifdef WILD
          // The same tile turned another way fills irregular patches, and a
          // larger copy takes over in the distance: no repeats to be seen.
          vec2 p=vGround*.62;float patch_=sin(p.x+1.9*sin(p.y*.7))+sin(p.y*1.3+1.6*sin(p.x*.6));
          fine=mix(fine,texture2D(map,mat2(-.63,.78,-.78,-.63)*vMapUv+.37).rgb,smoothstep(-.3,.3,patch_));
          float away=smoothstep(2.5,14.,length(vViewPosition));
          fine=mix(fine,texture2D(map,mat2(.27,.19,-.19,.27)*vMapUv+.31).rgb,.12+.5*away);
          grit=dot(fine,vec3(.3333));
        #endif
        // From the wide map to the sharp ones. Along the outer wall the border of
        // the yard steps back into the house.
        vec3 place=texture2D(landMap,(vGround+${reach}.)/${2*reach}.).rgb;vec2 at,rim;
        ${over('westMap',side)}${over('southMap',south)}
        ${over('yardMap',yard,'rim.x=min(rim.x,at.x-1.8*smoothstep(-20.,-18.,vGround.y));')}
        diffuseColor.rgb*=pow(fine,vec3(2.2))*place.r*2.*mix(vec3(1.),tint,place.g);`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        float grain=clamp((grit-knee.x)/(knee.y-knee.x),0.,1.);
        float lid=smoothstep(grain*.72,grain*.72+${soft.toFixed(2)},place.b);
        diffuseColor.rgb=mix(diffuseColor.rgb,cover*(.9+.16*grain)*mix(1.,place.r*2.,.7),lid);`)
  };
  m.customProgramCacheKey=()=>'yard-ground'+(wild?1:dust?2:0)+soft+side.x;
  return m
}

const plan=survey();

// White lines of the car park, the street and the crossings. The courts have none.
function markings(grain,plate){
  // Fresh paint is brighter than any concrete.
  const y=.008,white=new T.Color().setRGB(1.24,1.2,1.12);
  const shape=(sheet,pts)=>{
    const q=pts.map(([x,z])=>sheet.dot(x,y,z,white,...(sheet===grain?[x*.8,z*.8]:plates(x,z))));
    for(let i=2;i<q.length;i++)sheet.tri(q[0],q[i-1],q[i])
  };
  const bar=(x0,x1,z0,z1,sheet=grain)=>shape(sheet,[[x0,z0],[x0,z1],[x1,z1],[x1,z0]]);
  const arrow=(x,z,dx,dz,l,sheet)=>{
    const at=(u,v)=>[x+dx*u-dz*v,z+dz*u+dx*v];
    shape(sheet,[at(-l/2,-.08),at(-l/2,.08),at(l/2-.8,.08),at(l/2-.8,-.08)]);shape(sheet,[at(l/2-.85,-.26),at(l/2-.85,.26),at(l/2,0)])
  };
  for(const [n,at] of [[21,i=>[-32,-27.62,-17.5+i*2.6]],[9,i=>[47.45,51.8,-5.9+i*2.6]],[6,i=>[56.6,60.9,1.9+i*2.6]]])for(let i=0;i<=n;i++){
    const [a,b,c]=at(i);n===21?bar(a,b,c-.06,c+.06,plate):bar(c-.06,c+.06,a,b,plate)
  }
  // The far row, and the places kept for those who find it hard to walk: a sign on
  // the ground, to be read from the path, and stripes where a door swings open.
  const brush=(pts,w)=>{for(let i=1;i<pts.length;i++){const [a,b]=pts[i-1],[c,d]=pts[i],l=hypot(c-a,d-b),u=(c-a)/l*w/2,v=(d-b)/l*w/2;shape(plate,[[a-v-u*.6,b+u-v*.6],[c-v+u*.6,d+u+v*.6],[c+v+u*.6,d-u+v*.6],[a+v-u*.6,b-u-v*.6]])}};
  const chair=(x,z,s)=>{
    const at=([u,v])=>[x-v*s,z-u*s],ring=(cu,cv,r,a,b,n)=>[...Array(n+1)].map((_,i)=>{const t=mix(a,b,i/n);return at([cu+cos(t)*r,cv+sin(t)*r])});
    brush(ring(-.06,-.3,.36,.1,-PI*1.28,14),.1);brush([[-.09,.42],[-.07,0],[.24,0],[.42,-.46],[.58,-.4]].map(at),.115);brush([[-.08,.24],[.2,.24]].map(at),.09);shape(plate,ring(-.1,.64,.125,0,PI*2*11/12,11))
  };
  const stripes=(x0,x1,z,w)=>{for(let x=x0+.35;x<x1-.55;x+=.62)shape(plate,[[x,z-w/2],[x-.3,z+w/2],[x-.08,z+w/2],[x+.22,z-w/2]])};
  for(let i=0;i<7;i++)bar(-40.8,-36.55,17.04+i*2.6,17.16+i*2.6,plate);
  chair(-38.7,23.6,1);stripes(-40.8,-36.5,22.62,.44);stripes(-40.8,-36.5,24.58,.44);
  chair(-29.9,-8.66,1.1);chair(-29.9,-5.54,1.1);
  bar(-32,-27.62,-7.62,-7.52,plate);bar(-32,-27.62,-6.68,-6.58,plate);stripes(-32,-27.55,-7.34,.36);stripes(-32,-27.55,-6.86,.36);
  for(const z of [38.6,21,2.8,-13.4])arrow(-34.3,z,0,-1,2.4,plate);
  arrow(-34.4,58,0,-1,2.4,plate);arrow(-1.6,62.9,0,-1,2.2,plate);arrow(7,54.2,1,0,2.4,plate);arrow(14.6,54.2,1,0,2.4,plate);
  for(const [a,b] of north)for(let i=0;i<floor((b-a)/.8);i++)bar(-7,-3.8,a+.25+i*.8,a+.7+i*.8);
  for(const [a,b] of north)for(let x=-60;x<18;x+=4)if(x<-9||x>-3)bar(x,x+1.7,(a+b)/2-.05,(a+b)/2+.05);
  // The street: a crossing on the way to school, a line to stop at, dashes.
  for(let i=0;i<10;i++)bar(-3.8,-.2,69.2+i*.79,69.66+i*.79);
  bar(-5.4,-5,73.2,76.8);bar(1,1.4,69.2,72.8);
  for(let x=-91;x<92;x+=4.5)if(x<-17||x>12)bar(x,x+2.2,72.94,73.06);
  bar(-15,-5.4,72.94,73.06);bar(1.4,11,72.94,73.06);
  for(const [x,z,d] of [[-12,75,1],[8,71,-1],[-44,75,1],[42,71,-1]])arrow(x,z,d,0,2.8,grain)
}

// Flat kerbstones, level with the paving. uv counts the metres along the
// border: the shader cuts the stones there, so a long kerb stays one strip.
function kerb(sheet,line,color,from){
  const w=.078,h=.013,top=new T.Color(color),foot=top.clone().multiplyScalar(.55);
  let last,s=from;
  line.forEach(([x,z],i)=>{
    const a=line[max(0,i-1)],b=line[min(line.length-1,i+1)],l=hypot(b[0]-a[0],b[1]-a[1]),nx=(b[1]-a[1])/l,nz=(a[0]-b[0])/l;
    if(i)s+=hypot(x-a[0],z-a[1]);
    const row=[[-1.14,-.03,-.7,foot],[-1,h,-.12,top],[1,h,.12,top],[1.14,-.03,.7,foot]].map(([o,y,n,c])=>
      sheet.dot(x+nx*w*o,y,z+nz*w*o,c,s,1,nx*n,sqrt(1-n*n),nz*n));
    if(last)for(let j=0;j<3;j++)sheet.i.push(last[j],last[j+1],row[j+1],last[j],row[j+1],row[j]);
    last=row
  })
}

// Blades take the light of the lawn below them (their normal points up), so a
// tuft reads as thicker grass, not as an object standing on it.
function tuft(sheet,x,z,size,rnd,low,high,n=4){
  const y=heightAt(x,z),spin=rnd()*6.3;
  for(let i=0;i<n;i++){
    const a=spin+i*6.3/n+rnd()*.8,h=size*(.7+rnd()*.5),out=size*(.2+rnd()*.42),w=size*.13+.004;
    const px=x+cos(a)*size*.12,pz=z+sin(a)*size*.12,b=a+1.57;
    const p=sheet.dot(px-cos(b)*w,y-.01,pz-sin(b)*w,low),q=sheet.dot(px+cos(b)*w,y-.01,pz+sin(b)*w,low);
    sheet.i.push(p,q,sheet.dot(px+cos(a)*out,y+h,pz+sin(a)*out,high))
  }
}
function flower(sheet,x,z,h,r,petal,heart,rnd,n=6){
  const y=heightAt(x,z),a=rnd()*6,lean=(rnd()-.5)*.03;
  sheet.i.push(sheet.dot(x-.005,y,z,0x6d9c3e),sheet.dot(x+.005,y,z,0x6d9c3e),sheet.dot(x+lean,y+h,z,0x8ab74c));
  const mid=sheet.dot(x+lean,y+h+r*.42,z,heart),ring=[];
  for(let i=0;i<n;i++)ring.push(sheet.dot(x+lean+r*cos(a+i*2*PI/n),y+h,z+r*sin(a+i*2*PI/n),petal));
  ring.forEach((p,i)=>sheet.i.push(mid,ring[(i+1)%n],p))
}

// Drains of the paths and of the lawn: x, z and size.
const hatches=[[-5.3,-4.2,.86],[-6.9,11.4,.86],[-9.7,-19.7,.86],[13.4,1.6,.8],[2.6,25.6,.8],[-15.7,-22.7,1.05],[-1.1,-.3,1.05],
  [-26.5,1.9,.86],[-26.4,28.8,.86],[-13.4,46.3,.86],[7.2,46.4,.86],[-24.2,4.4,1.05],[-28.7,61.2,1.05],[-34.9,13.4,.9],[-33.7,49.6,.9],[2.4,53.6,.9]];
// The round head of a clover: a little tent of five sides.
function head(sheet,x,z,h,r,rnd){
  const a=rnd()*6,y=heightAt(x,z)+h,ring=[],mid=sheet.dot(x,y+r*1.15,z,0xf6cddd);
  sheet.i.push(sheet.dot(x-.005,y-h,z,0x4f8440),sheet.dot(x+.005,y-h,z,0x4f8440),sheet.dot(x,y,z,0x6fa24b));
  for(let i=0;i<5;i++)ring.push(sheet.dot(x+r*cos(a+i*1.2566),y,z+r*sin(a+i*1.2566),0xdf95b6));
  ring.forEach((p,i)=>sheet.i.push(mid,ring[(i+1)%5],p))
}

const clear=(x,z,r=.1)=>!blocks.some(b=>x>b.x0-r&&x<b.x1+r&&z>b.z0-r&&z<b.z1+r)&&
  !trees.some(t=>hypot(x-t.x,z-t.z)<t.r+r)&&!bushes.some(t=>hypot(x-t.x,z-t.z)<t.r)&&!hatches.some(h=>hypot(x-h[0],z-h[1])<h[2]/2)&&hypot(x-spruce.x,z-spruce.z)>spruce.r*.8;
// The same for the street side, where bare soil has to stay bare as well.
const grassy=(x,z,r=.1)=>groundAt(x,z).k==='lawn'&&clear(x,z,r)&&!trodden(x,z,r)&&!front.trees.some(t=>hypot(x-t.x,z-t.z)<t.r+r)&&
  !front.bushes.some(t=>hypot(x-t.x,z-t.z)<t.r)&&!front.flowerbeds.some(f=>abs(x-f.x)<f.w/2+r&&abs(z-f.z)<f.d/2+r);
const inFront=(x,z)=>x>-38&&x<19.5&&z>-22&&z<67&&(x<-20.2||z>39.7);
const atHill=(x,z)=>x>15.7&&x<35&&z>0&&z<48;
const inYard=(x,z)=>x>site.x0-.4&&x<18&&z>site.z0-1.5&&z<site.z1;
const borders=plan.kerbs.filter(k=>k.line.length===2&&(k.a.k==='lawn')!==(k.b.k==='lawn')).map(k=>{
  const [[ax,az],[bx,bz]]=k.line,l=hypot(bx-ax,bz-az),up=ax===bx,s=k.a.k==='lawn'?-1:1;
  return {ax,az,ux:(bx-ax)/l,uz:(bz-az)/l,nx:up?s:0,nz:up?0:s,l,other:s<0?k.b:k.a}
});

function growth(sheet,winter){
  const r=seed(2020),low=winter?0xb9a67e:0x55893a,tips=winter?[0xd9c693,0xcdb583,0xe3d3a6]:[0x93bd56,0x87b24d,0xa3c861,0x7dab49];
  const near=borders.filter(b=>inYard(b.ax,b.az)&&inYard(b.ax+b.ux*b.l,b.az+b.uz*b.l)),total=near.reduce((s,b)=>s+b.l,0);
  const edges=winter?46:440;
  for(let i=0,k=0,s=0;i<edges;i++){
    const d=(i+r())*total/edges;while(k<near.length-1&&d>s+near[k].l)s+=near[k++].l;
    const b=near[k],t=d-s,o=(winter?.9:.1)+r()*r()*.4,x=b.ax+b.ux*t+b.nx*o,z=b.az+b.uz*t+b.nz*o;
    if(clear(x,z)&&groundAt(x,z).k==='lawn')tuft(sheet,x,z,.05+r()*.05,r,low,tips[floor(r()*tips.length)],winter?3:4)
  }
  // Loose clusters, most of them on the meadow.
  for(let i=0,made=0,want=winter?44:100;made<want&&i<2000;i++){
    const m=made<want*.55,cx=m?mix(meadow.x0,meadow.x1,r()):mix(site.x0,18,r()),cz=m?mix(meadow.z0,meadow.z1,r()):mix(site.z0-1,site.z1,r());
    if(groundAt(cx,cz).k!=='lawn'||!clear(cx,cz,.3))continue;
    made++;
    for(let k=0;k<(winter?2:4);k++){
      const x=cx+(r()-.5)*.6,z=cz+(r()-.5)*.6;
      if(groundAt(x,z).k==='lawn'&&clear(x,z))tuft(sheet,x,z,(winter?.12:.07)+r()*(m?.09:.05),r,low,tips[floor(r()*tips.length)],winter?3:4)
    }
  }
  for(let i=0;i<(winter?20:50);i++){
    const x=19+r()*9,z=-26+r()*58;
    if(z<2)tuft(sheet,x,z,.18+r()*.16,r,winter?low:0x7f9444,winter?tips[i%3]:0xbcc266,4)
  }
  if(winter)return;
  const place=(n,box,act)=>{for(let i=0,k=0;k<n&&i<n*12;i++){
    const x=mix(box.x0,box.x1,r()),z=mix(box.z0,box.z1,r());if(groundAt(x,z).k==='lawn'&&clear(x,z,.2)){act(x,z);k++}}};
  for(let i=0;i<20;i++)place(1,meadow,(x,z)=>{
    for(let k=0;k<5;k++){const a=x+(r()-.5)*1.1,b=z+(r()-.5)*1.1;if(clear(a,b)&&groundAt(a,b).k==='lawn')
      i%2?flower(sheet,a,b,.07+r()*.05,.036,0xffc62e,0xffe071,r):flower(sheet,a,b,.05+r()*.04,.027,0xf6dfe4,0xfffaf2,r,5)}
  });
  for(let i=0,k=0;k<150&&i<900;i++){
    const m=k<125,b=m?meadow:site,x=mix(b.x0,b.x1,r()),z=mix(b.z0,b.z1,r());
    if(groundAt(x,z).k==='lawn'&&clear(x,z)){k++;head(sheet,x,z,.045+r()*.055,.019+r()*.009,r)}
  }
  const g=rubber.find(p=>p.color==='sand');
  for(let i=0;i<34;i++){
    // Weeds follow the seams of the mats.
    const along=i%2,x=along?mix(g.x0,g.x1,r()):g.x0+.5*floor(r()*17),z=along?g.z0+.5*floor(r()*11):mix(g.z0,g.z1,r());
    if(clear(x,z,.1))tuft(sheet,x,z,.035+r()*.05,r,0x54803a,[0x7fae4c,0x8dba55][i%2],5)
  }
  place(18,site,(x,z)=>flower(sheet,x,z,.05+r()*.05,.028,0xffc62e,0xffe071,r));
  place(14,site,(x,z)=>flower(sheet,x,z,.04+r()*.03,.02,0xf4e6e4,0xfffaf2,r,5))
}

// The lawns towards the street are mown less often than the yard, and on the
// glade nobody touches the clover and the daisies.
function frontGrowth(sheet,winter){
  const r=seed(3131),low=winter?0xb9a67e:0x55893a,tips=winter?[0xd9c693,0xcdb583,0xe3d3a6]:[0x93bd56,0x87b24d,0xa3c861,0x7dab49];
  const tip=()=>tips[floor(r()*tips.length)],n=winter?3:4;
  const near=borders.filter(b=>inFront(b.ax,b.az)&&inFront(b.ax+b.ux*b.l,b.az+b.uz*b.l)),total=near.reduce((s,b)=>s+b.l,0);
  const edges=winter?40:round(total*.8);
  for(let i=0,k=0,s=0;i<edges;i++){
    const d=(i+r())*total/edges;while(k<near.length-1&&d>s+near[k].l)s+=near[k++].l;
    const b=near[k],t=d-s,o=(winter?.9:.1)+r()*r()*.4,x=b.ax+b.ux*t+b.nx*o,z=b.az+b.uz*t+b.nz*o;
    if(grassy(x,z))tuft(sheet,x,z,.05+r()*.06,r,low,tip(),n)
  }
  const spot=(box,m=.1)=>{for(let i=0;i<20;i++){const x=mix(box.x0,box.x1,r()),z=mix(box.z0,box.z1,r());if(grassy(x,z,m))return [x,z]}return null};
  const strips=[{x0:-25.5,x1:-20.6,z0:-17.4,z1:45.2},{x0:-20,x1:17,z0:40.2,z1:45.2},glade];
  const skirt=(x,z,q,count,size)=>{for(let i=0;i<count;i++){
    const a=r()*6.3,u=x+q*cos(a)*(1+r()*.5),v=z+q*sin(a)*(1+r()*.5);if(groundAt(u,v).k==='lawn')tuft(sheet,u,v,size*(.7+r()*.6),r,low,tip(),n)}};
  for(let i=0;i<(winter?40:96);i++){
    const g=i%2?glade:strips[i%4?1:0],p=spot(g,.3);if(!p)continue;
    for(let k=0;k<(winter?2:4);k++){const x=p[0]+(r()-.5)*.6,z=p[1]+(r()-.5)*.6;if(grassy(x,z))tuft(sheet,x,z,(winter?.12:.075)+r()*(g===glade?.1:.05),r,low,tip(),n)}
  }
  // The mower cannot reach under a rail, behind a post or around a trunk.
  for(const q of front.rail)for(let i=0,m=(q.x1-q.x0+q.z1-q.z0)*(winter?.5:2.4);i<m;i++)
    tuft(sheet,mix(q.x0,q.x1,r())+(q.id==='low'?(r()-.5)*.3:0),mix(q.z0,q.z1,r())+(q.id==='low'?0:(r()-.5)*.3),.1+r()*.12,r,low,tip(),n);
  for(const p of front.props)if(groundAt(p.x,p.z).k==='lawn')skirt(p.x,p.z,max(.12,min(p.w,p.d)*.5),winter?2:p.w>.3?7:5,.11);
  skirt(lime.x-.1,lime.z-.1,.42,winter?4:9,.13);
  if(winter)return;
  // Daisies: a white collar with a yellow cap.
  const daisy=(x,z)=>{
    const h=.08+r()*.08,q=.03+r()*.013,a=r()*6,y=heightAt(x,z),lx=x+(r()-.5)*.03,ring=[],cap=[];
    sheet.i.push(sheet.dot(x-.005,y,z,0x5f9040),sheet.dot(x+.005,y,z,0x5f9040),sheet.dot(lx,y+h,z,0x86b34c));
    const mid=sheet.dot(lx,y+h+.004,z,0xf4f1ea),top=sheet.dot(lx,y+h+q*.5,z,0xffd44a);
    for(let i=0;i<7;i++)ring.push(sheet.dot(lx+q*cos(a+i*.8976),y+h+(i%2?.003:-.004),z+q*sin(a+i*.8976),0xffffff));
    for(let i=0;i<4;i++)cap.push(sheet.dot(lx+q*.4*cos(a+i*1.571),y+h+.006,z+q*.4*sin(a+i*1.571),0xf2b01e));
    ring.forEach((p,i)=>sheet.i.push(mid,ring[(i+1)%7],p));cap.forEach((p,i)=>sheet.i.push(top,cap[(i+1)%4],p))
  };
  const family=(box,count,wide,act)=>{const p=spot(box,.2);if(p)for(let k=0;k<count;k++){const x=p[0]+(r()-.5)*wide,z=p[1]+(r()-.5)*wide;if(grassy(x,z))act(x,z)}};
  for(let i=0;i<38;i++)family(i<32?glade:strips[i%2],5,1,daisy);
  for(let i=0;i<16;i++)family(i<8?glade:strips[i%2],3,1.3,(x,z)=>flower(sheet,x,z,.05+r()*.06,.032,0xffc62e,0xffe071,r));
  for(let i=0;i<150;i++){const p=spot(i<122?glade:strips[i%2]);if(p)head(sheet,p[0],p[1],.045+r()*.055,.019+r()*.009,r)}
  // Chicory and yarrow stand higher by the fence and under the lime.
  for(let i=0;i<9;i++)family({x0:-31,x1:-8,z0:64.4,z1:65.9},3,.7,(x,z)=>i%3?flower(sheet,x,z,.15+r()*.1,.045,0xe9e6da,0xffffff,r,6):flower(sheet,x,z,.14+r()*.1,.03,0x7f9be6,0xc9d6ff,r));
  for(let i=0;i<4;i++)family({x0:-26.6,x1:-23.6,z0:55.4,z1:56.8},3,.6,(x,z)=>flower(sheet,x,z,.14+r()*.09,.04,0xe9e6da,0xffffff,r,6))
}

// How high the shovelled snow lies here: somebody as light as a kitten walks on top of it.
const banks=[];
export function snowAt(x,z){
  let best=0;
  for(const {b,n,rows} of banks){
    const s=(x-b.ax)*b.ux+(z-b.az)*b.uz,d=(x-b.ax)*b.nx+(z-b.az)*b.nz;
    if(s<=0||s>=b.l||d<=0||d>1.2)continue;
    const g=s/b.l*n,i=min(n-1,floor(g)),t=g-i;let h=0;
    for(const [r,w] of [[rows[i],1-t],[rows[i+1],t]]){
      const from=(r[0][0]-b.ax)*b.nx+(r[0][2]-b.az)*b.nz,to=(r[4][0]-b.ax)*b.nx+(r[4][2]-b.az)*b.nz,u=(d-from)/(to-from)*4;
      if(u>0&&u<4){const k=floor(u);h+=w*(r[k][1]+(r[k+1][1]-r[k][1])*(u-k))}
    }
    if(h>best)best=h
  }
  return best
}
// The shade of a bank, from the path to the lawn, and the slope of it at one of its points.
const profile=[0,.72,1,.5,0],shade=[0xe6edf8,0xffffff,0xffffff,0xccdaf0,0xf4f7fc].map(c=>new T.Color(c)),slope=[0,1,0];
function incline({b,n,rows},i,k){
  const row=rows[i],p=rows[max(0,i-1)][k],q=rows[min(n,i+1)][k],c=row[max(0,k-1)],d=row[min(4,k+1)];
  const along=(q[1]-p[1])/(hypot(q[0]-p[0],q[2]-p[2])||1),across=k===0||k===4?0:(d[1]-c[1])/(hypot(d[0]-c[0],d[2]-c[2])||1);
  const nx=-(b.ux*along+b.nx*across),nz=-(b.uz*along+b.nz*across),l=hypot(nx,1,nz);
  slope[0]=nx/l;slope[1]=1/l;slope[2]=nz/l;return slope
}
// Blue shade fades with the height, so a low end melts into the lawn.
const tinge=(row,k)=>tone.setScalar(1).lerp(shade[k],clamp(row[2][1]/.09));
// Soft snow gives way under everybody who walks, sits or lies in it, and the hollow stays for
// this walk: nobody is cut in two by a bank.
function trample(mesh){
  const geo=mesh.geometry,{position:P,normal:N,color:C}=geo.attributes,cells=new Map(),key=(x,z)=>floor(x)*512+floor(z),worn=new Set(),low=.007,soft=.34;
  for(const a of [P,N,C])a.setUsage(T.DynamicDrawUsage);
  banks.forEach((q,j)=>q.rows.forEach((row,i)=>{
    const seen=new Set();for(const p of row)for(const x of [-.3,.3])for(const z of [-.3,.3])seen.add(key(p[0]+x,p[2]+z));
    seen.forEach(k=>{cells.has(k)||cells.set(k,[]);cells.get(k).push([q,i,j*1000+i])})
  }));
  // Every metre is one long quad across, as flat snow needs no more. Where somebody has trodden it
  // is drawn in thirds.
  const total=banks.reduce((n,q)=>n+q.n*24,0),index=new T.BufferAttribute(P.count>65535?new Uint32Array(total):new Uint16Array(total),1);let split=true;
  index.setUsage(T.DynamicDrawUsage);geo.setIndex(index);
  function weave(){
    let c=0;const I=index.array;
    for(const q of banks)for(let j=0;j<q.n;j+=3)for(let i=j,d=q.fine[j/3]?1:3;i<j+3;i+=d)if(q.rest[i][2]+q.rest[i+d][2]>.012)for(let k=0;k<4;k++){
      const a=q.first+i*5+k,b=q.first+(i+d)*5+k;
      if(q.over){I[c++]=a;I[c++]=b+1;I[c++]=a+1;I[c++]=a;I[c++]=b;I[c++]=b+1}else{I[c++]=a;I[c++]=a+1;I[c++]=b+1;I[c++]=a;I[c++]=b+1;I[c++]=b}
    }
    geo.setDrawRange(0,c);index.needsUpdate=true;split=false
  }
  weave();
  // `r` metres round this place the snow is pressed flat. Gives how much of it had to go.
  function tread(x,z,r){
    const list=cells.get(key(x,z));let gone=0;if(!list)return 0;
    for(const [q,i,id] of list){
      const row=q.rows[i];
      for(let k=1;k<4;k++){
        const p=row[k],d=hypot(p[0]-x,p[2]-z);if(d>=r+soft||p[1]<=low)continue;
        const y=low+max(0,q.rest[i][k]-low)*ease(r*.9,r+soft,d);if(y<p[1]-4e-4){gone+=p[1]-y;p[1]=y;worn.add(id);for(const g of [floor(i/3),floor((i-1)/3)])if(g>=0&&g<q.fine.length&&!q.fine[g]){q.fine[g]=1;split=true}}
      }
    }
    return gone
  }
  function write(q,i){
    for(let k=0;k<5;k++){
      const v=q.first+i*5+k,[nx,ny,nz]=incline(q,i,k),c=tinge(q.rows[i],k);
      P.setY(v,q.rows[i][k][1]+.002+heightAt(q.rows[i][k][0],q.rows[i][k][2]));N.setXYZ(v,nx,ny,nz);C.setXYZ(v,c.r,c.g,c.b)
    }
  }
  function show(){
    if(split)weave();if(!worn.size)return;
    let a=1e9,b=-1;const done=new Set();
    worn.forEach(id=>{const q=banks[floor(id/1000)],i=id%1000;for(let k=max(0,i-1);k<=min(q.n,i+1);k++){const o=id-i+k;if(done.has(o))continue;done.add(o);write(q,k);a=min(a,q.first+k*5);b=max(b,q.first+k*5+5)}});
    worn.clear();for(const o of [P,N,C]){o.addUpdateRange(a*3,(b-a)*3);o.needsUpdate=true}
  }
  // A new walk: fresh snow has fallen.
  function heal(){for(const q of banks){q.fine.fill(0);q.rows.forEach((row,i)=>row.forEach((p,k)=>{p[1]=q.rest[i][k]}));q.rows.forEach((row,i)=>write(q,i))}weave();worn.clear();for(const o of [P,N,C]){o.clearUpdateRanges();o.needsUpdate=true}}
  return {tread,show,heal,near:(x,z)=>cells.has(key(x,z))}
}
// Shovelled snow beside the paths. It sinks near anything Lili may visit.
function drifts(sheet){
  banks.length=0;
  const r=seed(640),spots=[...sniffs,...toilets,...pigeons,...props.map(p=>({x:p.x,z:p.z,r:max(p.w,p.d)/2})),{x:-2.6,z:23.6,r:1},{x:-3.1,z:-11.9,r:.9}/* our snowman, snowman.js */,
    ...front.props.map(p=>({x:p.x,z:p.z,r:max(p.w,p.d)/2})),...front.cats.map(c=>c.ground),...front.chaseSpots,{x:party.x,z:party.z,r:1.6},
    ...[].concat(...front.dogs.map(d=>d.route.map(([x,z])=>({x,z,r:.4})))),
    ...[].concat(...worn.map(l=>[l[0],l[l.length-1]].map(p=>({x:p.x,z:p.z,r:.15})))),
    // Where one steps off onto the hill, and by the bench under the end wall.
    {x:15.6,z:(opening.z0+opening.z1)/2,r:1},{x:20.3,z:25.4,r:1.5},{x:20.2,z:43.2,r:.7},...hillside.map(p=>({x:p.x,z:p.z,r:max(p.w,p.d)/2}))];
  for(const b of borders){
    if(!['path','road','slab'].includes(b.other.k))continue;
    if(!inYard(b.ax,b.az)&&!inFront(b.ax,b.az)&&!atHill(b.ax,b.az)&&!(b.ax>-41&&b.ax<-22&&abs(b.az)<34)||b.l<1.2)continue;
    // The plough leaves more than a shovel does.
    const heap=b.other.k==='slab'?1.7:1;
    const n=3*max(2,round(b.l)),phase=r()*9,rows=[];
    // Do not let the snow run over a narrow strip into the next path.
    let wide=.95;while(wide>.3&&[.2,.5,.8].some(t=>groundAt(b.ax+b.ux*b.l*t+b.nx*(wide+.1),b.az+b.uz*b.l*t+b.nz*(wide+.1)).k!=='lawn'))wide-=.08;
    if(wide<=.4)continue;
    for(let i=0;i<=n;i++){
      const s=b.l*i/n,px=b.ax+b.ux*s,pz=b.az+b.uz*s;
      let h=(.145+.035*sin(s*.83+phase)+.02*sin(s*1.9+phase*2))*ease(0,1.1,s)*ease(0,1.1,b.l-s)*heap;
      const mx=px+b.nx*.5,mz=pz+b.nz*.5;
      for(const o of spots)h*=ease(.25,1.1,hypot(mx-o.x,mz-o.z)-(o.r||0));
      const w=wide*(.72+.2*sin(s*1.13+phase)),o=.07+.03*sin(s*1.7);
      rows.push(profile.map((p,k)=>[px+b.nx*(o+w*k/4),h*p,pz+b.nz*(o+w*k/4)]))
    }
    const q={b,n,rows,rest:rows.map(row=>row.map(p=>p[1])),first:sheet.size};banks.push(q);
    // Which way round a triangle looks up.
    const [u,v,w]=[rows[0][0],rows[0][1],rows[1][1]];q.over=(v[2]-u[2])*(w[0]-u[0])-(v[0]-u[0])*(w[2]-u[2])<0;q.fine=new Uint8Array(n/3);
    rows.forEach((row,i)=>row.forEach(([x,y,z],k)=>{const [nx,ny,nz]=incline(q,i,k);sheet.dot(x,y+.002+heightAt(x,z),z,tinge(row,k),x/3.4,z/3.4,nx,ny,nz)}))
  }
}

// Footprints, chalk, tracks, hatches and clover share one atlas.
function stamps(winter){
  return texture(1024,1024,(c,S)=>{
    // A trace of colour keeps the transparent rims from turning dark.
    c.fillStyle='rgba(255,255,255,.006)';c.fillRect(0,0,S,512);
    c.fillStyle='rgba(90,140,70,.012)';c.fillRect(0,512,S,512);
    hatch(c,640,128,winter);if(!winter)for(const x of [0,512])clover(c,x,512,x?.62:1,x);
    const o=(x,y,a,b,t=0)=>{c.beginPath();c.ellipse(x,y,a,b,t,0,7);c.fill()};
    c.fillStyle='#fff';
    o(64,42,25,34);o(64,95,19,23);c.fillRect(47,50,34,38);
    c.save();c.translate(128,0);o(64,84,27,23);o(38,84,12,15,.4);o(90,84,12,15,-.4);
    for(const [x,y,t] of [[24,52,-.45],[49,30,-.12],[79,30,.12],[104,52,.45]])o(x,y,11.5,16.5,t);c.restore();
    const g=c.createLinearGradient(256,0,384,0);
    g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.24,'#fff');g.addColorStop(.76,'#fff');g.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=g;c.fillRect(257,0,126,128);
    // Chalk: hopscotch without figures, a sun and a flower.
    const r=seed(31);
    const chalk=(color,pts)=>{
      for(let k=0;k<3;k++){
        c.strokeStyle=color;c.globalAlpha=.6;c.lineWidth=k?2.5:5.5;c.lineCap=c.lineJoin='round';c.beginPath();
        pts.forEach(([x,y],i)=>{const a=x+(r()-.5)*3.4,b=y+(r()-.5)*3.4;i?c.lineTo(a,b):c.moveTo(a,b)});c.stroke()
      }
      c.globalAlpha=1
    };
    const loop=(x,y,a,n=22)=>Array.from({length:n+1},(_,i)=>[x+a*cos(i*6.283/n),y+a*sin(i*6.283/n)]);
    const box=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]];
    c.save();c.translate(0,136);
    const pink='#ffd3dc',blue='#cdeaff',yellow='#fff0a8',white='#ffffff';
    [[8,62,white],[68,62,pink],[190,62,yellow],[312,62,blue]].forEach(([x,y,k])=>chalk(k,box(x,y,60,58)));
    for(const x of [129,251]){chalk(white,box(x,32,60,58));chalk(white,box(x,92,60,58))}
    chalk(pink,[[374,62],[396,64],[408,78],[410,92],[404,108],[392,118],[374,120]]);
    c.restore();
    c.save();c.translate(0,300);
    chalk(yellow,loop(90,100,40));for(let i=0;i<10;i++){const a=i*.6283;chalk(yellow,[[90+53*cos(a),100+53*sin(a)],[90+80*cos(a),100+80*sin(a)]])}
    chalk(yellow,[[72,106],[80,116],[92,119],[104,115],[110,105]]);for(const x of [77,103])chalk(yellow,loop(x,90,2,6));
    for(let i=0;i<6;i++)chalk(pink,loop(275+30*cos(i*1.047),70+30*sin(i*1.047),17,12));chalk(yellow,loop(275,70,13,12));
    chalk('#c6f0c4',[[275,120],[272,160],[276,202]]);chalk('#c6f0c4',[[274,176],[300,150],[318,152],[302,172],[274,178]]);
    chalk(pink,[[420,170],[390,130],[384,106],[396,92],[412,96],[420,110],[430,95],[446,92],[456,106],[450,130],[420,170]]);
    c.restore();
    // For the street side: a big sun, a bone, an arrow with a paw, a cat and a fish.
    // A stick in the snow has only one colour.
    const hue=k=>winter?white:k,go=(pts,k)=>chalk(hue(k),pts),turnBy=(x,y,q,a,b,n=14)=>Array.from({length:n+1},(_,i)=>{const t=(a+(b-a)*i/n)*PI/180;return [x+q*cos(t),y+q*sin(t)]});
    const shade=(color,pts)=>{c.save();c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.clip();c.strokeStyle=hue(color);c.lineWidth=5;c.globalAlpha=winter?.16:.42;
      let x0=1e9,x1=0,y0=1e9,y1=0;for(const [x,y] of pts){x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y)}
      for(let x=x0-(y1-y0);x<x1;x+=8.5){c.beginPath();c.moveTo(x+r()*3,y1);c.lineTo(x+(y1-y0)+r()*3,y0);c.stroke()}c.restore()};
    const orange='#ffc48a',X=895,Y=127;
    shade(yellow,loop(X,Y,54));go(loop(X,Y,54,30),yellow);
    for(let i=0;i<12;i++){
      const a=i*PI/6,p=(q,o)=>[X+q*cos(a+o),Y+q*sin(a+o)];
      i%2?go([p(66,0),p(94,0)],orange):go([p(66,-.17),p(112,0),p(66,.17)],yellow)
    }
    go(turnBy(X,Y+4,28,18,162),orange);for(const o of [-19,19]){go(turnBy(X+o,Y-8,9,190,350,8),orange);shade(pink,loop(X+o*1.75,Y+12,8,10))}
    const bone=[].concat(turnBy(728,301,27,158,426),turnBy(728,349,27,-66,202),turnBy(558,349,27,-22,246),turnBy(558,301,27,114,382));bone.push(bone[0]);
    shade(white,bone);go(bone,white);go([[600,318],[622,315]],pink);go([[660,334],[690,332]],pink);
    const stem=Array.from({length:15},(_,i)=>[895+13*sin(i*.45),406-i*8.6]);
    for(const o of [-5,5])go(stem.map(([x,y])=>[x+o,y]),white);
    for(const o of [0,9])go([[842+o*.4,338+o],[868,310+o*.6],[895,276+o],[922,310+o*.6],[948-o*.4,338+o]],white);
    const pad=turnBy(895,462,33,0,360,18).map(([x,y])=>[x,y<462?462+(y-462)*.7:y-(abs(x-895)<14?7:0)]);
    shade(pink,pad);go(pad,pink);
    for(const [x,y,q] of [[848,440,13],[873,418,14],[917,418,14],[942,440,13]]){const t=loop(x,y,q,12);shade(pink,t);go(t,pink)}
    go([[546,428],[540,398],[566,412],[602,412],[628,398],[622,428],[626,462],[610,490],[584,498],[558,490],[542,462],[546,428]],white);
    for(const x of [567,601])go(loop(x,446,4,7),blue);go([[579,460],[589,460],[584,467],[579,460]],pink);go([[570,474],[578,478],[584,468],[590,478],[598,474]],white);
    for(const o of [-1,1])for(const y of [462,472])go([[584+o*22,y],[584+o*52,y+(y-466)]],blue);
    go([[660,452],[682,430],[712,430],[734,452],[758,432],[754,452],[758,474],[734,452],[712,476],[682,476],[660,452]],blue);go(loop(680,447,3,6),white);for(const x of [698,712])go(turnBy(x,452,12,-60,60,6),white)
  })
}
// Cast iron with rings and spokes in a concrete collar.
function hatch(c,x,y,winter){
  const ring=(r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,7);c.fill()};
  c.save();
  ring(122,winter?'#aeb6c2':'#9b978e');ring(116,winter?'#c3cad4':'#b5b0a5');ring(98,'#4b443f');ring(94,winter?'#6f6a6a':'#8a6f5e');ring(84,winter?'#595556':'#6d584c');
  c.strokeStyle=winter?'#7d7878':'#9a7d6a';c.lineWidth=7;
  for(const r of [64,40]){c.beginPath();c.arc(x,y,r,0,7);c.stroke()}
  for(let i=0;i<16;i++){const a=i*PI/8,q=i%2?64:18;c.beginPath();c.moveTo(x+q*cos(a),y+q*sin(a));c.lineTo(x+84*cos(a),y+84*sin(a));c.stroke()}
  ring(18,winter?'#7d7878':'#9a7d6a');c.restore()
}
// A round cushion of trefoils with pink heads; it thins out towards the rim.
function clover(c,X,Y,full,n){
  const r=seed(n+45),greens=['#447f3c','#4e8b42','#5b9848','#6ca653'],spots=[];
  const at=k=>{const a=r()*6.283,q=pow(r(),k)*214;return [X+256+q*cos(a),Y+256+q*sin(a)]};
  for(let i=0;i<560*full;i++)spots.push(at(.7));
  spots.forEach(([x,y],i)=>{
    const s=9+r()*7,t=r()*6.283,k=min(3,floor(i/spots.length*4.4));
    for(let j=0;j<3;j++){
      c.save();c.translate(x,y);c.rotate(t+j*2.094);
      c.fillStyle='#38702f';c.beginPath();c.ellipse(1,s*.62+1.8,s*.52,s*.6,0,0,7);c.fill();
      c.fillStyle=greens[k];c.beginPath();c.ellipse(0,s*.62,s*.5,s*.58,0,0,7);c.fill();
      c.strokeStyle='#b9dc9055';c.lineWidth=1.5;c.beginPath();c.moveTo(-s*.32,s*.5);c.lineTo(0,s*.84);c.lineTo(s*.32,s*.5);c.stroke();
      c.restore()
    }
  });
  for(let i=0;i<20;i++){
    const [x,y]=at(.65),q=5+r()*3;
    c.fillStyle='#4c7f45';c.beginPath();c.arc(x+2,y+3,q+1.5,0,7);c.fill();
    for(let j=0;j<9;j++){const a=j*.698;c.fillStyle=j%2?'#dd8fb1':'#eaa9c4';c.beginPath();c.arc(x+q*.62*cos(a),y+q*.62*sin(a),q*.42,0,7);c.fill()}
    c.fillStyle='#f8d3e0';c.beginPath();c.arc(x-1,y-1.4,q*.45,0,7);c.fill()
  }
}
function marks(root,winter){
  const sheet=new Sheet(true),r=seed(9);
  const cell=(x,z,w,d,turn,[u0,v0,u1,v1],color,a,y=.013)=>{
    const s=sin(turn),k=cos(turn);
    const q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{
      const px=i*w/2,pz=j*d/2,gx=x+px*k+pz*s,gz=z-px*s+pz*k;
      return sheet.dot(gx,heightAt(gx,gz)+y,gz,color,(i<0?u0:u1)/1024,1-(j<0?v0:v1)/1024,0,1,0,a)
    });
    sheet.tri(q[0],q[1],q[2]);sheet.tri(q[0],q[2],q[3])
  };
  for(const [x,z,q] of hatches)cell(x,z,q,q,x,[514,2,766,254],0xffffff,1,.006);
  const walk=(pts,kind,color,a,size=1)=>{
    const line=curve(pts),dog=kind==='paw',step=(dog?.24:.34)*size,n=floor(line.getLength()/step),p=line.getSpacedPoints(n);
    for(let i=1;i<n;i++){
      const dx=p[i+1].x-p[i-1].x,dz=p[i+1].z-p[i-1].z,l=hypot(dx,dz),s=i%2?1:-1,o=(dog?.055:.085)*size,turn=Math.atan2(-dx,-dz);
      const x=p[i].x-dz/l*s*o,z=p[i].z+dx/l*s*o;
      if(!['lawn','rubber','court','hill'].includes(groundAt(x,z).k))continue;
      cell(x,z,(dog?.085:.13)*size,(dog?.09:.23)*size,turn+(r()-.5)*.24,dog?[132,2,252,122]:[28,2,100,122],color,a*(.8+r()*.2))
    }
  };
  // A band draped over the bank, for the sledge run and the ski track.
  const band=(pts,w,color,a,side=0)=>{
    const line=curve(pts),n=ceil(line.getLength()/.7),p=line.getSpacedPoints(n);let last;
    p.forEach((q,i)=>{
      const f=p[max(0,i-1)],g=p[min(n,i+1)],l=hypot(g.x-f.x,g.z-f.z),nx=(g.z-f.z)/l,nz=(f.x-g.x)/l,k=a*ease(0,2,i)*ease(0,2,n-i);
      const row=[-1,1].map(s=>{const x=q.x+nx*(side+s*w/2),z=q.z+nz*(side+s*w/2);return sheet.dot(x,heightAt(x,z)+.045,z,color,(s<0?258:382)/1024,.94,0,1,0,k)});
      if(last){sheet.tri(last[0],last[1],row[1]);sheet.tri(last[0],row[1],row[0])}
      last=row
    })
  };
  // Up and down the gully, and all over the fan.
  const climbers=(boot,a)=>{
    const g=tracks.gully,shift=(k,from=0,to=g.length)=>g.slice(from,to).map(([x,z],i)=>[x+k*(1-i*.1),z+k*.5*(1-i*.1)]);
    walk([[18.9,27.4],[20,27]].concat(shift(.25,1)),'boot',boot,a);walk(shift(-.3,0).reverse().concat([[19.2,25.9]]),'boot',boot,a);
    walk([[19.3,26.6]].concat(shift(.02)),'paw',boot,a);walk(shift(.45,0,5).reverse(),'paw',boot,a,.7);
    walk([[22.2,27.1],[21.2,26.7],[20.6,25.9],[21.2,25.2],[22.1,25.1]],'boot',boot,a,.85);walk([[20.4,27.5],[21.3,27.3],[21.8,26.4],[21.2,25.9],[20.6,26.4]],'paw',boot,a,1.2);
    walk(tracks.steps,'boot',boot,a);walk(tracks.steps.slice().reverse().map(([x,z])=>[x,z+.3]),'paw',boot,a);walk(tracks.foot,'paw',boot,a)
  };
  climbers(winter?0x7f9cc9:0x8a5c40,winter?.6:.34);
  if(winter){
    const dent=0x7f9cc9;
    // Pictures drawn in the snow along the end wall, on the grass side of the path.
    cell(21.3,34.6,1.5,1.5,-PI/2,[770,2,1020,252],0x7f9ccc,1);cell(21.2,37.1,1.1,1.1,-PI/2,[526,392,644,510],0x7f9ccc,1);
    walk([[-6.9,-21.6],[-9.6,-24.2],[-13.6,-25.6],[-17.4,-28.2],[-20,-30.8]],'boot',dent,.62);
    walk([[-6.9,-22.3],[-8.6,-25.9],[-11,-24.6],[-13.4,-28.2],[-16.4,-26.6],[-18.4,-29.8]],'paw',dent,.68);
    walk([[4.3,-8.4],[6,-7.7],[8.4,-7.4],[10.5,-7.9],[12.6,-8.6]],'boot',dent,.62);
    walk([[12.7,-3.4],[11.8,-4.6],[12.3,-5.6],[11.2,-4.1],[9,-4.1],[4.2,-3.9]],'paw',dent,.68);
    walk([[-4.3,.6],[-2.6,-1.2],[-3.3,-3.6],[-1.2,-5],[1.9,-6.4]],'paw',dent,.66);
    walk([[-4.3,10.2],[-2.8,11.6],[-1.2,11.9],[2,10.8]],'boot',dent,.6);
    walk([[5.2,-23],[4,-25.4],[2.4,-28],[-.6,-28.6],[-1.6,-27]],'boot',0x8fa4c8,.5);
    // A sledge run with a shiny middle, and two thin lines of skis.
    band(descent,3,0xffffff,.8);
    band(descent,2.3,0xcfdcf0,.6);
    // Runners leave thin lines, two by two. No two children steer the same way, and some turn off early.
    const l=hypot(run.to.x-run.from.x,run.to.z-run.from.z),ax=(run.to.x-run.from.x)/l,az=(run.to.z-run.from.z)/l;
    [[-.75,.25,.5,1.02,.6],[-.2,.42,2.1,1.06,.7],[.3,-.3,4,.98,.55],[.75,.22,1.2,1.05,.6],[.1,-.55,3.1,.82,.45]].forEach(([o,w,f,end,k])=>{
      const pts=[];for(let i=0;i<=9;i++){const u=i/9,d=.4+(l*end-.4)*u,t=o+w*sin(f+u*4.6)*(.4+u)+(end<.9?-1.5*u*u*u:0);pts.push([run.from.x+ax*d+az*t,run.from.z+az*d-ax*t])}
      for(const s of [-.17,.17])band(pts,.075,0x8ba7d2,k,s)
    });
    for(const s of [-.16,.16])band([[37,31],[36.4,22],[36.2,12],[34.6,2],[30,-8],[26,-18],[22,-27]],.17,0x86a5d3,.9,s);
    // On the glade everybody has left something: friends of every size, a cat
    // that keeps to the wall, and pictures drawn in the snow with a stick.
    for(const t of trails)walk(t,'boot',dent,.6);
    walk([[-17.9,52.9],[-20.2,53.4],[-20.6,55.4],[-18.8,56.4],[-17.8,55.2],[-19,53.8],[-21.2,54.8],[-23,55.9]],'paw',dent,.66,1.25);
    walk([[-14.6,54],[-15,56],[-14,58.2],[-11.4,60],[-9.8,62]],'paw',dent,.66,.85);
    walk([[-15.6,60.6],[-12.8,60.2],[-10.6,61.4],[-12.4,61.9],[-14.4,61]],'paw',dent,.66,1.3);
    walk([[-31,54.8],[-29,55.6],[-27.2,57.2],[-25.4,58.9],[-23.9,59.4],[-21.9,60],[-20.6,59.4],[-20.4,57.8]],'paw',dent,.68,1.1);
    walk([[-18.3,64.4],[-20.6,65],[-23.6,64.8],[-26,65.2],[-29.6,64.6]],'paw',dent,.66,.7);
    walk([[-25.3,5.4],[-23.8,5.7],[-21.4,6.4],[-20.9,9.8],[-20.9,11.2]],'paw',dent,.68,.55);
    walk([[-25.4,18],[-23.2,16.8],[-22.2,14.4],[-22.8,9.6],[-25.4,8.8]],'paw',dent,.62);
    walk([[-9,43.4],[-7,43.9],[-4.8,43.6],[-3.4,42.6],[-1.2,43.8],[2.8,44.4]],'paw',dent,.66,.55);
    walk([[-20.2,43.4],[-18.6,44.4],[-15.8,44.3],[-12.2,44]],'boot',dent,.6);
    cell(-14.9,42.6,1.9,.97,PI+.2,[520,262,766,388],0x7f9ccc,1);
    cell(-19.3,50.6,1.7,1.7,PI-.3,[770,2,1020,252],0x7f9ccc,1);
    cell(-13.2,56,1,1,-2.2,[526,392,644,510],0x7f9ccc,1)
  }else{
    // Lili's friends left prints where the grass is worn away.
    walk([[12.5,-3.5],[11.9,-4.5],[12.3,-5.5],[11.4,-6.2]],'paw',0x7d5c3f,.62);
    walk([[7,-5],[8.2,-4.7],[9.6,-5.1]],'boot',0x8f6d49,.3);
    // Cushions of clover, dense on the meadow and rare elsewhere.
    const lawnAt=(x,z,q)=>[[0,0],[q,0],[-q,0],[0,q],[0,-q]].every(([a,b])=>groundAt(x+a,z+b).k==='lawn'&&clear(x+a,z+b));
    for(let i=0,k=0;k<150&&i<2600;i++){
      const m=k<112,box=m?meadow:site,x=mix(box.x0,box.x1,r()),z=mix(box.z0,box.z1,r()),q=1+r()*(m?1.3:.4);
      if(!lawnAt(x,z,q*.42)||x>14||hatches.some(h=>hypot(h[0]-x,h[1]-z)<q*.45+.4))continue;
      const o=r()<.5?0:512;k++;cell(x,z,q,q,r()*6.3,[o+2,514,o+510,1022],0xffffff,.62+r()*.38,.004)
    }
    // Chalk by the home porch: hopscotch along the path, a sun and a flower
    // that look upright to somebody who comes out of the door.
    cell(-6.9,home.z+4.3,3.1,.98,PI/2,[2,152,416,300],0xffffff,.82,.01);
    cell(-5.5,home.z-2,1.05,1.05,-1.35,[4,308,176,482],0xffffff,.8,.01);
    cell(-5.4,home.z+2.9,.8,1.25,-1.75,[212,316,332,506],0xffffff,.8,.01);
    // Behind the end of the house: hopscotch, a sun, a cat with his fish. Upright for whoever comes
    // from the barrier.
    cell(18.85,31.2,3.1,.98,-PI/2,[2,152,416,300],0xffffff,.86,.01);cell(18.8,35.1,1.5,1.5,PI,[770,2,1020,252],0xffffff,.86,.01);
    cell(18.6,38,1,1,PI,[526,392,644,510],0xffffff,.84,.01);cell(19.3,39,.9,.9,PI-.5,[648,392,766,510],0xffffff,.84,.01);cell(18.7,42.4,.8,1.25,PI,[212,316,332,506],0xffffff,.8,.01);
    // The glade: clover in wide cushions, and prints where the soil is bare.
    for(let i=0,k=0;k<190&&i<3000;i++){
      const m=k<136,box=m?glade:k%2?{x0:-25.5,x1:-20.6,z0:-17,z1:45}:{x0:-20,x1:17,z0:40.3,z1:45.2};
      const x=mix(box.x0,box.x1,r()),z=mix(box.z0,box.z1,r()),q=1+r()*(m?1.4:.6);
      if(![[0,0],[q,0],[-q,0],[0,q],[0,-q]].every(([a,b])=>grassy(x+a*.44,z+b*.44,.16)))continue;
      const o=r()<.5?0:512;k++;cell(x,z,q,q,r()*6.3,[o+2,514,o+510,1022],0xffffff,.62+r()*.38,.004)
    }
    const soil=0x6b4c33;
    for(const t of trails)walk(t,'paw',soil,.42,1.05);
    walk([[-17.7,53.6],[-19,53.4],[-20,54.4],[-19.4,55.6],[-18,55.7],[-17.5,54.8]],'paw',soil,.46,1.3);
    walk([[-20.2,55.2],[-18.8,54.8],[-17.9,53.9]],'paw',soil,.42,.75);walk([[-18.2,56],[-18.6,54.9],[-19.8,53.7]],'paw',soil,.42);
    walk([[-24.9,59],[-24.2,58.9],[-23.3,58.3],[-22.9,57.4]],'paw',soil,.44,.6);
    walk([[-18.1,53.1],[-18.9,54.2],[-18.7,55.5]],'boot',soil,.26);
    // Chalk by the passage, upright for those who come out of it: a big sun, a
    // bone, and an arrow with a paw that shows the way to the glade.
    cell(-10.7,41.6,1.75,1.75,PI+.1,[770,2,1020,252],0xffffff,.86,.01);
    cell(-10.4,43.7,1.9,.97,PI-.16,[520,262,766,388],0xffffff,.86,.01);
    cell(-11.5,46.25,1.5,1.5,2.42,[770,260,1020,510],0xffffff,.88,.01);
    cell(-3.7,46.4,.95,.95,-PI/2,[526,392,644,510],0xffffff,.8,.01);cell(-2.6,46.2,.9,.9,-PI/2,[648,392,766,510],0xffffff,.8,.01);
    cell(-16.6,53.9,.7,.7,PI,[376,384,464,474],0xffffff,.8,.01);
    cell(-26.4,-1.4,1.05,1.05,PI,[4,308,176,482],0xffffff,.8,.01)
  }
  const map=stamps(winter);map.anisotropy=8;
  const m=sheet.mesh(root,new T.MeshLambertMaterial({map,vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));
  m.renderOrder=1
}

export {Sheet,tuft,flower,head,groundAt};
export function makeGround(season){
  const work=raiseGround(season);
  for(;;){const {done,value}=work.next();if(done)return value}
}
export function* raiseGround(season){
  const winter=season==='winter',root=new T.Group(),rnd=seed(77);root.name='Ground';
  const turf=new Sheet(),stone=new Sheet(),turf2=new Sheet(),stone2=new Sheet(),grain=new Sheet(),plate=new Sheet(),soft=new Sheet(),trim=new Sheet();
  const {pieces,kerbs}=plan,scale=winter?3.4:3;
  const under=(x0,x1,z0,z1,y)=>{
    const q=[[x0,z0],[x0,z1],[x1,z1],[x1,z0]].map(([x,z])=>turf.dot(x,y,z,0xffffff,x/scale,z/scale));turf.i.push(q[0],q[1],q[2],q[0],q[2],q[3])
  };
  // A sheet of grass below closes hairline gaps between the pieces and carries
  // the fields on until the fog hides them.
  under(-150,150,-150,150,-.05);
  const pale=new T.Color(0xcfc4cd),damp=new T.Color(0xabaeb6),frost=new T.Color(0xd9e1ee);
  const hue=g=>!winter?g.color||0xffffff:g.k==='path'?frost:g.k==='slab'?damp:g.color?tone.set(g.color).lerp(pale,g.k==='road'?.15:.3):0xffffff;
  for(const {g,fan} of pieces){
    if(plain[g.k])continue;
    const far=fan.every(p=>p[0]>=seam-1e-6)&&fan.some(p=>p[1]>-36&&p[1]<60),sheet=g.k==='lawn'?far?turf2:turf:g.k==='path'?far?stone2:stone:g.k==='road'?grain:g.k==='slab'?plate:soft;
    const id=fan.map(([x,z])=>{
      const [u,v]=g.k==='path'?(g.along?[x/2,z/2]:[z/2,x/2]):g.k==='lawn'?[x/scale,z/scale]:g.k==='road'?[x*.8,z*.8]:g.k==='slab'?plates(x,z):[(x-g.x0)/4,(z-g.z0)/4];
      return sheet.dot(x,0,z,hue(g),u,v)
    });
    for(let i=2;i<id.length;i++)sheet.tri(id[0],id[i-1],id[i])
  }
  // The bank itself, post by post. Its inner corner belongs to the lawn and the path.
  const ids=[],ripe=new T.Color(0xfff6d6),wide=bankX.length;
  bankZ.forEach((z,j)=>bankX.forEach((x,i)=>{
    const e=.45,flat=edgeOf(i,j),y=post(i,j),nx=flat?0:swell(x-e,z)-swell(x+e,z),nz=flat?0:swell(x,z-e)-swell(x,z+e),l=hypot(nx,2*e,nz);
    ids.push(turf2.dot(x,y,z,winter?0xffffff:tone.set(0xffffff).lerp(ripe,clamp(y/2)),x/scale,z/scale,nx/l,2*e/l,nz/l))
  }));
  for(let j=0;j<bankZ.length-1;j++)for(let i=0;i<wide-1;i++){
    if(bankZ[j]>=bank.cut.z&&bankX[i]<bank.cut.x)continue;
    const k=j*wide+i;turf2.i.push(ids[k],ids[k+wide+1],ids[k+1],ids[k],ids[k+wide],ids[k+wide+1])
  }
  markings(grain,plate);
  for(const k of kerbs)kerb(trim,k.line,winter?0xd3d9e3:0xc4c3be,floor(rnd()*90));
  growth(trim,winter);frontGrowth(trim,winter);
  // The banks have a mesh of their own: they change on the way.
  const heaps=new Sheet();if(winter)drifts(heaps);

  const maps=[];yield;
  for(const work of [yardChart(pieces,winter),landChart(pieces,winter),streetChart(west,512,2048,pieces,winter),streetChart(south,2048,1024,pieces,winter),hillChart(pieces,winter)])maps.push(yield* work);
  // The same two materials once more for the hill, with its own map in place of the western one.
  const there=[maps[0],maps[1],maps[4],maps[3]],away=m=>{m.frustumCulled=true;m.geometry.computeBoundingSphere();return m};
  const green=winter?snowTile():grassTile(),herb=winter?
    {cover:0xc3d2e8,tint:[.74,.85,1.04],knee:[.8,1],wild:true}:{cover:0xcfaa7c,tint:[1.36,1.08,.66],knee:[.33,.55],wild:true};
  const lawns=turf.mesh(root,surface(green,maps,herb));away(turf2.mesh(root,surface(green,there,winter?herb:Object.assign({},herb,{cover:0xe0b592}),height))).name='Hill';
  const snow=winter?trample(heaps.mesh(root,lawns.material)):null;
  const pavers=paverTile(),flag=winter?{cover:0xe6ecf6,tint:[1,1,1],knee:[.46,.72]}:{cover:0xcfb796,tint:[1.05,1,.93],knee:[.46,.72],soft:.7};
  stone.mesh(root,surface(pavers,maps,flag));away(stone2.mesh(root,surface(pavers,there,winter?flag:Object.assign({},flag,{cover:0xdcb594}),height))).name='End walk';
  grain.mesh(root,surface(grainTile(),maps,winter?
    {cover:0xe4ebf6,tint:[1,1,1],knee:[.72,1]}:{cover:0xcbb48c,tint:[1.05,1,.92],knee:[.72,1]}));
  plate.mesh(root,surface(concreteTile(),maps,winter?
    {cover:0xe4ebf6,tint:[1,1,1],knee:[.55,.95],soft:.34}:{cover:0xcbb48c,tint:[1.05,1,.92],knee:[.5,.9],soft:.5}));
  soft.mesh(root,surface(matTile(),maps,winter?
    {cover:0xe4ebf6,tint:[1,1,1],knee:[.2,.92],dust:true,soft:.34}:{cover:0xd0a981,tint:[1.05,1,.92],knee:[.2,.92],dust:true,soft:.3}));
  const blades=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  // Both faces of a blade are lit from above.
  blades.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 vRun;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRun=uv;');
    s.fragmentShader='varying vec2 vRun;\n'+s.fragmentShader
      .replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      .replace('#include <color_fragment>',`#include <color_fragment>
        if(vRun.y>.5){
          float d=length(vViewPosition),gap=abs(fract(vRun.x)-.5);
          diffuseColor.rgb*=(.94+.1*fract(floor(vRun.x+.5)*.382))*(1.-.5*(1.-smoothstep(4.,20.,d))*smoothstep(.488-.0012*d,.496,gap));
        }`)
  };
  trim.mesh(root,blades);
  marks(root,winter);
  return {root,snow}
}

// ---------------------------------------------------------------- the sky
const airs={summer:0xd9eef0,winter:0xdce9f3};
function skyMap(winter){
  const map=texture(2048,1024,(c,W,H)=>{
    // Rows run from the zenith (0) through the horizon (H*.8) and below.
    const r=seed(winter?404:58),hor=H*.8,g=c.createLinearGradient(0,0,0,H);
    const stops=winter?[[0,'#a9c8e6'],[.42,'#c3d9ec'],[.66,'#d8e6f2'],[.78,'#e4ebf2'],[.8,'#dce9f3'],[1,'#dce9f3']]:
      [[0,'#4fb0e6'],[.34,'#76c6ee'],[.62,'#a9ddf3'],[.76,'#d3edf2'],[.8,'#d9eef0'],[1,'#d9eef0']];
    for(const [k,v] of stops)g.addColorStop(k,v);
    c.fillStyle=g;c.fillRect(0,0,W,H);
    const puff=(x,y,s,color)=>{for(const o of [0,x<s?W:x>W-s?-W:0]){c.fillStyle=color;c.beginPath();c.arc(x+o,y,s,0,7);c.fill();if(!(x<s||x>W-s))break}};
    if(winter){
      // One quiet blanket of cloud with a few brighter folds.
      const veil=(x,y,a,b,color)=>{
        for(const o of [-W,0,W]){
          c.save();c.translate(x+o,y);c.scale(a,b);const q=c.createRadialGradient(0,0,0,0,0,1);
          q.addColorStop(0,color+'a0');q.addColorStop(.5,color+'5a');q.addColorStop(1,color+'00');c.fillStyle=q;c.fillRect(-1,-1,2,2);c.restore()
        }
      };
      for(let i=0;i<46;i++){
        const y=H*(.1+.66*sqrt(r())),k=.35+.9*(1-y/hor);
        veil(r()*W,y,(170+r()*260)*k,(26+r()*44)*k+10,['#f3f6fb','#b7cde4','#fdf3ee','#eef4fb'][i%4])
      }
    }else{
      // Heaps of cloud, small near the horizon and wide overhead.
      const cloud=(x,y,s)=>{
        const n=5+floor(r()*3),lean=(r()-.5)*.7,bumps=[];
        for(let i=0;i<n;i++){
          const u=(i/(n-1)-.5)*2,q=s*(.26+.5*(1-(u-lean*.6)**2*.8)*(.72+r()*.4));bumps.push([x+u*s*1.7,q,.62-.5*u*u])
        }
        c.save();c.beginPath();c.rect(-W,0,3*W,y);c.clip();
        for(const [a,q,k] of bumps)puff(a,y-q*k,q,'#cfe4f2');
        for(const [a,q,k] of bumps)puff(a-q*.05,y-q*(k+.1),q*.9,'#eef7fc');
        for(const [a,q,k] of bumps)puff(a-q*.1,y-q*(k+.2),q*.76,'#ffffff');
        c.restore();
        // The base melts into the haze.
        for(const o of [-W,0,W]){
          const f=c.createLinearGradient(0,y-s*.32,0,y);f.addColorStop(0,'rgba(196,224,241,0)');f.addColorStop(1,'rgba(196,224,241,.8)');
          c.save();c.globalCompositeOperation='source-atop';c.fillStyle=f;c.beginPath();
          for(const [a,q,k] of bumps){c.moveTo(a+o+q,y-q*k);c.arc(a+o,y-q*k,q,0,7)}
          c.save();c.clip();c.fillRect(x+o-s*3,y-s*.32,s*6,s*.32);c.restore();c.restore()
        }
      };
      const row=(n,y,dy,s)=>{for(let i=0;i<n;i++)cloud((i+.2+r()*.6)*W/n,y+(r()-.5)*dy,s*(.7+r()*.6))};
      row(9,H*.735,H*.03,20);row(6,H*.62,H*.09,46);row(4,H*.42,H*.15,86);
      // Haze softens the lowest clouds.
      const f=c.createLinearGradient(0,H*.6,0,hor);f.addColorStop(0,'rgba(217,238,240,0)');f.addColorStop(1,'rgba(217,238,240,.95)');
      c.fillStyle=f;c.fillRect(0,H*.6,W,H*.4)
    }
  });
  map.wrapS=T.RepeatWrapping;map.repeat.x=2;map.generateMipmaps=false;map.minFilter=T.LinearFilter;return map
}
// A far line of woods, always behind the houses.
function woods(winter){
  const sheet=new Sheet(),air=new T.Color(airs[winter?'winter':'summer']),leaf=new T.Color(winter?0x8c9fb8:0x6f9f7e),n=72;
  for(const [layer,base,amp,k] of [[0,.026,.013,.34],[1,.013,.011,.55]]){
    let last;
    for(let i=0;i<=n;i++){
      const a=i/n*2*PI,wave=.5+.22*sin(a*7+layer*2)+.16*sin(a*17+layer)+.12*abs(sin(a*41+layer*5)),h=base+amp*wave;
      const R=1-layer*.02,x=cos(a)*R,z=sin(a)*R,top=air.clone().lerp(leaf,k),low=air.clone().lerp(leaf,k*.35);
      const q=[sheet.dot(x,-.03,z,air),sheet.dot(x,h*.25,z,low),sheet.dot(x,h,z,top)];
      if(last)for(let j=0;j<2;j++)sheet.i.push(last[j],q[j+1],q[j],last[j],last[j+1],q[j+1]);
      last=q
    }
  }
  return sheet
}

export function makeSky(season,reduced=false){
  const winter=season==='winter',root=new T.Group();root.name='Sky';
  const back={fog:false,depthWrite:false,depthTest:false,side:T.DoubleSide};
  // The dome travels with the lens, as if it were infinitely far away. It is
  // painted first and never touches the depth buffer, so its size is free.
  const dome=new T.Mesh(new T.SphereGeometry(20,24,10,0,2*PI,0,PI*.625),new T.MeshBasicMaterial({map:skyMap(winter),...back}));
  dome.renderOrder=-100;dome.frustumCulled=false;root.add(dome);
  const far=woods(winter).mesh(root,new T.MeshBasicMaterial({vertexColors:true,...back}));
  far.receiveShadow=false;far.renderOrder=-99;far.scale.setScalar(20);far.matrixAutoUpdate=true;

  let flakes,pos,start;
  const count=350,W=26,H=13;
  // Falling snow is only decoration, so it stays away when motion is reduced.
  if(winter&&!reduced){
    const r=seed(1225);
    start=new Float32Array(count*3);for(let i=0;i<count;i++){start[3*i]=r()*W;start[3*i+1]=r()*H;start[3*i+2]=r()*W}
    const g=new T.BufferGeometry();pos=new T.BufferAttribute(start.slice(),3);pos.setUsage(T.DynamicDrawUsage);g.setAttribute('position',pos);
    const dot=texture(32,32,c=>{
      c.fillStyle='rgba(255,255,255,.01)';c.fillRect(0,0,32,32);
      const q=c.createRadialGradient(16,16,0,16,16,15);q.addColorStop(0,'#fff');q.addColorStop(.5,'#fffffff0');q.addColorStop(1,'#ffffff00');
      c.fillStyle=q;c.fillRect(0,0,32,32)
    });
    const mat=new T.PointsMaterial({map:dot,size:.095,color:0xffffff,transparent:true,opacity:.92,depthWrite:false});
    // A flake that passes the lens must not fill the screen.
    mat.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <fog_vertex>','gl_PointSize=min(gl_PointSize,size*scale*.42);\n#include <fog_vertex>')};
    flakes=new T.Points(g,mat);flakes.frustumCulled=false;flakes.renderOrder=20;root.add(flakes)
  }
  const near=(v,c,s)=>c+((v-c)%s+1.5*s)%s-s/2;
  function update(dt,t,camera){
    const p=camera.position;
    dome.position.copy(p);far.position.copy(p);
    if(!reduced)dome.rotation.y=t*.0022;
    if(!flakes)return;
    const a=pos.array;
    for(let i=0,j=0;i<count;i++,j+=3){
      const s=.42+.3*(i%7)/7;
      a[j]=near(start[j]+.24*t+.32*sin(t*.55+i),p.x,W);
      a[j+1]=near(start[j+1]-s*t,p.y+2.2,H);
      a[j+2]=near(start[j+2]+.1*t+.28*cos(t*.47+i*1.7),p.z,W)
    }
    pos.needsUpdate=true
  }
  return {root,update,fog:airs[winter?'winter':'summer']}
}
