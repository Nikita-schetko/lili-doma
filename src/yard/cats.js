import * as T from 'three';
import {seed} from '../kit.js';

const {PI,sin,cos,min,max,abs,sqrt,exp,hypot,floor,round}=Math,tau=PI*2;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
const ease=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)};
const mix=(a,b,t)=>a+(b-a)*t;
const bell=(x,s)=>exp(-x*x/(s*s));
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const rgb=c=>new T.Color(c);
const pair=[1,-1];

// The cats of the street side. One skinned mesh each, so one draw call: the
// markings, the eyes and the fur are painted by a single shared shader.
//   root   on the ground between the paws, the nose looks along +Z
//   build  girth, bone and fur; `spots` are [x,y,z,radius,colour,softness] in
//          the standing pose and lie on top of the coat, in this order
const white=0xfff4e6,socks=(c,r=.046,fore=true,hind=true)=>pair.reduce((a,s)=>a.concat(
  fore?[[s*.045,.008,.122,r,c,.004]]:[],hind?[[s*.048,.008,-.128,r,c,.004]]:[]),[]);
const coats={
  ginger:{back:0xdd8231,side:0xef9f4b,belly:0xffdcae,face:0xf0a04c,stripe:0xa84d17,bands:1,
    girth:1.62,legs:1.16,head:1.05,cheek:1.35,hair:1,locks:350,tail:1.12,nose:0xe8857d,iris:[0xb7c83a,0xb7c83a],
    spots:[[0,.318,.296,.036,white,.006],[0,.292,.262,.034,white,.006],[0,.228,.182,.05,white,.012]].concat(socks(white,.053))},
  grey:{back:0x707a8c,side:0x8b96a8,belly:0xb4bdca,face:0x8994a6,stripe:0x4d5567,bands:.34,
    girth:1.26,legs:1.2,head:1.05,cheek:1.5,hair:1.9,locks:374,tail:1.9,nose:0x545b6b,iris:[0xf59a24,0xf59a24],
    spots:[[0,.236,.186,.052,0xc6ced9,.03],[0,.312,.29,.028,0xb0bac8,.02]]},
  black:{back:0x24232d,side:0x2c2b36,belly:0x33323e,face:0x2a2934,stripe:0x15141b,bands:0,
    girth:.94,legs:.95,head:.98,cheek:.92,hair:.85,locks:330,tail:.95,nose:0x16151b,iris:[0xffdc3a,0xffdc3a],glow:1,
    spots:[[0,.222,.207,.026,0xfff8ee,.004]]},
  calico:{tongue:1,back:white,side:0xfff6ea,belly:0xfff3e4,face:0xfff6ea,stripe:0xb9581f,bands:0,
    girth:1,legs:1,head:1,cheek:1.05,hair:1.05,locks:350,tail:1.05,nose:0xf09a92,iris:[0x9bd35d,0x9bd35d],
    spots:[[.074,.41,.205,.071,0xe88a38,.003],[-.07,.398,.228,.086,0x3a343d,.003],[.03,.285,-.045,.066,0xe88a38,.003],
      [-.062,.262,.075,.05,0xe88a38,.003],[-.035,.28,-.15,.07,0x3a343d,.003],[.075,.23,-.15,.042,0x3a343d,.003],
      [.066,.22,.08,.032,0x3a343d,.003],[.02,.25,-.30,.068,0xe88a38,.003],[0,.25,-.44,.075,0x3a343d,.003]]},
  white:{back:0xffffff,side:0xfdfcfb,belly:0xf8f5f4,face:0xffffff,stripe:white,bands:0,
    girth:1,legs:1,head:1.02,cheek:1.2,hair:1.2,locks:360,tail:1.2,nose:0xff939c,iris:[0x4fb2f7,0xf9b92b],spots:[]},
  // Button, the child of Musya: `baby` gives her a skeleton of her own, see `infant`.
  button:{baby:true,tongue:1,back:0xe98f3e,side:0xf4ac62,belly:0xfff6ea,face:0xf6b26c,stripe:0xc8712c,bands:.3,
    girth:1.24,legs:1.26,head:1,cheek:.95,hair:1.05,locks:180,tail:1.2,nose:0xf58f96,iris:[0x5cbcf8,0x5cbcf8],boots:1,
    // Her mother's colours: a white bib, one dark ear and the round dark button on her side.
    spots:[[0,.308,.232,.040,white,.007],[0,.356,.241,.0135,white,.004],[0,.222,.128,.050,white,.012],
      [.060,.398,.150,.047,0x53424a,.004],[.058,.262,-.012,.0265,0x53424a,.003],[-.056,.268,.012,.022,white,.004],[0,.252,-.352,.052,white,.008],[-.030,.285,-.105,.030,0x53424a,.003]]}
};
const maxSpots=9,links=8,linkLen=.047;

// ---- Fur: a short nap above, eight tiles below. Six are locks of hair, the
// last two are snowflakes. Red is the light and green the shape: a real alpha
// channel would bleed white at the edges of every hair.
let sheet;
function furSheet(){
  // The yard shrinks its canvases when it closes; then draw a new one.
  if(sheet&&sheet.image.width>1)return sheet;
  const can=document.createElement('canvas');can.width=can.height=512;
  const g=can.getContext('2d',{willReadFrequently:true}),rnd=seed(907),ink=(t,a=1)=>'rgba('+[t|0,255,0,a]+')';
  g.fillStyle=ink(188);g.fillRect(0,0,512,320);g.lineCap='round';
  for(let i=0;i<8200;i++){
    const x=rnd()*512,y=rnd()*320,l=7+rnd()*13,t=rnd()<.5?90+rnd()*70:215+rnd()*40;
    g.strokeStyle=ink(t,.34);g.lineWidth=.8+rnd()*1.7;
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+rnd()*4-2,y+l*.5,x+rnd()*7-3.5,min(319,y+l));g.stroke()
  }
  g.fillStyle='rgb(200,0,0)';g.fillRect(0,320,512,192);
  for(let k=0;k<6;k++){
    g.save();g.beginPath();g.rect(k*64+2,322,60,188);g.clip();g.translate(k*64+32,510);
    const lean=(k%2?1:-1)*(3+k*1.5);
    for(let i=0;i<46;i++){
      const q=(rnd()-.5)*46,h=(150-.05*q*q)*(.6+.52*rnd()),end=q*.62+lean+(rnd()-.5)*12;
      g.strokeStyle=ink(i<14?178+rnd()*24:rnd()<.45?150+rnd()*30:205+rnd()*50);g.lineWidth=i<14?5:1.3+rnd()*2;
      g.beginPath();g.moveTo(q*.9,4);g.bezierCurveTo(q,-h*.4,q*.85+lean,-h*.7,end,-h);g.stroke()
    }
    g.restore()
  }
  for(let k=6;k<8;k++){
    g.save();g.translate(k*64+32,416);g.strokeStyle=ink(255);g.lineWidth=5;
    for(let i=0;i<6;i++){
      g.rotate(tau/6);g.beginPath();g.moveTo(0,0);g.lineTo(0,-27);
      const a=k===6?16:12;g.moveTo(0,-a);g.lineTo(8,-a-8);g.moveTo(0,-a);g.lineTo(-8,-a-8);g.stroke()
    }
    g.restore()
  }
  sheet=new T.CanvasTexture(can);sheet.flipY=false;sheet.anisotropy=2;return sheet
}

// ---- Skeleton, in the standing pose. All bones live in the space of the root.
const B={hips:0,spine:1,chest:2,neck:3,head:4,jaw:5,ear:6,lid:8,low:9,fore:10,hind:16,tail:24},count=B.tail+links;
const at=[];
at[B.hips]=vec(0,.225,-.13);at[B.spine]=vec(0,.225,-.02);at[B.chest]=vec(0,.225,.085);at[B.neck]=vec(0,.262,.145);at[B.head]=vec(0,.325,.19);
at[B.jaw]=vec(0,.312,.24);at[B.lid]=at[B.low]=vec(0,.352,.2625);
pair.forEach((s,i)=>{
  at[B.ear+i]=vec(s*.05,.396,.2);
  [[.205,.108],[.133,.084],[.036,.1]].forEach(([y,z],k)=>at[B.fore+i*3+k]=vec(s*.045,y,z));
  [[.215,-.135],[.135,-.09],[.07,-.172],[.022,-.15]].forEach(([y,z],k)=>at[B.hind+i*4+k]=vec(s*.048,y,z))
});
for(let i=0;i<links;i++)at[B.tail+i]=vec(0,.252,-.182-i*linkLen);
const skull=vec(0,.345,.21),eyeR=.0245;
// The build of a grown-up cat. A kitten is no small cat: the trunk and the legs are short,
// the head is nearly as big as the rest of her, the eyes sit low in it and are huge.
//   long, leg   length of the trunk and of the legs; `lift` what the paws hang higher at rest
//   big         how much the head grows on its neck; the face is drawn in its own measure
//   sides       how fine: around the trunk, up and around the head, legs, tail, a paw
const adult={at,skull,eyeR,eyeX:.0365,eyeY:.352,snout:1,chin:0,dome:0,ear:1,linkLen,long:1,leg:1,lift:[0,0],big:1,way:1,belly:-.06,taper:0,iris:1,crop:1,sides:[14,12,18,8,8,10,4]};
const infant=(()=>{
  const long=.74,leg=.70,F=Object.assign({},adult,{at:at.map(p=>p.clone()),skull:skull.clone(),eyeR:.0325,eyeX:.0405,eyeY:.337,snout:.8,chin:-.0105,dome:1,ear:.86,linkLen:.027,long,leg,big:1.62,belly:-.045,taper:1,iris:.84,crop:.72,sides:[11,10,16,6,6,8,3]});
  const a=F.at,dz=(long-1)*.19;
  for(const i of [B.hips,B.spine,B.chest])a[i].z*=long;
  a[B.neck].z+=dz;a[B.head].z+=dz;a[B.jaw].z+=dz;a[B.jaw].y+=F.chin*.6;F.skull.z+=dz;
  for(let i=0;i<2;i++){
    a[B.ear+i].set(pair[i]*.058,.389,.2+dz);
    for(const [b,n,top,z] of [[B.fore+i*3,3,.205,.108],[B.hind+i*4,4,.215,-.135]])for(let k=0;k<n;k++){const p=a[b+k];p.y=top+(p.y-top)*leg;p.z=z*long+(p.z-z)*leg}
  }
  F.lift=[a[B.fore+2].y-.036,a[B.hind+3].y-.022];
  a[B.lid].set(0,F.eyeY,.2625+dz-.0055);a[B.low]=a[B.lid];
  for(let i=0;i<links;i++)a[B.tail+i].z=-.182*long-i*F.linkLen;
  return F
})();

