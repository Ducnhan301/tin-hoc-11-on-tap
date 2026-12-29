// A key is linked by (part, original question number), never by row index.
export const shortNumber=s=>s.length<=64&&/^[+\-−]?\d+(?:[.,]\d+|\/\d+)?$/.test(s)&&!/\/0+$/.test(s);
const num=s=>/^(?:câu\s*)?(\d+)[.)]?$/iu.exec(s?.trim())?.[1];
const bit=s=>/^(?:đ|đúng)$/iu.test(s?.trim())?'1':/^(?:s|sai)$/iu.test(s?.trim())?'0':'';
const label=s=>/^(?:câu(?: hỏi)?|stt|số câu|đáp án|đáp số|đ\.?a\.?|ý|kết quả)\s*[:.]?$/iu.test(s);
const letter=(v,i)=>new RegExp('^(?:ý\\s*)?'+ 'abcd'[i]+'[.)]?$','iu').test(v);
export function keyOf(value){
  const v=value.trim();
  if(/^[A-D]$/i.test(v))return {type:'mcq',correct:String('ABCD'.indexOf(v.toUpperCase()))};
  if(shortNumber(v))return {type:'short',correct:[v]};
  const flags=/^[ĐS]{4}$/iu.test(v)?[...v]:v.split(/[\s,;/–-]+/);
  if(flags.length===4&&flags.every(bit))return {type:'tf',correct:flags.map(bit).join('')};
  return null;
}
export function showKey(type,key){
  if(type==='mcq')return 'ABCD'[key];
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
      if(!part||!num(row[1])||row.length!==3)records.push({number:null,value:row.join(' | ')});
      else records.push({part,number:+num(row[1]),value:row[2]});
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
  const m=/^(?:phần|part)\s+([IVX]+|\d+)(?=[.:\s)–-]|$)/iu.exec(line);
  if(!m)return null;
  const id=m[1].toUpperCase();
  return String(roman.includes(id)?roman.indexOf(id):id);
}
const display=(part,n)=>(part?'Phần '+(roman[part]||part)+' · ':'')+'Câu '+n;
const keyHeader=s=>/^(?:bảng\s+)?đáp\s+án(?:\s+(?:và\s+(?:hướng dẫn|giải)|chuẩn hóa|trắc nghiệm|chi tiết|phần\s+).*)?\s*[:.]?$/iu.test(s);
const qHeader=/^(?:Câu|Question)\s*(\d+)\s*[.:)]\s*(.*)$/iu;
const tableString=rows=>'<table>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c.replace(/\n/g,'\u2028')+'</td>').join('')+'</tr>').join('')+'</table>';
const rawRow=rows=>rows.map(r=>r.join(' | ')).join('\n');

