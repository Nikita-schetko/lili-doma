import * as THREE from 'three';
import {group,box,ball,cyl,rod,torus,solid,plant,softFloor,texture,bake,plane} from './kit.js';
import {bathWalls,bathEnamel,wovenMat} from './bath-materials.js';
import {laundry} from './laundry.js';

const enamel=0xfffbef, pearl=0xe5efed, jade=0x429a91, mint=0x85d9c1, sea=0x67becf;
const silver=0x96afbb, chrome=0xc6dce0, oak=0xe3ac6f, coral=0xf58377, honey=0xffc038;
const half=Math.PI/2;

export function bathDuck(g) {
  const d=group(g,2.518,.522,3.533,Math.PI+.54);
  const sunny=0xffc31b;
  ball(d,sunny,0,.04,0,.105,.081,.134);
  ball(d,0xffd530,0,.146,.067,.084,.082,.083);
  ball(d,0xff8a21,0,.128,.142,.058,.026,.045);
  ball(d,0xff9f18,0,.119,.14,.05,.02,.036);
  ball(d,sunny,0,.071,-.104,.061,.07,.043).rotation.x=-.74;
  for(const k of [-1,1]){
    ball(d,0xffdf53,k*.088,.042,-.01,.033,.048,.088).rotation.x=.29;
    ball(d,0x39323c,k*.046,.166,.13,.012);
    ball(d,enamel,k*.045,.17,.139,.004);
    ball(d,0xff9863,k*.066,.137,.115,.014,.009,.008);
  }
  const ripple=torus(d,0xa9eae7,0,.009,.004,.155,.005);
  ripple.scale.y=1.22;ripple.rotation.x=half;
  return d;
}

function bottle(g,x,y,z,h,c,pump=false) {
  const q=group(g,x,y,z);
  cyl(q,c,0,h*.419,0,.038,.043,h*.84,12);
  ball(q,c,0,h*.831,0,.038,.024,.038);
  cyl(q,pump?0x43445c:enamel,0,h*.963,0,.022,.022,h*.138,12);
  cyl(q,0xffefcc,0,h*.43,0,.0415,.0425,h*.266,12);
  if(pump) {
    cyl(q,silver,0,h*1.10,0,.008,.008,.036,10);
    box(q,0x45475b,.019,h*1.19,0,.071,.013,.021,.006);
  }
}

function mat(g,x,z,w,d) {
  softFloor(g,x,z,w,d);
  const h=group(g,x,0,z);
  box(h,jade,0,.009,0,w,.017,d,.008);
  for(let j=0;j<13;j++) {
    const c=[0,2,10,12].includes(j)?0xffeed1:mint;
    box(h,c,0,.019,(j-6)*d/13,w,.019,d/13,.009);
  }
  for (let j=-5;j<=5;j++) for(const sign of [-1,1])
    box(h,0xffe4b9,sign*(w*.5+.019),.011,j*d*.083,.045,.012,.02,.005);
}


const graphite=0x24232b,black=0x15151c,steel=0x53535b;
function shower(g) {
  // The room is rotated by pi. This mixer is at (1.916, .77, 3.91).
  const q=group(g,.584,0,-.96);
  rod(q,graphite,[0,.768,0],[0,2.023,0],.013);
  for(const y of [.916,1.908]) {
    rod(q,black,[0,y,-.1],[0,y,0],.014);
    cyl(q,graphite,0,y,-.094,.035,.035,.02,24).rotation.x=half;
    cyl(q,black,0,y,0,.018,.018,.039,20);
    cyl(q,steel,0,y-.018,0,.0184,.0184,.002,20)
  }
  const curve = t=>[0,2.023+.144*Math.sin(t),.166-.166*Math.cos(t)];
  for(let j=0;j<13;j++)rod(q,graphite,curve(j*Math.PI/13),curve((j+1)*Math.PI/13),.015);
  cyl(q,black,0,2.015,.332,.024,.044,.04,16);
  cyl(q,graphite,0,1.986,.332,.137,.137,.021,24);
  cyl(q,0x494550,0,1.973,.332,.112,.112,.009,24);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    cyl(q,pearl,.078*Math.cos(a),1.967,.332+.078*Math.sin(a),.006,.006,.005,6);
  }
  cyl(q,black,0,.77,0,.026,.026,.19,28).rotation.z=half;
  cyl(q,graphite,0,.807,0,.016,.02,.03,20);
  cyl(q,steel,0,.82,0,.017,.017,.003,20);
  // The hose emerges just below the diverter. Keep the coupler coaxial
  // with its first section, independent of the movable handpiece.
  rod(q,graphite,[0,.76,.004],[-.004,.72,.017],.019);
  rod(q,steel,[-.004,.723,.016],[-.004,.72,.017],.0195);
  box(q,graphite,0,.77,.084,.036,.023,.145,.008);
  cyl(q,black,0,.756,.136,.013,.012,.011,20);
  cyl(q,steel,0,.75,.136,.009,.009,.0015,16);
  for (const s of [-1,1]) {
    rod(q,graphite,[s*.068,.77,-.104],[s*.068,.77,0],.016);
    cyl(q,black,s*.068,.77,-.096,.036,.036,.016,24).rotation.x=half;
    cyl(q,steel,s*.069,.77,0,.0266,.0266,.002,24).rotation.z=half;
    cyl(q,graphite,s*.089,.77,0,.027,.027,.035,28).rotation.z=half;
    cyl(q,black,s*.107,.77,0,.024,.024,.004,24).rotation.z=half;
    box(q,s>0?coral:sea,s*.084,.789,.019,.009,.0014,.003).rotation.x=-.75;
    for(let i=0;i<5;i++){
      const a=.29+i*.26;
      box(q,0x898888,s*.062,.026*Math.sin(a)+.77,.026*Math.cos(a),.004,.001,.0015).rotation.x=-a
    }
  }
}

