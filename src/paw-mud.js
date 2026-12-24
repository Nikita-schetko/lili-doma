import * as T from 'three';

// Dirty paws in the coat of Lili, see yard/mud.js for how it comes and goes. No new mesh and no
// new draw call: one more attribute on the meshes she has, and a few uniforms all of them share.
// `soil`: x how easily this hair gets dirty (0: never), y whose level counts: a leg in the order
// of `pawTips`, 4 the body, 5 the head; z the size of a lump, 0 for fur; w a number of its
// own. A lump lies in a point inside the leg until the mud has come so high, then it grows: earth
// in summer, in winter the little snowballs that cling to every poodle. Clean she is what she was:
// the branch is closed. lili.js calls this once, before the head and the back get programs of their own.
const {sin,cos,abs,min,max,hypot,PI}=Math;
const mix=(a,b,k)=>a+(b-a)*k,clamp=(v,a,b)=>max(a,min(b,v));
// How high the mud stands on a leg at which level: the paw, the wrist, the elbow.
const marks=[[0,.32],[.045,.40],[.085,.50],[.12,.61],[.17,.75],[.235,.90],[.285,1.02]];
export function heightOf(level){let h=0;for(let i=1;i<marks.length;i++){const [a,b]=marks[i-1],[c,d]=marks[i];if(level>b)h=mix(a,c,clamp((level-b)/(d-b),0,1))}return h}
function levelAt(h){
  if(h<=0)return marks[0][1];
  for(let i=1;i<marks.length;i++)if(h<marks[i][0]){const [a,b]=marks[i-1],[c,d]=marks[i];return mix(b,d,(h-a)/(c-a))}
  return 2
}
// Where it splashes: the belly, the breast and the flanks, [x,y,z,radius,level]. Seen from the spine.
const splashes=[[.055,-.085,.10,.034,.80],[-.06,-.07,.12,.028,.86],[.07,-.05,.02,.030,.90],[-.072,-.055,-.03,.034,.82],[.068,-.03,-.09,.026,.93],[-.066,-.035,.05,.022,.95],
  [.02,-.105,.05,.040,.78],[-.025,-.10,-.02,.036,.80],[.03,-.075,.20,.026,.88],[-.02,-.06,.225,.024,.92],[.05,-.02,.185,.018,.96],[-.062,-.02,-.15,.028,.90],[.058,-.045,-.17,.030,.87],[0,-.04,-.215,.03,.94]];
// The one on her nose, and a few freckles: [x,y,z,size,level], seen from the head.
const spots=[[.014,-.0065,.183,.0165,.90],[-.034,-.022,.150,.0105,.93],[.0375,-.026,.136,.0085,.95],[-.062,.036,.074,.0115,.96],[.030,.050,.092,.0085,.97]];

