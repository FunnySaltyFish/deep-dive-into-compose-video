/* SlotTable 段里的一页：LinkBuffer —— 反转一个列表，搬家 vs 改链接 */
H.scene('kB', (L) => {
  const { tl, C, el, div, overlay, svgEl, vs, show, pop, hide, fade, path, drawIn, travel, blk, tag, codeBox, swap, IR } = H;
  const ov = overlay(L);
  const all = [];
  const keep = (...xs) => { all.push(...xs.flat()); return xs.length === 1 ? xs[0] : xs; };
  const clear = (t) => { hide(t, all.slice()); all.length = 0; };
  const head = (id, k, h) => keep(H.heading(L, vs(id) + 0.05, k, h, { color: C.upd }));

  // ================= b_rev: reverse, side by side =================
  let t = vs('b_rev');
  head('b_rev', '新一代 SlotTable · LinkBuffer · 反转一个列表', 'GapBuffer <em>搬家</em>，LinkBuffer <em>改链接</em>');
  // GapBuffer: groups with subtrees of different sizes, laid out contiguously
  const G = [['A', 2, C.a1], ['B', 1, C.a2], ['C', 4, C.a3], ['D', 1, C.keep], ['E', 3, C.gone]];
  const U = 78, GX = 470, GY = 320;
  const lbl1 = keep(div(L, 'structh', 140, GY, '<b>GapBuffer</b><small>groups 连续存放</small>'));
  lbl1.style.setProperty('--c', C.gone);
  let x = GX;
  const gb = keep(G.map(([n, w, c]) => {
    const e = div(L, 'gcell', x, GY, `<b>${n}</b>${'<i></i>'.repeat(w - 1)}`, w * U - 8, 84);
    e.style.setProperty('--c', c); e.x0 = x; x += w * U; return e;
  }));
  show(t + 0.3, lbl1, { dx: -14, dy: 0 });
  gb.forEach((g, i) => show(t + 0.4 + i * 0.08, g, { dy: 10 }));
  const counter = keep(div(L, 'copyc', 1500, GY + 10, '复制 <b>0</b> 个 Int'));
  show(t + 0.8, counter, { dx: -10, dy: 0 });
  // target positions after reversing: E D C B A
  const order = [4, 3, 2, 1, 0];
  let nx = GX, copied = 0;
  const T1 = t + 1.6;
  order.forEach((k, j) => {
    const g = gb[k];
    const dx = nx - g.x0;
    const tt = T1 + j * 0.7;
    tl.to(g, { x: dx, y: [-90, 90][j % 2], duration: 0.35, ease: 'power2.out' }, tt);
    tl.to(g, { y: 0, duration: 0.3, ease: 'power2.in' }, tt + 0.35);
    tl.fromTo(g, { scale: 1 }, { scale: 1.06, duration: 0.2, yoyo: true, repeat: 1, ...IR }, tt);
    copied += G[k][1] * 5;
    H.setHtml(tt + 0.5, counter.querySelector('b'), String(copied));
    nx += G[k][1] * U;
  });
  const sub = keep(div(L, 'note', GX, GY + 110, '每个 group 连同<b>整棵子树</b>一起复制 · 子树越大，复制越多'));
  show(T1 + 3.6, sub, { dy: 6 });

  // LinkBuffer: nodes stay, links rewire
  const LY = 690;
  const lbl2 = keep(div(L, 'structh', 140, LY - 30, '<b>LinkBuffer</b><small>位置不动</small>'));
  lbl2.style.setProperty('--c', C.keep);
  const LX = [470, 720, 970, 1220, 1470];
  const ln = keep(G.map(([n, w, c], i) => { const e = div(L, 'lnode', LX[i], LY - 34, `<b>${n}</b>`, 120, 68); e.style.setProperty('--c', c); return e; }));
  const cx = (i) => LX[i] + 60;
  const fwd = keep([0, 1, 2, 3].map((i) => path(ov, `M${cx(i) + 40},${LY - 40} C${cx(i) + 80},${LY - 110} ${cx(i + 1) - 80},${LY - 110} ${cx(i + 1) - 40},${LY - 44}`, C.keep, { arrow: true, w: 3.5 })));
  const back = keep([4, 3, 2, 1].map((i) => path(ov, `M${cx(i) - 40},${LY + 40} C${cx(i) - 80},${LY + 110} ${cx(i - 1) + 80},${LY + 110} ${cx(i - 1) + 40},${LY + 44}`, C.upd, { arrow: true, w: 3.5 })));
  show(t + 0.6, lbl2, { dx: -14, dy: 0 });
  ln.forEach((n, i) => show(t + 0.7 + i * 0.08, n, { dy: 10 }));
  fwd.forEach((p, i) => drawIn(t + 1.1 + i * 0.1, p, 0.3));
  const T2 = T1 + 3.9;
  tl.to(fwd, { opacity: 0, duration: 0.3 }, T2);
  back.forEach((p, i) => { drawIn(T2 + 0.3 + i * 0.25, p, 0.35); travel(T2 + 0.3 + i * 0.25, p, 0.4, C.upd); });
  const head2 = keep(tag(L, 'head → E', C.upd, 1630, LY - 18, { fs: 22 }));
  show(T2 + 0.3, head2, { dx: -10, dy: 0 });
  const lc = keep(div(L, 'copyc', 1100, LY + 130, '改 <b>5</b> 个链接 · 复制 <b>0</b>'));
  lc.style.setProperty('--c', C.keep);
  show(T2 + 1.5, lc, { dx: -10, dy: 0 });
  const fair = keep(div(L, 'depnote', 140, 940, '真机 · 600 行反转：<b>112 ms → 7.8 ms</b>　·　Compose 1.13.0 里默认<b>关闭</b>，仍是实验性 API　·　能马上做的：<b>列表给稳定的 key</b>', 1640));
  show(T2 + 2.6, fair, { dy: 8 });

  // ================= b_qr: click to show article QR card =================
  t = vs('b_qr') - 0.1;
  tl.to([lbl1, ...gb, counter, sub, lbl2, ...ln, ...back, head2, lc, fair], { opacity: 0.16, duration: 0.4 }, t);
  const qr = div(L, 'repo repo-qr', 340, 410,
    `<img class="qr" src="media/linkbuffer-qr.svg" alt="LinkBuffer 文章二维码" width="220" height="220"><div class="rinfo"><b style="font-family:var(--sans);font-size:32px;color:var(--ink)">什么？Compose 把 GapBuffer 换成了 LinkBuffer？</b><span>感兴趣可以扫码阅读这篇源码解析<br><code style="font-size:20px;color:var(--keep)">juejin.cn/post/7612599599946383395</code></span></div>`,
    1240);
  show(t + 0.15, qr, { dy: 18, d: 0.45 });
});