// Rounded rectangular sections follow the apron up, over the rolled rim,
// down the inner slope and across the entirely flat floor at paw height.
function basin(p){
  const profile=[
    // height, half length and width, corner radius, ambient tint
    [.057,.905,.367,.029,0xb7c8d0],[.077,.917,.380,.034,0xe6e8e7],
    [.501,.917,.380,.034,0xfaf8f6],[.515,.917,.380,.034,0xd9dfe2],
    [.524,.928,.389,.032,0xe9eced],[.537,.935,.395,.029,0xf9f9f9],
    [.556,.935,.395,.029,0xffffff],[.569,.929,.389,.033,0xffffff],
    [.574,.917,.378,.040,0xffffff],[.574,.876,.341,.093,0xfffdfb],
    [.572,.858,.323,.114,0xffffff],[.562,.846,.312,.121,0xfcfafa],
    [.547,.840,.306,.125,0xe8edef],[.449,.821,.296,.132,0xe0e5e9],
    [.431,.817,.288,.132,0xf4f7fa],[.419,.813,.274,.13,0xffffff],
    [.408,.808,.269,.126,0xe4e7eb],[.300,.782,.251,.118,0xd0d7df],
    [.269,.763,.238,.113,0xc3ccd8],[.248,.742,.221,.106,0xd0d7e1],
    [.238,.715,.196,.095,0xe7ebee],[.235,.696,.18,.087,0xf8f7f6],
    [.235,.643,.156,.078,0xfffdfc]
  ];
  const points=[],colors=[],indices=[],damp=[],uv=[],steps=7;
  // Extra samples near the edges give soft contact under the two bottles
  // and around the overflow without any translucent shadow planes.
  const along=[.02,.055,.11,.19,.32,.5,.68,.81,.89,.945,.98];
  const end=[.018,.048,.085,.13,.18,.23,.29,.38,.45,.5,.55,.62,.71,.82,.92,.96];
  const n=4*(steps+1)+2*(along.length+end.length);
  const falloff=(x,r)=>Math.exp(-((x/r)**2));
  for(const [row,[y,w,d,r,tint]] of profile.entries()){
    const col=new THREE.Color(tint),start=points.length/3,outer=row<=8;
    function add(x,z){
      let ao=1;
      if(y>.50){
        ao-=.22*falloff(z+.421,.038)+.18*falloff(x-.983,.045)+.15*falloff(x+.99,.043);
        ao-=falloff(x-.91,.058)*(.49*falloff(z+.341,.061)+.44*falloff(z+.222,.058));
        ao-=.117*falloff(x-.732,.098)*falloff(z+.317,.106)
      }
      if(!outer){
        ao-=.21*falloff(x-.824,.045)*falloff(z,.067)*falloff(y-.48,.074);
        ao-=.12*falloff(x-.616,.088)*falloff(z,.069)*falloff(y-.235,.025)
      }
      points.push(x,y,z);colors.push(col.r*ao,col.g*ao,col.b*ao);
      damp.push(outer||y<.256?0:y>.53?.43:.92)
    }
    for(let corner=0;corner<4;corner++){
      // Fit the outer apron into the two returns, leaving the bathing
      // space, the rolled front edge and the floor dimensions unchanged.
      const right=w-r+(outer?.049:0),left=-w+r-(outer?.058:0);
      const near=d-r,far=r-d-(outer?.024:0);
      const x=corner===0||corner===3?right:left,z=corner<2?near:far;
      for(let i=0;i<=steps;i++){
        const a=(corner+i/steps)*half;
        add(x+r*Math.cos(a),z+r*Math.sin(a))
      }
      if(corner%2){
        for(const t of end)add(x+(corner===1?-r:r),z+(corner===1?-1:1)*t*(near-far))
      }else{
        for(const t of along)add(x+(corner===0?-1:1)*t*(right-left),z+(corner===0?r:-r))
      }
    }
    if(start)for(let j=0;j<n;j++){
      const a=start+j,b=start+(j+1)%n;
      indices.push(a-n,a,b,a-n,b,b-n)
    }
  }
  const center=points.length/3;
  points.push(0,.235,0);colors.push(1,.99,.98);damp.push(0);
  for(let i=0;i<n;i++)indices.push(center-n+i,center,center-n+(i+1)%n);
  // Unroll the droplet texture along the perimeter rather than projecting
  // it through the end walls. A dry floor leaves the animated water clear.
  const run=[0];
  for(let i=1;i<n;i++){
    const k=(12*n+i)*3;
    run.push(run[i-1]+Math.hypot(points[k]-points[k-3],points[k+2]-points[k-1]))
  }
  for(let i=0;i<=center;i++)uv.push(run[i%n]/.387,points[3*i+1]/.387);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setAttribute('damp',new THREE.Float32BufferAttribute(damp,1));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  const body=new THREE.Mesh(geo,bathEnamel());
  body.name='Bath enamel';body.userData.keep=true;p.add(body)
}

