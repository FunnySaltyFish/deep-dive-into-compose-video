/* 收尾：6 件事 · 4 句话 · 谢谢 */
H.scene('kZ', (L) => {
  const { tl, C, el, div, vs, show, pop, hide, IR } = H;
  const all = [];
  const keep = (...xs) => { all.push(...xs.flat()); return xs.length === 1 ? xs[0] : xs; };
  const clear = (t) => { hide(t, all.slice()); all.length = 0; };

  // ================= z_list =================
  let t = vs('z_list');
  keep(H.heading(L, t + 0.05, '把今天的“所以”收到一起', '明天上班就能做的 <em>6 件事</em>'));
  const items = [
    ['先测量，再优化', 'Inspector 看重组 / 跳过次数定性；帧耗时只在 release + R8 上测', C.a1],
    ['打开编译器报告，盯住 unstable', '数据层模块的类型：UI 模型或 stability_config.conf', C.keep],
    ['不要原地修改传给 Composable 的对象', 'Strong skipping 下会跳过、显示旧值：copy() 或放进 State', C.gone],
    ['高频变化，推迟读取', '传 () -> T，在 offset { } / graphicsLayer { } / drawBehind { } 里读', C.upd],
    ['自定义 Modifier 用 Modifier.Node', '只组合现有修饰符就写普通扩展函数；别用不带 key 的 composed', C.a2],
    ['列表给 key，大量重排评估 LinkBuffer', 'debug 开开关对比，release 用 R8 规则；仍是实验性的', C.a3],
  ];
  items.forEach(([a, b, c], i) => {
    const x = 140 + (i % 2) * 830, y = 290 + Math.floor(i / 2) * 230;
    const e = keep(div(L, 'todo', x, y, `<span>${i + 1}</span><div><b>${a}</b><small>${b}</small></div>`, 790));
    e.style.setProperty('--c', c);
    show(t + 0.5 + i * 0.7, e, { dy: 14 });
  });

  // ================= z_four =================
  t = vs('z_four') - 0.2;
  clear(t);
  const S = [['读在哪里，', '哪里重来'], ['用 equals 还是 ===，', '由类型决定'], ['Modifier ', '要能比较'], ['先 release + R8，', '再谈性能']];
  S.forEach(([a, b], i) => {
    const e = keep(div(L, 'four', 0, 220 + i * 170, `${a}<em>${b}</em>`, 1920));
    show(t + 0.3 + i * 0.8, e, { dy: 20, d: 0.6 });
  });

  // ================= z_thanks =================
  t = vs('z_thanks') - 0.2;
  clear(t);
  const ty = keep(div(L, 'thanks', 0, 300, '谢谢 · Q&amp;A', 1920));
  const tq = keep(div(L, 'four', 0, 470, '下次写 <code>remember</code>，想想它住在<em>表里的哪一格</em>', 1920));
  tq.style.fontSize = '40px';
  const repo = keep(div(L, 'repo', 0, 640, '<b>github.com/FunnySaltyFish/deep-dive-into-compose-video</b><span>源码 · Demo · 全部数据 · 19 分钟原视频 · 代码 MIT · 内容 CC BY-NC 4.0</span>', 1920));
  show(t + 0.3, ty, { dy: 24, d: 0.7 }); show(t + 1.0, tq, { dy: 14 }); show(t + 1.8, repo, { dy: 10 });
});
