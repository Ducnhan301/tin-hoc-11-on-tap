// Local extraction only. Never insert source markup into the page or follow file links.
const MB = 1024 * 1024;
class FileIssue extends Error {}
function reject(message) { throw new FileIssue(message); }
const decode = bytes => new TextDecoder('utf-8', {fatal:true}).decode(bytes);

async function readWord(file, signal, append, addImage, progress) {
  const {ZipReader,BlobReader,Uint8ArrayWriter} = await import('./vendor/zipjs-2.30.0/index.min.js');
  const archive = new ZipReader(new BlobReader(file), { useWebWorkers:false });
  const entries = new Map();
  async function bytes(path, max) {
    const entry = entries.get(path);
    if (!entry || entry.encrypted || entry.directory || entry.uncompressedSize > max)
      reject('Thành phần Word bị thiếu, có mật khẩu hoặc quá lớn.');
    signal.throwIfAborted();
    return entry.getData(new Uint8ArrayWriter(), {signal,checkSignature:true,useWebWorkers:false});
  }
  async function xml(path, max) {
    const source = decode(await bytes(path, max));
    if (/<!DOCTYPE|<!ENTITY/i.test(source)) reject('Cấu trúc XML của Word không được hỗ trợ.');
    const doc = new DOMParser().parseFromString(source, 'application/xml');
    if (doc.querySelector('parsererror')) reject('Không đọc được XML trong tệp Word.');
    return doc;
  }
  try {
    for await (const entry of archive.getEntriesGenerator({signal})) {
      if (entries.size >= 1000 || entries.has(entry.filename)) reject('Cấu trúc Word quá phức tạp.');
      if (/vbaProject\.bin$/i.test(entry.filename)) reject('Hãy lưu Word thành DOCX không có macro.');
      entries.set(entry.filename,entry);
    }
    const doc = await xml('word/document.xml',4*MB);
    if (doc.documentElement.localName !== 'document') reject('Hãy chọn tệp Word DOCX hợp lệ.');
    const links = new Map();
    if (entries.has('word/_rels/document.xml.rels')) {
      const rels = await xml('word/_rels/document.xml.rels',512*1024);
      for (const rel of rels.documentElement.children) {
        const target = rel.getAttribute('Target');
        if (rel.getAttribute('TargetMode') !== 'External' && /^media\/[^/\\]+[.](png|jpe?g)$/i.test(target))
          links.set(rel.getAttribute('Id'),'word/'+target);
      }
    }
    progress(35);
    const nodes = doc.getElementsByTagName('*');
    if (nodes.length > 120000) reject('Word quá phức tạp. Hãy tách thành tệp nhỏ hơn.');
    const used = new Map();
    const walker = doc.createTreeWalker(doc,NodeFilter.SHOW_ELEMENT);
    for (let el = walker.nextNode(); el; el = walker.nextNode()) {
      const tag = el.localName;
      if (tag === 't') append(el.textContent);
      else if (tag === 'tab' || tag === 'tc') append('\t');
      else if (['p','br','cr','tr'].includes(tag)) append('\n');
      else if (tag === 'blip' || tag === 'imagedata') {
        const rel = [...el.attributes].find(a=>a.localName === (tag === 'blip'?'embed':'id'));
        const path = links.get(rel?.value);
        if (!path) reject('Word có hình liên kết ngoài hoặc định dạng khác JPG/PNG. Hãy xuất PDF.');
        if (!used.has(path)) {
          const data = await bytes(path,4*MB);
          const type = /\.png$/i.test(path)?'image/png':'image/jpeg';
          used.set(path,await addImage(new Blob([data],{type})));
        }
        append(' [Hình '+used.get(path)+'] ');
      }
    }
  } finally { await archive.close(); }
}

async function readPdf(file,signal,append,addImage,progress) {
  const pdf = await import('./vendor/pdfjs-6.5.438/pdf.min.mjs');
  pdf.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdfjs-6.5.438/pdf.worker.min.mjs',import.meta.url).href;
  const buffer = new Uint8Array(await file.arrayBuffer());
  signal.throwIfAborted();
  if (!new TextDecoder().decode(buffer.subarray(0,1024)).includes('%PDF-')) reject('Đây không phải tệp PDF.');
  const load = pdf.getDocument({data:buffer,enableXfa:false,isEvalSupported:false,verbosity:0,
    useSystemFonts:true,stopAtErrors:true,wasmUrl:new URL('./vendor/pdfjs-6.5.438/wasm/',import.meta.url).href});
  const stop = () => load.destroy().catch(()=>{});
  signal.addEventListener('abort',stop,{once:true});
  try {
    const doc = await load.promise;
    if (doc.numPages > 60) reject('PDF vượt 60 trang. Hãy tách phần cần hỏi.');
    for (let i=1; i<=doc.numPages; i++) {
      signal.throwIfAborted();
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const text = content.items.map(it=>it.str ? it.str+(it.hasEOL?'\n':' '):'').join('').trim();
      const ops = await page.getOperatorList();
      const bitmap = ops.fnArray.some(op=>op===pdf.OPS.paintImageXObject || op===pdf.OPS.paintInlineImageXObject);
      if (text || bitmap || ops.fnArray.length) {
        append('\n[Trang '+i+']\n'+text);
        if (bitmap || !text) {
          const base = page.getViewport({scale:1});
          const viewport = page.getViewport({scale:1550/Math.max(base.width,base.height)});
          const canvas = document.createElement('canvas');
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          await page.render({canvas,viewport,annotationMode:pdf.AnnotationMode.DISABLE}).promise;
          const blob = await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.9));
          canvas.width = canvas.height = 1;
          if (!blob) reject('Không chuyển được trang PDF thành ảnh.');
          append(' [Hình '+await addImage(blob)+']');
        }
      }
      page.cleanup();
      progress(5+93*i/doc.numPages);
    }
  } finally {
    signal.removeEventListener('abort',stop);
    if (!signal.aborted) await load.destroy();
  }
}

export async function extract(file,type,budget,signal,resize,progress) {
  const pictures = [];
  let text = '';
  function append(value) {
    text += value;
    if (text.length > budget.chars) reject('Tổng nội dung vượt 60.000 ký tự. Hãy tách tài liệu.');
  }
  async function addImage(blob) {
    if (pictures.length >= budget.pictures) reject('Chỉ nhận tối đa 6 hình Word hoặc trang PDF có hình trong một tin. Hãy tách tài liệu.');
    pictures.push((await resize(blob,signal,()=>{})).url);
    return pictures.length;
  }
  try {
    signal.throwIfAborted();
    if (type === 'pdf') await readPdf(file,signal,append,addImage,progress);
    else if (type === 'docx') await readWord(file,signal,append,addImage,progress);
    else {
      if (file.size>240004) reject('TXT quá dài. Hãy tách phần cần hỏi.');
      append(decode(await file.arrayBuffer()));
    }
    signal.throwIfAborted();
    text = text.trim();
    if (/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(text)) reject('Nội dung không hợp lệ. Hãy dùng văn bản UTF-8.');
    if (!pictures.length && !text) reject('Tài liệu trống hoặc không có nội dung đọc được.');
    return {type,text,pictures,name:file.name};
  } catch (error) {
    if (error instanceof FileIssue || signal.aborted) throw error;
    if (error.name === 'PasswordException') reject('PDF có mật khẩu. Hãy chọn bản không khóa.');
    reject('Không đọc được '+type.toUpperCase()+'. Hãy kiểm tra tệp'+(type==='txt'?' và mã hóa UTF-8.':'.'));
  }
}