function toiletries(p){
  const white=group(p,.91,.574,-.341);
  const profile=[[0,0],[.038,0],[.044,.003],[.047,.012],[.047,.188],
    [.046,.202],[.04,.215],[.033,.218],[.03,.219],[.03,.226],[0,.226]];
  white.add(new THREE.Mesh(new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),28),
    new THREE.MeshLambertMaterial({color:0xfffefb})));
  cyl(white,0xd3d2ce,0,.225,0,.032,.032,.007,24);
  cyl(white,0xf6f4f2,0,.237,0,.031,.032,.021,24);
  ball(white,0xf6f4f2,0,.247,0,.031,.003,.031);
  const pink=group(p,.913,.574,-.222,-.68);
  const map=texture(128,128,c=>{
    c.fillStyle='#ec376d';c.fillRect(0,0,128,128);
    c.fillStyle='#ff9db4';c.beginPath();c.moveTo(60,128);
    c.bezierCurveTo(40,44,47,11,86,0);c.lineTo(84,18);
    c.bezierCurveTo(54,14,48,68,84,44);c.lineTo(81,80);
    c.bezierCurveTo(63,84,59,97,60,128);c.fill();
    c.fillStyle='#ffccda';c.fillRect(59,45,20,27);
    c.fillStyle='#742143';
    for(const [x,y,w,h] of [[62,11,10,3],[62,52,8,3],[62,58,14,1],[62,62,12,1],
      [63,114,9,1.6],[32,28,12,1.2],[32,32,9,1],[32,36,11,1]])c.fillRect(x,y,w,h)
  });
  cyl(pink,0xfadbe4,0,.005,0,.042,.038,.01,24);
  cyl(pink,new THREE.MeshPhongMaterial({map,specular:0x544044,shininess:39}),
    0,.079,0,.042,.042,.142,28).rotation.y=Math.PI;
  ball(pink,0xfcdce4,0,.15,0,.042,.009,.042);
  cyl(pink,black,0,.168,0,.019,.02,.022,20);
  cyl(pink,steel,0,.178,0,.019,.019,.002,20);
  cyl(pink,graphite,0,.185,0,.008,.008,.018,14);
  box(pink,black,.013,.198,0,.057,.011,.018,.005);
  box(pink,black,.044,.195,0,.021,.01,.016,.004).rotation.z=-.32;
  cyl(pink,graphite,.051,.19,0,.005,.005,.008,10)
}

function tub(g,fittings) {
  const p=group(g,-.148,0,-.647);
  bathWalls(g);
  box(p,0xbbbab7,0,.037,0,1.839,.074,.683,.017);
  basin(p);
  // A slim bead of sealant joins the lip to the wall.
  box(p,0xe8ded1,0,.571,-.41,1.966,.013,.015,.006);
  box(p,0xe8ded1,.975,.571,-.014,.014,.013,.789,.006);
  cyl(p,0xabbcc5,.617,.237,0,.049,.05,.003,24);
  cyl(p,0xe5ebed,.617,.240,0,.041,.041,.004,24);
  torus(p,0xf8f8f6,.617,.243,0,.04,.003).rotation.x=half;
  // Overflow cover on the vertical end beneath the shower.
  cyl(p,0xe8eaeb,.816,.484,0,.055,.055,.022,24).rotation.z=half;
  ball(p,0xfffdf9,.801,.484,0,.009,.053,.053);
  toiletries(group(fittings,-.148,0,-.647));
  shower(fittings);
  solid(g,-.148,-.647,1.87,.809,.574);
}

