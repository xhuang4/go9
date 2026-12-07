// Local to this browser. Each completed game has its own key so Undo can revise its result.
const PocketPlayers=(()=>{
 const prefix='pocket-profiles-1:',results=prefix+'result:',memory=new Map();
 function read(key,fallback){try{const v=localStorage.getItem(key);if(v!==null)return JSON.parse(v)}catch(e){}return memory.has(key)?memory.get(key):fallback}
 function put(key,value){memory.set(key,value);try{localStorage.setItem(key,JSON.stringify(value))}catch(e){}}
 function remove(key){memory.delete(key);try{localStorage.removeItem(key)}catch(e){}}
 function id(){return Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)}
 function defaults(game){const recent=read(prefix+'recent',[]),last=read(prefix+'last:'+game,[]);return Array.from({length:6},(_,i)=>last[i]??recent[i]??'')}
 function uniqueNames(names){
  const seen=new Set();
  return names.filter(name=>{if(!name)return false;const key=name.toLowerCase();if(seen.has(key))return false;seen.add(key);return true});
 }
 function savedNames(){
  const key=prefix+'directory',stored=read(key,null);
  if(stored)return stored;
  const names=read(prefix+'recent',[]).slice();
  for(const game of ['go','chess','xiangqi','connect4','checkers','blackjack','chicago'])names.push(...read(prefix+'last:'+game,[]));
  for(const match of history())for(const row of match.rows)names.push(row.name);
  const directory=uniqueNames(names);put(key,directory);return directory;
 }
 function namePicker(parent,seat,prior,maxLength=24){
  const label=document.createElement('label');label.textContent=seat;label.style='display:block;margin:6px 0';
  const select=document.createElement('select'),field=document.createElement('input');
  const choices=savedNames().slice().sort((a,b)=>a.localeCompare(b));
  function option(value,text){const o=document.createElement('option');o.value=value;o.textContent=text;select.appendChild(o)}
  option('guest','Guest');choices.forEach((name,i)=>option(String(i),name));option('new','Enter a new name…');
  const index=choices.findIndex(name=>name.toLowerCase()===(prior||'').toLowerCase());
  select.value=index>=0?String(index):prior||!choices.length?'new':'guest';
  select.style='box-sizing:border-box;width:100%;display:block;padding:7px;font:inherit';
  field.style='box-sizing:border-box;width:100%;padding:7px;font:inherit';
  field.maxLength=maxLength;field.setAttribute('aria-label',seat+' new name');field.placeholder='Type a name, or leave blank for guest';
  let draft=index<0?prior||'':'';
  field.oninput=()=>{draft=field.value};
  function sync(){const typing=select.value==='new';field.style.display=typing?'block':'none';field.value=typing?draft:select.value==='guest'?'':choices[Number(select.value)]}
  select.onchange=()=>{sync();if(select.value==='new')field.focus()};
  label.appendChild(select);parent.appendChild(label);parent.appendChild(field);sync();
  return field;
 }
 function remember(game,names,cpuSeats=[]){
  put(prefix+'directory',uniqueNames(names.concat(savedNames())));
  for(const key of [prefix+'recent',prefix+'last:'+game]){
   const previous=read(key,[]).slice();
   names.forEach((name,seat)=>{if(!cpuSeats.includes(seat))previous[seat]=name});
   put(key,previous);
  }
 }
 function distinct(names){const keys=names.filter(Boolean).map(n=>n.toLowerCase());return new Set(keys).size===keys.length}
 const cpuGames=['go','chess','connect4','xiangqi','checkers','chicago'];
 const levels=['easy','medium','hard'];
 function opponentSetup(game,seatCount,initial){
  const saved=initial||read(prefix+'opponents:'+game,{});
  const element=document.createElement('div');
  element.className='opponent-settings';
  element.style='display:grid;gap:7px;margin:6px 0 12px;text-align:left';
  function selector(title,choices){
   const label=document.createElement('label'),select=document.createElement('select');
   label.style='display:flex;align-items:center;justify-content:space-between;gap:8px;font-weight:600';
   label.appendChild(document.createTextNode(title));select.setAttribute('aria-label',title);
   select.style='box-sizing:border-box;min-height:39px;padding:5px 8px;font:inherit';
   for(const [value,text] of choices)select.add(new Option(text,value));
   label.appendChild(select);element.appendChild(label);return select;
  }
  const mode=selector('Opponent',[['local','Local players'],['cpu','Play against CPU']]);
  const difficulty=selector('Difficulty',[['easy','Easy'],['medium','Medium'],['hard','Hard']]);
  mode.value=saved.mode==='cpu'?'cpu':'local';
  difficulty.value=levels.includes(saved.level)?saved.level:'medium';
  const seats=document.createElement('fieldset'),legend=document.createElement('legend');
  legend.textContent='CPU players';seats.appendChild(legend);
  seats.style='margin:0;padding:5px 8px;border:1px solid #aaa995;border-radius:5px';
  element.appendChild(seats);
  let count=0,checks=[];
  function settings(){
   return {mode:mode.value,level:difficulty.value,cpuSeats:mode.value==='local'?[]:checks.filter(c=>c.checked).map(c=>Number(c.value))};
  }
  function sync(){
   const cpu=mode.value==='cpu';
   difficulty.parentElement.style.display=cpu?'flex':'none';
   seats.style.display=cpu && count>2?'block':'none';
  }
  function setCount(next){
   const previous=checks.map(c=>c.checked);
   while(seats.lastChild!==legend)seats.removeChild(seats.lastChild);
   count=Number(next);checks=[];
   for(let i=1;i<count;i++){
    const label=document.createElement('label'),check=document.createElement('input');
    label.style='display:inline-flex;align-items:center;gap:4px;padding:4px 9px 4px 0';
    check.type='checkbox';check.value=String(i);
    check.checked=previous[i-1]??(saved.mode==='cpu' && Array.isArray(saved.cpuSeats) && i<(saved.count||count)?saved.cpuSeats.includes(i):true);
    label.appendChild(check);label.appendChild(document.createTextNode('Player '+(i+1)));
    seats.appendChild(label);checks.push(check);
   }
   if(checks.length && !checks.some(c=>c.checked))checks[0].checked=true;
   sync();
  }
  mode.onchange=()=>{
   if(mode.value==='cpu' && !checks.some(c=>c.checked))checks.forEach(c=>c.checked=true);
   sync();
  };
  seats.onchange=()=>{if(!checks.some(c=>c.checked)){mode.value='local';sync()}};
  setCount(seatCount);
  return {element,settings,setCount};
 }
 function rememberOpponents(game,settings){put(prefix+'opponents:'+game,settings)}
 // A hidden hub frame keeps its position. Its next CPU decision resumes when the frame reopens.
 let job=null,timer=0;
 function armCpu(){
  if(!job||timer||document.hidden||window.frameElement?.hidden)return;
  timer=setTimeout(()=>{
   timer=0;
   if(!job||document.hidden||window.frameElement?.hidden)return;
   const run=job.run;job=null;run();
  },330);
 }
 function clearCpu(){clearTimeout(timer);timer=0;job=null}
 function scheduleCpu(key,run){
  if(key==null||typeof run!=='function'){clearCpu();return false}
  if(!job||job.key!==key){clearCpu();job={key,run}}
  else job.run=run;
  armCpu();return true;
 }
 window.addEventListener('resize',armCpu);
 document.addEventListener('visibilitychange',armCpu);
 let session,game,slot,setupDraft;
 function isCpu(i){return !!(session?.opponents?.mode==='cpu' && session.opponents.cpuSeats.includes(i))}
 function level(){return session?.opponents?.level||'medium'}
 function cpuTurn(i,run){
  if(!isCpu(i)){clearCpu();return false}
  const active=session;
  return scheduleCpu(slot+':'+session.id+':'+i,()=>{if(active===session&&isCpu(i))run()});
 }
 function begin(g,seats,draw,board='',restart=false,countSelect=null){
  clearCpu();game=g;slot=prefix+'table:'+g+board;if(restart)remove(slot);
  session=restart?null:read(slot,null);
  if(session&&session.names.length===seats.length)return;
  session=null;
  const old=document.getElementById('playerSetup');if(old)old.remove();
  const layer=document.createElement('div');layer.id='playerSetup';layer.style='position:fixed;inset:0;z-index:9999;background:#192a24bb;display:grid;place-items:center;padding:12px;color:#20392f;font:16px Arial,sans-serif';
  const form=document.createElement('form');form.style='background:#fffaf0;color:#20392f;padding:18px;width:min(100%,360px);max-height:90vh;overflow:auto;box-sizing:border-box;border:2px solid #35584b;border-radius:8px;text-align:left';layer.appendChild(form);
  const supportsCpu=cpuGames.includes(g);
  const draft=setupDraft?.game===g?setupDraft:null;
  const opponents=supportsCpu?opponentSetup(g,seats.length,draft?.opponents):null;
  const heading=document.createElement('h2');heading.textContent=supportsCpu?'Game setup':'Player names';heading.style='margin:0 0 8px;color:inherit';form.appendChild(heading);
  layer.setAttribute('role','dialog');layer.setAttribute('aria-label',heading.textContent);layer.setAttribute('aria-modal','true');
  const inputs=[],rows=[],prior=defaults(g);
  if(countSelect){
   const label=document.createElement('label');label.textContent='Players ';
   const select=countSelect.cloneNode(true);select.removeAttribute('id');select.value=countSelect.value;
   select.onchange=()=>{
    setupDraft={game:g,opponents:opponents?.settings(),names:inputs.map(f=>f.value)};
    if(setupDraft.opponents)setupDraft.opponents.count=seats.length;
    try{countSelect.value=select.value;countSelect.onchange()}finally{setupDraft=null}
   };
   label.appendChild(select);form.appendChild(label);
  }
  if(opponents)form.appendChild(opponents.element);
  seats.forEach((seat,i)=>{
   const row=document.createElement('div');form.appendChild(row);rows.push(row);
   inputs.push(namePicker(row,seat,draft?.names[i]??prior[i]));
  });
  if(opponents){
   const showHumans=()=>{const cpu=opponents.settings().cpuSeats;rows.forEach((row,i)=>{row.style.display=cpu.includes(i)?'none':'block'})};
   opponents.element.addEventListener('change',showHumans);showHumans();
  }
  const alert=document.createElement('div');alert.setAttribute('role','status');form.appendChild(alert);
  const submit=document.createElement('button');submit.type='submit';submit.textContent='Play';submit.style='margin-top:8px;padding:8px 20px;font:inherit';form.appendChild(submit);
  form.onsubmit=e=>{
   e.preventDefault();
   const settings=opponents?.settings();
   const names=inputs.map((f,i)=>settings?.cpuSeats.includes(i)?'':f.value.trim());
   if(!distinct(names)){alert.textContent='Use a different name for each player, or leave a guest blank.';return}
   session={id:id(),names};
   if(settings){session.opponents=settings;rememberOpponents(g,{...settings,count:seats.length})}
   remember(g,names,settings?.cpuSeats);put(slot,session);layer.remove();if(main)main.inert=false;draw();
  };
  const main=document.querySelector('main');if(main)main.inert=true;
  document.body.appendChild(layer);form.querySelector('select')?.focus();
 }
 function label(i,side){
  if(isCpu(i))return 'CPU ('+side+', '+level()+')';
  const name=session?.names[i];return name?name+' ('+side+')':side;
 }
 function record(g,key,names,outcomes){
  if(!key)return;const k=results+key;
  if(!outcomes){if(read(k,null))remove(k);return}
  const rows=names.flatMap((name,i)=>name?[{name,outcome:outcomes[i]}]:[]);
  if(!rows.length)return;const value={game:g,rows};if(JSON.stringify(read(k,null))!==JSON.stringify(value))put(k,value);
 }
 function score(outcomes,key){if(session)record(game,key||session.id,session.names,outcomes)}
 function history(){const keys=new Set(memory.keys());try{for(let i=0;i<localStorage.length;i++)keys.add(localStorage.key(i))}catch(e){}return [...keys].filter(k=>k&&k.startsWith(results)).map(k=>read(k,null)).filter(Boolean)}
 function outcome(n,winner){return Array.from({length:n},(_,i)=>winner<0?'D':winner===i?'W':'L')}
 return {namePicker,begin,label,score,id,record,history,defaults,remember,distinct,outcome,opponentSetup,rememberOpponents,isCpu,level,cpuTurn,scheduleCpu};
})();
