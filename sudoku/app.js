(() => {
  const key='pocket-sudoku-v1', $=id=>document.getElementById(id);
  function fresh(level){
    const clues=Sudoku.puzzle(level);
    return {level,clues,values:clues.slice(),marks:Array(81).fill(0),history:[],selected:clues.indexOf(0),notes:false};
  }
  let s;
  try{s=JSON.parse(localStorage.getItem(key))}catch{}
  if(!s)s=fresh('medium');
  const difficulty=$('difficulty');
  if(!s.level) difficulty.add(new Option('Classic (saved)','classic',true,true));
  difficulty.value=s.level||'classic';
  function save(){try{localStorage.setItem(key,JSON.stringify(s))}catch{}}
  const cells=Array.from({length:81},(_,i)=>{
    const b=document.createElement('button');b.className='cell';b.onclick=()=>select(i);$('board').appendChild(b);return b;
  });
  function select(i){s.selected=i;render()}
  function render(){
    let conflicts=0,filled=0;
    cells.forEach((b,i)=>{
      const val=s.values[i], peers=Sudoku.peers[i], clash=val && peers.some(j=>s.values[j]===val);
      if(val)filled++;if(clash)conflicts++;
      b.className=['cell',s.clues[i]?'given':'',i===s.selected?'active':peers.includes(s.selected)?'peer':'',clash?'conflict':''].join(' ');
      b.textContent=val||'';
      const marks=[];
      if(!val && s.marks[i]){
        const grid=document.createElement('span');grid.className='marks';
        for(let d=1;d<=9;d++){const digit=document.createElement('span');if(s.marks[i]&(1<<d)){digit.textContent=d;marks.push(d)}grid.appendChild(digit)}
        b.appendChild(grid);
      }
      b.setAttribute('aria-label','Row '+(1+Math.floor(i/9))+', column '+(1+i%9)+', '+(val||'empty')+(s.clues[i]?', clue':'')+(clash?', repeated':'')+(marks.length?', notes '+marks.join(' '):''));
      b.setAttribute('aria-pressed',String(i===s.selected));
    });
    const locked=!!s.clues[s.selected],done=filled===81&&!conflicts;
    $('scorePlayer').textContent=s.profile?.name||'Guest';
    PocketPlayers.singleResult('sudoku',s.profile,done?'W':null,{mode:'solo',level:s.level||'classic'});
    $('count').textContent=(81-filled)+' empty';PocketPlayers.undoButton($('undo'),s.history.length,s.profile);
    $('notes').setAttribute('aria-pressed',s.notes);$('erase').disabled=locked||!(s.values[s.selected]||s.marks[s.selected]);
    for(const b of $('pad').children)b.disabled=locked;
    $('status').textContent=done?'Puzzle solved.':conflicts?'Underlined numbers repeat in a row, column or box.':locked?'Printed clue. Choose an open square.':s.notes?'Tap digits to add or remove notes.':'Choose a square and enter a digit.';
    save();
  }
  function enter(d){
    const i=s.selected;if(s.clues[i])return;
    let val=d,marks=0;
    if(d&&s.notes){val=0;marks=s.marks[i]^(1<<d)}
    if(val===s.values[i]&&marks===s.marks[i])return;
    s.history.push([i,s.values[i],s.marks[i]]);s.values[i]=val;s.marks[i]=marks;render();
  }
  for(let d=1;d<=9;d++){const b=document.createElement('button');b.textContent=d;b.onclick=()=>enter(d);$('pad').appendChild(b)}
  $('erase').onclick=()=>enter(0);$('notes').onclick=()=>{s.notes=!s.notes;render()};
  $('undo').onclick=()=>{
    if(!s.history.length||!PocketPlayers.useUndo(s.profile))return;
    const [i,val,marks]=s.history.pop();s.selected=i;s.values[i]=val;s.marks[i]=marks;render()};
  function start(level){
    if(s.history.length && !confirm('Replace this puzzle and its entries?')){
      difficulty.value=s.level||'classic';return;
    }
    PocketPlayers.pickPlayer('sudoku',profile=>{
      s=fresh(level);s.profile=profile;
      const legacy=difficulty.querySelector('[value="classic"]');if(legacy)legacy.remove();
      difficulty.value=level;render();
    });
  }
  difficulty.onchange=()=>start(difficulty.value);
  $('fresh').onclick=()=>start(s.level||'medium');
  document.addEventListener('keydown',e=>{
    if(document.getElementById('playerSetup')||e.ctrlKey||e.altKey||e.metaKey||e.target===difficulty)return;
    if(/^[1-9]$/.test(e.key)){e.preventDefault();enter(Number(e.key))}
    else if(['Delete','Backspace'].includes(e.key)){e.preventDefault();enter(0)}
  });
  const finished=s.values.every((digit,i)=>digit && !Sudoku.peers[i].some(j=>s.values[j]===digit));
  if(!s.profile && !finished){
    PocketPlayers.pickPlayer('sudoku',profile=>{s.profile=profile;render()},false,!s.history.length);
  }
  render();
})();
