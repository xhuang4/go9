// Each physical copy has its own ID. Both decks share the same face IDs.
const Tractor = (() => {
  const face = id => id % 54;
  const rank = id => face(id) % 13;
  const suit = id => Math.floor(face(id) / 13);
  const points = id => face(id) >= 52 ? 0 : ({3:5, 8:10, 11:10}[rank(id)] || 0);
  function group(id, g) {
    return face(id) >= 52 || rank(id) === g.level || suit(id) === g.trump ? 4 : suit(id);
  }
  function power(id, g) {
    if (face(id) >= 52) return 15 + face(id) - 52;
    if (rank(id) === g.level) return suit(id) === g.trump ? 14 : 13;
    return rank(id) - Number(rank(id) > g.level);
  }
  function step(id,g) {
    // There are twelve ordinary ranks below the level cards in a trump suit.
    if(group(id,g)!==4)return power(id,g);
    if(g.trump===-1)return face(id)>=52 ? face(id)-51 : 0;
    return power(id,g) - Number(power(id,g)>=13);
  }
  function groups(cards) {
    const out=new Map();
    for(const id of cards){const f=face(id);if(!out.has(f))out.set(f,[]);out.get(f).push(id)}
    return [...out.values()];
  }
  function pieces(cards,g) {
    const pairs=groups(cards).filter(a=>a.length===2).sort((a,b)=>step(a[0],g)-step(b[0],g));
    const runs=[];
    while(pairs.length){
      let best=[];
      for(const pair of pairs){
        let run=[pair],next;
        while((next=pairs.find(p=>step(p[0],g)===step(run[run.length-1][0],g)+1)))run.push(next);
        if(run.length>best.length)best=run;
      }
      runs.push(best.flat());
      for(const p of best)pairs.splice(pairs.indexOf(p),1);
    }
    return runs.concat(groups(cards).filter(a=>a.length===1));
  }
  function shuffled() {
    const deck=Array.from({length:108},(_,i)=>i);
    for(let i=107;i>0;i--){let j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
    return deck;
  }
  function deal(dealer=0,levels=[0,0]){
    const deck=shuffled();
    return {dealer,levels,level:levels[dealer%2],hands:Array.from({length:4},()=>deck.splice(0,25)),kitty:deck,
      trump:-1,phase:'bid',turn:dealer,table:[],score:0,previous:[],trick:1};
  }
  function bids(hand,g){
    return groups(hand.filter(id=>face(id)<52&&rank(id)===g.level||face(id)>=52)).flatMap(a=>{
      if(face(a[0])>=52)return a.length===2?[{suit:-1,strength:face(a[0])-49}]:[];
      return Array.from({length:a.length},(_,i)=>({suit:suit(a[0]),strength:i+1}));
    });
  }
  function cheap(cards,g){
    return cards.slice().sort((a,b)=>Number(group(a,g)===4)-Number(group(b,g)===4)||points(a)-points(b)||power(a,g)-power(b,g));
  }
  function sequence(pool,n,g){
    let pairs=groups(pool).filter(a=>a.length===2);
    for(const a of pairs){
      let chosen=a.slice(),last=step(a[0],g);
      while(chosen.length<2*n){const p=pairs.find(b=>step(b[0],g)===last+1);if(!p)break;chosen.push(...p);last++}
      if(chosen.length===2*n)return chosen;
    }
    return [];
  }
  function follow(hand,lead,g,order=cheap){
    const same=order(hand.filter(c=>group(c,g)===group(lead[0],g)),g);
    const chosen=[],shape=[];
    function take(a){for(const id of a){same.splice(same.indexOf(id),1);chosen.push(id)}}
    for(const p of pieces(lead,g)){
      let pairs=Math.floor(p.length/2);
      while(pairs){
        let n=pairs,run=[];
        while(n && !(run=sequence(same,n,g)).length)n--;
        shape.push(n);if(!n)break;
        take(run);pairs-=n;
      }
      shape.push(-1);
    }
    chosen.push(...same.slice(0,lead.length-chosen.length));
    chosen.push(...order(hand.filter(c=>!chosen.includes(c)),g).slice(0,lead.length-chosen.length));
    return {cards:chosen,shape:shape.join(',')};
  }
  function legal(hand,play,g){
    if(!play.length || new Set(play).size!==play.length || play.some(c=>!hand.includes(c)))return 'select';
    const lead=g.table[0]?.cards;
    if(!lead){
      if(play.some(c=>group(c,g)!==group(play[0],g)))return 'oneSuit';
      return !g.rules.throwing&&pieces(play,g).length>1?'throwOff':'';
    }
    if(play.length!==lead.length)return 'count';
    const matches=c=>group(c,g)===group(lead[0],g);
    if(play.filter(matches).length!==Math.min(lead.length,hand.filter(matches).length))return 'followSuit';
    if(follow(play,lead,g).shape!==follow(hand,lead,g).shape)return 'followShape';
    return '';
  }
  function comparable(cards,lead,g){
    if(cards.some(c=>group(c,g)!==group(cards[0],g)))return null;
    let pool=cards.slice(),values=[];
    for(const part of pieces(lead,g)){
      let run=part.length===1?pool.slice().sort((a,b)=>power(b,g)-power(a,g)).slice(0,1):sequence(pool,part.length/2,g);
      if(!run.length)return null;
      values.push(Math.max(...run.map(c=>power(c,g))));
      pool=pool.filter(c=>!run.includes(c));
    }
    return values;
  }
  function winner(table,g){
    const lead=table[0].cards;
    let best=table[0],values=comparable(lead,lead,g);
    for(const entry of table.slice(1)){
      const cat=group(entry.cards[0],g),old=group(best.cards[0],g);
      if(cat!==old&&cat!==4)continue;
      const v=comparable(entry.cards,lead,g);
      if(v&&(cat!==old||v.every((x,i)=>x>=values[i])&&v.some((x,i)=>x>values[i]))){best=entry;values=v}
    }
    return best.seat;
  }
  function checkedThrow(play,g){
    const parts=pieces(play,g);
    if(parts.length===1)return play;
    for(const p of parts.sort((a,b)=>a.length-b.length||power(a[0],g)-power(b[0],g))){
      const top=Math.max(...p.map(c=>power(c,g)));
      if(g.hands.some((h,i)=>{
        if(i===g.turn)return false;
        const higher=h.filter(c=>group(c,g)===group(p[0],g)&&power(c,g)>top-(p.length>1?p.length/2-1:0));
        return p.length===1?higher.length:sequence(higher,p.length/2,g).length;
      }))return p;
    }
    return play;
  }
  function play(g,requested){
    const seat=g.turn,cards=g.table.length?requested:checkedThrow(requested,g);
    g.hands[seat]=g.hands[seat].filter(c=>!cards.includes(c));
    g.table.push({seat,cards});g.turn=(seat+1)%4;
    if(g.table.length===4){
      (g.previous ||= []).push(g.table.slice());
      g.turn=winner(g.table,g);
      const attacking=g.turn%2!==g.dealer%2;
      if(attacking)g.score+=g.table.flatMap(e=>e.cards).reduce((a,c)=>a+points(c),0);
      g.phase='review';
      if(!g.hands[0].length){
        const n=Math.max(...pieces(g.table[0].cards,g).map(p=>p.length));
        g.bonus=attacking&&g.rules.bottom?g.kitty.reduce((a,c)=>a+points(c),0)*(n===1?2:2**(1+n/2)):0;
        g.score+=g.bonus;g.phase='done';
      }
    }
    return cards.length!==requested.length;
  }
  function easyPlay(hand,g){
    if(!g.table.length){const c=cheap(hand,g)[0];return hand.filter(id=>face(id)===face(c))}
    const lead=g.table[0].cards,base=follow(hand,lead,g).cards;
    if(lead.length!==1)return base;
    const candidates=hand.filter(c=>!legal(hand,[c],g));
    const winning=candidates.filter(c=>winner(g.table.concat({seat:g.turn,cards:[c]}),g)===g.turn);
    if(winner(g.table,g)%2===g.turn%2)return [candidates.slice().sort((a,b)=>points(b)-points(a)||power(a,g)-power(b,g))[0]];
    return winning.length?[cheap(winning,g)[0]]:base;
  }
  // Every policy receives just its own hand, the rules and public plays.
  function publicView({level,trump,dealer,turn,table,previous,rules,difficulty}){
    return {level,trump,dealer,turn,table,previous:previous||[],rules:rules||{},difficulty:difficulty||'medium'};
  }
  function chooseBid(hand,state,current){
    const g=publicView(state),offers=bids(hand,g).filter(b=>!current||b.strength>current.strength);
    if(g.difficulty==='easy')return offers.sort((a,b)=>b.strength-a.strength)[0]||null;
    let best=null,value=-Infinity;
    for(const offer of offers){
      const trump={...g,trump:offer.suit},trumps=hand.filter(c=>group(c,trump)===4);
      const pairs=groups(trumps).filter(a=>a.length===2).length;
      const control=trumps.reduce((n,c)=>n+1+power(c,trump)*.075,0)+pairs*2;
      const suitLengths=[0,1,2,3].filter(s=>s!==offer.suit).map(s=>hand.filter(c=>group(c,trump)===s).length);
      const score=control+offer.strength+(g.difficulty==='hard'?Math.max(0,4-Math.min(...suitLengths)):0);
      if(score>value){value=score;best=offer}
    }
    return best;
  }
  function holdingCost(hand,g){
    const cost=new Map();
    for(let cat=0;cat<=4;cat++){
      const subset=hand.filter(c=>group(c,g)===cat);
      const pairedSteps=new Set(groups(subset).filter(a=>a.length===2).map(a=>step(a[0],g)));
      for(const a of groups(subset)){
        const v=step(a[0],g),pair=a.length===2,connector=pair&&(pairedSteps.has(v+1)||pairedSteps.has(v-1));
        const price=(cat===4?9:0)+power(a[0],g)*.55+(pair?6:0)+(connector?4:0);
        for(const id of a)cost.set(id,price);
      }
    }
    return cost;
  }
  function bury(hand,state){
    const g=publicView(state);
    if(g.difficulty==='easy')return cheap(hand,g).slice(0,8);
    const pool=hand.slice(),bottom=[];
    while(bottom.length<8 && pool.length){
      const cost=holdingCost(pool,g),lengths=[0,0,0,0,0];
      for(const c of pool)lengths[group(c,g)]++;
      function penalty(c){
        const cat=group(c,g),voidBonus=cat<4?Math.max(0,5-lengths[cat]):0;
        return cost.get(c)+points(c)*(g.rules.bottom?1.6:-1.5)-voidBonus*(g.difficulty==='hard'?1.8:.8);
      }
      let pick=0;
      for(let i=1;i<pool.length;i++)if(penalty(pool[i])<penalty(pool[pick]))pick=i;
      bottom.push(pool.splice(pick,1)[0]);
    }
    return bottom;
  }
  // Legal single, pair, and consecutive-pair leads. The same shapes can also
  // overtake a lead when following suit or when entirely void and trumping.
  function combinations(hand,g){
    const moves=[];
    for(let cat=0;cat<=4;cat++){
      const sets=groups(hand.filter(c=>group(c,g)===cat));
      const pairs=sets.filter(a=>a.length===2);
      for(const a of sets)moves.push([a[0]]);
      function extend(run,top){
        moves.push(run);
        for(const pair of pairs)if(step(pair[0],g)===top+1)extend(run.concat(pair),top+1);
      }
      for(const pair of pairs)extend(pair,step(pair[0],g));
    }
    return moves;
  }
  function publicThreats(hand,g){
    const unseen=Array(54).fill(2),voids=Array.from({length:4},()=>new Set());
    for(const id of hand)unseen[face(id)]--;
    for(const trick of [...g.previous,g.table]){
      if(!trick.length)continue;
      const led=group(trick[0].cards[0],g);
      for(const entry of trick){
        for(const id of entry.cards)unseen[face(id)]--;
        if(entry.cards.some(c=>group(c,g)!==led))voids[entry.seat].add(led);
      }
    }
    // Retain duplicates in the hypothetical pool for pair/tractor tests.
    const pool=[];
    unseen.forEach((n,id)=>{if(n>0)pool.push(id);if(n===2)pool.push(id+54)});
    return {pool,voids};
  }
  function confidence(table,g,info){
    const winning=winner(table,g),cards=table.find(e=>e.seat===winning).cards;
    const led=group(table[0].cards[0],g),cat=group(cards[0],g);
    const rivalSeats=[];
    for(let seat=(table[table.length-1].seat+1)%4;seat!==table[0].seat;seat=(seat+1)%4){
      if(seat%2!==winning%2)rivalSeats.push(seat);
    }
    if(!rivalSeats.length)return 1;
    const peak=Math.max(...cards.map(c=>power(c,g)));
    if(!info)return Math.max(.1,Math.min(.88,.23+peak*.033+.12*(cat===4)+.08*(cards.length>1)-.1*(rivalSeats.length-1)));
    // Count plausible higher combinations for each still-to-act opponent.
    // Public voids rule out an overcall in that suit and increase trump risk.
    const lead=table[0].cards,parts=pieces(lead,g);
    const simple=parts.length===1;
    const tops=info.pool.filter(c=>group(c,g)===cat);
    const higher=tops.filter(c=>power(c,g)>peak);
    const better=simple&&cards.length>1?
      info.shapes.some(run=>run.length===cards.length&&group(run[0],g)===cat&&Math.max(...run.map(c=>power(c,g)))>peak):
      simple?higher.length:tops.length>=cards.length;
    const hasTrump=cat!==4&&(simple?info.shapes.some(run=>run.length===cards.length&&group(run[0],g)===4):
      info.pool.filter(c=>group(c,g)===4).length>=cards.length);
    let safe=1;
    for(const rival of rivalSeats){
      const voidLed=info.voids[rival].has(led);
      const over=better&&!info.voids[rival].has(cat)?(cards.length===1?Math.min(.75,.14*higher.length):.26):0;
      const ruff=hasTrump&&!info.voids[rival].has(4)?(voidLed?.85:.1):0;
      safe*=1-Math.max(over,ruff);
    }
    return safe;
  }
  function auto(hand,state){
    const g=publicView(state);
    if(g.difficulty==='easy')return easyPlay(hand,g);
    const lead=g.table[0]?.cards;
    if(lead && hand.length===lead.length)return hand.slice();
    const cost=holdingCost(hand,g),moves=combinations(hand,g);
    const hard=g.difficulty==='hard',info=hard?publicThreats(hand,g):null;
    if(info)info.shapes=combinations(info.pool,g);
    let candidates=moves;
    if(lead){
      const suit=group(lead[0],g),count=hand.filter(c=>group(c,g)===suit).length;
      // A complete simple combination of the right size follows any simple
      // lead of its own shape. For compound throws use the full rules check.
      const singleShape=pieces(lead,g).length===1;
      candidates=moves.filter(a=>a.length===lead.length&&
        (count?group(a[0],g)===suit:group(a[0],g)===4)&&
        (singleShape||!legal(hand,a,g)));
      // A mixed or incomplete combination still has to follow the strongest
      // available shape. Generate point-saving and point-feeding alternatives.
      for(const sign of [1,-1]){
        const order=cards=>cards.slice().sort((a,b)=>cost.get(a)-cost.get(b)+sign*2*(points(a)-points(b)));
        const option=follow(hand,lead,g,order).cards;
        if(!legal(hand,option,g))candidates.push(option);
      }
      candidates.push(follow(hand,lead,g).cards);
    }
    const before=g.table.length?winner(g.table,g):null;
    let best=candidates[0],high=-Infinity;
    for(const cards of candidates){
      const table=g.table.concat({seat:g.turn,cards});
      const win=winner(table,g),own=win%2===g.turn%2;
      const certainty=confidence(table,g,info);
      const chance=own ? .18+.82*certainty : .82*(1-certainty);
      const pts=table.reduce((s,e)=>s+e.cards.reduce((n,c)=>n+points(c),0),0);
      const final=hand.length===cards.length;
      const stakes=hard&&final&&g.rules.bottom?12*(cards.length>1?2:1):0;
      let value=(2*chance-1)*(pts+4+stakes);
      // Winning the lead and shedding long combinations are both useful.
      if(!lead)value+=cards.length*(1.4+certainty);
      if(before!==null&&before!==g.turn&&before%2===g.turn%2&&win===g.turn)value-=1.4;
      const keepControl=hard&&g.rules.bottom&&hand.length-cards.length<=6&&!final?1.45:1;
      // A complete tractor spends its pairs together, so its structure is preserved.
      const tractor=cards.length>=4 && cards.every(c=>group(c,g)===group(cards[0],g)) && pieces(cards,g).length===1;
      for(const c of cards){
        const withPair=cards.some(id=>id!==c && face(id)===face(c));
        const structure=tractor?10:withPair?6:0;
        value-=(cost.get(c)-structure)*.37*keepControl;
      }
      if(value>high){high=value;best=cards}
    }
    return best;
  }
  return {face,rank,suit,group,power,points,deal,bids,cheap,pieces,legal,play,auto,chooseBid,bury};
})();
