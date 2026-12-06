# 探微 Compose：从点下按钮到页面加一，背后发生了什么

Kotlin 2026 中文开发者大会 · 线上专场 · 40 分钟（计划 39.5 分钟，讲稿估算约 35 分钟，余量留给小测验和现场演示）

幻灯片直接复用已发布视频 `videos/compose-click/anim` 的场景和动画，换成浅色主题，再沿着这次点击停下来深挖四处：

| 段落 | 内容 | 计划 |
| --- | --- | --- |
| 开场 | 浏览器里跑的真 Compose 计数器 · 版本 · 路线图 | 2.5′ |
| 旅程（原视频精华，约 10 分钟，分四段穿插） | 点击 → 状态 → 调度 → 重组 → SlotTable → 应用 → Modifier → 布局绘制 | 10′ |
| ★ 跳过判定与稳定性 | `$changed` / `$dirty` · equals 与 === · Stability.kt 推断顺序 · Strong Skipping · 同一份源码编译两次的现场对照 · 实战：数据层模块导致列表全量重组 | 12.5′ |
| ★ LinkBuffer | 内存布局 · 反转对比 · 真机数据 · R8 下怎么打开 | 4.5′ |
| ★ 自己写 Modifier | 普通扩展函数 / composed / Modifier.Node · 现场对照 · 真机数据 | 5′ |
| ★ 读取位置 | 函数体读 vs drawBehind 读（现场） | 2.5′ |
| 收尾 | 6 件事 · 4 句话 | 2.5′ |

```text
talk/
  abstract.md   按评委建议改写的摘要
  slides/       幻灯片：原视频场景 + 新的深挖场景，GSAP，无需构建
    plan.js       讲稿与分步计划（选哪些视频片段、深挖讲什么）
    boot.js       由视频脚本合成时间轴，加载视频场景和深挖场景
    engine.js     分步播放、演讲者视图、大纲、备注视图
    notes.js      每页要点（备注视图）
    review.js     ?review 留言面板
    server/       留言服务（零依赖 Node）
    kit.js        现场 Compose 嵌入、录屏、标题、结论卡片、柱状图等
    scenes/       深挖场景（open / skip / link / mod / read / end）
    theme.css     视频组件的浅色主题
  demo/         KMP Demo App：Android 跑真机数据，web / webClassic 是嵌进幻灯片的 Compose for Web
```

## 版本

| | |
| --- | --- |
| Kotlin（含 Compose 编译器插件） | 2.4.21 |
| Compose（androidx runtime / ui / foundation） | 1.13.0 |
| Compose Multiplatform 脚手架 | 1.12.2（Android 端解析到 androidx 1.13.0） |
| AGP / Gradle | 9.1.1 / 9.5.1 |
| 真机 | Redmi K30 Ultra · Android 12 · 60 Hz |

源码对照放在 `ref/`（已 gitignore）：`ref/androidx`、`ref/kotlin` 是 sparse + partial clone，只取了 runtime、ui/node、Compose 编译器插件几个目录；`ref/maven` 是 Google Maven 上 1.13.0 的 sources.jar。

## 放映幻灯片

```bash
cd talk/slides
npm run labs         # 第一次：编译 Compose for Web（Kotlin/Wasm）嵌入，复制到 slides/labs/（约 22 MB，已 gitignore）
npm start            # 在仓库根目录起静态服务，打开 http://localhost:4173/talk/slides/
# 或者：cd 仓库根目录 && python3 -m http.server 4173
```

幻灯片会从 `videos/compose-click/` 读取视频的脚本和场景，所以服务器的根目录必须是仓库根目录，不能直接双击 `index.html`。嵌入需要支持 WasmGC 的浏览器（Chrome / Edge 119+）。

| 按键 | 作用 |
| --- | --- |
| → / 空格 / PageDown | 播放下一步；正在播放时按一下直接跳到这一步结尾 |
| ← / PageUp | 回到上一步的结尾状态 |
| P | 打开演讲者视图（讲稿、下一步、计时、快慢提醒，和主窗口同步） |
| O | 大纲，点击跳到某一段 |
| F | 全屏 · B 黑场 · R 计时归零 · + / - 调整播放速度 |
| N | 备注视图：幻灯片下方显示本页要点 + 讲稿（左下角“备注”按钮同效，状态会记住） |
| C | 留言面板（仅 `?review` 模式） |

### 备注与留言

- **备注**：每页的“本页要点”在 `slides/notes.js`（按该页第一个 cue id），下面接着是讲稿或原视频旁白（来自 `plan.js` / 视频脚本）。视频片段如果在 `notes.js` 的 `TALK_SCRIPT` 里写了自己的讲稿，就显示讲稿，原视频旁白缩小放在下面作参考；演讲者视图同样显示这份讲稿。
- **留言**：地址加 `?review`（如 `…/talk/slides/?review#21`），右侧中部出现留言按钮；第一次留言填昵称，之后记在浏览器里。评审者也能打开备注看每页要讲什么。需要留言服务，见 [slides/server/README.md](slides/server/README.md)，本地用 `npm run review`。

URL 里的 `#29` 表示第 29 步。视频片段默认以 1.3 倍速播放（`plan.js` 的 `videoRate`），演讲者视图里会显示原视频旁白，用自己的话讲即可；深挖部分显示的是讲稿。

### 现场 Compose 嵌入

