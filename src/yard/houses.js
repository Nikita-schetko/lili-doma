// The house, its neighbours and the substation, after the
// yard: dark ground floor, dusty turquoise and grey sections, white stair towers
// with small windows and dark inserts, glazed loggias where two colours meet.
// The yard side and the street side each share one painted atlas; everything
// within reach is modelled. A vaulted passage joins the two sides.
import * as T from 'three';
import {group,box,ball,cyl,rod,texture,seed,bake} from '../kit.js';
import {stairView} from '../stairs-view.js';
import {courtyard as site,house,entrances,home,homeId,substation,water,plate,neighbours,front} from './layout.js';

const PI=Math.PI,white=0xffffff;
// Paint is lighter than on the photos: the yard side never sees the sun.
const teal=0x669fbe,ash=0xbbbecb,chalk=white,coal=0x93969f,plinth=0x868992,slate=0x666a71,rail=0xccd0d8,
  aqua=0xa4d5f1,steel=0x68737d,snow=0xfbfdff;
// The sections stand a little behind the stair towers, loggias deeper still.
const R=.35,deep=.36;
const base=k=>house.base+house.floor*k;
// Panel joints run under the sills. Blank parapets hide the technical floor.
const seam=k=>k?3.9+house.floor*(k-1):1.4;
const tops={wing:seam(house.wingLevels)+1.5,tower:seam(house.towerLevels)+1.6,corner:seam(house.levels)+1.5};
const css=c=>'#'+new T.Color(c).getHexString();

// ---- painted atlas ----
function folds(c,x,w,h,color,shade){
  c.fillStyle=color;c.fillRect(x,0,w,h);c.fillStyle=shade;
  const n=Math.max(2,Math.round(w/11));
  for(let i=0;i<n;i++)c.fillRect(x+(i+.62)*w/n,0,w/n*.34,h)
}
// Things on the sill that a child looks for from the path.
const spot=(c,w,h)=>(x,y,a,b,color,turn=0)=>{c.fillStyle=color;c.beginPath();c.ellipse(w*x,h*y,h*a,h*b,turn,0,7);c.fill()};
const still={
  // A porcelain cat with blue flowers next to a few books.
  statue(c,w,h,lit){
    const e=spot(c,w,h),body=lit?'#fff8ea':'#fbfdff',blue='#3f6fc0';
    folds(c,0,w*.17,h,lit?'#fff0cc':'#e9f2f2',lit?'#eebb77':'#a9c3cb');folds(c,w*.83,w*.17,h,lit?'#fff0cc':'#e9f2f2',lit?'#eebb77':'#a9c3cb');
    c.strokeStyle=body;c.lineWidth=h*.05;c.lineCap='round';c.beginPath();c.moveTo(w*.42,h*.9);c.quadraticCurveTo(w*.55,h*.86,w*.51,h*.66);c.stroke();
    e(.33,.78,.17,.2,body);e(.33,.52,.125,.112,body);
    c.fillStyle=body;for(const k of [-1,1]){c.beginPath();c.moveTo(w*.33+k*h*.115,h*.52);c.lineTo(w*.33+k*h*.115,h*.35);c.lineTo(w*.33+k*h*.02,h*.43);c.fill()}
    for(const k of [-1,1]){e(.33+k*.036,.51,.017,.024,'#26405f');e(.33+k*.062,.56,.022,.014,'#f3a7a0')}e(.33,.548,.012,.009,'#df7f7f');
    for(const [x,y] of [[.33,.76],[.27,.88],[.39,.89]]){for(let i=0;i<5;i++)e(x+.022*Math.cos(i*1.257),y+.032*Math.sin(i*1.257),.018,.018,blue);e(x,y,.014,.014,'#ffd15a')}
    c.strokeStyle=blue;c.lineWidth=h*.022;c.beginPath();c.moveTo(w*.27,h*.625);c.quadraticCurveTo(w*.33,h*.665,w*.39,h*.625);c.stroke();
    [['#d9574f',.2],['#f0c04a',.16],['#4f9a8a',.22],['#5a78b8',.17],['#e98a55',.2]].forEach(([k,t],i)=>{c.fillStyle=k;c.fillRect(w*(.58+i*.044),h*(.95-t*1.35),w*.038,h*t*1.35);c.fillStyle='#fff8';c.fillRect(w*(.58+i*.044),h*(.95-t*1.1),w*.038,h*.02)})
  },
  violets(c,w,h,lit){
    const e=spot(c,w,h);
    folds(c,0,w*.2,h,lit?'#ff9f8a':'#ee8f80',lit?'#e2745f':'#c9685f');folds(c,w*.8,w*.2,h,lit?'#ff9f8a':'#ee8f80',lit?'#e2745f':'#c9685f');folds(c,0,w,h*.17,lit?'#ff9f8a':'#ee8f80',lit?'#e2745f':'#c9685f');
    [[.27,'#e9b04c','#9a62d6'],[.5,'#6fb3cc','#f07fae'],[.73,'#d9774f','#fbf4ff']].forEach(([x,pot,bloom])=>{
      for(let i=0;i<9;i++)e(x+.075*Math.cos(i*.7),.73-.03*(i%3),.07,.036,['#3f7f4a','#4f9654','#356e44'][i%3],i*.7);
      for(let i=0;i<8;i++)e(x+.052*Math.cos(i*2.4)*(i%3)*.6,.64-.05*Math.abs(Math.sin(i*1.7)),.03,.03,bloom);
      for(let i=0;i<3;i++)e(x+.03*(i-1),.625+.02*(i%2),.01,.01,'#ffd95e');
      c.fillStyle=pot;c.beginPath();c.moveTo(w*(x-.06),h*.78);c.lineTo(w*(x+.06),h*.78);c.lineTo(w*(x+.043),h);c.lineTo(w*(x-.043),h);c.fill();c.fillStyle='#fff5';c.fillRect(w*(x-.062),h*.77,w*.124,h*.035)
    })
  },
  // A bear, a ball and bricks: a children's room.
  toys(c,w,h,lit){
    const e=spot(c,w,h),fur='#b9793f',pale='#ecc48e';
    folds(c,0,w*.18,h,lit?'#c9f0d2':'#a9d6bd',lit?'#8fcaa2':'#78ae96');folds(c,w*.82,w*.18,h,lit?'#c9f0d2':'#a9d6bd',lit?'#8fcaa2':'#78ae96');
    e(.33,.8,.17,.2,fur);e(.33,.81,.1,.13,pale);for(const k of [-1,1]){e(.33+k*.085,.41,.05,.05,fur);e(.33+k*.085,.41,.027,.027,pale);e(.33+k*.115,.76,.05,.1,fur,k*.5);e(.33+k*.08,.95,.065,.055,fur)}
    e(.33,.52,.135,.125,fur);e(.33,.565,.062,.048,pale);e(.33,.54,.022,.016,'#3a2a22');for(const k of [-1,1])e(.33+k*.045,.49,.016,.02,'#2b2020');
    c.fillStyle='#e5544d';c.beginPath();c.moveTo(w*.33,h*.655);c.lineTo(w*.26,h*.61);c.lineTo(w*.26,h*.7);c.lineTo(w*.4,h*.61);c.lineTo(w*.4,h*.7);c.fill();
    [[.56,.82,'#4c9fdb'],[.68,.82,'#ffcf4a'],[.62,.64,'#ef6b5a']].forEach(([x,y,k])=>{c.fillStyle=k;c.fillRect(w*x,h*y,w*.11,h*.18);c.strokeStyle='#fff9';c.lineWidth=h*.014;c.strokeRect(w*(x+.018),h*(y+.028),w*.074,h*.124)});
    // A paper plane on a thread.
    c.strokeStyle='#fff9';c.lineWidth=1.5;c.beginPath();c.moveTo(w*.62,0);c.lineTo(w*.62,h*.24);c.stroke();c.fillStyle='#fdfdfd';c.beginPath();c.moveTo(w*.52,h*.3);c.lineTo(w*.74,h*.2);c.lineTo(w*.64,h*.36);c.fill();c.fillStyle='#bcd2e4';c.beginPath();c.moveTo(w*.6,h*.31);c.lineTo(w*.74,h*.2);c.lineTo(w*.64,h*.36);c.fill()
  },
  // Butterflies and a sun stuck to the glass from inside.
  stickers(c,w,h){
    const e=spot(c,w,h);folds(c,0,w,h,'#eef5f4a6','#7fa0ad50');
    c.strokeStyle='#ffc02e';c.lineWidth=h*.03;c.lineCap='round';for(let i=0;i<10;i++){const a=i*.628;c.beginPath();c.moveTo(w*.25+h*.15*Math.cos(a),h*.3+h*.15*Math.sin(a));c.lineTo(w*.25+h*.21*Math.cos(a),h*.3+h*.21*Math.sin(a));c.stroke()}
    e(.25,.3,.12,.12,'#ffd23c');for(const k of [-1,1])e(.25+k*.035,.28,.013,.018,'#7a4c1c');c.strokeStyle='#7a4c1c';c.lineWidth=h*.014;c.beginPath();c.arc(w*.25,h*.31,h*.05,.3,PI-.3);c.stroke();
    for(const [x,y,k,t] of [[.72,.34,'#f0679b',.3],[.62,.7,'#56a7e6',-.35],[.33,.76,'#7cc25a',.2]]){
      c.save();c.translate(w*x,h*y);c.rotate(t);for(const s of [-1,1]){c.fillStyle=k;c.beginPath();c.ellipse(s*h*.075,-h*.045,h*.08,h*.06,s*-.5,0,7);c.ellipse(s*h*.055,h*.05,h*.055,h*.045,s*.4,0,7);c.fill();c.fillStyle='#fff9';c.beginPath();c.arc(s*h*.085,-h*.05,h*.022,0,7);c.fill()}
      c.fillStyle='#4a3540';c.fillRect(-h*.011,-h*.08,h*.022,h*.16);c.restore()
    }
  },
  // Snowflakes cut from paper.
  flakes(c,w,h,lit){
    folds(c,0,w,h,'#fff3d066','#f0a95033');still.beads(c,w,h);
    c.lineCap='round';c.strokeStyle='#ffffff';
    for(const [x,y,r] of [[.24,.42,.17],[.7,.4,.2],[.42,.74,.14],[.8,.8,.13],[.16,.82,.11]]){
      c.lineWidth=h*.022;for(let i=0;i<6;i++){
        const a=i*PI/3+x,X=w*x,Y=h*y,dx=h*r*Math.cos(a),dy=h*r*Math.sin(a);
        c.beginPath();c.moveTo(X,Y);c.lineTo(X+dx,Y+dy);for(const s of [-1,1]){const b=a+s*.8;c.moveTo(X+dx*.55,Y+dy*.55);c.lineTo(X+dx*.55+h*r*.36*Math.cos(b),Y+dy*.55+h*r*.36*Math.sin(b))}c.stroke()
      }
    }
  },
  beads(c,w,h){
    for(let i=0;i<13;i++){c.fillStyle=['#ff5c57','#ffd84a','#4fa3e8','#5cbf62'][i%4];c.beginPath();c.arc(w*(i+.5)/13,h*(.07+.045*Math.abs(Math.sin(i*.9))),h*.03,0,7);c.fill()}
  },
  // The room of the lady with the cats: a lamp, a scratching post, balls of wool.
  cosy(c,w,h,lit){
    const e=spot(c,w,h),g=c.createRadialGradient(w*.24,h*.3,4,w*.3,h*.4,w*.7);
    g.addColorStop(0,'#fff6d2');g.addColorStop(.35,lit?'#ffdc98':'#f6dfb2');g.addColorStop(1,lit?'#e9a560':'#b8a98c');c.fillStyle=g;c.fillRect(0,0,w,h);
    c.fillStyle='#ffffff2e';for(let i=0;i<14;i++)for(let j=0;j<6;j++)e(.04+i*.073+(j%2)*.036,.09+j*.17,.014,.014,'#fff6');
    c.fillStyle='#8a5a38';c.fillRect(w*.234,h*.4,w*.012,h*.6);c.fillStyle='#ee8653';c.beginPath();c.moveTo(w*.17,h*.42);c.lineTo(w*.31,h*.42);c.lineTo(w*.275,h*.17);c.lineTo(w*.205,h*.17);c.fill();c.fillStyle='#ffd9a0';c.fillRect(w*.17,h*.385,w*.14,h*.035);
    // Portraits of three cats over a low shelf of books.
    [[.385,.26,'#5b5a66'],[.46,.2,'#ef9a45'],[.535,.3,'#fbf6ee']].forEach(([x,y,k],i)=>{
      c.fillStyle='#9a6236';c.fillRect(w*(x-.032),h*(y-.085),w*.064,h*.17);c.fillStyle=['#bfe0ec','#dff0cf','#f6b9b4'][i];c.fillRect(w*(x-.026),h*(y-.07),w*.052,h*.14);
      e(x,y+.02,.042,.038,k);c.fillStyle=k;for(const q of [-1,1]){c.beginPath();c.moveTo(w*x+q*h*.04,h*(y+.015));c.lineTo(w*x+q*h*.038,h*(y-.045));c.lineTo(w*x+q*h*.008,h*(y-.012));c.fill();e(x+q*.009,y+.015,.006,.008,i===0?'#ffe27a':'#2f3a33')}
    });
    c.fillStyle='#a9713f';c.fillRect(w*.345,h*.66,w*.21,h*.035);['#d9574f','#5a78b8','#f0c04a','#4f9a8a','#e98a55','#8f6bb5','#d9574f','#5aa6a0'].forEach((k,i)=>{const t=.12+.05*((i*3)%4)/3;c.fillStyle=k;c.fillRect(w*(.352+i*.0245),h*(.66-t),w*.021,h*t)});
    // Scratching post with a house and a mouse on a string.
    c.fillStyle='#d9b98b';c.fillRect(w*.6,h*.2,w*.03,h*.8);c.fillRect(w*.73,h*.5,w*.03,h*.5);c.strokeStyle='#b8915f';c.lineWidth=1.6;for(let y=.24;y<1;y+=.045){c.beginPath();c.moveTo(w*.6,h*y);c.lineTo(w*.63,h*(y+.02));c.stroke()}
    c.fillStyle='#7f9fc0';c.fillRect(w*.54,h*.16,w*.15,h*.06);c.fillRect(w*.67,h*.46,w*.15,h*.06);c.fillStyle='#93b1cf';c.fillRect(w*.66,h*.72,w*.17,h*.28);e(.745,.86,.085,.1,'#40536b');
    c.strokeStyle='#8a6a48';c.lineWidth=1.5;c.beginPath();c.moveTo(w*.68,h*.22);c.lineTo(w*.68,h*.36);c.stroke();e(.68,.38,.035,.024,'#9a9aa6');
    for(const [x,y,k] of [[.4,.92,'#e8675c'],[.455,.93,'#5aa6a0'],[.43,.83,'#f0c24f']]){e(x,y,.07,.07,k);c.strokeStyle='#fff7';c.lineWidth=1.3;for(let i=0;i<3;i++){c.beginPath();c.ellipse(w*x,h*y,h*.06,h*.03,i*1.05,0,7);c.stroke()}}
    folds(c,0,w*.13,h,'#f4efe2','#d8c9ae');folds(c,w*.87,w*.13,h,'#f4efe2','#d8c9ae');folds(c,0,w,h*.1,'#e8776b','#c95c54')
  }
};
function interior(c,w,h,kind,lit){
  const g=c.createLinearGradient(0,0,0,h);
  g.addColorStop(0,lit?'#ffe7a8':'#a9cbe4');g.addColorStop(.55,lit?'#ffd183':'#7ea3bd');g.addColorStop(1,lit?'#ffb95f':'#58748a');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  if(!lit){
    c.save();c.transform(1,0,-.55,1,h*.4,0);c.fillStyle='#f2fbff42';
    c.fillRect(w*.12,0,w*.16,h);c.fillRect(w*.33,0,w*.05,h);c.fillRect(w*.72,0,w*.1,h);c.restore()
  }
  if(kind==='tulle')folds(c,0,w,h,lit?'#fff3d099':'#eef5f4a6',lit?'#f0a95055':'#7fa0ad50');
  if(kind==='coral'||kind==='gold'||kind==='mint'){
    const [a,b]={coral:['#ee8f80','#c9685f'],gold:['#f3cd76','#cf9f4b'],mint:['#a9d6bd','#78ae96']}[kind];
    folds(c,0,w*.24,h,a,b);folds(c,w*.76,w*.24,h,a,b)
  }
  if(kind==='plant'){
    for(const [x,s] of [[.24,1],[.72,.8]]){
      for(let i=0;i<9;i++){
        c.fillStyle=['#4f8f4c','#6fae55','#3f7d4a'][i%3];c.beginPath();
        c.ellipse(w*x+Math.cos(i*2.4)*w*.075*s,h*(.72-.2*s*((i%4)/3)),w*.05,h*.075,i,0,7);c.fill()
      }
      c.fillStyle='#d9774f';c.fillRect(w*x-w*.055,h*.8,w*.11,h*.2)
    }
  }
  if(kind==='blinds'){
    c.fillStyle='#f4f1e6d9';for(let y=0;y<h*.62;y+=h*.062)c.fillRect(0,y,w,h*.04)
  }
  if(kind==='lamp'){
    c.fillStyle='#fff8df';c.beginPath();c.moveTo(w*.36,h*.42);c.lineTo(w*.64,h*.42);c.lineTo(w*.57,h*.16);c.lineTo(w*.43,h*.16);c.fill();
    c.fillStyle='#d58b45';c.fillRect(w*.492,0,w*.016,h*.16)
  }
  if(still[kind])still[kind](c,w,h,lit);
  if(kind==='garland'){
    c.strokeStyle='#5c7a50';c.lineWidth=h*.014;
    for(let j=0;j<2;j++){
      c.beginPath();for(let i=0;i<=20;i++)c.lineTo(w*i/20,h*(.2+j*.3+.13*Math.abs(Math.sin(i*PI/10))));c.stroke();
      for(let i=1;i<20;i+=2){
        c.fillStyle=['#ff5c57','#fffbe0','#4fa3e8','#5cbf62'][(i+j>>1)%4];c.beginPath();
        c.arc(w*i/20,h*(.225+j*.3+.13*Math.abs(Math.sin(i*PI/10))),h*.027,0,7);c.fill()
      }
    }
  }
}
// White frames over one shared interior, so curtains run behind the mullions.
function sashes(c,w,h,n,kind,lit,glow,rim=h*.062,split=0){
  c.fillStyle=glow?'#000':'#f8f9f6';c.fillRect(0,0,w,h);
  const pane=[],step=(w-rim)/n;
  for(let i=0;i<n;i++)for(const [a,b] of split?[[rim,h*split-rim/2],[h*split+rim/2,h-rim]]:[[rim,h-rim]])
    pane.push([rim+i*step,a,step-rim,b-a]);
  if(glow&&!lit)return;
  c.save();c.beginPath();for(const p of pane)c.rect(...p);c.clip();interior(c,w,h,kind,lit);c.restore();
  if(glow)return;
  for(const [x,y,pw,ph] of pane){
    c.strokeStyle='#8b979d';c.lineWidth=Math.max(1,h*.011);c.strokeRect(x,y,pw,ph);
    c.fillStyle='#26384640';c.fillRect(x,y,pw,h*.03);c.fillRect(x,y,w*.012,ph)
  }
}
function plaster(c,w,h,rnd,tone,n,strength){
  c.fillStyle=tone;c.fillRect(0,0,w,h);
  for(let i=0;i<14;i++){
    const x=rnd()*w,y=rnd()*h,r=(.25+rnd()*.3)*w,g=c.createRadialGradient(x,y,0,x,y,r);
    const v=i%2?'255,255,255':'96,104,112';
    g.addColorStop(0,'rgba('+v+',.045)');g.addColorStop(1,'rgba('+v+',0)');c.fillStyle=g;c.fillRect(0,0,w,h)
  }
  for(let i=0;i<n;i++){
    c.fillStyle=i%2?'rgba(255,255,255,'+strength+')':'rgba(70,78,88,'+strength*.8+')';
    c.fillRect(rnd()*w,rnd()*h,1+rnd()*2,1+rnd()*2)
  }
}
function joints(c,w,h,strong){
  // Weather runs down from the upper joint of each panel.
  const g=c.createLinearGradient(0,0,0,h);
  g.addColorStop(0,'rgba(66,74,84,.07)');g.addColorStop(.12,'rgba(66,74,84,0)');g.addColorStop(.9,'rgba(66,74,84,0)');g.addColorStop(1,'rgba(66,74,84,.06)');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  c.fillStyle='#ffffffb0';c.fillRect(0,h-5,w,2);c.fillRect(3,0,2,h);
  c.fillStyle=strong?'#777d8299':'#848a9080';for(const r of [[0,0,w,2],[0,h-3,w,3],[0,0,2,h],[w-2,0,2,h]])c.fillRect(...r)
}
const panelTile=(c,w,h)=>{plaster(c,w,h,seed(5),'#fbfbfa',900,.03);joints(c,w,h)};
// The address plate of the district. The street is invented: the game may be seen by anybody.
function plateTile(n){
  return (c,w,h)=>{
    c.fillStyle='#fdfefc';c.fillRect(0,0,w,h);c.fillStyle='#fb6844';c.fillRect(9,9,w-18,h*.62);
    c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.font='bold 112px Arial,Helvetica,sans-serif';c.fillText(n,w/2-2,h*.36);
    c.fillStyle='#4a4d52';c.textAlign='left';c.font='bold 13px Arial,Helvetica,sans-serif';c.fillText('вуліца',14,h*.72);
    c.font='bold 23px Arial,Helvetica,sans-serif';c.fillText('ВЯСЁЛЫХ',13,h*.815,w-24);c.fillText('ЛАПАК',13,h*.925)
  }
}
const kinds=['sky','tulle','blinds','sky','plant','coral','mint'];
const warm=['tulle','lamp','coral','plant'];
// Whole storeys for houses across the street: a wall and its window at once.
const storey=(wall,kind,o={})=>(c,w,h,g)=>{
  const n=o.n||2;
  if(!g){
    c.fillStyle=css(wall);c.fillRect(0,0,w,h);
    if(o.band){c.fillStyle=css(o.band);c.fillRect(0,h*.86,w,h*.14)}
    if(o.under){c.fillStyle=css(o.under);c.fillRect(w*.27,h*.6,w*.46,h*.2)}
    c.fillStyle='#46505a4d';c.fillRect(0,0,w,2);c.fillRect(0,0,1.5,h)
  }
  const x=w*(n>2?.1:.27),y=h*(o.under?.1:.24),pw=w-2*x,ph=h*(o.under?.5:.54);
  if(o.frame&&!g){c.fillStyle=css(o.frame);c.fillRect(x-9,y-9,pw+18,ph+18)}
  c.save();c.translate(x,y);c.beginPath();c.rect(0,0,pw,ph);c.clip();sashes(c,pw,ph,n,kind,!!o.lit,g,4);c.restore()
};

