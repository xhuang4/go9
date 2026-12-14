/* UNO table UI. State transitions and CPU observations live in engine.js. */
(() => {
  'use strict';
  const SAVE='pocket-uno-v1',PREFS='pocket-uno-settings-v1';
  const $=id=>document.getElementById(id),clone=value=>JSON.parse(JSON.stringify(value));
  const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const levels=['easy','medium','hard'];
  let game=null,setupOpen=true,pendingCard=null,revealedSeat=null,lastTurn=null,handPage=0;
  let sortColor=true,cpuPaused=false,notice='',savedFocus=null,lastWidth=0;
  function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))||fallback}catch(_){return fallback}}
  function write(key,value){
    try{localStorage.setItem(key,JSON.stringify(value));$('saveWarning').hidden=true;return true}
    catch(_){$('saveWarning').textContent='This browser cannot save progress. Keep this page open to continue your game.';$('saveWarning').hidden=false;return false}
  }
  function save(){if(game){game.cpuPaused=cpuPaused;write(SAVE,game)}}
  function isCpu(seat){return !!game&&game.opponents.cpuSeats.includes(seat)}
  function humanSeats(){return game.names.map((_,i)=>i).filter(i=>!isCpu(i))}
  function seatName(seat){return seat<0?'Table':isCpu(seat)?'CPU '+seat:game.names[seat]||'Player '+(seat+1)}
  function clearCpu(){PocketPlayers.scheduleCpu(null)}
  function busy(){return setupOpen||!$('rulesDialog').hidden||!$('colorDialog').hidden}
  function activeHuman(){return game&&game.state.phase!=='over'&&!isCpu(game.state.turn)}
  function handIsOpen(){return activeHuman()&&(humanSeats().length===1||revealedSeat===game.state.turn)}
  function fitColumns(){if(window.matchMedia('(min-width:1000px) and (orientation:landscape)').matches)return 4;const width=$('handGrid').clientWidth||window.innerWidth;return width>=730?7:width>=590?6:width>=450?5:4}
  function getScoreKey(){return 'uno:'+game.id+(game.format==='match'?':match':':round:'+game.round)}
  function scoreSettings(){return {...PocketPlayers.boardSettings(game.opponents,game.names.length),format:game.format==='match'?'500':'round'}}
  function settleRound(){
    const s=game.state;if(s.phase!=='over')return;
    if(game.scoredRound!==game.round){
      if(s.winner>=0)game.scores[s.winner]+=s.points;
      game.scoredRound=game.round;game.roundResults.push({round:game.round,winner:s.winner,points:s.points});
      game.matchWinner=game.format==='match'&&s.winner>=0&&game.scores[s.winner]>=500?s.winner:-1;
      save();
    }
    if(game.format==='round'||game.matchWinner>=0){
      const winner=game.format==='round'?s.winner:game.matchWinner;
      PocketPlayers.record('uno',getScoreKey(),game.names,PocketPlayers.outcome(game.names.length,winner),scoreSettings(),{points:s.points,rounds:game.round});
    }
  }
  function snapshot(){return {state:clone(game.state),scores:game.scores.slice(),scoredRound:game.scoredRound,roundResults:clone(game.roundResults),matchWinner:game.matchWinner}}
  function apply(action,human=false){
    if(!game||setupOpen||game.state.phase==='over')return;
    clearCpu();
    try{
      const next=UnoEngine.move(game.state,action);
      if(human&&game.state.phase!=='drawn'){
        game.history.push(snapshot());if(game.history.length>30)game.history.shift();
      }
      const prior=game.state.turn;game.state=next;pendingCard=null;notice='';
      if(next.turn!==prior||isCpu(next.turn))revealedSeat=null;
      if(next.phase==='drawn'&&!isCpu(next.turn)){
        notice='The outlined new card is playable. Play it or keep it and pass.';
        const ids=orderedHand(next.turn);handPage=Math.floor(ids.indexOf(next.drawnId)/fitColumns());
      }else handPage=0;
      settleRound();save();render();
    }catch(error){notice=error.message||'That action is unavailable.';render()}
  }
  function cpuMove(){
    if(!game||busy()||game.state.phase==='over'||!isCpu(game.state.turn))return;
    const action=UnoEngine.chooseAction(UnoEngine.observation(game.state),game.opponents.level);
    apply(action);
  }
  function schedule(){
    if(!game||busy()||cpuPaused||game.state.phase==='over'||!isCpu(game.state.turn)){clearCpu();return}
    const id=game.id,round=game.round,sequence=game.state.sequence,seat=game.state.turn;
    PocketPlayers.scheduleCpu('uno:'+id+':'+round+':'+sequence,()=>{
      if(game&&game.id===id&&game.round===round&&game.state.sequence===sequence&&game.state.turn===seat&&!busy()&&!cpuPaused)cpuMove();
    });
  }
  function openDialog(id){
    clearCpu();savedFocus=document.activeElement;$('colorDialog').hidden=id!=='colorDialog';$('rulesDialog').hidden=id!=='rulesDialog';
    document.querySelector('main').inert=true;$(id).querySelector('button').focus();
  }
  function closeDialogs(){
    $('colorDialog').hidden=true;$('rulesDialog').hidden=true;document.querySelector('main').inert=false;
    pendingCard=null;if(savedFocus&&savedFocus.isConnected)savedFocus.focus();schedule();
  }
  function colorButtons(){return UnoEngine.COLORS.map(color=>'<button class="color-choice" data-color="'+color+'">'+UnoCards.swatch(color)+UnoCards.colorName(color)+'</button>').join('')}
  function selectCard(id){
    if(busy()||!handIsOpen()||!UnoEngine.legal(game.state).includes(id))return;
    if(UnoEngine.card(id).color==='wild'){
      pendingCard=id;$('wildPreview').innerHTML=UnoCards.face(UnoEngine.card(id));openDialog('colorDialog');
      $('wildColors').querySelector('button').focus();
    }else apply({type:'play',card:id},true);
  }
  function undo(){
    if(!game||setupOpen||!game.history.length||game.undo?.remaining===0)return;
    clearCpu();if(!PocketPlayers.useUndo(game))return;
    PocketPlayers.record('uno',getScoreKey(),game.names,null);
    const old=game.history.pop();Object.assign(game,old);revealedSeat=null;pendingCard=null;handPage=0;
    closeDialogs();notice='Last human decision and CPU replies undone.';save();render();
  }
  function nextRound(){
    clearCpu();game.round++;game.state=UnoEngine.create({count:game.names.length,dealer:(game.state.dealer+1)%game.names.length});
    game.history=[];game.matchWinner=-1;if(game.undo)game.undo.remaining=game.undo.limit;
    revealedSeat=null;lastTurn=null;handPage=0;notice='';save();render();
  }
  function setup(){
    clearCpu();closeDialogs();setupOpen=true;clearCpu();revealedSeat=null;$('setup').hidden=false;$('play').hidden=true;
    const previous=read(PREFS,{}),defaults=PocketPlayers.defaults('uno');
    let count=[2,3,4].includes(previous.count)?previous.count:4;
    $('setup').innerHTML='<div class="setup-wrap"><div class="setup-intro"><div class="setup-logo">'+UnoCards.logo()+'</div><div><span class="eyebrow">Pocket Card Room</span><h2>One card to go.</h2><p>Big, illustrated cards. Clever opponents. A table for the whole family.</p><p class="quiet">Colors, shapes and clear labels help every card stay readable.</p></div></div><form id="setupForm" class="setup-form"><h2>Set your table</h2><label class="field">Players <select id="playerCount"><option value="2">2 players</option><option value="3">3 players</option><option value="4">4 players</option></select></label><div id="cpuSetup"></div><label class="field">Game <select id="gameFormat"><option value="round">Quick round</option><option value="match">Match to 500</option></select></label><label class="field">Undos per round <select id="undoChoice"><option value="0">Off</option><option value="1">1 undo</option><option value="3">3 undos</option><option value="5">5 undos</option><option value="unlimited">Unlimited</option></select></label><div id="nameRows" class="setup-names"></div><p id="formError" class="form-error" role="status"></p><button type="submit" class="primary">Deal cards</button><button type="button" id="resumeButton"'+(game?'':' hidden')+'>Resume current game</button><div class="setup-rules"><p><strong>Automatic UNO calls.</strong> Legal Wild +4 plays only; no stacking.</p><p>CPU players have Easy, Medium and Hard levels. Names and completed results are remembered on this device.</p></div></form></div>';
    $('playerCount').value=String(count);$('gameFormat').value=previous.format==='match'?'match':'round';
    $('undoChoice').value=['0','1','3','5','unlimited'].includes(previous.undo)?previous.undo:'3';
    const initial=previous.opponents||{mode:'cpu',level:'medium',cpuSeats:Array.from({length:count-1},(_,i)=>i+1)};
    const opponents=PocketPlayers.opponentSetup('uno',count,initial);$('cpuSetup').appendChild(opponents.element);
    let fields=[],rows=[],draft=defaults.slice();
    function drawNames(){
      fields.forEach((f,i)=>draft[i]=f.value);fields=[];rows=[];$('nameRows').textContent='';
      for(let i=0;i<count;i++){
        const row=document.createElement('div');$('nameRows').appendChild(row);rows.push(row);
        fields.push(PocketPlayers.namePicker(row,'Player '+(i+1),draft[i]||''));
      }
      syncNames();
    }
    function syncNames(){const cpus=opponents.settings().cpuSeats;rows.forEach((row,i)=>row.hidden=cpus.includes(i))}
    opponents.element.addEventListener('change',syncNames);
    $('playerCount').onchange=()=>{count=Number($('playerCount').value);opponents.setCount(count);drawNames()};
    drawNames();
    $('resumeButton').onclick=()=>{setupOpen=false;revealedSeat=null;render()};
    $('setupForm').onsubmit=event=>{
      event.preventDefault();const settings=opponents.settings(),names=fields.map((field,i)=>settings.cpuSeats.includes(i)?'':field.value.trim());
      if(!PocketPlayers.distinct(names)){$('formError').textContent='Use a different name for each human player, or leave a guest blank.';return}
      const format=$('gameFormat').value,undoChoice=$('undoChoice').value;
      clearCpu();PocketPlayers.remember('uno',names,settings.cpuSeats);PocketPlayers.rememberOpponents('uno',{...settings,count});
      write(PREFS,{count,format,undo:undoChoice,opponents:{...settings,count}});
      game={schema:1,id:PocketPlayers.id(),names,opponents:settings,format,round:1,scores:names.map(()=>0),scoredRound:0,roundResults:[],matchWinner:-1,state:UnoEngine.create({count,dealer:count-1}),history:[]};
      if(undoChoice!=='unlimited')game.undo={limit:Number(undoChoice),remaining:Number(undoChoice)};
      setupOpen=false;cpuPaused=false;revealedSeat=null;lastTurn=null;handPage=0;notice='';save();render();
    };
  }
  function orderedHand(seat){
    const ids=game.state.hands[seat].slice();
    if(sortColor)ids.sort((a,b)=>{
      const ca=UnoEngine.card(a),cb=UnoEngine.card(b),colors=['red','yellow','green','blue','wild'];
      return colors.indexOf(ca.color)-colors.indexOf(cb.color)||a-b;
    });
    return ids;
  }
  function logText(entry){
    const who=seatName(entry.seat);
    switch(entry.type){
      case 'deal':return 'Seven cards each. Opening card: '+UnoEngine.name(entry.card)+'.';
      case 'play':return who+' played '+UnoEngine.name(entry.card)+(UnoEngine.card(entry.card).color==='wild'?' · '+UnoCards.colorName(entry.color):'')+'.';
      case 'draw':return who+' drew '+entry.count+' card'+(entry.count===1?'':'s')+(entry.reason==='draw2'?' (+2).':entry.reason==='draw4'?' (+4).':'.');
      case 'pass':return who+(entry.reason==='kept'?' kept the drawn card and passed.':entry.reason==='empty'?' passed; the draw pile is empty.':' passed.');
      case 'color':return who+' chose '+UnoCards.colorName(entry.color)+'.';
      case 'skip':return who+' missed a turn.';
      case 'reverse':return 'Direction reversed'+(game.names.length===2?' · the same player goes again.':'.');
      case 'uno':return who+' · UNO! One card left.';
      case 'shuffle':return 'The discards were reshuffled. The top card stays.';
      case 'win':return who+' won '+entry.count+' points.';
      case 'stalemate':return 'Round drawn: the empty pile cannot advance play.';
      default:return '';
    }
  }
  function renderOpponents(hero){
    const s=game.state,seats=game.names.map((_,i)=>i).filter(i=>i!==hero);
    $('opponents').style.setProperty('--seats',seats.length);
    $('opponents').innerHTML=seats.map(i=>{
      const count=s.hands[i].length,preview=Math.min(count,5);
      return '<section class="seat'+(i===s.turn&&s.phase!=='over'?' active':'')+'"><strong>'+esc(seatName(i))+'</strong><div class="seat-meta">'+(isCpu(i)?esc(game.opponents.level[0].toUpperCase()+game.opponents.level.slice(1))+' CPU': 'Local player')+(game.format==='match'?' · '+game.scores[i]+' pts':'')+'</div><div class="seat-hand" aria-hidden="true">'+Array.from({length:preview},()=>'<span class="mini-card">'+UnoCards.back()+'</span>').join('')+'</div><span class="seat-count">'+count+' card'+(count===1?'':'s')+'</span>'+(count===1?'<span class="uno-badge">UNO!</span>':'')+'</section>';
    }).join('');
  }
  function renderHand(hero){
    const s=game.state,multiple=humanSeats().length>1,hidden=multiple&&(!activeHuman()||revealedSeat!==s.turn);
    $('handoff').hidden=!hidden||s.phase==='over';$('handPanel').hidden=hidden||s.phase==='over';
    if(hidden){
      $('handGrid').textContent='';
      $('handoff').innerHTML=activeHuman()?'<h2>Pass to '+esc(seatName(s.turn))+'</h2><p>Other players: look away before revealing this hand.</p><button id="revealHand" class="primary">Show my cards</button>':'<h2>Cards are covered</h2><p>'+esc(seatName(s.turn))+' is taking a turn.</p>';
      const reveal=$('revealHand');if(reveal)reveal.onclick=()=>{revealedSeat=s.turn;render()};
      return;
    }
    if(s.phase==='over'){$('handGrid').textContent='';return}
    const ids=orderedHand(hero),columns=fitColumns(),pages=Math.max(1,Math.ceil(ids.length/columns));
    handPage=Math.min(Math.max(0,handPage),pages-1);
    const start=handPage*columns,shown=ids.slice(start,start+columns),legal=handIsOpen()?UnoEngine.legal(s):[];
    $('handGrid').style.setProperty('--columns',columns);
    $('handTitle').textContent=seatName(hero)+' · '+ids.length+' card'+(ids.length===1?'':'s')+(game.format==='match'?' · '+game.scores[hero]+' pts':'');
    $('sortButton').textContent=sortColor?'Sort: color':'Sort: dealt';
    $('handHelp').textContent=isCpu(s.turn)?'Your cards stay visible while the CPU plays.':s.phase==='drawn'?'Only your newly drawn card may be played.':s.phase==='openingColor'?'Choose the opening color, then take your turn.':'Tap a dark-bordered card to play. Wild +4 requires no cards of the current color.';
    $('handGrid').innerHTML=shown.map(id=>'<button class="hand-card'+(legal.includes(id)?' playable':'')+(s.drawnId===id?' drawn':'')+'" data-card="'+id+'" aria-label="'+esc(UnoEngine.name(id))+(s.drawnId===id?', newly drawn':'')+'"'+(legal.includes(id)?'':' disabled')+'>'+UnoCards.face(UnoEngine.card(id))+'</button>').join('');
    $('pageLabel').textContent=(start+1)+'–'+Math.min(start+columns,ids.length)+' of '+ids.length+' cards';
    $('previousCards').disabled=handPage===0;$('nextCards').disabled=handPage>=pages-1;$('handPage').hidden=pages<=1;
  }
  function renderResult(){
    const s=game.state;$('result').hidden=s.phase!=='over';
    if(s.phase!=='over')return;
    const matchDone=game.matchWinner>=0,title=matchDone?seatName(game.matchWinner)+' wins the match!':s.winner>=0?seatName(s.winner)+' wins the round!':'A drawn round';
    $('result').innerHTML='<h2>'+esc(title)+'</h2><p>'+(s.winner>=0?s.points+' points from the remaining hands.':'No cards left to draw and no progress this round.')+'</p><div class="score-list">'+game.names.map((_,i)=>'<span>'+esc(seatName(i))+' <strong>'+game.scores[i]+'</strong> pts</span>').join('')+'</div><button id="nextRound" class="primary">'+(matchDone?'Start another match':game.format==='match'?'Next round':'Deal again')+'</button><button id="changeTable">Change table</button>';
    $('nextRound').onclick=matchDone?setup:nextRound;$('changeTable').onclick=setup;
  }
  function render(){
    if(!game||setupOpen){clearCpu();return}
    $('setup').hidden=true;$('play').hidden=false;
    const s=game.state;settleRound();
    const humans=humanSeats(),hero=humans.length===1?humans[0]:!isCpu(s.turn)?s.turn:humans[0];
    if(lastTurn!==s.turn){handPage=0;lastTurn=s.turn}
    renderOpponents(hero);
    $('drawPile').innerHTML=UnoCards.back();$('deckCount').textContent=s.drawPile.length;
    $('discard').innerHTML=UnoCards.face(UnoEngine.card(s.discard[s.discard.length-1]));
    $('activeColor').innerHTML=s.activeColor?UnoCards.swatch(s.activeColor)+'<span>'+UnoCards.colorName(s.activeColor)+'</span>':'<span>CHOOSE</span>';
    $('direction').textContent=s.direction===1?'↻ Clockwise':'↺ Counterclockwise';
    $('roundLabel').textContent='Round '+game.round+' · '+(game.format==='match'?'First to 500':'Quick round');
    const cpu=isCpu(s.turn),over=s.phase==='over',open=handIsOpen();
    $('turnTitle').textContent=over?'Round complete':seatName(s.turn)+(cpu?' · CPU turn':' · your turn');
    const log=s.log.map(logText).filter(Boolean);
    $('turnDetail').textContent=over?log[log.length-1]||'':s.phase==='openingColor'?'Choose the color of the opening Wild.':s.phase==='drawn'?'Play the new card or keep it and pass.':log[log.length-1]||'Match the current color, number or symbol.';
    $('cpuMode').hidden=!game.opponents.cpuSeats.length||over;$('cpuMode').textContent=cpuPaused?'Auto CPU':'Pause CPU';
    $('cpuStep').hidden=!cpuPaused||!cpu||over;
    renderHand(hero);renderResult();
    $('openingColors').hidden=!(s.phase==='openingColor'&&open);if(!$('openingColors').hidden)$('openingColors').innerHTML='<div class="color-options">'+colorButtons()+'</div>';
    $('drawButton').hidden=over;$('drawButton').disabled=!open||s.phase!=='play';$('drawPile').disabled=$('drawButton').disabled;
    $('drawButton').textContent='Draw 1 card';$('passButton').hidden=s.phase!=='drawn'||!open;
    PocketPlayers.undoButton($('undoButton'),game.history.length>0,game);
    $('notice').textContent=notice;
    $('historyList').innerHTML=log.slice(-18).reverse().map(line=>'<li>'+esc(line)+'</li>').join('');
    schedule();
  }
  function validSaved(value){
    if(!value||value.schema!==1||typeof value.id!=='string'||!Array.isArray(value.names)||value.names.length<2||value.names.length>4)return false;
    if(!value.names.every(name=>typeof name==='string'&&name.length<=24)||!UnoEngine.validate(value.state)||value.state.hands.length!==value.names.length)return false;
    if(!value.opponents||!['cpu','local'].includes(value.opponents.mode)||!Array.isArray(value.opponents.cpuSeats)||value.opponents.cpuSeats.some(i=>!Number.isInteger(i)||i<1||i>=value.names.length)||!levels.includes(value.opponents.level))return false;
    if(new Set(value.opponents.cpuSeats).size!==value.opponents.cpuSeats.length||value.opponents.mode==='local'&&value.opponents.cpuSeats.length)return false;
    if(!['round','match'].includes(value.format)||!Number.isInteger(value.round)||value.round<1||!Array.isArray(value.scores)||value.scores.length!==value.names.length||!value.scores.every(n=>Number.isFinite(n)&&n>=0))return false;
    function validMeta(meta){
      return Array.isArray(meta.scores)&&meta.scores.length===value.names.length&&meta.scores.every(n=>Number.isInteger(n)&&n>=0)&&
        Number.isInteger(meta.scoredRound)&&meta.scoredRound>=0&&meta.scoredRound<=value.round&&
        Number.isInteger(meta.matchWinner)&&meta.matchWinner>=-1&&meta.matchWinner<value.names.length&&
        Array.isArray(meta.roundResults)&&meta.roundResults.every(row=>row&&Number.isInteger(row.round)&&row.round>=1&&row.round<=value.round&&Number.isInteger(row.winner)&&row.winner>=-1&&row.winner<value.names.length&&Number.isInteger(row.points)&&row.points>=0);
    }
    if(!Array.isArray(value.history)||!validMeta(value))return false;
    if(value.undo&&(![0,1,3,5].includes(value.undo.limit)||!Number.isInteger(value.undo.remaining)||value.undo.remaining<0||value.undo.remaining>value.undo.limit))return false;
    value.history=value.history.slice(-30).filter(old=>old&&UnoEngine.validate(old.state)&&old.state.hands.length===value.names.length&&validMeta(old));
    return true;
  }
  $('drawButton').onclick=$('drawPile').onclick=()=>{if(handIsOpen()&&!busy())apply({type:'draw'},true)};
  $('passButton').onclick=()=>{if(handIsOpen()&&!busy())apply({type:'pass'},true)};
  $('undoButton').onclick=undo;$('newButton').onclick=setup;
  $('rulesButton').onclick=()=>openDialog('rulesDialog');$('closeRules').onclick=closeDialogs;$('cancelColor').onclick=closeDialogs;
  $('wildColors').innerHTML=colorButtons();
  $('wildColors').onclick=event=>{const button=event.target.closest('[data-color]');if(!button||pendingCard===null)return;const id=pendingCard;closeDialogs();apply({type:'play',card:id,color:button.dataset.color},true)};
  $('openingColors').onclick=event=>{const button=event.target.closest('[data-color]');if(button&&handIsOpen())apply({type:'color',color:button.dataset.color},true)};
  $('handGrid').onclick=event=>{const button=event.target.closest('[data-card]');if(button&&!button.disabled)selectCard(Number(button.dataset.card))};
  $('previousCards').onclick=()=>{handPage--;render()};$('nextCards').onclick=()=>{handPage++;render()};
  $('sortButton').onclick=()=>{sortColor=!sortColor;handPage=0;render()};
  $('cpuMode').onclick=()=>{cpuPaused=!cpuPaused;save();render()};$('cpuStep').onclick=cpuMove;
  document.addEventListener('keydown',event=>{
    const dialog=!$('rulesDialog').hidden?$('rulesDialog'):!$('colorDialog').hidden?$('colorDialog'):null;
    if(!dialog)return;
    if(event.key==='Escape'){event.preventDefault();closeDialogs()}
    if(event.key==='Tab'){
      const focusable=[...dialog.querySelectorAll('button')].filter(button=>!button.disabled),first=focusable[0],last=focusable[focusable.length-1];
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
    }
  });
  document.querySelector('.games-link').addEventListener('click',()=>{revealedSeat=null;clearCpu();if(game&&!setupOpen)render();clearCpu()},true);
  window.addEventListener('pocket-game-hide',()=>{revealedSeat=null;clearCpu();if(game&&!setupOpen){render();clearCpu()}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){revealedSeat=null;clearCpu()}else if(game&&!setupOpen)render()});
  window.addEventListener('pagehide',()=>{revealedSeat=null;clearCpu();save()});
  window.addEventListener('resize',()=>{if(game&&!setupOpen){if(lastWidth!==window.innerWidth){lastWidth=window.innerWidth;handPage=0}render()}});
  const saved=read(SAVE,null);
  if(validSaved(saved)){game=saved;cpuPaused=game.cpuPaused===true;setupOpen=false;render()}else setup();
})();
