// The light of an open door. It grows out of the doorway until it fills the picture, behind it
// the yard changes into the flat or back, then it fades. Only when that takes longer than a
// moment a picture and a word appear, so that nobody waits in front of an empty page. One for
// the whole game, see `change` in yard/outing.js.
const css=`
#door-light{position:absolute;left:0;top:0;width:100%;height:100%;z-index:4;overflow:hidden;pointer-events:none;visibility:hidden;opacity:1}
#door-light.on{visibility:visible;pointer-events:auto}
#door-light.off{opacity:0;pointer-events:none;transition:opacity .42s ease-out}
#door-light i{position:absolute;width:160px;height:160px;margin:-80px 0 0 -80px;border-radius:50%;transform:scale(.05);opacity:0;background:radial-gradient(closest-side,#fffaec 0,#fff0cb 58%,rgba(255,226,160,0) 100%)}
#door-light b{position:absolute;left:0;top:0;width:100%;height:100%;opacity:0;background:#ffefc9;background:radial-gradient(circle at 50% 46%,#fff9ea 0,#ffedc4 55%,#ffd999 100%)}
#door-light.day i{background:radial-gradient(closest-side,#ffffff 0,#f1fbff 58%,rgba(215,240,252,0) 100%)}
#door-light.day b{background:#eaf7fb;background:radial-gradient(circle at 50% 40%,#ffffff 0,#ecf8fb 50%,#cfeaf6 100%)}
#door-light span{position:absolute;left:0;top:50%;width:100%;margin-top:-74px;text-align:center;font-size:27px;color:#6a4330;opacity:0;transition:opacity .3s}
#door-light span.on{opacity:1}
#door-light svg{display:block;width:84px;height:84px;margin:0 auto 12px;animation:nod .66s ease-in-out alternate infinite}
@media(prefers-reduced-motion:reduce){#door-light i{display:none}#door-light svg{animation:none}}`;
let root=null,spark,sheet,word,until=0,late=0,done=0,safe=0,on=false,kept=false;
const now=()=>Date.now();
function make(){
  document.head.appendChild(Object.assign(document.createElement('style'),{textContent:css}));
  root=document.createElement('div');root.id='door-light';root.setAttribute('aria-hidden','true');root.innerHTML='<i></i><b></b><span></span>';
  spark=root.children[0];sheet=root.children[1];word=root.children[2];document.body.appendChild(root)
}
export const light={
  // `x`, `y`: where the door is in the picture, 0…1. `day`: it leads out of doors.
  fill({x=.5,y=.5,seconds=.42,day=false}={}){
    if(on)return;
    if(!root)make();
    clearTimeout(done);clearTimeout(late);clearTimeout(safe);on=true;kept=false;until=now()+seconds*1000;
    x=Math.max(.05,Math.min(.95,x))*innerWidth;y=Math.max(.05,Math.min(.95,y))*innerHeight;
    root.className=day?'day':'';word.className='';word.textContent='';
    for(const el of [spark,sheet])el.style.transition='none';
    spark.style.left=x+'px';spark.style.top=y+'px';spark.style.transform='scale(.05)';spark.style.opacity=0;sheet.style.opacity=0;root.classList.add('on');
    void root.offsetWidth;
    const far=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))/46;
    spark.style.transition='transform '+seconds+'s cubic-bezier(.45,.05,.75,.7),opacity '+seconds*.35+'s linear';
    sheet.style.transition='opacity '+seconds*.55+'s ease-in '+seconds*.4+'s';
    spark.style.transform='scale('+far.toFixed(2)+')';spark.style.opacity=1;sheet.style.opacity=1;
    // Whoever has asked for it may have been called off.
    safe=setTimeout(()=>light.lift(),4500)
  },
  // Milliseconds until the picture is covered.
  left:()=>on?Math.max(0,until-now()):0,
  get on(){return on},
  get kept(){return kept},
  // The change behind it has begun: it stays until `lift`, and says what it is about if it lasts.
  keep(text,icon){
    clearTimeout(safe);clearTimeout(late);kept=true;
    late=setTimeout(()=>{word.innerHTML='<svg viewBox="0 0 64 64"><use href="#'+icon+'" xlink:href="#'+icon+'"/></svg>';word.appendChild(document.createTextNode(text));word.className='on'},620)
  },
  // Whoever has asked for it does not need it after all. A change that has begun goes on.
  drop(){if(!kept)light.lift()},
  lift(){
    if(!on)return;
    on=kept=false;clearTimeout(late);clearTimeout(safe);root.classList.add('off');
    done=setTimeout(()=>{root.className='';spark.style.opacity=sheet.style.opacity=0},480)
  }
};
