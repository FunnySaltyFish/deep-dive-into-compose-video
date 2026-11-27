package com.fish.cmpdemo

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.ContentDrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.node.DrawModifierNode
import androidx.compose.ui.node.ModifierNodeElement
import androidx.compose.ui.node.invalidateDraw
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay

/*
 * Lab 5 · 自定义 Modifier：composed { } vs Modifier.Node
 * The same "highlight" modifier, written three ways, on 200 rows. The parent recomposes every frame.
 *   skippable: rows get constant arguments → can they be skipped?
 *   all:       every row re-executes anyway → what does the modifier itself cost per recomposition?
 */

private const val MOD_ROWS = 200

object ModCounters { var factory = 0; var rowRuns = 0; var created = 0; var updated = 0 }

/** Unkeyed composed: no equals → a new, unequal element on every call. */
fun Modifier.highlightComposed(color: Color): Modifier = composed {
    ModCounters.factory++
    val corner = remember { CornerRadius(12f) }
    drawBehind {
        drawRoundRect(color.copy(alpha = 0.14f), cornerRadius = corner)
        drawRoundRect(color, cornerRadius = corner, style = Stroke(3f))
    }
}

/** Keyed composed: equals by (name, keys) → callers can skip, but the factory still runs when materialized. */
fun Modifier.highlightKeyed(color: Color): Modifier = composed("highlight", color) {
    ModCounters.factory++
    val corner = remember { CornerRadius(12f) }
    drawBehind {
        drawRoundRect(color.copy(alpha = 0.14f), cornerRadius = corner)
        drawRoundRect(color, cornerRadius = corner, style = Stroke(3f))
    }
}

/** Modifier.Node: a comparable element + a long-lived node. */
fun Modifier.highlightNode(color: Color): Modifier = this then HighlightElement(color)

private data class HighlightElement(val color: Color) : ModifierNodeElement<HighlightNode>() {
    override fun create() = HighlightNode(color).also { ModCounters.created++ }
    override fun update(node: HighlightNode) {
        ModCounters.updated++
        node.color = color
        node.invalidateDraw()
    }
}

private class HighlightNode(var color: Color) : Modifier.Node(), DrawModifierNode {
    override fun ContentDrawScope.draw() {
        drawRoundRect(color.copy(alpha = 0.14f), cornerRadius = CornerRadius(12f))
        drawRoundRect(color, cornerRadius = CornerRadius(12f), style = Stroke(3f))
        drawContent()
    }
}

private val modTick = mutableIntStateOf(0)
private val rowColors = listOf(Color(0xFF0284C7), Color(0xFF7C3AED), Color(0xFFEA580C), Color(0xFF0D9488))
private val variants = listOf("composed", "keyed", "node")

private fun Modifier.highlight(variant: String, color: Color) = when (variant) {
    "composed" -> highlightComposed(color)
    "keyed" -> highlightKeyed(color)
    else -> highlightNode(color)
}

@Composable
fun ModLab() {
    var variant by remember { mutableStateOf(DemoArgs.variant ?: "node") }
    var allRows by remember { mutableStateOf(false) }
    var result by remember { mutableStateOf("") }
    var benchRequested by remember { mutableStateOf(DemoArgs.auto) }

    suspend fun bench(): String {
        val lines = mutableListOf<String>()
        for (round in 1..2) for (all in listOf(false, true)) for (v in variants) {
            variant = v; allRows = all
            delay(400)
            repeat(20) { modTick.intValue++; withFrameNanos { } }   // warm-up
            val f0 = ModCounters.factory; val r0 = ModCounters.rowRuns; val u0 = ModCounters.updated
            FrameStats.start()
            repeat(120) { modTick.intValue++; withFrameNanos { } }
            delay(300)
            val s = FrameStats.stop()
            val per = { x: Int -> "%.1f".fmt(x / 120.0) }
            val line = "MOD[${DemoArgs.buildLabel}] r$round ${if (all) "all-rows" else "skippable"} $v: " +
                "rows/frame=${per(ModCounters.rowRuns - r0)} factory/frame=${per(ModCounters.factory - f0)} update/frame=${per(ModCounters.updated - u0)} " +
                (s?.let { "frame median=${"%.2f".fmt(it.medianMs)}ms p90=${"%.2f".fmt(it.p90Ms)}ms anim(median)=${"%.2f".fmt(it.animMedianMs)}ms" } ?: "")
            talkLog(line); lines += line
        }
        return lines.joinToString("\n")
    }

    if (benchRequested) LaunchedEffect(Unit) {
        delay(1000)
        result = bench()
        benchRequested = false
    }

    val t = modTick.intValue // the parent reads the tick → it recomposes on every frame of the benchmark
    Column(Modifier.padding(horizontal = 16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        LabHeader("⑤ 自定义 Modifier：$variant", "$MOD_ROWS 行 · 父组件每帧重组 · ${if (allRows) "每行都重组" else "行参数不变"}")
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            variants.forEach { v -> Pill(v, Palette.a1, { variant = v }, filled = v == variant) }
            Pill(if (allRows) "每行都重组" else "行可跳过", Palette.upd, { allRows = !allRows })
            Pill("tick", Palette.keep, { modTick.intValue++ })
            Pill("跑基准", Palette.upd, { benchRequested = true }, filled = true)
        }
        // Something visible changes every frame, so every tick produces a frame to measure.
        T("tick $t", 12, Palette.ink3, mono = true)
        if (result.isNotEmpty()) T(result, 10, Palette.upd, mono = true)
        Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            for (i in 0 until MOD_ROWS) key(i) {
                ModRow(i, if (allRows) t else 0, Modifier.highlight(variant, rowColors[i % rowColors.size]))
            }
        }
    }
}

@Composable
private fun ModRow(id: Int, tick: Int, modifier: Modifier) {
    ModCounters.rowRuns++
    Box(modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 6.dp)) {
        T("row #$id · $tick", 12, Palette.ink2, mono = true)
    }
}
