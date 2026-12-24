import * as T from 'three';

const {sin,cos,PI,min,max}=Math, tau=2*PI;
const vec=(...v)=>new T.Vector3(...v);
const unit=v=>v.normalize();

// A patch of curly undercoat above eight separate locks. Painting the atlas
// once keeps the cost independent of screen size and avoids a network asset.
function coatMap(random){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const g=canvas.getContext('2d',{willReadFrequently:true});
  const gray=c=>'rgb('+[c|0,c|0,c|0]+')';
  g.fillStyle='#bfbfbf';g.fillRect(0,0,512,321);
  g.lineCap='round';
  for(let i=0;i<4500;i++){
    const x=random()*534-10,y=random()*343-11;
    const a=random()*tau,d=2+random()*6;
    const tone=142+random()*71;
    const press=.28+random()*.72;
    const curve=(k,w,t)=>{
      g.beginPath();g.lineWidth=w;g.strokeStyle=gray(t);
      g.moveTo(-d*.84,-d+k);
      g.bezierCurveTo(d*1.29,-d*1.15+k,d*1.4,d*.91+k,-d*.25,d*.8+k);
      g.quadraticCurveTo(-d*.6,d*.94+k,-d*.97,d*.66+k);
      g.stroke();
    };
    g.save();g.translate(x,y);g.rotate(a);g.scale(1,press);
    curve(1,5,tone-36);curve(0,3.9,tone+4);curve(-1.6,.7,tone+30);
    curve(-.3,.56,tone+41);curve(1.5,.5,tone+21);g.restore();
  }
  g.clearRect(0,321,512,191);
  for(let j=0;j<8;j++){
    g.save();g.translate(j*64+32,507);
    g.beginPath();g.rect(-30,-180,60,181);g.clip();
    const flow=j<4?1.52:.62;
    const dir=(j%2?1:-1)*flow;
    for(let i=0;i<29;i++){
      const q=(random()-.5)*36,b=(random()-.5)*20;
      const h=78+random()*92-.080*q*q;
      const f=dir*(9+8*random());
      g.beginPath();g.moveTo(q,0);
      g.bezierCurveTo(q-f*1.52,-h*.35,q+f*1.36,-h*.36,q*.74+b+f*.53,-h*.64);
      g.bezierCurveTo(q*.7+b+f*.11,-h*.87,q*.6+b-f*1.6,-h*.84,
        .48*q+1.36*b-f*(j%3===1?.82:.09),-h);
      g.lineWidth=i<8?2.4:random()*1.35+.52;
      g.strokeStyle=gray(i<8?124+random()*58:104+random()*148);
      g.stroke();
    }
    g.restore()
  }
  const t=new T.CanvasTexture(canvas);t.flipY=false;t.premultiplyAlpha=false;
  return t;
}

// Coat lighting is evaluated once per vertex. The normal on a lock follows
// the underlying skin, independent of which side of the lock faces the eye.
function material(map,msaa) {
  return new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,alphaToCoverage:msaa,defines:{FUR_MSAA:msaa?1:0},uniforms:{atlas:{value:map}},
    vertexShader:`
      varying vec3 tint;
      varying vec2 tex;
      void main(){
        vec4 p = modelViewMatrix*vec4(position,1.);
        vec3 n = normalize(normalMatrix*normal);
        vec3 v = normalize(-p.xyz);
        vec3 sun = mat3(viewMatrix)*normalize(vec3(-6.1,9.,-5.7));
        vec3 fill = mat3(viewMatrix)*normalize(vec3(3.,2.2,5.));
        float wrap = max(0.,.18+.82*dot(n,sun));
        float up = dot(n,viewMatrix[1].xyz);
        float rim = 1.-clamp(dot(n,v),0.,1.);
        vec3 light = vec3(.46,.426,.45)+up*.14
          +vec3(.61,.56,.49)*wrap + vec3(.34,.35,.4)*max(dot(n,fill),0.);
        if(uv.x>=0.) {
          light += vec3(.48,.44,.41)*rim*rim*(.36+wrap);
        }
        tint=color*light;
        if(uv.x<0.){
          float f = max(dot(n,normalize(v+fill)),0.);
          tint += vec3(pow(f,38.))*uv.y;
        }
        tex=uv;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      varying vec3 tint;
      varying vec2 tex;
      void main(){
        vec3 c = tint; float opacity=1.;
        if(tex.x>=0.){
          vec4 tuft=texture2D(atlas,tex);
          #if FUR_MSAA
            if(tuft.a<.12) discard;
            opacity=smoothstep(.10,.72,tuft.a);
          #else
            if(tuft.a<.33)discard;
          #endif
          float l=tuft.r/max(.32,tuft.a);
          c*=clamp(l*1.54-.025,.52,1.39);
        }
        gl_FragColor=vec4(c,opacity);
        #include <colorspace_fragment>
      }`
  });
}

