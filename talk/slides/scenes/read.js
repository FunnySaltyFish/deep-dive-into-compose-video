/* 深挖三：读取位置 —— 同一个进度条，在函数体里读 vs 在 drawBehind 里读 */
H.scene('kD', (L) => {
  const { tl, C, div, vs, show, hide } = H;
  const all = [];
  const keep = (...xs) => { all.push(...xs.flat()); return xs.length === 1 ? xs[0] : xs; };
  const clear = (t) => { hide(t, all.slice()); all.length = 0; };

  // ================= r_code: the code first =================
  let t = vs('r_code') - 0.2;
  const hR = keep(H.heading(L, vs('r_code') + 0.05, '同一个无限进度条，两种读法', '只差一个地方：<em>在哪儿读 progress</em>', { color: C.upd }));
  const ca = H.codeBox(L, `
@Composable fun Screen() {
    val progress by rememberProgress()
    val p = progress          // 组合阶段读
    Bar(p)                    // 参数每帧都变
}`, { x: 1010, y: 280, w: 810, fs: 19, title: '左 · 读在函数体里', ln: false });
  const cb = H.codeBox(L, `
@Composable fun Screen() {
    val progress = rememberProgress()  // 不读
    Bar({ progress.value })   // lambda 实例不变
}
@Composable fun Bar(p: () -> Float) = Box(
    Modifier.drawBehind {
        drawRect(color, Size(size.width * p(), size.height))
    })                        // 绘制阶段才读`, { x: 1010, y: 540, w: 810, fs: 19, title: '右 · 读在 drawBehind 里', ln: false });
  keep(ca.el, cb.el);
  show(t + 0.3, ca.el, { dx: 20, dy: 0 });
  const ha = keep(ca.hl(3, 4, C.gone)); tl.set(ha, { opacity: 0 }, t); H.fade(t + 1.4, ha, 1);
  show(t + 3.0, cb.el, { dx: 20, dy: 0 });
  const hb1 = keep(cb.hl(3, 3, C.keep)), hb2 = keep(cb.hl(6, 8, C.keep));
  tl.set([hb1, hb2], { opacity: 0 }, t); H.fade(t + 4.0, hb1, 1); H.fade(t + 5.4, hb2, 1);
  const hint = keep(div(L, 'side', 140, 420, '<b class="hot">左：Screen 里读</b><span>读取登记在 Screen 的作用域<br>→ 每帧整页重组</span>'));
  const hint2 = keep(div(L, 'side', 140, 640, '<b class="ok">右：只传 lambda</b><span>子组件跳过；读取登记在<b>绘制</b>阶段<br>→ 每帧只重画</span>'));
  show(t + 2.0, hint, { dx: -14, dy: 0 }); show(t + 6.2, hint2, { dx: -14, dy: 0 });

  // ================= r_live: run it =================
  t = vs('r_live') - 0.2;
  hide(t, [hint, hint2]);
  H.swap(t + 0.2, hR.querySelector('h2'), '读在函数体里，<em>整页每帧重组</em>', { sfx: false });
  const E = H.embed(L, { e: 'read', z: 1.45, x: 100, y: 280, w: 880, h: 560 });
  keep(E.box);
  show(t + 0.3, E.box, { dy: 18 });
  E.reset(t + 0.4);
  const dev = keep(div(L, 'devnum', 140, 880, '<small>真机 · 3 秒内 Screen 重组</small><b class="hot">183</b><em>vs</em><b class="ok">1</b>'));
  dev.style.width = '800px';
  show(t + 6.0, dev, { dy: 10 });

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