// ---- Clay. Smooth grids poured into one buffer, then combed.
//   kind  0 skin, 1 lock of hair, 2 plain and glossy, 3 eye, 4 snowflake
function sculptor(rnd){
  const pos=[],nor=[],col=[],uv=[],rest=[],skin=[],kind=[],band=[],hair=[],ids=[],grids=[];
  const q={p:vec(),c:rgb(0),lum:1,swell:0,phase:0,band:0,hair:1,a:0,b:0,w:1};
  function vertex(p,n,c,u,v,r,a,b,w,mode,lum,tip,swell,phase,strength,h){
    pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);col.push(c.r,c.g,c.b);uv.push(u,v);rest.push(r.x,r.y,r.z);
    skin.push(a,b,round(clamp(w)*255),0);kind.push(mode*32,round(clamp(lum/2)*255),round(tip*255),round(clamp(swell)*255));
    band.push(phase,strength);hair.push(h);return pos.length/3-1
  }
  // paint(i,j,q) places a point and says how it looks. Rows run along the
  // axis of the part, columns around it, with the outside to the right.
  function grid(rows,cols,paint,{wrap=true,mode=0,centre=null,size=.3}={}){
    const base=pos.length/3,w=cols+1,first=ids.length,z0=vec(),pu=rnd()*(1-size),pv=rnd()*(1-size);
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
      q.lum=1;q.swell=q.phase=q.band=0;q.hair=1;q.w=1;q.b=q.a;q.rest=null;
      paint(i,wrap?j%cols:j,q);
      vertex(q.p,z0,q.c,.01+.98*(pu+size*j/cols),.008+.6*(pv+size*i/rows),q.rest||q.p,q.a,q.b,q.w,mode,q.lum,0,q.swell,q.phase,q.band,q.hair)
    }
    const get=(v,i,j)=>v.fromArray(pos,(base+i*w+j)*3),a=vec(),b=vec(),c=vec(),d=vec();
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
      if(centre)get(a,i,j).sub(centre);
      else{
        get(a,min(rows,i+1),j).sub(get(b,max(0,i-1),j));
        get(c,i,wrap?(j+1)%cols:min(cols,j+1)).sub(get(d,i,wrap?(j+cols-1)%cols:max(0,j-1)));a.cross(c);
      }
      a.normalize().toArray(nor,(base+i*w+j)*3)
    }
    // A pole has no direction of its own, it takes the mean of the next ring.
    if(!centre)for(const [i,k] of [[0,1],[rows,rows-1]]){
      if(vec().fromArray(nor,(base+i*w)*3).lengthSq()>.5)continue;
      a.set(0,0,0);for(let j=0;j<cols;j++)a.add(b.fromArray(nor,(base+k*w+j)*3));
      a.normalize();for(let j=0;j<=cols;j++)a.toArray(nor,(base+i*w+j)*3)
    }
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
      const k=base+i*w+j,l=k+w;
      if(get(a,i,j).distanceToSquared(get(b,i,j+1))>1e-10)ids.push(k,l,k+1);
      if(get(a,i+1,j).distanceToSquared(get(b,i+1,j+1))>1e-10)ids.push(l,l+1,k+1)
    }
    const g={first,last:ids.length};grids.push(g);return g
  }
  // A tube along a path in the plane x = side. Rows are [y,z,across,thick].
  function tube(rows,cols,steps,side,paint,opts){
    const n=(rows.length-1)*steps,line=[];
    for(let i=0;i<=n;i++){
      const k=min(rows.length-2,floor(i/steps)),t=i/steps-k,a=rows[max(0,k-1)],b=rows[k],c=rows[k+1],d=rows[min(rows.length-1,k+2)];
      line.push(b.map((p,e)=>p+.5*t*((c[e]-a[e])+t*((2*a[e]-5*p+4*c[e]-d[e])+t*(3*(p-c[e])+d[e]-a[e])))))
    }
    const way=[0];for(let i=1;i<=n;i++)way.push(way[i-1]+hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]));
    return grid(n,cols,(i,j,q)=>{
      const [y,z,rx,ry]=line[i],a=line[max(0,i-1)],b=line[min(n,i+1)],l=hypot(b[0]-a[0],b[1]-a[1])||1,ty=(b[0]-a[0])/l,tz=(b[1]-a[1])/l;
      const an=tau*j/cols,s=sin(an)*max(0,rx),c=cos(an)*max(0,ry);
      q.p.set(side+s,y+tz*c,z-ty*c);paint(q,i/n,way[i],an,way[n],vec(sin(an),tz*cos(an),-ty*cos(an)))
    },opts)
  }
  function ball(x,y,z,rx,ry,rz,u,v,paint,opts){
    return grid(v,u,(i,j,q)=>{
      const e=PI*(i/v-.5),a=tau*j/u;q.p.set(x+rx*cos(e)*sin(a),y+ry*sin(e),z-rz*cos(e)*cos(a));paint(q,i/v,a)
    },opts)
  }
  // A thin line through any points, three sided.
  function cord(points,r0,r1,steps,paint,sides=3){
    const line=new T.CatmullRomCurve3(points.map(p=>vec(...p))),p=vec(),t=vec(),u=vec(),w=vec(),up=vec(.13,1,.21);
    return grid(steps,sides,(i,j,q)=>{
      line.getPoint(i/steps,p);line.getTangent(i/steps,t);u.crossVectors(t,up).normalize();w.crossVectors(u,t);
      const a=tau*j/sides,r=mix(r0,r1,i/steps);q.p.copy(p).addScaledVector(u,sin(a)*r).addScaledVector(w,-cos(a)*r);paint(q,i/steps)
    },{mode:2})
  }
  // Locks grow on the skin evenly by area. Two triangles each.
  function comb(g,n,length,groom,{wide=.5,lift=.2,from=0,to=6}={}){
    const a=vec(),b=vec(),c=vec(),area=[];let total=0;
    for(let i=g.first;i<g.last;i+=3){
      a.fromArray(pos,ids[i]*3);b.fromArray(pos,ids[i+1]*3).sub(a);c.fromArray(pos,ids[i+2]*3).sub(a);
      const h=(hair[ids[i]]+hair[ids[i+1]]+hair[ids[i+2]])/3;
      total+=h<.12?0:b.cross(c).length()*min(1.4,.4+h);area.push(total)
    }
    const p=vec(),m=vec(),dir=vec(),across=vec(),k=rgb(0),v=vec();let e=0;
    for(let l=0;l<n;l++){
      const target=(l+rnd())*total/n;while(e<area.length-1&&area[e]<target)e++;
      let s=rnd(),t=rnd();if(s+t>1){s=1-s;t=1-t}
      const o=g.first+e*3,near=ids[o+(s>.5?1:t>.5?2:0)],w=[1-s-t,s,t];
      p.set(0,0,0);m.set(0,0,0);k.setRGB(0,0,0);let h=0,ph=0,st=0,lum=0,sw=0;
      for(let i=0;i<3;i++){
        const d=ids[o+i];p.addScaledVector(v.fromArray(pos,d*3),w[i]);m.addScaledVector(v.fromArray(nor,d*3),w[i]);
        k.r+=col[d*3]*w[i];k.g+=col[d*3+1]*w[i];k.b+=col[d*3+2]*w[i];h+=hair[d]*w[i];ph+=band[d*2]*w[i];st+=band[d*2+1]*w[i];
        lum+=kind[d*4+1]/127.5*w[i];sw+=kind[d*4+3]/255*w[i]
      }
      m.normalize();groom(p,m,dir);
      dir.x+=.5*(rnd()-.5);dir.y+=.5*(rnd()-.5);dir.z+=.5*(rnd()-.5);
      dir.addScaledVector(m,-dir.dot(m)).normalize();across.crossVectors(dir,m).applyAxisAngle(m,(rnd()-.5)*.6);
      const len=length*h*(.7+.6*rnd()),wd=min(len*wide,.016),tile=from+floor(rnd()*(to-from)),u0=tile/8+.004,u1=(tile+1)/8-.004,f=lum*(.93+.14*rnd());
      const [sa,sb,sc]=[skin[near*4],skin[near*4+1],skin[near*4+2]/255],r=p.clone().addScaledVector(dir,len*.3);
      const put=(along,out,side,u,q,lu,tip)=>vertex(v.copy(p).addScaledVector(dir,along).addScaledVector(m,out).addScaledVector(across,side),
        m,k,u,q,r,sa,sb,sc,1,lu,tip,sw,ph,st,0);
      const i=put(-len*.1,-len*.17,-wd*.7,u0,.992,f*.94,0);
      put(-len*.1,-len*.17,wd*.7,u1,.992,f*.94,0);put(len*.94,len*lift,-wd,u0,.66,f*1.05,1);put(len*.94,len*lift,wd,u1,.66,f*1.05,1);
      ids.push(i,i+1,i+2,i+2,i+1,i+3)
    }
  }
  function flakes(g,n,size){
    const k=rgb(0xffffff),a=vec(),m=vec(),u=vec(),w=vec();let left=n,tries=0;
    while(left&&tries++<900){
      const e=g.first+3*floor(rnd()*(g.last-g.first)/3),d=ids[e];m.fromArray(nor,d*3);if(m.y<.6||hair[d]<.1)continue;
      a.fromArray(pos,d*3);u.fromArray(pos,ids[e+1]*3).sub(a);w.fromArray(pos,ids[e+2]*3).sub(a);
      // Small triangles meet at the crown; without this all the snow lies there.
      if(w.cross(u).length()<rnd()*.0006)continue;
      a.addScaledVector(u,rnd()*.6).addScaledVector(m,.0075);u.set(rnd()-.5,0,rnd()-.5).cross(m).normalize();w.crossVectors(m,u);
      const s=size*(.75+.5*rnd()),tile=6+(left&1),o=pos.length/3;left--;
      for(let i=0;i<4;i++){
        const x=i&1?1:-1,y=i&2?1:-1;
        vertex(a.clone().addScaledVector(u,x*s).addScaledVector(w,y*s),m,k,(tile+.5+x*.46)/8,.8125+y*.0585,a,skin[d*4],skin[d*4+1],skin[d*4+2]/255,4,1,0,0,0,0,0)
      }
      ids.push(o,o+1,o+2,o+2,o+1,o+3)
    }
  }
  function finish(){
    const g=new T.BufferGeometry(),f=(name,data,n)=>g.setAttribute(name,new T.Float32BufferAttribute(data,n));
    f('position',pos,3);f('normal',nor,3);f('color',col,3);f('furUv',uv,2);f('rest',rest,3);f('band',band,2);
    g.setAttribute('skin',new T.BufferAttribute(new Uint8Array(skin),4));g.setAttribute('kind',new T.BufferAttribute(new Uint8Array(kind),4));
    g.setIndex(ids);return g
  }
  return {grid,tube,ball,cord,comb,flakes,finish}
}

