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
 function remember(game,names){put(prefix+'directory',uniqueNames(names.concat(savedNames())));for(const key of [prefix+'recent',prefix+'last:'+game]){const old=read(key,[]);put(key,names.concat(old.slice(names.length)))}}
 function distinct(names){const keys=names.filter(Boolean).map(n=>n.toLowerCase());return new Set(keys).size===keys.length}
 let session,game,slot;
 function begin(g,seats,draw,board='',restart=false,countSelect=null){
  game=g;slot=prefix+'table:'+g+board;if(restart)remove(slot);
  session=restart?null:read(slot,null);
  if(session&&session.names.length===seats.length)return;
  session=null;
  const old=document.getElementById('playerSetup');if(old)old.remove();
  const layer=document.createElement('div');layer.id='playerSetup';layer.style='position:fixed;inset:0;z-index:9999;background:#192a24bb;display:grid;place-items:center;padding:12px;color:#20392f;font:16px Arial,sans-serif';
  const form=document.createElement('form');form.style='background:#fffaf0;color:#20392f;padding:18px;width:min(100%,360px);max-height:90vh;overflow:auto;box-sizing:border-box;border:2px solid #35584b;border-radius:8px;text-align:left';layer.appendChild(form);
  const heading=document.createElement('h2');heading.textContent='Player names';heading.style='margin:0 0 8px;color:inherit';form.appendChild(heading);
  if(countSelect){
   const label=document.createElement('label');label.textContent='Players ';
   const select=countSelect.cloneNode(true);select.removeAttribute('id');select.value=countSelect.value;
   select.onchange=()=>{countSelect.value=select.value;countSelect.onchange()};
   label.appendChild(select);form.appendChild(label);
  }
  const inputs=[],prior=defaults(g);
  seats.forEach((seat,i)=>inputs.push(namePicker(form,seat,prior[i])));
  const alert=document.createElement('div');alert.setAttribute('role','status');form.appendChild(alert);
  const submit=document.createElement('button');submit.type='submit';submit.textContent='Play';submit.style='margin-top:8px;padding:8px 20px;font:inherit';form.appendChild(submit);
  form.onsubmit=e=>{e.preventDefault();const names=inputs.map(f=>f.value.trim());if(!distinct(names)){alert.textContent='Use a different name for each player, or leave a guest blank.';return}
   session={id:id(),names};remember(g,names);put(slot,session);layer.remove();draw()};
  document.body.appendChild(layer);
 }
 function label(i,side){const name=session?.names[i];return name?name+' ('+side+')':side}
 function record(g,key,names,outcomes){
  if(!key)return;const k=results+key;
  if(!outcomes){if(read(k,null))remove(k);return}
  const rows=names.flatMap((name,i)=>name?[{name,outcome:outcomes[i]}]:[]);
  if(!rows.length)return;const value={game:g,rows};if(JSON.stringify(read(k,null))!==JSON.stringify(value))put(k,value);
 }
 function score(outcomes,key){if(session)record(game,key||session.id,session.names,outcomes)}
 function history(){const keys=new Set(memory.keys());try{for(let i=0;i<localStorage.length;i++)keys.add(localStorage.key(i))}catch(e){}return [...keys].filter(k=>k&&k.startsWith(results)).map(k=>read(k,null)).filter(Boolean)}
 function outcome(n,winner){return Array.from({length:n},(_,i)=>winner<0?'D':winner===i?'W':'L')}
 return {namePicker,begin,label,score,id,record,history,defaults,remember,distinct,outcome};
})();
