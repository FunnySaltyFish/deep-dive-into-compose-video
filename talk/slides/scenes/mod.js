/* 深挖二（主线的 Element + Node、materialize 两页在 node.js）：自己写 Modifier —— composed 还是 Modifier.Node */
H.scene('kC', (L) => {
  const { tl, C, el, div, overlay, vs, show, pop, hide, fade, path, drawIn, travel, blk, tag, codeBox, swap, IR } = H;
  const ov = overlay(L);
  const all = [];
  const keep = (...xs) => { all.push(...xs.flat()); return xs.length === 1 ? xs[0] : xs; };
  const clear = (t) => { hide(t, all.slice()); all.length = 0; };
  const head = (id, k, h) => keep(H.heading(L, vs(id) + 0.05, k, h, { color: C.upd }));
  const card = (html, x, y, w, color) => { const c = div(L, 'card2', x, y, html, w); c.style.setProperty('--c', color); return keep(c); };

  // ================= m_three =================
  let t = vs('m_three');
  const h3 = head('m_three', '自己写 Modifier', '除了刚见过的 Modifier.Node，还有<em>两种常见写法</em>');
  const preS = 'font-size:20px;line-height:1.65;padding:18px 22px;margin:18px 0 22px;border-radius:14px';
  const secS = 'border-top:1px solid var(--line);padding-top:18px;margin-top:4px';
  const kS = 'font-size:15px;font-weight:700;letter-spacing:.08em;color:var(--ink3);margin-bottom:10px';
  const w1 = card(
    `<h3 style="font-size:34px">① 普通扩展函数<small>无状态组合</small></h3>` +
    `<pre class="mini-code" style="${preS}">fun Modifier.cardStyle() = this
    .padding(12.dp)
    .background(Gray, RoundedCornerShape(12.dp))
    .clip(RoundedCornerShape(12.dp))</pre>` +
    `<div style="${secS}">` +
      `<div style="${kS}">适用场景</div>` +
      `<p style="font-size:23px;line-height:1.65"><b>不读状态、无需 remember</b>，只是把现有修饰符串起来复用</p>` +
      `<p style="font-size:21px;color:var(--ink3);margin-top:8px">例：统一卡片圆角、背景、间距、阴影等纯外观封装</p>` +
    `</div>` +
    `<div class="pill good" style="margin-top:auto;align-self:flex-start">✓ 够用就别套，直接用</div>`,
    120, 270, 800, C.a1);
  const w2 = card(
    `<h3 style="font-size:34px">② composed { }<small>有状态工厂（旧写法）</small></h3>` +
    `<pre class="mini-code" style="${preS}">fun Modifier.pressScale() = composed {
    val src = remember { MutableInteractionSource() }
    val pressed by src.collectIsPressedAsState()
    graphicsLayer { scaleX = if (pressed) 0.96f else 1f }
}</pre>` +
    `<div style="${secS}">` +
      `<div style="${kS}">适用场景（过去）</div>` +
      `<p style="font-size:23px;line-height:1.65"><b>需要读状态 / 记状态</b>（<code>remember</code>、动画、<code>CompositionLocal</code>）</p>` +
      `<p style="font-size:21px;color:var(--ink3);margin-top:8px">例：早期 <code>clickable</code> 读取手势、按压、焦点等状态并联动反馈</p>` +
    `</div>` +
    `<div class="pill bad" style="margin-top:auto;align-self:flex-start">✗ 官方已不再推荐</div>`,
    1000, 270, 800, C.gone);
  [w1, w2].forEach((c) => Object.assign(c.style, {
    display: 'flex',
    flexDirection: 'column',
    minHeight: '640px',
    padding: '32px 36px',
    boxSizing: 'border-box',
  }));
  const bad = w2.querySelector('.pill.bad');
  show(t + 0.4, w1, { dy: 18 });
  show(t + 1.2, w2, { dy: 18 });
  tl.set(bad, { opacity: 0 }, t);
  // m_bad: mark composed as deprecated and pose the question directly
  pop(vs('m_bad') + 0.1, bad, { s: 0.6 });
  tl.to(w2, { opacity: 0.78, duration: 0.3 }, vs('m_bad') + 0.5);
  swap(vs('m_bad') + 0.6, h3.querySelector('h2'), 'composed 用了好多年，<em>为什么不推荐了？</em>', { sfx: false });

  // ================= m_composed: an IOU on the chain, cashed in by materialize =================
  t = vs('m_composed') - 0.2;
  clear(t);
  const hC = head('m_composed', 'composed 做了什么 · 问题一', '链上放的不是 Element，是一张<em>欠条</em>');
  const src = codeBox(L, `
fun Modifier.composed(factory: @Composable Modifier.() -> Modifier) =
    this.then(ComposedModifier(inspectorInfo, factory))

private open class ComposedModifier(…, val factory: …) : Modifier.Element
    // 不带 key 的版本：没有重写 equals → 只认实例

// 带 key 的版本：equals 比的是 key
fun Modifier.composed(key1: Any?, factory: …) =
    this.then(KeyedComposedModifier1(fqName, key1, inspectorInfo, factory))`, { x: 110, y: 280, w: 1050, fs: 20, title: 'ComposedModifier.kt · ui 1.13.0（节选）' });
  keep(src.el);
  show(t + 0.3, src.el, { dy: 14 });
  const hF = keep(src.hl(1, 2, C.upd)), hA = keep(src.hl(4, 5, C.gone)), hB = keep(src.hl(7, 9, C.keep));
  tl.set([hF, hA, hB], { opacity: 0 }, t);
  fade(t + 0.9, hF, 1);
  // right: the IOU lane (what materialize does with it)
  const RX = 1200, chipW = 280, chipGap = 20;
  const lane = [];
  const lt = keep(div(L, 'bsub', RX, 290, '链上：一张“欠条”'));
  lane.push(lt);
  const la = keep([['padding', C.mute], ['ComposedModifier<small>揣着工厂函数</small>', C.gone]].map(([h, c], i) => blk(L, h, RX + i * (chipW + chipGap), 334, c, { fs: 21, w: chipW })));
  const lr = keep(tag(L, 'materialize：在组合里<b>跑工厂</b> ↓ 兑换成真修饰符', C.gone, RX, 470, { fs: 21 }));
  const lb = keep([['padding', C.mute], ['drawBehind<small>工厂的产物</small>', C.upd]].map(([h, c], i) => blk(L, h, RX + i * (chipW + chipGap), 530, c, { fs: 21, w: chipW })));
  lane.push(...la, lr, ...lb);
  show(t + 1.4, lt, { dy: 6 }); la.forEach((b, i) => show(t + 1.6 + i * 0.2, b, { dy: 8 }));
  show(t + 3.2, lr, { dx: -10, dy: 0 }); lb.forEach((b, i) => show(t + 3.8 + i * 0.2, b, { dy: -8 }));
  const out2 = keep(div(L, 'outc', RX, 700, '<b>① 宿主每次重组 → 欠条重新兑换</b><span>materialize → <b class="hot">工厂再跑一遍</b>，里面的 remember 再查一遍</span>', 600));
  show(t + 5.4, out2, { dy: 10 });

  // ================= m_eq: and it has no equals =================
  t = vs('m_eq') - 0.2;
  hide(t, [...lane, out2]);
  swap(t + 0.2, hC.querySelector('.k'), 'composed 做了什么 · 问题二', { sfx: false });
  swap(t + 0.2, hC.querySelector('h2'), '更要命的是：<em>它没有 equals</em>', { sfx: false });
  tl.to(hF, { opacity: 0, duration: 0.3 }, t);
  fade(t + 0.6, hA, 1);
  const inst = keep(['@1a2f', '@7c41', '@e90b'].map((id, i) => div(L, 'inst', RX, 300 + i * 150, `<small>重组 #${i + 1}</small><b>ComposedModifier${id}</b>`, 600)));
  const neq = keep([0, 1].map((i) => div(L, 'neq', RX + 260, 300 + i * 150 + 100, '≠')));
  inst.forEach((e, i) => show(t + 1.0 + i * 0.6, e, { dx: 16, dy: 0 }));
  neq.forEach((e, i) => pop(t + 1.4 + i * 0.6, e, { s: 0.5 }));
  const out1 = keep(div(L, 'outc', RX, 780, '<b>② 作为参数传给子组件</b><span>比 equals → 永远不等 → <b class="hot">子组件跳不过</b></span>', 600));
  show(t + 3.4, out1, { dy: 10 });
  fade(t + 5.4, hB, 1);
  const kk = keep(tag(L, '带 key：按 key 比较 → 能相等', C.keep, 640, 640, { fs: 20 }));
  show(t + 5.6, kk, { dy: -6 });

  // ================= m_live =================
  t = vs('m_live') - 0.2;
  clear(t);
  head('m_live', '眼见为实 · 同一个高亮修饰符，两种写法', '父组件读了 count，<em>按三次 +1</em>');
  const E = H.embed(L, { e: 'mod', z: 1.4, x: 100, y: 250, w: 860, h: 800 });
  keep(E.box);
  show(t + 0.3, E.box, { dy: 18 });
  E.reset(t + 0.2);
  // the key code (from talk/demo/web/.../ModEmbed.kt) beside the live app, before the clicks
  const call = codeBox(L, `
@Composable fun ModCounter() {
    val n = count.intValue   // 父组件读了 count
    lane.forEach { Tile(Modifier.highlightComposed(it)) }
    lane.forEach { Tile(Modifier.highlightNode(it)) }
}
@Composable fun Tile(modifier: Modifier) { … }`, { x: 1000, y: 250, w: 820, fs: 18, title: '调用处 · 子组件只收一个 Modifier', ln: false });
  const defs = codeBox(L, `
fun Modifier.highlightComposed(c: Color) = composed {
    factory++                    // 工厂：组合时才跑
    drawBehind { … }
}   // 每次调用都 new 一个 ComposedModifier，互不相等

fun Modifier.highlightNode(c: Color) =
    this then HighlightElement(c)
private data class HighlightElement(val color: Color) :
    ModifierNodeElement<HighlightNode>() { … }`, { x: 1000, y: 545, w: 820, fs: 18, title: '两种写法', ln: false });
  keep(call.el, defs.el);
  show(t + 0.8, call.el, { dx: 20, dy: 0 });
  show(t + 2.0, defs.el, { dx: 20, dy: 0 });
  const hBad = keep([call.hl(3, 3, C.gone), defs.hl(1, 4, C.gone)]);
  const hOk = keep([call.hl(4, 4, C.keep), defs.hl(6, 9, C.keep)]);
  tl.set([...hBad, ...hOk], { opacity: 0 }, t);
  fade(t + 2.6, hBad, 1, 0.3); tl.to(hBad, { opacity: 0, duration: 0.3 }, t + 4.2);
  fade(t + 4.2, hOk, 1, 0.3); tl.to(hOk, { opacity: 0, duration: 0.3 }, t + 5.6);
  [6.0, 7.4, 8.8].forEach((d) => E.click(t + d));
  const res = keep(div(L, 'note', 1000, 905, '<b style="color:var(--gone)">composed</b>：3 个子组件 ×4，工厂跑了 12 次<br><b style="color:var(--keep)">Modifier.Node</b>：×1，元素相等 → 子组件跳过 · create ×3 · update ×0'));
  res.style.fontSize = '22px';
  show(t + 9.8, res, { dy: 10 });

  // ================= m_bench =================
  t = vs('m_bench') - 0.2;
  clear(t);
  head('m_bench', '真机 · 200 行 · 父组件每帧重组 · release + R8', 'composed 的最大代价：<em>让比较失效</em>');
  const s1 = keep(div(L, 'bsub', 140, 290, '子项本可跳过 · 重组 + 应用耗时（ms）'));
  const B1 = H.bars(L, 140, 330, 1640, [
    { label: '不带 key 的 composed', v: 4.46, color: C.gone, text: '4.46 <small>200 行/帧</small>' },
    { label: '带 key 的 composed', v: 2.16, color: C.upd, text: '2.16 <small>0 行</small>' },
    { label: 'Modifier.Node', v: 1.99, color: C.keep, text: '1.99 <small>0 行</small>' },
  ], { lw: 300, max: 5 });
  const s2 = keep(div(L, 'bsub', 140, 580, '每一行本来就要重组'));
  const B2 = H.bars(L, 140, 620, 1640, [
    { label: '不带 key 的 composed', v: 4.93, color: C.gone, text: '4.93' },
    { label: '带 key 的 composed', v: 4.57, color: C.upd, text: '4.57' },
    { label: 'Modifier.Node', v: 4.29, color: C.keep, text: '4.29' },
  ], { lw: 300, max: 5 });
  keep(B1, B2);
  show(t + 0.3, s1, { dy: 6 });
  B1.forEach((b, i) => b.grow(t + 0.5 + i * 0.3));
  show(t + 2.6, s2, { dy: 6 });
  B2.forEach((b, i) => b.grow(t + 2.8 + i * 0.3));
  const mn = keep(div(L, 'note', 140, 870, '工厂本身不贵（R8 + Strong Skipping 会缓存里面的 lambda），真正贵的是<b>不带 key 导致不相等、整行无法跳过</b>'));
  mn.style.fontSize = '21px';
  show(t + 4.4, mn, { dy: 6 });

  // ================= m_take =================
  t = vs('m_take') - 0.2;
  clear(t);
  const tk = H.takeaway(L, [
    ['只是组合现有修饰符：写普通扩展函数', '不需要 composed，也不需要 Node'],
    ['需要状态、动画、生命周期：写 Modifier.Node', 'Element 用 data class（能比较）；变化时只 invalidate 需要的阶段'],
    ['老代码里的 composed：先换成带 key 的版本', '至少让调用方能跳过，再逐步迁移到 Node'],
  ], 260, 250, 1400);
  keep(tk.card);
  show(t + 0.3, tk.card, { dy: 20 });
  tk.rows.forEach((r, i) => show(t + 0.9 + i * 0.9, r, { dx: -14, dy: 0 }));
});