function atlas(winter){
  const list=[],add=(id,w,h,draw,glow)=>list.push({id,w,h,draw,glow});
  add('panel',280,256,panelTile);
  add('rough',420,224,(c,w,h)=>{
    const rnd=seed(9);plaster(c,w,h,rnd,'#f0f0f0',7000,.13);joints(c,w,h,true);
    c.fillStyle='#ffffffb0';for(let i=0;i<7;i++){c.beginPath();c.ellipse(rnd()*w,h*(.2+.6*rnd()),2+rnd()*5,1+rnd()*2,rnd()*3,0,7);c.fill()}
  });
  // Entrance numbers are painted on the dark wall to the right of the doors.
  for(const e of entrances)add('big'+e.id,130,150,(c,w,h)=>{
    c.fillStyle=css(coal);c.fillRect(0,0,w,h);
    c.fillStyle='#fdfeff';c.font='bold 168px Arial,Helvetica,sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.fillText(e.id,w/2,h*.55)
  });
  // Notices by the door: sheets and a child's drawing, too small to read.
  add('notes',96,80,(c,w,h)=>{
    c.fillStyle='#eceff1';c.fillRect(0,0,w,h);
    [[6,6,24,32,'#fff'],[34,8,28,20,'#ffd65c'],[66,6,24,34,'#fff'],[8,44,30,28,'#9fd6ee'],[42,34,20,40,'#fff'],[67,46,22,27,'#f58a80']].forEach(([x,y,a,b,f],i)=>{
      c.fillStyle='#8893994d';c.fillRect(x+1,y+2,a,b);c.fillStyle=f;c.fillRect(x,y,a,b);
      c.fillStyle='#7d8a9299';if(!(i%2))for(let k=0;k<4;k++)c.fillRect(x+3,y+5+k*6,a-6-(k%2)*5,2)
    });
    c.fillStyle='#ffd23c';c.beginPath();c.arc(17,55,5,0,7);c.fill();c.fillStyle='#4fa15a';c.fillRect(8,66,30,6)
  });
  kinds.forEach((k,i)=>add('win'+i,164,152,(c,w,h,g)=>sashes(c,w,h,2,k,false,g)));
  if(winter)[...warm,'garland'].forEach((k,i)=>add('lit'+i,164,152,(c,w,h,g)=>sashes(c,w,h,2,k,true,g),true));
  ['sky','blinds','sky','tulle'].forEach((k,i)=>add('wide'+i,216,152,(c,w,h,g)=>sashes(c,w,h,3,k,false,g)));
  if(winter)['tulle','garland'].forEach((k,i)=>add('widelit'+i,216,152,(c,w,h,g)=>sashes(c,w,h,3,k,true,g),true));
  add('pane0',76,60,(c,w,h,g)=>sashes(c,w,h,1,'sky',false,g,6));
  add('panelit0',76,60,(c,w,h,g)=>sashes(c,w,h,1,'sky',true,g,6),true);
  // What is behind the glass of the other entrances: the same dusky stairwell as behind ours. The
  // sky lies on it in slanting gleams.
  add('lobby',230,210,(c,w,h)=>{
    stairView(c,w,h,{winter,lamp:winter?.8:.45});
    c.save();c.transform(1,0,-.5,1,h*.35,0);c.fillStyle='#e8f5fc26';for(const [x,k] of [[8,22],[40,8],[128,30],[170,9]])c.fillRect(x,0,k,h);c.restore()
  });
  // Winter's room: wallpaper, curtains and a lamp. Always cosy.
  add('room',256,196,(c,w,h,g)=>{
    const s=c.createRadialGradient(w*.68,h*.2,6,w*.6,h*.3,w*.7);
    s.addColorStop(0,'#fff3c8');s.addColorStop(.4,'#ffd894');s.addColorStop(1,'#e8a45e');c.fillStyle=s;c.fillRect(0,0,w,h);
    c.fillStyle='#fff3d555';for(let i=0;i<9;i++)for(let j=0;j<6;j++){c.beginPath();c.arc(14+i*29+(j%2)*14,16+j*33,3.4,0,7);c.fill()}
    c.fillStyle='#fff9e6';c.beginPath();c.moveTo(w*.61,h*.3);c.lineTo(w*.79,h*.3);c.lineTo(w*.75,h*.1);c.lineTo(w*.65,h*.1);c.fill();
    folds(c,0,w*.17,h,'#f2efe4','#d9cbb4');folds(c,w*.84,w*.16,h,'#f2efe4','#d9cbb4');
    if(winter)for(let i=0;i<15;i++){c.fillStyle=['#ff6a5e','#fffbe0','#58a9ea','#63c46a'][i%4];c.beginPath();c.arc(w*(i+.5)/15,h*(.07+.05*Math.abs(Math.sin(i*.9))),4.6,0,7);c.fill()}
  },true);
  add('plate',150,218,plateTile('5'));
  add('plateA',112,80,(c,w,h)=>{
    c.fillStyle='#fdfefc';c.fillRect(0,0,w,h);c.fillStyle='#fb6844';c.fillRect(5,5,w-10,h-10);
    c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.font='bold 50px Arial,Helvetica,sans-serif';c.fillText('5А',w/2,h*.54)
  });
  // The front of the water machine: coin slots, a display, a tap and a drop.
  add('tap',160,160,(c,w,h)=>{
    c.fillStyle='#fbfcfa';c.fillRect(0,0,w,h);
    for(let i=0;i<3;i++){c.fillStyle='#4c5561';c.fillRect(20,18+i*20,16,12);c.fillStyle='#5aa9dd';c.beginPath();c.arc(58,24+i*20,6,0,7);c.fill();c.fillStyle='#b9c6cd';c.fillRect(70,21+i*20,16,5)}
    c.fillStyle='#56697a';c.fillRect(18,88,58,30);c.fillStyle='#a5e3d2';c.fillRect(23,93,48,20);
    c.fillStyle='#2e3f55';c.fillRect(100,86,36,38);c.fillStyle='#6fb6e6';c.fillRect(107,93,22,14);
    c.fillStyle='#4eaee4';c.beginPath();c.moveTo(118,14);c.bezierCurveTo(134,38,140,46,136,58);c.arc(118,56,18,.1,PI-.1);c.bezierCurveTo(96,46,102,38,118,14);c.fill();
    c.fillStyle='#ffffffb0';c.beginPath();c.ellipse(111,57,4,8,.3,0,7);c.fill();
    c.fillStyle='#7a858b';c.beginPath();c.arc(47,136,5,0,7);c.fill()
  });
  // The maker's sign is only a drop over a wave.
  add('water',160,60,(c,w,h)=>{
    c.fillStyle='#fbfcfa';c.fillRect(0,0,w,h);c.fillStyle='#4eaee4';
    c.beginPath();c.moveTo(80,8);c.bezierCurveTo(89,20,92,24,91,30);c.arc(80,30,11,.05,PI-.05);c.bezierCurveTo(68,24,71,20,80,8);c.fill();
    c.strokeStyle='#5b7f95';c.lineWidth=3;c.lineCap='round';c.beginPath();c.moveTo(48,50);for(let i=1;i<=32;i++)c.lineTo(48+i*2,50+2.6*Math.sin(i*.8));c.stroke()
  });
  add('white',24,24,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h)});
  add('bulb',24,24,(c,w,h)=>{c.fillStyle='#fff2cf';c.fillRect(0,0,w,h)},true);
  const red={under:0x4f5259,band:0xe2e1e4};
  for(const [id,wall,o] of [
    ['a',ash,{}],['g',0x74aaa4,{}],['b',0x82b2de,{}],['c',coal,{}],['d',0x60606a,{}],['r',0xd0555a,red],
    ['w',0xf4f3f4,{under:0x6c6f78}],['o',0xd9c679,{band:0xf4efe0}],['p',0xf3ece6,{}]
  ]){
    add('far'+id+0,92,84,storey(wall,'sky',o));
    if('agb'.includes(id))add('far'+id+1,92,84,storey(wall,'blinds',{...o,frame:id==='a'?slate:chalk}));
    if(winter)add('farlit'+id,92,84,storey(wall,'tulle',{...o,lit:true}),true)
  }
  add('farlog',92,84,storey(0xc5c8d0,'sky',{n:3}));add('farbay',92,84,storey(0x5b5d66,'sky',{n:3}));
  // The tall house at the end of the street wears grey triangles.
  add('fartri',92,84,(c,w,h,g)=>{
    storey(0xf3ece6,'sky')(c,w,h,g);if(g)return;
    c.globalCompositeOperation='multiply';c.fillStyle='#8d8a92';c.beginPath();c.moveTo(0,0);c.lineTo(w*.5,h);c.lineTo(0,h);c.moveTo(w,0);c.lineTo(w,h);c.lineTo(w*.5,h);c.fill();c.globalCompositeOperation='source-over'
  });
  for(const odd of [0,1])add('farslot'+odd,92,84,(c,w,h,g)=>{
    if(!g){c.fillStyle='#fbfcfd';c.fillRect(0,0,w,h);c.fillStyle='#52606a40';c.fillRect(0,0,w,2);c.fillRect(w/2,0,1.5,h)}
    for(const [x,full] of [[.19,!odd],[.63,odd]]){
      if(full&&!g){c.fillStyle=css(slate);c.fillRect(w*x,h*.3,w*.18,h*.7);c.fillRect(w*x,0,w*.18,h*.12)}
      c.fillStyle=g?(winter&&full?'#e9a34f':'#000'):winter&&full?'#ffd68c':'#7ea6ba';c.fillRect(w*x,h*.12,w*.18,h*.2)
    }
  },winter);
  for(const [id,n] of [['twenty','12'],['eighteen','10']])add(id,200,170,(c,w,h)=>{
    c.fillStyle=css(0xd0555a);c.fillRect(0,0,w,h);c.fillStyle='#fff';c.font='bold 158px Arial,Helvetica,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(n,w/2,h*.55)
  });
  return pack(list,winter)
}
// Skyline packing: tallest first, each at the lowest free place.
function pack(list,winter){
  const W=2048,H=1024,gap=5,level=[[0,W,0]],rects={};
  list.sort((a,b)=>b.h-a.h||b.w-a.w);
  for(const t of list){
    const w=t.w+gap*2,h=t.h+gap*2;let best=null;
    for(let i=0;i<level.length;i++){
      const x=level[i][0];if(x+w>W)break;
      let y=0;for(let j=i;j<level.length&&level[j][0]<x+w;j++)y=Math.max(y,level[j][2]);
      if(!best||y<best.y)best={x,y}
    }
    if(!best||best.y+h>H)throw new Error('atlas is full at '+t.id);
    const {x,y}=best,next=[];
    for(const [a,b,v] of level){
      if(a<x)next.push([a,Math.min(b,x),v]);
      if(b>x+w)next.push([Math.max(a,x+w),b,v])
    }
    next.push([x,x+w,y+h]);level.length=0;level.push(...next.sort((a,b)=>a[0]-b[0]));
    t.x=x+gap;t.y=y+gap;rects[t.id]=[t.x/W,1-(t.y+t.h)/H,t.w/W,t.h/H]
  }
  // A canvas that draws from itself is copied whole every time. So each tile is
  // painted on a small sheet, and the big one takes it from there with its rims.
  const can=document.createElement('canvas');can.width=Math.max(...list.map(t=>t.w));can.height=list[0].h;
  const one=can.getContext('2d',{willReadFrequently:true});
  const paint=glow=>(c,w,h)=>{
    const k=w/W;c.setTransform(k,0,0,k,0,0);c.fillStyle=glow?'#000':'#cfd3d5';c.fillRect(0,0,W,H);c.imageSmoothingEnabled=false;
    for(const t of list){
      if(glow&&!t.glow)continue;
      const g=glow?c:one,{x,y,w:tw,h:th}=t;
      g.save();if(glow)g.translate(x,y);else{g.fillStyle='#cfd3d5';g.fillRect(0,0,tw,th)}
      g.beginPath();g.rect(0,0,tw,th);g.clip();t.draw(g,tw,th,glow);g.restore();
      if(glow)continue;
      c.drawImage(can,0,0,tw,th,x,y,tw,th);
      // Repeat the edges outside the tile, or mipmaps would mix in its neighbours.
      c.drawImage(can,0,0,1,th,x-gap,y,gap,th);c.drawImage(can,tw-1,0,1,th,x+tw,y,gap,th);
      c.drawImage(can,0,0,tw,1,x,y-gap,tw,gap);c.drawImage(can,0,th-1,tw,1,x,y+th,tw,gap);
      for(const [a,b,u,v] of [[0,0,x-gap,y-gap],[tw-1,0,x+tw,y-gap],[0,th-1,x-gap,y+th],[tw-1,th-1,x+tw,y+th]])c.drawImage(can,a,b,1,1,u,v,gap,gap)
    }
  };
  const map=texture(W,H,paint(false));map.anisotropy=8;
  // Lawns throw green light on the walls in summer; the tint takes it back.
  const material=new T.MeshLambertMaterial({map,vertexColors:true,color:winter?0xfffefa:0xf7faff});
  if(winter){
    material.emissive.set(white);material.emissiveIntensity=.5;material.emissiveMap=texture(W/2,H/2,paint(true))
  }
  can.width=can.height=1;
  return {rects,material}
}
// ---- painted atlas of the street side ----
function atlasStreet(winter){
  const list=[],add=(id,w,h,draw,glow)=>list.push({id,w,h,draw,glow});
  add('panel',280,256,panelTile);
  add('white',24,24,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h)});
  kinds.forEach((k,i)=>add('win'+i,164,152,(c,w,h,g)=>sashes(c,w,h,2,k,false,g)));
  if(winter)[...warm,'garland'].forEach((k,i)=>add('lit'+i,164,152,(c,w,h,g)=>sashes(c,w,h,2,k,true,g),true));
  // The ground floor is at eye level, so its windows have more pixels.
  for(const k of ['statue','violets','toys'])add(k,212,190,(c,w,h,g)=>sashes(c,w,h,2,k,winter,g),winter);
  add('stickers',212,190,(c,w,h,g)=>sashes(c,w,h,2,winter?'flakes':'stickers',winter,g),winter);
  add('cosy',340,190,(c,w,h,g)=>sashes(c,w,h,3,'cosy',winter,g),true);
  // Glazed loggias, then bays: four sashes wrap round three faces.
  ['sky','tulle'].forEach((k,i)=>add('wide'+i,216,152,(c,w,h,g)=>sashes(c,w,h,3,k,false,g)));
  if(winter)add('widelit0',216,152,(c,w,h,g)=>sashes(c,w,h,3,'garland',true,g),true);
  const frost=(c,w,h,g,at)=>{if(!g){c.fillStyle='#dcebf0b0';c.fillRect(6,h*at,w-12,h*(.98-at))}};
  ['sky','tulle'].forEach((k,i)=>add('tall'+i,252,200,(c,w,h,g)=>{sashes(c,w,h,4,k,false,g,7,.66);frost(c,w,h,g,.68)}));
  ['sky','blinds'].forEach((k,i)=>add('ribbon'+i,252,128,(c,w,h,g)=>sashes(c,w,h,4,k,false,g,7)));
  if(winter){
    add('talllit',252,200,(c,w,h,g)=>{sashes(c,w,h,4,'tulle',true,g,7,.66);frost(c,w,h,g,.68)},true);
    add('ribbonlit',252,128,(c,w,h,g)=>sashes(c,w,h,4,'garland',true,g,7),true)
  }
  // The back of an open balcony: a door, a window and what is kept between them.
  for(const i of [0,1])add('balk'+i,200,190,(c,w,h,g)=>{
    const lit=winter&&!i;if(!g){plaster(c,w,h,seed(12+i),i?'#dfe3e8':'#e9e6df',300,.06)}
    const put=(x,y,a,b,n,k)=>{c.save();c.translate(w*x,h*y);c.beginPath();c.rect(0,0,w*a,h*b);c.clip();sashes(c,w*a,h*b,n,k,lit,g,5);c.restore()};
    put(.1,.12,.27,.88,1,'tulle');put(.45,.12,.45,.5,2,i?'sky':'tulle');if(g)return;
    c.fillStyle='#f3f4f2';c.fillRect(w*.115,h*.72,w*.24,h*.28);
    c.fillStyle=i?'#c98b52':'#7fa6b8';c.fillRect(w*.5,h*.72,w*.34,h*.28);c.fillStyle='#0002';for(let k=1;k<4;k++)c.fillRect(w*(.5+k*.085),h*.72,2,h*.28)
  },winter);
  // Ribbed sheet of the balcony rails.
  add('ribs',128,64,(c,w,h)=>{
    c.fillStyle='#fbfbfb';c.fillRect(0,0,w,h);for(let x=0;x<w;x+=16){c.fillStyle='#59636d26';c.fillRect(x,0,5,h);c.fillStyle='#fff';c.fillRect(x+5,0,3,h)}
    c.fillStyle='#4a545e40';c.fillRect(0,0,w,2);c.fillRect(0,h-3,w,3)
  });
  add('rug',110,96,(c,w,h)=>{
    const rnd=seed(4),p=['#c8505f','#f3e6cf','#5f9ab0','#f3e6cf','#e2a74f','#7a5a70','#f3e6cf','#6aa889'];
    for(let y=0,i=0;y<h;i++){const t=5+rnd()*9;c.fillStyle=p[i%8];c.fillRect(0,y,w,t);y+=t}
    c.fillStyle='#fff3';for(let x=0;x<w;x+=4)c.fillRect(x,0,1.5,h);c.fillStyle='#fbf3e0';for(let x=2;x<w;x+=7)c.fillRect(x,h-7,3,7)
  });
  add('plate17',150,218,plateTile('5'));add('plate15',150,218,plateTile('3'));add('plate21',150,218,plateTile('7'));
  // For the house over the car park: numbers by its porches, windows of its stairs.
  for(const n of [2,3,4,5])add('num'+n,56,66,(c,w,h)=>{
    c.fillStyle=css(coal);c.fillRect(0,0,w,h);c.fillStyle='#fdfeff';c.font='bold 72px Arial,Helvetica,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(n,w/2,h*.55)
  });
  add('slit',44,66,(c,w,h,g)=>sashes(c,w,h,1,'sky',false,g,5));if(winter)add('slitlit',44,66,(c,w,h,g)=>sashes(c,w,h,1,'sky',true,g,5),true);
  // The striped mat of the balcony with the geraniums.
  add('mat',120,96,(c,w,h)=>{
    const rnd=seed(8),p=['#b9b3ab','#f1ede4','#c63f52','#8d8f96','#f1ede4','#3aa0b4','#c9c4bc','#3f4450','#e9e2d6','#c63f52','#d9a7b0','#f1ede4','#6d7a5c'];
    for(let x=0,i=0;x<w;i++){const t=3+rnd()*7;c.fillStyle=p[i%13];c.fillRect(x,0,t,h);x+=t}
    c.fillStyle='#0000000f';for(let y=0;y<h;y+=4)c.fillRect(0,y,w,1.5);c.fillStyle='#fbf6ea';for(let x=2;x<w;x+=6)c.fillRect(x,h-6,3,6)
  });
  // Back doors: two leaves with a grid of glass, the stairwell behind: its two paints and a lamp.
  for(const i of [0,1])add('back'+i,230,288,(c,w,h)=>{
    const wood=i?'#b9713f':'#f4f5f2',deep=i?'#8e5129':'#c3cbd0';
    c.fillStyle=wood;c.fillRect(0,0,w,h);
    const pane=(x,y,a,b)=>{
      const s=c.createLinearGradient(0,h*.03,0,h*.68);
      for(const [t,f] of [[0,'#b8a987'],[.3,'#968d7a'],[.47,'#7f7a6c'],[.475,'#2c5652'],[.5,'#4c7f78'],[1,'#2f4b49']])s.addColorStop(t,f);
      c.fillStyle=s;c.fillRect(x,y,a,b);c.save();c.beginPath();c.rect(x,y,a,b);c.clip();
      const l=c.createRadialGradient(w*.5,h*.1,2,w*.5,h*.1,w*.46);l.addColorStop(0,'#fff1c8');l.addColorStop(.12,'#ffdc98c0');l.addColorStop(1,'#ffcf8000');c.fillStyle=l;c.fillRect(0,0,w,h*.7);
      c.fillStyle='#e4f1f82e';c.beginPath();c.moveTo(x+a*.2,y);c.lineTo(x+a*.55,y);c.lineTo(x+a*.2,y+b);c.lineTo(x,y+b);c.lineTo(x,y+b*.6);c.fill();c.restore();c.strokeStyle=deep;c.lineWidth=2.5;c.strokeRect(x,y,a,b)
    };
    pane(w*.06,h*.035,w*.88,h*.105);
    for(const k of [0,1]){
      const x=w*(.055+k*.455),a=w*.435;
      c.fillStyle=deep;c.fillRect(x-2,h*.165,a+4,h*.83);c.fillStyle=wood;c.fillRect(x+1,h*.17,a-2,h*.82);
      for(let r=0;r<3;r++)for(let q=0;q<2;q++)pane(x+a*(.14+q*.38),h*(.205+r*.15),a*.34,h*.135);
      for(const [y,b] of [[.69,.12],[.835,.11]]){c.fillStyle=deep;c.fillRect(x+a*.14,h*y,a*.72,h*b);c.fillStyle=i?'#c9824d':'#ffffff';c.fillRect(x+a*.17,h*(y+.012),a*.66,h*(b-.024))}
    }
    c.fillStyle='#ffd62e';for(const x of [.27,.73]){c.beginPath();c.arc(w*x,h*.42,h*.028,0,7);c.fill()}
  });
  // Signs: enamel, a paw and an arrow. The words are for those who can read.
  const print=(c,x,y,r)=>{c.beginPath();c.ellipse(x,y+r*.35,r*.62,r*.5,0,0,7);c.fill();for(const [a,b] of [[-.72,-.12],[-.27,-.6],[.27,-.6],[.72,-.12]]){c.beginPath();c.ellipse(x+a*r,y+b*r,r*.23,r*.3,a*.4,0,7);c.fill()}};
  const plate=(c,w,h,color)=>{c.fillStyle='#fdfefb';c.fillRect(0,0,w,h);c.strokeStyle=color;c.lineWidth=6;c.strokeRect(7,7,w-14,h-14);c.fillStyle='#8b979d';for(const x of [15,w-15])for(const y of [15,h-15]){c.beginPath();c.arc(x,y,2.5,0,7);c.fill()}};
  const arrow=(c,x,y,r)=>{c.beginPath();c.moveTo(x-r,y-r*.28);c.lineTo(x+r*.15,y-r*.28);c.lineTo(x+r*.15,y-r*.8);c.lineTo(x+r*1.1,y);c.lineTo(x+r*.15,y+r*.8);c.lineTo(x+r*.15,y+r*.28);c.lineTo(x-r,y+r*.28);c.fill()};
  add('glade',380,100,(c,w,h)=>{
    plate(c,w,h,'#4f9f57');c.fillStyle='#f0702f';print(c,54,h*.5,25);
    c.fillStyle='#3a4650';c.font='bold 42px Arial,Helvetica,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('к полянке',w*.485,h*.52);
    c.fillStyle='#4f9f57';arrow(c,w-52,h*.5,25)
  });
  // The way back: a house, a spruce, a paw.
  add('homeward',300,100,(c,w,h)=>{
    plate(c,w,h,'#3f8fb5');c.fillStyle='#f0702f';print(c,150,h*.5,23);
    c.fillStyle='#3f8fb5';arrow(c,w-46,h*.5,22);c.fillStyle='#4d9a58';for(let i=0;i<3;i++){c.beginPath();c.moveTo(88,18+i*15);c.lineTo(72-i*5,44+i*15);c.lineTo(104+i*5,44+i*15);c.fill()}
    c.fillStyle='#8a5a38';c.fillRect(85,74,6,9);c.fillStyle='#e9e6df';c.fillRect(26,42,32,40);c.fillStyle='#d2604c';c.beginPath();c.moveTo(20,44);c.lineTo(42,22);c.lineTo(64,44);c.fill();c.fillStyle='#5b8fae';c.fillRect(36,56,12,26)
  });
  // Pictures from the nursery on a cork board.
  add('board',430,212,(c,w,h)=>{
    c.fillStyle='#a8703f';c.fillRect(0,0,w,h);c.fillStyle='#d9a868';c.fillRect(9,9,w-18,h-18);
    const rnd=seed(21);for(let i=0;i<700;i++){c.fillStyle=i%2?'#b9853f55':'#f0cb9455';c.fillRect(9+rnd()*(w-20),9+rnd()*(h-20),2,2)}
    const e=(x,y,a,b,f,t=0)=>{c.fillStyle=f;c.beginPath();c.ellipse(x,y,a,b,t,0,7);c.fill()};
    const line=(f,k,...p)=>{c.strokeStyle=f;c.lineWidth=k;c.lineCap=c.lineJoin='round';c.beginPath();p.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.stroke()};
    const sheets=[
      // Lili on her orange leash.
      ()=>{c.fillStyle='#9fd58a';c.fillRect(0,54,92,22);line('#ff6a24',2.5,[52,36],[70,22],[88,14]);e(38,44,17,10,'#4b4a52');e(56,31,9,9,'#5d5c66');e(56,23,7,6,'#77757f');e(65,33,5,3.5,'#5d5c66');e(49,33,4,8,'#3e3d45');for(const x of [27,34,43,50])line('#4b4a52',4.5,[x,50],[x,62]);e(19,34,6,6,'#77757f');line('#4b4a52',3,[24,40],[19,35]);e(58,29,1.5,1.5,'#fff');e(69,32,1.8,1.8,'#222')},
      ()=>{c.fillStyle='#bfe6fb';c.fillRect(0,0,92,76);c.fillStyle='#8ccb6c';c.fillRect(0,58,92,18);e(76,14,9,9,'#ffce33');c.fillStyle='#fff1d0';c.fillRect(24,32,38,30);c.fillStyle='#e2574c';c.beginPath();c.moveTo(18,34);c.lineTo(43,12);c.lineTo(68,34);c.fill();c.fillStyle='#59a3d8';c.fillRect(29,39,11,10);c.fillStyle='#9a6236';c.fillRect(46,42,10,20)},
      ()=>{['#ea5b52','#f79b3c','#ffd84a','#6cc067','#4fa3e0','#9a6fd0'].forEach((k,i)=>{c.strokeStyle=k;c.lineWidth=5;c.beginPath();c.arc(46,66,44-i*5,PI,0);c.stroke()});e(12,64,11,6,'#cfe6f3');e(80,64,11,6,'#cfe6f3')},
      ()=>{e(46,48,19,16,'#f39a3e');e(46,27,13,12,'#f39a3e');for(const k of [-1,1]){c.fillStyle='#f39a3e';c.beginPath();c.moveTo(46+k*13,26);c.lineTo(46+k*12,8);c.lineTo(46+k*3,17);c.fill();e(46+k*5,26,2.2,3,'#2f6b3a');line('#7a4a1c',1.4,[46+k*4,33],[46+k*17,31]);line('#7a4a1c',1.4,[46+k*4,34],[46+k*17,37])}e(46,31,2,1.6,'#d9574f');line('#f39a3e',5,[64,54],[76,46],[74,34]);line('#c86f1e',2.5,[34,44],[41,46]);line('#c86f1e',2.5,[34,51],[41,52])},
      ()=>{c.fillStyle='#8ccb6c';c.fillRect(0,62,92,14);[[18,'#ee5f8c'],[46,'#ffcb3d'],[74,'#7f79dc']].forEach(([x,k],i)=>{line('#4d9a4a',3,[x,66],[x,38-i%2*8]);for(let j=0;j<6;j++)e(x+8*Math.cos(j*1.047),32-i%2*8+8*Math.sin(j*1.047),5.5,5.5,k);e(x,32-i%2*8,5,5,i===1?'#d2603c':'#fff0a0');e(x+7,54,7,3,'#5fb058',-.5)})},
      ()=>{if(winter){c.fillStyle='#cfe4f6';c.fillRect(0,0,92,76);c.fillStyle='#fff';c.fillRect(0,60,92,16);e(46,55,16,15,'#fff');e(46,34,11.5,11,'#fff');e(46,18,8.5,8,'#fff');c.fillStyle='#e2574c';c.fillRect(37,8,18,4);c.fillRect(40,1,12,8);e(43,17,1.5,1.5,'#222');e(49,17,1.5,1.5,'#222');line('#f28a2e',3,[46,20],[54,21]);line('#8a5a38',2.5,[35,32],[22,22]);line('#8a5a38',2.5,[57,32],[70,22])}
        else{c.fillStyle='#bfe6fb';c.fillRect(0,0,92,76);c.fillStyle='#8ccb6c';c.fillRect(0,60,92,16);line('#8a5a38',7,[46,64],[46,40]);e(46,28,21,18,'#5fae50');e(32,34,11,10,'#6fbf5c');e(60,33,12,10,'#6fbf5c');for(const [x,y] of [[38,24],[54,22],[46,36],[62,34],[31,36]])e(x,y,3,3,'#e2463e')}},
      ()=>{e(46,34,16,18,'#ea5b72');e(41,27,4,6,'#ffffff90');c.fillStyle='#ea5b72';c.beginPath();c.moveTo(46,50);c.lineTo(41,56);c.lineTo(51,56);c.fill();line('#8a8f98',1.6,[46,56],[43,64],[48,74]);e(16,20,9,10,'#58aee6');line('#8a8f98',1.4,[16,30],[19,46]);e(76,22,9,10,'#ffd34a');line('#8a8f98',1.4,[76,32],[73,48])},
      ()=>{line('#e2574c',4,[24,56],[24,34]);line('#3f8fb5',4,[46,58],[46,24]);line('#ffb52e',4,[68,56],[68,34]);for(const [x,y,k] of [[24,24,'#8a5a38'],[46,14,'#e9b04c'],[68,24,'#5a3d2c']]){e(x,y,8,8,'#ffd9b8');line(k,4,[x-7,y-4],[x,y-9],[x+7,y-4]);e(x-3,y,1.3,1.3,'#333');e(x+3,y,1.3,1.3,'#333')}line('#ffd9b8',3,[24,40],[46,36],[68,40]);for(const x of [24,46,68]){line('#555',3,[x,56],[x-4,70]);line('#555',3,[x,56],[x+4,70])}}
    ];
    sheets.forEach((draw,i)=>{
      c.save();c.translate(17+(i%4)*102,17+(i>>2)*93);c.translate(46,38);c.rotate((rnd()-.5)*.12);c.translate(-46,-38);
      c.fillStyle='#6b431f55';c.fillRect(3,4,92,80);c.fillStyle='#fffdf6';c.fillRect(0,0,92,80);c.save();c.beginPath();c.rect(3,3,86,74);c.clip();draw();c.restore();
      e(46,2,4,4,['#e2463e','#3f8fd0','#4fae5a','#f0b52e'][i%4]);e(45,1,1.4,1.4,'#fffc');c.restore()
    })
  });
  // School over the road: cream walls, dusty red and orange.
  const school=(wall,o={})=>(c,w,h,g)=>{
    if(!g){c.fillStyle=css(wall);c.fillRect(0,0,w,h);c.fillStyle='#7a5b4a2e';c.fillRect(0,0,w,2);c.fillRect(0,0,2,h)}
    const x=w*(o.x||.12),y=h*(o.y||.22),a=w-2*x,b=h*(o.h||.55);c.save();c.translate(x,y);c.beginPath();c.rect(0,0,a,b);c.clip();sashes(c,a,b,o.n||3,o.kind||'sky',!!o.lit,g,5,o.split||0);
    if(winter&&!g&&!o.plain){c.fillStyle='#fff';for(const [p,q] of [[.18,.3],[.5,.5],[.82,.32]])for(let i=0;i<3;i++){c.save();c.translate(a*p,b*q);c.rotate(i*PI/3);c.fillRect(-b*.13,-1.4,b*.26,2.8);c.restore()}}
    c.restore()
  };
  add('sch0',128,112,school(0xfbeccb));add('sch1',128,112,school(0xfbeccb,{kind:'blinds'}));add('schred0',128,112,school(0xb9585c));
  add('schgym',128,160,school(0xfbeccb,{n:2,x:.07,y:.06,h:.88,split:.5,plain:true}));add('schhall',150,130,school(0xb9585c,{n:2,x:.03,y:.05,h:.9,split:.42,plain:true}));
  if(winter){add('schlit',128,112,school(0xfbeccb,{kind:'lamp',lit:true}),true);add('schredlit',128,112,school(0xb9585c,{kind:'tulle',lit:true}),true)}
  add('schdoor',190,120,(c,w,h,g)=>{
    c.fillStyle=g?'#000':'#8e3f45';c.fillRect(0,0,w,h);
    for(let i=0;i<4;i++){const x=w*(.03+i*.243);c.fillStyle=winter?(g?'#d9964a':'#ffd796'):'#6d8798';c.fillRect(x,h*.06,w*.21,h*.94);if(!g){c.fillStyle='#ffffff30';c.fillRect(x+w*.03,h*.06,w*.05,h*.94);c.fillStyle='#8e3f45';c.fillRect(x+w*.1,h*.06,w*.012,h);c.fillRect(x,h*.62,w*.21,h*.04)}}
  },winter);
  add('clock',96,96,(c,w,h)=>{
    c.fillStyle='#b9585c';c.fillRect(0,0,w,h);c.fillStyle='#fffdf4';c.beginPath();c.arc(48,48,42,0,7);c.fill();c.strokeStyle='#5a3a3d';c.lineWidth=5;c.stroke();
    for(let i=0;i<12;i++){c.save();c.translate(48,48);c.rotate(i*PI/6);c.fillStyle='#5a3a3d';c.fillRect(-1.5,-36,3,i%3?5:9);c.restore()}
    c.lineCap='round';c.lineWidth=5;c.beginPath();c.moveTo(48,48);c.lineTo(33,37);c.stroke();c.lineWidth=3.4;c.beginPath();c.moveTo(48,48);c.lineTo(61,22);c.stroke()
  });
  return pack(list,winter)
}

