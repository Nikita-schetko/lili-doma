// The sums that earn tickets. `open({why,done})` lays the exercise book over the picture, wherever
// one is, and calls done(true) when a ticket has been earned. `ready` false: there is none yet, and
// then nothing costs anything, see tickets.js.
export function makeStudy(){return {ready:false,open(){return false},showing:()=>false,close(){}}}
