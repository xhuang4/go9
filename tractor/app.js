(() => {
const T=Tractor,app=document.querySelector('#app'),lang=document.querySelector('#language');
const prefKey='pocket-tractor-options-v1',saveKey='pocket-tractor-match-v1';
function read(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
function write(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
const difficulties=['easy','medium','hard'];
const difficultyOf=value=>difficulties.includes(value)?value:'medium';
let prefs={lang:navigator.language.toLowerCase().startsWith('zh')?'zh':'en',bottom:true,throwing:true,match:false,...read(prefKey)};
prefs.difficulty=difficultyOf(prefs.difficulty);
let saved=read(saveKey),g=null,selected=[],notice='';
if(saved)saved.difficulty=difficultyOf(saved.difficulty);
const tr=(en,zh)=>prefs.lang==='zh'?zh:en;
const difficultyName=level=>({easy:tr('Easy','简单'),medium:tr('Medium','中等'),hard:tr('Hard','困难')})[level];
const names=()=>[tr('You','你'),tr('Right opponent','右家'),tr('Partner','对家'),tr('Left opponent','左家')];
const ranks=['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
const suitMark=s=>PocketPokerDeck.suitMark(s,prefs.lang);
const button=(id,label,primary=false)=>'<button type="button" data-do="'+id+'"'+(primary?' class="primary"':' class="action"')+'>'+label+'</button>';
function chart(id){
 const f=T.face(id);
 if(f<52)return PocketPokerDeck.face(f,false,prefs.lang);
 return PocketPokerDeck.joker(f===53,prefs.lang);
}
const check=(key,label,hint)=>'<label class="choice"><input type="checkbox" data-opt="'+key+'" '+(prefs[key]?'checked':'')+'> <b>'+label+'</b><small>'+hint+'</small></label>';
function setup(){
 const view=tr('View jokers','查看大小王');
 const examples='<button class="joker-preview" data-inspect="jokers" aria-haspopup="dialog" aria-label="'+view+'">'+chart(52)+chart(53)+'</button>';
 app.innerHTML='<section class="setup"><div class="hero"><div class="hero-inner"><div><h1>'+tr('Tractor','拖拉机')+'</h1><p>'+tr('Four seats · Two teams · Two decks','四人对家 · 两副牌 · 八十分')+'</p></div>'+examples+'</div><button class="joker-link" data-inspect="jokers" aria-haspopup="dialog">'+view+'</button></div><div class="setup-options"><h2>'+tr('Table setup','牌桌设置')+'</h2>'+
 check('bottom',tr('Bottom bonus','抠底'),tr('If the attackers win the final trick, buried points count ×2 for a single, ×4 for a pair, ×8 for two consecutive pairs.','闲家赢得最后一墩时，底分按单张 ×2、对子 ×4、两连对 ×8 计算。'))+
 check('throwing',tr('Allow throws','允许甩牌'),tr('Lead several combinations of one suit together. If a piece can be beaten, only that piece is played.','可同时出同一花色的多组牌。若甩牌失败，改出可被压住的一组。'))+
 '<div class="choice"><label for="difficulty">'+tr('CPU difficulty','电脑难度')+'</label> <select id="difficulty">'+difficulties.map(level=>'<option value="'+level+'"'+(prefs.difficulty===level?' selected':'')+'>'+difficultyName(level)+'</option>').join('')+'</select></div>'+
 '<label class="choice">'+tr('Game length','赛制')+' <select id="mode"><option value="quick">'+tr('One deal','快速一局')+'</option><option value="match" '+(prefs.match?'selected':'')+'>'+tr('Level match · 2 through Ace','升级赛 · 从 2 到 A')+'</option></select></label><div class="actions">'+
 (saved?button('resume',tr('Resume saved game','继续上次游戏')+' · '+difficultyName(saved.difficulty),true):'')+button('start',tr('Start new game','开始新游戏'),!saved)+'</div></div></section>';
}
function message(key){
 return ({select:tr('Select your cards.','请选择要出的牌。'),oneSuit:tr('Lead one suit, or all trumps.','首出须为同一门副牌或全主牌。'),throwOff:tr('Throws are off. Lead a single, pair, or tractor.','本桌不允许甩牌，请出单张、对子或拖拉机。'),count:tr('Match the number of cards led.','张数须与首家相同。'),followSuit:tr('Follow the led suit as far as possible.','须尽量跟足首家花色。'),followShape:tr('Match the tractor or pairs as far as your hand allows.','手中有拖拉机或对子时，须尽量跟出。'),failed:tr('Throw caught. The beatable part was played.','甩牌失败，已出可被压住的一组。'),eight:tr('Select exactly eight cards to bury.','请选择八张底牌。')})[key]||'';
}
function groupName(cat,bid){
 return cat===4?(bid?tr('Jokers','王'):tr('Trumps','主牌')):suitMark(cat);
}
function sortedHand(cards,bid){
 const category=id=>bid?(T.face(id)>=52?4:T.suit(id)):T.group(id,g);
 return [4,0,1,2,3].flatMap(cat=>cards.filter(id=>category(id)===cat)
   .sort((a,b)=>T.power(b,g)-T.power(a,g)||T.face(a)-T.face(b)).map(id=>({id,cat})));
}
function rowsFor(cards,cap){
 const rows=[];
 for(let start=0;start<cards.length;){
   const left=cards.length-start,lines=Math.ceil(left/cap);
   if(lines===1){rows.push(cards.slice(start));break}
   const ideal=Math.ceil(left/lines);
   let cut=ideal,best=Infinity;
   for(let n=Math.max(1,ideal-2,left-(lines-1)*cap);n<=Math.min(cap,ideal+2,left-1);n++){
     const a=cards[start+n-1],b=cards[start+n];
     const cost=Math.abs(n-ideal)+(a.cat===b.cat?2.2:0)+(T.face(a.id)===T.face(b.id)?10:0);
     if(cost<best){cut=n;best=cost}
   }
   rows.push(cards.slice(start,start+cut));start+=cut;
 }
 return rows;
}
function measure(cards,pre){
 const width=Math.min(app.clientWidth||innerWidth-16,innerWidth-12),h=innerHeight,room=width-10;
 const wide=width>h,short=wide&&h<550,small=width<530,gap=small?5:9,tab=short?16:small?20:24;
 const desired=Math.round(Math.max(55,Math.min(202,width*(small?.20:.17),h*(wide?.155:.138))));
 const step=Math.max(small?27:32,Math.min(44,desired*(wide?.27:.285)));
 let cap=Math.max(2,1+Math.floor((room-desired-3*gap)/step));
 if(wide&&(room-desired-3*gap)/Math.max(1,cards.length-1)>=Math.max(25,desired*.25))cap=Math.max(cap,cards.length);
 const rows=rowsFor(cards,cap);
 const fixed=short?175:small?247:300;
 const fit=(h-fixed-rows.length*(tab+3))/(1.38*(rows.length+(pre?1:2)));
 const face=Math.round(Math.min(desired,Math.max(short?45:small?54:64,fit)));
 return {width,room,rows,gap,tab,face};
}
function handRow(row,layout,bid,pickable){
 const breaks=row.reduce((n,c,i)=>n+Number(i>0&&c.cat!==row[i-1].cat),0);
 const step=Math.min(layout.face+4,(layout.room-layout.face-breaks*layout.gap)/Math.max(1,row.length-1));
 const items=row.map((c,i)=>{
   const first=!i||c.cat!==row[i-1].cat;
   const label=first?'<span class="group-label'+(c.cat===4?'':' suit')+'" aria-hidden="true">'+groupName(c.cat,bid)+'</span>':'';
   const end=i+1<row.length&&row[i+1].cat!==c.cat;
   const item=pickable?'<button class="hand-card pick" data-id="'+c.id+'" aria-pressed="'+selected.includes(c.id)+'">'+chart(c.id)+'</button>':'<span class="hand-card">'+chart(c.id)+'</span>';
   return '<div class="hand-item'+(end?' end-group':'')+'">'+label+item+'</div>';
 }).join('');
 return '<div class="hand-line" style="--stride:'+step+'px">'+items+'</div>';
}
function hiddenStack(count){
 const backs=count?'<span class="stack" aria-hidden="true">'+PocketPokerDeck.back+(count>1?PocketPokerDeck.back:'')+'</span>':'';
 return '<span class="count" role="img" aria-label="'+count+tr(' cards in hand',' 张手牌')+'">'+backs+count+'</span>';
}
function fan(cards,target,limit,label){
 if(!cards.length)return '';
 const visible=cards.length<=limit?cards:cards.slice(0,limit-1).concat(cards[cards.length-1]);
 const more=cards.length-visible.length;
 return '<button class="pile" data-inspect="'+target+'" aria-haspopup="dialog" aria-label="'+label+'">'+
   visible.map(c=>'<span class="leaf">'+chart(c)+'</span>').join('')+(more?'<small class="more">+'+more+'</small>':'')+'</button>';
}
function selectionFan(){return fan(selected,'selection',g.phase==='bury'?8:4,tr('View selected cards','查看已选牌'))}
function station(seat,layout,pre){
 const name=names()[seat],place=['south','east','north','west'][seat],entry=g.table.find(e=>e.seat===seat);
 const win=(g.phase==='review'||g.phase==='done')&&g.turn===seat;
 const staging=!seat&&g.phase==='play'&&!entry;
 const tag=g.dealer===seat?'<span class="dealer">'+tr('Dealer','庄')+'</span>':'';
 const heading='<div class="seat-head"><b'+(staging?' id="south-name"':'')+'>'+(staging&&selected.length?tr('Your selection','你选的牌'):name)+'</b>'+tag+(seat?hiddenStack(g.hands[seat].length):'')+'</div>';
 let slot='';
 if(!pre){
   const limit=Math.min(9,Math.max(2,1+Math.floor(((layout.width-38)*.305-layout.face)/(.29*layout.face))));
   slot=staging?'<div class="slot staged" id="selection-preview">'+selectionFan()+'</div>':'<div class="slot">'+
     (entry?fan(entry.cards,seat,limit,name+' · '+entry.cards.length+tr(' cards played',' 张出牌')):'')+'</div>';
 }
 return '<div class="station '+place+(win?' winner':'')+'" data-seat="'+seat+'">'+heading+slot+'</div>';
}
function centerPanel(){
 if(g.phase==='bid'){
   const bids=T.bids(g.hands[0],g);
   const hint=bids.length?tr('Declare with a level card or pair. A stronger pair may overcall.','可用级牌或对子亮主，更强的对子可反主。'):tr('No declaration in your hand. Pass to continue.','你没有能亮主的牌，请选择不亮。');
   const kinds=[null,tr('Single','单张'),tr('Pair','对子'),tr('Little jokers','小王对'),tr('Big jokers','大王对')];
   return '<div class="phase-panel"><h2>'+tr('Declare trump','亮主')+'</h2><p>'+hint+'</p><div class="actions">'+bids.map((b,i)=>button('bid-'+i,(b.suit<0?tr('No trump suit','无主'):suitMark(b.suit))+' · '+kinds[b.strength])).join('')+button('pass',tr('Pass','不亮'))+'</div></div>';
 }
 if(g.phase==='bury')return '<div class="phase-panel"><h2>'+tr('Bury eight cards','扣八张底牌')+'</h2><div class="bury-preview" id="selection-preview">'+selectionFan()+'</div></div>';
 const review=g.phase==='review'||g.phase==='done',lead=g.table[0]?.cards;
 let title=tr('Your lead','你先出牌');
 if(review)title=prefs.lang==='zh'?names()[g.turn]+'收墩':(g.turn===0?'You win':names()[g.turn]+' wins');
 else if(lead)title=tr('Follow ','跟 ')+groupName(T.group(lead[0],g),false)+' · '+lead.length+tr('',' 张');
 const points=g.table.flatMap(e=>e.cards).reduce((n,id)=>n+T.points(id),0);
 const label=tr('Trick ','第 ')+g.trick+tr('',' 墩')+(review&&points?' · '+points+tr(' pts',' 分'):'');
 return '<div class="call" aria-live="polite"><small>'+label+'</small><strong>'+title+'</strong></div>';
}
function stats(){
 const stat=(label,value)=>'<span class="stat">'+label+' <b>'+value+'</b></span>';
 return '<div class="scoreline">'+stat(tr('Level','级牌'),ranks[g.level])+stat(tr('Trump','主牌'),g.phase==='bid'?'—':g.trump<0?tr('No suit','无主'):suitMark(g.trump))+stat(tr('Attackers','闲家'),g.score+' / 80')+'</div>';
}
function pickedText(){return g.phase==='bury'?selected.length+' / 8':selected.length+tr(' selected',' 张已选')}
function dock(){
 const done=g.phase==='done';
 let actions='',result='';
 if(done){
   result='<span>'+(g.score>=80?tr('Attackers take the deal','闲家上台'):tr('Dealer’s team holds','庄家守庄'))+' · '+tr('Bottom bonus ','抠底加分 ')+g.bonus;
   if(g.match){
     const next=advance();result+=' · '+tr('Your team / opponents: ','我方 / 对方：')+next.levels.map(n=>ranks[n]||tr('Finished','通关')).join(' / ');
     if(!next.levels.some(n=>n>12))actions=button('nextDeal',tr('Next deal','下一局'),true);
   }
   result+='</span>';actions+=button('finish',tr('Back to setup','返回设置'));
 }else if(g.phase==='review')actions=button('continue',tr('Next trick','下一墩'),true);
 else if(g.phase!=='bid')actions='<span class="picked" id="picked" aria-live="polite">'+pickedText()+'</span>'+button('submit',g.phase==='bury'?tr('Bury','扣底'):tr('Play','出牌'),true);
 return '<div class="dock"><h2>'+(done?tr('Bottom','底牌'):tr('Your hand','你的手牌'))+' <small>'+(done?g.kitty.length:g.hands[0].length)+'</small></h2>'+result+'<div class="actions">'+actions+'</div></div>';
}
function show(){
 lang.value=prefs.lang;document.documentElement.lang=prefs.lang==='zh'?'zh-CN':'en';document.title=tr('Tractor','拖拉机');
 document.querySelector('.games-link').textContent=g?tr('Card room','牌室'):tr('Card Game Room','牌室');
 const brand=document.querySelector('#brand'),settings=document.querySelector('#settings');
 brand.textContent=document.title;brand.hidden=!g;
 if(g){const badge=document.createElement('small');badge.textContent=(g.profile?.name?g.profile.name+' · ':'')+tr('CPU','电脑')+' · '+difficultyName(g.difficulty);brand.appendChild(badge)}
 settings.textContent=tr('Setup','设置');settings.hidden=!g;
 if(!g){setup();return}
 const bid=g.phase==='bid',pre=bid||g.phase==='bury';
 const layout=measure(sortedHand(g.phase==='done'?g.kitty:g.hands[0],bid),pre);
 const vars='--face-w:'+layout.face+'px;--face-h:'+Math.round(1.38*layout.face)+'px;--tab:'+layout.tab+'px;--group-gap:'+layout.gap+'px';
 app.innerHTML='<section class="playroom" style="'+vars+'"><div class="arena">'+stats()+'<div class="field'+(pre?' preparing':'')+'">'+
   [2,3,1,0].map(seat=>station(seat,layout,pre)).join('')+centerPanel()+'</div></div><section class="rack">'+
   layout.rows.map(row=>handRow(row,layout,bid,g.phase==='play'||g.phase==='bury')).join('')+'<p class="warn" role="status">'+message(notice)+'</p>'+dock()+'</section></section>';
}
function recordDeal(state){
 if(!state?.profile?.name||state.phase!=='done')return;
 const settings={mode:state.match?'match':'quick',level:state.difficulty};
 if(state.match){
  const levels=advance(state).levels;
  if(levels.some(n=>n>12))PocketPlayers.singleResult('tractor',state.profile,levels[0]>12?'W':'L',settings);
 }else{
  const winningSide=(state.dealer%2+Number(state.score>=80))%2;
  PocketPlayers.singleResult('tractor',state.profile,winningSide===0?'W':'L',settings);
 }
}
function save(){saved=g;write(saveKey,g);recordDeal(g)}
function bots(){
 while(g.phase==='play'&&g.turn!==0)T.play(g,T.auto(g.hands[g.turn],g));
 save();show();
}
function begin(){g.phase='play';g.turn=g.dealer;selected=[];bots()}
function declare(b){
 for(let i=1;i<4;i++){
 const alt=T.chooseBid(g.hands[i],g,b);
 if(alt)b=alt;
 }
 g.trump=b?b.suit:-1;g.hands[g.dealer].push(...g.kitty);g.kitty=[];
 if(!g.dealer){g.phase='bury';save();show();return}
 g.kitty=T.bury(g.hands[g.dealer],g);g.hands[g.dealer]=g.hands[g.dealer].filter(c=>!g.kitty.includes(c));begin();
}
function advance(state=g){
 const {score,dealer}=state,attackers=score>=80,side=(dealer%2+Number(attackers))%2;
 const levels=state.levels.slice();levels[side]+=attackers?Math.floor((score-80)/40):score===0?3:score<40?2:1;
 return {levels,dealer:(dealer+(attackers?1:2))%4};
}
function fresh(dealer,levels,rules,match,difficulty,profile){g=T.deal(dealer,levels);g.profile=profile;g.rules=rules;g.match=match;g.difficulty=difficulty;selected=[];notice='';save();show()}
app.onchange=e=>{
 if(e.target.dataset.opt)prefs[e.target.dataset.opt]=e.target.checked;
 else if(e.target.id==='mode')prefs.match=e.target.value==='match';
 else if(e.target.id==='difficulty')prefs.difficulty=difficultyOf(e.target.value);
 write(prefKey,prefs);
};
lang.onchange=()=>{prefs.lang=lang.value;write(prefKey,prefs);show()};
app.onclick=e=>{
 const el=e.target.closest('button');if(!el)return;
 if(el.dataset.inspect!==undefined){inspect(el.dataset.inspect);return}
 if(el.dataset.id!==undefined){
   const id=Number(el.dataset.id);
   selected=selected.includes(id)?selected.filter(c=>c!==id):selected.concat(id);
   el.setAttribute('aria-pressed',selected.includes(id));document.querySelector('#picked').textContent=pickedText();
   document.querySelector('#selection-preview').innerHTML=selectionFan();
   const south=document.querySelector('#south-name');if(south)south.textContent=selected.length?tr('Your selection','你选的牌'):names()[0];
   if(notice){notice='';document.querySelector('.warn').textContent=''}return;
 }
 const a=el.dataset.do;notice='';
 if(a==='start'){if(saved&&saved.phase!=='done'&&!confirm(tr('Replace the saved game?','要替换已保存的对局吗？')))return;PocketPlayers.pickPlayer('tractor',profile=>fresh(0,[0,0],{bottom:prefs.bottom,throwing:prefs.throwing},prefs.match,prefs.difficulty,profile),prefs.lang==='zh');return}
 if(a==='resume'){
  const resume=()=>{g=saved;selected=[];show()};
  if(!saved.profile&&(saved.phase!=='done'||(saved.match&&!advance(saved).levels.some(n=>n>12)))){
   PocketPlayers.pickPlayer('tractor',profile=>{saved.profile=profile;write(saveKey,saved);resume()},prefs.lang==='zh');
  }else resume();
  return;
 }
 if(a==='setup'||a==='finish'){if(a==='finish'){saved=null;write(saveKey,null)}g=null;selected=[];show();return}
 if(a==='pass'||a.startsWith('bid-')){declare(a==='pass'?null:T.bids(g.hands[0],g)[Number(a.slice(4))]);return}
 if(a==='submit'){
 if(g.phase==='bury'){if(selected.length!==8){notice='eight';show();return}g.kitty=selected.slice();g.hands[0]=g.hands[0].filter(c=>!selected.includes(c));begin();return}
 notice=T.legal(g.hands[0],selected,g);if(notice){show();return}
 if(T.play(g,selected))notice='failed';selected=[];bots();return;
 }
 if(a==='continue'){g.table=[];g.trick++;g.phase='play';bots();return}
 if(a==='nextDeal'){const n=advance();fresh(n.dealer,n.levels,g.rules,true,g.difficulty,g.profile)}
};
const inspector=document.querySelector('#inspector'),closeButton=document.querySelector('#inspect-close');
let inspectTarget=null,renderFrame=0;
function inspect(target){
 const jokers=target==='jokers',choosing=target==='selection',seat=Number(target);
 const cards=jokers?[52,53]:choosing?selected:g?.table.find(e=>e.seat===seat)?.cards;
 if(!cards?.length)return;
 inspectTarget=target;
 const title=jokers?tr('The jokers','大小王'):choosing?tr('Your selection','你选的牌'):names()[seat];
 document.querySelector('#inspect-title').textContent=title+(jokers?'':' · '+cards.length+tr(' cards',' 张'));
 const detail=document.querySelector('#inspect-cards');detail.classList.toggle('jokers',jokers);detail.innerHTML=cards.map(chart).join('');
 closeButton.textContent=tr('Close','关闭');inspector.hidden=false;document.querySelector('main').setAttribute('inert','');closeButton.focus();
}
function closeInspector(){
 inspector.hidden=true;document.querySelector('main').removeAttribute('inert');
 document.querySelector('[data-inspect="'+inspectTarget+'"]')?.focus();inspectTarget=null;
}
closeButton.onclick=closeInspector;
inspector.onclick=e=>{if(e.target===inspector)closeInspector()};
inspector.onkeydown=e=>{if(e.key==='Escape')closeInspector();if(e.key==='Tab'){e.preventDefault();closeButton.focus()}};
document.querySelector('#settings').onclick=()=>{g=null;selected=[];notice='';show()};
window.addEventListener('resize',()=>{cancelAnimationFrame(renderFrame);renderFrame=requestAnimationFrame(()=>{if(g&&app.clientWidth)show()})});
PocketPokerDeck.install();recordDeal(saved);show();
if(!window.inGamesHub&&location.hash==='#jokers')inspect('jokers');

// The room attaches its navigation handler after creating the game frame.
if(window.inGamesHub)setTimeout(()=>document.querySelector('.games-link').textContent=tr('Card Game Room','牌室'),0);
})();
