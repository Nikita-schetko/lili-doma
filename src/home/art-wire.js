// A single, ordered roll on the artist's desk. Visitors retain a provisional
// copy of their own strokes until the artist echoes them. A local undo applies
// only to that pencil, regardless of when a second player lifted theirs.
export const painters=['girl','dog','cat','red'];
const {floor,min,max,round}=Math,limit=26000,area=961*721;
const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
const header=(i,tool,color,size)=>-1-i-4*((tool*12+color)*48+size-1);
const undo=i=>-12001-i,remove=i=>-12005-i;
const point=(i,x,y,p)=>4*(x+y*961+round(p*31/100)*area)+i;
const actor=v=>v<0?(-v-1)%4:v%4;
const valid=v=>int(v,0,area*128-1)||int(v,-11520,-1)||int(v,-12008,-12001);
const empty=()=>({lines:[],pens:[],points:0});
function put(book,v){
  const i=actor(v);
  if(v>=0){
    const l=book.pens[i];if(!l||book.points>=20000)return false;
    const q=floor(v/4),k=q%area;
    l.push(k%961,floor(k/961),round(floor(q/area)*100/31));book.points++;return true
  }
  if(v<=-12001){
    book.pens[i]=null;
    for(let j=book.lines.length-1;j>=0;j--){
      const l=book.lines[j];if(l[0]!==i)continue;
      book.lines.splice(j,1);book.points-=(l.length-4)/3;
      if(v===undo(i))break
    }
    return true
  }
  if(book.lines.length>=1000||book.points>=20000)return false;
  const n=floor((-1-v)/4),l=[i,floor(n/576),floor(n/48)%12,1+n%48];
  book.pens[i]=l;book.lines.push(l);return true
}

