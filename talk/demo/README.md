# Compose 跳过判定 Demo

演讲《探微 Compose》用到的全部实验。基于 KMP Wizard 生成的脚手架项目，以 Android 为主，Desktop 也能运行（Desktop 没有帧耗时统计）。

Kotlin 2.4.21 · Compose 1.13.0（Android 端强制使用 androidx 1.13.0）· Compose Multiplatform 1.12.2（Web）· AGP 9.1.1

```text
model/    纯 Kotlin 数据层，故意不使用 Compose 编译器（Message、MessageRepository）
shared/   五个实验
  SkipLab.kt   ① 跳过判定矩阵：同一个计数器，8 种参数写法
  ReadLab.kt   ② 读取位置：在函数体里读 vs 在 drawBehind 里读
  CaseLab.kt   ③ 实战：仓库每次返回新对象 → 列表全量重组，以及两种修法
  SlotLab.kt   ④ GapBuffer vs LinkBuffer：600 个带 key 的行做结构性修改
  ModLab.kt    ⑤ 自定义 Modifier：composed / 带 key 的 composed / Modifier.Node，200 行，父组件每帧重组
web/        Compose for Web（Kotlin/Wasm）嵌入，给幻灯片用：counter / skip / mod / read
webClassic/ 同一份 web 源码，关闭 Strong Skipping 编译（只用它的 skip）
androidApp/  debug / release（R8）/ linkRelease（R8 + LinkBuffer）三个构建类型
stability_config.conf   修法 B 使用的稳定性配置文件
```

每个被观察的组件右边都有一个 `×N`，表示函数体执行的次数。数字增加时那一行会闪红。计数器不是 State，读取它不会引起重组。

## 运行

```bash
./gradlew :androidApp:installDebug                     # 或 assembleRelease / assembleLinkRelease 后用 adb install
adb shell am start -S -n com.fish.cmpdemo/.MainActivity \
    --es lab skip|read|case|slot|mod \
    --ez auto true \                                   # 自动操作并把结果打到 logcat（tag: ComposeTalk）
    [--es variant Raw|UiModel|body|draw] \             # 指定实验的初始变体
    [--ez linkbuffer true]                             # 仅 debug 有效
adb logcat -d -s ComposeTalk:I
```

| Gradle 参数 | 作用 |
| --- | --- |
| `-PstrongSkipping=false` | 用编译器参数关闭 Strong Skipping（Kotlin 2.4 中 Gradle DSL 的对应开关已是 ERROR 级弃用） |
| `-PstabilityConfig=true` | 启用 `stability_config.conf`，把 `com.fish.model.*` 视为稳定 |

编译器报告在 `shared/build/compose-reports/`。切换上面的参数后，加上 `--rerun-tasks --no-build-cache`，否则可能拿到缓存的旧报告。

Desktop：`./gradlew :desktopApp:run`

Web 嵌入：`./gradlew :web:wasmJsBrowserDistribution :webClassic:wasmJsBrowserDistribution`，或者在 `talk/slides` 里 `npm run labs`。单独打开时用 `index.html?e=skip&z=1.4`（e = counter | skip | mod | read，z = 缩放），`postMessage('click')` 等同于点 +1，`postMessage('reset')` 重新开始计数。

Activity 设置了 `showWhenLocked`，锁屏状态下 adb 启动也能正常出帧。