function model(K,winter,rnd,F){
  const {at,skull,eyeR,linkLen,long:trunkLong,leg}=F;
  // Legs hang from the hip and the shoulder: shorter ones end higher.
  const limbs=(rows,top,z0)=>rows.map(([y,z,a,b])=>[top+(y-top)*leg,z0*trunkLong+(z-z0)*leg,a,b]);
  const m=sculptor(rnd),back=rgb(K.back),side=rgb(K.side),belly=rgb(K.belly),face=rgb(K.face),pink=rgb(0xf0a79d),dark=rgb(0x2a2028);
  const fluff=winter?1.07:1,long=K.hair*(winter?1.3:1);
  const G=K.girth*fluff,L=K.legs*fluff;
  // Two neighbouring bones share the skin around the joint between them.
  const chain=(q,x,joints)=>{
    let i=0;while(i<joints.length&&x>joints[i][0]+joints[i][1])i++;
    if(i===joints.length){q.a=q.b=joints[i-1][3];q.w=1;return}
    const [mid,half,a,b]=joints[i];q.a=a;q.b=b;q.w=1-ease(mid-half,mid+half,x)
  };
  // ---- Trunk with the neck
  const fat=z=>mix(fluff,G,bell(z-F.belly,.14)),deep=z=>mix(fluff,1+(G-1)*.55,bell(z-F.belly-.01,.14));
  const trunk=m.tube([[.236,-.206,0,0],[.234,-.2,.034,.037],[.229,-.178,.056,.061],[.223,-.138,.066,.075],[.217,-.08,.067,.078],[.213,-.015,.067,.077],
    [.212,.05,.067,.079],[.219,.103,.065,.079],[.237,.145,.058,.071],[.268,.174,.051,.06],[.305,.192,.048,.052],[.335,.198,.03,.03],[.345,.2,0,0]]
    .map(([y,z,a,b])=>[y,z*trunkLong,a*fat(z),b*deep(z)]),F.sides[0],1,0,(q,t,way,an,len,n)=>{
    const {p,c}=q,z=p.z/trunkLong;way*=F.way;
    c.copy(side).lerp(back,ease(.1,.85,n.y)).lerp(belly,ease(.15,.8,-n.y));
    if(z>.12)c.lerp(side,.5);
    q.phase=z*82+abs(p.x)*16;q.band=K.bands*ease(-.62,.62,n.y)*(1-.6*ease(.1,.16,z));
    q.hair=1+(K.hair>1?.5:.05)*ease(.1,.17,z)*ease(-.1,.7,n.z)-.4*ease(.07,.12,z)*ease(.1,.6,n.y);if(t>.9)q.hair=0;
    q.swell=(.5+.5*ease(.2,.9,n.y))*(1-.75*ease(.13,.18,z)*ease(0,.6,n.z));
    chain(q,way,[[.19,.055,B.hips,B.spine],[.292,.05,B.spine,B.chest],[.358,.045,B.chest,B.neck],[.45,.04,B.neck,B.head]])
  });
  const flow=(p,n,d)=>p.z>.13*trunkLong?d.set(0,-1,.25):d.set(0,-.35-.5*(1-abs(n.y)),-1);
  m.comb(trunk,round(K.locks*.46),.03*long,flow);
  // ---- Head: wide cheeks, a flat crown, sockets for the eyes
  const H=K.head,S=skull,small=F.snout;
  const headAt=(e,a,p)=>{
    const x=cos(e)*sin(a),y=sin(e),z=-cos(e)*cos(a);
    let r=1+.10*K.cheek*bell(abs(x)-.78,.36)*bell(y+.34,.34)*ease(-.75,.2,z);
    r*=1-(.07-.09*F.dome)*bell(y-1,.42)-.045*bell(abs(x)-.42,.24)*bell(y-.12+.24*F.dome,.24)*ease(.5,.85,z);
    r*=1+(.05-.03*F.dome)*bell(x,.4)*bell(y+.36,.26)*ease(.4,.95,z)-.05*bell(y+1,.5);
    return p.set(S.x+x*.0835*H*r,S.y+y*.0705*H*r,S.z+z*.0745*H*r)
  };
  const head=m.grid(F.sides[1],F.sides[2],(i,j,q)=>{
    const e=PI*(i/F.sides[1]-.5),a=tau*j/F.sides[2],p=headAt(e,a,q.p),c=q.c;q.a=q.b=B.head;
    const nx=(p.x-S.x)/.084,ny=(p.y-S.y)/.07,nz=(p.z-S.z)/.075;
    c.copy(face).lerp(back,.6*ease(.1,.9,ny)*ease(.5,-.3,nz)).lerp(belly,.8*ease(.25,.8,-ny));
    // An M on the brow, stripes that fan over the crown, two lines on a cheek.
    const brow=ease(.05,.4,ny);
    q.phase=mix(ny*9+nz*2.4,abs(nx)*11.5+1.1,brow);q.band=K.bands*mix(ease(.35,.8,abs(nx))*.72,ease(1.15,.55,abs(nx))*.85,brow)*ease(-.75,-.25,ny);
    const cheek=ease(.55,.9,abs(nx))*ease(.55,-.1,ny);
    q.hair=mix(.5,1.15*K.cheek,cheek)*mix(1,.0,ease(.45,.8,nz)*ease(.95,.7,abs(nx)));q.swell=.1+.3*cheek;
    // The crown stays short next to the ears, or it hides them.
    q.hair*=ease(.03,.062,hypot(abs(p.x)-at[B.ear].x,p.y-at[B.ear].y-.004,p.z-at[B.ear].z))
  });
  m.comb(head,round(K.locks*.21),.022*long*F.crop,(p,n,d)=>d.set(n.x*.9,-.35+.2*ease(.36,.41,p.y),-.75));
  // ---- Muzzle
  const M=S.y-.028*H+F.chin,Z=S.z+.068*H-.002*F.dome,skinny=(c,k=.75)=>c.copy(face).lerp(belly,k);
  for(const s of pair)m.ball(s*.0165*H*small,M,Z,.0225*H*small,.0175*H*small,.0205*H*small,8,5,(q,v)=>{skinny(q.c);q.a=q.b=B.head;q.hair=0;q.lum=.96+.1*ease(.3,.7,v)});
  m.ball(0,M-.0175*H*small,Z-.0045,.0165*H*small,.0105*H*small,.0175*H*small,8,5,q=>{skinny(q.c,.9);q.a=q.b=B.jaw;q.hair=0;q.lum=.97});
  m.ball(0,M-.0085*small,Z-.004,.0135*H*small,.0105*H*small,.0145*H*small,7,4,q=>{q.c.copy(rgb(0x7c2f3c));q.a=B.jaw;q.b=B.head;q.w=.5},{mode:2});
  // A mother needs a tongue. It waits in the mouth and grows out of it in the shader.
  if(K.tongue)m.grid(5,8,(i,j,q)=>{
    const t=i/5,a=tau*j/8,w=.0118*H*small*sqrt(max(0,1-max(0,(t-.55)/.45)**2))*(i?1:0);
    q.p.set(sin(a)*w,M-.0085*small+cos(a)*w*.26,Z+.004*small);q.phase=t;q.band=0;q.lum=1-.18*cos(a)*bell(sin(a),.35);q.a=q.b=B.jaw
  },{mode:5});
  const nose=rgb(K.nose);
  m.grid(4,8,(i,j,q)=>{
    const e=PI*(i/4-.5),a=tau*j/8,y=sin(e);
    q.p.set(cos(e)*sin(a)*.0112*H*small*(1+.5*y),M+.0125*H*small+y*.0072*H*small,Z+.0165*H*small-cos(e)*cos(a)*.0075*small);q.c.copy(nose);q.lum=1+.15*y;q.a=q.b=B.head
  },{mode:2});
  const line=rgb(K.back).lerp(dark,.72);
  if(K.glow)line.set(0x0c0b10);
  for(const s of pair)m.cord([[0,.0065,.0205],[s*.0025/H,-.0055,.0195],[s*.0125,-.0125,.0175],[s*.0255,-.0085,.0105]].map(([x,y,z])=>[x*H*small,M+y*H*small,Z+z*H*small]),.0013,.0009,5,q=>{q.c.copy(line);q.a=q.b=B.head});
  const hairline=rgb(K.glow?0xd9d6df:K.stripe===white?0xd8d2cd:0xffffff);
  for(const s of pair)for(let i=0;i<3;i++){
    const y=M+(.004-i*.0062)*small;
    m.cord([[s*.024*H*small,y,Z+.014*H*small],[s*.058*H*small,y+.007-i*.004,Z+.017*small],[s*(.104-.004*i)*H*small,y+.004-i*.0135,Z+.001-i*.003]],.0012,.0002,2,q=>{q.c.copy(hairline);q.a=q.b=B.head;q.lum=1.15})
  }
  // ---- Eyes: a ball that the shader paints, between two lids on one hinge
  for(const s of pair){
    const c=vec(s*F.eyeX*H,at[B.lid].y,at[B.lid].z),yaw=s*.3,iris=rgb(K.iris[s>0?0:1]);
    m.grid(4,10,(i,j,q)=>{
      const e=(1-i/4)*1.55,a=tau*j/10,x=sin(e)*sin(a),y=-sin(e)*cos(a),z=cos(e);
      q.rest=vec(x*F.iris,y*F.iris,z);q.p.set(c.x+eyeR*(x*cos(yaw)+z*sin(yaw)),c.y+eyeR*y,c.z+eyeR*(z*cos(yaw)-x*sin(yaw)));q.c.copy(iris);q.a=q.b=B.head
    },{mode:3,centre:c});
    // At rest both edges look straight ahead; the bones open them.
    for(const up of [1,-1]){
      const rows=3,R=eyeR*1.1;
      m.grid(rows,8,(i,j,q)=>{
        // The kitten has only a fine brown line, not a dark edge.
        const b=(j/8*2-1)*1.5*-up,g=up*(K.baby?[0,.17,.61,1][i]:i/rows)*(up>0?1.8:K.baby?1.85:1.5)+s*.13*sin(b)*(i?.6:1),r=R*(i?1:1.012);
        q.p.set(c.x+r*sin(b),c.y+r*cos(b)*sin(g),c.z+r*cos(b)*cos(g));q.a=q.b=up>0?B.lid:B.low;q.hair=0;
        q.c.copy(face);q.lum=i?up>0?1:.94:K.baby?.24:.2
      },{wrap:false,centre:c})
    }
  }
  // ---- Ears: a soft triangle with a hollow front
  pair.forEach((s,k)=>{
    const j=at[B.ear+k],e=(.95+.05*H)*F.ear;
    const ear=m.tube([[-.02,0,.024,.016],[-.004,0,.0325,.0165],[.016,0,.0275,.0125],[.036,-.002,.018,.0085],[.052,-.005,.0085,.005],[.061,-.007,0,0]],9,1,0,(q,t,w,a)=>{
      const front=ease(-.15,-.75,cos(a)),inside=ease(-.5,-.93,cos(a))*ease(.12,.3,t)*ease(1,.8,t),{p,c}=q;
      p.z-=front*.012*sin(PI*min(1,t*1.15));p.x+=s*(.004+.016*t);
      const x=p.x*e,y=p.y*e,z=p.z*e,r=-s*.2;
      p.set(j.x+x*cos(r)-y*sin(r),j.y+x*sin(r)+y*cos(r),j.z+z-x*s*.5);
      c.copy(face).lerp(back,.65);if(K.bands===1)c.lerp(rgb(K.stripe),.35*t);
      c.lerp(K.glow?rgb(0x5b4a56):pink,inside*.9);
      // Behind the pale skin of the ear no marking shows through.
      if(inside>.3)q.rest=vec(0,-9,0);
      q.a=q.b=B.ear+k;q.hair=front>.15?0:.65*(1-t*.6);q.swell=.05
    });
    m.comb(ear,round(K.locks*.028),.018*long,(p,n,d)=>d.set(s*.4,1,n.z>0?.6:0))
  });
  // ---- Legs
  pair.forEach((s,k)=>{
    const x=s*.045,P=B.fore+k*3,Q=B.hind+k*4,X=s*.048;
    const limb=(q,n,zone,lift)=>{
      const {p,c}=q,y=p.y-lift;c.copy(side).lerp(belly,ease(.2,.9,-n.x*s)*.6);if(K.boots)c.lerp(belly,ease(.075,.06,y));
      q.phase=p.y*118+p.z*20;q.band=K.bands*.8*ease(.4,-.4,-n.x*s)*ease(.03,.07,y);q.swell=.22;q.hair=ease(.03,.12,y)*.8*zone
    };
    const fore=m.tube(limbs([[.262,.102,0,0],[.25,.104,.021,.032],[.212,.108,.0305,.045],[.17,.1,.0285,.039],[.133,.087,.0235,.0285],[.095,.089,.0205,.0225],[.056,.096,.0195,.021],[.034,.101,.021,.0225],[.018,.104,.018,.02],[.01,.105,0,0]],.205,.108)
      .map(([y,z,a,b])=>[y,z,a*L,b*L]),F.sides[3],1,x,(q,t,w,a,len,n)=>{limb(q,n,1,F.lift[0]);chain(q,w/leg,[[.13,.028,P,P+1],[.226,.016,P+1,P+2]])});
    const hind=m.tube(limbs([[.272,-.128,0,0],[.258,-.13,.024,.036],[.222,-.137,.0345,.055],[.178,-.127,.0365,.057],[.14,-.11,.0305,.043],[.108,-.127,.0235,.0295],[.08,-.158,.0185,.0235],[.06,-.17,.0185,.0205],[.036,-.16,.019,.0195],[.018,-.153,.0175,.019],[.01,-.15,0,0]],.215,-.135)
      .map(([y,z,a,b])=>[y,z,a*L,b*L]),F.sides[3],1,X,(q,t,w,a,len,n)=>{limb(q,n,1,F.lift[1]);chain(q,w/leg,[[.142,.032,Q,Q+1],[.216,.02,Q+1,Q+2],[.268,.014,Q+2,Q+3]])});
    m.comb(fore,round(K.locks*.045),.024*long,(p,n,d)=>d.set(0,-1,-.25));
    m.comb(hind,round(K.locks*.06),.027*long,(p,n,d)=>d.set(0,-.8,-.7));
    for(const [px,pz,b,up] of [[x,at[P+2].z+.014,P+2,F.lift[0]],[X,at[Q+3].z+.013,Q+3,F.lift[1]]]){
      // Four toes: the front of the paw is scalloped and creased.
      const r=.0245*L,l=.034*L,h=.0175*L;
      m.ball(px,h*.96+up,pz,r,h,l,F.sides[5],F.sides[6],(q,v,a)=>{
        const f=ease(.2,.8,-cos(a));q.p.z+=f*.0035*(abs(sin(2.2*(a-PI)))**.6-.5)*(1-abs(v-.45));q.c.copy(K.boots?belly:side);q.a=q.b=b;q.hair=0;q.lum=.93+.1*v;q.band=0
      });
      const crease=rgb(K.belly).lerp(rgb(K.back),.4).lerp(dark,.5);
      for(const e of [-.38,.38])m.grid(2,1,(i,j,q)=>{
        const t=.3+i*.42,z=cos(t)*sqrt(1-e*e);q.p.set(px+r*1.03*e*(1+.08*i)+(j?-.0009:.0009),h*.96+up+h*1.045*sin(t)*sqrt(1-e*e),pz+l*1.06*z);q.c.copy(crease);q.a=q.b=b
      },{wrap:false,mode:2})
    }
  });
  // ---- Tail
  const thick=K.tail*fluff,T0=at[B.tail],body=t=>.0185*mix(1,thick,ease(0,.3,t))*(1-.28*t*t)*(1+F.taper*(.42-.98*t));
  const tailRows=[[T0.y-.004,T0.z+.03,.012,.012]];
  for(let i=0;i<=links;i++)tailRows.push([T0.y,T0.z-i*linkLen,body(i/links),body(i/links)]);
  tailRows.push([T0.y,T0.z-links*linkLen-.013,.0095*thick,.0095*thick],[T0.y,T0.z-links*linkLen-.019,0,0]);
  const tail=m.tube(tailRows,F.sides[4],1,0,(q,t,w,a,len,n)=>{
    const u=clamp((w-.03)/(links*linkLen)),i=min(links-1,floor(u*links)),f=u*links-i;
    // Bones meet half-way along the rings, so that the bend is round.
    q.a=B.tail+i;q.b=f<.5?B.tail+max(0,i-1):B.tail+min(links-1,i+1);q.w=f<.5?.5+f:1.5-f;if(w<.028){q.a=q.b=B.hips;q.w=1}
    q.c.copy(side).lerp(back,.75);if(K.bands===1)q.c.lerp(rgb(K.stripe),ease(.86,.93,u));else if(K.bands)q.c.lerp(rgb(K.stripe),.5*u);
    q.phase=w*92;q.band=K.bands*.95*ease(1,.85,u);q.hair=ease(0,.15,u)*(1+.25*(thick-1));q.swell=1
  });
  m.comb(tail,round(K.locks*.15),.027*long,(p,n,d)=>d.set(0,0,-1),{lift:.3});
  if(winter){m.flakes(trunk,14,.0092);m.flakes(head,8,.0076)}
  return m.finish()
}

