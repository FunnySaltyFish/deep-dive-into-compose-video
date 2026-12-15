/* 开场：封面 · 真的 Compose 计数器 · 版本与听众 · 路线图 */
H.scene('k0', (L) => {
  const { tl, C, el, div, overlay, svgEl, vs, ve, show, pop, hide, fade, move, path, drawIn, travel, IR } = H;
  const ov = overlay(L);

  // ---------- cover ----------
  const t0 = vs('o_cover') - 0.1;
  const kick = div(L, 'lbl', 150, 250, 'Kotlin 2026 中文开发者大会 · 线上专场');
  kick.style.cssText += 'font-size:26px;color:var(--keep);font-weight:600;letter-spacing:.12em';
  const title = div(L, 'covert', 146, 300, '探微 Compose');
  const sub = div(L, 'coversub', 150, 470, '从点下按钮到页面加一，<br>背后发生了什么');
  const tags = div(L, 'covertags', 150, 650, ['跳过判定', '稳定性', 'Modifier.Node', '读取位置', '真机数据'].map((x) => `<span>${x}</span>`).join(''));
  const who = div(L, 'coverwho', 150, 788,
    '<b>FunnySaltyFish</b>' +
    '<span>Kotlin 2.4.21 · Compose 1.13.0</span>' +
    '<small style="font:500 23px var(--sans);color:var(--ink2);margin-top:10px;letter-spacing:.04em">古法编程时代下的 Compose 精妙设计</small>');
  const coverQr = div(L, '', 665, 774,
    `<img src="media/slides-qr.svg" alt="在线 PPT 二维码" width="112" height="112" style="flex:none;border-radius:10px;background:#fff;padding:4px;box-shadow:inset 0 0 0 1px var(--line)">` +
    `<div style="min-width:0">` +
      `<b style="display:block;font:700 21px var(--sans);color:var(--ink)">扫码同步看 PPT</b>` +
      `<code style="display:block;font:600 17px var(--mono);color:var(--keep);margin-top:6px;white-space:nowrap">funnysaltyfish.fun/kotlin2026</code>` +
      `<span style="display:block;font:500 15px var(--sans);color:var(--ink3);margin-top:6px">支持手机跟随 · 按 N 看讲稿备注</span>` +
    `</div>`,
    505);
  Object.assign(coverQr.style, {
    position: 'absolute',
    opacity: '0',
    display: 'flex',
    alignItems: 'center',
    gap: '20px',
    padding: '14px 22px 14px 16px',
    borderRadius: '18px',
    background: 'rgba(255,255,255,.88)',
    border: '1px solid var(--line)',
    boxShadow: 'var(--shadow)',
    boxSizing: 'border-box',
  });
  show(t0, kick, { dy: 10 });
  show(t0 + 0.1, title, { dy: 30, d: 0.8, ease: 'expo.out' });
  show(t0 + 0.3, sub, { dy: 20 });
  show(t0 + 0.5, tags, { dy: 12 });
  show(t0 + 0.6, who, { dy: 12 });
  show(t0 + 0.72, coverQr, { dy: 12 });

  // the phone frame: static Counter mockup on cover (instant, zero blank flash),
  // seamlessly replaced by the real Compose for Web Counter on o_live (preloaded in background)
  const P = H.makePhone(L);
  const phone = P.el;
  phone.style.left = '1240px';
  phone.style.top = '150px';
  const E = H.embed(P.content, { e: 'counter', z: 2, x: 0, y: 0, w: 472, h: 704, bare: true });
  E.box.style.pointerEvents = 'none';
  tl.fromTo(phone, { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', ...IR }, t0 + 0.3);

  // ---------- live ----------
  const t1 = vs('o_live');
  hide(t1, [kick, sub, tags, who, coverQr]);
  tl.to(title, { opacity: 0, x: -40, duration: 0.4 }, t1);
  tl.to(phone, { left: 710, duration: 1, ease: 'power3.inOut' }, t1 + 0.1);
  tl.to(E.box, { opacity: 1, pointerEvents: 'auto', duration: 0.25 }, t1 + 0.8);
  const liveTag = div(L, 'livetag', 1290, 200, '<i></i>LIVE');
  const liveNote = div(L, 'note', 1290, 260, '这不是录屏，也不是 GIF<br>它真的是 <b>Compose</b><br>（Compose for Web · Kotlin/Wasm）');
  liveNote.style.setProperty('--c', C.keep);
  show(t1 + 0.9, liveTag, { dx: -20, dy: 0 });
  show(t1 + 1.1, liveNote, { dx: -20, dy: 0 });
  const tap = t1 + 3.2;
  E.click(tap);
  const ring = div(L, 'tapring', 0, 0, '');
  gsap.set(ring, { left: 710 + 14 + 32 + 200, top: 150 + 62 + 208 + 38 + 16 + 48 });
  tl.fromTo(ring, { opacity: 0.9, scale: 0.4 }, { opacity: 0, scale: 2.4, duration: 0.7, ease: 'power2.out', ...IR }, tap);
  const marks = [['边框 · 变淡 · 缩小', 300, 240, C.a1], ['一行 → 两行', 300, 430, C.a2]].map(([t, x, y, c]) => {
    const m = div(L, 'tag', x, y, t, null); m.style.setProperty('--c', c); m.style.fontSize = '26px'; return m;
  });
  marks.forEach((m, i) => show(tap + 0.5 + i * 0.35, m, { dx: 20, dy: 0 }));

  // ---------- map ----------
  // hide o_live cleanly before o_map.start
  tl.set([phone, liveTag, liveNote, ...marks], { opacity: 0 }, vs('o_map') - 0.25);
  const t3 = vs('o_map') - 0.2;
  const mapEls = [];
  mapEls.push(H.heading(L, t3 + 0.1, '今天的路线', '沿着一次点击走完全程，<em>停下来挖三处</em>'));
  const ST = ['点击', '状态', '调度', '重组', 'SlotTable', '应用', 'Modifier', '布局', '绘制'];
  const X0 = 170, GX = 197, Y = 470;
  const line = path(ov, `M${X0 - 40},${Y} L${X0 + GX * 8 + 40},${Y}`, C.edge2, { w: 6 });
  drawIn(t3 + 0.5, line, 1.2, 'power2.inOut');
  mapEls.push(line);
  const stations = ST.map((s, i) => {
    const d = div(L, 'mapst', X0 + i * GX, Y, `<i></i><span>${s}</span>`);
    pop(t3 + 0.6 + i * 0.12, d, { s: 0.4, sfx: false });
    return d;
  });
  mapEls.push(...stations);
  // [station, name, desc, card x, card y] — two rows so the drop lines never cross a card
  const DIG = [[3, '跳过判定', '稳定性 · Strong Skipping · 实战排查', 430, 760],
    [6, '写 Modifier', 'composed vs Modifier.Node', 1080, 590], [8, '读取位置', '读在哪里，哪里重来', 1510, 760]];
  DIG.forEach(([k, name, desc, cx, cy], j) => {
    const x = X0 + k * GX;
    const p = path(ov, `M${x},${Y + 18} L${x},${cy - 6}`, C.upd, { w: 3, dash: '6 7' });
    const d = div(L, 'mapdig', cx, cy, `<b>★ ${name}</b><small>${desc}</small>`);
    const tt = t3 + 2.2 + j * 0.45;
    drawIn(tt, p, 0.3);
    show(tt + 0.15, d, { dy: 12 });
    tl.to(stations[k], { '--c': C.upd, duration: 0.2 }, tt);
    mapEls.push(p, d);
  });
  const legend = div(L, 'note', 120, 610, '<b>主线</b><br>沿着一次点击走完全程<br><br><b style="color:var(--upd)">深挖 × 3</b><br>停下来看原理和实战<br>每处都落回日常怎么写');
  show(t3 + 4.2, legend, { dy: 10 });
  mapEls.push(legend);

  // ---------- o_layout: every UI Composable -> Layout -> LayoutNode ----------
  const t4 = vs('o_layout') - 0.2;
  hide(t4, mapEls);
  H.heading(L, vs('o_layout') + 0.05, '从函数到 UI 树', '每个 UI 组件，最底层都会调 <em>Layout → LayoutNode</em>');

  // Left column: the high-level UI composables we just saw in Counter.kt
  const leftSpecs = [
    ['Column { … }', '纵向排列子项', C.col],
    ['CounterTile(…)', '自定义卡片组件', C.a1],
    ['BasicText("…")', '排版并绘制文本', C.a2],
    ['Box { … }', '+1 按钮容器', C.a3],
  ];
  const leftCards = leftSpecs.map(([nm, desc, col], i) => {
    const y = 282 + i * 120;
    const c = div(L, '', 110, y,
      `<b style="display:block;font:700 22px var(--mono);color:${col}">${nm}</b>` +
      `<small style="display:block;font:500 16px var(--sans);color:var(--ink2);margin-top:4px">${desc}</small>`,
      350, 92);
    Object.assign(c.style, {
      position: 'absolute',
      opacity: '0',
      padding: '16px 22px',
      borderRadius: '15px',
      background: 'var(--paper)',
      boxShadow: `var(--shadow), inset 0 0 0 2px color-mix(in srgb, ${col} 55%, transparent)`,
      boxSizing: 'border-box',
    });
    show(t4 + 0.35 + i * 0.14, c, { dx: -14, dy: 0 });
    return { el: c, cy: y + 46, col };
  });

  // Middle column: Layout() -> ReusableComposeNode(factory = LayoutNode.Constructor)
  const layCode = H.codeBox(L, `
@Composable inline fun Layout(
    content: @Composable () -> Unit,
    modifier: Modifier = Modifier,
    measurePolicy: MeasurePolicy,
) {
    val materialized = currentComposer.materialize(modifier)
    ReusableComposeNode<ComposeUiNode, Applier<Any>>(
        factory = ComposeUiNode.Constructor,   // → ::LayoutNode
        update = {
            set(measurePolicy, SetMeasurePolicy)
            set(materialized, SetModifier)
        },
        content = content
    )
}`, { x: 545, y: 265, w: 830, fs: 19, title: 'Layout.kt · androidx.compose.ui（简化）', ln: false });
  show(t4 + 1.1, layCode.el, { dy: 14 });
  const hFac = layCode.hl(8, 8, C.keep);
  const hUpd = layCode.hl(10, 11, C.upd);
  tl.set([hFac, hUpd], { opacity: 0 }, t4);
  fade(t4 + 2.0, hFac, 1, 0.3);
  fade(t4 + 2.8, hUpd, 0.9, 0.3);

  // Converging curves from the 4 UI composables into Layout.kt
  leftCards.forEach((c, i) => {
    const ty = 420 + i * 52;
    const p = path(ov, `M468,${c.cy} C506,${c.cy} 504,${ty} 538,${ty}`, c.col, { arrow: true, w: 2.8 });
    drawIn(t4 + 1.0 + i * 0.1, p, 0.35);
  });

  // Right column: the concrete LayoutNode instance created by factory
  const lnCard = div(L, '', 1455, 282,
    `<div style="padding:16px 22px;background:var(--keep);color:#fff;border-radius:16px 16px 0 0">` +
      `<b style="display:block;font:800 26px var(--mono)">LayoutNode</b>` +
      `<small style="display:block;font:500 16px var(--sans);opacity:.9;margin-top:3px">UI 树里的真实节点对象</small>` +
    `</div>` +
    `<div style="padding:20px 22px;display:flex;flex-direction:column;gap:14px;font-family:var(--sans)">` +
      `<div style="padding:12px 14px;border-radius:11px;background:rgba(217,119,6,.07);border:1px solid rgba(217,119,6,.3)">` +
        `<b style="display:block;font:700 17px var(--mono);color:var(--upd)">measurePolicy</b>` +
        `<span style="font-size:15px;color:var(--ink2)">决定怎么测量尺寸、摆子项</span>` +
      `</div>` +
      `<div style="padding:12px 14px;border-radius:11px;background:rgba(37,99,235,.06);border:1px solid rgba(37,99,235,.28)">` +
        `<b style="display:block;font:700 17px var(--mono);color:var(--a1)">nodes: NodeChain</b>` +
        `<span style="font-size:15px;color:var(--ink2)">挂载 Modifier.Node 链</span>` +
      `</div>` +
      `<div style="padding:12px 14px;border-radius:11px;background:rgba(13,148,136,.07);border:1px solid rgba(13,148,136,.32)">` +
        `<b style="display:block;font:700 17px var(--mono);color:var(--keep)">children: List&lt;LayoutNode&gt;</b>` +
        `<span style="font-size:15px;color:var(--ink2)">挂着子节点，递归连成 UI 树</span>` +
      `</div>` +
    `</div>`,
    355);
  Object.assign(lnCard.style, {
    position: 'absolute',
    opacity: '0',
    borderRadius: '18px',
    background: 'var(--paper)',
    boxShadow: 'var(--shadow-lg), inset 0 0 0 2px rgba(13,148,136,.45)',
    boxSizing: 'border-box',
  });
  const toNode = path(ov, `M1382,${layCode.y(8)} L1446,${layCode.y(8)}`, C.keep, { arrow: true, w: 4 });
  drawIn(t4 + 2.2, toNode, 0.35);
  show(t4 + 2.45, lnCard, { dx: 16, dy: 0 });

  // Bottom takeaway bridging straight to c09..c10 (LayoutNode tree)
  const layFoot = div(L, 'depnote', 110, 838,
    '<b>1 次 Layout 调用 = 种下 1 个 LayoutNode</b>　·　函数层层嵌套，就递归长出了下一页的 <b>LayoutNode 树</b>（不调 Layout 的 <code>ReusableContent</code> / <code>if</code> 不会产生节点）',
    1700);
  show(t4 + 3.4, layFoot, { dy: 8 });
});
