// Bộ C. Chỉ khởi tạo Web Audio sau thao tác của người học.
window.createDayAudio = function (button) {
  'use strict';
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!AudioEngine) {
    button.hidden = true;
    return;
  }
  const preference = 'on-tap-11.day-muted';
  const files = new Map(), clips = new Map();
  let muted = false, engine, voice, generation = 0;
  try { muted = localStorage.getItem(preference) === '1'; } catch {}
  function render() {
    button.setAttribute('aria-pressed', String(!muted));
    button.title = muted ? 'Bật âm thanh chuỗi ngày' : 'Tắt âm thanh chuỗi ngày';
  }
  function stop() {
    generation++;
    if (!voice) return;
    const {level, node} = voice;
    const now = engine.currentTime;
    level.gain.setTargetAtTime(0,now,.002);
    node.stop(now+.012);
    voice = null;
  }
  function file(state) {
    if (!files.has(state)) {
      const task = fetch('weekly/day-'+state+'.mp3').then(response => {
        if (!response.ok) throw new Error('day_audio');
        return response.arrayBuffer();
      }).catch(() => {
        files.delete(state);
        return null;
      });
      files.set(state,task);
    }
    return files.get(state);
  }
  function preload() {
    if (!muted) for (const key of ['pending','complete','lost','restored']) file(key);
  }
  function clip(state) {
    if (!clips.has(state)) {
      const task = file(state).then(bytes => {
        if (!bytes) throw new Error('day_audio');
        return engine.decodeAudioData(bytes);
      }).catch(() => {
        files.delete(state);
        clips.delete(state);
        return null;
      });
      clips.set(state,task);
    }
    return clips.get(state);
  }
  function unlock() {
    if (muted || button.closest('[hidden],[inert]')) return;
    try {
      if (!engine) {
        engine = new AudioEngine();
        for (const state of ['pending','complete','lost','restored']) clip(state);
      }
      if (engine.state !== 'running') engine.resume().catch(()=>{});
    } catch { /* Giữ chuyển động khi trình duyệt không cho phép âm thanh. */ }
  }
  async function play(state) {
    stop();
    if (muted || !engine || document.hidden) return;
    const id = generation;
    const started = performance.now();
    const buffer = await clip(state);
    if (!buffer || id !== generation || muted || document.hidden || engine.state !== 'running') return;
    // Trường hợp mạng chậm, bỏ qua phần đã qua để tiếng chạm đất vẫn khớp.
    const offset = (performance.now()-started)/1000;
    if (offset >= buffer.duration) return;
    const node = engine.createBufferSource(), level = engine.createGain();
    node.buffer = buffer;
    level.gain.value = .86;
    node.connect(level).connect(engine.destination);
    node.onended = () => {
      node.disconnect(); level.disconnect();
      if (voice?.node === node) voice = null;
    };
    voice = {node,level};
    node.start(0,offset);
  }
  function toggle() {
    muted = !muted;
    if (muted) stop();
    else unlock();
    try { localStorage.setItem(preference, muted ? '1' : '0'); } catch {}
    render();
    return !muted;
  }
  render();
  document.addEventListener('click',unlock,true);
  document.addEventListener('keydown',unlock,true);
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) stop(); });
  window.addEventListener('pagehide',stop);
  return {play, stop, toggle, unlock, preload};
};
