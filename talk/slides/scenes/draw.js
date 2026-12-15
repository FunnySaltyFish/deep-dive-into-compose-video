/* 主线 布局与绘制：一页总览 —— 代码对照 + 布局 / 图层属性 / 绘制上屏三步 */
H.scene('kG', (L) => {
  const { tl, C, div, overlay, vs, show, fade, path, drawIn, codeBox } = H;
  const ov = overlay(L);

  const t = vs('g_layer') - 0.15;
  H.heading(L, vs('g_layer') + 0.05, '旅程 · 布局与绘制', '最后一步：从代码到像素的 <em>三件事</em>', { color: C.a1 });

  // Left top: actual CounterTile code so the audience sees which lines drive each phase
  const code = codeBox(L, `
CounterTile(
    label = "$prefix $n",
    modifier = Modifier
        .width(200.dp).height(80.dp)
        .graphicsLayer { alpha = …; scaleX = … }
        .then(decoration)          // background ⇄ border
        .padding(if (even) 12.dp else 20.dp)
)`, { x: 110, y: 265, w: 760, fs: 20, title: 'CounterTile · 哪几行触发了后续阶段？', ln: false });
  show(t + 0.25, code.el, { dy: 14 });
  const hLay = [code.hl(4, 4, C.a3), code.hl(7, 7, C.a3)];
  const hLyr = code.hl(5, 5, C.upd);
  const hDrw = [code.hl(2, 2, C.a1), code.hl(6, 6, C.a1)];
  tl.set([...hLay, hLyr, ...hDrw], { opacity: 0 }, t);

  // Left bottom: before -> after card preview
  const cmp = div(L, '', 110, 610,
    `<div style="font-size:15px;font-weight:700;letter-spacing:.08em;color:var(--ink3);margin-bottom:16px">最终画面变化</div>` +
    `<div style="display:flex;align-items:center;justify-content:space-between;gap:18px">` +
      `<div style="flex:1;height:132px;border-radius:16px;background:#dcf5e6;border:1.5px solid rgba(13,148,136,.35);display:grid;place-items:center;font:700 30px var(--sans);color:var(--ink)">Even 0</div>` +
      `<div style="font:800 34px var(--mono);color:var(--ink3)">→</div>` +
      `<div style="flex:1;height:132px;border-radius:16px;background:#fff;border:2.5px solid #5b8def;display:grid;place-items:center;font:700 28px var(--sans);color:rgba(27,34,48,.72);transform:scale(.93);box-shadow:0 6px 16px rgba(59,130,246,.12)">Odd 1</div>` +
    `</div>` +
    `<div style="margin-top:16px;font-size:18px;color:var(--ink2)">边框换了 · 变淡缩小 · 按钮下移 —— <b>一次点击全程走完</b></div>`,
    760);
  Object.assign(cmp.style, {
    position: 'absolute',
    opacity: '0',
    padding: '22px 26px',
    borderRadius: '18px',
    background: 'var(--paper)',
    border: '1px solid var(--line)',
    boxShadow: 'var(--shadow)',
    fontFamily: 'var(--sans)',
    boxSizing: 'border-box',
  });
  show(t + 4.0, cmp, { dy: 12 });

  // Right: 3 concise pipeline stage cards connected top-to-bottom
  const stages = [
    {
      y: 265, c: C.a3, hl: hLay, delay: 0.9,
      num: '①', title: '布局 · 测量与放置', tag: 'width / height / padding',
      body: '确定每个 <code>LayoutNode</code> 的尺寸与坐标；分支多了一行，Column 放置时把按钮往下挪。<br><b>组合被跳过 ≠ 位置不动</b>，按钮位置照样更新。',
    },
    {
      y: 478, c: C.upd, hl: [hLyr], delay: 2.1,
      num: '②', title: '图层 · RenderNode 属性', tag: 'graphicsLayer',
      body: '独立图层底层是 <code>RenderNode</code>（存<b>属性 + 显示列表</b>）。<br>若只改 <code>alpha</code> / <code>scale</code> 等属性，<b>绘制指令一行都不用重录</b>，合成阶段直接处理。',
    },
    {
      y: 691, c: C.a1, hl: hDrw, delay: 3.3,
      num: '③', title: '绘制 · 显示列表 → GPU 上屏', tag: 'border / text',
      body: '这次边框和文字也变了 → 沿节点链重录绘制指令（还不是像素），<br>主线程交棒 <b>RenderThread → GPU 合成 → 屏幕出现 Odd 1</b>。',
    },
  ];
  const cards = stages.map((s) => {
    const el = div(L, 'card2', 930, s.y,
      `<div style="display:flex;align-items:baseline;justify-content:space-between;gap:16px;margin-bottom:8px">` +
        `<h3 style="margin:0;font-size:27px">${s.num} ${s.title}</h3>` +
        `<code style="font-size:16px;color:var(--ink2)">${s.tag}</code>` +
      `</div>` +
      `<p style="font-size:20px;line-height:1.58;margin:0">${s.body}</p>`,
      880);
    el.style.setProperty('--c', s.c);
    el.style.padding = '20px 26px';
    el.style.minHeight = '166px';
    el.style.boxSizing = 'border-box';
    show(t + s.delay, el, { dx: 16, dy: 0 });
    fade(t + s.delay, s.hl, 0.9, 0.3);
    return el;
  });

  // Downward connectors between the 3 stages
  [[434, 474, 2.0], [647, 687, 3.2]].forEach(([y1, y2, delay]) => {
    const p = path(ov, `M1370,${y1} L1370,${y2}`, C.line, { arrow: true, w: 3 });
    drawIn(t + delay, p, 0.25);
  });

  // Bottom bridge note to section 07 (读取位置)
  const warn = div(L, 'depnote', 110, 922,
    '<b>提醒</b>：代码返回、GPU 合成、像素上屏不是同一时刻，量性能别混在一起　·　<b>铺垫</b>：只改图层属性连绘制都能跳过 → 下一节看<b>读取位置</b>',
    1700);
  show(t + 4.4, warn, { dy: 8 });
});
