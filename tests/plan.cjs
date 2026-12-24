// Export the same furniture and wall paths used in the in-game map.
const fs=require('node:fs');
const {webkit}=require('./browser.cjs');
(async()=>{
 const {showMap}=await import('../src/map.js');
 const holder={querySelectorAll:()=>[]};
 showMap(holder,{x:-20,z:-20},[],()=>{});
 const browser=await webkit.launch();
 try{
   const page=await browser.newPage({viewport:{width:880,height:825},deviceScaleFactor:1.5});
   await page.setContent('<body style="margin:0;background:#fff3d5">'+holder.innerHTML+'</body>');
   const svg=await page.evaluate(()=>{
     const map=document.querySelector('svg');
     map.setAttribute('aria-label','План квартиры в игре «Лили дома»');
     map.setAttribute('width','880');map.setAttribute('height','825');
     map.removeAttribute('style');
     map.querySelectorAll(':scope > g[pointer-events="none"]:not(:first-of-type)').forEach(el=>el.remove());
     for(const g of map.querySelectorAll('[data-room]'))g.replaceWith(g.querySelector('text'));
     map.querySelector('.hint').textContent='Соня и Лили';
     map.insertAdjacentHTML('beforeend','<text x="55" y="63" class="heading">План квартиры</text>'+
       '<path class="map-opening" d="M579 609h41"/><text x="637" y="617">Проход</text>'+
       '<rect class="glass" x="578" y="641" width="43" height="8"/><text x="637" y="653">Окно</text>'+
       '<path class="wall" d="M578 681h43"/><text x="637" y="689">Стена</text>');
     return new XMLSerializer().serializeToString(map);
   });
   fs.writeFileSync('preview/plan.svg',svg);
   await page.screenshot({path:'preview/plan.png',scale:'css'});
   await page.setViewportSize({width:530,height:760});
   await page.evaluate(()=>{
     const map=document.querySelector('svg');
     map.setAttribute('viewBox','575 110 265 380');
     map.setAttribute('width','530');map.setAttribute('height','760');
     for(const t of map.querySelectorAll('text')) if(t.textContent!=='Детская')t.remove();
     const name=map.querySelector('text');
     name.setAttribute('x','704');name.setAttribute('y','327');
     name.style.fontSize='19px';
     map.insertAdjacentHTML('beforeend','<path d="M587.5 110H575V490H587.5ZM587.5 110H597V124.5H587.5Z" fill="#fff3d5"/>'+
       '<text x="705" y="120" text-anchor="middle" style="font-size:10px">Окно</text>'+
       '<path d="M690 370.4H817" stroke="#95593d" stroke-width="1.5" stroke-dasharray="4 3"/>'+
       '<text x="634" y="415" text-anchor="middle" style="font-size:13px">Коридор</text>'+
       '<text x="649" y="361" text-anchor="middle" style="font-size:13px">Дверь</text>'+
       '<text x="755" y="361" text-anchor="middle" style="font-size:13px">Ниша</text>');
   });
   await page.screenshot({path:'preview/room-plan.png'});
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
