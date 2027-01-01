import * as T from 'three';
import {atelier} from './coat.js';
import {rinseTime} from './wash-timing.js';
import {muddy} from './paw-mud.js';
const {PI,sin,cos,abs,min,max,sqrt,atan2,acos,asin,hypot,exp}=Math;
const tau=2*PI, pair=[-1,1];
function smoothStep(t){
  const u=max(0,min(1,t));
  return u*u*(3-2*u)
}

// The undercoat follows the length of each limb in the loft UVs. Dark
// channels and narrow, intermittent silver ridges on the same wavy locks.
function wetStrands(){
  const pixels=new Uint8Array(128*128*4);
  for(let j=0;j<128;j++)for(let i=0;i<128;i++){
    const u=tau*i/128,v=tau*j/128;
    const flow=11*u+1.61*sin(2*v+sin(3*u))+.85*cos(4*v-2*u)+.48*sin(8*v+3*u)
      +.92*cos(6*u+5*v+1.6*cos(4*u-v));
    const ridges=.5+.5*sin(flow),fine=.5+.5*cos(3*flow+sin(5*v+u));
    const sheen=.5+.5*cos(4*u+3*v+.8*sin(7*v));
    const k=(j*128+i)*4;
    pixels[k]=255*(.67*ridges+.33*fine);
    pixels[k+1]=255*sheen*sheen*fine**4*sqrt(ridges);
    pixels[k+3]=255
  }
  const map=new T.DataTexture(pixels,128,128);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map
}

// The bath uses one extra vertex attribute, prepared on first use. Position
// and colour blend together on the GPU, with no new draws or moving buffers.
function dampCoat(root,dry){
  const mat=dry.clone(),parts=[],{atlas}=dry.uniforms;
  mat.uniforms=Object.assign({},dry.uniforms,{wet:{value:0},strands:{value:wetStrands()}});
  mat.vertexShader='attribute vec4 damp; uniform float wet; varying float sheen;\n'+dry.vertexShader
    .replace('place=position','place=mix(position,damp.xyz,wet)')
    .replace('tint=color*light;',`
      tint=color*light*mix(1.,damp.w,wet);
      sheen=pow(max(0.,dot(n,normalize(v+sun))),14.)+.58*pow(max(0.,dot(n,normalize(v+fill))),12.);
    `);
  mat.fragmentShader='uniform sampler2D strands; uniform float wet; varying float sheen;\n'+dry.fragmentShader
    .replace('c*=clamp(l*1.54-.025,.52,1.39);',`
      vec2 comb=texture2D(strands,tex*vec2(2.0,2.94)).rg;
      float silk=clamp(l*2.05-.35,.39,1.65)*(.66+.65*comb.r);
      c*=mix(vec3(clamp(l*1.54-.025,.52,1.39)),silk*vec3(1.035,.97,.90),wet);
      c+=wet*vec3(1.,.96,.91)*(.034*sheen+comb.g*(.079+.135*sheen));
    `);
  root.traverse(mesh=>{
    const own=mesh.material;
    if(!own||!own.uniforms||own.uniforms.atlas!==atlas)return;
    const original=mesh.geometry,{position:p,normal:n,uv}=original.attributes;
    const head=mesh.name==='Head',ear=mesh.name==='Ear',tail=mesh.name==='Tail';
    const spine=mesh.name==='Spine';
    const wet=new T.BufferAttribute(new Float32Array(p.count*4),4);
    let furry=false;
    for(let i=0;i<p.count;i++){
      let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      if(uv.getX(i)<0){wet.setXYZW(i,x,y,z,1);continue}
      furry=true;
      // Atlas rows above .63 are four-vertex locks: two roots, two
      // tips. Pull the tips back towards their roots in uneven clumps.
      const v=uv.getY(i),tip=v>.63&&v<.8;
      const crest=head?smoothStep((y-.01)/.099):0;
      const wave=sin(117*x+66*y+32*z)*cos(101*z-36*x);
      let curl=0;
      if(tip){
        const j=i-(uv.getY(i-1)>.8?2:3);
        const cx=.5*(p.getX(j)+p.getX(j+1)),cy=.5*(p.getY(j)+p.getY(j+1));
        const cz=.5*(p.getZ(j)+p.getZ(j+1));
        const k=(tail?.76:.56)-.17*wave;
        x+=k*(cx-x);y+=k*(cy-y)-.004;z+=k*(cz-z);
        if(head&&cy>.088){
          // Gather the crown into a few crooked points above the eyes.
          const peak=Math.round(cx/.033)*.033;
          curl=smoothStep((cy-.088)/.036)*(.45+.55*cos(104*cx+31*cz)**2);
          x+=curl*(peak-cx+.008);z-=curl*(cz+.007)*.61;
          y+=curl*(.021+.018*exp(-1800*(cx-.026)**2))
        }
      }
      let shade=.29;
      if(head){
        x*=1-.135*crest;y-=crest*(.043-.003*wave);z*=1-.105*crest;
        shade=.335+.096*smoothStep((z-.084)/.075)-.183*crest+.05*curl
      }else if(ear){
        x*=.74;z*=.66;y*=1.055;shade=.445
      }else if(tail){
        // Carry the last rings around the hook, including their thickness.
        const hook=min(1.04,max(0,(y-.173)/.102));
        if(hook>0){
          const r=.069-.56*(z+.113-.06*hook*hook);
          y=.173+r*sin(3.07*hook);z=-.044-r*cos(3.07*hook)
        }else z-=.015*n.getZ(i);
        x*=.59-.17*hook;shade=.305-.08*hook
      }else if(spine){
        x*=.937;if(y<0)y*=.95
      }else if(mesh.name!=='Lower jaw'){
        x*=.9;z*=.9;shade=.31-.055*smoothStep((-y-.02)/.08)
      }
      wet.setXYZW(i,x,y,z,shade*(1+.23*wave))
    }
    if(!furry)return;
    const geo=new T.BufferGeometry();
    Object.assign(geo.attributes,original.attributes);
    geo.setIndex(original.index);geo.setAttribute('damp',wet);
    parts.push({mesh,own,original,geo})
  });
  return amount=>{
    mat.uniforms.wet.value=amount;
    for(const {mesh,own,original,geo} of parts){
      mesh.geometry=amount?geo:original;mesh.material=amount?mat:own
    }
  }
}

// Neck, back, ears and tail bend softly in a film (`pose.fun`), and the fur can stand on end.
// All of it is one program: a mesh that bends has a few numbers of its own. At rest the
// branch is closed and every vertex stays where the atelier has put it.
const still=()=>({limber:{value:0},snout:{value:0},hub:{value:new T.Vector3()},reach:{value:new T.Vector3()},
  span:{value:new T.Vector4(0,1,-9,1)},bend:{value:new T.Vector4(0,0,0,1)},waist:{value:new T.Vector4(0,0,0,1)}});
function supple(mat){
  Object.assign(mat.uniforms,still(),{puff:{value:0}});
  mat.vertexShader=`
      uniform float limber,puff,snout;
      uniform vec3 hub,reach;
      uniform vec4 span,bend,waist;
      vec3 turned(vec3 v,vec4 q,float k){
        vec4 r=normalize(vec4(q.xyz*k,1.-k+q.w*k));
        return v+2.*cross(r.xyz,cross(r.xyz,v)+r.w*v);
      }
      float soft(float t){t=clamp(t,0.,1.);return t*t*(3.-2.*t);}`+mat.vertexShader
    .replace('void main(){',`void main(){
        vec3 place=position,skin=normal;
        if(puff>0.&&uv.x>=0.){
          float tip=step(.62,uv.y)*step(uv.y,.7);
          place+=skin*puff*(.004+.027*tip)*(1.-.85*snout*soft((position.z-.03)*12.));
        }
        if(limber>0.){
          float a=soft((position.y-span.x)*span.y)*soft((position.z-span.z)*span.w);
          place=hub+turned(place-hub+a*reach,bend,a);skin=turned(skin,bend,a);
          a=soft((position.z+.13)*4.76);
          place=turned(place+vec3(0.,0.,.02),waist,a)-vec3(0.,0.,.02);skin=turned(skin,waist,a);
        }`)
    .replace('vec4(position,1.)','vec4(place,1.)').replace('normalMatrix*normal','normalMatrix*skin')
}
function limber(mesh,dry,hub,span){
  const mat=dry.clone(),own=still();
  mat.uniforms=Object.assign({},dry.uniforms,own);own.span.value.fromArray(span);own.hub.value.fromArray(hub);
  mesh.material=mat;mesh.geometry.computeBoundingSphere();mesh.geometry.boundingSphere.radius+=.12;
  return own
}

