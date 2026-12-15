/* What each page is for: one line per step, keyed by the step's first cue id (see plan.js sections).
   Shown at the top of the notes view (N, or the 📝 button bottom-left) above the full script, so a
   reviewer can tell what a page is meant to say without hearing the talk. */
window.TALK_NOTES = {
  // 开场
  o_cover: '自我介绍，抛出主题：点一下按钮、数字加一，背后发生了什么。说明版本：Kotlin 2.4.21 / Compose 1.13.0。',
  o_live: '现场演示：幻灯片里跑的是 Compose for Web 编译的真 Compose。点 +1，先让大家看到这次点击的结果。',
  c04: '把问题聚焦到这一瞬间：从手指按下到画面刷新，Compose 做了什么。',
  o_map: '路线图：主线沿着点击走完全程，途中深挖三处（跳过判定、写 Modifier、读取位置），每处都落到日常写法。',

  // 01 旅程 · 从点击到重组
  c06: '贯穿全场的示例代码：Counter 用 remember 保存 count，Column 里有卡片、分支文字和 +1 按钮。',
  o_layout: '关键衔接：Column / Box / BasicText / CounterTile 最底层都会调 Layout()，通过 ReusableComposeNode(factory = LayoutNode.Constructor) 创建真实 LayoutNode 并挂上 measurePolicy 与 Modifier；嵌套调用递归长出下一页的 UI 树。',
  c09: '心智模型：屏幕上的每个方块都是 LayoutNode，按父子关系组成 UI 树。',
  c11: '再点一次，看 UI 树的变化：分支被替换，卡片节点被复用、只改了内容。引出问题：Compose 怎么决定留哪些、换哪些。',
  p01: '整个 Compose 界面只有一个 View（AndroidComposeView）；命中测试后按 PointerEventPass 三轮派发：Initial（父→子拦截）→ Main（子→父主力处理）→ Final（父→子收尾）。',
  p07: '真正处理点击的是 clickable 留在节点上的 ClickableNode。后面讲 Modifier.Node 时会再提到它。',
  p10: '点击最终调用的就是我们传入的 increment。',
  s01: 'increment 只做一件事：count.intValue += 1。它捕获的是状态对象，不是当时读到的数字。',
  s03: 'count 是 SnapshotMutableIntStateImpl：对象只是外壳，从头到尾不换；值放在它挂着的 StateRecord 里。',
  s04: '读：取当前快照可见的记录；写：新旧值不同才写入。写入相同的值，后面的流程都不会发生。',
  s05: '记录 + 快照让不同快照各看各的版本（类似数据库事务）。',
  s06: '写完之后屏幕还是 Even 0，Counter 一行代码都没重新执行。',
  s07: '状态对象本身没有订阅者列表，它不知道谁在用自己；引出问题：依赖记在哪儿。',
  s08: '依赖是在第一次组合时记下的：读取 count.intValue 被观察到，登记到当前 RecomposeScope（Counter 的函数体）。',
  s10: '只有 Counter 读了 count；卡片和文字拿到的是普通值，依赖只登记在 Counter 上。',
  d01: 'GlobalSnapshotManager 观察所有写入，发信号让主线程统一处理；一次点击改多个状态，也只通知一次。',
  d04: 'Recomposer 拿到 changed = { count }，查表找到 Counter，标记失效。到这里仍然只是记账，屏幕没变。',
  d07: 'Recomposer 向 Choreographer 预约下一帧；没有失效的作用域就什么都不做。',
  d09: '下一帧到来，withFrameNanos 唤醒 Recomposer：取出失效列表 [Counter RC] → 在 MutableSnapshot 中重跑 Counter() 对照 SlotTable → 提交快照并交出 ChangeList，这一整步就是重组。',
  r01: '问题：Counter 重新执行时，remember 凭什么能拿回同一个 count？',
  r02: '编译器改写每个 Composable：加 Composer 参数，包进 startRestartGroup / endRestartGroup，remember 变成 composer.cache 读写缓存；底部引出缓存从 SlotTable 读取，顺畅过渡到下一页游标对照。',
  r08: '承接上一页：右边就是首次组合填好的 SlotTable；第二次执行时 Composer 拿 SlotReader 游标沿旧表逐格对照，命中 remember 直接取回 count。',
  r12: '调用位置就是身份。标 RC 的行是重组作用域，能单独重来、能跳过；Column、if 分支是 inline，属于 Counter。',
  m01: '承上：重提开头的问题（卡片留下、分支换掉，凭什么）。答案：边执行边对照旧表，同一位置 + 同一 key = 同一个东西。顺势点出列表给稳定 key 的原因（不给按下标错位、给 ID 才能认出同一个东西换了位置）。',
  m08: '按规则对照：偶数分支整段删除，奇数分支全新创建。引出深挖一：位置没变的子组件凭什么跳过？',

  // 02 ★ 跳过判定与稳定性
  a_q: '区分两个问题：谁失效（看读取）和谁能跳过（看参数）。本段只讲后者：门口怎么比。',
  a_what: 'Stability 的三条条件；稳定 / 不稳定 / 说不准三类举例。重点标出：其他模块、没开 Compose 编译器的类一律不稳定（实战案例的伏笔）。',
  a_strong: 'Strong Skipping（2.0.20 起默认）：不稳定类型也能跳过，改用 === 比较；lambda 自动 remember。2.4 起关闭开关是 ERROR 级弃用。',
  a_gen: '编译器生成的门：稳定类型直接生成 changed(equals)，不稳定类型（如本页 UnstableStyle）直接生成 changedInstance(===)；shouldExecute 决定执行还是 skipToGroupEnd。',
  a_unknown: '承接上一页：List 等接口（Unknown）编译期定不下来，被调方同时生成 changed(equals) 和 changedInstance(===)，运行时看 $changed 第 3 位（0b1000，不稳定标志位）。调用方传 List 接口（如 listOf / filter）时传 0b0000 走 equals；传明确不稳定的 MutableList / ArrayList 时把第 3 位置 1（0b1000）走 ===。',
  a_quiz: '小测验：8 个参数各异的子组件，点三次 +1，几个会重新执行？给观众十秒，弹幕作答。',
  a_ans: '公布两个答案：关闭 Strong Skipping 是 4 个（②③⑦⑧），默认模式只有 1 个（②）。马上现场验证。',
  a_live: '现场验证：同一份源码编译两次，左关右开 Strong Skipping，各点三次。左边 ②③⑦⑧ 变红，右边只有 ②。',
  a_why: '逐个解释 8 个子组件为什么跳过或重组，真机 release + R8 结果一致。④⑤：$changed 第 3 位（0b1000）未置 1，走 equals（大列表有逐元素比较成本）。底部高亮 ⑧ 原地修改陷阱：count=3 但界面 tint=0，=== 只认实例导致跳过并显示旧值（从“慢”变成“错”）。',
  c_case: '真实案例：消息列表每次只变一条，屏幕上 9 行却全部重组。',
  c_diag: '排查三步：Inspector 看计数 → 编译器报告里参数是 unstable（顺带讲怎么打开报告）→ 原因是 Message 在没开 Compose 编译器的 model 模块。',
  c_fix: '两种修法：映射成 UI 模型，或稳定性配置文件。@Immutable / 配置文件都是承诺，编译器不检查。',
  c_res: '真机数据：每次刷新重组行数 9 → 0.3；帧耗时只在 release + R8 上测，debug 用来定性。',
  a_take: '本段落地：打开报告盯住 unstable；不要原地修改传入的对象；Inspector 定性、release + R8 定量。',

  // 03 旅程 · SlotTable 与应用
  t01: 'SlotTable 的内存结构：groups（每个 group 5 个 Int）+ slots 两个扁平数组。',
  t09: 'gap buffer：像文本编辑器的光标，在哪改就把空隙挪到哪。页面上标出代价（挪 gap 时中间的格子整段搬），再用“整个列表重排呢？”引到下一页的反转对比。',
  b_rev: 'LinkBuffer 一页带过：反转列表时 GapBuffer 整棵子树复制，LinkBuffer 只改链接；真机 112 → 7.8 ms。1.13.0 默认关闭、实验性；能马上做的是列表给 key。',
  b_qr: '延伸阅读：弹出 LinkBuffer 源码解析文章二维码（掘金），感兴趣可扫码阅读。',
  m11: 'IncrementControl 参数没变，门口判定跳过 → skipToGroupEnd：读游标直接跳到这个 group 的结尾，整棵子树不执行，旧表里的数据和节点原样保留。呼应跳过判定那页代码里的 else 分支。',
  a01: '同屏对照：重组中 Composer 不直接改 UI 树（✗），而是把修改记进右侧 ChangeList；重组结束后由 Applier 按清单统一动手改 LayoutNode 树（✓）。',

  // 04 旅程 · Modifier
  o01: '卡片外观变了：Modifier 每次重新创建，但只是轻量的描述。',
  o04: '真正干活的是挂在 LayoutNode 上的 Modifier.Node 链，每个描述元素对应一个长期存活的节点。',
  o05: 'NodeChain 逐个比较新旧元素：宽度、高度完全相等，节点原样保留。',
  n_two: '官方推荐的 Modifier.Node 写法：Element（描述，每次新建，要能比较 → data class；create / update）+ Node（长期挂在 LayoutNode 上干活，生命周期、协程、只 invalidate 需要的阶段）。回扣开头的 ClickableNode。',
  n_mat: 'Layout 每被组合一次：materialize 展开链 → SetModifier → NodeChain 比较。全是 Element 时原样返回；composed 分支留悬念到第 05 段。子组件被跳过 → 整套不发生。',
  o07: '同类型更新参数、不同类型才新建；五个节点只新建了一个。规则：能比较，才能复用。',

  // 05 ★ 自己写 Modifier
  m_three: '放大对比两种常见写法与示例代码：① 普通扩展函数（不读状态，纯组合现有修饰符）；② composed（过去用来读/记状态，如早期 clickable 读手势/按压状态）。',
  m_bad: '② composed 标上“官方已不再推荐”，标题切为问题“composed 用了好多年，为什么不推荐了？”，直接回扣 materialize 红色分支进入拆解。',
  m_composed: '问题一：composed 往链上放的是“欠条”ComposedModifier，materialize 在组合里跑工厂兑换；宿主每次重组都再跑一遍。',
  m_eq: '问题二：不带 key 的 ComposedModifier 没有 equals，每次都是新对象 → 传给子组件永远跳不过；带 key 的按 key 比较。',
  m_live: '先看右边关键代码（父组件读 count；Tile 只收一个 Modifier；composed vs data class Element），再现场点三次：composed 版子组件每次都重组（工厂跑 12 次），Node 版一次都不重组。',
  m_bench: '真机数据：不带 key 的 composed 是 Node 的两倍多；带 key 接近 Node。代价在于让比较失效。',
  m_take: '本段落地：组合现有修饰符用扩展函数；需要状态用 Modifier.Node；老 composed 先加 key 再迁移。',

  // 06 旅程 · 布局与绘制
  g_layer: '一页总览，对照左侧 CounterTile 代码讲清三步：① 布局测量与放置（按钮跳过组合照样下移）；② graphicsLayer 对应 RenderNode，只改属性不用重录显示列表；③ 边框/文字变化重录显示列表 → RenderThread → GPU 上屏（代码返回 ≠ 像素上屏），自然铺垫下一节「读取位置」。',

  // 07 ★ 读取位置
  z08: '只在 graphicsLayer 的 lambda 里读 count：读取登记在图层阶段，重组和测量都跳过。核心原则：读取发生在哪个阶段，哪个阶段就重新工作（Column / Row / Box 是 inline，不是重组作用域）。',
  r_code: '代码与实时演示同屏：左侧 LIVE 进度条对照（每帧重组 vs ×1，真机 3 秒 183 次对 1 次）；右侧两个代码框分别展示在 Screen 函数体读与推迟到 Bar 的 drawBehind 里读，并在各自底部附结论。',
  r_table: '速查表：内容 / 结构在函数体读；位置 / 尺寸用 offset、layout 的 lambda；颜色 / 透明度 / 变换用 drawBehind、graphicsLayer 的 lambda。',

  // 收尾
  z01: '回顾整条链路：点击 → 状态写入 → 失效 → 重组对照 SlotTable → 应用 → 修饰符比较 → 布局绘制。',
  z07: '每一步都只做必要的事：状态没换、卡片没换、五个修饰符节点只新建一个。',
  z_list: '六条可以带回去的建议。',
  z_thanks: '致谢，给出仓库地址，进入提问。',
};