// Full bath for bubble play. Toggle the whole batch without touching the
// separately animated duck, room furniture or the navigation collider.
export function makeBathWater(scene){
  const p=group(scene,2.648,0,3.597,Math.PI);
  p.name='Bath water';
  box(p,0x6cd4e2,0,.508,0,1.716,.032,.654,.016);
  // A line of foam is visible above the rim even from ankle height.
  for(let i=0;i<17;i++) {
    const a=i*2.4,r=.032+.024*(i%3);
    ball(p,i%3?enamel:0xc1eff6,.526+.24*Math.cos(a),.521+.017*(i%4),.118*Math.sin(a),r);
  }
  bake(p).castShadow=false;
  return p
}

// A single continuous surface runs from the rounded rectangular edge of
// the counter down to the drain, so the bowl remains open at any angle.
function sink(p){
  const profile=[
    // height, half width, half depth, longitudinal offset, superellipse power
    [.78,.342,.222,0,.12],[.78,.368,.251,0,.12],[.787,.379,.261,0,.12],
    [.857,.379,.261,0,.12],
    [.869,.376,.258,0,.12],[.872,.366,.249,0,.12],[.872,.256,.179,.029,1],
    [.871,.247,.173,.029,1],[.864,.237,.166,.029,1],[.827,.205,.139,.029,1],
    [.804,.152,.101,.029,1],[.796,.066,.045,.029,1],[.795,.027,.026,.029,1]
  ];
  const pos=[],idx=[],n=40;
  for(const [j,[y,w,d,z,power]] of profile.entries()){
    const curve=t=>Math.sign(t)*Math.pow(Math.abs(t)<1e-6?0:Math.abs(t),power);
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n,k=j*n+i,next=j*n+(i+1)%n;
      pos.push(w*curve(Math.cos(a)),y,z+d*curve(Math.sin(a)));
      if(j)idx.push(k-n,k,next,k-n,next,next-n)
    }
  }
  const surface=new THREE.BufferGeometry();
  surface.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  surface.setIndex(idx);surface.computeVertexNormals();
  p.add(new THREE.Mesh(surface,new THREE.MeshLambertMaterial({color:0xf2f3f3})));
  cyl(p,0x808285,0,.794,.029,.031,.031,.005,24);
  cyl(p,0xcfd4d5,0,.798,.029,.025,.025,.004,24);
  cyl(p,graphite,0,.877,-.192,.034,.034,.011,24);
  cyl(p,graphite,0,.964,-.192,.021,.024,.172,24);
  cyl(p,steel,0,1.048,-.192,.022,.022,.005,24);
  box(p,graphite,0,1.031,-.112,.039,.023,.159,.008);
  cyl(p,black,0,1.018,-.045,.012,.012,.011);
  box(p,graphite,0,1.06,-.162,.023,.02,.092,.007);
}

function vanity(g,fittings) {
  // Wall-mounted basin, shallow enough for a dog to walk between it and the bathmat.
  const p=group(g,.888,0,.346,-half);
  box(p,0x998874,0,.454,-.031,.708,.655,.512,.012);
  box(p,0x7d7064,0,.458,.225,.681,.643,.012,.004);
  for(const y of [.317,.636]) {
    box(p,0xd7ccbd,0,y-.007,.24,.698,.308,.031,.007);
    for(const s of [-1,1])rod(p,graphite,[s*.084,y+.082,.253],[s*.084,y+.082,.281],.006);
    box(p,graphite,0,y+.082,.281,.217,.012,.016,.005);
  }
  const top=group(fittings,.888,0,.346,-half);
  sink(top);
  bottle(top,-.292,.872,-.143,.157,0xbc9272,true);
  cyl(top,0xe1d8cb,.283,.931,-.134,.048,.041,.118);
  cyl(top,0x71685d,.283,.99,-.134,.043,.043,.002);
  for(const i of [-1,1]){
    const h=group(p,.278,.936,-.131);
    h.rotation.z=i*.214;
    box(h,i<0?honey:coral,0,.084,0,.015,.165,.016,.007);
    box(h,enamel,0,.159,.009,.015,.039,.024,.004);
  }
  cyl(p,0x756556,0,1.572,-.248,.338,.338,.079,48).rotation.x=half;
  cyl(p,0xc0c5c8,0,1.572,-.201,.325,.325,.017,48).rotation.x=half;
  for(const x of [-.112,-.057,.132])
    box(p,0xd6dbda,x,1.572,-.19,x===-.112 ? .039 : .018,Math.abs(x)>.10 ? .418 : .526,.006).rotation.z=-.414;
  solid(g,.888,.346,.523,.759,.882);
}

