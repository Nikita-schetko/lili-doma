import * as T from 'three';
import {texture,seed} from '../kit.js';
import {auto,floor} from './grand-kit.js';
import {makeCloth,rig,above,over,heap,backs,backHigh,seatHigh,size} from './grand-cloth.js';

// What one sees of grand-fort.js: the red blanket, the folding chairs, the drawing with the pink
// flower, the thermos and his two socks. All of it is one mesh and one call, the soft shade on the
// ground as well. The net of grand-cloth.js is coarse; a smooth surface is laid through its points.
const {PI,sin,cos,min,max,abs,sqrt,floor:down,hypot}=Math,tau=PI*2;
const mix=(a,b,k)=>a+(b-a)*k,smooth=x=>{x=min(1,max(0,x));return x*x*(3-2*x)};

// ---- Her blanket: red fleece with rows of white deer, hearts and snowflakes. The piece is 1.6 m
// wide and comes back again and again.
const TILE=1.6;
function fleece(light){
  const S=light?512:1024,u=S/1024;
  return texture(S,S,k=>{
    const rnd=seed(24),white='#fbece6',red='#bd1733';k.scale(u,u);k.fillStyle=red;k.fillRect(0,0,1024,1024);
    // Softer and darker clouds, as in anything that has been hugged a lot.
    for(let i=0;i<70;i++){const x=rnd()*1024,y=rnd()*1024,r=40+rnd()*110;for(const a of [-1024,0,1024])for(const b of [-1024,0,1024]){const g=k.createRadialGradient(x+a,y+b,0,x+a,y+b,r);g.addColorStop(0,i%2?'rgba(226,52,78,.13)':'rgba(120,6,28,.12)');g.addColorStop(1,'rgba(180,20,45,0)');k.fillStyle=g;if(x+a+r>0&&x+a-r<1024&&y+b+r>0&&y+b-r<1024)k.fillRect(x+a-r,y+b-r,2*r,2*r)}}
    k.fillStyle=k.strokeStyle=white;k.lineCap=k.lineJoin='round';
    const wavy=(y,w)=>{k.lineWidth=w;k.beginPath();for(let x=-20;x<=1044;x+=16)k.lineTo(x,y+1.2*sin(x*tau/128));k.stroke()};
    const dots=(y,step,r,shift=0)=>{for(let x=shift;x<1024+step;x+=step){k.beginPath();k.arc(x,y,r,0,tau);k.fill()}};
    const teeth=(y,h,step)=>{for(let x=0;x<1024;x+=step){k.beginPath();k.moveTo(x+step*.12,y+h);k.lineTo(x+step*.5,y);k.lineTo(x+step*.88,y+h);k.closePath();k.fill()}};
    const heart=(x,y,s)=>{k.beginPath();k.moveTo(x,y+s*.92);k.bezierCurveTo(x-s*1.45,y-s*.05,x-s*.95,y-s*1.08,x,y-s*.42);k.bezierCurveTo(x+s*.95,y-s*1.08,x+s*1.45,y-s*.05,x,y+s*.92);k.closePath()};
    // Eight long petals like little rhombs, and a ring of dots.
    const flake=(x,y,r)=>{
      k.save();k.translate(x,y);
      for(let i=0;i<8;i++){k.save();k.rotate(i*PI/4);const L=i%2?r*.86:r;k.beginPath();k.moveTo(0,-r*.13);k.lineTo(r*.20,-L*.58);k.lineTo(0,-L);k.lineTo(-r*.20,-L*.58);k.closePath();k.fill();k.restore()}
      k.restore()
    };
    const small=(x,y,r)=>{k.save();k.translate(x,y);k.lineWidth=r*.30;for(let i=0;i<4;i++){k.save();k.rotate(i*PI/4);k.beginPath();k.moveTo(0,-r);k.lineTo(0,r);k.stroke();k.restore()}k.restore()};
    const tree=(x,y,s)=>{for(let i=0;i<3;i++){const w=s*(.26+.17*i),t=y-s+i*s*.52;k.beginPath();k.moveTo(x,t);k.lineTo(x+w,t+s*.62);k.lineTo(x-w,t+s*.62);k.closePath();k.fill()}k.fillRect(x-s*.09,y+s*.6,s*.18,s*.28)};
    // A running deer, 100 high and looking to the right.
    const deer=(x,y,s,way=1)=>{
      k.save();k.translate(x,y);k.scale(s*way,s);k.beginPath();
      k.moveTo(-44,-8);k.bezierCurveTo(-34,-20,-10,-19,10,-17);k.bezierCurveTo(20,-18,25,-31,31,-45);k.bezierCurveTo(35,-54,44,-55,50,-49);k.lineTo(62,-42);k.bezierCurveTo(64,-37,58,-34,50,-35);k.bezierCurveTo(44,-33,42,-24,40,-12);k.bezierCurveTo(39,-1,35,6,29,10);
      k.lineTo(43,24);k.lineTo(55,27);k.lineTo(54,33);k.lineTo(39,31);k.lineTo(21,15);k.lineTo(23,32);k.lineTo(17,47);k.lineTo(10,45);k.lineTo(14,31);k.lineTo(9,13);k.bezierCurveTo(-3,14,-16,12,-25,11);
      k.lineTo(-29,25);k.lineTo(-44,37);k.lineTo(-41,46);k.lineTo(-48,47);k.lineTo(-53,35);k.lineTo(-40,22);k.lineTo(-42,12);k.lineTo(-54,24);k.lineTo(-67,28);k.lineTo(-69,22);k.lineTo(-57,15);k.lineTo(-49,3);k.bezierCurveTo(-52,2,-57,-3,-57,-13);k.lineTo(-50,-13);k.closePath();k.fill();
      k.lineWidth=5;for(const [a,b] of [[-7,0],[5,3]]){k.beginPath();k.moveTo(39+b,-52);k.quadraticCurveTo(30+a,-62,33+a*1.6,-84);k.moveTo(34+a*.9,-65);k.lineTo(23+a*1.4,-73);k.moveTo(33+a*1.3,-74);k.lineTo(43+a*1.4,-85);k.stroke()}
      k.restore()
    };
    // From above to below, the last row runs into the first one.
    teeth(6,20,32);wavy(40,6);
    for(let i=0;i<8;i++){const x=64+i*128;if(i%2){k.lineWidth=6;k.setLineDash([3,12]);heart(x,122,38);k.stroke();k.setLineDash([]);heart(x,122,17);k.fill()}else{heart(x,118,50);k.fill();k.fillStyle=red;heart(x,114,16);k.fill();k.fillStyle=white}}
    wavy(196,9);dots(217,32,5,16);dots(233,32,5);wavy(252,5);
    for(let i=0;i<4;i++){const x=128+i*256;deer(x-26,360,1.10,1);tree(x+100,362,50)}
    wavy(438,5);teeth(450,18,32);wavy(482,9);
    for(let i=0;i<4;i++){flake(128+i*256,574,72);small(i*256,540,17);small(i*256,608,17);k.beginPath();k.arc(i*256,574,8,0,tau);k.fill()}k.beginPath();k.arc(1024,574,8,0,tau);k.fill();small(1024,540,17);small(1024,608,17);
    wavy(664,9);dots(686,32,5,16);wavy(706,5);
    for(let i=0;i<8;i++)small(64+i*128,750,24);dots(750,128,6);
    wavy(792,5);
    for(let i=0;i<4;i++){const x=128+i*256;deer(x+26,890,.94,-1);small(x-104,872,20);small(x-104,920,12)}
    wavy(972,9);dots(996,32,5,16);
    // The nap: a thousand little hairs over red and white alike.
    for(let i=0;i<(light?5000:15000);i++){const x=rnd()*1024,y=rnd()*1024,a=rnd()*tau,l=3+rnd()*6,q=rnd();k.strokeStyle=q<.42?'rgba(150,10,36,.20)':q<.8?'rgba(255,170,170,.13)':'rgba(255,255,255,.12)';k.lineWidth=1.6;k.beginPath();k.moveTo(x,y);k.lineTo(x+cos(a)*l,y+sin(a)*l);k.stroke()}
  })
}
// In the middle of a white heart: whatever needs no pattern looks there.
const BLANK=[64/1024+.0,1-136/1024];

