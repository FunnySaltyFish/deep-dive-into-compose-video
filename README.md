# 探微 Compose：从点下按钮到页面加一，背后发生了什么

> **Kotlin 2026 中文开发者大会 · 线上专场（40 分钟）** 配套仓库  
> 包含可交互网页幻灯片（含 4 处 **Compose for Web / Kotlin Wasm** 实时嵌入）、演讲备注与讲稿，以及全部可复现的 KMP 实验代码与真机实测数据。

- **在线观看幻灯片**：[https://www.funnysaltyfish.fun/kotlin2026/](https://www.funnysaltyfish.fun/kotlin2026/)（建议使用 Chrome / Edge 119+ 以支持 WasmGC；按 `N` 可同步查看每页要点与讲稿）
- **延伸阅读（LinkBuffer 源码解析）**：[什么？Compose 把 GapBuffer 换成了 LinkBuffer？](https://juejin.cn/post/7612599599946383395)
- **分支说明**：当前 `talk/kotlin-2026` 分支聚焦本次大会演讲的幻灯片与实验 Demo；原 19 分钟中英文动画视频的配音与渲染工具链请查看 [`main`](https://github.com/FunnySaltyFish/deep-dive-into-compose-video/tree/main) 分支。

---

## 演讲讲什么？

从最简单的计数器按钮出发，沿着「点一下 `+1`」的十几毫秒走完 Jetpack Compose 全链路，并在路上最容易踩坑的 **3 个关键节点**停下来深挖源码、现场演示、对照真机数据，最终落回日常开发能直接照做的 6 条建议。

| 章节 | 核心内容 | 亮点 / 演示 |
| --- | --- | --- |
| **开场** | 计数器示例、版本说明、全场路线图 | **LIVE**：幻灯片内直接运行真 Compose 计数器 |
| **01 旅程 · 从点击到重组** | `AndroidComposeView`、`ClickableNode`、快照写入与读观察、`Recomposer` 调度、编译器改写、`SlotTable` 对照与分支替换 | 复用自制动画逐格拆解组合与位置身份 |
| **02 ★ 跳过判定与稳定性** | Stability 三类、Strong Skipping、`$dirty` / `shouldExecute`、`List`（Unknown）运行时 `0b1000` 判定、原地修改陷阱、跨模块 `model` 导致列表全量重组实战 | **小测验 + LIVE 双开对照**（关闭 vs 默认 Strong Skipping）+ 真机录屏与数据 |
| **03 旅程 · SlotTable 与应用** | `groups`/`slots` 扁平数组、GapBuffer 搬运代价、LinkBuffer 对比、`ChangeList` 与 `Applier` | 600 行反转真机数据 + 源码解析文章二维码 |
| **04 旅程 · Modifier** | `Modifier.Element` 与 `Modifier.Node` 链、`materialize`、`NodeChain` 比较与复用 | 回扣开头 `ClickableNode` |
| **05 ★ 自己写 Modifier** | 普通扩展函数 vs `composed { }`、`ComposedModifier` 欠条与缺失 `equals` 问题、`Modifier.Node` 替代方案 | **LIVE 现场对照**（`composed` 工厂 ×12 vs `Node` 零重组）+ 200 行真机数据 |
| **06 旅程 · 布局与绘制** | 对照 `CounterTile` 代码一页串讲：布局测量放置 → `RenderNode` 图层属性 → 重录显示列表与 GPU 上屏 | 铺垫下一节「读取位置」 |
| **07 ★ 读取位置** | 读在函数体 vs 读在 `drawBehind` / `graphicsLayer` lambda、`inline` 容器为何挡不住重组、阶段速查表 | **LIVE 进度条对照**（真机 3 秒 183 次 vs 1 次） |
| **收尾** | 全链路回顾、明天就能用上的 **6 条实践清单**、仓库二维码与 Q&A | 实用排查与编码 Checklist |

---

## 快速运行幻灯片

> **重要**：幻灯片会从仓库根目录加载 `videos/compose-click/` 中的共享动画与脚本，**必须以仓库根目录作为静态服务根目录**，不能直接双击 `talk/slides/index.html`。

### 方式一：零构建直接预览（30 秒启动）

不需要安装依赖，用 Node.js 18+ 或 Python 3 任选其一即可启动：

```bash
# 推荐：零依赖 Node 服务（同时支持普通放映与 ?review 备注/留言）
node talk/slides/server/review.mjs --static .
# 打开 http://127.0.0.1:4174/talk/slides/

# 或使用 Python 内置静态服务器
python3 -m http.server 4173
# 打开 http://127.0.0.1:4173/talk/slides/
```

> 方式一可以流畅观看全部 66 页动画、代码高亮、真机录屏与讲稿；但 4 处 `LIVE` 嵌入需要经过方式二编译 Kotlin/Wasm 产物后才会加载。

### 方式二：完整运行（含 4 处 Compose for Web 实时嵌入）

环境要求：**JDK 21**、**Node.js 18+**、支持 WasmGC 的现代浏览器（**Chrome / Edge 119+**）。

**macOS / Linux：**

```bash
cd talk/slides
npm run labs        # 首次编译 :web 与 :webClassic（Kotlin/Wasm），产物复制到 talk/slides/labs/
npm run review      # 启动本地服务，打开 http://127.0.0.1:4174/talk/slides/
```

**Windows（PowerShell）：**

```powershell
# 1. 编译 Compose for Web 嵌入模块（如遇工具链锁冲突可加 "-Dorg.gradle.java.home=$env:JAVA_HOME"）
Set-Location talk\demo
.\gradlew.bat :web:wasmJsBrowserDistribution :webClassic:wasmJsBrowserDistribution

# 2. 复制产物到 talk/slides/labs/
Set-Location ..\..
if (Test-Path talk\slides\labs) { Remove-Item talk\slides\labs -Recurse -Force }
New-Item -ItemType Directory -Path talk\slides\labs -Force | Out-Null
Copy-Item talk\demo\web\build\dist\wasmJs\productionExecutable talk\slides\labs\strong -Recurse
Copy-Item talk\demo\webClassic\build\dist\wasmJs\productionExecutable talk\slides\labs\classic -Recurse

# 3. 启动本地服务
node talk/slides/server/review.mjs --static .
# 浏览器打开 http://127.0.0.1:4174/talk/slides/
```

### 幻灯片操作快捷键

| 按键 | 说明 |
| --- | --- |
| `→` / `空格` / `PageDown` | 下一步（动画播放中再按一次直接跳到当前步结尾） |
| `←` / `PageUp` | 回到上一步结尾状态 |
| `N` | 开关**备注视图**（在下方查看本页要点与完整讲稿，或点左下角「备注」） |
| `P` | 打开**演讲者视图**（双屏同步：讲稿、下一步提示、计时与快慢提醒） |
| `O` | 打开**大纲**，快速跳转到任意章节 |
| `F` / `B` / `R` | 全屏 · 黑场 · 计时归零 |
| `+` / `-` | 调整动画播放速度 |

---

## 运行与复现 KMP 实验 Demo（`talk/demo`）

`talk/demo` 是一个 Kotlin Multiplatform 工程，包含演讲中全部 5 个交互实验（`SkipLab`、`ReadLab`、`CaseLab`、`SlotLab`、`ModLab`）。详见 [talk/demo/README.md](talk/demo/README.md)。

### 1. 桌面端直接体验（最省事，无需手机）

```bash
cd talk/demo
./gradlew :desktopApp:run       # Windows 请使用 .\gradlew.bat :desktopApp:run
```

### 2. Android 真机运行与自动采集数据

```bash
cd talk/demo
./gradlew :androidApp:assembleDebug :androidApp:assembleRelease :androidApp:assembleLinkRelease
adb install -r androidApp/build/outputs/apk/release/androidApp-release.apk

# 自动运行指定实验并输出日志到 logcat（tag: ComposeTalk）
adb logcat -c
adb shell am start -S -n com.fish.cmpdemo/.MainActivity --es lab skip --ez auto true   # 可选：skip | read | case | slot | mod
adb logcat -d -s ComposeTalk:I
```

### 3. 切换编译器参数与查看稳定性报告

| 参数 / 变体 | 用途 |
| --- | --- |
| `-PstrongSkipping=false` | 关闭 Strong Skipping 做对照（Kotlin 2.4 中 Gradle DSL 对应开关已是 ERROR 级弃用） |
| `-PstabilityConfig=true` | 启用 [stability_config.conf](talk/demo/stability_config.conf)，将纯 Kotlin `model` 模块标为稳定 |
| `assembleLinkRelease` | 构建开启 LinkBuffer（通过 R8 `-assumevalues`）的对比包（包名 `com.fish.cmpdemo.link`） |
| `shared/build/compose-reports/` | 编译器稳定性报告输出目录（切换参数后建议附带 `--rerun-tasks --no-build-cache`） |

---

## 实验环境与核心真机数据

- **工具链版本**：Kotlin `2.4.21`（含 Compose 编译器插件）· Compose `1.13.0`（Android 端强制解析至 `androidx 1.13.0`）· Compose Multiplatform `1.12.2`（Web / Desktop）· AGP `9.1.1` · Gradle `9.5.1`
- **测试设备**：Redmi K30 Ultra · Android 12 · 60 Hz（帧耗时取自 `FrameMetrics`，其中“动画阶段”为 `ANIMATION_DURATION`，对应 Choreographer 的重组与应用阶段）

<details>
<summary><strong>点击展开全部实测数据表（与幻灯片一致）</strong></summary>

### 1. 跳过判定矩阵（点 3 次 `+1`，各函数体执行次数；`1` = 仅首次组合）

| # | 调用 | 关闭 Strong Skipping | 默认（开启） |
| --- | --- | ---: | ---: |
| ① | `Badge(StableStyle(…))` | 1 | 1 |
| ② | `Badge(UnstableStyle(…))` | 4 | 4 |
| ③ | `Badge(kept)` | 4 | 1 |
| ④ | `Tags(listOf(…))` | 1 | 1 |
| ⑤ | `Tags(all.filter { … })` | 1 | 1 |
| ⑥ | `Button({ count++ })` | 1 | 1 |
| ⑦ | `Log({ history.add(…) })` | 4 | 1 |
| ⑧ | `Badge(style)`（原地修改 `var`） | 4 | **1（显示旧值！）** |

### 2. 实战案例：数据层模块导致列表全量重组（240 次刷新，单位 ms）

| 构建与修法 | 重组行数 / 次 | 帧中位数 | 帧 p90 | 动画阶段中位数 |
| --- | ---: | ---: | ---: | ---: |
| debug · 直接传 `Message` | 9.0 | 23.14 | 42.72 | 6.92 |
| debug · UI 模型 | 0.3 | 12.61 | 15.80 | 3.90 |
| release + R8 · 直接传 `Message` | 9.0 | 12.07 | 14.45 | 3.63 |
| release + R8 · UI 模型 | **0.3** | **10.88** | **11.63** | **2.14** |
| release + R8 · 稳定性配置文件 | **0.3** | 11.48 | 13.16 | 2.73 |

### 3. SlotTable：600 行带 `key` 列表结构操作（release + R8，动画阶段中位数 / 整帧中位数，单位 ms）

| 操作 | GapBuffer | LinkBuffer |
| --- | --- | --- |
| 反转 | 112.3（248.7） | **7.8（40.3）** |
| 删前 100 / 加回 | 82.2（176.5） | **9.9（83.4）** |
| 末尾移到开头 | 4.45（45.9） | **3.11（40.4）** |
| 只改文字（对照） | 17.2（115.9） | 23.2（116.2） |

### 4. 自定义 Modifier（200 行，父组件每帧重组，release + R8，两轮动画阶段中位数，单位 ms）

| 写法 | 每帧重组行数 | 行本可跳过 | 每行都要重组 |
| --- | ---: | --- | --- |
| 不带 key 的 `composed { }` | 200 | 5.04 / 3.87 | 5.38 / 4.48 |
| 带 key 的 `composed("highlight", color) { }` | 0 | 2.47 / 1.85 | 4.65 / 4.49 |
| `Modifier.Node`（`data class` Element） | **0** | **2.17 / 1.80** | **4.36 / 4.22** |

### 5. 读取位置（无限进度条，3 秒内 `Screen` 重组次数）

- 在函数体中读取：`183` 次
- 推迟到 `drawBehind { }` 中读取：**`1` 次**

> 以上数据为单机单次实测，旨在说明数量级差异与相对趋势，请勿作为绝对基准引用。

</details>

---

## 目录结构

```text
talk/
  abstract.md                 演讲摘要与受众说明
  README.md                   演讲内部说明与详细实验记录
  slides/                     交互式幻灯片（GSAP，无需前端构建）
    index.html                幻灯片入口
    plan.js                   章节编排、页面顺序与深挖讲稿
    notes.js                  每页要点（备注视图）与视频片段讲稿
    boot.js / engine.js       时间轴合成、分步播放、演讲者视图与快捷键
    scenes/                   深挖与定制场景（open / skip / link / node / mod / draw / read / end）
    media/                    录屏素材与二维码 SVG
    server/                   零依赖 Node 静态与评审留言服务
  demo/                       KMP 实验工程（model / shared / androidApp / desktopApp / web / webClassic）
videos/
  compose-click/
    anim/                     复用的核心源码动画场景与组件
    locales/zh-CN/            共享中文动画脚本
    ref/                      Compose 1.12.1 源码全链路参考笔记与 Counter.kt
```

---

## 许可证

- 代码（幻灯片引擎、动画、工具与实验 Demo）：[MIT](LICENSE)
- 演讲文案、参考文档与画面素材：[CC BY-NC 4.0](LICENSE-CONTENT)（允许署名转载与改编，不得商用）

参考文档引用的 Jetpack Compose 源码版权归 The Android Open Source Project 所有，采用 Apache License 2.0。
