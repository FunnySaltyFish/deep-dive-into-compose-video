/* 收尾：6 件事 · 谢谢 */
H.scene('kZ', (L) => {
  const { tl, C, el, div, vs, show, pop, hide, IR } = H;
  const all = [];
  const keep = (...xs) => { all.push(...xs.flat()); return xs.length === 1 ? xs[0] : xs; };
  const clear = (t) => { hide(t, all.slice()); all.length = 0; };

  // ================= z_list =================
  let t = vs('z_list');
  keep(H.heading(L, t + 0.05, '今天的实践清单', '回去就能用上的 <em>6 条建议</em>'));
  const items = [
    ['先测量，再优化', 'Inspector 看重组 / 跳过次数定性；帧耗时只在 release + R8 上测', C.a1],
    ['打开编译器报告，盯住 unstable', '数据层模块的类型：UI 模型或 stability_config.conf', C.keep],
    ['不要原地修改传给 Composable 的对象', 'Strong skipping 下会跳过、显示旧值：copy() 或放进 State', C.gone],
    ['高频变化，推迟读取', '传 () -> T，在 offset { } / graphicsLayer { } / drawBehind { } 里读', C.upd],
    ['自定义 Modifier 用 Modifier.Node', '只组合现有修饰符就写普通扩展函数；别用不带 key 的 composed', C.a2],
    ['列表给稳定的 key', '让 Compose 认出“同一个东西换了位置”：GapBuffer 和 LinkBuffer 下都重要', C.a3],
  ];
  items.forEach(([a, b, c], i) => {
    const x = 140 + (i % 2) * 830, y = 290 + Math.floor(i / 2) * 230;
    const e = keep(div(L, 'todo', x, y, `<span>${i + 1}</span><div><b>${a}</b><small>${b}</small></div>`, 790));
    e.style.setProperty('--c', c);
    show(t + 0.5 + i * 0.7, e, { dy: 14 });
  });

  // ================= z_thanks =================
  t = vs('z_thanks') - 0.2;
  clear(t);
  const ty = keep(div(L, 'thanks', 0, 210, '谢谢 · Q&amp;A', 1920));
  const tq = keep(div(L, 'four', 0, 380, '下次写 <code>remember</code>，想想它住在<em>表里的哪一格</em>', 1920));
  tq.style.fontSize = '40px';
  const repo = keep(div(L, 'repo repo-qr', 380, 520,
    `<img class="qr" src="media/repo-qr.svg" alt="GitHub 仓库二维码" width="220" height="220"><div class="rinfo"><b>github.com/FunnySaltyFish/deep-dive-into-compose-video</b><span>扫码获取源码 · Demo · 19 分钟完整视频</span></div>`,
    1160));
  show(t + 0.2, ty, { dy: 24, d: 0.6 }); show(t + 0.55, tq, { dy: 14 }); show(t + 0.9, repo, { dy: 12 });
});
