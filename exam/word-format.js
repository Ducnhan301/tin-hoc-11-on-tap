// The marker distinguishes formatted fields from existing plain-text imports.
// Only exact tokens in a valid tree become elements. Everything else stays text.
const marker='\u2063W1\u2063';
const escape=value=>value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tokens=/(<\/?(?:sub|sup|table|tr|td|th)>)/g;
const children={root:['sub','sup','table'],table:['tr'],tr:['th','td'],th:['sub','sup'],td:['sub','sup'],sub:[],sup:[]};

export function format(value){
  const stack=['root'];
  let html='';
  for(const [index,part] of String(value).split(tokens).entries()){
    const top=stack.at(-1);
    if(index%2===0){
      if((top==='table'||top==='tr') && part.trim())return null;
      // Escaped tag delimiters in literal Word text stay literal.
      html+=escape(part).replace(/&amp;lt;(?=\/?(?:sub|sup|table|tr|th|td)&gt;)/g,'&lt;');
      continue;
    }
    const name=part.slice(part[1]==='/'?2:1,-1);
    if(part[1]==='/'){
      if(top!==name)return null;
      stack.pop();
      html+=part;
      if(name==='table')html+='</div>';
    }else{
      if(!children[top].includes(name))return null;
      if(name==='table')html+='<div class="word-table" tabindex="0" role="region" aria-label="Bảng dữ liệu">';
      stack.push(name);
      html+=part;
    }
  }
  return stack.length===1?html:null;
}
export function displayWord(text){
  if(!text.startsWith(marker))return escape(text);
  const value=text.slice(marker.length);
  return format(value)??escape(value);
}
export function encodeWord(text){
  return /(?:<|&lt;)\/?(?:sub|sup|table|tr|td|th)>/.test(text)||text.startsWith(marker)?marker+text:text;
}
export function encodeItem(item){
  const out={...item,prompt:encodeWord(item.prompt)};
  for(const key of ['statements','options'])if(item[key])out[key]=item[key].map(encodeWord);
  if(item.type==='essay')out.correct=encodeWord(item.correct);
  if(item.solution)out.solution=encodeWord(item.solution);
  return out;
}
