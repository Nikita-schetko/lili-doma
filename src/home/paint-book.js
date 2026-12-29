// A sheet shared by up to four artists. The paper is the same size on a phone, a tablet and the wall.
// Every pencil has its own append-only roll of ink. Turning the paper over, changing hands and undoing
// one's own stroke do not depend on the arrival order of somebody else's points.
export const FREE=1,PASS=2,BEAST=3,W=600,H=360,BAND=270,limit=4096;
export const artists=['girl','dog','cat','red'];
const {floor,min,max,round}=Math,area=W*H;
const int=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;
const roll=()=>({list:[],lines:[],n:0,want:0});
const part=n=>n.mode===BEAST&&n.fold<3?n.fold+1:0;
const stamp=(n,style)=>-2-96*(++n.clock)-24*part(n)-style;
const index=(x,y)=>round(max(0,min(W-1,x)))+W*round(max(0,min(H-1,y)));
function append(n,i,at,word){
  const r=n.rolls[i];if(at<r.n||r.list[at]!==undefined)return;
  r.list[at]=word;r.want=max(r.want,at+1);
  // A delayed packet is inserted before parsing the words beyond the gap.
  while(r.list[r.n]!==undefined){
    const v=r.list[r.n++];n.version++;
    if(v===-1)r.lines.pop();
    else if(v<0){
      const code=-v-2,order=floor(code/96);n.clock=max(n.clock,order);
      r.lines.push({order:order*4+i,part:floor(code/24)%4,style:code%24,points:[]})
    }else if(r.lines.length)r.lines[r.lines.length-1].points.push(v)
  }
}
// A pocket of six words. A close pair of points fits in a single word: whole pixels and a small delta.
// The relay rounds to hundredths. Even W*H*442/100 stays below its ceiling of a million.
function pack(r,at){
  const list=[];
  while(at<r.n&&list.length<6){
    let v=r.list[at++];const next=r.list[at];
    if(v>=0&&next>=0&&at<r.n){
      const x=next%W-v%W+10,y=floor(next/W)-floor(v/W)+10;
      if(x>=0&&x<=20&&y>=0&&y<=20){v+=(1+x+21*y)*area;at++}
    }
    list.push(v<0?v:v/100)
  }
  return {at,list}
}
function unpack(list){
  const words=[];
  for(const v of list){
    if(v<0){if(!int(v,-999999,-1))return null;words.push(v);continue}
    const m=round(v*100),p=m%area,d=floor(m/area)-1;
    if(!int(m,0,area*442-1))return null;
    words.push(p);
    if(d>=0){
      const x=p%W+d%21-10,y=floor(p/W)+floor(d/21)-10;
      if(!int(x,0,W-1)||!int(y,0,H-1))return null;
      words.push(y*W+x)
    }
  }
  return words
}

