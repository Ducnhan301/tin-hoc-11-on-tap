// Lucian UX/UI Prompt #432 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#432
function setupAcruxPhoto(onChange) {
  const panel = $('acruxUpload'), add = $('acruxAdd');
  const zone = panel.querySelector('.u432-dz'), file = panel.querySelector('input');
  const preview = document.querySelector('.u452-preview');
  const accept = $('uploadAccept'), discard = $('uploadDiscard');
  const live = panel.querySelector('.u432-live'), ring = panel.querySelector('.pg');
  let task, prepared;

  function display(photo, busy) {
    add.disabled = busy || !!photo;
    preview.hidden = !photo;
    preview.querySelector('button').disabled = busy;
    preview.querySelector('span').textContent = photo?.name || '';
    const image = preview.querySelector('img');
    if (photo) image.src = photo.url;
    else image.removeAttribute('src');
  }
  function reset() {
    task?.abort();
    task = prepared = null;
    file.value = '';
    panel.classList.remove('is-drag','is-up','is-err','is-done');
    accept.disabled = discard.hidden = true;
    zone.removeAttribute('aria-disabled');
    panel.querySelector('.u432-nm').textContent = '';
    live.textContent = 'Ảnh sẽ được thu nhỏ trên thiết bị trước khi gửi.';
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
  async function choose(files) {
    if (task || prepared || !panel.open) return;
    const selected = [...files];
    if (!selected.length) return;
    reset();
    const fail = message => {
      reset();
      panel.classList.add('is-err');
      live.textContent = message;
      zone.focus();
    };
    if (selected.length !== 1) return fail('Mỗi lần chỉ đính kèm một ảnh.');
    const f = selected[0];
    if (!['image/jpeg','image/png'].includes(f.type)) return fail('Chỉ nhận ảnh JPG hoặc PNG.');
    if (f.size > 4*1024*1024) return fail('Ảnh vượt quá 4 MB. Hãy chọn ảnh nhỏ hơn.');
    task = new AbortController();
    const {signal} = task;
    zone.setAttribute('aria-disabled', 'true');
    discard.hidden = false;
    panel.querySelector('.u432-doc text').textContent = f.type === 'image/jpeg' ? 'JPG' : 'PNG';
    panel.querySelector('.u432-nm').textContent = f.name;
    panel.classList.add('is-up');
    try {
      const photo = await resize(f,signal,n => {
        if (signal.aborted) return;
        ring.style.strokeDashoffset = 289 * (1-n/100);
        live.textContent = 'Đang xử lý ảnh · ' + Math.round(n) + '%';
      });
      if (signal.aborted) return;
      prepared = photo;
      task = null;
      ring.style.strokeDashoffset = 0;
      panel.classList.add('is-done');
      live.textContent = 'Đã xử lý · ' + Math.ceil(photo.size/1024) + ' KB';
      accept.disabled = false;
      accept.focus();
    } catch {
      if (!signal.aborted) fail('Không xử lý được ảnh. Hãy chọn lại một ảnh JPG hoặc PNG hợp lệ.');
    }
  }

  add.onclick = () => { reset(); panel.showModal(); zone.focus(); };
  preview.querySelector('button').onclick = () => { onChange(null); $('acruxInput').focus(); };
  $('uploadClose').onclick = () => panel.close();
  panel.onclose = reset;
  discard.onclick = () => { reset(); zone.focus(); };
  accept.onclick = () => {
    if (!prepared) return;
    onChange(prepared);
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
  return { display };
}
