// Our WebKit builds can play audio on the Mac even in headless mode.
// Disable realtime audio before page scripts, including popups. The audio
// tests can still install an OfflineAudioContext and inspect the samples.
const {webkit,chromium}=require('playwright');

function quietEngine(engine){
  return {
    async launch(options){
      const browser=await engine.launch(options);
      async function newContext(opts){
        const context=await browser.newContext(opts);
        await context.addInitScript(()=>{
          for(const key of ['AudioContext','webkitAudioContext']){
            Object.defineProperty(window,key,{configurable:true,writable:true,value:undefined});
          }
          // The gifts of the calendar put the first screen before «Кто играет?», see docs/calendar.md. Where they are not
          // what is checked (`?calendar`), all of them lie there unwrapped and seen, on whatever day the check runs.
          try{
            if(!/[?&]calendar\b/.test(location.search)&&!localStorage.getItem('lili.3d.gifts')){
              const d=new Date(),two=n=>(n<10?'0':'')+n;
              localStorage.setItem('lili.3d.gifts',JSON.stringify({open:[27,28,29,30,31].map(n=>'2026-12-'+n),seen:[],looked:d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate())}))
            }
          }catch(e){}
        });
        return context;
      }
      return {
        newContext,
        async newPage(opts){return (await newContext(opts)).newPage()},
        close:()=>browser.close()
      };
    }
  };
}
module.exports={webkit:quietEngine(webkit),chromium:quietEngine(chromium)};
