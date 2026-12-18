/* Talk toolkit: extends the video's H with what a live deck needs.
   - act(t, fn): side effects (drive a Compose embed, start a clip) when playback crosses t going forward
   - embed(): a live Compose for Web (Kotlin/Wasm) app in an <iframe>, controlled with postMessage
   - clip(): a recorded device video
   - small, consistent slide primitives: heading, takeaway card, bars, bit field */
(function () {
  const { tl, C, el, div, discrete, show, pop, hide, fade, IR } = H;

  // ---------- forward-only actions ----------
  const ACTS = [];
  H.act = (t, fn) => ACTS.push({ t, fn });
  H.ACTS = ACTS;

  // ---------- live Compose embeds ----------
  const EMBEDS = [];
  /** o: { app: 'strong' | 'classic', e: embed name, z: zoom, x, y, w, h, label } */
  H.embed = (parent, o) => {
    const box = div(parent, 'embed', o.x, o.y, '', o.w, o.h);
    if (o.bare) box.classList.add('bare');
    // The slide content is click-through (see talk.css), so an embed has to opt back in:
    // without this the iframe would never receive the click.
    box.style.pointerEvents = o.pointerEvents || 'auto';
    const frame = el('iframe', '', box);
    frame.setAttribute('title', o.label || o.e);
    frame.setAttribute('loading', 'eager');
    const src = `labs/${o.app || 'strong'}/?e=${o.e}&z=${o.z || 1}`;
    const live = el('div', 'live', box, '<i></i>LIVE · Compose for Web');
    if (o.label) el('div', 'elabel', box, o.label);
    const E = { box, frame, src, loaded: false, post: (m) => frame.contentWindow && frame.contentWindow.postMessage(m, '*') };
    E.load = () => { if (!E.loaded) { E.loaded = true; frame.src = src; } };
    E.click = (t) => H.act(t, () => E.post('click'));
    E.reset = (t) => H.act(t, () => E.post('reset'));
    EMBEDS.push(E);
    return E;
  };
  H.EMBEDS = EMBEDS;

  // ---------- recorded clips (device screen recordings in media/) ----------
  const CLIPS = [];
  H.clip = (parent, src, x, y, w, h, o = {}) => {
    const box = div(parent, 'clip', x, y, '', w, h);
    const v = el('video', '', box);
    v.src = src; v.muted = true; v.playsInline = true; v.loop = !!o.loop; v.preload = 'auto';
    if (o.label) el('div', 'elabel', box, o.label);
    const c = { box, v };
    c.play = (t) => H.act(t, () => { v.currentTime = 0; v.play().catch(() => {}); });
    CLIPS.push(c);
    return c;
  };
  H.CLIPS = CLIPS;

  // ---------- slide primitives ----------
  /** Kicker + title at the top-left, the same place on every talk slide. */
  H.heading = (parent, t, kicker, title, o = {}) => {
    const h = div(parent, 'heading', o.x ?? 120, o.y ?? 104, `<div class="k">${kicker}</div><h2>${title}</h2>`);
    if (o.color) h.style.setProperty('--c', o.color);
    show(t, h, { dy: 18, d: 0.55 });
    return h;
  };

  /** "所以，日常开发……" card: the explicit takeaway at the end of every deep dive. */
  H.takeaway = (parent, items, x = 200, y = 250, w = 1520) => {
    const card = div(parent, 'takeaway', x, y, `<div class="tk">所以，日常开发中……</div>`, w);
    const rows = items.map(([a, b], i) => el('div', 'tr', card, `<span class="n">${i + 1}</span><div><b>${a}</b><small>${b}</small></div>`));
    return { card, rows };
  };

  /** Horizontal bars. data: [{label, v, color, note}] scaled to max. */
  H.bars = (parent, x, y, w, data, o = {}) => {
    const max = o.max ?? Math.max(...data.map((d) => d.v));
    const rh = o.rh ?? 64;
    const lw = o.lw ?? 300;
    return data.map((d, i) => {
      const row = div(parent, 'barrow', x, y + i * rh, `<div class="bl">${d.label}</div><div class="bt"><i></i></div><div class="bv">${d.text ?? d.v}</div>`, w);
      row.style.setProperty('--c', d.color || C.a1);
      row.style.setProperty('--lw', lw + 'px');
      const bar = row.querySelector('.bt i');
      row.grow = (t, dur = 0.8) => {
        show(t, row, { dy: 8, d: 0.35 });
        tl.fromTo(bar, { width: '0%' }, { width: (100 * d.v) / max + '%', duration: dur, ease: 'power3.out', ...IR }, t + 0.1);
      };
      return row;
    });
  };

  /** A row of labelled bit cells. Returns cells; set(t, i, '1') flips one. */
  H.bitfield = (parent, x, y, groups, o = {}) => {
    const cw = o.cw ?? 56, gap = o.gap ?? 26;
    const cells = []; let cx = x;
    groups.forEach((g) => {
      const head = div(parent, 'bitgroup', cx, y - 44, g.label, g.bits.length * cw);
      head.style.setProperty('--c', g.color || C.col);
      g.bits.forEach((b) => {
        const c = div(parent, 'bit', cx, y, b, cw - 6, cw + 6);
        c.style.setProperty('--c', g.color || C.col);
        c.head = head;
        cells.push(c);
        cx += cw;
      });
      cx += gap;
    });
    cells.set = (t, i, v, color) => {
      const c = cells[i];
      H.swap(t, c, v, { sfx: false });
      if (color) tl.to(c, { backgroundColor: color, color: '#fff', duration: 0.25 }, t + 0.14);
    };
    return cells;
  };

  /** Big centered statement (talk style). */
  H.say = (parent, html, y = 420) => div(parent, 'stmt', 0, y, html);
})();
