'use strict';
var chess=new Chess(), moves=[], flipped=false, selected=null, pending=null;
var key='pocket-chess-game-v1', files='abcdefgh';
var seating='side';
var names={k:'king',q:'queen',r:'rook',b:'bishop',n:'knight',p:'pawn'};
function el(id){return document.getElementById(id)}
function save(){
  try{localStorage.setItem(key,JSON.stringify({moves:moves.map(function(move){return move.san}),flipped:flipped,seating:seating}))}
  catch(e){el('note').textContent='The browser could not save this game.'}
}
try{
  var saved=JSON.parse(localStorage.getItem(key));
  if(saved && Array.isArray(saved.moves)){
    saved.moves.forEach(function(m){var played=chess.move(m);if(!played)throw Error('Invalid saved move');moves.push(played)});
    flipped=Boolean(saved.flipped);
    if(saved.seating==='opposite')seating='opposite';
  }
}catch(e){chess.reset();moves=[]}
function result(){
  if(chess.in_checkmate())return PocketPlayers.label(chess.turn()==='w'?1:0,chess.turn()==='w'?'Black':'White')+' wins by checkmate';
  if(chess.in_stalemate())return 'Draw by stalemate';
  if(chess.insufficient_material())return 'Draw by insufficient material';
  if(chess.in_threefold_repetition())return 'Draw by repetition';
  if(chess.in_draw())return 'Draw by the 50-move rule';
  return '';
}
function complete(move){
  var played=chess.move(move);
  if(played){moves.push(played);save()}
  selected=null;pending=null;draw();
}
function tap(square){
  if(pending || PocketPlayers.isCpu(chess.turn()==='w'?0:1) || result())return;
  var legal=selected?chess.moves({square:selected,verbose:true}):[];
  var dest=legal.filter(function(m){return m.to===square});
  if(dest.length){
    if(dest[0].promotion){pending={from:selected,to:square};draw()}
    else complete({from:selected,to:square});
    return;
  }
  var piece=chess.get(square);
  selected=piece && piece.color===chess.turn() && selected!==square?square:null;
  draw();
}
function mark(button,letter,style){
  var label=document.createElement('span');label.className=style;label.textContent=letter;
  button.appendChild(label);
}
function draw(){
  var board=el('board'), fragment=document.createDocumentFragment();
  var seat=chess.turn()==='w'?0:1, cpu=PocketPlayers.isCpu(seat), solo=PocketPlayers.isCpu(1);
  var last=moves[moves.length-1], lastCpu=last && PocketPlayers.isCpu(last.color==='w'?0:1);
  var legal=selected?chess.moves({square:selected,verbose:true}).map(function(m){return m.to}):[];
  for(var i=0;i<64;i++){
    var index=flipped?63-i:i,col=index%8,rank=8-Math.floor(index/8),square=files[col]+rank;
    var button=document.createElement('button'),p=chess.get(square);
    button.className='sq'+((col+rank)%2?' dark':'')+(square===selected?' selected':'')+(legal.indexOf(square)>=0?' target':'')+(p?' occupied':'');
    if(lastCpu && (square===last.from || square===last.to))button.classList.add('cpu-last');
    button.disabled=cpu;
    button.setAttribute('aria-label',square+(p?' '+(p.color==='w'?'white ':'black ')+names[p.type]:' empty'));
    button.dataset.square=square;
    if(p){
      var pieceClass=p.color==='w'?'piece white':'piece';
      var farColor=flipped?'w':'b';
      if(!solo && seating==='opposite' && p.color===farColor)pieceClass+=' faces-far';
      var piece=document.createElement('span');
      piece.className=pieceClass;
      piece.innerHTML=window.chessPieceArt[p.color][p.type];
      button.appendChild(piece);
    }
    if(i%8===0)mark(button,rank,'coord');
    if(i>=56)mark(button,files[col],'coord file');
    fragment.appendChild(button);
  }
  board.textContent='';board.appendChild(fragment);
  var ending=result();PocketPlayers.score(ending?(chess.in_checkmate()?PocketPlayers.outcome(2,chess.turn()==='w'?1:0):['D','D']):null);
  el('turn').textContent=ending || PocketPlayers.label(seat,seat?'Black':'White')+(cpu?' is thinking…':' to move')+(chess.in_check()?' · Check':'');
  el('lastMove').textContent=lastCpu?'Computer played '+last.san+' ('+last.from+'–'+last.to+')':'';
  el('seating').hidden=solo;
  if(!ending)PocketPlayers.cpuTurn(seat,function(){
    if(!PocketPlayers.isCpu(chess.turn()==='w'?0:1) || result())return;
    var move=chess.chooseCpuMove(PocketPlayers.level());
    if(move)complete(move);
  });
  if(pending){el('undo').disabled=false;el('undo').textContent='Cancel promotion'}
  else PocketPlayers.undoButton(el('undo'),moves.length);
  el('promotion').hidden=!pending;
}
el('board').onclick=function(event){
  var button=event.target.closest('button');
  if(button)tap(button.dataset.square);
};
['q','r','b','n'].forEach(function(type){
  var button=document.createElement('button');button.textContent=names[type];
  button.onclick=function(){if(pending)complete({from:pending.from,to:pending.to,promotion:type})};
  el('promotion').appendChild(button);
});
el('seating').value=seating;
el('seating').onchange=function(){seating=this.value;save();draw()};
el('flip').onclick=function(){flipped=!flipped;save();draw()};
el('undo').onclick=function(){
  if(!pending){
    if(!moves.length||!PocketPlayers.useUndo())return;
    do {chess.undo();moves.pop()} while(moves.length && PocketPlayers.isCpu(chess.turn()==='w'?0:1));
  }
  pending=null;selected=null;save();draw();
};
el('reset').onclick=function(){
  if(moves.length&&!confirm('Start a new chess game?'))return;
  PocketPlayers.begin('chess',['White','Black'],draw,'',true);chess.reset();moves=[];pending=null;selected=null;save();draw();
};
PocketPlayers.begin('chess',['White','Black'],draw,'');draw();
if (!window.inGamesHub) {
var offline=el('offline'), fallback='Keep this board open to play offline.';
offline.textContent=fallback;
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js').then(function(){return navigator.serviceWorker.ready})
    .then(function(){offline.textContent='Offline ready'}).catch(function(){offline.textContent=fallback});
}

}
