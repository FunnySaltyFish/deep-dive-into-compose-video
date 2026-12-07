/* 主线 布局与绘制：画出来 —— 一页三步（图层属性 · 重新录制 · 交给渲染线程上屏） */
H.scene('kG', (L) => {
  const { tl, C, div, overlay, vs, show, path, drawIn, blk, tag, swap } = H;
  const ov = overlay(L);
  const sub = (html, x, y) => div(L, 'sub', x, y, html);
  const lyr = (label, x, y, w, h, color, solid) => {
    const e = div(L, 'lyr' + (solid ? ' solid' : ''), x, y, `<div class="lt">${label}</div>`, w, h);
    e.style.setProperty('--c', color);
    return e;
  };
  const op = (who, code, x, y, color) => {
    const e = div(L, 'dl', x, y, `<small>${who}</small>${code}`, 540);
    e.style.setProperty('--c', color);
    return e;
  };

  // ================= g_layer: the layer, its properties =================
  let t = vs('g_layer') - 0.2;
  const hd = H.heading(L, vs('g_layer') + 0.05, '布局与绘制 · 图层', '最后一步：<em>画出来</em>', { color: C.a1 });
  // left: what this frame should look like
  const s1 = sub('这一帧要画成的样子', 120, 290);
  const card = div(L, 'pcard', 120, 330, '<span style="display:inline-block">Even 0</span>', 600, 250);
  show(t + 0.3, s1, { dy: 6 });
  show(t + 0.4, card, { dy: 12 });
  // one line on layout first (the button moved down; its composition was skipped)
  const lay = div(L, 'note', 120, 610, '<b>布局刚结束</b>：卡片尺寸没变，分支多了一行<br>→ Column 放置时把按钮往下挪<br><b>组合被跳过 ≠ 位置不动</b>');
  lay.style.fontSize = '22px';
  show(t + 0.6, lay, { dy: 8 });
  t += 2.6;
  // right: OwnedLayer ⊃ GraphicsLayer ⊃ RenderNode
  const l1 = lyr('OwnedLayer', 800, 290, 1000, 520, C.mute);
  const l2 = lyr('GraphicsLayer · Compose', 830, 336, 940, 452, C.a1);
  const l3 = lyr('RenderNode · Android 10+', 860, 382, 880, 384, C.upd, true);
  [l1, l2, l3].forEach((e, i) => show(t + 1.0 + i * 0.7, e, { s: 0.96, dy: 0 }));
  const sp = sub('属性', 890, 410);
  const pA = div(L, 'prop', 890, 452, 'alpha = <b>1</b>');
  const pS = div(L, 'prop', 890, 497, 'scale = <b>1</b>');
  const pT = div(L, 'prop', 890, 542, 'translation = <b>0</b>');
  const sd = sub('显示列表 · 录好的绘制指令', 1180, 410);
  const old = [
    op('B · BackgroundNode', 'drawRoundRect(fill)', 1180, 452, C.keep),
    op('T · TextNode', 'drawParagraph("Even 0") @ (12, 12)', 1180, 540, C.a1),
  ];
  show(t + 3.2, sp, { dy: 6 }); [pA, pS, pT].forEach((e, i) => show(t + 3.4 + i * 0.15, e, { dx: -8, dy: 0 }));
  show(t + 3.8, sd, { dy: 6 }); old.forEach((e, i) => show(t + 4.0 + i * 0.2, e, { dx: 10, dy: 0 }));
  // only the properties change: the layer moves, the recording stays
  const T1 = t + 5.6;
  swap(T1, pA, 'alpha = 1 → <b>0.65</b>', { sfx: false });
  swap(T1 + 0.3, pS, 'scale = 1 → <b>0.9</b>', { sfx: false });
  tl.to(card, { opacity: 0.65, scale: 0.9, duration: 0.6, ease: 'power2.inOut' }, T1 + 0.2);
  const ok1 = tag(L, '只改属性 → 显示列表不用重录 ✓', C.keep, 890, 640, { fs: 21 });
  show(T1 + 1.2, ok1, { dy: 8 });

  // ================= g_rec: content changed too → record again along the node chain =================
  t = vs('g_rec') - 0.2;
  swap(t + 0.2, hd.querySelector('h2'), '内容也变了：<em>沿节点链重新录制</em>', { sfx: false });
  tl.to(lay, { opacity: 0, duration: 0.3 }, t);
  tl.to(ok1, { opacity: 0, duration: 0.3 }, t + 0.3);
  const s2 = sub('卡片的节点链（录制时沿着它走）', 120, 650);
  const chain = [['D · BorderNode', C.keep], ['L · PaddingNode', C.mute], ['T · TextNode', C.a1]]
    .map(([h, c], i) => blk(L, h, 120 + i * 206, 690, c, { fs: 18, w: 190 }));
  show(t + 0.6, s2, { dy: 6 }); chain.forEach((b, i) => show(t + 0.8 + i * 0.15, b, { dy: 8 }));
  const ch = tag(L, '边框 · 内边距 12 → 20 · 文字', C.gone, 120, 790, { fs: 19 });
  show(t + 1.4, ch, { dy: 6 });
  tl.to(old, { opacity: 0, x: 20, duration: 0.35, stagger: 0.1 }, t + 2.2);
  const nu = [
    op('D · BorderNode', 'drawContent()', 1180, 452, C.keep),
    op('T · TextNode', 'drawParagraph("Odd 1") @ (20, 20)', 1180, 540, C.a1),
    op('D · BorderNode', 'drawPath(roundRect, stroke 2dp)', 1180, 628, C.keep),
  ];
  const who = [0, 2, 0];
  nu.forEach((e, i) => {
    const at = t + 2.8 + i * 1.3;
    show(at, e, { dx: -12, dy: 0 });
    const b = chain[who[i]];
    tl.fromTo(b, { scale: 1 }, { scale: 1.08, duration: 0.2, yoyo: true, repeat: 1, ease: 'power1.inOut', immediateRender: false }, at);
  });
  // the card's new look appears as the recording lands
  tl.to(card, { backgroundColor: '#ffffff', borderColor: '#7aa7ee', paddingTop: 52, paddingLeft: 60, duration: 0.5 }, t + 4.2);
  swap(t + 4.2, card.querySelector('span'), 'Odd 1', { sfx: false });
  const np = tag(L, '只是录进列表，还不是像素', C.upd, 1180, 716, { fs: 20 });
  show(t + 7.0, np, { dy: 6 });

  // ================= g_out: RenderThread → GPU → screen =================
  t = vs('g_out') - 0.2;
  swap(t + 0.2, hd.querySelector('h2'), '交给渲染线程，<em>上屏</em>', { sfx: false });
  const pipe = [['主线程 · 录制完成', C.a1], ['RenderThread', C.a2], ['GPU 合成', C.a3], ['屏幕', C.keep]];
  const PW = 330, GAP = (1680 - pipe.length * PW) / (pipe.length - 1);
  const pb = pipe.map(([h, c], i) => blk(L, h, 120 + i * (PW + GAP), 860, c, { fs: 24, w: PW }));
  const pa = pb.slice(1).map((b, i) => path(ov, `M${pb[i].bx + PW + 8},${pb[i].cy} L${b.bx - 10},${b.cy}`, C.line, { arrow: true, w: 3 }));
  pb.forEach((b, i) => {
    const at = t + 0.6 + i * 1.1;
    if (i) drawIn(at - 0.3, pa[i - 1], 0.3);
    show(at, b, { dy: 10 });
  });
  const warn = div(L, 'note', 120, 960, '⚠ 代码返回、GPU 画完、像素上屏 —— <b>不是同一个时刻</b>，量性能时别混在一起');
  warn.style.fontSize = '22px';
  show(t + 5.0, warn, { dy: 6 });
  // pixels on screen
  swap(t + 3.9, s1, '屏幕上 ✓', { sfx: false });
  tl.fromTo(card, { boxShadow: '0 0 0 0 rgba(13,148,136,0)' }, { boxShadow: '0 0 0 10px rgba(13,148,136,.25)', duration: 0.4, yoyo: true, repeat: 1, immediateRender: false }, t + 3.9);
});
