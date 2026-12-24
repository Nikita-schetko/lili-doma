import * as T from 'three';

// The hands of the girl: short, round and soft. A hand is thought of as a few round bones
// under one skin. Small grids are laid around the palm and every finger and then sink onto
// that skin, so there are no seams where a finger begins. The same grids are drawn in
// several attitudes and walker.js melts one into another.
//   rest  open and at ease, the fingers a little bent, each one a bit more than the last
//   hold  closed around the strap of the leash
//   flat  stretched, for a high five and for waving
// Winter puts a mitten over the same bones.
// Measured from the wrist, for the right hand: x to the side of the palm, d down to the
// fingertips, z from the thumb (−) to the little finger (+).
const {PI,sin,cos,exp,sqrt,max,min,log}=Math,tau=2*PI;
const mix=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
const ease=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)};
const V=(x,y,z)=>new T.Vector3(x,y,z);
export const SIZE=1.06;
// Where the strap runs through the closed hand, and how far it is to both sides of the fist.
export const strap={x:.0125*SIZE,d:.0445*SIZE,top:-.034*SIZE,low:.034*SIZE};

// knuckle [x,d,z], the three bones, radius at the knuckle and at the tip, splay
const fingers=[
  {at:[.0005,.0535,-.0222],l:[.0205,.0140,.0105],r:[.0085,.0070],side:-.05},
  {at:[-.0012,.0565,-.0074],l:[.0225,.0155,.0110],r:[.0087,.0071],side:-.012},
  {at:[-.0010,.0545,.0074],l:[.0210,.0142,.0108],r:[.0085,.0070],side:.026},
  {at:[.0010,.0490,.0212],l:[.0165,.0112,.0092],r:[.0078,.0064],side:.075}
];
const bends={
  rest:[[.16,.34,.18],[.24,.42,.22],[.32,.48,.24],[.40,.50,.26]],
  hold:[[1.28,1.62,.82],[1.36,1.66,.84],[1.42,1.68,.84],[1.46,1.66,.80]],
  flat:[[.02,.07,.04],[.0,.06,.04],[.02,.07,.04],[.05,.09,.05]]
};
const fan={rest:1,hold:-.7,flat:2.6};
const thumbs={
  rest:[[.0045,.012,-.0135],[.0095,.0330,-.0290],[.0125,.0500,-.0375],[.0150,.0630,-.0385]],
  hold:[[.0060,.012,-.0135],[.0170,.0300,-.0275],[.0325,.0410,-.0255],[.0385,.0465,-.0085]],
  flat:[[.0035,.012,-.0135],[.0060,.0300,-.0325],[.0070,.0430,-.0480],[.0070,.0535,-.0580]]
};
const thumbR=[.0118,.0096,.0088,.0076];

