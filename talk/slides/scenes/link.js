/* 深挖二：LinkBuffer —— 内存布局、反转对比、真机数据、怎么打开 */
H.scene('kB', (L) => {
  const { tl, C, el, div, overlay, svgEl, vs, show, pop, hide, fade, path, drawIn, travel, blk, tag, codeBox, swap, IR } = H;
  const ov = overlay(L);
  const all = [];
  const keep = (...xs) => { all.push(...xs.flat()); return xs.length === 1 ? xs[0] : xs; };
  const clear = (t) => { hide(t, all.slice()); all.length = 0; };
  const head = (id, k, h) => keep(H.heading(L, vs(id) + 0.05, k, h, { color: C.upd }));

  // ================= b_struct: memory layout =================
  let t = vs('b_struct');
  head('b_struct', '两种 SlotTable，在内存里长什么样', '多花 <em>1 个 Int</em>，换来“放在哪儿都行”');
  const F1 = [['key', C.col], ['flags', C.col], ['parent', C.a1], ['size', C.gone], ['data', C.col]];
  const F2 = [['key', C.col], ['next', C.keep], ['parent', C.a1], ['child', C.keep], ['flags', C.col], ['slotRange', C.col]];
  const row = (y, title, sub, F, color) => {
    const h = keep(div(L, 'structh', 140, y, `<b>${title}</b><small>${sub}</small>`));
    h.style.setProperty('--c', color);
    const cells = keep(F.map(([n, c], i) => { const e = div(L, 'field', 560 + i * 200, y, n, 188, 76); e.style.setProperty('--c', c); return e; }));
    return [h, cells];
  };
  const [h1, c1] = row(310, 'GapBuffer', '每个 group 5 个 Int', F1, C.gone);
  const [h2, c2] = row(560, 'LinkBuffer', '每个 group 6 个 Int', F2, C.keep);
  show(t + 0.3, h1, { dx: -16, dy: 0 });
  c1.forEach((c, i) => pop(t + 0.5 + i * 0.1, c, { s: 0.7, sfx: false }));
  const n1 = keep(div(L, 'note', 560, 410, '位置 = 数组下标 · 子树靠 <b style="color:var(--gone)">size</b> 表示 → <b>整棵子树必须连续</b>'));
  show(t + 1.6, n1, { dy: 8 });
  show(t + 3.0, h2, { dx: -16, dy: 0 });
  c2.forEach((c, i) => pop(t + 3.2 + i * 0.1, c, { s: 0.7, sfx: false }));
  [1, 3].forEach((k) => tl.to(c2[k], { boxShadow: `0 0 0 4px ${C.keep}, 0 10px 24px rgba(13,148,136,.25)`, duration: 0.3 }, t + 4.2));
  const n2 = keep(div(L, 'note', 560, 660, '孩子是链表（<b style="color:var(--keep)">child</b> → <b style="color:var(--keep)">next</b> → …）· 删掉的 group 进 <b>free list</b> · slots <b>bump 分配</b>，不够再压缩'));
  show(t + 4.6, n2, { dy: 8 });
  const src = keep(div(L, 'note', 140, 930, '来源：runtime 1.13.0 sources · <code>SlotTable</code>（GapBuffer）与 <code>LinkBuffer</code> 两套实现'));
  src.style.fontSize = '19px';
  show(t + 5.4, src, { dy: 6 });

  // ================= b_rev: reverse, side by side =================
  t = vs('b_rev') - 0.2;
  clear(t);
  head('b_rev', '反转一个列表', 'GapBuffer <em>搬家</em>，LinkBuffer <em>改链接</em>');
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
  const fair = keep(div(L, 'depnote', 140, 940, '公平地说：组合大多是<b>从头到尾顺序读写</b>，连续内存最快 —— 这正是 gap buffer 当初被选中的原因', 1640));
  show(T2 + 2.6, fair, { dy: 8 });

  // ================= b_bench =================
  t = vs('b_bench') - 0.2;
  clear(t);
  head('b_bench', '真机实测 · 600 个带 key 的行 · release + R8', '反转：<em>112.3 → 7.8 ms</em>，14 倍');
  const ops = [['反转', 112.3, 7.8, '14×'], ['删前 100 / 加回', 82.2, 9.9, '8×'], ['末尾移到开头', 4.45, 3.11, ''], ['只改文字（对照）', 17.2, 23.2, '略慢']];
  const bb = [];
  ops.forEach(([n, g, l, r], i) => {
    const y = 300 + i * 158;
    const lb = keep(div(L, 'opname', 140, y + 18, `${n}${r ? `<em>${r}</em>` : ''}`));
    const rows = H.bars(L, 480, y, 1240, [{ label: 'GapBuffer', v: g, color: C.gone, text: `${g} ms` }, { label: 'LinkBuffer', v: l, color: C.keep, text: `${l} ms` }], { lw: 160, rh: 58, max: 112.3 });
    keep(rows, lb);
    bb.push([lb, rows]);
  });
  bb.forEach(([lb, rows], i) => { show(t + 0.5 + i * 1.1, lb, { dx: -10, dy: 0 }); rows.forEach((r, k) => r.grow(t + 0.6 + i * 1.1 + k * 0.2)); });
  const bn = keep(div(L, 'note', 140, 960, '动画阶段（重组 + 应用）中位数 · FrameMetrics · 非 lazy 的 Column，刻意放大的场景 · <b>没有结构变化时没有优势</b>'));
  bn.style.fontSize = '20px';
  show(t + 5.0, bn, { dy: 6 });

  // ================= b_how =================
  t = vs('b_how') - 0.2;
  clear(t);
  head('b_how', '想试试？', 'R8 包里，<em>运行时开关是无效的</em>');
  const k1 = codeBox(L, `
// 必须在第一次 setContent 之前，之后不能再改
ComposeRuntimeFlags.isLinkBufferComposerEnabled = true
setContent { App() }`, { x: 120, y: 290, w: 860, fs: 21, title: 'debug · MainActivity.kt' });
  const k2 = codeBox(L, `
-assumevalues public class
        androidx.compose.runtime.ComposeRuntimeFlags {
    static boolean isLinkBufferComposerEnabled()
        return true;
}`, { x: 120, y: 520, w: 860, fs: 20, title: 'release · proguard-linkbuffer.pro' });
  keep(k1.el, k2.el);
  show(t + 0.3, k1.el, { dy: 14 }); show(t + 1.4, k2.el, { dy: 14 });
  const exp = keep(div(L, 'card2', 1040, 290, `<h3>我们实测过</h3><p>给 R8 包传了打开的参数，日志里依然是：</p><pre class="mini-code">SLOT[release+R8|<b class="hot">GapBuffer</b>] …</pre><p>源码：minified 时 getter 直接返回默认值，<b>赋值是 no-op</b>。只有 R8 规则能打开它</p>`, 760));
  exp.style.setProperty('--c', C.gone);
  show(t + 2.6, exp, { dx: 16, dy: 0 });
  const now = keep(div(L, 'depnote', 120, 860, '<b>现状</b>：Compose 1.13.0 和 2026-11 的 androidx-main，默认都还<b>关闭</b>，属于 <code>@ExperimentalComposeApi</code>', 1680));
  show(t + 4.2, now, { dy: 8 });

  // ================= b_take =================
  t = vs('b_take') - 0.2;
  clear(t);
  const tk = H.takeaway(L, [
    ['列表一定给稳定的 key', 'key 让 Compose 认出“同一个 group 换了位置”，才能只改链接 —— GapBuffer 下一样重要'],
    ['大量重排的页面，评估 LinkBuffer', 'debug 里开开关对比，release 用 R8 规则；它仍是实验性的，先别无脑全开'],
  ], 260, 300, 1400);
  keep(tk.card);
  show(t + 0.3, tk.card, { dy: 20 });
  tk.rows.forEach((r, i) => show(t + 0.9 + i * 0.9, r, { dx: -14, dy: 0 }));
});
