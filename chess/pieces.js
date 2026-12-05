/* Pocket Chess • original carved-piece illustrations, drawn on a 64-unit grid. */
(function () {
  var palettes = {
    w: {body:'#fff3d2', shade:'#d6b987', edge:'#403429', metal:'#ba863b', light:'#fffaf0', line:'#886840', gem:'#983f38'},
    b: {body:'#384c59', shade:'#1c2c36', edge:'#101c24', metal:'#c69a56', light:'#97b1b5', line:'#91a2a4', gem:'#60acaf'}
  };
  function illustration(type, color) {
    var c=palettes[color];
    function path(d,fill,stroke,width) {
      return '<path d="'+d+'" fill="'+fill+'" stroke="'+(stroke||'none')+'" stroke-width="'+(width||1.6)+'"/>';
    }
    function body(d){return path(d,c.body,c.edge,2)}
    function line(d){return path(d,'none',c.line,1.4)}
    function gold(d){return path(d,c.metal,c.edge,1.3)}
    function shine(d){return path(d,'none',c.light,1.6)}
    function dot(x,y,r,fill){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+c.edge+'" stroke-width="1.2"/>'}
    function collar(y,w) {
      return '<g transform="translate(32 '+y+')">'+gold('M-'+w+' 0 Q0 -2 '+w+' 0 L'+(w-1)+' 4 Q0 6 -'+(w-1)+' 4 Z')+'</g>';
    }
    var foot=body('M15 48 Q32 44 49 48 L50 52 Q55 53 54 58 Q33 62 10 58 Q9 54 14 52 Z')+
      path('M12 55 Q31 58 52 54 L52 57 Q32 60 12 57 Z',c.shade)+
      line('M15 52 Q32 55 49 52')+shine('M17 49 Q25 48 31 48');
    function stem(top,w) {
      return body('M'+(32-w)+' '+top+' Q28 39 17 48 Q31 52 47 48 Q36 39 '+(32+w)+' '+top+' Z')+
        path('M'+(33+w/2)+' '+(top+2)+' Q36 40 44 48 L36 48 Q31 40 33 '+(top+2)+' Z',c.shade)+
        shine('M28 '+(top+5)+' Q27 41 23 45');
    }
    var art='';
    switch(type) {
      case 'p':
        art=stem(31,6)+body('M22 22 C22 9 42 9 42 22 C42 28 37 32 32 33 C26 32 22 28 22 22 Z')+
          path('M38 15 Q46 27 32 31 Q39 27 38 15 Z',c.shade)+shine('M25 21 Q26 17 30 16')+collar(31,8);
        break;
      case 'r':
        art=body('M17 9 H24 V15 H29 V9 H35 V15 H40 V9 H47 V22 L42 27 L44 46 L48 49 Q32 52 16 49 L20 45 L22 27 L17 22 Z')+
          path('M39 28 L42 28 L44 46 L39 47 Z',c.shade)+collar(23,12)+
          line('M22 34 H41 M29 28 V34 M35 35 V39 M21 40 H42')+
          path('M28 48 V42 Q32 34 36 42 V48 Z',c.shade,c.edge,1.3)+shine('M20 11 V19');
        break;
      case 'n':
        art=body('M17 48 Q20 41 29 33 L32 26 L23 32 L18 32 L14 29 L15 24 L24 15 L26 8 L30 12 L36 6 L36 12 Q47 14 50 25 L47 24 L51 32 L48 31 L51 40 L47 39 L48 48 Q33 52 17 48 Z')+
          path('M36 14 Q47 18 47 29 L43 25 L47 35 L43 32 L46 44 L41 46 Q41 29 33 22 Z',c.shade)+
          line('M36 14 Q42 18 44 23 M36 19 Q41 23 42 28 M34 27 Q36 35 26 43 M15 28 L20 28')+
          gold('M19 20 L21 18 L31 27 L29 29 Z')+dot(28,18,1.8,c.edge)+dot(17.6,24.5,.8,c.edge)+
          dot(25,24,2,c.metal)+shine('M29 15 L32 13');
        break;
      case 'b':
        art=stem(31,8)+body('M32 8 Q48 19 44 28 Q41 34 32 35 Q23 34 20 28 Q16 21 26 13 L32 21 L35 19 L29 11 Z')+
          path('M39 18 Q47 30 33 32 Q40 26 39 18 Z',c.shade)+
          dot(32,7,3,c.metal)+shine('M23 24 Q23 21 25 19')+collar(31,11);
        break;
      case 'q':
        art=stem(29,9)+body('M15 15 L24 23 L23 11 L30 21 L32 8 L35 21 L41 11 L40 23 L49 15 L43 30 Q32 34 21 30 Z')+
          gold('M21 26 Q32 29 43 26 L42 30 Q32 33 22 30 Z')+
          [[15,14],[23,10],[32,7],[41,10],[49,14]].map(function(pt){return dot(pt[0],pt[1],2.4,c.metal)}).join('')+
          dot(32,27,2.1,c.gem)+collar(32,10);
        break;
      case 'k':
        art=stem(29,10)+gold('M30 3 H34 V7 H39 V11 H34 V17 H30 V11 H25 V7 H30 Z')+
          body('M21 29 Q14 23 18 18 Q23 12 32 19 Q41 12 46 18 Q50 23 43 29 L41 33 H23 Z')+
          path('M42 17 Q49 22 40 29 H35 Q42 24 42 17 Z',c.shade)+
          line('M32 19 V28')+shine('M20 21 Q20 18 24 18')+collar(29,12)+
          path('M32 28 L35 31 L32 34 L29 31 Z',c.gem,c.edge,1);
        break;
    }
    return '<svg aria-hidden="true" focusable="false" viewBox="0 0 64 64" stroke-linejoin="round" stroke-linecap="round">'+art+foot+'</svg>';
  }
  var icons={w:{},b:{}};
  Object.keys(icons).forEach(function(color){
    'kqrbnp'.split('').forEach(function(type){icons[color][type]=illustration(type,color)});
  });
  window.chessPieceArt=icons;
})();