// ---- walls ----
const unit=[[0,0],[1,0],[1,1],[0,1]];
function mason(rects){
  const pos=[],nor=[],uv=[],col=[],idx=[],C=new T.Color();
  // Walls that never see the sun get warmer paint.
  let warmth=0;const warm=k=>{warmth=k};
  // Four corners in a loop. The winding follows the wanted normal.
  function emit(p,n,id,color,t=unit,shade=1){
    const [a,b,c]=p,u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const turn=(u[1]*v[2]-u[2]*v[1])*n[0]+(u[2]*v[0]-u[0]*v[2])*n[1]+(u[0]*v[1]-u[1]*v[0])*n[2];
    const r=rects[id],i=pos.length/3;
    if(!r)throw new Error('no tile '+id);
    C.set(color);C.r*=1+warmth;C.g*=1+warmth*.6;
    p.forEach((q,j)=>{
      const k=typeof shade==='function'?shade(q):shade;
      pos.push(...q);nor.push(...n);uv.push(r[0]+r[2]*t[j][0],r[1]+r[3]*t[j][1]);
      for(const x of [C.r,C.g,C.b])col.push(Math.min(255,Math.round(255*x*k)))
    });
    idx.push(...(turn<0?[i,i+2,i+1,i,i+3,i+2]:[i,i+1,i+2,i,i+2,i+3]))
  }
  // A wall: s runs along it in world units, d is the distance in front of it.
  function wall(axis,sign,at){
    const P=axis==='x'?(s,y,d)=>[at+sign*d,y,s]:(s,y,d)=>[s,y,at+sign*d];
    const n=axis==='x'?[sign,0,0]:[0,0,sign],along=k=>axis==='x'?[0,0,k]:[k,0,0];
    const flip=(axis==='x')===(sign>0);
    // Rain and dust darken the foot of the wall.
    const foot=q=>.8+.2*Math.min(1,q[1]/1.2);
    const face=(corners,d,id,color,area,shade=foot)=>{
      const [a,b,y0,y1]=area||unit;
      emit(corners.map(([s,y])=>P(s,y,d)),n,id,color,area?corners.map(([s,y])=>[flip?(b-s)/(b-a):(s-a)/(b-a),(y-y0)/(y1-y0)]):unit,shade)
    };
    const rect=(a,b,y0,y1,d,id,color,area=[a,b,y0,y1],shade)=>face([[a,y0],[b,y0],[b,y1],[a,y1]],d,id,color,area,shade);
    // The wall around a hole. Trapezoids share corners, so no cracks appear.
    const ring=([a,b,y0,y1],[u,v,w0,w1],d,id,color,area=[a,b,y0,y1])=>{
      const o=[[a,y0],[b,y0],[b,y1],[a,y1]],i=[[u,w0],[v,w0],[v,w1],[u,w1]];
      for(let k=0;k<4;k++){
        const m=(k+1)%4,q=[o[k],o[m],i[m],i[k]];
        if(Math.abs((q[2][0]-q[0][0])*(q[3][1]-q[1][1])-(q[3][0]-q[1][0])*(q[2][1]-q[0][1]))>1e-4)face(q,d,id,color,area)
      }
    };
    const shelf=(a,b,y,d0,d1,up,color,shade=1)=>emit([P(a,y,d0),P(b,y,d0),P(b,y,d1),P(a,y,d1)],[0,up,0],'white',color,unit,shade);
    const cheek=(s,y0,y1,d0,d1,dir,color,shade=1,id='white')=>emit([P(s,y0,d0),P(s,y0,d1),P(s,y1,d1),P(s,y1,d0)],along(dir),id,color,unit,shade);
    const reveal=([u,v,w0,w1],d0,d1,color,floor)=>{
      cheek(u,w0,w1,d0,d1,1,color,.86);cheek(v,w0,w1,d0,d1,-1,color,.8);
      shelf(u,v,w1,d0,d1,-1,color,.66);if(floor)shelf(u,v,w0,d0,d1,1,color,1)
    };
    // A drift leaning on the wall, h0 and h1 high at its two ends.
    const slope=(a,b,h0,h1,low)=>{
      const k=R/Math.hypot(R,h0),l=h0/Math.hypot(R,h0);
      emit([P(a,h0,0),P(b,h1,0),P(b,low,R),P(a,low,R)],[n[0]*l,k,n[2]*l],'white',snow)
    };
    // A bevelled face between two points of the plan, and a slab over four.
    const skew=([s0,d0],[s1,d1],y0,y1,id,color,t=unit,shade=foot)=>{
      const l=Math.hypot(s1-s0,d1-d0),a=(d0-d1)/l,o=(s1-s0)/l;
      emit([P(s0,y0,d0),P(s1,y0,d1),P(s1,y1,d1),P(s0,y1,d0)],axis==='x'?[sign*o,0,a]:[a,0,sign*o],id,color,flip?[t[1],t[0],t[3],t[2]]:t,shade)
    };
    const deck=(plan,y,up,color,shade=1)=>emit(plan.map(([s,d])=>P(s,y,d)),[0,up,0],'white',color,unit,shade);
    return {P,n,face,rect,ring,shelf,cheek,reveal,slope,skew,deck}
  }
  function build(material){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.BufferAttribute(new Uint8Array(col),3,true));
    g.setIndex(pos.length/3>65535?new T.Uint32BufferAttribute(idx,1):new T.Uint16BufferAttribute(idx,1));
    const m=new T.Mesh(g,material);m.receiveShadow=true;return m
  }
  return {emit,wall,build,warm,rects}
}

const half={win:.58,slim:.47};
// One flat window in its panel. frame: '-' none, 'w' white or 'd' dark square.
function windowCell(f,cell,k,color,type,frame,rnd,winter,pick){
  const c=(cell[0]+cell[1])/2,h=half[type],hole=[c-h,c+h,base(k)+.86,base(k)+2.1],[u,v,w0,w1]=hole;
  if(frame==='w'||frame==='d'){
    const e=Math.min(.31,(cell[1]-cell[0])/2-h-.04),r=[u-e,v+e,w0-.31,w1+.31];
    f.ring(cell,r,0,'panel',color);f.ring(r,hole,0,'white',frame==='w'?chalk:slate)
  }else f.ring(cell,hole,0,'panel',color);
  f.reveal(hole,0,-.12,frame==='d'?slate:color===teal?0x8fc0d2:color,k<2);
  const lit=winter&&rnd()<.42;
  // Mostly sky, tulle and blinds; a bright curtain or a flower now and then.
  const i=lit?Math.floor(rnd()*5):rnd()<.8?Math.floor(rnd()*4):4+Math.floor(rnd()*3);
  f.rect(u,v,w0,w1,-.12,pick||(lit?'lit':'win')+i,white);
  sill(f,u,v,w0,k,winter)
}
function kerb(f,a,b,winter,from=0){
  f.shelf(a,b,.03,from,R,1,winter?snow:0xc9c5bc);f.rect(a,b,-.01,.03,R,'white',winter?snow:0xb7b3aa,undefined,1)
}
function sill(f,u,v,y,k,winter,d=0){
  const top=y+(winter?.04:.012),cap=winter?snow:0xf4f6f8;
  f.rect(u-.04,v+.04,y-.04,top,d+.055,'white',cap,undefined,1);
  f.shelf(u-.04,v+.04,y-.04,d,d+.055,-1,0xe9ebee,.6);
  if(k<3)f.shelf(u-.04,v+.04,top,d-.02,d+.055,1,cap,1)
}
function coping(f,a,b,y,winter,depth=.4,d=0){
  const h=winter?.26:.09,c=winter?snow:steel;
  f.rect(a,b,y-.05,y+h,d+.06,'white',c,undefined,1);f.shelf(a,b,y-.05,d-.02,d+.06,-1,c,.6);f.shelf(a,b,y+h,d-depth,d+.06,1,c)
}
// A cellar window with bars.
function vent(f,c,d=.045){
  f.rect(c-.2,c+.2,.42,.76,d,'white',0x3d434b,undefined,1);
  for(let i=-1;i<2;i++)f.rect(c+i*.1-.012,c+i*.1+.012,.42,.76,d+.005,'white',0x8b949b,undefined,1);
  f.rect(c-.23,c+.23,.38,.42,d+.005,'white',0x9ba1a8,undefined,1)
}
// The ground floor is dark on every house of the series. Doors cut through it.
function groundFloor(f,a,b,door,type,rnd,winter,pick){
  let parts=[[a,b]];
  if(door!==undefined){
    const u=Math.max(a,door-1.4),v=Math.min(b,door+1.4);
    if(v>u){f.rect(u,v,2.6,3.9,0,'panel',coal,[a,b,1.4,3.9]);parts=[[a,u],[v,b]].filter(p=>p[1]-p[0]>.05)}
  }
  for(const [u,v] of parts){
    const wide=v-u,c=(u+v)/2;
    f.rect(u,v,0,1.4,.035,'panel',plinth);f.shelf(u,v,1.4,0,.035,1,winter?snow:plinth,1);
    f.cheek(u,0,1.4,0,.035,-1,plinth,.86);f.cheek(v,0,1.4,0,.035,1,plinth,.86);
    if(wide>1.55&&type!=='blank')windowCell(f,[u,v,1.4,3.9],0,coal,pick?'win':'slim','-',rnd,winter,pick);
    else f.rect(u,v,1.4,3.9,0,'panel',coal);
    if(wide>1.2)vent(f,c);
    kerb(f,u,v,winter);
    if(winter)f.slope(u,v,.2+.05*Math.sin(u*2.1),.2+.05*Math.sin(v*2.1),.035)
  }
}
// A column of glazed loggias: three sashes above a rail, dark on lower floors.
function loggia(f,a,b,color,rnd,winter,sides,levels=house.wingLevels){
  const top=seam(levels)+.06,d=-deep;
  for(let k=0;k<levels;k++){
    const y0=base(k)+.94,y1=base(k)+2.14,low=k?base(k-1)+2.14:0,lit=winter&&rnd()<.36;
    f.rect(a,b,low,y0,d,'white',!k?plinth:k<3?slate:rail);
    if(k>2)f.rect(a,b,low+.5,low+.525,d+.004,'white',0x9ea3ad,undefined,1);
    f.rect(a,b,y0,y1,d+.03,'wide'+(lit?'lit':'')+Math.floor(rnd()*rnd()*(lit?2:4)),white,undefined,1);
    f.shelf(a,b,y1,d,d+.03,1,chalk);sill(f,a+.05,b-.05,y0,k,winter,d+.03)
  }
  f.rect(a,b,base(levels-1)+2.14,top,d,'white',rail,undefined,1);
  // A pier or the corner brings its own flank.
  sides.forEach((paint,i)=>{
    if(!paint)return;
    const s=i?b:a,dir=i?-1:1,k=i?.8:.86;
    f.cheek(s,0,3.9,d,0,dir,coal,k);f.cheek(s,3.9,top,d,0,dir,paint,k);f.cheek(s,top,tops.wing,-1.05,0,dir,paint,k)
  });
  kerb(f,a,b,winter,d);
  lid(f,a,b,color,winter,levels)
}
// A flat lid closes a stack of loggias; the wall above it steps back.
function lid(f,a,b,color,winter,levels=house.wingLevels){
  const y=seam(levels)+.06,back=-1.05;
  f.shelf(a,b,y,-deep,.13,-1,rail,.62);f.rect(a,b,y,y+.17,.13,'white',winter?snow:rail,undefined,1);f.shelf(a,b,y+.17,back,.13,1,winter?snow:steel);
  f.rect(a,b,y+.17,tops.wing,back,'panel',color);coping(f,a,b,tops.wing,winter,.3,back)
}
function parapet(f,a,b,color,winter,levels,top){
  f.rect(a,b,seam(levels),top,0,'panel',color);coping(f,a,b,top,winter)
}