export function assemble(nodes,notices=[]){
  const doc={title:'',blocks:[],meta:[],notices,records:[],notes:[],excluded:[],essayCount:0,hasKey:false};
  const mergedNotice='Đã tách ô gộp trong bảng. Hãy kiểm tra các ô trống khi xem trước.';
  const faults=new Set(),solutions=[];
  let part='',current=null,essay=false,solution=null,explanations=false,where='';
  function addRecords(rows){
    if(doc.records.length+rows.length>1200)throw Error('Bảng đáp án quá dài. Hãy tách file.');
    for(const row of rows)doc.records.push({part,...row});
  }
  function report(node,location){
    for(const reason of node.faults||[])faults.add(location+' · '+reason);
  }
  function processLine(line,node){
    line=line.trim();
    if(!line){report(node,where||'Đầu đề');return;}
    const heading=section(line);
    if(keyHeader(line)){
      doc.hasKey=true;current=null;solution=null;explanations=false;essay=false;
      part=section(line.replace(/^(?:bảng\s+)?đáp\s+án\s+/iu,''))||'';
      where='Bảng đáp án';doc.notes.push(line);report(node,where);return;
    }
    if(heading!==null){
      part=heading;current=null;solution=null;explanations=false;
      essay=/tự\s*luận/iu.test(line);where=line;
      (essay?doc.excluded:doc.notes).push(line);report(node,where);return;
    }
    if(essay){
      if(!doc.hasKey&&/^Câu\s*\d/iu.test(line))doc.essayCount++;
      if(/^Câu\s*\d/iu.test(line))where=line.split(/[.(]/)[0]+' (tự luận)';
      doc.excluded.push(line);report(node,where);return;
    }
    if(doc.hasKey){
      const m=/^[•-]?\s*Câu\s*(\d+)\s*(?:[–-]\s*([A-D]))?\s*:\s*(.*)$/iu.exec(line);
      if(/^(?:Hướng dẫn giải|Giải chi tiết|Giải thích (?:một số|chi tiết))/iu.test(line)){
        explanations=true;solution=null;doc.notes.push(line);
      }else if(m && (explanations || m[2]||!m[3])){
        where='Lời giải '+display(part,+m[1]);
        solution={part,number:+m[1],lines:[line],claim:m[2]};
        if(solutions.length>=1200)throw Error('Quá nhiều lời giải. Hãy tách file.');
        solutions.push(solution);
      }else if(solution)solution.lines.push(line);
      else if(/^Môn\s*:/iu.test(line))doc.notes.push(line);
      else {
        const rows=answerLine(line);
        addRecords(rows.length?rows:[{number:null,value:line}]);
      }
      report(node,where);return;
    }
    const m=qHeader.exec(line);
    if(m){
      where=display(part,+m[1]);
      current={part,number:+m[1],label:where,lines:['Câu '+Number(m[1])+'. '+m[2]]};
      doc.meta.push(current);
    }else if(/^[-–\s]*HẾT[-–\s]*$/iu.test(line)) {current=null;doc.notes.push(line);}
    else if(current)current.lines.push(line);
    else if(node.title&&!doc.title)doc.title=line;
    else doc.notes.push(line);
    report(node,where||'Đầu đề');
  }
  for(const node of nodes){
    if(node.rows){
      const cells=node.rows.flat();
      if(cells.length===1&&(section(cells[0])||keyHeader(cells[0]))){processLine(cells[0],node);continue;}
      if(node.merged){
        if(doc.hasKey&&!essay)faults.add('Bảng đáp án có ô gộp. Hãy tách ô để xác định đúng từng câu.');
        else if(!notices.includes(mergedNotice))notices.push(mergedNotice);
      }
      if(doc.hasKey&&!essay){
        report(node,where||'Bảng đáp án');
        if(solution)solution.lines.push(tableString(node.rows));
        else addRecords(answerTable(node.rows));
      }else if(essay||!current){
        report(node,where||'Đầu đề');
        (essay?doc.excluded:doc.notes).push(rawRow(node.rows));
      }else if(cells.length===4&&cells.every((v,i)=>v.startsWith('ABCD'[i]+'.')||v.startsWith('*'+'ABCD'[i]+'.'))){
        report(node,where);current.lines.push(...cells);
      }else{
        report(node,where);current.lines.push(tableString(node.rows));
      }
    }else{
      // Split multiple choices separated by Word tabs, preserving the rest of each line.
      const lines=node.text.split(/\r?\n|\t+(?=\s*(?:\*?[A-D]\.|[a-d]\)))/);
      lines.forEach((line,i)=>processLine(line,i===0?node:{}));
    }
  }
  if(faults.size)throw Error((notices.length?notices.join(' ')+'\n':'')+'Chưa hỗ trợ các nội dung sau. Hãy sửa trong Word rồi chọn lại file.\n'+[...faults].join('\n'));
  if(!doc.meta.length)throw Error('Không tìm thấy câu hỏi chấm tự động. Hãy kiểm tra số câu và tiêu đề các phần.');
  if(doc.meta.length>200)throw Error('Tối đa 200 câu mỗi đề. Hãy tách tệp rồi chọn lại.');
  for(const q of doc.meta){
    doc.blocks.push(q.lines.join('\n'));delete q.lines;
  }
  function matches(row){
    if(!row.number)return [];
    return doc.meta.flatMap((q,i)=>q.number===row.number&&(!row.part||q.part===row.part)?[i]:[]);
  }
  for(const row of doc.records){
    const ids=matches(row);
    if(ids.length===1)row.target=ids[0];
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
    if(s.claim)(q.claims??=[]).push(s.claim);
  }
  return doc;
}
