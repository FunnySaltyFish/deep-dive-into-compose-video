/* 深挖三：自己写 Modifier —— composed 还是 Modifier.Node */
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
  head('m_three', '自己写一个 Modifier，有三种写法', 'composed 用了好多年，<em>为什么不推荐了？</em>');
  const w1 = card(`<h3>① 普通扩展函数</h3><pre class="mini-code">fun Modifier.card() = this
    .padding(12.dp)
    .background(Gray, Shape)</pre><p>只是<b>组合现有修饰符</b>：<br>这就够了，什么都不用加</p><div class="pill good">✓ 够用就别套</div>`, 120, 290, 530, C.a1);
  const w2 = card(`<h3>② composed { }</h3><pre class="mini-code">fun Modifier.highlight(c: Color) =
    composed {
        val x = remember { … }
        drawBehind { … }
    }</pre><p>需要状态、动画、CompositionLocal</p><div class="pill bad">✗ 不再推荐</div>`, 695, 290, 530, C.gone);
  const w3 = card(`<h3>③ Modifier.Node</h3><pre class="mini-code">data class HighlightElement(
    val color: Color
) : ModifierNodeElement&lt;HighlightNode&gt;()

class HighlightNode : Modifier.Node(),
    DrawModifierNode { … }</pre><p>官方推荐的方式</p><div class="pill good">✓ 推荐</div>`, 1270, 290, 530, C.keep);
  [w1, w2, w3].forEach((c, i) => show(t + 0.4 + i * 1.6, c, { dy: 18 }));

  // ================= m_composed =================
  t = vs('m_composed') - 0.2;
  clear(t);
  head('m_composed', 'composed 做了什么', '工厂每次重组都跑，<em>而且它没有 equals</em>');
  const src = codeBox(L, `
fun Modifier.composed(factory: @Composable Modifier.() -> Modifier) =
    this.then(ComposedModifier(inspectorInfo, factory))

private open class ComposedModifier(…, val factory: …) : Modifier.Element
    // 不带 key 的版本：没有重写 equals → 只认实例

fun Composer.materialize(modifier: Modifier): Modifier =
    modifier.foldIn(Modifier) { acc, element ->
        acc.then(if (element is ComposedModifier)
            element.factory(Modifier, this, 0)   // 在组合里跑工厂
        else element)
    }`, { x: 120, y: 280, w: 1000, fs: 20, title: 'ComposedModifier.kt · ui 1.13.0（节选）' });
  keep(src.el);
  show(t + 0.3, src.el, { dy: 14 });
  const hA = keep(src.hl(4, 5, C.gone)), hB = keep(src.hl(7, 11, C.upd));
  fade(t + 4.2, hB, 1); fade(t + 6.0, hA, 1);
  // right: three recompositions → three unequal instances
  const RX = 1190;
  const inst = keep(['@1a2f', '@7c41', '@e90b'].map((id, i) => {
    const e = div(L, 'inst', RX, 300 + i * 150, `<small>重组 #${i + 1}</small><b>ComposedModifier${id}</b>`, 600);
    return e;
  }));
  const neq = keep([0, 1].map((i) => { const e = div(L, 'neq', RX + 260, 300 + i * 150 + 100, '≠'); return e; }));
  inst.forEach((e, i) => show(t + 1.2 + i * 0.6, e, { dx: 16, dy: 0 }));
  neq.forEach((e, i) => pop(t + 1.6 + i * 0.6, e, { s: 0.5 }));
  const out1 = keep(div(L, 'outc', RX, 760, '<b>① 作为参数传给子组件</b><span>Modifier 是 @Stable 接口 → equals → 永远不等 → <b class="hot">子组件跳不过</b></span>', 600));
  const out2 = keep(div(L, 'outc', RX, 880, '<b>② 子组件执行 → Layout 组合</b><span>materialize → <b class="hot">工厂再跑一遍</b>，里面的 remember 再查一遍</span>', 600));
  show(t + 3.4, out1, { dy: 10 }); show(t + 5.4, out2, { dy: 10 });

  // ================= m_live =================
  t = vs('m_live') - 0.2;
  clear(t);
  head('m_live', '眼见为实 · 同一个高亮修饰符，两种写法', '父组件读了 count，<em>按三次 +1</em>');
  const E = H.embed(L, { e: 'mod', z: 1.45, x: 120, y: 270, w: 1100, h: 760 });
  keep(E.box);
  show(t + 0.3, E.box, { dy: 18 });
  E.reset(t + 0.2);
  [2.8, 4.3, 5.8].forEach((d) => E.click(t + d));
  const r1 = keep(div(L, 'side', 1290, 330, '<b class="hot">composed { }</b><span>三个子组件 ×4：<br>每次都重新执行<br>工厂跑了 12 次</span>'));
  const r2 = keep(div(L, 'side', 1290, 620, '<b class="ok">Modifier.Node</b><span>×1：元素是 data class，<br>新旧相等 → 子组件跳过<br>create ×3 · update ×0</span>'));
  show(t + 6.6, r1, { dx: -14, dy: 0 }); show(t + 7.4, r2, { dx: -14, dy: 0 });

  // ================= m_node =================
  t = vs('m_node') - 0.2;
  clear(t);
  head('m_node', 'Modifier.Node 的两半', '<em>Element</em> 负责比较，<em>Node</em> 负责活着');
  const code = codeBox(L, `
private data class HighlightElement(val color: Color) :
    ModifierNodeElement<HighlightNode>() {
    override fun create() = HighlightNode(color)
    override fun update(node: HighlightNode) {
        node.color = color
        node.invalidateDraw()        // 只重画，不重组
    }
}

private class HighlightNode(var color: Color) :
    Modifier.Node(), DrawModifierNode {
    override fun ContentDrawScope.draw() {
        drawRoundRect(color.copy(alpha = .16f))
        drawContent()
    }
}`, { x: 120, y: 280, w: 900, fs: 20, title: 'ModEmbed.kt' });
  keep(code.el);
  show(t + 0.3, code.el, { dy: 14 });
  const hE = keep(code.hl(1, 8, C.a1)), hN = keep(code.hl(10, 16, C.keep));
  fade(t + 0.9, hE, 1); fade(t + 4.6, hN, 1);
  // NodeChain decision
  const DX = 1090;
  const q = keep(blk(L, '新 Element vs 旧 Element', DX + 140, 290, C.a1, { fs: 26, w: 420 }));
  const outs = [['equals 相等', '什么都不做', C.keep], ['同类型、不相等', 'update(node)', C.upd], ['类型不同', 'create() 新节点', C.gone]];
  const ob = keep(outs.map(([a, b, c], i) => blk(L, `${a}<small>${b}</small>`, DX + i * 240, 470, c, { fs: 24, w: 220 })));
  const oe = keep(ob.map((b) => path(ov, `M${q.cx},${q.by + q.bh + 6} C${q.cx},${q.by + q.bh + 60} ${b.cx},${b.by - 60} ${b.cx},${b.by - 10}`, C.line, { arrow: true, w: 3 })));
  show(t + 1.4, q, { s: 0.9 });
  oe.forEach((p, i) => drawIn(t + 2.0 + i * 0.3, p, 0.35));
  ob.forEach((b, i) => show(t + 2.2 + i * 0.3, b, { dy: 10 }));
  const life = keep(div(L, 'card2', DX, 640, `<h3>Node：长期存活，挂在 LayoutNode 上</h3><ul><li><b>onAttach / onDetach</b> 生命周期</li><li>自己的 <b>coroutineScope</b>：跑动画、收集 Flow</li><li><b>invalidateDraw / Measurement</b>：只让需要的阶段重来</li><li><b>CompositionLocalConsumerModifierNode</b>：读 CompositionLocal</li></ul>`, 710));
  life.style.setProperty('--c', C.keep);
  show(t + 5.2, life, { dy: 14 });
  const cn = keep(div(L, 'note', DX, 990, '第一段的 <b>ClickableNode</b>：foundation 的 clickable 就是这么写的'));
  cn.style.fontSize = '21px';
  show(t + 7.4, cn, { dy: 6 });

  // ================= m_bench =================
  t = vs('m_bench') - 0.2;
  clear(t);
  head('m_bench', '真机 · 200 行 · 父组件每帧重组 · release + R8', 'composed 的最大代价：<em>让比较失效</em>');
  const s1 = keep(div(L, 'bsub', 140, 290, '行本来可以跳过 · 重组 + 应用（ms，两轮中位数的均值）'));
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
  const mn = keep(div(L, 'note', 140, 870, '工厂本身不贵（R8 + strong skipping 会 remember 工厂里的 lambda）· 贵的是<b>不带 key → 不相等 → 整行跳不过</b><br>数据：<code>adb … --es lab mod --ez auto true</code> · Redmi K30 Ultra'));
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