/* What to say over the video pages, keyed like TALK_NOTES (array of paragraphs).
   Shown as 讲稿 in the notes view and the presenter view; the video narration stays below for reference. */
window.TALK_SCRIPT = {
  // 开场
  c04: [
    '从手指按下，到屏幕换上新画面，也就十几毫秒。这十几毫秒里，Compose 到底干了哪些活？',
    '今天我们就把这一下点击拆开，一步一步地看。',
  ],

  // 01 旅程 · 从点击到重组
  c06: [
    '先看代码。Counter 用 remember 存了一个状态 count，下面是一个 Column，里面三样东西：显示数字的卡片、一段分支文字，还有加一按钮。',
    '这段代码会陪我们走完全场，大家先混个脸熟。',
  ],
  c09: [
    '在 Compose 眼里，屏幕上的每个方块都是一个节点，叫 LayoutNode。它们按父子关系连起来，就是一棵 UI 树。',
  ],
  c11: [
    '盯住这棵树，再点一次。分支文字的节点被拆掉，换上一个新的 Column，挂着两行字；但卡片和卡片里的文字，还是原来那两个节点，只是内容变了。',
    '有的留下，有的换掉。Compose 是怎么做这个决定的？带着这个问题，我们从手指碰到屏幕开始。',
  ],
  p01: [
    '手指碰到屏幕，系统把触摸事件交给窗口里的 View。这里有个可能有点反直觉的事实：整个 Compose 界面只有一个 View，叫 AndroidComposeView。按钮、卡片、文字，统统不是 View。',
    '它把事件转成 Compose 自己的指针事件，沿 LayoutNode 树命中按钮后，按三轮派发：先 Initial 从父到子给父容器拦截机会，再 Main 从子到父主力处理，最后 Final 从父到子收尾观察。',
  ],
  p07: [
    '找到了，是按钮。那真正处理点击的是谁？是 clickable 修饰符在节点上留下的一个对象，叫 ClickableNode。这个名字先记住，后面讲自己写 Modifier 的时候，它还会出场。',
  ],
  p10: [
    '绕了一圈，最后调用的，就是我们自己传进去的 increment。',
  ],
  s01: [
    'increment 里只有一句：count.intValue 加一。注意，它捕获的是 count 这个状态对象，不是当时读到的那个数字。',
  ],
  s03: [
    'count 的真实类型叫 SnapshotMutableIntStateImpl。名字很长，记住一点就够：对象本身只是个外壳，从头到尾不换；真正的值，放在它挂着的 StateRecord 里。',
  ],
  s04: [
    '读的时候，取当前快照能看到的那条记录；写的时候，先比新旧值，不一样才写。0 和 1 不一样，于是写进 1。',
    '顺便说一句：如果写进去的值和原来一样，后面这一整套流程都不会发生。',
  ],
  s05: [
    '为什么不直接把值存在对象上？因为 Compose 允许不同的快照，各自看到同一个状态的不同版本，有点像数据库的事务。',
  ],
  s06: [
    '好，写完了。可这时候屏幕上还是 Even 0，Counter 一行代码都没有重新执行。',
  ],
  s07: [
    '而且状态对象自己根本不知道谁在用它，它身上没有订阅者列表。那依赖关系记在哪儿？',
  ],
  s08: [
    '要回到第一次组合。Counter 执行到 val n = count.intValue 的时候，这次读取被 Compose 看见了，记在当前的重组作用域名下。这个作用域叫 RecomposeScope，对应的就是 Counter 的函数体。',
  ],
  s10: [
    '于是有了一条记录：count 被 Counter 读过。下面的卡片和文字，拿到的只是普通的数字和字符串，它们没碰过 count。所以依赖只登记在 Counter 身上。',
  ],
  d01: [
    '值写进去了，谁去通知 Counter？Android 上有个 GlobalSnapshotManager，一直盯着所有的写入。它不会当场处理，而是发个信号，让主线程统一处理。',
    '好处是：一次点击里就算改了三个状态，也只会打包通知一次。Compose 在这类事情上很懂得偷懒，后面你会反复看到这一点。',
  ],
  d04: [
    'Recomposer 收到这份改动清单：count 变了。它去查第一次组合时记下的那张表，找到读过 count 的 Counter，把它标成失效，就是右上角变红的那个框。',
    '注意，到这里还只是记账。屏幕没变，Counter 一行代码都没执行。',
  ],
  d07: [
    '记完账，Recomposer 向 Choreographer 预约下一帧。它不会每 16 毫秒把所有组件扫一遍：没有失效的作用域，它就什么都不做。',
  ],
  d09: [
    '下一帧到了，withFrameNanos 回调唤醒 Recomposer。它只干三件事：取出刚才标红的失效列表，开一个可变快照重新执行 Counter 对照 SlotTable，最后提交快照、产出修改清单。这一整步，就是我们常说的重组。',
  ],
  r01: [
    '问题来了：Counter 重新执行一遍，remember 凭什么能拿回同一个 count，而不是又新建一个？',
  ],
  r02: [
    '答案在编译器。Compose 编译器会改写每个 Composable：多塞一个 Composer 参数，函数体包进一对 startRestartGroup 和 endRestartGroup，remember 则变成了向 Composer 读写缓存。',
    '那 composer.cache 读写的数据存在哪儿、从哪里读？答案是 SlotTable——组合的记忆。首次组合时按调用顺序把数据写进去，下一页我们来看第二次执行时，Composer 是怎么沿着这张表把 count 取回来的。',
  ],
  r08: [
    '这就是刚才提到的 SlotTable，右边已经按第一次组合的顺序填好了表。第二次执行时，Composer 拿着读取游标，沿着旧表一格一格往下对照。',
    '执行到 remember，同一个位置已经有值了，直接取回。所以 count 还是原来那个对象。',
  ],
  r12: [
    '所以在 Compose 里，代码的调用位置本身，就是身份。',
    '再看一眼这张表：标了 RC 的行是重组作用域，能单独重新执行，也能在门口比参数、整个跳过。灰色的 Column 和 if 分支不是，它们是 inline 的，代码直接写在 Counter 的函数体里，Counter 一重来，它们必须跟着来。',
  ],
  m01: [
    '还记得开头那个问题吗？再点一次按钮，卡片和里面的文字还是原来那两个节点，分支却被拆掉、换了新的。Compose 凭什么这么分？',
    '答案就是：边执行，边对照旧表。同一个位置、同一个 key，就是同一个东西。',
    '这也是为什么写列表一定要给稳定的 key：不给 key，Compose 只能按下标认人，一插入或排序整排都错位；给了业务 ID 当 key，它才能认出“是同一个东西换了位置”，保留状态和节点，只挪位置。',
  ],
  m08: [
    '按这条规则对一遍。卡片包在 ReusableContent 里，节点被回收复用，细节我们先跳过。重点看分支：偶数分支这次没出现，整段删除；奇数分支在代码里是另一个位置，是全新的 group，里面的 Column 和两行字都要新建。',
    '那位置没变、标了 RC 的子组件呢？它们到底凭什么能跳过？这就是第一个深挖。',
  ],

  // 03 旅程 · SlotTable 与应用
  t01: [
    '刚才一直在说的那张表，SlotTable，在内存里长这样：逻辑上像一棵树，实际是两个扁平数组。groups 里每个 group 占 5 个 Int，记录位置和结构；slots 按顺序存放每个 group 要记住的数据。',
  ],
  t09: [
    '为什么用扁平数组？因为组合基本是从头到尾顺序读写，连续内存最快。要插入、删除的时候，数组里留一段空隙，叫 gap，就像文本编辑器的光标，在哪儿改，就把空隙挪到哪儿。',
    '但请注意刚才这一下：gap 挪过去的时候，中间这 18 格数据，整段跟着搬了一遍。改一处还好。那要是整个列表重新排一遍呢？每一段都得这么搬。',
    '下一页，我们就把一个列表反转过来，看看新一代的实现是怎么做的。',
  ],
  m11: [
    '最后是 IncrementControl。它收到的 increment 没变，在门口一比，判定可以跳过。还记得跳过判定那页代码里的 else 分支吗？就是这一句：skipToGroupEnd。',
    '它干的事很简单：Composer 手里那个读游标，本来要一格一格往下对照，现在直接跳到这个 group 的结尾。你看右边这个箭头，IncrementControl 连同它下面的 BasicText，一行都不执行，一格都不对照。',
    '那这一段在表里怎么办？什么都不用办。旧的数据、旧的节点原样留着，下一帧照样能用。所谓跳过，不是删掉重来，而是“这段我信你，直接翻页”。',
  ],
  a01: [
    '有意思的是，重组过程中 Composer 并不直接改 UI 树，而是先把要做的修改记进一份清单，叫 ChangeList：复用卡片、更新属性、删掉偶数分支、插入奇数分支。',
    '重组结束后，再由 Applier 统一执行这份清单，真正去改 LayoutNode 树。先列清单再动手，跟装修房子一个道理。',
  ],

  // 04 旅程 · Modifier
  o01: [
    '节点留下了，可卡片的样子明明变了：背景换成了边框，内边距也变了。看卡片的修饰符：宽度、高度、图层、装饰、内边距。',
    '这串 Modifier 每次执行都会重新创建。不过别担心，它只是一份很轻的描述。',
  ],
  o04: [
    '真正干活的，是挂在 LayoutNode 上的一条 Modifier.Node 链。每个描述元素，对应链上一个长期存活的节点。',
  ],
  o05: [
    '新描述来了，NodeChain 逐个比较新旧元素。宽度、高度完全相等，节点原样保留。',
  ],
  o07: [
    '图层同类型、参数变了，只更新参数；装饰从 background 变成 border，类型不同，才删旧建新；内边距从 12 更新到 20。五个节点，只新建了一个。',
    '记住这条规则：能比较，才能复用。下面自己写 Modifier，靠的就是它。',
  ],

  // 06 旅程 · 布局与绘制

  // 07 ★ 读取位置
  z08: [
    '刚才那句话可以再往前推一步：如果 count 只在 graphicsLayer 的 lambda 里读，会怎样？那这次读取就登记在图层阶段，count 一变，只更新图层，重组、测量全部跳过。',
    '说白了：状态自己不知道该触发什么，读取发生在哪个阶段，哪个阶段就重新工作。',
    '顺带澄清一个常见误会：Column、Row、Box 都是 inline 函数，不是重组作用域。在它们的大括号里读状态，登记的还是外面那个函数。想缩小重组范围，得把读取放进一个独立的 Composable，或者推迟到 lambda 里。',
  ],

  // 收尾
  z01: [
    '回头看这一下点击：事件命中按钮，ClickableNode 调用 increment；状态写入，Counter 失效；下一帧重新执行，对照 SlotTable 生成 ChangeList；Applier 改树，NodeChain 比较修饰符；最后测量、放置、绘制。',
  ],
  z07: [
    '每一步都只做必要的事：状态对象没换，卡片节点没换，五个修饰符节点只新建了一个。Compose 的性能，很大程度上就来自这种有原则的偷懒。',
  ],
};