// ---- One mesh for all of it.
const COLS=34,ROWS=34;
export function makeFort({season,lightDevice}){
  const winter=season==='winter',pos=[],nor=[],rgb=[],uv=[],soft=[],index=[],c=new T.Color(),pieces=[];
  const put=(x,y,z,nx,ny,nz,col,a=1,u=BLANK[0],v=BLANK[1],f=0)=>{pos.push(x,y,z);nor.push(nx,ny,nz);rgb.push(col.r,col.g,col.b,a);uv.push(u,v);soft.push(f);return pos.length/3-1};
  // The soft shade first: it is drawn first, and lies under everything.
  const shadeAt=(()=>{const a=pos.length/3,n=16;c.set(winter?0x3a3350:0x3a2a26);put(0,floor+.004,0,0,1,0,c,.62);for(const [r,o] of [[.62,.56],[1,0]])for(let i=0;i<n;i++){const t=tau*i/n,q=1/Math.pow(Math.pow(abs(cos(t)),4)+Math.pow(abs(sin(t)),4),.25);put(cos(t)*q*r,floor+.004,sin(t)*q*r,0,1,0,c,o)}
    for(let i=0;i<n;i++){const j=(i+1)%n;index.push(a,a+1+j,a+1+i, a+1+i,a+1+j,a+1+n+i, a+1+j,a+1+n+j,a+1+n+i)}return a})(),shadeN=33;
  const clothAt=pos.length/3,W=COLS+1;c.setRGB(1,1,1);
  for(let i=0;i<=COLS;i++)for(let j=0;j<=ROWS;j++)put(0,-3,0,0,1,0,c,1,-(i/COLS)*size.w/TILE,-(j/ROWS)*size.d/TILE,1);
  for(let i=0;i<COLS;i++)for(let j=0;j<ROWS;j++){const a=clothAt+i*W+j,b=a+1,e=a+W;if((i+j)%2)index.push(a,e,b,b,e,e+1);else index.push(a,e,e+1,a,e+1,b)}
  // Everything else is a piece: made once, then only moved.
  const piece=f=>{
    const from=pos.length/3;f();const to=pos.length/3,p0=new Float32Array(pos.slice(from*3,to*3)),n0=new Float32Array(nor.slice(from*3,to*3)),q={from,to,p0,n0,key:'',on:false};
    pieces.push(q);return q
  };
  const wood=0xd9a566,dark=0xb98249,canvas=0x3e8f93,canvas2=0xf3e3c3;
  const slab=(x0,x1,y0,y1,z0,z1,color,o={})=>{
    // A box, `o.lean` moves its upper end ahead, `o.tint` is another colour for the top.
    const L=o.lean||0,V=[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[x0,y1,z0+L],[x1,y1,z0+L],[x1,y1,z1+L],[x0,y1,z1+L]];
    for(const [f,n] of [[[4,7,6,5],[0,1,0]],[[0,1,2,3],[0,-1,0]],[[3,2,6,7],[0,0,1]],[[1,0,4,5],[0,0,-1]],[[2,1,5,6],[1,0,0]],[[0,3,7,4],[-1,0,0]]]){
      if(o.skip&&o.skip.indexOf(n.join())>=0)continue;
      c.set(n[1]===1&&o.tint?o.tint:color);const s=n[1]<0?.62:n[1]>0?1.06:n[2]?1:.86;c.multiplyScalar(s);const q=f.map(i=>put(...V[i],...n,c));index.push(q[0],q[1],q[2],q[0],q[2],q[3])
    }
  };
  // A folding chair, 46 cm wide; +z is where one looks who sits on it.
  const chair=()=>piece(()=>{
    for(const s of [-1,1]){
      slab(s*.21-.016,s*.21+.016,0,backHigh-.075,-.20,-.168,wood,{lean:-.045,skip:['0,-1,0']});
      slab(s*.175-.014,s*.175+.014,0,seatHigh-.06,.19,.222,dark,{lean:-.12,skip:['0,-1,0','0,1,0']})
    }
    slab(-.20,.20,seatHigh-.075,seatHigh-.05,-.20,.20,canvas,{tint:canvas});slab(-.19,.19,seatHigh-.0485,seatHigh-.048,-.10,.0,canvas2,{skip:['0,-1,0','0,0,1','0,0,-1','1,0,0','-1,0,0']});
    slab(-.20,.20,.66,backHigh-.10,-.235,-.222,canvas);slab(-.20,.20,.75,.80,-.222,-.2205,canvas2,{skip:['0,0,-1','0,1,0','0,-1,0','1,0,0','-1,0,0']});
    slab(-.21,.21,.15,.175,.205,.225,dark,{lean:-.01,skip:['0,-1,0']})
  });
  const chairs=[chair(),chair(),chair()];
  // Drawn by her: a flower with a stalk, two leaves, a sun. Wax crayon, every line a little wild.
  const drawing=piece(()=>{
    const H=.30,B=.23,line=(p,w,color,z=.004)=>{
      c.set(color);let l=null;
      for(let i=0;i<p.length;i++){const a=p[max(0,i-1)],b=p[min(p.length-1,i+1)],x=b[0]-a[0],y=b[1]-a[1],d=hypot(x,y)||1,k=w*(.8+.35*sin(i*2.3)),q=[put(p[i][0]-y/d*k,p[i][1]+x/d*k,z,0,0,1,c),put(p[i][0]+y/d*k,p[i][1]-x/d*k,z,0,0,1,c)];if(l)index.push(l[0],l[1],q[1],l[0],q[1],q[0]);l=q}
    };
    c.set(0xfffdf6);const q=[[-B/2,-H],[B/2,-H+.006],[B/2-.004,0],[-B/2+.003,-.004]].map(([x,y])=>put(x,y,0,0,0,1,c));index.push(q[0],q[1],q[2],q[0],q[2],q[3]);
    line([[0,-.135],[.006,-.18],[-.004,-.225],[.004,-.268]],.0045,0x58a63f);line([[.004,-.235],[.04,-.205],[.052,-.212]],.006,0x58a63f);line([[-.002,-.225],[-.036,-.20],[-.050,-.205]],.006,0x6bb84c);
    const petal=[];for(let i=0;i<=30;i++){const t=tau*i/30,r=.030+.026*abs(sin(t*2.5+.3));petal.push([cos(t)*r+.001,sin(t)*r-.098])}
    line(petal,.0085,0xf0569a);line(petal.filter((p,i)=>i%2===0).map(([x,y])=>[x*.62+.002,(y+.098)*.62-.098]),.0085,0xff86b8,.005);line([[-.010,-.098],[.010,-.094],[-.004,-.104],[.008,-.102]],.0055,0xffc531,.006);
    line([[-.085,-.045],[-.068,-.028],[-.060,-.048],[-.078,-.056],[-.086,-.042]],.006,0xffc531);
    // The peg it hangs on
    slab(-.010,.010,-.022,.026,-.006,.016,0xf2c14e)
  });
  // His thermos, blue with a silver cup.
  const thermos=piece(()=>{
    const n=9,ring=(y,r,color,k=1)=>{c.set(color).multiplyScalar(k);const a=pos.length/3;for(let i=0;i<=n;i++){const t=tau*i/n;put(cos(t)*r,y,sin(t)*r,cos(t),0,sin(t),c)}return a};
    const wall=(a,b)=>{for(let i=0;i<n;i++)index.push(a+i,b+i,a+i+1,a+i+1,b+i,b+i+1)};
    const rows=[[0,.034,0x3d6ea8],[.012,.040,0x3d6ea8],[.150,.040,0x4a80bd],[.152,.041,0xd9dee4],[.165,.041,0xeef1f4],[.176,.030,0xd9dee4],[.196,.028,0xd9dee4],[.196,.022,0x2a2c33]].map(r=>ring(...r));for(let i=0;i+1<rows.length;i++)wall(rows[i],rows[i+1]);
    c.set(0x15161a);const m=put(0,.186,0,0,1,0,c),l=rows[rows.length-1];for(let i=0;i<n;i++)index.push(m,l+i+1,l+i)
  });
  const geo=new T.BufferGeometry(),P=new T.BufferAttribute(new Float32Array(pos),3),N=new T.BufferAttribute(new Float32Array(nor),3),C=new T.BufferAttribute(new Float32Array(rgb),4);
  for(const a of [P,N,C])a.setUsage(T.DynamicDrawUsage);geo.setAttribute('position',P);geo.setAttribute('normal',N);geo.setAttribute('color',C);geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(uv),2));geo.setAttribute('fleece',new T.BufferAttribute(new Float32Array(soft),1));geo.setIndex(index);
  const map=fleece(lightDevice);map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=lightDevice?2:8;
  const material=new T.MeshLambertMaterial({map,vertexColors:true,transparent:true,side:T.DoubleSide});material.forceSinglePass=true;
  material.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float fleece;varying float vFleece;').replace('#include <begin_vertex>','#include <begin_vertex>\nvFleece=fleece;');
    // Fleece: every edge against the light is a little brighter, and in here the day shines through red.
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vFleece;').replace('#include <opaque_fragment>',`if(vFleece>.5){
      float edge=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));
      if(gl_FrontFacing)outgoingLight+=diffuseColor.rgb*(.55*edge*edge*edge)+vec3(.05,.012,.014)*edge*edge;
      else outgoingLight=outgoingLight*.36+diffuseColor.rgb*vec3(.46,.24,.20)+vec3(.10,.012,.012);
    }
    #include <opaque_fragment>`)
  };
  const mesh=new T.Mesh(geo,material);mesh.name='Fort';mesh.castShadow=false;mesh.receiveShadow=false;mesh.frustumCulled=false;mesh.renderOrder=-2;mesh.userData.keep=true;mesh.visible=false;mesh.position.set(auto.x,0,auto.z);mesh.rotation.y=auto.ry;

  // ---- The smooth surface: four points of the net at each place, along both ways, one after the other.
  const lanes=(cells,n)=>{
    const at=new Uint16Array((cells+1)*4),w=new Float32Array((cells+1)*4),d=new Float32Array((cells+1)*4);
    for(let i=0;i<=cells;i++){
      const t=min(n-1-1e-5,i/cells*(n-1)),k=down(t),f=t-k,g=1-f,b=[g*g*g/6,(3*f*f*f-6*f*f+4)/6,(-3*f*f*f+3*f*f+3*f+1)/6,f*f*f/6],e=[-.5*g*g,1.5*f*f-2*f,-1.5*f*f+f+.5,.5*f*f],q=[k-1,k,k+1,k+2];
      // Beyond the hem the net goes straight on.
      for(const l of [b,e]){if(q[0]<0){l[1]+=2*l[0];l[2]-=l[0];l[0]=0}if(q[3]>n-1){l[2]+=2*l[3];l[1]-=l[3];l[3]=0}}
      for(let r=0;r<4;r++){at[i*4+r]=min(n-1,max(0,q[r]));w[i*4+r]=b[r];d[i*4+r]=e[r]}
    }
    return {at,w,d}
  };
  const cn=size.n,cm=size.m,U=lanes(COLS,cn),V=lanes(ROWS,cm),half=new Float32Array(W*cm*3),halfD=new Float32Array(W*cm*3);
  function skin(p){
    for(let i=0;i<=COLS;i++)for(let j=0;j<cm;j++){
      const o=(i*cm+j)*3;let x=0,y=0,z=0,a=0,b=0,e=0;
      for(let r=i*4;r<i*4+4;r++){const k=(U.at[r]*cm+j)*3,w=U.w[r],d=U.d[r];x+=p[k]*w;y+=p[k+1]*w;z+=p[k+2]*w;a+=p[k]*d;b+=p[k+1]*d;e+=p[k+2]*d}
      half[o]=x;half[o+1]=y;half[o+2]=z;halfD[o]=a;halfD[o+1]=b;halfD[o+2]=e
    }
    const A=P.array,B=N.array;
    for(let i=0;i<=COLS;i++)for(let j=0;j<=ROWS;j++){
      const o=(clothAt+i*W+j)*3;let x=0,y=0,z=0,a=0,b=0,e=0,f=0,g=0,h=0;
      for(let r=j*4;r<j*4+4;r++){const k=(i*cm+V.at[r])*3,w=V.w[r],d=V.d[r];x+=half[k]*w;y+=half[k+1]*w;z+=half[k+2]*w;a+=halfD[k]*w;b+=halfD[k+1]*w;e+=halfD[k+2]*w;f+=half[k]*d;g+=half[k+1]*d;h+=half[k+2]*d}
      A[o]=x;A[o+1]=y;A[o+2]=z;const u=b*h-e*g,v=e*f-a*h,q=a*g-b*f,l=sqrt(u*u+v*v+q*q)||1;B[o]=u/l;B[o+1]=v/l;B[o+2]=q/l
    }
    // Deep in a fold it is darker, on the crest of it lighter.
    const D=C.array;
    for(let i=0;i<=COLS;i++)for(let j=0;j<=ROWS;j++){
      const n=clothAt+i*W+j,o=n*3,l=(clothAt+max(0,i-2)*W+j)*3,r=(clothAt+min(COLS,i+2)*W+j)*3,d=(clothAt+i*W+max(0,j-2))*3,u=(clothAt+i*W+min(ROWS,j+2))*3;
      const deep=((A[l]+A[r]+A[d]+A[u]-4*A[o])*B[o]+(A[l+1]+A[r+1]+A[d+1]+A[u+1]-4*A[o+1])*B[o+1]+(A[l+2]+A[r+2]+A[d+2]+A[u+2]-4*A[o+2])*B[o+2]);
      const k=max(.58,min(1.12,1-deep*1.9))*mix(.80,1,smooth(A[o+1]/.45));D[n*4]=D[n*4+1]=D[n*4+2]=k
    }
  }
  const v=new T.Vector3(),m=new T.Matrix4(),hidden=new T.Matrix4().makeScale(0,0,0).setPosition(0,-2,0);
  let touched=true;
  function set(q,matrix,key){
    if(key!==undefined&&key===q.key)return;q.key=key===undefined?'':key;touched=true;const A=P.array,B=N.array;
    for(let i=0,k=0,o=q.from*3;o<q.to*3;i++,k+=3,o+=3){v.set(q.p0[k],q.p0[k+1],q.p0[k+2]).applyMatrix4(matrix);A[o]=v.x;A[o+1]=v.y;A[o+2]=v.z;v.set(q.n0[k],q.n0[k+1],q.n0[k+2]).transformDirection(matrix);B[o]=v.x;B[o+1]=v.y;B[o+2]=v.z}
  }
  const hide=q=>set(q,hidden,'gone');for(const q of pieces)hide(q);
  function shade(x,z,rx,rz,a){
    const A=P.array,D=C.array;for(let i=0;i<shadeN;i++){const o=shadeAt+i,ring=i===0?0:i<17?.62:1,t=tau*((i-1)%16)/16,q=i?1/Math.pow(Math.pow(abs(cos(t)),4)+Math.pow(abs(sin(t)),4),.25):0;A[o*3]=x+(i?cos(t)*q*ring*rx:0);A[o*3+2]=z+(i?sin(t)*q*ring*rz:0);D[o*4+3]=i===0?.62*a:i<17?.56*a:0}touched=true
  }
  // Where a point of the blanket is and which way it looks: u and v from 0 to 1.
  const right=new T.Vector3(),up=new T.Vector3(),out=new T.Vector3();
  function hang(q,u,w){
    const i=Math.round(u*COLS),j=Math.round(w*ROWS),o=(clothAt+i*W+j)*3,A=P.array,l=(clothAt+max(0,i-2)*W+j)*3,r=(clothAt+min(COLS,i+2)*W+j)*3,d=(clothAt+i*W+min(ROWS,j+3))*3;
    // A sheet of paper hangs down, and leans with the cloth behind it.
    right.set(A[l]-A[r],(A[l+1]-A[r+1])*.5,A[l+2]-A[r+2]).normalize();up.set((A[o]-A[d])*.7,abs(A[o+1]-A[d+1])+.05,(A[o+2]-A[d+2])*.7);up.addScaledVector(right,-up.dot(right)).normalize();out.crossVectors(right,up);
    m.makeBasis(right,up,out).setPosition(A[o]+out.x*.10,A[o+1]+out.y*.10,A[o+2]+out.z*.10);set(q,m)
  }
  return {mesh,material,map,skin,set,hide,hang,shade,chairs,drawing,thermos,triangles:index.length/3,
    flush(){if(!touched)return;touched=false;P.needsUpdate=N.needsUpdate=C.needsUpdate=true},touch(){touched=true},
    dispose(){geo.dispose();material.dispose();map.dispose()}}
}

