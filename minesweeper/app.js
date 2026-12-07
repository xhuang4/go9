(()=>{
  const key='pocket-minesweeper-v1',$=id=>document.getElementById(id);
  const flag='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 27V4l16 5-16 6" fill="#aa4338" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M4 28h12" stroke="currentColor" stroke-width="3"/></svg>';
  const mine='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2v28M2 16h28M6 6l20 20M6 26 26 6" stroke="currentColor" stroke-width="2.7"/><circle cx="16" cy="16" r="9" fill="currentColor"/><circle cx="13" cy="13" r="2" fill="#fff8df"/></svg>';
  let s;try{s=JSON.parse(localStorage.getItem(key))}catch{}if(!s)s=Minefield.fresh();
  const cells=s.open.map((_,i)=>{
    const b=document.createElement('button');b.className='cell';
    b.onclick=()=>{Minefield.play(s,i,s.mode);render()};
    b.oncontextmenu=e=>{e.preventDefault();Minefield.play(s,i,'flag');render()};
    $('board').appendChild(b);return b;
  });
  function render(){
    cells.forEach((b,i)=>{
      const n=s.open[i]?Minefield.count(s,i):0,exposed=s.phase==='lost'&&s.mines[i];
      const wrong=s.phase==='lost'&&s.flags[i]&&!s.mines[i];
      b.className='cell'+(s.open[i]?' open n'+n:'')+(s.flags[i]?' flag':'')+(i===s.hit?' hit':'');
      b.innerHTML=s.flags[i]?flag+(wrong?'<span class="wrong">×</span>':''):exposed?mine:n||'';
      const name=wrong?'incorrect flag':s.flags[i]?'flagged':exposed?'mine':s.open[i]?(n+' adjacent mines'):'covered';
      b.setAttribute('aria-label','Row '+(1+Math.floor(i/9))+', column '+(1+i%9)+', '+name);
    });
    $('count').textContent=s.flags.filter(Boolean).length+' flags';
    for(const mode of ['reveal','flag'])$(mode).setAttribute('aria-pressed',String(s.mode===mode));
    $('status').textContent=s.phase==='won'?'Field cleared. Every safe square is open.':s.phase==='lost'?'Mine hit. Start a new field to play again.':s.mode==='flag'?'Tap a covered square to place or remove a flag.':s.phase==='ready'?'Tap any square to start. Your first opening is safe.':'Tap a square to reveal it.';
    try{localStorage.setItem(key,JSON.stringify(s))}catch{}
  }
  for(const mode of ['reveal','flag'])$(mode).onclick=()=>{s.mode=mode;render()};
  $('fresh').onclick=()=>{if((s.phase==='playing'||(s.phase==='ready'&&s.flags.some(Boolean)))&&!confirm('Replace this minefield?'))return;s=Minefield.fresh();render()};
  render();
})();
