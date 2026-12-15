/* The talk: which stretches of the published video to replay, and the new deep dives.
   - sections[].items: a cue id = one step; [from, to] = one step that plays several cues in a row.
     Video cues (c.., p.., s.., ...) come from videos/compose-click/locales/zh-CN/script.json;
     what to say over them is in notes.js (TALK_SCRIPT).
   - cues: the talk's own steps. text = what to say (presenter view), dur = animation length in seconds.
   - min: planned minutes per section (about 35 in total, the rest of the 40 is slack for demos and Q&A).
   Numbers quoted here are measured on a device, see talk/README.md. */
window.TALK = {
  scenes: ['open', 'skip', 'link', 'node', 'mod', 'draw', 'read', 'end'],

  // video stretches play a little faster than the original narration; the presenter speaks over them
  videoRate: 1.3,
  // extra seconds after a video cue's narration, for visuals the talk adds on top of the video scene
  extend: { p02: 2.2, d09: 1.5, m02: 1.5, t09: 5, r03: 1.8 },
  // hide ch07 & kD chapter cards and renumber subsequent video chapter cards for the talk (without modifying script.json)
  chapterCards: { ch07: false, ch08: '07', ch09: '08', ch12: '09', kD: false },

  sections: [
    { name: '开场', min: 1.8, hud: false, items: ['o_cover', 'o_live', 'o_map'] },
    { num: '01', name: '旅程 · 从点击到重组', rail: '点击→重组', min: 7.3, items: [
      ['c06', 'c08'], 'o_layout', ['c09', 'c10'], ['c11', 'c13'],
      ['p01', 'p02'], 'p07',
      ['s01', 's02'], 's03', 's04', 's06', 's07', ['s08', 's09'], ['s10', 's11'],
      ['d01', 'd03'], ['d04', 'd06'], ['d07', 'd08'], 'd09',
      'r01', ['r02', 'r03'], ['r08', 'r09'], 'r12',
      ['m01', 'm02'], ['m08', 'm09']] },
    { num: '02', name: '跳过判定与稳定性', rail: '跳过判定', star: true, min: 9.8, items: [
      'a_q', 'a_what', 'a_strong', 'a_gen', 'a_unknown', 'a_quiz', 'a_ans', 'a_live', 'a_why',
      'c_case', 'c_diag', 'c_fix', 'c_res'] },
    { num: '03', name: '旅程 · SlotTable 与应用', rail: 'SlotTable', min: 2.0, items: [
      ['t01', 't03'], 't09', 'b_rev', 'b_qr', ['a01', 'a04']] },
    { num: '04', name: '旅程 · Modifier', rail: 'Modifier', min: 3.0, items: [
      ['o01', 'o03'], 'o04', 'n_two', 'n_mat', ['o05', 'o06'], ['o07', 'o10']] },
    { num: '05', name: '自己写 Modifier：composed 还是 Modifier.Node', rail: '写 Modifier', star: true, min: 3.3, items: [
      'm_three', 'm_bad', 'm_composed', 'm_eq', 'm_live', 'm_bench'] },
    { num: '06', name: '旅程 · 布局与绘制', rail: '布局绘制', min: 1.5, items: [
      'g_layer'] },
    { num: '07', name: '读取位置', rail: '读取位置', star: true, min: 2.0, items: [
      'z08', 'r_code', 'r_table'] },
    { name: '收尾', rail: '收尾', min: 1.6, items: [['z01', 'z06'], 'z_list', 'z_thanks'] },
  ],

  cues: [
    // ================= 开场 =================
    { id: 'k0', chapter: '', name: '', hold: 0.01, talk: true },
    { id: 'o_cover', dur: 3, text: '大家好，我是 FunnySaltyFish。今天只聊一件很小的事：在 Compose 里点一下按钮，数字加一。就这么一下，背后其实跑过了好几百行源码。今天所有的源码和实测，都基于 Kotlin 2.4.21 和 Compose 1.13.0。' },
    { id: 'o_live', dur: 5, text: '先看个真家伙。这个手机里跑的不是录屏，也不是 GIF，是真的 Compose，用 Compose for Web 编译成 WebAssembly 嵌进了幻灯片。我点一下加一：卡片换成了蓝色边框，变淡、缩小，下面的一行字变成了两行。' },
    { id: 'o_map', dur: 6, text: '路线是这样的：主线沿着这一次点击，从触摸事件一路走到屏幕刷新。路上有三个地方，我们会停下来往深处挖。第一，重组时子组件凭什么能跳过，这是今天的重头戏；第二，自己写 Modifier，为什么该用 Modifier.Node；第三，状态读在哪里，哪里就会重来。每挖完一处，都会落回一个很实际的问题：那我明天写代码，该怎么写？' },
    { id: 'o_layout', dur: 5.5, text: '看树之前，先补上很关键的一环：我们写的是一个个普通的 Kotlin 函数，Column、Box、BasicText，它们是怎么变成界面上的节点的？答案在最底层：不管上面包了多少层，每一个 UI 组件最终都会调到同一个函数，叫 Layout。Layout 里面通过 ReusableComposeNode，用 LayoutNode 的构造器创建一个真正的 LayoutNode，再把 measurePolicy 和 Modifier 挂上去。函数层层嵌套，就顺着 content 递归种出父子节点——于是长出了下一页我们看到的 UI 树。像 ReusableContent 和 if 这样不调 Layout 的，就不会产生节点。' },

    // ================= 深挖一：跳过判定 =================
    { id: 'kA', chapter: '1', name: '跳过判定：子组件凭什么不执行', hold: 2.4, talk: true },
    { id: 'a_q', dur: 6, text: 'Counter 重新执行了。它下面调用的卡片、分支、按钮呢，要不要也跟着来一遍？这里其实是两个问题。第一，谁失效了：谁读了 count，谁就得重来，这只看读取，跟参数无关，刚才已经讲过了。第二，Counter 往下调用的时候，每个子组件都会在门口比一比参数，没变，就连同整棵子树一起跳过。接下来要挖的就是这扇门：它到底是怎么比的。' },
    { id: 'a_what', dur: 10, text: '门口要比参数，前提是 Compose 敢信任这个参数，这就叫稳定性，Stability。一个类型算稳定，要满足三条：equals 的结果不会随时间变；有会变的公开属性，变的时候 Compose 能收到通知，比如 MutableState；公开属性的类型也都稳定。按这个标准分成三类。Int、String、enum、全是 val 的 data class，稳定。有 var 的 data class、Java 类，不稳定，它能被偷偷改掉，Compose 却不知道。List 这样的接口，说不准，编译期不知道它背后是不是一个可变的 ArrayList。这里我特意标出一行：别的模块里、没开 Compose 编译器的类，哪怕全是 val，也一律不稳定。这一行先记住，待会儿的实战案例就栽在它身上。稳定的参数，Compose 放心用 equals 比；那不稳定的呢？看下一页。' },
    { id: 'a_strong', dur: 7, text: '这就要说到 Strong Skipping，Kotlin 2.0.20 起默认开启。它改的就是“不稳定”这一行：以前只要有一个不稳定参数，这个函数就永远不跳过，相当于门是焊死的；现在也能跳，只是改用三等号比，只认是不是同一个实例。另外，lambda 一律自动 remember，捕获的值当 key。顺便一提：Kotlin 2.4 里，在 Gradle 里关掉它的开关已经是 ERROR 级弃用，2.5 直接移除。官方的态度很明确：别关了。' },
    { id: 'a_gen', dur: 8, text: '规则讲完，看看这扇门在代码里长什么样。这是一个 Badge 组件反编译后整理的样子，参数是一个不稳定的 data class。第一段是比较：如果调用方没告诉它参数变没变，它就自己比。稳定的类型调 changed，用的是 equals；不稳定的调 changedInstance，用的是三等号。第二段就是那扇门，shouldExecute：有参数变了，就执行函数体；否则 skipToGroupEnd，一行都不跑。右边这个例子最能说明两者的区别：内容一模一样、但每次都新 new 出来的对象，equals 说相同，三等号说不同。' },
    { id: 'a_unknown', dur: 9, text: '那如果参数是 List 这样的接口呢？编译 Tags 的时候，编译器不知道调用方会传一个不可变列表，还是一个 ArrayList，所以它干脆两条路都生成出来，运行时看 $changed 的第 3 位，也就是 0b1000。这一位由调用方决定：调用方看到实参明确不稳定，比如 MutableList 或 ArrayList，就把第 3 位置成 1，传 0b1000，被调方就走 changedInstance，用三等号比；如果实参的静态类型依然是 List 接口，或者明确稳定，调用方就不置这一位，传 0b0000，被调方就走 changed，用 equals 逐个元素比。记住这个细节，马上用得上。' },
    { id: 'a_quiz', dur: 5, text: '好，规则都在手里了，来做个小测验。还是这个计数器，count 只在 Counter 里读了一次。下面调了 8 个子组件，参数五花八门：新建的对象、remember 住的对象、List、lambda，还有一个被原地修改的对象。注意右边这两个 data class，唯一的区别是一个 val、一个 var。问题是：点三次加一，这 8 个里有几个会重新执行？给大家十秒钟，答案可以打在弹幕里。我先打个预防针：这题不是送分题。' },
    { id: 'a_ans', dur: 6, text: '公布答案，而且有两个。关掉 Strong Skipping，也就是 2.0.20 以前的行为：4 个，②、③、⑦、⑧。今天的默认模式：只有 1 个，②。全答对的朋友，接下来这几页你可以直接跳过。当然，口说无凭，我们现场跑一遍。' },
    { id: 'a_live', dur: 9, text: '这两个都是真的 Compose，同一份源码编译了两次：左边关掉 Strong Skipping，右边是今天的默认。我按三次加一，右下角是每个函数体执行的次数，变红就是重新执行了。……左边，2、3、7、8 都在重组；右边，只剩 2 号。和刚才的答案一模一样。' },
    { id: 'a_why', dur: 8.5, text: '逐个拆一下，真机 release 加 R8 的结果和网页完全一致。1 号稳定，equals 相等，跳过。2 号不稳定，每次又是新对象，三等号永远不等，所以它是唯一一个重组的。3 号一直是同一个实例。4、5 是 List 接口，调用方没置不稳定位，走的是 equals（大列表要心里有数）。6、7 是 lambda，被自动 remember 了。最值得注意的是最后一行，8 号：它只执行了 1 次，看起来最省事，其实是个 bug——看下面，count 已经是 3 了，界面上的 tint 还是 0。三等号只认实例，你原地改了对象里的 var，实例没变，Compose 在门口放行，界面就卡在了旧值上。Strong Skipping 让不稳定类型变快了，也让原地修改从“慢”变成了“错”。' },
    { id: 'a_traps', dur: 8, text: '这里面藏着三个坑。第一个就是 8 号：count 已经是 3 了，界面上的 tint 还是 0。三等号只认实例，你原地改了对象里的 var，实例没变，Compose 在门口一看：还是这个人，放行。于是界面就卡在了旧值上。Strong Skipping 让不稳定类型变快了，也让原地修改从“慢”变成了“错”。第二个，5 号：每次 filter 都返回一个新 List，居然也跳过了，因为接口走的是 equals，会逐个元素比，几万条的列表就要心里有数。第三个，编译器只比较函数体里真正用到的参数，传进来却没读的参数，变了也不会让函数重新执行。写 Demo 的时候很容易被它骗，以为是跳过在起作用。' },
    { id: 'c_case', dur: 6, text: '讲个真实的案例。一个消息列表，数据层每 600 毫秒推一次新列表，每次只有一条消息的已读状态变了。可你看右边这段录屏：每次刷新，屏幕上 9 行全部闪红，全部重组。一条消息变了，全班陪着罚站，这是为什么？' },
    { id: 'c_diag', dur: 7, text: '排查分三步。第一步看计数：Layout Inspector 打开重组计数，MessageRow 的重组次数一直在涨，跳过次数纹丝不动。第二步看报告：在 Gradle 里给 composeCompiler 配一个 reportsDestination，编译完就能看到每个函数、每个参数的判定。报告里写着，MessageRow 能跳过，但参数是 unstable，也就是用三等号比。第三步找原因：Message 是全 val 的 data class，可它在 model 模块里，这个模块没开 Compose 编译器。还记得刚才特意标出来的那一行吗？就是它。仓库每次都 new 新对象，三等号永远不等。真实项目里，数据层往往就是纯 Kotlin 模块，所以这几乎是最常见的不稳定来源。' },
    { id: 'c_fix', dur: 7, text: '两种修法，本质都是让比较从三等号变回 equals。A，映射成 UI 模型：map 之后每次还是新对象，但类型稳定了，内容相同就跳过。B，稳定性配置文件：一行通配符，业务代码一行不改。但要强调：@Immutable 和配置文件，都是你对编译器的承诺，编译器不会检查。承诺了又原地修改，就回到了 8 号：跳过，显示旧值。承诺要慎重，写代码也一样。' },
    { id: 'c_res', dur: 6, text: '效果：同一台手机，连续 240 次刷新，每次刷新重组的行数，从 9 行降到 0.3 行。为什么不是 1？因为变化的那一条大多不在屏幕上，LazyColumn 根本没组合它。release 包的帧耗时中位数从 12.1 降到 10.9 毫秒；debug 包里差距更夸张，p90 从 42.7 降到 15.8。这也说明，帧耗时一定要在 release 加 R8 上测，debug 包的数字会骗人；debug 和 Inspector，用来找出谁在重组。' },
    { id: 'a_take', dur: 5, text: '所以，日常开发里：第一，打开编译器报告，盯住 unstable，尤其是数据层模块来的类型，用 UI 模型或者配置文件解决。第二，不要原地修改传给 Composable 的对象，要变就 copy，或者放进 State。第三，先用 Inspector 定性，再到 release 加 R8 上定量。' },

    // ================= 主线顺路：LinkBuffer（一页） =================
    { id: 'kB', chapter: '', name: '', hold: 0.01, talk: true },
    { id: 'b_rev', dur: 10, text: '所以新版 Compose 里多了一套实现，叫 LinkBuffer。我们来反转一个列表。上面是现在的 GapBuffer：子树必须连续，每个 group 连同整棵子树都要复制到新位置，相当于搬家，连人带家具一起搬。下面是 LinkBuffer：五个 group 一个都不动，只改 next 链接，相当于只换门牌号。真机上 600 行反转，从 112 毫秒降到 7.8 毫秒。不过它在 1.13.0 里默认还关着，属于实验性 API，今天先看个热闹。我们马上能做的是：列表给稳定的 key，这件事在两种实现下都重要。' },
    { id: 'b_qr', dur: 2, text: '关于 LinkBuffer 的具体实现，我单独写过一篇源码解析，感兴趣的朋友可以扫码看看。' },

    // ================= 深挖二：Modifier =================
    // ================= 主线 Modifier 段：Element + Node、materialize（两页） =================
    { id: 'kM', chapter: '', name: '', hold: 0.01, talk: true },
    { id: 'n_two', dur: 9, text: '这种“描述加节点”的结构，也正是官方现在推荐的自定义 Modifier 写法，叫 Modifier.Node。拿一个画高亮框的修饰符举例。上面是 Element，一份描述。它每次执行都会重新创建，所以必须便宜、必须能比较，用 data class 最省事。它有两个方法：create 造节点，update 改节点。下面是 Node，真正干活的对象，长期挂在 LayoutNode 上，不跟着重组重建；有 onAttach、onDetach，有自己的协程作用域跑动画；颜色变了，只调 invalidateDraw 重画一下，连重组都不惊动。还记得开头的 ClickableNode 吗？foundation 里的 clickable，就是这么写的。' },
    { id: 'n_mat', dur: 9, text: '那这串描述，是在哪儿交给节点链的？答案在 Layout 里。Box、Text 这些，最后都会走到 Layout。它每被组合一次，就先调一次 materialize，把 Modifier 链展开，再通过 SetModifier 交给 LayoutNode，由 NodeChain 拿新旧 Element 一个个比。像刚才这种 Element 写法，materialize 扫一眼：全是 Element，原样返回，什么都不跑。下面这段红色分支是个例外，先留个悬念，第五段再说。顺便记住一句：子组件要是被跳过，Layout 不执行，这一整套都不会发生。好，现在来看 NodeChain 怎么比。' },
    { id: 'kC', chapter: '2', name: '自己写 Modifier：composed 还是 Modifier.Node', hold: 2.4, talk: true },
    { id: 'm_three', dur: 3.5, text: '前面已经见过官方推荐的 Modifier.Node。那除了它，日常自己写 Modifier 还有两种常见写法。左边是普通扩展函数，适合不读状态、只是把现有修饰符串起来复用的场景；右边是 composed，过去只要需要读状态、记状态——比如早期 clickable 读取手势、按压状态，或者需要 remember、动画、CompositionLocal，大家都会这么写。' },
    { id: 'm_bad', dur: 2, text: '但现在官方对 composed 的态度很明确：不再推荐，统一迁到刚才见过的 Modifier.Node。问题来了：composed 用了好多年，怎么就突然失宠了？还记得 materialize 里那段红色分支吗？' },
    { id: 'm_new', dur: 1.2, text: '那换成什么？第三种，就是刚才见过的 Modifier.Node，Element 加 Node，这是官方现在推荐的写法。' },
    { id: 'm_why', dur: 1, text: '问题来了：composed 用了这么多年，怎么就突然失宠了？还记得 materialize 里那段红色分支吗？' },
    { id: 'm_composed', dur: 7, text: 'composed 往链上放的不是 Element，而是一个 ComposedModifier，相当于一张欠条，里面揣着你的工厂函数。materialize 遇到它，才在组合里把工厂跑一遍，兑换成真正的修饰符。这是问题一：宿主每次重组，这张欠条都要重新兑换一次，工厂再跑一遍，里面的 remember 再查一遍。' },
    { id: 'm_eq', dur: 7, text: '问题二更要命：不带 key 的 ComposedModifier 没有重写 equals，每次调用都是一个全新的、互不相等的对象。就像每次见面都换一张脸，你把它传给子组件，子组件在门口一比：不认识，执行。永远跳不过。带 key 的版本就不一样了，它按 key 比较，能相等，这个最后会用上。' },
    { id: 'm_live', dur: 11, text: '眼见为实，先看代码。父组件读了 count，下面两排 Tile，每个 Tile 只收一个参数：Modifier。上面一排传的是 composed 写的高亮，工厂里每跑一次就记一笔；下面一排传的是 Modifier.Node 写的同一个高亮，元素是个 data class。好，我按三次加一。……上面三个子组件每次都重新执行，工厂跑了 12 次；下面一次都没有：每次新建的 HighlightElement 和上次相等，子组件在门口一比，直接跳过，节点只在最开始创建了 3 个。同样的效果，一个每次都在加班，一个干完就下班。' },
    { id: 'm_bench', dur: 6, text: '真机上量一下：200 行，父组件每帧重组，release 加 R8。不带 key 的 composed，让 200 行每帧全部重新执行，重组加应用的耗时是 Node 的两倍多；带 key 的 composed 能让子组件跳过，和 Node 差不多；而如果每一行本来就要重组，三者只差一成多。所以 composed 最大的代价不是工厂本身，而是它让比较失效了。' },
    { id: 'm_take', dur: 4, text: '所以，日常开发里：只是组合现有修饰符，写普通扩展函数，别套 composed；需要状态、动画、生命周期，写 Modifier.Node，Element 用 data class；老代码里的 composed，至少先加上 key，再慢慢迁移。' },

    // ================= 深挖三：读取位置 =================
    // ================= 主线 布局与绘制：画出来（一页，三步） =================
    { id: 'kG', chapter: '', name: '', hold: 0.01, talk: true },
    { id: 'g_layer', dur: 6.5, text: '最后一步，把卡片摆好并画到屏幕上，对照左边的代码，大致分三件事。第一，布局：根据 width、height、padding 做测量和放置；分支多了一行，Column 顺手把按钮往下挪——注意，按钮虽然跳过了组合，位置照样更新。第二，图层：graphicsLayer 对应底层的 RenderNode，里面存着属性和显示列表；如果只改 alpha、scale 这些属性，绘制代码一行不用重跑。第三，绘制与上屏：这次边框和文字也变了，所以沿节点链重录一份显示列表，主线程交棒给 RenderThread 和 GPU 合成上屏。顺便提一句，代码返回、GPU 画完、像素上屏不是同一时刻，测性能别混在一起。到这里，屏幕上出现了 Odd 1，一次点击全程走完。' },
    { id: 'kD', chapter: '3', name: '读取位置：读在哪里，哪里重来', hold: 2.4, talk: true },
    { id: 'r_code', dur: 7, text: '放到真实场景里看。一个无限循环的进度条，两种写法只差一个地方。右上角，在 Screen 的函数体里把 progress 读出来，再当参数传给 Bar：读取登记在 Screen 上，进度每帧都变，左边这个数字一直在涨，Screen 每帧都在重组。右下角，Screen 里不读，只往下传一个 lambda；真正读的地方，在 Bar 的 drawBehind 里，也就是绘制阶段。lambda 实例不变，Bar 可以跳过，左边对应这一侧稳稳停在 1。真机上 3 秒，183 次对 1 次。一个天天加班，一个只干必要的活。' },
    { id: 'r_table', dur: 5, text: '总结成一张表：改内容和结构，在函数体里读；改位置和尺寸，用 offset、layout 的 lambda 版本；改颜色、透明度、变换，用 drawBehind、graphicsLayer 的 lambda 版本。一句话：想改什么，就在哪里读。' },

    // ================= 收尾 =================
    { id: 'kZ', chapter: '', name: '', hold: 0.01, talk: true },
    { id: 'z_list', dur: 6, text: '最后收成一份清单，回去就能用：先测量，再优化；打开编译器报告，盯住 unstable；不要原地修改传给 Composable 的对象；高频变化，推迟读取；自定义 Modifier 用 Modifier.Node；列表给稳定的 key。' },
    { id: 'z_thanks', dur: 4, text: '源码、Demo、所有数据和完整视频，都在这个仓库里。下次你再写下一个 remember，不妨想一想，它住在那张表里的哪一格。谢谢大家，接下来是提问时间。' },
  ],
};