export function muddy(mat,{legs,body,head}){
  let seed=2203;const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const u={mudLegs:{value:new T.Vector4(0,0,0,0)},mudBody:{value:0},mudTone:{value:new T.Color(0x5c3d28)},mudDust:{value:new T.Vector4(0,0,0,0)},mudLump:{value:new T.Vector4(.07,.03,.01,.95)},mudJig:{value:new T.Vector2()}};
  Object.assign(mat.uniforms,u);
  mat.vertexShader='attribute vec4 soil; uniform vec4 mudLegs,mudLump; uniform float mudBody; uniform vec3 mudTone; uniform vec4 mudDust; uniform vec2 mudJig; varying float mire;\n'+mat.vertexShader
    .replace('vec3 place=position,skin=normal;',`vec3 place=position,skin=normal;
        float soiled=soil.y<.5?mudLegs.x:soil.y<1.5?mudLegs.y:soil.y<2.5?mudLegs.z:soil.y<3.5?mudLegs.w:mudBody;
        float over=soiled>0.&&soil.x>0.?soiled-1.+soil.x:-1.;
        if(soil.z>0.){
          float grown=smoothstep(0.,.13,over);
          place+=normal*soil.z*(soil.y>4.5?.5+.45*mudLump.w:mudLump.w)*grown;
          place.xz+=mudJig*grown*(.4+.6*soil.w)*(soil.y<3.5?1.:0.);
        }`)
    .replace('tex=uv;',`tex=uv;
        mire=0.;
        if(over>-.36){
          // First a breath of dust, then real mud with a dark wet edge.
          float dust=smoothstep(-.36,-.02,over)*(soil.y<3.5?mudDust.w:0.);
          mire=smoothstep(-.015,.055,over);
          // The rim has dried already and is lighter, below it is wet and has streaks.
          vec3 earth=mix(mudDust.rgb,mudTone*mix(1.55,.86,smoothstep(.03,.20,over))*(.72+.5*soil.w),mire);
          if(soil.z>0.)earth=mudLump.rgb*(.86+.2*soil.w);
          tint=mix(tint,earth*light,soil.z>0.?1.:max(dust,.95*mire));
        }`);
  mat.fragmentShader='varying float mire;\n'+mat.fragmentShader
    // Caked fur: the locks are still there, but heavier and all of one colour.
    .replace('c*=clamp(l*1.54-.025,.52,1.39);',`c*=clamp(l*1.54-.025,.52,1.39);
          c*=mix(1.,.93/clamp(l*1.54-.025,.52,1.39),.55*mire);`);

  // ---- Which hair how early. Four corners of a lock go together: that makes the edge ragged.
  function mark(mesh,level,leg,lumps=[]){
    const g=mesh.geometry,{position:p,normal:n,color:c,uv}=g.attributes,ball=new T.SphereGeometry(1,6,5),b=ball.attributes.position,I=ball.index;
    const extra=lumps.length*b.count,all=p.count+extra,soil=new Float32Array(all*4);
    let s=0,w=.5;
    for(let i=0;i<p.count;i++){
      const v=uv.getY(i),lock=uv.getX(i)>=0&&v>.63,first=!lock||v>.8&&(i===0||uv.getY(i-1)<.8);
      if(first){
        // For a lock its root decides, two corners of it.
        const x=lock?(p.getX(i)+p.getX(i+1))/2:p.getX(i),y=lock?(p.getY(i)+p.getY(i+1))/2:p.getY(i),z=lock?(p.getZ(i)+p.getZ(i+1))/2:p.getZ(i);
        w=lock?random():.5+.5*sin(190*x+70*y)*cos(160*z-90*y);
        const l=level(x,y,z)+(lock?(random()-.5)*.09:.03*sin(260*x+31*z)*cos(210*z));s=l<1.03?clamp(1-l,.004,1):0
      }
      soil[i*4]=s;soil[i*4+1]=leg;soil[i*4+3]=w
    }
    if(extra){
      const P=new Float32Array(all*3),N=new Float32Array(all*3),C=new Float32Array(all*3),U=new Float32Array(all*2),index=Array.from(g.index.array);
      P.set(p.array);N.set(n.array);C.set(c.array);U.set(uv.array);let o=p.count;
      for(const [x,y,z,r,l] of lumps){
        // Not quite round: earth is no marble.
        const a=random()*6,k=.04+.06*random(),flat=.86+.16*random(),shade=random();
        for(const i of I.array)index.push(i+o);
        for(let i=0;i<b.count;i++,o++){
          const nx=b.getX(i),ny=b.getY(i),nz=b.getZ(i),d=1+k*sin(3*nx+a)*cos(4*nz+2*ny+a);
          P[o*3]=x;P[o*3+1]=y;P[o*3+2]=z;N[o*3]=nx*d;N[o*3+1]=ny*d*flat;N[o*3+2]=nz*d;C[o*3]=C[o*3+1]=C[o*3+2]=1;U[o*2]=-1;U[o*2+1]=0;
          soil[o*4]=1-l;soil[o*4+1]=leg;soil[o*4+2]=r;soil[o*4+3]=shade
        }
      }
      const set=(name,a,m)=>g.setAttribute(name,new T.BufferAttribute(a,m));set('position',P,3);set('normal',N,3);set('color',C,3);set('uv',U,2);g.setIndex(index);
      if(g.boundingSphere)g.computeBoundingSphere()
    }
    g.setAttribute('soil',new T.BufferAttribute(soil,4));ball.dispose()
  }
  legs.forEach((leg,i)=>{
    const {upper,shin,heel,paw}=leg;let base=.397;
    for(const [mesh,drop,list] of [[upper,0,[]],[shin,leg.L,[-.062,-.088,-.112,-.134]],[heel,leg.M,[-.004,-.016,-.028,-.041,-.054,-.066]],[paw,leg.H,[]]]){
      base-=drop;const at=base,lumps=[];
      list.forEach((y,k)=>{
        // Round the leg, a golden angle on each time. More of them behind and outside, where the hair is long.
        const a=k*2.4+i*1.3+(mesh===heel?.9:0),r=mesh===heel?.0375:.0345,h=at+y;
        if(h<.2)lumps.push([sin(a)*r,y,cos(a)*r*1.04,.0072+.0050*random(),clamp(levelAt(h)+.05+.06*random(),.3,.97)])
      });
      if(mesh===paw)for(const [x,y,z,r] of [[.024*leg.side,-.003,.030,.0085],[-.020*leg.side,.004,.020,.0070],[.004,-.004,-.022,.0078]])lumps.push([x,y,z,r,.36+.2*random()]);
      mark(mesh,(x,y,z)=>levelAt(at+y+.012*sin(Math.atan2(x,z)*3+i*2)),i,lumps)
    }
  });
  mark(body,(x,y,z)=>{
    let l=2;for(const [a,b,c,r,q] of splashes){const d=hypot(x-a,(y-b)*1.1,z-c)/r;if(d<1)l=min(l,q+.05*d)}
    return l
  },4);
  mark(head,()=>2,5,spots);
  // Every mesh of this program needs the attribute, or it would read whatever was there last.
  body.traverse(o=>{if(o.isMesh&&!o.geometry.attributes.soil)o.geometry.setAttribute('soil',new T.BufferAttribute(new Float32Array(o.geometry.attributes.position.count*4),4))});

  // `m`: {legs:[0…1 of the four], body, winter}, `jig` how the lumps swing right now.
  let was='';
  return (m,jx=0,jz=0)=>{
    u.mudLegs.value.fromArray(m.legs);u.mudBody.value=m.body;
    u.mudJig.value.set(jx,jz);
    const key=m.winter?'w':'s';if(key===was)return;was=key;
    // Winter: snow powder first, then grey slush, and white balls on it.
    const put=(v,hex,w)=>{const c=new T.Color(hex);v.set(c.r,c.g,c.b,w)};
    u.mudTone.value.setHex(m.winter?0x645c57:0x5c3d28);put(u.mudDust.value,m.winter?0xe6eef9:0xb08f68,m.winter?.80:.62);
    put(u.mudLump.value,m.winter?0xf1f6ff:0x533622,m.winter?1.45:.62)
  }
}
