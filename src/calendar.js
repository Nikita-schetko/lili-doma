// Which of the later games are open. The rest waits behind its door: no card, no button, nothing of it stands about, no
// medal is shown. One day a door a day may open here. Whatever was there before (the hunt, a snowball) is never shut.
// The place of a game in the lists goes over the network, so a shut one keeps it: see `shut` in yard/games.js, home/games.js.
export const doors={yard:['bike','sleigh','worm','snow','hunt'],flat:['lessons','hall']};
// Old furniture of the yard that these games draw: it stands there also while they are shut.
const stands=['swing','spin','gym','hoop'];
// `all`: a debug build, so that one can play and check everything. `?calendar` shows it as it is outside.
export const calendar={all:false};
export function shutters(place,rules){
  const names=rules.map(r=>r[0]),shut=n=>!calendar.all&&names.indexOf(n)>=0&&doors[place].indexOf(n)<0;
  return {shut,drawn:n=>!shut(n)||stands.indexOf(n)>=0,
    // A medal begins with the name of its game.
    medal(m){const of=names.filter(n=>m.id.indexOf(n)===0).sort((a,b)=>b.length-a.length)[0];return !of||!shut(of)}}
}