四处“LIVE”都是真的 Compose，不是录屏：`talk/demo/web` 编译成 Kotlin/Wasm，用 iframe 嵌进幻灯片，按 → 时幻灯片通过 `postMessage` 去点 +1，鼠标也能直接点。

| 嵌入 | 位置 | 说明 |
| --- | --- | --- |
| `counter` | 开场 | 视频里的 Counter，原样编译 |
| `skip` × 2 | 跳过判定 | 同一份源码：`:webClassic` 关闭 Strong Skipping，`:web` 是默认 |
| `mod` | 写 Modifier | 同一个高亮修饰符：composed vs Modifier.Node |
| `read` | 读取位置 | 进度条：函数体读 vs drawBehind 读 |

网页里的计数和真机 release + R8 完全一致。Web 默认字体没有中文字形，所以嵌入里只用英文和代码，中文说明放在幻灯片上。

## 复现所有数据

```bash
cd talk/demo
./gradlew :androidApp:assembleDebug :androidApp:assembleRelease :androidApp:assembleLinkRelease
adb install -r androidApp/build/outputs/apk/release/androidApp-release.apk

# 自动跑实验，结果打到 logcat（tag: ComposeTalk）
adb logcat -c
adb shell am start -S -n com.fish.cmpdemo/.MainActivity --es lab skip --ez auto true   # skip | read | case | slot | mod
adb logcat -d -s ComposeTalk:I
```

| 想看什么 | 怎么做 |
| --- | --- |
| 关闭 strong skipping 的对照 | 构建时加 `-PstrongSkipping=false` |
| 稳定性配置文件修法（案例一 B） | 构建时加 `-PstabilityConfig=true` |
| LinkBuffer（R8 包） | 安装 `linkRelease` 变体，包名 `com.fish.cmpdemo.link` |
| LinkBuffer（debug 包） | `--ez linkbuffer true` |
| 编译器报告 | `shared/build/compose-reports/`（切换参数后加 `--rerun-tasks --no-build-cache`，否则可能拿到缓存的旧报告） |

## 实测结果（2026-11-27）

**跳过矩阵**：点 3 次 +1，函数体执行次数（1 = 只有首次组合）

| # | 调用 | 关闭 SS | 默认 |
| --- | --- | --- | --- |
| ① | `StableBadge(StableStyle(…))` | 1 | 1 |
| ② | `UnstableBadge(UnstableStyle(…))` | 4 | 4 |
| ③ | `RememberedBadge(kept)` | 4 | 1 |
| ④ | `Tags(listOf(…))` | 1 | 1 |
| ⑤ | `Tags(all.filter { … })` | 1 | 1 |
| ⑥ | `IncrementButton({ count++ })` | 1 | 1 |
| ⑦ | `LogButton({ history.add(…) })` | 4 | 1 |
| ⑧ | `MutatedBadge(style)`（原地修改） | 4 | 1（显示旧值） |

debug 与 release + R8 结果相同。

**读取位置**：3 秒内 Screen 重组 183 次（在函数体读）→ 1 次（在 `drawBehind` 里读）。

**案例一：列表刷新**（每帧刷新一次，共 240 次，单位 ms）

| | 重组行数 / 次 | 帧中位数 | 帧 p90 | 动画阶段中位数 |
| --- | --- | --- | --- | --- |
| debug · 直接传 Message | 9.0 | 23.14 | 42.72 | 6.92 |
| debug · UI 模型 | 0.3 | 12.61 | 15.80 | 3.90 |
| release + R8 · 直接传 Message | 9.0 | 12.07 | 14.45 | 3.63 |
| release + R8 · UI 模型 | 0.3 | 10.88 | 11.63 | 2.14 |
| release + R8 · 稳定性配置文件 | 0.3 | 11.48 | 13.16 | 2.73 |

**SlotTable**：600 个带 key 的行，release + R8，动画阶段中位数（整帧中位数）

| 操作 | GapBuffer | LinkBuffer |
| --- | --- | --- |
| 反转 | 112.3（248.7） | 7.8（40.3） |
| 删前 100 / 加回 | 82.2（176.5） | 9.9（83.4） |
| 末尾移到开头 | 4.45（45.9） | 3.11（40.4） |
| 只改文字（对照） | 17.2（115.9） | 23.2（116.2） |

**自定义 Modifier**：200 行，父组件每帧重组，release + R8，动画阶段中位数（两轮）

| | 每帧重组的行数 | 行可以跳过 | 每行都要重组 |
| --- | --- | --- | --- |
| 不带 key 的 `composed { }` | 200 | 5.04 / 3.87 | 5.38 / 4.48 |
| 带 key 的 `composed("highlight", color) { }` | 0 | 2.47 / 1.85 | 4.65 / 4.49 |
| `Modifier.Node`（data class Element） | 0 | 2.17 / 1.80 | 4.36 / 4.22 |

不带 key 的 ComposedModifier 没有 equals，每次调用都是不相等的新对象，把它当参数传下去，子组件就跳不过；工厂本身的成本很小。

R8 包传 `--ez linkbuffer true` 仍然是 GapBuffer：minified 构建里运行时赋值无效，只能靠 `-assumevalues`。APK：debug 11.8 MB，release + R8 1.08 MB。

帧耗时来自 `FrameMetrics`；“动画阶段”是 `ANIMATION_DURATION`，Compose 的重组和应用就在 Choreographer 的这个回调里。这是单机、单次的测量，看相对差距，不要当作基准数字引用。
