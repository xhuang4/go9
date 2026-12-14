/* Pocket Link v2: generic two-seat WebRTC transport; signaling only through PeerJS. */
(function(root,factory){if(typeof module==="object"&&module.exports)module.exports=factory();else root.PocketLink=factory();})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
var prefix="pocket-link-v2-", libraryPromise=null;
function randomHex(n){var a=new Uint8Array(n);crypto.getRandomValues(a);return Array.prototype.map.call(a,function(x){return ("0"+x.toString(16)).slice(-2);}).join("").toUpperCase();}
function normalize(s){return String(s||"").toUpperCase().replace(/[\s-]/g,"");}
function validRoom(s){return /^[A-F0-9]{10}$/.test(s);}
function validToken(s){return typeof s==="string"&&/^[A-F0-9]{32}$/.test(s);}
function load(){
 if(typeof window.Peer==="function")return Promise.resolve(window.Peer);
 if(libraryPromise)return libraryPromise;
 libraryPromise=new Promise(function(resolve,reject){
  var tag=document.createElement("script"),timer,done=false;
  function finish(err){if(done)return;done=true;clearTimeout(timer);if(err){if(tag.parentNode)tag.parentNode.removeChild(tag);reject(err);}else resolve(window.Peer);}
  tag.src="https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js";
  tag.onload=function(){finish(typeof window.Peer==="function"?null:Error("PeerJS unavailable"));};
  tag.onerror=function(){finish(Error("Cannot load pairing library"));};
  timer=setTimeout(function(){finish(Error("Pairing library timed out"));},18000);document.head.appendChild(tag);
 }).catch(function(e){libraryPromise=null;throw e;});
 return libraryPromise;
}
/* Optional dependency injection keeps the transport testable without live network. */
function create(o,d){
 d=d||{};var loadPeer=d.loadPeer||load,after=d.setTimeout||setTimeout,cancel=d.clearTimeout||clearTimeout,
 every=d.setInterval||setInterval,stopEvery=d.clearInterval||clearInterval,now=d.now||Date.now,hidden=d.hidden||function(){return typeof document!=="undefined"&&document.hidden;};
 var p=null,c=null,opened=false,active=true,starting=false,detached=false,broker=false,retry=null,deadline=null,heartbeat=null,serial=0,lastRx=0,tries=0;
 var state="Starting";
 function emit(name,arg){if(typeof o[name]==="function")o[name](arg);}
 function report(s){state=s;emit("onStatus",{text:s,connected:opened,broker:broker,detached:detached});}
 function clearRetry(){if(retry!==null){cancel(retry);retry=null;}}
 function clearDeadline(){if(deadline!==null){cancel(deadline);deadline=null;}}
 function current(peer){return active&&p===peer;}
 function sendFrame(t,body){if(!opened||!c)return false;try{var s=JSON.stringify({link:2,t:t,body:body});if(s.length>32768)return false;c.send(s);return true;}catch(e){drop("Send failed; reconnecting");return false;}}
 function drop(reason){
  var old=c,was=opened;c=null;opened=false;clearDeadline();if(old)try{old.close();}catch(e){}
  if(was)emit("onDisconnect",reason);report(reason);schedule();
 }
 function destroyPeer(){var old=p;p=null;broker=false;if(old)try{old.destroy();}catch(e){}}
 function schedule(){
  if(!active||opened||retry!==null||starting||c)return;
  var delay=Math.min(8000,1500+tries*1000);
  retry=after(function(){retry=null;attempt();},delay);
 }
 function attach(ch,token){
  if(!active){try{ch.close();}catch(e){}return;}
  if(c){var prior=c,was=opened;c=null;opened=false;clearDeadline();try{prior.close();}catch(e){}if(was)emit("onDisconnect","Replacing stale connection");}
  c=ch;opened=false;clearRetry();report("Establishing direct data channel…");
  deadline=after(function(){if(c===ch&&!opened)drop("Direct link timed out; retrying");},25000);
  function ready(){
   if(!active||c!==ch||opened)return;
   if(o.role==="host"&&o.claim&&!o.claim(token)){drop("Guest seat is reserved");return;}
   opened=true;tries=0;lastRx=now();clearDeadline();report("Direct link connected");emit("onReady",token);
  }
  ch.on("open",ready);
  ch.on("data",function(raw){
   if(!active||c!==ch||!opened||typeof raw!=="string"||raw.length>32768)return;
   var f;try{f=JSON.parse(raw);}catch(e){return;}if(!f||f.link!==2)return;
   if(f.t==="ping"){lastRx=now();sendFrame("pong",null);}
   else if(f.t==="pong")lastRx=now();
   else if(f.t==="data"&&f.body&&typeof f.body==="object"){lastRx=now();emit("onMessage",f.body);}
  });
  ch.on("close",function(){if(c===ch)drop("Peer disconnected; reconnecting…");});
  ch.on("error",function(){if(c===ch)drop("Data channel error; reconnecting…");});
  if(ch.open)ready();
 }
 function dial(peer){
  if(!current(peer)||opened||c||o.role!=="guest"||!broker)return;
  try{attach(peer.connect(prefix+o.room,{serialization:"json",reliable:true,metadata:{protocol:"pocket-link-v2",game:o.game,token:o.token}}),null);}catch(e){report("Cannot reach host; retrying");schedule();}
 }
 function attempt(){
  if(!active||opened||starting||c)return;
  if(hidden()){schedule();return;}
  tries++;detached=false;
  if(p&&broker&&!p.destroyed&&!p.disconnected){if(o.role==="guest")dial(p);else report("Room ready — waiting for guest");return;}
  destroyPeer();starting=true;var gen=++serial;
  report("Connecting to pairing service…");
  loadPeer().then(function(Peer){
   if(!active||gen!==serial)return;starting=false;
   var config={config:{iceServers:o.stun?[{urls:"stun:stun.l.google.com:19302"}]:[]},secure:true,debug:0};
   var peer;
   try{peer=o.role==="host"?new Peer(prefix+o.room,config):new Peer(config);}catch(e){report("Pairing unavailable; retrying");schedule();return;}
   p=peer;
   deadline=after(function(){if(current(peer)&&!broker&&!opened){clearDeadline();destroyPeer();report("Signaling timed out; retrying");schedule();}},20000);
   peer.on("open",function(){if(!current(peer))return;clearDeadline();broker=true;tries=0;if(o.role==="host")report("Room ready — waiting for guest");else dial(peer);});
   peer.on("connection",function(ch){
    if(!current(peer)||o.role!=="host"){ch.close();return;}
    var m=ch.metadata;
    if(!m||m.protocol!=="pocket-link-v2"||m.game!==o.game||!validToken(m.token)||(o.accept&&!o.accept(m.token))){ch.close();return;}
    /* A not-yet-claimed room allows only one pending guest. A returning
       authenticated guest may replace a stale connection. */
    if(c&&(!opened||!o.isClaimed||!o.isClaimed())){ch.close();return;}
    attach(ch,m.token);
   });
   peer.on("disconnected",function(){if(!current(peer))return;broker=false;report(opened?"Direct link connected":"Pairing disconnected; retrying");if(!opened){if(c)drop("Pairing lost; retrying");else schedule();}});
   peer.on("error",function(e){
    if(!current(peer))return;
    if(opened){report("Direct link connected (signaling unavailable)");return;}
    if(c)drop("Pairing error: "+String(e&&e.type||"unknown"));
    clearDeadline();
    if(!e||e.type!=="peer-unavailable"||o.role==="host"){destroyPeer();}
    report("Pairing error: "+String(e&&e.type||"unknown")+"; retrying");schedule();
   });
   peer.on("close",function(){if(!current(peer))return;p=null;broker=false;if(c)drop("Peer closed; reconnecting");else{report("Pairing closed; retrying");schedule();}});
  }).catch(function(e){if(!active||gen!==serial)return;starting=false;report(e.message+"; retrying");schedule();});
 }
 function reconnect(){
  if(!active)return;serial++;starting=false;clearRetry();clearDeadline();
  var old=c,was=opened;c=null;opened=false;if(old)try{old.close();}catch(e){}destroyPeer();if(was)emit("onDisconnect","Reconnecting");tries=0;attempt();
 }
 function wake(){if(!active)return;lastRx=now();if(opened)sendFrame("ping",null);else if(!c&&!starting){clearRetry();attempt();}}
 function detach(){if(!active||!opened||!p||!broker)return false;try{detached=true;p.disconnect();broker=false;report("Direct link connected — pairing service released");return true;}catch(e){return false;}}
 function close(){if(!active)return;active=false;serial++;clearRetry();clearDeadline();if(heartbeat!==null)stopEvery(heartbeat);var old=c;c=null;opened=false;if(old)try{old.close();}catch(e){}destroyPeer();report("Closed");}
 heartbeat=every(function(){if(!active||hidden())return;if(opened){if(now()-lastRx>45000)drop("Peer not responding; reconnecting…");else sendFrame("ping",null);}else if(!c&&!starting&&retry===null&&(!p||!broker||o.role==="guest"))schedule();},10000);
 attempt();
 return {send:function(body){return sendFrame("data",body);},connected:function(){return opened;},reconnect:reconnect,wake:wake,detach:detach,close:close,status:function(){return state;}};
}
return {create:create,room:function(){return randomHex(5);},token:function(){return randomHex(16);},normalize:normalize,validRoom:validRoom,validToken:validToken};
});