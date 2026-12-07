// Decisions receive the acting player's hole cards and a public snapshot of the table.
const HoldemCPU = (() => {
  const categoryUnit = 15 ** 5;
  const styles = [
    {looseness:0, aggression:0}, // also usable when simulating the human seat
    {looseness:0, aggression:0}, // Maya
    {looseness:.055, aggression:-.04}, // Jules
    {looseness:.02, aggression:.13} // Otis
  ];
  function packed(category, a=0, b=0, c=0, d=0, e=0) {
    return (((((category*15+a)*15+b)*15+c)*15+d)*15+e);
  }
  function straight(mask) {
    if (mask & (1<<14)) mask |= 1<<1;
    const starts = mask & (mask>>1) & (mask>>2) & (mask>>3) & (mask>>4);
    return starts ? 35 - Math.clz32(starts) : 0;
  }
  function highFive(category, mask) {
    let value=category;
    for(let n=0;n<5;n++) {
      const rank=31-Math.clz32(mask);
      value=value*15+rank; mask ^= 1<<rank;
    }
    return value;
  }
  // Seven-card evaluation for sampling; scores use the same ordering as the showdown.
  function rank(cards) {
    const counts=new Uint8Array(15), suits=[0,0,0,0], suitCount=[0,0,0,0];
    let mask=0, flush=-1;
    for(const card of cards) {
      const r=card%13+2, s=Math.floor(card/13);
      counts[r]++; mask |= 1<<r; suits[s] |= 1<<r;
      if (++suitCount[s]>=5) flush=s;
    }
    const run=straight(mask);
    if(flush>=0 && straight(suits[flush]))return packed(8,straight(suits[flush]));
    let four=0, three=0, pair=0, secondPair=0;
    for(let r=14;r>=2;r--) {
      if(counts[r]===4)four=r;
      else if(counts[r]===3 && !three)three=r;
      else if(counts[r]>=2) {
        if(!pair)pair=r;
        else if(!secondPair)secondPair=r;
      }
    }
    if(four)return packed(7,four,31-Math.clz32(mask ^ (1<<four)));
    if(three && pair)return packed(6,three,pair);
    if(flush>=0)return highFive(5,suits[flush]);
    if(run)return packed(4,run);
    if(three) {
      mask ^= 1<<three;
      const kicker=31-Math.clz32(mask);
      return packed(3,three,kicker,31-Math.clz32(mask ^ (1<<kicker)));
    }
    if(secondPair)return packed(2,pair,secondPair,31-Math.clz32(mask ^ (1<<pair) ^ (1<<secondPair)));
    if(pair) {
      mask ^= 1<<pair;
      const a=31-Math.clz32(mask);mask ^= 1<<a;
      const b=31-Math.clz32(mask);
      return packed(1,pair,a,b,31-Math.clz32(mask ^ (1<<b)));
    }
    return highFive(0,mask);
  }
  function startingStrength(cards) {
    const a=cards[0]%13+2,b=cards[1]%13+2,high=Math.max(a,b),low=Math.min(a,b);
    return (high+.6*low)/35+(a===b?.32:0)+(Math.floor(cards[0]/13)===Math.floor(cards[1]/13)?.07:0);
  }
  function hasDraw(cards, board) {
    if(board.length<3 || board.length>=5)return false;
    const suits=[0,0,0,0], ownSuits=cards.map(c=>Math.floor(c/13));
    let mask=0, own=0;
    for(const c of cards.concat(board)){suits[Math.floor(c/13)]++;mask|=1<<(c%13+2);}
    if(ownSuits.some(s=>suits[s]===4))return true;
    for(const c of cards)own |= 1<<(c%13+2);
    // A board-only four-card straight draw belongs to every player.
    let publicMask=0;
    for(const c of board)publicMask|=1<<(c%13+2);
    own &= ~publicMask;
    if(mask & (1<<14))mask|=2;
    if(own & (1<<14))own|=2;
    for(let low=1;low<=10;low++) {
      const window=31<<low, gaps=window & ~mask;
      if((window & own) && gaps && !(gaps & (gaps-1)))return true;
    }
    return false;
  }
  // Price only chips the actor can win. An all-in stack may contest the main pot
  // while other players, including those still to act, also contest a side pot.
  function pots(v) {
    const cap=v.players[v.seat].total+v.legal.call;
    const paid=v.players.map((p,i)=>i===v.seat?cap:Math.min(cap,p.total));
    const limits=[...new Set(paid)].sort((a,b)=>a-b);
    const layers=[];let prior=0;
    for(const limit of limits) {
      const amount=(limit-prior)*paid.filter(n=>n>=limit).length;
      if(amount)layers.push({amount,rivals:v.players.flatMap((p,i)=>
        i!==v.seat && !p.fold && p.total+p.chips>=limit?[i]:[])});
      prior=limit;
    }
    return layers;
  }
  function publicRead(v,seat) {
    // Most recent voluntary raise gives a more informative range than a blind.
    // A river raise is assessed on the river; a preflop raise sees no board.
    const actions=(v.actions||[]).filter(a=>a.seat===seat);
    const raises=actions.filter(a=>a.action==='raise');
    const last=raises[raises.length-1] || actions.filter(a=>a.action==='call').pop();
    if(!last)return null;
    return {board:v.board.slice(0,[0,3,4,5][last.street]),pressure:last.action==='raise'?
      Math.min(4,1.4+last.amount/Math.max(v.bb,last.pot)+.35*(raises.length-1)):.7};
  }
  function rangeWeight(cards,read) {
    let strength=startingStrength(cards);
    if(read.board.length) {
      const category=Math.floor(rank(cards.concat(read.board))/categoryUnit);
      const boardPair=read.board.some((a,i)=>read.board.slice(i+1).some(b=>a%13===b%13));
      strength=.25*strength+.3*Math.min(3,Math.max(0,category-(boardPair?1:0)))+
        (hasDraw(cards,read.board)?.2:0);
    }
    return Math.exp(read.pressure*Math.min(strength,1.1)*2);
  }
  function equity(v,level,rng=Math.random) {
    const unknown=[];
    for(let c=0;c<52;c++)if(!v.board.includes(c)&&!v.cards.includes(c))unknown.push(c);
    const rivals=v.players.flatMap((p,i)=>i!==v.seat&&!p.fold?[i]:[]);
    const reads=rivals.map(i=>level==='hard'?publicRead(v,i):null);
    const layers=pots(v), total=layers.reduce((a,p)=>a+p.amount,0);
    if(!total)layers.push({amount:1,rivals});
    const trials=level==='hard'?144:72;
    let equitySum=0;
    for(let t=0;t<trials;t++) {
      const deck=unknown.slice(), scores=[], holes=[];
      for(let j=0;j<rivals.length;j++) {
        // Sample candidate holes without reading the actual deck or any opponent's cards.
        const read=reads[j];
        let first=0,second=0,weightSum=0;
        for(let proposal=0;proposal<(read?4:1);proposal++) {
          const a=Math.floor(rng()*deck.length);
          let b=Math.floor(rng()*(deck.length-1));if(b>=a)b++;
          const weight=read?rangeWeight([deck[a],deck[b]],read):1;
          weightSum+=weight;
          if(!proposal || rng()*weightSum<weight){first=a;second=b;}
        }
        holes.push([deck[first],deck[second]]);
        for(const k of [Math.max(first,second),Math.min(first,second)]){deck[k]=deck[deck.length-1];deck.pop();}
      }
      const board=v.board.slice();
      while(board.length<5) {
        const k=Math.floor(rng()*deck.length);
        board.push(deck[k]);deck[k]=deck[deck.length-1];deck.pop();
      }
      const mine=rank(v.cards.concat(board));
      rivals.forEach((seat,j)=>{scores[seat]=rank(holes[j].concat(board));});
      for(const layer of layers) {
        let tied=1;
        for(const seat of layer.rivals){
          if(scores[seat]>mine){tied=0;break;}
          if(scores[seat]===mine)tied++;
        }
        if(tied)equitySum+=layer.amount/tied;
      }
    }
    return equitySum/((total||1)*trials);
  }
  function position(v) {
    let end=v.board.length?v.dealer:v.bbSeat;
    if(end==null)end=v.dealer;
    const seats=[];
    for(let offset=1;offset<=v.players.length;offset++){
      const i=(end+offset)%v.players.length;
      if(!v.players[i].fold && v.players[i].chips)seats.push(i);
    }
    return seats.length>1?seats.indexOf(v.seat)/(seats.length-1):1;
  }
  function choose(v,level,rng=Math.random) {
    const l=v.legal, pot=pots(v).reduce((a,p)=>a+p.amount,0)-l.call;
    const style=styles[v.seat]||styles[0], roll=rng();
    function raise(fraction) {
      const increment=Math.max(v.bb,Math.round((pot+l.call)*fraction/v.bb)*v.bb);
      return {action:'raise',target:Math.min(l.max,Math.max(l.min,v.price+increment))};
    }
    if(level==='easy') {
      let strength=startingStrength(v.cards);
      if(v.board.length) {
        const value=rank(v.cards.concat(v.board));
        strength=.18+Math.min(.7,Math.floor(value/categoryUnit)*.19)+(Math.floor(value/(15**4))%15)/100;
        if(v.board.length===5 && value===rank(v.board))strength=.33;
      }
      if(l.raise && roll<(strength>.55?.18+style.aggression:.025+Math.max(0,style.aggression)*.35))return raise(.45);
      if(l.call && roll>Math.min(.98,strength+style.looseness*2+.32-.7*l.call/Math.max(1,pot+l.call)))return {action:'fold'};
      return {action:'call'};
    }
    const share=equity(v,level,rng), opponents=v.players.filter((p,i)=>i!==v.seat&&!p.fold);
    const fair=1/(opponents.length+1), late=position(v), odds=l.call/Math.max(1,pot+l.call);
    const draw=hasDraw(v.cards,v.board), hard=level==='hard';
    const canBluff=opponents.every(p=>p.chips>0);
    const strong=share>fair+.10+.03*(l.call>v.bb);
    const pressure=style.aggression+.18*late;
    const valueBet=strong && roll<.58+pressure+.45*(share-fair);
    const semiBluff=draw && share>odds && roll<.08+pressure*.35;
    const bluff=hard && canBluff && opponents.length===1 && !l.call && late>.4 && roll<.06+pressure*.4;
    if(l.raise && (valueBet || (canBluff&&semiBluff) || bluff)) {
      let size=.5;
      if(hard)size=share>.75 || draw?.8:share>fair+.18?.65:.45;
      return raise(size);
    }
    const realization=v.board.length===5?1:.82+.12*late;
    if(l.call && share*realization+style.looseness<odds)return {action:'fold'};
    return {action:'call'};
  }
  return {choose,equity,rank};
})();