// Small windows of the stairs. A digit k means a dark insert above window k.
const inserts={4:['61','54'],5:['652','54'],6:['53','642'],2:['641','52'],1:['53','61']};
function tower(f,a,b,e,winter,rnd){
  const mid=(a+b)/2,high=tops.tower,w=.35,from=2.84;
  // On the wall seen by a visitor the left column comes first.
  [[mid,b],[a,mid]].forEach(([u,v],side)=>{
    const c=(u+v)/2+(side?.1:-.04),runs=[],dark=inserts[e.id][side];
    let joined=false;
    for(let k=1;k<house.wingLevels;k++){
      const y=base(k)+1.12,on=dark.includes(k),lit=winter&&rnd()<.55,end=y+(on?house.floor:.52);
      f.rect(c-w,c+w,y,y+.56,-.1,lit?'panelit0':'pane0',white);
      f.rect(c-w-.04,c+w+.04,y-.05,y+(winter?.03:.005),.05,'white',winter?snow:0xeef0f3,undefined,1);
      if(on){f.rect(c-w,c+w,y+.56,y+house.floor,-.05,'white',slate,undefined,1);f.shelf(c-w,c+w,y+.56,-.1,-.05,-1,slate,.6)}
      if(joined)runs[runs.length-1][1]=end;else runs.push([y,end]);
      joined=on
    }
    for(const [y0,y1] of runs)f.reveal([c-w,c+w,y0,y1],0,-.1,0xe6e9ee,false);
    for(let k=0;k<=house.wingLevels;k++){
      const y0=k?seam(k):from,y1=k===house.wingLevels?22.2:seam(k+1),cell=[u,v,y0,y1];
      // Cut the runs of glass out of each panel; a panel meets one run at most twice.
      let y=y0;
      for(const [r0,r1] of runs){
        const p=Math.max(y0,r0),q=Math.min(y1,r1);if(q<=p)continue;
        const next=runs.find(r=>r[0]>r1&&r[0]<y1),end=next?(r1+next[0])/2:y1;
        f.ring([u,v,y,end],[c-w,c+w,p,q],0,'panel',chalk,cell);y=end
      }
      if(y<y1-1e-6)f.rect(u,v,y,y1,0,'panel',chalk,cell)
    }
    f.rect(u,v,22.2,high,0,'panel',chalk)
  });
  for(const [s,dir] of [[a,-1],[b,1]]){
    f.cheek(s,from,high,-R,0,dir,chalk,.9);f.cheek(s,tops.wing-.4,high,-4,-R,dir,chalk,.92);f.cheek(s,0,from,-R,0,dir,coal,.88)
  }
  coping(f,a,b,high,winter,4)
}
// The dark wall under the stairs carries the number. l is how far it runs.
function numberWall(f,e,l){
  const c=e.side==='x'?e.z:e.x,a=c-l,b=c-1.4,m=l>4?c-3.05:c-2.45;
  // A hair in front of the facade, whose panels run on behind it.
  f.rect(a,b,0,.35,.004,'white',plinth,undefined,.92);f.rect(a,b,.35,1.2,.004,'white',coal,undefined,q=>q[1]>1?1:.92);f.rect(a,b,1.2,2.84,.004,'white',coal,undefined,1);
  f.rect(m-.33,m+.33,1.62,2.38,.015,'big'+e.id,white,undefined,1);
  if(l>4)f.rect(c-2.28,c-1.8,1.38,1.78,.02,'notes',white,undefined,1)
}

// ---- what a child can walk up to ----
function heart(g,color,x,y,z,size){
  const s=new T.Shape();s.moveTo(0,-.5);s.bezierCurveTo(-.32,-.2,-.56,0,-.5,.26);s.bezierCurveTo(-.44,.52,-.1,.52,0,.22);
  s.bezierCurveTo(.1,.52,.44,.52,.5,.26);s.bezierCurveTo(.56,0,.32,-.2,0,-.5);
  const m=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.12,bevelEnabled:true,bevelThickness:.06,bevelSize:.05,bevelSegments:2,curveSegments:7}),new T.MeshLambertMaterial({color}));
  m.scale.setScalar(size);m.position.set(x,y,z);g.add(m);return m
}
function paw(g,color,x,y,z,s){
  ball(g,color,x,y-.12*s,z,.2*s,.16*s,.03);
  for(const [a,b,r] of [[-.25,.09,.08],[-.09,.22,.09],[.09,.22,.09],[.25,.09,.08]])ball(g,color,x+a*s,y+b*s,z,r*s,r*1.25*s,.026)
}
function icicles(g,x0,x1,y,z,n,rnd){
  for(let i=0;i<n;i++){
    const h=.07+rnd()*.16;cyl(g,0xdff1fb,x0+(x1-x0)*(i+.2+rnd()*.6)/n,y-h/2,z,.018+h*.05,.002,h,5)
  }
}
// Local axes: x to the right along the wall, z towards the yard, 0 at the block.
// The real lobby juts out by two metres. Here only the canopy does, high enough
// to walk under; the glazed front stands in a niche of the wall block.
function porch(root,e,f,winter,rnd,l){
  const s=e.side==='x',mine=e.id===homeId,g=group(root,e.x,0,e.z,s?PI/2:PI);
  const at=x=>s?e.z-x:e.x-x,back=-R-.5,frame=0x4b515a,wall=coal;
  for(const k of [-1.46,1.42])box(g,wall,k,1.32,(back+.26)/2,.18,2.64,.26-back);
  box(g,0xe6e9ec,0,2.6,(back+.2)/2,2.76,.06,.2-back);
  box(g,0xa9aaae,0,.03,back/2+.13,2.76,.06,-back+.26);
  if(!mine)box(g,0x5d646b,0,.066,-.34,1,.016,.5);
  // Aluminium front: two side lights, a door and a transom.
  // Behind our own door there is a room: its leaf, the glass and the mat are in door-parts.js.
  // One looks in through real openings: only the bars are left, the gleam on the glass is in `glow`.
  if(mine){for(const k of [-1,1])box(g,frame,k*1.35,1.31,back-.02,.06,2.56,.09);for(const k of [-1,1]){box(g,frame,k*.92,.17,back-.02,.9,.27,.07);box(g,frame,k*.43,2.35,back-.03,.05,.44,.06)}for(const [y,h] of [[2.13,.08],[2.57,.05]])box(g,frame,0,y,back-.03,2.76,h,.08)}
  else box(g,frame,0,1.31,back-.04,2.76,2.56,.06);
  // Every other one is built the other way round.
  const turned=e.id%2?-1:1,pane=(a,b,y0,y1,d=0)=>f.rect(at(b),at(a),y0,y1,-R-.49+d,'lobby',white,[at(1.36*turned),at(-1.36*turned),.12,2.62],1);
  if(!mine){pane(-1.32,-.62,.3,2.1);pane(.62,1.32,.3,2.1);pane(-1.32,-.46,2.2,2.52);pane(-.4,.4,2.2,2.52);pane(.46,1.32,2.2,2.52);pane(-.43,.43,.42,2.03,.045)}
  for(const k of [-1,1]){
    box(g,frame,k*.485,1.11,back+.03,.11,2.1,.07);
    for(const y of [.98])box(g,frame,k*.97,y,back+.012,.74,.07,.04)
  }
  box(g,frame,0,2.09,back+.03,1.08,.13,.07);if(!mine){box(g,frame,0,.24,back+.03,.88,.36,.07);box(g,0x737b84,0,.24,back+.068,.74,.22,.008)}
  box(g,0x3a4048,0,2.16,back+.04,.34,.07,.1);
  if(!mine){rod(g,0xdfe4e7,[.36,.82,back+.13],[.36,1.52,back+.13],.018);for(const y of [.9,1.44])rod(g,0xdfe4e7,[.36,y,back+.05],[.36,y,back+.13],.011)}
  // Yellow dots keep people from walking into the glass.
  for(const [x,d] of [[0,.062],[-.97,.02],[.97,.02]])if(x||!mine){const m=cyl(g,0xffd62e,x,1.5,back+d,.085,.085,.012,16);m.rotation.x=PI/2}
  // Entry phone on the pier.
  box(g,0xc3cace,1.317,1.32,-.25,.03,.33,.19);box(g,0x35404a,1.299,1.42,-.25,.01,.06,.11);
  for(let i=0;i<9;i++)box(g,0xf4f6f6,1.299,1.345-Math.floor(i/3)*.045,-.25+(i%3-1)*.045,.01,.028,.028);
  // Flat white canopy with a dark metal edge.
  const w=3.5,front=1.2,y=2.86;
  box(g,0xfafbfc,0,y,(front-R)/2,w,.42,front+R,.02);
  for(const k of [-.58,.58])box(g,0xc9ced3,k,y,front+.001,.012,.4,.006);
  box(g,steel,0,y+.225,(front-R)/2+.02,w+.08,.035,front+R+.05);
  cyl(g,0xf4f1e6,0,2.64,.5,.17,.17,.05,16);
  f.emit([[-.13,.37],[.13,.37],[.13,.63],[-.13,.63]].map(([x,z])=>s?[e.x+z,2.613,e.z-x]:[e.x-x,2.613,e.z-z]),[0,-1,0],'bulb',white);
  // Lower lid over the wall with the number, and the ramp with its rails.
  const x0=1.75,x1=l+.04,cx=(x0+x1)/2,len=x1-x0;
  box(g,0xb4b9c0,cx,2.78,.14,len,.13,.32);box(g,steel,cx,2.86,.15,len+.03,.035,.36);
  if(l>4){
    const c=(1.55+4.9)/2,dark=0x5a626b;
    const ramp=box(g,0xb3b2b0,c,.035,.16,3.3,.09,.28);ramp.rotation.z=-.02;
    if(winter)box(g,snow,c,.09,.16,3.3,.06,.26,.025).rotation.z=-.02;
    for(const h of [.5,.86])rod(g,dark,[1.58,h,.29],[4.88,h-.03,.29],.022);
    for(let i=0;i<=11;i++)box(g,dark,1.58+i*.3,.43,.29,i%11?.016:.035,.86,i%11?.016:.035)
  }
  if(winter){
    box(g,snow,0,3.17,(front-R)/2+.02,w+.04,.18,front+R+.02,.08);box(g,snow,cx,2.93,.13,len,.12,.34,.05);
    icicles(g,-w/2+.1,w/2-.1,2.66,front-.01,7,rnd)
  }
  if(!mine)return;
  // Lili's own door: a small heart by the number, two lanterns. The wreath hangs on the leaf.
  heart(g,0xf4626c,3.78,2.03,.0,.44);paw(g,0xfff6e6,3.78,2.06,.075,.42);
  for(const k of [-1.46,1.42]){
    box(g,0x3d454d,k,2.1,.29,.07,.05,.08);box(g,0xffe2a0,k,1.95,.33,.12,.2,.1,.03);box(g,0x3d454d,k,2.07,.33,.16,.035,.13,.01);box(g,0x3d454d,k,1.84,.33,.14,.025,.12)
  }
}

// Winter watches the yard from the window above the door. He is a mesh of his
// own, so that the window may stand empty while he is out for a walk.
function catOnSill(root,sitter,winter){
  const at=[home.x-R,base(1)+.8,home.z,PI/2],g=group(root,...at);
  box(g,0xfbfaf4,0,-.02,-.02,1.92,.06,.4,.02);
  for(const x of [-.87,.87])box(g,0xfbfaf4,x,.67,-.05,.09,1.36,.1,.02);
  box(g,0xfbfaf4,0,1.33,-.05,1.83,.09,.1,.02);
  if(winter)box(g,snow,0,.025,.11,1.88,.07,.13,.03);
  const cream=0xf8ead2,buff=0xe3cba9,seal=0x5f463c,cat=group(group(sitter,...at),-.26,.01,-.17,.16);cat.scale.setScalar(1.22);
  ball(cat,cream,0,.19,-.02,.17,.2,.16);ball(cat,buff,0,.15,-.08,.165,.15,.13);
  ball(cat,cream,0,.32,.02,.115,.15,.105);ball(cat,0xfff8ea,0,.27,.075,.082,.13,.06);
  for(const k of [-1,1]){
    cyl(cat,cream,k*.055,.11,.105,.035,.03,.2,8);ball(cat,seal,k*.057,.025,.125,.042,.028,.055);
    ball(cat,buff,k*.125,.08,.02,.07,.08,.1);
    const ear=cyl(cat,seal,k*.088,.615,.02,.006,.055,.13,6);ear.rotation.z=-k*.3;ear.scale.z*=.6;
    ball(cat,0x2c2430,k*.052,.507,.117,.037,.034,.017);ball(cat,0x5fbdf6,k*.052,.507,.123,.031,.03,.016);
    ball(cat,0x16202c,k*.05,.508,.135,.011,.021,.007);ball(cat,white,k*.05-.012,.52,.139,.008);
    ball(cat,0x7d6052,k*.024,.448,.133,.031,.024,.025)
  }
  ball(cat,cream,0,.5,.02,.13,.115,.108);ball(cat,seal,0,.478,.088,.075,.07,.042);ball(cat,seal,0,.535,.092,.03,.05,.03);
  ball(cat,0x33252a,0,.468,.156,.014,.01,.01);
  let from=[.13,.05,.05];
  for(let i=1;i<7;i++){const to=[.13+.04*i,.03,.05+.015*Math.sin(i)];rod(cat,seal,from,to,.024);ball(cat,seal,...to,.025);from=to}
  // Red geranium.
  const pot=group(g,.5,.01,-.13);
  cyl(pot,0xc9683f,0,.11,0,.125,.09,.2,14);cyl(pot,0xdd7c4f,0,.205,0,.138,.138,.04,14);
  for(let i=0;i<9;i++){
    const a=i*2.4,r=.07+.1*(i%3)/2;
    ball(pot,[0x4c9348,0x66ad52,0x3b7f45][i%3],r*Math.cos(a),.27+.028*(i%5),r*Math.sin(a)*.7,.075,.035,.06).rotation.z=Math.cos(a)*-.4
  }
  [[-.12,.47,.02],[.05,.56,.03],[.17,.44,.02],[-.01,.42,.09]].forEach(([x,y,z],j)=>{
    rod(pot,0x5b9a4b,[0,.25,0],[x,y,z],.009);
    for(let i=0;i<5;i++){const a=i*1.57;ball(pot,(i+j)%3?0xe8323d:0xff5a55,x+(i?.05*Math.cos(a):0),y+(i?.042*Math.sin(a):0),z+.025,.04)}
  })
}

function shell(g,color,inside,x,y,z,r,rise,depth,arc=PI){
  const geo=new T.CylinderGeometry(1,1,1,16,1,true,PI/2-arc/2+PI/2,arc);
  if(inside){const n=geo.attributes.normal,i=geo.index;for(let k=0;k<n.count;k++)n.setXYZ(k,-n.getX(k),-n.getY(k),-n.getZ(k));for(let k=0;k<i.count;k+=3){const a=i.getX(k);i.setX(k,i.getX(k+1));i.setX(k+1,a)}}
  const m=new T.Mesh(geo,new T.MeshLambertMaterial({color}));
  // The axis of the vault points away from the wall.
  m.rotation.x=PI/2;m.scale.set(r,depth,rise);m.position.set(x,y,z);g.add(m);return m
}
function waterMachine(root,f,winter,rnd){
  const g=group(root,water.x,0,water.z,PI),q=group(g,0,-.1),body=0xfcfcf9,side=0xe3e7e5;
  q.scale.set(1.15,1.15,1);
  box(q,body,0,1.13,.05,.5,1.14,.1,.03);
  box(q,body,0,1.47,.15,.54,.48,.29,.05);box(q,body,0,.67,.15,.54,.22,.29,.05);
  for(const k of [-1,1])box(q,side,k*.235,1.05,.09,.055,.7,.12,.02);
  box(q,0x3f4851,-.273,1.5,.15,.012,.15,.05);cyl(q,0xaeb8bd,0,1.21,.17,.026,.02,.07,10);
  for(let i=0;i<10;i++)box(q,0x9aa6ab,(i%5-2)*.085,.783,.12+.08*Math.floor(i/5),.045,.008,.02);
  f.rect(water.x-.25,water.x+.25,1.345,1.835,.3,'tap',white,undefined,1);
  f.rect(water.x-.25,water.x+.25,.58,.76,.3,'water',white,undefined,1);
  // Cable: down the joint, then through a grey pipe.
  rod(g,0xd6d8d6,[.33,3.9,.01],[.33,.62,.01],.008);rod(g,0x59636b,[.33,.62,.02],[.3,0,.03],.02);box(g,0xdfe3e2,.33,.64,.025,.08,.09,.05,.01);
  // Brown arched polycarbonate on two curved brackets.
  const y=2.08,r=.86,rise=.7,depth=.92;
  shell(g,0x5e3529,false,0,y,depth/2,r,rise,depth);shell(g,0x8c4f3a,true,0,y,depth/2,r-.016,rise-.016,depth);
  const arch=(t,z,k=1)=>[r*k*Math.cos(t),y+rise*k*Math.sin(t),z];
  for(const z of [.03,depth])for(let i=0;i<14;i++)rod(g,0x7d8589,arch(PI*i/14,z),arch(PI*(i+1)/14,z),.017);
  for(const t of [PI*.32,PI*.68])rod(g,0x7d8589,arch(t,.03,.975),arch(t,depth,.975),.012);
  for(const k of [-1,1]){
    rod(g,0x7d8589,[k*r,y,.03],[k*r,y,depth],.016);
    let from=[k*r,y-.42,.02];rod(g,0x7d8589,[k*r,y,.02],from,.016);
    for(let i=1;i<6;i++){const t=i*PI/10,to=[k*r,y-.42+.4*Math.sin(t),.02+(depth-.1)*(1-Math.cos(t))];rod(g,0x7d8589,from,to,.014);from=to}
  }
  if(winter){
    shell(g,snow,false,0,y+.03,depth/2+.01,r+.02,rise+.1,depth+.05,PI*.72);
    shell(g,0xdce8f2,true,0,y+.028,depth/2+.01,r+.012,rise+.035,depth+.05,PI*.72);
    for(let i=0;i<9;i++){const t=PI*(.15+.7*i/8);rod(g,snow,[(r+.01)*Math.cos(t),y+(rise+.05)*Math.sin(t),depth+.01],[(r+.01)*Math.cos(t+.3),y+(rise+.05)*Math.sin(t+.3),depth+.01],.036)}
    box(g,snow,0,1.88,.15,.58,.06,.27,.024);for(const t of [.12,.34,.56,2.5,2.72,2.96]){const [a,b,z]=arch(t,depth),h=.08+rnd()*.12;cyl(g,0xdff1fb,a,b-h/2,z,.022,.002,h,5)}
  }
}
function numberPlate(root,f){
  const g=group(root,plate.x,plate.y,plate.z,PI);
  box(g,0xfdfefc,0,0,-.01,.74,1.06,.08,.012);
  f.rect(plate.x-.35,plate.x+.35,plate.y-.51,plate.y+.51,.036,'plate',white,undefined,1);
  // The little lamp under the plate.
  box(g,0x4a5056,0,-.62,.03,.05,.14,.1);box(g,0xf7f7f2,0,-.71,.08,.15,.1,.16,.03)
}

// A hipped roof: each slope with its own normal, seams run down the slope.
function hip(g,color,w,d,y,h,seams){
  const pos=[],nor=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),r=(d-w)/2;
  const L=[-w/2,y,-d/2],M=[w/2,y,-d/2],N=[w/2,y,d/2],O=[-w/2,y,d/2],P=[0,y+h,-r],Q=[0,y+h,r];
  for(const t of [[L,P,M],[N,Q,O],[M,P,Q],[M,Q,N],[O,Q,P],[O,P,L]]){
    a.fromArray(t[0]);b.fromArray(t[1]).sub(a);c.fromArray(t[2]).sub(a);b.cross(c).normalize();
    for(const p of t){pos.push(...p);nor.push(b.x,b.y,b.z)}
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
  g.add(new T.Mesh(geo,new T.MeshLambertMaterial({color})));
  if(!seams)return;
  const seamAt=(p,q)=>{
    const v=new T.Vector3(...q).sub(new T.Vector3(...p)),m=box(g,seams,(p[0]+q[0])/2,(p[1]+q[1])/2+.012,(p[2]+q[2])/2,.035,.035,v.length());
    m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),v.normalize())
  };
  for(let z=-d/2+.42;z<d/2-.2;z+=.44){
    const k=Math.min(1,(d/2-Math.abs(z))/(w/2));
    for(const s of [-1,1])seamAt([s*w/2,y,z],[s*w/2*(1-k),y+h*k,z])
  }
  for(let x=-w/2+.42;x<w/2-.2;x+=.44){
    const k=(w/2-Math.abs(x))/(w/2);
    for(const s of [-1,1])seamAt([x,y,s*d/2],[x,y+h*k,s*(d/2-k*w/2)])
  }
  for(const [p,q] of [[L,P],[M,P],[N,Q],[O,Q],[P,Q]])rod(g,seams,p,q,.032)
}
function booth(root,winter,rnd){
  const {x0,x1,z0,z1}=substation,g=group(root,(x0+x1)/2,0,(z0+z1)/2),w=x1-x0,d=z1-z0;
  const wall=0xc9c7c1,metal=0x7f97a3,deep=0x64798a,roof=0x5a6b80;
  box(g,0xa9a7a2,0,.16,0,w,.32,d);box(g,wall,0,1.5,0,w-.08,2.5,d-.08);
  // Plaster joints of the smooth walls.
  for(const s of [-1,1]){box(g,0xb5b2ab,0,1.42,s*(d/2-.038),.03,2.2,.01);for(const k of [-1,1])box(g,0xb5b2ab,s*(w/2-.038),1.42,k*1.27,.01,2.2,.03)}
  // Wide eaves with a dark fascia over a shaded soffit.
  const W=w+1,D=d+1;
  box(g,0x7d8793,0,2.7,0,W-.06,.05,D-.06);
  for(const s of [-1,1]){box(g,0x46515f,s*W/2,2.77,0,.07,.2,D+.07);box(g,0x46515f,0,2.77,s*D/2,W+.07,.2,.07)}
  hip(g,winter?snow:roof,W+.06,D+.06,2.87+(winter?.1:0),1.35,winter?0:0x74859a);
  if(winter){
    for(const s of [-1,1]){box(g,snow,s*(W/2-.02),2.93,0,.2,.2,D+.1,.08);box(g,snow,0,2.93,s*(D/2-.02),W+.1,.2,.2,.08)}
    icicles(group(g,-W/2,0,0,-PI/2),-2.6,2.6,2.68,0,9,rnd);icicles(group(g,0,0,-D/2,PI),-2,2,2.68,0,7,rnd)
  }
  const gate=(x,z,ry,wide,sign)=>{
    const q=group(g,x,0,z,ry),leaf=wide>1.2?[-1,1]:[0],lw=wide/leaf.length;
    box(q,0x55656f,0,1.2,-.01,wide+.14,2.02,.05);
    for(const k of leaf){
      const c=k*lw/2;box(q,metal,c,1.2,.012,lw-.04,1.9,.05,.012);
      for(const y of [.66,1.72])for(let i=0;i<5;i++){const s=box(q,i%2?deep:0x90a8b3,c,y-.14+i*.07,.042,lw*.62,.05,.025);s.rotation.x=.5}
      for(const y of [.45,1.95])cyl(q,0x4c5a63,c+(k||1)*(lw/2-.02),y,.035,.02,.02,.12,8)
    }
    box(q,0x3e4a53,leaf.length>1?.09:-lw/2+.12,1.2,.05,.035,.16,.035,.01);
    if(sign){
      // Yellow triangle with a lightning bolt.
      const t=cyl(q,0x2f3338,leaf[0]*lw/2,1.31,.042,.17,.17,.012,3);t.rotation.x=PI/2;
      const u=cyl(q,0xffc93a,leaf[0]*lw/2,1.31,.047,.14,.14,.012,3);u.rotation.x=PI/2;
      rod(q,0x2f3338,[leaf[0]*lw/2+.02,1.36,.056],[leaf[0]*lw/2-.022,1.295,.056],.008);rod(q,0x2f3338,[leaf[0]*lw/2-.022,1.3,.056],[leaf[0]*lw/2+.024,1.3,.056],.008);rod(q,0x2f3338,[leaf[0]*lw/2+.022,1.305,.056],[leaf[0]*lw/2-.016,1.235,.056],.008)
    }
  };
  gate(-w/2+.045,-1.85,-PI/2,1.9,true);gate(-w/2+.045,1.85,-PI/2,1.9,true);gate(0,d/2-.045,0,1.9,true);
  // Vents, the green pipe on the corner and a bulkhead lamp.
  for(const z of [-2.4,0,2.4]){
    box(g,0x55656f,w/2-.05,1.9,z,.03,.56,.86);for(let i=0;i<6;i++){const s=box(g,i%2?metal:0x9db2bc,w/2-.036,1.68+i*.088,z,.03,.055,.8);s.rotation.z=-.5}
  }
  rod(g,0x3f9a5c,[-w/2+.12,0,-d/2-.02],[-w/2+.12,1.15,-d/2-.02],.035);rod(g,0xb9c0c0,[-w/2+.12,1.15,-d/2-.02],[-w/2+.12,2.68,-d/2-.02],.014);
  box(g,0x3f9a5c,-w/2+.12,.95,-d/2-.05,.12,.09,.1,.02);
  box(g,0x4d5660,-w/2+.02,2.3,0,.06,.1,.12);ball(g,0xfff0c4,-w/2+.0,2.26,0,.05,.075,.07);
  return bake(g)
}

