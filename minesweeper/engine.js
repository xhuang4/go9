const Minefield=(()=>{
  const sizes={
    small:{cols:9,rows:9,mines:10},
    medium:{cols:16,rows:16,mines:40},
    large:{cols:30,rows:16,mines:99}
  };
  function buildNeighbors({cols,rows}){
    return Array.from({length:cols*rows},(_,i)=>{
      const cells=[];
      for(let r=-1;r<=1;r++)for(let c=-1;c<=1;c++){
        const row=Math.floor(i/cols)+r,col=i%cols+c;
        if((r||c)&&row>=0&&col>=0&&row<rows&&col<cols)cells.push(row*cols+col);
      }
      return cells;
    });
  }
  const nearby={};
  function neighbors(s){
    const size=s.size||'small';
    return nearby[size]||(nearby[size]=buildNeighbors(sizes[size]));
  }
  function fresh(size='small'){
    const {cols,rows}=sizes[size],total=cols*rows;
    return {size,mines:null,open:Array(total).fill(false),flags:Array(total).fill(false),phase:'ready',hit:-1,mode:'reveal'};
  }
  function plant(s,first){
    const adjacent=neighbors(s)[first];
    const choices=s.open.map((_,i)=>i).filter(i=>i!==first&&!adjacent.includes(i));
    s.mines=Array(s.open.length).fill(false);
    for(let i=0;i<sizes[s.size||'small'].mines;i++){
      const j=i+Math.floor(Math.random()*(choices.length-i));
      [choices[i],choices[j]]=[choices[j],choices[i]];
      s.mines[choices[i]]=true;
    }
    s.phase='playing';
  }
  const count=(s,i)=>neighbors(s)[i].filter(j=>s.mines[j]).length;
  function play(s,i,mode){
    if(s.phase==='won'||s.phase==='lost')return;
    if(mode==='flag'){if(!s.open[i])s.flags[i]=!s.flags[i];return}
    if(s.flags[i])return;
    if(!s.mines)plant(s,i);
    let pending=[i];
    if(s.open[i]){
      if(neighbors(s)[i].filter(j=>s.flags[j]).length!==count(s,i))return;
      pending=neighbors(s)[i].slice();
    }
    while(pending.length){
      const j=pending.pop();if(s.open[j]||s.flags[j])continue;
      if(s.mines[j]){s.phase='lost';s.hit=j;return}
      s.open[j]=true;
      if(!count(s,j))pending.push(...neighbors(s)[j]);
    }
    if(s.open.filter(Boolean).length===s.open.length-sizes[s.size||'small'].mines){s.phase='won';s.flags=s.mines.slice()}
  }
  return {fresh,play,count,sizes,mineCount:sizes.small.mines};
})();
