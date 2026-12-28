// Lucian UX/UI Prompt #432 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#432
function setupAcruxPhoto(onChange) {
  const panel = $('acruxUpload'), add = $('acruxAdd');
  const zone = panel.querySelector('.u432-dz'), file = panel.querySelector('input');
  const preview = document.querySelector('.u452-preview');
  const accept = $('uploadAccept'), discard = $('uploadDiscard');
  const live = panel.querySelector('.u432-live'), ring = panel.querySelector('.pg');
  let task, prepared;

  let current = [];
  const list = preview.querySelector('ul');
  function count(items) {
    const photos = items.filter(item=>item.url).length;
    return { photos, docs: items.length-photos };
  }
  function summary(items) {
    const { photos, docs } = count(items);
    return [photos && photos+' ảnh', docs && docs+' tệp'].filter(Boolean).join(' · ');
  }
  function pack(items=[]) {
    const photos = items.filter(item=>item.url).map(item=>item.url);
    const documents = items.filter(item=>!item.url).map(({type,text,pictures})=>({type,text,pictures}));
    if (photos.length === 1 && !documents.length) return {photo:photos[0]};
    return {...(photos.length ? {photos} : {}), ...(documents.length ? {documents} : {})};
  }
  const inspect = $('acruxInspect'), content = $('inspectContent');
  $('inspectClose').onclick = () => inspect.close();
  inspect.onclose = () => { content.replaceChildren(); $('inspectTitle').textContent = ''; };
  function showItem(item) {
    $('inspectTitle').textContent = item.name;
    content.textContent = item.text || '';
    const urls = item.url ? [item.url] : item.pictures;
    urls.forEach((url,i)=>{
      const image = document.createElement('img');
      image.alt = 'Hình '+(i+1);
      image.src = url;
      content.append(image);
    });
    inspect.showModal();
    content.scrollTop = 0;
  }
  function display(items=[], busy) {
    const {photos,docs} = count(items);
    add.disabled = busy || (photos === 10 && docs === 3);
    preview.hidden = !items.length;
    preview.querySelector('strong').textContent = photos+'/10 ảnh · '+docs+'/3 tệp';
    if (items !== current) {
      current = items;
      const rows = items.map((item,index)=>{
        const row = document.createElement('li');
        const icon = document.createElement(item.url?'img':'b');
        if (item.url) { icon.alt=''; icon.src=item.url; }
        else icon.textContent = item.type.toUpperCase();
        const details = document.createElement('div');
        const name = document.createElement('span');
        name.textContent = name.title = item.name;
        const info = document.createElement('small');
        info.textContent = item.url ? Math.ceil(item.size/1024)+' KB' :
          item.text.length.toLocaleString('vi-VN')+' ký tự'+(item.pictures.length?' · '+item.pictures.length+' hình':'');
        details.append(name,info);
        const remove = document.createElement('button');
        remove.className = 'u452-remove';
        remove.type = 'button';
        remove.textContent = '×';
        remove.setAttribute('aria-label','Bỏ '+item.name);
        remove.onclick = () => {
          onChange(items.filter((_,i)=>i!==index));
          (list.children[Math.min(index,current.length-1)]?.querySelector('.u452-remove') || $('acruxInput')).focus();
        };
        const view = document.createElement('button');
        view.type = 'button';
        view.className = 'u452-view';
        view.setAttribute('aria-label','Xem '+item.name);
        view.setAttribute('aria-haspopup','dialog');
        view.append(icon,details);
        view.onclick = () => showItem(item);
        row.append(view,remove);
        return row;
      });
      list.replaceChildren(...rows);
    }
    for (const button of list.querySelectorAll('button')) button.disabled = busy;
  }
  function reset() {
    task?.abort();
    task = prepared = null;
    file.value = '';
    panel.classList.remove('is-drag','is-up','is-err','is-done');
    accept.disabled = discard.hidden = true;
    zone.removeAttribute('aria-disabled');
    panel.querySelector('.u432-nm').textContent = '';
    const {photos,docs} = count(current);
    live.textContent = 'Còn '+(10-photos)+' ảnh và '+(3-docs)+' tệp. Tối đa 60.000 ký tự và 6 hình trong tài liệu. Chỉ gửi nội dung cho AI khi bạn bấm Gửi.';
    ring.style.strokeDashoffset = 289;
  }

  function read(file, mode, signal, onprogress) {
    signal.throwIfAborted();
    return new Promise((resolve,reject) => {
      const reader = new FileReader();
      const cancel = () => reader.abort();
      signal.addEventListener('abort', cancel, { once: true });
      reader.onloadend = () => signal.removeEventListener('abort', cancel);
      reader.onprogress = event => { if (event.lengthComputable) onprogress(event.loaded / event.total); };
      reader.onload = () => resolve(reader.result);
      reader.onerror = reader.onabort = () => reject(new Error('Không đọc được ảnh.'));
      reader[mode](file);
    });
  }

  async function resize(file, signal, progress) {
    const bytes = new Uint8Array(await read(file, 'readAsArrayBuffer', signal, part => progress(part * 25)));
    const header = file.type === 'image/png' ? [137,80,78,71,13,10,26,10] : [255,216,255];
    if (header.some((byte,i) => bytes[i] !== byte)) throw new Error('Ảnh không đúng định dạng JPG hoặc PNG.');
    signal.throwIfAborted();
    progress(28);
    const image = new Image();
    const src = URL.createObjectURL(file);
    try {
      image.src = src;
      await image.decode();
      signal.throwIfAborted();
      progress(48);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { alpha: false });
      // Vẽ lại để bỏ EXIF, tên tệp và các dữ liệu phụ. Giữ tỉ lệ hai cạnh.
      for (const [edge,quality] of [[1600,.86],[1400,.78],[1152,.7],[900,.65],[720,.6]]) {
        const scale = Math.min(1,edge/Math.max(image.naturalWidth,image.naturalHeight));
        canvas.width = Math.max(1,Math.round(image.naturalWidth*scale));
        canvas.height = Math.max(1,Math.round(image.naturalHeight*scale));
        ctx.fillStyle = '#fff';
        ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(image,0,0,canvas.width,canvas.height);
        progress(65);
        const blob = await new Promise(resolve => canvas.toBlob(resolve,'image/jpeg',quality));
        signal.throwIfAborted();
        if (!blob || blob.size > 320*1024) continue;
        progress(86);
        const url = await read(blob,'readAsDataURL',signal,part => progress(86 + part*13));
        return { url, name: file.name, size: blob.size };
      }
      throw new Error('Ảnh quá lớn sau khi nén. Hãy thử ảnh khác.');
    } finally { URL.revokeObjectURL(src); }
  }
  function kind(f) {
    const ext = f.name.split('.').pop().toLowerCase();
    if (['jpg','jpeg','png'].includes(ext) || ['image/jpeg','image/png'].includes(f.type)) return 'photo';
    if (['docx','pdf','txt'].includes(ext)) return ext;
    if (ext === 'doc') throw new Error('Hãy lưu Word dạng DOCX trước khi chọn.');
    throw new Error('Chỉ nhận JPG, PNG, PDF, DOCX hoặc TXT.');
  }
  async function choose(files) {
    if (task || prepared || !panel.open) return;
    const selected = [...files];
    if (!selected.length) return;
    reset();
    let name = '';
    task = new AbortController();
    const {signal} = task;
    try {
      const {photos,docs} = count(current);
      const types = selected.map(kind);
      const n = types.filter(type=>type==='photo').length;
      if (n+photos > 10 || selected.length-n+docs > 3)
        throw new Error('Mỗi tin nhận tối đa 10 ảnh và 3 tệp. Bạn có thể thêm '+(10-photos)+' ảnh và '+(3-docs)+' tệp.');
      for (const [i,f] of selected.entries()) {
        const limit = types[i] === 'photo' ? 4 : 10;
        name = f.name;
        if (!f.size) throw new Error('Tệp trống.');
        if (f.size > limit*1024*1024) throw new Error('Vượt quá '+limit+' MB.');
      }
      const budget = {chars:60000, pictures:6};
      function use(item) {
        budget.chars -= item.text?.length || 0;
        budget.pictures -= item.pictures?.length || 0;
      }
      current.forEach(use);
      zone.setAttribute('aria-disabled','true');
      discard.hidden = false;
      panel.classList.add('is-up');
      const next = [];
      for (const [i,f] of selected.entries()) {
        signal.throwIfAborted();
        name = f.name;
        const type = types[i];
        panel.querySelector('.u432-doc text').textContent = type === 'photo' ? 'ẢNH' : type.toUpperCase();
        panel.querySelector('.u432-nm').textContent = name;
        const progress = part => {
          if (signal.aborted) return;
          const ratio = (i+part/100)/selected.length;
          ring.style.strokeDashoffset = 289*(1-ratio);
          live.textContent = 'Đang xử lý '+(i+1)+'/'+selected.length+' · '+Math.floor(100*ratio)+'%';
        };
        progress(0);
        let item;
        if (type === 'photo') {
          const src = f.type ? f : new File([f],name,{type:/\.png$/i.test(name)?'image/png':'image/jpeg'});
          if (!['image/jpeg','image/png'].includes(src.type)) throw new Error('Cần ảnh JPG hoặc PNG.');
          item = await resize(src,signal,progress);
        } else {
          const { extract } = await import('./acrux-doc.js');
          item = await extract(f,type,budget,signal,resize,progress);
        }
        signal.throwIfAborted();
        use(item);
        next.push(item);
      }
      prepared = next;
      task = null;
      panel.querySelector('.u432-nm').textContent = summary(next);
      ring.style.strokeDashoffset = 0;
      panel.classList.add('is-done');
      live.textContent = 'Đã xử lý '+next.length+' mục trên thiết bị. Bạn có thể bỏ từng mục trước khi gửi.';
      accept.disabled = false;
      accept.focus();
    } catch (error) {
      if (signal.aborted) return;
      reset();
      panel.classList.add('is-err');
      live.textContent = (name?name+' · ':'') + (error.name === 'Error' ? error.message : 'Không đọc được tệp. Hãy kiểm tra định dạng và thử lại.');
      zone.focus();
    }
  }

  add.onclick = () => { reset(); panel.showModal(); zone.focus(); };
  $('uploadClose').onclick = () => panel.close();
  panel.onclose = () => { if (!panel.open) reset(); };
  discard.onclick = () => { reset(); zone.focus(); };
  accept.onclick = () => {
    if (!prepared) return;
    onChange(current.concat(prepared));
    panel.close();
    $('acruxInput').focus();
  };
  file.onchange = () => choose(file.files);
  zone.onclick = event => { if (!prepared && !task && event.target !== file) file.click(); };
  zone.onkeydown = event => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); zone.click(); }
  };
  panel.ondragover = event => {
    event.preventDefault();
    panel.classList.toggle('is-drag', !task && !prepared && zone.contains(event.target));
  };
  panel.ondragleave = event => {
    if (!zone.contains(event.relatedTarget)) panel.classList.remove('is-drag');
  };
  panel.ondrop = event => {
    event.preventDefault();
    panel.classList.remove('is-drag');
    if (zone.contains(event.target)) choose(event.dataTransfer.files);
  };
  $('acruxInput').addEventListener('paste',event=>{
    const files = event.clipboardData?.files;
    if (!files?.length || add.disabled) return;
    event.preventDefault();
    add.click();
    choose(files);
  });
  return { display, pack, summary };
}
