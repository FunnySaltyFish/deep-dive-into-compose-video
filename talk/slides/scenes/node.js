/* 主线 Modifier 段里的两页：Element + Node 长什么样；materialize 怎么把链交给 NodeChain */
H.scene('kM', (L) => {
  const { tl, C, div, overlay, vs, show, hide, fade, path, drawIn, blk, tag, codeBox } = H;
  const ov = overlay(L);
  const all = [];
  const keep = (...xs) => { all.push(...xs.flat()); return xs.length === 1 ? xs[0] : xs; };
  const clear = (t) => { hide(t, all.slice()); all.length = 0; };
  const head = (id, k, h) => keep(H.heading(L, vs(id) + 0.05, k, h, { color: C.a1 }));
  const card = (html, x, y, w, color) => { const c = div(L, 'card2', x, y, html, w); c.style.setProperty('--c', color); return keep(c); };

  // ================= n_two: Element describes, Node works =================
  let t = vs('n_two') - 0.2;
  head('n_two', '官方推荐的写法 · Modifier.Node', '<em>Element</em> 负责描述，<em>Node</em> 负责干活');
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
}`, { x: 120, y: 280, w: 900, fs: 20, title: 'HighlightModifier.kt · 一个画高亮框的修饰符' });
  keep(code.el);
  show(t + 0.3, code.el, { dy: 14 });
  const hE = keep(code.hl(1, 8, C.a1)), hN = keep(code.hl(10, 16, C.keep));
  tl.set([hE, hN], { opacity: 0 }, t);
  fade(t + 1.0, hE, 1); fade(t + 4.6, hN, 1);
  const cE = card(`<h3>Element：一份描述</h3><ul><li>每次执行都<b>重新创建</b>，所以要便宜</li><li>要<b>能比较</b>：data class 最省事</li><li><b>create()</b> 造节点，<b>update()</b> 改节点</li></ul>`, 1090, 280, 710, C.a1);
  const cN = card(`<h3>Node：真正干活</h3><ul><li><b>长期挂在 LayoutNode 上</b>，不跟着重组重建</li><li><b>onAttach / onDetach</b>，自己的 <b>coroutineScope</b></li><li><b>invalidateDraw / Measurement</b>：只让需要的阶段重来</li></ul>`, 1090, 560, 710, C.keep);
  show(t + 1.4, cE, { dx: 16, dy: 0 });
  show(t + 5.0, cN, { dx: 16, dy: 0 });
  const cn = keep(div(L, 'note', 1090, 860, '还记得开头的 <b>ClickableNode</b>？<br>foundation 的 clickable 就是这么写的'));
  cn.style.fontSize = '22px';
  show(t + 7.6, cn, { dy: 6 });

  // ================= n_mat: Layout → materialize → SetModifier → NodeChain =================
  t = vs('n_mat') - 0.2;
  clear(t);
  head('n_mat', '描述怎么交给节点 · materialize', 'Layout 每组合一次，<em>链就展开一次</em>');
  const mat = codeBox(L, `
@Composable inline fun Layout(content, modifier, measurePolicy) {
    val materialized = currentComposer.materialize(modifier)
    ReusableComposeNode(…, update = {
        set(materialized, SetModifier)  // → LayoutNode → NodeChain
    })
}

fun Composer.materialize(modifier: Modifier): Modifier {
    if (modifier.all { it !is ComposedModifier })
        return modifier                 // 全是 Element：原样返回
    return modifier.foldIn(Modifier) { acc, e ->
        acc.then(if (e is ComposedModifier)
            e.factory(Modifier, this, 0)
        else e)
    }
}`, { x: 100, y: 280, w: 900, fs: 19, title: 'Layout.kt · ComposedModifier.kt · ui 1.13.0（节选）' });
  keep(mat.el);
  show(t + 0.3, mat.el, { dy: 14 });
  const mL = keep(mat.hl(1, 6, C.a1)), mNew = keep(mat.hl(9, 10, C.keep)), mOld = keep(mat.hl(11, 15, C.gone));
  tl.set([mL, mNew, mOld], { opacity: 0 }, t);
  fade(t + 1.0, mL, 1); tl.to(mL, { opacity: 0, duration: 0.3 }, t + 5.2);
  fade(t + 5.2, mNew, 1); fade(t + 6.8, mOld, 1);
  const owe = keep(tag(L, '例外：composed 会在这里跑代码 · 第 05 段再说', C.gone, 330, 808, { fs: 20 }));
  show(t + 7.0, owe, { dy: -6 });
  // right: the pipeline, top to bottom
  const PX = 1120, PW = 640;
  const steps = [
    ['Box / Text / 你的组件', '最后都走到 Layout', C.mute],
    ['Layout 被组合', '每组合一次，下面就走一遍', C.a1],
    ['materialize(modifier)', '把 Modifier 链展开', C.a1],
    ['set(…, SetModifier)', '交给 LayoutNode', C.a1],
    ['NodeChain 逐个比较', '新旧 Element：保留 / update / create', C.keep],
  ];
  const pb = keep(steps.map(([a, b, c], i) => blk(L, `${a}<small>${b}</small>`, PX, 280 + i * 128, c, { fs: 23, w: PW })));
  const pa = keep(pb.slice(1).map((b, i) => path(ov, `M${PX + PW / 2},${pb[i].by + pb[i].bh + 4} L${PX + PW / 2},${b.by - 6}`, C.line, { arrow: true, w: 3 })));
  pb.forEach((b, i) => {
    show(t + 1.2 + i * 0.9, b, { dy: 10 });
    if (i) drawIn(t + 1.0 + i * 0.9, pa[i - 1], 0.3);
  });
  const when = keep(div(L, 'note', 100, 900, '<b>子组件被跳过</b> → Layout 不执行 → 不展开、不比较，这一整套都不发生'));
  when.style.fontSize = '24px';
  show(t + 8.2, when, { dy: 8 });
  // closing line: hand over to the NodeChain comparison on the next page
  const nextUp = keep(div(L, 'note', 0, 986, '接下来我们来详细看看这个例子'));
  Object.assign(nextUp.style, { width: '1920px', textAlign: 'center', fontSize: '26px' });
  show(t + 8.8, nextUp, { dy: 8 });
});