// ---- One shader for all: two bones per point, markings by the place on the
// body, and eyes with a slit that reacts to the mood.
const vertexHead=`
  uniform vec4 bones[${count*3}];uniform vec3 body;
  attribute vec4 skin,kind;attribute vec3 rest;attribute vec2 furUv,band;
  varying vec3 vRest;varying vec2 vFur,vBand;varying vec2 vKind;
  vec4 r0,r1,r2;`;
const vertexNormal=`
  {
    float w=skin.z/255.;int a=int(skin.x+.5)*3,b=int(skin.y+.5)*3;
    r0=mix(bones[b],bones[a],w);r1=mix(bones[b+1],bones[a+1],w);r2=mix(bones[b+2],bones[a+2],w);
  }
  vec3 objectNormal=normalize(vec3(dot(r0.xyz,normal),dot(r1.xyz,normal),dot(r2.xyz,normal)));
  vRest=rest;vFur=furUv;vBand=band;vKind=vec2(floor(kind.x/32.+.5),kind.y/127.5);`;
// Fur stands on end from the skin outwards. Nothing sinks into the ground:
// a belly or a tail that rests on it becomes flat below.
const vertexPlace=`
  vec4 here=vec4(position,1.);
  vec3 transformed=vec3(dot(r0,here),dot(r1,here),dot(r2,here));
  transformed+=objectNormal*body.x*kind.w/255.*(.013+kind.z/255.*.02);
  if(vKind.x>4.5)transformed+=body.z*band.x*(vec3(r0.z,r1.z,r2.z)-.55*band.x*vec3(r0.y,r1.y,r2.y));
  transformed.y=max(transformed.y,body.y+.002);`;
