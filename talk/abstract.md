# 探微 Compose：从点下按钮到页面加一，背后发生了什么

**形式**：一般议程 · 40 分钟 · 口播　**难度**：进阶

**适合谁**：写过约一年 Compose、熟悉 `remember` / `State` / `LazyColumn` 的 Android 或 KMP 开发者。不需要读过 Compose 源码。

**版本**：Kotlin 2.4.21（含 Compose 编译器插件）· Compose 1.13.0 · 真机 Android 12；现场演示用 Compose Multiplatform 1.12.2（Kotlin/Wasm）。

## 摘要

一次点击让数字从 0 变成 1。本次分享沿着这次点击走完全程：命中测试、快照写入、`RecomposeScope` 失效、`Recomposer` 调度、重组、`SlotTable`、`Applier`、Modifier 节点链、测量与绘制。这部分是已公开的 19 分钟视频的精华，压缩到 10 分钟左右。路上有四个地方停下来往深处挖，每处都以“所以，日常开发中该怎么做”结尾。

幻灯片里嵌入了用 Compose for Web（Kotlin/Wasm）编译的真实 Compose 代码，关键结论都会在现场点给大家看，再用真机 release + R8 的数据印证。

1. **跳过判定与稳定性（主线）**：编译器生成的 `$changed` / `$dirty` 比特（Uncertain / Same / Different / Static 与稳定位）、`shouldExecute` 与 `skipToGroupEnd`；`changed()`（equals）与 `changedInstance()`（===）；`Stability.kt` 的推断顺序（`@Stable`、已知稳定类型、`stabilityConfigurationFiles`、接口为 Unknown、跨模块无元数据为 Unstable、`$stable` 运行时稳定性）；Strong Skipping 在这张表上改了什么。
   - **同一个计数器，两种条件**：同一份源码编译两次，一次关闭 Strong Skipping，一次是 Kotlin 2.0.20 起的默认。现场并排点 3 次 +1，8 种参数写法各执行几次，结果与真机一致。其中包括一个正确性陷阱：原地修改对象后子组件被跳过，界面显示旧值。
   - **实战排查**：数据层模块不经过 Compose 编译器，导致列表每次刷新都全量重组。排查顺序是 Layout Inspector 计数、编译器报告、找到原因；修复方式是 `@Immutable` UI 模型或稳定性配置文件。修复后每次刷新的重组行数从 9 降到 0.3。
2. **LinkBuffer**：新一代 `SlotTable` 用 next / child 链接代替 gap buffer 的整段搬移。对比两者的内存布局与反转一个列表时的差别，给出真机数据（600 行反转 112.3 → 7.8 ms），并说明为什么 R8 包里只能通过 `-assumevalues` 打开它。
3. **自己写 Modifier：composed 还是 Modifier.Node**：从 `ComposedModifier` 和 `materialize` 的源码出发，说明不带 key 的 `composed` 为什么会让子组件无法跳过；`ModifierNodeElement` 的 equals / `update` / `create` 与 `Modifier.Node` 的生命周期、`invalidateDraw`。现场对照与真机数据（200 行、父组件每帧重组：重组 + 应用 4.46 → 1.99 ms）。
4. **读取位置**：动画值在函数体中读取导致整页每帧重组，改为 lambda 加 `drawBehind` 后真机 3 秒内的重组次数从 183 降到 1。
5. **一份可以直接照做的清单**：日常开发中可以做的 6 件事。

所有数据、Demo、现场演示代码和命令都已开源，可以复现：github.com/FunnySaltyFish/deep-dive-into-compose-video
