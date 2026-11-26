# 探微 Compose：从点下按钮到页面加一，背后发生了什么

**形式**：一般议程 · 40 分钟 · 口播　**难度**：进阶

**适合谁**：写过约一年 Compose、熟悉 `remember` / `State` / `LazyColumn` 的 Android 或 KMP 开发者。不需要读过 Compose 源码。

**版本**：Kotlin 2.4.21（含 Compose 编译器插件）· Compose 1.13.0 · 真机 Android 12。

## 摘要

一次点击让数字从 0 变成 1。在这期间，Compose 要判断哪些函数可以不执行。本次分享以一个计数器为例，对照 Compose 编译器插件和 runtime 的源码，讲清楚这个判断是怎么做的，再用两个真机排查案例说明它在日常开发中的用法。

1. **6 分钟回顾全链路**：命中测试、快照写入、`RecomposeScope` 失效、`Recomposer` 调度下一帧、`SlotTable`。只保留后面会用到的部分，完整版见已公开的 19 分钟视频。
2. **跳过判定（主线）**：编译器生成的 `$changed` / `$dirty` 比特（Uncertain / Same / Different / Static 与稳定位）、`shouldExecute` 与 `skipToGroupEnd`，`changed()`（equals）和 `changedInstance()`（===）的区别，以及 `Stability.kt` 的推断顺序：`@Stable`、已知稳定类型、`stabilityConfigurationFiles`、接口为 Unknown、跨模块无元数据为 Unstable、`$stable` 运行时稳定性。然后讲 Strong Skipping 在这张表上改了什么。
3. **同一个计数器，两种条件**：同一份代码分别在 Strong Skipping 开启（Kotlin 2.0.20 起的默认）和关闭时编译。8 种参数写法各重组几次，给出真机上可复现的计数和编译器报告。其中包括一个 Strong Skipping 带来的正确性陷阱：原地修改对象后，子组件被跳过，界面显示旧值。
4. **实战排查**：
   - 数据层模块不经过 Compose 编译器，导致列表每次刷新都全量重组。排查顺序是 Layout Inspector 计数、编译器报告、找到原因，修复方式是 `@Immutable` UI 模型或稳定性配置文件。修复后每次刷新的重组行数从 9 降到 0.3。
   - 动画值在函数体中读取，导致整个页面每帧重组。改为 lambda 加 `drawBehind`，3 秒内的重组次数从 183 降到 1。
   - 为什么帧耗时只能在 release + R8 上测量。
5. **LinkBuffer**：新一代 `SlotTable` 用链接（next / child）代替 gap buffer 的数组搬移。在真机上对比反转、删除、移动三种操作，并说明为什么 R8 包里只能通过 `-assumevalues` 打开它。
6. **一份可以直接照做的清单**：日常开发中可以做的 6 件事。

所有数据、Demo 和命令都已开源，可以复现：github.com/FunnySaltyFish/deep-dive-into-compose-video