const fragmentHead=`
  uniform sampler2D furMap;uniform vec4 spots[${maxSpots}],inks[${maxSpots}];uniform vec3 stripe,eye,sheen;uniform float glow,shade;
  varying vec3 vRest;varying vec2 vFur,vBand;varying vec2 vKind;
  float ripple(vec3 p){return sin(p.x*61.+1.6*sin(p.y*43.))*sin(p.y*57.+p.z*39.)+.5*sin(p.z*113.+p.x*47.)*sin(p.y*97.-p.x*71.);}`;
const fragmentPaint=`
  vec4 fur=texture2D(furMap,vFur);
  float kind=floor(vKind.x+.5),shine=0.;vec3 own=vec3(0.);
  if(kind<1.5){
    vec3 c=vColor;float w=ripple(vRest);
    c=mix(c,stripe,smoothstep(0.,.3,sin(vBand.x+.8*w)-mix(1.25,.12,vBand.y))*step(.01,vBand.y)*min(1.,.45+vBand.y*.6));
    for(int i=0;i<${maxSpots};i++){
      float d=spots[i].w-distance(vRest,spots[i].xyz)+.0065*w;
      c=mix(c,inks[i].rgb,smoothstep(-inks[i].a,inks[i].a,d));
    }
    if(kind>.5){
      if(fur.g<.2)discard;
      diffuseColor.a=smoothstep(.12,.7,fur.g);c*=.3+.92*fur.r;
    }else c*=.42+.78*fur.r;
    diffuseColor.rgb=c*vKind.y;
  }else if(kind<2.5){diffuseColor.rgb=vColor*vKind.y;shine=.5;}
  else if(kind<3.5){
    vec2 e=vRest.xy/max(.35,vRest.z);e.x*=.93;
    vec2 p=e-eye.xy*.22;float r=length(p),a=atan(p.y,p.x);
    vec3 iris=vColor*(.86+.17*sin(a*19.+3.*sin(a*7.)))*(1.08-.75*p.y)*mix(1.,.4,smoothstep(.62,.98,r));
    iris=mix(iris,vColor*1.5,.4*smoothstep(.5,.16,r));
    // A slit in bright light, a round pool in the dark.
    float slit=length(vec2(p.x/eye.z,p.y/mix(.72,.62,eye.z)));
    iris=mix(vec3(.012,.010,.018),iris,smoothstep(.86,1.06,slit));
    iris=mix(iris,vec3(.05,.035,.04),smoothstep(1.02,1.2,r));
    float spark=smoothstep(.2,.14,length(e-vec2(-.17,.36)))+.7*smoothstep(.1,.055,length(e-vec2(.2,-.3)));
    diffuseColor.rgb=iris*.62;own=iris*(.42+glow*.62)+spark*vec3(.9);
  }else if(kind>4.5){diffuseColor.rgb=mix(vec3(.80,.22,.32),vec3(.95,.42,.50),vBand.x)*vKind.y;shine=.4;}
  else{if(fur.g<.4)discard;diffuseColor.rgb=vec3(1.);own=vec3(.18);}`;

const gone=vec(0,-99,0);
function material(K){
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  mat.alphaToCoverage=true;mat.furMap=furSheet();
  const spots=[],inks=[];
  for(let i=0;i<maxSpots;i++){
    const s=K.spots[i],c=rgb(s?s[4]:0);
    spots.push(s?new T.Vector4(s[0],s[1],s[2],s[3]):new T.Vector4(gone.x,gone.y,gone.z,0));inks.push(new T.Vector4(c.r,c.g,c.b,s?s[5]:.01))
  }
  const live={bones:{value:new Float32Array(count*12)},body:{value:vec()},eye:{value:vec(0,0,.3)},furMap:{value:mat.furMap},
    spots:{value:spots},inks:{value:inks},stripe:{value:rgb(K.stripe)},glow:{value:K.glow||0},shade:{value:0},sheen:{value:K.glow?rgb(0x5a6184):rgb(K.side)}};
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,live);
    s.vertexShader=s.vertexShader.replace('void main() {',vertexHead+'\nvoid main() {')
      .replace('#include <beginnormal_vertex>',vertexNormal).replace('#include <begin_vertex>',vertexPlace);
    s.fragmentShader=s.fragmentShader.replace('void main() {',fragmentHead+'\nvoid main() {')
      .replace('#include <color_fragment>',fragmentPaint)
      // A lock is lit like the skin below it, whichever side faces the eye.
      .replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=own;')
      .replace('#include <opaque_fragment>',`
        vec3 toEye=normalize(vViewPosition);float facing=clamp(dot(normal,toEye),0.,1.);
        if(kind<1.5)outgoingLight+=sheen*pow(1.-facing,3.)*(kind<.5?.3:.12);
        outgoingLight+=vec3(shine*pow(clamp(dot(normal,normalize(toEye+vec3(-.25,.75,.2))),0.,1.),30.));
        gl_FragColor=vec4(mix(outgoingLight,kind>2.5&&kind<3.5?outgoingLight*.92:outgoingLight*vec3(.10,.085,.10),shade),diffuseColor.a);`)
  };
  mat.customProgramCacheKey=()=>'yard-cat';
  return {mat,live}
}