function bonesOf(kind,winter){
  const list=fingers.map((f,i)=>{
    const p=[V(...f.at)],a=f.side*fan[kind];let q=0;
    for(let k=0;k<3;k++){q+=bends[kind][i][k];p.push(p[k].clone().add(V(sin(q),cos(q)*cos(a),cos(q)*sin(a)).multiplyScalar(f.l[k])))}
    return {p,r:[f.r[0],mix(f.r[0],f.r[1],.42),mix(f.r[0],f.r[1],.75),f.r[1]]}
  });
  // In a mitten the thumb stands off a little more, or one would not see it.
  list.push({p:thumbs[kind].map((q,i)=>V(...q).lerp(V(...thumbs.flat[i]),winter&&kind==='rest'?.55:0)),r:thumbR});
  return list
}
// The palm: four bones from the wrist to the knuckles, the soft balls below the thumb and
// the little finger, and the wrist itself, thick enough to fill the cuff.
function palmOf(kind,chain){
  const fist=kind==='hold'?1:0,list=[];
  for(let i=0;i<4;i++){const z=chain[i].p[0].z;list.push({a:V(.0005,.004,z*.62),b:V(chain[i].p[0].x+.0004,chain[i].p[0].y-.006,z*.97),r:.0088,s:.0072})}
  list.push({a:V(.0052,.018,-.0125),b:V(.0082,.0315,-.0195),r:.0095,s:.0088});
  list.push({a:V(.0046,.016,.0135),b:V(.0040,.036,.0165),r:.0086,s:.0074});
  for(const s of [-1,1])list.push({a:V(0,-.03,s*.0075),b:V(0,.006,s*.0082),r:.0135,s:.0118});
  if(fist)list.push({a:V(.004,.03,-.008),b:V(.004,.034,.010),r:.0085,s:.0085});
  return list
}
const G=V(0,0,0),H=V(0,0,0),C=V(0,0,0),seg=V(0,0,0);
// Distance to one bone; its direction goes to `out`.
function bone(p,a,b,r,s,out){
  seg.subVectors(b,a);C.subVectors(p,a);const t=clamp(C.dot(seg)/(seg.lengthSq()||1));
  out.copy(C).addScaledVector(seg,-t);const l=out.length();if(l>1e-7)out.multiplyScalar(1/l);else out.set(-1,0,0);
  return l-mix(r,s,t)
}
// Many bones under one soft skin: all pull, the nearest one the most.
function skin(list,k){
  return (p,out)=>{
    let w=0;out.set(0,0,0);
    for(const b of list){const e=exp(-bone(p,b.a,b.b,b.r,b.s,H)/k);w+=e;out.addScaledVector(H,e)}
    const l=out.length();if(l>1e-9)out.multiplyScalar(1/l);return -k*log(w||1e-30)
  }
}
const links=c=>{const o=[];for(let i=0;i+1<c.p.length;i++)o.push({a:c.p[i],b:c.p[i+1],r:c.r[i],s:c.r[i+1]});return o};
// A tube around a chain of bones, closed at the tip. `up` is any direction it never runs in.
function tube(chain,n,m,up,from,wide){
  const line=new T.CatmullRomCurve3([chain.p[0].clone().add(V(0,-from,0))].concat(chain.p),false,'centripetal'),rows=[],cap=3;
  const R=t=>{const u=t*(chain.r.length-1),i=min(chain.r.length-2,u|0);return mix(chain.r[i],chain.r[i+1],u-i)};
  for(let i=0;i<=n;i++){
    const q=max(0,i-(n-cap))/cap*PI/2,t=i<n-cap?i/(n-cap):1,at=line.getPointAt(t),dir=line.getTangentAt(t),b=V(0,0,0).crossVectors(dir,up).normalize();
    const u=V(0,0,0).crossVectors(b,dir),r=R(t);at.addScaledVector(dir,r*sin(q)*.98);rows.push([at,b,u,r*cos(q)])
  }
  return (i,j,p)=>{const [at,b,u,r]=rows[i],a=j%m/m*tau;p.copy(at).addScaledVector(b,sin(a)*r*wide).addScaledVector(u,cos(a)*r)}
}
function settle(p,n,field,steps=6){
  for(let i=0;i<steps;i++){const d=field(p,G);p.addScaledVector(G,-clamp(d,-.005,.005))}
  field(p,G);n.copy(G)
}

