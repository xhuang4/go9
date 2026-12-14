/* Pocket Connect Four: authoritative, deterministic rules. */
(function(root,factory){if(typeof module==="object"&&module.exports)module.exports=factory();else root.PocketConnect=factory();})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
function integer(n,min,max){return typeof n==="number"&&isFinite(n)&&Math.floor(n)===n&&n>=min&&n<=max;}
function board(moves,starter){
 if(!Array.isArray(moves)||moves.length>42||!integer(starter,1,2))throw Error("Invalid position");
 var cells=Array(42).fill(0),win=[],winner=0,last=-1;
 for(var n=0;n<moves.length;n++){
  var c=moves[n];if(!integer(c,0,6)||winner)throw Error("Illegal move history");
  var i=35+c;while(i>=0&&cells[i])i-=7;if(i<0)throw Error("Full column");
  var side=n%2?3-starter:starter;cells[i]=side;last=i;
  var row=Math.floor(i/7),col=i%7,dirs=[[1,0],[0,1],[1,1],[1,-1]];
  for(var d=0;d<dirs.length;d++){
   var dr=dirs[d][0],dc=dirs[d][1],line=[i];
   for(var sign=-1;sign<=1;sign+=2){for(var k=1;k<7;k++){var r=row+dr*k*sign,x=col+dc*k*sign;if(r<0||r>=6||x<0||x>=7||cells[r*7+x]!==side)break;line.push(r*7+x);}}
   if(line.length>=4){winner=side;for(var j=0;j<line.length;j++)if(win.indexOf(line[j])<0)win.push(line[j]);}
  }
 }
 return {cells:cells,win:win,winner:winner,last:last,turn:moves.length%2?3-starter:starter,done:!!winner||moves.length===42,draw:!winner&&moves.length===42};
}
function initial(){return {round:1,rev:0,starter:1,moves:[],results:[]};}
function valid(s){
 if(!s||!integer(s.round,1,101)||!integer(s.rev,0,10000)||s.starter!==(s.round%2?1:2)||!Array.isArray(s.results)||s.results.length!==s.round-1||!s.results.every(function(x){return integer(x,0,2);}))return false;
 try{board(s.moves,s.starter);}catch(e){return false;}
 return s.rev>=s.moves.length+s.results.length;
}
function move(s,seat,col,rev){
 if(!valid(s)||rev!==s.rev||!integer(seat,1,2)||!integer(col,0,6))return null;
 var b=board(s.moves,s.starter);if(b.done||b.turn!==seat||b.cells[col])return null;
 return {round:s.round,rev:s.rev+1,starter:s.starter,moves:s.moves.concat([col]),results:s.results.slice()};
}
function rematch(s,rev){
 if(!valid(s)||rev!==s.rev||s.round>=101)return null;var b=board(s.moves,s.starter);if(!b.done)return null;
 return {round:s.round+1,rev:s.rev+1,starter:3-s.starter,moves:[],results:s.results.concat([b.winner])};
}
function score(s){var a=[0,0,0];s.results.forEach(function(x){a[x]++;});var b=board(s.moves,s.starter);if(b.done)a[b.winner]++;return {red:a[1],blue:a[2],draw:a[0]};}
return {initial:initial,board:board,valid:valid,move:move,rematch:rematch,score:score};
});