// ---- What the blanket does: the numbers of `film` in grand-fort.js become hands, air and threads.
const under={girl:[['crown',.19,-.13],['chest',.19,0],['back',.17,0],['knee',.12,0]],dog:[['crown',.17,-.12],['back',.19,.0],['tail',.10,0],['nose',.09,0]],cat:[['crown',.13,-.08],['back',.14,0]],red:[['crown',.13,-.08],['back',.14,0]]};
// How high over the crown the hem lies, how far ahead, how wide it falls beside the face, how deep.
const folds=[[0,0,0,.9],[1,.02,-.12,.7],[2,-.10,-.24,.6],[3,-.26,-.30,.5]];
// Under the chin: how thick the head is, how deep its middle lies below the crown, how wide the shoulders.
const chins={gramps:[.23,.23,.22],girl:[.21,.20,.19],dog:[.20,.17,.20],cat:[.15,.10,.14],red:[.15,.10,.14]};
const hood={girl:[.08,.09,.20,.12],dog:[.08,.0,.20,.12],cat:[.07,.0,.15,.07],red:[.07,.0,.15,.07]};
export function fortParts({season,lightDevice,folk,car,point,models}){
  const winter=season==='winter';
  const body=makeFort({season,lightDevice}),cloth=makeCloth({roof:(x,z)=>car.roof(x,z)}),{mesh}=body,voices={girl:0,dog:1,cat:2,red:3};
  if(lightDevice)cloth.most=2;
  const v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),q=new T.Quaternion(),q2=new T.Quaternion(),one=new T.Vector3(1,1,1),m=new T.Matrix4(),e=new T.Euler(),low=new T.Vector3(),hand={gl:new T.Vector3(),gr:new T.Vector3(),pl:new T.Vector3(),pr:new T.Vector3()};
  let laid=false,up=0,homing=0,shown=false,age=0,flung=false,dropped=false,tilt=0,lastUnder=0;const heads={girl:new T.Vector3(),dog:new T.Vector3(),cat:new T.Vector3(),red:new T.Vector3(),gramps:new T.Vector3()};
  // From the yard into the space of the car.
  const local=p=>{const x=p.x-auto.x,z=p.z-auto.z;p.x=-z;p.z=x;return p};
  const hero=h=>h==='red'?models.red():models[h];
  const palms=()=>{local(folk.gran.hand.l.getWorldPosition(hand.gl));local(folk.gran.hand.r.getWorldPosition(hand.gr));local(folk.gramps.hand.l.getWorldPosition(hand.pl));local(folk.gramps.hand.r.getWorldPosition(hand.pr))};
  // Rolled up on her arm: a soft thick roll between her two hands.
  function roll(u,w,o){
    const t=w*tau*3.2,r=.035+.085*w+.008*sin(u*40+w*9),x=(u-.5)*.62+.012*sin(w*50),s=hand.gl.x-hand.gr.x,z=hand.gl.z-hand.gr.z,l=hypot(s,z)||1,ax=s/l,az=z/l,c=cos(t)*r;
    o.x=(hand.gl.x+hand.gr.x)/2+ax*x-az*c;o.z=(hand.gl.z+hand.gr.z)/2+az*x+ax*c;o.y=(hand.gl.y+hand.gr.y)/2+.10+sin(t)*r;return o
  }
  // Folded under his left arm: the backs ahead, the seats to the outside, one behind the other, and they swing as he walks.
  const leaning=new T.Quaternion().setFromEuler(new T.Euler(0,-PI/2,0)).multiply(new T.Quaternion().setFromEuler(new T.Euler(-.10,0,0))),armful=new T.Quaternion(),under1=new T.Vector3(),stack=[1,2,0];
  function carried(i,left){
    const r=folk.gramps.root;point(folk.gramps,'shoulder',1,under1);a.setFromMatrixPosition(r.matrixWorld);
    // His own directions, seen from the car.
    const h=r.rotation.y-auto.ry,n=min(stack[i],left-1),out1=.115+.062*n;
    armful.setFromEuler(e.set(0,h+PI/2,0,'YXZ'));armful.multiply(q2.setFromEuler(e.set(0,0,PI/2-.16,'XYZ')));
    local(under1);v.set(under1.x+cos(h)*out1-sin(h)*.46,under1.y-.33,under1.z-sin(h)*out1-cos(h)*.46)
  }
  function chairs(f){
    for(let i=0;i<3;i++){
      const k=f.chairs[i],c=body.chairs[i];if(!(k>.004||f.carry>0)){body.hide(c);continue}
      const own=i===2,x=own?-3.0:backs[i].x-.225,z=own?.83:(backs[i].z0+backs[i].z1)/2,ry=own?-.10:-PI/2,fall=own?0:tilt;
      e.set(0,ry,0,'YXZ');q.setFromEuler(e);if(fall)q.multiply(q2.setFromEuler(e.set(1.46*fall,0,0)));const y=floor+.03*fall;
      if(k<1){
        // From under his arm up on its legs, and there it unfolds: clack.
        carried(i,max(1,f.carry));if(i===2&&f.lean>0){const w=smooth(f.lean);v.lerp(low.set(-1.05,floor+.01,.80),w);armful.slerp(leaning,w)}const s=smooth(k/.8),land=k>.8?.02*sin((k-.8)*15.7):0;q2.copy(q);q.copy(armful).slerp(q2,s);
        one.set(1,1,mix(.10,1,smooth((k-.45)/.5)));m.compose(v.set(mix(v.x,x,s),mix(v.y,y,s)+.16*sin(PI*s)+land,mix(v.z,z,s)),q,one);one.set(1,1,1);body.set(c,m)
      }else{m.compose(v.set(x,y,z),q,one);body.set(c,m,fall===0||fall===1?'at'+fall:undefined)}
    }
  }
  // On the ground it is only drawn together, up and down it goes as it likes.
  const flatly=(u,w,o)=>{heap(u,w,o);cloth.get(Math.round(u*(size.n-1)),Math.round(w*(size.m-1)),low);o.y=low.y;return o};
  // The hem lies on somebody's hair like a red hood, and the face looks out below it.
  const cols={girl:-1,dog:-1,cat:-1,red:-1,gramps:-1};
  function nearest(h,j){if(cols[h]>=0)return;let best=9;for(let i=1;i<size.n-1;i++){cloth.get(i,j,low);const d=abs(low.x-heads[h].x);if(d<best){best=d;cols[h]=i}}}
  // Who gets which thread of the hem: between a cat's chin and a girl's there has to be cloth enough.
  let shared=false;const line=[];
  function share(f){
    shared=true;line.length=0;for(const h in cols){cols[h]=-1;if(f.under[h]>.02)line.push(h)}line.sort((a,b)=>heads[b].x-heads[a].x);if(!line.length)return;
    const need=i=>{const a=line[i],b=line[i+1],u=heads[a],w=heads[b];return Math.max(2,Math.ceil(hypot(hypot(u.x-w.x,u.y-chins[a][1]-w.y+chins[b][1]),u.z-w.z)/.140))};
    let all=0;for(let i=0;i+1<line.length;i++)all+=need(i);
    let mid=0;for(const h of line)mid+=heads[h].x/line.length;let best=9,at=11;for(let i=0;i<size.n;i++){cloth.get(i,0,low);const d=abs(low.x-mid);if(d<best){best=d;at=i}}
    let i0=max(2,min(size.n-3-all,Math.round(at-all/2)));line.forEach((h,i)=>{cols[h]=min(size.n-2,i0);if(i+1<line.length)i0+=need(i)})
  }
  // As in bed: the other hem slides from behind over the hair and the nose down to the chin.
  function tucked(h,w){
    if(cols[h]<0)return;const c=heads[h],[r,deep,side]=chins[h],s=smooth(w);
    for(let e=-1;e<2;e++)for(let n=0;n<3;n++){
      // Until it is his turn the hem waits behind his head.
      // Round the head, and once it has passed the chin straight down before the chest, never into the throat.
      const t=mix(-.9,1.95,s)+n*.52,q=r+.02+(n?.02:0),a=min(t,1.9),b=t-a;
      cloth.pin(cols[h]+e,n,c.x-e*side,c.y-deep+cos(a)*q-b*.24-(e?.03:0),c.z+sin(a)*q+b*.07-(e?.05:0),min(1,.4+w*3)*(n?.45+.3*s:.8)*(e?.7:1))
    }
  }
  function hooded(h,w,shake){
    const c=heads[h],j=size.m-1,g=shake*.02*sin(age*25+c.x*9),[up,on,side,fall]=hood[h];nearest(h,j);
    // What is too long goes behind her back in a fold, or it would hang before her eyes.
    for(let e=-1;e<2;e++)for(const [n,y,z,k] of folds)cloth.pin(cols[h]+e,j-n,c.x-e*side,c.y+up+y-(e?fall:0)+g,c.z+on+z-(e?.03:0),w*k*(e?.7:1))
  }
  // The hem that he lifts with his right hand to go in below it: `up` how high it is by now.
  let held=-1;
  function hem(k,up){
    if(!(k>.02)){held=-1;return}
    const j=size.m-1,y=mix(.60,1.30,up);if(held<0){let best=9;for(let i=3;i<size.n-6;i++){cloth.get(i,j,low);const d=hypot(low.x+1.72,(low.y-.62)*.5);if(d<best){best=d;held=i}}}
    // Not only the hem: the roof behind it comes up as well, or his head would go through it.
    for(let e=-4;e<=4;e++)for(let n=0;n<7;n++){const b=n/6;cloth.pin(held+e,j-n,-1.74-e*.135,mix(.60+n*.08,1.30,up)+.03-.011*e*e+.06*sin(PI*b),.07-n*.135-.03*abs(e),k*(n?.6-.38*b:.95)*(n?up:1)*(1-abs(e)*.11))}
  }
  // The front hem lies across his shins, the knee in `a`, the sole in `v`: two socks look out below it.
  const legs={l:-1,r:-1};
  function shin(n,k){
    const h=n<0?'l':'r',j=size.m-1;if(legs[h]<0){let best=9;for(let i=1;i<size.n-1;i++){cloth.get(i,j,low);const d=abs(low.x-v.x);if(d<best){best=d;legs[h]=i}}}
    const x=mix(a.x,v.x,.66),y=mix(a.y,v.y,.66),z=mix(a.z,v.z,.66);
    for(let e=-1;e<2;e++)for(let i=0;i<2;i++)cloth.pin(legs[h]+e,j-i,x-e*.11,y+(e?.045:.10)+i*.05,z-i*.10,(e?.5:.8)*k)
  }
  return {root:mesh,cloth,body,
    update(dt,t,act,game,walk){
      const f=act&&act.film;if(!f)return;
      const any=f.on||f.chairs[0]>0||f.carry>0;mesh.visible=any;if(!any){laid=false;up=0;shown=false;return}
      palms();age+=dt;tilt+=(f.flat-tilt)*min(1,dt*9);if(abs(tilt-f.flat)<.004)tilt=f.flat;chairs(f);cloth.chairs=1-tilt;
      if(f.on&&!laid){
        laid=true;up=f.up;
        if(f.roll>.5)cloth.lay(roll);
        // It hangs already: whoever comes later finds it so.
        else{cloth.lay(above);cloth.settle(lightDevice?1.6:3,c=>rig(c,1,f.tied));up=1;body.skin(cloth.p);body.touch()}
      }
      let calm=true;
      if(f.on){
        const w=cloth.wind;w.x=w.y=w.z=0;cloth.limp=f.roll;cloth.drag=4.6;
        if(f.roll>0){cloth.guide(roll,f.roll>=1?.6:.12*f.roll);calm=false}
        else if(f.fly>0){cloth.guide(above,.05*f.fly);calm=false}
        else if(f.over>0){cloth.guide(over,.16*f.over);calm=false}
        else if(f.drop>0){cloth.guide(flatly,.05*f.drop);calm=false}
        // Four hands at the hem; between them hangs all of it, deer and hearts upright.
        if(f.held>0){
          calm=false;const k=f.held;
          for(let i=0;i<4;i++){const s=i/3;a.lerpVectors(hand.gl,hand.gr,s);cloth.pin(20-i,0,a.x+.0,a.y+.02-.012*i,a.z,k);b.lerpVectors(hand.pr,hand.pl,s);cloth.pin(2+i,0,b.x,b.y+.02-.012*i,b.z,k)}
        }
        if(f.toss>0&&!flung&&!f.drop){flung=true;cloth.push((u,z,o)=>{o.y=3.4*(1-.5*z);o.z=-3.6*(1-.55*z);o.x=0})}if(!(f.toss>0))flung=false;
        // He throws it off from below: it flies over everybody, and then it falls.
        if(f.over>0&&!dropped){dropped=true;cloth.push((u,z,o)=>{o.y=2.6*z+.8*sin(PI*u);o.z=2.4*z;o.x=0})}if(!(f.over>0))dropped=false;
        if(f.gust>0){w.y=1.6*f.gust;w.z=-1.2*f.gust;calm=false}
        if(f.lift>0&&!f.fly&&f.up<.5&&!f.drop){w.y=1.2*f.lift;calm=false}
        // Broken off somewhere in the air: up it goes once more, and then it hangs.
        if(f.up>=1&&!f.held&&!f.fly&&up<1){cloth.get(0,11,v);cloth.get(16,11,low);if(up<.05&&(abs(v.x)>.5||v.y<1||low.y<.5))homing=.9;up=homing>0?0:min(1,up+dt*1.6)}else up=f.up;
        if(homing>0){homing-=dt;cloth.guide(above,.09);calm=false}
        if(up>0){rig(cloth,up,f.tied,f.shut||0,f.open);if(up<1||f.tied>0&&f.tied<1||f.open>0)calm=false}hem(f.hem,f.lift1);if(f.hem>.02)calm=false;
        // Whoever is below it holds it up.
        let count=0;
        for(const h in under){
          const k=f.under[h];if(!(k>.02))continue;const M=hero(h);if(!M||!M.root.visible||!M.points)continue;count++;calm=false;const out1=f.out[h]||0,peep=f.peep[h]||0;
          for(const [part,r,y] of under[h]){
            // Once her face is out, the hem lies below her chin.
            if(part==='nose'&&(out1>.3||peep>.3||!f.drop&&!f.tuck))continue;
            const s=M.points[part];if(!s)continue;(Array.isArray(s)?s[0]:s).getWorldPosition(v);local(v);if(part==='crown')heads[h].copy(v);v.y+=y;
            const giggle=(f.shake||0)*.03*sin(age*27+voices[h]*2+y*9);
            cloth.ball(v.x+giggle,v.y+giggle,v.z+(f.drop&&part==='chest'?.05:0),r*(.55+.45*k)*(f.drop&&part==='chest'?1.2:1))
          }
          // A cat sits upright below it: the white chest under the chin as well, and the snout until the face is out.
          if(f.drop&&(h==='cat'||h==='red')){const c=heads[h];cloth.ball(c.x,c.y-.25,c.z-.01,.155*k);if(out1<.4)cloth.ball(c.x,c.y-.09,c.z+.05,.165*k)}
          // She sits on the ground with her legs out: knees, shins and feet below the blanket.
          if(f.sits>.02&&h==='girl'){const p=M.root.position,o=M.root.rotation.y;for(const n of [-.125,.125])for(const [z,y,r] of [[.20,.21,.165],[.35,.14,.15],[.49,.09,.165],[.58,.17,.125]]){v.set(p.x+sin(o)*z+cos(o)*n,p.y+y,p.z+cos(o)*z-sin(o)*n);local(v);cloth.ball(v.x,v.y,v.z,r*f.sits)}}
          // The hem lies on her hair like a red hood, and the face looks out below it.
          if(out1>.03||f.tuck)tucked(h,out1);else if(peep>.03)hooded(h,peep,f.shake||0);else if(!shared)cols[h]=-1;
        }
        if(!(f.under.gramps>.02))legs.l=legs.r=-1;else{
          const k=f.under.gramps,o=f.out.gramps||0;count++;if(k<1||f.shin<1||f.shake>.03||f.drop||f.fly||o>.03||game.run())calm=false;const j=(f.shake||0)*.035*sin(age*23);
          point(folk.gramps,'crown',1,v);local(v);heads.gramps.copy(v);cloth.ball(v.x+j,v.y-(winter?.11:.16)+j,v.z,winter?.235:.21,f.drop||f.fly?0:.45);
          for(const n of [-1,1]){point(folk.gramps,'shoulder',n,v);local(v);cloth.ball(v.x,v.y-.06,v.z,.15*k);point(folk.gramps,'knee',n,v);local(v);cloth.ball(v.x+j*n,v.y-.02,v.z,(f.drop?.185:.15)*k);a.copy(v);point(folk.gramps,'sole',n,v);local(v);if(f.drop)cloth.ball(v.x,v.y+.02,v.z-.04,.13*k);else if(f.shin>.02)shin(n,f.shin);else legs.l=legs.r=-1;cloth.ball((v.x+a.x)/2,(v.y+a.y)/2+.02,(v.z+a.z)/2,(f.drop?.165:.13)*k)}
          point(folk.gramps,'belly',1,v);local(v);cloth.ball(v.x,v.y,v.z-.08,.2*k);
          if(f.drop){for(const n of [-1,1]){point(folk.gramps,'hand',n,v);local(v);cloth.ball(v.x,v.y,v.z,.13)}point(folk.gramps,'chest',1,v);local(v);cloth.ball(v.x,v.y,v.z-.03,.21)}
          if(o>.03||f.tuck)tucked('gramps',o);else if(!shared)cols.gramps=-1;
        }
        if(f.tuck){if(!shared)share(f)}else if(shared&&!(f.out.gramps>.03))shared=false;
        // It flies over the two and round them, never through their faces.
        if(f.held>0||f.fly>0||f.lift>0||f.over>0)for(const g of ['gran','gramps']){point(folk[g],'crown',1,v);local(v);cloth.ball(v.x,v.y-.15,v.z,.24);point(folk[g],'chest',1,v);local(v);cloth.ball(v.x,v.y,v.z-.0,.24);point(folk[g],'belly',1,v);local(v);cloth.ball(v.x,v.y,v.z-.0,.24)}
        if(count!==lastUnder){lastUnder=count;cloth.stir()}
        if(f.jump>.9&&!shown){shown=true;if(!f.drop)cloth.push((u,z,o)=>{o.y=1.5*sin(PI*u)*z;o.z=.5*z;o.x=0})}else if(!(f.jump>.5))shown=false;
        // A breath of wind now and then, only for the hem.
        if(calm&&!lightDevice&&t%9<.6&&cloth.asleep){cloth.stir()}if(t%9<1.2&&!count&&up>=1)w.z=-.7*sin(PI*(t%9)/1.2);
        if(cloth.update(min(dt,.05),calm)||!body.drawn){body.drawn=true;body.skin(cloth.p);body.touch();if(f.drawing>.02)body.hang(body.drawing,.545,.72)}
        if(!(f.drawing>.02))body.hide(body.drawing);
      }
      if(f.thermos>.02){folk.gramps.hand.r.matrixWorld.decompose(v,q,one);local(v);q2.setFromAxisAngle(a.set(0,1,0),-auto.ry);q.premultiply(q2);const s=min(1,f.thermos*1.4);one.set(s,s,s);m.compose(v,q,one);m.multiply(m2.makeRotationX(-PI/2).setPosition(0,-.02,.16));one.set(1,1,1);body.set(body.thermos,m)}else body.hide(body.thermos);
      const s=f.on?max(up,f.drop?1:0):0;body.shade(f.drop?-1.95:-1.75,f.drop?-.2:-.72,f.drop?1.45:1.30,f.drop?1.15:.98,s);
      body.flush()
    },
    event(what,d,{play,hearts,burst,meow}){
      switch(what){
        case 'ah':play('grand-ah',d,1);break;
        case 'clack':play('fort-clack',d,.8);break;
        case 'rustle':play('fluff',d,.8);break;
        case 'flap':play('fort-flap',d,.9);break;
        case 'whoosh':play('fort-whoosh',d,1);break;
        case 'flump':play('fort-flump',d,1);burst('puffs',d.x,.1,d.z);break;
        case 'peg':play('fort-clack',d,.35);break;
        case 'giggles':play('giggle',d,.55,{voice:0});play('fluff',d,.3);break;
        case 'giggle':if(d.h==='girl')play('giggle',d,.9,{voice:0});else if(d.h==='dog'){play('whine',d,.5);play('fluff',d,.4)}else{play('giggle',d,.35,{voice:1});play('purr',d,.6)}break;
        case 'pat':play('snow-pat',d,.4);break;
        case 'pop':play('plop',d,.5);break;
        case 'hm':play('grand-start',d,.5);break;
        case 'boo':if(d.h==='girl')play('giggle',d,1,{voice:0});else if(d.h==='dog')play('yip',d,1);else meow(d.h);play('fort-boo',d,1);play('grand-start',d,.9);burst('stars',d.x,1.1,d.z);break;
        case 'plump':play('boing',d,.5);play('oof',d,.5);break;
        case 'ho':play('grand-ho',d,1);if(d.all)play('grand-ha',d,.6);break;
        case 'tickle':play('giggle',d,.8,{voice:0});play('grand-ho',d,.7);break;
        case 'lick':play('slurp',d,.7,{voice:1});play('grand-ho',d,.7);break;
        case 'out':if(d.h==='girl'||d.h==='gramps')play(d.h==='girl'?'giggle':'oof',d,.7,{voice:0});else if(d.h==='dog')play('yip',d,.7);else meow(d.h);play('fluff',d,.4);break;
        case 'love':hearts(d.x,d.y,d.z);break;
        case 'joy':if(d.h==='girl')play('giggle',d,.7,{voice:0});else if(d.h==='dog')play('yip',d,.7);else play('purr',d,.8);break;
        case 'hum':play('grand-hum',d,.35);break
      }
    },
    dispose(){body.dispose()}}
}
const m2=new T.Matrix4();
