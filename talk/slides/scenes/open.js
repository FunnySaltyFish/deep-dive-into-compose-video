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
  const tags = div(L, 'covertags', 150, 650, ['跳过判定', '稳定性', 'LinkBuffer', 'Modifier.Node', '真机数据'].map((x) => `<span>${x}</span>`).join(''));
  const who = div(L, 'coverwho', 150, 800, '<b>FunnySaltyFish</b><span>Kotlin 2.4.21 · Compose 1.13.0</span>');
  show(t0, kick, { dy: 10 });
  show(t0 + 0.1, title, { dy: 30, d: 0.8, ease: 'expo.out' });
  show(t0 + 0.3, sub, { dy: 20 });
  show(t0 + 0.5, tags, { dy: 12 });
  show(t0 + 0.6, who, { dy: 12 });

  // the phone frame with the real Counter inside (Compose for Web, density ×2 = the video's mock)
  const phone = div(L, 'phone', 1240, 150, '');
  const screen = el('div', 'screen', phone);
  el('div', 'status', screen, '<span>9:41</span><span>5G<i></i></span>');
  const content = el('div', 'content', screen);
  const E = H.embed(content, { e: 'counter', z: 2, x: 0, y: 0, w: 472, h: 704, bare: true });
  E.box.style.opacity = 1;
  tl.fromTo(phone, { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', ...IR }, t0 + 0.3);

  // ---------- live ----------
  const t1 = vs('o_live');
  hide(t1, [kick, sub, tags, who]);
  tl.to(title, { opacity: 0, x: -40, duration: 0.4 }, t1);
  tl.to(phone, { left: 710, duration: 1, ease: 'power3.inOut' }, t1 + 0.1);
  const liveTag = div(L, 'livetag', 1290, 200, '<i></i>LIVE');
  const liveNote = div(L, 'note', 1290, 260, '这不是录屏：<br><b>Compose for Web</b><br>Kotlin/Wasm · 同一套 runtime');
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

  // ---------- env ----------
  const t2 = vs('o_env') - 0.2;
  hide(t2, [phone, liveTag, liveNote, ...marks]);
  H.heading(L, t2 + 0.1, '今天所有结论的前提', '版本写清楚，数据可复现');
  const vers = [
    ['Kotlin（含 Compose 编译器插件）', '2.4.21'], ['Compose · androidx runtime / ui / foundation', '1.13.0'],
    ['Compose Multiplatform（Web 嵌入）', '1.12.2'], ['真机', 'Redmi K30 Ultra · Android 12'], ['源码对照', 'sources.jar · kotlin v2.4.21 · androidx-main'],
  ];
  const vt = div(L, 'card2', 120, 300, `<h3>版本</h3>` + vers.map(([a, b]) => `<p class="kv"><span>${a}</span><b>${b}</b></p>`).join(''), 960);
  vt.style.setProperty('--c', C.a1);
  const who2 = div(L, 'card2', 1140, 300, `<h3>适合谁</h3><p>写过约一年 Compose<br>用过 <b>remember</b> / <b>State</b> / <b>LazyColumn</b><br>不需要读过源码</p>`, 660);
  who2.style.setProperty('--c', C.keep);
  const repo = div(L, 'card2', 1140, 640, `<h3>怎么复现</h3><p>Demo 开源 · <b>adb 一行命令</b>跑完<br>debug / release + R8 / LinkBuffer</p>`, 660);
  repo.style.setProperty('--c', C.upd);
  show(t2 + 0.4, vt, { dy: 16 }); show(t2 + 0.7, who2, { dy: 16 }); show(t2 + 1.0, repo, { dy: 16 });

  // ---------- map ----------
  const t3 = vs('o_map') - 0.2;
  hide(t3, [vt, who2, repo, ...L.querySelectorAll('.heading')]);
  H.heading(L, t3 + 0.1, '今天的路线', '沿着一次点击走完全程，<em>停下来挖四处</em>');
  const ST = ['点击', '状态', '调度', '重组', 'SlotTable', '应用', 'Modifier', '布局', '绘制'];
  const X0 = 170, GX = 197, Y = 470;
  const line = path(ov, `M${X0 - 40},${Y} L${X0 + GX * 8 + 40},${Y}`, C.edge2, { w: 6 });
  drawIn(t3 + 0.5, line, 1.2, 'power2.inOut');
  const stations = ST.map((s, i) => {
    const d = div(L, 'mapst', X0 + i * GX, Y, `<i></i><span>${s}</span>`);
    pop(t3 + 0.6 + i * 0.12, d, { s: 0.4, sfx: false });
    return d;
  });
  // [station, name, desc, minutes, card x, card y] — two rows so the drop lines never cross a card
  const DIG = [[3, '跳过判定', '$changed · 稳定性 · strong skipping · 实战排查', '12′', 430, 760], [4, 'LinkBuffer', '新一代 SlotTable · 真机实测', '4′', 860, 590],
    [6, '写 Modifier', 'composed vs Modifier.Node', '5′', 1190, 760], [8, '读取位置', '读在哪里，哪里重来', '2′', 1510, 590]];
  DIG.forEach(([k, name, desc, min, cx, cy], j) => {
    const x = X0 + k * GX;
    const p = path(ov, `M${x},${Y + 18} L${x},${cy - 6}`, C.upd, { w: 3, dash: '6 7' });
    const d = div(L, 'mapdig', cx, cy, `<b>★ ${name}<em>≈${min}</em></b><small>${desc}</small>`);
    const tt = t3 + 2.2 + j * 0.45;
    drawIn(tt, p, 0.3);
    show(tt + 0.15, d, { dy: 12 });
    tl.to(stations[k], { '--c': C.upd, duration: 0.2 }, tt);
  });
  const legend = div(L, 'note', 120, 600, '<b>旅程</b> ≈ 10 分钟<br>19 分钟视频的精华<br><br><b style="color:var(--upd)">深挖</b> ≈ 25 分钟<br>每处都以<br>“所以，日常开发……”结尾');
  show(t3 + 4.2, legend, { dy: 10 });
});
