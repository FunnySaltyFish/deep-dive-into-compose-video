# 探微 Compose：从点下按钮到页面加一，背后发生了什么

Kotlin 2026 中文开发者大会 · 线上专场 · 40 分钟（幻灯片计划 39.5 分钟）

```text
talk/
  abstract.md   按评委建议改写的摘要
  slides/       幻灯片（纯 HTML + GSAP，无需构建）
  demo/         KMP Demo App（Android 为主），四个实验，所有数字都从这里来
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
npm start            # = npx serve，打开 http://localhost:4173
```

直接双击 `index.html` 也能放（视频在部分浏览器的 file:// 下可能不自动播放，建议用上面的方式）。

| 按键 | 作用 |
| --- | --- |
| → / 空格 / 点击 | 下一步（每页内有分步动画） |
| ← | 上一步 |
| P | 打开演讲者视图（备注 + 计时 + 节奏提醒，与主窗口同步） |
| N | 在当前窗口叠加演讲备注 |
| O | 总览，点击跳转 |
| F | 全屏 |
| R | 计时归零 |

URL 里的 `#12.3` 表示第 12 页第 3 步，可以直接分享到某一步。每页的计划时长写在 `data-min`，演讲者视图会提示快了还是慢了。

## 复现所有数据

```bash
cd talk/demo
./gradlew :androidApp:assembleDebug :androidApp:assembleRelease :androidApp:assembleLinkRelease
adb install -r androidApp/build/outputs/apk/release/androidApp-release.apk

# 自动跑实验，结果打到 logcat（tag: ComposeTalk）
adb logcat -c
adb shell am start -S -n com.fish.cmpdemo/.MainActivity --es lab skip --ez auto true   # skip | read | case | slot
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

R8 包传 `--ez linkbuffer true` 仍然是 GapBuffer：minified 构建里运行时赋值无效，只能靠 `-assumevalues`。APK：debug 11.8 MB，release + R8 1.08 MB。

帧耗时来自 `FrameMetrics`；“动画阶段”是 `ANIMATION_DURATION`，Compose 的重组和应用就在 Choreographer 的这个回调里。这是单机、单次的测量，看相对差距，不要当作基准数字引用。
