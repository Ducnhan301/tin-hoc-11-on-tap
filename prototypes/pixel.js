// Các sprite của sân trường được ghép từ lưới điểm màu.
const art=(()=>{
  const palette={k:'#142338',p:'#225491',b:'#4fabfb',s:'#ace9ff',m:'#41cf95',g:'#1a8959',r:'#f05b50',o:'#ff932d',y:'#ffda52',a:'#fff3af',w:'#fffcf1',l:'#af7a53',t:'#f7ad89'};
  const sprites=[
  [
    '............kk..','...........kyk..','..........koyk..','.........koyyk..','........koyyyk..','.......koykyyk..','......koykkyyk..','.....koyk.kyyk..','....koyk.kykyk..','...koyk..kkyyk..','..koykkkkkkyyk..','.koyyyyyyyyyyk..','koyykyykyykyyk..','kkkkkkkkkkkkkk..'
  ],[
    '.kkkkkkkkkkkkkk.','.kwwwwwwwwwwwsk.','.kwkkkkkkkkkksk.','.kwkppppppppksk.','.kwkpwmppwppksk.','.kwkppwmwpppksk.','.kwkpwppmwppksk.','.kwkppppppppksk.','.kwkkkkkkkkkksk.','.ksssssssssbssk.','.kkkkkkkkkkkkkk.','......kbbk......','..kkkkkkkkkkkk..','.kwsswwsswsswsk.','.kkkkkkkkkkkkkk.'
  ],[
    '.......kk.......','......kyyk......','....kkkoookk....','..kkrroooorrkk..','.krrrrrrrrrrrrk.','.kkkkkkkkkkkkkk.','...kykkyykkyk...','..kyyk.kk.kyyk..','..kyyk.kk.kyyk..','..kyyk.kk.kyyk..','..kyyk.kk.kyyk..','.kkooooooooookk.','kyyyyyyyyyyyyyyk','kkkkkkkkkkkkkkkk'
  ],[
    '.....kkkkkk.....','.....kwwssk.....','.....kkwwkk.....','......kwwk......','......kwwk..kk..','.....kwwssk.km..','....kwwssssk....','...kwwggssssk...','..kwgmmmmmgssk..','.kwgmmwmmmmggsk.','.kgmmmmmmwmmggk.','.kggmmwmmmmgggk.','..kggggggggggk..','...kkkkkkkkkk...'
  ],[
    '.kkkkkkkkkkk....','kwwwwwwwwwwwk...','kwwwwkkwwwwwk...','kwwwkrrkwwwwkkk.','kwwkrkkrkwwwkbbk','kwwkrrrrkwwwkbbk','kwwkrwwrkwwwkbbk','kwwwwwwwwwwwkbbk','.kkkwwkkkkkkbbbk','...kwkbbbbbbbbbk','...kkbbbbbbbbbbk','....kkkkkkkbbkk.','...........kbk..','............kk..'
  ],[
    '.....kkkkkk.....','...kkmmbbbbkk...','..kmmmbbbbmwsk..','.kmgmbbbmmmbbbk.','.kmmmbbmmmbbbbk.','kbgggbbbbbbbbppk','kbbmmmkbbmmmbppk','kbmmmgmbmmmgmbpk','kbbggmbbmmgmbppk','.kbbmbbbbggbppk.','.kbbbbbbbgppppk.','..kppbbbbppppk..','...kkppppppkk...','.....kkkkkk.....'
  ],[
    '.......kk.......','......kwwk......','..kkkkkooykkkk..','.kyyyyyyyyyyyyk.','..k.k..kk..k.k..','.k...k.kk.k...k.','k.....kkkk.....k','kyyyyykwwkyyyyyk','.kooookwwkooook.','..kkkkkwwkkkkk..','......kyyk......','......kyyk......','....kkkyykkk....','...kyyyyyyyyk...','...kkkkkkkkkk...'
  ],[
   '......kkkkkkkk.........','....kkbbbbbbbpkk.......','...kbsbbkkkkkkppk......','...kbbkkayyyyykkpkkk...','...kkkayyyyyyyyykkkkk..','..kkkayyyyyyyyyyyk.....','.krkayyyyyyykkyyyyk....','krkkayyyyyyykkyyyyk....','krokayyyyyyykkyykkkkk..','krkkayyyyyyyyyyykoook..','krrokyyyyyrryyyykkkk...','krrokyyyyyyyyyyaak.....','krrokkkyyyaaaaaakk.....','.krkrrokkkkkkkkkrk.....','.kkkorrroorrrrrrkk.....','..kkyyykkrrrrkkwwk.....','...kyoyyykkkwwwwwk.....','..kkyoyyoyyywwwwwk.....','.kyykooooyyywwwwk......','..kkkkkoyyyaaakk.......','.....k.kkkkkkk.........','.....kkok..kok.........','.....kookk.kookk.......','.....kkkkk.kkkkk.......'
  ],[
   '...kkkkkkkkkk...','.kkoyyyyyyyyokk.','kykkayyyyyoykkok','koykayyyyyoykyok','kookayyyyyoykook','.kkkyyyyyyoykkk.','...koyyyyook....','....koyyyok.....','.....kkkkk......','.......kyk......','......koyok.....','.....kkkkkkk....','....krroooork...','....kryyyyyrk...','....kkkkkkkkk...'
  ]];
  const draw=(n)=>{
    let colors={};
    sprites[n].forEach((line,y)=>[...line.matchAll(/(.)\1*/g)].forEach(m=>{
      if(m[1]==='.')return;
      const width=m[0].length;
      colors[m[1]]=(colors[m[1]]||'')+`M${m.index} ${y}h${width}v1h-${width}Z`;
    }));
    return Object.entries(colors).map(([k,d])=>`<path fill="${palette[k]}" d="${d}"/>`).join('');
  };
  const shape='shape-rendering="crispEdges"';
  const item=(n,cls)=>picture(n===7?'23 24':'16 16',draw(n),shape+' class="'+cls+'"');
  const rect=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  const group=(x,y,scale,content)=>`<g transform="translate(${x} ${y}) scale(${scale})">${content}</g>`;
  const repeat=(total,fn)=>Array.from({length:total},(_,i)=>fn(i)).join('');
  const tree=`<path fill="#193c4c" d="M7 0h7v4h3v5h3v8h3v9h-5v3h-6v5H9v-5H4v-4H0V14h3V7h4Z"/><path fill="var(--tree)" d="M8 2h5v5h4v8h3v7h-6v-9h-3v10H3v-8h2V9h3Z"/><path fill="var(--leaf)" d="M8 4h4v4H8v6H5V9h3Z"/>`;
  const cloud=`<path fill="var(--cloud)" d="M0 12h5V7h8V3h5V0h14v3h4v4h6v5h9v3H0Z"/><path fill="var(--shade)" d="M9 15h37v2H9Zm-4-3h10v2H5zm22-4h6v2h-6Z"/>`;
  const windowRow=repeat(9,i=>rect(6+12*i,0,8,10,'#173962')+rect(7+12*i,2,6,7,'var(--pane)')+rect(7+12*i,2,2,7,'var(--windowLight)'));
  const building=rect(0,0,116,46,'#14263c')+rect(2,2,112,44,'#ea9460')+rect(4,3,106,43,'var(--wall)')+rect(-3,-3,122,6,'#16324d')+rect(-2,-2,120,3,'#f76744')+
    group(0,8,1,windowRow)+group(0,27,1,windowRow)+rect(2,20,112,3,'#bc6753')+rect(2,39,112,4,'#bc6753')+
    `<path fill="#172a47" d="M40 46v-62h4v-4h5v-4h5v-4h8v4h5v4h5v4h5v62Z"/><path fill="var(--wall)" d="M43 46v-59h4v-4h6v-4h11v4h5v4h5v59Z"/><path fill="#ed5747" d="M39-14h4v-4h5v-4h5v-4h11v4h5v4h5v4h4v4H68v-4h-6v-3h-7v3h-6v4H39Z"/>
    <path d="M58-27V-46" stroke="#192b3c" stroke-width="2"/><path fill="#ff5345" d="M59-46h9v2h9v8h-9v-2h-9Z"/><path fill="#fff78c" d="M63-43h2v1h1v2h-4v-2h1Z"/>
    <path fill="#16304e" d="M51-9h14v3h3V6h-3v3H51V6h-3V-6h3Z"/><path fill="#fff5cf" d="M52-7h12v3h2v8h-2v3H52V4h-2v-8h2Z"/><path d="M58-5V0h5" stroke="#17273d" stroke-width="2" fill="none"/>`+
    rect(43,14,31,4,'#b25e55')+rect(49,22,19,24,'#163449')+rect(51,25,6,19,'#306687')+rect(60,25,6,19,'#29517a')+rect(41,44,35,3,'#cd8567');
  const scene=picture('256 148',
    rect(0,0,256,148,'var(--sky)')+
    group(20,15,.95,cloud)+group(-22,26,.78,cloud)+group(200,29,1.2,cloud)+group(86,40,.5,cloud)+
    `<g class="sun-disc"><path fill="#fff4a0" d="M191 9h15v3h4v5h3v14h-3v5h-4v3h-15v-3h-5v-5h-3V17h3v-5h5Z"/><path class="moon-mask" fill="var(--sky)" d="M202 7h11v2h4v22h-15v-3h-4v-3h-3V13h3v-3h4Z"/></g>`+
    repeat(13,i=>group((i*83+3)%248,6+i*29%64,1,'<path fill="var(--star)" d="M0-2h1v2h2v1H1v2H0V1h-2V0h2Z"/>'))+
    `<path fill="var(--hills)" d="M0 62h13v-6h14v-6h16v5h10v6h12v9h22v-5h12v-6h17v8h17v4h51v-6h16v-6h11v-7h19v3h10v5h16v59H0Z"/>`+
    repeat(14,i=>group(18*i-6,72-7*(i%3),1.5,tree))+
    group(86,59,1,building)+
    repeat(6,i=>group([-17,16,170,201,230,243][i],[64,71,79,60,52,76][i],[1.5,1.3,.96,1.44,1.75,1][i],tree))+
    rect(0,104,256,44,'var(--grass)')+rect(0,104,256,3,'#183d48')+rect(0,107,256,3,'var(--leaf)')+
    `<path fill="#da9863" d="M126 106h41v4h10v5h8v8h10v6h11v8h13v11H81v-8h9v-7h9v-7h9v-7h9v-6h9Z"/><path fill="#ffcf83" d="M133 106h30v4h8v6h8v9h11v9h12v9h9v5H95v-7h9v-8h8v-7h8v-6h6v-9h7Z"/>`+
    repeat(10,i=>rect(1+i*8,108,6,12,'#faf0cf')+rect(194+i*8,108,6,12,'#faf0cf'))+
    rect(0,112,80,3,'#de9867')+rect(193,112,63,3,'#de9867')+
    repeat(36,i=>rect(i%2===0?(i*29)%92:203+(i*31)%53,121+(i*7)%26,3,2,['#fff49d','#214e43','var(--leaf)'][i%3]))+
    rect(17,133,88,4,'#14554a')+group(19,41,4,draw(7)),shape+' class="campus" preserveAspectRatio="xMidYMid slice"');
  function avatar(n){
    const face=['#ffcd91','#bd745a','#fbb28a','#ffdcbb','#ffb261'][n],hair=['#5a2d2a','#171c2f','#bd5128','#284c7d','#4a2d27'][n];
    return picture('20 20',rect(0,0,20,20,['#f5db71','#92d3ff','#ffab7c','#a2e699','#fff7be'][n])+rect(3,5,14,n%2?13:7,hair)+rect(5,3,10,5,hair)+rect(5,8,10,7,face)+rect(7,14,6,3,face)+rect(n%2?6:12,7,3,2,hair)+rect(7,10,1,2,palette.k)+rect(12,10,1,2,palette.k)+rect(9,13,2,1,palette.k)+rect(4,17,12,3,palette.p),shape+' class="avatar"');
  }
  return {mark:item(7,'chick'),subject:i=>item(i,'subject-art'),hero:scene,weekly:item(8,'pixel-cup'),score:item(8,'pixel-cup'),side:item(7,'chick'),avatar};
})();
