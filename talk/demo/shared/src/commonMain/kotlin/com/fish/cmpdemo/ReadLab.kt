package com.fish.cmpdemo

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay

/*
 * Lab 2 · 读取位置
 * Same animation, same pixels. The only difference: WHERE the animated value is read.
 *  - read in the screen body  → the screen's RecomposeScope is invalidated every frame
 *  - read inside drawBehind { } → only the draw phase re-runs; composition is untouched
 */

@Composable
fun ReadLab() {
    var deferred by remember { mutableStateOf(DemoArgs.variant == "draw") }
    if (DemoArgs.auto) LaunchedEffect(Unit) {
        for (d in listOf(false, true)) {
            deferred = d
            Probe.reset()
            delay(3000)
            Probe.dump("READ[${DemoArgs.buildLabel}] deferred=$d 3s: ")
        }
    }
    Column(Modifier.padding(horizontal = 16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        LabHeader("② 读取位置", "同一个进度条动画 · 只改「在哪里读」")
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            Pill("在函数体里读", Palette.gone, { deferred = false }, filled = !deferred)
            Pill("在 drawBehind 里读", Palette.keep, { deferred = true }, filled = deferred)
        }
        // key() gives each variant a fresh composition so counters restart from 1
        key(deferred) {
            if (deferred) ScreenReadInDraw() else ScreenReadInBody()
        }
    }
}

@Composable
private fun rememberProgress() = rememberInfiniteTransition().animateFloat(
    initialValue = 0f,
    targetValue = 1f,
    animationSpec = infiniteRepeatable(tween(2000, easing = LinearEasing), RepeatMode.Restart),
)

@Composable
fun ScreenReadInBody() {
    val r = rememberRuns(); Probe.hit("Screen")
    val progress by rememberProgress()
    val p = progress                      // ← read during composition
    ProbeRow("Screen", "val p = progress   // 组合阶段读取", r.n)
    Title()
    Bar(p)
    Footer()
}

@Composable
fun ScreenReadInDraw() {
    val r = rememberRuns(); Probe.hit("Screen")
    val progress = rememberProgress()     // State<Float>, not read here
    ProbeRow("Screen", "Bar { progress.value }   // 推迟到绘制阶段", r.n)
    Title()
    BarDeferred { progress.value }
    Footer()
}

@Composable
fun Title() {
    val r = rememberRuns(); Probe.hit("Title")
    ProbeRow("Title()", "无参数", r.n)
}

@Composable
fun Footer() {
    val r = rememberRuns(); Probe.hit("Footer")
    ProbeRow("Footer()", "无参数", r.n)
}

@Composable
fun Bar(progress: Float) {
    val r = rememberRuns(); Probe.hit("Bar")
    ProbeRow("Bar(progress: Float)", "每帧一个新 Float", r.n)
    Track { size -> Size(size.width * progress, size.height) }
}

@Composable
fun BarDeferred(progress: () -> Float) {
    val r = rememberRuns(); Probe.hit("Bar")
    ProbeRow("Bar(progress: () -> Float)", "lambda 实例不变 → 跳过；值在 draw 里读", r.n)
    Track { size -> Size(size.width * progress(), size.height) }
}

@Composable
private fun Track(fill: (Size) -> Size) {
    Box(
        Modifier
            .fillMaxWidth()
            .height(18.dp)
            .background(Palette.line, Shape12)
            .drawBehind { drawRoundRect(Palette.a1, size = fill(size), cornerRadius = CornerRadius(24f)) },
    )
}
