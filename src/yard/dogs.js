import * as T from 'three';
import {seed} from '../kit.js';

// The dogs of the front yard. Every dog is one skinned mesh and one draw call:
// a clay of soft blobs is skinned once, and each blob pulls its own bone along.
const {PI,sin,cos,abs,min,max,sqrt,exp,log,pow,acos,atan2,hypot,round}=Math,tau=PI*2,pair=[-1,1];
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
const mix=(a,b,t)=>a+(b-a)*t;
const ease=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)};
const wrap=a=>atan2(sin(a),cos(a));
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const BODY=0,CHEST=1,NECK=2,HEAD=3,SNOUT=4,JAW=5,TONGUE=6,EAR=7,TIP=9,LID=11,LOW=13,EYE=15,TAIL=17,LEG=20,FLAP=36,LIPS=37,BONES=38;

// ---- Colours are mixed the way they are painted, in sRGB bytes.
const rgb=h=>[h>>16&255,h>>8&255,h&255];
const lin=x=>pow(max(0,x)/255,2.2);
const toward=(o,c,t)=>{o[0]+=(c[0]-o[0])*t;o[1]+=(c[1]-o[1])*t;o[2]+=(c[2]-o[2])*t;return o};
const set=(o,c)=>{o[0]=c[0];o[1]=c[1];o[2]=c[2];return o};
const blob=(x,y,z,cx,cy,cz,rx,ry,rz,soft=.35)=>ease(1+soft,1-soft,hypot((x-cx)/rx,(y-cy)/ry,(z-cz)/rz));
function curve(knots){
  return x=>{
    let i=0;while(i<knots.length-2&&x>knots[i+1][0])i++;
    return mix(knots[i][1],knots[i+1][1],ease(knots[i][0],knots[i+1][0],x))
  }
}

// ---- Breeds. Millimetres, standing at rest, nose to +Z. `hc` is the middle of
// the skull; everything on the head is measured from it, for the +X side.
const INK=rgb(0x2a2024),MOUTH=rgb(0x7d3140);
const breeds={
  labrador:{
    big:1.12,stroke:8,H:560,seed:11,hip:[70,420,-225],T:165,N:165,Q:116,rear:[74,-238,.24],sho:[70,385,140],U:136,F:156,P:86,front:[72,152,.12],paw:[38,27,51],
    waist:[452,-50],neck:[455,160],skull:[600,258],hc:[628,304],seat:96,limbs:[54,41,29,28,70,47,30,28],
    trunk:[['c',0,395,60,114,142,190],['c',0,384,172,84,100,70],['c',0,482,95,64,58,112],['b',0,404,-105,104,114,158],['b',0,430,-222,98,100,98]],
    haunch:[76,368,-222,52,110,84],blade:[78,388,146,46,94,62],throat:[98,80],k:20,
    skin:[[0,13,-12,86,74,84],[46,-26,8,42,44,52],[33,32,46,30,24,28]],muzzle:[[-18,54,46],[-26,148,37]],flews:[20,-38,128,31,32,50],bridge:[2,108,23,20,60],
    hk:13,eye:[43,12,57,21.5,.28],nose:[-12,186,26],jaw:[-58,42,132,36,26],corner:[-46,58],
    ear:{kind:'drop',path:[[58,44,-18],[79,40,-14],[91,10,-6],[93,-28,2],[87,-62,10]],wide:[26,36,41,34,10],cup:.24},
    tail:{path:[[0,452,-300],[0,456,-372],[0,470,-448],[0,498,-520],[0,530,-572]],r:[36,33,28,21,7],low:[-1.2,-.2,.1],fluff:26},
    colors:{coat:0xe4b877,light:0xf5dcae,deep:0xc98f4c},rim:0.35,iris:0x7b4722,collar:0xd8433f,tongue:1,pant:.75,
    fur:{body:230,head:40,legs:90,tail:90,len:26},scarf:{kind:'scarf',a:0x2f8f86,b:0xf7efe0}
  },
  husky:{
    big:1.1,stroke:9,H:540,seed:23,hip:[64,415,-212],T:163,N:163,Q:114,rear:[68,-226,.26],sho:[62,378,134],U:134,F:152,P:86,front:[62,146,.12],paw:[33,24,46],
    waist:[446,-46],neck:[450,150],skull:[586,238],hc:[614,280],seat:92,limbs:[46,34,24,23,64,42,25,23],
    trunk:[['c',0,394,56,108,132,176],['c',0,388,160,86,106,66],['c',0,470,90,66,62,110],['b',0,410,-100,96,102,146],['b',0,426,-208,92,94,92]],
    haunch:[66,368,-210,44,100,74],blade:[66,390,138,38,84,54],throat:[102,88],k:20,
    skin:[[0,14,-10,80,70,76],[46,-22,0,44,48,48],[31,30,44,27,21,26]],muzzle:[[-16,52,40],[-26,146,29]],flews:[14,-35,126,24,24,44],bridge:[-4,108,18,17,56],
    hk:12,eye:[39,11,54,19.5,.28],nose:[-14,174,21],jaw:[-49,40,122,28,23],corner:[-42,52],
    ear:{kind:'erect',path:[[42,58,-22],[50,92,-24],[54,122,-22],[55,146,-18]],wide:[31,28,17,2],cup:.5,turn:.42},
    tail:{path:[[0,452,-280],[0,520,-338],[0,612,-330],[0,650,-248],[0,606,-190]],r:[30,45,52,46,14],low:[-1.9,-.5,-.7],fluff:46},
    colors:{coat:0x6c7683,light:0xf5f2ee,deep:0x474f5b},rim:0,iris:0x6fc3f0,collar:0x2f6fd0,tongue:1,pant:.8,
    fur:{body:180,head:80,legs:32,tail:140,len:43},scarf:{kind:'bandana',a:0xe2483d,b:0xfdf3e4}
  },
  corgi:{
    big:1.06,stroke:8,H:330,seed:37,hip:[58,232,-178],T:86,N:86,Q:68,rear:[60,-186,.24],sho:[58,204,128],U:72,F:76,P:52,front:[58,134,.1],paw:[31,22,40],
    waist:[262,-40],neck:[264,144],skull:[356,208],hc:[381,248],seat:74,limbs:[40,30,25,24,54,36,25,24],
    trunk:[['c',0,216,50,90,110,160],['c',0,222,142,74,92,60],['c',0,280,90,56,52,104],['b',0,222,-90,86,100,140],['b',0,234,-180,86,92,80]],
    haunch:[62,204,-182,46,80,70],blade:[62,216,132,36,62,50],throat:[82,66],k:18,
    skin:[[0,13,-8,73,62,68],[41,-20,0,38,38,42],[27,28,40,24,18,22]],muzzle:[[-14,44,33],[-22,114,23]],flews:[11,-28,100,19,19,34],bridge:[-4,84,15,14,44],
    hk:11,eye:[34,10,48,19,.28],nose:[-12,137,17.5],jaw:[-40,34,94,23,18],corner:[-35,43],
    ear:{kind:'erect',path:[[38,46,-18],[53,86,-20],[63,122,-18],[68,152,-14]],wide:[30,33,25,4],cup:.42,turn:.5},
    tail:{path:[[0,262,-236],[0,272,-262],[0,280,-284]],r:[34,30,8],low:[-.5,-.2,0],fluff:34},
    colors:{coat:0xdc8a43,light:0xfbf4ea,deep:0xb9682d},rim:0.25,iris:0x6d3c1c,collar:0x2f9e58,tongue:1,pant:.9,
    fur:{body:240,head:60,legs:0,tail:70,len:27,pants:90},scarf:{kind:'bandana',a:0xf4bf36,b:0xffffff}
  },
  dachshund:{
    big:1.06,stroke:6,H:270,seed:41,hip:[46,186,-228],T:71,N:71,Q:55,rear:[50,-236,.22],sho:[48,162,160],U:59,F:62,P:41,front:[52,166,.1],paw:[24,18,33],
    waist:[212,-40],neck:[222,180],skull:[322,240],hc:[342,274],seat:58,limbs:[31,23,18,17,40,27,18,17],
    trunk:[['c',0,182,90,64,78,150],['c',0,176,176,52,66,48],['c',0,216,130,42,42,96],['b',0,188,-80,60,66,170],['b',0,196,-222,60,64,70]],
    haunch:[48,166,-228,32,60,56],blade:[50,170,164,28,52,42],throat:[60,47],k:15,
    skin:[[0,9,-10,55,48,62],[27,-14,6,29,29,42],[20,20,36,18,13,18]],muzzle:[[-11,42,28],[-19,126,20]],flews:[9,-23,108,16,16,36],bridge:[-5,90,14,12,46],
    hk:9,eye:[27,10,41,17,.32],nose:[-11,158,15.5],jaw:[-32,30,105,18,15],corner:[-29,44],
    ear:{kind:'drop',path:[[36,30,-16],[51,25,-14],[60,0,-9],[65,-34,-4],[64,-68,0]],wide:[18,28,35,37,17],cup:.32},
    tail:{path:[[0,206,-282],[0,210,-336],[0,222,-396],[0,244,-450],[0,270,-492]],r:[21,16,12,8,3],low:[-1.2,-.9,-.6],fluff:0},
    colors:{coat:0x37302f,light:0xc88344,deep:0x231d1f},rim:0,iris:0x5e3217,collar:0xe9559a,tongue:.35,pant:.2,
    fur:{body:60,head:0,legs:0,tail:0,len:13},suit:{a:0xe5484d,b:0xffd25a,c:0xb42f3b}
  },
  spitz:{
    collarAt:.6,sides:8,big:1.05,stroke:7,H:280,seed:53,hip:[38,164,-80],T:66,N:66,Q:50,rear:[42,-88,.22],sho:[40,150,66],U:56,F:58,P:38,front:[42,72,.1],paw:[21,16,28],
    waist:[196,-10],neck:[212,66],skull:[282,92],hc:[304,120],seat:62,limbs:[28,20,15,15,38,25,16,15],
    trunk:[['c',0,184,34,92,90,88],['c',0,192,82,78,84,58],['b',0,182,-40,90,86,86],['b',0,184,-88,80,80,58]],
    haunch:[42,150,-80,34,56,46],blade:[44,158,64,32,50,38],throat:[80,58],k:16,
    skin:[[0,9,-8,60,53,56],[33,-14,-4,33,34,36],[21,21,32,19,14,18]],muzzle:[[-11,36,23],[-16,80,15]],flews:[7,-20,70,12,12,24],bridge:[-6,60,11,10,30],
    hk:9,eye:[27,7,38,18,.26],nose:[-8,95,12.5],jaw:[-26,24,64,14,12],corner:[-26,30],
    ear:{kind:'erect',path:[[30,40,-12],[38,62,-14],[43,82,-12],[45,94,-9]],wide:[19,17,10,2],cup:.4,turn:.45},
    tail:{path:[[0,226,-122],[0,282,-138],[0,326,-98],[0,334,-40],[0,316,8]],r:[20,34,40,36,10],low:[-2,-.6,-.7],fluff:58},
    colors:{coat:0xe99a48,light:0xfcdcab,deep:0xc87432},rim:0.25,iris:0x54301b,collar:0x7a4fc0,tongue:1,pant:.8,
    fur:{body:262,head:136,legs:0,tail:130,len:60},suit:{a:0x3f8fd8,b:0xffe066,c:0x2b66a8}
  },
  bulldog:{
    big:1.12,stroke:7,H:380,seed:67,hip:[70,272,-160],T:104,N:104,Q:78,rear:[80,-168,.24],sho:[96,234,112],U:86,F:92,P:56,front:[116,120,.08],paw:[34,25,43],
    waist:[300,-34],neck:[286,120],skull:[352,184],hc:[372,232],seat:84,limbs:[50,38,29,27,56,38,28,26],
    trunk:[['c',0,226,56,124,122,130],['c',0,222,118,108,100,62],['c',0,300,70,78,58,90],['b',0,254,-70,96,92,120],['b',0,272,-150,86,86,80]],
    haunch:[70,240,-158,46,82,68],blade:[96,240,112,48,78,58],throat:[110,98],k:20,
    skin:[[0,12,-14,94,70,82],[60,-26,10,46,48,52],[38,34,46,32,22,26],[0,20,76,30,12,16]],muzzle:[[-14,54,52],[-18,78,46]],flews:[33,-36,76,34,40,38],bridge:[-2,72,30,22,24],
    hk:12,eye:[50,14,60,20,.3],nose:[2,110,25],jaw:[-62,26,108,50,30],corner:[-56,46],
    ear:{kind:'drop',path:[[52,60,-18],[74,68,-16],[90,58,-10],[94,40,-4]],wide:[22,27,23,7],cup:.25},
    tail:{path:[[0,306,-226],[0,304,-246],[0,294,-258]],r:[20,16,6],low:[-.2,0,0],fluff:0},
    colors:{coat:0xf6eee3,light:0xffffff,deep:0xc98650},rim:0.2,iris:0x6b3d20,collar:0x3b3b44,tongue:.5,pant:.3,under:1,
    fur:{body:60,head:0,legs:0,tail:0,len:13},scarf:{kind:'scarf',a:0xd9363c,b:0xfff6ea}
  }
};

