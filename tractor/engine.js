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
  function follow(hand,lead,g){
    const same=cheap(hand.filter(c=>group(c,g)===group(lead[0],g)),g);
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
    chosen.push(...cheap(hand.filter(c=>!chosen.includes(c)),g).slice(0,lead.length-chosen.length));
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
  function auto(hand,g){
    if(!g.table.length){const c=cheap(hand,g)[0];return hand.filter(id=>face(id)===face(c))}
    const lead=g.table[0].cards,base=follow(hand,lead,g).cards;
    if(lead.length!==1)return base;
    const candidates=hand.filter(c=>!legal(hand,[c],g));
    const winning=candidates.filter(c=>winner(g.table.concat({seat:g.turn,cards:[c]}),g)===g.turn);
    if(winner(g.table,g)%2===g.turn%2)return [candidates.slice().sort((a,b)=>points(b)-points(a)||power(a,g)-power(b,g))[0]];
    return winning.length?[cheap(winning,g)[0]]:base;
  }
  return {face,rank,suit,group,power,points,deal,bids,cheap,pieces,legal,play,auto};
})();
