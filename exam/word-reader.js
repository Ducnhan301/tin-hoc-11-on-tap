import {format,encodeWord} from './word-format.js';
import {assemble,keyOf,shortNumber,uncertain,stripFlag} from './word-keys.js';
import {wordNodes} from './word-xml.js';
// Private exam imports stay local. The separate contribution form checks the package only.
export const maxBytes = 2 * 1024 * 1024;
export const maxQuestions = 200;
export const types = {mcq:'Trắc nghiệm',tf:'Đúng / Sai',short:'Trả lời ngắn',word:'Điền một từ',essay:'Tự luận'};
class WordIssue extends Error {}
function reject(message) { throw new WordIssue(message); }
const invalid = 'Tệp không phải tài liệu Word .docx hợp lệ hoặc đã bị hỏng. Hãy lưu lại bằng Word.';
const wordNS = ['http://schemas.openxmlformats.org/wordprocessingml/2006/main','http://purl.oclc.org/ooxml/wordprocessingml/main'];
const all = (node,name) => Array.from(node.getElementsByTagNameNS('*',name));

async function readPackage(file, packageOnly) {
  const {ZipReader,BlobReader} = await import('../vendor/zipjs-2.30.0/index.min.js');
  const archive = new ZipReader(new BlobReader(file),{useWebWorkers:false});
  const entries = new Map();
  async function xml(name,limit) {
    const entry=entries.get(name);
    if(!entry || entry.directory) reject(invalid);
    const tooBig='Nội dung sau giải nén quá lớn. Hãy tách thành tệp nhỏ hơn.';
    if(entry.uncompressedSize>limit) reject(tooBig);
    let total=0;
    const chunks=[];
    await entry.getData(new WritableStream({write(chunk){
      total+=chunk.length;
      if(total>limit) reject(tooBig);
      chunks.push(chunk);
    }}),{useWebWorkers:false,checkSignature:true});
    if(total!==entry.uncompressedSize) reject(invalid);
    const text=new TextDecoder('utf-8',{fatal:true}).decode(await new Blob(chunks).arrayBuffer());
    if(/<!DOCTYPE|<!ENTITY/i.test(text)) reject('Tệp chứa khai báo XML không được hỗ trợ.');
    const doc=new DOMParser().parseFromString(text,'application/xml');
    if(all(doc,'parsererror').length || doc.doctype) reject(invalid);
    return doc;
  }
  try {
    for await (const entry of archive.getEntriesGenerator()) {
      const name=entry.filename;
      if(entries.size>=1000 || entries.has(name)) reject(invalid);
      if(entry.encrypted) reject('Vui lòng bỏ mật khẩu bảo vệ tệp Word.');
      if(/vbaProject\.bin$/i.test(name)) reject('Không nhận tệp chứa macro.');
      entries.set(name,entry);
    }
    const content=await xml('[Content_Types].xml',512*1024);
    const main=all(content,'Override').find(o=>o.getAttribute('PartName')==='/word/document.xml');
    if(main?.getAttribute('ContentType')!=='application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml') reject(invalid);
    const rels=await xml('_rels/.rels',256*1024);
    if(!all(rels,'Relationship').some(r=>r.getAttribute('Type')?.endsWith('/officeDocument') &&
      /^\/?word\/document\.xml$/.test(r.getAttribute('Target')) && r.getAttribute('TargetMode')!=='External')) reject(invalid);
    const doc=await xml('word/document.xml',8*1024*1024);
    const ns=doc.documentElement.namespaceURI;
    if(!wordNS.includes(ns)||doc.documentElement.localName!=='document'||all(doc,'body').length!==1) reject(invalid);
    // Check only the Word envelope. A contribution never goes through question parsing.
    if(packageOnly) return;
    const body=doc.getElementsByTagNameNS(ns,'body')[0];
    if(!body || body.getElementsByTagName('*').length>160000) reject('Tài liệu quá phức tạp. Hãy dùng tệp mẫu.');
    const notices=[];
    const parts=[...entries.keys()];
    if(parts.some(name=>/^word\/header\d*\.xml$/i.test(name)))notices.push('Đã bỏ qua đầu trang.');
    if(parts.some(name=>/^word\/footer\d*\.xml$/i.test(name)))notices.push('Đã bỏ qua chân trang.');
    const numbering=entries.has('word/numbering.xml')?await xml('word/numbering.xml',2*1024*1024):null;
    const styles=entries.has('word/styles.xml')?await xml('word/styles.xml',3*1024*1024):null;
    try{return assemble(wordNodes(body,numbering?.documentElement,styles?.documentElement),notices);}
    catch(e){reject(e.message);}
  } finally { await archive.close(); }
}

