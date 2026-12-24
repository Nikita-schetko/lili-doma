// Read-only connection. No peer, seat, match controls or presence updates.
const flag=n=>n===0||n===1;
function validFrame(m){
  // The relay validates optional animation fields. Check the frame envelope
  // and the basic snapshot before handing it to the animation code.
  if(m.role!=='cat'&&m.role!=='dog')return false;
  const p=m.move;
  return p&&p.t==='move'&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&
    Number.isFinite(p.z)&&Number.isFinite(p.h)&&Number.isFinite(p.s)&&
    flag(p.a)&&flag(p.p)&&flag(p.b)&&Number.isInteger(p.v)&&
    Number.isInteger(p.r)&&Number.isInteger(p.n)&&Number.isInteger(p.ms)
}

export function spectate(room,onStatus,onMove){
  const address=(location.protocol==='https:'?'wss://':'ws://')+location.host+'/api/duo';
  const request=JSON.stringify({t:'spectate',room});
  let socket=null,closed=false,suspended=false,offline=navigator.onLine===false;
  let retryTimer,watchdog,deadline=0,attempt=0,missing=false;
  const active=()=>!closed&&!suspended&&!offline&&!document.hidden;

  function retire(){
    clearTimeout(retryTimer);clearTimeout(watchdog);
    const old=socket;
    socket=null;
    if(!old)return;
    old.onopen=old.onclose=old.onerror=old.onmessage=null;
    try{old.close()}catch{}
  }
  function lost(){
    if(closed)return;
    retire();
    if(active()){
      const delay=Math.min(6000,350*Math.pow(2,attempt++));
      retryTimer=setTimeout(open,delay+Math.random()*120)
    }
    if(!missing){missing=true;onStatus(null)}
  }
  function arm(client,delay){
    clearTimeout(watchdog);
    deadline=Date.now()+delay;
    watchdog=setTimeout(()=>{if(client===socket)lost()},delay)
  }

  function open(){
    if(!active()||socket)return;
    clearTimeout(retryTimer);
    try{socket=new WebSocket(address)}catch{lost();return}
    const client=socket;
    arm(client,8500);
    client.onopen=()=>{
      if(client!==socket)return;
      client.onopen=null;
      try{client.send(request)}catch{lost()}
    };
    client.onclose=client.onerror=()=>{if(client===socket)lost()};
    client.onmessage=event=>{
      if(client!==socket)return;
      let m;
      try{m=JSON.parse(event.data)}catch{return}
      if(!m)return;
      if(m.t==='watching'&&flag(m.cat)&&flag(m.dog)){
        // Five-second status heartbeats continue even when both pets are
        // stationary. Avoid resetting a timer on every animation frame.
        attempt=0;missing=false;arm(client,13000);onStatus(m)
      }else if(m.t==='frame'&&validFrame(m)){
        onMove(m.role,m.move)
      }else if(m.t==='offline')lost()
    }
  }

  function wake(){
    if(!active())return;
    if(socket&&(socket.readyState>1||Date.now()>=deadline))lost();
    open()
  }
  function visibility(){
    if(document.hidden)lost();else wake()
  }
  function hide(){suspended=true;lost()}
  function show(){suspended=false;offline=navigator.onLine===false;wake()}
  function down(){offline=true;lost()}
  function up(){
    offline=false;attempt=0;
    if(socket&&socket.readyState!==1)lost();
    wake()
  }

  const listeners={offline:down,online:up,pagehide:hide,pageshow:show};
  function disconnect(){
    closed=true;retire();
    for(const name in listeners)window.removeEventListener(name,listeners[name]);
    document.removeEventListener('visibilitychange',visibility)
  }
  for(const name in listeners)window.addEventListener(name,listeners[name]);
  document.addEventListener('visibilitychange',visibility);
  if(offline)lost();else open();
  return {disconnect}
}
