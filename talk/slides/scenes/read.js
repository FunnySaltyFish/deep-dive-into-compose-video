/* 深挖三：读取位置 —— 同一个进度条，在函数体里读 vs 在 drawBehind 里读 */
H.scene('kD', (L) => {
  const { tl, C, div, vs, show, hide } = H;
  const all = [];
  const keep = (...xs) => { all.push(...xs.flat()); return xs.length === 1 ? xs[0] : xs; };
  const clear = (t) => { hide(t, all.slice()); all.length = 0; };

  // ================= r_code: code + live demo side by side =================
  let t = vs('r_code') - 0.2;
  const hR = keep(H.heading(L, vs('r_code') + 0.05, '同一个无限进度条，两种读法', '只差一个地方：<em>在哪儿读 progress</em>', { color: C.upd }));

  // Left: live Compose embed + real-device summary
  const E = H.embed(L, { e: 'read', z: 1.45, x: 100, y: 265, w: 880, h: 560 });
  keep(E.box);
  show(t + 0.25, E.box, { dy: 16 });
  E.reset(t + 0.35);
  const dev = keep(div(L, 'devnum', 140, 860, '<small>真机 · 3 秒内 Screen 重组</small><b class="hot">183</b><em>vs</em><b class="ok">1</b>'));
  dev.style.width = '800px';
  show(t + 2.8, dev, { dy: 10 });

  // Right: the two code boxes, each carrying its own conclusion strip inside the card
  const attachFoot = (boxEl, html, col) => {
    const f = document.createElement('div');
    f.innerHTML = html;
    Object.assign(f.style, {
      marginTop: '14px',
      padding: '12px 24px',
      borderTop: `1px solid color-mix(in srgb, ${col} 22%, transparent)`,
      background: `color-mix(in srgb, ${col} 6%, transparent)`,
      font: '500 18px/1.45 var(--sans)',
      color: 'var(--ink2)',
    });
    boxEl.style.paddingBottom = '0';
    boxEl.style.overflow = 'hidden';
    boxEl.appendChild(f);
  };
  const ca = H.codeBox(L, `
@Composable fun Screen() {
    val progress by rememberProgress()
    val p = progress          // 组合阶段读
    Bar(p)                    // 参数每帧都变
}`, { x: 1010, y: 265, w: 810, fs: 19, title: '左 · 读在函数体里', ln: false });
  attachFoot(ca.el, '<b style="color:var(--gone)">左：Screen 里读</b>　读取登记在 Screen 作用域 → <b>每帧整页重组</b>', C.gone);

  const cb = H.codeBox(L, `
@Composable fun Screen() {
    val progress = rememberProgress()  // 不读
    Bar({ progress.value })   // lambda 实例不变
}
@Composable fun Bar(p: () -> Float) = Box(
    Modifier.drawBehind {
        drawRect(color, Size(size.width * p(), size.height))
    })                        // 绘制阶段才读`, { x: 1010, y: 552, w: 810, fs: 19, title: '右 · 读在 drawBehind 里', ln: false });
  attachFoot(cb.el, '<b style="color:var(--keep)">右：只传 lambda</b>　子组件跳过；读取登记在<b>绘制阶段</b> → <b>每帧只重画</b>', C.keep);

  keep(ca.el, cb.el);
  show(t + 0.35, ca.el, { dx: 18, dy: 0 });
  const ha = keep(ca.hl(3, 4, C.gone)); tl.set(ha, { opacity: 0 }, t); H.fade(t + 0.9, ha, 1);
  show(t + 1.2, cb.el, { dx: 18, dy: 0 });
  const hb1 = keep(cb.hl(3, 3, C.keep)), hb2 = keep(cb.hl(6, 8, C.keep));
  tl.set([hb1, hb2], { opacity: 0 }, t); H.fade(t + 1.7, hb1, 1); H.fade(t + 2.1, hb2, 1);

  // ================= r_table =================
  t = vs('r_table') - 0.2;
  clear(t);
  keep(H.heading(L, t + 0.25, '把读取推迟到真正需要的阶段', '想改什么，<em>就在哪里读</em>', { color: C.upd }));
  const PH = ['组合', '布局', '绘制'];
  const rows = [
    ['内容 / 结构', '函数体里读', 'Text("$count") · if (odd) { … }', [1, 1, 1], C.a2],
    ['位置 / 尺寸', 'offset { } · layout { }', 'Modifier.offset { IntOffset(x(), 0) }', [0, 1, 1], C.a3],
    ['颜色 / 透明 / 变换', 'drawBehind { } · graphicsLayer { }', 'Modifier.graphicsLayer { alpha = a() }', [0, 0, 1], C.a1],
  ];
  // the stage columns sit at the right end of each row (row: x 120, w 1680, right padding 30)
  const hdr = keep(div(L, 'phead', 120 + 1680 - 30 - 3 * 180 - 2 * 20, 300, PH.map((p) => `<span>${p}</span>`).join('')));
  show(t + 0.5, hdr, { dy: 6 });
  rows.forEach(([w, where, ex, on, c], i) => {
    const r = keep(div(L, 'prow', 120, 360 + i * 180, `<div class="w"><b>${w}</b><code>${where}</code><code class="ex">${ex}</code></div>` + on.map((v) => `<i class="${v ? 'on' : ''}"></i>`).join('')));
    r.style.setProperty('--c', c);
    show(t + 0.8 + i * 0.9, r, { dx: -16, dy: 0 });
  });
  const leg = keep(div(L, 'note', 120, 920, '色块 = 这个值变了以后，<b>会重新执行的阶段</b>。lambda 版本把读取推迟到它被调用的阶段，前面的阶段就不用跟着重来'));
  leg.style.fontSize = '22px';
  show(t + 3.8, leg, { dy: 6 });
});
