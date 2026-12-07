const Sudoku = (() => {
  const ids = Array.from({length:81}, (_,i)=>i);
  const box = i => Math.floor(i/27)*3 + Math.floor(i%9/3);
  const peers = ids.map(i=>ids.filter(j=>i!==j && (Math.floor(i/9)===Math.floor(j/9)||i%9===j%9||box(i)===box(j))));
  function shuffle(list) {
    for(let i=list.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [list[i],list[j]]=[list[j],list[i]];
    }
    return list;
  }
  function solutions(board) {
    let best=-1, options;
    for(const i of ids){
      if(board[i])continue;
      const used=new Set(peers[i].map(j=>board[j]));
      const digits=[1,2,3,4,5,6,7,8,9].filter(n=>!used.has(n));
      if(!digits.length)return 0;
      if(best<0||digits.length<options.length){best=i;options=digits}
      if(digits.length===1)break;
    }
    if(best<0)return 1;
    let count=0;
    for(const d of options){
      board[best]=d;count+=solutions(board);
      if(count>=2)break;
    }
    board[best]=0;
    return Math.min(2,count);
  }
  function axis(){
    return shuffle([0,1,2]).flatMap(group=>shuffle([0,1,2]).map(n=>3*group+n));
  }
  function puzzle(){
    const digits=shuffle([1,2,3,4,5,6,7,8,9]), rows=axis(),cols=axis();
    const grid=rows.flatMap(r=>cols.map(c=>digits[(3*r+Math.floor(r/3)+c)%9]));
    let clues=81;
    for(const i of shuffle(ids.slice())){
      const old=grid[i];grid[i]=0;
      if(solutions(grid)===1)clues--;else grid[i]=old;
      if(clues===36)break;
    }
    return grid;
  }
  return {puzzle,peers,solutions};
})();
