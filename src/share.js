import {pointIcon} from './icon.js';
import qrcode from 'qrcode-generator';

const $=id=>document.getElementById(id);
const secure=location.protocol==='https:';

// Draw locally. The invitation must never be sent to a QR service.
function drawQR(url,canvas=$('invite-qr')){
  const qr=qrcode(0,'M');
  qr.addData(url,'Byte');qr.make();
  const size=qr.getModuleCount(),scale=8;
  canvas.width=canvas.height=(size+8)*scale;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#231d29';
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    if(qr.isDark(y,x))ctx.fillRect((x+4)*scale,(y+4)*scale,scale,scale)
  }
}

export function makeShare(){
  const card=$('share'),panel=$('panel'),banner=$('race-banner'),input=$('invite-url');
  const copyButton=$('copy'),label=copyButton.querySelector('span'),second=$('second');
  const zoom=$('zoom-qr'),note=$('invite-note');
  let base='',target='',serial=0,expires=0,pending=false,refreshTimer,copyTimer;

  function enlarge(big){
    card.classList.toggle('large-qr',big);
    zoom.setAttribute('aria-expanded',String(big));
    zoom.setAttribute('aria-label',big?'Уменьшить QR-код':'Увеличить QR-код')
  }
  zoom.onclick=()=>enlarge(!card.classList.contains('large-qr'));
  input.onclick=()=>{input.select();input.setSelectionRange(0,input.value.length)};
  second.onclick=e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    const w=Math.min(820,Math.max(460,Math.floor(screen.availWidth*.48)));
    const guest=window.open(second.href,'_blank','width='+w+',height=680,left='+
      Math.max(0,screen.availWidth-w)+',top=60,resizable=yes');
    if(guest){guest.opener=null;e.preventDefault()}
  };

  function waiting(show,started){
    if(!show){
      card.hidden=true;panel.classList.remove('inviting');banner.classList.remove('with-link');
      enlarge(false);clearTimeout(refreshTimer);
      if(card.parentNode!==$('invitation'))$('invitation').appendChild(card);
      return
    }
    if(!target)return;
    const parent=started?banner:$('invitation');
    if(card.parentNode!==parent)parent.appendChild(card);
    banner.classList.toggle('with-link',started);
    panel.classList.toggle('inviting',!started);
    card.hidden=false;
    if(!pending&&(!input.value||expires<Date.now()+30000))load();
    else schedule()
  }
  function reset(){
    serial++;target=base='';pending=false;expires=0;
    waiting(false);clearTimeout(copyTimer);
    input.value='';second.removeAttribute('href');zoom.hidden=true;
    $('invite-qr').width=1;note.textContent=''
  }
  function prepare(cat,room,hide,family,walk,show=true){
    reset();
    const name=cat?'Лили':'Винтера',mode=walk?'walk':hide?'hide':'race';
    target=cat?(family||walk?'lili='+room:'duo='+room+(hide?'&hide':'')):'winter='+room;
    base=location.origin+location.pathname+(cat&&!walk?'':'?mode='+mode);
    // A second window shares this browser's login. No need to wait for a
    // signed cross-device invitation before testing the other character.
    second.href=location.origin+location.pathname+'?mode='+mode+'&play=1#'+target;
    second.querySelector('span').textContent='Открыть '+name+' во втором окне';
    pointIcon($('other-face'),cat?'lili-icon':'winter-icon');
    $('invite-label').textContent='Ссылка для '+name;
    input.setAttribute('aria-label','Ссылка для '+name);
    if(show)waiting(true,false)
  }
  function schedule(){
    clearTimeout(refreshTimer);
    if(!card.hidden&&secure&&expires>Date.now()+60000)
      refreshTimer=setTimeout(load,expires-Date.now()-30000)
  }
  async function load(){
    const id=++serial;
    clearTimeout(copyTimer);clearTimeout(refreshTimer);
    pending=true;input.value='';input.placeholder='Готовлю ссылку…';copyButton.disabled=true;
    label.textContent='Скопировать ссылку';note.textContent='';zoom.hidden=true;enlarge(false);
    try{
      let ticket=target;
      if(secure){
        ticket=await requestTicket(target);
        if(id!==serial)return;
        const parts=ticket.split('.');
        if(parts.length!==3||parts[0]!==target||!/^\d{10}$/.test(parts[1])||!/^[a-f0-9]{32}$/.test(parts[2]))
          throw Error('invite');
        expires=Number(parts[1])*1000;
        note.textContent='Без пароля до '+new Date(expires).toLocaleString('ru-RU',
          {day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})+' · Нажми на QR-код, чтобы увеличить'
      }else{
        expires=Infinity;
        note.textContent=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)
          ?'Локальная игра на этом компьютере':'Для устройств в одной сети Wi-Fi';
      }
      input.value=base+'#'+ticket;
      try{drawQR(input.value);zoom.hidden=false}catch{note.textContent='Отправь ссылку второму игроку'}
      schedule()
    }catch(error){
      if(id!==serial)return;
      input.placeholder='Ссылка пока недоступна';
      label.textContent='Попробовать снова';
      note.textContent=error.message==='401'?'Войди заново по семейной ссылке':'Проверь связь или открой второе окно'
    }finally{
      if(id===serial){pending=false;copyButton.disabled=false}
    }
  }
  async function copy(){
    if(pending)return;
    if(!input.value||expires<Date.now())return load();
    const id=serial;
    let ok=false;
    try{await navigator.clipboard.writeText(input.value);ok=true}catch{
      if(id!==serial||card.hidden)return;
      input.focus();input.onclick();
      try{ok=document.execCommand('copy')}catch{}
    }
    if(id!==serial)return;
    label.textContent=ok?'Скопировано!':'Скопируй выделенное';
    clearTimeout(copyTimer);
    copyTimer=setTimeout(()=>{label.textContent='Скопировать ссылку'},2600)
  }
  return {prepare,waiting,reset,copy}
}

