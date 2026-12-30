import {keyOf,showKey} from './word-keys.js';
import {format} from './word-format.js';

const $=id=>document.getElementById(id);
function el(tag,text,cls){
  const node=document.createElement(tag);
  if(text!==undefined)node.textContent=text;
  if(cls)node.className=cls;
  return node;
}
function details(title,lines){
  const box=el('details');
  box.append(el('summary',title));
  const body=el('div',undefined,'review-copy copy');
  const text=lines.join('\n');
  const html=format(text);
  if(html===null)body.textContent=text;
  else body.innerHTML=html;
  box.append(body);
  return box;
}

// Extra rows are never silently consumed. A manual match invalidates an earlier decision.
export function reviewImport(doc,recheck){
  const zone=$('importInfo');
  for(const note of doc.notices)zone.append(el('p',note,'notice-word'));
  if(doc.hasKey)zone.append(el('p','Đã đọc bảng đáp án. Kiểm tra từng câu trước khi lưu.','hint'));
  if(doc.notes.length)zone.append(details('Tiêu đề và hướng dẫn ngoài câu hỏi · Không lưu',doc.notes));
  const count=doc.meta.filter(m=>m.listening).length;
  if(count){
    const box=el('section',undefined,'stack exceptions');
    const prompt=el('label','Có '+count+' câu nghe. Không có âm thanh kèm theo trên web.');
    const choice=el('select');choice.id='audioDecision';
    choice.add(new Option('Chọn cách xử lý phần nghe…',''));
    choice.add(new Option('Giữ phần nghe','keep'));
    choice.add(new Option('Bỏ '+count+' câu nghe khỏi bản lưu','omit'));
    choice.onchange=()=>{
      doc.audio=choice.value;
      box.classList.toggle('resolved',!!doc.audio);
      recheck();
    };
    prompt.append(choice);box.append(prompt,el('small','Chỉ lưu câu hỏi. Không cần tải tệp âm thanh.'));zone.append(box);
  }
  const manual=doc.records.filter(row=>row.problem);
  if(manual.length){
    const panel=el('section',undefined,'stack exceptions');
    panel.append(el('h3','Cần xác nhận '+manual.length+' dòng ở cuối file'));
    for(const [i,row] of manual.entries()){
      const label=el('label',undefined,'match-key');
      const detail=el('span',row.problem+' · '+row.label+(row.solution?'\n'+row.solution:''),'copy');
      const select=el('select');select.id='resolve-'+i;
      select.add(new Option('Chọn cách xử lý…',''));
      doc.meta.forEach((m,j)=>{
        if(row.number && m.number===row.number)select.add(new Option('Ghép với '+m.label+' (số '+(j+1)+')',j));
      });
      select.add(new Option('Xác nhận bỏ dòng này','ignore'));
      select.onchange=()=>{
        const old=row.target;
        row.target=select.value===''?undefined:select.value==='ignore'?-1:Number(select.value);
        for(const target of [old,row.target])if(doc.meta[target])delete doc.meta[target].choice;
        label.classList.toggle('resolved',row.target!==undefined);
        panel.classList.toggle('resolved',manual.every(r=>r.target!==undefined));
        recheck();
      };
      label.append(detail,select);panel.append(label);
    }
    zone.append(panel);
  }
  return ()=>manual.some(r=>r.target===undefined)||(count&&!doc.audio);
}

export function reviewChoice(check,apply){
  const area=$('keyDecision');
  area.replaceChildren();
  area.hidden=!check.item;
  if(area.hidden)return;
  const type=check.item.type;
  const resolved=!check.needsChoice;
  area.classList.toggle('resolved',resolved);
  if(resolved){
    const toggle=el('button',(check.manual?'Đã chọn':'Đáp án')+' · '+showKey(type,check.item.correct)+'  —  Thay đổi','link');
    toggle.type='button';toggle.id='editKey';toggle.setAttribute('aria-expanded','false');
    toggle.onclick=()=>{
      const open=toggle.getAttribute('aria-expanded')==='false';
      toggle.setAttribute('aria-expanded',String(open));
      for(const child of area.children)if(child!==toggle)child.hidden=!open;
      if(open)input.focus();
    };
    area.append(toggle);
  }
  for(const candidate of check.candidates)area.append(el('span',candidate.source+' · '+(candidate.value||'Trống')));
  const writing=type==='word'||type==='essay';
  const input=el(type==='mcq'?'select':writing?'textarea':'input');
  input.id='answerPick';
  if(type==='mcq'){
    input.add(new Option('Chọn đáp án…',''));
    for(const letter of 'ABCD')input.add(new Option(letter,letter));
  }else if(writing){
    input.rows=type==='essay'?6:3;
    input.maxLength=type==='essay'?8000:2020;
    input.placeholder=type==='word'?'colour\ncolor':'Nhập bài mẫu hoặc hướng dẫn tự đánh giá';
  }else{
    input.maxLength=64;
    input.placeholder=type==='tf'?'Đ S Đ S':'2,5 hoặc 1/2';
  }
  const only=check.candidates.length===1?check.candidates[0].parsed:null;
  const key=check.item.correct??(only?.type===type?only.correct:undefined);
  if(key!==undefined)input.value=type==='word'&&Array.isArray(key)?key.join('\n'):type==='essay'?key:showKey(type,key);
  const label=el('label',type==='word'?'Mỗi dòng một từ được chấp nhận, tối đa 20 cách viết':type==='essay'?'Bài mẫu để tự đánh giá':type==='tf'?'Điền bốn ý theo thứ tự a–d':type==='short'?'Nhập đáp số':'Đáp án cần dùng');
  label.append(input);
  const submit=el('button','Xác nhận đáp án','primary');
  submit.id='applyKey';submit.type='button';submit.disabled=true;
  input.oninput=()=>{submit.disabled=keyOf(input.value,type)?.type!==type;};
  input.oninput();
  submit.onclick=()=>{if(keyOf(input.value,type)?.type===type)apply(input.value.trim());};
  area.append(label,submit);
  if(resolved)for(const child of Array.from(area.children).slice(1))child.hidden=true;
}
