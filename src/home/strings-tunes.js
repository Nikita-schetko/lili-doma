// What is played on the guitar of the flat: the strings, the chords, the tunes. Numbers only, Node checks every
// one of them, see tests/home-strings.mjs. Only old tunes that belong to nobody.
//
// String 1 is the thin one: E4 B3 G3 D3 A2 E2, places 0…5 in the lists. Three frets are enough for every
// tune in here, and in the first position the number of the fret is the number of the finger as well.
export const open=[64,59,55,50,45,40],frets=3;
export const names=['Ми','Си','Соль','Ре','Ля','Ми'];
const letter={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
export const pitch=name=>{const m=/^([A-G])(#|b)?(\d)$/.exec(name);if(!m)throw Error('no such note: '+name);return letter[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0)+12*(+m[3]+1)};
export const hertz=p=>440*Math.pow(2,(p-69)/12);
// One number for a place on the neck: it goes over the network and into the saved tunes.
export const code=(s,f)=>s*4+f,string=c=>c>>2,fret=c=>c&3,sound=c=>open[c>>2]+(c&3);
// The only place within three frets, or -1.
export function place(p){for(let s=0;s<6;s++)if(p>=open[s]&&p-open[s]<=frets)return code(s,p-open[s]);return -1}

// What the left hand does, from string 1 to string 6: the fret, -1: this one is silent. `hand`: which finger.
export const chords=[
  {id:'Am',title:'Am',frets:[0,1,2,2,0,-1],hand:[0,1,3,2,0,0]},
  {id:'Dm',title:'Dm',frets:[1,3,2,0,-1,-1],hand:[1,3,2,0,0,0]},
  {id:'E',title:'E',frets:[0,0,1,2,2,0],hand:[0,0,1,3,2,0]},
  {id:'C',title:'C',frets:[0,1,0,2,3,-1],hand:[0,1,0,2,3,0]}
];
// Tones of a chord, and its open string for whoever keeps the bass: 0…5. Every one of them belongs to the chord.
export const harmony={C:[[0,4,7],5],G:[[7,11,2],2],D7:[[2,6,9,0],3],Dm:[[2,5,9],3],Am:[[9,0,4],4],E:[[4,8,11],5],F:[[5,9,0],4]};

// `bars`: a note and how many eighths it is long, C4 is one, C4:2 two; `|` ends a bar. `chords`: a bar each, two
// names share it. `tones`: the scale of the tune. `part`: these bars while one is learning, all of them for «Профи».
// `bpm`: quarters in a minute when it is played well. `right`: which finger of the right hand, in turns.
export const tunes=[
  {id:'geese',title:'Жили у бабуси',meter:4,bpm:84,tones:'G A B C D E',
    bars:'C4 B3 A3 G3 | D4:2 D4:2 | C4 B3 A3 G3 | D4:2 D4:2 | C4 E4 E4 C4 | B3 D4 D4 B3 | A3 B3 C4 A3 | G3:2 G3:2 | C4 E4 E4 C4 | B3 D4 D4 B3 | A3 B3 C4 A3 | G3:2 G3:2',
    chords:'D7 | G | D7 | G | C | G | D7 | G | C | G | D7 | G'},
  {id:'bells',title:'Бубенчики',meter:8,bpm:104,tones:'C D E F G',part:[8,16],
    bars:'E4:2 E4:2 E4:4 | E4:2 E4:2 E4:4 | E4:2 G4:2 C4:3 D4 | E4:8 | F4:2 F4:2 F4:3 F4 | F4:2 E4:2 E4:2 E4 E4 | E4:2 D4:2 D4:2 E4:2 | D4:4 G4:4 | '+
      'E4:2 E4:2 E4:4 | E4:2 E4:2 E4:4 | E4:2 G4:2 C4:3 D4 | E4:8 | F4:2 F4:2 F4:3 F4 | F4:2 E4:2 E4:2 E4 E4 | G4:2 G4:2 F4:2 D4:2 | C4:8',
    chords:'C | C | C | C | F | F C | Am D7 | G | C | C | C | C | F | F C | G | C'},
  {id:'birch',title:'Берёзка',meter:4,bpm:80,tones:'A B C D E G',
    bars:'E4 E4 E4 E4 | D4:2 C4 C4 | B3:2 A3:2 | E4 E4 G4 E4 | D4 D4 C4 C4 | B3:2 A3:2 | B3:2 C4:2 | D4:2 C4 C4 | B3:2 A3:2 | B3:2 C4:2 | D4:2 C4 C4 | B3:2 A3:2',
    chords:'Am | Dm Am | E Am | Am | Dm Am | E Am | E Am | Dm Am | E Am | E Am | Dm Am | E Am'},
  {id:'joy',title:'Ода к радости',meter:8,bpm:108,tones:'C D E F G',part:[0,8],
    bars:'E4:2 E4:2 F4:2 G4:2 | G4:2 F4:2 E4:2 D4:2 | C4:2 C4:2 D4:2 E4:2 | E4:3 D4 D4:4 | E4:2 E4:2 F4:2 G4:2 | G4:2 F4:2 E4:2 D4:2 | C4:2 C4:2 D4:2 E4:2 | D4:3 C4 C4:4 | '+
      'D4:2 D4:2 E4:2 C4:2 | D4:2 E4 F4 E4:2 C4:2 | D4:2 E4 F4 E4:2 D4:2 | C4:2 D4:2 G3:4 | E4:2 E4:2 F4:2 G4:2 | G4:2 F4:2 E4:2 D4:2 | C4:2 C4:2 D4:2 E4:2 | D4:3 C4 C4:4',
    chords:'C | G C | C | C G | C | G C | C | G C | G C | G C | G C | D7 G | C | G C | C | G C'},
  {id:'jacques',title:'Братец Яков',meter:8,bpm:100,tones:'G A B C D E',
    bars:'G3:2 A3:2 B3:2 G3:2 | G3:2 A3:2 B3:2 G3:2 | B3:2 C4:2 D4:4 | B3:2 C4:2 D4:4 | D4 E4 D4 C4 B3:2 G3:2 | D4 E4 D4 C4 B3:2 G3:2 | G3:2 D3:2 G3:4 | G3:2 D3:2 G3:4',
    chords:'G | G | G | G | G | G | G | G'},
  {id:'star',title:'Звёздочка',meter:8,bpm:96,tones:'G A B C D E',
    bars:'G3:2 G3:2 D4:2 D4:2 | E4:2 E4:2 D4:4 | C4:2 C4:2 B3:2 B3:2 | A3:2 A3:2 G3:4 | D4:2 D4:2 C4:2 C4:2 | B3:2 B3:2 A3:4 | D4:2 D4:2 C4:2 C4:2 | B3:2 B3:2 A3:4 | '+
      'G3:2 G3:2 D4:2 D4:2 | E4:2 E4:2 D4:4 | C4:2 C4:2 B3:2 B3:2 | A3:2 A3:2 G3:4',
    chords:'G | C G | C G | D7 G | G C | G D7 | G C | G D7 | G | C G | C G | D7 G'},
  {id:'fingers',title:'Перебор',meter:8,bpm:76,tones:'A B C D E F G#',right:'pima',
    bars:'A2 A3 C4 E4 A2 A3 C4 E4 | D3 A3 D4 F4 D3 A3 D4 F4 | E2 G#3 B3 E4 E2 G#3 B3 E4 | A2 A3 C4 E4 A2 A3 C4 E4 | '+
      'A2 A3 C4 E4 A2 A3 C4 E4 | D3 A3 D4 F4 D3 A3 D4 F4 | E2 G#3 B3 E4 E2 G#3 B3 E4 | A2 A3 C4 E4 A2:4',
    chords:'Am | Dm | E | Am | Am | Dm | E | Am'}
];

// The tune as it is played: {notes:[{at,len,p,c}], bass:[{at,len,s,name}], length}, times in eighths. `whole`: every bar.
export function read(tune,whole=true){
  const notes=[],bass=[],bars=tune.bars.split('|'),names=tune.chords.split('|'),[a,b]=!whole&&tune.part||[0,bars.length];let at=0;
  for(let i=a;i<b;i++){
    const start=at;
    for(const word of bars[i].trim().split(/\s+/)){const [name,len=1]=word.split(':'),p=pitch(name);notes.push({at,len:+len,p,c:place(p)});at+=+len}
    const list=names[i].trim().split(/\s+/),l=tune.meter/list.length;
    list.forEach((name,k)=>bass.push({at:start+k*l,len:l,s:harmony[name][1],name}))
  }
  return {notes,bass,length:at}
}
// Which chord sounds at this moment: its place in `bass`.
export function under(bass,at){let i=0;while(i+1<bass.length&&bass[i+1].at<=at)i++;return i}
