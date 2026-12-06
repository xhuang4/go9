(()=>{
 const titles={go:'Go',chess:'Chess',connect4:'Connect Four',xiangqi:'Chinese Chess',checkers:'Chinese Checkers',blackjack:'Blackjack',chicago:'Chicago by the Lake'};
 const el=id=>document.getElementById(id),screen=el('rankings'),menu=el('menu'),picker=el('rankPlayer');
 function cell(row,value,tag='td'){const c=document.createElement(tag);c.textContent=value;row.appendChild(c)}
 function render(){
  const games=PocketPlayers.history(),people=new Map();
  for(const match of games)for(const row of match.rows)people.set(row.name.toLowerCase(),row.name);
  const previous=picker.value;picker.textContent='';picker.add(new Option('All players',''));
  [...people].sort((a,b)=>a[1].localeCompare(b[1])).forEach(([key,name])=>picker.add(new Option(name,key)));
  picker.value=people.has(previous)?previous:'';
  const groups=new Map();
  for(const match of games)for(const row of match.rows){
   const player=row.name.toLowerCase();if(picker.value&&picker.value!==player)continue;
   const key=picker.value?match.game:player;
   if(!groups.has(key))groups.set(key,{name:picker.value?titles[match.game]:people.get(player),W:0,D:0,L:0});
   groups.get(key)[row.outcome]++;
  }
  el('rankLabel').textContent=picker.value?'Game':'Player';
  const body=el('rankRows');body.textContent='';
  [...groups.values()].sort((a,b)=>b.W-a.W||a.name.localeCompare(b.name)).forEach(r=>{const tr=document.createElement('tr');[r.name,r.W,r.D,r.L].forEach(v=>cell(tr,v));body.appendChild(tr)});
  el('rankEmpty').hidden=groups.size>0;el('rankTable').hidden=!groups.size;
 }
 el('openRanks').onclick=()=>{menu.hidden=true;screen.hidden=false;render();picker.focus()};
 el('backRanks').onclick=()=>{screen.hidden=true;menu.hidden=false;el('openRanks').focus()};
 picker.onchange=render;
})();
