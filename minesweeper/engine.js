const Minefield=(()=>{
  const size=9, total=size*size, mineCount=10;
  const neighbors=Array.from({length:total},(_,i)=>{
    const cells=[];
    for(let r=-1;r<=1;r++)for(let c=-1;c<=1;c++){
      const row=Math.floor(i/size)+r,col=i%size+c;
      if((r||c)&&row>=0&&col>=0&&row<size&&col<size)cells.push(row*size+col);
    }
    return cells;
  });
  function fresh(){return {mines:null,open:Array(total).fill(false),flags:Array(total).fill(false),phase:'ready',hit:-1,mode:'reveal'}}
  function plant(s,first){
    const choices=neighbors.map((_,i)=>i).filter(i=>i!==first&&!neighbors[first].includes(i));
    s.mines=Array(total).fill(false);
    for(let i=0;i<mineCount;i++){
      const j=i+Math.floor(Math.random()*(choices.length-i));
      [choices[i],choices[j]]=[choices[j],choices[i]];
      s.mines[choices[i]]=true;
    }
    s.phase='playing';
  }
  const count=(s,i)=>neighbors[i].filter(j=>s.mines[j]).length;
  function play(s,i,mode){
    if(s.phase==='won'||s.phase==='lost')return;
    if(mode==='flag'){if(!s.open[i])s.flags[i]=!s.flags[i];return}
    if(s.flags[i])return;
    if(!s.mines)plant(s,i);
    let pending=[i];
    if(s.open[i]){
      if(neighbors[i].filter(j=>s.flags[j]).length!==count(s,i))return;
      pending=neighbors[i].slice();
    }
    while(pending.length){
      const j=pending.pop();if(s.open[j]||s.flags[j])continue;
      if(s.mines[j]){s.phase='lost';s.hit=j;return}
      s.open[j]=true;
      if(!count(s,j))pending.push(...neighbors[j]);
    }
    if(s.open.filter(Boolean).length===total-mineCount){s.phase='won';s.flags=s.mines.slice()}
  }
  return {fresh,play,count,mineCount};
})();
