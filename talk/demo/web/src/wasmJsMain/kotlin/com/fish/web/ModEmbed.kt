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
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.MutableIntState
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

/*
 * Deep dive 3: the same "highlight" modifier written two ways.
 * The parent reads `count`, so every +1 recomposes it and re-creates both modifier chains.
 */

object ModStats { var factory = 0; var created = 0; var updated = 0 }

/** Old style: a composed modifier. The factory runs inside the composition every time it is materialized. */
fun Modifier.highlightComposed(color: Color): Modifier = composed {
    ModStats.factory++
    val corner = remember { CornerRadius(24f) }
    drawBehind {
        drawRoundRect(color.copy(alpha = 0.16f), cornerRadius = corner)
        drawRoundRect(color, cornerRadius = corner, style = Stroke(5f))
    }
}

/** New style: an element (a cheap, comparable description) + a long-lived node. */
fun Modifier.highlightNode(color: Color): Modifier = this then HighlightElement(color)

private data class HighlightElement(val color: Color) : ModifierNodeElement<HighlightNode>() {
    override fun create() = HighlightNode(color).also { ModStats.created++ }
    override fun update(node: HighlightNode) {
        ModStats.updated++
        node.color = color
        node.invalidateDraw()
    }
}

private class HighlightNode(var color: Color) : Modifier.Node(), DrawModifierNode {
    override fun ContentDrawScope.draw() {
        drawRoundRect(color.copy(alpha = 0.16f), cornerRadius = CornerRadius(24f))
        drawRoundRect(color, cornerRadius = CornerRadius(24f), style = Stroke(5f))
        drawContent()
    }
}

@Composable
fun ModEmbed() {
    val resets = Bus.resets.intValue
    key(resets) {
        ModStats.factory = 0; ModStats.created = 0; ModStats.updated = 0
        ModCounter()
    }
}

@Composable
private fun ModCounter() {
    val count = remember { mutableIntStateOf(0) }
    val n = count.intValue // the parent reads count → it recomposes on every +1
    val frame = remember { mutableIntStateOf(0) }
    ModClicks(onClick = { count.intValue++ })
    // Stats are plain counters updated during composition/apply; refresh the readout one frame later.
    LaunchedEffect(n) { withFrameNanos { }; frame.intValue++ }

    Column(Modifier.fillMaxSize().background(P.bg).padding(18.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            T("count = $n", 28, P.ink, FontWeight.Bold, mono = true, modifier = Modifier.weight(1f))
            Box(
                Modifier.background(P.keep, RoundedCornerShape(12.dp)).clickable { count.intValue++ }
                    .padding(horizontal = 26.dp, vertical = 10.dp),
            ) { T("+1", 22, Color.White, FontWeight.Bold) }
        }
        Spacer(Modifier.height(16.dp))
        // Rows are inline: the Tile calls below belong to this (recomposing) scope.
        T("composed { }", 18, P.gone, FontWeight.Bold, mono = true)
        Spacer(Modifier.height(8.dp))
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(14.dp)) { lane.forEach { Tile(Modifier.weight(1f).highlightComposed(it)) } }
        Readout(frame, composed = true)
        Spacer(Modifier.height(18.dp))
        T("Modifier.Node", 18, P.keep, FontWeight.Bold, mono = true)
        Spacer(Modifier.height(8.dp))
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(14.dp)) { lane.forEach { Tile(Modifier.weight(1f).highlightNode(it)) } }
        Readout(frame, composed = false)
    }
}

private val lane = listOf(Color(0xFF0284C7), Color(0xFF7C3AED), Color(0xFFEA580C))

/** A child that takes the modifier as a parameter: can it be skipped? */
@Composable
private fun Tile(modifier: Modifier) {
    val r = rememberRuns()
    Box(modifier.height(88.dp), contentAlignment = Alignment.Center) {
        T("×${r.n}", 32, if (r.n > 1) P.gone else P.keep, FontWeight.Bold, mono = true)
    }
}

@Composable
private fun Readout(frame: MutableIntState, composed: Boolean) {
    frame.intValue // read the refresh tick here, so only the readout recomposes for it
    Spacer(Modifier.height(6.dp))
    val text = if (composed) "factory ran ×${ModStats.factory}" else "create ×${ModStats.created}   update ×${ModStats.updated}"
    Box(Modifier.fillMaxWidth().background(P.paper, RoundedCornerShape(10.dp)).padding(horizontal = 12.dp, vertical = 6.dp)) {
        T(text, 17, P.ink2, mono = true)
    }
}

@Composable
private fun ModClicks(onClick: () -> Unit) {
    val clicks = Bus.clicks.intValue
    LaunchedEffect(clicks) { if (clicks > 0) onClick() }
}
