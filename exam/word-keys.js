// A key is linked by (part, original question number), never by row index.
export const shortNumber=s=>s.length<=64&&/^[+\-−]?\d+(?:[.,]\d+|\/\d+)?$/.test(s)&&!/\/0+$/.test(s);
const num=s=>/^(?:câu\s*)?(\d+)[.)]?$/iu.exec(s?.trim())?.[1];
const bit=s=>/^(?:đ|đúng)$/iu.test(s?.trim())?'1':/^(?:s|sai)$/iu.test(s?.trim())?'0':'';
const label=s=>/^(?:câu(?: hỏi)?|stt|số câu|đáp án|đáp số|đ\.?a\.?|ý|kết quả)\s*[:.]?$/iu.test(s);
const letter=(v,i)=>new RegExp('^(?:ý\\s*)?'+ 'abcd'[i]+'[.)]?$','iu').test(v);
export function keyOf(value,type){
  const v=value.trim();
  if(type==='essay')return v&&v.length<=8000?{type,correct:v}:null;
  if(type==='word'){
    const words=v.split(/[\n/|]+/).map(x=>x.trim());
    if(words.length>20||words.some(w=>!w||w.length>100||/\s/.test(w)))return null;
    return {type,correct:words};
  }
  if(/^[A-D]$/i.test(v))return {type:'mcq',correct:String('ABCD'.indexOf(v.toUpperCase()))};
  if(shortNumber(v))return {type:'short',correct:[v]};
  const flags=/^[ĐS]{4}$/iu.test(v)?[...v]:v.split(/[\s,;/–-]+/);
  if(flags.length===4&&flags.every(bit))return {type:'tf',correct:flags.map(bit).join('')};
  return null;
}
export function showKey(type,key){
  if(type==='mcq')return 'ABCD'[key];
  if(type==='word')return key.join(' / ');
  if(type==='essay')return 'Bài mẫu';
  if(type==='short')return key[0];
  return [...key].map(v=>v==='1'?'Đ':'S').join(' ');
}
export function answerLine(line){
  const result=[];
  // Keep the sign of a numeric key. "1.25" alone is not evidence for "Câu 1: 25".
  const re=/(?:Câu\s*)?(\d{1,9})(\s*(?:[.:)–]\s*|-\s*(?=[A-DĐS]))?)((?:Đúng|Sai|Đ|S)(?:[\s,;/–-]*(?:Đúng|Sai|Đ|S)){3}|[A-D]|[+−-]?\d{1,64}(?:[.,]\d{1,64}|\/\d{1,64})?)(?=\s|[;,]|$)/giu;
  let end=0;
  for(const match of line.matchAll(re)){
    if(!/^[\s;,]*$/.test(line.slice(end,match.index)))return [];
    if(/^[+−\d-]/.test(match[3])&&(!match[2]||match[2]==='.'))return [];
    result.push({number:+match[1],value:match[3]});
    end=match.index+match[0].length;
  }
  return /^[\s;,]*$/.test(line.slice(end))?result:[];
}
export function answerTable(rows){
  const records=[];
  const first=rows[0]||[];
  const add=(n,v,solution='')=>{
    if(!n&&!v&&!solution)return;
    records.push({number:n===undefined?null:+n,value:v||'',solution});
  };
  if(first.length===3&&/^phần$/iu.test(first[0])&&label(first[1])&&label(first[2])){
    for(const row of rows.slice(1)){
      if(!row.some(Boolean))continue;
      const part=section(/^phần\s/iu.test(row[0])?row[0]:'Phần '+row[0]);
      const gap=/^(?:điền (?:một )?từ|gap|blank)\s*(\d+)[.)]?$/iu.exec(row[1]);
      const n=gap?.[1]||num(row[1]);
      if(!part||!n||row.length!==3)records.push({number:null,value:row.join(' | ')});
      else records.push({part,number:+n,value:row[2],...(gap?{kind:'word'}:{})});
    }
    return records;
  }
  if(first.length===3&&label(first[0])&&label(first[1])&&/^(?:lời giải|giải thích|hướng dẫn giải)$/iu.test(first[2])){
    for(const row of rows.slice(1))add(num(row[0]),row[1],row.slice(2).join('\n'));
    return records;
  }
  // Matrix with statements down the left, and its transpose.
  if(rows.length===5&&rows.slice(1).every((r,i)=>letter(r[0],i))&&
     rows.every(r=>r.length===first.length)&&(!first[0]||label(first[0]))&&first.slice(1).every(num)){
    for(let col=1;col<first.length;col++)add(num(first[col]),rows.slice(1).map(r=>r[col]||'?').join(' '));
    return records;
  }
  if(first.length===5&&rows.every(r=>r.length===5)&&first.slice(1,5).every(letter)&&(!first[0]||label(first[0]))){
    for(const row of rows.slice(1))add(num(row[0]),row.slice(1,5).map(x=>x||'?').join(' '));
    return records;
  }
  for(let i=0;i<rows.length;i++){
    const row=rows[i],next=rows[i+1];
    if(!row.some(Boolean))continue;
    const offset=label(row[0])||!row[0]?1:0;
    const numbers=row.slice(offset).filter(Boolean);
    if(i===0&&rows.length===2&&!offset&&row.length%2===0&&row.every(shortNumber)&&next.length===row.length&&next.every(shortNumber)){
      // Two rows without labels could also be several vertical (number, value) pairs.
      records.push({number:null,value:rawRow([row,next])});i++;continue;
    }
    const horiz=next&&numbers.length&&numbers.every(num)&&
      ((offset && (label(next[0])||!next[0]))||
      (!offset && (row.length%2===1 || row.every(v=>/^câu\s*\d+/iu.test(v)) || (next.some(v=>v&&!num(v)) && !num(next[0])))));
    if(horiz){
      for(let j=offset;j<Math.max(row.length,next.length);j++){
        if(!row[j]&&!next[j])continue;
        add(num(row[j]),next[j]);
      }
      i++;continue;
    }
    if(row.every(v=>!v||label(v)))continue;
    if(row.length%2===0 && row.every((v,j)=>j%2||num(v)||!v)){
      for(let j=0;j<row.length;j+=2)if(row[j]||row[j+1])add(num(row[j]),row[j+1]);
      continue;
    }
    if(row.length===5&&num(row[0])&&row.slice(1).every(bit)){
      add(num(row[0]),row.slice(1).join(' '));continue;
    }
    for(const cell of row){
      if(!cell)continue;
      const parsed=answerLine(cell);
      if(parsed.length)records.push(...parsed);
      else add(undefined,cell);
    }
  }
  return records;
}
const roman=['','I','II','III','IV','V','VI','VII','VIII','IX','X'];
function section(line){
  const named=/^(?:phần\s+)?(listening|reading|writing|language|vocabulary|grammar|nghe|đọc hiểu|viết lại câu|tự luận)(?:\s*\([^)]*\))?[:.]?$/iu.exec(line);
  if(named)return named[1].toUpperCase();
  const m=/^(?:[A-Z]\.\s*)?(?:phần|part|section)\s+([IVX]+|\d+|[A-H])(?=[.:\s)–—-]|$)/iu.exec(line)
    ||/^([IVX]+|[A-H])[.:)]\s*(?=(?:listening|reading|writing|language|speaking|vocabulary|grammar|use of english|nghe|đọc hiểu|viết lại|tự luận|rewrite|sentence transformation)\b)/iu.exec(line);
  if(!m)return null;
  const id=m[1].toUpperCase();
  return String(roman.includes(id)?roman.indexOf(id):id);
}
const display=(part,n)=>(part?'Phần '+(roman[part]||part)+' · ':'')+'Câu '+n;
export const uncertain=/dự\s*(?:đoán|kiến)/iu;
export const stripFlag=s=>s.replace(/[(\[]\s*dự\s*(?:đoán|kiến)\s*[)\]]|^dự\s*(?:đoán|kiến)\s*[:–-]?|(?:^|\s)dự\s*(?:đoán|kiến)(?=\s*[:.]?\s*$)/giu,' ').trim();
const listeningTitle=/\blisten(?:ing)?\b|\byou (?:will|are going to) hear\b|(?:^|\s)(?:bài |phần )?nghe(?:\s|$|:)/iu;
const essayTitle=/tự\s*luận|viết (?:lại|đoạn|bài)|\brewrit(?:e|ing)\b|sentence transformation|write (?:a |an )?(?:short )?(?:paragraph|essay|letter|email)|\bwriting\b/iu;
const wordTitle=/\bone (?:single )?word\b|điền (?:một |1 )?từ|gap[- ]fill|fill in (?:each|the) (?:blank|gap)/iu;
const instruction=/^(?:Read (?:the |each )|Mark the letter|Listen\b|You (?:will|are going to) hear|Rewrite (?:the |each )|Complete the second sentence|Fill in (?:the|each)|Write (?:a |an )?(?:short )?(?:paragraph|essay|letter|email)|Sắp xếp (?:các|những) câu|Viết lại (?:câu|các)|Viết (?:một )?đoạn văn|Nghe và |Đọc (?:đoạn|bài))/iu;
const keyHeader=s=>/^(?:answer keys?|suggested answers?|keys?)(?:\s*[:.])?$/iu.test(s)||/^(?:bảng\s+)?đáp\s+án(?:\s+(?:(?:và|&)\s+(?:hướng dẫn|giải)|tham khảo|chuẩn hóa|trắc nghiệm|chi tiết|phần\s+).*)?\s*[:.]?$/iu.test(s);
const qHeader=/^(?:Câu|Question)\s*(\d+)\s*(?:\([\d,.]+\s*điểm\)\s*)?[.:)]\s*(.*)$/iu;
const numbered=/^(?:Câu\s*|Question\s*)?(\d+)\s*(?:\([\d,.]+\s*điểm\)\s*)?[.:)]\s*(.*)$/iu;
const blank=/\((\d+)\)\s*(?:_{2,}|\.{3,}|…+)/;
const sampleHeading=/^(?:bài (?:văn |viết )?mẫu|đoạn văn mẫu|sample (?:essay|paragraph))\s*[–—:-]?\s*((?:phần|part|section)\s+(?:[IVX]+|\d+|[A-H]))?(?:\s*\([^)]*\))?\s*[:.]?$/iu;
const samplePointer=/^(?:bài (?:văn |viết )?mẫu|đoạn văn mẫu|sample (?:essay|paragraph)).*(?:dưới|below)/iu;
const tableString=rows=>'<table>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c.replace(/\n/g,'\u2028')+'</td>').join('')+'</tr>').join('')+'</table>';
const rawRow=rows=>rows.map(r=>r.join(' | ')).join('\n');

