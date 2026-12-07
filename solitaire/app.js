(() => {
  const deck = PocketPokerDeck;
  deck.install();
  const key = 'pocket-solitaire-klondike-v1';
  const $ = id => document.getElementById(id);
  let state, profile, history = [], selected = null;
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved && saved.state.columns.length === 7 && saved.state.homes.length === 4) {
      state = saved.state;profile=saved.profile;
      history = Array.isArray(saved.history) ? saved.history : [];
    }
  } catch {}
  if (!state) state = Klondike.deal();
  function save() {
    try { localStorage.setItem(key,JSON.stringify({state,history,profile})); } catch {}
  }
  function button(loc, art, label, extra='', disabled=false) {
    return '<button type="button" data-loc="'+loc+'" class="pile '+extra+'" aria-label="'+label+'"'+
      (disabled?' disabled':'')+'>'+art+'</button>';
  }
  const suitNames = ['spades','hearts','diamonds','clubs'];
  function cardLabel(card) {
    return deck.shortName(card).slice(0,-1)+' of '+suitNames[Math.floor(card/13)];
  }
  function render(message) {
    const focus = document.activeElement.dataset.loc;
    const {stock,waste,homes,columns,hidden} = state;
    const count = homes.reduce((sum,pile)=>sum+pile.length,0);
    const won = count === 52;
    $('scorePlayer').textContent=profile?.name||'Guest';
    PocketPlayers.singleResult('solitaire',profile,won?'W':null,{mode:'solo'},won?{moves:state.moves}:null);
    $('score').textContent = 'Stock '+stock.length+' · '+count+' / 52 home · '+state.moves+' moves';
    PocketPlayers.undoButton($('undo'),history.length,profile);
    $('top').innerHTML = button('stock',stock.length?deck.back:'↻',
      stock.length?'Draw from stock, '+stock.length+' left':'Recycle waste',
      stock.length?'':'empty recycle',!stock.length&&!waste.length)+
      button('waste',waste.length?deck.face(waste[waste.length-1]):'',
        waste.length?'Waste, '+cardLabel(waste[waste.length-1]):'Empty waste',waste.length?'':'empty',!waste.length)+
      '<span aria-hidden="true"></span>'+homes.map((pile,i)=>button('home-'+i,
        pile.length?deck.face(pile[pile.length-1]):deck.suitMark(i),
        suitNames[i]+' foundation, '+(pile.length?cardLabel(pile[pile.length-1]):'empty'),pile.length?'':'empty')).join('');
    $('columns').innerHTML = columns.map((pile,col)=>{
      const layers = pile.map((card,at)=>{
        const down = at < hidden[col];
        const picked = selected && selected.kind==='column' && selected.col===col && at>=selected.at;
        return '<div class="layer'+(down?' down':'')+(picked?' selected':'')+(picked&&at===selected.at?' first-selected':'')+'">'+
          button('column-'+col+'-'+at,down?deck.back:deck.face(card),
            'Column '+(col+1)+', '+(down?'face down':cardLabel(card)),'',down)+'</div>';
      }).join('');
      return '<div class="column">'+(layers||button('column-'+col,'K','Empty column '+(col+1)+', Kings only','empty king'))+'</div>';
    }).join('');
    if (selected) {
      const node = document.querySelector('[data-loc="'+selected.id+'"]');
      node.setAttribute('aria-pressed','true');
      if(selected.kind!=='column') node.classList.add('picked');
    }
    $('status').textContent = won?'You won! All four suits are home.':message||'Tap a card to move it, or draw from the stock.';
    $('status').classList.toggle('won',won);
    if (focus) {
      let next = document.querySelector('[data-loc="'+focus+'"]:not(:disabled)');
      if (!next && focus.startsWith('column-')) next = document.querySelectorAll('.column')[Number(focus.split('-')[1])].querySelector('.layer:last-child button, :scope > button');
      if(next)next.focus({preventScroll:true});
    }
  }
  function commit(before,message) {
    history.push(before);
    if(history.length>200)history.shift();
    selected=null;
    save();
    render(message);
  }
  document.querySelector('.play').onclick = event=>{
    const node=event.target.closest('button[data-loc]');
    if (!node || node.disabled) return;
    const id=node.dataset.loc;
    const [kind,c,a]=id.split('-'), loc={id,kind,col:Number(c),at:Number(a)};
    const before=JSON.stringify(state);
    if(kind==='stock') {
      const drawing=state.stock.length>0;
      if(Klondike.draw(state))commit(before,drawing?'Drew '+cardLabel(state.waste[state.waste.length-1])+'.':'Waste returned to the stock.');
      return;
    }
    if(selected && selected.id===id){selected=null;render();return}
    if(selected && Klondike.move(state,selected,loc)){commit(before,'Moved to '+(kind==='home'?suitNames[loc.col]+' foundation.':'column '+(loc.col+1)+'.'));return}
    const pile=kind==='waste'?state.waste:kind==='home'?state.homes[loc.col]:state.columns[loc.col];
    if (!pile.length){render('That pile cannot take the selection. Choose another destination.');return}
    const changed=!!selected;
    selected=loc;
    const card=pile[kind==='column'?loc.at:pile.length-1];
    render((changed?'Selection changed to ':'Selected ')+cardLabel(card)+'. Tap a destination.');
  };
  $('undo').onclick=()=>{
    if(!history.length||!PocketPlayers.useUndo(profile))return;
    state=JSON.parse(history.pop());selected=null;save();render('Move undone.');
  };
  $('new').onclick=()=>{
    if(state.moves && !confirm('Start a new deal? This replaces the current one.'))return;
    PocketPlayers.pickPlayer('solitaire',chosen=>{
      profile=chosen;state=Klondike.deal();history=[];selected=null;save();render('New deal.');
    });
  };
  if(!profile && state.homes.some(pile=>pile.length<13)){
    PocketPlayers.pickPlayer('solitaire',chosen=>{profile=chosen;save();render()},false,!state.moves);
  }
  save();render();
})();