// All grids of one attitude, for the right hand. Made once for each kind and season.
const made={};
function shapeOf(kind,winter){
  const key=kind+(winter?1:0);if(made[key])return made[key];
  const chain=bonesOf(kind,winter),palm=palmOf(kind,chain),grids=[],p=V(0,0,0),n=V(0,0,0);
  // Rows from `loose` on stay inside the fingers, they only close the hole. `even` times all points
  // move to the middle of their neighbours and back onto the skin: along the thin edge of a mitten
  // they would slide apart, and that looks like a notch or a thorn.
  const grid=(rows,cols,start,field,tint,loose=99,even=0)=>{
    const pos=[],nor=[],col=[],net=[];
    for(let i=0;i<=rows;i++){net.push([]);for(let j=0;j<cols;j++){start(i,j,p);if(i<loose)settle(p,n,field);net[i].push(p.clone())}}
    while(even-->0)for(let i=1;i<=rows;i++){
      if(i===rows){p.set(0,0,0);for(const q of net[i-1])p.addScaledVector(q,1/cols);settle(p,n,field,2);for(const q of net[i])q.copy(p);continue}
      for(let j=0;j<cols;j++){p.copy(net[i-1][j]).add(net[i+1][j]).add(net[i][(j+1)%cols]).add(net[i][(j+cols-1)%cols]).multiplyScalar(.25);settle(p,n,field,1);net[i][j].copy(p)}
    }
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
      p.copy(net[i][j%cols]);if(i<loose){field(p,G);n.copy(G)}else n.set(0,1,0);
      pos.push(p.x*SIZE,p.y*SIZE,p.z*SIZE);nor.push(n.x,n.y,n.z);col.push(tint?tint(p,n,i/rows):0)
    }
    grids.push({n:rows,m:cols,pos,nor,col})
  };
  if(winter){
    // Four fingers share one warm bag.
    const bag=palm.concat(...chain.slice(0,4).map(links)).map(b=>({a:b.a,b:b.b,r:b.r+.0030,s:b.s+.0030})),mid={p:[V(0,.004,0)],r:[]};
    for(let k=0;k<4;k++)mid.p.push(chain[1].p[k].clone().lerp(chain[2].p[k],.5));
    const th=links(chain[4]).map(b=>({a:b.a,b:b.b,r:b.r+(kind==='hold'?.0046:.0034),s:b.s+(kind==='hold'?.0052:.0038)}));
    // A soft shade where the thumb lies against the rest.
    const near=o=>{let q=0;for(const b of th.slice(1))q=max(q,exp(-max(0,bone(o,b.a,b.b,b.r,b.s,H))/.0032));return q*ease(.026,.036,o.y)};
    const line=new T.CatmullRomCurve3(mid.p,false,'centripetal'),N=16,M=20,z=V(0,0,1),rows=[];
    for(let i=0;i<=N;i++){
      const q=max(0,i-(N-5))/5*PI/2,t=i<N-5?i/(N-5):1,at=line.getPointAt(t),dir=line.getTangentAt(t),b=V(0,0,0).crossVectors(dir,z).normalize();
      rows.push([at.addScaledVector(dir,.013*sin(q)),b,mix(.013,.0125,t)*cos(q),mix(.024,.031,ease(0,.45,t))*cos(q)])
    }
    grid(N,M,(i,j,o)=>{const [at,b,x,w]=rows[i],a=j/M*tau;o.copy(at).addScaledVector(b,sin(a)*x);o.z+=cos(a)*w},skin(bag,kind==='hold'?.0034:.0060),(o,q)=>.12*max(0,q.x)+.75*near(o),99,8);
    grid(8,10,tube({p:chain[4].p,r:chain[4].r.map(r=>r+.0036)},8,10,V(1,0,0),.004,1),skin(th.concat(palm.map(b=>({a:b.a,b:b.b,r:b.r+.0030,s:b.s+.0030}))),.0032),(o,q)=>.12*max(0,q.x),99,5)
  }else{
    // A finger rises slowly out of the back of the hand.
    const bones=chain.map((c,k)=>(k<4?[{a:c.p[0].clone().add(V(.0006,-.021,-c.p[0].z*.12)),b:c.p[0],r:.0052,s:c.r[0]}]:[]).concat(links(c))),all=skin(palm,.0036);
    // Between two fingers the light turns rosy, that is what tells them apart from afar.
    const crease=(o,me)=>{let s=0;for(let k=0;k<4;k++)if(k!==me)for(const b of bones[k])s=max(s,exp(-max(0,bone(o,b.a,b.b,b.r,b.s,H))/.0030));return s};
    const N=9,M=16,L=.0505,rows=[];
    for(let i=0;i<=N;i++){const t=min(1,i/(N-2)),q=[1,.62,0][max(0,i-N+2)];rows.push([mix(-.022,L,t)+[0,.0022,.0026][max(0,i-N+2)],mix(.0125,.0105,t)*q,mix(.0195,.0285,ease(.15,.9,t))*(q?mix(1,q,.35):0)])}
    grid(N,M,(i,j,o)=>{const [d,x,w]=rows[i],a=j/M*tau;o.set(sin(a)*x,d,cos(a)*w)},all,(o,q)=>.14*max(0,q.x)+(o.y>.0515?.5:0),N-1);
    for(let k=0;k<5;k++){
      const own=skin(palm.concat(bones[k]),.0036),n2=k<4?11:9;
      grid(n2,8,tube(chain[k],n2,8,k<4?V(0,0,1):V(1,0,0),k<4?.019:.002,1),own,(o,q,t)=>min(.9,(k<4?.80*crease(o,k)*ease(.24,.50,t):0)+.32*ease(.72,1,t)+.14*max(0,q.x)))
    }
  }
  return made[key]={grids}
}

// Pour one attitude into the clay of walker.js. `y` is the height of the wrist there.
export function addHand(g,s,winter,kind,y,color,rose){
  const m=s,n=new T.Vector3();
  for(const q of shapeOf(kind,winter).grids){
    const w=q.m+1,o=(i,j)=>i*w+j%q.m;
    g.sheet(color,q.n,q.m,(i,j,p,c)=>{
      const e=o(i,j);p.set(m*q.pos[e*3],y-q.pos[e*3+1],q.pos[e*3+2]);c.lerp(rose,q.col[e])
    },{wrap:true,flip:s>0,rim(set){for(let i=0;i<=q.n;i++)for(let j=0;j<=q.m;j++){const e=o(i,j)*3;set(i,j,n.set(m*q.nor[e],-q.nor[e+1],q.nor[e+2]))}}})
  }
}
