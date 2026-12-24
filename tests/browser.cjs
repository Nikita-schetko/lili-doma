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
