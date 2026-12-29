// The document never leaves this browser. Only the reviewed question model can be saved.
export const maxBytes = 2 * 1024 * 1024;
export const maxQuestions = 200;
export const types = {mcq:'Trắc nghiệm',tf:'Đúng / Sai',short:'Trả lời ngắn'};
class WordIssue extends Error {}
function reject(message) { throw new WordIssue(message); }
const invalid = 'Tệp không phải tài liệu Word .docx hợp lệ hoặc đã bị hỏng. Hãy lưu lại bằng Word.';
const wordNS = ['http://schemas.openxmlformats.org/wordprocessingml/2006/main','http://purl.oclc.org/ooxml/wordprocessingml/main'];
const all = (node,name) => Array.from(node.getElementsByTagNameNS('*',name));
const attr = (el,key) => el?.getAttributeNS(el.namespaceURI,key);

async function readPackage(file) {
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
    const body=doc.getElementsByTagNameNS(ns,'body')[0];
    if(!body || body.getElementsByTagName('*').length>160000) reject('Tài liệu quá phức tạp. Hãy dùng tệp mẫu.');
    const issues=new Set();
    for(const name of entries.keys()){
      if(/^word\/media\/.+/i.test(name)) issues.add('hình ảnh');
      if(/^word\/(embeddings|charts|diagrams)\//i.test(name)) issues.add('đối tượng nhúng');
      if(/^word\/(header|footer)\d*\.xml$/i.test(name)) {
        const part=await xml(name,256*1024);
        if(all(part,'t').some(t=>t.textContent.trim()) || all(part,'tbl').length || all(part,'drawing').length || all(part,'oMath').length) issues.add('nội dung đầu hoặc chân trang');
      }
    }
    for(const el of body.getElementsByTagName('*')){
      const tag=el.localName;
      if(['drawing','pict','blip','imagedata','shape','txbxContent'].includes(tag)) issues.add('hình ảnh hoặc hộp văn bản');
      if(tag==='tbl') issues.add('bảng');
      if(['oMath','oMathPara','math','object','OLEObject','instrText','fldSimple'].includes(tag)) issues.add('công thức hoặc trường Word');
      if(tag==='vertAlign' && ['superscript','subscript'].includes(attr(el,'val'))) issues.add('chỉ số trên hoặc dưới');
      if(['ins','del','moveFrom','moveTo','altChunk','sym','footnoteReference','endnoteReference','numPr','vanish','sdt','AlternateContent'].includes(tag))
        issues.add('đánh số tự động, chú thích hoặc nội dung đặc biệt');
    }
    if(issues.size) reject('Chưa hỗ trợ '+[...issues].join(', ')+'. Hãy chuyển sang văn bản thuần rồi chọn lại tệp.');
    const lines=[];
    let title='';
    for(const p of body.children) {
      if(p.localName==='sectPr') continue;
      if(p.localName!=='p'||p.namespaceURI!==ns) reject('Hãy dùng các đoạn văn bản thường như trong mẫu.');
      let line='';
      for(const el of p.getElementsByTagName('*')){
        if(el.namespaceURI!==ns) continue;
        if(el.localName==='t') line+=el.textContent;
        if(el.localName==='tab') line+=' ';
        if(['br','cr'].includes(el.localName)) line+='\n';
        if(el.localName==='noBreakHyphen') line+='‑';
      }
      if(!line.trim()) continue;
      if(!title && !lines.length && attr(all(p,'pStyle')[0],'val')==='Title' && !/^Câu\s+\d/iu.test(line.trim()) && !line.includes('\n')) title=line.trim();
      else lines.push(line);
    }
    return {title,blocks:splitQuestions(lines.join('\n'))};
  } finally { await archive.close(); }
}