function towel(g) {
  const p=group(g,-1.058,0,.337,half);
  for(const s of [-1,1]) rod(p,graphite,[s*.248,1.242,-.117],[s*.248,1.242,.012],.015);
  rod(p,graphite,[-.268,1.242,.015],[.268,1.242,.015],.012);
  box(p,0xb4947c,0,1.035,.013,.379,.444,.057,.025);
  box(p,0xd3b69f,0,1.086,.049,.379,.358,.026,.012);
  for(const y of [.937,.969]) box(p,0xf7ebd7,0,y,.063,.377,.009,.004);
}

export function bath(g) {
  const fittings=group(g);
  tub(g,fittings);
  vanity(g,fittings);
  const hardware=bake(fittings,new THREE.MeshPhongMaterial({
    vertexColors:true,shininess:52,specular:0x424147
  }));
  hardware.userData.keep=true;
  box(g,0xe4dfd8,-1.137,1.47,0,.008,2.692,2.132);
  for(const s of [-1,1])box(g,0xe4dfd8,s*.845,1.47,1.062,.582,2.692,.007);
  box(g,0xe4dfd8,0,2.533,1.062,1.108,.566,.007);
  towel(g);
  laundry(g);
  softFloor(g,-.161,.412,1.005,.588);
  box(g,0x9f9182,-.161,.009,.412,1.005,.017,.588,.008);
  plane(g,wovenMat(),-.161,.018,.412,.997,.58,0,-half).userData.floor=true;
}

function toilet(g) {
  const p=group(g,0,0,-.662);
  box(p,pearl,0,.226,-.172,.313,.401,.237,.047);
  box(p,enamel,0,.618,-.268,.443,.38,.225,.038);
  box(p,pearl,0,.813,-.268,.463,.047,.234,.022);
  cyl(p,silver,0,.841,-.267,.034,.034,.012,20);
  // A lathed ceramic pedestal flares into an oval bowl.
  const profile=[[0,.009],[.131,.009],[.144,.019],[.144,.059],[.115,.18],[.135,.222],
    [.172,.259],[.193,.321],[.196,.384],[.19,.402],[0,.403]].map(a=>new THREE.Vector2(...a));
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(profile,24),new THREE.MeshStandardMaterial({color:enamel}));
  bowl.position.z=.102;
  bowl.scale.z=1.318;
  p.add(bowl);
  for (const [y,r,h,color] of [[.42,.188,.032,0xd6e4e1],[.447,.191,.028,enamel]]) {
    const seat=cyl(p,color,0,y,.102,r,r,h,32); seat.scale.z*=1.34;
  }
  for (const x of [-.109,.109]) box(p,silver,x,.424,-.116,.041,.052,.061,.013);
  solid(g,0,-.668,.467,.736,.848);
}

export function wc(g) {
  toilet(g);
  mat(g,0,.321,.704,.513);
  const q=group(g,0,1.357,-.968);
  box(q,oak,0,0,0,1.059,.055,.264,.014);
  for(const x of [-.397,.397]) box(q,0xaf7451,x,-.084,-.072,.03,.113,.078,.009);
  plant(q,.32,.028,.003,.636,0xffb69c,false);
  for (const x of [-.385,-.218]) {
    cyl(q,enamel,x,.095,0,.079,.079,.134,24);
    cyl(q,0xaf8260,x,.163,0,.026,.026,.006);
  }
  for (let i=0;i<3;i++)
    box(q,i%2?0xffebbd:mint,.018,.062+.063*i,.004,.242,.065,.219,.03);
  const holder=group(g,.664,.692,-.094,-half);
  for(const x of [-.11,.11]) rod(holder,silver,[x,0,-.129],[x,0,0],.013);
  rod(holder,chrome,[-.12,0,0],[.12,0,0],.016);
  // The moving roll and loose sheet are added by makePaper after baking.
  cyl(g,sea,-.507,.129,-.779,.087,.075,.254,16);
  rod(g,silver,[-.507,.25,-.779],[-.49,.473,-.772],.009);
  ball(g,jade,-.49,.473,-.772,.018,.045,.018);
  solid(g,-.507,-.779,.174,.174,.5);
}
