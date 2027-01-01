import * as T from 'three';
import {joint,fresh} from '../nook-things.js';
import {ball,cyl,box,group,torus,rod,bake} from '../kit.js';
import {cooks,bowl,table,stove,MIX,SECRET,POUR,FRY,TOSS,TOP,FEAST} from './pancakes.js';
import {makeCake,platter,fryingPan} from './pancakes-cake.js';
import {breakfastDishes} from './breakfast-dishes.js';
import {controls} from './pancakes-menu.js';
export {pancakesIcons} from './pancakes-menu.js';
export const pancakesGaps={'cake-clink':.06,'cake-whip':.10,'cake-flip':.15,'cake-sizzle':.38,'cake-crunch':.45,'cake-pick':.14,'cake-wobble':.2};
export function pancakesRecipes({tone,puff}){
  return {
    'cake-clink'(t,g){tone(t,810,.087,.11*g,{to:730});tone(t+.016,1860,.09,.05*g);puff(t,4300,.08,.07*g)},
    'cake-crunch'(t,g){
      // A soft bite, then a few small irregular snaps of the crust.
      tone(t,240,.096,.075*g,{to:108});
      for(const [d,h,v] of [[0,1250,.21],[.025,3100,.105],[.069,2080,.14],[.093,1500,.11],[.342,1130,.086],[.389,2350,.055],[.68,1410,.06]])
        puff(t+d,h,.071,v*g,{q:1.3,to:h*.63,attack:.004})
    },
    'cake-pick'(t,g){tone(t,470,.15,.12*g,{to:975});puff(t,2400,.044,.051*g)},
    'cake-wobble'(t,g){tone(t,330,.18,.083*g,{to:212,trill:30})},
    'cake-whip'(t,g){puff(t,1100,.21,.16*g,{to:360,attack:.02});tone(t+.12,190,.11,.045*g,{to:290})},
    'cake-flip'(t,g){puff(t,2300,.27,.11*g,{to:580,attack:.14});tone(t,240,.245,.09*g,{to:678})},
    'cake-sizzle'(t,g){puff(t,7200,.59,.043*g,{attack:.085});puff(t+.28,4800,.28,.058*g)}
  }
}
const {min,max,cos,sin,PI}=Math,tau=2*PI,up=PI/2,cream=0xfff4c9,teal=0x4eb1ad;
const clamp=x=>max(0,min(1,x));
function ring(p,c,y,r,s){const a=torus(p,c,0,y,0,r,s);a.rotation.x=up;return a}
function prep(root){
  const block=group(root),mix=group(block),wire=group(block),flour=group(block);
  box(mix,0xad7546,0,-.006,.019,.35,.018,.336,.009);
  cyl(mix,teal,0,.066,0,.143,.094,.12,40);
  ring(mix,0xffe49a,.093,.133,.006);ring(mix,0xdaecdb,.125,.141,.005);
  for(let i=0;i<22;i++)ball(mix,cream,.123*cos(i*tau/22),.069,.123*sin(i*tau/22),.005);
  cyl(mix,0xfff5d9,0,.128,0,.136,.133,.005,48);bake(mix);
  const liquid=cyl(block,0xffd996,0,.132,0,.131,.131,.003,48);
  const clumps=Array.from({length:12},(_,i)=>ball(block,i>=2?0xfff6d9:0xf39b26,0,0,0,.024,.009,.02));
  const eggs=group(block);for(const i of [-1,1]){
    const half=ball(eggs,0xf9ce9d,.03*i,0,0,.032,.044,.033);half.rotation.z=-.4*i
  }
  cyl(wire,0xcb4945,0,.128,0,.011,.011,.123);
  cyl(wire,0xf3ba54,0,.082,0,.012,.012,.015);
  for(let i=0;i<4;i++){
    const t=torus(wire,0xe5e6e1,0,.038,0,.021,.0025);t.scale.y=1.8;t.rotation.y=i*PI/4
  }
  bake(wire);
  const jug=group(block);cyl(jug,0xe5fafb,0,0,0,.035,.041,.108);
  ring(jug,teal,.053,.034,.005);ring(jug,teal,-.033,.039,.009);
  torus(jug,teal,.038,0,0,.024,.005);bake(jug);
  const stream=cyl(block,0xfff9db,0,.169,0,.012,.009,.098);
  box(flour,0xffd893,0,0,0,.091,.124,.05,.01);
  box(flour,0xb65543,0,.044,0,.093,.018,.053,.002);
  ball(flour,0xfff0cb,0,0,.026,.026,.023,.004);
  const spoon=group(block);ball(spoon,0xd0e2e3,0,0,0,.036,.012,.05);
  ball(spoon,cream,0,.011,0,.031,.014,.04);rod(spoon,0xc4daeb,[0,0,0],[.142,.01,0],.009);
  const powder=Array.from({length:17},()=>ball(block,0xfff8e5,0,0,0,.009));
  return {block,update(q,kind,age,time,spin){
    const s=q.step,k=clamp(age/.71),a=spin+q.amount*.19;
    liquid.visible=!!q.items[1]||!!s;
    wire.visible=s===MIX||s===SECRET;
    wire.position.set(cos(a)*.068,.125,sin(a)*.068);wire.rotation.z=-.52;
    const done=s===SECRET||s===MIX&&q.amount>=7;
    clumps.forEach((b,i)=>{
      b.visible=!done&&(s?i<12-q.amount*1.5:i<q.items[0]||i>=2&&i<2+q.items[2]*4+q.items[3]*2);
      const r=i%2?.082:.05;b.position.set(cos(a+i*2.4)*r,.134,sin(a+i*2.4)*r)
    });
    eggs.visible=!s&&kind===0&&k<1;eggs.position.set(0,.207+.067*sin(k*PI),0);eggs.scale.x=1+sin(PI*k)*.9;
    jug.visible=!s&&kind===1&&k<1;jug.position.set(-.07,.247,-.02);jug.rotation.z=-1.12*sin(PI*k)-.38;
    stream.visible=jug.visible&&k>.13&&k<.85;
    flour.visible=!s&&kind===2&&k<1;flour.position.set(-.048,.227,-.035);flour.rotation.z=-2.24+sin(time*31)*.13;
    spoon.visible=!s&&kind===3&&k<1;spoon.position.set(.028,.20,0);spoon.rotation.x=PI*k;
    powder.forEach((p,i)=>{
      p.visible=!s&&age<1.1&&kind===2;
      const r=.02+age*(i%4+.8)*.061;p.position.set(r*cos(i*7),.154+(.11+sin(i*8)*.07)*sin(PI*age),r*sin(i*7));p.scale.setScalar(.002+max(0,1-age)*.015)
    })
  }}
}
function makeStation(tools,models){
  const root=new T.Group();root.rotation.y=-up;
  function place(p,y=0){return group(root,p.z,p.y+y,-p.x)}
  const shelf=place(table),board=group(shelf);
  cyl(board,0xd39758,0,-.13,0,.062,.09,.15);
  cyl(board,0xad6835,0,-.032,0,.232,.206,.039,48);
  cyl(board,0xf8ce91,0,-.012,0,.232,.232,.014,48);
  for(let i=0;i<28;i++)ball(board,0xfbd89a,.222*cos(i*tau/28),-.026,.222*sin(i*tau/28),.015,.009,.015);
  bake(board);
  const plate=platter(shelf);bake(plate);
  const pan=fryingPan(place(stove));bake(pan);
  const bowlSet=prep(place(bowl)),cake=makeCake(root);
  let dishes=null;
  const spoon=group(root);
  ball(spoon,0x8297a4,0,0,0,.043,.03,.048);
  rod(spoon,0xe1e6e2,[.03,0,0],[.21,.086,0],.009);
  cyl(spoon,0xffe098,0,.018,0,.038,.03,.009);
  const pour=cyl(root,0xffdf90,stove.z,stove.y+.10,-stove.x,.009,.018,.15);
  const bubbles=Array.from({length:13},(_,i)=>ball(root,0xffeab2,stove.z+cos(i*2.4)*(.06+.014*(i%5)),stove.y+.03,-stove.x+sin(i*2.4)*(.06+.014*(i%5)),.004));
  // A stool is brought over for each little guest. No permanent collider.
  const stools=cooks.map(()=>{
    const stool=group(root);
    cyl(stool,0xbc7952,0,.352,0,.058,.081,.64);
    cyl(stool,0xb57852,0,.054,0,.14,.16,.055);
    cyl(stool,0xdfae7b,0,.603,0,.177,.151,.074);
    cyl(stool,0x56b8bc,0,.65,0,.173,.183,.052);
    ring(stool,cream,.658,.173,.005);bake(stool);return stool
  });
  const saucer=group(root);
  cyl(saucer,0x7bc0cb,0,-.011,0,.103,.078,.02,24);
  cyl(saucer,0xfff6e5,0,0,0,.098,.091,.005,24);
  const bone=group(saucer);bone.position.y=.014;
  box(bone,0xc8833e,0,0,0,.117,.024,.045,.008);
  for(const i of [-1,1])for(const j of [-1,1])ball(bone,0xe2ab65,.056*i,0,.019*j,.027,.015,.022);
  const vec=new T.Vector3(),gifts=cooks.map(()=>{
    const bundle=group(root);
    const packets=[group(bundle),group(bundle),group(bundle),group(bundle),group(bundle)];
    ball(packets[0],0xf7d7a6,0,.026,0,.032,.043,.032);
    cyl(packets[1],0xf7fffb,0,.028,0,.039,.041,.115);
    ring(packets[1],teal,.079,.039,.008);
    box(packets[2],0xffdd8a,0,.035,0,.072,.126,.065,.008);
    box(packets[2],0xbe4851,0,.071,0,.078,.02,.072);
    for(const i of [-1,1])box(packets[3],cream,.026*i,.024,0,.051,.052,.052,.004);
    box(packets[4],0xdf83a2,0,-.037,0,.078,.196,.058,.017);
    box(packets[4],0xea96ba,0,-.104,.036,.08,.07,.13,.029);
    for(const i of [0,1])box(packets[4],cream,0,.047-.024*i,0,.08,.011,.065,.004);
    return {bundle,packets,smell:Array.from({length:7},(_,i)=>ball(root,i%2?0xfaba57:0xffedaf,0,0,0,.018))}
  });
  function draw(g,w,controller,state,time){
    const q=g.q,s=q.step,t=q.age,fly=s===TOSS,ending=s===FEAST,drawSecret=g.angle();
    const diners=ending&&g.diners?g.diners():null;
    for(let j=0;j<cooks.length;j++){
      const h=cooks[j],job=g.trips[h],{bundle,packets,smell}=gifts[j],b=w.body(h);
      const stool=stools[j];stool.visible=!!(ending&&h!=='girl'&&(diners?diners.includes(h):q.crew[h])&&b&&b.y>.1);
      if(stool.visible){stool.position.set(b.z,0,-b.x);stool.scale.y=min(1,b.y/.68)}
      bundle.visible=!!(job&&b&&job.returning);
      for(const orb of smell)orb.visible=!!(b&&job&&!job.returning);
      if(!b||!job)continue;
      if(!job.returning){
        for(let i=0;i<smell.length;i++){
          const k=(i+1)/8,a=time*6+i;
          const x=job.i<2?3.32:job.i===4?4.05:5.59,z=job.i<2?-2:job.i===4?-1.23:-1.43;
          smell[i].position.set(b.z+(z-b.z)*k+.04*cos(a),.41+.35*k+.07*sin(a),-b.x-(x-b.x)*k);
          smell[i].scale.setScalar(.015+.009*sin(a))
        }
      }else{
        packets.forEach((p,k)=>p.visible=k===job.i);
        const front=h==='girl'?.31:h==='dog'?.354:.26;
        bundle.position.set(b.z+front*cos(b.heading),(h==='girl'?.76:.33)+.02*sin(time*12),-b.x-front*sin(b.heading));bundle.rotation.y=b.heading+up
      }
    }
    const preview=controller.stroke,land=s>=TOP,visible=s>=MIX&&s<=FRY;
    pan.visible=visible||s===TOSS;pan.rotation.z=fly?-.41*sin(clamp(t/.42)*PI):0;
    bowlSet.block.visible=!s||s===MIX||s===SECRET&&!drawSecret;
    if(bowlSet.block.visible)bowlSet.update(q,state.kind,state.age,time,controller.spin);
    const shake=fly?1:0;
    shelf.visible=s>=TOSS;plate.position.x=shake*q.plate*.15;
    board.visible=land;
    const pancake=cake.root;
    pancake.visible=drawSecret||s>=POUR;
    const progress=s===POUR?.18+.18*q.amount:1;
    pancake.scale.setScalar(progress);
    const u=fly?clamp(t/1.57):land?1:0;
    const cross=u*u*(3-2*u);
    pancake.position.set(stove.z+(table.z-stove.z)*cross+(fly?q.offset*.15*cross:0),
      stove.y+.023+(table.y-stove.y+.008)*cross+3.14*u*(1-u),-stove.x+(stove.x-table.x)*cross);
    pancake.rotation.x=fly?tau*u:0;
    if(fly&&g.mine()){
      // Two views of one throw. Exit past the rim of the cook's screen,
      // enter from above the other plate, even on a narrow phone.
      const launch=q.cook===w.me()&&t<.68,k=launch?clamp(t/.52):clamp((1.57-t)/1.32);
      const p=launch?stove:table;
      pancake.position.set(p.z+(launch?0:q.offset*.15),p.y+.031+.17*sin(k*PI),-p.x-k*k*.82);
      pancake.rotation.x=(launch?-1:1)*k*PI
    }
    const miss=land&&s===TOP&&q.miss&&t<1.12;
    if(miss){
      const h=cooks[q.receiver],m=models[h];if(m)fresh(m);const head=m&&joint(m,'Head');
      if(head){
        head.getWorldPosition(vec);pancake.position.set(vec.z,vec.y+.12,-vec.x);pancake.rotation.x=-.2
      }
    }
    if(pancake.visible)cake.update(g,preview,drawSecret,!drawSecret&&s<TOSS);
    for(let i=0;i<bubbles.length;i++){
      const b=bubbles[i],k=(t*.7+i*.372)%1;b.visible=s===FRY&&k<.78;
      b.scale.setScalar(.009*sin(PI*min(1,k/.78)))
    }
    spoon.visible=s===POUR;pour.visible=s===POUR&&q.amount>0;
    if(spoon.visible){
      spoon.position.set(stove.z+.022+.025*cos(q.amount*1.8),stove.y+.181,-stove.x);spoon.rotation.z=.31*q.amount;
      pour.position.x=spoon.position.x-.025
    }
    saucer.visible=ending&&(!g.meal||g.meal.phase==='idle')&&cooks[q.receiver]==='dog';
    if(saucer.visible)saucer.position.set(table.z+.10,.811,-table.x+.25);
    if(ending&&g.meal&&g.meal.phase!=='idle'&&!dishes)dishes=breakfastDishes(root,cake,models);
    if(dishes)dishes.update(g,w,ending);
    controller.surface=pancake
  }
  return {root,draw,dispose(){cake.dispose();if(dishes)dishes.dispose()}}
}
export function pancakesParts({scene,tools,models}){
  let station=null;
  const ui=controls(tools),state={age:5,kind:-1};let game=null,clock=0;
  function clear(){game=null;ui.close();if(station)station.root.visible=false}
  return {
    update(dt,t,g,w,camera){
      if(!g||!g.q.sid){if(game)clear();return}
      if(!station){station=makeStation(tools,models);scene.add(station.root)}
      game=g;state.age+=dt;clock+=dt;
      const root=station.root;root.visible=g.mine()||tools.seen(stove.x,stove.z);
      if(root.visible)station.draw(g,w,ui,state,clock);
      ui.update(g,w,camera,dt)
    },
    event(n,d){
      if(n==='close')ui.close();
      if(n==='add'){state.age=0;state.kind=d.i;tools.play(d.i===0?'cake-clink':'cake-whip',bowl)}
      if(n==='mix')tools.play('cake-whip',bowl,.64);
      if(n==='phase'){
        if(d.n===TOSS)tools.play('cake-flip',stove);
        if(d.n===FRY)tools.play('cake-sizzle',stove);
        if(d.n===TOP||d.n===FEAST){tools.play('cake-clink',table);tools.hearts(table.x,table.y+.09,table.z)}
      }
      if(n==='bite')tools.play('cake-crunch',table,.86);
      if(n==='choice')tools.play(d.right?'cake-pick':'cake-wobble',null,.72);
      if(n==='full'){tools.hearts(table.x,table.y+.09,table.z);tools.play('cake-clink',table)}
      if(n==='joke'){ui.surprise(d.i);tools.play('cake-flip',bowl,.57)}
    },
    clear,dispose(){clear();if(station)station.dispose()}
  }
}
