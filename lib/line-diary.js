// «Why was she so late?» The way there and back, and how often the page itself was silent: a tablet with its screen off,
// another program before it. Who walks alone says nothing for as long as he likes; but while he is told of
// a friend who moves, a page that is awake never leaves five seconds between two words.
export function lineDiary(now=()=>performance.now()) {
  const began = now(), trips = [];
  let sent = null, last = began, told = 0, naps = 0, longest = 0;
  const nap = () => { const gap = now()-last; if (gap > 5000 && told > 9) { naps++; longest = Math.max(longest,gap); } last = now(); told = 0; };
  return {
    asked() { if (sent === null) sent = now(); },
    answered() { if (sent !== null) { trips.push(now()-sent); sent = null; } },
    heard: nap,
    told() { told++; },
    end() {
      nap();
      if (!trips.length) return '';
      trips.sort((a,b) => a-b);
      const s = ms => Math.round(ms/1000)+' s';
      return 'line: '+s(now()-began)+', delay '+Math.round(trips[trips.length>>1])+' ms, at worst '+Math.round(trips[trips.length-1])+
        ' ms, the page was silent '+naps+' times'+(naps ? ', longest '+s(longest) : '');
    }
  };
}