// ---- our house ----
function build17(m,ghost,solid,winter){
  const {long,short,corner}=house,rnd=seed(1717),n8=house.wingLevels,n10=house.levels;
  const f=m.wall('x',1,long.x1-R),t=m.wall('x',1,long.x1),q=m.wall('z',-1,short.z0+R),p=m.wall('z',-1,short.z0),hidden=ghost.wall('z',-1,short.z0);
  const along=e=>e.side==='x'?e.z:e.x;
  const near=(a,b,side)=>{const e=entrances.find(e=>e.side===side&&along(e)+1.4>a+.05&&along(e)-1.4<b-.05);return e&&along(e)};
  // [from, to, paint, kind, frames from the 8th floor down to the 2nd]
  const row=(face,side,cols,levels,top)=>cols.forEach(([a,b,color,type,frames='---------'],i)=>{
    if(type==='log'){
      const paint=j=>cols[j]&&!['strip','log'].includes(cols[j][3])&&Math.abs(j>i?cols[j][0]-b:cols[j][1]-a)<.01?cols[j][2]:0;
      loggia(face,a,b,color,rnd,winter,[paint(i-1),paint(i+1)]);return
    }
    if(type==='strip'){
      // A narrow pier between two stacks of loggias. The lid runs on above it.
      const y=seam(n8)+.06;
      face.rect(a,b,0,3.9,-.1,'white',coal);face.rect(a,b,3.9,y,-.1,'white',color);
      for(const [s,dir] of [[a,-1],[b,1]]){face.cheek(s,0,3.9,-deep,-.1,dir,coal,.86);face.cheek(s,3.9,y,-deep,-.1,dir,color,.86)}
      kerb(face,a,b,winter,-.1);lid(face,a,b,color,winter);return
    }
    const door=near(a,b,side);
    // The passage opens here. The dice still roll, so all other windows stay.
    groundFloor(face===p?hidden:face,a,b,door,frames==='number'?'blank':type,rnd,winter);
    for(let k=1;k<levels;k++){
      const cell=[a,b,seam(k),seam(k+1)];
      if(k===1&&side==='x'&&door===home.z&&home.z>a&&home.z<b)winterRoom(face,a,b,color,winter);
      else if(type==='blank')face.rect(...cell,0,'panel',color);
      else windowCell(face,cell,k,color,type,frames[levels-1-k],rnd,winter)
    }
    parapet(face,a,b,color,winter,levels,top)
  });
  // Long wing from the gable to the corner. Paint changes between two stacks
  // of loggias; frames differ from entrance to entrance.
  row(f,'x',[
    [-17.5,-15.4,teal,'win','-w--d--'],
    [-11.8,-9,teal,'win','--w-d--'],[-9,-7.1,teal,'win','d--w--w'],[-7.1,-5.7,teal,'log'],[-5.7,-5.45,teal,'strip'],
    [-5.45,-4.05,ash,'log'],[-4.05,-2.1,ash,'win','--wd--w'],[-2.1,-.1,ash,'win','-d--w--'],
    [3.5,5.7,ash,'win','w--d---'],[5.7,8,ash,'win','-d--wd-'],[8,9.7,ash,'log'],[9.7,10,teal,'strip'],
    [10,11.7,teal,'log'],[11.7,14.1,teal,'win','--w-d--'],[14.1,16.5,teal,'win','-d---w-'],
    [20.1,22.1,teal,'win','---d--w'],[22.1,24,teal,'win','-dw--w-'],[24,corner.z0,teal,'log']
  ],n8,tops.wing);
  row(q,'z',[
    [corner.x1,-6.7,teal,'win','-d--w--'],
    [-3.1,-.3,teal,'win','w--d-w-'],[-.3,1,teal,'log'],[1,1.25,teal,'strip'],[1.25,2.5,ash,'log'],[2.5,4.2,ash,'slim','-w--d--'],
    [7.8,10.6,ash,'win','-d--w--'],[10.6,12.5,ash,'win','w---d-w'],[12.5,13.8,ash,'log'],[13.8,14.05,teal,'strip'],[14.05,15.35,teal,'log'],[15.35,short.x1,teal,'win','-w-d---']
  ],n8,tops.wing);
  // The white corner is two floors higher and stands out like the towers.
  row(t,'x',[[corner.z0,27.2,chalk,'slim','number'],[27.2,29.2,chalk,'slim'],[29.2,short.z0,chalk,'blank']],n10,tops.corner);
  row(p,'z',[[long.x1,-10.5,chalk,'blank'],[-10.5,corner.x1,chalk,'slim']],n10,tops.corner);
  t.cheek(corner.z0,0,3.9,-R-deep,0,-1,coal,.86);t.cheek(corner.z0,3.9,tops.wing,-1.05-R,0,-1,chalk,.9);t.cheek(corner.z0,tops.wing-.4,tops.corner,long.x0-long.x1,0,-1,chalk,.92);
  p.cheek(corner.x1,0,3.9,-R,0,1,coal,.86);p.cheek(corner.x1,3.9,tops.corner,-R,0,1,chalk,.9);p.cheek(corner.x1,tops.wing-.4,tops.corner,short.z0-short.z1,-R,1,chalk,.92);
  for(const e of entrances){
    const wall=e.side==='x'?t:p,c=along(e),l=e.id===3?c-corner.z0-.05:5;
    if(l===5)tower(wall,c-5,c-1.4,e,winter,rnd);
    numberWall(wall,e,l);porch(solid,e,{...wall,emit:m.emit},winter,rnd,l)
  }
  // End wall by the water machine: blank panels, paler than the yard side.
  const gable=m.wall('z',-1,long.z0),tone=seed(31);
  for(const [a,b,d] of [[long.x0,-19.3,-.045],[-19.3,-16.2,0],[-16.2,-13.3,0],[-13.3,long.x1-R,-.045]]){
    gable.rect(a,b,0,1.4,d,'rough',0x90919b);
    for(let k=0;k<=n8;k++){
      const c=new T.Color(k?aqua:0xa8a8b4).multiplyScalar(.96+.06*tone());gable.rect(a,b,seam(k),k===n8?tops.wing:seam(k+1),d-(d?0:.02),'panel',c)
    }
    coping(gable,a,b,tops.wing,winter)
  }
  for(const [x,dir] of [[-19.3,-1],[-13.3,1]]){gable.cheek(x,0,1.4,-.045,0,dir,0x90919b,.8);gable.cheek(x,1.4,tops.wing,-.045,-.02,dir,0xa8a8b4,.8)}
  // The recessed edges need an inner flank, or one looks through the corner.
  for(const [x,dir] of [[long.x0,1],[long.x1-R,-1]]){gable.cheek(x,0,3.9,-.05,0,dir,coal,.8);gable.cheek(x,3.9,tops.wing,-.05,0,dir,teal,.8)}
  gable.shelf(-19.3,-13.3,1.4,-.02,0,1,winter?snow:0xa8a8b4);
  waterMachine(solid,gable,winter,rnd);numberPlate(solid,gable);
  // The other end wall. The path to the hill runs along it: windows below and in one stack beside
  // the big picture, which is in hill.js, blank panels above it.
  const end=m.wall('x',1,short.x1),dice=seed(1799),cuts=[short.z0+R,34.4,37.2,short.z1];
  for(let i=0;i<3;i++){
    const a=cuts[i],b=cuts[i+1];groundFloor(end,a,b,undefined,'win',dice,winter,['win5','win4','win6'][i]);
    for(let k=1;k<n8;k++){
      const cell=[a,b,seam(k),k===n8-1?tops.wing:seam(k+1)];
      if(i===2)windowCell(end,cell,k,k%3===1?ash:teal,'win','-w--d-w-'[k],dice,winter);
      else end.rect(...cell,0,'panel',new T.Color(i===1&&k>4||i===0&&k===6?ash:teal).multiplyScalar(.96+.06*dice()))
    }
  }
  coping(end,short.z0+R,short.z1,tops.wing,winter);
  const roof=winter?0xeef4fa:0x8d979c;
  const flat=(x0,x1,z0,z1,y)=>m.emit([[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],[0,1,0],'white',roof);
  flat(long.x0,long.x1-R,long.z0,corner.z0,tops.wing-.2);flat(corner.x1,short.x1,short.z0+R,short.z1,tops.wing-.2);flat(long.x0,corner.x1,corner.z0,long.z1,tops.corner-.2)
}
function winterRoom(f,a,b,color,winter){
  const c=home.side==='x'?home.z:home.x,cell=[a,b,seam(1),seam(2)],hole=[c-.85,c+.85,base(1)+.8,base(1)+2.14],r=[hole[0]-.24,hole[1]+.24,hole[2]-.24,hole[3]+.22];
  f.ring(cell,r,0,'panel',color);f.ring(r,hole,0,'panel',chalk,cell);
  f.reveal(hole,0,-.4,0xfff0d2,true);f.rect(...hole,-.4,'room',white,undefined,1)
}

// ---- the street ----
// Paint of the neighbours: a pair of colours for houses of our own series,
// red over white for the tall ones, one of a kind for the last two.
const looks={3:['g','a'],7:['b','a'],10:'red',12:'red',14:'red',25:'olive',5:'tall'};
function street(m,ghost,winter){
  const rnd=seed(88);
  for(const {id,levels,wings} of neighbours){
    const look=looks[id],ours=Array.isArray(look),red=look==='red',low=ours?levels-2:levels,top=seam(low)+1.2;
    const tile=(i,k,n,end)=>{
      const lit=winter&&rnd()<.36?'lit':'';
      if(look==='tall')return !lit&&k<4&&(i+k)%2?'fartri':'far'+lit+(k>levels-5?'o':'p')+(lit?'':0);
      if(look==='olive')return k===levels-1?'far'+lit+'d'+(lit?'':0):i%4===1?'farbay':'far'+lit+(i%4===3?'p':'o')+(lit?'':0);
      if(!k)return 'far'+lit+'c'+(lit?'':0);
      if(red)return !end&&i%6===3?(k>7||lit?'farslot0':'fara0'):!end&&i%6===1?'farbay':'far'+lit+(k>levels-4?'w':'r')+(lit?'':0);
      if(!end&&(i%6===1||i%6===2))return 'farlog';
      const wall=look[end?0:Math.floor((i+4)/6)%2];return 'far'+lit+wall+(lit?'':rnd()<.3?1:0)
    };
    const side=([axis,sign,at,s0,s1],y0,from,to,crown)=>{
      // The walls next to the path have a better double in besides().
      const f=(id==='3'&&(axis==='x'||at>-5)||id==='7'&&axis==='x'&&at<21||id==='7'&&at===49.4?crown?m:ghost:m).wall(axis,sign,at),n=Math.max(2,Math.round((s1-s0)/2.75)),w=(s1-s0)/n,end=n<5,high=seam(to)+1.2;
      for(let i=0;i<n;i++){
        const a=s0+i*w,b=a+w,stair=ours&&!end&&i%6===5;
        for(let k=from;k<to;k++){
          const y=k?seam(k):0,y1=seam(k+1);
          if(stair){f.rect(a,b,y,y1,.6,k?'farslot'+(k+i>>1)%2:'white',k?white:coal);continue}
          if(end&&!crown&&!red&&ours&&i%3!==1){f.rect(a,b,y,y1,0,'white',k?(id==='3'?0x74aaa4:0x82b2de):coal,undefined,.95+.05*(k%2));continue}
          if(!k)f.rect(a,b,0,1.4,0,'white',plinth);
          f.rect(a,b,k?y:1.4,y1,0,crown?(red?'fard0':'farw0'):tile(i,k,n,end),white)
        }
        if(stair){
          f.rect(a,b,seam(to),high+1.8,.6,'white',chalk);coping(f,a,b,high+1.8,winter,3);
          for(const [s,dir] of [[a,-1],[b,1]])f.cheek(s,0,high+1.8,-3,.6,dir,chalk,.86)
        }
      }
      const cap=crown?(red?0x60606a:chalk):red?0xf4f3f4:look==='olive'?0x7a6660:look==='tall'?0xe0a468:0;
      if(cap)f.rect(s0,s1,seam(to),high,0,'white',cap);
      else for(let i=0;i<n;i++)f.rect(s0+i*w,s0+i*w+w,seam(to),high,0,'white',end||Math.floor((i+4)/6)%2===0?(id==='3'?0x74aaa4:0x82b2de):ash);
      f.rect(s0,s1,high,high+(winter?.35:.18),.06,'white',winter?snow:steel,undefined,1)
    };
    // Only the sides that face the yard.
    const box4=([x0,x1,z0,z1],from,to,crown)=>{
      for(const [seen,...s] of [[site.x1>x1,'x',1,x1,z0,z1],[site.x0<x0,'x',-1,x0,z0,z1],[site.z1>z1,'z',1,z1,x0,x1],[site.z0<z0,'z',-1,z0,x0,x1]])if(seen)side(s,0,from,to,crown);
      const y=seam(to)+1.2;m.emit([[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],[0,1,0],'white',winter?0xeef4fa:0x8d979c)
    };
    for(const w of wings)box4(w,0,low);
    // The knee of each house is taller: white here, dark on the red ones.
    if(wings.length>1&&(ours||red))box4([wings[0][0]-.08,wings[0][1]+.08,wings[1][2]-.08,wings[1][3]+.08],low,low+(red?3:2),true);
    if(look==='olive')for(let i=0;i<6;i++){const z=wings[0][2]+5+i*9;m.wall('x',-1,wings[0][0]).rect(z,z+4,top,top+1.6,0,'white',0x7a6660)}
    if(id==='12'){
      const [x0,x1,,z1]=wings[0],g=m.wall('z',1,z1),c=(x0+x1)/2;g.rect(x0,x1,seam(3),seam(6),.05,'twenty',white)
    }
    if(id==='10'){
      // Blank panels with pale belts beside one column of windows.
      const [x0,x1,,z1]=wings[0],g=m.wall('z',1,z1),a=x0+(x1-x0)/3,c=(a+x1)/2;
      for(let k=1;k<levels;k++){
        const pale=k>levels-4;g.rect(a,x1,seam(k),seam(k+1),.05,'white',pale?0xf4f3f4:0xd0555a,undefined,.97+.03*(k%2));
        if(!pale)g.rect(a,x1,seam(k),seam(k)+.32,.09,'white',0xe2e1e4,undefined,1)
      }
      g.rect(c-2,c+2,seam(5)+.55,seam(7)+.05,.12,'eighteen',white,undefined,1)
    }
  }
}

// ---- the street side of our house ----
// Glass that glows and the inside of the passage are painted, not lit.
function glowing(){
  const pos=[],col=[],idx=[],C=new T.Color();
  const point=(p,color)=>{C.set(typeof color==='function'?color(p):color);pos.push(...p);col.push(C.r,C.g,C.b)};
  const fan=(ps,color)=>{const i=pos.length/3;ps.forEach(p=>point(p,color));for(let k=2;k<ps.length;k++)idx.push(i,i+k-1,i+k)};
  const gem=(x,y,z,r,color,geo=pip,ry=r)=>{
    const a=geo.attributes.position,i=pos.length/3;for(let k=0;k<a.count;k++)point([x+a.getX(k)*r,y+a.getY(k)*ry,z+a.getZ(k)*r],color);
    for(let k=0;k<(geo.index?geo.index.count:a.count);k++)idx.push(i+(geo.index?geo.index.getX(k):k))
  };
  // A small lamp of a garland: its crown is brighter, so it reads as round.
  const L=new T.Color(),W=new T.Color(white);
  const lamp=(x,y,z,r,i,geo)=>gem(x,y,z,r,p=>L.set(bulbs[i%4]).lerp(W,.12+.5*Math.max(0,(p[1]-y)/r)).multiplyScalar(1+.16*Math.min(0,(p[1]-y)/r)),geo);
  function build(){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);
    return new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true}))
  }
  return {fan,gem,lamp,build}
}
const bulbs=[0xff6a55,0xffd766,0x66b8ff,0x7ed67a];
// Ceilings get green light from the lawn, so their paint leans to pink.
const shaded=0xf3dfe8;