export function makeBook({w,tell,emit}){
  const n={open:false,page:0,mode:0,turn:0,fold:0,rev:0,clock:0,version:0,wall:false,rolls:artists.map(roll)};
  const mine=artists.indexOf(w.me()),peers={},helpers=[],later=[],repairs=[],without=[],own=()=>n.rolls[mine];
  let pen=null,sent=0,speak=0,send=0,ask=0,sequence=0,missing=0,cheer=0,offer=0;
  const other=i=>!!peers[i],inBook=i=>i===mine?n.open:other(i);
  const hands=()=>[0,1,2,3].filter(inBook);
  const owner=()=>inBook(floor(n.page/4)%4)?floor(n.page/4)%4:hands()[0];
  const onWall=()=>n.wall||artists.some((h,i)=>other(i)&&peers[i].wall);
  const wait=()=>n.rolls.some(r=>r.want>r.n);
  const enabled=()=>n.open&&!n.wall&&!!n.mode&&(n.mode===FREE||n.turn===mine||n.fold===3)&&own().want===own().n;
  const last=()=>own().lines[own().lines.length-1];
  const ready=()=>!!last()&&last().part===part(n)&&!!last().points.length;
  const full=()=>own().n>limit-3||n.clock>=10390;
  const next=()=>{for(let j=1;j<=4;j++){const i=(mine+j)%4;if(inBook(i))return i}return mine};
  function page(id){
    Object.assign(n,{page:id,mode:id%4,turn:floor(id/4)%4,fold:0,rev:0,clock:0,wall:false,rolls:artists.map(roll)});
    n.version++;missing=sent=0;repairs.length=0;pen=null;ask=send=offer=0;
    helpers.length=without.length=0;for(const i in peers)peers[i].wall=false
  }
  // A heartbeat includes the four contiguous lengths. A later word cannot hide a gap in the middle.
  function signal(leaving=false){
    if(!n.mode||!n.open&&!leaving)return;
    speak=w.time+1.65;
    tell(leaving?3:n.wall?2:1,n.page,n.rev*16+n.fold*4+n.turn,++sequence,...n.rolls.map((r,i)=>i===mine&&!leaving?min(sent,r.n):r.n))
  }
  function begin(mode){
    if(!n.open||!int(mode,1,3)||n.mode&&owner()!==mine)return false;
    // A closed album normally lends us its last page number at the door. If the greeting
    // was lost, avoid reusing the same first number every time someone takes this seat.
    const generation=n.page?floor(n.page/16)+1:1+floor((w.random||Math.random)()*30000);
    page(generation*16+mine*4+mode);if(mode===PASS&&hands().length===1)squiggle();signal();return true
  }
  function open(){
    if(n.open)return;
    n.open=true;if(n.mode)signal();emit('paper')
  }
  function change(rev,step,i){
    const reveal=step===3&&n.fold!==3;
    n.rev=rev;n.fold=step;n.turn=i;n.version++;missing=0;pen=null;
    if(n.open)emit(reveal?'reveal':'pass',{mine:i===mine});
    if(reveal&&n.open)emit('medal',{id:'paint-beast'})
  }
  // Alone, the other pencil draws a little riddle. It is ordinary ink and can be rubbed out.
  function squiggle(){
    const paths=[
      [[170,170],[230,98],[308,85],[411,104],[456,163],[418,225],[300,247],[218,222],[170,170]],
      [[153,202],[184,138],[210,194],[264,193],[320,136],[341,183],[370,218],[416,154],[448,183]],
      [[205,233],[152,119],[183,70],[243,67],[279,169],[322,152],[345,65],[396,47],[443,79],[390,222]],
      [[192,206],[251,254],[370,258],[411,195],[367,104],[248,92],[231,185],[278,223],[342,197],[318,148],[279,166]]
    ];
    const path=paths[n.clock%paths.length];
    if(down(path[0][0],path[0][1],(n.clock%5+1)*3+1)){for(const p of path)mark(p[0],p[1]);up()}
  }
  function pass(){
    if(!enabled()||n.mode===FREE||n.fold===3||n.mode===BEAST&&!ready()&&!full())return false;
    if(n.mode===PASS&&next()===mine)squiggle();
    change(n.rev+1,n.mode===BEAST?n.fold+1:0,next());signal();return true
  }
  const visible=()=>n.mode!==BEAST||n.fold===3;
  const ink=()=>n.rolls.some(r=>r.lines.length);
  function project(yes){
    if(!n.open||yes&&(!visible()||!ink()))return false;
    n.wall=!!yes;pen=null;signal();emit(yes?'lamp':'paper');return true
  }
  const add=v=>append(n,mine,own().n,v);
  function mark(x,y){
    if(!pen||!enabled()||own().n>=limit-1||!Number.isFinite(x)||!Number.isFinite(y))return;
    // All four can finish the beast when it is unrolled. Its tall page shares the same grid on the wire.
    const p=index(x,n.mode!==BEAST?y:n.fold<3?min(BAND-1,y):y*(H-1)/(3*BAND-1));
    if(p!==pen.last){add(p);pen.last=p}
  }
  function down(x,y,style){
    if(!enabled()||!int(style,0,23)||!Number.isFinite(x)||!Number.isFinite(y)||full())return false;
    pen={last:-1};add(stamp(n,style));mark(x,y);return true
  }
  function up(){pen=null}
  function undo(){
    if(!enabled()||!ready()||own().n>=limit)return false;
    up();add(-1);emit('rub');return true
  }
  function heart(){
    if(!n.open||!n.mode||w.time<cheer)return;
    cheer=w.time+1.25;emit('heart',{i:mine});tell(5,n.page)
  }
  function gone(h){
    const i=artists.indexOf(h);delete peers[i];delete helpers[i];delete later[i]
  }
  function sendInk(i,at){
    const q=pack(n.rolls[i],at);
    if(q.list.length)tell(100+limit*i+at,n.page,...q.list);
    return q.at
  }
  function close(){
    if(!n.open)return;
    up();if(n.mode){if(own().n>sent)sent=sendInk(mine,sent);signal(true)}
    n.wall=n.open=false;emit('close')
  }
  function hear(from,op,id,...args){
    const i=artists.indexOf(from);
    if(i<0||i===mine||!w.live(from)||!int(id,16,999999)||id%4===0||!int(op,1,99+4*limit))return;
    if(op<=3){
      const [v,serial,...have]=args;
      if(!int(v,0,999999)||!int(serial,1,999999)||serial<=(later[i]||0)||have.length!==4||have.some(c=>!int(c,0,limit)))return;
      later[i]=serial;
      if(op===3)delete peers[i];
      if(id<n.page&&op!==3&&!n.open&&!hands().length)page(id);
      // A closed copy can introduce the last sheet to a new arrival. It never takes
      // over a different sheet somebody is using, or adds a hand to the table.
      if(id<n.page||op===3&&n.page&&id!==n.page){if(n.open&&n.mode)speak=0;return}
      if(id>n.page){page(id);if(n.open){speak=0;emit('paper')}}
      if(op!==3){
        if(!peers[i]&&n.open)speak=0;
        peers[i]={seen:w.time,wall:op===2}
      }
      helpers[i]={have};
      // A peer may have missed the last words or the goodbye itself. Advertise missing
      // ink only to a shorter open book. Two closed books never answer one another.
      if(op!==3&&!n.open&&w.time>=offer&&have.some((v,k)=>v<n.rolls[k].n)){
        signal(true);offer=w.time+3
      }
      const rev=floor(v/16),step=floor(v/4)%4;
      if(v>n.rev*16+n.fold*4+n.turn&&(n.mode===BEAST?step>=n.fold:!step))change(rev,step,v%4);
      have.forEach((v,k)=>{const r=n.rolls[k];r.want=max(v,r.want)});
      return
    }
    if(id!==n.page||!n.mode)return;
    if(op===4){
      const [helper,k,at]=args;
      if(helper!==mine||!int(k,0,3)||!int(at,0,limit-1)||at>=n.rolls[k].n)return;
      const end=min(n.rolls[k].n,at+60),q=repairs[k];
      if(!q||at<q.at||at>=q.end)repairs[k]={at,end};
      return
    }
    if(op===5){if(n.open&&other(i))emit('heart',{i});return}
    if(op<100||args.length<1||args.length>6)return;
    const k=floor((op-100)/limit),at=(op-100)%limit,words=unpack(args);
    if(!words||at+words.length>limit)return;
    words.forEach((v,j)=>append(n,k,at+j,v));
    if(k===mine)sent=max(sent,own().n)
  }
  function recover(){
    for(let k=0;k<4;k++){
      const r=n.rolls[k];
      if(r.want<=r.n){without[k]=0;continue}
      // Closing the album does not lose its ink. The copy is useful until the
      // player goes away (gone), or turns the page, including after a long break.
      const i=helpers.findIndex((a,h)=>a&&a.have[k]>r.n&&w.live(artists[h]));
      if(i>=0){
        without[k]=0;
        if((n.open||onWall())&&w.time>=ask){tell(4,n.page,i,k,r.n);ask=w.time+.78}
      }else if(k===mine||!inBook(k)){
        // The artist vanished before anyone got the missing part. Keep the last complete
        // prefix so a new player in the same seat never waits for the missing device.
        if(!without[k])without[k]=w.time+8;
        if(w.time>=without[k]){r.list.length=r.want=r.n;without[k]=0}
      }
    }
  }
  function tick(){
    for(const i in peers)if(w.time-peers[i].seen>7||!w.live(artists[i]))delete peers[i];
    if(!n.mode)return;
    // The artist left halfway through a fold. A new one takes the same piece of paper, with all its marks.
    if(n.open&&n.mode!==FREE&&n.fold<3&&!inBook(n.turn)&&owner()===mine){
      if(!missing)missing=w.time+.95;
      if(w.time>=missing){change(n.rev+1,n.fold,mine);signal()}
    }else missing=0;
    if(n.open&&w.time>=speak)signal();
    if(w.time>=send){
      // Live ink and repairs share a single rate budget, even if all three friends arrive at once.
      const k=repairs.findIndex(q=>!!q);
      if(k>=0&&(sent>=own().n||!pen||repairs[k].once!==true)){
        const q=repairs[k];q.at=sendInk(k,q.at);q.once=true;if(q.at>=q.end)repairs[k]=null;send=w.time+.09
      }else if(sent<own().n){
        sent=sendInk(mine,sent);if(k>=0)repairs[k].once=false;send=w.time+.09
      }
    }
    recover()
  }
  return {n,mine,open,begin,owner,hands,next,project,onWall,visible,ink,ready,wait,full,enabled,down,mark,up,undo,pass,heart,
    close,gone,hear,tick,greet(){if(n.open)speak=0;else signal(true)}}
}
