(() => {
const T=Tractor,app=document.querySelector('#app'),lang=document.querySelector('#language');
const prefKey='pocket-tractor-options-v1',saveKey='pocket-tractor-match-v1';
function read(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
function write(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
let prefs={lang:navigator.language.toLowerCase().startsWith('zh')?'zh':'en',bottom:true,throwing:true,match:false,...read(prefKey)};
let saved=read(saveKey),g=null,selected=[],notice='';
const tr=(en,zh)=>prefs.lang==='zh'?zh:en;
const names=()=>[tr('You','你'),tr('Right opponent','右家'),tr('Partner','对家'),tr('Left opponent','左家')];
const symbols=['♠','♥','♦','♣'],ranks=['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
const suitName=s=>s<0?tr('No trump suit','无主'):symbols[s];
const button=(id,label,primary=false)=>'<button type="button" data-do="'+id+'"'+(primary?' class="primary"':'')+'>'+label+'</button>';
function chart(id){
 const f=T.face(id);
 if(f<52){
   let html=PocketPokerDeck.face(f);
   if(prefs.lang==='zh')html=html.replace(/aria-label="[^"]+"/,'aria-label="'+['黑桃','红桃','方块','梅花'][T.suit(id)]+ranks[T.rank(id)]+'"');
   return html;
 }
 const big=f===53;
 return '<span class="joker '+(big?'big':'')+'" role="img" aria-label="'+(big?tr('Big joker','大王'):tr('Little joker','小王'))+'">'+(big?'★':'☆')+'<br>'+(big?tr('BIG','大王'):tr('LITTLE','小王'))+'</span>';
}
const check=(key,label,hint)=>'<label class="choice"><input type="checkbox" data-opt="'+key+'" '+(prefs[key]?'checked':'')+'> <b>'+label+'</b><small>'+hint+'</small></label>';
function setup(){
 app.innerHTML='<section class="setup"><h1>'+tr('Tractor','拖拉机')+'</h1><p>'+tr('Four seats · Two teams · Two decks','四人对家 · 两副牌 · 八十分')+'</p><h2>'+tr('House rules','本桌规则')+'</h2>'+
 check('bottom',tr('Bottom bonus','抠底'),tr('If the attackers win the final trick, buried points count ×2 for a single, ×4 for a pair, ×8 for two consecutive pairs.','闲家赢得最后一墩时，底分按单张 ×2、对子 ×4、两连对 ×8 计算。'))+
 check('throwing',tr('Allow throws','允许甩牌'),tr('Lead several combinations of one suit together. If a piece can be beaten, only that piece is played.','可同时出同一花色的多组牌。若甩牌失败，改出可被压住的一组。'))+
 '<label class="choice">'+tr('Game length','赛制')+' <select id="mode"><option value="quick">'+tr('One deal','快速一局')+'</option><option value="match" '+(prefs.match?'selected':'')+'>'+tr('Level match · 2 through Ace','升级赛 · 从 2 到 A')+'</option></select></label><div class="actions">'+
 (saved?button('resume',tr('Resume saved game','继续上次游戏'),true):'')+button('start',tr('Start new game','开始新游戏'),!saved)+'</div></section>';
}
function message(key){
 return ({select:tr('Select your cards.','请选择要出的牌。'),oneSuit:tr('Lead one suit, or all trumps.','首出须为同一门副牌或全主牌。'),throwOff:tr('Throws are off. Lead a single, pair, or tractor.','本桌不允许甩牌，请出单张、对子或拖拉机。'),count:tr('Match the number of cards led.','张数须与首家相同。'),followSuit:tr('Follow the led suit as far as possible.','须尽量跟足首家花色。'),followShape:tr('Match the tractor or pairs as far as your hand allows.','手中有拖拉机或对子时，须尽量跟出。'),failed:tr('Throw caught. The beatable part was played.','甩牌失败，已出可被压住的一组。'),eight:tr('Select exactly eight cards to bury.','请选择八张底牌。')})[key]||'';
}
function show(){
 lang.value=prefs.lang;document.documentElement.lang=prefs.lang==='zh'?'zh-CN':'en';document.title=tr('Tractor','拖拉机');document.querySelector('.games-link').textContent=tr('Card Game Room','牌室');
 if(!g){setup();return}
 const seat=names(),bid=g.phase==='bid',bury=g.phase==='bury',done=g.phase==='done',review=g.phase==='review',playing=g.phase==='play';
 let html='<section class="table"><div class="bar"><h2>'+tr('Tractor','拖拉机')+' · '+tr('Level ','打 ')+ranks[g.level]+'</h2>'+button('setup',tr('Setup','设置'))+'</div><p class="status">'+tr('Dealer: ','庄家：')+seat[g.dealer]+' · '+tr('Trump: ','主牌：')+(bid?'—':suitName(g.trump))+' · '+tr('Attackers: ','闲家：')+g.score+'/80</p>';
 if(!bid&&!bury){
 html+='<div class="felt">'+[2,1,3,0].map(i=>'<div class="seat"><b>'+seat[i]+'</b><div class="played">'+(g.table.find(e=>e.seat===i)?.cards||[]).map(chart).join('')+'</div></div>').join('')+'</div>';
 }
 if(bid){
 html+='<h2>'+tr('Declare trump','亮主')+'</h2><p>'+tr('Declare with a level card or pair. A stronger pair can overcall. If everyone passes, play without a trump suit.','可用级牌或对子亮主，更强的对子可反主。全桌不亮则打无主。')+'</p><div class="actions">'+T.bids(g.hands[0],g).map((b,i)=>button('bid-'+i,suitName(b.suit)+' · '+(b.strength===1?tr('Single','单张'):b.strength===2?tr('Pair','对子'):b.strength===3?tr('Little jokers','小王对'):tr('Big jokers','大王对')))).join('')+button('pass',tr('Pass','不亮'))+'</div>';
 }
 if(bury)html+='<h2>'+tr('Bury eight cards','扣八张底牌')+'</h2>';
 if(review||done)html+='<p class="status">'+seat[g.turn]+' · '+tr('won trick ','赢得第 ')+g.trick+(prefs.lang==='zh'?' 墩':'')+'</p>';
 if(done){
 html+='<h2>'+(g.score>=80?tr('Attackers take the deal','闲家上台'):tr('Dealer’s team holds','庄家守庄'))+'</h2><p>'+tr('Bottom bonus: ','抠底加分：')+g.bonus+'</p><div class="played">'+g.kitty.map(chart).join('')+'</div>';
 if(g.match){let next=advance();html+='<p>'+tr('Your team / opponents: ','我方 / 对方：')+next.levels.map(n=>ranks[n]||tr('Finished','通关')).join(' / ')+'</p>';if(!next.levels.some(n=>n>12))html+=button('nextDeal',tr('Next deal','下一局'),true)}
 html+=button('finish',tr('Back to setup','返回设置'));
 }else{
 html+='<h2>'+tr('Your hand','你的手牌')+' · '+g.hands[0].length+'</h2>';
 for(const cat of [4,0,1,2,3]){
 const cards=g.hands[0].filter(c=>(bid?(T.face(c)>=52?4:T.suit(c)):T.group(c,g))===cat).sort((a,b)=>T.power(b,g)-T.power(a,g)||T.face(a)-T.face(b));
 if(!cards.length)continue;
 html+='<div class="row"><strong>'+(cat===4?(bid?tr('Jokers','王'):tr('Trump','主')):symbols[cat])+'</strong>'+cards.map(c=>playing||bury?'<button class="pick" data-id="'+c+'" aria-pressed="'+selected.includes(c)+'">'+chart(c)+'</button>':chart(c)).join('')+'</div>';
 }
 if(bury||playing)html+='<div class="actions">'+button('submit',bury?tr('Bury','扣底'):tr('Play','出牌'),true)+'<span id="picked">'+selected.length+'</span>'+tr(' selected',' 张已选')+'</div>';
 if(review)html+=button('continue',tr('Next trick','下一墩'),true);
 }
 app.innerHTML=html+'<p role="status" class="warn">'+message(notice)+'</p></section>';
}
function save(){saved=g;write(saveKey,g)}
function bots(){
 while(g.phase==='play'&&g.turn!==0)T.play(g,T.auto(g.hands[g.turn],g));
 save();show();
}
function begin(){g.phase='play';g.turn=g.dealer;selected=[];bots()}
function declare(b){
 for(let i=1;i<4;i++){
 const alt=T.bids(g.hands[i],g).sort((a,b)=>b.strength-a.strength)[0];
 if(alt&&(!b||alt.strength>b.strength))b=alt;
 }
 g.trump=b?b.suit:-1;g.hands[g.dealer].push(...g.kitty);g.kitty=[];
 if(!g.dealer){g.phase='bury';save();show();return}
 g.kitty=T.cheap(g.hands[g.dealer],g).slice(0,8);g.hands[g.dealer]=g.hands[g.dealer].filter(c=>!g.kitty.includes(c));begin();
}
function advance(){
 const attackers=g.score>=80,side=(g.dealer%2+Number(attackers))%2;
 const levels=g.levels.slice();levels[side]+=attackers?Math.floor((g.score-80)/40):g.score===0?3:g.score<40?2:1;
 return {levels,dealer:(g.dealer+(attackers?1:2))%4};
}
function fresh(dealer,levels,rules,match){g=T.deal(dealer,levels);g.rules=rules;g.match=match;selected=[];notice='';save();show()}
app.onchange=e=>{if(e.target.dataset.opt)prefs[e.target.dataset.opt]=e.target.checked;else if(e.target.id==='mode')prefs.match=e.target.value==='match';write(prefKey,prefs)};
lang.onchange=()=>{prefs.lang=lang.value;write(prefKey,prefs);show()};
app.onclick=e=>{
 const el=e.target.closest('button');if(!el)return;
 if(el.dataset.id!==undefined){const c=Number(el.dataset.id);selected=selected.includes(c)?selected.filter(x=>x!==c):selected.concat(c);el.setAttribute('aria-pressed',selected.includes(c));document.querySelector('#picked').textContent=selected.length;return}
 const a=el.dataset.do;notice='';
 if(a==='start'){if(saved&&saved.phase!=='done'&&!confirm(tr('Replace the saved game?','要替换已保存的对局吗？')))return;fresh(0,[0,0],{bottom:prefs.bottom,throwing:prefs.throwing},prefs.match);return}
 if(a==='resume'){g=saved;selected=[];show();return}
 if(a==='setup'||a==='finish'){if(a==='finish'){saved=null;write(saveKey,null)}g=null;selected=[];show();return}
 if(a==='pass'||a.startsWith('bid-')){declare(a==='pass'?null:T.bids(g.hands[0],g)[Number(a.slice(4))]);return}
 if(a==='submit'){
 if(g.phase==='bury'){if(selected.length!==8){notice='eight';show();return}g.kitty=selected.slice();g.hands[0]=g.hands[0].filter(c=>!selected.includes(c));begin();return}
 notice=T.legal(g.hands[0],selected,g);if(notice){show();return}
 if(T.play(g,selected))notice='failed';selected=[];bots();return;
 }
 if(a==='continue'){g.table=[];g.trick++;g.phase='play';bots();return}
 if(a==='nextDeal'){const n=advance();fresh(n.dealer,n.levels,g.rules,true)}
};
PocketPokerDeck.install();show();
// The room attaches its navigation handler after creating the game frame.
if(window.inGamesHub)setTimeout(()=>document.querySelector('.games-link').textContent=tr('Card Game Room','牌室'),0);
})();