// Far up nobody sees how deep a window sits.
function flatWindow(f,cell,k,color,type,frame,rnd,winter){
  const c=(cell[0]+cell[1])/2,h=half[type],u=c-h,v=c+h,w0=base(k)+.86,w1=base(k)+2.1,e=Math.min(.31,(cell[1]-cell[0])/2-h-.04);
  f.rect(...cell,0,'panel',color);
  if(frame==='w'||frame==='d')f.rect(u-e,v+e,w0-.31,w1+.31,.014,'white',frame==='w'?chalk:slate,undefined,1);
  const lit=winter&&rnd()<.42;f.rect(u,v,w0,w1,.028,(lit?'lit':'win')+Math.floor(lit?rnd()*5:rnd()<.8?rnd()*4:4+rnd()*3),white,undefined,1)
}
// The drift is one long line along the wall; it fades out at a door.
const drifted=s=>.2+.05*Math.sin(s*2.1);
function drift(f,a,b,winter,h0=drifted(a),h1=drifted(b)){if(winter)f.slope(a,b,h0,h1,.035)}
// The house over the car park: dark panels under the two lower windows, then tall glass
// between white slabs. The sides lean, so the stack turns with the light.
function bay(f,a,b,paint,o){
  const {levels,top,winter,rnd}=o,c=(a+b)/2,w=Math.min(.88,(b-a)/2-.02);
  const plan=e=>[[c-w-e*.5,0],[c-w+.24-e*.3,.26+e],[c+w-.24+e*.3,.26+e],[c+w+e*.5,0]],glass=plan(0),slab=plan(.045);
  const wrap=(p,y0,y1,id,color,quarter)=>[[0,.25],[.25,.75],[.75,1]].forEach(([u,v],i)=>
    f.skew(p[i],p[i+1],y0,y1,id,color,quarter?[[u,0],[v,0],[v,1],[u,1]]:unit,i===1?1:i?.86:.94));
  const side=(y0,y1,color,area)=>{for(const [u,v] of [[a,c-w],[c+w,b]])if(v-u>.05)f.rect(u,v,y0,y1,0,'panel',color,area)};
  f.rect(a,b,0,1.4,.035,'panel',plinth);f.shelf(a,b,1.4,0,.035,1,winter?snow:plinth);kerb(f,a,b,winter);drift(f,a,b,winter);
  side(1.4,3.9,coal,[a,b,1.4,3.9]);f.deck(slab,.98,-1,0x5a6068,.6);
  for(let k=0;k<levels;k++){
    const y=base(k),lit=winter&&rnd()<.4,n=lit?'lit':rnd()<.62?0:1;
    if(k<2){
      wrap(slab,k?y-.24:.98,y+.82,'white',k?slate:0x7b7f88);wrap(slab,y+.82,y+.87,'white',winter?snow:0xf1f3f5);f.deck(slab,y+.87,1,winter?snow:0xf1f3f5);
      wrap(glass,y+.87,y+2.06,'ribbon'+n,white,true)
    }else{
      wrap(slab,y-.24,y+.06,'white',paint===teal?0xdfeef4:chalk);wrap(glass,y+.06,y+2.06,'tall'+n,white,true)
    }
    if(k){f.deck(slab,y-.24,-1,k<2?slate:shaded,.62);side(seam(k),seam(k+1),paint,[a,b,seam(k),seam(k+1)])}
  }
  const y=base(levels)-.24,lid=plan(.09);
  wrap(lid,y,y+.3,'white',winter?snow:rail);f.deck(lid,y,-1,shaded,.62);
  side(seam(levels),y+.3,paint,[a,b,seam(levels),top]);f.rect(a,b,y+.3,top,0,'panel',paint)
}
// An open balcony is a real room without a front wall. Some are glazed.
function balconies(s,a,b,paint,o){
  const {levels,top,winter,rnd}=o,D=-.8,c=(a+b)/2;let {f,g}=s;
  for(let k=0;k<levels;k++){
    // One of them is built by hand. The dice still roll for it, into nothing.
    ({f,g}=s.nil&&a===geranium.z0&&k===geranium.floor?s.nil:s);
    const low=k?base(k-1)+2.16:0,y0=base(k)+.94,y1=base(k)+2.16,tone=!k?coal:k<3?slate:rail,glazed=k>levels-2||rnd()<.36,d=.05;
    if(!k){
      f.rect(a,b,0,1.4,d,'panel',plinth);f.shelf(a,b,1.4,0,d,1,winter?snow:plinth);f.rect(a,b,1.4,y0,.015,'panel',coal,[a,b,1.4,3.9]);if(rnd()<.6)vent(f,c,d+.01)
    }else{
      f.rect(a,b,low,y0,d,'ribs',tone,[a,a+2,low+.3,y0],1);
      f.rect(a,b,low,low+.2,d+.012,'white',k<3?0x83878e:0xf1f3f5,undefined,.94);f.shelf(a,b,low,D,d+.012,-1,shaded,.6)}
    for(const [q,dir] of [[a,-1],[b,1]])f.cheek(q,low,y0,0,d,dir,tone,.85);
    f.rect(a,b,y0-.03,y0+.03,d+.04,'white',winter?snow:0xf4f6f8,undefined,1);f.shelf(a,b,y0+.03,-.1,d+.04,1,winter?snow:0xf4f6f8);
    if(glazed){
      const lit=winter&&rnd()<.5;f.rect(a,b,y0+.03,y1,-.04,lit?'widelit0':'wide'+Math.floor(rnd()*2),white,undefined,1);
      f.cheek(a,y0,y1,-.04,0,1,paint,.8);f.cheek(b,y0,y1,-.04,0,-1,paint,.8);continue
    }
    const i=rnd()<.5?0:1,e=o.flat<4?.015:0;
    f.rect(a+e,b-e,y0-.5,y1,D,'balk'+i,white,[a,b,base(k)+.1,y1],.86);
    f.cheek(a,y0-.5,y1,D,0,1,k?paint:coal,.72);f.cheek(b,y0-.5,y1,D,0,-1,k?paint:coal,.66);
    // Washing, a striped rug, a box of flowers: somebody is at home.
    const life=k<6?rnd():1;
    if(life<.34){
      f.rect(a,b,y1-.13,y1-.115,-.16,'white',0x9aa3ab,undefined,1);
      for(let x=a+.12,j=0;x<b-.4;j++){const w=.24+rnd()*.2,h=.3+rnd()*.26;f.rect(x,x+w,y1-.13-h,y1-.12,-.15,j%3===1?'rug':'white',j%3===1?white:[0xf7f3ea,0x7fc0dc,0xf2a0a8,0xffd98a,0xa5d3a4][Math.floor(rnd()*5)],undefined,q=>q[1]>y1-.2?1:.9);x+=w+.06}
    }else if(life<.52)f.rect(c-.42,c+.42,y0-.62,y0+.045,d+.052,'rug',white,undefined,1);
    else if(life<.86)flowers(g,c,y0-.02,d+.1,Math.min(1.3,b-a-.4),winter,rnd,k>1||o.flat<4)
  }
  kerb(f,a,b,winter);drift(f,a,b,winter);
  const y=base(levels)-.14;
  f.rect(a,b,y,y+.22,.12,'white',winter?snow:rail,undefined,1);f.shelf(a,b,y,D,.12,-1,shaded,.6);f.shelf(a,b,y+.22,0,.12,1,winter?snow:steel);
  for(const [q,dir] of [[a,-1],[b,1]])f.cheek(q,y,y+.22,0,.12,dir,rail,.85);
  f.rect(a,b,y+.22,top,0,'panel',paint)
}
// The balcony with the geraniums: third floor above the ground one, over the
// place where the family's car stands.
const geranium={z0:-11.2,z1:-9.3,floor:3};
// Twenty faces with round normals: enough for a leaf or a petal.
const round=g=>{g.setAttribute('normal',g.attributes.position.clone());return g};
const pip=round(new T.IcosahedronGeometry(1,0)),crumb=round(new T.OctahedronGeometry(1));
function leaf(g,color,x,y,z,a,b=a,d=a,geo=pip){
  const m=ball(g,color,x,y,z,a,b,d);m.geometry=geo;return m
}
function flowers(g,s,y,d,len,winter,rnd,simple){
  const q=group(g,s,y,d),n=Math.round(len*(simple?4:5)),geo=simple?crumb:pip,hue=[[0xe8323d,0xff6a5e],[0xf07fb0,0xffd3e4],[0x8f63d2,0xc7a6f0],[0xffb52e,0xfff0b8]][Math.floor(rnd()*4)];
  box(q,winter?0x8d5f43:[0xc9683f,0xf4f1e8,0x7fa9b8][Math.floor(rnd()*3)],0,0,0,len,.17,.17);
  if(winter){
    // Fir twigs under the snow.
    box(q,snow,0,.1,0,len+.02,.07,.19);
    for(let i=0;i<n;i++)leaf(q,i%2?0x3f7d4c:0x549a5c,((i+.5)/n-.5)*len,.12+.03*(i%2),.05,.1,.05,.1,geo).rotation.z=i%2?.5:-.5;return
  }
  for(let i=0;i<n;i++)leaf(q,[0x4c9348,0x66ad52,0x3b7f45][i%3],((i+.5)/n-.5)*len*.96,.11+.02*(i%2),.02*(i%3),.11,.065,.11,geo);
  for(let i=0;i<n*2;i++)leaf(q,hue[i%3?0:1],(rnd()-.5)*len*.95,.16+rnd()*.09,.03+rnd()*.08,simple?.05:.038,undefined,undefined,geo);
  // Some hang over the edge.
  if(!simple)for(let i=0;i<n;i++){const x=(rnd()-.5)*len*.92,h=.03+rnd()*.1;leaf(q,0x5da04f,x,-h*.4,.1,.045,.065,.03).rotation.z=.4*Math.sin(i*2);if(i%2)leaf(q,hue[0],x+.02,-h,.115,.032)}
}
// Glass from the floor to the ceiling, bent round like a bay. White bars stand
// behind it, then pots with pink and red geraniums and a striped mat on the rail.
function geraniums({f,g},winter,glow,at){
  const a=geranium.z0-.36,b=geranium.z1+.1,y0=base(geranium.floor)-.14,y1=y0+2.42,foot=y0+.13,mid=y0+1.12,c=(a+b)/2,q=group(g),pvc=0xfafbf9,bar=0xf1f3f4;
  const plan=e=>[[a-e*.5,0],[a+.34-e*.3,.62+e],[b-.34+e*.3,.62+e],[b+e*.5,0]],glass=plan(0),slab=plan(.05),rail=plan(-.13),wide=plan(.1);
  const wrap=(p,u,v,id,color)=>[0,1,2].forEach(i=>f.skew(p[i],p[i+1],u,v,id,color,unit,i===1?1:.9));
  const beam=(p,i,y,h,d,color)=>{const [s0,d0]=p[i],[s1,d1]=p[i+1];box(q,color,(s0+s1)/2,y,(d0+d1)/2,Math.hypot(s1-s0,d1-d0)+d*.6,h,d).rotation.y=-Math.atan2(d1-d0,s1-s0)};
  wrap(slab,y0-.1,foot,'white',winter?0xf4f8fc:chalk);f.deck(slab,y0-.1,-1,shaded,.7);f.deck(slab,foot,1,0xa98a72);
  wrap(wide,y1,y1+.2,'white',winter?snow:chalk);f.deck(wide,y1,-1,0xfff1dc,.86);f.deck(wide,y1+.2,1,winter?snow:steel);
  // The room behind: a door, a window, warm walls.
  f.rect(geranium.z0,geranium.z1,y0,y1,-.8,'balk0',white,undefined,.95);f.shelf(geranium.z0,geranium.z1,foot,-.8,0,1,0xa98a72);f.shelf(geranium.z0,geranium.z1,y1,-.8,0,-1,0xfff1dc,.8);
  f.cheek(geranium.z0,y0,y1,-.8,0,1,0xeef0ee,.86);f.cheek(geranium.z1,y0,y1,-.8,0,-1,0xeef0ee,.8);
  for(let i=0;i<3;i++){for(const [y,h] of [[foot+.03,.07],[mid,.08],[y1-.03,.07]])beam(glass,i,y,h,.07,pvc);for(const y of [foot+.12,mid-.1])beam(rail,i,y,.035,.035,bar)}
  for(const [s,d] of [...glass,[c,glass[1][1]]])box(q,pvc,s,(foot+y1)/2,d,.075,y1-foot,.075);
  for(let i=0;i<3;i++){const [s0,d0]=rail[i],[s1,d1]=rail[i+1],n=i===1?9:3;for(let j=0;j<n;j++){const t=(j+.5)/n;box(q,bar,s0+(s1-s0)*t,(foot+mid)/2,d0+(d1-d0)*t,.026,mid-foot-.2,.026)}}
  f.rect(c-.02,c+.62,mid-.8,mid-.05,rail[1][1]+.04,'mat',white,undefined,1);box(q,0xd9d4cb,c+.3,mid-.06,rail[1][1],.64,.05,.09);
  const flower=(s,y,d,pot,hue,k,h)=>{
    const p=group(q,s,y,d);p.scale.setScalar(k);cyl(p,pot,0,.12,0,.14,.1,.24,8);
    for(let i=0;i<8;i++){const t=i*2.4;leaf(p,[0x4c9348,0x6fb457,0x3b7f45][i%3],.13*Math.cos(t),.27+h*.1*(i%4),.12*Math.sin(t),.12,.07,.1,crumb).rotation.z=-Math.cos(t)*.5}
    for(let i=0;i<(winter?2:4);i++){const t=i*1.9+s,x=.15*Math.cos(t),z=.07+.1*Math.sin(t),v=.38+h*(.35+.22*(i%3));leaf(p,hue[0],x,v,z,.08,.07,.08);for(let j=0;j<4;j++){const u=j*1.57+i;leaf(p,hue[j%2],x+.055*Math.cos(u),v+.045*Math.sin(u)+.015,z+.045,.05,.045,.045,crumb)}}
  };
  const pink=[0xf0559f,0xffa6d0],red=[0xee2f3c,0xff7a6a];
  flower(a+.52,foot,.36,0xf3f1ea,pink,1.15,.62);flower(b-.5,foot,.38,0xa9cfd6,red,1.25,.75);flower(c-.36,foot,.3,0xa9cfd6,red,.95,.5);
  flower(a+.62,mid-.03,.34,0xf3f1ea,red,.8,.4);flower(c-.3,mid-.03,.4,0xc9b9a2,pink,.8,.42);flower(b-.62,mid-.03,.36,0xf3f1ea,pink,.85,.45);
  if(!winter)return;
  // Lights along the ceiling, down the posts and round the mullion.
  const line=[];for(let i=0;i<3;i++)for(let j=0,n=i===1?9:4;j<n;j++){const t=j/n;line.push([glass[i][0]+(glass[i+1][0]-glass[i][0])*t,y1-.14-.09*Math.abs(Math.sin(j*1.2)),glass[i][1]+(glass[i+1][1]-glass[i][1])*t+.05])}
  for(const i of [1,2])for(let j=1;j<7;j++)line.push([glass[i][0],y1-.14-j*.3,glass[i][1]+.06]);
  line.forEach(([s,y,d],i)=>glow.lamp(...at(s,y,d),.036,i))
}
function cooler(g,s,y){
  const q=group(g,s,y,.17);box(q,0xeff1f1,0,0,0,.72,.5,.24);
  const ring=cyl(q,0x8d979d,-.1,0,.122,.19,.19,.01,12);ring.rotation.x=PI/2;
  for(const r of [0,PI/2])box(q,0xd9dee1,-.1,0,.129,.38,.02,.006).rotation.z=r+.4;
  box(q,0xc3cbd0,.25,0,.122,.12,.32,.006);
  for(const k of [-.24,.24])box(q,0x7a858c,k,-.27,-.04,.04,.05,.28)
}

// The wall behind a back door, open to the ground.
const leafs={w:.96,h:2.38,d:-.3};
function doorway(f,a,b,c,winter){
  const {w,h,d}=leafs,tall=[a,b,1.4,3.9],u=c-w,v=c+w;
  for(const [p,q,i] of [[a,u,0],[v,b,1]])if(q-p>.03){
    f.rect(p,q,0,1.4,.035,'panel',plinth);f.shelf(p,q,1.4,0,.035,1,winter?snow:plinth);f.rect(p,q,1.4,3.9,0,'panel',coal,tall);kerb(f,p,q,winter);
    drift(f,p,q,winter,i?.04:undefined,i?undefined:.04)
  }
  f.rect(u,v,h,3.9,0,'panel',coal,tall);f.reveal([u,v,0,h],.035,d,0x9a9da4,false)
}
// The half-round canopies are what everybody remembers of these houses.
function awning(g,s,y,winter,rnd,plain){
  const q=group(g,s,y,0),r=1.14,rise=.66,depth=1,metal=0x6d7479;
  shell(q,0x6b3f2e,false,0,0,depth/2,r,rise,depth);shell(q,0xb06d4c,true,0,0,depth/2,r-.014,rise-.014,depth);
  if(winter){shell(q,snow,false,0,.03,depth/2,r+.02,rise+.09,depth+.04,PI*.74);shell(q,0xdce8f2,true,0,.028,depth/2,r+.012,rise+.03,depth+.04,PI*.74)}
  if(plain)return;
  for(const z of [.03,.5,depth]){const m=new T.Mesh(new T.TorusGeometry(1,.017,5,14,PI),new T.MeshLambertMaterial({color:metal}));m.scale.set(r*.98,rise*.97,1);m.position.z=z;q.add(m)}
  for(const k of [-1,1]){
    rod(q,metal,[k*r,0,.02],[k*r,0,depth],.018);rod(q,metal,[k*r,-.42,.02],[k*r,0,depth-.12],.015);rod(q,metal,[k*r,-.44,.02],[k*r,0,.02],.016)
  }
  if(winter)for(const t of [.2,.42,.7,2.4,2.66,2.92]){const h=.07+rnd()*.12;cyl(q,0xdff1fb,r*Math.cos(t),rise*Math.sin(t)-h/2,depth,.02,.002,h,5)}
}
function backDoor(s,c,n,winter,rnd,glow,at){
  const {f,g}=s,{w,h,d}=leafs,q=group(g,c,0,0),wood=n%2?0xb9713f:0xf4f5f2,iron=0xd9dee2;
  f.rect(c-w+.05,c+w-.05,.07,h-.03,d+.02,'back'+n%2,white,undefined,1);
  for(const k of [-1,1])box(q,wood,k*(w-.025),h/2,d+.03,.05,h,.06);box(q,wood,0,h-.02,d+.03,2*w,.05,.06);
  box(q,wood,0,1.02,d+.045,.07,1.9,.03);
  for(const k of [-1,1]){rod(q,iron,[k*.1,.86,d+.1],[k*.1,1.34,d+.1],.016);for(const y of [.9,1.3])rod(q,iron,[k*.1,y,d+.03],[k*.1,y,d+.1],.01)}
  // One low step, a mat, and the canopy over them.
  box(q,winter?0xe9eef4:0xb9b7b2,0,.03,.08,2.3,.06,.78,.012);box(q,[0xc9594f,0x4f8f9c,0x6d9a4e,0xe0a040][n],0,.066,.12,.92,.014,.46);
  for(const k of [-.17,.17])box(q,0xfff3dc,0,.075,.12+k,.84,.004,.035);
  awning(g,c,2.32,winter,rnd);
  // Lantern under the arch.
  box(q,0x3d454d,0,2.68,.05,.07,.09,.1);glow.gem(...at(c,2.6,.11),.085,winter?0xffe2a0:0xfff4d8,new T.SphereGeometry(1,10,7),.1);
  // Number 17 and a bell with its own little light.
  const e=(n===3?-1:1)*1.33,k=group(q,e,0,.02);
  box(k,0xfdfefc,0,1.9,0,.3,.44,.03);f.rect(c+e-.14,c+e+.14,1.69,2.11,.04,'plate17',white,undefined,1);
  box(k,0xc3cace,0,1.5,.01,.15,.26,.045);box(k,0x35404a,0,1.57,.034,.1,.07,.006);for(let i=0;i<6;i++)box(k,0xf6f8f8,-.035+(i%2)*.07,1.505-(i>>1)*.04,.035,.045,.025,.006);
  glow.gem(...at(c+e,1.395,.058),.013,0x7dff9a);
  // Every door has a story of its own.
  const pot=(x,color,k=1)=>{
    const p=group(q,x,0,.15);p.scale.setScalar(k);cyl(p,color,0,.14,0,.13,.1,.28,12);cyl(p,color,0,.27,0,.142,.142,.04,12);cyl(p,0x4a3428,0,.285,0,.12,.12,.014,10);
    if(winter){cyl(p,0x3f8a52,0,.44,0,.04,.155,.3,8);cyl(p,0x4c9a5c,0,.62,0,.01,.13,.28,8);cyl(p,snow,0,.7,0,.008,.075,.14,8);for(let i=0;i<5;i++){const a=i*2.4,r=.155-.024*i;glow.lamp(...at(c+x+r*k*Math.cos(a),(.36+.07*i)*k,.15+r*k*Math.sin(a)),.019,i,crumb)}}
    else{for(let i=0;i<10;i++){const a=i*2.4;leaf(p,[0x4c9348,0x66ad52,0x3b7f45][i%3],.1*Math.cos(a),.33+.03*(i%4),.08*Math.sin(a),.09,.05,.07).rotation.z=-Math.cos(a)*.5}for(let i=0;i<9;i++){const a=i*2.1;leaf(p,[color===0xc9683f?0xffffff:0xef4f6a,0xffd34a][i%4?0:1],.1*Math.cos(a),.42+.05*(i%3),.02+.08*Math.sin(a),.04)}}
  };
  if(n===0){
    pot(-1.3,0x4f8fa8);
    if(winter){
      // A sledge waits for more snow.
      const e=group(q,1.62,0,.13);e.rotation.x=-.1;for(const k of [-.14,.14]){rod(e,0xc9594f,[k,.04,0],[k,.86,0],.018);rod(e,0xc9594f,[k,.86,0],[k*.5,1,.03],.018)}for(let i=0;i<5;i++)box(e,[0xe9b04c,0x4f9fc4][i%2],0,.2+i*.14,.03,.36,.08,.025,.008)
    }
  }
  if(n===1){
    // A bowl of water for everybody who walks on four legs.
    cyl(q,0x5aa9dd,-1.32,.075,.155,.13,.15,.11,14);cyl(q,winter?0xe6f4fb:0x9fdcf2,-1.32,.132,.155,.112,.112,.006,14);
    leaf(q,0xffffff,-1.32,.08,.301,.026,.022,.008);for(const k of [-1,0,1])leaf(q,0xffffff,-1.32+k*.026,.108-Math.abs(k)*.006,.299,.011,.012,.006);
    pot(1.36,0xe9b04c,.9)
  }
  if(n===2){
    // The caretaker's broom, and a shovel when it snows.
    const b=group(q,-1.42,0,.16);b.rotation.set(-.1,0,-.09);rod(b,0xb98a54,[0,.3,0],[0,1.5,0],.017);cyl(b,0xd9b45f,0,.2,0,.05,.13,.34,8);cyl(b,0x8a5a38,0,.38,0,.05,.055,.05,8);
    if(winter){const v=group(q,-1.72,0,.17);v.rotation.set(-.1,0,.05);rod(v,0xb98a54,[0,.4,0],[0,1.42,0],.018);box(v,0x4f9fc4,0,.22,0,.4,.4,.03,.012);box(v,0xb98a54,0,1.42,0,.2,.035,.035)}
    pot(1.38,0xc9683f)
  }
  if(n===3){pot(-1.34,0xc9683f);pot(1.4,0x7fa9b8,.85)}
  if(winter){
    // A wreath on each leaf's middle post and lights along the arch.
    for(let i=0;i<13;i++){const a=i*PI/6.5;leaf(q,i%2?0x3f8a52:0x55a05c,.2*Math.cos(a),1.72+.2*Math.sin(a),d+.1,.072,.072,.05).rotation.z=a}
    for(let i=0;i<4;i++)leaf(q,0xe8483f,.2*Math.cos(i*1.57+.5),1.72+.2*Math.sin(i*1.57+.5),d+.15,.03);
    for(let i=0;i<=16;i++){const t=PI*i/16;glow.lamp(...at(c+1.15*Math.cos(t),2.3+.67*Math.sin(t),1.03),.034,i)}
  }
}