export function readWord(file) { return checkWord(file,false); }
export function checkContribution(file) { return checkWord(file,true); }

async function checkWord(file,packageOnly) {
  if(!/\.docx$/i.test(file.name)) reject('Chỉ nhận tệp Word có đuôi .docx.');
  if(file.size>maxBytes) reject('Tệp vượt quá 2 MB. Hãy giảm dung lượng hoặc tách đề.');
  if(!file.size) reject('Tệp Word đang trống.');
  try {
    const head=new Uint8Array(await file.slice(0,4).arrayBuffer());
    if(head.join(',')!=='80,75,3,4') reject(invalid);
    return await readPackage(file,packageOnly);
  } catch(e) {
    if(e instanceof WordIssue) throw e;
    throw new WordIssue(invalid);
  }
}

export function splitQuestions(text) {
  const groups=[];
  let started=false;
  for(const raw of text.replace(/\r\n?/g,'\n').split('\n')){
    const line=raw.trim();
    if(!line) continue;
    const heading=/^Câu\s*\d/iu.test(line);
    // Preserve any stray preamble in the first editable block instead of creating a phantom question.
    if(!groups.length || (started && heading)){
      if(groups.length===maxQuestions) reject('Tối đa 200 câu mỗi đề. Hãy tách tệp rồi chọn lại.');
      groups.push([]);
    }
    if(heading)started=true;
    groups.at(-1).push(line);
  }
  if(!groups.length) reject('Không tìm thấy câu hỏi. Hãy xem cách viết trong file mẫu.');
  return groups.map(lines=>lines.join('\n'));
}

