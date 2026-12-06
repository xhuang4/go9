// Local to this browser. Each completed game has its own key so Undo can revise its result.
const PocketPlayers=(()=>{
 const prefix='pocket-profiles-1:',results=prefix+'result:',memory=new Map();
 function read(key,fallback){try{const v=localStorage.getItem(key);if(v!==null)return JSON.parse(v)}catch(e){}return memory.has(key)?memory.get(key):fallback}
 function put(key,value){memory.set(key,value);try{localStorage.setItem(key,JSON.stringify(value))}catch(e){}}
 function remove(key){memory.delete(key);try{localStorage.removeItem(key)}catch(e){}}
 function id(){return Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)}
 function defaults(game){const recent=read(prefix+'recent',[]),last=read(prefix+'last:'+game,[]);return Array.from({length:6},(_,i)=>last[i]??recent[i]??'')}
 function remember(game,names){for(const key of [prefix+'recent',prefix+'last:'+game]){const old=read(key,[]);put(key,names.concat(old.slice(names.length)))}}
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
  seats.forEach((seat,i)=>{const label=document.createElement('label');label.style='display:block;margin:6px 0';label.textContent=seat;const field=document.createElement('input');field.style='box-sizing:border-box;width:100%;display:block;padding:7px;font:inherit';field.maxLength=24;field.value=prior[i]||'';field.placeholder='Guest';label.appendChild(field);form.appendChild(label);inputs.push(field)});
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
 return {begin,label,score,id,record,history,defaults,remember,distinct,outcome};
})();