// Columns along the street: [from, to, paint, kind, frames from the top floor
// down, tile of the ground-floor window, extra height of the parapet].
function facade(s,cols,o){
  const {f,g}=s,{levels,top,winter,rnd,flat=9,doors}=o;
  cols.forEach(([a,b,paint,kind,frames='',pick,rise=0])=>{
    const high=top+rise,c=(a+b)/2,O={...o,top:high};
    if(kind==='bay')bay(f,a,b,paint,O);
    else if(kind==='balk')balconies(s,a,b,paint,O);
    else{
      const slim=kind==='slim',door=doors&&doors.find(z=>z>a&&z<b);
      if(door!==undefined)doorway(f,a,b,door,winter);
      else if(!/^cut/.test(kind))groundFloor(f,a,b,undefined,kind,rnd,winter,pick);
      for(let k=1;k<levels;k++){
        const cell=[a,b,seam(k),seam(k+1)],type=slim||kind==='cut'?'slim':'win',mark=frames[levels-1-k];
        if(/blank/.test(kind)){f.rect(...cell,0,'panel',paint);continue}
        (k<flat?windowCell:flatWindow)(f,cell,k,paint,type,mark,rnd,winter);
        // White towers wear dark panels between two windows.
        if(mark==='i')f.rect(c-half[type],c+half[type],base(k)+2.1,base(k+1)+.8,.016,'white',slate,undefined,1)
      }
      f.rect(a,b,seam(levels),high,0,'panel',paint)
    }
    // A raised parapet is a box, not a sheet.
    if(rise)for(const [q,dir] of [[a,-1],[b,1]])f.cheek(q,top-.1,high,-1.2,0,dir,paint,.86);
    coping(f,a,b,high,winter,rise?1.2:.4)
  });
  if(!g)return;
  // Coolers hang between two plain windows, above anybody's head.
  for(let i=1;i<cols.length;i++){
    const p=cols[i-1],q=cols[i];if(p[3]!=='win'||q[3]!=='win')continue;
    for(let k=1;k<6;k++)if('-'===p[4][levels-1-k]&&'-'===q[4][levels-1-k]&&rnd()<(flat<4?.2:.36)){cooler(g,p[1],base(k)+1.14);k++}
  }
}
// The street corner is cut out, and a round stack of bay windows fills it.
function corner(m,x,z,winter,rnd){
  const n=2.3,cx=x+1.75,cz=z-1.75,r=1.3,levels=house.levels,t0=-.437,step=(PI/2+2*-t0)/7,top=tops.corner;
  const A=m.wall('z',1,z-n),B=m.wall('x',-1,x+n);
  for(const [w,a,b] of [[A,x,x+n],[B,z-n,z]]){
    w.rect(a,b,0,1.4,0,'panel',plinth);w.rect(a,b,1.4,3.9,0,'panel',coal);
    for(let k=1;k<=levels;k++)w.rect(a,b,seam(k),k===levels?top:seam(k+1),0,'panel',teal);
    coping(w,a,b,top,winter)
  }
  const at=(t,y,k)=>[cx-(r+k)*Math.cos(t),y,cz+(r+k)*Math.sin(t)];
  for(let i=0;i<7;i++){
    const a=t0+i*step,b=a+step,mid=(a+b)/2,nn=[-Math.cos(mid),0,Math.sin(mid)],u=(i%4)/4;
    const strip=(y0,y1,id,color,k,glass,shade=1)=>m.emit([at(a,y0,k),at(b,y0,k),at(b,y1,k),at(a,y1,k)],nn,id,color,glass?[[u,0],[u+.25,0],[u+.25,1],[u,1]]:unit,shade);
    const ring=(y,k0,k1,up,color,shade)=>m.emit([at(a,y,k0),at(b,y,k0),at(b,y,k1),at(a,y,k1)],[0,up,0],'white',color,unit,shade);
    strip(0,1.4,'white',plinth,.02,false,q=>.8+.2*Math.min(1,q[1]/1.2));
    for(let k=0;k<levels;k++){
      const y=base(k),glass=winter&&(k*5+3)%4===1?'lit':k%2;
      if(k<2){strip(k?y-.24:1.4,y+.82,'white',k?slate:coal,.05);strip(y+.82,y+.87,'white',winter?snow:0xf1f3f5,.07);strip(y+.87,y+2.06,'ribbon'+glass,white,0,true)}
      else{strip(y-.24,y+.06,'white',chalk,.09);ring(y-.24,0,.09,-1,shaded,.62);strip(y+.06,y+2.06,'tall'+glass,white,0,true)}
    }
    const y=base(levels)-.24;strip(y,y+.45,'white',winter?snow:chalk,.2);ring(y,0,.2,-1,rail,.62);
    m.emit([at(a,y+.45,.2),at(b,y+.45,.2),[cx,y+.45,cz],[cx,y+.45,cz]],[0,1,0],'white',winter?snow:steel)
  }
}
// The passage: a low vault with two mouths. Lamps and daylight are painted
// into its plaster, because no house here casts a shadow.
function passage(m,solid,winter,glow){
  const {x0,x1,z0,z1,h}=front.arch,c=(x0+x1)/2,w=(x1-x0)/2,foot=2.28,rise=h-foot,n=12;
  // Outline of the opening, `e` wider than the hole: a pier, the vault, a pier.
  const line=e=>{
    const p=[[c-w-e,0],[c-w-e,foot]];
    for(let i=1;i<n;i++){const t=PI*(1-i/n);p.push([c+(w+e)*Math.cos(t),foot+(rise+e)*Math.sin(t)])}
    p.push([c+w+e,foot],[c+w+e,0]);return p
  };
  const hole=line(0),lip=line(.004),edge=line(.2),thin=[line(.06),line(.1)];
  const mouth=(f,a,b,sign,wide)=>{
    const tall=[a,b,1.4,3.9];
    for(const [u,v,i] of [[a,c-w-.1,0],[c+w+.1,b,1]]){
      f.rect(u,v,0,1.4,.035,'panel',plinth);f.shelf(u,v,1.4,0,.035,1,winter?snow:plinth);f.rect(u,v,1.4,foot,0,'panel',coal,tall);kerb(f,u,v,winter);drift(f,u,v,winter,i?.04:undefined,i?undefined:.04)
    }
    // Above the vault the wall is cut into upright slices.
    const cut=[[a,foot],...edge.slice(1,n+2).map(([s,y])=>[s,y-.1]),[b,foot]];
    for(let i=0;i<cut.length-1;i++){const [p,q]=[cut[i],cut[i+1]];if(q[0]-p[0]>1e-4)f.face([p,q,[q[0],3.9],[p[0],3.9]],0,'panel',coal,tall)}
    // White rim with a thin blue line, thick enough to catch the light.
    const N=(p,q,k)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1]);return [k*(p[1]-q[1])/l,k*(q[0]-p[0])/l,0]};
    for(let i=0;i<=n+1;i++){
      const p=hole[i],q=hole[i+1],P=edge[i],Q=edge[i+1];
      f.face([p,q,Q,P],.12,'white',0xfbfcfb,undefined,z=>.84+.16*Math.min(1,z[1]/.9));
      f.face([thin[0][i],thin[0][i+1],thin[1][i+1],thin[1][i]],.126,'white',teal,undefined,1);
      m.emit([f.P(...P,0),f.P(...Q,0),f.P(...Q,.12),f.P(...P,.12)],N(P,Q,1),'white',0xeef0f1);
      // Its inner face leans off the plaster of the vault, or the two would flicker.
      m.emit([f.P(...lip[i],-.02),f.P(...lip[i+1],-.02),f.P(...q,.12),f.P(...p,.12)],N(p,q,-1),'white',0xf3e7d2)
    }
    f.cheek(a,0,1.4,0,.035,-1,plinth,.86);f.cheek(b,0,1.4,0,.035,1,plinth,.86);
    // On the yard side the canopy of entrance 3 would hide the arrow.
    const y=3.22,s=wide/2,k=wide/(sign==='glade'?3.8:3),o=sign==='glade'?c+.52:c;
    box(solid,0xdfe5e8,o,y+k/2,f.P(0,0,.03)[2],wide+.04,k+.04,.05);f.rect(o-s,o+s,y,y+k,.062,sign,white,undefined,1);
    if(winter)box(solid,snow,o,y+k+.03,f.P(0,0,.05)[2],wide+.06,.07,.12)
  };
  const yard=m.wall('z',-1,z0),out=m.wall('z',1,z1);
  mouth(yard,house.long.x1,house.corner.x1,'glade',1.9);m.warm(.09);mouth(out,c-1.55,house.corner.x1,'homeward',1.35);m.warm(0);

  // Plaster. Warm rings under the lamps, cool day from both ends.
  const lamps=[z0+2.2,z1-2.2],P=[0,0,0];
  const light=(p,nx,ny,albedo)=>{
    P[0]=.22;P[1]=.23;P[2]=.29;
    const day=.62*(Math.exp((z0-p[2])/1.5)+Math.exp((p[2]-z1)/1.5));P[0]+=day*.92;P[1]+=day*.97;P[2]+=day;
    for(const z of lamps){const a=c-p[0],b=h-.16-p[1],d=z-p[2],r=a*a+b*b+d*d,k=(.24+Math.max(0,(nx*a+ny*b)/Math.sqrt(r+.01)))*1.02/(.8+r);P[0]+=k;P[1]+=k*.76;P[2]+=k*.42}
    const floor=.72+.28*Math.min(1,p[1]/.5);C.set(albedo);C.r*=P[0]*floor;C.g*=P[1]*floor;C.b*=P[2]*floor;return C
  };
  const C=new T.Color(),side=[[0,.42],[.42,.84],[.84,.9],[.9,1.35],[1.35,1.8],[1.8,foot]],steps=20;
  const paint=(p,q,albedo)=>{
    const l=Math.hypot(q[0]-p[0],q[1]-p[1]),nx=(q[1]-p[1])/l,ny=-(q[0]-p[0])/l;
    for(let i=0;i<steps;i++){
      const a=z0+(z1-z0)*i/steps,b=z0+(z1-z0)*(i+1)/steps;
      glow.fan([[p[0],p[1],a],[q[0],q[1],a],[q[0],q[1],b],[p[0],p[1],b]],v=>light(v,nx,ny,albedo))
    }
  };
  const plaster=0xfff3df,dark=0x7d92a0;
  side.forEach(([a,b],i)=>{const k=i<2?dark:i===2?0x3f8fb5:plaster;paint([x0,a],[x0,b],k);paint([x1,b],[x1,a],k)});
  for(let i=1;i<=n;i++)paint(hole[i],hole[i+1],plaster);
  // Round lamps on the ceiling.
  const dome=new T.SphereGeometry(1,14,8);
  for(const z of lamps){glow.gem(c,h-.03,z,.25,0xb9b3a4,dome,.05);glow.gem(c,h-.06,z,.21,0xfff0c8,dome,.09)}
  // Paw prints walk along the wall and show the way to the glade.
  const pad=(z,y,a,b,s,color)=>{const v=[];for(let i=0;i<7;i++){const t=-i*PI*2/7;v.push([s,y+a*Math.cos(t),z+b*Math.sin(t)])}glow.fan(v,p=>light(p,-1,0,color))};
  for(let i=0;i<13;i++){
    const z=z0+.9+i*.58,y=1.12+(i%2?.13:-.05),s=x1-.006,k=[0xf28a4b,0x4fa5c4,0x7bbd62][i%3];
    if(z>z0+3.1&&z<z0+5.6)continue;
    pad(z-.02,y,.062,.052,s,k);for(const [a,b] of [[.085,-.06],[.1,-.02],[.075,.03]])pad(z+a-.02,y+b*1.6+.01,.026,.034,s,k)
  }
  // Little flags on a string, or lights when it is winter.
  for(const [x,k] of [[x0+.05,1],[x1-.05,-1]])for(let i=0;i<22;i++){
    const at=t=>[x,foot-.02-.09*Math.sin(PI*((t*22/5.5)%1)),z0+.3+(z1-z0-.6)*t],p=at(i/22),q=at((i+.999)/22);
    if(winter)glow.lamp(...p,.036,i);
    else{const v=[p,[x,(p[1]+q[1])/2-.24,(p[2]+q[2])/2],q];glow.fan(k>0?v:v.reverse(),o=>light(o,k,0,[0xe8604f,0xffce4d,0x58a9d6,0x74bd68,0xf6f2e6][i%5]).multiplyScalar(1.25))}
  }
  // The nursery's board on one side, the sign to the glade on the other.
  const l=m.wall('x',1,x0),r=m.wall('x',-1,x1),z=(z0+z1)/2,warm=0xffe9cc;
  l.rect(z-1.2,z+1.2,1.02,2.2,.045,'board',warm,undefined,.9);
  box(solid,0x8a5a34,x0+.02,1.61,z,.045,1.24,2.46);
  r.rect(z-1.05,z+1.05,1.34,1.34+2.1/3.8,.04,'glade',warm,undefined,.86);box(solid,0xb9c2c4,x1-.02,1.34+1.05/3.8,z,.035,2.1/3.8+.04,2.14)
}

// A stone ledge under the window of a lady who loves cats. Snezhok walks here,
// so the middle stays free. Its top is at 1.36 in both seasons.
function catLedge(s,winter,rnd,glow,at){
  const {f,g}=s,a=-6.4,b=-2.6,c=(a+b)/2,y=1.36,stone=0xd8cfc0;
  f.rect(c-1.3,c+1.3,1.62,3.12,.012,'cosy',white,undefined,1);
  for(const [u,v,p,q] of [[c-1.38,c-1.3,1.56,3.18],[c+1.3,c+1.38,1.56,3.18]])box(g,0xf7f8f6,(u+v)/2,(p+q)/2,.03,v-u,q-p,.06);
  box(g,0xf7f8f6,c,3.18,.03,2.76,.08,.06);box(g,winter?snow:0xf7f8f6,c,1.59,.05,2.84,.06,.12,.02);
  box(g,stone,c,y-(winter?.075:.045),.17,b-a,.09,.34,.02);
  if(winter){
    box(g,snow,c,y-.02,.17,b-a+.02,.04,.35,.018);
    for(let i=0;i<13;i++)leaf(g,0xb9cfe6,-5.55+i*.2,y+.001,.15+(i%2?.045:-.045),.026,.004,.03)
  }
  for(let i=0;i<5;i++){const x=a+.3+i*(b-a-.6)/4;box(g,0x6c747b,x,y-.19,.03,.05,.22,.05);rod(g,0x6c747b,[x,y-.28,.04],[x,y-.1,.27],.016)}
  // A pot at one end, a blue bowl with a fish at the other.
  const p=group(g,a+.2,y,.17);cyl(p,0x4f8fc0,0,.08,0,.1,.075,.16,12);cyl(p,0xf6f8f8,0,.15,0,.107,.107,.025,12);
  for(let i=0;i<9;i++){const t=i*2.4;leaf(p,winter?[0x3f7d4c,0x549a5c][i%2]:[0x4c9348,0x66ad52,0x3b7f45][i%3],.075*Math.cos(t),.2+.03*(i%4),.06*Math.sin(t),.07,.045,.055).rotation.z=-Math.cos(t)*.5}
  for(let i=0;i<7;i++){const t=i*2;leaf(p,winter?0xe8483f:i%3?0xb07be0:0xffffff,.085*Math.cos(t),.27+.04*(i%3),.07*Math.sin(t),.032)}
  const q=group(g,b-.2,y,.18);cyl(q,0x3f8fd0,0,.03,0,.085,.105,.06,14);cyl(q,0x8a5a3c,0,.058,0,.07,.07,.008,12);leaf(q,0xb9c9d2,0,.068,0,.06,.014,.024);leaf(q,0xb9c9d2,.065,.068,0,.02,.012,.03);
  if(winter)for(let i=0;i<=14;i++)glow.lamp(...at(c-1.34+i*.1914,3.13-.05*Math.abs(Math.sin(i*.9)),.09),.03,i)
}

