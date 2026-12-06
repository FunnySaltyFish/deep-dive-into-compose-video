/* 深挖一：跳过判定与稳定性 + 实战案例 */
H.scene('kA', (L) => {
  const { tl, C, el, div, overlay, vs, ve, show, pop, hide, fade, move, swap, path, drawIn, travel, blk, tag, codeBox, glow, IR } = H;
  const ov = overlay(L);
  const all = [];
  const keep = (...xs) => { all.push(...xs.flat()); return xs.length === 1 ? xs[0] : xs; };
  const clear = (t) => { hide(t, all.slice()); all.length = 0; };
  const head = (id, k, h, o) => keep(H.heading(L, vs(id) + 0.05, k, h, o));
  const card = (html, x, y, w, color, o = {}) => { const c = div(L, 'card2', x, y, html, w, o.h); c.style.setProperty('--c', color); return keep(c); };

  // ================= a_q: two questions =================
  let t = vs('a_q');
  head('a_q', '重组时，Compose 在问两个问题', 'Counter 重来了，<em>它调用的子组件呢？</em>');
  const counter = keep(blk(L, 'Counter<small>读了 count</small>', 810, 300, C.gone, { fs: 32, w: 300 }));
  const kids = keep(['CounterTile', 'Branch', 'IncrementControl'].map((n, i) => blk(L, `${n}<small>参数没变？</small>`, 470 + i * 350, 620, C.a1, { fs: 28, w: 300 })));
  const edges = keep(kids.map((k) => path(ov, `M${counter.cx},${counter.by + counter.bh + 6} C${counter.cx},${counter.by + 260} ${k.cx},${k.by - 120} ${k.cx},${k.by - 10}`, C.wire || C.line, { arrow: true, w: 3 })));
  show(t + 0.3, counter, { s: 0.9 });
  tl.to(counter, { boxShadow: `0 0 0 4px ${C.gone}, 0 12px 32px rgba(225,29,72,.28)`, duration: 0.35 }, t + 0.9);
  const q1 = keep(div(L, 'note', 1200, 290, '<b style="color:var(--gone)">① 失效 invalidate</b><br>谁读了被改的状态，谁必须重来<br>只看“谁读了什么”，<b>和参数无关</b>'));
  show(t + 1.0, q1, { dx: -16, dy: 0 });
  edges.forEach((e, i) => { drawIn(t + 2.4 + i * 0.15, e, 0.4); travel(t + 2.4 + i * 0.15, e, 0.45, C.upd); });
  kids.forEach((k, i) => show(t + 2.8 + i * 0.15, k, { s: 0.9 }));
  const doors = keep(kids.map((k) => { const d = div(L, 'door', k.bx + k.bw / 2 - 26, k.by - 62, '🚪'); return d; }));
  doors.forEach((d, i) => pop(t + 3.6 + i * 0.12, d, { sfx: false }));
  const q2 = keep(div(L, 'note', 470, 800, '<b style="color:var(--a1)">② 跳过 skip</b>：每个子组件在门口比较参数，都没变 → <b>连同整棵子树一起跳过</b>'));
  show(t + 4.2, q2, { dy: 10 });
  const q3 = keep(div(L, 'note', 470, 860, '接下来要看的就是第 ② 步：<b>门口到底怎么比？</b>'));
  show(t + 5.2, q3, { dy: 10 });

  // ================= a_what: what stability means =================
  t = vs('a_what') - 0.2;
  clear(t);
  head('a_what', '先说概念 · Stability', '门口要比参数，前提是 Compose <em>能信任这个参数</em>');
  const def = card(`<h3>一个类型是 Stable，要同时满足三条</h3><ul>
    <li><b>equals 结果不会随时间变</b>：内容不会被偷偷改掉</li>
    <li><b>公开属性一变，Compose 能收到通知</b>：比如 MutableState</li>
    <li><b>公开属性的类型也都稳定</b></li></ul>`, 160, 270, 1600, C.keep);
  show(t + 0.4, def, { dy: 14 });
  const kinds = [
    ['Stable · 稳定', C.keep, 'Int · String · enum<br>data class(<b>val</b> a: String)<br>MutableState&lt;T&gt;<br>标了 @Stable / @Immutable'],
    ['Unstable · 不稳定', C.gone, 'data class(<b class="hot">var</b> tint: Long)<br>Java 类<br>别的模块、没开 Compose 编译器的类'],
    ['Unknown · 说不准', C.upd, 'List&lt;T&gt; · Map&lt;K, V&gt;<br>你自己的 interface<br><span style="color:var(--ink3)">编译期不知道实际实现</span>'],
  ].map(([h, c, body], i) => card(`<h3>${h}</h3><p class="mono-list">${body}</p>`, 160 + i * 545, 540, 510, c));
  show(t + 3.2, kinds, { st: 1.1, dy: 14 });
  const so = keep(div(L, 'note', 160, 860, '<b style="color:var(--keep)">稳定</b> → 放心用 <b>equals</b> 比，相等就整个跳过　·　<b style="color:var(--gone)">不稳定</b> → 怎么比，取决于 <b>Strong Skipping</b>（马上讲）'));
  show(t + 7.6, so, { dy: 10 });

  // ================= a_stab: inference order =================
  t = vs('a_stab') - 0.2;
  clear(t);
  head('a_stab', '编译器怎么判断一个类型稳不稳定？', '按 <em>Stability.kt</em> 源码顺序判定（Kotlin 2.4.21）');
  const R = [
    ['@Stable / @Immutable', 'Stable', C.keep], ['enum · object · 基本类型 · String · protobuf', 'Stable', C.keep],
    ['已知清单：Pair · Triple · kotlinx.collections.immutable · Guava Immutable* · BigDecimal …', 'Stable', C.keep],
    ['stabilityConfigurationFiles 里列出的类', 'Stable', C.keep], ['Java 类', 'Unstable', C.gone],
    ['接口：List · Map · 你自己的 interface', 'Unknown', C.upd],
    ['其他模块，且没开 Compose 编译器（没有稳定性元数据）', 'Unstable', C.gone],
    ['JVM 上，别的文件里的 public / internal 类 → 读 $stable 字段', 'Runtime', C.a1],
    ['自己的类：有 var → Unstable；否则逐字段合并；非 final → Unknown', '逐字段', C.a2],
  ];
  const rr = keep(R.map(([a, v, c], i) => {
    const r = div(L, 'rule', 160, 270 + i * 76, `<span class="i">${i}</span><span class="a">${a}</span><b>${v}</b>`, 1600);
    r.style.setProperty('--c', c);
    return r;
  }));
  rr.forEach((r, i) => show(t + 0.5 + i * 0.55, r, { dx: -18, dy: 0, d: 0.35 }));
  const warn = keep(div(L, 'warnflag', 1390, 270 + 6 * 76 + 13, '⚠ 实战最常见'));
  pop(t + 6.2, warn, { s: 0.6 });
  tl.to(rr[6], { boxShadow: `0 0 0 3px ${C.gone}, var(--shadow)`, duration: 0.3 }, t + 6.2);

  // ================= a_strong: strong skipping =================
  t = vs('a_strong') - 0.2;
  clear(t);
  head('a_strong', 'Strong Skipping：Kotlin 2.0.20 起默认开启', '它改的就是<em>“不稳定”</em>这一行');
  const st = keep(div(L, 'mtx-wrap', 160, 290, `<table class="mtx on"><tr><th>参数类型</th><th>以前（关闭）</th><th>现在（默认）</th></tr>
    <tr><td>Stable</td><td>可跳过 · equals</td><td>可跳过 · equals</td></tr>
    <tr class="key"><td>Unstable</td><td class="hot">整个函数<b>永不跳过</b></td><td class="ok">可跳过 · <b>===</b></td></tr>
    <tr><td>Unknown / Runtime</td><td>运行时看稳定位</td><td>调用方稳定位：稳定 → equals，否则 → ===</td></tr>
    <tr><td>lambda</td><td>捕获了不稳定值就不 remember</td><td class="ok"><b>一律 remember</b>，捕获值作 key</td></tr></table>`));
  show(t + 0.4, st, { dy: 14 });
  tl.fromTo(st.querySelector('tr.key'), { backgroundColor: 'rgba(217,119,6,0)' }, { backgroundColor: 'rgba(217,119,6,.10)', duration: 0.4, ...IR }, t + 2.0);
  const dep = keep(div(L, 'depnote', 160, 790, `<b>注意：</b>Kotlin 2.4 起，Gradle 里关闭 Strong Skipping 的开关已是 <b style="color:var(--gone)">ERROR</b> 级弃用，将在 Kotlin 2.5 移除 —— 以后它就是唯一默认行为。`, 1600));
  show(t + 4.6, dep, { dy: 10 });

  // ================= a_gen: generated code =================
  t = vs('a_gen') - 0.2;
  clear(t);
  head('a_gen', '打开门看看', '编译器生成的代码：<em>$dirty</em> 与 <em>shouldExecute</em>');
  const gen = codeBox(L, `
fun Badge(style: UnstableStyle, $composer: Composer, $changed: Int) {
    $composer.startRestartGroup(-1188042364)
    var $dirty = $changed
    if ($changed and 0b0110 == 0) {           // 调用方也说不准
        $dirty = $dirty or if ($composer.changedInstance(style)) 0b0100 else 0b0010
    }
    if ($composer.shouldExecute(($dirty and 0b0011) != 0b0010, $dirty and 0b0001)) {
        val r = rememberRuns($composer, 0)      // ← 函数体
        ProbeRow(2, "Badge(UnstableStyle(…))", r.n, …)
    } else {
        $composer.skipToGroupEnd()              // ← 跳过：读游标直接跳到组尾
    }
    $composer.endRestartGroup()?.updateScope { c, _ ->
        Badge(style, c, updateChangedFlags($changed or 1))
    }
}`, { x: 120, y: 270, w: 1240, fs: 21, title: '反编译后的 Badge() · Kotlin 2.4.21' });
  keep(gen.el);
  show(t + 0.3, gen.el, { dy: 16 });
  const G = [[4, 6, C.a1, '① 比较', '调用方没传比较结果，就自己比：<br><code>changedInstance</code> → 置“不同”或“相同”'],
    [7, 12, C.keep, '② 门', '有参数“不同”，或现在不许跳过 → 执行<br>否则 <code>skipToGroupEnd()</code>，一行都不跑'],
    [13, 15, C.upd, '③ 重启入口', '失效后，单独重新调用自己<br><code>$changed or 1</code>：强制执行']];
  G.forEach(([a, b, c, k, d], i) => {
    const h = keep(gen.hl(a, b, c));
    const n = keep(div(L, 'gnote', 1400, [330, 560, 790][i], `<b>${k}</b><span>${d}</span>`));
    n.style.setProperty('--c', c);
    const tt = t + 1.4 + i * 2.1;
    fade(tt, h, 1, 0.3);
    show(tt + 0.1, n, { dx: -16, dy: 0 });
  });

  // ================= a_bits: $changed =================
  t = vs('a_bits') - 0.2;
  clear(t);
  head('a_bits', '$changed：调用方传下来的状态位', '每个参数 <em>3 个比特</em>，最低位是“强制执行”');
  const bits = keep(H.bitfield(L, 300, 380, [
    { label: '… 参数 1', bits: ['0', '0', '0'], color: C.a2 },
    { label: '参数 0（style）', bits: ['0', '0', '0'], color: C.a1 },
    { label: '强制', bits: ['0'], color: C.gone },
  ], { cw: 84, gap: 40 }));
  const bitHeads = [...new Set(bits.map((b) => b.head))];
  keep(bitHeads);
  bitHeads.forEach((h, i) => show(t + 0.4 + i * 0.1, h, { dy: 10 }));
  bits.forEach((b, i) => show(t + 0.4 + i * 0.05, b, { dy: 10 }));
  const sub = keep(div(L, 'note', 300, 300, ''));
  const rows = [
    ['000', 'Uncertain', '调用方也不知道', '被调用方自己比', C.col],
    ['001', 'Same', '父组件已确认没变', '不用比 · <b>比较传播</b>', C.keep],
    ['010', 'Different', '父组件已确认变了', '不用比，直接执行', C.gone],
    ['011', 'Static', '字面量、常量', '永远不比，<b>连 slot 都不占</b>', C.a1],
    ['1xx', '不稳定标记', '调用方传入的值不稳定', '运行时决定 equals 还是 ===', C.upd],
  ];
  const tbl = keep(rows.map(([b, n, w, d, c], i) => {
    const r = div(L, 'bitrow', 300, 520 + i * 84, `<code>${b}</code><b>${n}</b><span>${w}</span><em>${d}</em>`, 1320);
    r.style.setProperty('--c', c);
    return r;
  }));
  rows.forEach(([b], i) => {
    const tt = t + 1.4 + i * 1.25;
    show(tt, tbl[i], { dx: -14, dy: 0, d: 0.35 });
    const v = b === '1xx' ? ['1', '0', '0'] : b.split('');
    v.forEach((ch, k) => H.swap(tt, bits[3 + k], ch, { sfx: false }));
    tl.to(bits.slice(3, 6), { boxShadow: `0 0 0 3px ${rows[i][4]}, 0 10px 28px rgba(28,37,54,.08)`, duration: 0.2 }, tt);
  });

  // ================= a_cmp: equals vs === =================
  t = vs('a_cmp') - 0.2;
  clear(t);
  head('a_cmp', '源码里怎么比？其实就两行', '<em>changed</em> 用 equals，<em>changedInstance</em> 用 ===');
  const rt = codeBox(L, `
override fun changed(value: Any?): Boolean =
    if (nextSlot() != value) { updateValue(value); true } else false

override fun changedInstance(value: Any?): Boolean =
    if (nextSlot() !== value) { updateValue(value); true } else false`, { x: 120, y: 270, w: 1100, fs: 22, title: 'ComposerImpl.kt · runtime 1.13.0' });
  keep(rt.el);
  show(t + 0.3, rt.el, { dy: 14 });
  const hA = keep(rt.hl(2, 2, C.keep)), hB = keep(rt.hl(5, 5, C.gone));
  fade(t + 1.0, hA, 1); fade(t + 1.6, hB, 1);
  const old = keep(blk(L, 'StableStyle("badge", 0xFF3B82F6)<small>SlotTable 里，上一次的参数</small>', 160, 620, C.col, { fs: 24, w: 560 }));
  const neu = keep(blk(L, 'StableStyle("badge", 0xFF3B82F6)<small>这一次，新 new 出来的</small>', 160, 780, C.a1, { fs: 24, w: 560 }));
  show(t + 2.2, old, { dx: -20, dy: 0 }); show(t + 2.5, neu, { dx: -20, dy: 0 });
  const eqA = keep(div(L, 'verdict', 860, 640, '<code>equals</code><b>相同 ✓</b><small>内容一样 → 跳过</small>'));
  const eqB = keep(div(L, 'verdict', 860, 790, '<code>===</code><b>不同 ✗</b><small>不是同一个对象 → 执行</small>'));
  eqA.style.setProperty('--c', C.keep); eqB.style.setProperty('--c', C.gone);
  pop(t + 3.3, eqA, { s: 0.8 }); pop(t + 3.9, eqB, { s: 0.8 });
  const why = keep(div(L, 'bigq', 1360, 690, '用哪一个？<br><b>就是前面的稳定性</b>'));
  show(t + 5.2, why, { dx: -20, dy: 0 });

  // ================= a_quiz =================
  t = vs('a_quiz') - 0.2;
  clear(t);
  head('a_quiz', '小测验 · 用刚才的规则推一推', '点三次 +1，这 8 个调用里<em>几个会重新执行</em>？');
  const quiz = codeBox(L, `
@Composable fun Counter() {
    val count = remember { mutableIntStateOf(0) }
    val n = count.intValue            // 只有这里读了 count
    val history = remember { mutableListOf<Int>() }
    val kept = remember { UnstableStyle("badge", 0) }
    val style = remember { UnstableStyle("mutated", 0) }
    style.tint = n.toLong()

    Badge(StableStyle("badge", 0xFF3B82F6))      // ①
    Badge(UnstableStyle("badge", 0xFF3B82F6))    // ②
    Badge(kept)                                  // ③
    Tags(listOf("kotlin", "compose"))            // ④
    Tags(all.filter { it.isNotEmpty() })         // ⑤
    Button(onClick = { count.intValue++ })       // ⑥
    Log(onClick = { history.add(count.intValue) })  // ⑦
    Badge(style)                                 // ⑧
}`, { x: 120, y: 280, w: 1090, fs: 22, title: 'Counter.kt · 8 个子组件' });
  keep(quiz.el);
  show(t + 0.3, quiz.el, { dy: 16 });
  const hlCalls = keep(quiz.hl(9, 16, C.a1));
  fade(t + 1.6, hlCalls, 1);
  const dc = card(`<h3>两个 data class</h3><pre class="mini-code">data class StableStyle(
    <b>val</b> label: String, <b>val</b> tint: Long)

data class UnstableStyle(
    <b>val</b> label: String, <b class="hot">var</b> tint: Long)</pre><p>唯一的区别：<b>一个 val，一个 var</b></p>`, 1250, 290, 590, C.a2);
  show(t + 2.4, dc, { dx: 20, dy: 0 });
  const guess = keep(div(L, 'guess', 1260, 700, '<b>?</b> / 8<small>弹幕里打出你的答案</small>'));
  pop(t + 3.8, guess, { s: 0.7 });

  // ================= a_ans: reveal both answers, reasons come later =================
  t = vs('a_ans') - 0.2;
  hide(t, [dc, guess]);
  // which calls re-execute: ② in both modes; ③⑦⑧ only with strong skipping off
  const reruns = [[10, '两种都重组', C.gone], [11, '仅关闭时重组', C.upd], [15, '仅关闭时重组', C.upd], [16, '仅关闭时重组', C.upd]];
  const runMarks = keep(reruns.map(([n, txt, c]) => {
    const m = H.tag(L, txt, c, 1060, quiz.y(n) - 15, { fs: 16 });
    return m;
  }));
  const hlRun = keep(reruns.map(([n, , c]) => quiz.hl(n, n, c)));
  tl.set(hlRun, { opacity: 0 }, t);
  const ansA = card(`<h3>关闭 Strong Skipping<small>Kotlin 2.0.20 以前</small></h3>
    <div class="ansn"><b style="color:var(--upd)">4</b> / 8</div><p>② ③ ⑦ ⑧ 重新执行</p>`, 1250, 290, 590, C.upd);
  const ansB = card(`<h3>默认 · Strong Skipping 开启<small>2.0.20 起</small></h3>
    <div class="ansn"><b style="color:var(--gone)">1</b> / 8</div><p>只有 ② 重新执行</p>`, 1250, 560, 590, C.keep);
  show(t + 0.5, ansA, { dx: 20, dy: 0 });
  fade(t + 0.7, hlRun, 0.9, 0.3);
  show(t + 0.8, runMarks, { st: 0.12, dx: -10, dy: 0 });
  show(t + 2.4, ansB, { dx: 20, dy: 0 });
  const right = keep(div(L, 'note', 1250, 850, '<b style="color:var(--a2)">你想对了吗？</b><br>接下来：现场验证，再逐个拆原因'));
  show(t + 4.2, right, { dy: 10 });

  // ================= a_live: the same counter, two compilations =================
  t = vs('a_live') - 0.2;
  clear(t);
  head('a_live', '现场验证 · 同一份源码，编译两次', '左边关闭 Strong Skipping，右边是<em>今天的默认</em>');
  const lA = H.embed(L, { app: 'classic', e: 'skip', z: 1.6, x: 150, y: 300, w: 760, h: 600 });
  const lB = H.embed(L, { app: 'strong', e: 'skip', z: 1.6, x: 1010, y: 300, w: 760, h: 600 });
  keep(lA.box, lB.box);
  const capA = keep(div(L, 'ecap', 150, 255, '<b>关闭 Strong Skipping</b>（旧行为）', 760));
  const capB = keep(div(L, 'ecap', 1010, 255, '<b style="color:var(--keep)">开启 Strong Skipping</b>（当前默认）', 760));
  show(t + 0.3, [lA.box, lB.box], { dy: 20, st: 0.15 });
  show(t + 0.5, [capA, capB], { dy: 8 });
  [lA, lB].forEach((E) => E.reset(t + 0.2));
  [2.6, 4.2, 5.8].forEach((d) => { lA.click(t + d); lB.click(t + d); });
  const clicker = keep(div(L, 'clicks', 930, 930, ''));
  show(t + 2.4, clicker, { dy: 8 });
  [2.6, 4.2, 5.8].forEach((d, k) => H.setHtml(t + d, clicker, `+1 × ${k + 1}`));
  const ans = keep(div(L, 'answer', 1010, 920, '和刚才的答案一样：默认模式<b>只有 ②</b>', 760));
  show(t + 7.2, ans, { dy: 10 });

  // ================= a_why: the matrix =================
  t = vs('a_why') - 0.2;
  clear(t);
  head('a_why', '逐个拆解：为什么只有 ② 重组了？', '点 3 次 +1，每个子组件函数体<em>各执行了几次</em>');
  const M = [
    ['①', 'Badge(StableStyle(…))', 1, 1, 'Stable → equals 相等'],
    ['②', 'Badge(UnstableStyle(…))', 4, 4, '=== 比较，每次都是新对象'],
    ['③', 'Badge(kept)', 4, 1, '同一个实例'],
    ['④', 'Tags(listOf(…))', 1, 1, '接口 → 调用方没置稳定位 → equals'],
    ['⑤', 'Tags(all.filter { … })', 1, 1, '新 List，但 equals 相等'],
    ['⑥', 'Button({ count++ })', 1, 1, 'lambda 被 remember'],
    ['⑦', 'Log({ history.add(…) })', 4, 1, '捕获 MutableList 也 remember'],
    ['⑧', 'Badge(style) // style.tint = n', 4, 1, '同一实例 → 跳过 → <b class="hot">显示旧值！</b>'],
  ];
  const mt = keep(div(L, 'mtx-wrap', 150, 270, `<table class="mtx"><tr><th>#</th><th>调用</th><th>关闭</th><th>默认</th><th>默认模式下，为什么</th></tr>${M.map(([n, c, a, b, w]) =>
    `<tr><td class="c">${n}</td><td class="m">${c}</td><td class="c ${a > 1 ? 'hot' : 'ok'}">${a}</td><td class="c ${b > 1 ? 'hot' : 'ok'}">${b}</td><td>${w}</td></tr>`).join('')}</table>`));
  show(t + 0.3, mt, { dy: 14 });
  const trs = [...mt.querySelectorAll('tr')].slice(1);
  tl.fromTo(trs.map((r) => r.children[4]), { opacity: 0 }, { opacity: 1, duration: 0.3, stagger: 0.45, ...IR }, t + 1.0);
  tl.fromTo(trs[7], { backgroundColor: 'rgba(225,29,72,0)' }, { backgroundColor: 'rgba(225,29,72,.08)', duration: 0.4, ...IR }, t + 5.6);
  const foot = keep(div(L, 'note', 150, 980, '1 = 仅首次组合 · 4 = 首次 + 3 次点击都重新执行（真机 release + R8 实测结果一致）'));
  foot.style.fontSize = '20px';
  show(t + 1.0, foot, { dy: 6 });

  // the quiz's definitions and what strong skipping does to lambdas, beside the table
  const defs = codeBox(L, `
data class StableStyle(
    val label: String, val tint: Long)
data class UnstableStyle(
    val label: String, var tint: Long)

val kept = remember { UnstableStyle(…) }
val style = remember { UnstableStyle(…) }
style.tint = n.toLong()   // 原地改
val history = remember { mutableListOf<Int>() }`, { x: 1330, y: 290, w: 540, fs: 17, title: '小测验里的定义 · ③⑦⑧', ln: false });
  const lam = codeBox(L, `
// Strong Skipping：编译器把 lambda 包进 remember，
// 捕获的值当 key —— 它们没变，就还是同一个实例
Button(onClick = remember(count) {
    { count.intValue++ } })                 // ⑥
Log(onClick = remember(history, count) {
    { history.add(count.intValue) } })      // ⑦`, { x: 1330, y: 615, w: 540, fs: 15, title: '⑥ ⑦ · 编译器改写后（示意）', ln: false });
  keep(defs.el, lam.el);
  show(t + 0.6, defs.el, { dx: 20, dy: 0 });
  show(t + 3.4, lam.el, { dx: 20, dy: 0 });

  // ================= a_traps =================
  t = vs('a_traps') - 0.2;
  clear(t);
  head('a_traps', '这里面藏着三个容易踩的坑', 'Strong Skipping 让不稳定类型变快了，<em>也让原地修改更隐蔽了</em>');
  const tp1 = card(`<h3>⑧ 原地修改<small>跳过了，但界面是错的</small></h3><div class="stale"><div><small>count</small><b>3</b></div><div><small>界面上的 tint</small><b class="hot">0</b></div></div><p>=== 只认实例。改了对象里的 var，实例没变 → 跳过 → <b>显示旧值</b></p>`, 120, 470, 540, C.gone);
  const tp2 = card(`<h3>⑤ 新 List 也跳过了<small>代价是 equals</small></h3><pre class="mini-code">if ($changed and 0b1000 == 0)
    changed(tags)          // equals
else
    changedInstance(tags)  // ===</pre><p>List 是接口 → Unknown → <b>逐个元素比</b>，大列表心里有数</p>`, 690, 470, 540, C.a2);
  const tp3 = card(`<h3>没用到的参数<small>根本不参与比较</small></h3><p>编译器只比较函数体里<b>真正用到的</b>参数（<code>usedParams</code>）。参数传进来却没读，它变了也不会让函数重新执行</p>`, 1260, 470, 540, C.upd);
  // the code each trap is about, so the audience doesn't have to remember the quiz
  const snips = [
    [`val style = remember { UnstableStyle("m", 0) }
style.tint = n.toLong()   // 原地改 var
Badge(style)              // ⑧`, '小测验 · ⑧'],
    [`val all = listOf("kotlin", "", "compose")
Tags(all.filter { it.isNotEmpty() })
// ⑤ 每次都是新 List，内容相同`, '小测验 · ⑤'],
    [`@Composable fun Badge(style: Style) {
    Text("badge")   // 没读 style
}`, '示例'],
  ].map(([src, title], i) => codeBox(L, src, { x: 120 + i * 570, y: 280, w: 540, fs: 17, title, ln: false }));
  keep(snips.map((c) => c.el));
  [tp1, tp2, tp3].forEach((c, i) => { show(t + 0.4 + i * 2.4, snips[i].el, { dy: 12 }); show(t + 0.8 + i * 2.4, c, { dy: 18 }); });

  // ================= a_report =================
  t = vs('a_report') - 0.2;
  clear(t);
  head('a_report', '别猜，让编译器把判定打印出来', 'Compose Compiler <em>Reports</em>');
  const g1 = codeBox(L, `
composeCompiler {
    reportsDestination = layout.buildDirectory.dir("compose-reports")
    metricsDestination = layout.buildDirectory.dir("compose-metrics")
}`, { x: 120, y: 280, w: 1000, fs: 22, title: 'build.gradle.kts' });
  const g2 = codeBox(L, `
unstable class UnstableStyle {
  stable val label: String
  stable var tint: Long
  <runtime stability> = Unstable
}`, { x: 120, y: 560, w: 760, fs: 21, title: '*-classes.txt' });
  const g3 = codeBox(L, `
restartable skippable fun MessageRow(
  unstable message: Message
)
restartable skippable fun Tags(
  tags: List<String>          // 空白 = 编译期说不准
)`, { x: 920, y: 560, w: 880, fs: 21, title: '*-composables.txt' });
  keep(g1.el, g2.el, g3.el);
  show(t + 0.3, g1.el, { dy: 14 }); show(t + 1.4, g2.el, { dy: 14 }); show(t + 2.6, g3.el, { dy: 14 });
  const kw = keep(div(L, 'note', 1180, 300, '<b>restartable</b> 有重启入口<br><b>skippable</b> 能跳过<br><b>stable / unstable</b> / 空白 = 说不准'));
  show(t + 0.8, kw, { dx: -14, dy: 0 });

  // ================= c_case: the case =================
  t = vs('c_case') - 0.2;
  clear(t);
  head('c_case', '实战排查 · 消息列表', '一刷新，<em>整屏都在闪</em>');
  const raw = H.clip(L, 'media/case_raw.mp4', 1300, 210, 380, 844, { loop: true });
  keep(raw.box);
  show(t + 0.3, raw.box, { dy: 20 });
  raw.play(t + 0.4);
  const facts = [['数据层每 600 ms 推一次新列表', '仓库 / 数据库 / 网络：每次都是新对象'], ['每次只有 1 条的已读状态变了', ''], ['可屏幕上 9 行全部重组', '红色闪烁 = 函数体被执行 · ×N = 执行次数']];
  const fx = keep(facts.map(([a, b], i) => div(L, 'fact', 160, 330 + i * 150, `<span>${i + 1}</span><div><b>${a}</b><small>${b}</small></div>`)));
  fx.forEach((f, i) => show(t + 0.8 + i * 1.2, f, { dx: -18, dy: 0 }));
  const q = keep(div(L, 'bigq', 160, 800, '只有一条变了，<b>凭什么全部重来？</b>'));
  show(t + 4.6, q, { dy: 10 });

  // ================= c_diag =================
  t = vs('c_diag') - 0.2;
  hide(t, all.filter((x) => x !== raw.box)); all.length = 0; keep(raw.box);
  head('c_diag', '排查三步', '看计数 → 看报告 → <em>找原因</em>');
  const d1 = card(`<h3>1 · 看计数</h3><p>Layout Inspector → Show Recomposition Counts</p><div class="insp"><span>MessageRow</span><b class="hot">↻ 240</b><em>跳过 0</em></div>`, 120, 290, 1100, C.a1);
  const d2 = card(`<h3>2 · 看报告</h3><pre class="mini-code">restartable skippable fun MessageRow(
  <b class="hot">unstable</b> message: Message      // 能跳过，但用 ===
)</pre>`, 120, 500, 1100, C.upd);
  const d3 = card(`<h3>3 · 找原因</h3><pre class="mini-code">// :model 模块 —— 没有 Compose 编译器
data class Message(val id: Long, val author: String,
                   val text: String, val read: Boolean, …)</pre><p>全是 val，但<b>跨模块且没开 Compose 编译器 → Unstable</b>；仓库每次 new → === 永远不等</p>`, 120, 730, 1100, C.gone);
  [d1, d2, d3].forEach((c, i) => show(t + 0.4 + i * 2, c, { dx: -18, dy: 0 }));

  // ================= c_fix =================
  t = vs('c_fix') - 0.2;
  clear(t);
  head('c_fix', '两种修法', '都是让比较从 === <em>变回 equals</em>');
  const fA = card(`<h3>A · 映射成 UI 模型</h3><pre class="mini-code">@Immutable
data class MessageUi(
    val id: Long, val author: String,
    val text: String, val time: String,
    val read: Boolean)

val ui = remember(messages) {
    messages.map { it.toUi() }  // 仍是新对象！
}</pre><p>新对象没关系：类型稳定 → <b>equals 相等 → 跳过</b></p>`, 120, 280, 820, C.keep);
  const fB = card(`<h3>B · 稳定性配置文件</h3><pre class="mini-code">// stability_config.conf
com.fish.model.*

// build.gradle.kts
composeCompiler {
    stabilityConfigurationFiles.add(
        rootProject.layout.projectDirectory
            .file("stability_config.conf"))
}</pre><p>报告立刻变成 <code>stable message: Message</code><br>不改一行业务代码</p>`, 980, 280, 820, C.a1);
  show(t + 0.4, fA, { dy: 16 }); show(t + 2.4, fB, { dy: 16 });
  const wn = keep(div(L, 'depnote', 120, 880, '⚠ <b>@Immutable 和配置文件都是承诺，编译器不检查</b>：承诺了又原地修改 → 就是 ⑧：跳过 + 显示旧值', 1680));
  show(t + 4.8, wn, { dy: 8 });

  // ================= c_res =================
  t = vs('c_res') - 0.2;
  clear(t);
  head('c_res', '效果 · 同一台手机，连续 240 次刷新', '每次刷新重组的行数：<em>9.0 → 0.3</em>');
  const before = H.clip(L, 'media/case_raw.mp4', 1150, 230, 300, 667, { loop: true });
  const after = H.clip(L, 'media/case_ui.mp4', 1500, 230, 300, 667, { loop: true });
  keep(before.box, after.box);
  const cb = keep(div(L, 'ecap', 1150, 910, '直接传 Message', 300)), ca = keep(div(L, 'ecap', 1500, 910, '<b style="color:var(--keep)">UI 模型</b>', 300));
  show(t + 0.3, [before.box, after.box], { dy: 20, st: 0.15 });
  show(t + 0.5, [cb, ca], { dy: 6 });
  before.play(t + 0.4); after.play(t + 0.4);
  const B1 = H.bars(L, 120, 300, 960, [
    { label: '直接传 Message', v: 9.0, color: C.gone, text: '9.0 行' },
    { label: 'A · UI 模型', v: 0.3, color: C.keep, text: '0.3 行' },
    { label: 'B · 配置文件', v: 0.3, color: C.a1, text: '0.3 行' },
  ], { lw: 250 });
  const sub2 = keep(div(L, 'bsub', 120, 260, '每次刷新重组的行数'));
  keep(B1);
  show(t + 0.6, sub2, { dy: 6 });
  B1.forEach((b, i) => b.grow(t + 0.8 + i * 0.3));
  const sub3 = keep(div(L, 'bsub', 120, 560, '帧耗时（ms · FrameMetrics）'));
  const B2 = H.bars(L, 120, 600, 960, [
    { label: 'release 中位数', v: 12.07, color: C.gone, text: '12.07 <small>修前</small>' },
    { label: '', v: 10.88, color: C.keep, text: '10.88 <small>UI 模型</small>' },
    { label: 'debug p90', v: 42.72, color: C.gone, text: '42.72 <small>修前</small>' },
    { label: '', v: 15.80, color: C.keep, text: '15.80 <small>UI 模型</small>' },
  ], { lw: 250, rh: 58, max: 42.72 });
  keep(B2);
  show(t + 2.4, sub3, { dy: 6 });
  B2.forEach((b, i) => b.grow(t + 2.6 + i * 0.3));
  const n03 = keep(div(L, 'note', 120, 960, '为什么是 0.3 不是 1？变化的那条大多不在屏幕上，LazyColumn 根本没组合它 · <b>帧耗时只在 release + R8 上测</b>'));
  n03.style.fontSize = '21px';
  show(t + 4.4, n03, { dy: 6 });

  // ================= a_take =================
  t = vs('a_take') - 0.2;
  clear(t);
  hide(t, [before.box, after.box]);
  const tk = H.takeaway(L, [
    ['打开编译器报告，盯住 unstable', '尤其是数据层模块来的类型：映射成 UI 模型，或者写进 stability_config.conf'],
    ['不要原地修改传给 Composable 的对象', 'Strong skipping 下它会被跳过、显示旧值。要变就 copy()，或者放进 State'],
    ['先定性，再定量', 'Layout Inspector 看谁在重组；帧耗时只在 release + R8 上量'],
  ], 260, 230, 1400);
  keep(tk.card);
  show(t + 0.3, tk.card, { dy: 20 });
  tk.rows.forEach((r, i) => show(t + 0.9 + i * 0.9, r, { dx: -14, dy: 0 }));
});
