/* Twin Scribe Connect Four: host authority + guest snapshots. */
(function(){
"use strict";
var E=window.PocketConnect,L=window.PocketLink,$=function(id){return document.getElementById(id);};
var storageKey="pocket-twin-connect4-v1",session=null,link=null,synced=false,pending=false,generation=0,waitTimer=null,columns=[],cells=[],status={connected:false,broker:false,detached:false,text:"Disconnected"},storageOK=true;
function put(id,s){var e=$(id);if(e.textContent!==String(s))e.textContent=String(s);}
function show(id,yes){$(id).hidden=!yes;}
function setNotice(s){put("notice",s||"");}
function clearWait(){if(waitTimer!==null){clearTimeout(waitTimer);waitTimer=null;}}
function loadSaved(){
 try{var a=JSON.parse(localStorage.getItem(storageKey)||"null");if(a&&a.v===1&&L.validRoom(a.room)&&(a.role==="host"||a.role==="guest")&&typeof a.stun==="boolean"&&E.valid(a.state)&&(a.role==="host"?(a.guest===null||L.validToken(a.guest)):L.validToken(a.token)))return a;}catch(e){}
 return null;
}
function save(){
 if(!session)return;
 try{localStorage.setItem(storageKey,JSON.stringify(session));storageOK=true;}catch(e){storageOK=false;}
 show("storageWarning",!storageOK);
}
function setup(){
 show("game",false);show("setup",true);
 var a=loadSaved();show("resumeBox",!!a);if(a){put("resumeLabel","Saved "+(a.role==="host"?"Red host":"Blue guest")+" · room "+a.room+" · round "+a.state.round);}
}
function leave(){
 generation++;clearWait();var old=link;link=null;if(old)old.close();
 session=null;pending=false;synced=false;setup();put("setupNotice","");
}
function newSession(role,code){
 if(!L.validRoom(code)){put("setupNotice","Enter the complete 10-character room code.");return;}
 var saved=loadSaved();if(saved&&saved.room===code&&saved.role===role){start(saved);return;}
 if(saved&&!window.confirm("Replace your saved Twin Scribe table?"))return;
 start({v:1,role:role,room:code,token:role==="guest"?L.token():null,guest:null,stun:!!$("stun").checked,state:E.initial()});
}
function makeBoard(){
 var b=$("board");for(var c=0;c<7;c++){
  var btn=document.createElement("button");btn.className="column";btn.setAttribute("aria-label","Drop in column "+(c+1));btn.disabled=true;
  for(var r=0;r<6;r++){
   var svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 100 100");svg.setAttribute("width","100");svg.setAttribute("height","100");svg.setAttribute("class","cell");svg.setAttribute("aria-hidden","true");
   function circle(cls,rad,stroke,sw,fill){var x=document.createElementNS("http://www.w3.org/2000/svg","circle");if(cls)x.setAttribute("class",cls);x.setAttribute("cx","50");x.setAttribute("cy","50");x.setAttribute("r",rad);x.setAttribute("stroke",stroke);x.setAttribute("stroke-width",sw);if(fill)x.setAttribute("fill",fill);svg.appendChild(x);}
   circle("",43,"#233e53",2);circle("red-mark",17,"#632a24",2,"none");circle("blue-mark",17,"#244d70",2,"none");circle("blue-mark",7,"#244d70",2,"none");circle("last",36,"#fff9e5",3,"none");circle("win",38,"#15282d",5,"none");cells[r*7+c]=svg;btn.appendChild(svg);
  }
  (function(col){btn.onclick=function(){requestMove(col);};})(c);columns.push(btn);b.appendChild(btn);
 }
}
function render(){
 if(!session)return;var s=session.state,b=E.board(s.moves,s.starter),my=session.role==="host"?1:2,ready=status.connected&&synced;
 put("room",session.room);put("role",my===1?"YOU: RED":"YOU: BLUE");put("linkStatus",status.text);show("invite",session.role==="host"&&!session.guest&&!ready);put("inviteCode",session.room);
 put("redLabel",my===1?"Red · You":"Red");put("blueLabel",my===2?"Blue · You":"Blue");
 var rs="seat"+(!b.done&&b.turn===1&&ready?" active":""),bs="seat"+(!b.done&&b.turn===2&&ready?" active":"");if($("redSeat").className!==rs)$("redSeat").className=rs;if($("blueSeat").className!==bs)$("blueSeat").className=bs;
 var score=E.score(s);put("redScore",score.red);put("blueScore",score.blue);put("draws","Round "+s.round+" · Draws "+score.draw);
 for(var i=0;i<42;i++){var cls="cell"+(b.cells[i]===1?" red":b.cells[i]===2?" blue":"")+(b.last===i?" latest":"")+(b.win.indexOf(i)>=0?" winner":"");if(cells[i].getAttribute("class")!==cls)cells[i].setAttribute("class",cls);}
 for(var c=0;c<7;c++)columns[c].disabled=!ready||pending||b.done||b.turn!==my||!!b.cells[c];
 var title,mode="";
 if(!ready)title=status.connected?"Synchronizing board…":session.role==="host"&&!session.guest?"Waiting for Blue to join":"Connection paused";
 else if(b.done){title=b.draw?"Draw!":b.winner===my?"YOU WIN!":(b.winner===1?"Red":"Blue")+" wins!";mode=" ended";}
 else if(pending)title="Confirming move…";
 else if(b.turn===my){title="YOUR TURN · "+(my===1?"RED":"BLUE");mode=" mine";}
 else title="OTHER PLAYER'S TURN";
 put("turn",title);if($("turn").className!=="turn"+mode)$("turn").className="turn"+mode;
 put("info",s.moves.length?"Last move: column "+(s.moves[s.moves.length-1]+1)+(b.done?"":" · "+s.moves.length+" moves"):"Tap a column to drop a disc");
 show("next",ready&&b.done&&my===1&&s.round<101);$("sync").disabled=!status.connected;$("detach").disabled=!status.connected||!status.broker;$("reconnect").disabled=false;
}
function snapshot(){if(link&&link.connected())link.send({game:"connect4",kind:"state",state:session.state});}
function sync(){if(!link||!link.connected())return;if(session.role==="host"){snapshot();}else{link.send({game:"connect4",kind:"sync"});}}
function commit(next){if(!next)return;session.state=next;save();render();snapshot();}
function requestMove(col){
 if(!session||!link||!link.connected()||!synced||pending)return;
 var s=session.state,my=session.role==="host"?1:2,allowed=E.move(s,my,col,s.rev);if(!allowed)return;
 setNotice("");
 if(my===1){commit(allowed);return;}
 pending=true;render();var g=generation;
 if(!link.send({game:"connect4",kind:"move",col:col,rev:s.rev})){pending=false;render();return;}
 clearWait();if(pending)waitTimer=setTimeout(function(){waitTimer=null;if(g!==generation||!pending)return;setNotice("Waiting for host confirmation; syncing board.");sync();},4500);
}
function onMessage(m){
 if(!session||!m||m.game!=="connect4")return;
 if(session.role==="host"){
  if(m.kind==="sync"){synced=true;render();snapshot();}
  else if(m.kind==="move"&&synced){var n=E.move(session.state,2,m.col,m.rev);if(n)commit(n);else snapshot();}
  return;
 }
 if(m.kind!=="state"||!E.valid(m.state))return;
 if(m.state.rev<session.state.rev){synced=false;pending=false;clearWait();setNotice("Host has an older board. Resume the original host table.");render();return;}
 /* Same-revision snapshots must represent the same position after first sync.
    A newer authoritative revision is allowed even if we missed prior moves. */
 if(m.state.rev===session.state.rev&&JSON.stringify(m.state)!==JSON.stringify(session.state)){synced=false;pending=false;clearWait();setNotice("Board revision conflict. Reconnect to the original host.");render();return;}
 session.state=m.state;synced=true;pending=false;clearWait();save();setNotice("");render();
}
function start(a){
 if(link)leave();
 var g=++generation;session=a;synced=false;pending=false;status={connected:false,broker:false,detached:false,text:"Connecting"};show("setup",false);show("game",true);put("setupNotice","");setNotice("");save();render();
 try{
 link=L.create({role:a.role,room:a.room,token:a.token,game:"connect4",stun:a.stun,
  accept:function(token){return g===generation&&session&&(session.guest===null||session.guest===token);},
  isClaimed:function(){return g===generation&&session&&!!session.guest;},
  claim:function(token){if(g!==generation||!session||(session.guest&&session.guest!==token))return false;session.guest=token;save();return true;},
  onStatus:function(s){if(g!==generation)return;status=s;render();},
  onReady:function(){if(g!==generation)return;pending=false;synced=false;clearWait();setNotice("");render();if(session.role==="guest")sync();},
  onDisconnect:function(){if(g!==generation)return;synced=false;pending=false;clearWait();setNotice("Game paused. Reconnecting to the same table.");render();},
  onMessage:function(m){if(g===generation)onMessage(m);}
 });
 }catch(e){setNotice("Unable to start: "+String(e.message||e));}
}
$("create").onclick=function(){try{newSession("host",L.room());}catch(e){put("setupNotice",String(e.message||e));}};
$("join").onclick=function(){try{newSession("guest",L.normalize($("joinCode").value));}catch(e){put("setupNotice",String(e.message||e));}};
$("resume").onclick=function(){var a=loadSaved();if(a)start(a);else setup();};
$("forget").onclick=function(){if(window.confirm("Forget only the saved Twin Scribe table on this device?")){try{localStorage.removeItem(storageKey);}catch(e){}setup();}};
$("leave").onclick=function(){if(window.confirm("Leave this table? You can resume the saved match later."))leave();};
$("reconnect").onclick=function(){if(link){synced=false;pending=false;clearWait();link.reconnect();render();}};
$("detach").onclick=function(){if(link)link.detach();};
$("sync").onclick=function(){sync();};
$("next").onclick=function(){if(session&&session.role==="host"&&synced&&link&&link.connected())commit(E.rematch(session.state,session.state.rev));};
function wake(){if(link&&!document.hidden){link.wake();sync();}}
document.addEventListener("visibilitychange",wake);window.addEventListener("pageshow",wake);window.addEventListener("focus",wake);
/* Retry a lost initial synchronization or unanswered move without resending the move. */
setInterval(function(){if(session&&session.role==="guest"&&link&&link.connected()&&(!synced||pending)&&!document.hidden)sync();},3000);
makeBoard();setup();
})();