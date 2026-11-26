/* Custom per-slide animations. Each hook: init(slide) once, set(step, {instant, dir}) on every step. */
(() => {
  const $ = (s, root) => (root || document).querySelector(s);
  const $$ = (s, root) => [...(root || document).querySelectorAll(s)];
  const D = (instant, d) => (instant ? 0 : d);

  /* ---------- Cover / thanks: a counter that keeps getting tapped ---------- */
  function coverLoop(slide) {
    const num = $('.cp-num span', slide), scope = $('.cp-scope', slide);
    const finger = $('.cp-finger', slide), ripple = $('.cp-ripple', slide);
    let n = 0;
    const tl = gsap.timeline({ repeat: -1, repeatDelay: .6, delay: .8 });
    tl.fromTo(finger, { autoAlpha: 0, x: 60, y: 60 }, { autoAlpha: 1, x: 0, y: -200, duration: .7, ease: 'power3.out' })
      .to(finger, { scale: .85, duration: .12 })
      .fromTo(ripple, { scale: 0, autoAlpha: 1 }, { scale: 9, autoAlpha: 0, duration: .6, ease: 'power2.out' }, '<')
      .to(finger, { scale: 1, duration: .15 })
      .add(() => scope.classList.add('hot'), '+=.15')
      .to(num, { yPercent: -100, autoAlpha: 0, duration: .25, ease: 'power2.in' }, '+=.25')
      .add(() => { n++; num.textContent = n; })
      .fromTo(num, { yPercent: 100, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: .35, ease: 'back.out(1.6)' })
      .add(() => scope.classList.remove('hot'), '+=.3')
      .to(finger, { autoAlpha: 0, y: -120, duration: .4 }, '<');
  }
  Fx.register('cover', { init: coverLoop });
  Fx.register('thanks', { init: coverLoop });

  /* ---------- Pipeline ---------- */
  Fx.register('pipeline', {
    set(k, { instant }) {
      const st = $$('#pipeline .st');
      st.forEach((s, i) => s.classList.toggle('on', i < k));
      const x = k === 0 ? 70 : 70 + (k - 1) * 308;
      gsap.to('#pipeline .pipe-prog', { attr: { x2: x }, duration: D(instant, .8), ease: 'power2.inOut' });
      if (!instant && k > 0) gsap.fromTo(st[k - 1].querySelector('i'), { scale: .7 }, { scale: 1, duration: .6, ease: 'back.out(2.5)' });
    },
  });

  /* ---------- SlotTable ---------- */
  const GROUPS = [
    ['Counter', 'size 9', 'var(--ink)'], ['Column', 'size 8', 'var(--ink2)'], ['Tile', 'size 2', 'var(--a1)'],
    ['Text', 'size 1', 'var(--a1)'], ['Branch', 'size 2', 'var(--a2)'], ['Text', 'size 1', 'var(--a2)'],
    ['gap', '', ''], ['gap', '', ''], ['Button', 'size 2', 'var(--a3)'], ['Text', 'size 1', 'var(--a3)'],
  ];
  const SLOTS = [['scope', 'var(--ink2)'], ['count', 'var(--ink)'], ['increment', 'var(--ink)'], ['node', 'var(--ink2)'],
    ['"Even 0"', 'var(--keep)'], ['node', 'var(--a1)'], ['even', 'var(--keep)'], ['node', 'var(--a2)'], ['onClick', 'var(--keep)'], ['node', 'var(--a3)']];
  Fx.register('slottable', {
    init(slide) {
      const g = $('#st-groups', slide);
      g.innerHTML = GROUPS.map(([n, s, c], i) =>
        `<div class="st-cell ${n === 'gap' ? 'gap' : ''}" data-i="${i}" style="left:${i * 166}px; --c:${c}">${n === 'gap' ? 'gap' : n}<small>${s}</small></div>`).join('');
      const s = $('#st-slots', slide);
      s.innerHTML = SLOTS.map(([n, c], i) => `<div class="st-cell slot" style="left:${i * 166}px; --c:${c}">${n}</div>`).join('');
    },
    set(k, { instant }) {
      const cells = $$('#st-groups .st-cell');
      // step 2: the gap travels from before Button to right after Tile (Branch + Text shift right)
      const moved = k >= 2;
      cells.forEach((c, i) => {
        let pos = i;
        if (moved) {
          if (i === 4 || i === 5) pos = i + 2;
          if (i === 6 || i === 7) pos = i - 2;
        }
        gsap.to(c, { left: pos * 166, duration: D(instant, .9), ease: 'power3.inOut', delay: instant ? 0 : (i === 6 || i === 7 ? .1 : 0) });
      });
      const params = $$('#st-slots .st-cell').filter((_, i) => [4, 6, 8].includes(i));
      params.forEach(p => gsap.to(p, { boxShadow: k >= 3 ? 'inset 0 0 0 3px #5eead4, 0 0 26px rgba(94,234,212,.5)' : 'inset 0 0 0 2px rgba(39,50,70,1)', duration: D(instant, .5) }));
    },
  });

  /* ---------- Doors: invalidate vs skip ---------- */
  const KIDS = [['①', 'Stable 新对象', 0], ['②', 'Unstable 新对象', 1], ['③', '同一实例', 0], ['④', 'listOf', 0],
    ['⑤', 'filter', 0], ['⑥', 'λ', 0], ['⑦', 'λ', 0], ['⑧', '原地修改', 0]];
  Fx.register('doors', {
    init(slide) {
      const kids = $('.dr-kids', slide);
      kids.innerHTML = KIDS.map(([n, d]) =>
        `<div class="dr-kid"><b>${n}</b><small>${d}</small><div class="door">${n}</div></div>`).join('');
      const svg = $('.dr-lines', slide);
      const step = (1680 - 8 * 190) / 7 + 190;
      svg.innerHTML = KIDS.map((_, i) => {
        const cx = 95 + i * step;
        return `<path d="M840 0 C840 60 ${cx} 60 ${cx} 120"/>`;
      }).join('');
      gsap.set($$('.door', slide), { transformPerspective: 700 });
    },
    set(k, { instant }) {
      const root = $('#doors .dr-root');
      if (k >= 1 && !instant) gsap.fromTo(root, { scale: 1.12 }, { scale: 1, duration: .6, ease: 'back.out(2)' });
      $$('#doors .dr-kid').forEach((kid, i) => {
        const run = KIDS[i][2] === 1;
        const open = k >= 2;
        kid.classList.toggle('skip', open && !run);
        kid.classList.toggle('run', open && run);
        kid.querySelector('small').textContent = open ? (run ? '执行函数体' : '跳过') : KIDS[i][1];
        const door = kid.querySelector('.door');
        gsap.to(door, { rotationY: open && run ? -100 : 0, autoAlpha: open ? 0 : 1, duration: D(instant, run ? .9 : .5), delay: instant ? 0 : i * .07, ease: 'power3.inOut' });
      });
    },
  });

  /* ---------- $changed bits ---------- */
  const BIT_STATES = [
    { p1: '000', p0: '000', note: '调用方什么都不知道 → 全 0：<b>Uncertain</b>，被调用方自己比' },
    { p1: '000', p0: '000', note: '调用方什么都不知道 → 全 0：<b>Uncertain</b>，被调用方自己比' },
    { p1: '010', p0: '001', note: '比较传播：父组件已经比过了 → 把 <b class="c-keep">Same</b> / <b class="c-gone">Different</b> 原样递下去' },
    { p1: '010', p0: '011', note: '<code>Badge("badge", …)</code>：字面量 → <b class="c-a1">Static</b>，永远不比' },
    { p1: '100', p0: '011', note: '最高位 = 1：调用方说“这个值<b class="c-a2">不稳定</b>”（strong skipping 下影响 equals / ===）' },
  ];
  Fx.register('bits', {
    set(k, { instant }) {
      const s = BIT_STATES[Math.min(k, BIT_STATES.length - 1)];
      const bits = { 6: s.p1[0], 5: s.p1[1], 4: s.p1[2], 3: s.p0[0], 2: s.p0[1], 1: s.p0[2], 0: '0' };
      $$('#bits-row b[data-i]').forEach(b => {
        const i = +b.dataset.i, v = bits[i];
        const changed = b.textContent !== v;
        b.textContent = v;
        b.className = (i === 0 ? 'f' : '') + ((i === 3 || i === 6) ? ' s' : '');
        if (v === '1') b.classList.add(i >= 4 ? (i === 6 ? 'on-g' : 'on-a2') : (i === 3 ? 'on-g' : 'on-a1'));
        if (changed && !instant) gsap.fromTo(b, { rotationX: 90 }, { rotationX: 0, duration: .45, ease: 'back.out(2)' });
      });
      const note = $('#bits-note');
      note.innerHTML = s.note;
      if (!instant) gsap.fromTo(note, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: .45 });
    },
  });

  /* ---------- Gap buffer cost ---------- */
  const GB = ['A', 'B', 'C', 'D', 'E'];
  const GB_COLORS = ['var(--a1)', 'var(--a2)', 'var(--a3)', 'var(--new)', 'var(--upd)'];
  const GB_ORDERS = [[0, 1, 2, 3, 4], [4, 0, 1, 2, 3], [3, 2, 1, 0, 4]];
  const GB_CAPS = [
    '一个列表：A B C D E，后面留着空隙',
    '<span class="gb-cnt">复制 5 个 group</span>：A–D 后移，E 搬到最前（还要先挪 gap）',
    '<span class="gb-cnt">再复制 5 个 group</span>：反转 = 几乎每个 group 都搬一遍',
  ];
  Fx.register('gapcost', {
    init(slide) {
      const row = $('#gb-row', slide);
      row.innerHTML = GB.map((n, i) => `<div class="gb-cell" data-g="${i}" style="--c:${GB_COLORS[i]}">${n}</div>`).join('') +
        [5, 6, 7].map(i => `<div class="gb-cell gap" style="left:${i * 160}px">·</div>`).join('');
    },
    set(k, { instant }) {
      const order = GB_ORDERS[Math.min(k, 2)];
      $$('#gb-row .gb-cell[data-g]').forEach(c => {
        const g = +c.dataset.g, pos = order.indexOf(g);
        const moved = c._pos !== undefined && c._pos !== pos;
        c._pos = pos;
        if (instant || !moved) { gsap.set(c, { left: pos * 160, y: 0 }); return; }
        const lift = g === 4 && k === 1 ? -150 : (pos % 2 ? 90 : -90);
        gsap.timeline()
          .add(() => c.classList.add('copy'))
          .to(c, { y: lift, duration: .35, ease: 'power2.out', delay: pos * .08 })
          .to(c, { left: pos * 160, duration: .6, ease: 'power3.inOut' })
          .to(c, { y: 0, duration: .35, ease: 'power2.in' })
          .add(() => c.classList.remove('copy'), '+=.2');
      });
      const cap = $('#gb-cap');
      cap.innerHTML = GB_CAPS[Math.min(k, 2)];
    },
  });

  /* ---------- Link buffer: rewire, don't move ---------- */
  const LB_X = i => 120 + i * 330;   // node left
  const TOP = 70, BOT = 170, W = 150;
  function link(a, b) {
    const ax = LB_X(a) + W / 2, bx = LB_X(b) + W / 2;
    if (b > a) return `M${ax} ${TOP} C${ax} ${TOP - 62} ${bx} ${TOP - 62} ${bx} ${TOP - 6}`;
    return `M${ax} ${BOT} C${ax} ${BOT + 62} ${bx} ${BOT + 62} ${bx} ${BOT + 6}`;
  }
  const LB_ORDERS = [[0, 1, 2, 3, 4], [4, 3, 2, 1, 0]];
  Fx.register('linkbuf', {
    init(slide) {
      const svg = $('.lb-svg', slide);
      const nodes = GB.map((n, i) => `
        <g class="node"><rect x="${LB_X(i)}" y="${TOP}" width="${W}" height="${BOT - TOP}" rx="16"/>
        <text x="${LB_X(i) + W / 2}" y="${TOP + 40}">${n}</text>
        <text class="addr" x="${LB_X(i) + W / 2}" y="${TOP + 80}">@${(i + 1) * 6}</text>
        <text class="ord" x="${LB_X(i) + W + 22}" y="${TOP + 14}" data-node="${i}">#${i + 1}</text></g>`).join('');
      svg.innerHTML = `<defs><marker id="lbarrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#5eead4"/></marker></defs>
        ${nodes}
        ${[0, 1, 2, 3].map(i => `<path class="lnk" data-l="${i}" marker-end="url(#lbarrow)" d="${link(i, i + 1)}"/>`).join('')}`;
      const css = getComputedStyle(document.documentElement);
      $$('.node rect', svg).forEach((r, i) => { r.style.stroke = css.getPropertyValue(GB_COLORS[i].slice(4, -1)).trim(); });
    },
    set(k, { instant }) {
      const order = LB_ORDERS[k >= 1 ? 1 : 0];
      $$('#linkbuf .lnk').forEach((p, i) => {
        const d = link(order[i], order[i + 1]);
        if (p.getAttribute('d') === d && !instant) return;
        gsap.killTweensOf(p);
        if (instant) {
          p.setAttribute('d', d);
          p.setAttribute('marker-end', 'url(#lbarrow)');
          gsap.set(p, { strokeDasharray: 'none', strokeDashoffset: 0, autoAlpha: 1 });
          return;
        }
        // retract the old link, then draw the new one: nodes never move, only links change
        const oldLen = p.getTotalLength();
        gsap.timeline({ delay: i * .1 })
          .add(() => p.removeAttribute('marker-end'))
          .set(p, { strokeDasharray: oldLen, strokeDashoffset: 0 })
          .to(p, { strokeDashoffset: oldLen, duration: .4, ease: 'power2.in' })
          .add(() => {
            p.setAttribute('d', d);
            const len = p.getTotalLength();
            gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
          })
          .to(p, { strokeDashoffset: 0, duration: .7, ease: 'power2.out' }, '+=.15')
          .set(p, { strokeDasharray: 'none' })
          .add(() => p.setAttribute('marker-end', 'url(#lbarrow)'));
      });
      $$('#linkbuf .ord').forEach(t => { t.textContent = '#' + (order.indexOf(+t.dataset.node) + 1); });
      if (!instant && k === 1) gsap.fromTo('#linkbuf .ord', { autoAlpha: 0 }, { autoAlpha: 1, duration: .5, delay: .9 });
    },
  });
  // linkbuf has a custom step 1 (rewire) before the struct cards
  document.getElementById('linkbuf').dataset.steps = '2';

  /* ---------- Steps declared only by hooks ---------- */
  ['pipeline'].forEach(id => { document.getElementById(id).dataset.steps = '6'; });
  document.getElementById('doors').dataset.steps = '2';
  document.getElementById('slottable').dataset.steps = '3';
  document.getElementById('bits').dataset.steps = '4';
  document.getElementById('gapcost').dataset.steps = '3';
})();
