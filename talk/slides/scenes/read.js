/* 深挖四：读取位置 —— 同一个进度条，在函数体里读 vs 在 drawBehind 里读 */
H.scene('kD', (L) => {
  const { tl, C, el, div, vs, show, pop, hide, IR } = H;
  const all = [];
  const keep = (...xs) => { all.push(...xs.flat()); return xs.length === 1 ? xs[0] : xs; };
  const clear = (t) => { hide(t, all.slice()); all.length = 0; };

  // ================= r_live =================
  let t = vs('r_live');
  keep(H.heading(L, t + 0.05, '同一个无限进度条，两种读法', '读在函数体里，<em>整页每帧重组</em>', { color: C.upd }));
  const E = H.embed(L, { e: 'read', z: 1.9, x: 120, y: 300, w: 1180, h: 580 });
  keep(E.box);
  show(t + 0.3, E.box, { dy: 18 });
  E.reset(t + 0.4);
  const a = keep(div(L, 'side', 1370, 300, '<b class="hot">val p = progress</b><span>读取登记在 Screen 的作用域<br>→ 每帧整页重组</span>'));
  const b = keep(div(L, 'side', 1370, 520, '<b class="ok">{ progress.value }</b><span>lambda 实例不变 → 子组件跳过<br>读取登记在<b>绘制</b>阶段 → 只重画</span>'));
  const dev = keep(div(L, 'devnum', 1370, 760, '<small>真机 · 3 秒内 Screen 重组</small><b class="hot">183</b><em>vs</em><b class="ok">1</b>'));
  show(t + 1.2, a, { dx: -14, dy: 0 }); show(t + 3.4, b, { dx: -14, dy: 0 }); show(t + 6.0, dev, { dy: 10 });

  // ================= r_table =================
  t = vs('r_table') - 0.2;
  clear(t);
  keep(H.heading(L, t + 0.25, '把读取推迟到真正需要的阶段', '想改什么，<em>就在哪里读</em>', { color: C.upd }));
  const PH = ['组合', '布局', '绘制'];
  const rows = [
    ['内容 / 结构', '函数体里读', [1, 1, 1], C.a2],
    ['位置 / 尺寸', 'offset { } · layout { }', [0, 1, 1], C.a3],
    ['颜色 / 透明 / 变换', 'drawBehind { } · graphicsLayer { }', [0, 0, 1], C.a1],
  ];
  const hdr = keep(div(L, 'phead', 1150, 300, PH.map((p) => `<span>${p}</span>`).join('')));
  show(t + 0.5, hdr, { dy: 6 });
  rows.forEach(([w, where, on, c], i) => {
    const r = keep(div(L, 'prow', 140, 360 + i * 170, `<div class="w"><b>${w}</b><code>${where}</code></div>` + on.map((v) => `<i class="${v ? 'on' : ''}"></i>`).join('')));
    r.style.setProperty('--c', c);
    show(t + 0.8 + i * 0.9, r, { dx: -16, dy: 0 });
  });
});
