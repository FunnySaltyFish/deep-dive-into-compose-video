/* 03 状态：count 从 0 变成 1 */
H.scene('ch03', (L, { t0, t1, body }) => {
  const { tl, C, div, overlay, sfx, seg, vs, ve, kw, show, pop, hide, fade, move, swap, path, drawIn, march, travel,
    blk, chip, tag, codeBox, makePhone, IR } = H;
  const ov = overlay(L);

  // ---- s01: the increment lambda ----
  const code = codeBox(L, `
val count = remember { mutableIntStateOf(0) }
val n = count.intValue
val increment = remember(count) {
    { count.intValue += 1 }
}`, { x: 120, y: 175, w: 820, fs: 24, title: 'Counter.kt' });
  show(body, code.el, { dx: -30, dy: 0 });
  const hCount = code.hl(1, 1, C.keep);
  const hNum = code.hl(2, 2, C.ink2);
  const hInc = code.hl(4, 4, C.upd);
  fade(kw('s01', 'count.intValue'), hInc, 1, 0.3);
  sfx(kw('s01', 'count.intValue'), 'tick', 0.5);

  // ---- s02: captures the object, not the number ----
  const obj = blk(L, '<b>count</b><small>状态对象</small>', 1040, 190, C.keep, { cls: 'm solid', fs: 30, w: 760 });
  const num = blk(L, '<b>n = 0</b><small>第一次组合时读到的数字</small>', 1040, 330, C.ink2, { cls: 'm', fs: 30, w: 420 });
  const capY = code.y(4);
  const cap = path(ov, `M${940},${capY} C${990},${capY} ${990},${obj.cy} ${obj.bx - 10},${obj.cy}`, C.keep, { arrow: true, w: 4 });
  const tObj = kw('s02', '状态对象');
  fade(tObj - 0.3, hCount, 0.75, 0.3);
  show(tObj - 0.3, obj, { dx: 20, dy: 0, sfx: 'pop' });
  drawIn(tObj, cap, 0.5);
  const capT = tag(L, '捕获', C.keep, 956, (capY + obj.cy) / 2 - 18, { fs: 18 });
  show(tObj + 0.3, capT);
  const tNum = kw('s02', '数字 n');
  fade(tNum - 0.2, hNum, 0.65, 0.25);
  show(tNum - 0.2, num, { dx: 20, dy: 0, sfx: 'tick' });
  const no = tag(L, '✗ 没有捕获', C.gone, 1480, 352, { fs: 20 });
  pop(tNum + 0.3, no, { sfx: 'remove' });
  const whyCap = blk(L,
    '<div style="font-size:27px;font-weight:700;margin-bottom:12px">为什么捕获 <b>count</b>，而不是 <b>n</b>？</div>' +
    '<div style="font-size:23px;line-height:1.7;color:var(--ink);font-family:var(--sans)">' +
    '• <code>remember(count)</code> 缓存了 lambda，后续重组不会重建<br>' +
    '• 捕获 <b>count</b> 对象引用 → 每次点击都能读写最新的 <code>intValue</code><br>' +
    '• <code>n</code> 只是第 1 次组合时的 <code>Int</code> 副本（0），不是状态本身' +
    '</div>',
    120, 475, C.keep, { fs: 24, w: 820 });
  whyCap.style.padding = '22px 28px';
  show(tNum + 0.45, whyCap, { dy: 14 });

  // ---- s03: SnapshotMutableIntStateImpl + StateRecord ----
  const t3 = vs('s03');
  hide(t3, [num, no, whyCap, hNum]);
  swap(kw('s03', 'SnapshotMutableIntStateImpl'), obj, '<b>count</b> = SnapshotMutableIntStateImpl<small>对象本身一直是同一个</small>');
  const rec = blk(L, 'StateRecord<small>当前快照可见的记录</small>', 1040, 420, C.a1, { cls: 'm', fs: 28, w: 460 });
  const val = blk(L, '<span class="v">0</span>', 1540, 412, C.a1, { cls: 'bigv', w: 150 });
  val.style.textAlign = 'center';
  const link = path(ov, `M1270,${obj.by + obj.bh + 4} L1270,${rec.by - 10}`, C.a1, { arrow: true });
  const tRec = kw('s03', 'StateRecord');
  drawIn(tRec - 0.2, link, 0.3);
  show(tRec, rec, { sfx: 'pop' });
  show(tRec + 0.25, val, { s: 0.7 });
  const valLbl = div(L, 'lbl', 1545, 512, 'value');
  show(tRec + 0.3, valLbl);

  // ---- s04: read & write ----
  const snap = tag(L, '当前快照', C.a2, 1040, 610, { fs: 22 });
  const rd = path(ov, `M1100,605 L1100,${rec.by + rec.bh + 8}`, C.a2, { arrow: true });
  const rdT = div(L, 'lbl m', 1120, 548, 'readable()');
  const tRd = kw('s04', '读的时候');
  show(tRd, snap, { sfx: 'tick' }); drawIn(tRd + 0.2, rd, 0.3); show(tRd + 0.3, rdT);
  const rwCode = codeBox(L, `
// count.intValue += 1 实际分成两步：
val old = readable(next).value    // 读：0
if (old != 1) {
    writable(next) { value = 1 }  // 写：1
}`, { x: 120, y: 475, w: 820, fs: 24, title: 'SnapshotMutableIntStateImpl' });
  const hRd = rwCode.hl(2, 2, C.a2);
  const hWr = rwCode.hl(3, 5, C.upd);
  show(tRd, rwCode.el, { dy: 14 });
  fade(tRd + 0.25, hRd, 1, 0.25);
  const cmp = blk(L, 'intValue = 1<small>旧值 0 ≠ 新值 1 → 写入</small>', 1300, 600, C.upd, { cls: 'm', fs: 26, w: 480 });
  show(kw('s04', '比较'), cmp, { sfx: 'tick' });
  fade(kw('s04', '比较'), hRd, 0.25, 0.25);
  fade(kw('s04', '比较'), hWr, 1, 0.25);
  const tW = kw('s04', '写进');
  swap(tW, val.querySelector('.v'), '1', { color: C.upd });
  tl.fromTo(val, { scale: 1 }, { scale: 1.12, duration: 0.15, yoyo: true, repeat: 1, ...IR }, tW + 0.1);
  sfx(tW, 'ding', 0.4);

  // ---- s05: why records & snapshots ----
  // one object, a chain of records; each snapshot picks the record it is allowed to see
  // talk mode skips s05, so keep s04's rwCode/snap/cmp visible until s06 dims the whole screen together
  if (!window.TALK) {
    const t5 = vs('s05');
    hide(t5 - 0.1, [snap, rd, rdT, cmp, rwCode.el]);
    const box5 = div(L, 'panel', 1040, 570, '<div class="ph">示意 · 一个对象，一串记录</div>', 760, 370);
    show(t5 + 0.1, box5, { op: 1 });
    const vA = blk(L, 'StateRecord<small>snapshotId 3 · value = 0</small>', 1070, 630, C.a1, { cls: 'm', fs: 22, w: 310 });
    const vB = blk(L, 'StateRecord<small>snapshotId 5 · value = 1</small>', 1460, 630, C.a1, { cls: 'm', fs: 22, w: 310 });
    const nx = path(ov, `M${vA.bx + vA.bw + 6},${vA.cy} L${vB.bx - 10},${vB.cy}`, C.a1, { arrow: true });
    const nxT = div(L, 'lbl m', 1392, vA.cy + 6, 'next');
    const sA = tag(L, '快照 A（写入前开启）', C.a2, 1070, 800, { fs: 20 });
    const sB = tag(L, '全局快照（已写入）', C.a3, 1460, 800, { fs: 20 });
    const pA = path(ov, `M${vA.cx},796 L${vA.cx},${vA.by + vA.bh + 10}`, C.a2, { arrow: true });
    const pB = path(ov, `M${vB.cx},796 L${vB.cx},${vB.by + vB.bh + 10}`, C.a3, { arrow: true });
    const tDiff = kw('s05', '隔离');
    show(tDiff - 0.6, vA, { sfx: 'tick' });
    drawIn(tDiff - 0.4, nx, 0.3); show(tDiff - 0.3, nxT);
    show(tDiff - 0.2, vB);
    show(tDiff, [sA, sB], { st: 0.2 });
    drawIn(tDiff + 0.2, pA, 0.35); drawIn(tDiff + 0.4, pB, 0.35);
    const db = tag(L, '≈ 数据库的多版本（MVCC）：读时按快照挑版本', C.ink2, 1070, 852, { fs: 20 });
    show(kw('s05', '数据库'), db, { sfx: 'tick' });
    const note5 = div(L, 'lbl', 1072, 900, '注：只有旧快照还开着、仍需要旧值时，才会保留旧记录；否则写入直接覆盖原来那条。');
    note5.style.fontSize = '17px';
    show(kw('s05', '数据库') + 0.3, note5);
    const t6 = vs('s06');
    const all5 = [box5, vA, vB, nx, nxT, sA, sB, pA, pB, db, note5];
    hide(t6 - 0.1, all5);
  }

  // ---- s06: nothing re-executed yet ----
  const dimSet = window.TALK
    ? [code.el, obj, rec, val, valLbl, link, cap, capT, snap, rd, rdT, cmp, rwCode.el]
    : [code.el, obj, rec, val, valLbl, link, cap, capT];
  fade(kw('s06', '可是'), dimSet, 0.18);
  const P = makePhone(L).place(760, 150, 0.85);
  P.setEven(t0);
  show(kw('s06', '屏幕'), P.el, { dy: 30, sfx: 'whoosh', g: 0.4 });
  const olT = P.outline(P.R.P, C.upd, '还是 Even 0');
  pop(kw('s06', 'Even 0'), olT, { s: 1.06 });
  const notRun = blk(L, 'Counter()<small>一行代码都还没有重新执行</small>', 1300, 420, C.gone, { cls: 'm', fs: 30 });
  show(kw('s06', 'Counter'), notRun, { sfx: 'tick' });

  // ---- s07: the state doesn't know its readers ----
  // open the object up: it holds the record chain, and no list of readers
  const t7 = vs('s07');
  hide(t7 - 0.1, window.TALK
    ? [P.el, olT, notRun, code.el, cap, capT, snap, rd, rdT, cmp, rwCode.el]
    : [P.el, olT, notRun, code.el, cap, capT]);
  fade(t7, [obj, rec, val, valLbl, link], 1);
  const inside = blk(L,
    '<div style="font-size:26px;font-weight:700;margin-bottom:14px">SnapshotMutableIntStateImpl 里有什么？</div>' +
    '<div style="font:23px/1.9 var(--mono);color:var(--ink)">' +
    '<span style="color:var(--keep)">✓</span> next: StateRecord   <span style="color:var(--ink3)">// 各版本的值</span><br>' +
    '<span style="color:var(--gone)">✗</span> observers / 订阅者列表   <span style="color:var(--ink3)">// 没有</span>' +
    '</div>', 120, 190, C.keep, { w: 820 });
  inside.style.padding = '24px 30px';
  show(t7, inside, { dx: -20, dy: 0, sfx: 'whoosh', g: 0.4 });
  const who = tag(L, '谁在用我？不知道', C.upd, 1560, 136, { fs: 22 });
  pop(kw('s07', '谁在用'), who);
  const comp = blk(L, '依赖关系 ← 组合过程', 1040, 600, C.a2, { fs: 30, cls: 'solid' });
  show(kw('s07', '组合过程'), comp, { sfx: 'tick' });
  const how = blk(L,
    '<div style="font:22px/1.8 var(--mono);color:var(--ink)">' +
    '组合时读 count.intValue<br>' +
    '&nbsp;&nbsp;→ readable() 通知快照的 <b>readObserver</b><br>' +
    '&nbsp;&nbsp;→ 组合把 “count → 当前作用域” 记进自己的表' +
    '</div>', 120, 470, C.a2, { w: 820 });
  how.style.padding = '20px 30px';
  show(kw('s07', '组合过程') + 0.3, how, { dy: 14 });

  // ---- s08: back to the first composition ----
  const t8 = vs('s08') - 0.3;
  hide(t8, [inside, how, who, rec, val, valLbl, link, comp]);
  swap(t8 + 0.1, obj, '<b>count</b><small>S0 · value = 0（第一次组合时）</small>', { sfx: false });
  const cc = codeBox(L, `
@Composable
fun Counter() {
    val count = remember { mutableIntStateOf(0) }
    val n = count.intValue
    val even = n % 2 == 0
    val increment = remember(count) { … }
    Column {
        CounterTile(label = "$prefix $n", …)
        if (even) … else …
        IncrementControl(onClick = increment)
    }
}`, { x: 120, y: 170, w: 840, fs: 24, title: 'Counter.kt · 第一次组合' });
  show(t8 + 0.2, cc.el, { dx: -30, dy: 0, sfx: 'whoosh', g: 0.4 });
  const hN = cc.hl(4, 4, C.keep);
  const tN = kw('s08', 'val n');
  fade(tN, hN, 1, 0.3);
  const rp = path(ov, `M640,${cc.y(4)} C900,${cc.y(4)} 900,${obj.cy} ${obj.bx - 10},${obj.cy}`, C.keep, { arrow: true, w: 4 });
  drawIn(tN + 0.2, rp, 0.5);
  travel(tN + 0.2, rp, 0.6, C.keep, { sfx: 'swoosh', g: 0.3 });
  const obs = tag(L, '读取被观察到：readable() → readObserver', C.keep, 1040, obj.by - 50, { fs: 20 });
  show(kw('s08', '观察'), obs);

  // ---- s09: RecomposeScope ----
  const hScope = cc.hl(2, 12, C.a2);
  const tSc = kw('s09', '重组作用域');
  fade(tSc, hScope, 0.6, 0.4);
  const rc = blk(L, 'RecomposeScope · <b>RC</b><small>= Counter 的函数体</small>', 120, cc.top(13) + 24, C.a2, { cls: 'm solid', fs: 26 });
  show(kw('s09', 'RecomposeScope'), rc, { sfx: 'pop' });

  // ---- s10: the observation record ----
  const ob = blk(L, 'observations<small>count  →  RC（Counter）</small>', 1040, 380, C.upd, { cls: 'm', fs: 30, w: 560 });
  const t10 = vs('s10');
  show(t10 + 0.2, ob, { sfx: 'ding', g: 0.4 });
  const o1 = path(ov, `M1320,${obj.by + obj.bh + 4} L1320,${ob.by - 10}`, C.upd, { arrow: true });
  const o2 = path(ov, `M${ob.bx - 8},${ob.cy + 20} C900,${ob.cy + 80} 760,${rc.cy} ${rc.bx + rc.bw + 10},${rc.cy}`, C.upd, { arrow: true });
  drawIn(t10 + 0.3, o1, 0.3); drawIn(t10 + 0.5, o2, 0.6);

  // ---- s11: children receive plain values ----
  const t11 = vs('s11');
  const kids = [
    ['CounterTile', 'label: String', C.a1], ['if (even)', 'Boolean', C.a2], ['IncrementControl', 'onClick: () → Unit', C.a3],
  ].map(([a, b, c], i) => blk(L, `${a}<small>${b}</small>`, 1040 + i * 280, 610, c, { cls: 'm', fs: 22, w: 260 }));
  show(kw('s11', '卡片'), kids, { st: 0.15, sfx: 'tick' });
  const nr = kids.map((k) => {
    const p = path(ov, `M${k.cx},${k.by - 6} L${k.cx},${ob.by + ob.bh + 18}`, C.gone, { dash: '6 8', w: 3 });
    return p;
  });
  const tNo = kw('s11', '没有直接读');
  nr.forEach((p, i) => drawIn(tNo + i * 0.1, p));
  const xs = kids.map((k) => { const x = div(L, 'qmark', k.cx, (k.by + ob.by + ob.bh) / 2 + 4, '✗'); x.style.fontSize = '38px'; x.style.color = C.gone; return x; });
  xs.forEach((x, i) => pop(tNo + 0.2 + i * 0.1, x, { sfx: i ? false : 'remove' }));
  // why each one is not registered
  const whyNo = ['拼好的 String', '算好的 Boolean', '点击时才执行'].map((t, i) => {
    const l = div(L, 'lbl', kids[i].cx + 26, (kids[i].by + ob.by + ob.bh) / 2 - 8, t);
    l.style.fontSize = '17px'; return l;
  });
  show(tNo + 0.5, whyNo, { st: 0.1, dy: 0 });
  const xNote = div(L, 'lbl', 1040, kids[0].by + kids[0].bh + 16, '✗ = 组合时没有读 count，observations 里没有它们');
  xNote.style.fontSize = '18px';
  show(tNo + 0.8, xNote, { dy: 0 });
  const only = tag(L, '依赖只在这里', C.a2, rc.bx + rc.bw + 20, rc.by + 14, { fs: 22 });
  const tOnly = kw('s11', '依赖只登记');
  pop(tOnly, only);
  tl.fromTo(rc, { scale: 1 }, { scale: 1.05, duration: 0.18, yoyo: true, repeat: 1, ...IR }, tOnly);

  hide(t1 - 0.5, [...L.children]);
});
