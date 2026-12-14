/* Original, resolution-independent card artwork for the Pocket Card Room.
 * Every card is a self-contained SVG: no remote assets, filters, gradients,
 * fonts, shared IDs, or animation. Colour names and shapes remain legible
 * when a display renders the four inks in grayscale.
 */
const UnoCards = (() => {
  'use strict';
  const paper = '#fffdf2', ink = '#202b29', pale = '#eee6cd';
  const colours = {
    red:    {fill:'#b9323d', light:'#e7a3a4', name:'RED',    shape:'circle'},
    yellow: {fill:'#e6ba43', light:'#f5dfa1', name:'YELLOW', shape:'diamond'},
    green:  {fill:'#397652', light:'#a6c1a1', name:'GREEN',  shape:'triangle'},
    blue:   {fill:'#356f9d', light:'#a6c5d6', name:'BLUE',   shape:'square'},
    wild:   {fill:'#263a3b', light:'#b1c2b8', name:'WILD',   shape:'four'}
  };
  const actions = {skip:'SKIP',reverse:'REVERSE',draw2:'DRAW TWO',wild:'WILD',draw4:'DRAW FOUR'};
  function colour(value) { return colours[value] || colours.wild; }
  function colorName(value) { return colour(value).name; }
  function shape(value, x, y, r=5, fill=paper, stroke=ink, width=1.25) {
    const style=' fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"';
    if(value==='red')return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'"'+style+'/>';
    if(value==='yellow')return '<path d="M'+x+' '+(y-r-1)+'l'+(r+1)+' '+(r+1)+'-'+(r+1)+' '+(r+1)+'-'+(r+1)+'-'+(r+1)+'z"'+style+'/>';
    if(value==='green')return '<path d="M'+x+' '+(y-r-1)+'l'+(r+1)+' '+(r*2+1)+'h-'+(r*2+2)+'z"'+style+'/>';
    if(value==='blue')return '<rect x="'+(x-r)+'" y="'+(y-r)+'" width="'+(r*2)+'" height="'+(r*2)+'" rx=".8"'+style+'/>';
    return '<g>'+shape('red',x-r*.65,y-r*.65,r*.5,colours.red.fill,stroke,.7)+shape('yellow',x+r*.65,y-r*.65,r*.5,colours.yellow.fill,stroke,.7)+shape('green',x-r*.65,y+r*.65,r*.5,colours.green.fill,stroke,.7)+shape('blue',x+r*.65,y+r*.65,r*.5,colours.blue.fill,stroke,.7)+'</g>';
  }
  function swatch(value) {
    return '<svg xmlns="http://www.w3.org/2000/svg" class="uno-swatch" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x=".75" y=".75" width="22.5" height="22.5" rx="5" fill="'+paper+'" stroke="'+ink+'" stroke-width="1.5"/>'+shape(value,12,12,6,colour(value).fill,ink,1.4)+'</svg>';
  }
  function name(card) {
    if(card.value==='wild')return 'Wild';
    if(card.value==='draw4')return 'Wild Draw Four';
    const label=actions[card.value]||String(card.value);
    return colour(card.color).name.toLowerCase().replace(/^./,c=>c.toUpperCase())+' '+label.toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase());
  }
  function escape(value) { return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function svg(body,label,extra='') {
    return '<svg xmlns="http://www.w3.org/2000/svg" class="uno-card'+extra+'" viewBox="0 0 160 240" role="img" aria-label="'+escape(label)+'" focusable="false">'+body+'</svg>';
  }
  function corners(card) {
    const v=String(card.value),tone=card.color==='yellow'?ink:paper;
    let symbol='';
    if(/^\d$/.test(v)) {
      symbol='<text x="26" y="39" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="900" font-size="29" fill="'+tone+'">'+v+'</text>';
      if(v==='6'||v==='9')symbol+='<path d="M19 43h14" stroke="'+tone+'" stroke-width="2"/>';
    } else if(v==='draw2'||v==='draw4') {
      symbol='<text x="29" y="37" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="900" font-size="24" fill="'+tone+'">'+(v==='draw2'?'+2':'+4')+'</text>';
    } else if(v==='skip') {
      symbol='<g fill="none" stroke="'+tone+'" stroke-width="3.5"><circle cx="26" cy="28" r="10"/><path d="M19 35l14-14"/></g>';
    } else if(v==='reverse') {
      symbol='<path d="M16 21h14v-5l8 8-8 8v-5H16zm20 15H22v5l-8-8 8-8v5h14z" fill="'+tone+'"/>';
    } else {
      symbol='<text x="26" y="38" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="900" font-size="27" fill="'+tone+'">W</text>';
    }
    symbol+=shape(card.color,26,54,4.7,tone,card.color==='yellow'?ink:tone,1.2);
    return '<g>'+symbol+'</g><g transform="rotate(180 80 120)">'+symbol+'</g>';
  }
  function miniCard(x,y,rotation,color,mark='',width=32,height=49) {
    const c=colour(color),cx=x+width/2,cy=y+height/2;
    return '<g transform="rotate('+rotation+' '+cx+' '+cy+')"><rect x="'+(x+1.5)+'" y="'+(y+2)+'" width="'+width+'" height="'+height+'" rx="4" fill="'+ink+'"/>'+ 
      '<rect x="'+x+'" y="'+y+'" width="'+width+'" height="'+height+'" rx="4" fill="'+paper+'" stroke="'+ink+'" stroke-width="1.5"/>'+ 
      '<rect x="'+(x+3)+'" y="'+(y+3)+'" width="'+(width-6)+'" height="'+(height-6)+'" rx="2" fill="'+c.fill+'"/>'+ 
      '<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+(width*.30)+'" ry="'+(height*.31)+'" transform="rotate(24 '+cx+' '+cy+')" fill="'+paper+'" stroke="'+ink+'" stroke-width=".8"/>'+ 
      (mark?'<text x="'+cx+'" y="'+(cy+6)+'" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="18" font-weight="900" fill="'+ink+'">'+escape(mark)+'</text>':shape(color,cx,cy,4.4,c.fill,ink,1))+'</g>';
  }
  function colourWheel(cx,cy,r) {
    const d=r*.73;
    return '<g stroke="'+ink+'" stroke-width="1.7" stroke-linejoin="round">'+
      '<path d="M'+cx+' '+cy+'v-'+r+'A'+r+' '+r+' 0 0 0 '+(cx-r)+' '+cy+'z" fill="'+colours.red.fill+'"/>'+ 
      '<path d="M'+cx+' '+cy+'h'+r+'A'+r+' '+r+' 0 0 0 '+cx+' '+(cy-r)+'z" fill="'+colours.yellow.fill+'"/>'+ 
      '<path d="M'+cx+' '+cy+'v'+r+'A'+r+' '+r+' 0 0 0 '+(cx+r)+' '+cy+'z" fill="'+colours.blue.fill+'"/>'+ 
      '<path d="M'+cx+' '+cy+'h-'+r+'A'+r+' '+r+' 0 0 0 '+cx+' '+(cy+r)+'z" fill="'+colours.green.fill+'"/>'+ 
      '</g><circle cx="'+cx+'" cy="'+cy+'" r="'+(r+3.7)+'" fill="none" stroke="'+ink+'" stroke-width="1.2"/>'+ 
      shape('red',cx-d*.52,cy-d*.52,4,paper,ink,1)+shape('yellow',cx+d*.52,cy-d*.52,4,paper,ink,1)+
      shape('green',cx-d*.52,cy+d*.52,4,paper,ink,1)+shape('blue',cx+d*.52,cy+d*.52,4,paper,ink,1);
  }
  function centre(card) {
    const v=String(card.value),c=colour(card.color);
    if(/^\d$/.test(v)) {
      return '<text x="83" y="153" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="100" font-weight="900" font-style="italic" fill="'+pale+'" stroke="'+pale+'" stroke-width="3">'+v+'</text>'+ 
        '<text x="79" y="149" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="100" font-weight="900" font-style="italic" fill="'+c.fill+'" stroke="'+ink+'" stroke-width="1.8" paint-order="stroke">'+v+'</text>'+ 
        (v==='6'||v==='9'?'<path d="M57 160h43" stroke="'+ink+'" stroke-width="3" stroke-linecap="round"/>':'');
    }
    if(v==='skip') {
      return '<g transform="rotate(-15 80 121)"><circle cx="82" cy="123" r="34" fill="'+pale+'"/>'+ 
        '<circle cx="80" cy="120" r="31" fill="none" stroke="'+ink+'" stroke-width="13"/>'+ 
        '<circle cx="80" cy="120" r="31" fill="none" stroke="'+c.fill+'" stroke-width="9"/>'+ 
        '<path d="M57 143l46-46" stroke="'+ink+'" stroke-width="13"/>'+ 
        '<path d="M57 143l46-46" stroke="'+c.fill+'" stroke-width="9"/></g>';
    }
    if(v==='reverse') {
      return '<g transform="rotate(25 80 122)" stroke="'+ink+'" stroke-width="2.2" stroke-linejoin="round">'+ 
        '<path d="M47 126V99q0-19 19-19h16V64l26 25-26 25V98H68q-5 0-5 6v22z" fill="'+c.fill+'"/>'+ 
        '<path d="M113 112v27q0 19-19 19H78v16l-26-25 26-25v16h14q5 0 5-6v-22z" fill="'+c.fill+'"/>'+ 
        '<path d="M52 119v-18q0-15 14-15h10M108 119v18q0 15-14 15H84" fill="none" stroke="'+c.light+'" stroke-width="2"/></g>';
    }
    if(v==='draw2') {
      return miniCard(48,83,-15,card.color)+miniCard(78,101,15,card.color)+
        '<text x="80" y="172" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="31" font-weight="900" fill="'+ink+'">+2</text>';
    }
    if(v==='wild')return colourWheel(80,117,35)+'<text x="80" y="172" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="19" letter-spacing="3" font-weight="900" fill="'+ink+'">WILD</text>';
    return miniCard(33,91,-27,'red','',28,43)+miniCard(56,78,-10,'yellow','',28,43)+miniCard(79,78,10,'green','',28,43)+miniCard(100,91,27,'blue','',28,43)+
      '<text x="80" y="170" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="43" font-weight="900" fill="'+ink+'">+4</text>';
  }
  function face(card,options={}) {
    card=card||{color:'wild',value:'wild'};
    const c=colour(card.color),value=String(card.value),isWild=card.color==='wild';
    const panel=isWild?colours.wild.fill:c.fill;
    const label=actions[value]||c.name;
    let body='<rect x="2" y="2" width="156" height="236" rx="13" fill="'+paper+'" stroke="'+ink+'" stroke-width="3"/>'+ 
      '<rect x="7.5" y="7.5" width="145" height="225" rx="9" fill="'+panel+'" stroke="'+ink+'" stroke-width="1.2"/>'+ 
      '<rect x="11" y="11" width="138" height="218" rx="6.5" fill="none" stroke="'+c.light+'" stroke-width=".8"/>'+ 
      '<path d="M48 13h64m-96 60v94m128-94v94m-96 60h64" fill="none" stroke="'+c.light+'" stroke-width="1"/>'+ 
      '<path d="M80 14l4 4-4 4-4-4zM80 218l4 4-4 4-4-4z" fill="'+paper+'" stroke="'+ink+'" stroke-width=".6"/>'+ 
      '<ellipse cx="81.5" cy="122" rx="55" ry="82" transform="rotate(29 81.5 122)" fill="'+ink+'"/>'+ 
      '<ellipse cx="79" cy="119" rx="55" ry="82" transform="rotate(29 79 119)" fill="'+paper+'" stroke="'+ink+'" stroke-width="1.3"/>'+ 
      '<ellipse cx="79" cy="119" rx="51.5" ry="78.5" transform="rotate(29 79 119)" fill="none" stroke="'+pale+'" stroke-width="1.3"/>'+ 
      corners(card)+centre(card);
    // The colour name is visible even on action cards; shape encoding is repeated
    // in the corners, so overlapping hands retain two independent identifiers.
    body+='<rect x="45" y="187" width="70" height="18" rx="8" fill="'+paper+'" stroke="'+ink+'" stroke-width="1"/>'+ 
      '<text x="80" y="199" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="'+(label.length>8?'8.5':'10')+'" letter-spacing="1.1" font-weight="800" fill="'+ink+'">'+label+'</text>';
    if(actions[value]&&!isWild)body+='<text x="80" y="216" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="9" font-weight="800" letter-spacing="1.1" fill="'+(card.color==='yellow'?ink:paper)+'">'+c.name+'</text>';
    if(options.selected)body+='<rect x="3" y="3" width="154" height="234" rx="12" fill="none" stroke="#111" stroke-width="5"/>';
    return svg(body,name(card),options.selected?' selected':'');
  }
  function back() {
    let lattice='';
    for(let y=26;y<225;y+=20)for(let x=20;x<145;x+=20){
      lattice+='<path d="M'+x+' '+(y-4)+'l4 4-4 4-4-4z" fill="none" stroke="#779184" stroke-width=".65"/>';
    }
    let body='<rect x="2" y="2" width="156" height="236" rx="13" fill="'+paper+'" stroke="'+ink+'" stroke-width="3"/>'+ 
      '<rect x="8" y="8" width="144" height="224" rx="8" fill="#264641" stroke="'+ink+'" stroke-width="1.2"/>'+ 
      '<rect x="12" y="12" width="136" height="216" rx="5" fill="none" stroke="#d6d6b9" stroke-width="1"/>'+lattice+
      '<path d="M80 37l52 83-52 83-52-83z" fill="#30564d" stroke="#cbd0b1" stroke-width="2"/>'+ 
      '<path d="M80 44l46 76-46 76-46-76z" fill="none" stroke="#91ac95" stroke-width="1"/>'+ 
      '<circle cx="80" cy="120" r="46" fill="'+paper+'" stroke="'+ink+'" stroke-width="2"/>'+ 
      '<circle cx="80" cy="120" r="41" fill="none" stroke="#b7b79a" stroke-width="1"/>'+ 
      colourWheel(80,111,24)+
      '<rect x="39" y="128" width="82" height="30" rx="5" fill="'+paper+'" stroke="'+ink+'" stroke-width="1.5"/>'+ 
      '<text x="80" y="151" text-anchor="middle" font-family="Georgia,serif" font-size="26" font-weight="bold" letter-spacing="3" fill="'+ink+'">UNO</text>'+ 
      '<text x="80" y="25" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="7" font-weight="700" letter-spacing="1.4" fill="'+paper+'">POCKET CARD ROOM</text>'+ 
      '<g transform="rotate(180 80 120)"><text x="80" y="25" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="7" font-weight="700" letter-spacing="1.4" fill="'+paper+'">POCKET CARD ROOM</text></g>';
    for(const [c,x,y] of [['red',25,42],['yellow',135,42],['green',25,198],['blue',135,198]])body+=shape(c,x,y,5.5,colour(c).fill,paper,1.3);
    return svg(body,'Face-down UNO card',' uno-back');
  }
  function logo() {
    const card=(c,x,y,r)=>'<g transform="translate('+x+' '+y+') rotate('+r+' 22 34)">'+face(c).replace('class="uno-card"','class="uno-card" width="44" height="66"')+'</g>';
    return '<svg xmlns="http://www.w3.org/2000/svg" class="scene uno-logo" viewBox="0 0 96 96" aria-hidden="true" focusable="false"><rect width="96" height="96" fill="#cfdbc7"/>'+ 
      '<path d="M0 82L96 17v79H0z" fill="#a8bea9"/><circle cx="48" cy="48" r="42" fill="none" stroke="#819782" stroke-width="1"/>'+ 
      card({color:'red',value:'7'},10,18,-18)+card({color:'blue',value:'reverse'},28,11,0)+card({color:'wild',value:'draw4'},45,20,17)+'</svg>';
  }
  return {face,back,swatch,logo,name,colorName};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=UnoCards;
