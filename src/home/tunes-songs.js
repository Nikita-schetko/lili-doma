// What one can play on the toy glockenspiel by the drops, see tunes.js. Only folk songs and tunes whose makers are long dead.
// 1…8 are the bars from C to the C above it, D is the drum, V the voice of whoever plays, - a rest; `:2` two eighths long;
// `|` ends a bar. `chords`: a bar each, a comma shares it. `meter`: eighths in a bar, `bpm`: quarters in a minute at full
// speed. `icon`: its picture. The place in the list goes over the network: new ones go to the end.
export const DRUM=8,VOICE=9;
const farm='4:2 4:2 4:2 1:2 | 2:2 2:2 1:4 | 6:2 6:2 5:2 5:2';
export const tunes=[
  {id:'lamb',title:'Барашек',icon:'tunes-lamb',meter:8,bpm:104,
    bars:'3:2 2:2 1:2 2:2 | 3:2 3:2 3:4 | 2:2 2:2 2:4 | 3:2 5:2 5:4 | 3:2 2:2 1:2 2:2 | 3:2 3:2 3:2 3:2 | 2:2 2:2 3:2 2:2 | 1:4 D:2 D:2',chords:'C | C | G | C | C | C | G | C'},
  {id:'farm',title:'Ферма',icon:'tunes-farm',meter:8,bpm:112,
    bars:farm+' | 4:4 V:2 V:2 | '+farm+' | 4:4 D:2 D:2 | V:2 V:2 4:2 4:2 | V:2 V:2 4:2 4:2 | V D V D V D V D | 4:4 V:4 | '+farm+' | 4:4 D:2 V:2',
    chords:'F | Bb,F | F,C | F | F | Bb,F | F,C | F | F | F | F | F | F | Bb,F | F,C | F'},
  {id:'geese',title:'Два гуся',icon:'strings-geese',meter:4,bpm:84,
    bars:'4 3 2 1 | 5:2 5:2 | 4 3 2 1 | 5:2 5:2 | 4 6 6 4 | 3 5 5 3 | 2 3 4 2 | 1:2 1:2 | 4 6 6 4 | 3 5 5 3 | 2 3 4 2 | 1:2 D:2',chords:'G | C | G | C | F | C | G | C | F | C | G | C'},
  {id:'star',title:'Звёздочка',icon:'strings-star',meter:8,bpm:100,
    bars:'1:2 1:2 5:2 5:2 | 6:2 6:2 5:4 | 4:2 4:2 3:2 3:2 | 2:2 2:2 1:4 | 5:2 5:2 4:2 4:2 | 3:2 3:2 2:4 | 5:2 5:2 4:2 4:2 | 3:2 3:2 2:4 | 1:2 1:2 5:2 5:2 | 6:2 6:2 5:4 | 4:2 4:2 3:2 3:2 | 2:2 2:2 1:4',
    chords:'C | F,C | F,C | G,C | C,F | C,G | C,F | C,G | C | F,C | F,C | G,C'},
  {id:'bells',title:'Бубенчики',icon:'strings-bells',meter:8,bpm:116,
    bars:'3:2 3:2 3:4 | 3:2 3:2 3:4 | 3:2 5:2 1:3 2 | 3:4 D:2 D:2 | 4:2 4:2 4:3 4 | 4:2 3:2 3:2 3 3 | 3:2 2:2 2:2 3:2 | 2:4 5:4 | 3:2 3:2 3:4 | 3:2 3:2 3:4 | 3:2 5:2 1:3 2 | 3:4 D:2 D:2 | 4:2 4:2 4:3 4 | 4:2 3:2 3:2 3 3 | 5:2 5:2 4:2 2:2 | 1:4 D:4',
    chords:'C | C | C | C | F | C | G | G | C | C | C | C | F | C | G | C'},
  {id:'jacques',title:'Братец Яков',icon:'strings-jacques',meter:8,bpm:108,
    bars:'1:2 2:2 3:2 1:2 | 1:2 2:2 3:2 1:2 | 3:2 4:2 5:4 | 3:2 4:2 5:4 | 5 6 5 4 3:2 1:2 | 5 6 5 4 3:2 1:2 | 1:2 5:2 1:4 | 1:2 5:2 1:4',chords:'C | C | C | C | C | C | C | C'},
  {id:'birch',title:'Берёзка',icon:'strings-birch',meter:4,bpm:84,
    bars:'6 6 6 6 | 5:2 4 4 | 3:2 2:2 | 6 6 8 6 | 5 5 4 4 | 3:2 2:2 | 3:2 4:2 | 5:2 4 4 | 3:2 2:2 | 3:2 4:2 | 5:2 4 4 | 3:2 2:2',chords:'Dm | Gm,Dm | A,Dm | Dm | Gm,Dm | A,Dm | A,Dm | Gm,Dm | A,Dm | A,Dm | Gm,Dm | A,Dm'},
  {id:'joy',title:'Ода к радости',icon:'strings-joy',meter:8,bpm:112,
    bars:'3:2 3:2 4:2 5:2 | 5:2 4:2 3:2 2:2 | 1:2 1:2 2:2 3:2 | 3:3 2 2:4 | 3:2 3:2 4:2 5:2 | 5:2 4:2 3:2 2:2 | 1:2 1:2 2:2 3:2 | 2:3 1 1:4',chords:'C | G | C | C,G | C | G | C | G,C'}
];
export const tones={C:[0,4,7],F:[5,9,0],G:[7,11,2],Am:[9,0,4],Dm:[2,5,9],Gm:[7,10,2],Bb:[10,2,5],A:[9,1,4]};
// {notes:[{at,len,key}],chords:[{at,name}],length} in eighths.
export function read(t){
  const notes=[],chords=[];let at=0;
  for(const bar of t.bars.split('|'))for(const w of bar.trim().split(/\s+/)){
    const [k,n]=w.split(':'),len=+n||1;if(k!=='-')notes.push({at,len,key:k==='D'?DRUM:k==='V'?VOICE:+k-1});at+=len
  }
  t.chords.split('|').forEach((c,i)=>{const names=c.trim().split(',');names.forEach((name,k)=>chords.push({at:(i+k/names.length)*t.meter,name}))});
  return {notes,chords,length:at}
}
