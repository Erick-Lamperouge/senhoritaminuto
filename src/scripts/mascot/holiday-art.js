// Original pixel accessories. Coordinates follow the 92 × 108 traveler.
// The brim sits just above the screen (y = 32). Keep the top inside the
// clock's circular frame, including while its character takes a breath.
const ink = '#222538', cream = '#fff8e7', white = '#fffef6', ice = '#acd9dc';
const yellow = '#ffce46', gold = '#de8432', red = '#e73445', wine = '#96243f';
const mint = '#46d4ac', teal = '#15796f', blue = '#438adc', darkBlue = '#274489';

export function makeHat(doc, id) {
  const ns = 'http://www.w3.org/2000/svg';
  const hat = doc.createElementNS(ns, 'g');
  hat.setAttribute('class', 'piece bow-piece festive-hat');
  hat.setAttribute('aria-hidden', 'true');
  hat.setAttribute('pointer-events', 'none');
  const paint = (fill,d) => {
    const path = doc.createElementNS(ns,'path');
    path.setAttribute('fill',fill);
    path.setAttribute('d',d);
    hat.append(path);
  };
  const box = (color,x,y,w,h) => paint(color,`M${x} ${y}h${w}v${h}h-${w}z`);
  const shine = (x,y,color=cream) => paint(color,`M${x-1} ${y-4}h2v3h3v2h-3v3h-2v-3h-3v-2h3z`);
  // Each row is a two-pixel strip. Merge neighboring pixels of the same
  // shade, so a repeated emblem costs only one SVG path per color.
  function stamp(x,y,rows,colors,size=2) {
    const layers = new Map();
    rows.forEach((row,i) => {
      for (const run of row.matchAll(/([^.])\1*/g)) {
        const color = colors[run[1]];
        const width = run[0].length*size;
        const rect = `M${x+run.index*size} ${y+i*size}h${width}v${size}h-${width}z`;
        layers.set(color,(layers.get(color)||'')+rect);
      }
    });
    for (const [color,d] of layers) paint(color,d);
  }
  function band(top,shade) {
    paint(ink,'M22 18h48v3h4v7h-4v2H22v-2h-4v-7h4z');
    paint(shade,'M22 21h48v2h2v3h-4v2H24v-2h-4v-3h2z');
    box(top,22,20,47,5);
  }
  const star = (x,y,color=yellow) => stamp(x,y,[
    '....x....','...xhx...','...xyx...','xxxyyyxxx','.xhyyyyx.',
    '..xyyyx..','..xygyx..','.xygxgyx.','.xx...xx.',
  ],{x:ink,y:color,h:cream,g:gold});
  const heart = (x,y,color,shadow) => stamp(x,y,[
    '..xxx...xxx..','.xhhcxxxcccx.','xhcccccccccgs','xhcccccccccgs',
    'xccccccccccgs','.xccccccccgs.','..xccccccgs..','...xcccgss...',
    '....xcggs....','.....xgs.....','......s......',
  ],{x:ink,h:cream,c:color,g:shadow,s:ink});
  const daisy = (x,y,petal,shadow) => stamp(x,y,[
    '....xxx....','...xpppx...','.xxhppphxx.','xphppppphpx','xpppyyypppx',
    'xspyhgyypsx','.xppgggppx.','.xpppppppx.','.xppsssppx.',
    '..xxsxsxx..','....x.x....',
  ],{x:ink,p:petal,h:white,y:yellow,g:gold,s:shadow});
  function ballCap(left,center,right,bill) {
    paint(ink,'M20 23V12h4V7h5V4h8V1h18v3h8v3h5v5h4v9h9v3h5v5H67v2H24v-3h-4z');
    paint(left,'M23 22v-9h4V9h5V6h12v16z');
    paint(right,'M49 6h11v3h5v4h4v10H49z');
    paint(center,'M34 22V12h3V8h3V4h12v4h3v4h3v10z');
    box(ink,23,21,49,6);
    paint(bill,'M22 23h56v2h5v2H66v2H24v-2h-2z');
    box(cream,26,23,23,2);
  }
  switch (id) {
    case 'natal':
      // Folded red cap, shaded wool, a sprig of holly and a snowy pom-pom.
      paint(ink,'M19 21V11h4V5h5V0h6v-4h8v-4h18v3h9v4h6v5h4v10h-9v-3h-6V9h-3v4h6v6h-1v5z');
      paint(wine,'M22 21v-9h4V6h5V1h6v-4h9v-2h13v3h8v3h5v5h4v6h-5V8h-7V5h-7v5h3v3h4v7z');
      paint(red,'M23 17v-5h4V6h5V2h6v-4h9v-3h11v3h8v3h5v4h-9V2H52v4h-3v4h4v3h4v5z');
      paint('#ff7661','M28 13V8h5V4h6V1h9v3h-6v3h-6v4h-4v2zM58 -2h7v3h-7z');
      paint(ink,'M19 16h16v-2h23v2h9v3h4v9h-4v2H20v-2h-4v-9h3z');
      paint(ice,'M20 18h16v-2h21v2h9v2h3v6h-4v2H21v-2h-3v-6h2z');
      paint(white,'M20 18h16v-2h20v2h8v5h-7v2H44v-2h-5v2H23v-2h-5v-3h2z');
      stamp(67,7,['...xxxx...','..xwwwwx..','.xwwwwwwx.','xwwwwwwwwx','xwwwwwwwix','xwwwwwwwix','.xwwwwiix.','..xiiiix..','...xxxx...'],{x:ink,w:white,i:ice});
      paint(teal,'M24 19h5v2h3v-4h6v5h-3v3H24z');
      box(mint,25,19,4,2); box(mint,34,17,4,3);
      box(wine,29,22,6,5); box(red,29,21,4,4);
      break;
    case 'carnaval':
      // Four segments of a Pernambuco frevo umbrella.
      band(yellow,gold);
      box(ink,43,-8,6,33); box(yellow,45,-7,2,28);
      paint(ink,'M6 21v-6h4v-5h7V6h8V2h9v-4h24v4h9v4h8v4h7v5h4v6h-8v-2H67v4H55v-3H37v3H25v-4H14v2z');
      paint(red,'M9 18v-2h4v-4h6V8h8V4h9V1h10v16H24v-1H14v2z');
      paint(yellow,'M25 20v-6h4V9h5V5h5V1h7v16H35v3z');
      paint('#149f68','M46 1h11v3h8v4h8v4h6v4h4v2h-5v-2H67v2H46z');
      paint(blue,'M46 1h6v4h5v4h5v5h4v6H56v-3H46z');
      box(cream,41,0,10,3);box(cream,13,21,3,4);box(mint,76,22,3,4);
      box(red,42,21,8,7);box(cream,44,21,4,3);
      box('#ff7ab6',14,1,4,4);box(mint,72,-2,5,4);shine(82,5,yellow);shine(25,-2);
      break;
    case 'pascoa':
      for (const x of [22,50]) {
        stamp(x,-10,[
          '..xxxx..','.xwwwwx.','xwhpphwx','xwppppwx','xwppppwx','xwppppwx',
          'xwppppwx','xwppppwx','.xwppwx.','.xwppwx.','.xwppwx.','..xwwx..','..xwwx..','..xiix..','..xiix..',
        ],{x:ink,w:white,h:'#ffced3',i:ice,p:'#fd91a0'});
      }
      band(white,ice);
      paint(mint,'M35 17h6v3h10v-3h6v10h-7v-2h-8v2h-7z');
      box(teal,43,19,7,9);box(yellow,43,19,6,6);shine(15,10,yellow);
      break;
    case 'junina':
      paint(ink,'M25 18V3h4v-5h7v2h20v-2h7v5h4v15h13v-2h5v9h-6v3H68v2H24v-2H13v-3H7v-9h5v2z');
      paint('#da7a2f','M28 21V5h4V1h5v2h18V1h5v4h4v16z');
      paint('#ffd067','M28 15V5h4V1h5v2h17v4h5v8z');
      paint(cream,'M31 6h7v2h-7zM41 9h6v2h-6zM49 5h5v2h-5z');
      box(wine,28,12,36,8);box(red,28,12,28,6);
      paint(gold,'M10 19h4v2h64v-2h4v4h-6v3H64v2H28v-2H16v-3h-6z');
      box(yellow,15,20,62,4);
      for (const x of [21,32,43,54,65]) box('#ae5727',x,22,3,3);
      paint(teal,'M52 13v-3h5v3h4v5h-5v-2h-4z');box(mint,53,10,3,4);box(cream,57,14,2,2);
      break;
    case 'ano':
      paint(ink,'M18 6h7v4h5v4h5V9h5V4h12v5h5v5h5v-4h5V6h7v14h-3v9H21v-9h-3z');
      paint(yellow,'M21 9h3v4h5v4h8v-5h6V7h6v5h6v5h8v-4h5V9h3v11H21z');
      band(yellow,gold);
      star(37,-9);shine(18,2);shine(74,2);shine(30,-3,mint);shine(63,-3,mint);
      box(teal,41,19,10,9);box(mint,43,19,6,6);box(white,43,19,3,3);
      break;
    case 'virada':
      band(darkBlue,ink);
      for (const x of [19,63]) {
        box(yellow,x+4,2,3,6);box(gold,x-3,7,4,4);box(mint,x+10,8,4,4);
        box(cream,x+4,13,4,4);shine(x-8,0,mint);
      }
      stamp(30,-5,[
        '.....xxxxxx.....','...xxggggggxx...','..xgyyyyyyyygx..','.xgyywwwwwwyygx.',
        '.xyywwwwxwwwyyx.','xgywwxwwxwwwwygx','xyywwwxwxwwwwyyx','xywxwwwxxwwwxwyx',
        'xywwwwwwxwwwwwyx','xyywwwwwwwwwwyyx','xgywwwwwwwwwwygx','.xyywwwwxwwwyyx.',
        '.xgyywwwwwwyygx.','..xgyyyyyyyygx..','...xxggggggxx...','.....xxxxxx.....',
      ],{x:ink,w:cream,y:yellow,g:gold});
      break;
    case 'mulher':
    case 'maes': {
      const purple = id === 'mulher';
      band(mint,teal);
      paint(teal,'M14 5h8v4h6v10h-8v-5h-6zM78 5h-8v4h-6v10h8v-5h6z');
      const petal = purple ? '#ad85fa' : cream, shade = purple ? '#7040ad' : '#f39b7f';
      daisy(16,7,petal,shade);daisy(54,7,petal,shade);
      if (purple) {
        daisy(35,-3,'#dcadff',shade);shine(25,1,yellow);shine(65,1,yellow);
        box('#ae78eb',42,21,8,5);
      } else {
        heart(33,0,'#ff6578',wine);box('#f08594',42,24,8,3);
      }
      break;
    }
    case 'trabalho':
      paint(ink,'M18 22V10h4V5h6V1h9v-4h18v4h9v4h6v5h4v12z');
      paint(gold,'M21 21v-9h4V7h6V4h30v3h6v5h4v9z');
      paint(yellow,'M22 19v-7h4V7h6V3h26v3h5v6h3v7z');
      box('#bc5c22',37,0,18,18);box(yellow,40,0,12,19);box(cream,41,1,4,13);
      box(cream,30,7,3,8);box(gold,59,7,3,8);
      band(yellow,gold);box(ink,13,21,66,7);box(yellow,14,21,64,4);box(cream,19,21,31,2);
      break;
    case 'namorados':
      band('#f96c8a',wine);
      paint(ink,'M26 9h5v4h4v5h4v6h-5v-5h-4v-5h-4zM66 9h-5v4h-4v5h-4v6h5v-5h4v-5h4z');
      heart(11,-6,'#ff5b6a',wine);heart(55,-6,'#ff7faa','#c13b72');shine(46,3,yellow);shine(46,24);
      break;
    case 'rock':
      paint(ink,'M13 40V14h4V7h6V2h8v-4h30v4h8v5h6v7h4v26h-9V17h-5v-6h-6V8H33v3h-6v6h-5v23z');
      paint('#9e89d3','M16 25v-9h4V9h5V4h8V1h26v3h8v5h5v7h4v9h-3v-9h-4v-5h-5V7h-6V5H34v2h-6v4h-5v5h-4v9z');
      for (const x of [10,68]) {
        box(ink,x,24,14,23);box('#9c3a55',x+2,26,10,18);box('#fe6355',x+4,26,6,16);
        box(yellow,x+5,27,4,4);
      }
      paint(yellow,'M42 8h9v3h4v3h-6v-3h-4v8h-9v-5h6z');
      break;
    case 'amigo':
      band('#f1af5b','#ab5333');
      for (const [x,c,s] of [[18,mint,teal],[50,yellow,gold]]) {
        const bird = [
          '...xx.......','..xccxxxxx..','.xccccccccx.','xccccccwwccx',
          'xcssccwwwxcx','xssssccwwwrr','xcsssccwwccx','.xccsccwccx.',
          '..xccccccx..','...xxxxxx...','....r..r....',
        ];
        stamp(x,-2,x===18 ? bird : bird.map(row=>[...row].reverse().join('')),{x:ink,w:cream,c,s,r:'#f17d32'});
      }
      break;
    case 'pais':
      ballCap(blue,darkBlue,'#203969',blue);box(ink,42,-2,8,5);box(blue,43,-2,6,3);star(37,2);
      break;
    case 'brasil':
      band(yellow,teal);
      paint(ink,'M10 2h14v3h9v4h9v3h8V9h9V5h9V2h14v19h-5v6H62v-3H51v4H41v-4H30v3H15v-6h-5z');
      paint('#159b5b','M13 5h10v3h9v4h8v10h-9v2H18v-6h-5zM79 5H69v3h-9v4h-8v10h9v2h13v-6h5z');
      paint(yellow,'M18 8h6v3h6v3h7v4H26v-3h-5v-3h-3zM74 8h-6v3h-6v3h-7v4h11v-3h5v-3h3z');
      box(yellow,38,10,16,16);box(darkBlue,41,13,10,10);shine(46,18);
      break;
    case 'criancas':
      ballCap(red,yellow,blue,mint);
      box(ink,44,-7,4,10);box(ink,29,-9,14,7);box(ink,49,-9,14,7);
      box(mint,31,-8,12,4);box(red,49,-8,12,4);box(yellow,43,-8,6,5);
      break;
    case 'professores':
      band(darkBlue,ink);
      paint(ink,'M6 9h8V6h9V3h12V0h22v3h12v3h9v3h8v5h-8v3h-9v3H57v3H35v-3H23v-3h-9v-3H6z');
      paint('#4c5092','M13 10h6V8h9V5h10V3h16v2h10v3h9v2h6v2H68v3H56v3H36v-3H24v-3H13z');
      paint(yellow,'M42 8h10v2h14v2h9v9h-4v-6h-7v-2H50v-1h-8z');
      box(gold,69,21,8,10);box(yellow,69,21,5,8);box(cream,70,18,6,4);
      break;
    case 'bruxas':
      paint(ink,'M22 20v-6h5V8h4V3h6v-5h6v-5h21v4h7v6H56v4h5v5h5v8h16v8H68v2H24v-2H10v-8z');
      paint('#693c9f','M25 20v-4h5v-6h5V5h5V0h6v-4h16v3H51v7h5v5h5v5h3v5z');
      paint('#9a69db','M32 13V9h6V5h5V1h6v5h-4v4h-5v3z');
      box('#ea7331',27,14,38,6);box('#62388f',13,23,66,3);
      box(yellow,40,12,13,10);box(ink,43,15,7,4);shine(25,1,yellow);shine(74,11);
      break;
    case 'consciencia':
      band(red,wine);
      paint(ink,'M12 0h23v3h8v3h6V3h8V0h23v24H56v3H36v-3H12z');
      box(teal,15,5,62,17);
      paint(cream,'M18 -3h14v3h8v4h5v17h-7v-3h-8v-2H18zM74 -3H60v3h-8v4h-5v17h7v-3h8v-2h12z');
      for (const x of [22,56]) for (const y of [6,11]) box('#ad6946',x,y,14,2);
      box(yellow,48,4,4,18);
      break;
    default: throw new Error('Unknown celebration');
  }
  return hat;
}