export async function readWord(file) {
  if(!/\.docx$/i.test(file.name)) reject('Chỉ nhận tệp Word có đuôi .docx.');
  if(file.size>maxBytes) reject('Tệp vượt quá 2 MB. Hãy giảm dung lượng hoặc tách đề.');
  if(!file.size) reject('Tệp Word đang trống.');
  try {
    const head=new Uint8Array(await file.slice(0,4).arrayBuffer());
    if(head.join(',')!=='80,75,3,4') reject(invalid);
    return await readPackage(file);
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

export function parseQuestion(text,index) {
  const fail=error=>({error});
  const lines=text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  const header=/^Câu\s+(\d+)\.\s*(.+)$/iu.exec(lines.shift()||'');
  if(!header || header[1]!==String(index+1)) return fail('Bắt đầu bằng “Câu '+(index+1)+'. ” và nội dung câu hỏi.');
  const prompt=header[2].trim();
  if(!prompt||prompt.length>4000) return fail('Câu hỏi cần từ 1 đến 4.000 ký tự.');
  if(lines.some(s=>/^Câu\s*\d/iu.test(s))) return fail('Mỗi ô chỉ chứa một câu. Hãy tách câu trong file Word.');
  if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text)) return fail('Có ký tự điều khiển. Hãy nhập lại bằng văn bản thường.');
  const item={prompt};
  if(/^Giải thích\s*:/iu.test(lines.at(-1)||'')){
    item.solution=lines.pop().replace(/^Giải thích\s*:/iu,'').trim();
    if(!item.solution||item.solution.length>4000) return fail('Nhập lời giải từ 1 đến 4.000 ký tự hoặc bỏ dòng giải thích.');
  }
  if(/^Đáp án\s*:/iu.test(lines[0]||'')){
    if(lines.length!==1) return fail('Câu ngắn chỉ có một dòng “Đáp án” và có thể thêm một dòng “Giải thích”.');
    const answer=lines[0].split(':').slice(1).join(':').trim();
    if(answer.length>64 || !/^[+\-−]?\d+(?:[.,]\d+|\/\d+)?$/.test(answer) || /\/0+$/.test(answer))
      return fail('Nhập một số, ví dụ 2,5 hoặc 1/2. Mẫu số phải khác 0.');
    return {item:{...item,type:'short',correct:[answer]}};
  }
  if(!lines.length) return fail('Thiếu phương án A–D, bốn ý a)–d) hoặc dòng “Đáp án”.');
  const tf=/^[a-d]\)/.test(lines[0]);
  if(lines.length!==4) return fail('Cần đúng bốn dòng '+(tf?'a)–d)':'A.–D.')+'. Kiểm tra phương án bị thiếu hoặc dòng thừa.');
  let key='';
  const parts=[];
  for(const [i,line] of lines.entries()){
    const match=tf ? /^([a-d])\)\s*\[(Đ|S)\]\s*(.+)$/u.exec(line) : /^(\*?)\s*([A-D])\.\s*(.+)$/.exec(line);
    if(tf){
      if(!match||match[1]!=='abcd'[i]) return fail('Ý '+ 'abcd'[i]+') cần ghi [Đ] hoặc [S] trước nội dung, theo thứ tự a)–d).');
      key+=match[2]==='Đ'?'1':'0';
    }else{
      if(!match||match[2]!=='ABCD'[i]) return fail('Kiểm tra dòng '+'ABCD'[i]+'. Ghi A. đến D. theo thứ tự, mỗi phương án một dòng.');
      if(match[1]) key+=i;
    }
    const value=match[3].trim();
    if(!value||value.length>1500||/^\*/.test(value)) return fail('Mỗi ý cần 1–1.500 ký tự. Dấu * phải đứng trước chữ cái của phương án đúng.');
    parts.push(value);
  }
  if(!tf && key.length!==1) return fail(key?'Có nhiều đáp án đúng. Chỉ đánh * trước một phương án.':'Chưa đánh dấu đáp án đúng. Ví dụ *B. Nội dung đáp án.');
  return {item:{...item,type:tf?'tf':'mcq',[tf?'statements':'options']:parts,correct:key}};
}