// Resolve conflicting sources only after a deliberate choice in the editor.
// Do not copy the key into the student-facing text.
export function parseQuestion(text,index,context){
  const fail=error=>({error});
  const ctx=typeof context?.meta==='object'?context:null;
  const original=ctx?.meta[index];
  const expected=original?.number??index+1;
  const lines=text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  const header=/^Câu\s+(\d+)\.\s*(.*)$/iu.exec(lines.shift()||'');
  if(!header||header[1]!==String(expected))return fail('Bắt đầu bằng “Câu '+expected+'. ” và nội dung câu hỏi.');
  if(lines.some(s=>/^Câu\s*\d/iu.test(s)))return fail('Mỗi ô chỉ chứa một câu. Hãy tách câu trong file Word.');
  if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text))return fail('Có ký tự điều khiển. Hãy nhập lại bằng văn bản thường.');
  const rows=ctx?.records.filter(r=>r.target===index)||[];
  const pieces=[original?.solution,...rows.map(r=>r.explanation?r.value:r.solution)].filter(Boolean);
  const inlineSolution=lines.findIndex(s=>/^Giải thích\s*:/iu.test(s));
  if(inlineSolution>=0){
    const rest=lines.splice(inlineSolution).join('\n').replace(/^Giải thích\s*:/iu,'').trim();
    if(!rest || !ctx&&rest.includes('\n'))return fail('Kiểm tra dòng giải thích ở cuối câu.');
    pieces.unshift(rest);
  }
  const keyRows=rows.filter(r=>!r.explanation);
  // Lowercase a–e in ordering exercises is part of the stem, even when written a).
  const option=lines.findIndex(s=>/^\*?\s*[A-D]\./.test(s));
  const pick=original?.override;
  const forced=pick||(!original?.kind&&original?.listening?'word':original?.kind);
  const answerTag=/^(?:Đáp án|Answer|Bài mẫu|Gợi ý)\s*:/iu;
  const split=lines.findIndex((s,i)=>answerTag.test(s)||
    (pick!=='essay'&&pick!=='word'&&(option>=0?i===option:forced!=='essay'&&/^[a-d]\)/.test(s))));
  const prompt=[header[2],...lines.splice(0,split<0?lines.length:split)].join('\n').trim();
  const item={prompt};
  if(pieces.length)item.solution=pieces.join('\n');
  const valid=(value,max)=>value.trim() && encodeWord(value).length<=max && format(value)!==null;
  if(!valid(prompt,4000))return fail('Kiểm tra nội dung, cặp thẻ và giới hạn 4.000 ký tự của câu hỏi.');
  if(item.solution&&!valid(item.solution,4000))return fail('Kiểm tra các thẻ trong lời giải và giới hạn 4.000 ký tự.');
  const candidates=[];
  let predicted=original?.predicted||rows.some(r=>r.predicted)||pieces.some(v=>uncertain.test(v));
  const add=(source,value)=>{
    if(uncertain.test(value)){
      predicted=true;
      value=stripFlag(value);
    }
    candidates.push({source,value,parsed:keyOf(value,item.type)});
  };
  if((!lines.length||answerTag.test(lines[0]))&&['word','essay'].includes(forced)){
    item.type=forced;
    if(lines.length){
      if(lines.slice(1).some(s=>answerTag.test(s)))return fail('Có nhiều dòng đáp án. Hãy kiểm tra lại.');
      add('Trong câu',lines.join('\n').replace(answerTag,'').trim());
    }
  }else if(!lines.length||answerTag.test(lines[0])){
    item.type='short';
    if(lines.length>1)return fail('Câu ngắn chỉ có một dòng “Đáp án”.');
    if(lines.length){
      const raw=lines[0].replace(answerTag,'').trim();
      if(!shortNumber(stripFlag(raw)))return fail('Nhập một số, ví dụ 2,5 hoặc 1/2. Mẫu số phải khác 0.');
      add('Trong câu',raw);
    }
  }else{
    const tf=/^[a-d]\)/.test(lines[0]);
    item.type=tf?'tf':'mcq';
    const parts=[],bits=[];
    for(const line of lines){
      const m=tf?/^([a-d])\)\s*(?:\[(Đ|S)\]\s*)?(.*)$/u.exec(line):/^(\*?)\s*([A-D])\.\s*(.*)$/.exec(line);
      if(!m&&line.startsWith('<table>')&&parts.length){parts[parts.length-1]+='\n'+line;continue;}
      if(!m || parts.length===4 || (tf?m[1]:m[2])!==(tf?'abcd':'ABCD')[parts.length])
        return fail('Kiểm tra thứ tự '+(tf?'a)–d)':'A.–D.')+' và các dòng thừa.');
      const value=m[3].trim();
      if(!value||/^\*/.test(value))return fail('Ý bị trống hoặc dấu * đặt sai chỗ.');
      if(tf)bits.push(m[2]||'');
      else if(m[1]){
        if(uncertain.test(value))predicted=true;
        add('Dấu *',m[2]);
      }
      parts.push(value);
    }
    if(parts.length!==4)return fail('Cần đủ bốn dòng '+(tf?'a)–d).':'A.–D.'));
    if(parts.some(v=>!valid(v,1500)))return fail('Kiểm tra cặp thẻ và giới hạn 1.500 ký tự của từng ý.');
    if(tf&&bits.some(Boolean)){
      if(!bits.every(Boolean))return fail('Ghi đủ [Đ] hoặc [S] cho cả bốn ý, hoặc dùng bảng đáp án.');
      add('Trong câu',bits.join(' '));
    }
    item[tf?'statements':'options']=parts;
  }
  const inline=candidates.length;
  keyRows.forEach((r,i)=>add('Bảng đáp án'+(keyRows.length>1?' '+(i+1):''),r.value));
  const compatible=c=>c.parsed?.type===item.type&&(item.type!=='essay'||valid(c.parsed.correct,8000));
  const unique=new Set(candidates.filter(compatible).map(c=>String(c.parsed.correct)));
  let error='';
  if(inline>1||keyRows.length>1)error='Trùng đáp án. Hãy chọn lại một đáp án.';
  else if(candidates.some(c=>!c.value))error='Thiếu đáp án trong bảng. Hãy bổ sung hoặc chọn đáp án.';
  else if(candidates.some(c=>!compatible(c)))error='Đáp án sai dạng. Hãy chọn lại.';
  else if(unique.size>1)error='Đáp án trong câu khác bảng. Hãy chọn đáp án cần dùng.';
  else if(!unique.size||ctx?.hasKey&&!keyRows.length)error='Thiếu đáp án'+(ctx?.hasKey?' trong bảng':'')+'. Hãy bổ sung hoặc chọn đáp án.';
  const claims=[...(original?.claims||[]),...rows.map(r=>r.claim).filter(Boolean)];
  if(claims.some(letter=>item.type!=='mcq'||!unique.has(String('ABCD'.indexOf(letter.toUpperCase())))))
    error='Đáp án trong lời giải khác bảng. Hãy kiểm tra lại.';
  const needsConfirmation=!error&&predicted;
  if(needsConfirmation)error='Đáp án chưa được xác minh. Hãy kiểm tra và xác nhận trước khi lưu.';
  if(original?.choice){
    const selected=keyOf(original.choice,item.type);
    if(compatible({parsed:selected})){
      item.correct=selected.correct;
      return {item,candidates,manual:true};
    }
  }
  if(error)return {item,error,candidates,needsChoice:true,needsConfirmation};
  item.correct=candidates[0].parsed.correct;
  return {item,candidates};
}
