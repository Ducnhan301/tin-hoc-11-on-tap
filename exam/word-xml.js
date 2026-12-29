// Read numbering definitions rather than inferring the missing labels from order.
const children=(node,tag)=>Array.from(node?.children||[]).filter(el=>el.localName===tag);
const one=(node,tag)=>children(node,tag)[0];
const attr=(node,key='val')=>node?.getAttributeNS(node.namespaceURI,key)??undefined;
const val=(node,tag)=>attr(one(node,tag));
function numberLabel(n,fmt){
  if(fmt==='decimal'||fmt==='decimalZero')return String(n).padStart(fmt==='decimal'?1:2,'0');
  if(fmt==='lowerLetter'||fmt==='upperLetter'){
    let out='';
    while(n>0){n--;out=String.fromCharCode(65+n%26)+out;n=Math.floor(n/26);}
    return fmt==='lowerLetter'?out.toLowerCase():out;
  }
  if((fmt==='lowerRoman'||fmt==='upperRoman')&&n>0&&n<4000){
    let out='';
    for(const [v,s] of [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']])
      while(n>=v){n-=v;out+=s;}
    return fmt==='lowerRoman'?out.toLowerCase():out;
  }
  throw Error('Kiểu đánh số Word chưa hỗ trợ. Hãy chuyển số thứ tự thành chữ trong Word.');
}
function listReader(xml,styleMap){
  const lists=new Map(),definitions=new Map();
  for(const el of children(xml,'abstractNum'))definitions.set(attr(el,'abstractNumId'),el);
  for(const el of children(xml,'num')){
    const def=definitions.get(val(el,'abstractNumId'));
    const levels=[];
    for(let i=0;i<9;i++){
      const base=children(def,'lvl').find(v=>+attr(v,'ilvl')===i);
      const override=children(el,'lvlOverride').find(v=>+attr(v,'ilvl')===i);
      const lvl=one(override,'lvl')||base;
      if(!lvl)continue;
      levels[i]={fmt:val(lvl,'numFmt'),pattern:val(lvl,'lvlText'),
        start:Number(val(override,'startOverride')??val(lvl,'start')??1),restart:val(lvl,'lvlRestart'),style:val(lvl,'pStyle')};
    }
    lists.set(attr(el,'numId'),{levels,counts:[]});
  }
  return p=>{
    const pr=one(p,'pPr');
    let style=val(pr,'pStyle');
    const props=[one(pr,'numPr')];
    for(let i=0;i<16 && styleMap.has(style);i++){
      const def=styleMap.get(style);
      props.push(one(one(def,'pPr'),'numPr'));
      style=val(def,'basedOn');
    }
    const get=key=>props.map(x=>val(x,key)).find(x=>x!==undefined);
    const id=get('numId');
    if(!id||id==='0')return '';
    const list=lists.get(id);
    const linked=list?.levels.findIndex(l=>l?.style && l.style===val(pr,'pStyle'));
    const depth=Number(get('ilvl')??(linked>=0?linked:0));
    const level=list?.levels[depth];
    if(!level || level.pattern===undefined)throw Error('Thiếu cấu hình đánh số Word. Hãy chuyển số thành văn bản rồi thử lại.');
    const {counts,levels}=list;
    counts[depth]=counts[depth]===undefined?level.start:counts[depth]+1;
    for(let i=depth+1;i<levels.length;i++)if(depth<Number(levels[i]?.restart??i))counts[i]=undefined;
    if(level.fmt==='bullet')return '• ';
    if(level.fmt==='none')return '';
    return level.pattern.replace(/%([1-9])/g,(_,s)=>{
      const j=Number(s)-1;
      if(!levels[j]||!Number.isSafeInteger(counts[j]??levels[j].start))throw Error('Số thứ tự Word không hợp lệ.');
      return numberLabel(counts[j]??levels[j].start,levels[j].fmt);
    })+' ';
  };
}

export function wordNodes(body,numbering,styles){
  const styleMap=new Map(children(styles,'style').map(s=>[attr(s,'styleId'),s]));
  const label=listReader(numbering,styleMap);
  const nodes=[];
  function paragraph(p){
    const lines=[];
    let prefix=label(p);
    if(/^\d+[.)]$/.test(prefix.trim()))prefix='Câu '+parseInt(prefix,10)+'. ';
    if(/^[A-D]\)$/.test(prefix.trim()))prefix=prefix[0]+'. ';
    if(/^[a-d]\.$/.test(prefix.trim()))prefix=prefix[0]+') ';
    const title=val(one(p,'pPr'),'pStyle')==='Title';
    let text=prefix,faults=new Set();
    // Several numbered questions can live in one Word paragraph with manual line breaks.
    function finishLine(){
      lines.push({text:text.trim(),faults:[...faults],title});
      text='';faults=new Set();
    }
    function walk(el,vertical){
      const name=el.localName;
      if(['drawing','pict','blip','imagedata','shape','txbxContent'].includes(name)){faults.add('hình ảnh');return;}
      if(['oMath','oMathPara','math','object','OLEObject','instrText','fldSimple'].includes(name)){faults.add('công thức Word hoặc trường nhúng');return;}
      if(['ins','del','moveFrom','moveTo','altChunk','sym','footnoteReference','endnoteReference','vanish'].includes(name))faults.add('nội dung Word đặc biệt');
      if(name==='r'){
        const pr=one(el,'rPr');
        vertical=val(pr,'vertAlign')??val(one(styleMap.get(val(pr,'rStyle')),'rPr'),'vertAlign');
      }
      if(name==='t' && el.namespaceURI===body.namespaceURI){
        const value=el.textContent.replace(/<(?=\/?(?:sub|sup|table|tr|td|th)>)/g,'&lt;');
        const tag=vertical==='superscript'?'sup':vertical==='subscript'?'sub':'';
        text+=tag&&value?'<'+tag+'>'+value+'</'+tag+'>':value;
      }else if(name==='tab')text+='\t';
      else if(name==='br'||name==='cr')finishLine();
      else if(name==='noBreakHyphen')text+='‑';
      else if(name!=='pPr')for(const child of el.children)walk(child,vertical);
    }
    walk(p);
    finishLine();
    return lines;
  }
  for(const el of body.children){
    if(el.localName==='p'){
      for(const line of paragraph(el))nodes.push(line);
    }else if(el.localName==='tbl'){
      const faults=new Set();
      let merged=false;
      const rows=children(el,'tr').map(tr=>children(tr,'tc').flatMap(tc=>{
        const pr=one(tc,'tcPr');
        const span=Number(val(pr,'gridSpan')??1);
        if(!Number.isSafeInteger(span)||span<1||span>64)throw Error('Số cột gộp trong bảng không hợp lệ.');
        if(one(pr,'vMerge')||one(pr,'hMerge')||span>1)merged=true;
        if(Array.from(tc.children).some(e=>!['tcPr','p'].includes(e.localName)))faults.add('bảng lồng hoặc nội dung đặc biệt');
        const value=children(tc,'p').flatMap(paragraph).map(cell=>{
          cell.faults.forEach(x=>faults.add(x));
          return cell.text;
        }).join('\n').trim();
        return [value,...Array(span-1).fill('')];
      }));
      if(!rows.length||rows.some(r=>!r.length))faults.add('bảng không đọc được');
      nodes.push({rows,merged,faults:[...faults]});
    }else if(el.localName!=='sectPr')nodes.push({faults:['đối tượng Word '+el.localName],text:''});
  }
  return nodes;
}
