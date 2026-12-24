// The invitation lives in a fragment, never in a request URL.
export function token(){
  const bytes=crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes,b=>('0'+b.toString(16)).slice(-2)).join('')
}

// Clocks and cooldowns also advance on the receiving device. If neither pet
// moves, send occasional corrections instead of repeating 12 snapshots/sec.
function changed(a,b,cat){
  return !a||a.x!==b.x||a.y!==b.y||a.z!==b.z||a.h!==b.h||a.s!==b.s||a.a!==b.a||
    a.v!==b.v||a.r!==b.r||a.n!==b.n||a.b!==b.b||a.p!==b.p||a.i!==b.i||a.k!==b.k||a.g!==b.g||
    a.c!==b.c||a.j!==b.j||a.paper?.[0]!==b.paper?.[0]||a.foam?.[0]!==b.foam?.[0]||
    a.soap?.[0]!==b.soap?.[0]||a.nook?.[0]!==b.nook?.[0]||a.nook?.[1]!==b.nook?.[1]||a.jet?.[0]!==b.jet?.[0]||a.jet?.[1]!==b.jet?.[1]||
    a.wash?.[0]!==b.wash?.[0]||a.wash?.[1]!==b.wash?.[1]||a.wash?.[2]!==b.wash?.[2]||
    a.toy?.[0]!==b.toy?.[0]||a.toy?.[2]!==b.toy?.[2]||a.toy?.[5]!==b.toy?.[5]||
    a.bass?.[0]!==b.bass?.[0]||a.treble?.[0]!==b.treble?.[0]||
    a.foam?.[2]!==b.foam?.[2]||b.u>a.u||b.d>a.d||cat&&(Math.ceil(a.ms/1000)!==Math.ceil(b.ms/1000)||!b.ms&&a.ms)
}
export function connect(room,role,status,snapshot,receive,seat,take=false,owns=()=>true){
  let peer=seat||token();
  // Reloading one tab can race a delayed socket close. Reuse that tab's seat.
  try{
    const key='lili.seat.'+role;
    const prev=JSON.parse(sessionStorage.getItem(key)||'null');
    if(!seat&&prev&&prev.room===room&&/^[a-f0-9]{32}$/.test(prev.peer))peer=prev.peer;
    sessionStorage.setItem(key,JSON.stringify({room,peer}))
  }catch{}
  const cat=role==='cat';
  let socket=null,closed=false,phase='',timer,attempt=0,received=0,seen=false;
  let last=null,sentAt=0,blockedAt=null;
  let pump,suspended=false;
  const active=()=>!closed&&!suspended&&!document.hidden;
  function pumping(){if(!pump)pump=setInterval(()=>send(false),80)}
  // Safari can leave a broken Wi-Fi socket in CLOSING indefinitely. Retire it
  // before calling close(), and let only the current socket change game state.
  function retire(){
    const old=socket;
    socket=null;phase='';last=null;blockedAt=null;
    if(!old)return;
    old.onopen=old.onclose=old.onerror=old.onmessage=null;
    try{old.close()}catch{}
  }
  function disconnect(){
    closed=true;clearTimeout(timer);clearInterval(pump);
    window.removeEventListener('offline',offline);
    window.removeEventListener('online',wake);
    window.removeEventListener('pageshow',show);
    window.removeEventListener('pagehide',hide);
    document.removeEventListener('visibilitychange',visibility);
    retire()
  }
  function retry(){
    if(closed)return;
    retire();
    if(!active())return;
    if(!seen&&attempt>=7&&navigator.onLine!==false){
      disconnect();status('offline');return
    }
    clearTimeout(timer);
    timer=setTimeout(open,Math.min(6000,320*Math.pow(2,attempt++))+Math.random()*140);
    status('retry')
  }
  function offline(){
    if(socket)retry()
  }
  function wake(event){
    if(!active())return;
    if(!owns()){disconnect();status('full');return}
    pumping();
    // A handshake started offline may still be pending on the old network.
    const online=event&&event.type==='online';
    if(online)attempt=0;
    if(socket&&(socket.readyState>1||blockedAt!==null||Date.now()-received>1500||
      online&&phase!=='paired'))retry();
    if(!socket){clearTimeout(timer);open()}
    else send()
  }
  // iOS can freeze a page for hours without unloading it. Never leave its
  // player seat to a background timer, even during an incomplete handshake.
  function sleep(){
    clearTimeout(timer);clearInterval(pump);pump=null;take=false;
    const started=phase==='paired';
    retire();if(started)status('retry')
  }
  function hide(){suspended=true;sleep()}
  function show(e){suspended=false;wake(e)}
  function visibility(){if(document.hidden)sleep();else wake()}
  function send(immediate=true){
    if(!active()||!socket)return;
    const now=Date.now(),age=now-received;
    if(socket.readyState>1||phase==='joining'&&age>=7500||phase==='paired'&&age>=3200){
      retry();return
    }
    // Browsers hide protocol pings. There are no incoming moves in an empty
    // lobby, so silently refresh an otherwise unverifiable seat occasionally.
    if(phase==='waiting'&&age>=30000&&!document.hidden){retire();open();return}
    if(phase!=='paired'||socket.readyState!==1)return;
    if(socket.bufferedAmount>=2048){
      if(blockedAt===null)blockedAt=now;
      else if(now-blockedAt>=2400)retry();
      return
    }
    blockedAt=null;
    const state=snapshot();
    if(!state)return;
    const interval=state.p||state.ms===0?800:400;
    if(!immediate&&now-sentAt<interval&&!changed(last,state,cat))return;
    try{socket.send(JSON.stringify(state))}catch{retry();return}
    last=state;sentAt=now
  }
  function open(){
    if(!active()||socket)return;
    if(!owns()){disconnect();status('full');return}
    try{
      socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/api/duo')
    }catch{retry();return}
    const client=socket;
    phase='joining';received=Date.now();
    client.onopen=()=>{
      if(client!==socket)return;
      if(!active()||!owns()){retire();return}
      const request={t:'join',peer,role,room};
      if(take&&role==='dog')request.take=1;
      take=false; // Never reclaim a seat in a Wi-Fi retry or a sleeping tab.
      try{client.send(JSON.stringify(request))}catch{retry()}
    };
    client.onclose=client.onerror=()=>{if(client===socket)retry()};
    client.onmessage=e=>{
      if(client!==socket)return;
      let m;
      try{m=JSON.parse(e.data)}catch{retry();return}
      if(!m)return;
      if(m.t==='move'){
        if(phase==='paired'){received=Date.now();receive(m)}
        return
      }
      if(m.t==='offline'||m.t==='full'){disconnect();status(m.t);return}
      if(m.t!=='paired'&&m.t!=='waiting')return;
      phase=m.t;seen=true;attempt=0;received=Date.now();last=null;
      status(phase);if(phase==='paired')send()
    }
  }
  window.addEventListener('offline',offline);
  window.addEventListener('online',wake);
  window.addEventListener('pageshow',show);
  window.addEventListener('pagehide',hide);
  document.addEventListener('visibilitychange',visibility);
  if(active()){pumping();open()}
  return {disconnect,send}
}
