// The big sketchbook on the nursery rug. See paint-book.js for the four pencils, paint-parts.js
// for the paper and cinema-parts.js for the same projector (and the real shadows) as in the cinema.
import {makeBook,artists} from './paint-book.js';
import {plain} from '../yard/antics.js';
export const paintMedals=[
  {id:'paint-beast',name:'Чудо-зверь',hint:'Разверни все три части смешного зверя!',icon:'paint-beast'},
  {id:'paint-show',name:'Театр теней',hint:'Прыгни в луче своего рисунка!',icon:'paint'}
];
export const rug={x:8.48,z:-2.74};
const {min,max,sin,hypot}=Math;
const seats=[{x:8.4,z:-3.27},{x:8.4,z:-2.22},{x:8.06,z:-2.76},{x:8.74,z:-3.53}];
export function makePaint({w,tell,emit}){
  // Do not cover the surprise (or the beam) with the medal that it earns.
  const earned=[];
  const book=makeBook({w,tell,emit(kind,d){if(kind==='medal'){if(earned.indexOf(d.id)<0)earned.push(d.id)}else emit(kind,d)}});
  const {n,mine}=book,me=w.me(),pose=Object.assign({},plain);
  const lamp=()=>!w.projectorTaken||!w.projectorTaken();
  // A room-wide show always takes precedence over a local storybook.
  // The same hook feeds the album's borrowed optics before the cinema opens.
  w.albumOnWall=()=>!!(book.onWall()&&n.mode&&book.visible());
  w.picture=()=>{
    if(!lamp())return null;
    if(w.albumOnWall())return n;
    return w.artPicture&&w.artPicture()||null
  };
  const now={aspect:4/3,aim:[.30,.66,.10,.90][mine]};
  const enough=b=>b&&hypot(b.x-rug.x,b.z-rug.z)<1.6;
  function* sit(k){
    const b=w.lead();
    yield* k.bring(b,rug,2.25,.14,8);
    if(!enough(b)||w.other(b))return;
    yield* k.look(b,{x:9,z:-2.55},.12);book.open()
  }
  const go=()=>w.play(sit,{soft:true,name:'paint'});
  const remove=b=>{if(b&&b.fun===pose)b.fun=null};
  function release(){
    if(!n.open)return;
    const b=w.lead();remove(b);book.close();
    for(const id of earned)emit('medal',{id});earned.length=0;
    if(b&&!w.away(b)){b.y=b.floor=w.nav.move(b,0,0);b.air=false;b.v=b.windup=0}
  }
  function project(on){
    if(on&&!lamp()){emit('taken');return false}
    return book.project(on)
  }
  function hop(){
    const b=w.lead();if(!b||!n.wall||b.air||!w.leap(b))return;
    emit('hop');if(earned.indexOf('paint-show')<0)earned.push('paint-show')
  }
  function aim(x){if(n.wall)now.aim=max(0,min(1,x))}
  function tick(dt,push,input){
    book.tick();if(!n.open)return;
    const b=w.lead();if(!b||w.other(b)){release();return}
    if(n.wall&&(!lamp()||!book.visible())){project(false);emit('taken')}
    if(n.wall){
      remove(b);
      if(input&&input.a)aim(now.aim+input.a*dt);
      // A small cat needs to be closer to the light than the girl for its ears to reach the paper.
      const x=me==='girl'?8.69:me==='dog'?8.19:8.04,z=-3+(1.99*now.aim-.63)*(x-7.42)/2.565;
      if(w.kit.go(b,{x,z},2.1,dt,.045))w.kit.face(b,{x:x+.25,z:z+(now.aim<.5?1:-1)},dt);
      return
    }
    if(!w.kit.go(b,seats[mine],1.6,dt,.07)){remove(b);return}
    w.kit.face(b,{x:rug.x+.22,z:rug.z+.03},dt);
    if(!b.air&&(!b.fun||b.fun===pose)){
      pose.k=1;pose.hx=.19;pose.hz=.07*sin(w.time*2);pose.wag=.5;
      if(me==='girl'){
        pose.hip=pose.bend=pose.feet=1;pose.hipy=.17;pose.hipz=-.05;pose.ux=-.12;pose.vx=.12;
        pose.uy=pose.vy=.04;pose.uz=pose.vz=.43;pose.toe=-.35;
        pose.right=1;pose.rx=.10+.10*sin(w.time*4);pose.ry=.36;pose.rz=.37
      }else pose.sit=1;
      b.fun=pose
    }
  }
  return {book,now,tick,release,project,lamp,hop,aim,
    has:b=>n.open&&b===w.lead(),busy:()=>n.open,full:()=>n.open,steer:()=>n.open,tap:()=>n.open,
    things:()=>[{x:rug.x+.22,y:.074,z:rug.z+.03,r:28,tap:()=>w.send(rug,go)}],
    offers:b=>b.y>.4?[]:[{id:'paint',label:book.hands().length?'Дорисуй!':'Рисовать!',icon:'paint',at:rug,range:.86,bias:.35,soft:true,scene:sit}],
    menu:()=>[{id:'paint',title:'Дорисуй за мной',icon:'paint',at:rug,then:go,mates:book.hands().map(i=>({hero:artists[i]}))}],
    jump(){if(!n.open)return false;if(n.wall)hop();else release();return true},
    nameless:b=>n.wall&&enough(b),
    view:()=>!n.wall?null:{x:6.9,y:1.56,z:-2.56,tx:10,ty:1.18,tz:-2.56,fov:max(60,min(97,62/now.aspect)),time:.55},
    hear:book.hear,greet:book.greet,gone:book.gone}
}
