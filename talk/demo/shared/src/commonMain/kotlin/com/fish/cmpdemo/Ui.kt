package com.fish.cmpdemo

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** Same palette as the video and the slides. */
object Palette {
    val bg = Color(0xFF0B0F17)
    val card = Color(0xFF141B29)
    val line = Color(0xFF273246)
    val ink = Color(0xFFE6EDF7)
    val ink2 = Color(0xFF9AA7BD)
    val ink3 = Color(0xFF5B6780)
    val keep = Color(0xFF5EEAD4)   // skipped / kept
    val gone = Color(0xFFFB7185)   // recomposed
    val upd = Color(0xFFFBBF24)    // updated
    val new = Color(0xFF86EFAC)
    val a1 = Color(0xFF7DD3FC)
}

val Shape12 = RoundedCornerShape(12.dp)

fun ts(size: Int, color: Color = Palette.ink, weight: FontWeight = FontWeight.Normal, mono: Boolean = false) =
    TextStyle(
        color = color,
        fontSize = size.sp,
        fontWeight = weight,
        fontFamily = if (mono) FontFamily.Monospace else FontFamily.Default,
    )

@Composable
fun T(text: String, size: Int = 15, color: Color = Palette.ink, weight: FontWeight = FontWeight.Normal, mono: Boolean = false, modifier: Modifier = Modifier) {
    BasicText(text, modifier, style = ts(size, color, weight, mono))
}

@Composable
fun Pill(text: String, color: Color, onClick: () -> Unit, filled: Boolean = false) {
    Box(
        Modifier
            .background(if (filled) color else color.copy(alpha = .12f), Shape12)
            .border(1.5.dp, color, Shape12)
            .clickable(onClick = onClick)
            .padding(horizontal = 14.dp, vertical = 9.dp),
    ) { T(text, 14, if (filled) Palette.bg else color, FontWeight.SemiBold) }
}

/**
 * One probe row. [runs] = how many times the probed composable's body has executed.
 * When it goes up the row flashes red — a hand-made "recomposition highlighter".
 * The flash alpha is read only in the draw phase, so the flash itself never recomposes.
 */
@Composable
fun ProbeRow(label: String, detail: String, runs: Int, baseline: Int = 1) {
    val flash = remember { Animatable(0f) }
    LaunchedEffect(runs) {
        if (runs > baseline) {
            flash.snapTo(1f)
            flash.animateTo(0f, tween(700))
        }
    }
    val hot = runs > baseline
    Row(
        Modifier
            .fillMaxWidth()
            .padding(vertical = 4.dp)
            .drawBehind { drawRect(Palette.gone.copy(alpha = .35f * flash.value)) }
            .border(1.dp, Palette.line, Shape12)
            .padding(horizontal = 14.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            T(label, 15, Palette.ink, FontWeight.SemiBold, mono = true)
            T(detail, 12, Palette.ink2)
        }
        Spacer(Modifier.width(10.dp))
        Box(
            Modifier
                .background((if (hot) Palette.gone else Palette.keep).copy(alpha = .16f), Shape12)
                .padding(horizontal = 12.dp, vertical = 6.dp),
        ) { T("×$runs", 18, if (hot) Palette.gone else Palette.keep, FontWeight.Bold, mono = true) }
    }
}

@Composable
fun Section(title: String) {
    T(title, 12, Palette.ink3, FontWeight.SemiBold, modifier = Modifier.padding(top = 14.dp, bottom = 2.dp))
}

@Composable
fun LabHeader(title: String, subtitle: String) {
    Column(Modifier.padding(bottom = 6.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
        T(title, 22, Palette.ink, FontWeight.Bold)
        T(subtitle, 13, Palette.ink2)
    }
}
