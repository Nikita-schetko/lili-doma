import * as T from 'three';
import {atelier} from './coat.js';
import {makeActor,makeLick,makeSquint} from './winter-acts.js';

const {PI, sin, cos, min, max, abs, exp, hypot, acos, atan2} = Math;
const pair = [-1,1], tau = 2*PI;
const clamp = x => min(1, max(0,x));
const color = c => new T.Color(c);

// Only Winter's atlas is changed. Keep the guard hairs in the lower strip,
// replacing the poodle curls in the upper strip with a fine, short nap.
function shortCoat(material) {
  const atlas = material.uniforms.atlas.value;
  const ctx = atlas.image.getContext('2d');
  ctx.fillStyle='#adadad';
  ctx.fillRect(0,0,512,321);
  let seed=1609;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  ctx.lineWidth=.85;
  for (const shade of ['#41414150','#fafafa75','#6565656a','#eeeeee7a']) {
    ctx.strokeStyle=shade;
    ctx.beginPath();
    for(let i=0;i<5100;i++) {
      const x=rand()*512, y=rand()*315;
      ctx.moveTo(x,y);
      ctx.lineTo(x+rand()*2-1,y+1+4*rand());
    }
    ctx.stroke();
  }
  ctx.save();
  ctx.globalCompositeOperation='source-atop';
  ctx.fillStyle='#72727291';
  ctx.fillRect(0,321,512,191);
  ctx.restore();
  atlas.needsUpdate=true;
}

