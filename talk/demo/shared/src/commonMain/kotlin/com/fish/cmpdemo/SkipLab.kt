package com.fish.cmpdemo

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay

/*
 * Lab 1 · 跳过判定
 * The same counter. Tapping +1 writes `count`, which only the Counter body reads.
 * None of the children below read `count` — whether they re-run is decided purely by
 * comparing their parameters ($changed / $dirty → changed() or changedInstance()).
 */

/** All `val`, stable field types → inferred Stable → compared with equals(). */
data class StableStyle(val label: String, val tint: Long)

/** One `var` → inferred Unstable → compared with === under strong skipping. */
data class UnstableStyle(val label: String, var tint: Long)

private val allTags = listOf("kotlin", "", "compose")

@Composable
fun SkipLab() {
    val runs = rememberRuns()
    Probe.hit("Counter")
    val count = remember { mutableIntStateOf(0) }
    val n = count.intValue                          // ← the only read of `count`
    val history = remember { mutableListOf<Int>() } // MutableList: an unstable capture

    if (DemoArgs.auto) LaunchedEffect(Unit) {
        repeat(3) { delay(700); count.intValue += 1 }
        delay(900)
        Probe.dump("SKIP[${DemoArgs.buildLabel}] after 3 clicks: ")
    }

    Column(
        Modifier.verticalScroll(rememberScrollState()).padding(horizontal = 16.dp),
        verticalArrangement = Arrangement.spacedBy(0.dp),
    ) {
        LabHeader("① 跳过判定", "同一个计数器 · 只有 Counter 读了 count · 子组件谁会被重新执行？")
        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp)) {
            Column(Modifier.weight(1f)) {
                T("count = $n", 30, Palette.ink, FontWeight.Bold, mono = true)
                T("Counter 函数体执行 ×${runs.n}", 13, Palette.upd, mono = true)
            }
            Spacer(Modifier.width(12.dp))
            // ⑥ the real +1 button: a lambda that captures a stable MutableIntState
            IncrementButton(onClick = { count.intValue += 1 })
        }

        Section("参数每次都是新对象")
        StableBadge(StableStyle("badge", 0xFF3B82F6))        // ①
        UnstableBadge(UnstableStyle("badge", 0xFF3B82F6))    // ②
        Section("同一个实例")
        val kept = remember { UnstableStyle("badge", 0xFF3B82F6) }
        RememberedBadge(kept)                                // ③
        Section("集合（接口类型）")
        TagsFromListOf(listOf("kotlin", "compose"))          // ④
        TagsFromFilter(allTags.filter { it.isNotEmpty() })   // ⑤
        Section("Lambda")
        LogButton(onClick = { history.add(count.intValue) }) // ⑦
        Section("陷阱：原地修改同一个对象")
        val style = remember { UnstableStyle("mutated", 0) }
        style.tint = n.toLong()
        MutatedBadge(style)                                  // ⑧
        Spacer(Modifier.padding(24.dp))
    }
}

@Composable
fun StableBadge(style: StableStyle) {
    val r = rememberRuns(); Probe.hit("1-StableNew")
    ProbeRow("① StableBadge(StableStyle(…))", "全 val 的 data class，每次 new · ${style.label}", r.n)
}

@Composable
fun UnstableBadge(style: UnstableStyle) {
    val r = rememberRuns(); Probe.hit("2-UnstableNew")
    ProbeRow("② UnstableBadge(UnstableStyle(…))", "含一个 var，每次 new · ${style.label}", r.n)
}

@Composable
fun RememberedBadge(style: UnstableStyle) {
    val r = rememberRuns(); Probe.hit("3-UnstableRemembered")
    ProbeRow("③ RememberedBadge(kept)", "同一个 Unstable 实例（remember） · ${style.label}", r.n)
}

@Composable
fun TagsFromListOf(tags: List<String>) {
    val r = rememberRuns(); Probe.hit("4-listOf")
    ProbeRow("④ Tags(listOf(…))", "List 参数 · listOf 字面量 · ${tags.size} 项", r.n)
}

@Composable
fun TagsFromFilter(tags: List<String>) {
    val r = rememberRuns(); Probe.hit("5-filter")
    ProbeRow("⑤ Tags(all.filter { … })", "List 参数 · 每次 filter 出新 List · ${tags.size} 项", r.n)
}

@Composable
fun IncrementButton(onClick: () -> Unit) {
    val r = rememberRuns(); Probe.hit("6-lambdaStableCapture")
    Column(horizontalAlignment = Alignment.End) {
        Pill("+1", Palette.keep, onClick, filled = true)
        T("⑥ { count++ } ×${r.n}", 11, if (r.n > 1) Palette.gone else Palette.keep, mono = true)
    }
}

@Composable
fun LogButton(onClick: () -> Unit) {
    val r = rememberRuns(); Probe.hit("7-lambdaUnstableCapture")
    Box(Modifier.clickable(onClick = onClick)) {
        ProbeRow("⑦ LogButton({ history.add(…) })", "lambda 捕获了 MutableList", r.n)
    }
}

@Composable
fun MutatedBadge(style: UnstableStyle) {
    val r = rememberRuns(); Probe.hit("8-mutatedInPlace")
    ProbeRow("⑧ MutatedBadge(style)  tint=${style.tint}", "同一实例，style.tint = n 原地改", r.n)
}