async function requestTicket(target){
  let ticket;
  const request=fetch('/api/family',{
    method:'POST',credentials:'same-origin',mode:'same-origin',referrerPolicy:'origin',
    headers:{'Content-Type':'application/json'},cache:'no-store',redirect:'error',
    body:JSON.stringify({invite:target})
  }).then(async response=>{
    if(!response.ok)throw Error(String(response.status));
    return (await response.json()).ticket
  });
  let timer;
  try{
    ticket=await Promise.race([request,new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(Error('timeout')),8000)
    })])
  }finally{clearTimeout(timer)}
  return ticket
}

export function viewerInvite(){
  const overlay=$('viewer-invite'),copy=$('viewer-copy'),input=$('viewer-url'),note=$('viewer-note'),qr=$('viewer-qr');
  let serial=0,back,room,expires=0;
  function close(){
    if(overlay.hidden)return;
    serial++;overlay.hidden=true;input.value='';qr.width=1;
    back?.focus({preventScroll:true})
  }
  $('viewer-back').onclick=close;
  input.onclick=()=>{input.select();input.setSelectionRange(0,input.value.length)};
  async function show(id){
    if(!id)return;
    if(overlay.hidden)back=document.activeElement;
    room=id;
    const current=++serial,target='watch='+room;
    input.value='';input.placeholder='Готовлю ссылку…';note.textContent='';
    overlay.hidden=false;qr.hidden=true;copy.disabled=true;copy.textContent='Скопировать ссылку';
    $('viewer-back').focus({preventScroll:true});
    try{
      const ticket=secure?await requestTicket(target):target;
      if(current!==serial)return;
      expires=secure?Number(ticket.split('.')[1])*1000:Infinity;
      if(secure&&(!ticket.startsWith(target+'.')||!(expires>Date.now())))throw Error();
      input.value=location.origin+location.pathname+'#'+ticket;
      note.textContent=secure?'Без пароля до '+new Date(expires).toLocaleString('ru-RU',
        {day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}):'Локальная игра';
      drawQR(input.value,qr);qr.hidden=false
    }catch{
      input.placeholder='Проверь связь';copy.textContent='Попробовать снова'
    }finally{if(current===serial)copy.disabled=false}
  }
  copy.onclick=async()=>{
    if(!input.value||expires<=Date.now())return show(room);
    const current=serial;
    let done=false;
    try{await navigator.clipboard.writeText(input.value);done=true}catch{
      if(current!==serial)return;
      input.focus();input.onclick();
      try{done=document.execCommand('copy')}catch{}
    }
    if(current===serial)copy.textContent=done?'Скопировано!':'Скопируй выделенное'
  };
  return {show,close}
}