export function assemble(nodes,notices=[]){
  const doc={title:'',blocks:[],meta:[],notices,records:[],notes:[],hasKey:false};
  const mergedNotice='Đã tách ô gộp trong bảng. Hãy kiểm tra các ô trống khi xem trước.';
  const faults=new Set(),solutions=[];
  let part='',current=null,solution=null,explanations=false,where='';
  let listening=false,kind='',shared=[],parent=null,firstInGroup=0,essayKey=null;
  let tentative=false,sectionFlag=false;
  function question(number,body,node){
    where=display(part,number);
    const prefix=shared.length?shared.join('\n')+'\n':'';
    const text=prefix+body;
    if(prefix.length>4000)throw Error(where+' có đoạn dùng chung dài hơn 4.000 ký tự. Hãy chia nhỏ đoạn trước khi nhập.');
    const hint=essayTitle.test(body)?'essay':kind||(wordTitle.test(body)?'word':'');
    current={part,number,label:where,kind:hint,listening:listening||/^listen\b/iu.test(body),
      predicted:sectionFlag, lines:['Câu '+number+'. '+text]};
    if(doc.meta.length>=200)throw Error('Tối đa 200 câu mỗi đề. Hãy tách tệp rồi chọn lại.');
    doc.meta.push(current);
    report(node,where);
  }
  // A paragraph task can be unnumbered. A listening passage may contain several numbered blanks.
  function flushGroup(){
    if(doc.hasKey||doc.meta.length!==firstInGroup||!shared.length)return;
    const text=shared.join('\n');
    if(kind==='essay'&&/(?:write (?:a |an )?(?:short )?(?:paragraph|essay|letter|email)|viết (?:một )?(?:đoạn văn|bài luận))/iu.test(text)){
      question(1,'',{});
    }else if(listening){
      const gaps=[...text.matchAll(/\((\d+)\)\s*(?:_{2,}|\.{3,}|…+)/g)];
      for(const gap of gaps)question(+gap[1],'Điền một từ vào chỗ trống ('+gap[1]+').',{});
    }
    if(doc.meta.length===firstInGroup)doc.notes.push(...shared.filter(line=>!doc.notes.includes(line)));
  }
  function resetGroup(){
    flushGroup();
    firstInGroup=doc.meta.length;current=null;shared=[];solution=null;explanations=false;essayKey=null;
  }
  function addRecords(rows){
    if(doc.records.length+rows.length>1200)throw Error('Bảng đáp án quá dài. Hãy tách file.');
    for(const row of rows){
      // A trailing footnote mark belongs to the key, never to the accepted word.
      const footnote=/\*+$/.test(row.value);
      const predicted=footnote||row.predicted||tentative||sectionFlag||uncertain.test(row.value)||uncertain.test(row.solution||'');
      const value=stripFlag(row.value.replace(/\*+$/,''));
      if(samplePointer.test(value)){
        doc.notes.push(value);
        doc.records.push({part,...row,predicted:!!predicted,value:'',samplePending:true});
      }else doc.records.push({part,...row,predicted:!!predicted,value});
    }
  }
  function report(node,location){
    for(const reason of node.faults||[])faults.add(location+' · '+reason);
  }
  function processLine(line,node){
    line=line.trim();
    if(!line){report(node,where||'Đầu đề');return;}
    const flagged=uncertain.test(line);
    const clean=flagged?stripFlag(line):line;
    // A. Reading, B. Listening, etc. are choices when the current question expects them.
    const nextChoice=current&&/^[A-D][.)]/.test(line)&&'ABCD'[current.lines.filter(x=>/^\*?[A-D]\./.test(x)).length];
    const isChoice=nextChoice&&(line.startsWith(nextChoice+'.')||line.startsWith(nextChoice+')'));
    const heading=isChoice?null:section(clean);
    if(!doc.hasKey&&current&&flagged&&/^(?:Đáp án|Answer|Bài mẫu)\s*(?:[(\[]\s*)?dự\s*(?:kiến|đoán)\s*[)\]]?\s*:\s*\S/iu.test(line)){
      current.predicted=true;
      current.lines.push('Đáp án: '+line.slice(line.indexOf(':')+1).trim());
      report(node,where);return;
    }
    if(keyHeader(clean)){
      resetGroup();doc.hasKey=true;parent=null;listening=false;kind='';sectionFlag=false;
      tentative=uncertain.test(line);
      part=section(clean.replace(/^(?:bảng\s+)?đáp\s+án\s+/iu,''))||'';
      where='Bảng đáp án';doc.notes.push(line);report(node,where);return;
    }
    if(heading!==null){
      resetGroup();
      const sub=/^part\s/i.test(clean);
      const inherits=sub&&parent;
      part=inherits?parent.id+'.'+heading:heading;
      sectionFlag=uncertain.test(line)||!!(inherits&&parent.predicted);
      listening=listeningTitle.test(clean)||!!(inherits&&parent.listening&&!/reading|writing|language/iu.test(clean));
      kind=essayTitle.test(clean)?'essay':wordTitle.test(clean)?'word':'';
      if(!sub)parent={id:heading,listening,predicted:sectionFlag};
      where=line;doc.notes.push(line);report(node,where);
      if(!doc.hasKey&&(listening||kind||/reading|arrangement/iu.test(clean)))shared=[line];
      return;
    }
    if(doc.hasKey){
      report(node,where);
      if(!clean&&flagged){sectionFlag=true;doc.notes.push(line);return;}
      if(/^\*+\s+/.test(line)&&/(?:nghe|âm thanh|ghi âm|xác minh|dự đoán|dự kiến)/iu.test(line)){
        notices.push(line);
        if(listeningTitle.test(line)){
          for(const row of doc.records)if(matches(row).some(i=>doc.meta[i].listening))row.predicted=true;
        }
        return;
      }
      // A table may point to a model paragraph printed after the key and its footnotes.
      const sample=sampleHeading.exec(clean);
      if(sample){
        const scope=sample[1]?section(sample[1]):part;
        const refs=doc.records.filter(r=>r.samplePending&&(!scope||r.part===scope));
        const tasks=doc.meta.filter(q=>q.kind==='essay'&&(!scope||q.part===scope));
        if(refs.length===1){
          essayKey=refs[0];
          delete essayKey.samplePending;
        }else{
          addRecords([{part:scope,number:tasks.length===1?tasks[0].number:null,value:''}]);
          essayKey=doc.records.at(-1);
        }
        essayKey.predicted||=flagged;
        doc.notes.push(line);return;
      }
      const keyed=numbered.exec(clean);
      const essayRow=keyed&&matches({number:+keyed[1],part}).some(i=>doc.meta[i].kind==='essay');
      if(essayRow){
        addRecords([{number:+keyed[1],value:keyed[2],predicted:uncertain.test(line)}]);
        essayKey=doc.records.at(-1);return;
      }
      if(keyed)essayKey=null;
      if(essayKey){
        essayKey.value=[essayKey.value,line].filter(Boolean).join('\n');
        essayKey.predicted||=uncertain.test(line);return;
      }
      if(kind==='essay'&&!keyed&&doc.meta.filter(q=>q.part===part&&q.kind==='essay').length===1&&!answerLine(clean).length){
        addRecords([{number:doc.meta.find(q=>q.part===part&&q.kind==='essay').number,value:line}]);
        essayKey=doc.records.at(-1);return;
      }
      const m=/^[•-]?\s*Câu\s*(\d+)\s*(?:[–-]\s*([A-D]))?\s*:\s*(.*)$/iu.exec(line);
      if(/^(?:Hướng dẫn giải|Giải chi tiết|Giải thích (?:một số|chi tiết))/iu.test(line)){
        explanations=true;solution=null;doc.notes.push(line);
      }else if(m && (explanations || m[2]||!m[3])){
        where='Lời giải '+display(part,+m[1]);
        const claim=m[2]||/^Đáp án\s*:?\s*([A-D])\b/iu.exec(m[3])?.[1];
        solution={part,number:+m[1],lines:[line],claim};
        if(solutions.length>=1200)throw Error('Quá nhiều lời giải. Hãy tách file.');
        solutions.push(solution);
      }else if(solution)solution.lines.push(line);
      else if(/^Môn\s*:/iu.test(line))doc.notes.push(line);
      else {
        let rows=answerLine(clean);
        if(!rows.length&&keyed){
          // Multiple word keys on one line still need explicit numbers.
          const pairs=clean.split(/[\s;,]+(?=(?:(?:Câu|Question)\s*)?\d+[.:)]\s*\S)/iu);
          if(pairs.length>1&&pairs.every(v=>numbered.test(v)))rows=pairs.map(pair=>{
            const [,number,value]=numbered.exec(pair);
            return {number:+number,value};
          });
        }
        if(!rows.length&&keyed){
          const answer=keyed[2].replace(/^(?:Đáp án|Answer)\s*:?\s*/iu,'');
          const explained=/^([A-D])\s+[—–-]\s+(.+)$/i.exec(answer);
          rows=[{number:+keyed[1],value:explained?explained[1]:answer,solution:explained?.[2]}];
        }
        if(uncertain.test(line))for(const row of rows)row.predicted=true;
        addRecords(rows.length?rows:[{number:null,value:line}]);
      }
      return;
    }
    if(instruction.test(line)){
      if(current||shared.some(x=>blank.test(x)))resetGroup();
      if(/^(?:Read |Rewrite |Write (?:a |an )?paragraph|Đọc |Viết lại )/iu.test(line))listening=false;
      if(listeningTitle.test(line))listening=true;
      kind=essayTitle.test(line)?'essay':wordTitle.test(line)?'word':'';
      shared.push(line);report(node,where||'Hướng dẫn');return;
    }
    const m=qHeader.exec(line)||(/^\d{1,4}[.:)](?:\s|$)/.test(line)&&numbered.exec(line));
    if(m){
      const chunks=m[2].split(/\s+(?=\*?A[.)]\s+)/);
      question(+m[1],chunks.shift(),node);
      if(chunks.length)processLine(chunks.join(' '),{});
      return;
    }else if(current&&current.kind==='mcq'&&blank.test(line)&&!/^\*?[A-D][.)]/.test(line)&&current.lines.some(x=>/^\*?D\./.test(x))){
      // A new cloze passage can begin directly after choice D, without a heading.
      resetGroup();kind='';shared.push(line);
    }else if(/^[-–\s]*HẾT[-–\s]*$/iu.test(line)) {resetGroup();doc.notes.push(line);}
    else if(current){
      if(/^\*?[A-D][.)]\s*/.test(line)){
        current.kind='mcq';
        for(const choice of line.split(/\s+(?=\*?[B-D][.)]\s+)/))current.lines.push(choice.replace(/^(\*?[A-D])\)/,'$1.'));
      }else current.lines.push(line);
    }else if(shared.length||listening||kind)shared.push(line);
    else if(node.title&&!doc.title)doc.title=line;
    else doc.notes.push(line);
    report(node,where||'Đầu đề');
  }
  for(const node of nodes){
    if(node.rows){
      const cells=node.rows.flat();
      if(!doc.hasKey&&cells.length>=5&&node.rows.every(row=>row.length===5&&qHeader.test(row[0])&&row.slice(1).every((x,i)=>x.startsWith('ABCD'[i]+'.')))){
        for(const row of node.rows)for(const cell of row)processLine(cell,node);
        continue;
      }
      if(cells.length===1&&(section(cells[0])||keyHeader(cells[0]))){processLine(cells[0],node);continue;}
      if(node.merged){
        if(doc.hasKey)faults.add('Bảng đáp án có ô gộp. Hãy tách ô để xác định đúng từng câu.');
        else if(!notices.includes(mergedNotice))notices.push(mergedNotice);
      }
      if(doc.hasKey){
        report(node,where||'Bảng đáp án');
        if(solution)solution.lines.push(tableString(node.rows));
        else {
          const headerFlag=node.rows.some(row=>row.some(x=>uncertain.test(x)&&label(stripFlag(x))));
          const rows=headerFlag?node.rows.map(row=>row.map(x=>label(stripFlag(x))?stripFlag(x):x)):node.rows;
          addRecords(answerTable(rows).map(r=>({...r,predicted:headerFlag})));
        }
      }else if(!current){
        report(node,where||'Đầu đề');
        if(shared.length)shared.push(tableString(node.rows));else doc.notes.push(rawRow(node.rows));
      }else if(cells.length===4&&cells.every((v,i)=>v.startsWith('ABCD'[i]+'.')||v.startsWith('*'+'ABCD'[i]+'.'))){
        report(node,where);current.kind='mcq';current.lines.push(...cells);
      }else{
        report(node,where);current.lines.push(tableString(node.rows));
      }
    }else{
      // Split multiple choices separated by Word tabs, preserving the rest of each line.
      const lines=node.text.split(/\r?\n|\t+(?=\s*(?:\*?[A-D]\.|[a-d]\)))/);
      lines.forEach((line,i)=>processLine(line,i===0?node:{}));
    }
  }
  flushGroup();
  if(faults.size)throw Error((notices.length?notices.join(' ')+'\n':'')+'Chưa hỗ trợ các nội dung sau. Hãy sửa trong Word rồi chọn lại file.\n'+[...faults].join('\n'));
  if(!doc.meta.length)throw Error('Không tìm thấy câu hỏi. Hãy kiểm tra số câu và tiêu đề các phần.');
  for(const q of doc.meta){
    doc.blocks.push(q.lines.join('\n'));delete q.lines;
  }
  function matches(row){
    if(!row.number)return [];
    const candidates=doc.meta.flatMap((q,i)=>q.number===row.number&&(!row.kind||q.kind===row.kind)?[i]:[]);
    if(!row.part)return candidates;
    const direct=candidates.filter(i=>doc.meta[i].part===row.part);
    if(direct.length)return direct;
    // A flat key can identify a question in a subsection only when that match is unique.
    return candidates.filter(i=>doc.meta[i].part.startsWith(row.part+'.'));
  }
  for(const row of doc.records){
    const ids=matches(row);
    if(ids.length===1){
      row.target=ids[0];
      if(row.kind==='word'){
        const q=doc.meta[row.target];
        q.label=q.label.replace(/Câu (\d+)$/,'Điền từ $1');
      }
    }
    else row.problem=ids.length?'Chọn phần cho đáp án':'Đáp án thừa hoặc dòng chưa nhận diện';
    row.label=(row.number?display(row.part,row.number)+' · ':'')+(row.value||'(trống)');
  }
  for(const s of solutions){
    const ids=matches(s);
    const value=s.lines.join('\n');
    if(ids.length!==1){
      doc.records.push({number:s.number,value,label:value,problem:'Lời giải chưa rõ phần',explanation:true,claim:s.claim});
      continue;
    }
    const q=doc.meta[ids[0]];
    q.solution=[q.solution,value].filter(Boolean).join('\n');
    if(uncertain.test(value))q.predicted=true;
    if(s.claim)(q.claims??=[]).push(s.claim);
  }
  return doc;
}