export function makeArtWire({w,now,emit,tell,near}){
  const me=()=>painters.indexOf(w.me()),mine=()=>w.me()===now.who;
  const a={rev:0,tag:0,mask:0,stamp:0,visitors:{},serial:0};
  let book,roll,sent,want,gaps,helpers,local,confirmed,pulse,sendAt,askAt,heard,repair,tipAt,dirty;
  function fresh(rev){
    a.rev=rev;a.tag=(now.session+rev*32771)%999999+1;a.mask=0;a.serial=0;a.stamp++;
    book=empty();roll=[];gaps=[];helpers=painters.map(()=>({n:0,gaps:[]}));local=[];
    sent=confirmed=want=pulse=sendAt=askAt=tipAt=0;heard=w.time;repair=null;dirty=true
  }
  function reset(){a.visitors={};fresh(0)}
  reset();
  function show(){
    if(confirmed>=local.length)return book.lines;
    // Only the live tips can change; completed lines are shared by reference.
    const q={lines:book.lines.slice(),pens:book.pens.slice(),points:book.points},l=q.pens[me()];
    if(l){const copy=l.slice();q.lines[q.lines.indexOf(l)]=copy;q.pens[me()]=copy}
    for(let j=confirmed;j<local.length;j++)put(q,local[j]);
    return q.lines
  }
  function append(v){
    if(roll.length>=limit||!put(book,v))return false;
    roll.push(v);a.stamp++;return true
  }
  function announce(){
    if(!a.rev||!mine()||!Object.keys(a.visitors).length)return;
    // A visitor that lost an invitation or one packet asks again by offset.
    tell(8,now.session,a.rev,a.mask+16*(++a.serial),roll.length,...helpers.filter((v,i)=>i!==me()).map(q=>q.n));
    pulse=w.time+1.35
  }
  function replace(lines){
    if(!mine())return;
    fresh(a.rev+1);
    for(const l of lines){
      const i=l[0];append(header(i,l[1],l[2],l[3]));
      for(let j=4;j<l.length;j+=3)append(point(i,l[j],l[j+1],l[j+2]))
    }
    announce()
  }
  function ready(){return !!a.rev&&(mine()||now.looking&&roll.length>=want)}
  function allowed(){return mine()||!!(a.mask&1<<me())}
  function can(){return ready()&&allowed()&&roll.length+local.length-confirmed<limit-2&&book.points+local.length-confirmed<20000&&book.lines.length<1000}
  function enter(v){
    if(mine())return append(v);
    local.push(v);a.stamp++;return true
  }
  function begin(tool,color,size,x,y,p){
    if(!can())return false;
    return enter(header(me(),tool,color,size))&&enter(point(me(),x,y,p))
  }
  function move(x,y,p){
    if(!allowed()||!a.rev||roll.length+local.length-confirmed>=limit-1||book.points+local.length-confirmed>=20000)return false;
    return enter(point(me(),x,y,p))
  }
  function revert(){
    if(!allowed()||!ready()||!show().some(l=>l[0]===me()))return false;
    return enter(undo(me()))
  }
  function invite(h){
    if(!mine()||!a.visitors[h])return;
    const i=painters.indexOf(h);a.mask^=1<<i;helpers[i].gaps=[];a.stamp++;announce()
  }
  function clearLayer(i){
    if(!mine()||i===me()||!int(i,0,3))return;
    if(a.mask&1<<i)invite(painters[i]);append(remove(i))
  }
  function gone(h){
    if(!a.visitors[h])return;
    delete a.visitors[h];a.mask&=~(1<<painters.indexOf(h));a.stamp++;pulse=0
  }
  function tip(x,y,heart=false){
    if(!now.looking||!a.rev||w.time<tipAt)return;
    tipAt=w.time+(heart?.7:.16);tell(10,a.tag,heart?-1:x+961*y)
  }
  function ask(leave=false){tell(9,now.session,a.rev,leave?-1:roll.length);askAt=w.time+(ready()?1.9:.65)}
  function look(){
    if(!now.session||mine()||now.looking||!near(w.lead()))return;
    reset();now.looking=true;ask();emit('art-look',{h:now.who})
  }
  function close(){
    if(!now.looking)return;
    now.looking=false;ask(true);emit('shut');reset()
  }
  function hear(h,n,sid,...args){
    const i=painters.indexOf(h);if(i<0||i===me()||!w.live(h))return;
    if(n===9&&mine()&&sid===now.session){
      const [rev,at]=args;if(!int(rev,0,999999)||!int(at,-1,limit))return;
      if(at<0){gone(h);return}
      if(!near(w.body(h)))return;
      if(!a.visitors[h]){a.stamp++;pulse=0}
      a.visitors[h]=w.time+7;
      const start=rev===a.rev?at:0;
      if(start<sent&&(!repair||start<repair.at))repair={at:start,end:min(start+96,sent)};
      if(rev!==a.rev)pulse=0;
      return
    }
    if(n===8&&now.looking&&h===now.who&&sid===now.session){
      const [rev,bits,len,...acks]=args,serial=floor(bits/16);
      if(!int(rev,max(1,a.rev),999999)||!int(len,0,limit)||!int(bits,16,999999)||acks.length!==3||acks.some(c=>!int(c,0,limit)))return;
      if(rev!==a.rev)fresh(rev);
      if(serial<=a.serial)return;
      a.serial=serial;heard=w.time;want=max(want,len);
      const ack=acks[me()-(me()>i?1:0)];
      // A visitor can leave and rejoin as the same pet. Old marks are
      // already on the roll, so start that pencil at the acknowledged offset.
      if(ack>local.length){local.length=ack;confirmed=sent=ack}
      if(a.mask!==bits%16){a.mask=bits%16;a.stamp++}
      if(!allowed()){local.length=confirmed=sent=ack}
      else if(ack<sent&&sent>confirmed)sent=ack;
      return
    }
    if(!a.rev||sid!==a.tag)return;
    if(n===10&&mine()&&a.visitors[h]&&int(args[0],-1,area-1)){
      const k=args[0];emit('art-tip',{h,k});return
    }
    if(!int(n,100,100+limit-1)||!args.length||args.length>6)return;
    const at=n-100,values=args.map(f=>round(f*100));
    if(at+values.length>limit||!values.every(valid))return;
    if(mine()){
      if(!a.visitors[h]||!(a.mask&1<<i)||!near(w.body(h))||values.some(v=>actor(v)!==i||v<=-12005))return;
      const q=helpers[i];
      values.forEach((v,j)=>{if(at+j>=q.n)q.gaps[at+j]=v});
      while(q.gaps[q.n]!==undefined){
        if(!append(q.gaps[q.n])){invite(h);break}
        delete q.gaps[q.n++]
      }
    }else if(now.looking&&h===now.who){
      heard=w.time;want=max(want,at+values.length);
      values.forEach((v,j)=>{if(at+j>=roll.length)gaps[at+j]=v});
      while(gaps[roll.length]!==undefined){
        const v=gaps[roll.length];delete gaps[roll.length];
        if(!append(v))break;
        if(actor(v)===me()&&confirmed<local.length&&v===local[confirmed])confirmed++
      }
    }
  }
  function send(source,at){
    const part=source.slice(at,at+6);tell(100+at,a.tag,...part.map(v=>v/100));return at+part.length
  }
  function tick(){
    if(now.looking){
      if(!near(w.lead())||w.time-heard>9){close();return}
      if(w.time>=askAt)ask();
      if(allowed()&&w.time>=sendAt&&sent<local.length){sent=send(local,sent);sendAt=w.time+.095}
    }else if(mine()){
      for(const h in a.visitors)if(w.time>a.visitors[h]||!near(w.body(h)))gone(h);
      if(!a.rev||!Object.keys(a.visitors).length)return;
      if(w.time>=pulse)announce();
      if(w.time<sendAt)return;
      if(repair&&(sent>=roll.length||!repair.once)){
        repair.at=send(roll,repair.at);repair.once=true;if(repair.at>=repair.end)repair=null
      }else if(sent<roll.length){sent=send(roll,sent);if(repair)repair.once=false}
      else return;
      sendAt=w.time+.095
    }
  }
  return {a,me,mine,show,begin,move,revert,replace,can,ready,allowed,invite,clearLayer,look,close,hear,tick,reset,gone,tip,
    waiting:()=>confirmed<local.length,hasInk:()=>book.lines.length>0}
}
