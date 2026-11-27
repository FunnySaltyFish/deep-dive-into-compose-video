/* The talk: which stretches of the published video to replay, and the new deep dives.
   - sections[].items: a cue id = one step; [from, to] = one step that plays several cues in a row.
     Video cues (c.., p.., s.., ...) come from videos/compose-click/locales/zh-CN/script.json;
     their narration shows up in the presenter view as a prompt to paraphrase.
   - cues: the talk's own steps. text = what to say (presenter view), dur = animation length in seconds.
   Numbers quoted here are measured on a device, see talk/README.md. */
window.TALK = {
  scenes: ['open', 'skip', 'link', 'mod', 'read', 'end'],

  // video stretches play a little faster than the original narration; the presenter paraphrases
  videoRate: 1.3,

  sections: [
    { name: '开场', min: 2.5, hud: false, items: ['o_cover', 'o_live', ['c04', 'c05'], 'o_env', 'o_map'] },
    { num: '01', name: '旅程 · 从点击到重组', rail: '点击→重组', min: 5, items: [
      ['c06', 'c08'], ['c09', 'c10'], ['c11', 'c13'],
      ['p01', 'p02'], 'p07', 'p10',
      's01', ['s03', 's04'], 's06', ['s07', 's09'], ['s10', 's11'],
      ['d04', 'd05'], ['d07', 'd09'],
      ['r01', 'r03'], ['r08', 'r09'], 'r12'] },
    { num: '02', name: '跳过判定与稳定性', rail: '跳过判定', star: true, min: 12.5, items: [
      'a_q', 'a_quiz', 'a_gen', 'a_bits', 'a_cmp', 'a_stab', 'a_strong', 'a_live', 'a_why', 'a_traps', 'a_report',
      'c_case', 'c_diag', 'c_fix', 'c_res', 'a_take'] },
    { num: '03', name: '旅程 · SlotTable 与应用', rail: 'SlotTable', min: 2.5, items: [
      ['t01', 't03'], 't09', ['m01', 'm02'], ['m08', 'm09'], 'm11', ['a01', 'a04']] },
    { num: '04', name: 'LinkBuffer：新一代 SlotTable', rail: 'LinkBuffer', star: true, min: 4.5, items: [
      ['e01', 'e02'], 'b_struct', 'b_rev', 'b_bench', 'b_how', 'b_take'] },
    { num: '05', name: '旅程 · Modifier', rail: 'Modifier', min: 1.5, items: [
      ['o01', 'o03'], ['o04', 'o06'], ['o07', 'o10']] },
    { num: '06', name: '自己写 Modifier：composed 还是 Modifier.Node', rail: '写 Modifier', star: true, min: 5, items: [
      'm_three', 'm_composed', 'm_live', 'm_node', 'm_bench', 'm_take'] },
    { num: '07', name: '旅程 · 布局与绘制', rail: '布局绘制', min: 1, items: [
      ['l07', 'l08'], ['g01', 'g03'], 'g10'] },
    { num: '08', name: '读取位置', rail: '读取位置', star: true, min: 2.5, items: [
      ['z08', 'z09'], 'z10', 'r_live', 'r_table'] },
    { name: '收尾', rail: '收尾', min: 2.5, items: [['z01', 'z06'], 'z07', 'z_list', 'z_four', 'z_thanks'] },
  ],

  cues: [
    // ================= 开场 =================
    { id: 'k0', chapter: '', name: '', hold: 0.01, talk: true },
    { id: 'o_cover', dur: 3, text: '大家好，我是 FunnySaltyFish。今天我们只聊一件小事：点一下按钮，数字加一。' },
    { id: 'o_live', dur: 5, text: '先看一个真东西。这个手机里跑的不是录屏，也不是图片，是真正的 Compose。我用 Compose for Web 把它编译成 WebAssembly，直接嵌进了幻灯片。我点一下加一——卡片换上了蓝色边框，变淡、缩小，下面一行字变成了两行。' },
    { id: 'o_env', dur: 3, text: '先交代一下前提。今天所有的源码对照，都基于 Kotlin 2.4.21 和 Compose 1.13.0，因为 Compose 的行为在版本之间真的会变。所有数字来自一台真机，Demo 开源，一行 adb 命令就能复现。如果你写过一年左右的 Compose，用过 remember 和 State，就完全能跟上。' },
    { id: 'o_map', dur: 6, text: '今天的路线是这样的：我们沿着一次点击走完全程，这部分是我之前那支 19 分钟视频的精华，我会压到十分钟左右。路上有三个地方，我们会停下来往深处挖：重组时子组件凭什么能跳过；SlotTable 的新实现 LinkBuffer；还有自己写 Modifier 时，为什么该用 Modifier.Node。每挖完一处，我都会直接告诉你：日常开发该怎么做。' },

    // ================= 深挖一：跳过判定 =================
    { id: 'kA', chapter: '1', name: '跳过判定：子组件凭什么不执行', hold: 2.4, talk: true },
    { id: 'a_q', dur: 6, text: 'Counter 重新执行了。它下面调用的卡片、分支、按钮呢？要不要也跟着执行一遍？这里其实有两个不同的问题。第一个：谁失效了？读过 count 的 Counter 必须重来，这只看“谁读了什么”，跟参数无关。第二个：Counter 一路往下调用，每个子组件都会在门口比一比参数：没变，就整个跳过，连同下面整棵子树。今天要挖的，是第二个问题：这扇门是怎么判定的。' },
    { id: 'a_quiz', dur: 5, text: '先来个小测验。还是一个计数器，count 只在 Counter 里读了一次。下面调用了 8 个子组件，参数五花八门：新建的对象、remember 住的对象、List、lambda，还有一个被原地修改的对象。注意这两个 data class，唯一的区别是一个 val、一个 var。问题是：点三次加一，这 8 个里有几个会重新执行函数体？大家心里先记个数，弹幕里也可以打出来。' },
    { id: 'a_gen', dur: 8, text: '要回答它，得先看编译器到底生成了什么。这是 Demo 里一个函数，从 APK 里用 javap 反编译整理出来的。第一段：如果调用方递来的情报说“不确定”，函数就自己比，调用 changedInstance，不同置一位，相同置另一位。第二段就是那扇门：shouldExecute，只要有参数不同，或者现在不允许跳过，就执行函数体；否则 skipToGroupEnd，一行都不跑。最后这个 updateScope，是失效以后单独重启自己的入口。' },
    { id: 'a_bits', dur: 8, text: '这个 $changed 是调用方递来的情报，每个参数占 3 个比特，最低一位是强制执行。全 0 是“不确定”，被调用方得自己比。如果父组件自己已经比过了，就直接把“相同”或者“不同”递下去，子组件就不用再比了，这叫比较传播。字面量、常量是 Static，永远不比，连 slot 都不占。最高位是稳定位，等会儿揭晓答案时会用到它。' },
    { id: 'a_cmp', dur: 7, text: '那 changed 和 changedInstance 到底做了什么？非常朴素。都是从 SlotTable 里取出上一次存的参数值来比，不一样就写回新值。区别只有一个符号：changed 用 equals，changedInstance 用三个等号，只看是不是同一个对象。内容一模一样、但每次都是新 new 出来的对象：equals 说相同，三等号说不同。那编译器凭什么决定用哪一个？答案是：稳定性。' },
    { id: 'a_stab', dur: 9, text: '这是 Kotlin 2.4.21 里 Stability.kt 的判定顺序，我按源码顺序排的。最优先：你标了 @Stable 或 @Immutable。然后是 enum、基本类型、String；一份内置的已知清单，比如 Pair、kotlinx 不可变集合；你在稳定性配置文件里声明的类。接下来开始变坏：Java 类，不稳定；接口，比如 List，编译期说不准，叫 Unknown；别的模块、又没用 Compose 编译器编译的类，没有稳定性元数据，一律不稳定——哪怕它是个全 val 的 data class。最后才轮到你自己的类：有 var 就不稳定，否则逐个字段合起来。' },
    { id: 'a_strong', dur: 7, text: 'Strong skipping 改变的就是这张表。Kotlin 2.0.20 起它默认开启。最大的变化在不稳定类型：以前只要有一个不稳定参数，整个函数永远不跳过；现在也能跳，只是用三等号比。接口这类 Unknown，运行时看调用方递来的稳定位。lambda 一律自动 remember，捕获的值当 key。顺便说个新鲜事实：Kotlin 2.4 里，在 Gradle 里关闭它的 DSL 已经是 ERROR 级弃用，2.5 就会移除。' },
    { id: 'a_live', dur: 9, text: '好，揭晓答案。这两个都是真的 Compose，同一份源码，编译了两次：左边关掉 strong skipping，也就是 2.0.20 以前的世界；右边是今天的默认。我按三次加一。右下角是每个函数体执行的次数，变红就是重新执行了。……左边，2、3、7、8 都在重组；右边，只剩 2 号。所以小测验的答案是：默认模式下，只有 1 个。答对的同学给自己鼓个掌。' },
    { id: 'a_why', dur: 7, text: '这是真机 release 加 R8 的结果，和网页里一模一样。原因列在右边：1 号稳定，equals 相等；2 号不稳定又每次新建，三等号永远不等；3 号是同一个实例；4、5 是 List，接口，调用方没置稳定位，所以用 equals；6、7 是 lambda，被自动 remember 了。但请特别注意最后一行，8 号。它是 1，看起来最省，其实是个 bug。' },
    { id: 'a_traps', dur: 8, text: '矩阵里藏着三个反直觉。第一，8 号：count 已经是 3，它还显示 tint 等于 0。三等号只认实例，你改了对象里面的 var，实例没变，于是跳过，显示旧值。strong skipping 让不稳定类型变快了，也让原地修改从“慢”变成了“错”。第二，5 号：每次 filter 都返回新 List，居然也跳过了，因为接口用的是 equals，逐个元素比，大列表要心里有数。第三个是我自己踩的坑：第一版 Demo 里我忘了在函数体里用这个参数，结果它也被跳过了。编译器只比较函数体里用到的参数。' },
    { id: 'a_report', dur: 6, text: '这些判定不用猜，编译器可以直接打印出来。加上这几行，编译后就有报告。classes.txt 告诉你每个类稳不稳定、为什么；composables.txt 告诉你每个函数能不能跳过、每个参数是什么稳定性。参数前面什么都不写，就是编译期说不准，比如 List。' },
    { id: 'c_case', dur: 6, text: '来看一个真实的排查案例。一个消息列表，数据层每 600 毫秒推一次新列表，每次只有一条消息的已读状态变了。可你看左边的录屏：每次刷新，屏幕上 9 行全部闪红，全部重组。只有一条变了，凭什么全部重来？' },
    { id: 'c_diag', dur: 7, text: '排查三步。第一步看计数：Layout Inspector 打开重组计数，MessageRow 的重组次数一直涨，跳过次数不动。第二步看报告：MessageRow 能跳过，但参数是 unstable，也就是用三等号比。第三步找原因：Message 是全 val 的 data class，但它在 model 模块里，这个模块没用 Compose 编译器。还记得刚才那张表吗？别的模块、没有稳定性元数据，一律不稳定。仓库每次 new 新对象，三等号永远不等。真实项目里，数据层通常就是不依赖 Compose 的纯 Kotlin 模块，这是最常见的不稳定来源。' },
    { id: 'c_fix', dur: 7, text: '两种修法，本质都是让比较从三等号变回 equals。A：映射成 UI 模型，map 之后每次依然是新对象，但类型稳定了，内容相同就跳过。B：稳定性配置文件，一行通配符，不改业务代码。但要强调：@Immutable 和配置文件都是承诺，编译器不检查。承诺了又原地修改，就是刚才的 8 号：跳过，显示旧值。' },
    { id: 'c_res', dur: 6, text: '效果：同一台手机，连续 240 次刷新。每次刷新重组的行数，从 9 行降到 0.3 行——为什么不是 1？因为变化的那一条大多不在屏幕上，LazyColumn 根本没组合它。release 包的帧耗时中位数从 12.1 降到 10.9 毫秒；在 debug 包里差距更夸张，p90 从 42.7 降到 15.8。顺便说一句：帧耗时一定要在 release 加 R8 上测，debug 包和 Inspector 用来定性，找出谁在重组。' },
    { id: 'a_take', dur: 5, text: '所以，日常开发中：第一，打开编译器报告，盯住 unstable，尤其是数据层模块来的类型，用 UI 模型或者配置文件解决。第二，不要原地修改传给 Composable 的对象，要变就 copy，或者放进 State。第三，先在 Inspector 里看计数定性，再到 release 加 R8 上量帧耗时。' },

    // ================= 深挖二：LinkBuffer =================
    { id: 'kB', chapter: '2', name: 'LinkBuffer：改链接，不搬家', hold: 2.4, talk: true },
    { id: 'b_struct', dur: 8, text: '视频结尾留了个坑，今天来填。先看两种实现在内存里长什么样。GapBuffer 每个 group 5 个 Int：key、标志位、父、size、数据位置。位置就是数组下标，子树靠 size 表示——这意味着一整棵子树必须连续存放。LinkBuffer 每个 group 6 个 Int：key、next、parent、child、标志位、slotRange。孩子是一条链表，删掉的 group 进空闲链表，slot 用 bump 分配，不够再压缩。多花一个 Int，换来的是：group 放在哪儿都行。' },
    { id: 'b_rev', dur: 10, text: '来反转一个列表。上面是 GapBuffer：子树必须连续，所以每个 group 连同它下面整棵子树，都要复制到新位置，子树越大复制越多，右边的计数一直在涨。下面是 LinkBuffer：五个 group 一个都不动，只改 next 链接。公平地说，组合大部分时候是从头到尾顺序读写，连续内存最快，这正是 gap buffer 当初被选中的原因。' },
    { id: 'b_bench', dur: 6, text: '真机实测。600 个带 key 的行，release 加 R8，看重组加应用的时间。反转：GapBuffer 112 毫秒，LinkBuffer 7.8 毫秒，14 倍。删前 100 行再加回，8 倍。单个元素从末尾挪到开头，差别不大。最后一组是对照：只改文字、没有结构变化，LinkBuffer 甚至略慢。它就是为“搬家”而生的。提醒一句，这是刻意放大的场景，真实收益看你的列表有多少重排。' },
    { id: 'b_how', dur: 6, text: '怎么打开？debug 包里，在第一次 setContent 之前设置这个 flag。release 包里有个坑，我们实测过：运行时给它赋值是无效的。传了打开的参数，日志里依然是 GapBuffer。源码里写着：minified 时 getter 直接返回默认值。只有 R8 的 -assumevalues 规则能打开它。现状是，1.13.0 和现在的主分支里它默认都还关着，属于实验性 API。' },
    { id: 'b_take', dur: 4, text: '所以，日常开发中：列表一定要给稳定的 key，这是 LinkBuffer 能“只改链接”的前提，GapBuffer 下也一样重要。如果你的页面有大量重排，可以在 debug 里打开开关对比，release 用 R8 规则评估；但它还是实验性的，先别无脑全开。' },

    // ================= 深挖三：Modifier =================
    { id: 'kC', chapter: '3', name: '自己写 Modifier：composed 还是 Modifier.Node', hold: 2.4, talk: true },
    { id: 'm_three', dur: 7, text: '刚才看到，NodeChain 靠“比较新旧元素”来决定节点留还是换。那我们自己写 Modifier 的时候呢？有三种写法。第一种，只是把现有的修饰符串起来，一个普通的扩展函数就够了，什么都不用加。第二种，需要状态、动画、CompositionLocal，过去大家习惯用 composed。第三种，官方现在推荐的 Modifier.Node。问题来了：composed 用了好多年，为什么不推荐了？' },
    { id: 'm_composed', dur: 9, text: '看源码。composed 只是往链上放了一个 ComposedModifier，里面揣着你的工厂函数。真正执行，是在 Layout 组合的时候调用 materialize：遍历整条链，遇到 ComposedModifier，就在组合里把工厂跑一遍，换成真正的元素。注意两件事：第一，宿主每次重组，materialize 都要跑，工厂里的 remember 都要查一遍。第二，更要命的：不带 key 的 ComposedModifier 没有重写 equals，每次调用都是一个新的、不相等的对象。把它当参数传给子组件，子组件就永远跳不过。' },
    { id: 'm_live', dur: 9, text: '眼见为实。同一个高亮修饰符，上面用 composed 写，下面用 Modifier.Node 写，各挂在三个子组件上。父组件读了 count，我按三次加一。……上面三个子组件，每次都重新执行，工厂跑了 12 次。下面一次都没有：元素是 data class，新旧相等，子组件直接跳过，节点只在第一次创建了 3 个，后来一次 update 都没有。' },
    { id: 'm_node', dur: 9, text: 'Modifier.Node 的写法分两半。Element 是一份描述，它必须能比较：data class 最省事。NodeChain 拿新旧 Element 一比，相等什么都不做；同类型不相等，调 update 更新节点；类型不同才 create 新的。Node 是长期存活的对象，挂在 LayoutNode 上，有 onAttach、onDetach，有自己的 coroutineScope 跑动画，需要重画时只调 invalidateDraw，连重组都不触发。还记得第一段的 ClickableNode 吗？foundation 里的 clickable 本身就是这么写的。' },
    { id: 'm_bench', dur: 6, text: '真机上量一下。200 行，父组件每帧重组一次，release 加 R8。行本来可以跳过的情况下，不带 key 的 composed 让 200 行每帧全部重新执行，重组加应用的中位数是 Node 的两倍多。带 key 的 composed 能让调用方跳过，和 Node 接近。而如果每一行本来就要重组，三者差距只有一成多。所以 composed 最大的代价，不是工厂本身，而是它让比较失效。' },
    { id: 'm_take', dur: 4, text: '所以，日常开发中：只是组合现有修饰符，写普通扩展函数，别套 composed。需要状态、动画、生命周期，写 Modifier.Node，Element 用 data class，变化时只 invalidate 需要的阶段。老代码里的 composed，至少换成带 key 的版本，再逐步迁移。' },

    // ================= 深挖四：读取位置 =================
    { id: 'kD', chapter: '4', name: '读取位置：读在哪里，哪里重来', hold: 2.4, talk: true },
    { id: 'r_live', dur: 8, text: '把这句话放到真实场景里。一个无限循环的进度条。左边在函数体里读进度，读取登记在整个 Screen 的作用域上，于是每一帧整页重组一次，你看数字一直在涨。右边只往下传一个 lambda，在 drawBehind 里才真正读：lambda 实例不变，子组件被跳过，读取登记在绘制阶段，每帧只重画。真机上 3 秒，183 次对 1 次。' },
    { id: 'r_table', dur: 5, text: '总结成一张表：改内容和结构，在函数体里读；改位置和尺寸，用 offset、layout 的 lambda 版本；改颜色、透明度、变换，用 drawBehind、graphicsLayer 的 lambda 版本。' },

    // ================= 收尾 =================
    { id: 'kZ', chapter: '', name: '', hold: 0.01, talk: true },
    { id: 'z_list', dur: 6, text: '最后，把今天的“所以”收到一起，明天上班就能做的 6 件事：先测量再优化；打开编译器报告盯住 unstable；不要原地修改传给 Composable 的对象；高频变化推迟读取；自定义 Modifier 用 Modifier.Node；列表给 key，大量重排的场景评估 LinkBuffer。' },
    { id: 'z_four', dur: 4, text: '如果只记住四句话：读在哪里，哪里重来。用 equals 还是三等号，由类型决定。Modifier 要能比较。先 release 加 R8，再谈性能。' },
    { id: 'z_thanks', dur: 4, text: '源码、Demo、所有数据和原视频都在这个仓库里。下次你写下一个 remember，不妨想一想，它住在那张表里的哪一格。谢谢大家，接下来是提问时间。' },
  ],
};