// Local measurements in millimetres at the game's scale. The poodle looks along +Z.
// Separation of the shoulder, hip, hock and wrist keeps the paws under the body.
export function makeLili(msaa=true,lightDevice=false){
  const {loft,oval,smooth,cord,joint}=atelier(msaa,lightDevice);
  const root=new T.Group();root.name='Lili';
  const shape=(axis,rings,opts)=>loft(axis,rings.map(([a,b,w,h,c,x=0])=>
    [a/1000,b/1000,w/1000,h/1000,c,x/1000]),opts);
  const fur=0x68696d,salt=0x969495,dark=0x3e3c40,light=0xbababa;
  const top=0xd0ccca,chin=0xa9a7a5,pewter=0x535257;
  const color=h=>new T.Color(h);
  // The sternum sits below the waist. A low sloping croup continues into a
  // short back, raised withers and the base of an upright, narrow neck.
  shape('z',[
    [-248,402,0,0,pewter],[-238,403,40,46,pewter],[-210,405,65,76,fur],
    [-166,411,79,91,fur],[-112,412,73,88,fur],[-63,414,66,81,pewter],
    [-14,406,71,91,fur],[49,392,84,111,fur],[103,383,90,128,fur],
    [151,384,88,138,fur],[197,390,77,121,fur],[226,392,59,92,salt],
    [245,401,32,54,salt],[252,405,0,0,salt]
  ],{sides:28,steps:2,noise:.004,locks:985,length:.026,groom:[0,-.65,-.74],texture:.995,
    tune(p,c){
      c.lerp(color(0x46474c),min(.8,max(0,(p.y-.403)*5.6)));
      c.multiplyScalar(1-.32*max(0,1-abs(p.y-.32)*15));
      return 1;
    }});
  shape('y',[
    [331,170,0,0,fur],[373,169,64,72,fur],[421,166,77,83,salt],
    [471,162,77,91,fur],[507,166,70,79,fur],[549,179,62,69,fur],
    [588,206,60,63,pewter],[630,226,58,60,fur],[668,237,48,48,fur],
    [686,247,0,0,fur]
  ],{sides:22,noise:.0038,locks:606,length:.032,
    tune(p,c){
      if(p.z>.21)c.lerp(color(0xb5b3b3),min(.66,(p.z-.21)*14));
      return p.y>.585?.72:1;
    }});
  const body=joint(root,'Spine');
  body.geometry.translate(0,-.397,0);

  // Tapered muzzle and fine, close-clipped cheeks. Only the crown is left long.
  shape('y',[
    [-93,4,0,0,fur],[-81,11,41,56,fur],[-61,16,67,78,salt],
    [-37,14,81,90,salt],[-12,8,89,94,light],[13,2,93,94,salt],
    [42,-1,93,94,salt],[70,-9,84,80,light],[92,-15,63,63,light],[106,-16,0,0,light]
  ],{sides:36,steps:3,noise:.0011,locks:345,length:.011,texture:1,
    tune(p,c){
      const socket=exp(-(((abs(p.x)-.048)/.028)**2+((p.y-.008)/.026)**2))*min(1,max(0,p.z*19));
      p.z-=.004*socket;
      c.lerp(color(0x31272c),socket*.98);
      if(p.z<.016)c.multiplyScalar(.79);
      return p.z>.02?.28*(1-socket):1;
    }});
  shape('y',[
    [12,-28,0,0,salt],[23,-18,79,84,salt],[38,-11,96,102,light],
    [56,-5,103,108,light],[82,-3,101,104,light],[104,-6,90,95,top],
    [123,-9,70,81,top],[135,-11,48,60,top],[141,-13,24,32,top],[144,-16,0,0,top]
  ],{sides:40,steps:4,noise:.0058,locks:1590,length:.029,texture:1,groom:[.25,.17,.72],
    tune(p,c,a,t){
      const front=max(0,cos(a));
      p.y+=front**4*(.006+.011*sin(4*a+.3))*(1-t);
      p.z+=front**4*.006*sin(t*PI);
      return min(1,.35+t*2.6);
    }});
  shape('z',[
    [32,-25,0,0,salt],[47,-24,56,55,salt],[68,-28,61,48,light],
    [88,-28,52,43,light],[112,-30,44,37,light],[143,-33,40,31,light],
    [169,-36,38,26,chin],[191,-37,32,24,chin],[210,-36,19,17,salt],
    [213,-34,0,0,salt]
  ],{sides:24,steps:2,noise:.0006,locks:90,length:.005,texture:1,groom:[0,-.5,-1],
    tune(p,c,a){
      if(cos(a)<-.4)c.multiplyScalar(.79);
      if(cos(a)<-.55 && p.z>.078) c.lerp(color(0x241d23),min(1,(-cos(a)-.55)*5));
      if(p.z>.151)c.lerp(color(0x6f6763),.45*max(0,1-abs(p.y+.042)*49));
      return 1;
    }});
  // Dark lip edge and the whisker follicles on either side of the snout.
  for(const s of pair){
    for(let i=0;i<6;i++){
      const t=i/6,y=-.038-.009*(i%2),z=.145+t*.047;
      const x=.0396-.007*t-.0036*(i%2);
      oval(0x696266,s*x,y,z,.001,.0012,.0015,0,5,4);
    }
  }
  // Nose leather is wider near the bridge, with a split below the nasal plane.
  const nose=new T.SphereGeometry(1,28,16),np=nose.attributes.position;
  for(let i=0;i<np.count;i++){
    const x=np.getX(i),y=np.getY(i),z=np.getZ(i);
    np.setXYZ(i,x*.026*(1+.31*y),-.028+.018*y+.003*x*x,.209+.018*z+.004*y-.002*max(0,1-abs(x)*7))
  }
  nose.computeVertexNormals();
  smooth(nose,(p,n)=>color(0x111015).lerp(color(0x484349),max(0,n.y)*.82),.115);
  for(const s of pair){
    oval(0x050406,s*.014,-.028,.224,.0064,.0041,.0024,0,12,7,.1,s*.45,s*.38);
    cord(0x171519,.0013,[[s*.014,-.029,.222],[s*.021,-.031,.217],[s*.025,-.027,.211]],6);
  }
  cord(0x332b2a,.0014,[[0,-.042,.218],[0,-.049,.209],[0,-.055,.205]],5);
  oval(0xada7a5,-.007,-.016,.224,.0041,.0012,.00065,.09,10,6,-.54,-.12);
  const head=joint(body,'Head',0,.254,.249);
  const grip=new T.Group();grip.position.set(0,-.09,.203);head.add(grip);
  // Dark almond eyes. Irises carry a warm crescent under the moving upper lid.
  for(const s of pair){
    const a=s*.45;
    oval(0x251e22,s*.048,0,.079,.021,.018,.009,.04,20,12,0,a,s*.07);
    oval((p,n)=>color(0x25171a).lerp(color(0x623c29),max(0,-n.y)*.83),
      s*.047,0,.082,.0186,.0183,.012,.052,20,14,0,a,s*.09);
    oval(0x0f0c10,s*.0475,.001,.087,.0152,.0152,.010,.045,20,13,0,a);
    cord(0x241c1d,.0017,[[s*.028,-.003,.091],[s*.034,.012,.09],[s*.048,.018,.083],
      [s*.061,.013,.078],[s*.068,.005,.068]],10);
    oval(0xfdfaff,s*.05-.004,.007,.095+s*.002,.0044,.0039,.0014,.09,9,7,-.23,a);
    oval(0xe6e3d9,s*.051+.004,.0035,.096-s*.002,.0016,.0016,.0008,0,7,5,0,a);
    oval(0xb6a186,s*.047,-.011,.092,.0035,.0008,.0006,0,8,6,0,a);
  }
  const eyes=joint(head,'Eyes',0,.009,-.002);
  eyes.scale.x=.978;
  // Separate chin and tongue pivot just behind the corners of the mouth.
  shape('z',[
    [0,0,0,0,salt],[17,-5,43,22,salt],[40,-9,38,17,chin],
    [78,-10,29,13,chin],[115,-8,23,11,chin],[133,-7,0,0,chin]
  ],{sides:14,locks:90,length:.007,texture:.35,noise:.0006});
  oval(0x291820,0,.005,.061,.032,.010,.061,0,16,9);
  oval(0x301622,0,.009,.04,.034,.021,.043,0,13,9);
  const jaw=joint(head,'Lower jaw',0,-.057,.070);
  shape('z',[
    [0,0,0,0,0x9f3e54],[20,3,16,6,0xb9425d],[53,3,19,8,0xe87386],
    [82,2,19,6,0xf38e9b],[99,-5,15,5,0xf58895],[108,-11,9,4,0xf58d99],
    [111,-12,0,0,0xf58d99]
  ],{sides:12,noise:0,texture:.14,skin:true,tune(p,c){
    if(abs(p.x)<.002&&p.z<.096&&p.y>0){p.y-=.001;c.multiplyScalar(.8)}
    return 0;
  }});
  const tongue=joint(jaw,'Tongue',0,.012,.043);

  const ears=pair.map(s=>{
    shape('y',[
      [-211,-34,0,0,0x302d30,48*s],[-205,-34,26,37,0x38353a,49*s],
      [-190,-34,45,63,0x332f33,49*s],[-157,-32,58,77,0x363235,48*s],
      [-119,-30,58,74,0x373339,45*s],[-79,-26,51,64,0x403a3c,37*s],
      [-41,-19,39,54,pewter,24*s],[-8,-12,30,41,fur,11*s],
      [9,-14,19,25,salt,5*s],[17,-14,0,0,salt,2*s]
    ],{sides:24,noise:.0025,locks:810,length:.048,groom:[0,-1,-.07],long:true,texture:.82,
      tune(p,c,a,t){
        p.x+=.0025*sin(8*a+56*p.y)*s-.01*s;
        p.y*=.87;
        p.x-=s*.011*sin(PI*t);
        p.z+=.0029*cos(6*a+59*p.y);
        const stripe=.62+.22*cos(a*9+sin(p.y*55))+.17*sin(a*13+p.y*31);
        c.multiplyScalar(.8+stripe*.56);
        return .72+.32*sin(PI*t);
      }});
    return joint(head,'Ear',s*.079,.02,-.014);
  });

  shape('y',[
    [-17,13,0,0,pewter],[0,0,24,29,pewter],[29,-34,21,31,fur],
    [59,-65,22,31,fur],[92,-92,27,38,salt],[133,-111,33,41,salt],
    [173,-113,37,42,fur],[209,-104,34,41,pewter],[243,-87,25,34,dark],
    [265,-67,13,19,dark],[275,-53,0,0,dark]
  ],{sides:18,noise:.0037,locks:528,length:.078,long:true,groom:[.17,.84,-.53],
    tune(p,c,a,t){
      p.x+=.022*sin(t*2.5)*t;
      return min(1,.18+1.5*t);
    }});
  const tail=joint(body,'Tail',0,.042,-.21);

  const legs=[],pawTips=[];
  for(const front of pair)for(const side of pair){
    const fore=front>0,x=(fore?.061:.055)*side,z=fore?.154:-.162;
    const L=fore?.141:.162,M=fore?.162:.15,H=fore?.077:.106;
    shape('y',fore?[
      [-162,0,0,0,salt],[-149,0,25,27,salt],[-126,1,30,33,fur],
      [-79,5,33,40,fur],[-30,9,38,53,fur],[23,6,36,52,fur],
      [61,3,26,35,fur],[74,0,0,0,fur]
    ]:[
      [-181,0,0,0,fur],[-158,0,31,37,fur],[-125,-4,38,50,fur],
      [-82,-11,43,67,fur],[-33,-8,47,78,fur],[7,0,46,65,fur],
      [47,5,36,48,fur],[72,8,18,25,fur],[80,0,0,0,fur]
    ],{sides:14,steps:2,locks:270,noise:.0036,length:.025,texture:.53});
    const upper=joint(root,fore?'Shoulder':'Haunch',x,.397,z);
    shape('y',[
      [-M*1000-18,0,0,0,salt],[-M*1000,0,26,29,salt],[-M*770,0,29,32,salt],
      [-M*450,1,25,30,salt],[-M*130,2,30,34,fur],[7,0,28,31,fur],[23,0,0,0,fur]
    ],{sides:12,locks:200,length:.028,noise:.0028,texture:.43});
    const shin=joint(upper,fore?'Forearm':'Shin',0,-L,0);
    shape('y',[
      [-H*1000-18,9,0,0,fur],[-H*1000,7,32,35,salt],[-H*760,0,34,38,salt],
      [-H*440,0,33,36,light],[-H*120,0,31,34,salt],[14,0,25,28,salt],[25,0,0,0,salt]
    ],{sides:12,locks:189,length:.028,noise:.0031,texture:.4});
    const heel=joint(shin,fore?'Pastern':'Hock',0,-M,0);
    oval(pewter,0,-.004,.009,.031,.026,.044,0,10,7);
    for(const k of [-1,0,1]){
      const tip=.048-.008*abs(k);
      oval(0x6d6a6c,k*.018,-.012,tip-.015,.014,.017,.024,0,9,6);
      oval(0x393438,k*.018,-.018,tip+.006,.005,.006,.01,.08,7,5,.32)
    }
    const paw=joint(heel,'Paw',0,-H,0);
    // Match feet order: rear -X/+X, then front -X/+X. A child of the
    // actual foot follows wrist flexion as well as movement of the root.
    const tip=new T.Object3D();
    tip.name='Toe';tip.position.set(0,-.013,.054);paw.add(tip);pawTips.push(tip);
    upper.rotation.order='ZXY';
    legs.push({front,side,x,z,L,M,H,upper,shin,heel,paw});
  }

  function solve(leg,back,vertical,ankle,toe){
    const {front,L,M,upper,shin,heel,paw}=leg;
    const D=sqrt(back*back+vertical*vertical);
    const phi=atan2(-back,vertical);
    const bend=front*acos(max(-1,min(1,(D*D-L*L-M*M)/(2*L*M))));
    const u=phi+atan2(M*sin(bend),L+M*cos(bend));
    upper.rotation.x=u;
    shin.rotation.x=-bend;
    heel.rotation.x=ankle-(u-bend);
    paw.rotation.x=-ankle+toe;
  }

  // The gallop, see gait() below: one stride, from the landing of the hind legs on.
  const beats=[.02,.13,.50,.61],bound={A:.178,hz:2.72,duty:.27,z:0,y:0,ankle:0,toe:0};
  let time=0,stride=0,motion=0,air=0,blinkAt=2.85,earSwing=0,tailSweep=0,dash=0;
  let washed=false,settle=0,selected=-1,lifted=0,bathTime=0,pawTime=0,coat;
  const feet=legs.map(()=>new T.Vector3()),rest={};
  function update(dt,speed=0,jumping=false,bark=0,portrait=false,carry=false,dip=0,shake=0,pose){
    if(filmed)strike();
    if(washed){
      if(coat)coat(0);
      head.rotation.order='XYZ';
      body.rotation.y=0;
      for(const {upper,paw} of legs)upper.rotation.z=paw.rotation.z=0;
      washed=false
    }else if(settle||lifted){
      settle=lifted=bathTime=pawTime=0;selected=-1
    }
    time+=dt;
    motion+=(speed-motion)*(1-exp(-dt*18));
    air+=((jumping?1:0)-air)*(1-exp(-dt*19));
    const {crouch=0,launch=0,rise=0,tuck=0,reach=0,land=0,swat=0,run=0}=pose||rest;
    // Blend the overlapping flight phases without doubling the joint angles.
    // Walking off a ledge can also put the dog in the air without a takeoff.
    const weight=launch+rise+tuck+reach,scale=1/max(1,weight);
    const push=launch*scale,up=rise*scale,fold=tuck*scale;
    const down=reach*scale+air*max(0,1-weight-land-crouch);
    const action=min(1,crouch+push+up+fold+down+land+swat);
    const m=motion*(1-action),idle=1-m;
    // Faster than a trot she gallops: `run` is her pace in metres a second.
    dash+=((run>2.5&&!jumping?smoothStep((run-2.5)/.75):0)-dash)*(1-exp(-dt*7));if(dash<.002)dash=0;
    const g=dash*(1-action);
    if(g)bound.duty=max(.2,min(.4,2*bound.A*bound.hz/max(run,2.42)));
    const hz=(1.2+motion*2.25)*(1-dash)+bound.hz*dash;
    const half=stride<.5;
    stride=(stride+dt*hz*min(1,motion*12))%1;
    const phase=stride*tau;
    const breath=sin(time*3.15)*idle;
    const bounce=-cos(2*phase-2.35)*m*(1-g);
    // She rocks: nose up as the hind legs push off, nose down when the forepaws catch her. Twice
    // in a stride all four are in the air, first stretched out and then gathered under her.
    const rock=g*-cos(phase-1.95),hang=g*cos(2*phase-5.1),flap=g*sin(phase-3.75);
    // Settle onto the haunches, open the chest on takeoff, then lead with
    // the shoulders. Leave root height and trajectory to the game physics.
    const pitch=.036*m*sin(phase*2)-.034*bark-.205*crouch-.296*push-.223*up
      -.022*fold+.191*down+.126*land-.108*swat+.155*rock;
    const lift=.031*push+.012*up-.012*fold-.016*down;
    body.position.set(-.015*swat,.394+.002*breath+.015*bounce-.011*m+.004*bark
      -.112*crouch+lift-.089*land-.025*swat-.018*g+.034*hang,
      -.063*crouch+.016*push+.025*up+.017*fold+.014*down+.023*land+.022*swat);
    body.rotation.x=pitch;
    body.rotation.z=.026*sin(phase)*m*(1-g)+.073*swat;
    const look=sin(1.48*time)*.12+.072*sin(.72*time);
    head.rotation.x=-.076+.028*breath+.114*m-.04*bounce-.31*bark+.67*dip
      -.58*pitch*action+.073*crouch+.057*fold+.089*down+.098*land+.213*swat-g*.10-.118*rock;
    head.position.set(0,.254-.134*dip-.018*crouch-.012*land-.022*g,.249+.032*dip+.012*crouch+.026*g);
    head.rotation.y=(look+(portrait?.48:0))*idle*(1-action)+.039*sin(phase)*m+.32*shake-.1*swat;
    head.rotation.z=(.063*sin(1.53*time)+.091*cos(.91*time)+.135*Math.pow(max(0,sin(.91*time)),4))*idle*(1-action)+.033*sin(phase)*m+.17*shake+.127*swat;
    // The same turn without the idle looking about, for a film.
    quietY=.039*sin(phase)*m+.32*shake-.1*swat;quietZ=.033*sin(phase)*m+.17*shake+.127*swat;
    // The heavy curls trail the head, float up on descent and settle after contact.
    earSwing+=(.13*crouch+.24*push+.47*up+.76*fold+.98*down-.31*land+.19*swat-earSwing)*(1-exp(-dt*16));
    for(let i=0;i<2;i++){
      const s=pair[i],e=ears[i];
      e.rotation.x=.043+.15*bark+.20*s*shake+.35*m+.32*m*(1-g)*sin(phase*2-.61)+earSwing;
      e.rotation.z=s*(.012+.012*breath+.12*m*(1+(1-g)*sin(phase*2-.6))+.4*max(0,earSwing)+.1*bark)-.53*head.rotation.z;
      // In a gallop they fly: up like two wings while she falls, and down with a slap when she lands.
      if(g){e.rotation.x+=g*.34+.42*flap;e.rotation.z+=s*(.74*g+.80*flap)}
    }
    if(time>blinkAt+.16)blinkAt=time+2.85+1.1*sin(.94*time);
    const blink=max(0,1-abs(time-blinkAt-.08)/.08);
    eyes.scale.y=.865-.825*blink;
    const pant=(1+sin(5.6*time))*.5;
    tongue.visible=!carry;
    jaw.rotation.x=carry?.30:.079+.044*pant+.12*m+.32*bark+.059*fold+.13*g;
    tongue.scale.z=.886+.071*pant+.109*m+.22*g;
    tongue.rotation.x=.042*pant+.055*m+g*(.10+.10*sin(phase*2-1));
    tailSweep+=(-.38*crouch-.64*push-.83*up-.54*fold-.2*down+.19*land-.32*swat-tailSweep)*(1-exp(-dt*15));
    tail.rotation.z=(.38+.18*m+.24*bark+.24*swat-.21*(up+fold+down))*sin(time*8.6+1.34*sin(time*2.2));
    tail.rotation.x=-.34+.12*breath+.105*bounce+tailSweep-g*(.62-.20*sin(phase-.6));
    // Keep stance targets in root coordinates while shoulders and hips move.
    // Solve the upper links only after placing each hock or wrist.
    const sp=sin(pitch),cp=cos(pitch);
    for(let i=0;i<legs.length;i++){
      const leg=legs[i],{front,side,x,z,H,upper}=leg;
      const fore=front>0,tap=fore&&side>0?swat:0;
      const t=(stride+(front*side<0?.5:0)+(front<0?.19*idle:0))%1;
      const duty=.58-.18*m;
      const swing=max(0,(t-duty)/(1-duty));
      const travel=t<duty?1-2*t/duty:-cos(PI*swing);
      const arc=sin(PI*swing);
      const length=min(.143,2.42*m*duty/(2*hz));
      upper.position.set(x+body.position.x,body.position.y-z*sp+x*.073*swat,z*cp+body.position.z);
      // The forepaws fold towards the chest as the rear paws finish driving
      // back. Let one side lead the other slightly instead of locking the pairs.
      const strideZ=fore?.085*push+.124*up+.067*fold+.123*down
        :-.045*push-.164*up+.036*fold-.083*down;
      const fast=g&&gait(i,front);
      const pawZ=z+(travel*length+front*.013)*(1-g)+(fast?g*fast.z:0)+side*(.007*idle+.019*(up+fold+down))
        +strideZ+.318*tap*(.55+.45*tap);
      const dz=pawZ-upper.position.z;
      const flightY=fore?.167*push+.182*up+.14*fold+.015*down
        :.008*push+.048*up+.115*fold+.106*down;
      const y=.030+(.024+.069*m)*min(1,3*m)*arc*(1-g)+(fast?g*fast.y:0)+flightY*(1-.074*side)
        +.46*tap+.061*sin(PI*tap);
      const ankle=(fore?-.068:-.255)+(m*arc*.61-.31*travel*m)*(1-g)+(fast?g*fast.ankle:0)+(fore?
        .27*crouch+.64*push+.78*up+.89*fold-.25*down+.2*land-1.37*tap
        :-.69*crouch+.13*push+.43*up-.46*fold-.16*down-.23*land);
      const back=dz+H*sin(ankle),vertical=upper.position.y-y-H*cos(ankle);
      const toe=m*.41*sin(tau*swing)*(1-g)+(fast?g*fast.toe:0)+(fore?
        .61*push+.79*up+.84*fold-.13*down-.68*tap
        :.13*push+.79*up+.45*fold+.32*down);
      solve(leg,back,vertical,ankle,toe);
      leg.py=y;leg.pz=pawZ;leg.ankle=ankle;leg.toe=toe;
      feet[i].set(upper.position.x,y,pawZ+.016);
    }
    if(pose&&pose.fun&&pose.fun.k>0)act(pose.fun,dt);else playing=false;
    // The front paws start their stance half a stride apart.
    return half!==(stride<.5)
  }
  // One leg in a gallop. On the ground it goes back exactly as fast as she goes ahead, so no paw
  // ever slides; in the air it folds up, swings far ahead and comes down already moving back.
  function gait(i,front){
    const o=bound,A=o.A,t=(stride-beats[i]+1)%1,fore=front>0;
    if(t<o.duty){
      const u=t/o.duty,off=smoothStep((u-.62)/.38);
      o.z=A*(1-2*u)+(fore?.035:-.012);o.y=.030*off;o.ankle=-.34*(1-u)+.42*off+.1*u;o.toe=.62*off
    }else{
      const u=(t-o.duty)/(1-o.duty),s=2*A*(1-o.duty)/o.duty,u2=u*u,u3=u2*u,up=sin(PI*Math.pow(u,.82));
      // A curve that leaves and arrives with the speed of the ground.
      o.z=-A*(2*u3-3*u2+1)-s*(u3-2*u2+u)+A*(3*u2-2*u3)-s*(u3-u2)+(fore?.035:-.012)+.03*up;
      o.y=.030*(1-u)*(1-u)+(fore?.165:.125)*up;o.ankle=.52*(1-u)+(fore?1.05:.72)*up-.34*u2;o.toe=.62*(1-u)*(1-u)+(fore?.55:.4)*sin(PI*u)*(1-u)
    }
    return o
  }
  // A post-pose for the bath. The next normal update clears the extra
  // rotational axes even if the player leaves halfway through the shake.
  function wash(paw=-1,shake=0,dt=1/60,wet=1-smoothStep((shake-.52)/.44)){
    washed=true;
    bathTime+=dt;
    if(wet>0){
      if(!coat)coat=dampCoat(root,body.material);
      coat(min(1,wet))
    }
    settle=min(1,settle+dt*5);
    const stance=smoothStep(settle);
    // Lower the old foot before transferring weight onto it.
    const which=shake>0||!legs[paw]?-1:paw;
    if(selected!==which){
      const down=min(dt,lifted*.135);
      lifted=max(0,lifted-down/.135);
      if(lifted<.0001){selected=which;lifted=pawTime=0}
      dt-=down
    }
    // Shift onto the other three feet, offer the paw, flex the toes under
    // the stream and plant it before the next rinse begins.
    const active=selected>=0&&which===selected;
    if(active)pawTime+=dt;
    const left=rinseTime-pawTime;
    if(active)lifted=max(0,min(1,(pawTime-.045)/.235,left/.213));
    const offer=smoothStep(lifted);
    const weight=active?max(offer,smoothStep(pawTime/.165)*smoothStep(left/.15)):offer;
    const side=weight*(legs[selected]?.side||0),fore=weight*(legs[selected]?.front||0);
    const rinse=offer*smoothStep((pawTime-.26)/.17)*smoothStep((left-.21)/.18);
    const wiggle=sin(14.4*(pawTime-.28))*rinse;
    const inspect=smoothStep((pawTime-.016)/.56)*smoothStep((left-.18)/.54)*weight;
    // From above the bath the neck hides the far forepaw. Reach across
    // the centre line for this one, opening the wrist as it goes forward.
    const far=selected===3?offer:0;

    // A short wind-up, then a twist travelling from nose to tail. The
    // heavier ears swing past the face and settle a little later.
    const t=min(1,max(0,shake)),wind=sin(PI*min(1,t/.15));
    const cycle=tau*(4.35*t-.12*sin(tau*t));
    const energy=smoothStep(t/.18)*smoothStep((.96-t)/.235);
    const lag=smoothStep((t-.045)/.18)*smoothStep((1-t)/.21);
    const whip=energy*sin(cycle),spine=energy*sin(cycle-1.06);
    const flap=lag*sin(cycle-1.62),squint=smoothStep(t/.115)*smoothStep((.95-t)/.20);
    // The camera is over her left shoulder. Look down the front of the
    // chest for a forepaw, but peer back along the ribs for a hind paw.
    const glance=smoothStep(bathTime/.54)*(1-smoothStep(t/.165)+smoothStep((t-.78)/.22));
    const tilt=.185+.135*sin(2.71*bathTime+.5)+.057*sin(4.66*bathTime);
    const checking=inspect*glance,attention=glance-checking;
    const lookDown=far?-.46:fore>0?.84:.585;
    const turn=far?-2.345:fore>0?side*.625-.235:-2.485-.092*side;
    body.position.x+=-.023*side+.022*spine;
    body.position.y-=.021*stance+.013*weight+.032*wind+energy*(.018+.007*cos(2*cycle));
    body.position.z-=.024*fore+.016*wind;
    body.rotation.x+=-.057*fore+.052*wind+.035*energy*cos(2*cycle-.48)+.012*wiggle;
    body.rotation.y=.083*spine-.144*attention+(fore>0?.05*side:-.17)*checking;
    body.rotation.y+=far*(.274-.173*checking);
    body.rotation.z+=.049*side+.159*spine;
    head.position.y-=.017*inspect+.021*wind+.011*energy;
    head.position.x+=-.042*attention+(fore>0?.028*side:-.056)*checking;
    head.position.z+=-.028*attention+(fore>0?.027:-.025)*checking;
    head.position.x+=far*(.078-.066*checking);
    head.position.z-=far*(.026+.051*checking);
    const h=head.rotation;
    h.set(h.x*(1-glance)-(.763+.04*sin(2.92*bathTime))*attention+lookDown*checking+
        .34*wind+.06*energy*cos(2*cycle),
      h.y*(1-glance)*(1-energy)-(2.10+.05*sin(2.3*bathTime))*attention+turn*checking+.47*whip-.21*wind,
      h.z*(1-glance)*(1-energy)-tilt*attention+(.127*side-.32*far)*checking+.4*whip-.12*wind,'YXZ');
    const flinch=weight*max(0,1-abs(pawTime-.243)/.082);
    eyes.scale.y*=(1+.093*attention)*(1-.946*squint)*(1-.78*flinch);
    jaw.rotation.x*=1-.86*squint-.55*checking;
    tongue.scale.z*=1-.63*squint-.45*checking;
    for(let i=0;i<2;i++){
      const e=ears[i],s=pair[i];
      e.rotation.x+=(.93*far-.57)*checking+.18*lag+.57*s*flap+.55*attention+.04*wiggle;
      e.rotation.z+=s*(.068*checking+.55*lag+.26*abs(flap))+.44*flap-.35*whip+.42*tilt*attention
    }
    tail.rotation.x+=.47*wet+.061*offer-.25*wind-.21*lag+.18*lag*cos(2*cycle-2.2);
    tail.rotation.z=tail.rotation.z*(1-.8*lag)*(1-.53*wet)+.82*lag*sin(cycle-2.7)+.061*wiggle;
    for(let i=0;i<legs.length;i++){
      const leg=legs[i],{upper,x,z,front,side,H}=leg;
      const hold=i===selected?offer:0,fore=front>0;
      const flick=i===selected?wiggle:0;
      const reach=i===3?far:0;
      const px=x+side*(.022*stance+.086*hold+.005*flick)-.192*reach;
      const py=.030+(fore?.112:.091)*hold+.031*sin(PI*hold)+.009*flick+.005*reach;
      const pz=z+front*.013+side*.007+(fore?.139:-.10)*hold*(.53+.47*hold)-.006*flick+.047*reach;
      upper.position.set(x,0,z).applyQuaternion(body.quaternion).add(body.position);
      const dx=px-upper.position.x,dy=upper.position.y-py;
      const cant=atan2(dx,dy),ankle=fore?-.068-.32*hold-.37*reach:-.255-.38*hold;
      upper.rotation.z=cant;
      leg.paw.rotation.z=-cant;
      solve(leg,pz-upper.position.z+H*sin(ankle),sqrt(dx*dx+dy*dy)-H*cos(ankle),
        ankle,-.37*hold-.14*flick+.21*sin(PI*hold));
      feet[i].set(px,py,pz+.016)
    }
  }

  // ---- Films: what `pose.fun` asks for, see antics.js. It is laid over the finished step of
  // update() and taken off again before the next one, so whoever sends no film gets the old Lili.
  const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion();
  const mix=(a,b,k)=>a+(b-a)*k,hold=(v,a,b)=>max(a,min(b,v)),share=v=>max(0,min(1,v||0));
  const v1=V(),v2=V(),v3=V(),v4=V(),q1=Q(),q2=Q(),q3=Q(),euler=new T.Euler(),basis=new T.Matrix4(),lateral=V(1,0,0),hang=V(0,-1,0),none=Q();
  supple(body.material);
  // Dirty paws, see paw-mud.js: before the parts get programs of their own.
  const mud=muddy(body.material,{legs,body,head});
  const dry=body.material,fluff=dry.uniforms.puff,crowned=limber(head,dry,[0,0,0],[0,1,-9,1]);
  const NECK=V(0,.03,.155),TOP=V(0,.224,.094),FULL=TOP.length(),AXIS=TOP.clone().normalize();
  const back=limber(body,dry,NECK.toArray(),[-.01,5.6,-.02,9]);
  const lobes=ears.map(e=>limber(e,dry,[0,.01,-.012],[0,-5.9,-9,1])),plume=limber(tail,dry,[0,0,0],[.03,4.4,-9,1]);
  const bendy=[back,plume].concat(lobes);
  crowned.snout.value=1;limber(jaw,dry,[0,0,0],[0,1,-9,1]);jaw.material.uniforms.puff={value:0};
  const spots=(parent,...at)=>{const o=new T.Object3D();o.position.set(...at);parent.add(o);return o};
  // What hangs on the bending trunk moves with it: `n` is the share of the neck, `w` of the waist.
  const riders=[],rider=(n,w,...at)=>{const o=spots(body,...at);riders.push({o,n,w,home:o.position.clone()});return o};
  // A collar somebody has hung on the spine belongs to the neck. At rest this is the same place.
  const scruff=new T.Group();scruff.name='Scruff';body.add(scruff);
  const pads=[2,3].map(i=>spots(legs[i].paw,0,-.024,.018));
  const points={
    tongue:spots(tongue,0,-.012,.111),nose:spots(head,0,-.028,.228),crown:spots(head,0,.158,-.012),brow:spots(head,0,.06,.08),
    cheek:[spots(head,-.05,-.022,.052),spots(head,.05,-.022,.052)],
    neck:rider(1,1,0,.15,.262),nape:rider(1,1,0,.185,.122),chest:rider(0,1,0,-.02,.262),back:rider(0,1,0,.07,.1),belly:rider(0,.55,0,-.10,-.02),
    tail:spots(tail,0,.18,-.112),paw:pads[0],hands:pads
  };
  let filmed=false,playing=false,quietY=0,quietZ=0,wagging=0,lens=1,washing=0;
  const bq=Q(),bp=V(),size=V(1,1,1),qw=Q(),qn=Q(),cq=Q(),gaze=Q(),nod=Q(),stare=Q(),long=V(),crown=V(),tip=V();
  const P=V(),knee=V(),Qf=Q(),Qp=Q(),thigh=Q(),down=V(),side3=V(),fore3=V(),up3=V();
  // Turn `v` by a share of `q`, the same sum as in the shader.
  const part=(v,q,k)=>{q1.set(q.x*k,q.y*k,q.z*k,1-k+q.w*k).normalize();return v.applyQuaternion(q1)};
  const upright=q=>{if(q.w<0)q.set(-q.x,-q.y,-q.z,-q.w);return q};
  const waisted=(v,k=1)=>{v.z+=.02;part(v,qw,k);v.z-=.02;return v};
  const outside=v=>v.multiply(size).applyQuaternion(bq).add(bp);
  const inside=v=>v.sub(bp).applyQuaternion(q1.copy(bq).conjugate()).divide(size);
  const turnTo=(q,x,y,z,order='YXZ')=>q.setFromEuler(euler.set(x,y,z,order));

  // The tongue is a soft strip. Three rings stay in the mouth, ten go out over the lip and
  // follow a curve: down over the lip, up past the nose, or wherever its own weight pulls it.
  const strip=(()=>{
    const {position,normal}=tongue.geometry.attributes,P0=position.array.slice(),N0=normal.array.slice();
    position.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage);
    tongue.geometry.computeBoundingSphere();tongue.geometry.boundingSphere.radius=.24;
    const around=12,rings=12,lip=.088;let out=false;
    // `bx by` is how far the free end turns, sideways and up, in radians.
    function lay(far,bx,by,cup,w,end){
      const P1=position.array,N1=normal.array,turn=sqrt(bx*bx+by*by),dx=turn>1e-4?bx/turn:0,dy=turn>1e-4?by/turn:1;
      const start=.02+.14*max(0,dy)*min(1,turn),L=.112*far;
      let y=0,x=0,z=0,s=0,n=0;
      for(let i=0;i<=rings;i++){
        const t=(i-2)/(rings-2),u=t<=0?0:1-(1-t)**1.7,to=i===0?0:i===1?.045:lip+L*u;
        // Small steps along the curve, so that a long ring to ring way stays round.
        for(let j=0;j<4;j++){
          const ds=(to-s)/4,m=L>1e-4?hold(((s+ds*(j+.5)-lip)/L-start)/(.93-start),0,1):0,a=turn*m;
          x+=dx*sin(a)*ds;y+=dy*sin(a)*ds;z+=cos(a)*ds
        }
        s=to;
        const m=L>1e-4?hold(((s-lip)/L-start)/(.93-start),0,1):0,a=turn*m,ca=cos(a),sa=sin(a);
        const round=u>.67?sqrt(max(0,1-((u-.67)/.33)**2)):1;
        const wide=(i===0?0:i===1?.017:mix(.021,.0295,smoothStep(u*2.1)))*round,thick=(i===0?0:mix(.0094,.0064,u))*round;
        for(let c=0;c<=around;c++,n+=3){
          const g=tau*c/around,ax=sin(g),ay=cos(g),spoon=cup*ax*ax*wide*.55*(i>1?1:0);
          // Across, up and along the strip: a turn about the axis in the lip that bends it.
          const lx=ax*wide,ly=ay*thick+spoon-(c%around||i<2?0:.0028*(1-u)),along=lx*dx+ly*dy,rest=lx-along*dx,rise=ly-along*dy;
          const X=x+rest+along*dx*ca,Y=y+rise+along*dy*ca,Z=z-along*sa;
          P1[n]=mix(P0[n],X,w);P1[n+1]=mix(P0[n+1],Y,w);P1[n+2]=mix(P0[n+2],Z,w);
          const mx=ax*.4-cup*ax*.8*max(0,ay),my=.62+.6*ay,o=mx*dx+my*dy,p=N0[n+2]*(i<1?1:0)+(i>10?.6:0);
          N1[n]=mx-o*dx+(o*ca+p*sa)*dx;N1[n+1]=my-o*dy+(o*ca+p*sa)*dy;N1[n+2]=-o*sa+p*ca
        }
      }
      position.needsUpdate=normal.needsUpdate=true;out=true;
      return end.set(mix(0,x,w),mix(-.012,y,w),mix(.111,z,w))
    }
    function away(){
      if(!out)return;
      position.array.set(P0);normal.array.set(N0);position.needsUpdate=normal.needsUpdate=true;out=false
    }
    return {lay,away}
  })();

  // Eyelids. The dark rim round each eye becomes a lid of clipped fur that comes down over the
  // ball, its lash line goes with it, and right at the end the ball gives way: a happy arc.
  const lids=(()=>{
    const {position,normal,color:tint,uv}=eyes.geometry.attributes,P0=position.array.slice(),N0=normal.array.slice(),C0=tint.array.slice(),U0=uv.array.slice();
    const each=position.count/2,cord0=273+315+294,shade=color(0x888685),lash=color(0x1c1517);
    let was=0,furry=false,across=0,ca=1,sa=0;
    // The outer corner hangs lower, otherwise half an eye looks angry and not in love.
    const edge=(l,k)=>mix(.35,mix(1.60,2.30,l*l),k)+.62*l*k*(1.35-k);
    // l across the eye, v up, d ahead, all from the middle of the ball.
    function put(i,l,v,d,w){
      const A=position.array;
      A[i]=mix(P0[i],across+l*ca+d*sa,w);A[i+1]=mix(P0[i+1],v,w);A[i+2]=mix(P0[i+2],.081-l*sa+d*ca,w)
    }
    function close(k){
      if(k===was)return;
      if(!was)for(const a of [position,normal,tint])a.setUsage(T.DynamicDrawUsage);
      was=k;
      const A=position.array,B=normal.array,C=tint.array;
      // A closed lid wears the clipped fur of the face, the rim of an open eye is bare skin.
      if(furry!==k>.05){
        furry=k>.05;uv.array.set(U0);uv.needsUpdate=true;
        if(furry)for(let m=0;m<2;m++)for(let i=0;i<273;i++){const n=(m*each+i)*2;uv.array[n]=.2+.09*(i%21)/20+.4*m;uv.array[n+1]=.1+.07*(i/21|0)/12}
      }
      if(!k){A.set(P0);B.set(N0);C.set(C0);position.needsUpdate=normal.needsUpdate=tint.needsUpdate=true;return}
      const e=smoothStep(k/.22),gone=smoothStep((k-.62)/.34);
      for(let m=0;m<2;m++){
        const s=pair[m],o=m*each;
        across=s*.0475;ca=cos(s*.45);sa=sin(s*.45);
        for(let i=0;i<273;i++){
          const iy=i/21|0,u=tau*(i%21)/20,l=-cos(u),f=iy/12*edge(l*s,k),h=sin(f),n=(o+i)*3;
          put(n,l*h*.0212,cos(f)*.0186,sin(u)*h*.0166,e);
          const nx=l*h,ny=cos(f),nz=sin(u)*h,t=.98-.34*max(0,ny);
          B[n]=mix(N0[n],nx*ca+nz*sa,e);B[n+1]=mix(N0[n+1],ny,e);B[n+2]=mix(N0[n+2],nz*ca-nx*sa,e);
          C[n]=mix(C0[n],shade.r*t,e);C[n+1]=mix(C0[n+1],shade.g*t,e);C[n+2]=mix(C0[n+2],shade.b*t,e)
        }
        for(let i=273;i<each;i++){
          const n=(o+i)*3;
          if(i>=cord0&&i<cord0+66){
            const j=(i-cord0)/6|0,l=(j/5-1)*.97,f=edge(l*s,k),h=sin(f),c=tau*((i-cord0)%6)/5,r=(.0019+.0019*k)*(1-.5*l**4);
            put(n,l*h*.0222,cos(f)*.0188+r*sin(c),sqrt(max(0,1-l*l))*h*.0168+r*cos(c),e);
            B[n+1]=mix(N0[n+1],.2,e);
            C[n]=mix(C0[n],lash.r,e);C[n+1]=mix(C0[n+1],lash.g,e);C[n+2]=mix(C0[n+2],lash.b,e);continue
          }
          // The gleam slips down before the lid, or it would shine through, and it stays: an eye without it is dead.
          const gleam=i>=cord0&&i<cord0+194,deep=.02*gone-(gleam?.0024*e:0);
          A[n]=P0[n]-sa*deep;A[n+1]=P0[n+1]*(1-.4*gone)-(gleam?.009*min(1,k*1.4):0);A[n+2]=P0[n+2]-ca*deep
        }
      }
      position.needsUpdate=normal.needsUpdate=tint.needsUpdate=true
    }
    return close
  })();

  // Ears hang on springs: they lag behind the head, swing on, and always know where down is.
  const flaps=ears.map(()=>({at:V(),v:V(),aim:V(),root:V()}));

  function strike(){
    filmed=false;
    body.rotation.y=0;body.scale.set(1,1,1);head.scale.set(1,1,1);
    for(const e of ears)e.rotation.y=0;
    tail.rotation.y=0;jaw.rotation.y=jaw.rotation.z=0;tongue.rotation.y=tongue.rotation.z=0;
    for(const {upper,shin,heel,paw} of legs)for(const o of [upper,shin,heel,paw])o.rotation.set(0,0,0);
    eyes.scale.set(.978,.865,1);lids(0);strip.away();points.tongue.position.set(0,-.012,.111);points.tail.position.set(0,.18,-.112);
    for(const u of bendy)u.limber.value=0;
    fluff.value=0;
    for(const {o,home} of riders)o.position.copy(home);
    scruff.position.set(0,0,0);scruff.quaternion.copy(none)
  }

  // One leg from a joint to a foot, in any direction: the knee stays in the plane across `hinge`.
  function limb(leg,i,joint,hinge){
    const {L,M,H,front,upper,shin,heel,paw}=leg;
    knee.set(0,H,0).applyQuaternion(Qf).add(P);
    down.subVectors(knee,joint);
    const D=hold(down.length(),.052,(L+M)*.9992);down.normalize();
    const bend=front*acos(hold((D*D-L*L-M*M)/(2*L*M),-1,1)),u=atan2(M*sin(bend),L+M*cos(bend));
    up3.copy(down).negate();side3.copy(hinge).addScaledVector(up3,-hinge.dot(up3)).normalize();fore3.crossVectors(side3,up3);
    thigh.setFromRotationMatrix(basis.makeBasis(side3,up3,fore3));
    upper.position.copy(joint);
    upper.quaternion.copy(thigh).multiply(q2.setFromAxisAngle(lateral,u));
    shin.quaternion.setFromAxisAngle(lateral,-bend);
    q3.copy(upper.quaternion).multiply(shin.quaternion).conjugate();
    heel.quaternion.copy(q3).multiply(Qf);
    paw.quaternion.copy(q3.copy(Qf).conjugate()).multiply(Qp);
    // The foot is where the leg really ends, also when it was asked too much.
    P.copy(joint).addScaledVector(down,D).sub(v4.set(0,H,0).applyQuaternion(Qf));
    v4.set(0,0,.016).applyQuaternion(Qp);
    feet[i].set(P.x+v4.x,P.y,P.z+v4.z)
  }

  // The trunk: where the hips are, how steep the back, how much waist and shoulders add.
  const trunk={x:0,y:0,z:0,slope:0,waist:0,roll:0,yaw:0,wy:0,wr:0},step={ankle:0,toe:0,yaw:0,splay:0,hop:0};
  function lie(w,y,z,slope,waist){
    if(!w)return;
    trunk.y=mix(trunk.y,y,w);trunk.z=mix(trunk.z,z,w);trunk.slope=mix(trunk.slope,slope,w);trunk.waist=mix(trunk.waist,waist,w)
  }
  function place(){
    turnTo(bq,-trunk.slope,trunk.yaw,trunk.roll);turnTo(qw,-trunk.waist,trunk.wy,trunk.wr);upright(qw);
    bp.set(trunk.x,trunk.y,trunk.z).sub(v1.set(0,0,-.162).multiply(size).applyQuaternion(bq));cq.copy(bq).multiply(qw)
  }
  // Leads a foot from where it stands to where a pose wants it, with a little hop.
  function go(w,x,y,z,ankle,toe,yaw,splay){
    if(!w)return;
    P.set(mix(P.x,x,w),mix(P.y,y,w)+(y<.05?step.hop*sin(PI*w):0),mix(P.z,z,w));
    step.ankle=mix(step.ankle,ankle,w);step.toe=mix(step.toe,toe,w);step.yaw=mix(step.yaw,yaw,w);step.splay=mix(step.splay,splay,w)
  }
  const gust=(t,a,b)=>smoothStep((t-a)/.13)*smoothStep((b-t)/.2);

  function act(f,dt){
    // Yawning, washing a paw, racing for joy, in the harness, a leg against a post: each is made of what is here already.
    const k=share(f.k),yawn=share(f.yawn)*k,groom=share(f.groom)*k,whee=share(f.whee)*k,haul=share(f.pull)*k,post=hold(f.hike||0,-1,1)*k,hike=abs(post),pawed=f.groomSide>0?1:-1;
    washing=groom?washing+dt:0;
    // Four strokes over the paw, then she looks at it for a moment and goes on.
    const bath=(f.groomAt||washing)%2.6,stroke=groom*smoothStep(bath/.15)*smoothStep((2.05-bath)/.2),licks=sin(bath*tau*1.95-1.2);
    const sit=max(share(f.sit)*k,groom),rear=share(f.rear)*k,bow=share(f.bow)*k,over=share(f.back)*k;
    const lay=share(f.offer),low=share(f.low)*k,skid=share(f.skid)*k,flat=share(f.splat)*k,wind1=max(share(f.wind)*k,.85*whee);
    const grab=share(f.hands)*k,high=share(f.paw)*k,want=share(f.aim)*k,far=tongue.visible?max(share(f.tongue)*k,.30*yawn,.62*whee,.72*stroke):0;
    // On her back nobody licks: there the tongue only hangs.
    const lap=mix(hold(f.lap||0,-1,1),max(.55*yawn,licks*groom),max(yawn,groom))*min(1,far*2.5)*(1-over);
    const shut=max(share(f.shut)*k,smoothStep(yawn/.6),.42*stroke),wide=max(share(f.wide)*k,.6*whee)*(1-yawn),mouth=max(share(f.mouth)*k,1.12*yawn,.62*whee),puff=share(f.puff)*k,droop=max(share(f.droop)*k,.55*yawn,.8*haul),wag=share(f.wag)*k;
    const neck=hold(hold(f.neck||0,-1,1)*k+.85*haul+.25*yawn+.35*groom,-1,1),squash=hold(f.squash||0,-1,1)*k;
    const hx=(f.hx||0)*k-.50*yawn-.10*whee-.10*haul-.10*hike+(.58+.10*licks*stroke)*groom,hy=(f.hy||0)*k-.30*post+.16*pawed*groom,hz=(f.hz||0)*k+.05*post-.16*pawed*groom;
    const base=body.rotation.x,fresh=!playing;
    filmed=playing=true;
    if(fresh)gaze.copy(none);

    // The shake-off. It starts at the nose and runs to the tip of the tail: every part does the
    // same a little later, starts later and stops later. First a deep breath, at the end all the fur stands.
    const t=share(f.twist),on=t>0&&t<1?k:0,wind=on*sin(PI*min(1,t/.15));
    const round=tau*(5.6*t-.15*sin(tau*t));
    const roll0=on*gust(t,.07,.80)*sin(round),roll1=on*gust(t,.10,.84)*sin(round-.55),roll2=on*gust(t,.13,.88)*sin(round-1.05),
      roll3=on*gust(t,.17,.92)*sin(round-1.75),roll4=on*gust(t,.22,1)*sin(round-2.7);
    const storm=on*gust(t,.08,.9),fluffy=t>0?k*smoothStep((t-.62)/.2):0;

    // ---- Where the trunk goes: the hips, the slope of the back, the waist.
    trunk.x=body.position.x;trunk.y=body.position.y+.162*sin(base);trunk.z=body.position.z-.162*cos(base);
    trunk.slope=-base;trunk.waist=trunk.yaw=trunk.wy=trunk.wr=0;trunk.roll=body.rotation.z;
    lie(sit,.121,-.128,1.02,-.24);
    lie(rear,.374,-.065,1.14,-.16);
    lie(bow,.372,-.175,-.80,.34);
    // On the sly: the belly over the grass, the legs step on. And braking: the seat goes down, the forelegs are stiff.
    lie(low,.215,trunk.z,-.02,.05);lie(skid,.235,-.205,.50,-.10);
    // Flat on her belly, all four apart, as one slides down a hill.
    lie(flat,.152,-.11,.05,.02);
    // The harness: the breast goes down between the shoulders, whatever the legs are doing.
    if(haul){trunk.y-=.034*haul;trunk.z+=.012*haul;trunk.slope-=.17*haul;trunk.waist-=.05*haul}
    // Three legs carry her: the weight goes over to the other side, and that hip comes up.
    if(hike){trunk.x-=.040*post;trunk.y-=.010*hike;trunk.yaw+=.07*post;trunk.wy-=.06*post}
    const stand=(1-sit)*(1-rear)*(1-bow)*(1-over)*(1-flat);
    wagging+=dt*(9+12*wag);
    const wiggle=sin(wagging)*wag;
    trunk.yaw+=.10*wiggle*(1-.6*sit);trunk.wy-=.13*wiggle*(1-.6*sit);trunk.roll+=.05*cos(wagging)*wag*stand;
    trunk.roll+=.46*roll3+.07*high+.20*post;trunk.wr-=.15*post;trunk.wr+=.64*roll2-.46*roll3;trunk.x+=-.034*roll3+.012*high;
    trunk.y-=(.045*wind+.03*storm+.008*storm*cos(2*round))*(1-.6*sit);trunk.z-=.02*wind;trunk.slope+=-.05*wind;trunk.waist-=.10*wind;
    // On her back: down, over one side, up with the paws. The lens is on the side she turned
    // her head to when she went down; half way she does not change her mind.
    if(fresh||over<.02)lens=(f.hy||0)<0?-1:1;
    const turnover=2.94*smoothStep((over-.12)/.88)*lens;
    if(over){
      const c=cos(turnover),s=sin(turnover),flat=sqrt((.100*s)**2+(c>0?.140*c:.090*c)**2);
      trunk.y=mix(trunk.y,flat+.012,smoothStep(over/.45));trunk.z=mix(trunk.z,-.162,over);trunk.slope=mix(trunk.slope,-.03,over);trunk.waist=mix(trunk.waist,-.24,over);
      trunk.roll=trunk.roll*(1-over)+turnover
    }
    const tall=1+.17*squash,thin=1/sqrt(tall),lying=sin(trunk.slope)**2;
    trunk.wr-=.16*lens*over;trunk.wy+=.20*over*wag*sin(wagging*.5);
    size.set(thin,mix(tall,thin,lying),mix(thin,tall,lying));
    // Squash bends the legs; a stretch can only straighten them, the rest is neck and back.
    trunk.y+=(trunk.y-.03)*.24*min(0,squash)+.02*max(0,squash);

    place();

    // ---- Tongue and jaw first: the head has to know how far the tip is.
    const opened=max(.09+.52*mouth,far*(.24+.13*abs(lap)));
    jaw.rotation.x=mix(jaw.rotation.x,max(opened,.09),k)*(1-.5*storm)+.16*storm+.05*roll1;jaw.rotation.z=.17*on*gust(t,.1,.9)*sin(round-1.1);
    const slack=.33*storm;
    let drawn=max(far,slack*(tongue.visible?1:0));
    const w=smoothStep(drawn*4);
    // Its own weight pulls it down, wherever down is for this head.
    // Against a face the tip cannot curl under: it lies on the chin, and the stroke ends in a flick.
    const loose=1-abs(lap);
    tongue.rotation.x=mix(tongue.rotation.x,-jaw.rotation.x*(.10+.25*want+.45*max(0,lap)),w);tongue.scale.z=mix(tongue.scale.z,1,w);
    // A negative reach tucks the panting tongue safely behind the teeth during a bite.
    if(f.tongue<0)tongue.scale.z*=1-.72*share(-f.tongue)*k;
    down.set(0,-1,0).applyQuaternion(q2.copy(gaze).conjugate()).applyAxisAngle(lateral,-jaw.rotation.x-tongue.rotation.x);
    // On her back it falls out at the corner of the mouth, not over the nose.
    let sx=down.x,sy=down.y;
    if(sy>0){sx+=(sx<0?-1.4:1.4)*sy;sy*=.12}
    const sag=loose*(.80+.3*over)*atan2(hypot(down.x,down.y),down.z)/max(.05,hypot(sx,sy));
    if(w)strip.lay(drawn,sx*sag-1.5*roll1-.5*storm*sin(round-1.4),sy*sag*(1-.5*want)+(lap>0?mix(1.95,1.35,want):mix(2.6,.85,want))*lap,.9*max(0,lap)-.35*max(0,-lap)+.25,w,tip);else{strip.away();tip.set(0,-.012,.111)}
    points.tongue.position.copy(tip);
    tip.z*=tongue.scale.z;tip.applyQuaternion(tongue.quaternion).add(tongue.position).applyQuaternion(jaw.quaternion).add(jaw.position);
    // Without a tongue she reaches with her nose.
    const plump=1+.05*puff+.03*mouth;head.scale.set(plump,1+.02*puff,1);
    v2.copy(points.nose.position).lerp(tip,smoothStep((far-.08)/.14));tip.copy(v2).multiply(head.scale);

    // ---- Head and neck without a target.
    const level=base+head.rotation.x,ey=mix(head.rotation.y,quietY,k),ez=mix(head.rotation.z,quietZ,k);
    turnTo(gaze,level+hx-.16*bow-.05*sit+.33*wind+.05*storm*cos(2*round),ey+hy+.34*roll0-.2*wind,ez+hz+.82*roll0-.14*wind);
    const keep=min(1,sit+rear+bow+abs(neck)+storm);
    turnTo(nod,-.10*sit+.10*bow+(neck>0?.72*neck:-.12*neck)+.12*wind,.3*hy,.12*hz+.55*roll1);
    nod.slerp(cq,1-keep);
    long.copy(TOP).addScaledVector(AXIS,(neck>0?.065:.06)*neck+.035*squash);
    long.applyQuaternion(nod).applyQuaternion(q2.copy(cq).conjugate());
    if(over){
      // The neck lies on the ground, the face looks to the side and a little up.
      const u=smoothStep((over-.1)/.8);
      v2.copy(long).applyAxisAngle(lateral,1.27);long.lerp(v2,u).setLength(mix(FULL,.235,u));
      v1.set(lens*.86,.50,.10).normalize();v2.set(lens*.5,-.75,.4);v3.crossVectors(v2,v1).normalize();v2.crossVectors(v1,v3);
      q2.setFromRotationMatrix(basis.makeBasis(v3,v2,v1)).multiply(turnTo(q3,hx,0,hz));
      // First the head rolls over with the body, then it turns to whoever is looking.
      gaze.premultiply(turnTo(q3,0,0,turnover)).slerp(q2,smoothStep((over-.42)/.5))
    }

    // ---- Forepaws on something, mouth on something: the body comes to help. A few rounds of
    // «how much is missing», each of them moves hips and slope a little.
    let z0=trunk.z;
    if(grab||want){
      const s0=trunk.slope,y0=trunk.y,up=max(rear,grab);
      const deep=mix(-.46,-.62,up),steep=mix(.03,.30,up),slide=mix(.11,.15,up)*(1-.75*sit);
      waisted(v2.copy(NECK).add(long));outside(v2).add(v1.copy(tip).applyQuaternion(gaze));
      const tx=mix(v2.x,f.ax||0,want),ty=mix(v2.y,f.ay||0,want),tz=mix(v2.z,f.az||0,want);
      // Chin from below: the higher the target, the more she looks up, and the nose follows the lap.
      waisted(v2.copy(NECK));outside(v2);stare.copy(gaze);
      const ahead=max(.12,hypot(tx-v2.x,tz-v2.z)),side=atan2(tx-v2.x,max(.05,tz-v2.z));
      let pitch=-.55*atan2(ty-v2.y-.17,ahead)-.06*far-.20*lap*far;const p0=pitch;
      // For something low the elbows bend before the neck does.
      if(want)trunk.slope+=(1-up)*(1-sit)*want*.95*min(0,ty-.50);
      for(let n=0;n<7;n++){
        place();let ex=0,eyy=0,ezz=0;
        if(grab){
          waisted(v2.set(0,-.03,.184));outside(v2);
          v1.set(0,(f.hh||0)+.075-v2.y,(f.hd||0)-.035-v2.z);const l=v1.length(),free=mix(.5,.285,grab);
          if(l>free){v1.multiplyScalar((l-free)/l);eyy+=v1.y;ezz+=v1.z}
        }
        if(want){
          gaze.copy(stare).slerp(turnTo(q2,pitch+hx,side+hy,hz+ez),want);
          q3.copy(bq).conjugate().multiply(gaze);
          crown.set(tx,ty,tz);inside(crown).sub(v1.copy(tip).applyQuaternion(q3));
          crown.z+=.02;crown.applyQuaternion(q2.copy(qw).conjugate());crown.z-=.02;
          long.copy(crown).sub(NECK);
          const l=long.length(),fit=hold(l,.175,.29);
          v1.copy(long).multiplyScalar((l-fit)/l);long.setLength(fit);
          // The neck does not fold back on itself, and it goes no deeper than to the paws.
          const a=atan2(long.z,long.y),b=hold(a,-.35,2.15);
          if(a!==b){const h=hypot(long.y,long.z);v1.y+=long.y-h*cos(b);v1.z+=long.z-h*sin(b);long.y=h*cos(b);long.z=h*sin(b)}
          v1.applyQuaternion(cq);ex+=v1.x;eyy+=v1.y;ezz+=v1.z
        }
        if(n===6)break;
        pitch=hold(pitch-1.6*eyy*want,p0-.75,p0+.45);
        const arm=.32*max(.3,cos(trunk.slope));
        trunk.z=hold(trunk.z+.62*ezz,z0-slide,z0+slide*(1-.4*up));trunk.x=hold(trunk.x+.5*ex,-.07,.07);
        trunk.slope=hold(trunk.slope+.55*eyy/arm,s0+deep,s0+steep);
        if(up)trunk.y=hold(trunk.y+.25*eyy,y0-.05,y0+.022*up);
        // Never off the ground: a leg is as long as it is.
        trunk.y=min(trunk.y,.024+sqrt(.158-(trunk.z-mix(-.175,-.10+.5*(trunk.z-z0),rear))**2))
      }
    }

    // ---- Now everything takes its place.
    body.position.copy(bp);body.quaternion.copy(bq);body.scale.copy(size);
    const l=long.length();
    qn.setFromUnitVectors(AXIS,v1.copy(long).divideScalar(l));upright(qn);
    // A share of the roll goes into the neck, or the collar would stand still under a shaking head.
    if(storm||hz||hy)qn.multiply(q2.setFromAxisAngle(AXIS,.3*(hy+.6*roll1)));
    back.limber.value=1;back.reach.value.copy(AXIS).multiplyScalar(l-FULL);
    back.bend.value.set(qn.x,qn.y,qn.z,qn.w);back.waist.value.set(qw.x,qw.y,qw.z,qw.w);
    for(const {o,n,w:q,home} of riders){
      v1.copy(home);
      if(n){v1.sub(NECK).addScaledVector(AXIS,l-FULL);part(v1,qn,n).add(NECK)}
      o.position.copy(waisted(v1,q))
    }
    scruff.quaternion.copy(qw).multiply(qn);scruff.position.copy(waisted(v1.copy(NECK).negate().addScaledVector(AXIS,l-FULL).applyQuaternion(qn).add(NECK)));
    if(!scruff.children.length)for(const c of body.children)if(c.name==='Collar'){scruff.add(c);break}
    v2.subVectors(head.position,v1.set(0,.254,.249)).multiplyScalar(1-want);
    head.position.copy(waisted(v1.copy(NECK).add(long))).add(v2);
    head.quaternion.copy(bq).conjugate().multiply(gaze);
    crown.copy(head.position);outside(crown);
    fluff.value=min(1.2,puff+fluffy);

    // ---- Feet. `go` leads one from where it stands to where a pose wants it.
    for(let i=0;i<4;i++){
      const leg=legs[i],{front,side,x,z,upper}=leg,fore=front>0;
      P.set(upper.position.x,leg.py,leg.pz);
      step.ankle=leg.ankle;step.toe=leg.toe;step.yaw=step.splay=0;step.hop=fore||rear?.012:.03;
      P.x+=side*(.03*min(1,wind+storm)+.012*k*stand);
      if(fore){
        go(sit,side*.056,.030,.092,-.05,0,side*.08,0);
        go(bow,side*.078,.030,.318,-1.22,0,side*.06,-side*.25);go(skid,side*.088,.030,.395,-.62,-.18,side*.08,0);
        if(rear){
          // Nothing to lean on: she begs, wrists hanging.
          waisted(v2.set(side*.055,-.155,.215));outside(v2);go(rear*(1-grab),v2.x,v2.y,v2.z,.10,1.0,0,-side*.2)
        }
        go(flat,side*(.185+.015*sin(time*17+side)),.034,.330,-1.32,.10,side*.42,-side*.55);
        go(grab,side*(f.hw||.056),(f.hh||0)+.026,(f.hd||0)-.018,-.75,.05,0,-side*.15);
      }else{
        go(sit,side*.112,.031,.004,-1.24,0,side*.42,side*.72);
        go(rear,side*.074,.030,-.10+.5*(trunk.z-z0),-.34,0,side*.12,side*.15);
        go(bow,side*.082,.030,-.20,-.30,0,side*.1,side*.12);go(skid,side*.105,.030,.055,-1.0,-.1,side*.2,side*.35);
        go(flat,side*(.180+.012*sin(time*15+side)),.050,-.400,1.18,1.35,-side*.45,side*.6)
      }
      turnTo(Qf,step.ankle,step.yaw,0);turnTo(Qp,step.toe,step.yaw,0);
      // The shoulder blade slides: under a sitting dog the legs come forward to the breast.
      if(fore)waisted(v3.set(x,-.05*sit-.03*max(grab,high)*(1-sit),z+.012*sit+.03*max(grab,high)));else v3.set(x,0,z);
      side3.set(cos(step.splay),0,-sin(step.splay));
      v2.copy(side3).applyQuaternion(fore?cq:bq);side3.lerp(v2,k).normalize();v2.copy(side3);
      if(high&&fore&&side===(f.lefty?1:-1)){
        // High five: the pad looks ahead, the wrist is bent back, the elbow stays low.
        v1.set(f.px||0,f.py||0,f.pz||0);const s=.7*atan2(v1.x-x,max(.05,v1.z));
        // Or it is laid into a hand: then the pad looks down.
        Qf.slerp(turnTo(q2,mix(-1.12,-.5,lay),s,0),high);Qp.slerp(turnTo(q2,mix(-1.45,.08,lay),s,0),high);
        P.lerp(v1.sub(v4.copy(pads[0].position).applyQuaternion(Qp)),high);
        // Up in a curve before the breast: straight past the shoulder the elbow would snap over.
        P.z+=.13*sin(PI*high)
      }
      if(haul&&!fore){P.z-=.035*haul*stand;Qf.premultiply(turnTo(q2,.16*haul*stand,0,0))}
      if(hike&&!fore&&side*post>0){
        // The whole leg turns up sideways about the hip, folded, the paw hangs from the hock.
        const u=smoothStep(hike),r=1.32*u*side;
        v1.set(x,0,z);outside(v1);v4.subVectors(P,v1);v4.set(mix(v4.x,0,u),mix(v4.y,-.262,u),mix(v4.z,-.075,u));
        turnTo(q2,.10*u,-.12*side*u,r);P.copy(v4.applyQuaternion(q2)).add(v1);
        Qf.slerp(turnTo(q3,-.62,0,0),u).premultiply(q2);Qp.slerp(turnTo(q3,.35,0,0),u).premultiply(q2);v2.set(1,0,0).applyQuaternion(q2)
      }
      if(groom&&fore&&side===pawed){
        // The paw comes up under the chin and hangs there, the tongue goes over the back of it.
        v1.copy(tip).applyQuaternion(gaze).add(crown);
        const u=smoothStep(groom),reach=mix(.03,0,stroke);
        P.lerp(v1.set(mix(v1.x,side*.03,.4),v1.y-.052-.012*licks*stroke-.03*(1-stroke),v1.z-.018+reach),u);P.z+=.10*sin(PI*u);
        Qf.slerp(turnTo(q2,.92,0,0),u);Qp.slerp(turnTo(q2,.95+.10*licks*stroke,0,0),u)
      }
      if(over){
        const u=smoothStep((over-.06)/.7),kick=side*lens<0&&!fore?hold(f.kick||0,-1,1)*over:0,twitch=.012*sin(time*2.1+i*1.7)*over;
        if(fore)waisted(v1.set(side*.072,-.165+twitch,.245));else v1.set(side*(.115+.01*kick),-.240+twitch+.03*kick,-.12+.09*kick);
        P.lerp(outside(v1),u);
        // The two legs of the side she lands on stretch out on the ground and pass under her.
        P.x+=side*.05*sin(PI*u);P.z+=front*(side*lens<0?.17:.05)*sin(PI*min(1,u*1.15));
        Qf.slerp(turnTo(q2,fore?1.15:-.75+.5*kick,fore?0:side*.4,0).premultiply(bq),u);
        Qp.slerp(turnTo(q2,fore?1.9:-.1+.9*kick,fore?0:side*.4,0).premultiply(bq),u);
        // Rolling over, no toe goes through the floor.
        P.y=max(P.y,.030,.018-v4.set(0,-.013,.054).applyQuaternion(Qp).y);
        v1.set(.825,0,side*(fore?.2:-.62)).applyQuaternion(bq);v2.lerp(v1,u).normalize()
      }
      outside(v3);limb(leg,i,v3,v2)
    }

    // ---- Tail, ears, eyes.
    const flag=.25*bow+.18*rear+.30*hike+.12*whee;
    tail.rotation.x=mix(tail.rotation.x,-.34+.10*sin(time*3.1),k*wag)+flag-.3*wind+.34*sit-.55*droop*(1-wag)*(1-sit)*(1-over)-1.30*over;
    tail.rotation.z=tail.rotation.z*(1-wag)*(1-storm)*(1-.6*over)+.78*wiggle+1.0*roll4;
    if(wind1&&!sit)tail.rotation.x=mix(tail.rotation.x,-1.05+.16*sin(time*21),.8*wind1);
    turnTo(q2,.12*wag-.2*wind,0,.62*wag*sin(wagging-1.05)-.45*wiggle+.9*on*gust(t,.24,1)*sin(round-3.5)-.4*roll4);
    plume.limber.value=1;plume.bend.value.set(q2.x,q2.y,q2.z,q2.w);
    part(points.tail.position.set(0,.18,-.112),upright(q2),.73);

    q3.copy(gaze).conjugate();
    const steps=max(1,Math.ceil(min(dt,.1)*110)),h=min(dt,.1)/steps;
    for(let i=0;i<2;i++){
      const s=pair[i],e=ears[i],o=flaps[i];
      // Down in the world, but never through her own cheek or crown.
      v1.set(0,-1,0).applyQuaternion(q3);
      v1.x=s*max(s*v1.x,.10+.62*max(0,v1.y)+.05*mouth-.03*droop);v1.z=mix(v1.z,-.62,droop)-.05+.22*wide;v1.y=mix(v1.y,-.55,.25*(1-over))+.12*wide;v1.normalize();
      // The wind of the ride takes them along.
      if(wind1)v1.lerp(v2.set(s*(.50+.22*sin(time*23+i*2)),.18+.42*sin(time*19+i*1.7),-.85),.9*wind1).normalize();
      v1.applyQuaternion(gaze).multiplyScalar(.17);v2.set(s*.079,.02,-.014).applyQuaternion(gaze).add(crown);
      if(over&&v2.y+v1.y<.08){
        // On her back they lie spread on the floor and not in it.
        const y=hold(.08-v2.y,-.17,.17),l=sqrt(.0289-y*y);
        v3.set(s*.12,.10,0).applyQuaternion(gaze).add(v1).setY(0).setLength(l);v1.copy(v3).setY(y)
      }
      o.aim.addVectors(v1,v2);o.root.copy(v2);
      if(fresh){o.at.copy(o.aim);o.v.set(0,0,0)}
      for(let n=0;n<steps;n++){
        v2.subVectors(o.aim,o.at).multiplyScalar(260).addScaledVector(o.v,-13);
        o.v.addScaledVector(v2,h);o.at.addScaledVector(o.v,h);
        // An ear goes round the outside, it does not shoot through its own root.
        const l=o.at.distanceTo(o.root);
        if(l<.15)o.at.add(v2.set(s,0,0).applyQuaternion(gaze).multiplyScalar(.15-l))
      }
      // Back from the point to a turn of the joint, never into the skull.
      v2.copy(o.at).sub(crown).applyQuaternion(q3).sub(v3.set(s*.079,.02,-.014)).normalize();
      v2.x=s*max(s*v2.x,.03+.6*max(0,v2.y));v2.normalize();
      const slap=on*gust(t,.12,.9)*sin(round-1.35),fly=on*gust(t,.11,.93);
      e.quaternion.slerp(q2.setFromUnitVectors(hang,v2),k);
      if(on)e.quaternion.premultiply(q2.setFromAxisAngle(lateral,.35*s*slap*fly)).multiply(turnTo(q2,0,0,s*.95*fly+1.45*slap));
      // The free end comes later still.
      v1.copy(o.v).applyQuaternion(q3);
      turnTo(q2,hold(-v1.z*.16,-.7,.7),0,hold(-v1.x*.16,-.7,.7)-.75*on*gust(t,.13,.95)*sin(round-.5));
      lobes[i].limber.value=1;lobes[i].bend.value.set(q2.x,q2.y,q2.z,q2.w)
    }
    const tender=.38*want*far*(1-shut),closed=share(max(shut,tender,storm*1.2,wind));
    eyes.scale.set(.978*(1+.13*wide),mix(eyes.scale.y,.865*(1+.24*wide),k)*mix(1,1.06,closed),1);
    lids(closed*(1-wide))
  }

  update(0);
  return {root,update,feet,grip,wash,pawTips,points,mud};
}