function streetSide(m,solid,winter,glow){
  const {long,short,corner:K}=house,rnd=seed(1771),n8=house.wingLevels,n10=house.levels,door=front.backDoors;
  const W={f:m.wall('x',-1,long.x0),g:group(solid,long.x0,0,0,-PI/2)},S={f:m.wall('z',1,short.z1),g:group(solid,0,0,short.z1)};
  W.nil={f:mason(m.rects).wall('x',-1,long.x0),g:new T.Group()};
  const wat=(s,y,d)=>[long.x0-d,y,s],sat=(s,y,d)=>[s,y,short.z1+d];
  const wing={levels:n8,top:tops.wing,winter,rnd,flat:5},high={...wing,levels:n10,top:tops.corner};
  // The long wing by the car park: turquoise, grey, turquoise.
  facade(W,[
    [-17.5,-15.3,teal,'win','-w--d--','violets'],[-15.3,-13.4,teal,'bay'],[-13.4,-11.2,teal,'win','w--d-w-','win5'],
    [-11.2,-9.3,teal,'balk'],[-9.3,-7.4,ash,'balk'],
    [-7.4,-5,ash,'win','-w--d--','',.9],[-5,-2.7,ash,'win','d--w--d','statue',.9],[-2.7,-.8,ash,'bay'],[-.8,1.4,ash,'win','--w--d-','toys'],
    [1.4,3.3,ash,'balk'],[3.3,5.2,teal,'balk'],
    [5.2,7.4,teal,'win','-d-w---','win1'],[7.4,9.3,teal,'bay'],[9.3,11.4,teal,'win','w--w-d-','stickers',.9],[11.4,13.8,teal,'win','--d--w-','',.9],
    [13.8,16,teal,'win','-w--d-w','violets'],[16,17.9,teal,'bay'],[17.9,20.2,teal,'win','d--w---','win4'],[20.2,22.6,teal,'win','--w-d--','statue'],
    [22.6,K.z0,teal,'balk']
  ],{...wing,doors:[-6.2,12.6]});
  facade(W,[
    [K.z0,25.9,chalk,'blank'],[25.9,28.9,chalk,'win','-i--i--i-'],[28.9,31.8,chalk,'win','i--i----i','toys'],[31.8,34.7,chalk,'win','--i--i-i-','win6'],[34.7,37.5,chalk,'win','-i-i--i--','violets']
  ],{...high,doors:[27.4]});
  W.f.cheek(K.z0,tops.wing-.4,tops.corner,-2,0,-1,chalk,.92);
  corner(m,long.x0,short.z1,winter,rnd);geraniums(W,winter,glow,wat);
  m.warm(.09);
  // The short wing with the passage under its white end.
  facade(S,[
    [long.x0+2.3,-16.1,chalk,'slim','i--i--i--','stickers'],[-16.1,-14.15,chalk,'slim','--i--i--i','violets'],[-14.15,-12.15,chalk,'slim','-i---i-i-','win5'],
    [-12.15,-9.05,chalk,'cut','i--i-i---'],[-9.05,K.x1,chalk,'cutblank']
  ],high);
  S.f.cheek(K.x1,tops.wing-.4,tops.corner,-2,0,1,chalk,.92);
  facade(S,[
    [K.x1,-6.6,teal,'balk'],[-6.6,-4.5,teal,'cut','-w--d--'],[-4.5,-2.4,teal,'cut','d--w--w'],[-2.4,-.5,teal,'bay'],[-.5,1.45,teal,'win','--d--w-','toys'],[1.45,3.3,teal,'win','w--w---','win1'],
    [3.3,5.7,teal,'win','-w-d--w','',.9],[5.7,7.55,teal,'balk'],[7.55,9.4,ash,'balk'],
    [9.4,11.5,ash,'win','-d--w--','statue',.9],[11.5,13.4,ash,'bay'],[13.4,15.3,ash,'win','w--d-w-','violets'],[15.3,short.x1,ash,'win','--w--d-','win4']
  ],{...wing,doors:[4.5]});
  // The plain wall behind the ledge.
  S.f.rect(-6.6,-2.4,0,1.4,.035,'panel',plinth);S.f.shelf(-6.6,-2.4,1.4,0,.035,1,winter?snow:plinth);S.f.rect(-6.6,-2.4,1.4,3.9,0,'panel',coal);kerb(S.f,-6.6,-2.4,winter);drift(S.f,-6.6,-2.4,winter);vent(S.f,-5.7);vent(S.f,-3.3);
  catLedge(S,winter,rnd,glow,sat);
  door.forEach((d,i)=>d.side==='x'?backDoor(W,d.z,i,winter,rnd,glow,wat):backDoor(S,d.x,i,winter,rnd,glow,sat));
  m.warm(0);
  for(const s of [-16.4,.3,10.35,30.35,36.1])flowers(W.g,s,1.84,.13,1.15,winter,rnd);
  for(const s of [-15.12,.48,14.35])flowers(S.g,s,1.84,.13,.95,winter,rnd);
  // A raised bed fills the foot of the round corner.
  const x=long.x0,z=short.z1,q=group(solid,x+1.15,0,z-1.15);
  box(q,0xb4b1ab,0,.17,0,2.3,.34,2.3,.03);box(q,winter?snow:0x5a4334,0,.335,0,2.1,.03,2.1,.01);
  for(let i=0;i<26;i++){
    const t=-.35+2.27*i/25,r=1.5+(i%3)*.17,a=-r*Math.cos(t)+.6,b=r*Math.sin(t)-.6;if(Math.abs(a)>1.06||Math.abs(b)>1.06)continue;
    if(winter){if(i%3===0)leaf(q,snow,a,.36,b,.16,.09,.16);continue}
    leaf(q,i%2?0x6f9f62:0x5c8d57,a,.4,b,.1,.09,.1);for(let j=0;j<3;j++)leaf(q,j?0x9a7be0:0xb79af0,a+(j-1)*.05,.53+.03*((i+j)%2),b+.03*(j%2),.024,.075,.024)
  }
  // Vents look over the parapet here and there.
  for(const [s,y] of [[-6.2,tops.wing+.9],[12.6,tops.wing+.9],[30,tops.corner]])box(W.g,0xaab1b6,s,y+.2,-.5,.9,.4,.5);
  for(const [s,y] of [[4.5,tops.wing+.9],[-13,tops.corner]])box(S.g,0xaab1b6,s,y+.2,-.5,.9,.4,.5)
}
// ---- across the lanes ----
// Two neighbours come close to the path, so they are built like our own.
function besides(m,solid,winter){
  const rnd=seed(1521),sage=0x7fb3a2,sky=0x82b2de,pale={15:0xa9cfc4,21:0xa8cdee};
  const o={levels:8,top:tops.wing,winter,rnd,flat:3},high={...o,levels:10,top:tops.corner};
  const build=(id,f,g,paint,gate,cols,tower,wall)=>{
    facade({f,g},cols.map(c=>[c[0],c[1],c[2]?paint:ash,...c.slice(3)]),{...o,doors:gate});facade({f,g},tower,high);
    for(const c of gate){f.rect(c-.9,c+.9,.06,2.34,-.28,'back0',white,undefined,1);awning(g,c,2.32,winter,rnd,true)}
    // The end wall: big blank panels and the address.
    const {e,a,b,plate,s}=wall,n=3,w=(b-a)/n;
    for(let i=0;i<n;i++){
      e.rect(a+i*w,a+i*w+w,0,1.4,0,'panel',0x90919b);
      for(let k=0;k<=8;k++)e.rect(a+i*w,a+i*w+w,seam(k),k===8?tops.wing:seam(k+1),0,'panel',k?new T.Color(pale[id]).multiplyScalar(.95+.07*rnd()):0xa8a8b4)
    }
    // It stands a finger off the balconies behind it, whose edges would shine through.
    for(const [q,dir] of [[a,-1],[b,1]]){e.cheek(q,0,3.9,-.012,0,dir,coal,.9);e.cheek(q,3.9,tops.wing,-.012,0,dir,pale[id],.9)}
    coping(e,a,b,tops.wing,winter);kerb(e,a,b,winter);
    box(solid,0xfdfefc,...plate,...(s?[.05,1.5,1.04]:[1.04,1.5,.05]));
  };
  const f=m.wall('z',1,7.6),east=m.wall('x',1,-39.488);
  build('3',f,group(solid,0,0,7.6),sage,[-46.5,-62.4],[
    [-41.4,-39.5,0,'balk'],[-43.2,-41.4,0,'bay'],[-45.4,-43.2,0,'win','d--w--w'],[-47.7,-45.4,0,'win','-w-w-d-','',.9],[-49.6,-47.7,0,'bay'],[-51.7,-49.6,0,'win','-------'],[-53.6,-51.7,0,'balk'],
    [-55.5,-53.6,1,'balk'],[-57.5,-55.5,1,'win','-------'],[-59.4,-57.5,1,'bay'],[-61.3,-59.4,1,'win','w-d-w-w'],[-63.6,-61.3,1,'win','-w-d--d','',.9],[-65.5,-63.6,1,'bay'],[-67.6,-65.5,1,'win','---w---'],[-70.6,-67.6,1,'balk']
  ].reverse(),[[-73.4,-70.6,chalk,'win','i--i-i--i'],[-76.2,-73.4,chalk,'win','-i--i--i-'],[-79,-76.2,chalk,'win','--i--i-i-']].reverse(),
  {e:east,a:-.9,b:7.6,plate:[-39.48,4.9,5.9],s:1});
  east.rect(5.42,6.38,4.2,5.6,.06,'plate15',white,undefined,1);
  const h=m.wall('x',-1,20.6),north=m.wall('z',-1,49.388);
  build('7',h,group(solid,20.6,0,0,-PI/2),sky,[56.6,70.4],[
    [49.4,51.6,1,'win','-w--d--'],[51.6,53.5,1,'bay'],[53.5,55.5,1,'win','w--w-d-'],[55.5,57.7,1,'win','--d--w-','',.9],[57.7,59.6,1,'win','-------'],[59.6,61.5,1,'balk'],
    [61.5,63.4,0,'balk'],[63.4,65.3,0,'bay'],[65.3,67.4,0,'win','-w-d--w'],[67.4,69.4,0,'win','d--w---'],[69.4,71.5,0,'win','--w--d-','',.9],[71.5,73.4,0,'bay'],[73.4,75.6,0,'win','-------'],[75.6,78.3,0,'balk']
  ],[[78.3,81.3,chalk,'win','i--i-i--i'],[81.3,84.3,chalk,'win','-i--i--i-'],[84.3,87.4,chalk,'win','--i--i-i-']],
  {e:north,a:20.6,b:29.8,plate:[22.4,4.9,49.38]});
  north.rect(21.92,22.88,4.2,5.6,.06,'plate21',white,undefined,1)
}
// What the balconies look at: the court over the car park. Sage and
// pale grey panels, white stairs with slits of windows, porches with a flat lid.
function acrossTheLawn(m,solid,winter){
  const rnd=seed(1505),sage=0xa6c6ba,pale=0xd3d2d2,n=house.wingLevels,top=tops.wing,lamp=seed(5);
  const face=(f,g,cols)=>cols.forEach(([a,b,paint,kind='win',no])=>{
    const c=(a+b)/2;
    if(kind==='log'){
      f.rect(a,b,0,1.4,0,'panel',plinth);f.rect(a,b,1.4,3.9,0,'panel',coal);
      for(let k=1;k<n;k++){f.rect(a,b,seam(k),seam(k+1),0,'panel',paint);f.rect(a+.06,b-.06,base(k)+.94,base(k)+2.14,.05,winter&&rnd()<.4?'widelit0':'wide'+(k%2),white,undefined,1)}
      f.rect(a,b,seam(n),top,0,'panel',paint);coping(f,a,b,top,winter);return
    }
    if(kind==='win'){
      f.rect(a,b,0,1.4,0,'panel',plinth);
      for(let k=0;k<n;k++){
        const lit=winter&&rnd()<.4,y=base(k),die=rnd(),e=.3,h=.56;
        f.rect(a,b,k?seam(k):1.4,seam(k+1),0,'panel',k?paint:coal);
        if(k&&die<.34)f.rect(c-h-e,c+h+e,y+.56,y+2.4,.03,'white',die<.23?chalk:slate,undefined,1);
        f.rect(c-h,c+h,y+.86,y+2.1,.06,lit?'lit'+Math.floor(rnd()*5):'win'+Math.floor(rnd()*4),white,undefined,1)
      }
      f.rect(a,b,seam(n),top,0,'panel',paint);coping(f,a,b,top,winter);return
    }
    // Stairs: they stand out and rise above the roof.
    const d=.6,high=tops.tower,w=.29;
    f.rect(a,b,0,3.2,d,'white',coal);
    for(const [u,v,side] of [[a,c,0],[c,b,1]]){
      const x=(u+v)/2+(side?-.1:.1);
      for(let k=0;k<=n;k++)f.rect(u,v,k?seam(k):3.2,k===n?high:seam(k+1),d,'panel',chalk);
      for(let k=1;k<n;k++){
        const y=base(k)+1.1+side*.5;f.rect(x-w,x+w,y,y+.66,d+.05,winter&&lamp()<.5?'slitlit':'slit',white,undefined,1);
        if((k+side)%3)f.rect(x-w,x+w,y+.66,y+house.floor-.3,d+.04,'white',slate,undefined,1)
      }
    }
    for(const [s,dir] of [[a,-1],[b,1]])f.cheek(s,0,high,-3,d,dir,chalk,.88);
    coping(f,a,b,high,winter,3,d);
    // The porch: a glazed box under a wide white lid, the number to its right.
    const q=group(g,-c,0,d);
    box(q,0x5d646b,0,1.3,.6,2.3,2.6,1.2);box(q,0xf6f7f8,0,2.8,1.05,3.9,.36,2.3);box(q,winter?snow:steel,0,winter?3.06:3,1.05,4,winter?.2:.06,2.4);
    box(q,winter?0xe9eef4:0xb9b7b2,0,.05,1.5,3,.1,1.9);for(const x of [-1.75,1.75])box(q,0xe6e9ec,x,1.35,2,.1,2.7,.1);
    f.rect(c-.6,c+.6,.12,2.36,d+1.22,'back0',white,undefined,1);for(const x of [-.86,.86])f.rect(c+x-.2,c+x+.2,.5,2.3,d+1.22,winter?'slitlit':'slit',white,undefined,1);
    f.rect(c-1.98,c-1.2,1.35,2.27,d+.03,'num'+no,white,undefined,1)
  });
  face(m.wall('x',1,-70.6),group(solid,-70.6,0,0,PI/2),[
    [-4.9,-.9,chalk,'stairs',4],[-6.8,-4.9,pale,'log'],[-9.2,-6.8,sage],[-11.6,-9.2,sage],[-14,-11.6,sage],[-16.4,-14,pale],[-18.8,-16.4,pale],
    [-22.8,-18.8,chalk,'stairs',5],[-25.2,-22.8,pale],[-27.6,-25.2,pale],[-29.6,-27.6,sage]
  ]);
  face(m.wall('z',-1,-.9),group(solid,0,0,-.9,PI),[
    [-41.8,-39.5,sage],[-44.1,-41.8,sage],[-46.4,-44.1,sage],[-50.4,-46.4,chalk,'stairs',2],[-52.3,-50.4,pale,'log'],[-54.7,-52.3,pale],[-57.1,-54.7,pale],[-59,-57.1,sage,'log'],
    [-61.4,-59,sage],[-63.8,-61.4,sage],[-67.8,-63.8,chalk,'stairs',3],[-70.6,-67.8,pale]
  ]);
  // Paths between the lawns, each on a slightly wider kerb.
  const way=(x0,x1,z0,z1)=>{for(const [e,y,color] of [[.13,.012,winter?snow:0xdedad2],[0,.02,winter?0xdfe5ee:0xb7b2ab]])m.emit([[x0-e,y,z0-e],[x1+e,y,z0-e],[x1+e,y,z1+e],[x0-e,y,z1+e]],[0,1,0],'white',color)};
  way(-66.6,-63.9,-31,-3.2);way(-63.9,-36.7,-5.7,-3.4);way(-52.3,-50.6,-21.2,-5.7);
  for(const z of [-20.8,-2.9])way(-69.2,-66.6,z-1.6,z+1.6);for(const x of [-48.4,-65.8])way(x-1.6,x+1.6,-3.4,-2.4);
  play15(solid,m,winter);
  // A brown arbour with a dark roof, a wooden shed for the bins, white globes.
  const b=group(solid,-48.2,0,-10),wood=0x8a5a3c;
  for(let i=0;i<6;i++){const t=i*PI/3;box(b,wood,1.6*Math.cos(t),1.15,1.6*Math.sin(t),.13,2.3,.13);if(i%3)box(b,0xa9714a,1.38*Math.cos(t+.52),.62,1.38*Math.sin(t+.52),.1,.5,1.5).rotation.y=-t-.52}
  cyl(b,0x4d4a4c,0,2.72,0,.05,2.25,.95,6);if(winter)cyl(b,snow,0,2.92,0,.04,1.75,.76,6);box(b,0xa9714a,0,.72,0,1,.08,1);box(b,wood,0,.36,0,.16,.7,.16);
  const k=group(solid,-44.4,0,-7.7);box(k,0x7b4433,0,.85,0,1.7,1.6,2.5);box(k,winter?snow:0x7d858c,0,1.76,0,2.2,winter?.24:.12,3);for(let i=0;i<7;i++)box(k,i%2?0xb46a4c:0xc47b58,.87,.86,-1.08+i*.36,.05,1.5,.3);
  for(const [x,z] of [[-50.1,-20.6],[-59,-6.2],[-63.2,-12.4],[-43.5,-6.2]]){box(solid,0x6d757c,x,1.5,z,.09,3,.09);leaf(solid,winter?0xffedc0:0xfbfdff,x,3.12,z,.24)}
}
// The playground everybody sees from the windows: red and yellow houses on
// stilts, a slide, a tunnel between them, swings, a motley fence.
function play15(solid,m,winter){
  const g=group(solid,-57.6,0,-15.9,PI/2),red=0xe8442f,sun=0xffc928,blue=0x2f86d6,green=0x4fb84a,W=6.6,D=9;
  m.emit([[-D/2,-W/2],[D/2,-W/2],[D/2,W/2],[-D/2,W/2]].map(([x,z])=>[-57.6+x,.026,-15.9+z]),[0,1,0],'white',winter?0xe6ecf4:0x6fa8b8);
  const roof=(x,y,z,r,h,color)=>{cyl(g,color,x,y+h/2,z,.02,r,h,4).rotation.y=PI/4;if(winter)cyl(g,snow,x,y+h*.63,z,.02,r*.8,h*.8,4).rotation.y=PI/4};
  const tower=(x,z,y,post,wall,top)=>{
    for(const a of [-.7,.7])for(const b of [-.7,.7])box(g,post,x+a,(y+1.5)/2,z+b,.16,y+1.5,.16);
    box(g,0x9a6a43,x,y,z,1.5,.12,1.5);for(const a of [-.7,.7])box(g,wall,x+a,y+.42,z,.08,.72,1.4);box(g,wall,x,y+.42,z-.7,1.4,.72,.08);
    roof(x,y+1.45,z,1.42,1.1,top)
  };
  tower(-1.9,.2,1.5,sun,red,red);tower(1.3,-.6,1.2,blue,sun,red);
  // The tunnel, the slide with its sides, a ladder on the other house.
  const tube=cyl(g,green,-.3,1.75,-.2,.42,.42,1.9,8);tube.rotation.z=PI/2;tube.rotation.y=.24;
  const slide=group(g,-1.9,.86,2.1);slide.rotation.x=.56;box(slide,sun,0,0,0,.7,.07,2.9);for(const k of [-.37,.37])box(slide,red,k,.12,0,.07,.28,2.9);
  const steps=group(g,1.3,.6,.5);steps.rotation.x=-.42;for(const k of [-.35,.35])box(steps,red,k,0,0,.08,1.4,.08);for(let i=0;i<4;i++)box(steps,blue,0,-.5+i*.33,0,.7,.06,.06);
  // A little shop, then swings.
  box(g,sun,2.2,.7,3.1,1.3,1.4,1.2);box(g,0x5a3a2c,2.2,.85,3.71,.7,.5,.02);box(g,blue,2.2,.55,3.75,1.1,.08,.24);roof(2.2,1.4,3.1,1.15,.8,red);
  for(const a of [-1,1])for(const b of [-1,1])box(g,blue,.1+a*1.3,1.1,-3.1+b*.45,.1,2.3,.1).rotation.x=-b*.36;box(g,red,.1,2.18,-3.1,2.8,.12,.12);
  for(const a of [-.6,.6]){box(g,sun,.1+a,.55,-3.1,.5,.07,.24);for(const b of [-.2,.2])box(g,0x8b949b,.1+a+b,1.36,-3.1,.025,1.6,.025)}
  const pale=[red,sun,blue,sun,green,sun];let i=0;
  const picket=(x,z,side)=>box(g,pale[i++%6],x,.42,z,side?.06:.42,.62,side?.42:.06);
  for(let x=-W/2+.35;x<W/2;x+=.74){picket(x,D/2);if(Math.abs(x)>.8)picket(x,-D/2)}for(let z=-D/2+.4;z<D/2;z+=.86){picket(-W/2,z,1);picket(W/2,z,1)}
}
// The school over the road: cream blocks at different depths, a dusty red
// stair tower with a clock, the gym on an orange foot.
function schoolhouse(m,solid,winter,glow){
  const {x0,x1,z0,h}=front.school,rnd=seed(42),cream=0xfbeccb,rose=0xb9585c,orange=0xe2824f,cap=winter?snow:0x8a6a5c;
  const at=d=>m.wall('z',-1,z0+d);
  const roof=(f,a,b,y,depth=2)=>{f.rect(a,b,y-.08,y+(winter?.3:.16),.14,'white',cap,undefined,1);f.shelf(a,b,y-.08,0,.14,-1,cap,.6);f.shelf(a,b,y+.16,-depth,.14,1,cap)};
  // A block shows its flanks where it stands in front of its neighbour.
  const flank=(f,a,b,y,d,color)=>{f.cheek(a,0,y,-d,0,-1,color,.8);f.cheek(b,0,y,-d,0,1,color,.88)};
  const rooms=(f,a,b,n,paint,foot,top)=>{
    const w=(b-a)/n;f.rect(a,b,0,.7,.05,'white',0x9b8a80);
    for(let i=0;i<n;i++)for(let k=0;k<4;k++){
      const red=paint(i,k),lit=winter&&rnd()<.4;f.rect(a+i*w,a+i*w+w,k?.7+k*3:.7,k===3?12.4:3.7+k*3,0,(red?'schred':'sch')+(lit?'lit':red?0:rnd()<.35?1:0),white,undefined,1);
      if(!red&&(i*3+k)%7===2)f.rect(a+i*w+w*.12,a+i*w+w*.88,.7+k*3+.25,.7+k*3+.62,.03,'white',i%2?orange:rose,undefined,1)
    }
    f.rect(a,b,12.4,top,0,'white',paint(-1)?rose:cream);roof(f,a,b,top)
  };
  let f=at(.6);rooms(f,-34,-3,10,(i,k)=>i===5||i===-1&&false,0,h);
  f=at(-1.4);rooms(f,x0,-34,5,(i)=>i!==0&&i!==4,0,h+.9);flank(f,x0,-34,h+.9,4,rose);
  // Stair tower. Its top is cut at a slant.
  f=at(-1);f.face([[-3,0],[2.4,0],[2.4,16.4],[-3,14.9]],0,'white',rose,undefined,q=>.86+.14*Math.min(1,q[1]/3));
  f.cheek(-3,0,14.9,-4,0,-1,rose,.8);f.cheek(2.4,0,16.4,-4,0,1,rose,.9);f.face([[-3,14.9],[2.4,16.4],[2.4,16.75],[-3,15.25]],.12,'white',cap,undefined,1);
  f.rect(-1.65,1.05,11,13.7,.05,'clock',white,undefined,1);for(let k=0;k<3;k++)for(const s of [-1.5,.5])f.rect(s,s+1,2.6+k*2.7,3.8+k*2.7,.03,winter?'lit1':'win0',white,undefined,1);
  // Glazed hall with the main entrance.
  f=at(2.6);for(let i=0;i<5;i++)for(let k=1;k<3;k++)f.rect(2.4+i*2.32,4.72+i*2.32,.4+k*3.1,3.5+k*3.1,0,'schhall',white,undefined,1);
  f.rect(2.4,14,0,3.5,0,'white',cream);f.rect(2.4,14,9.7,10.4,0,'white',rose);roof(f,2.4,14,10.4);
  f.rect(5.4,11,.3,3.1,.05,'schdoor',white,undefined,1);
  const s=group(solid,8.2,0,z0+2.6,PI);
  box(s,winter?0xe9eef4:0xc9c2b6,0,.08,1.6,7.4,.16,3.2);box(s,winter?0xe9eef4:0xd3ccc0,0,.22,1.3,6.6,.14,2.6);
  box(s,0xf6f3ea,0,3.5,1.5,7,.36,3.1);box(s,rose,0,3.5,3.06,7.06,.14,.04);if(winter)box(s,snow,0,3.76,1.5,7,.18,3.1,.06);
  for(const k of [-3.2,3.2])cyl(s,0xf1ede2,k,1.8,2.8,.16,.16,3.2,10);
  for(const k of [-2.2,2.2]){cyl(s,orange,k,.55,2.2,.42,.32,.6,12);for(let i=0;i<7;i++)leaf(s,winter?snow:i%2?0x5da04f:0xf0c040,k+.25*Math.cos(i*.9),.92+.08*(i%2),2.2+.25*Math.sin(i*.9),.2,.17,.2)}
  // The gym: windows high up, a children's mosaic of the sun on the orange foot.
  f=at(0);f.rect(14,x1,0,3,.1,'white',orange,undefined,q=>.86+.14*Math.min(1,q[1]/2));f.shelf(14,x1,3,0,.1,1,winter?snow:orange);f.rect(14,x1,3,4.4,0,'white',cream);
  for(let i=0;i<8;i++)f.rect(14+i*2,16+i*2,4.4,7.8,0,'schgym',white,undefined,1);
  f.rect(14,x1,7.8,8.3,.04,'white',rose);f.face([[14,8.3],[x1,8.3],[x1,10],[14,11.4]],0,'white',cream);
  f.face([[14,11.32],[x1,9.92],[x1,10.3],[14,11.7]],.14,'white',cap,undefined,1);f.cheek(14,0,11.4,-3,0,-1,cream,.82);
  const w=group(solid,18.4,1.5,z0-.12,PI);cyl(w,0xffd24a,0,0,0,.62,.62,.03,18).rotation.x=PI/2;
  for(let i=0;i<12;i++){const a=i*PI/6;const r=box(w,i%2?0xfff1c9:0xffd24a,.98*Math.cos(a),.98*Math.sin(a),0,.42,.12,.03);r.rotation.z=a}
  for(const [x,y,k] of [[-3,.2,0x5fb0d8],[-4.6,-.3,0x7fc36a],[3,.1,0x7fc36a],[4.7,.35,0x5fb0d8]]){for(const t of [-1,1])leaf(w,k,x+t*.3,y+.1,0,.34,.24,.03).rotation.z=t*.5;leaf(w,0x5a4a52,x,y,0,.06,.34,.05)}
  // Flagpole with the school's own flag: a sun on blue.
  const p=group(solid,-6.5,0,z0-4.6);cyl(p,0xb4b1ab,0,.12,0,.5,.6,.24,14);rod(p,0xe3e8ec,[0,.2,0],[0,10.4,0],.055);ball(p,0xffcf4a,0,10.45,0,.12);
  const X=t=>-6.5-.06-t*2.3,Z=t=>z0-4.6+.17*t*Math.sin(t*7.5),Y=t=>-.3*t*t+.05*Math.sin(t*7),lit=(a,b,k)=>new T.Color(k).multiplyScalar(.9+.55*Math.cos((a+b)*3.75));
  for(let i=0;i<9;i++){
    const a=i/9,b=(i+1)/9,sheet=[[X(a),10.05+Y(a),Z(a)],[X(b),10.05+Y(b),Z(b)],[X(b),8.6+Y(b),Z(b)],[X(a),8.6+Y(a),Z(a)]],k=lit(a,b,0x4a9fd8);
    glow.fan(sheet,k);glow.fan(sheet.reverse(),k)
  }
  const disc=[];for(let i=0;i<12;i++){const a=i*PI/6,t=.46+.17*Math.cos(a);disc.push([X(t),9.32+Y(t)+.4*Math.sin(a),Z(t)-.05])}
  glow.fan(disc,0xffd24a)
}
// The street goes on to the west: red, white and green houses in the haze.
function beyond(m,winter){
  const rnd=seed(1311),w=2.75;
  for(const [x0,x1,z0,z1,n,low,high] of [[-99,-66,92,102,10,'r','w'],[-146,-108,90,100,9,'w','g'],[-132,-96,-6,3,9,'p','d'],[58,94,90,100,10,'w','r']]){
    const top=1.4+2.3*n+1.4;
    for(const [axis,sign,at,s0,s1] of [z0>60?['z',-1,z0,x0,x1]:['z',1,z1,x0,x1],x0<0?['x',1,x1,z0,z1]:['x',-1,x0,z0,z1]]){
      const f=m.wall(axis,sign,at),cols=Math.round((s1-s0)/w),d=(s1-s0)/cols;f.rect(s0,s1,0,1.4,0,'white',plinth);
      for(let i=0;i<cols;i++)for(let k=0;k<n;k++){
        const bays=i%5===2&&cols>4,id=k?k>n-4?high:low:'c',lit=winter&&!bays&&rnd()<.34;
        f.rect(s0+i*d,s0+i*d+d,1.4+2.3*k,3.7+2.3*k,0,bays?'farbay':lit?'farlit'+id:'far'+id+0,white)
      }
      f.rect(s0,s1,1.4+2.3*n,top,0,'white',high==='r'?0xd0555a:high==='g'?0x74aaa4:high==='d'?0x60606a:0xf4f3f4);f.rect(s0,s1,top,top+.25,.06,'white',winter?snow:steel,undefined,1)
    }
  }
}

// Soft lamplight by the doors. Lili's is warmer and brighter.
function lamplight(winter){
  const map=texture(64,64,(c,w)=>{
    const g=c.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);g.addColorStop(0,'#fff');g.addColorStop(.35,'#777');g.addColorStop(1,'#000');c.fillStyle=g;c.fillRect(0,0,w,w)
  });
  const pos=[],uv=[],col=[],idx=[],C=new T.Color();
  // `flat`: the middle of the picture only, an even patch of light.
  const add=(p,k,color,flat)=>{
    const i=pos.length/3;C.set(color).multiplyScalar(k);
    p.forEach((q,j)=>{pos.push(...q);uv.push(...(flat?[.5,.5]:unit[j]));col.push(C.r,C.g,C.b)});idx.push(i,i+1,i+2,i,i+2,i+3)
  };
  for(const e of entrances){
    const mine=e.id===homeId,k=mine?(winter?.48:.22):winter?.2:0;if(!k)continue;
    const g=(x,z)=>e.side==='x'?[e.x+z,e.z-x]:[e.x-x,e.z-z],P=(x,y,z)=>{const [a,b]=g(x,z);return [a,y,b]},w=mine?2.3:1.7;
    add([P(-w,.03,2.7),P(w,.03,2.7),P(w,.03,-.9),P(-w,.03,-.9)],k*.8,0xffb45c);
    // A halo round each of our two lanterns.
    if(mine)for(const q of [-1.46,1.42])add([P(q-.62,1.32,.41),P(q+.62,1.32,.41),P(q+.62,2.56,.41),P(q-.62,2.56,.41)],winter?.62:.34,0xffb45c);
    if(!mine)continue;
    // Behind our own glass is a real room, see door-parts.js: only the gleam of the sky lies on it.
    for(const [a,b,c,d] of [[-1.32,-.54,.31,2.09],[.54,1.32,.31,2.09],[-1.32,-.46,2.17,2.54],[.46,1.32,2.17,2.54],[-.4,.4,2.17,2.54]]){
      add([P(a,c,-R-.49),P(b,c,-R-.49),P(b,d,-R-.49),P(a,d,-R-.49)],.013,0xcfe6ff,true);
      const l=b-a,h=Math.min(d-c,1.1),q=h*.42;for(const [u,v] of [[.3,.2],[.62,.07]])add([P(a+l*u-q*.5,d-h,-R-.488),P(a+l*(u+v)-q*.5,d-h,-R-.488),P(a+l*(u+v)+q*.5,d,-R-.488),P(a+l*u+q*.5,d,-R-.488)],.04,0xdcefff,true)
    }
  }
  // Two rounds of light on the floor of the passage, and the back doors at dusk.
  const {arch}=front,c=(arch.x0+arch.x1)/2,pool=(x,z,a,b,k)=>add([[x-a,.03,z+b],[x+a,.03,z+b],[x+a,.03,z-b],[x-a,.03,z-b]],k,0xffb45c);
  for(const z of [arch.z0+2.2,arch.z1-2.2])pool(c,z,1.3,1.9,winter?.3:.22);
  if(winter)for(const d of front.backDoors)d.side==='x'?pool(d.x-.95,d.z,1.25,1.5,.17):pool(d.x,d.z+.95,1.5,1.25,.17);
  // The glass of the balcony with the geraniums: slanting gleams on its front, and
  // the light of its lamp in winter.
  const X=house.long.x0-.665,G=base(geranium.floor)+.02;
  for(const [z,w] of [[-11.14,.3],[-10.74,.1],[-10.18,.2]])add([[X,G,z],[X,G,z+w],[X,G+2.2,z+w+.42],[X,G+2.2,z+.42]],.02,0xd9efff,true);
  if(winter)add([[X,G-.5,-12],[X,G-.5,-8.7],[X,G+2.7,-8.7],[X,G+2.7,-12]],.13,0xffb45c);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);
  const m=new T.Mesh(g,new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending}));
  m.renderOrder=2;return m
}

export function makeHouses(season){
  const winter=season==='winter',root=new T.Group(),solid=group(root),sitter=group(root),{rects,material}=atlas(winter),back=atlasStreet(winter);
  root.name='Houses';
  const near=mason(rects),far=mason(rects),ghost=mason(rects);
  build17(near,ghost,solid,winter);catOnSill(solid,sitter,winter);
  const {x0,z0,z1}=substation;
  near.wall('x',-1,x0).rect((z0+z1)/2-.36,(z0+z1)/2+.36,1.62,2.13,-.02,'plateA',white,undefined,1);
  street(far,ghost,winter);beyond(far,winter);
  // The booth is furniture of the yard, so it does cast a shadow.
  const hut=group(root);booth(hut,winter,seed(17));
  // The street side: painted walls, things on them, and what glows by itself.
  const outer=mason(back.rects),things=group(root),glow=glowing();
  streetSide(outer,things,winter,glow);passage(outer,things,winter,glow);besides(outer,things,winter);acrossTheLawn(outer,things,winter);schoolhouse(outer,things,winter,glow);
  // Named, so that the scene may hide what stands behind the house.
  const named=(mesh,name)=>{mesh.name=name;mesh.castShadow=false;return mesh};
  named(bake(solid),'YardThings');named(bake(things),'StreetThings');named(bake(sitter),'Sitter');
  root.add(named(near.build(material),'YardWalls'),named(far.build(material),'FarHouses'),named(outer.build(back.material),'StreetWalls'),named(glow.build(),'Glow'),named(lamplight(winter),'Lamplight'));
  return {
    root,sitter,
    catWindow:{x:home.x-R,y:base(1)+1.47,z:home.z},
    door:{x:home.x-R-.43,y:1.25,z:home.z},
    balcony:{x:house.long.x0-.5,y:base(geranium.floor)+1.1,z:(geranium.z0+geranium.z1)/2}
  }
}
