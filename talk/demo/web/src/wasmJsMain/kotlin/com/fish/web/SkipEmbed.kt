package com.fish.web

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

/*
 * The same counter as the Android SkipLab, compiled twice:
 *   :web         → default compiler (Strong Skipping ON)
 *   :webClassic  → -P ...:featureFlag=-StrongSkipping (the pre Kotlin 2.0.20 world)
 * Only SkipEmbed reads `count`; the eight children are re-executed or skipped purely by
 * comparing their parameters.
 */

/** All `val` → inferred Stable → compared with equals(). */
data class StableStyle(val label: String, val tint: Long)

/** One `var` → inferred Unstable → compared with === under strong skipping. */
data class UnstableStyle(val label: String, var tint: Long)

private val allTags = listOf("kotlin", "", "compose")

@Composable
fun SkipEmbed() {
    val resets = Bus.resets.intValue
    key(resets) { SkipCounter() }
}

@Composable
fun SkipCounter() {
    val runs = rememberRuns()
    val count = remember { mutableIntStateOf(0) }
    val n = count.intValue                          // the only read of `count`
    val history = remember { mutableListOf<Int>() } // unstable capture for ⑦
    DeckClicks(onClick = { count.intValue += 1 })

    Column(Modifier.fillMaxSize().background(P.bg).padding(horizontal = 18.dp, vertical = 14.dp)) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                T("Strong Skipping $STRONG_SKIPPING", 15, if (STRONG_SKIPPING == "ON") P.keep else P.ink2, FontWeight.Bold)
                T("count = $n", 30, P.ink, FontWeight.Bold, mono = true)
                T("Counter  ×${runs.n}", 14, P.upd, mono = true)
            }
            IncrementButton(onClick = { count.intValue += 1 })   // ⑥
        }
        Spacer(Modifier.padding(4.dp))
        Badge(StableStyle("badge", 0xFF3B82F6))                // ①
        Badge2(UnstableStyle("badge", 0xFF3B82F6))             // ②
        val kept = remember { UnstableStyle("badge", 0xFF3B82F6) }
        Badge3(kept)                                           // ③
        Tags(listOf("kotlin", "compose"))                      // ④
        Tags5(allTags.filter { it.isNotEmpty() })              // ⑤
        LogButton(onClick = { history.add(count.intValue) })   // ⑦
        val style = remember { UnstableStyle("mutated", 0) }
        style.tint = n.toLong()
        Mutated(style)                                         // ⑧
    }
}

@Composable
private fun DeckClicks(onClick: () -> Unit) {
    val clicks = Bus.clicks.intValue
    LaunchedEffect(clicks) { if (clicks > 0) onClick() }
}

@Composable
// `uses` only exists so that each probe really reads its parameter: unused parameters are left out
// of the skip check entirely (the compiler's usedParams), which would hide the effect.
private fun ProbeRow(i: Int, code: String, n: Int, color: Color = P.a1, extra: String = "", uses: Any? = null) {
    Row(
        Modifier.fillMaxWidth().flashOn(n).padding(vertical = 5.dp, horizontal = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Dot("$i", color)
        Spacer(Modifier.width(10.dp))
        T(code, 16, P.ink, mono = true, modifier = Modifier.weight(1f))
        if (extra.isNotEmpty()) { T(extra, 15, P.gone, FontWeight.Bold, mono = true); Spacer(Modifier.width(10.dp)) }
        Count(n, n > 1)
    }
}

@Composable fun Badge(style: StableStyle) { val r = rememberRuns(); ProbeRow(1, "Badge(StableStyle(…))", r.n, P.keep, uses = style.label) }
@Composable fun Badge2(style: UnstableStyle) { val r = rememberRuns(); ProbeRow(2, "Badge(UnstableStyle(…))", r.n, P.gone, uses = style.label) }
@Composable fun Badge3(style: UnstableStyle) { val r = rememberRuns(); ProbeRow(3, "Badge(kept)", r.n, P.gone, uses = style.label) }
@Composable fun Tags(tags: List<String>) { val r = rememberRuns(); ProbeRow(4, "Tags(listOf(…))", r.n, P.a2, uses = tags.size) }
@Composable fun Tags5(tags: List<String>) { val r = rememberRuns(); ProbeRow(5, "Tags(all.filter { … })", r.n, P.a2, uses = tags.size) }
@Composable fun LogButton(onClick: () -> Unit) {
    val r = rememberRuns()
    Box(Modifier.clickable(onClick = onClick)) { ProbeRow(7, "Log({ history.add(…) })", r.n, P.upd, uses = onClick) }
}
@Composable fun Mutated(style: UnstableStyle) {
    val r = rememberRuns()
    ProbeRow(8, "Badge(style)  // tint = n", r.n, P.gone, extra = "tint=${style.tint}")
}

@Composable
fun IncrementButton(onClick: () -> Unit) {
    val r = rememberRuns()
    Column(horizontalAlignment = Alignment.End) {
        Box(
            Modifier.background(P.keep, RoundedCornerShape(12.dp)).clickable(onClick = onClick)
                .padding(horizontal = 26.dp, vertical = 10.dp),
        ) { T("+1", 22, Color.White, FontWeight.Bold) }
        Spacer(Modifier.padding(2.dp))
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.End) {
            Dot("6", P.upd); Spacer(Modifier.width(6.dp)); T("{ count++ }", 13, P.ink2, mono = true)
            Spacer(Modifier.width(6.dp)); Count(r.n, r.n > 1)
        }
    }
}
