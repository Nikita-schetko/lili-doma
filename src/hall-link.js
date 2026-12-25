// A hall observer publishes presence only. It never sends a match join.
const modes=['race','hide','walk'];
const states=['here','menu','away','ready','play','gone'];
const timeout=8500; // allow several missed 2–3 second snapshots

// `visible` 0 from the start: somebody only looks in from «Кто играет?», and nobody hears of him, see peep.js.
export function watchHall({room,role,peer,mode,visible=1},receive){
  const address=(location.protocol==='https:'?'wss://':'ws://')+location.host+'/api/duo';
  let socket=null,closed=false,suspended=false,offline=navigator.onLine===false;
  let retryTimer,watchdog,sendTimer,attempt=0,missing=false;
  let received=0,sent=-Infinity,lastMode;
  const inactive=()=>closed||suspended||document.hidden;

  function retire(){
    clearTimeout(retryTimer);clearTimeout(watchdog);clearTimeout(sendTimer);
    const old=socket;
    socket=null;lastMode=undefined;
    if(!old)return;
    // Safari can leave an old socket in CLOSING while its replacement opens.
    old.onopen=old.onmessage=old.onerror=old.onclose=null;
    try{old.close()}catch{}
  }
  function lost(){
    if(closed)return;
    retire();
    if(inactive())return;
    if(!offline){
      const delay=Math.min(6000,350*Math.pow(2,attempt++));
      retryTimer=setTimeout(open,delay+Math.random()*120)
    }
    if(!missing){missing=true;receive(null)}
  }
  function arm(client){
    received=Date.now();
    clearTimeout(watchdog);
    watchdog=setTimeout(()=>{if(socket===client)lost()},timeout)
  }

  function publish(){
    const client=socket;
    if(inactive()||offline||!client||client.readyState!==1)return;
    clearTimeout(sendTimer);
    if(lastMode===mode)return;
    // Coalesce taps and tab changes, including switches across reconnects.
    const delay=250-(Date.now()-sent);
    if(delay>0&&delay<=250){
      sendTimer=setTimeout(()=>{if(socket===client)publish()},delay);
      return
    }
    if(client.bufferedAmount>=2048){lost();return}
    try{client.send(JSON.stringify({t:'hall',room,role,peer,mode,visible}))}
    catch{lost();return}
    sent=Date.now();lastMode=mode
  }
  function select(next){
    if(closed||!modes.includes(next)||next===mode)return;
    mode=next;publish()
  }
  function open(){
    if(inactive()||offline||socket)return;
    clearTimeout(retryTimer);
    try{socket=new WebSocket(address)}catch{lost();return}
    const client=socket;
    arm(client);
    client.onopen=()=>{if(socket===client)publish()};
    client.onclose=client.onerror=()=>{if(socket===client)lost()};
    client.onmessage=event=>{
      if(socket!==client||inactive())return;
      let m;
      try{m=JSON.parse(event.data)}catch{lost();return}
      if(!m||m.t!=='hall'||!states.includes(m.cat)||!states.includes(m.dog)||
        (m.mine!==0&&m.mine!==1)||!modes.includes(m.mode))return;
      attempt=0;missing=false;arm(client);receive(m)
    }
  }
  function wake(){
    if(inactive()||offline)return;
    if(socket&&(socket.readyState>1||Date.now()-received>=timeout))lost();
    if(socket)publish();else open()
  }
  function visibility(){
    // A hall seat belongs only to a visible tab. Closing releases its lease;
    // a hidden socket could otherwise keep renewing it even while JS sleeps.
    if(document.hidden)retire();
    else wake()
  }
  function down(){offline=true;lost()}
  function up(){
    offline=false;attempt=0;
    if(socket&&socket.readyState!==1)lost();
    wake()
  }
  function hide(){suspended=true;retire()}
  function show(){suspended=false;offline=navigator.onLine===false;visibility()}

  const listeners={online:up,offline:down,pageshow:show,pagehide:hide};
  function disconnect(){
    closed=true;retire();
    for(const name in listeners)window.removeEventListener(name,listeners[name]);
    document.removeEventListener('visibilitychange',visibility)
  }
  for(const name in listeners)window.addEventListener(name,listeners[name]);
  document.addEventListener('visibilitychange',visibility);
  if(offline)lost();else open();
  return {disconnect,select}
}
