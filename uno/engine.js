/* Classic 108-card UNO. Strategy receives only the public observation below. */
const UnoEngine=(()=>{
  'use strict';
  const COLORS=Object.freeze(['red','yellow','green','blue']);
  const LABELS={skip:'Skip',reverse:'Reverse',draw2:'Draw Two',wild:'Wild',draw4:'Wild Draw Four'};
  const CARDS=[];
  for(const color of COLORS){
    CARDS.push(Object.freeze({id:CARDS.length,color,value:'0'}));
    for(const value of ['1','2','3','4','5','6','7','8','9','skip','reverse','draw2']){
      for(let n=0;n<2;n++)CARDS.push(Object.freeze({id:CARDS.length,color,value}));
    }
  }
  for(const value of ['wild','draw4'])for(let n=0;n<4;n++)CARDS.push(Object.freeze({id:CARDS.length,color:'wild',value}));
  Object.freeze(CARDS);
  const fullDeck=()=>CARDS.map(c=>c.id);
  function card(id){
    if(!Number.isInteger(id)||!CARDS[id])throw Error('Unknown card.');
    return CARDS[id];
  }
  function name(id){const c=card(id);return c.color==='wild'?LABELS[c.value]:c.color[0].toUpperCase()+c.color.slice(1)+' '+(LABELS[c.value]||c.value)}
  function cardPoints(id){const c=card(id);return c.color==='wild'?50:LABELS[c.value]?20:Number(c.value)}
  function randomIndex(length,rng){return Math.min(length-1,Math.max(0,Math.floor(rng()*length)))}
  function shuffle(cards,rng){
    const a=cards.slice();
    for(let i=a.length-1;i>0;i--){const j=randomIndex(i+1,rng);[a[i],a[j]]=[a[j],a[i]]}
    return a;
  }
  function step(seat,direction,count,steps=1){return (seat+direction*steps%count+count)%count}
  function addLog(s,event){s.log.push(event);if(s.log.length>50)s.log.splice(0,s.log.length-50)}
  function take(s,seat,n,rng,reason){
    const picked=[];
    for(let i=0;i<n;i++){
      if(!s.drawPile.length&&s.discard.length>1){
        const top=s.discard[s.discard.length-1];
        s.drawPile=shuffle(s.discard.slice(0,-1),rng);s.discard=[top];
        addLog(s,{type:'shuffle',seat:-1,count:s.drawPile.length});
      }
      if(!s.drawPile.length)break;
      const id=s.drawPile.pop();s.hands[seat].push(id);picked.push(id);
    }
    // Drawn identities are deliberately omitted: the log is public information.
    addLog(s,{type:'draw',seat,count:picked.length,reason:reason||'turn',color:s.activeColor});
    return picked;
  }
  function matches(hand,id,topId,activeColor){
    const c=card(id),top=card(topId);
    if(c.value==='draw4')return !hand.some(other=>card(other).color===activeColor);
    return c.color==='wild'||c.color===activeColor||c.value===top.value;
  }
  function legalFor(hand,topId,activeColor,phase,drawnId){
    if(!['play','drawn'].includes(phase))return [];
    return hand.filter(id=>(phase!=='drawn'||id===drawnId)&&matches(hand,id,topId,activeColor));
  }
  function legal(s){return legalFor(s.hands[s.turn],s.discard[s.discard.length-1],s.activeColor,s.phase,s.drawnId)}
  function create(options={}){
    const count=options.count===undefined?4:Number(options.count),rng=options.rng||Math.random;
    if(!Number.isInteger(count)||count<2||count>4)throw Error('Choose two to four players.');
    const dealer=options.dealer===undefined?0:Number(options.dealer);
    if(!Number.isInteger(dealer)||dealer<0||dealer>=count)throw Error('Invalid dealer.');
    const s={version:1,hands:Array.from({length:count},()=>[]),drawPile:shuffle(fullDeck(),rng),discard:[],
      activeColor:null,turn:step(dealer,1,count),direction:1,dealer,phase:'play',drawnId:null,winner:-1,
      points:0,sequence:0,blockedPasses:0,log:[]};
    for(let round=0;round<7;round++)for(let n=1;n<=count;n++)s.hands[step(dealer,1,count,n)].push(s.drawPile.pop());
    // Set rejected +4 cards aside until an opening card is found. Even a fixed
    // test RNG cannot repeatedly select the same rejected +4 indefinitely.
    const rejected=[];let top=s.drawPile.pop();
    while(card(top).value==='draw4'){rejected.push(top);top=s.drawPile.pop()}
    if(rejected.length)s.drawPile=shuffle(s.drawPile.concat(rejected),rng);
    s.discard=[top];const first=s.turn,c=card(top);
    s.activeColor=c.color==='wild'?null:c.color;
    addLog(s,{type:'deal',seat:dealer,count:7,card:top});
    if(c.value==='wild')s.phase='openingColor';
    else if(c.value==='reverse'){
      s.direction=-1;s.turn=dealer;addLog(s,{type:'reverse',seat:dealer,reason:'opening'});
    }else if(c.value==='skip'){
      s.turn=step(first,1,count);addLog(s,{type:'skip',seat:first,reason:'opening'});
    }else if(c.value==='draw2'){
      take(s,first,2,rng,'draw2');s.turn=step(first,1,count);
      addLog(s,{type:'skip',seat:first,reason:'draw2'});
    }
    return s;
  }
  function clone(s){return {...s,hands:s.hands.map(h=>h.slice()),drawPile:s.drawPile.slice(),discard:s.discard.slice(),log:s.log.map(e=>({...e}))}}
  function finish(s,winner){
    s.phase='over';s.drawnId=null;s.winner=winner;
    s.points=winner<0?0:s.hands.reduce((sum,h,i)=>i===winner?sum:sum+h.reduce((n,id)=>n+cardPoints(id),0),0);
    if(winner>=0)s.turn=winner;
    addLog(s,{type:winner<0?'stalemate':'win',seat:winner,count:s.points});
  }
  function move(state,action,rng=Math.random){
    if(!state||!action||state.phase==='over')throw Error('This round has finished.');
    if(!validate(state))throw Error('This saved round is not valid.');
    const s=clone(state),actor=s.turn,count=s.hands.length;
    if(action.type==='color'){
      if(s.phase!=='openingColor'||!COLORS.includes(action.color))throw Error('Choose the opening color.');
      s.activeColor=action.color;s.phase='play';
      addLog(s,{type:'color',seat:actor,color:action.color,reason:'opening'});
    }else if(action.type==='draw'){
      if(s.phase!=='play')throw Error('You have already drawn this turn.');
      const picked=take(s,actor,1,rng,'turn');
      if(picked.length){
        s.blockedPasses=0;
        if(matches(s.hands[actor],picked[0],s.discard[s.discard.length-1],s.activeColor)){
          s.drawnId=picked[0];s.phase='drawn';
        }else{
          s.turn=step(actor,s.direction,count);s.drawnId=null;
          addLog(s,{type:'pass',seat:actor,reason:'unplayable'});
        }
      }else{
        s.blockedPasses++;s.turn=step(actor,s.direction,count);s.drawnId=null;
        addLog(s,{type:'pass',seat:actor,reason:'empty'});
        if(s.blockedPasses>=count)finish(s,-1);
      }
    }else if(action.type==='pass'){
      if(s.phase!=='drawn')throw Error('Draw one card before passing.');
      s.phase='play';s.drawnId=null;s.turn=step(actor,s.direction,count);
      addLog(s,{type:'pass',seat:actor,reason:'kept'});
    }else if(action.type==='play'){
      if(!legal(s).includes(action.card))throw Error('That card cannot be played now.');
      const c=card(action.card);
      if(c.color==='wild'&&!COLORS.includes(action.color))throw Error('Choose a color for your Wild.');
      s.hands[actor].splice(s.hands[actor].indexOf(action.card),1);s.discard.push(action.card);
      s.activeColor=c.color==='wild'?action.color:c.color;s.drawnId=null;s.phase='play';s.blockedPasses=0;
      addLog(s,{type:'play',seat:actor,card:action.card,color:s.activeColor});
      if(s.hands[actor].length===1)addLog(s,{type:'uno',seat:actor,count:1});
      if(c.value==='reverse'){
        s.direction*=-1;s.turn=count===2?actor:step(actor,s.direction,count);
        addLog(s,{type:'reverse',seat:actor});
      }else if(c.value==='skip'){
        const skipped=step(actor,s.direction,count);s.turn=step(skipped,s.direction,count);
        addLog(s,{type:'skip',seat:skipped,reason:'skip'});
      }else if(c.value==='draw2'||c.value==='draw4'){
        const target=step(actor,s.direction,count);
        take(s,target,c.value==='draw2'?2:4,rng,c.value);
        s.turn=step(target,s.direction,count);addLog(s,{type:'skip',seat:target,reason:c.value});
      }else s.turn=step(actor,s.direction,count);
      // A last-card draw penalty is paid before the winner's points are counted.
      if(!s.hands[actor].length)finish(s,actor);
    }else throw Error('Unknown action.');
    s.sequence++;
    return s;
  }
  function observation(s,seat=s.turn){
    if(!Number.isInteger(seat)||seat<0||seat>=s.hands.length)throw Error('Unknown seat.');
    return {seat,hand:s.hands[seat].slice(),counts:s.hands.map(h=>h.length),turn:s.turn,
      direction:s.direction,activeColor:s.activeColor,topCard:s.discard[s.discard.length-1],
      phase:s.phase,drawnId:seat===s.turn?s.drawnId:null,discard:s.discard.slice(),
      sequence:s.sequence,history:s.log.map(e=>({...e}))};
  }
  function colorCounts(hand){const counts={red:0,yellow:0,green:0,blue:0};for(const id of hand){const c=card(id);if(c.color!=='wild')counts[c.color]++}return counts}
  function chooseColor(hand,rng){
    const counts=colorCounts(hand),most=Math.max(...COLORS.map(c=>counts[c]));
    const tied=COLORS.filter(c=>counts[c]===most);return tied[randomIndex(tied.length,rng)];
  }
  function extraTurn(value,count){return count===2&&['skip','reverse','draw2','draw4'].includes(value)}
  // A bounded search over the CPU's own remaining cards. This is useful for
  // genuine two-player extra-turn combinations; no opponent cards are sampled.
  function burst(hand,topId,color,depth,budget={left:400}){
    if(!hand.length||depth<=0||budget.left--<=0)return 0;
    let best=0;const seen=new Set();
    for(const id of legalFor(hand,topId,color,'play',null)){
      const c=card(id),key=c.color+':'+c.value;if(seen.has(key))continue;seen.add(key);
      const rest=hand.filter(x=>x!==id);
      if(!rest.length)return 1;
      let value=1;
      if(extraTurn(c.value,2)){
        const colors=c.color==='wild'?COLORS:[c.color];
        value+=Math.max(...colors.map(next=>burst(rest,id,next,depth-1,budget)));
      }
      best=Math.max(best,value);
    }
    return best;
  }
  function actionScore(view,id,color,level){
    const c=card(id),remaining=view.hand.filter(x=>x!==id),count=view.counts.length;
    if(!remaining.length)return 100000;
    const next=step(view.seat,view.direction,count),prior=step(view.seat,-view.direction,count);
    const closest=Math.min(...view.counts.filter((_,i)=>i!==view.seat));
    const danger=closest<=2,counts=colorCounts(remaining),wild=c.color==='wild';
    let score=counts[color]*2.5+cardPoints(id)*(danger?.23:.065);
    // Wild flexibility is most useful while the hand is large and nobody is
    // about to go out. It is not worth hoarding fifty points at a tight finish.
    if(wild)score-=danger?2:remaining.length>2?11:3;
    if(c.value==='skip'||c.value==='draw2'||c.value==='draw4'){
      score+=view.counts[next]===1?38:view.counts[next]===2?19:3;
      if(c.value==='draw4')score+=danger?5:0;
    }
    if(c.value==='reverse'){
      if(count===2)score+=view.counts[next]<=2?29:5;
      else score+=(view.counts[next]<=2?17:0)-(view.counts[prior]<=2?15:0);
    }
    if(level==='medium')return score;
    const following=legalFor(remaining,id,color,'play',null).length;
    score+=Math.min(5,following)*1.8;
    const singletons=COLORS.filter(col=>counts[col]===1).length;
    score-=singletons*.8;
    let target=next;
    if(c.value==='reverse')target=count===2?view.seat:prior;
    else if(['skip','draw2','draw4'].includes(c.value))target=step(next,view.direction,count);
    if(target!==view.seat&&view.counts[target]<=2)score-=view.counts[target]===1?18:8;
    if(remaining.length===1&&card(remaining[0]).color===color)score+=8;
    if(extraTurn(c.value,count)){
      const chain=burst(remaining,id,color,Math.min(5,remaining.length));
      score+=chain*19;
      if(chain===remaining.length)score+=10000;
    }
    // Drawing is weak public evidence because voluntary draws are legal. A
    // recent play of that color cancels the signal, and a new card dilutes it.
    if(target!==view.seat){
      let weakness=0;
      for(const event of (view.history||[]).slice(-18)){
        if(event.seat!==target)continue;
        if(event.type==='play'&&event.color===color)weakness=0;
        if(event.type==='draw'){
          weakness*=.55;
          if(event.reason==='turn'&&event.color===color)weakness+=1;
        }
      }
      score+=Math.min(2,weakness)*(view.counts[target]<=2?5:1.5);
    }
    return score;
  }
  function chooseAction(view,level='medium',rng=Math.random){
    if(!view||view.turn!==view.seat||view.phase==='over')throw Error('It is not this CPU’s turn.');
    if(!['easy','medium','hard'].includes(level))level='medium';
    if(view.phase==='openingColor')return {type:'color',color:chooseColor(view.hand,rng)};
    const playable=legalFor(view.hand,view.topCard,view.activeColor,view.phase,view.drawnId);
    if(!playable.length)return {type:view.phase==='drawn'?'pass':'draw'};
    if(level==='easy'){
      const id=playable[randomIndex(playable.length,rng)],c=card(id);
      return c.color==='wild'?{type:'play',card:id,color:chooseColor(view.hand.filter(x=>x!==id),rng)}:{type:'play',card:id};
    }
    let best=-Infinity,choices=[];
    for(const id of playable){
      const c=card(id),remaining=view.hand.filter(x=>x!==id);
      const colors=c.color==='wild'?(level==='hard'?COLORS:[chooseColor(remaining,rng)]):[c.color];
      for(const color of colors){
        const value=actionScore(view,id,color,level),action=c.color==='wild'?{type:'play',card:id,color}:{type:'play',card:id};
        if(value>best+.0001){best=value;choices=[action]}
        else if(Math.abs(value-best)<.0001)choices.push(action);
      }
    }
    return choices[randomIndex(choices.length,rng)];
  }
  function validEvent(event,seats){
    if(!event||typeof event!=='object'||Array.isArray(event))return false;
    const types=['deal','play','color','draw','pass','skip','reverse','uno','shuffle','win','stalemate'];
    if(!types.includes(event.type)||!Number.isInteger(event.seat))return false;
    if(['shuffle','stalemate'].includes(event.type)){
      if(event.seat!==-1)return false;
    }else if(event.seat<0||event.seat>=seats)return false;
    if('card' in event&&(!Number.isInteger(event.card)||event.card<0||event.card>=108))return false;
    if('color' in event&&!COLORS.includes(event.color))return false;
    if(['deal','play'].includes(event.type)&&!Number.isInteger(event.card))return false;
    if(['play','color','draw'].includes(event.type)&&!COLORS.includes(event.color))return false;
    if(event.type==='play'&&card(event.card).color!=='wild'&&card(event.card).color!==event.color)return false;
    if(['deal','draw','uno','shuffle','win','stalemate'].includes(event.type)&&(!Number.isInteger(event.count)||event.count<0))return false;
    if(event.type==='deal'&&event.count!==7)return false;
    if(event.type==='draw'&&event.count>4)return false;
    if(event.type==='uno'&&event.count!==1)return false;
    if(event.type==='shuffle'&&(event.count<1||event.count>107))return false;
    if(event.type==='win'&&event.count>1240)return false;
    if(event.type==='stalemate'&&event.count!==0)return false;
    return true;
  }
  function validate(s){
    try{
      if(!s||s.version!==1||!Array.isArray(s.hands)||s.hands.length<2||s.hands.length>4||!s.hands.every(Array.isArray))return false;
      const n=s.hands.length;
      if(!Array.isArray(s.drawPile)||!Array.isArray(s.discard)||!s.discard.length||!Array.isArray(s.log)||s.log.length>50||!s.log.every(event=>validEvent(event,n)))return false;
      const all=s.hands.flat().concat(s.drawPile,s.discard);
      if(all.length!==108||new Set(all).size!==108||all.some(id=>!Number.isInteger(id)||id<0||id>=108))return false;
      if(!Number.isInteger(s.turn)||s.turn<0||s.turn>=n||!Number.isInteger(s.dealer)||s.dealer<0||s.dealer>=n)return false;
      if(![1,-1].includes(s.direction)||!['play','drawn','openingColor','over'].includes(s.phase))return false;
      if(s.phase==='openingColor'){
        if(s.activeColor!==null||card(s.discard[s.discard.length-1]).value!=='wild')return false;
      }else if(!COLORS.includes(s.activeColor))return false;
      if(s.phase==='drawn'){
        if(!s.hands[s.turn].includes(s.drawnId)||!legal(s).includes(s.drawnId))return false;
      }else if(s.drawnId!==null)return false;
      if(!Number.isInteger(s.sequence)||s.sequence<0||!Number.isInteger(s.points)||s.points<0)return false;
      if(!Number.isInteger(s.blockedPasses)||s.blockedPasses<0)return false;
      if(!Number.isInteger(s.winner)||s.winner<-1||s.winner>=n)return false;
      if(s.phase==='over'&&s.winner>=0&&s.hands[s.winner].length)return false;
      if(s.phase!=='over'&&(s.winner!==-1||s.hands.some(h=>!h.length)))return false;
      return true;
    }catch(e){return false}
  }
  return {COLORS,card,fullDeck,create,move,legal,observation,chooseAction,cardPoints,name,validate};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=UnoEngine;