// ---- Poses. Angles are how far a part is raised from the standing pose.
//   u     hips, spine, chest, neck, head
//   fore  x, y, z of a front paw and the tilt of its toes; hind also has the
//         lean of the hock: .43 when standing, 1.5 when it lies on the ground
//   tail  height at the root and at the tip, then the turn: 0 back, PI forward
//   eye   upper lid, lower lid, pupil
const keys=[];
function pose({y,z,u,fore,foreR=fore,hind,hindR=hind,sh=[0,0],splay=.1,elbow=.1,tail,ear=[0,0],eye=[.88,.62,.43],flat=0,hang=0}){
  const v=[y,z,...u];
  [fore,foreR].forEach((f,i)=>v.push(f[0]*pair[i],f[1],f[2],f[3]||0,0));
  [hind,hindR].forEach((f,i)=>v.push(f[0]*pair[i],f[1],f[2],f[3]||0,f[4]));
  v.push(...sh,splay,elbow,...tail,...ear,...eye,flat,hang);
  return new Float32Array(v)
}
const I={y:0,z:1,u:2,foot:7,sh:27,splay:29,elbow:30,tail:31,ear:35,eye:37,flat:40,hang:41};
const grown={
  stand:pose({y:.225,z:-.13,u:[0,0,0,0,0],fore:[.045,0,.1],hind:[.048,0,-.15,0,.43],tail:[.35,1.1,0,.2]}),
  sit:pose({y:.09,z:-.1,u:[.74,.76,.58,-.02,-.02],fore:[.03,0,.085],hind:[.074,0,.012,0,1.5],sh:[-.022,.002],splay:.42,tail:[-.1,0,1.3,3.95]}),
  loaf:pose({y:.092,z:-.1,u:[.3,.1,-.1,-.12,-.02],fore:[.034,-.014,.1,2.7],hind:[.075,0,-.02,0,1.5],sh:[-.012,0],splay:.3,elbow:.35,
    tail:[-.1,0,1.2,3.9],eye:[.42,.42,.24],flat:1}),
  crouch:pose({y:.098,z:-.1,u:[-.03,.0,-.06,-.95,.02],fore:[.052,0,.125],hind:[.07,0,-.04,0,1.35],sh:[-.004,0],splay:.35,elbow:.5,
    tail:[-.12,.02,.15,.5],ear:[-.35,.55],eye:[1,.72,.62],flat:.8}),
  stretch:pose({y:.232,z:-.115,u:[-.5,-.52,-.3,.2,.16],fore:[.044,0,.262],hind:[.05,0,-.14,0,.34],sh:[-.01,.012],tail:[1.0,2.1,0,.2],ear:[-.15,.12],eye:[.2,.3,.25]}),
  // The same word up on a branch: flat out, the paws and the tail hang down
  // on both sides of a limb as thick as the cat.
  hang:pose({y:.082,z:-.105,u:[.0,-.02,-.05,-.72,-.1],fore:[.042,-.012,.262,.1],foreR:[.142,-.1,.12,.75],hind:[.142,-.09,-.08,.75,.7],hindR:[.146,-.1,-.11,.8,.6],
    sh:[-.012,.01],splay:.75,elbow:.55,tail:[.35,-1.95,-.85,-1.6],ear:[0,.14],eye:[.5,.45,.26],flat:.5,hang:1}),
  leap:pose({y:.225,z:-.14,u:[.1,.02,-.06,-.42,.1],fore:[.036,.11,.27,-.3],hind:[.04,.105,-.355,1.9,-1.05],sh:[.0,.018],splay:.05,tail:[.15,.35,0,.1],ear:[-.4,.1],eye:[1,.7,.5],hang:.12}),
  arch:pose({y:.236,z:-.07,u:[.72,-.62,-.72,.15,.1],fore:[.036,0,.055],hind:[.04,0,-.085,0,.2],sh:[-.008,0],tail:[1.25,1.5,0,.3],ear:[-.55,.8],eye:[1.12,.8,.62]}),
  // A fright, high up in the air: four stiff legs like those of a table, the tail a chimney brush.
  zap:pose({y:.232,z:-.115,u:[.34,-.30,-.34,.42,-.10],fore:[.112,.012,.175,-.55],hind:[.118,.012,-.215,-.35,.12],sh:[.006,.01],splay:.42,elbow:.05,tail:[1.42,1.62,0,.12],ear:[-.12,.72],eye:[1.22,.92,.70],hang:.1})
};
// The first six are places to rest, the last three are laid over them.
const size=grown.stand.length,STAND=0,SIT=1,LOAF=2,CROUCH=3,STRETCH=4,HANG=5,LEAP=6,ARCH=7,ZAP=8;
// The same words for the kitten, in the measure of her own short legs, and four of her own:
// on her back (the whole body is turned over by whoever draws her), curled up asleep, hanging
// by both forepaws, and up on her haunches with the paws in the air.
const tiny={
  stand:pose({y:.163,z:-.096,u:[.02,.0,.05,.10,.02],fore:[.050,0,.082],hind:[.056,0,-.110,0,.43],splay:.12,tail:[1.0,1.55,0,.15],eye:[.98,.70,.60]}),
  sit:pose({y:.071,z:-.074,u:[.62,.66,.52,.10,.0],fore:[.036,0,.068],hind:[.082,0,.012,0,1.5],sh:[-.016,.002],splay:.5,tail:[-.1,.05,1.2,3.1],eye:[.98,.70,.60]}),
  loaf:pose({y:.070,z:-.074,u:[.2,.06,-.08,.02,-.02],fore:[.036,-.014,.074,2.7],hind:[.080,0,-.02,0,1.5],sh:[-.012,0],splay:.3,elbow:.35,tail:[-.1,0,1.2,3.3],eye:[.5,.42,.4],flat:1}),
  crouch:pose({y:.074,z:-.080,u:[.03,.0,-.10,-.62,.04],fore:[.058,0,.112],hind:[.078,0,-.03,0,1.35],sh:[-.004,0],splay:.35,elbow:.5,tail:[-.1,.05,.15,.4],ear:[-.25,.4],eye:[1.1,.80,.72],flat:.7}),
  stretch:pose({y:.170,z:-.085,u:[-.5,-.52,-.3,.3,.16],fore:[.050,0,.19],hind:[.056,0,-.1,0,.34],sh:[-.01,.012],tail:[1.0,2.1,0,.2],ear:[-.15,.12],eye:[.2,.3,.25]}),
  hang:pose({y:.071,z:-.074,u:[.2,.06,-.08,-.3,-.02],fore:[.036,-.014,.074,2.7],hind:[.080,0,-.02,0,1.5],tail:[-.1,0,1.2,3.3],eye:[.5,.45,.3]}),
  leap:pose({y:.163,z:-.10,u:[.1,.02,-.06,-.20,.1],fore:[.066,.088,.185,-.3],hind:[.068,.078,-.255,1.9,-1.05],sh:[.0,.018],splay:.2,tail:[.35,.75,0,.1],ear:[-.4,.1],eye:[1.15,.75,.6],hang:.12}),
  arch:pose({y:.172,z:-.05,u:[.72,-.62,-.72,.45,.1],fore:[.044,0,.040],hind:[.048,0,-.062,0,.2],sh:[-.008,0],tail:[1.25,1.5,0,.3],ear:[-.5,.7],eye:[1.2,.85,.75]}),
  back:pose({y:.150,z:-.080,u:[.14,-.10,-.16,-.42,-.42],fore:[.062,.070,.098,1.5],hind:[.084,.052,-.040,1.0,.2],sh:[.0,.0],splay:.75,elbow:.3,tail:[.1,.5,0,.8],ear:[-.1,.35],eye:[.98,.70,.62],hang:1}),
  nap:pose({y:.066,z:-.070,u:[.06,.0,-.16,-.86,-.28],fore:[.044,-.006,.135,.25],foreR:[.040,-.006,.120,.4],hind:[.084,0,-.005,0,1.5],sh:[-.016,.004],splay:.45,elbow:.4,tail:[-.1,0,1.3,3.3],ear:[-.1,.2],eye:[-.06,.04,.3],flat:1}),
  cling:pose({y:.160,z:-.096,u:[.0,.05,.08,.55,.30],fore:[.024,.175,.215,-.2],hind:[.058,.052,-.165,1.6,-.3],sh:[.012,.03],splay:.15,tail:[-.2,-.5,0,.3],ear:[-.3,.2],eye:[1.15,.8,.7],hang:1}),
  beg:pose({y:.080,z:-.058,u:[1.12,1.10,.94,-.30,-.16],fore:[.050,.150,.072,1.3],hind:[.080,0,.020,0,1.5],sh:[-.006,.0],splay:.5,elbow:.2,tail:[-.1,.05,1.0,2.4],eye:[1.05,.74,.66]})
};
const walking=[.25,.75,0,.5],racing=[.52,.62,0,.1];