// Measurements in millimetres at the scale of the game. The head faces +Z.
export function makeWinter(lightDevice=false) {
  const root = new T.Group();
  root.name = 'Winter';
  const tools = atelier(false,lightDevice), {loft, joint, oval, smooth, cord} = tools;
  const form = (axis, rings, opts) => loft(axis,rings.map(([h,k,w,d,c,x=0])=>
    [h*.001,k*.001,w*.001,d*.001,c,x*.001]),opts);
  const snow=0xfff1de, mist=0xf2e4d4, ash=0xa89f98, smoke=0x827a77, slate=0x47444d;
  const ice=color(snow), grey=color(ash), dark=color(slate);

  form('z',[
    [-239,302,0,0,mist],[-229,302,55,72,mist],[-203,303,87,103,mist],
    [-160,309,102,120,mist],[-92,305,101,123,mist],[-31,302,101,122,mist],
    [42,299,105,129,snow],[105,301,106,137,snow],[154,305,94,125,snow],
    [192,321,76,100,snow],[221,330,45,61,snow],[234,333,0,0,snow]
  ],{sides:26,noise:.00087,locks:624,length:.012,long:true,groom:[0,-.63,-.91],
    tune(p,c) {
      p.x*=1.07;
      c.lerp(grey,.62*clamp((p.y-.21)*5)*clamp((.161-p.z)*3.3));
      return 1;
    }});
  form('y',[
    [184,135,0,0,mist],[235,139,56,71,mist],[290,154,81,86,snow],
    [357,151,87,93,snow],[399,164,86,92,snow],[442,174,82,86,mist],
    [477,189,76,70,mist],[515,191,52,59,mist],[535,191,0,0,mist]
  ],{sides:21,noise:.0011,locks:508,length:.016,long:true,groom:[0,-1,.14],
    tune(p,c) {
      p.x*=1.06;
      c.lerp(ice,clamp((p.z-.142)*13));
      return p.z>.186?1.16:.7;
    }});
  const body=joint(root,'Spine');
  shortCoat(body.material);
  body.geometry.translate(0,-.304,0);

  // A soft smoky mask blends into cream on the crown and around the chin.
  form('y',[
    [-87,16,0,0,mist],[-74,15,57,67,snow],[-55,7,87,82,snow],
    [-28,2,114,96,snow],[-9,0,119,101,snow],[17,-4,118,100,snow],
    [43,-8,113,96,snow],[70,-12,96,80,snow],[88,-13,76,63,snow],
    [102,-12,46,37,snow],[109,-13,0,0,snow]
  ],{sides:38,steps:3,noise:.0008,locks:758,length:.014,long:true,groom:[0,-.8,-.39],
    tune(p,c,a) {
      const face=clamp(p.z*22), x=abs(p.x);
      const mask=clamp((p.z+.009)*12)*exp(-(((p.y-.009)/.070)**2));
      c.lerp(grey,clamp(mask*1.35));
      c.lerp(dark,.26*mask*clamp((.075-x)*16));
      const socket=exp(-(((x-.052)/.031)**2+((p.y-.009)/.024)**2))*face;
      c.lerp(dark,socket*.96);
      p.z-=.005*socket;
      if(p.y<-.01) p.x*=1+.037*abs(sin(a));
      return face>.5 ? (x>.084 ? 1.19:.23*(1-socket)) : .87;
    }});
  for(const s of pair) {
    oval((p,n)=>color(0xeadecd).lerp(grey,.81*clamp(.65+n.y)),
      .025*s,-.034,.092,.039,.031,.035,0,18,12,0,.24*s,.12*s);
    for (let i=0;i<5;i++) {
      const x=.031+.009*(i%3), y=-.032-.008*(i>2?1:0)-.003*(i%2);
      oval(0x877774,s*x,y,.127-(x-.03)*.48,.0016,.00145,.0011,0,5,4);
    }
    cord(0x734949,.0015,[[0,-.044,.126],[s*.011,-.053,.123],
      [s*.023,-.054,.12],[s*.039,-.047,.114]],8);
    for (let i=0;i<4;i++) {
      const h=-.024-i*.008;
      const arc = new T.CatmullRomCurve3([
        new T.Vector3(.042*s,h,.114), new T.Vector3(.091*s,h+.011,.131),
        new T.Vector3(.148*s,h+.018-i*.012,.135-i*.004),
        new T.Vector3((.204-.007*i)*s,h+.024-i*.026,.097-i*.005)
      ]);
      const geo=new T.TubeGeometry(arc,8,.00145,4);
      const p=geo.attributes.position, v=new T.Vector3();
      for(let j=0;j<p.count;j++) {
        const u=Math.floor(j/5)/8, center=arc.getPointAt(u);
        v.fromBufferAttribute(p,j).lerp(center,u*.79);
        p.setXYZ(j,v.x,v.y,v.z);
      }
      smooth(geo,0xfff4e1);
    }
  }
  const nose=new T.SphereGeometry(1,18,10), np=nose.attributes.position;
  for(let i=0;i<np.count;i++) {
    const x=np.getX(i),y=np.getY(i),z=np.getZ(i);
    np.setXYZ(i,x*.0165*(1+.55*y),-.023+y*.012+.002*x*x,.126+.009*z-.002*y);
  }
  nose.computeVertexNormals();
  smooth(nose,(p,n)=>color(0x352b32).lerp(color(0x77656a),clamp(.33+n.y*.83)),.08);
  for(const s of pair) oval(0x251d24,s*.009,-.024,.133,.0035,.0018,.0012,0,8,5,0,s*.45,s*.25);
  cord(0x674f51,.0014,[[0,-.032,.128],[0,-.039,.125],[0,-.045,.126]],5);
  const head=joint(body,'Head',0,.18,.207);
  head.scale.x=1.062;

  // An upper lid, an iris with a shaded rim, and two reflections per eye.
  for(const s of pair) {
    const yaw=.419*s, roll=.123*s;
    oval(0x382d34,s*.052,0,.085,.032,.028,.014,.01,18,12,0,yaw,roll);
    oval((p,n)=>color(0x51698d).lerp(color(0xcbe8fd),clamp(.54-.59*n.y+.23*n.z)),
      s*.052,0,.088,.029,.025,.016,.13,20,13,0,yaw,roll);
    oval(0x0d121e,s*.049,.001,.0985,.014,.021,.012,.13,18,12,0,yaw);
    cord(0x302531,.0023,[[.024*s,-.004,.097],[.032*s,.015,.095],
      [.05*s,.026,.087],[.072*s,.022,.077],[.087*s,.017,.062]],8);
    oval(0xffffff,s*.051-.006,.01,.108+s*.002,.0063,.0059,.002,.15,10,7,-.2,yaw);
    oval(0xffffff,s*.051+.006,.005,.109-s*.002,.0027,.0026,.001,0,7,5,0,yaw);
    oval(0xe4f5ff,s*.051,-.018,.102,.007,.00145,.001,0,9,5,0,yaw);
  }
  const eyes=joint(head,'Eyes',0,.009,-.003);
  oval(snow,0,-.008,.034,.037,.018,.034,0,16,10);
  oval(0x381e2c,0,.005,.036,.032,.02,.032,0,14,9);
  const jaw=joint(head,'Chin',0,-.05,.052);
  oval(0xef8897,0,0,0,.016,.007,.011,.06,12,7);
  const tongue=joint(jaw,'Tongue',0,.007,.061);

  const ears=pair.map(s=>{
    form('y',[
      [-28,0,0,0,smoke],[-15,0,44,34,smoke],[4,-2,53,34,ash],
      [25,-3,48,29,ash,7*s],[57,-7,34,22,ash,16*s],
      [86,-10,21,14,smoke,25*s],[106,-10,10,8,smoke,32*s],[114,-10,0,0,smoke,34*s]
    ], {sides:22,steps:2,noise:.0007,locks:147,length:.015,long:true,groom:[s*.31,1,0],
       tune(p,c,a,t) {
         const inside=clamp((cos(a)-.62)*6)*clamp((t-.22)*12)*clamp((.94-t)*13);
         c.lerp(dark,.63*t).lerp(color(0x9d8074),inside*.67);
         c.lerp(ice,clamp(1-abs(cos(a)-.58)*7)*.19);
         p.z-=.025*inside*sin(t*PI);
         return 1-inside;
       }});
    const ear=joint(head,'Ear',s*.074,.056,-.011);
    ear.scale.y=.84;
    return ear;
  });

  // The raised tail curls back over the hip. Its whole length bends as one
  // continuous mesh. Precompute the flex weights, including the longer fur.
  form('y',[
    [-22,0,0,0,mist],[0,0,34,35,mist],[38,-32,39,42,ash],
    [78,-55,38,42,ash],[132,-69,36,40,ash],[188,-73,36,38,ash],
    [238,-72,35,38,ash],[293,-62,34,38,ash],[336,-42,32,38,ash],
    [361,-8,29,41,ash,7],[378,11,26,40,ash,12],[396,13,19,31,ash,16],[404,14,0,0,ash,18]
  ],{sides:16,steps:3,noise:.0016,locks:325,length:.023,long:true,groom:[0,-1,-.2],
    tune(p,c) {
      c.lerp(dark,.78*clamp(p.y*2.6));
      return 1;
    }});
  const tail=joint(body,'Tail',0,.025,-.202);
  const pos=tail.geometry.attributes.position, norm=tail.geometry.attributes.normal;
  const rest=pos.array.slice(), startN=norm.array.slice();
  const weight=Float32Array.from({length:pos.count},(_,i)=>clamp(rest[3*i+1]/.4));
  pos.setUsage(T.DynamicDrawUsage);
  norm.setUsage(T.DynamicDrawUsage);
  tail.geometry.boundingSphere=new T.Sphere(new T.Vector3(0,.19,-.051),.4);

  const legs=[];
  for(const end of pair) for(const side of pair) {
    const fore=end>0, x=(fore?.066:.064)*side, z=fore?.137:-.148;
    const l=fore?.14:.123, m=fore?.146:.131, h=fore?0:.084;
    form('y',fore?[
      [-170,0,0,0,mist],[-152,0,28,31,mist],[-126,2,31,37,mist],[-98,5,32,42,mist],
      [-46,9,41,53,mist],[7,4,38,52,mist],[53,0,25,31,mist],[66,0,0,0,mist]
    ]:[
      [-149,0,0,0,mist],[-131,0,30,36,mist],[-103,-5,42,62,mist],
      [-60,-9,52,78,mist],[-9,-11,51,75,0xdacbbf],[44,0,39,55,0xd3c6ba],[83,0,0,0,0xccbeb1]
    ],{sides:14,steps:2,noise:.001,locks:110,length:.013,long:true});
    const upper=joint(root,fore?'Shoulder':'Thigh',x,.304,z);
    upper.rotation.order='YXZ';
    form('y',[
      [-m*1000-17,0,0,0,smoke],[-m*1000,0,26,27,fore?smoke:ash],
      [-m*630,0,26,28,fore?0xaba29e:0xcabfb4],
      [-m*310,0,29,33,mist],[0,0,28,32,mist],[18,0,0,0,mist]
    ],{sides:12,noise:.0012,locks:62,length:.012});
    const lower=joint(upper,fore?'Forearm':'Shin',0,-l,0);
    let heel=lower;
    if (!fore) {
      form('y',[[-100,0,0,0,smoke],[-83,0,25,27,smoke],[-47,0,25,26,0x938988],
        [0,0,25,26,ash],[17,0,0,0,ash]],{sides:12,noise:.001,locks:44,length:.011});
      heel=joint(lower,'Hock',0,-m,0);
    }
    oval(smoke,0,0,.006,.032,.025,.041,0,12,7);
    for(const k of [-1,0,1]) oval(0x817975,k*.018,-.008,.032-abs(k)*.006,.015,.017,.022,0,8,5);
    const paw=joint(heel,'Paw',0,fore?-m:-h,0);
    legs.push({end,side,x,z,l,m,h,upper,lower,heel,paw});
  }

  // Back on his own feet: undo everything that only the rider bends.
  function dismount() {
    astride=false;
    body.add(head,tail);body.scale.set(1,1,1);
    head.position.set(0,.18,.207);tail.position.set(0,.025,-.202);
    for(const {x,upper,lower,paw} of legs) {
      upper.position.x=x;
      upper.rotation.z=lower.rotation.z=paw.rotation.z=0;
    }
  }

  // And from the hunt: the skull and the hips go back to their places.
  function stand() {
    body.rotation.y=0;body.scale.y=head.scale.y=1;head.position.z=.207;
    for(const {x,upper} of legs)upper.position.x=x;
  }

  // Only the films of the pranks show these two, in place of the tongue and the eyes.
  const lick=makeLick(tools,head), squint=makeSquint(tools,head);
  const actor=makeActor({root,body,head,eyes,squint,jaw,tongue,lick,ears,tail,legs});

  const neutral={};
  let time=0, cycle=0, run=0, airborne=0, blinkAt=2.14, tailLift=0, astride=false, prowl=false;
  function update(dt,speed=0,air=false,meow=0,pose) {
    const film=pose&&!pose.ride&&!pose.low&&pose.fun&&pose.fun.k>0?pose.fun:null;
    if(actor.played)actor.undo(!film);
    time+=dt;
    run+=(clamp(speed)-run)*(1-exp(-dt*19));
    airborne+=(Number(air)-airborne)*(1-exp(-dt*18));
    // Adjacent poses overlap. Keep their combined reach inside the lengths of
    // the limbs, and still catch a fall if Winter simply walked off a sofa.
    // A rider only holds on, so the jumping phases of his own legs are left out.
    const ride=!!pose&&!!pose.ride;
    const {crouch=0,launch=0,rise=0,tuck=0,reach=0,land=0,swat=0,low=false,creep=0,flop=0,wiggle=0,perk=0,sneeze=0}=!pose||ride?neutral:pose;
    if(astride&&!ride)dismount();
    const flat=low||ride?0:max(creep,flop), wag=flat*wiggle*sin(time*15.5);
    if(prowl&&!flat)stand();
    prowl=flat>0;
    const total=launch+rise+tuck+reach, inv=1/max(1,total);
    const push=launch*inv, up=rise*inv, curl=tuck*inv, down=reach*inv;
    const hop=airborne*(1-clamp(total+land+swat));
    const action=clamp(crouch+total+land+swat);
    const stride=run*(1-max(action,airborne)), idle=1-stride;
    const hz=1.46+2.36*run;
    cycle=(cycle+dt*hz*clamp(11*run))%1;
    const phase=cycle*tau, breathe=sin(time*3.05)*idle*(1-action);
    const bob=-cos(2*phase-2.23)*stride;
    // Shift weight over planted hind paws before the spring. On impact the
    // shoulders absorb the weight first. Lift the chest higher for a paw tap.
    const lean=-.232*crouch-.308*push-.244*up+.164*down+.138*land-.626*swat;
    const pitch=.041*stride*sin(2*phase)-.126*hop+lean;
    const sp=sin(pitch), cp=cos(pitch);
    const look=(.18*sin(time*1.43)+.085*sin(time*.71))*(1-action);
    if(low){
      // Settle the chest onto the floor. Keep the skull out of the spine's
      // compressed frame so turns don't distort the face.
      if(head.parent===body)root.add(head);
      const peek=.5+.5*sin(time*1.35+.62*sin(time*1.1));
      body.scale.y=.578+.009*breathe;
      body.position.set(0,.09,-.014);
      body.rotation.set(0,0,0);
      head.position.set(.046*look,.136+.006*peek+.002*breathe+.006*meow,.249+.018*peek);
      head.rotation.set(-.178-.045*peek-.115*meow,look,.055*sin(time*1.74)+.05*meow);
    }else if(ride){
      // Astride Lili, belly down. The origin is the spot on her back under him.
      // He hugs her withers, looks over her crown and gives with every bound.
      if(!astride){astride=true;root.add(head,tail)}
      body.scale.set(.95,.62,.82);
      body.position.set(0,.076+.002*breathe+.006*bob+.010*airborne,-.03);
      body.rotation.set(-.27+.03*stride*sin(2*phase)+.10*airborne,0,.035*stride*sin(phase));
      head.position.set(.03*look,.272+.004*breathe+.009*bob+.006*meow,.092);
      head.rotation.set(-.03+.03*breathe+.05*stride-.05*bob-.2*meow,1.2*look*idle+.05*stride*sin(phase),
        .09*sin(time*1.74)*idle+.05*meow);
      tail.position.set(0,.025,-.202).multiply(body.scale).applyEuler(body.rotation).add(body.position);
    }else{
      if(head.parent===root){
        body.add(head);body.scale.y=1;
        head.position.set(0,.18,.207);
      }
      body.position.y=.304+.003*breathe+.011*bob-.019*stride-.074*crouch+.013*push-.051*land+.008*swat;
      body.position.z=-.047*crouch+.014*land-.051*swat;
      body.rotation.x=pitch;
      body.rotation.z=.032*stride*sin(phase)+.086*swat;
      head.rotation.set(-.092+.031*breathe+.11*stride-.24*meow-.035*bob-.56*lean+.21*swat+.10*down+.057*curl,
        look*idle+.039*stride*sin(phase)+.14*swat,.093*sin(time*1.74)*idle*(1-action)+.109*meow-.14*swat);
      head.position.y=.17+.005*breathe+.011*meow-.011*land-.007*curl;
    }
    // Hunting. Flat on bent legs with the chest lowest, or, after a leap that went
    // wrong, on the belly with all four paws away from him.
    if(flat){
      const mix=(a,b,k)=>a+(b-a)*k;
      body.position.y=mix(mix(body.position.y,.176+.004*bob+.018*wiggle,creep),.122+.003*breathe,flop);
      body.position.z=mix(body.position.z,.012,flop);
      body.scale.y=1-.10*creep*(1-flop)-.24*flop;
      body.rotation.x=mix(mix(pitch,.075+.10*wiggle,creep),.03,flop);
      body.rotation.y=.19*wag;body.rotation.z=mix(body.rotation.z,.07*wag,flat);
      // The head stays level and low, only the rump behind it moves.
      head.position.y=mix(mix(head.position.y,.102-.035*wiggle+.055*perk,creep),.105+.085*perk,flop);
      head.position.z=.207+.036*flat;head.scale.y=1/body.scale.y;
      head.rotation.x=mix(mix(head.rotation.x,-.10-.10*wiggle-.10*perk,creep),.05-.42*perk,flop)-.55*max(0,sneeze)+.62*max(0,-sneeze);
      head.rotation.y=mix(head.rotation.y,look*.35*(1-creep)-.19*wag,flat);
      head.rotation.z=mix(head.rotation.z,.10*sin(time*1.9)*flop*perk,flat);
    }
    jaw.rotation.x=.012+.545*max(meow,.75*max(0,sneeze),.5*max(0,-sneeze));
    tongue.visible=meow>.11;
    tongue.scale.y=clamp(2*meow);
    if(time>blinkAt+.2) blinkAt=time+2.63+sin(time);
    eyes.scale.y=.87-.835*clamp(1-abs(time-blinkAt-.095)/.095);
    // Wide open with surprise, shut tight for a sneeze.
    if(flat)eyes.scale.y=max(.035,min(eyes.scale.y+.16*perk+.05*creep,.93-.9*min(1,1.25*abs(sneeze))));
    for(let i=0;i<2;i++) {
      const s=pair[i];
      const twitch=max(0,cos(time*1.93+s*2.4))**54*(1-action);
      if(low){
        ears[i].rotation.set(-.29-.16*twitch,s*(.20+.21*twitch)-.4*look,-s*(.59+.12*twitch));
        continue;
      }
      ears[i].rotation.set(-.128-.15*stride-.19*twitch+.075*bob-.34*up-.19*push-.23*land+.12*swat,
        s*(.38+.4*twitch+.084*sin(time*1.6))-.45*look,
        -s*(.268+.2*twitch+.15*hop+.039*meow+.15*curl+.16*land));
      if(flat){
        // Both ears point at the birds. On his belly they first fold back.
        const back=flop*(1-perk);
        ears[i].rotation.x+=(.05-.55*back-ears[i].rotation.x)*flat;
        ears[i].rotation.y+=(s*(.12+.5*back)-ears[i].rotation.y)*flat;
        ears[i].rotation.z+=(-s*(.10+.75*back)-ears[i].rotation.z)*flat;
      }
    }

    // A slower sweep at the base and a delayed turn at the tip.
    const trail=.43*crouch+.58*push+.93*up+1.17*curl+.91*down+.19*land+.56*swat;
    tailLift+=(trail-tailLift)*(1-exp(-dt*14));
    tail.rotation.z=-.445+.115*sin(time*1.82)+.25*clamp(tailLift)+.38*swat;
    const sway=.092*sin(time*2.6+.64*sin(time))+.034*stride*sin(phase);
    const flick=.061*cos(time*3.46)+.036*sin(time*4.2);
    tail.rotation.x=-.125-.48*stride-.83*hop+.092*breathe+.15*meow-tailLift;
    // Beside the poodle's own tail, which wags right behind him.
    if(ride)tail.rotation.set(.10-.17*stride-.35*hop+.07*breathe+.06*bob+.15*meow,0,-.88+.16*sin(time*1.82)+.10*stride*sin(phase));
    // Hunting it lies straight behind him and only the tip cannot keep still.
    if(flat){
      tail.rotation.x+=(-1.30-.12*flop-.25*body.rotation.x-tail.rotation.x)*flat;tail.rotation.z+=(.10*wag-tail.rotation.z)*flat;
    }
    const tip=flat*(.075+.03*wiggle)*sin(time*7.4)*(.55+.45*sin(time*1.7));
    for(let i=0,j=0;i<weight.length;i++,j+=3) {
      const t=weight[i], k=t*t;
      const dx=k*(sway+flick*(t*2-1)+tip*k*2.2), slope=2.5*t*(2*sway+flick*(6*t-2)+tip*k*8.8);
      const nz=1/Math.sqrt(1+slope*slope);
      pos.array[j]=rest[j]*nz+dx;
      pos.array[j+1]=rest[j+1]-rest[j]*slope*nz-.38*dx*dx;
      norm.array[j]=(startN[j]+slope*startN[j+1])*nz;
      norm.array[j+1]=(startN[j+1]-slope*startN[j])*nz;
    }
    pos.needsUpdate=norm.needsUpdate=true;

    for(const leg of legs) {
      const {end,side,x,z,l,m,h,upper,lower,heel,paw}=leg;
      if(ride){
        // Down both her flanks, swinging loosely from the shoulder and the hip.
        const fore=end>0, beat=phase*2+(fore?0:1.1)+.5*side;
        const swing=.16*stride*sin(beat)+.035*idle*sin(time*1.7+side+end), flare=.30*airborne;
        upper.position.set(side*(fore?.068:.078),fore?.075:.030,fore?.070:-.135);
        upper.rotation.set((fore?-.48:-.80)+swing+flare,side*(fore?.05:.15),side*((fore?.52:.62)+.05*stride*sin(beat+.7)+flare));
        lower.rotation.set((fore?.30:1.25)+.9*swing,0,-side*((fore?.45:.50)+.5*flare));
        if(h)heel.rotation.x=-.55+.4*swing;
        paw.rotation.x=(fore?.45:.35)+1.2*swing;
        continue;
      }
      const t=(cycle+(end*side<0?.5:0)+(end<0?.215*idle:0))%1;
      const duty=.61-.21*stride;
      const swing=clamp((t-duty)/(1-duty));
      const lift=sin(PI*swing), travel=t<duty?1-2*t/duty:-cos(PI*swing);
      const step=min(.119,2.42*stride*duty/(2*hz));
      // Arms and legs share root space. Rotate their origins with the spine,
      // then solve for paw targets measured from the floor, not the shoulders.
      upper.position.y=body.position.y-z*sp;
      upper.position.z=body.position.z+z*cp;
      let y=.025+.078*lift*clamp(2*stride)+.073*hop;
      let target=z+travel*step+end*(.011+.12*hop)+.008*idle*side;
      let toe=.39*stride*sin(tau*swing)+.41*hop;
      if(low){
        // Stretch both front paws past the whiskers. Fold the hind legs
        // forward alongside the belly, hocks resting close to the floor.
        const front=end>0;
        upper.position.y=front?.122+.002*breathe:.102;
        upper.position.z=front?.134+.009*side:-.152;
        upper.rotation.y=side*(front?.148:.20);
        target=upper.position.z+(front?.265:.078);
        y=.0322;toe=.25;
      }else if(end>0){
        // Lead the jump with the front paws, fold them under the chin and
        // open them again before contact. The two paws reach a little apart.
        y+=.123*push+.156*up+.143*curl+.009*down+side*(.017*up+.01*curl+.006*down);
        target+=.107*push+.195*up+.067*curl+.093*down+.035*land+side*.008*up;
        toe+=.38*push-.14*up+.93*curl+.12*down;
        // One paw sweeps up and forward, the other stays curled at the chest.
        const strike=side>0;
        upper.rotation.y=side*(.13*push+.18*up-.14*curl+.11*down)
          +(strike?.48*sin(PI*swat)-.095*swat:-.12*swat);
        y+=(strike?.47:.155)*swat;
        target+=(strike?.15:.085)*swat+.074*swat*(1-swat);
        toe+=(strike?-.27:.97)*swat;
      }else{
        upper.rotation.y=side*(-.06*push-.12*up-.13*curl);
        y+=.006*push+.026*up+.123*curl+.054*down+side*(.009*up-.01*curl);
        target+=-.092*push-.207*up+.063*curl+.034*down+.031*land+.023*swat;
        toe+=.12*push+.49*up+.41*curl+.24*down;
      }
      let ankle=low?-1.44:-.295+.58*lift*stride-.34*travel*stride+.14*hop
        -.84*crouch+.57*push+.9*up-.6*curl-.19*down-.39*land-.54*swat;
      if(flat){
        const front=end>0;
        // Hind paws tread on the spot while he aims.
        if(!front){ankle-=.30*creep;y+=.022*wiggle*max(0,side*sin(time*15.5));}
        upper.rotation.y+=(side*(front?.10:.16)*creep-upper.rotation.y)*flat;
        upper.position.x=x+(front?0:-z*.19*wag);
        if(flop){
          // Splayed like a little bearskin rug.
          target+=(upper.position.z+(front?.235:-.215)-target)*flop;
          y+=((front?.034:.040)-y)*flop;toe+=((front?.25:1.15)-toe)*flop;
          upper.position.y+=((front?.118:.108)-upper.position.y)*flop;
          upper.rotation.y+=(side*(front?.62:-.55)-upper.rotation.y)*flop;
          ankle+=(1.05-ankle)*flop*(front?0:1);
        }
      }
      const back=target-upper.position.z+h*sin(ankle), drop=upper.position.y-y-h*cos(ankle);
      const d=hypot(back,drop);
      const bend=end*acos(max(-1,min(1,(d*d-l*l-m*m)/(2*l*m))));
      const u=atan2(-back,drop)+atan2(m*sin(bend),l+m*cos(bend));
      upper.rotation.x=u;
      lower.rotation.x=-bend;
      if(h) heel.rotation.x=ankle-(u-bend);
      paw.rotation.x=-(h?ankle:u-bend)+toe;
      if(film){leg.at=target;leg.wy=y;leg.toe=toe;leg.ankle=ankle}
    }
    if(film)actor.act(film,time);
  }
  update(0);
  return {root,update,points:actor.points};
}
