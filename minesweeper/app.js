(()=>{
  const key='pocket-minesweeper-v1',$=id=>document.getElementById(id);
  const flag='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 27V4l16 5-16 6" fill="#aa4338" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M4 28h12" stroke="currentColor" stroke-width="3"/></svg>';
  const mine='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2v28M2 16h28M6 6l20 20M6 26 26 6" stroke="currentColor" stroke-width="2.7"/><circle cx="16" cy="16" r="9" fill="currentColor"/><circle cx="13" cy="13" r="2" fill="#fff8df"/></svg>';
  let s;try{s=JSON.parse(localStorage.getItem(key))}catch{}if(!s)s=Minefield.fresh();
  s.size=s.size||'small';
  const sizePicker=$('size'),board=$('board');
  function buildBoard(){
    const {cols,rows}=Minefield.sizes[s.size];
    sizePicker.value=s.size;
    board.closest('.layout').classList.toggle('wide-field',cols>9);
    board.style.setProperty('--cols',cols);board.style.setProperty('--rows',rows);
    board.parentElement.scrollLeft=0;
    board.textContent='';
    s.open.forEach((_,i)=>{
      const b=document.createElement('button');b.className='cell';
      b.onclick=()=>{Minefield.play(s,i,s.mode);render()};
      b.oncontextmenu=e=>{e.preventDefault();Minefield.play(s,i,'flag');render()};
      board.appendChild(b);
    });
  }
  function render(){
    const {cols,mines}=Minefield.sizes[s.size];
    Array.from(board.children).forEach((b,i)=>{
      const n=s.open[i]?Minefield.count(s,i):0,exposed=s.phase==='lost'&&s.mines[i];
      const wrong=s.phase==='lost'&&s.flags[i]&&!s.mines[i];
      b.className='cell'+(s.open[i]?' open n'+n:'')+(s.flags[i]?' flag':'')+(i===s.hit?' hit':'');
      b.innerHTML=s.flags[i]?flag+(wrong?'<span class="wrong">×</span>':''):exposed?mine:n||'';
      const name=wrong?'incorrect flag':s.flags[i]?'flagged':exposed?'mine':s.open[i]?(n+' adjacent mines'):'covered';
      b.setAttribute('aria-label','Row '+(1+Math.floor(i/cols))+', column '+(1+i%cols)+', '+name);
    });
    $('scorePlayer').textContent=s.profile?.name||'Guest';
    const outcome=s.phase==='won'?'W':s.phase==='lost'?'L':null;
    PocketPlayers.singleResult('minesweeper',s.profile,outcome,{mode:'solo',board:s.size});
    $('count').textContent=mines+' mines · '+s.flags.filter(Boolean).length+' flags';
    for(const mode of ['reveal','flag'])$(mode).setAttribute('aria-pressed',String(s.mode===mode));
    $('status').textContent=s.phase==='won'?'Field cleared. Every safe square is open.':s.phase==='lost'?'Mine hit. Start a new field to play again.':s.mode==='flag'?'Tap a covered square to place or remove a flag.':s.phase==='ready'?'Tap any square to start. Your first opening is safe.':'Tap a square to reveal it.';
    try{localStorage.setItem(key,JSON.stringify(s))}catch{}
  }
  for(const mode of ['reveal','flag'])$(mode).onclick=()=>{s.mode=mode;render()};
  function start(size){
    if((s.phase==='playing'||(s.phase==='ready'&&s.flags.some(Boolean)))&&!confirm('Replace this minefield?')){
      sizePicker.value=s.size;return;
    }
    PocketPlayers.pickPlayer('minesweeper',profile=>{
      s=Minefield.fresh(size);s.profile=profile;buildBoard();render();
    });
  }
  sizePicker.onchange=()=>start(sizePicker.value);
  $('fresh').onclick=()=>start(s.size);
  if(!s.profile && (s.phase==='ready'||s.phase==='playing')){
    PocketPlayers.pickPlayer('minesweeper',profile=>{s.profile=profile;render()});
  }
  buildBoard();render();
})();
