/* A tiny step-based slide engine.
 *  ← → / Space / PageUp PageDown / click : step       Home End : first / last
 *  N : notes overlay   P : presenter window   O : overview   F : fullscreen   R : reset timer
 *  #12.3 in the URL = slide 12, step 3
 *
 *  Markup:
 *   <section class="slide" data-sec="2" data-min="1.5" id="...">      planned minutes for the timer
 *     <div data-step="1" data-fx="up|fade|pop|left|right|wipe|none">   shown from step 1
 *     <div data-step="1" data-out="3">                                 shown at 1, hidden from 3
 *     <pre class="code" data-hl="1:3-5|2:7,9|3:">                      line highlight per step
 *     <span data-count="183" data-step="2">                            number counts up
 *     <div class="bar" data-w=".6" data-step="2">                      bar grows to 60 %
 *   Fx.register('slide-id', { init(slide){}, set(step, {instant, dir}){} }) for custom animation.
 */
(() => {
  const SECTIONS = window.DECK_SECTIONS || [];
  const stage = document.getElementById('stage');
  const slides = [...document.querySelectorAll('.slide')];
  const params = new URLSearchParams(location.search);
  const presenter = params.has('presenter');
  const channel = 'BroadcastChannel' in window ? new BroadcastChannel('compose-talk-deck') : null;

  const hooks = {};
  window.Fx = { register: (id, h) => { hooks[id] = h; } };

  let idx = 0, step = 0, started = null;

  /* ---------- Kotlin highlighter ---------- */
  const KW = /\b(fun|val|var|class|data|object|if|else|when|return|private|internal|public|override|interface|import|package|true|false|null|for|in|is|repeat|enum|const|sealed|by|remember|static|boolean)\b/;
  function highlight(src) {
    const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*")|(@[A-Za-z_]+)|(\b0b[01_]+\b|\b0x[0-9A-Fa-f_]+L?\b|\b\d+(?:\.\d+)?[fLdms]?\b)|(\$?[A-Za-z_][A-Za-z0-9_$]*)|([=!<>]=?|&&|\|\||->|\+=|[+\-*/%?:])/g;
    let out = '', last = 0, m;
    const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    while ((m = re.exec(src))) {
      out += esc(src.slice(last, m.index));
      const [t, com, str, ann, num, id, op] = m;
      if (com) out += `<span class="tk-com">${esc(t)}</span>`;
      else if (str) out += `<span class="tk-str">${esc(t)}</span>`;
      else if (ann) out += `<span class="tk-ann">${esc(t)}</span>`;
      else if (num) out += `<span class="tk-num">${esc(t)}</span>`;
      else if (id) {
        if (KW.test(t) && t.match(KW)[0] === t) out += `<span class="tk-kw">${t}</span>`;
        else if (/^[A-Z]/.test(t)) out += `<span class="tk-ty">${t}</span>`;
        else if (src[re.lastIndex] === '(') out += `<span class="tk-fn">${t}</span>`;
        else out += esc(t);
      } else if (op) out += `<span class="tk-op">${esc(t)}</span>`;
      last = re.lastIndex;
    }
    return out + esc(src.slice(last));
  }
  document.querySelectorAll('pre.code').forEach(pre => {
    const raw = pre.textContent.replace(/^\n/, '').replace(/\s+$/, '');
    const lines = (pre.dataset.raw === 'html' ? pre.innerHTML.replace(/^\n/, '').replace(/\s+$/, '') : highlight(raw)).split('\n');
    const bar = pre.dataset.title ? `<div class="bar"><i></i><i></i><i></i><span>${pre.dataset.title}</span></div>` : '';
    pre.innerHTML = bar + lines.map(l => `<span class="ln">${l || ' '}</span>`).join('');
  });

  /* ---------- Steps (computed at boot, after fx.js may add data-steps) ---------- */
  slides.forEach((s, i) => { if (!s.id) s.id = 's' + (i + 1); });
  const computeSteps = () => slides.forEach((s, i) => {
    let max = +(s.dataset.steps || 0);
    s.querySelectorAll('[data-step],[data-out]').forEach(e => {
      max = Math.max(max, +(e.dataset.step || 0), +(e.dataset.out || 0));
    });
    s.querySelectorAll('pre.code[data-hl]').forEach(pre => {
      pre.dataset.hl.split('|').forEach(p => { max = Math.max(max, +p.split(':')[0]); });
    });
    s._steps = max;
    s._i = i;
    if (!s.id) s.id = 's' + (i + 1);
  });

  const FX = {
    up: { from: { autoAlpha: 0, y: 36 }, to: { autoAlpha: 1, y: 0 } },
    fade: { from: { autoAlpha: 0 }, to: { autoAlpha: 1 } },
    pop: { from: { autoAlpha: 0, scale: .82 }, to: { autoAlpha: 1, scale: 1, ease: 'back.out(1.8)' } },
    left: { from: { autoAlpha: 0, x: -60 }, to: { autoAlpha: 1, x: 0 } },
    right: { from: { autoAlpha: 0, x: 60 }, to: { autoAlpha: 1, x: 0 } },
    wipe: { from: { autoAlpha: 1, clipPath: 'inset(0 100% 0 0)' }, to: { autoAlpha: 1, clipPath: 'inset(0 0% 0 0)', ease: 'power2.inOut', duration: .8 } },
    none: { from: { autoAlpha: 0 }, to: { autoAlpha: 1, duration: 0 } },
  };

  function lineSet(spec) {
    const set = new Set();
    spec.split(',').filter(Boolean).forEach(r => {
      const [a, b] = r.split('-').map(Number);
      for (let x = a; x <= (b || a); x++) set.add(x);
    });
    return set;
  }

  function applyStep(s, k, instant, dir) {
    s.querySelectorAll('[data-step],[data-out]').forEach(e => {
      const st = +(e.dataset.step || 0), out = +(e.dataset.out || 1e9);
      const visible = k >= st && k < out;
      const fx = FX[e.dataset.fx || 'up'];
      const was = e._vis;
      if (was === visible && !instant) return;
      e._vis = visible;
      gsap.killTweensOf(e);
      if (instant) {
        gsap.set(e, visible ? { ...fx.to, ease: undefined, duration: undefined } : fx.from);
        if (e.dataset.count) e.textContent = visible ? fmtCount(e) : '0';
        if (e.classList.contains('bar')) gsap.set(e, { width: visible ? (+e.dataset.w * 100) + '%' : 0 });
      } else if (visible) {
        const delay = +(e.dataset.delay || 0);
        gsap.fromTo(e, fx.from, { duration: .6, ease: 'power3.out', ...fx.to, delay });
        if (e.dataset.count) countUp(e, delay);
        if (e.classList.contains('bar')) gsap.fromTo(e, { width: 0 }, { width: (+e.dataset.w * 100) + '%', duration: 1.1, ease: 'power3.out', delay });
      } else {
        gsap.to(e, { ...fx.from, duration: .35, ease: 'power2.in' });
      }
    });
    s.querySelectorAll('pre.code[data-hl]').forEach(pre => {
      const map = {};
      pre.dataset.hl.split('|').forEach(p => { const [st, spec] = p.split(':'); map[+st] = spec; });
      let spec = null;
      Object.keys(map).map(Number).sort((a, b) => a - b).forEach(st => { if (k >= st) spec = map[st]; });
      const lines = [...pre.querySelectorAll('.ln')];
      if (spec === null || spec === '') { pre.classList.remove('dim'); lines.forEach(l => l.classList.remove('hl')); return; }
      const set = lineSet(spec);
      pre.classList.add('dim');
      lines.forEach((l, i) => l.classList.toggle('hl', set.has(i + 1)));
    });
    const h = hooks[s.id];
    if (h && h.set) h.set(k, { instant, dir });
  }

  function fmtCount(e) {
    const v = +e.dataset.count, d = +(e.dataset.dec || 0);
    return v.toFixed(d) + (e.dataset.suffix || '');
  }
  function countUp(e, delay) {
    const o = { v: +(e.dataset.from || 0) }, d = +(e.dataset.dec || 0);
    gsap.to(o, {
      v: +e.dataset.count, duration: 1.2, delay, ease: 'power2.out',
      onUpdate: () => { e.textContent = o.v.toFixed(d) + (e.dataset.suffix || ''); },
    });
  }

  /* ---------- Navigation ---------- */
  function render(newIdx, newStep, opts = {}) {
    const prev = slides[idx];
    const next = slides[newIdx];
    const changed = prev !== next || opts.force;
    if (changed) {
      if (prev && prev !== next) {
        prev.querySelectorAll('video').forEach(v => v.pause());
        gsap.to(prev, { autoAlpha: 0, duration: .35, onComplete: () => prev.classList.remove('active') });
      }
      next.classList.add('active');
      const h = hooks[next.id];
      if (h && h.init && !next._inited) { h.init(next); next._inited = true; }
      applyStep(next, newStep, true, 0);
      gsap.fromTo(next, { autoAlpha: 0, y: prev === next ? 0 : 18 }, { autoAlpha: 1, y: 0, duration: .5, ease: 'power2.out', delay: prev && prev !== next ? .12 : 0 });
      next.querySelectorAll('video').forEach(v => { v.currentTime = 0; v.play().catch(() => {}); });
    } else {
      applyStep(next, newStep, opts.instant, newStep > step ? 1 : -1);
    }
    idx = newIdx; step = newStep;
    chrome();
    if (!opts.remote && channel) channel.postMessage({ idx, step });
    history.replaceState(null, '', `${location.pathname}${location.search}#${idx + 1}.${step}`);
  }

  function nextStep() {
    if (!started) started = Date.now();
    const s = slides[idx];
    if (step < s._steps) render(idx, step + 1);
    else if (idx < slides.length - 1) render(idx + 1, 0);
  }
  function prevStep() {
    const s = slides[idx];
    if (step > 0) render(idx, step - 1, { instant: true });
    else if (idx > 0) render(idx - 1, slides[idx - 1]._steps);
  }

  /* ---------- Chrome ---------- */
  const secEl = document.getElementById('chrome-section');
  const railEl = document.getElementById('chrome-rail');
  const pageEl = document.getElementById('chrome-page');
  const progEl = document.getElementById('progress');
  railEl.innerHTML = SECTIONS.map(() => '<i></i>').join('');
  function chrome() {
    const s = slides[idx];
    const sec = +(s.dataset.sec ?? -1);
    const meta = SECTIONS[sec];
    stage.classList.toggle('no-chrome', s.dataset.chrome === 'off' || !meta);
    if (meta) secEl.innerHTML = `<span class="num">${meta.num}</span><span class="name">${meta.name}</span>`;
    [...railEl.children].forEach((r, i) => { r.className = i === sec ? 'on' : i < sec ? 'done' : ''; });
    pageEl.textContent = `${idx + 1} / ${slides.length}`;
    progEl.style.width = ((idx + (s._steps ? step / (s._steps + 1) : 0)) / (slides.length - 1) * 100) + '%';
    const notes = s.querySelector('aside.notes');
    const txt = notes ? notes.innerText.trim().replace(/\n\s+/g, '\n') : '';
    document.getElementById('notes-overlay').textContent = txt;
    if (presenter) {
      document.querySelector('#presenter .pnotes').textContent = txt || '（本页无备注）';
      const nx = slides[idx + 1];
      document.querySelector('#presenter .next').textContent = nx ? `下一页：${nx.dataset.title || nx.querySelector('h1,h2')?.textContent || ''}` : '最后一页';
      document.getElementById('presenter-below').textContent = `第 ${idx + 1} 页 · 步骤 ${step}/${s._steps}`;
    }
  }

  /* ---------- Timer (presenter) ---------- */
  const planned = slides.map(s => +(s.dataset.min || 0));
  function tick() {
    if (!presenter) return;
    const el = document.querySelector('#presenter .clock');
    const elapsed = started ? (Date.now() - started) / 1000 : 0;
    const mm = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const plannedHere = planned.slice(0, idx).reduce((a, b) => a + b, 0) * 60;
    const total = planned.reduce((a, b) => a + b, 0) * 60;
    const diff = elapsed - plannedHere;
    if (!started) {
      el.innerHTML = `0:00 <small>/ 计划 ${mm(total)} · 按 → 开始计时</small>`;
      document.querySelector('#presenter .budget').textContent = `本页计划 ${planned[idx]} 分钟`;
      return;
    }
    el.innerHTML = `${mm(elapsed)} <small>/ 计划 ${mm(total)}</small> <small>${new Date().toLocaleTimeString().slice(0, 5)}</small>`;
    document.querySelector('#presenter .budget').innerHTML =
      `本页计划 ${planned[idx]} 分钟 · 到本页应用时 ${mm(plannedHere)} · <b class="${diff > 30 ? 'late' : 'ok'}">${diff >= 0 ? '慢' : '快'} ${mm(Math.abs(diff))}</b>`;
  }
  setInterval(tick, 500);

  /* ---------- Scale ---------- */
  function fit() {
    const vp = document.getElementById('viewport');
    const w = vp.clientWidth, h = vp.clientHeight;
    const k = Math.min(w / 1920, h / 1080);
    stage.style.transform = `translate(${(w - 1920 * k) / 2}px, ${(h - 1080 * k) / 2}px) scale(${k})`;
  }
  window.addEventListener('resize', fit);

  /* ---------- Input ---------- */
  document.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(k)) { e.preventDefault(); nextStep(); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); prevStep(); }
    else if (k === 'Home') render(0, 0);
    else if (k === 'End') render(slides.length - 1, 0);
    else if (k === 'n' || k === 'N') document.body.classList.toggle('show-notes');
    else if (k === 'p' || k === 'P') window.open(location.pathname + '?presenter' + location.hash, 'presenter', 'width=1600,height=900');
    else if (k === 'f' || k === 'F') (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
    else if (k === 'r' || k === 'R') { started = Date.now(); if (channel) channel.postMessage({ reset: true }); }
    else if (k === 'o' || k === 'O') toggleOverview();
    else if (k === 'Escape') document.getElementById('overview').classList.remove('on');
  });
  stage.addEventListener('click', e => { if (!e.target.closest('a,video,button')) nextStep(); });

  if (channel) channel.onmessage = ({ data }) => {
    if (data.reset) { started = Date.now(); return; }
    if (!started) started = Date.now();
    if (data.idx !== idx) render(data.idx, data.step, { remote: true });
    else if (data.step !== step) render(data.idx, data.step, { remote: true, instant: data.step < step });
  };

  function toggleOverview() {
    const ov = document.getElementById('overview');
    if (ov.classList.toggle('on')) {
      ov.innerHTML = slides.map((s, i) => {
        const sec = SECTIONS[+(s.dataset.sec ?? -1)];
        const t = s.dataset.title || s.querySelector('h1,h2')?.textContent || s.id;
        return `<div class="ov ${i === idx ? 'cur' : ''}" data-i="${i}"><b>${i + 1} · ${sec ? sec.name : ''} · ${s.dataset.min || 0}′</b>${t}</div>`;
      }).join('');
      ov.querySelectorAll('.ov').forEach(o => o.onclick = () => { ov.classList.remove('on'); render(+o.dataset.i, 0); });
    }
  }

  /* ---------- Boot (after fx.js has registered its hooks) ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    computeSteps();
    if (presenter) document.body.classList.add('presenter');
    slides.forEach(s => gsap.set(s, { autoAlpha: 0 }));
    fit();
    const m = location.hash.match(/#(\d+)(?:\.(\d+))?/);
    const startIdx = m ? Math.min(slides.length - 1, Math.max(0, +m[1] - 1)) : 0;
    const startStep = m && m[2] ? Math.min(+m[2], slides[startIdx]._steps) : 0;
    idx = startIdx;
    render(startIdx, startStep, { force: true });
    document.fonts && document.fonts.ready.then(fit);
  });
})();
