package com.fish.web

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.State
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

/* Case 2: the same animated progress bar, read in the composition vs read in the draw phase. */

@Composable
fun ReadEmbed() {
    val resets = Bus.resets.intValue
    key(resets) {
        Row(Modifier.fillMaxSize().background(P.bg).padding(18.dp)) {
            Box(Modifier.weight(1f).fillMaxHeight()) { ScreenReadInBody() }
            Spacer(Modifier.width(18.dp))
            Box(Modifier.weight(1f).fillMaxHeight()) { ScreenReadInDraw() }
        }
    }
}

@Composable
private fun rememberProgress(): State<Float> =
    rememberInfiniteTransition().animateFloat(0f, 1f, infiniteRepeatable(tween(1400, easing = LinearEasing), RepeatMode.Reverse))

@Composable
private fun ScreenReadInBody() {
    val runs = rememberRuns()
    val progress by rememberProgress()
    val p = progress                       // read during composition
    Panel("val p = progress", runs.n, P.gone) { Bar(p, P.gone) }
}

@Composable
private fun ScreenReadInDraw() {
    val runs = rememberRuns()
    val progress = rememberProgress()      // not read here
    Panel("{ progress.value }", runs.n, P.keep) { BarDeferred({ progress.value }, P.keep) }
}

@Composable
private fun Panel(code: String, n: Int, color: Color, bar: @Composable () -> Unit) {
    Column(Modifier.fillMaxSize().background(P.paper, RoundedCornerShape(16.dp)).padding(18.dp)) {
        T(code, 18, color, FontWeight.Bold, mono = true)
        Spacer(Modifier.height(18.dp))
        bar()
        Spacer(Modifier.weight(1f))
        T("Screen", 16, P.ink2)
        T("×$n", 54, if (n > 1) P.gone else P.keep, FontWeight.Bold, mono = true)
    }
}

@Composable
private fun Bar(p: Float, color: Color) {
    Box(Modifier.fillMaxWidth().height(26.dp).clip(RoundedCornerShape(13.dp)).background(P.line)) {
        Box(Modifier.fillMaxWidth(p.coerceIn(0.001f, 1f)).height(26.dp).background(color))
    }
}

@Composable
private fun BarDeferred(p: () -> Float, color: Color) {
    Box(
        Modifier.fillMaxWidth().height(26.dp).clip(RoundedCornerShape(13.dp)).background(P.line)
            .drawBehind { drawRect(color, size = Size(size.width * p(), size.height)) },
    )
}