// Each mobile joint has one indexed mesh. A lock needs only two triangles,
// even up close. Short fur on the clipped muzzle follows the underlying mesh.
export function atelier(msaa,lightDevice) {
  let seed=4043;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const mat=material(coatMap(rand),msaa);
  let pos=[],nor=[],rgb=[],uv=[],ids=[];
  function vertex(p,n,c,u,v){
    pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);
    rgb.push(c.r,c.g,c.b);uv.push(u,v);
  }
  function smooth(geo,col,shine=.02,shade=.08){
    const {position,normal}=geo.attributes;
    const at=pos.length/3,p=vec(),n=vec();
    const color=new T.Color(typeof col==='function'?0xffffff:col);
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i);n.fromBufferAttribute(normal,i);
      const c=typeof col==='function'?col(p,n):color.clone();
      vertex(p,n,c.multiplyScalar(1-shade*(1-n.y)),-1,shine)
    }
    for(const index of geo.index.array)ids.push(index+at);
    geo.dispose();
  }
  function oval(col,x,y,z,rx,ry,rz,shine=0,u=14,v=9,tilt=0,yaw=0,roll=0) {
    smooth(new T.SphereGeometry(1,u,v).scale(rx,ry,rz).rotateX(tilt)
      .rotateY(yaw).rotateZ(roll).translate(x,y,z),col,shine)
  }
  function cord(col,r,points,steps=10,shine=0,sides=5){
    smooth(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>vec(...p))),steps,r,sides),col,shine)
  }
  function joint(parent,name,x=0,y=0,z=0){
    const g=new T.BufferGeometry();
    const attr=(name,data,n=3)=>g.setAttribute(name,new T.Float32BufferAttribute(data,n));
    attr('position',pos);attr('normal',nor);attr('color',rgb);attr('uv',uv,2);g.setIndex(ids);
    pos=[];nor=[];rgb=[];uv=[];ids=[];
    const mesh=new T.Mesh(g,mat);mesh.name=name;mesh.position.set(x,y,z);parent.add(mesh);return mesh;
  }

  // Cross sections are [station, centre, side radius, depth, colour, lateral offset].
  // Rings along y describe limbs and the skull, rings along z the spine and snout.
  function loft(axis,rows,opts={}){
    const {sides=16,steps=2,noise=.002,locks=0,length=.024,
      groom=[0,-1,0],long=false,texture=.7,tune=null,skin=false}=opts;
    const yAxis=axis==='y',num=(rows.length-1)*steps;
    const at=pos.length/3,cols=sides+1;
    const origin=rand()*4,patchX=rand()*(1-texture),patchY=rand()*(1-texture);
    const knots=rows.map(r=>[r[0],r[1],r[2],r[3],r[5]||0]);
    const samples=[];
    for(let i=0;i<=num;i++){
      const k=min(rows.length-2,Math.floor(i/steps)),t=i/steps-k;
      const a=knots[max(k-1,0)],b=knots[k],c=knots[k+1],d=knots[min(rows.length-1,k+2)];
      const [h,j,w,r,off]=b.map((p,i)=>p+.5*t*((c[i]-a[i])+t*((2*a[i]-5*p+4*c[i]-d[i])+t*(3*(p-c[i])+d[i]-a[i]))));
      const base=new T.Color(rows[k][4]).lerp(new T.Color(rows[k+1][4]),t);
      for(let m=0;m<sides;m++){
        const angle=tau*m/sides,x=sin(angle),z=cos(angle);
        const p=yAxis?vec(off+x*w,h,j+z*r):vec(off+x*w,j+z*r,h);
        const radial=yAxis?vec(x,0,z):vec(x,z,0);
        const wave=sin(151*p.x+78*p.z+origin)*cos(115*p.y-82*p.x)
          +.55*sin(292*p.y+245*p.z+origin)*cos(190*p.x+164*p.y);
        const fade=min(1,i,num-i);
        p.addScaledVector(radial,noise*wave*fade);
        const color=base.clone().multiplyScalar(1+wave*min(.24,noise*47));
        const len=tune?tune(p,color,angle,i/num):1;
        samples.push({p,color,radial,len});
      }
    }
    const get=(i,m)=>samples[max(0,min(num,i))*sides+(m+sides)%sides];
    for(let i=0;i<=num;i++)for(let m=0;m<=sides;m++){
      const s=get(i,m);
      const u=vec().subVectors(get(i,m+1).p,get(i,m-1).p);
      const v=vec().subVectors(get(i+1,m).p,get(i-1,m).p);
      const n=unit(yAxis?u.cross(v):v.cross(u));
      if(i===0||i===num)n.set(0,yAxis?Math.sign(i-1):0,yAxis?0:Math.sign(i-1));
      s.n=unit(n.addScaledVector(s.radial,.065));
      const shade=.90+.10*s.n.y;
      vertex(s.p,s.n,s.color.clone().multiplyScalar(shade),
        skin?-1:.015+.97*(patchX+texture*m/sides),skin?.035:.012+.59*(patchY+texture*i/num));
      if(m<sides&&i<num){
        const a=at+i*cols+m,b=a+cols;
        if(yAxis)ids.push(a,a+1,b,b,a+1,b+1);
        else ids.push(a,b,a+1,b,b+1,a+1);
      }
    }
    if(!locks)return;
    const count=lightDevice?Math.round(.57*locks):locks;
    // Sample by surface area. This prevents tufts bunching at the poles.
    const area=[];let total=0;
    for(let i=0;i<num;i++)for(let m=0;m<sides;m++){
      const a=get(i,m),b=get(i,m+1),c=get(i+1,m),d=get(i+1,m+1);
      total+=vec().subVectors(d.p,a.p).cross(vec().subVectors(c.p,b.p)).length()*.5;
      area.push(total);
    }
    let ix=0;
    for(let k=0;k<count;k++){
      const target=(k+rand())*total/count;
      while(ix<area.length-1&&area[ix]<target)ix++;
      const i=Math.floor(ix/sides),m=ix%sides,x=rand(),y=rand();
      const p=vec(),n=vec(),c=new T.Color(0);let l=0;
      for(let a=0;a<2;a++)for(let b=0;b<2;b++){
        const weight=(a?x:1-x)*(b?y:1-y),s=get(i+a,m+b);
        p.addScaledVector(s.p,weight);n.addScaledVector(s.n,weight);
        c.r+=s.color.r*weight;c.g+=s.color.g*weight;c.b+=s.color.b*weight;
        l+=s.len*weight;
      }
      if(l<.2)continue;
      n.normalize();
      const comb=vec(...groom);
      comb.x+=.57*(rand()-.5);comb.z+=.64*(rand()-.5);comb.y+=.6*(rand()-.5);
      comb.addScaledVector(n,-comb.dot(n)).normalize();
      const across=unit(vec().crossVectors(comb,n)).applyAxisAngle(n,(rand()-.5)*1.35);
      const len=length*l*(.58+.69*rand()),w=len*(long?.32:.39);
      const base=p.clone().addScaledVector(n,-len*.115);
      const tip=p.clone().addScaledVector(n,len*(long?.36:.43)).addScaledVector(comb,len*(long?.96:.60));
      const off=pos.length/3,tile=(long?4:0)+Math.floor(rand()*4);
      const a=tile/8+.002,b=(tile+1)/8-.002;
      c.multiplyScalar(.78+.47*rand());
      const rootColor=c.clone().multiplyScalar(.66);
      const endNormal=unit(n.clone().addScaledVector(comb,.13));
      vertex(base.clone().addScaledVector(across,-w),n,rootColor,a,.994);
      vertex(base.clone().addScaledVector(across,w),n,rootColor,b,.994);
      vertex(tip.clone().addScaledVector(across,-w),endNormal,c,a,.636);
      vertex(tip.clone().addScaledVector(across,w),endNormal,c,b,.636);
      ids.push(off,off+1,off+2,off+2,off+1,off+3);
    }
  }
  return {oval,joint,loft,smooth,cord};
}