export function makeCat(coat,season){
  const K=coats[coat]||coats.grey,rnd=seed(311+8*Object.keys(coats).indexOf(coat));
  const F=K.baby?infant:adult,{at,skull,linkLen,lift,big}=F,poses=K.baby?tiny:grown,names=Object.keys(poses),Z=K.baby?-1:ZAP;
  const root=new T.Group();root.name='Cat-'+coat;
  const {mat,live}=material(K),mesh=new T.Mesh(model(K,season==='winter',rnd,F),mat);
  mesh.name='CatBody';mesh.scale.setScalar(.9);mesh.receiveShadow=true;mesh.castShadow=false;
  // The mesh moves inside the shader, so give it room by hand.
  mesh.geometry.boundingSphere=new T.Sphere(vec(0,.18,0),.72);root.add(mesh);

  const M=Array.from({length:count},()=>new T.Matrix4()),R=new T.Matrix4(),E=new T.Euler(0,0,0,'YXZ'),J=vec();
  const stance=(K.girth-1)*.034,curl=new Float32Array(4),P=new Float32Array(size),weight=new Float32Array(names.length),part=new Float32Array(names.length);
  const soft={speed:0,leap:0,arch:0,zap:0,nose:0,purr:0,look:0,wash:0,wag:0,turn:0,meow:0,box:0,snug:0};
  // What the kitten acts, and whoever has had a fright, see fright.js: from 0 to 1 or in radians.
  // grab: both forepaws at the point gx,gy,gz of her own space. twist: she shakes herself.
  const baby=!!K.baby,mime={tongue:0,grab:0,nod:0,tilt:0,wide:0,shut:0,twist:0,crest:0,kick:0,mouth:0,droop:0,gx:0,gy:0,gz:0};
  // The tip of her nose, for whoever wants to touch it, see company.js.
  const tip=baby?vec(0,skull.y-.030,skull.z+.0835):vec(0,skull.y-.0155*K.head,skull.z+.092*K.head),snout=new T.Object3D();snout.name='Nose';root.add(snout);
  const pad=new T.Object3D();pad.name='Paw';root.add(pad);
  // More places to be touched, most of them only on the kitten: [bone, place in the standing pose].
  const spots=baby?{crown:[B.head,vec(0,.418,skull.z-.012)],brow:[B.head,vec(0,.395,skull.z+.055)],nape:[B.chest,vec(0,.300,.075)],back:[B.spine,vec(0,.300,-.01)],belly:[B.spine,vec(0,.145,-.01)],rump:[B.hips,vec(0,.285,-.115)],
    left:[B.fore+2,at[B.fore+2]],right:[B.fore+5,at[B.fore+5]],tail:[B.tail+links-1,at[B.tail+links-1]]}:{crown:[B.head,vec(0,.405,.185)]},points={nose:snout};
  for(const n in spots){points[n]=new T.Object3D();points[n].name=n;root.add(points[n])}
  const target=vec(),knee=vec(),ankle=vec(),hipAt=vec(),dir=vec(),n=vec(),f1=vec(),f2=vec(),lat=vec(),q0=new T.Quaternion(),q1=new T.Quaternion(),d0=vec(),d1=vec();
  let time=rnd()*40,cycle=0,fresh=true,tailBeat=0,blink=time+1+rnd()*2,flick=0,flickAt=time+2,glance=0,glanceTo=0,glanceAt=time;

  // Turn bone b by R around its joint and move that joint to p.
  function seat(b,p,parent){
    const e=R.elements,j=at[b];
    e[12]=p.x-(e[0]*j.x+e[4]*j.y+e[8]*j.z);e[13]=p.y-(e[1]*j.x+e[5]*j.y+e[9]*j.z);e[14]=p.z-(e[2]*j.x+e[6]*j.y+e[10]*j.z);
    if(parent!==undefined)M[b].multiplyMatrices(M[parent],R);else M[b].copy(R)
  }
  const turn=(x,y=0,z=0)=>R.makeRotationFromEuler(E.set(x,y,z,'YXZ'));
  const grow=(x,y,z)=>{const e=R.elements;for(let i=0;i<3;i++){e[i]*=x;e[4+i]*=y;e[8+i]*=z}};
  // A straight bone from a to b in the plane with the normal `side`.
  function limb(bone,a,b,side){
    const j=at[bone],k=at[bone+1];
    f1.subVectors(b,a).normalize();f2.crossVectors(side,f1);
    d0.subVectors(k,j).normalize();d1.set(0,-d0.z,d0.y);
    // The bind normal is +x, so the rows of the bind frame are x, d0 and x×d0.
    const e=R.elements;
    e[0]=side.x;e[1]=side.y;e[2]=side.z;
    e[4]=f1.x*d0.y+f2.x*d1.y;e[5]=f1.y*d0.y+f2.y*d1.y;e[6]=f1.z*d0.y+f2.z*d1.y;
    e[8]=f1.x*d0.z+f2.x*d1.z;e[9]=f1.y*d0.z+f2.y*d1.z;e[10]=f1.z*d0.z+f2.z*d1.z;
    e[3]=e[7]=e[11]=0;e[15]=1;seat(bone,a)
  }
  // The middle joint between a and b. The leg bends in the plane that `n`, its
  // own sideways axis, leaves free: no pose can turn a knee inside out.
  function reach(a,b,l1,l2,yaw,sign){
    dir.subVectors(b,a);const d=clamp(dir.length(),abs(l1-l2)+.004,l1+l2-.0008);dir.normalize();b.copy(a).addScaledVector(dir,d);
    n.set(cos(yaw),0,-sin(yaw));n.addScaledVector(dir,-n.dot(dir)).normalize();
    const c=clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1),h=sqrt(1-c*c)*l1*sign;
    f1.crossVectors(n,dir);knee.copy(a).addScaledVector(dir,c*l1).addScaledVector(f1,h);return n
  }
  const len=(a,b)=>at[a].distanceTo(at[b]);
  const F1=len(B.fore,B.fore+1),F2=len(B.fore+1,B.fore+2),H1=len(B.hind,B.hind+1),H2=len(B.hind+1,B.hind+2),H3=len(B.hind+2,B.hind+3);

  const k=(rate,dt)=>fresh?1:1-exp(-dt*rate);
  function update(dt,s={}){
    dt=min(dt,.1);time+=dt;
    const speed=s.speed||0;
    for(const key in soft){
      const to=key==='turn'?clamp(s.turn||0,-1.15,1.15):key==='snug'?clamp(s.snug||0,-1,1):key==='speed'?speed:key==='wash'&&(speed>.06||s.leap>.05)?0:clamp(+s[key]||0);
      soft[key]+=(to-soft[key])*k(key==='box'?22:key==='zap'?34:key==='leap'?11:key==='turn'?6:key==='purr'||key==='look'?5:10,dt)
    }
    for(const key in mime){const to=+s[key]||0;mime[key]+=(to-mime[key])*(key[0]==='g'&&key!=='grab'&&mime.grab<.05?1:k(22,dt))}
    const {leap,nose,purr,look,wag,meow,box,snug}=soft,v=soft.speed,wash=soft.wash,{grab,twist}=mime,rattle=(u,n)=>twist*n*sin(time*50-u*2.7);
    // One cannot run on tiptoe: then only the fur and the tail stay up.
    const arch=soft.arch*(1-.85*ease(.25,1,v)),zap=soft.zap;
    // ---- Which pose, and how much of it. A walking cat cannot stay seated,
    // and one that lies stretched high above the ground lies on a branch.
    let pick=names.indexOf(s.pose);
    if(pick<0||pick===LEAP||pick===ARCH||pick===Z)pick=SIT;
    if(pick===STRETCH&&(s.hang===undefined?root.position.y>1.6:s.hang>.5))pick=HANG;
    if(s.wash>.3)pick=SIT;
    if((speed>.06||arch>.5)&&pick!==CROUCH)pick=STAND;
    const calm=1-max(leap,arch,zap),laid=i=>i===LEAP||i===ARCH||i===Z,pace=k(pick===STAND||pick===CROUCH?9:6,dt);
    let sum=0;
    for(let i=0;i<names.length;i++)if(!laid(i)){weight[i]+=((i===pick?1:0)-weight[i])*pace;sum+=weight[i]}
    part[LEAP]=leap*(1-zap);part[ARCH]=arch*(1-leap)*(1-zap);if(Z>0)part[Z]=zap;
    P.fill(0);
    for(let i=0;i<names.length;i++){
      if(!laid(i))part[i]=weight[i]/sum*(1-leap)*(1-arch)*(1-zap);
      if(part[i]>1e-4){const p=poses[names[i]];for(let j=0;j<size;j++)P[j]+=p[j]*part[i]}
    }
    const up=part[STAND],low=part[CROUCH],seated=part[SIT],hung=part[HANG];
    // ---- Life: breath, purring, glances, blinks
    const breath=sin(time*2.5),hum=purr*sin(time*150);
    if(time>glanceAt){glanceAt=time+1.6+3.2*rnd();glanceTo=(rnd()-.5)*(rnd()<.3?1.1:.4)}
    glance+=(glanceTo-glance)*k(4.5,dt);
    const idle=clamp(1-v*3)*calm*(1-nose)*(1-wash)*(1-purr*.8)*(s.turn===undefined?1:.25);
    if(time>flickAt+.5)flickAt=time+1.2+3.5*rnd();
    flick=sin(PI*clamp((time-flickAt)/.5));
    // ---- Steps. From a walk with four beats to a gallop in pairs.
    const run=ease(1.1,2.1,v),go=ease(.02,.16,v)*(up+low),hz=v<.02?0:baby?1.7+1.2*min(v,4.6):1.15+.62*min(v,3.4),duty=mix(.62,.4,run);
    cycle=(cycle+dt*hz)%1;
    const swing=min(mix(.1,.15,run)*(baby?.84:1),v*duty/(2*max(.5,hz))/.9),beat=cycle*tau;
    const bob=go*(mix(.0035,.016,run)*sin(beat*(run>.5?1:2)+.6)),flex=go*run*sin(beat+.5);
    // ---- Washing: lick the paw, then wipe the ear with it
    const turnOf=(time%5.2)/5.2,wipe=wash*ease(.45,.55,turnOf)*ease(1,.93,turnOf),lick=wash*(1-wipe/max(.001,wash)),stroke=sin(time*7.6);
    // ---- Trunk
    const u=I.u;
    P[u]+=.02*breath*seated+flex*.34;P[u+1]+=flex*.1-.05*nose*seated;P[u+2]+=-flex*.3-.1*nose*seated-.03*wash;
    P[u+3]+=-.62*nose*(1-low*.7)-.12*wash+.1*purr*seated+.12*look*calm-.25*run*go-.1*go;
    P[u+4]+=.08*nose+.025*breath*calm+.16*purr*(1-low)+.1*look-.62*lick-.45*wipe-.12*lick*stroke+.3*meow+.08*flex;
    P[u+4]+=mime.nod;
    P[I.y]+=bob+hum*.0011+.012*nose*seated+.042*go*low;P[I.z]+=.022*nose*(1-low);
    const sway=go*(1-run)*sin(beat);
    hipAt.set(.004*sway,P[I.y],P[I.z]);
    const flat=P[I.flat],bx=1+.14*flat,by=1-.03*flat+.012*breath,bz=1-.2*flat,shiver=max(arch,zap)*.004*sin(time*61);
    turn(-P[u],.05*sway+.12*arch,.05*sway+rattle(.7,.42));grow(bx,by,bz);seat(B.hips,hipAt);
    J.copy(at[B.spine]).applyMatrix4(M[B.hips]);J.x+=shiver;turn(-P[u+1],0,.015*sway+rattle(.45,.30));grow(bx*(1+.012*breath+.012*hum),by,bz);seat(B.spine,J);
    J.copy(at[B.chest]).applyMatrix4(M[B.spine]);turn(-P[u+2],-.05*sway-.12*arch,-.04*sway+rattle(.3,.26));grow(1+.07*flat,1+.01*breath,1-.1*flat);seat(B.chest,J);
    const yaw=glance*idle+soft.turn*(1-wash)*(1-leap)+.09*purr*sin(time*1.1)*calm+wash*(-.16-.12*wipe)+.2*arch;
    J.copy(at[B.neck]).applyMatrix4(M[B.chest]);J.y+=.008*min(0,P[u+3]);turn(-P[u+3],yaw*.38,-.22*snug);seat(B.neck,J);
    J.copy(at[B.head]).applyMatrix4(M[B.neck]);J.y+=hum*.0008;
    // Hanging or washing, the head rolls; a happy or sleepy one leans aside.
    turn(-P[u+4],yaw,-.13*hung+.14*look*calm*sin(time*.9)+.1*purr*sin(time*.8+1)+wash*(.16+.16*wipe*stroke)+.05*idle*sin(time*.6)-.16*arch-.3*snug+mime.tilt+rattle(0,.5));if(big!==1)grow(big,big,big);seat(B.head,J);
    turn(.62*max(meow,mime.mouth,.45*mime.tongue)+.1*lick*max(0,stroke));seat(B.jaw,at[B.jaw],B.head);
    // ---- Face
    if(time>blink+.24)blink=time+1.8+3.4*rnd();
    const shut=clamp(1-abs(time-blink-.12)/.1),e=I.eye,tight=max(purr,wash);
    // The kitten shuts them from below: two little arches, she smiles.
    const wink=max(shut*calm*(1-mime.wide),mime.shut),open=mix(mix(P[e]+.1*look-.1*arch+.28*mime.wide,baby?.50:-.06,wink),baby?.50:.34,tight*(1-mime.shut)),under=mix(mix(P[e+1]-.16*look+.12*mime.wide,baby?-.52:.04,wink),baby?-.52:-.36,tight*(1-mime.shut));
    turn(-open);seat(B.lid,at[B.lid],B.head);turn(under);seat(B.low,at[B.low],B.head);
    live.eye.value.set(clamp(yaw*.8+soft.turn*.5,-1,1)*(1-tight),-.35*nose-.2*hung,clamp(P[e+2]+.1*look+.16*nose+(K.glow?.05:0)+.2*mime.wide,.16,baby?.86:.72));
    for(let i=0;i<2;i++){
      const sd=pair[i],tw=flick*(sin(floor(flickAt*7)+i*2)>.1?1:0)*calm,back=P[I.ear]*(1-nose)+.14*nose-.07*go*run;
      turn(back-.12*tw-.12*purr,sd*(-.15*nose+.3*tw),-sd*(P[I.ear+1]+.1*purr+.16*tw+.35*wipe*(i?1:0)*(.5+.5*stroke)+.75*mime.droop)+rattle(-.2,.5));seat(B.ear+i,at[B.ear+i],B.head)
    }
    // ---- Legs
    for(let i=0;i<4;i++){
      const fore=i<2,sd=pair[i%2],o=I.foot+i*5,b=fore?B.fore+i*3:B.hind+(i-2)*4,late=mix(walking[i],racing[i],run);
      const t=(cycle+late)%1,air=clamp((t-duty)/(1-duty)),rise=t<duty?0:sin(PI*air),along=t<duty?1-2*t/duty:-cos(PI*air);
      let x=P[o]+sd*(stance*(fore?.45:1)-.007*go),y=P[o+1]+rise*go*mix(.03,.062,run)*(baby?.85:1),z=P[o+2]+along*swing*go,toe=P[o+3]+go*rise*.75,lean=P[o+4];
      if(fore){
        // The right paw goes up to the mouth and then behind the ear.
        if(i===1&&wash>.001){
          x=mix(x,-.012-.034*wipe,wash);y=mix(y,.232+.012*lick*stroke+wipe*(.075+.03*stroke),wash);z=mix(z,.152-.012*wipe-.02*wipe*stroke,wash);toe=mix(toe,-.5+.5*wipe,wash)
        }
        // A soft pat: first the paw comes up, then it reaches for the other one's nose.
        if(i===1&&box>.001){
          const up=ease(0,.45,box),out=ease(.4,1,box);
          x=mix(x,-.022,up);y=mix(y,.23+.07*out,up);z=mix(z,.15+.13*out,up);toe=mix(toe,-.9-.35*out,up)
        }
        // Both paws round something: a tail, a hand, a hind leg of her own.
        if(grab>.001){x=mix(x,mime.gx+sd*.034,grab);y=mix(y,mime.gy-.03,grab);z=mix(z,mime.gz,grab);toe=mix(toe,-.35,grab)}
        else if(mime.kick>.001){y+=.030*mime.kick*sin(time*17+i*PI);z+=.034*mime.kick*cos(time*17+i*PI)}
        J.copy(at[b]).applyMatrix4(M[B.chest]);J.x+=sd*stance*.45;J.y+=P[I.sh];J.z+=P[I.sh+1]+along*.012*go;
        target.set(x,y+at[b+2].y-lift[0],z);
        // On its way it passes in front of the shoulder, never through it.
        if(i===1&&wash+box>.001)target.z=max(target.z,J.z+.08*min(1,(wash+box)*5));
        const side=reach(J,target,F1,F2,-sd*P[I.elbow],1);limb(b,J,knee,side);limb(b+1,knee,target,side);
        turn(toe,sd*.06);seat(b+2,target);if(i===1)pad.position.copy(target)
      }else{
        const w=sd*P[I.splay];lean+=go*(rise*.35-.35*along*(.6+.4*run))+.12*nose*up;
        toe+=go*max(0,-along)*.25*(t<duty?1:0);
        if(mime.kick>.001){y+=.036*mime.kick*sin(time*19+i*PI);z+=.040*mime.kick*cos(time*19+i*PI)}
        target.set(x,y+at[b+3].y-lift[1],z);
        ankle.set(-sin(lean)*sin(w)*H3+x,target.y+cos(lean)*H3,z-sin(lean)*cos(w)*H3);
        J.copy(at[b]).applyMatrix4(M[B.hips]);J.x+=sd*stance;
        const side=reach(J,ankle,H1,H2,w,-1);limb(b,J,knee,side);limb(b+1,knee,ankle,side);
        // The foot follows the ankle, wherever the leg could reach.
        target.set(ankle.x+sin(lean)*sin(w)*H3,ankle.y-cos(lean)*H3,ankle.z+sin(lean)*cos(w)*H3);
        lat.set(cos(w),0,-sin(w));limb(b+2,ankle,target,lat);
        turn(toe,w);seat(b+3,target)
      }
    }
    // ---- Tail: every link follows the one before it, a little later
    J.copy(at[B.tail]).applyMatrix4(M[B.hips]);
    for(let i=0;i<4;i++)curl[i]+=(P[I.tail+i]-curl[i])*k(7,dt);
    const free=max(up,low*.5,part[STRETCH],hung,arch,leap,zap),happy=look*up*(1-run),e0=mix(curl[0],1.35,happy),e1=mix(curl[1],2.5,happy);
    const ground=-P[I.hang]*.9;tailBeat+=dt*(1.7+wag*5);
    d0.set(0,0,-1);q0.identity();
    for(let i=0;i<links;i++){
      const w=(i+.5)/links,tip=w*w;
      const el=e0+(e1-e0)*w+.1*free*sin(time*1.5-i*.5)*(1-max(arch,zap))+flick*tip*(.55*(1-free)+.2)-go*.25*run*w,
        az=curl[2]+(curl[3]-curl[2])*w**.6-(K.girth-1)*.6*(seated+part[LOAF])*(1-w)+sin(tailBeat-i*.55)*(.13*free+.05+.75*wag*(free*.7+.3))*w+max(arch,zap)*.1*sin(time*31+i)*w;
      dir.set(cos(el)*sin(az),sin(el),-cos(el)*cos(az));
      // Lying on the ground it glides along it.
      const r=ground+.02,y=J.y+dir.y*linkLen;
      if(y<r){dir.y=clamp((r-J.y)/linkLen,-1,.9);const h=hypot(dir.x,dir.z)||1,g=sqrt(max(0,1-dir.y*dir.y))/h;dir.x*=g;dir.z*=g}
      q1.setFromUnitVectors(d0,dir);q0.premultiply(q1);d0.copy(dir);
      R.makeRotationFromQuaternion(q0);seat(B.tail+i,J);J.addScaledVector(dir,linkLen)
    }
    // ---- To the shader
    const out=live.bones.value;
    for(let i=0,o=0;i<count;i++){
      const e=M[i].elements;
      for(let r=0;r<3;r++){out[o++]=e[r];out[o++]=e[4+r];out[o++]=e[8+r];out[o++]=e[12+r]}
    }
    live.body.value.set(max(soft.arch*(1-.3*leap),mime.crest,1.25*zap),ground,.052*mime.tongue);fresh=false;
    for(const n in spots){const [b,p]=spots[n];points[n].position.copy(p).applyMatrix4(M[b]).multiplyScalar(mesh.scale.x)}
    snout.position.copy(tip).applyMatrix4(M[B.head]).multiplyScalar(mesh.scale.x);
    pad.position.multiplyScalar(mesh.scale.x)
  }
  // Where a hand lies on her, see girl-friends.js.
  const skin={crown:[B.head,vec(0,.392,.195)],back:[B.spine,vec(0,.295,-.02)],rump:[B.hips,vec(0,.29,-.13)],nose:[B.head,tip]};
  const spot=(name,out)=>skin[name]?out.copy(skin[name][1]).applyMatrix4(M[skin[name][0]]).multiplyScalar(mesh.scale.x):null;
  update(0,{pose:'sit'});fresh=true;
  // After a jump cut the next update takes the pose at once.
  return {root,nose:snout,paw:pad,points,live,spot,back:.3,update,settle(){fresh=true}}
}