// ---- Paint. part, position in millimetres (from hc on the head), normal.
const P1=[0,0,0];
const face={
  labrador(o,x,y,z){
    const a=abs(x);
    toward(o,this.light,.75*blob(a,y,z,14,-30,140,46,40,70)+.4*blob(a,y,z,34,36,56,20,13,26)+.35*ease(-24,-60,y));
    toward(o,this.deep,.3*ease(40,80,y)*ease(40,-30,z)+.3*blob(a,y,z,46,12,66,30,22,24,.5));
  },
  husky(o,x,y,z){
    const a=abs(x),brow=huskyMask(a)-max(0,30-z)*.62;
    const white=ease(brow+4,brow-5,y);
    toward(o,this.deep,.45*ease(brow+34,brow+4,y));toward(o,this.light,white);
    // A thin grey line runs down the bridge.
    toward(o,this.coat,.72*ease(12,7,a+max(0,z-90)*.05)*ease(-22,-6,y)*ease(172,120,z)*white)
  },
  corgi(o,x,y,z){
    const a=abs(x);
    toward(o,this.deep,.3*ease(30,70,y));
    toward(o,this.light,.45*blob(a,y,z,33,32,50,15,8,24));
    toward(o,this.light,max(ease(3,-3,a-7-26*ease(34,-14,y)-10*ease(-6,-26,y))*ease(0,16,z),ease(-24,-34,y-max(0,a-30)*.25)*ease(-30,0,z)))
  },
  dachshund(o,x,y,z){
    const a=abs(x),tan=max(ease(34,46,z+a*.3)*ease(3,-3,y+3-max(0,a-10)*.9),blob(a,y,z,19,29,46,8,7,16,.25),ease(-16,-24,y+max(0,20-z)*.3));
    toward(o,this.light,tan);toward(o,this.deep,.35*blob(a,y,z,8,-24,150,18,12,26)*tan)
  },
  spitz(o,x,y,z){
    const a=abs(x);
    toward(o,this.light,.85*max(blob(a,y,z,44,-14,10,26,34,40,.5),ease(-18,-34,y))+.35*blob(a,y,z,21,26,40,10,6,16));
    toward(o,this.deep,.55*blob(a,y,z,0,-6,76,17,15,38,.5)+.25*ease(24,54,y))
  },
  bulldog(o,x,y,z){
    const a=abs(x),patch=max(blob(a,y,z,64,22,30,44,42,60,.12),ease(-30,-44,z)*ease(-30,10,y));
    toward(o,this.deep,patch*.95);
    toward(o,rgb(0xefc2b2),.5*blob(a,y,z,0,-2,104,40,22,20,.5)+.3*blob(a,y,z,51,14,68,28,26,20,.4));
    // Folds over the nose and on the forehead.
    for(const [h,l,r] of [[36,30,4.5]])toward(o,rgb(0xcfae9c),.6*ease(r,.5,abs(y-h+a*a*.006))*ease(l,l*.6,a)*ease(20,50,z));
    toward(o,rgb(0xa8714f),.55*ease(3.5,.8,abs(y-10-a*.18+max(0,a-24)*1.1))*ease(48,34,a)*ease(1,8,a)*ease(60,74,z))
  }
};
const huskyMask=curve([[0,2],[9,8],[24,42],[40,46],[58,28],[72,2],[86,-14]]);
// Trunk, legs and tail, millimetres from the ground.
const coats={
  labrador(o,part,x,y,z,ny){
    toward(o,this.light,part==='leg'?.55*ease(260,60,y):.8*ease(.1,-.9,ny)+.35*ease(160,260,z));
    toward(o,this.deep,part==='tail'?.25:.32*ease(.2,1,ny))
  },
  husky(o,part,x,y,z,ny){
    if(part==='leg'){toward(o,this.light,ease(330,270,y+(z<0?40:0)));return}
    if(part==='tail'){toward(o,this.deep,.6*ease(-290,-200,z)*ease(560,620,y));toward(o,this.light,.95*ease(.15,-.5,ny*(z>-200?-1:1))*ease(480,540,y));return}
    const edge=mix(395,418,ease(-150,40,z))-70*ease(-120,-180,z)*ease(36,62,abs(x))+50*ease(-262,-292,z)*ease(50,30,abs(x))+max(0,z-60)*.55;
    toward(o,this.deep,.55*ease(440,500,y));toward(o,this.light,max(ease(edge+9,edge-12,y+4*sin(z*.09)),ease(430,460,y)*ease(-2,16,z-150-(y-450)*.65)))
  },
  corgi(o,part,x,y,z,ny){
    if(part==='leg'){toward(o,this.light,ease(z<0?120:190,z<0?92:150,y));return}
    if(part==='tail'){toward(o,this.light,.7*ease(0,-.7,ny));return}
    toward(o,this.deep,.35*ease(260,320,y)*ease(130,60,z));
    toward(o,this.light,max(ease(172,150,y),ease(118,142,z+max(0,240-y)*.25),.75*ease(-226,-250,z)*ease(290,230,y)*ease(60,40,abs(x))))
  },
  dachshund(o,part,x,y,z,ny){
    if(part==='leg'){toward(o,this.light,ease(118,82,y));return}
    if(part==='tail'){toward(o,this.light,.8*ease(-.2,-.8,ny)*ease(-420,-330,z));return}
    toward(o,this.light,max(blob(abs(x),y,z,24,196,216,19,20,30,.2),.55*ease(-.75,-.97,ny),blob(abs(x),y,z,14,196,-292,18,24,26,.3)));
    toward(o,this.deep,.4*ease(.2,1,ny))
  },
  spitz(o,part,x,y,z,ny){
    if(part==='leg'){toward(o,this.light,.35);return}
    if(part==='tail'){toward(o,this.light,.8*ease(290,335,y)+.2);return}
    toward(o,this.light,.9*max(ease(.1,-.7,ny),blob(abs(x),y,z,0,196,140,60,62,46,.5),ease(-104,-136,z)*ease(230,190,y)));
    toward(o,this.deep,.35*ease(.3,1,ny))
  },
  bulldog(o,part,x,y,z,ny){
    if(part==='leg'){toward(o,rgb(0xefd2c4),.35*ease(50,10,y));return}
    if(part==='tail'){toward(o,this.deep,.9);return}
    toward(o,this.deep,.95*max(blob(abs(x),y,z,34,330,-120,84,76,92,.1),blob(abs(x),y,z,96,300,40,42,44,46,.12)));
    toward(o,rgb(0xf0cfc2),.5*ease(-.5,-1,ny))
  }
};

// ---- Pictures: [head | trunk] painted for each dog, then plain fur and locks
// shared by all. Red is brightness, green is where a lock has hair.
const SIZE=512;
let shared=null;
function strands(){
  if(shared)return shared;
  const can=document.createElement('canvas');can.width=SIZE;can.height=SIZE/2;
  const g=can.getContext('2d',{willReadFrequently:true}),rnd=seed(71);
  g.lineCap='round';g.fillStyle='rgb(200,200,200)';g.fillRect(0,0,SIZE,128);
  g.save();g.beginPath();g.rect(0,0,SIZE,128);g.clip();
  for(let i=0;i<3300;i++){
    const x=rnd()*SIZE-14,y=rnd()*128,l=13+rnd()*24,k=(rnd()-.5)*5,t=172+rnd()*68|0;
    g.strokeStyle='rgb('+t+','+t+','+t+')';g.lineWidth=.8+rnd()*1.7;
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+l*.5,y+k,x+l,y+k*.4);g.stroke()
  }
  g.restore();g.fillStyle='#000';g.fillRect(0,128,SIZE,128);
  for(let j=0;j<7;j++){
    g.save();g.beginPath();g.rect(j*64+1,129,62,127);g.clip();g.translate(j*64+32,256);
    const lean=(j%2?1:-1)*(2+j*.8);
    for(let i=0;i<46;i++){
      const q=rnd()*2-1,h=(70+rnd()*54)*(1-.42*q*q),w=1.1+rnd()*1.7,a=q*19,b=q*(17+10*rnd())+lean,t=150+(i/46*60+rnd()*45|0);
      g.fillStyle='rgb('+t+',255,0)';g.beginPath();g.moveTo(a-w,2);
      g.quadraticCurveTo(a*1.2-w,-h*.55,b,-h);g.quadraticCurveTo(a*1.2+w,-h*.5,a+w,2);g.fill()
    }
    g.restore()
  }
  // A snowflake and a plain round one.
  g.save();g.translate(480,160);g.strokeStyle='rgb(255,255,0)';g.lineWidth=5;
  for(let i=0;i<6;i++){g.rotate(PI/3);g.beginPath();g.moveTo(0,0);g.lineTo(0,-26);g.moveTo(-8,-23);g.lineTo(0,-14);g.lineTo(8,-23);g.stroke()}
  g.restore();g.fillStyle='rgb(255,255,0)';g.beginPath();g.arc(480,224,22,0,7);g.fill();
  return shared=can
}
// Hair by hair: the borders of the markings come out furry by themselves.
function brush(g,skin,X,rnd,count,long){
  const W=SIZE/2,p=V(),n=V(),o=[0,0,0],css=k=>'rgb('+(min(255,o[0]*k)|0)+','+(min(255,o[1]*k)|0)+','+(min(255,o[2]*k)|0)+')';
  g.save();g.beginPath();g.rect(X,0,W,W);g.clip();
  for(let j=0;j<W;j+=8)for(let i=0;i<W;i+=8){
    skin.at((i+4)/W,(j+4)/W,p,n);skin.tint(o,p.x,p.y,p.z,n.x,n.y,n.z);g.fillStyle=css(.9);g.fillRect(X+i,j,8,8)
  }
  g.lineCap='round';
  for(let i=0;i<count;i++){
    const x=rnd()*W,y=rnd()*W,l=long*(.6+.8*rnd()),k=(rnd()-.5)*7;
    skin.at(x/W,clamp((y+l*.4)/W),p,n);skin.tint(o,p.x,p.y,p.z,n.x,n.y,n.z);
    g.strokeStyle=css(.86+.22*rnd());g.lineWidth=1+rnd()*1.7;
    g.beginPath();g.moveTo(X+x,y);g.quadraticCurveTo(X+x+k,y+l*.5,X+x+k*.6,y+l);g.stroke()
  }
  g.restore()
}

