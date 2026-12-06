/* What each page is for: one line per step, keyed by the step's first cue id (see plan.js sections).
   Shown at the top of the notes view (N, or the 📝 button bottom-left) above the full script, so a
   reviewer can tell what a page is meant to say without hearing the talk. */
window.TALK_NOTES = {
  // 开场
  o_cover: '封面与自我介绍。抛出主题：点一下按钮、数字加一，背后发生了什么。说明全场基于 Kotlin 2.4.21 / Compose 1.13.0。',
  o_live: '现场演示：手机里跑的是 Compose for Web 编译的真 Compose。点 +1，让观众先看到这次点击的“结果”。',
  c04: '用原视频的开场把问题聚焦：手指按下到画面刷新，这一瞬间里发生了什么。',
  o_map: '路线图：主线沿着点击走完全程，途中停下来深挖四处（跳过判定、LinkBuffer、Modifier.Node、读取位置），每处都落到日常写法。',

  // 01 旅程 · 从点击到重组
  c06: '介绍贯穿全场的示例代码：Counter 用 remember 保存 count，Column 里有卡片、分支文字和 +1 按钮。',
  c09: '建立心智模型：屏幕上的每个方块都是 LayoutNode，按父子关系组成 UI 树。',
  c11: '再点一次，对比 UI 树的变化：分支被替换，但卡片节点被复用、只改了内容。后面要解释“凭什么”。',
  p01: '点击的入口：整个 Compose 界面只有一个 View（AndroidComposeView），按钮、卡片都不是 View。',
  p07: '真正处理点击的是 clickable 留在节点上的 ClickableNode（为深挖三埋伏笔）。',
  p10: '点击最终调用的就是我们传入的 increment。',
  s01: 'increment 只做一件事：count.intValue += 1；它捕获的是状态对象，不是当时读到的数字。',
  s03: '状态内部：对象不变，值放在 StateRecord 里；写入先比较新旧值，不同才写。',
  s06: '强调：写完之后屏幕没变，Counter 也还没重新执行——写入本身不触发重组。',
  s07: '依赖关系不是状态记住的，而是组合时“读取”被观察并登记到 RecomposeScope（Counter 的函数体）。',
  s10: '结论：只有 Counter 读了 count，下面的卡片和文字拿到的是普通值，依赖只登记在 Counter 上。',
  d04: 'Recomposer 收到写入通知，查表找到读过 count 的作用域，把它标记为失效。',
  d07: '调度：通过帧时钟预约下一帧，不轮询；下一帧在可变快照里重新执行失效作用域，这就是重组。',
  r01: '为什么重组时 remember 能拿回同一个 count：编译器给每个 Composable 加上 Composer 参数，remember 变成读写缓存。',
  r08: '第二次执行时 Composer 沿旧表逐格对照，同一位置有值就直接取回。',
  r12: '一句话总结：在 Compose 里，调用位置本身就是身份。',

  // 02 ★ 跳过判定与稳定性
  a_q: '深挖一的问题：Counter 重组后，子组件要不要跟着执行？区分“谁失效了”与“谁能跳过”，本段只讲后者。',
  a_quiz: '小测验：8 个参数各异的子组件，点三次 +1，有几个会重新执行？请观众先猜。',
  a_gen: '看编译器生成的代码：$dirty 比较参数，shouldExecute 这扇门决定执行还是 skipToGroupEnd。',
  a_bits: '$changed 位域：每参数 3 bit，不确定 / 相同 / 不同 / Static / 不稳定标记，以及比较传播。',
  a_cmp: 'changed 与 changedInstance 的唯一区别：equals 还是 ===。用哪个取决于类型稳不稳定。',
  a_stab: 'Stability.kt 的推断顺序（按源码）：注解 → 内置/配置 → Java、接口、外部模块 → 自己的类。重点：外部模块的类一律不稳定。',
  a_strong: 'Strong Skipping 改了什么：不稳定类型也能跳（用 ===），lambda 自动 remember；2.4 起关闭它的 DSL 已是 ERROR 级弃用。',
  a_live: '现场揭晓：同一份源码编译两次，左关右开 Strong Skipping，各点三次。默认模式下答案是 1 个。',
  a_why: '逐个解释 8 个子组件为什么跳过或重组；真机 release + R8 结果一致。点出 8 号“最省”其实是 bug。',
  a_traps: '三个坑：原地修改 var 会显示旧值（从“慢”变成“错”）；List 走 equals 要注意成本；只比函数体里用到的参数。',
  a_report: '不用猜：打开编译器报告，classes.txt / composables.txt 直接告诉你稳定性和能否跳过。',
  c_case: '真实案例引入：消息列表每次只变一条，屏幕上 9 行却全部重组。',
  c_diag: '排查三步：Inspector 看计数 → 报告里参数 unstable → 原因是 Message 在没用 Compose 编译器的 model 模块。',
  c_fix: '两种修法：映射成 UI 模型，或稳定性配置文件；提醒 @Immutable/配置都是承诺，编译器不检查。',
  c_res: '修复效果的真机数据：每次刷新重组行数 9 → 0.3；强调帧耗时要在 release + R8 上测。',
  a_take: '本段落地：打开报告盯 unstable；不要原地修改传入对象；Inspector 定性、release + R8 定量。',

  // 03 旅程 · SlotTable 与应用
  t01: 'SlotTable 的内存结构：groups（每个 group 5 个 Int）+ slots 两个扁平数组。',
  t09: 'gap buffer：像文本编辑器光标，在哪改就把空隙挪到哪。',
  m01: '回答开头的问题：边执行边对照旧表，同位置同 key 就是同一个东西。',
  m08: '偶数分支整段删除，奇数分支全新创建。',
  m11: 'IncrementControl 参数没变，整个跳过（呼应深挖一）。',
  a01: '重组不直接改 UI 树，而是生成 ChangeList，结束后由 Applier 统一执行。',

  // 04 ★ LinkBuffer
  e01: '从 gap buffer 的代价引出新实现 LinkBuffer：改链接，不搬数据。',
  b_struct: '两种布局对比：GapBuffer 每 group 5 Int、子树必须连续；LinkBuffer 6 Int，多了 next/child 链接。',
  b_rev: '动画对比反转列表：GapBuffer 整棵子树复制，LinkBuffer 只改 next；也公平说明 gap buffer 顺序读写的优势。',
  b_bench: '真机数据：反转 14 倍、删再加 8 倍，单次移动差不多，纯文字变化甚至略慢。提醒这是放大的场景。',
  b_how: '怎么打开：debug 设 flag 即可；release 下运行时赋值无效，只能用 R8 -assumevalues。仍是实验性 API。',
  b_take: '本段落地：列表给稳定 key；大量重排的页面可以评估 LinkBuffer，但别无脑全开。',

  // 05 旅程 · Modifier
  o01: '卡片外观变了：Modifier 每次重新创建，但只是轻量的描述。',
  o04: '真正干活的是 LayoutNode 上的 Modifier.Node 链，NodeChain 逐个比较新旧元素。',
  o07: '比较结果：同类型更新参数、不同类型才新建；五个节点只新建了一个。',

  // 06 ★ 自己写 Modifier
  m_three: '自己写 Modifier 的三种方式：普通扩展函数 / composed / Modifier.Node。问题：composed 为什么不推荐了？',
  m_composed: 'composed 源码：materialize 在组合中跑工厂；不带 key 的 ComposedModifier 不相等，让子组件永远跳不过。',
  m_live: '现场对照：同一个高亮修饰符，composed 版每次都重组（工厂跑 12 次），Node 版一次都不重组。',
  m_node: 'Modifier.Node 的写法：Element（data class，可比较）+ Node（长期存活、有生命周期、只 invalidate 需要的阶段）。',
  m_bench: '真机数据：不带 key 的 composed 是 Node 的两倍多；带 key 接近 Node。代价在于“让比较失效”。',
  m_take: '本段落地：组合现有修饰符用扩展函数；需要状态用 Modifier.Node；老 composed 先加 key 再迁移。',

  // 07 旅程 · 布局与绘制
  l07: '布局：分支变高，Column 在放置阶段把按钮往下挪——组合跳过了，位置照样更新。',
  g01: '绘制：graphicsLayer 参数直接设到图层上，只改这些属性时连内容都不用重画。',
  g10: '画面更新完成，屏幕出现 Odd 1。',

  // 08 ★ 读取位置
  z08: '假设只在 graphicsLayer 里读 count：读取登记在图层阶段，只更新图层，重组和测量都跳过。',
  z10: '核心一句话：读取发生在哪个阶段，哪个阶段就重新工作。',
  r_live: '现场对照：进度条在函数体读 vs 在 drawBehind 读，真机 3 秒 183 次重组 对 1 次。',
  r_table: '速查表：内容/结构在函数体读；位置/尺寸用 offset、layout 的 lambda；颜色/透明度/变换用 drawBehind、graphicsLayer 的 lambda。',

  // 收尾
  z01: '回顾整条链路：点击 → 状态写入 → 失效 → 重组对照 SlotTable → 应用 → 修饰符比较 → 布局绘制。',
  z07: '每一步都只做必要的事：状态没换、卡片没换、五个修饰符节点只新建一个。',
  z_list: '六条可以带回去的建议。',
  z_four: '如果只记四句话。',
  z_thanks: '致谢，给出仓库地址，进入提问。',
};
