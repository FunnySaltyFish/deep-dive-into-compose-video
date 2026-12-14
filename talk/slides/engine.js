/* Engine: builds every scene into the master timeline, then plays it step by step.
   A step plays a stretch of the timeline and stops. The talk plan (plan.js) picks which stretches of
   the video to show and in what order, and adds the deep dives that live after the video's end.

   Keys  →/Space/PageDown: next (or finish the running step)   ←/PageUp: back
         P: presenter window   O: outline   F: fullscreen   R: reset timer   B: blank   +/-: speed
         N: notes view (what this page is for + the script, under the slide)
*/
(function () {
  const { tl, TM, C, el, div, discrete, applyDiscrete, scenes, IR } = H;
  const TALK = window.TALK;
  const presenter = new URLSearchParams(location.search).has('presenter');
  const bc = 'BroadcastChannel' in window ? new BroadcastChannel('compose-talk') : null;

  // ---------- build scenes ----------
  const chs = TM.chapters;
  const chap = (id) => chs.find((c) => c.id === id);
  const ranges = { intro: [0, chs[0].t0] };
  chs.forEach((c) => { ranges[c.id] = [c.t0, c.end]; });
  for (const s of scenes) {
    const L = div(H.world, 'layer', 0, 0);
    const r = ranges[s.id];
    if (!r) throw new Error('no chapter for scene ' + s.id);
    s.build(L, { t0: r[0], t1: r[1], body: s.id === 'intro' ? 0 : chap(s.id).body });
    // hide exactly at the chapter boundary: the next step may start right there (its chapter card),
    // and a scene without its own fade-out (e.g. the opening map) would otherwise flash for a frame
    discrete(L, 'none', (v) => { L.style.display = v; }).at(r[0] - 0.05, 'block').at(r[1], 'none');
  }

  // ---------- chapter cards ----------
  const cards = document.getElementById('cards');
  const cardCfg = TALK.chapterCards || {};
  chs.forEach((c) => {
    if (c.body - c.t0 < 1 || cardCfg[c.id] === false) return; // talk sections without a card, or suppressed
    const num = typeof cardCfg[c.id] === 'string' ? cardCfg[c.id] : c.num;
    const card = div(cards, 'ccard' + (c.talk ? ' dive' : ''), 0, 0,
      `${c.talk ? '<div class="kick">深挖</div>' : ''}<div class="n">${num}</div><div class="t">${c.name}</div>`);
    const n = card.querySelector('.n'), t = card.querySelector('.t');
    tl.fromTo(card, { opacity: 0 }, { opacity: 1, duration: 0.3, ...IR }, c.t0);
    tl.fromTo(n, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'expo.out', ...IR }, c.t0);
    tl.fromTo(t, { y: 30, opacity: 0, letterSpacing: '0.3em' }, { y: 0, opacity: 1, letterSpacing: '0.06em', duration: 0.8, ease: 'expo.out', ...IR }, c.t0 + 0.12);
    tl.to(card, { opacity: 0, y: -30, duration: 0.45, ease: 'power2.in' }, c.body - 0.5);
  });

  // Hide any element whose earliest opacity tween is a delayed fromTo(0 -> ...) so it never flashes
  // at opacity: 1 while its parent fades in before its own entrance tween starts.
  {
    const firstOp = new Map();
    for (const tw of tl.getChildren(true, true, false)) {
      const hasOp = (tw.vars && 'opacity' in tw.vars) || (tw.vars?.startAt && 'opacity' in tw.vars.startAt);
      if (!hasOp) continue;
      const st = tw.startTime();
      for (const tgt of tw.targets()) {
        if (!(tgt instanceof Element)) continue;
        const prev = firstOp.get(tgt);
        if (!prev || st < prev.st) firstOp.set(tgt, { st, tw });
      }
    }
    for (const [tgt, { tw }] of firstOp) {
      if (tw.vars?.startAt?.opacity === 0) gsap.set(tgt, { opacity: 0 });
    }
  }

  // ---------- steps from the plan ----------
  const cueIdx = new Map(TM.cues.map((c, i) => [c.id, i]));
  const cue = (id) => { const c = TM.cues[cueIdx.get(id)]; if (!c) throw new Error('plan: no cue ' + id); return c; };
  // a chapter card directly before a cue belongs to the step that starts with that cue
  const startOf = (c) => {
    const ch = chs.find((h) => Math.abs(c.start - h.body) < 0.01);
    return ch && cardCfg[ch.id] !== false ? ch.t0 : c.start;
  };
  const steps = [];
  TALK.sections.forEach((sec, si) => {
    sec.items.forEach((it) => {
      const [a, b] = Array.isArray(it) ? it : [it, it];
      const ca = cue(a), cb = cue(b);
      const ids = TM.cues.slice(cueIdx.get(a), cueIdx.get(b) + 1);
      // a video stretch can carry its own script (notes.js TALK_SCRIPT); the video's narration stays as reference
      const script = (window.TALK_SCRIPT || {})[a];
      const narration = ids.map((c) => c.notes);
      steps.push({ sec: si, a, b, t0: startOf(ca), t1: cb.voiceEnd + 0.15, notes: script || narration, talk: ca.talk || !!script,
        orig: script && !ca.talk ? narration : null, point: (window.TALK_NOTES || {})[a] || '' });
    });
  });
  // planned speaking time per step: the video's lines are paraphrased, the talk's notes are spoken
  const vRate = TALK.videoRate || 1;
  const allTweens = tl.getChildren(true, true, false);
  steps.forEach((s) => {
    s.rate = s.talk ? 1 : vRate;
    s.sec_s = Math.max(s.notes.join('').length / (s.talk ? 4.3 : 5.2), (s.t1 - s.t0) / s.rate);
    // Precompute active animation spans inside [s.t0, s.t1] so playback automatically compresses
    // long narration dead-air gaps between consecutive auto-animations.
    const ch = chs.find((h) => Math.abs(s.t0 - h.t0) < 0.01 && h.body - h.t0 >= 1);
    s.cardEnd = ch ? ch.body : null;
    const raw = [];
    for (const tw of allTweens) {
      if (tw.repeat && tw.repeat() === -1) continue;
      const d = tw.duration();
      if (d > 5) continue;
      const a = tw.startTime(), b = tw.endTime();
      if (b <= s.t0 || a >= s.t1) continue;
      raw.push([Math.max(s.t0, a), Math.min(s.t1, d === 0 ? a + 0.04 : b)]);
    }
    for (const act of H.ACTS) {
      if (act.t >= s.t0 && act.t <= s.t1) raw.push([act.t, Math.min(s.t1, act.t + 0.85)]);
    }
    raw.sort((u, v) => u[0] - v[0]);
    const spans = [];
    for (const [a, b] of raw) {
      if (spans.length && a <= spans[spans.length - 1][1] + 0.05) {
        if (b > spans[spans.length - 1][1]) spans[spans.length - 1][1] = b;
      } else {
        spans.push([a, b]);
      }
    }
    s.spans = spans;
  });

  // ---------- HUD ----------
  const hud = document.getElementById('hud');
  const secEl = el('div', 'hsec', hud, '<span class="num"></span><span class="name"></span>');
  const rail = el('div', 'hrail', hud, '');
  const railItems = TALK.sections.filter((s) => s.rail).map((s) => {
    const r = el('div', 'ri' + (s.star ? ' star' : ''), rail, `<i></i><span>${s.rail}</span>`);
    r.sec = s; return r;
  });
  const prog = el('div', 'hprog', hud, '<i></i>');
  const total = steps.reduce((a, s) => a + s.sec_s, 0);
  let acc = 0;
  TALK.sections.forEach((sec, si) => {
    const first = steps.findIndex((s) => s.sec === si);
    if (first > 0) el('b', '', prog).style.left = (100 * steps.slice(0, first).reduce((a, s) => a + s.sec_s, 0)) / total + '%';
  });
  const pageEl = el('div', 'hpage', hud, '');
  pageEl.title = '点击输入页码跳转';
  const nav = document.getElementById('nav');
  const navInput = nav.querySelector('.pg');
  const navTot = nav.querySelector('.tot');
  navTot.textContent = `/ ${steps.length}`;
  function chrome(i) {
    const s = steps[i], sec = TALK.sections[s.sec];
    secEl.querySelector('.num').textContent = sec.num || '';
    secEl.querySelector('.name').textContent = sec.name;
    secEl.classList.toggle('star', !!sec.star);
    secEl.style.opacity = sec.hud === false ? 0 : 1;
    rail.style.opacity = sec.hud === false ? 0 : 1;
    prog.style.opacity = sec.hud === false ? 0 : 1;
    const cur = railItems.findIndex((r) => r.sec === sec);
    const curIdx = cur >= 0 ? cur : railItems.findIndex((r) => TALK.sections.indexOf(r.sec) > s.sec) - 1;
    railItems.forEach((r, j) => { r.className = 'ri' + (r.sec.star ? ' star' : '') + (j < curIdx ? ' done' : j === curIdx ? ' cur' : ''); });
    prog.querySelector('i').style.width = (100 * steps.slice(0, i + 1).reduce((a, x) => a + x.sec_s, 0)) / total + '%';
    pageEl.textContent = `${i + 1} / ${steps.length}`;
    if (document.activeElement !== navInput) navInput.value = String(i + 1);
  }

  // ---------- playback ----------
  let i = 0, now = 0, target = null, rate = 1, playing = false;
  let suppress = [];
  function seek(t) {
    now = t;
    applyDiscrete(t);
    tl.seek(t, false);
    if (suppress.length) {
      for (const s of suppress) if (t < s.until) s.el.style.opacity = '0';
      if (suppress.every((s) => t >= s.until)) suppress = [];
    }
  }
  function fire(from, to) { for (const a of H.ACTS) if (a.t > from && a.t <= to) a.fn(); }
  let lastTs = null;
  gsap.ticker.add(() => {
    if (!playing) { lastTs = null; return; }
    const ts = performance.now() / 1000;
    const dt = lastTs == null ? 0 : Math.min(0.1, ts - lastTs);
    lastTs = ts;
    const s = steps[i], spans = s.spans || [];
    const baseSpd = rate * (s.rate || 1);
    let idx = 0;
    while (idx < spans.length && spans[idx][1] <= now + 1e-4) idx++;
    if (idx >= spans.length) {
      fire(now, target);
      seek(target);
      playing = false;
      return;
    }
    const [a] = spans[idx];
    let nt;
    if (now >= a - 1e-4) {
      nt = Math.min(target, now + dt * baseSpd);
    } else {
      const prevEnd = idx === 0 ? s.t0 : spans[idx - 1][1];
      const gapLen = a - prevEnd;
      const maxWall = idx === 0 ? 0.04 : (s.cardEnd && a <= s.cardEnd ? 0.55 : 0.22);
      const effSpd = Math.max(baseSpd, gapLen / (maxWall / rate));
      nt = Math.min(a, target, now + dt * effSpd);
    }
    fire(now, nt);
    seek(nt);
    if (nt >= target) { playing = false; }
  });
  function preload(k) {
    // Load embeds whose scene overlaps any of the next few steps (steps aren't monotonic in t
    // because talk scenes and video excerpts interleave on the master timeline).
    const upcoming = steps.slice(k, Math.min(steps.length, k + 5));
    H.EMBEDS.forEach((E) => {
      const [r0, r1] = E.range || [0, 0];
      if (upcoming.some((s) => s.t1 >= r0 && s.t0 <= r1)) E.load();
    });
  }
  function go(k, { play = true } = {}) {
    k = Math.max(0, Math.min(steps.length - 1, k));
    const s = steps[k];
    suppress = [];
    if (play) {
      const jumped = Math.abs(now - s.t0) > 1.0;
      if (jumped) {
        // When jumping non-contiguously across scenes/cues, suppress any leftover fade-out tweens
        // straddling s.t0 so the previous cue in the destination scene doesn't flash briefly.
        for (const tw of allTweens) {
          if (tw.vars?.opacity === 0 && tw.startTime() <= s.t0 + 0.1 && tw.endTime() > s.t0) {
            for (const tgt of tw.targets()) {
              if (tgt instanceof Element) suppress.push({ el: tgt, until: tw.endTime() });
            }
          }
        }
      }
      if (Math.abs(now - s.t0) > 0.05) seek(s.t0);
      target = s.t1; playing = true; lastTs = null;
    } else {
      playing = false; seek(s.t1);
    }
    i = k;
    chrome(i);
    preload(i);
    history.replaceState(null, '', location.pathname + location.search + '#' + (i + 1));
    renderNotes();
    document.dispatchEvent(new CustomEvent('deck:step', { detail: { i } }));
    if (!timer.start && play && k > 0) timer.start = Date.now();
    sync();
  }
  function next() {
    if (playing) { fire(now, target); seek(target); playing = false; return; }
    if (i < steps.length - 1) go(i + 1);
  }
  function prev() { playing = false; if (i > 0) go(i - 1, { play: false }); }

  // ---------- presenter sync ----------
  const timer = { start: null };
  function payload() {
    const s = steps[i], n = steps[i + 1];
    const secIdx = s.sec, sec = TALK.sections[secIdx];
    const secSteps = steps.filter((x) => x.sec === secIdx);
    return {
      i, n: steps.length, sec: `${sec.num || ''} ${sec.name}`.trim(), secMin: sec.min,
      notes: s.notes, talk: s.talk, next: n ? (n.notes[0] || '').slice(0, 60) : '（最后一步）',
      nextSec: n && n.sec !== s.sec ? `${TALK.sections[n.sec].num || ''} ${TALK.sections[n.sec].name}` : '',
      start: timer.start, plannedUntil: steps.slice(0, i + 1).reduce((a, x) => a + x.sec_s, 0), plannedTotal: total,
      secPos: `${secSteps.indexOf(s) + 1}/${secSteps.length}`,
    };
  }
  function sync() { if (bc && !presenter) bc.postMessage({ type: 'state', ...payload() }); }
  if (bc) bc.onmessage = (e) => {
    const m = e.data;
    if (presenter && m.type === 'state') renderPresenter(m);
    if (!presenter && m.type === 'cmd') { if (m.cmd === 'next') next(); else if (m.cmd === 'prev') prev(); else if (m.cmd === 'hello') sync(); else if (m.cmd === 'reset') { timer.start = Date.now(); sync(); } }
  };

  // ---------- keyboard ----------
  function onKey(e) {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) || e.target.isContentEditable) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    const send = (cmd) => bc && bc.postMessage({ type: 'cmd', cmd });
    if (['ArrowRight', ' ', 'PageDown', 'Enter'].includes(k)) { e.preventDefault(); presenter ? send('next') : next(); }
    else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); presenter ? send('prev') : prev(); }
    else if (k === 'p' || k === 'P') window.open(location.pathname + '?presenter', 'presenter', 'width=1500,height=900');
    else if (k === 'f' || k === 'F') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    else if (k === 'r' || k === 'R') { if (presenter) send('reset'); else { timer.start = Date.now(); sync(); } }
    else if (k === 'b' || k === 'B') document.body.classList.toggle('blank');
    else if (k === '+' || k === '=') { rate = Math.min(2, rate + 0.25); toast(`速度 ×${rate}`); }
    else if (k === '-') { rate = Math.max(0.5, rate - 0.25); toast(`速度 ×${rate}`); }
    else if (k === 'o' || k === 'O') toggleOutline();
    else if ((k === 'n' || k === 'N') && !presenter) toggleNotes();
    else if (k === 'Home') go(0, { play: false });
    else if (k === 'End') go(steps.length - 1, { play: false });
  }
  document.addEventListener('keydown', onKey);
  function toast(t) {
    const d = el('div', 'toast', document.getElementById('stage'), t);
    gsap.fromTo(d, { opacity: 0 }, { opacity: 1, duration: 0.2, yoyo: true, repeat: 1, repeatDelay: 0.8, onComplete: () => d.remove() });
  }

  // ---------- outline (jump to a section) ----------
  let outline = null;
  function toggleOutline() {
    if (outline) { outline.remove(); outline = null; return; }
    outline = el('div', 'outline', document.getElementById('stage'), '<h3>大纲 · 点击跳转</h3>');
    TALK.sections.forEach((sec, si) => {
      const first = steps.findIndex((s) => s.sec === si);
      const r = el('div', 'orow' + (sec.star ? ' star' : ''), outline, `<span>${sec.num || ''}</span><b>${sec.name}</b><em>${sec.min} 分钟</em>`);
      r.onclick = () => { toggleOutline(); go(first, { play: false }); };
    });
  }

  // ---------- fit ----------
  // Side panels (notes below, review comments on the right) take room from the window; the slide
  // scales into what is left.
  // On a phone held upright there is no room beside the slide: it sits full-width at the top, the nav
  // bar under it, and the notes / review panels share what is left below (CSS: body.portrait).
  // Screen orientation, not just the window, decides it, so the soft keyboard shrinking the window
  // does not flip the layout to landscape mid-typing.
  const insets = { right: 0 };
  const coarse = matchMedia('(pointer: coarse)');
  function isPortrait() {
    if (innerWidth >= 820) return false;
    if (innerHeight > innerWidth) return true;
    const o = screen.orientation;
    return coarse.matches && (o ? o.type.startsWith('portrait') : screen.height > screen.width);
  }
  function fit() {
    const B = document.body, np = document.getElementById('notespanel'), rv = document.getElementById('review');
    const st = document.getElementById('stage'), nz = document.getElementById('navzone');
    const portrait = isPortrait();
    B.classList.toggle('portrait', portrait);
    if (portrait) {
      const s = innerWidth / 1920, sh = Math.round(1080 * s), top = sh + nz.offsetHeight;
      st.style.transform = `translate(0px, 0px) scale(${s})`;
      B.style.setProperty('--sh', sh + 'px');
      B.style.setProperty('--pt', top + 'px');
      B.style.setProperty('--pa', Math.max(0, innerHeight - top) + 'px');
      nz.style.bottom = '';
      if (np) np.style.right = '';
      return;
    }
    const bottom = B.classList.contains('notes') && np ? np.offsetHeight : 0;
    const right = B.classList.contains('review-open') && rv ? rv.offsetWidth : insets.right;
    const W = innerWidth - right, Hh = innerHeight - bottom;
    const s = Math.min(W / 1920, Hh / 1080);
    st.style.transform = `translate(${(W - 1920 * s) / 2}px, ${(Hh - 1080 * s) / 2}px) scale(${s})`;
    nz.style.bottom = bottom + 'px';
    if (np) np.style.right = right + 'px';
  }
  coarse.addEventListener?.('change', () => fit());
  screen.orientation?.addEventListener?.('change', () => setTimeout(fit, 50));

  // ---------- notes view ----------
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function renderNotes() {
    const np = document.getElementById('notespanel');
    if (!np || !document.body.classList.contains('notes')) return;
    const s = steps[i], sec = TALK.sections[s.sec], n = steps[i + 1];
    const secSteps = steps.filter((x) => x.sec === s.sec);
    np.querySelector('.nsec').textContent = `${sec.num ? sec.num + ' · ' : ''}${sec.name}${sec.star ? ' ★ 深挖' : ''} · 本段第 ${secSteps.indexOf(s) + 1}/${secSteps.length} 步`;
    np.querySelector('.npos').textContent = `第 ${i + 1} / ${steps.length} 页`;
    np.querySelector('.npoint').innerHTML = s.point ? `<b>本页要点</b>${esc(s.point)}` : '';
    np.querySelector('.nkind').textContent = s.talk ? '讲稿' : '原视频旁白（现场用自己的话讲）';
    np.querySelector('.ntext').innerHTML = s.notes.map((t) => `<p>${esc(t)}</p>`).join('') +
      (s.orig ? `<div class="norig"><span>原视频旁白</span>${s.orig.map((t) => `<p>${esc(t)}</p>`).join('')}</div>` : '');
    np.querySelector('.nnext').textContent = n ? `下一页：${n.point || n.notes[0] || ''}` : '（最后一页）';
    np.querySelector('.nbody').scrollTop = 0;
  }
  function toggleNotes(on) {
    on = on ?? !document.body.classList.contains('notes');
    document.body.classList.toggle('notes', on);
    try { localStorage.setItem('talk.notes', on ? '1' : '0'); } catch (_) { /* private mode */ }
    renderNotes();
    fit();
  }

  // ---------- presenter view ----------
  function renderPresenter(m) {
    const P = document.getElementById('presenter');
    P.querySelector('.sec').textContent = `${m.sec} · ${m.secPos}`;
    P.querySelector('.kind').textContent = m.talk ? '讲稿' : '原视频旁白（用自己的话讲）';
    P.querySelector('.notes').innerHTML = m.notes.map((n) => `<p>${n}</p>`).join('');
    P.querySelector('.next').textContent = (m.nextSec ? `下一段：${m.nextSec}　` : '') + `下一步：${m.next}`;
    P.querySelector('.pos').textContent = `步骤 ${m.i + 1} / ${m.n}`;
    P.state = m;
  }
  function presenterTick() {
    const P = document.getElementById('presenter');
    const m = P.state;
    if (!m) return;
    const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    if (!m.start) { P.querySelector('.clock').textContent = '0:00'; P.querySelector('.pace').textContent = '按 → 开始计时'; return; }
    const el2 = (Date.now() - m.start) / 1000;
    P.querySelector('.clock').textContent = fmt(el2);
    const diff = el2 - m.plannedUntil;
    P.querySelector('.pace').textContent = `计划进度 ${fmt(m.plannedUntil)} / ${fmt(m.plannedTotal)} · ${diff > 30 ? `慢了 ${fmt(diff)}` : diff < -30 ? `快了 ${fmt(-diff)}` : '正好'}`;
    P.querySelector('.pace').className = 'pace ' + (diff > 30 ? 'slow' : diff < -30 ? 'fast' : '');
  }

  if (presenter) {
    document.body.classList.add('presenter');
    setInterval(presenterTick, 500);
    bc && bc.postMessage({ type: 'cmd', cmd: 'hello' });
    return;
  }

  addEventListener('resize', fit); fit();
  window.DECK = { steps, sections: TALK.sections, go, next, prev, seek: (t) => seek(t), toggleNotes, fit,
    setInsetRight: (px) => { insets.right = px; fit(); },
    get i() { return i; }, get playing() { return playing; } };
  try { if (localStorage.getItem('talk.notes') === '1') document.body.classList.add('notes'); } catch (_) { /* private mode */ }
  fit();
  // embeds: remember each scene's timeline range so they can be preloaded just in time
  H.EMBEDS.forEach((E) => {
    const L = E.box.closest('.layer');
    const sc = scenes.find((s, k) => H.world.children[k] === L);
    E.range = sc ? ranges[sc.id] : [0, 0];
  });
  function pageFromHash() {
    const n = parseInt(location.hash.slice(1), 10);
    return Number.isFinite(n) ? Math.max(0, Math.min(steps.length - 1, n - 1)) : null;
  }
  const start = pageFromHash() ?? 0;
  go(start, { play: false });
  addEventListener('hashchange', () => {
    const k = pageFromHash();
    if (k !== null && k !== i) go(k, { play: false });
  });
  // Clicking a live embed moves keyboard focus into its iframe; forward its keys so → still pages.
  H.EMBEDS.forEach((E) => E.frame.addEventListener('load', () => {
    try { E.frame.contentWindow.addEventListener('keydown', onKey); } catch (_) { /* cross-origin: ignore */ }
  }));
  // Mouse: click = next, right-click = back (clicks inside embeds, HUD controls, and the outline are left alone).
  document.addEventListener('click', (e) => {
    if (e.button !== 0 || e.target.closest('.embed, .outline, a, button, input, textarea, #navzone, .hprog, .hpage, #notespanel, #review, #reviewball')) return;
    if (getSelection && String(getSelection()).length) return; // selecting notes/comment text
    next();
  });
  document.addEventListener('contextmenu', (e) => {
    if (e.target.closest('.embed, #notespanel, #review, #reviewball')) return;
    e.preventDefault(); prev();
  });
  // Bottom-left hover control: previous / next and direct page-number jump.
  nav.querySelector('.prev').onclick = (e) => { e.stopPropagation(); prev(); };
  nav.querySelector('.next').onclick = (e) => { e.stopPropagation(); next(); };
  nav.querySelector('.notes').onclick = (e) => { e.stopPropagation(); toggleNotes(); };
  document.querySelector('#notespanel .nclose').onclick = (e) => { e.stopPropagation(); toggleNotes(false); };
  function commitPageInput() {
    const n = parseInt(navInput.value.trim(), 10);
    if (Number.isFinite(n)) {
      const k = Math.max(0, Math.min(steps.length - 1, n - 1));
      if (k !== i) go(k, { play: false });
      else navInput.value = String(i + 1);
    } else {
      navInput.value = String(i + 1);
    }
  }
  navInput.addEventListener('focus', () => navInput.select());
  navInput.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') { e.preventDefault(); commitPageInput(); navInput.blur(); }
    else if (e.key === 'Escape') { e.preventDefault(); navInput.value = String(i + 1); navInput.blur(); }
  });
  navInput.addEventListener('blur', () => commitPageInput());
  // Bottom-right page number opens & focuses the page input.
  pageEl.addEventListener('click', (e) => { e.stopPropagation(); navInput.focus(); navInput.select(); });
  // Bottom progress bar: click to jump to the corresponding step.
  prog.addEventListener('click', (e) => {
    e.stopPropagation();
    const rect = prog.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const targetSec = ratio * total;
    let sum = 0, k = steps.length - 1;
    for (let idx = 0; idx < steps.length; idx++) {
      sum += steps[idx].sec_s;
      if (sum >= targetSec) { k = idx; break; }
    }
    go(k, { play: false });
  });
  document.body.classList.add('ready');
})();