// ---- Light as on Lili's coat, but counted for every pixel, plus the haze of the yard.
const material=map=>{
  const m=new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,alphaToCoverage:true,fog:true,
    uniforms:Object.assign(T.UniformsUtils.clone(T.UniformsLib.fog),{atlas:{value:map},rig:{value:new Float32Array(BONES*12)}}),
    vertexShader:`
      attribute vec4 bone,pull;
      uniform vec4 rig[${BONES*3}];
      varying vec3 tint,facing,toEye;
      varying vec2 tex;
      #include <fog_pars_vertex>
      void main(){
        ivec4 b=ivec4(bone+.5)*3;vec4 k=pull/dot(pull,vec4(1.));
        vec4 r0=rig[b.x]*k.x+rig[b.y]*k.y+rig[b.z]*k.z+rig[b.w]*k.w;
        vec4 r1=rig[b.x+1]*k.x+rig[b.y+1]*k.y+rig[b.z+1]*k.z+rig[b.w+1]*k.w;
        vec4 r2=rig[b.x+2]*k.x+rig[b.y+2]*k.y+rig[b.z+2]*k.z+rig[b.w+2]*k.w;
        vec4 p=vec4(position,1.);
        vec4 w=modelMatrix*vec4(dot(r0,p),dot(r1,p),dot(r2,p),1.);
        facing=mat3(modelMatrix)*vec3(dot(r0.xyz,normal),dot(r1.xyz,normal),dot(r2.xyz,normal));
        toEye=cameraPosition-w.xyz;tint=color;tex=uv;
        vec4 mvPosition=viewMatrix*w;
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      varying vec3 tint,facing,toEye;
      varying vec2 tex;
      #include <fog_pars_fragment>
      void main(){
        vec3 n=normalize(facing),v=normalize(toEye),c=tint;
        vec3 sun=vec3(-.4955,.7311,-.4630),fill=vec3(.4819,.3534,.8032);
        float opacity=1.,wrap=max(0.,.18+.82*dot(n,sun)),rim=1.-clamp(dot(n,v),0.,1.);
        vec3 light=vec3(.47,.437,.455)+n.y*.14+vec3(.61,.56,.49)*wrap+vec3(.34,.35,.4)*max(dot(n,fill),0.);
        if(tex.x>=0.){
          vec3 t=texture2D(atlas,tex).rgb;
          if(tex.y>.75){
            if(t.g<.14)discard;
            opacity=smoothstep(.12,.66,t.g);
            float l=t.r/max(.3,t.g);c*=l*l*1.62;
          }else c*=tex.y>.5?t*t*1.5:t*t;
          light+=vec3(.48,.44,.41)*rim*rim*(.3+wrap);
        }
        c*=light;
        if(tex.x<0.){
          // Wet things mirror the sky and the sun.
          float s=max(dot(n,normalize(v+fill)),0.);
          c+=tex.y*(vec3(pow(s,70.))+vec3(.32,.37,.42)*smoothstep(.45,.95,reflect(-v,n).y));
        }
        vec3 k=max(c-.74,0.);c=min(c,.74)+.27*(1.-exp(-k*3.4));
        gl_FragColor=vec4(c,opacity);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  });
  // The yard frees textures found on a material when it closes.
  m.atlas=map;return m
};

// ---- Clay: a soft union of blobs. Each of them belongs to a bone.
function clay(k){
  const parts=[],f=(x,y,z)=>{let s=0;for(let i=0;i<parts.length;i++)s+=parts[i].mass*exp(-parts[i].d(x,y,z)/k);return -k*log(s+1e-30)-(f.extra?f.extra(x,y,z):0)};
  f.extra=null;f.parts=parts;f.k=k;
  f.egg=(bone,x,y,z,a,b,c,tilt=0,mass=1)=>{
    const s=sin(tilt),q=cos(tilt);
    parts.push({bone,mass,d(px,py,pz){
      px-=x;py-=y;pz-=z;
      if(tilt){const t=py*q+pz*s;pz=pz*q-py*s;py=t}
      const u=px/a,v=py/b,w=pz/c,l=sqrt(u*u+v*v+w*w);
      if(l<1e-4)return -min(a,b,c);
      const u2=u/a,v2=v/b,w2=w/c;return l*(l-1)/sqrt(u2*u2+v2*v2+w2*w2)
    }});return f
  };
  f.limb=(bone,p,q,r0,r1,mass=1)=>{
    const x=q.x-p.x,y=q.y-p.y,z=q.z-p.z,l=x*x+y*y+z*z;
    parts.push({bone,mass,d(px,py,pz){
      px-=p.x;py-=p.y;pz-=p.z;
      const h=clamp((px*x+py*y+pz*z)/l);return hypot(px-h*x,py-h*y,pz-h*z)-mix(r0,r1,h)
    }});return f
  };
  f.normal=(p,n)=>{
    const e=.0012;
    return n.set(f(p.x+e,p.y,p.z)-f(p.x-e,p.y,p.z),f(p.x,p.y+e,p.z)-f(p.x,p.y-e,p.z),f(p.x,p.y,p.z+e)-f(p.x,p.y,p.z-e)).normalize()
  };
  // From inside along a ray to the surface.
  f.cast=(o,d,out)=>{
    let t=.001;
    for(let i=0;i<26;i++){const q=f(o.x+d.x*t,o.y+d.y*t,o.z+d.z*t);t=max(.0005,t-q*.92);if(abs(q)<1.5e-4)break}
    return out.copy(d).multiplyScalar(t).add(o)
  };
  // Four strongest bones at a point.
  f.pull=(p,soft=k)=>{
    const w={};let list=[],sum=0;
    for(const e of parts)w[e.bone]=(w[e.bone]||0)+e.mass*exp(-e.d(p.x,p.y,p.z)/soft);
    for(const b in w)list.push([+b,w[b]]);
    list.sort((a,b)=>b[1]-a[1]);list=list.slice(0,4);
    for(const e of list)sum+=e[1];
    for(const e of list)e[1]/=sum;
    return list
  };
  return f
}
const only=bone=>[[bone,1]];

// The skull comes first: eyes and nose are set on its surface.
function makeSkull(B){
  const mm=v=>v/1000,h=B.hc,f=clay(mm(B.hk)),[m0,m1]=B.muzzle,half=V(0,mm(h[0]+(m0[0]+m1[0])/2),mm(h[1]+(m0[1]+m1[1])/2)),r=mm((m0[2]+m1[2])/2);
  const at=(b,[x,y,z,a,c,e],mass)=>{for(const s of x?pair:[1])f.egg(b,s*mm(x),mm(h[0]+y),mm(h[1]+z),mm(a),mm(c),mm(e),0,mass)};
  B.skin.forEach((e,i)=>at(HEAD,e,i?.6:1));
  f.limb(HEAD,V(0,mm(h[0]+m0[0]),mm(h[1]+m0[1])),half,mm(m0[2]),r,.5).limb(SNOUT,half,V(0,mm(h[0]+m1[0]),mm(h[1]+m1[1])),r,mm(m1[2]),.5);
  at(SNOUT,B.flews,.6);at(HEAD,[0,...B.bridge],.4);
  const forth=(x,y,z)=>(f.cast(V(mm(x),mm(h[0]+y),mm(h[1]+z)),V(0,0,1),V()).z)*1000-h[1],[ex,ey,,er,yaw]=B.eye,n=B.nose;
  const front=forth(ex,ey,10);B.eye=[ex-sin(yaw)*er*.44,ey,front-cos(yaw)*er*.44,er,yaw];
  B.nose=[n[0],forth(0,n[0],m1[1]-10)-n[2]*.2,n[2]];
  at(SNOUT,[0,n[0]-3,B.nose[1]-n[2]*.7,n[2]*.95,n[2]*.74,n[2]*.7],.6);
  // Shallow sockets hold the eyes.
  const [cx,cy,cz]=B.eye;
  f.extra=(x,y,z)=>{const a=(abs(x)*1000-cx)/(er*1.2),b=(y*1000-h[0]-cy)/er,c=(z*1000-h[1]-cz-er*.6)/(er*1.3),r=a*a+b*b+c*c;return r<6?-.0045*exp(-r):0};
  return f
}

// ---- The bones, plain numbers: rest places, live angles, world matrices 3x4.
function makeRig(B){
  const mm=v=>v/1000,up=new Array(BONES).fill(BODY),at=[],base=new Float64Array(BONES),order=new Array(BONES).fill(0);
  const put=(b,parent,x,y,z,yaw=0)=>{up[b]=parent;at[b]=[mm(x),mm(y),mm(z)];base[b]=yaw};
  const [hx,hy,hz]=B.hip,[sx,sy,sz]=B.sho,h=B.hc,e=B.eye;
  put(BODY,-1,0,hy,hz);put(CHEST,BODY,0,...B.waist);put(NECK,CHEST,0,...B.neck);put(HEAD,NECK,0,...B.skull);
  put(SNOUT,HEAD,0,h[0]-20,h[1]+B.muzzle[0][1]);put(JAW,HEAD,0,h[0]+B.jaw[0],h[1]+B.jaw[1]);
  put(TONGUE,JAW,0,h[0]+B.jaw[0]+4,h[1]+B.jaw[1]+B.jaw[2]*.32);
  pair.forEach((s,i)=>{
    const p=B.ear.path,a=p[0],b=p[p.length>4?2:1];
    put(EAR+i,HEAD,s*a[0],h[0]+a[1],h[1]+a[2]);put(TIP+i,EAR+i,s*b[0],h[0]+b[1],h[1]+b[2]);
    for(const q of [LID,LOW,EYE])put(q+i,HEAD,s*e[0],h[0]+e[1],h[1]+e[2],s*e[4])
  });
  const t=B.tail.path,line=new T.CatmullRomCurve3(t.map(p=>V(...p)));
  [0,.3,.62].forEach((k,i)=>{const p=line.getPoint(k);put(TAIL+i,i?TAIL+i-1:BODY,p.x,p.y,p.z)});
  put(FLAP,NECK,0,mix(B.neck[0],B.skull[0],.35),mix(B.neck[1],B.skull[1],.35)+B.throat[0]*.8);
  put(LIPS,SNOUT,0,h[0]+B.jaw[0]-B.muzzle[1][2]*.08,h[1]+B.jaw[1]+B.jaw[2]*.9);
  const legs=[];
  for(const front of [-1,1])for(const side of pair){
    const f=front>0,q=f?B.front:B.rear,b=LEG+legs.length*4;
    legs.push({front,side,b,x:side*mm(f?sx:hx),y:mm(f?sy:hy),z:mm(f?sz:hz),U:mm(f?B.U:B.T),F:mm(f?B.F:B.N),P:mm(f?B.P:B.Q),
      px:side*mm(q[0]),pz:mm(q[1]),psi:q[2],on:f?CHEST:BODY});
    for(let i=0;i<4;i++){up[b+i]=i?b+i-1:-1;at[b+i]=[0,0,0];order[b+i]=1}
  }
  const n=BONES,shift=new Float64Array(n*3),turn=new Float64Array(n*3),size=new Float64Array(n*3).fill(1),home=new Float64Array(n*3);
  const world=new Float64Array(n*12),back=new Float64Array(n*12);
  for(let b=0;b<n;b++)for(let i=0;i<3;i++)home[b*3+i]=at[b][i]-(up[b]<0?0:at[up[b]][i]);
  for(const l of legs){home[(l.b+1)*3+1]=-l.U;home[(l.b+2)*3+1]=-l.F;home[(l.b+3)*3+1]=-l.P}

  function run(from,to){
    for(let b=from;b<to;b++){
      const i=b*3,w=b*12,x=turn[i],y=turn[i+1]+base[b],z=turn[i+2],sa=sin(x),ca=cos(x),sb=sin(y),cb=cos(y),sc=sin(z),cc=cos(z);
      let a0,a1,a2,b0,b1,b2,c0,c1,c2;
      if(order[b]){a0=cc*cb-sc*sa*sb;a1=-sc*ca;a2=cc*sb+sc*sa*cb;b0=sc*cb+cc*sa*sb;b1=cc*ca;b2=sc*sb-cc*sa*cb;c0=-ca*sb;c1=sa;c2=ca*cb}
      else{a0=cb*cc+sb*sa*sc;a1=-cb*sc+sb*sa*cc;a2=sb*ca;b0=ca*sc;b1=ca*cc;b2=-sa;c0=-sb*cc+cb*sa*sc;c1=sb*sc+cb*sa*cc;c2=cb*ca}
      const tx=home[i]+shift[i],ty=home[i+1]+shift[i+1],tz=home[i+2]+shift[i+2];
      if(up[b]<0){world[w]=a0;world[w+1]=a1;world[w+2]=a2;world[w+3]=tx;world[w+4]=b0;world[w+5]=b1;world[w+6]=b2;world[w+7]=ty;world[w+8]=c0;world[w+9]=c1;world[w+10]=c2;world[w+11]=tz;continue}
      const p=up[b]*12;
      for(let r=0;r<12;r+=4){
        const u=world[p+r],v=world[p+r+1],q=world[p+r+2];
        world[w+r]=u*a0+v*b0+q*c0;world[w+r+1]=u*a1+v*b1+q*c1;world[w+r+2]=u*a2+v*b2+q*c2;world[w+r+3]=u*tx+v*ty+q*tz+world[p+r+3]
      }
    }
  }
  // Two links and a foot: `psi` leans the pastern forward, `toe` tips the paw.
  function step(l,px,py,pz,psi,toe){
    const o=world,w=l.on*12,g=l.b*3,u=at[l.on],x0=l.x-u[0],y0=l.y-u[1],z0=l.z-u[2];
    const x=o[w]*x0+o[w+1]*y0+o[w+2]*z0+o[w+3],y=o[w+4]*x0+o[w+5]*y0+o[w+6]*z0+o[w+7],z=o[w+8]*x0+o[w+9]*y0+o[w+10]*z0+o[w+11];
    const dx=px-x,dy=y-py,cant=atan2(dx,max(.01,dy)),v=sqrt(dx*dx+dy*dy)-l.P*cos(psi),dz=pz-l.P*sin(psi)-z;
    const d=clamp(hypot(v,dz),abs(l.U-l.F)+.004,(l.U+l.F)*.9985),phi=atan2(-dz,v);
    const hipA=acos(clamp((l.U*l.U+d*d-l.F*l.F)/(2*l.U*d),-1,1)),kneeA=acos(clamp((l.F*l.F+d*d-l.U*l.U)/(2*l.F*d),-1,1));
    const a=phi+l.front*hipA,b=phi-l.front*kneeA;
    shift[g]=x;shift[g+1]=y;shift[g+2]=z;
    turn[g]=a;turn[g+2]=cant;turn[g+3]=b-a;turn[g+6]=-psi-b;turn[g+9]=toe+psi;turn[g+11]=-cant
  }
  const place=(b,v)=>v.set(world[b*12+3],world[b*12+7],world[b*12+11]);
  function freeze(){
    for(let b=0;b<n;b++){
      const w=b*12,o=world,x=o[w+3],y=o[w+7],z=o[w+11];
      for(let i=0;i<3;i++){
        for(let j=0;j<3;j++)back[w+i*4+j]=o[w+j*4+i];
        back[w+i*4+3]=-(o[w+i]*x+o[w+4+i]*y+o[w+8+i]*z)
      }
    }
  }
  function skin(out){
    for(let b=0;b<n;b++){
      const w=b*12,s=b*3,x=size[s],y=size[s+1],z=size[s+2];
      for(let r=0;r<12;r+=4){
        const u=world[w+r]*x,v=world[w+r+1]*y,q=world[w+r+2]*z;
        out[w+r]=u*back[w]+v*back[w+4]+q*back[w+8];out[w+r+1]=u*back[w+1]+v*back[w+5]+q*back[w+9];
        out[w+r+2]=u*back[w+2]+v*back[w+6]+q*back[w+10];out[w+r+3]=u*back[w+3]+v*back[w+7]+q*back[w+11]+world[w+r+3]
      }
    }
  }
  return {at,up,legs,shift,turn,size,home,world,run,step,place,freeze,skin}
}

// ---- One buffer for the whole dog.
function sculpt(B,rig,skull,winter,rnd){
  const pos=[],nor=[],col=[],uvs=[],bones=[],pulls=[],ids=[],open=[],fields=[];
  const mm=v=>v/1000,h=B.hc,p=V(),q=V(),n=V(),d=V(),o=[0,0,0],suit=winter&&B.suit,look=B.paint;
  function vertex(p,n,c,u,v,w,shade=1){
    const k=pos.length/3;
    pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);col.push(c[0]*shade,c[1]*shade,c[2]*shade);uvs.push(u,v);
    for(let i=0;i<4;i++){bones.push(w[i]?w[i][0]:0);pulls.push(w[i]?w[i][1]*255:0)}
    open.push(1);return k
  }
  const linear=c=>[lin(c[0]),lin(c[1]),lin(c[2])],white=[1,1,1];
  // Rays leave a curved axis and stop at the clay. Side 0 looks down, and the
  // picture is mirrored, so both halves share the pixels and there is no seam.
  function cover(f,knots,rows,m,tint,low=-1){
    const s={n:rows,m,P:[],N:[],W:[],tint,wrap:true};
    for(let i=0;i<=rows;i++){
      const t=i/rows*(knots.length-1),k=min(knots.length-2,t|0),e=[0,1,2,3,4].map(c=>mix(knots[k][c]||0,knots[k+1][c]||0,t-k));
      const st=sin(e[2]),ct=cos(e[2]),sp=sin(e[3]),cp=cos(e[3]);
      for(let j=0;j<m;j++){
        const a=tau*j/m,x=sin(a),y=cos(a);
        q.set(e[4],e[0],e[1]);d.set(sp*x,cp*st-sp*y*ct,cp*ct+sp*y*st);
        const c=f.cast(q,d,V());c.y=max(low,c.y);
        s.P.push(c);s.N.push(f.normal(c,V()));s.W.push(f.pull(c))
      }
    }
    s.at=(u,v,p,n)=>{
      const i=min(rows-1e-4,v*rows),j=min(m/2-1e-4,u*m/2),a=i|0,b=j|0,x=i-a,y=j-b;p.set(0,0,0);n.set(0,0,0);
      for(let r=0;r<2;r++)for(let c=0;c<2;c++){const k=(a+r)*m+b+c,w=(r?x:1-x)*(c?y:1-y);p.addScaledVector(s.P[k],w);n.addScaledVector(s.N[k],w)}
      n.normalize()
    };
    return s
  }
  // Any grid of points; the winding tells which way is out.
  function sheet(rows,m,at,pull,tint,wrap=true){
    const s={n:rows,m:wrap?m:m+1,P:[],N:[],W:[],tint,wrap},c=s.m;
    for(let i=0;i<=rows;i++)for(let j=0;j<c;j++){const v=V();at(i/rows,j/m,v);s.P.push(v);s.W.push(pull(i/rows,v))}
    let volume=0;
    for(let i=0;i<=rows;i++)for(let j=0;j<c;j++){
      const l=wrap?(j+c-1)%c:max(0,j-1),r=wrap?(j+1)%c:min(c-1,j+1);
      p.copy(s.P[i*c+r]).sub(s.P[i*c+l]);q.copy(s.P[min(rows,i+1)*c+j]).sub(s.P[max(0,i-1)*c+j]);
      const e=V().crossVectors(p,q);if(e.length()>1e-12)e.normalize();s.N.push(e)
    }
    for(const [i,k] of [[0,1],[rows,rows-1]])for(let j=0;j<c;j++)if(s.N[i*c+j].length()<.5){
      n.set(0,0,0);for(let r=0;r<c;r++)n.add(s.N[k*c+r]);s.N[i*c+j].copy(n.normalize())
    }
    const mid=V();for(const v of s.P)mid.add(v);mid.multiplyScalar(1/s.P.length);
    s.P.forEach((v,i)=>{volume+=p.copy(v).sub(mid).dot(s.N[i])});
    if(volume<0)for(const v of s.N)v.negate();
    return s
  }
  // tex: [x,y,w,h] of the atlas in pixels, along v and around; nothing means bare skin.
  function pour(s,{tex,own,shine=0,shade,flat,facet}={}){
    const c=s.m,first=pos.length/3;
    // Woven stripes want sharp edges: every quad brings its own corners.
    if(facet){
      for(let i=0;i<s.n;i++)for(let j=0;j<(s.wrap?c:c-1);j++){
        const a=pos.length/3,k=[i*c+j,i*c+(j+1)%c,(i+1)*c+j,(i+1)*c+(j+1)%c];
        s.tint(o,0,0,0,0,0,0,(i+.5)/s.n,(j+.5)/(s.wrap?c:c-1),j,i);const colour=linear(o);
        for(const e of k)vertex(s.P[e],s.N[e],colour,-1,shine,s.W[e]);
        ids.push(a,a+1,a+2,a+1,a+3,a+2)
      }
      return s
    }
    for(let i=0;i<=s.n;i++)for(let j=0;j<c;j++){
      const k=i*c+j,u=s.wrap?1-abs(1-2*j/c):j/max(1,c-1),v=i/s.n,a=s.P[k],e=s.N[k];
      let x=-1,y=shine,colour=white;
      if(own!==undefined){x=(own+1.5+u*253)/SIZE;y=(1.5+v*253)/SIZE}
      else{
        s.tint(o,a.x,a.y,a.z,e.x,e.y,e.z,v,u,j);colour=linear(o);
        if(tex){x=(tex[0]+v*tex[2])/SIZE;y=(258+tex[1]+u*tex[3])/SIZE}
      }
      vertex(a,e,colour,x,y,s.W[k],shade?shade(a,e,v,u):1);if(flat)open[open.length-1]=0
    }
    for(let i=0;i<s.n;i++)for(let j=0;j<(s.wrap?c:c-1);j++){
      const a=first+i*c+j,b=first+i*c+(j+1)%c,e=a+c,g=b+c,A=s.P[i*c+j],D=s.P[(i+1)*c+j];
      if(A.distanceToSquared(s.P[i*c+(j+1)%c])>1e-10)ids.push(a,b,e);
      if(D.distanceToSquared(s.P[(i+1)*c+(j+1)%c])>1e-10)ids.push(b,g,e)
    }
    return s
  }
  // Two-triangle locks, spread evenly over the area.
  function fur(s,count,{len=20,lay=.8,lift=.4,wide=.42,comb,keep,avoid,size,tone=1}){
    if(!count)return;
    const area=[],c=s.m,tris=s.wrap?c:c-1;let sum=0,ix=0;
    for(let i=0;i<s.n;i++)for(let j=0;j<tris;j++){
      const a=s.P[i*c+j],b=s.P[i*c+(j+1)%c],e=s.P[(i+1)*c+j],g=s.P[(i+1)*c+(j+1)%c];
      p.copy(a).add(b).add(e).add(g).multiplyScalar(.25);n.copy(s.N[i*c+j]);
      const k=keep?keep(p.x*1000,p.y*1000,p.z*1000,n,(i+.5)/s.n):1;
      sum+=max(0,k)*p.copy(g).sub(a).cross(q.copy(e).sub(b)).length();area.push(sum)
    }
    const at=V(),dir=V(),side=V(),root=V(),tip=V(),end=V(),r=V();
    for(let k=0;k<count;k++){
      const goal=(k+rnd())*sum/count;while(ix<area.length-1&&area[ix]<goal)ix++;
      const i=ix/tris|0,j=ix%tris,x=rnd(),y=rnd();at.set(0,0,0);n.set(0,0,0);let best=0,w=null;
      for(let a=0;a<2;a++)for(let b=0;b<2;b++){
        const e=(a?x:1-x)*(b?y:1-y),t=(i+a)*c+(j+b)%c;at.addScaledVector(s.P[t],e);n.addScaledVector(s.N[t],e);if(e>=best){best=e;w=s.W[t]}
      }
      n.normalize();s.tint(o,at.x,at.y,at.z,n.x,n.y,n.z,(i+x)/s.n,0,j);
      comb(dir,at,n);dir.x+=(rnd()-.5)*.5;dir.y+=(rnd()-.5)*.5;dir.z+=(rnd()-.5)*.5;
      dir.addScaledVector(n,-dir.dot(n)).normalize();
      side.crossVectors(dir,n).applyAxisAngle(n,(rnd()-.5)*.9);
      if(avoid&&avoid(p.copy(at).addScaledVector(dir,mm(len)*.6),at))continue;
      const l=mm(len)*(.65+.6*rnd())*(size?size(at):1),z=l*wide,k1=tone*(.9+.22*rnd()),tile=(rnd()*7|0)/8,e=linear(o),f=[e[0]*.72,e[1]*.7,e[2]*.7];
      root.copy(at).addScaledVector(n,-l*.12).addScaledVector(dir,-l*.12);tip.copy(at).addScaledVector(n,l*lift).addScaledVector(dir,l*lay);
      end.copy(n).addScaledVector(dir,.22).normalize();
      const v0=510/SIZE,v1=390/SIZE,u0=tile+.004,u1=tile+.121;
      const a=vertex(r.copy(root).addScaledVector(side,-z),n,f,u0,v0,w,k1);
      vertex(r.copy(root).addScaledVector(side,z),n,f,u1,v0,w,k1);
      vertex(r.copy(tip).addScaledVector(side,-z),end,e,u0,v1,w,k1);vertex(r.copy(tip).addScaledVector(side,z),end,e,u1,v1,w,k1);
      ids.push(a,a+1,a+2,a+2,a+1,a+3)
    }
  }
  const plain=c=>{const k=rgb(c);return t=>set(t,k)};

  // ---- Trunk with the neck
  const torso=clay(mm(B.k));fields.push(torso);
  for(const [b,x,y,z,a,c,e,t] of B.trunk)torso.egg(b==='c'?CHEST:BODY,x/1000,y/1000,z/1000,a/1000,c/1000,e/1000,t||0);
  for(const l of rig.legs){const [x,y,z,a,c,e]=l.front>0?B.blade:B.haunch;torso.egg(l.b,l.side*mm(x),mm(y),mm(z),mm(a),mm(c),mm(e))}
  const N0=V(0,mm(B.neck[0]),mm(B.neck[1])),N1=V(0,mm(B.skull[0]),mm(B.skull[1]));
  torso.limb(NECK,N0,N1,mm(B.throat[0]),mm(B.throat[1]));
  torso.egg(HEAD,0,mm(h[0]),mm(h[1]-8),mm(B.skin[0][3]*.8),mm(B.skin[0][4]*.8),mm(B.skin[0][5]*.8));
  if(suit)torso.extra=(x,y,z)=>.004;
  const body3=(t,x,y,z,nx,ny)=>{set(t,B.tone.coat);look.coat.call(B.tone,t,'body',x*1000,y*1000,z*1000,ny)};
  const last=B.trunk[B.trunk.length-1],lean=atan2(B.skull[0]-B.neck[0],B.skull[1]-B.neck[1]);
  const R=[mm(last[2]),mm(last[3])],C=[mm(B.trunk[0][2]),mm(B.trunk[0][3])],M=[N0.y-.012,N0.z],E=[N1.y,N1.z];
  const on=(a,b,t,l,f)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),l,f];
  const trunk=cover(torso,[[...R,0,PI],[...R,0,2.45],[...R,0,1.95],on(R,C,.12,0,1.62),on(R,C,.36,0,PI/2),on(R,C,.6,0,PI/2),on(R,C,.84,0,PI/2),on(C,M,.12,.1,PI/2),on(C,M,.52,.42,PI/2),on(C,M,.92,.78,PI/2),on(M,E,.3,lean,PI/2),on(M,E,.62,lean,PI/2),on(M,E,.95,lean,PI/2),on(M,E,.95,lean,.7),on(M,E,.95,lean,0)],22,16,body3);

  // ---- Head. The jaw is a separate piece, the lips are painted.
  const m1=B.muzzle[1],[ex,ey,ez,er,eyaw]=B.eye,big=B.big;fields.push(skull);
  const [cy,cz]=B.corner.map(v=>v/big),tipZ=B.nose[1]/big,lipY=B.flews[1]/big,bend0=B.muzzle[0][0]/big,ink=[ex,ey,ez+er*.7,er*1.3,er*1.25,er*1.6].map(v=>v/big);
  const head3=(t,x,y,z,nx,ny,nz)=>{
    x*=1000/big;y=(y*1000-h[0])/big;z=(z*1000-h[1])/big;set(t,B.tone.coat);look.face.call(B.tone,t,x,y,z);
    const a=abs(x);
    // Under the lips it is dark.
    if(z>cz-14&&y<bend0){toward(t,INK,ease(-.72,-.84,ny)*ease(cz-6,cz+6,z));toward(t,MOUTH,.8*ease(-.82,-.93,ny)*ease(cz,cz+10,z))}
    toward(t,B.tone.deep,.3*blob(a,y,z,...ink,.4))
  };
  const A=[mm(h[0]+m1[0]+2),mm(h[1]+m1[1]-6)],K=[mm(h[0]+4),mm(h[1]-6)];
  const mask=cover(skull,[[...A,0,0],[...A,0,.55],[...A,0,1.02],on(A,K,.22,0,1.32),on(A,K,.46,0,1.34),on(A,K,.68,0,1.16),on(A,K,.88,0,.98),[...K,0,1.16],[...K,0,1.45],[...K,0,1.8],[...K,0,2.2],[...K,0,2.65],[...K,0,PI]],18,B.fur.len>50?20:22,head3);
  pour(trunk,{own:256});pour(mask,{own:0});

  // ---- Legs in the pose of rest
  const legTint=(t,x,y,z,nx,ny)=>{set(t,B.tone.coat);look.coat.call(B.tone,t,'leg',x*1000,y*1000,z*1000,ny)};
  const sleeve=(t)=>set(t,rgb(suit.a));
  for(const l of rig.legs){
    const f=clay(mm(B.k*.42)),[a,b,c,g]=[0,1,2,3].map(i=>rig.place(l.b+i,V())),r=B.limbs.slice(l.front>0?0:4).map(mm),[pw,ph,pl]=B.paw.map(mm);
    f.limb(l.b,a,b,r[0],r[1]).limb(l.b+1,b,c,r[1],r[2]).limb(l.b+2,c,g,r[2],r[3]);
    if(l.front<0)f.egg(l.b,a.x,mix(a.y,b.y,.42),mix(a.z,b.z,.3)-.004,r[0]*.9,l.U*.62,r[0]*1.35);
    f.egg(l.b+3,g.x,ph*.62,g.z+pl*.2,pw*.86,ph*.98,pl*.8);
    for(const i of [-1,0,1])f.egg(l.b+3,g.x+i*pw*.58,ph*.5,g.z+pl*(.74-.16*abs(i)),pw*.4,ph*.72,pl*.42);
    fields.push(f);
    const t=(u,v)=>atan2(v.y-u.y,v.z-u.z),j=(v,l,f)=>[v.y,v.z,l,f,v.x],u=t(a,b),v=t(b,c),w=t(c,g),paw=V(g.x,ph*.62,g.z+pl*.12),m=V(),lerp=(p,q,k)=>m.copy(p).lerp(q,k);
    const leg=cover(f,[j(a,u,PI),j(a,u,1.9),j(lerp(a,b,.5),u,PI/2),j(b,(u+v)/2,PI/2),j(lerp(b,c,.5),v,PI/2),j(c,(v+w)/2,PI/2),j(lerp(c,g,.55),w,PI/2),j(paw,-.95,PI/2),j(paw,-.35,1.35),j(V(paw.x,paw.y,paw.z+pl*.35),0,1.2),j(V(paw.x,paw.y*.9,paw.z+pl*.4),0,.7),j(V(paw.x,paw.y*.9,paw.z+pl*.4),0,0)],12,B.sides||9,legTint,.0008);
    pour(leg,{tex:[8+rnd()*150,rnd()*50,250,66]});
    // Two folds between the toes, three claws.
    for(const i of [-1,1]){
      const k=paw.z+pl*.55,x=g.x+i*pw*.3;q.set(x,ph*.5,k);
      const s=[.05,.75,1.45].map(e=>f.cast(q,d.set(0,sin(e),cos(e)),V()).add(V(0,sin(e)*.0012,cos(e)*.0012)));
      const z=[pw*.035,pw*.05,pw*.012],first=pos.length/3;
      s.forEach((v,e)=>{for(const y of pair)vertex(p.copy(v).setX(v.x+y*z[e]),n.set(0,.4,.9),linear(toward(set(o,[0,0,0]),INK,1)),-1,0,only(l.b+3))});
      ids.push(first,first+1,first+2,first+2,first+1,first+3,first+2,first+3,first+4,first+4,first+3,first+5)
    }
    for(const i of [-1,0,1]){
      const x=g.x+i*pw*.58,k=g.z+pl*(1.12-.16*abs(i)),y=ph*.42,s=pw*.13,first=pos.length/3,c=linear(rgb(0x3a3032));
      for(const [a,b,e] of [[-s,.6*s,-pl*.1],[s,.6*s,-pl*.1],[0,-s,-pl*.08],[0,-s*.9,pl*.13]])vertex(p.set(x+a,y+b,k+e),n.set(a/s*.5,.7,.6),c,-1,.12,only(l.b+3));
      ids.push(first,first+1,first+3,first+1,first+2,first+3,first+2,first,first+3)
    }
    if(suit){
      f.extra=()=>.006;const e=lerp(b,c,l.front>0?.62:.42),top=V().copy(e);
      const tube=cover(f,[j(a,u,2.2),j(lerp(a,b,.55),u,PI/2),j(b,(u+v)/2,PI/2),j(top,v,PI/2),j(V().copy(top).lerp(c,.26),v,PI/2)],4,9,(t,x,y,z,nx,ny,nz,k)=>set(t,rgb(k>.75?suit.b:suit.a)));
      pour(tube,{facet:true});f.extra=null
    }
    if(B.fur.legs&&!suit)fur(leg,round(B.fur.legs/4),{len:B.fur.len*.8,comb:(d,a,n)=>d.set(0,-.7,-.7),keep:(x,y,z,n)=>y<55?0:l.front>0?ease(.1,-.6,n.z)*ease(60,110,y):ease(.2,-.6,n.z)*ease(B.hip[1]*.35,B.hip[1]*.6,y)*1.6+.15})
  }

  // ---- Tail
  {
    const T0=B.tail,line=new T.CatmullRomCurve3(T0.path.map(v=>V(...v.map(mm)))),radius=curve(T0.r.map((r,i)=>[i/(T0.r.length-1),mm(r)])),c=V(),t=V(),up=V(),rows=B.breed==='corgi'||B.breed==='bulldog'?4:9;
    const tail=sheet(rows,7,(v,u,out)=>{
      line.getPoint(v,c);line.getTangent(v,t);up.crossVectors(t,V(1,0,0)).normalize();
      const r=radius(v)*(v===1?.01:1),a=u*tau;out.copy(c).addScaledVector(up,cos(a)*r);out.x+=sin(a)*r
    },v=>{const a=ease(.2,.42,v),b=ease(.5,.76,v);return [[TAIL,(1-a)],[TAIL+1,a*(1-b)],[TAIL+2,a*b]].filter(e=>e[1]>.004)},(t,x,y,z,nx,ny)=>{set(t,B.tone.coat);look.coat.call(B.tone,t,'tail',x*1000,y*1000,z*1000,ny)});
    pour(tail,{tex:[210,4,260,60]});
    const e=V();fur(tail,B.fur.tail,{len:T0.fluff,lift:.55,lay:.75,wide:.36,comb(d,a){let best=9,k=0;for(let i=0;i<=8;i++){const l=line.getPoint(i/8,e).distanceToSquared(a);if(l<best){best=l;k=i/8}}line.getTangent(k,d)}})
  }

  // ---- Ears
  pair.forEach((s,i)=>{
    const E0=B.ear,line=new T.CatmullRomCurve3(E0.path.map(([x,y,z])=>V(s*mm(x),mm(h[0]+y),mm(h[1]+z)))),wide=curve(E0.wide.map((w,k)=>[k/(E0.wide.length-1),mm(w)]));
    const erect=E0.kind==='erect',across=erect?V(cos(E0.turn),0,-s*sin(E0.turn)):V(-s*.5,0,1).normalize(),c=V(),t=V(),a=V(),b=V();
    const inner=rgb(erect?0xf0b9a4:0xd99a86),dark=B.tone.ear||B.tone.deep;
    const ear=sheet(6,8,(v,u,out)=>{
      line.getPoint(v,c);line.getTangent(v,t);a.copy(across).addScaledVector(t,-across.dot(t)).normalize();b.crossVectors(a,t).multiplyScalar(s);
      // b looks forward for an upright ear and at the skull for a hanging one.
      const k=u*tau,w=wide(v),x=cos(k),y=sin(k);if(erect&&b.z<0)b.negate();if(!erect&&b.x*s>0)b.negate();
      out.copy(c).addScaledVector(a,x*w).addScaledVector(b,y*mm(erect?4:6.5)*(1-.5*v)+(erect?1:.6)*E0.cup*w*(x*x-.4))
    },(v)=>{const k=ease(.25,.7,v);return [[EAR+i,1-k],[TIP+i,k]].filter(e=>e[1]>.004)},(t,x,y,z,nx,ny,nz,v,u,j)=>{
      set(t,B.tone.coat);if(!erect)toward(t,dark,.85);else toward(t,dark,.35+.4*v);
      if(j>0&&j<4)toward(t,erect?inner:dark,erect?.8*ease(1.05,.7,v):.4)
    });
    pour(ear,{tex:[20,8,200,100]});
    if(erect)fur(ear,B.breed==='spitz'?16:14,{len:B.ear.wide[0]*.95,lift:.5,lay:.8,comb:(d,a,n)=>d.set(-s*.2,1,.1),keep:(x,y,z,n,v)=>v<.4&&n.z>.1?1:0,tone:1.15})
  });

  // ---- Jaw and tongue, hinged at the back
  {
    const [jy,jz,len,w,deep]=B.jaw.map(mm),y0=mm(h[0])+jy,z0=mm(h[1])+jz,fat=curve([[0,.75],[.35,1],[.75,.94],[.92,.72],[1,.05]]),thick=curve([[0,.7],[.5,1],[.88,.85],[1,.05]]);
    const chin=(t,x,y,z,nx,ny,nz)=>{set(t,B.tone.coat);look.face.call(B.tone,t,x*600/big,min(-34,(y*1000-h[0]-8)/big),(z*1000-h[1])/big)};
    const rise=v=>B.under?.012*ease(.4,1,v):.004*v;
    const outer=sheet(7,8,(v,u,out)=>{const a=(u-.5)*PI*1.06,k=w*fat(v);out.set(sin(a)*k,y0+rise(v)-deep*thick(v)*max(0,cos(a)),z0+len*v)},()=>only(JAW),chin,false);
    pour(outer,{tex:[30,20,170,80]});
    const inside=rgb(0x6a2836),lip=rgb(0x2b1d22);
    const inner=sheet(7,4,(v,u,out)=>{const a=u*2-1,k=w*fat(v)*1.04;out.set(a*k,y0+rise(v)+.0012-.004*(1-a*a)*(1-v),z0+len*v*1.012)},()=>only(JAW),(t,x,y,z,nx,ny,nz,v,u)=>set(t,u<.01||u>.99||v>.95?lip:inside),false);
    for(const v of inner.N)v.set(0,1,0);pour(inner,{shine:.06});
    const l=len*.94,tw=w*.66,ty=y0+.0085,tz=z0+len*.32,spoon=curve([[0,.7],[.6,1],[.86,.9],[.96,.6],[1,.04]]);
    const tongue=sheet(8,6,(v,u,out)=>{v=pow(v,.8);const a=u*tau,k=tw*spoon(v),bend=max(0,v-.64);out.set(cos(a)*k,ty+sin(a)*.0036-.0028*(1-abs(cos(a)))*(1-v*.5)+.004*sin(v*PI)-bend*bend*.17*(len/.1)+rise(v),tz+l*v-bend*bend*.05)},()=>only(TONGUE),(t,x,y,z,nx,ny,nz,v)=>toward(toward(set(t,rgb(0xc94f68)),rgb(0xf5909c),ease(.1,.6,v)),rgb(0xd9667c),abs(x)<.002?.6:0));
    pour(tongue,{shine:.07});
    if(B.under)for(const s of pair)pour(sheet(2,4,(v,u,out)=>{const a=u*tau+.78,k=.0062*(1-v*.95);out.set(s*w*.52+cos(a)*k,y0+rise(1)+.013*v-.001,z0+len*.86+sin(a)*k*.8)},()=>only(JAW),plain(0xfffaf0)),{shine:.12})
  }

  // ---- Lips for a song: a little trumpet, folded away while nobody howls.
  {
    const c=V(...rig.at[LIPS]),w=mm(min(B.muzzle[1][2],B.jaw[3]))*.72,out0=mm(B.jaw[2])*.24;
    pour(sheet(5,9,(v,u,out)=>{
      const k=round(v*5),a=u*tau,x=[.8,1.08,1.04,.84,.6,.004][k]*w,z=[-1.1,-.1,.55,.95,.86,.3][k]*out0;out.set(c.x+sin(a)*x,c.y+cos(a)*x,c.z+z)
    },()=>only(LIPS),(t,x,y,z,nx,ny,nz,v)=>{if(v>.9)set(t,rgb(0x5a1f2c));else if(v>.7)set(t,INK);else head3(t,.012,c.y+.02,c.z,0,0,1)}),{shine:.03})
  }

  // ---- Nose
  {
    const [ny,nz,w]=B.nose.map(mm),y0=mm(h[0])+ny,z0=mm(h[1])+nz;
    pour(sheet(6,12,(v,u,out)=>{
      const a=u*tau,t=v*PI,x=sin(t)*sin(a),y=cos(t),z=sin(t)*cos(a);
      out.set(x*w*(1+.3*y),y0+w*(.7*y+.1*x*x),z0+w*(.62*z+.12*y-.09*max(0,1-abs(x)*6)*(z>0?1:0)))
    },()=>only(SNOUT),(t,x,y,z,nx,ny)=>toward(set(t,rgb(0x17131a)),rgb(0x554c55),max(0,ny)*.7)),{shine:.34});
    for(const s of pair)pour(sheet(1,7,(v,u,out)=>{const a=u*tau;out.set(s*w*.52+cos(a)*w*.25*v,y0-w*.04+sin(a)*w*.15*v+cos(a)*s*w*.05*v,z0+w*(.6-.05*v))},()=>only(SNOUT),plain(0x050406)),{})
  }

  // ---- Eyes: ball, liner and lids turn around the same middle.
  const lidTint=[0,0,0];
  pair.forEach((s,i)=>{
    const r=mm(er),c=V(s*mm(ex),mm(h[0]+ey),mm(h[1]+ez)),axis=V(0,1,0),yaw=s*eyaw,put=(x,y,z,out)=>out.set(x,y,z).applyAxisAngle(axis,yaw).add(c);
    const iris=rgb(B.iris),pupil=rgb(0x0d090b),light=B.breed==='husky';
    // [polar angle, colour]; a doubled ring gives a sharp edge.
    const hole=light?.42:.57,edge=toward(iris.slice(),pupil,.75),rings=[[0,pupil],[hole,pupil],[hole,iris],[.83,iris],[.87,edge],[.97,edge],[.97,rgb(0xf4ece4)],[1.06,rgb(0xe7dcd4)],[1.06,INK],[1.5,INK]];
    pour(sheet(rings.length-1,14,(v,u,out)=>{const t=rings[round(v*(rings.length-1))][0],a=u*tau;put(sin(t)*sin(a)*r,sin(t)*cos(a)*r,cos(t)*r,out)},()=>only(EYE+i),(t,x,y,z,nx,ny,nz,v)=>{
      const k=round(v*(rings.length-1));set(t,rings[k][1]);
      // The lid shades the top, light gathers at the bottom.
      if(k===2||k===3){const b=(y-c.y)/r;toward(t,pupil,.75*ease(0,.75,b));toward(t,rgb(light?0xd8f4ff:0xd59a55),.55*ease(-.1,-.8,b))}
      if(k>5&&k<8)toward(t,rgb(0x8d7470),.5*ease(.1,.9,(y-c.y)/r))
    }),{shine:.1,flat:true});
    // The normals of a sphere are known better than a grid can guess them.
    for(let k=pos.length/3-rings.length*14;k<pos.length/3;k++){n.set(pos[k*3],pos[k*3+1],pos[k*3+2]).sub(c).normalize();n.toArray(nor,k*3)}
    for(const [a,b,k] of [[-.27,.34,.22],[.28,-.3,.09]]){
      const g=sheet(1,k>.2?12:7,(v,u,out)=>{const t=u*tau,x=a+cos(t)*k*v,y=b+sin(t)*k*v*1.08;put(x*r,y*r,sqrt(max(0,1.045-x*x-y*y))*r,out)},()=>only(HEAD),plain(0xffffff));
      for(const v of g.N)v.set(0,1,.4);pour(g,{shine:.5,flat:true})
    }
    const rim=sheet(2,14,(v,u,out)=>{const a=u*tau,top=.5+.5*cos(a),t=[1.03,1.1+.09*top,1.24+.09*top][round(v*2)],k=[1.045,1.1+.03*top,1][round(v*2)]*r;put(sin(t)*sin(a)*k,sin(t)*cos(a)*k,cos(t)*k,out)},()=>only(HEAD),t=>toward(set(t,INK),B.tone.deep,B.rim||0));
    for(let k=0;k<rim.P.length;k++)rim.N[k].copy(rim.P[k]).sub(c).normalize();
    pour(rim,{shine:.05});
    for(const top of [1,0]){
      const lid=sheet(top?4:2,9,(v,u,out)=>{
        const a=(u-.5)*2.75,edge=top?B.lids[0]*cos(a*1.02)+a*s*B.lids[2]:-1.12*cos(a*.8),t=(top?[0,.09,.45,.85,1.45]:[0,.5,1.2])[round(v*(top?4:2))],e=top?edge+t:edge-t,k=r*(top?1.085:1.075);
        put(sin(a)*k,cos(a)*sin(e)*k,cos(a)*cos(e)*k,out)
      },()=>only((top?LID:LOW)+i),(t,x,y,z,nx,ny,nz,v)=>{if(v<.1&&top){set(t,INK);return}head3(lidTint,s*mm(ex+er*.2),mm(h[0]+ey+(top?er*1.3:-er*1.3)),mm(h[1]+ez+er*.4),0,0,1);set(t,lidTint);toward(t,INK,v<.3?.25:.1)},false);
      for(let k=0;k<lid.P.length;k++)lid.N[k].copy(lid.P[k]).sub(c).normalize();
      pour(lid,{shine:.012,flat:true})
    }
  });

  // ---- Collar, or a scarf in winter: a band laid on the neck.
  const band=(t,wide,thick,sides,tint,soft)=>{
    const c=V().copy(N0).lerp(N1,t),fw=V().copy(N1).sub(N0).normalize(),up=V(0,fw.z,-fw.y),ring=[];
    const round=a=>{const e=torso.cast(c,d.copy(up).multiplyScalar(-cos(a)).setX(sin(a)),V());return {p:e,n:V().copy(d),w:torso.pull(e)}};
    for(let j=0;j<sides;j++)ring.push(round(j/sides*tau));
    const shape=soft?[[-1,-.3],[-.75,.75],[0,1],[.75,.75],[1,-.3]]:[[-1,-.2],[-.86,1],[.86,1],[1,-.2]];
    const s={n:shape.length-1,m:sides,P:[],N:[],W:[],tint,wrap:true};
    for(const [x,y] of shape)for(let j=0;j<sides;j++){const e=ring[j];s.P.push(V().copy(e.p).addScaledVector(fw,x*wide).addScaledVector(e.n,y*thick));s.N.push(V().copy(e.n).addScaledVector(fw,x*(soft?1:.35)).normalize());s.W.push(e.w)}
    pour(s,{shine:soft?0:.05,facet:soft});return {ring,round}
  };
  const cloth=winter&&B.scarf,where=B.collarAt||.5,puff=mm(B.fur.len>30?6:3);
  let hold;
  if(cloth||suit){
    const a=rgb((cloth||suit).a),b=rgb((cloth||suit).b),stripes=cloth&&cloth.kind==='scarf';
    const tube=band(where,mm(B.throat[1]*(stripes?.36:suit?.2:.16)),mm(B.throat[1]*(stripes?.26:.12))+puff*.6,14,(t,x,y,z,nx,ny,nz,v,u,j)=>set(t,suit?b:stripes&&j%4===1?b:a),true);hold=tube;
    if(cloth){
      // The end of the scarf, or a bandana with its corner on the chest.
      const e=tube.ring[0],T1=mm(B.throat[1]),low=V(0,-T1*(stripes?1.55:1.3),T1*.2),off=puff+.012,out1=v=>{
        // Lay it on the chest instead of cutting through.
        for(let i=0;i<9;i++){const g=torso(v.x,v.y,v.z)-puff*.7-.006;if(g>=0)break;v.z-=g*.9;v.y+=g*.2}
      };
      const flap=sheet(6,6,(v,u,out)=>{
        const x=u*2-1;
        if(stripes){out.copy(e.p).addScaledVector(e.n,off).addScaledVector(low,v);out.x+=x*T1*.34+T1*.4}
        else{const g=tube.round(x*1.25*(1-v));out.copy(g.p).addScaledVector(g.n,off-.004).addScaledVector(low,v*(1-abs(x)*.35)).setX(g.p.x*(1-v*.55)*(1-pow(v,5)))}
        out1(out)
      },(v)=>{const k=ease(.05,.8,v)*.75;return [[NECK,.5*(1-k)],[CHEST,.5*(1-k)],[FLAP,k]].filter(e=>e[1]>.004)},(t,x,y,z,nx,ny,nz,v,u,j,i)=>set(t,(stripes?i===1||i===3||i===5:i===0)?b:a),false);
      for(const v of flap.N)if(v.z<0)v.negate();
      pour(flap,{facet:true});
      // Dots on the bandana are the round flakes of the atlas.
      if(!stripes)for(const [i,j] of [[1.6,1.6],[1.6,4.4],[2.7,3]]){
        const at=(i,j,o)=>{const a=i|0,b=j|0,x=i-a,y=j-b;o.set(0,0,0);for(let r=0;r<2;r++)for(let c=0;c<2;c++)o.addScaledVector(flap.P[(a+r)*7+b+c],(r?x:1-x)*(c?y:1-y));return o};
        const k=T1*.11,first=pos.length/3,w=flap.W[round(i)*7+round(j)],c=linear(b).map(v=>v*.64);at(i,j,p);n.copy(flap.N[(i|0)*7+(j|0)]);
        const e=V(1,0,0).addScaledVector(n,-n.x).normalize(),g=V().crossVectors(n,e);p.addScaledVector(n,.0022);
        for(const [x,y] of [[-1,-1],[1,-1],[-1,1],[1,1]])vertex(q.copy(p).addScaledVector(e,x*k).addScaledVector(g,y*k),n,c,(480+x*24)/SIZE,(480+y*24)/SIZE,w);
        ids.push(first,first+1,first+2,first+2,first+1,first+3)
      }
    }
  }else{
    const c=rgb(B.collar);hold=band(where,mm(B.throat[1]*(B.fur.len>50?.1:.15)),.0035+puff,14,(t)=>set(t,c));
    const e=hold.ring[0],r=mm(B.throat[1]*.2),g=V().copy(e.p).addScaledVector(e.n,puff+.007);g.y-=r*1.05;
    pour(sheet(4,8,(v,u,out)=>{const a=u*tau,t=v*PI;out.set(g.x+sin(t)*sin(a)*r,g.y+sin(t)*cos(a)*r,g.z+cos(t)*r*.28)},()=>torso.pull(e.p),plain(0xffd15a)),{shine:.22})
  }

  // ---- Locks
  const ruff=B.neck[1]-40,C0=V().copy(N0).lerp(N1,where),along=V().copy(N1).sub(N0).normalize();
  // No hair over the collar, and none inside the skull.
  const clear=(e,a)=>{const k=p.copy(a).sub(C0).dot(along);return a.y>N0.y-.05&&k>-mm(B.throat[1]*.22)&&k<mm(B.throat[1]*.2+B.fur.len*.55)};
  if(!suit)fur(trunk,round(B.fur.body*(winter?.8:1)),{len:B.fur.len,lift:B.fur.len>40?.5:.34,comb:(d,a)=>d.set(0,-.62-(a.z>mm(B.neck[1])?.6:0),-.8),avoid:clear,keep:(x,y,z,n,v)=>v>.84?0:B.fur.len>30?1:.25+1.2*ease(0,-.6,n.y)+1.1*ease(ruff,ruff+70,z)*ease(.2,.7,n.z)+.9*ease(-.5,-.9,n.z)});
  if(B.fur.pants&&!suit)fur(trunk,B.fur.pants,{len:B.fur.len*1.5,lift:.5,tone:1.05,comb:d=>d.set(0,-.9,-.5),keep:(x,y,z,n)=>ease(B.hip[2]-10,B.hip[2]-50,z)*ease(B.hip[1]+40,B.hip[1]-10,y)*ease(8,30,abs(x))});
  if(suit&&B.breed==='spitz')fur(trunk,88,{len:B.fur.len,lift:.5,comb:(d,a)=>d.set(0,-.5,.2),keep:(x,y,z,n,v)=>v>.8?1:0});
  if(B.fur.head){
    const puff=B.breed==='spitz',wide=mm(B.skin[0][3]);
    fur(mask,B.fur.head,{len:B.fur.len*(puff?.85:.7),lift:puff?.55:.4,comb:puff?(d,a)=>d.set(a.x/wide*.9,(a.y-mm(h[0]))/wide*.8+.05,-.8):(d,a)=>d.set(a.x*4,-.25+(a.y-mm(h[0]))*5,-1),
      // The mane grows longer away from the face and never hangs over the eyes.
      size:puff?a=>mix(.42,1.05,ease(ez+4,ez-50,a.z*1000-h[1])):null,
      keep:(x,y,z,n)=>{y-=h[0];z-=h[1];return ease(ez+(puff?4:-2),ez-26,z)*(puff?1:ease(14,-10,y)*ease(-64,-30,z))*ease(cz+4,cz-16,z+max(0,-y-10)*.4)},
      avoid:(...q)=>q.some(e=>hypot(abs(e.x)*1000-ex,e.y*1000-h[0]-ey,(e.z*1000-h[1]-ez-er*.5)*.7)<er*(puff?2.25:1.75))})
  }
  // Snow stays on the back.
  if(winter){
    for(let i=0;i<24;i++){
      const u=.6+.38*rnd(),v=.14+.52*rnd();trunk.at(u,v,p,n);const s=rnd()<.5?1:-1,k=mm(5+6*rnd())*(B.fur.len>40&&!suit?1.5:1),a=rnd()*3;
      p.x*=s;n.x*=s;p.addScaledVector(n,suit?.003:mm(B.fur.len*.2)+.001);
      const e=V(1,0,0).addScaledVector(n,-n.x).normalize().applyAxisAngle(n,a),g=V().crossVectors(n,e),star=i%5<3,t=v<.4?BODY:CHEST,w=v>.3&&v<.5?[[BODY,.5],[CHEST,.5]]:only(t),first=pos.length/3;
      for(const [x,y] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
        vertex(q.copy(p).addScaledVector(e,x*k).addScaledVector(g,y*k),n,[.7,.72,.76],(480+x*30)/SIZE,((star?416:480)+y*30)/SIZE,w);open[open.length-1]=0
      }
      ids.push(first,first+1,first+2,first+2,first+1,first+3)
    }
  }

  // ---- Soft shade where the parts meet, felt out in the clay itself.
  const all=(x,y,z)=>{let m=1;for(const f of fields){const a=f(x,y,z);if(a<m)m=a}return m},reach=mm(B.hip[1])*.16;
  for(let i=0;i<open.length;i++)if(open[i]){
    const k=i*3,e=reach,a=all(pos[k]+nor[k]*e,pos[k+1]+nor[k+1]*e,pos[k+2]+nor[k+2]*e),b=all(pos[k]+nor[k]*e*.4,pos[k+1]+nor[k+1]*e*.4,pos[k+2]+nor[k+2]*e*.4);
    const s=mix(.5,1,clamp((a/e*.62+b/(e*.4)*.38+.06)/.92))*mix(.9,1,ease(0,.09,pos[k+1]));
    col[k]*=s;col[k+1]*=mix(s,1,.03);col[k+2]*=mix(s,1,.06)
  }

  // ---- Lips, philtrum and whisker roots are drawn over the fur, straight on the map.
  function smile(g){
    const half=mask.m/2,to=(y,z,dx,dy,dz)=>{
      // Where on the picture is this point of the face?
      const w=skull.cast(V(0,mm(h[0]+y*big),mm(h[1]+z*big)),d.set(dx,dy,dz).normalize(),V());let best=9,u=0,v=0;
      for(let i=0;i<=mask.n;i++)for(let j=0;j<=half;j++){const e=w.distanceToSquared(mask.P[i*mask.m+j]);if(e<best){best=e;u=j/half;v=i/mask.n}}
      for(let k=.5;k>.05;k*=.6)for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const a=clamp(u+j*k/half),b=clamp(v+i*k/mask.n);mask.at(a,b,p,n);const e=w.distanceToSquared(p);if(e<best){best=e;u=a;v=b}}
      return [1.5+u*253,1.5+v*253]
    };
    const axis=z=>mix(B.muzzle[0][0],B.muzzle[1][0],clamp((z*big-B.muzzle[0][1])/(B.muzzle[1][1]-B.muzzle[0][1])))/big,end=B.muzzle[1][1]/big-4;
    const lip=[to(axis(end),end,0,-.8,.6),to(axis(end),end,.42,-.74,.42)];
    for(let i=0;i<5;i++){const z=mix(end-2,cz+10,i/4);lip.push(to(axis(z),z,.8,-.62+.1*i/4,.1))}
    lip.push(to(cy+1,cz,1,0,0),to(cy+7,cz-7,1,0,0),to(cy+12,cz-9,1,0,0));
    const nose=[to(B.nose[0]/big-6,end,0,0,1),to(axis(end),end,0,-.35,1),lip[0]];
    g.save();g.beginPath();g.rect(0,0,256,256);g.clip();g.lineCap=g.lineJoin='round';g.strokeStyle='rgb('+INK+')';
    const line=(q,w)=>{g.lineWidth=w;g.beginPath();g.moveTo(...q[0]);for(let i=1;i<q.length-1;i++)g.quadraticCurveTo(q[i][0],q[i][1],(q[i][0]+q[i+1][0])/2,(q[i][1]+q[i+1][1])/2);g.lineTo(...q[q.length-1]);g.stroke()};
    g.globalAlpha=.9;line(lip,2.6);
    // The nose may sit above the pole of the map, then the line has two pieces.
    const low=nose.filter(e=>e[0]<128),high=nose.filter(e=>e[0]>=128);
    if(high.length){low.unshift([1.5,0]);high.push([254.5,0])}
    for(const e of [low,high])if(e.length>1)line(e,2.4);g.globalAlpha=.5;g.fillStyle=g.strokeStyle;
    for(let i=0;i<6;i++){const z=end-6-i*5.5,q=to(axis(z)-4+(i%2)*6,z,1,-.1,.1);g.beginPath();g.arc(q[0],q[1],1.4,0,7);g.fill()}
    g.restore()
  }

  // ---- Picture
  const can=document.createElement('canvas');can.width=can.height=SIZE;
  const g=can.getContext('2d',{willReadFrequently:true});g.drawImage(strands(),0,SIZE/2);
  brush(g,mask,0,rnd,3800,B.stroke);smile(g);brush(g,trunk,256,rnd,suit?900:2700,B.fur.len>30?16:11);
  if(suit){
    const end=226,css=c=>'#'+c.toString(16).padStart(6,'0');
    g.save();g.translate(256,0);g.beginPath();g.rect(0,0,256,end);g.clip();g.fillStyle=css(suit.a);g.fillRect(0,0,256,end);
    // Quilting, a light band and a zip along the spine.
    for(const [c,w,k] of [[css(suit.c),2.4,0],['rgba(255,255,255,.28)',1.2,2.4]]){
      g.strokeStyle=c;g.lineWidth=w;for(let i=-10;i<18;i++){g.beginPath();g.moveTo(i*26+k,0);g.lineTo(i*26+k+end*.62,end);g.moveTo(i*26+k,0);g.lineTo(i*26+k-end*.62,end);g.stroke()}
    }
    g.fillStyle=css(suit.b);g.fillRect(0,end-9,256,9);g.fillRect(0,92,256,13);g.fillStyle='rgba(255,255,255,.75)';g.fillRect(0,96,256,4);
    g.fillStyle=css(suit.c);g.fillRect(247,0,9,end);g.fillStyle='#fff3c9';for(let i=0;i<end;i+=6)g.fillRect(252,i,4,3);
    g.restore()
  }
  const map=new T.CanvasTexture(can);map.flipY=false;map.anisotropy=4;
  const geo=new T.BufferGeometry(),f32=(k,a,s)=>geo.setAttribute(k,new T.BufferAttribute(new Float32Array(a),s));
  f32('position',pos,3);f32('normal',nor,3);f32('color',col,3);f32('uv',uvs,2);
  geo.setAttribute('bone',new T.BufferAttribute(new Uint8Array(bones),4));geo.setAttribute('pull',new T.BufferAttribute(new Uint8Array(pulls.map(round)),4,true));
  geo.setIndex(new T.BufferAttribute(new Uint16Array(ids),1));
  geo.boundingSphere=new T.Sphere(V(0,mm(B.hc[0])*.55,0),mm(B.hc[0])*1.9);
  const mesh=new T.Mesh(geo,material(map));mesh.name='Dog';mesh.castShadow=false;mesh.receiveShadow=false;mesh.userData.keep=true;
  const nape=hold.ring[hold.ring.length>>1];
  return {mesh,torso,nape:V().copy(nape.p).addScaledVector(nape.n,puff+.008)}
}

// ---- Manners: what each breed does with the same wishes.
const manners={
  labrador:{lids:[.72,0,-.06],ears:0,bounce:1,hop:0,wag:.62,beat:9.4,rump:.1,howl:.9},
  husky:{lids:[.66,0,.12],ears:1,bounce:1,hop:0,wag:.32,beat:8.4,rump:.08,howl:1.15},
  corgi:{lids:[.74,0,.03],ears:1,bounce:1.1,hop:.5,wag:.4,beat:12.5,rump:.24,howl:.9},
  dachshund:{lids:[.74,0,-.1],ears:0,bounce:1,hop:.35,wag:.7,beat:12,rump:.08,howl:.95},
  spitz:{lids:[.78,0,.03],ears:1,bounce:1.25,hop:1,wag:.34,beat:12.5,rump:.1,howl:.9},
  bulldog:{lids:[.54,0,-.16],ears:0,bounce:.8,hop:0,wag:.2,beat:10.5,rump:.2,howl:.75}
};
const wishes=['sit','lie','sleep','sniff','nose','wag','bark','howl','shy','play','tug','shake','fond'];

export const dogBreeds=Object.keys(breeds);
// update(dt,{speed (m/s, below zero backwards), look (radians, + to her left), sit, lie, sleep,
//   sniff, nose, wag, bark, howl, shy, play, tug, shake, fond (0..1), lick (0 to 1: one big
//   lick from below, nothing at both ends), carry}).
// `neck`, `mouth` and `nose` follow the bones. Whatever is hung on `mouth` is held in
// the teeth: X runs across the jaws, so a stick lies along X. `reach` is the tip of the
// nose while greeting, measured from the root.
export function makeDog(breed='spitz',season='summer'){
  const plan=breeds[breed]||breeds.spitz,name=breeds[breed]?breed:'spitz',own=manners[name],winter=season==='winter';
  const B=Object.assign({breed:name,lids:own.lids,paint:{face:face[name],coat:coats[name]},tone:{coat:rgb(plan.colors.coat),light:rgb(plan.colors.light),deep:rgb(plan.colors.deep)}},plan);
  // Puppies' proportions: the head grows as a whole.
  const big=plan.big,grow=(k,skip)=>{const g=v=>v.map((x,i)=>Array.isArray(x)?g(x):i===skip?x:x*big);B[k]=g(plan[k])};
  for(const k of ['skin','muzzle','flews','bridge','nose','jaw','corner'])grow(k);grow('eye',4);
  B.ear=Object.assign({},plan.ear,{path:plan.ear.path.map(p=>p.map(x=>x*big)),wide:plan.ear.wide.map(x=>x*big)});
  const skull=makeSkull(B),rig=makeRig(B),{turn,shift,size,world,legs}=rig,root=new T.Group();root.name='Dog-'+name;
  const X=b=>b*3,Y=b=>b*3+1,Z=b=>b*3+2,mm=v=>v/1000;
  const hy=mm(B.hip[1]),hz=mm(B.hip[2]),sy=mm(B.sho[1]),sz=mm(B.sho[2]),span=hypot(sy-hy,sz-hz),slope=atan2(sy-hy,sz-hz),pawY=mm(B.paw[1])*.62;
  // Rest first: the clay is modelled around the standing bones.
  rig.run(0,LEG);for(const l of legs)rig.step(l,l.px,pawY,l.pz,l.psi,0);rig.run(0,BONES);rig.freeze();
  const body=sculpt(B,rig,skull,winter,seed(B.seed)),mesh=body.mesh,out=mesh.material.uniforms.rig.value;root.add(mesh);
  // How low the breast and the seat can go.
  const down=(y,z)=>{const p=body.torso.cast(V(0,y,z),V(0,-1,0),V());return y-p.y};
  const breast=down(sy,sz-.02)+mm(B.limbs[1])*.42,belly=down(hy,hz)+.004,seat=mm(B.seat),tall=B.H>450,tiny=B.H<300?1:0;

  // Handles for the scene: the ring of the collar, the teeth, the tip of the nose.
  const handle=(name,b,x,y,z)=>{const o=new T.Object3D();o.name=name;o.userData={b,x:x-rig.at[b][0],y:y-rig.at[b][1],z:z-rig.at[b][2]};root.add(o);return o};
  const neck=handle('Collar',NECK,body.nape.x,body.nape.y,body.nape.z);
  const mouth=handle('Mouth',JAW,0,mm(B.hc[0]+B.jaw[0])+.012,mm(B.hc[1]+B.jaw[1]+B.jaw[2]*.66));
  const nose=handle('Nose',SNOUT,0,mm(B.hc[0]+B.nose[0]),mm(B.hc[1]+B.nose[1]+B.nose[2]*.7));
  const chin=handle('Chin',JAW,0,mm(B.hc[0]+B.jaw[0]-B.jaw[4]*.9),mm(B.hc[1]+B.jaw[1]+B.jaw[2]*.55));
  const handles=[neck,mouth,nose,chin],matrix=new T.Matrix4();
  function hang(o){
    const {b,x,y,z}=o.userData,w=b*12,m=world;
    o.position.set(m[w]*x+m[w+1]*y+m[w+2]*z+m[w+3],m[w+4]*x+m[w+5]*y+m[w+6]*z+m[w+7],m[w+8]*x+m[w+9]*y+m[w+10]*z+m[w+11]);
    matrix.set(m[w],m[w+1],m[w+2],0,m[w+4],m[w+5],m[w+6],0,m[w+8],m[w+9],m[w+10],0,0,0,0,1);o.quaternion.setFromRotationMatrix(matrix)
  }

  // ---- State. Wishes are smoothed here, the scene may switch them at once.
  const q={speed:0,look:0,spin:0,hold:0,lick:0};for(const k of wishes)q[k]=0;
  const fit={sniff:0,sleep:0},rnd=seed(B.seed*7+3);
  let time=rnd()*9,cycle=rnd(),lungs=time,panting=time,yaw=null,blinkAt=1+rnd()*2,flickAt=2+rnd()*3,flick=0,flickSide=0,tiltAt=3+rnd()*5,tilt=0,tiltTo=0,glance=0,glanceTo=0,glanceAt=1,gaze=0;
  let flop=0,flopV=0,fan=0,fanV=0,lastY=null,lastV=0,wagging=0,shaking=0;
  const near=(a,b,rate,dt)=>a+(b-a)*(1-exp(-dt*rate));

  function pose(dt){
    const t=time,lie=max(q.lie,q.sleep),sit=q.sit*(1-lie),up=(1-lie)*(1-sit),play=q.play*up,shy=q.shy*(1-q.sleep),tug=q.tug*up,sniff=q.sniff*(1-q.sleep),howl=q.howl*(1-lie);
    const v=q.speed,s=abs(v)+abs(q.spin)*.16,go=clamp(s/(.55*sqrt(hy)))*up,idle=1-go;
    // Pace by the Froude number: short legs patter where long ones stroll.
    const pace=s/sqrt(9.8*hy),trot=ease(.42,.74,pace),run=ease(1.25,1.75,pace);
    const duty=mix(mix(.64,.52,trot),.36,run),rate=max(1.1,s/(hy*(1.05+1.25*pace)));
    cycle=(cycle+dt*rate*min(1,go*6))%1;
    const w=cycle*tau,shake=q.shake,st=shaking,whip=shake*sin(st),lag=shake*sin(st-1.1),far=shake*sin(st-2);
    const breath=sin(lungs+=dt*(q.sleep>.5?1.5:2.6+1.6*q.wag))*(1+.9*q.sleep),bark=q.bark,fond=q.fond*(1-q.sleep),big=ease(0,.16,q.lick)*ease(1,.84,q.lick),wipe=ease(.2,.66,q.lick),pull=tug*sin(t*8.6),jerk=tug*max(0,sin(t*3.1))**3;
    // Bounce of the trot, rocking of the gallop.
    const bob=go*own.bounce*hy*(mix(.012,.036,trot)*(1-run)*cos(2*w+.2)+.085*run*cos(2*(w-2.3)))-go*hy*.03;
    const rock=run*go*.13*cos(w-5.3),bend=run*go*.17*cos(w-5.95);

    // Heights of the shoulders and hips decide how the trunk leans.
    let cy=sy-(sy-breast)*max(lie,play)-sy*(.2*shy*(1-lie)+.15*tug)-sniff*fit.sniff*(1-max(lie,play))+bob+bark*own.hop*.05*up+.03*howl*sit;
    let gy=hy-(hy-belly)*lie-(hy-seat)*sit-hy*(.27*shy*up+.26*tug-.03*play)+bob+bark*own.hop*.02*up;
    cy-=.012*jerk;
    const a=Math.asin(clamp((cy-gy)/span,-.96,.96)),lean=slope-a-rock,anchor=clamp(.5+sit*.5-play*.5);
    const push=.022*bark-.05*q.shy*up-.09*tug-.03*jerk+.045*q.nose*up*(tall?1:1.2)+.012*sin(t*.7)*idle*up+(tall?.06:.035)*big*(1-lie);
    const cz=sz+push+mix(.5,0,anchor)*span*(cos(a)-1),gz=cz-span*cos(a);
    const sway=(.02*sin(w)*go*(1-run)+.014*sin(t*.63)*idle*up)*hy*2;
    // The rump wags when the tail is short.
    const beat=sin(wagging),rump=q.wag*own.rump*beat*(1-.6*lie),breathY=1+.018*breath,flex=bend-.1*howl*sit;
    shift[X(BODY)]=sway;shift[Y(BODY)]=gy-hy;shift[Z(BODY)]=gz-hz;
    turn[X(BODY)]=lean-bend;turn[Y(BODY)]=rump+.05*pull;turn[Z(BODY)]=.035*go*sin(w)*(1-run)+.42*q.sleep-.1*lie+.16*lag+.3*rump*.4;
    turn[X(CHEST)]=2*bend-.1*howl*sit+.05*play;turn[Y(CHEST)]=-rump*1.3-.1*pull;turn[Z(CHEST)]=-.06*go*sin(w)*(1-run)-.36*q.sleep+.1*lie+.2*whip;
    size[X(CHEST)]=1+.022*breath;size[Y(CHEST)]=1+.012*breath;size[X(BODY)]=1+.012*breath;

    // Head and neck aim in the world, so a leaning body does not drag them along.
    const chest=lean+bend,look=q.look+glance*idle*(1-max(q.sleep,sniff,q.nose,tug)),reach=max(q.nose,0);
    const small=tall?0:1,nod=.05*sin(2*w-1)*go,busy=sin(t*11)*.03*max(sniff,q.nose);
    let np=.42*chest*(1-lie)+sniff*(1.25+.5*fit.sniff)+reach*(small?-.12:.52)-.42*howl+.42*shy*(1-lie*.6)-.25*play+.42*tug+.05*breath*.3+.16*go*(1+run)-.18*bark+nod+big*(tall?mix(.3,.06,wipe):mix(.16,-.04-tiny*.12,wipe))-.12*fond;
    np=mix(np,fit.sleep,q.sleep);
    let hp=sniff*.98-reach*(small?.34:.02)-1.12*howl*own.howl+.1*shy-.12*play+.2*tug-.3*bark-.03*breath*idle+.06*go-nod*.7+busy+big*(tall?mix(.3,-.1,wipe):mix(.3,-.2-tiny*.14,wipe))-.4*fond;
    hp=mix(hp,.1,q.sleep);
    const stretch=reach*.24+howl*.14+sniff*.16+tug*.14-shy*.12+big*.2;
    turn[X(NECK)]=np-chest;turn[Y(NECK)]=.42*look+.3*whip+.16*pull+.25*q.sleep;turn[Z(NECK)]=.12*whip;
    const nx=(B.skull[0]-B.neck[0])/1000,nz=(B.skull[1]-B.neck[1])/1000;
    shift[X(HEAD)]=0;shift[Y(HEAD)]=nx*stretch;shift[Z(HEAD)]=nz*stretch;
    turn[X(HEAD)]=hp-np;turn[Y(HEAD)]=.58*look+.34*whip+.3*pull+.3*q.sleep;
    turn[Z(HEAD)]=tilt*idle*(1-max(sniff,q.sleep,howl,shy))*(1-big)+fond*(.16+.07*sin(t*2.1))+.38*whip+.22*pull+.14*q.sleep-.03*go*sin(w);

    // ---- Face
    const open=q.hold,pant=.5+.5*sin(panting+=dt*(7+3*q.wag)),calm=max(sniff,q.nose,shy,q.sleep,tug,open,howl);
    const smile=B.pant*(1-calm)*(.55+.45*q.wag);
    let jaw=.055+smile*(.15+.05*pant)+.58*bark+.05*howl+.02;jaw=mix(jaw,.29,open);jaw*=1-max(sniff*.8,q.nose*.8,q.sleep*.9)*(1-open)*(1-big);jaw=mix(jaw,.4,big);
    turn[X(JAW)]=jaw;turn[Y(JAW)]=.05*lag;
    const purse=howl*.3,sing=howl*(1+.07*sin(t*9)+.05*sin(t*23));
    size[X(LIPS)]=size[Y(LIPS)]=max(.02,sing*(.9+.1*sin(t*1.7)));size[Z(LIPS)]=max(.02,sing);shift[Z(LIPS)]=-.03*(1-howl);
    size[X(JAW)]=1-purse;size[Z(JAW)]=1+.05*howl;size[X(SNOUT)]=1-purse*.5;size[Z(SNOUT)]=1+.06*howl;size[Y(SNOUT)]=1-.1*howl;
    const wrinkle=max(sniff,q.nose)*max(0,sin(t*13))*.003;
    shift[Y(SNOUT)]=wrinkle+flop*.003;
    const lick=B.tongue*(1-calm)*clamp((jaw-.075)*16),tongue=max(.12,lick);
    size[Z(TONGUE)]=tongue*(.94+.08*pant);size[X(TONGUE)]=mix(.7,1,lick);size[Y(TONGUE)]=mix(.4,1,lick);turn[X(TONGUE)]=.03+.05*pant*lick;
    // The big one, all the way out: it starts below and sweeps upwards.
    if(big>0){size[Z(TONGUE)]=mix(size[Z(TONGUE)],1.8,big);size[X(TONGUE)]=mix(size[X(TONGUE)],1.35,big);size[Y(TONGUE)]=mix(size[Y(TONGUE)],2.1,big);turn[X(TONGUE)]=mix(turn[X(TONGUE)],mix(.5,-.32,wipe),big)}
    // Blink; narrow when happy, wide and worried when shy.
    const blink=max(0,1-abs(t-blinkAt-.08)/.085),shut=max(blink,q.sleep,howl*.94,clamp(shake*1.3)*.9,bark*.25,fond*.96,big*.5);
    const joy=max(q.wag*.6,play*.7)*(1-shy)*(1-sniff),low=.3*sniff+.12*lie*(1-q.sleep);
    for(let i=0;i<2;i++){
      const s=pair[i],full=B.lids[0]+.6;
      turn[X(LID+i)]=mix(low+.08*tug-.16*shy+.05*joy,full,shut);turn[Z(LID+i)]=s*(.2*shy+.05*howl-.1*tug);
      turn[X(LOW+i)]=-.36*joy*(1-shut)-.5*shut;
      turn[X(EYE+i)]=.16*sniff-.2*shy+.1*lie-.1*reach*small;turn[Y(EYE+i)]=clamp(gaze,-.3,.3)-s*(B.eye[4]*.55+.08*max(sniff,reach));
    }
    // Ears: upright ones turn, hanging ones hang and swing.
    for(let i=0;i<2;i++){
      const s=pair[i],b=EAR+i,tip=TIP+i,tw=flickSide===i?flick:0,back=max(shy,.5*howl,.55*bark,.4*run*go,.75*shake,.35*q.sleep,.3*tug);
      if(own.ears){
        turn[X(b)]=-.85*back+.12*reach+.1*sniff-.05*go+.25*flop;turn[Z(b)]=-s*(.62*shy+.2*back-.04*joy)-.1*lag;turn[Y(b)]=s*(-.3*back+.5*tw)+.12*s*sin(t*.8+i*2)*idle;
        turn[X(tip)]=-.25*back+.3*flop;turn[Z(tip)]=-s*(.2*shy)-.2*far+s*.16*tw
      }else{
        const hangs=name==='bulldog'?.4:.85;
        turn[X(b)]=-hp*hangs*(1-.45*sniff)+.5*back*(1-shake)+flop*.8+.35*run*go;turn[Z(b)]=s*(.1*go+.5*fan+.14*tw+.85*shake*(.55+.45*cos(st*2))-.1*shy)+.3*lag;turn[Y(b)]=s*.16*tw;
        turn[X(tip)]=flop*.9+.1*back;turn[Z(tip)]=s*(.45*fan+.55*shake*(.5+.5*cos(st*2-.8)))+.35*far
      }
    }
    // ---- Tail
    const amp=own.wag*q.wag*(1-.5*lie)+.05*idle+.1*go,tuck=max(shy,0),stiff=max(.35*tug,.5*run*go),L=B.tail.low,over=-lean*(sit*.98+play*.5+tug*.6);
    for(let i=0;i<3;i++){
      const b=TAIL+i;
      turn[X(b)]=L[i]*max(tuck,stiff*.4,q.sleep*(L[0]<-1.5?.12:.3))+(i?0:over+.12*q.wag*(1-tuck)-.06*breath*.3+.5*flop)+(i?.5*flop+.16*lie*(L[0]<-1.5?0:1):0)-.25*lie*(i?0:1)*(L[0]<-1.5?.2:1)+(i?0:.25*howl*(L[0]>-1.5?1:0));
      turn[Y(b)]=amp*sin(wagging-.75*i)*(1-.75*tuck)+(i?.3:.6)*lag;turn[Z(b)]=(i?0:.4*amp*beat)
    }
    turn[X(FLAP)]=-.5*chest*up-.6*(np-.42*chest)+.5*flop;turn[Z(FLAP)]=.4*lag+.25*fan;
    rig.run(0,LEG);rig.run(FLAP,BONES);

    // ---- Legs. The feet hold the ground while the body passes over them.
    const gz0=world[BODY*12+11],cz0=world[CHEST*12+11]+(sz-rig.at[CHEST][2])*cos(chest),T0=duty/rate;
    for(let i=0;i<4;i++){
      const l=legs[i],f=l.front>0,s=l.side,right=s>0;
      const phase=f?(right?mix(mix(.75,1,trot),.6,run):mix(mix(.25,.5,trot),.5,run)):(right?mix(.5,.1,run):0);
      const c=(cycle+phase)%1,swing=max(0,(c-duty)/(1-duty)),travel=c<duty?1-2*c/duty:-cos(PI*swing),arc=sin(PI*swing),lift=min(1,go*3);
      const ox=q.spin*l.pz*T0*.5*travel*lift,oz=clamp((v-q.spin*l.px)*T0*.5,-hy*.62,hy*.62)*travel*lift;
      let x=l.px+ox,y=pawY+arc*lift*hy*mix(mix(.14,.2,trot),.3,run),z=l.pz+oz,psi=l.psi+go*(.3*travel-(f?.95:.72)*arc),toe=go*(.45*arc*sin(tau*swing)+(f?.7:.55)*arc);
      const paw=f?.04*q.nose*(right?1:-.4):0;
      if(f){
        // Lying and bowing: elbows down, forearms along the ground.
        const flat=max(lie,play),fz=cz0+(l.F+l.P)*(play>lie?1.02:.9)+(right?.008:-.008);
        x=mix(x,l.px*(1+.12*play),flat);z=mix(z,fz,flat);y=mix(y,pawY,flat);psi=mix(psi,1.42,flat);toe*=1-flat;
        z+=tug*hy*.2+sit*(cz0-sz)*.9-shy*up*.02+paw+push*.35*up*(1-flat);psi+=.25*tug-.12*sit;
        // A little jump off the forepaws with every bark.
        y+=bark*own.hop*.07*up*(1-flat);psi-=.5*bark*own.hop*up
      }else{
        const flat=max(sit,lie),fz=gz0+l.P*.98+mix(.028,.012,lie)*hy/.4;
        x=mix(x,l.px*(1+.3*flat)+s*.012,flat);z=mix(z,fz,flat);y=mix(y,pawY,flat);psi=mix(psi,1.44,flat);toe*=1-flat;
        z+=tug*hy*.12*(1-flat)-play*hy*.06+push*.35*up;psi+=.12*tug-.1*play
      }
      // Dreaming paws.
      if(q.sleep>.6&&right){const e=max(0,sin(t*.37+l.front))**12*sin(t*15+l.front)*q.sleep;z+=.012*e;toe+=.25*e}
      rig.step(l,x+shake*.01*sin(st)*(f?1:-1),y,z,psi,toe)
    }
    rig.run(LEG,FLAP)
  }

  const heightOf=o=>{hang(o);return o.position.y};
  // Find by halves how far to bow until the nose or the chin meets the ground.
  function measure(){
    const find=(key,wish,lo,hi,want,from)=>{
      q[wish]=1;for(let i=0;i<13;i++){const k=(lo+hi)/2;fit[key]=k;pose(0);if(from()>want)lo=k;else hi=k}q[wish]=0
    };
    find('sniff','sniff',0,sy*.62,.02+mm(B.nose[2])*.5,()=>heightOf(nose));
    const chin=()=>{const w=HEAD*12,y=mm(B.hc[0]+B.jaw[0]-B.jaw[4])-rig.at[HEAD][1],z=mm(B.hc[1]+B.jaw[1]+B.jaw[2]*.6)-rig.at[HEAD][2];return world[w+5]*y+world[w+6]*z+world[w+7]};
    find('sleep','sleep',-.4,2,mm(B.paw[1])*.9+.006,chin);
    // Where the nose arrives when she greets: the scene places the pair by it.
    q.nose=1;pose(0);hang(nose);reach.y=nose.position.y;reach.z=nose.position.z;q.nose=0
  }

  // Where a hand lies on him, see girl-friends.js: worked out only when somebody asks.
  const skin={},crest=(name,b,f,y,z,up,x=0)=>{const p=f.cast(V(0,y,z),x?V(x,0,0):V(0,up,0),V());skin[name]={b,x:p.x-rig.at[b][0],y:p.y-rig.at[b][1],z:p.z-rig.at[b][2]}},mid=(sz+hz)/2,trunkY=(sy+hy)/2;
  crest('crown',HEAD,skull,mm(B.hc[0]),mm(B.hc[1]-8),1);crest('cheekR',HEAD,skull,mm(B.hc[0]-6),mm(B.hc[1]+6),0,-1);crest('cheekL',HEAD,skull,mm(B.hc[0]-6),mm(B.hc[1]+6),0,1);
  crest('back',CHEST,body.torso,trunkY,mix(mid,sz,.45),1);crest('rump',BODY,body.torso,hy,hz-.02,1);crest('belly',BODY,body.torso,trunkY,mid,-1);
  function spot(name,out){
    const p=skin[name];if(!p){const h=name==='nose'?nose:name==='collar'?neck:null;return h?out.copy(h.position):null}
    const w=p.b*12,m=world;return out.set(m[w]*p.x+m[w+1]*p.y+m[w+2]*p.z+m[w+3],m[w+4]*p.x+m[w+5]*p.y+m[w+6]*p.z+m[w+7],m[w+8]*p.x+m[w+9]*p.y+m[w+10]*p.z+m[w+11])
  }
  const none={},reach={y:0,z:0};
  function update(dt,s=none){
    dt=dt>0?min(dt,.1):0;
    const fast=1-exp(-dt*30),soft=1-exp(-dt*9),speed=+s.speed||0;
    for(const k of wishes){const w=clamp(+s[k]||0);q[k]+=(w-q[k])*(k==='bark'?fast:soft)}
    q.speed+=(speed-q.speed)*(1-exp(-dt*16));q.lick=clamp(+s.lick||0);q.look=near(q.look,clamp(+s.look||0,-1.25,1.25),8,dt);
    q.hold=near(q.hold,mouth.children.length||s.carry?1:0,14,dt);
    // Turning on the spot needs steps too.
    const h=root.rotation.y,spin=yaw===null||!dt?0:clamp(wrap(h-yaw)/dt,-5,5);yaw=h;q.spin+=(spin-q.spin)*(1-exp(-dt*10));
    time+=dt;wagging+=dt*own.beat*(.75+.5*q.wag);if(q.shake>.01)shaking+=dt*tau*4.7;else shaking=0;
    // Small signs of life, each on its own clock.
    if(time>blinkAt+.17)blinkAt=time+(rnd()<.18?.12:1.6+rnd()*3.4);
    if(time>flickAt){flickAt=time+1.6+rnd()*4.4;flickSide=rnd()<.5?0:1;flick=1}flick*=exp(-dt*6);
    if(time>tiltAt){tiltTo=tiltTo?0:(rnd()<.5?-1:1)*(.14+.14*rnd());tiltAt=time+(tiltTo?1.1+rnd()*1.4:3+rnd()*6)}tilt=near(tilt,tiltTo+(q.nose>.4?.1*sin(time*1.3):0),6,dt);
    if(time>glanceAt){glanceTo=rnd()<.35?0:(rnd()-.5)*.8;glanceAt=time+1+rnd()*2.6}glance=near(glance,glanceTo,3.2,dt);
    // The eyes arrive first.
    gaze=near(gaze,(+s.look||0)-q.look+(glanceTo-glance)*.8*(1-min(1,abs(q.speed))),14,dt);
    pose(dt);
    // Loose ears, jowls and the tail lag behind the head.
    const y=world[HEAD*12+7]+root.position.y,e=min(dt,.04);
    if(dt){
      const vy=lastY===null?0:clamp((y-lastY)/dt,-3,3),acc=clamp((vy-lastV)/dt,-26,26);lastY=y;lastV=vy;
      flopV+=(-150*flop-9*flopV-3.2*acc-14*vy)*e;flop=clamp(flop+flopV*e,-.55,.7);
      fanV+=(-130*fan-8*fanV+1.6*max(0,-acc)+3*abs(q.spin))*e;fan=clamp(fan+fanV*e,-.3,.9)
    }
    rig.skin(out);for(const o of handles)hang(o)
  }
  measure();
  const reset=()=>{for(const k in q)q[k]=0;flop=flopV=fan=fanV=0;lastY=null;yaw=null};
  update(0);
  return {root,neck,mouth,nose,chin,mesh,reach,spot,back:body.torso.cast(V(0,trunkY,mid),V(0,1,0),V()).y-trunkY+breast,breed:name,update,reset,height:B.H/1000}
}
