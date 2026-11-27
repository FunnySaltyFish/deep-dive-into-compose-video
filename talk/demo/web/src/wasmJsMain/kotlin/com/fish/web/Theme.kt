package com.fish.web

import androidx.compose.animation.Animatable
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.CircleShape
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

/** Same palette as the slides (light theme). */
object P {
    val bg = Color(0xFFFFFFFF)
    val paper = Color(0xFFF6F4EF)
    val ink = Color(0xFF1B2230)
    val ink2 = Color(0xFF5B6576)
    val ink3 = Color(0xFF98A1B0)
    val line = Color(0xFFE3E6EC)
    val keep = Color(0xFF0D9488)
    val gone = Color(0xFFE11D48)
    val upd = Color(0xFFD97706)
    val a1 = Color(0xFF0284C7)
    val a2 = Color(0xFF7C3AED)
    val a3 = Color(0xFFEA580C)
}

@Composable
fun T(text: String, size: Int = 16, color: Color = P.ink, weight: FontWeight = FontWeight.Normal, mono: Boolean = false, modifier: Modifier = Modifier) {
    BasicText(text, modifier, style = TextStyle(color = color, fontSize = size.sp, fontWeight = weight, fontFamily = if (mono) FontFamily.Monospace else FontFamily.Default))
}

/** How many times the calling composable's body has executed. Not a State: reading it never invalidates. */
class Runs { var n = 0 }

@Composable
fun rememberRuns(): Runs = remember { Runs() }.also { it.n++ }

/** A row background that flashes when [n] grows (drawn in the draw phase, so it never recomposes anything). */
@Composable
fun Modifier.flashOn(n: Int, color: Color = P.gone): Modifier {
    val a = remember { Animatable(Color.Transparent) }
    LaunchedEffect(n) {
        if (n > 1) {
            a.snapTo(color.copy(alpha = 0.22f))
            a.animateTo(Color.Transparent, androidx.compose.animation.core.tween(900))
        }
    }
    return this.drawBehind { drawRect(a.value) }
}

@Composable
fun Dot(label: String, color: Color) {
    Box(Modifier.background(color, CircleShape).padding(horizontal = 9.dp, vertical = 3.dp), contentAlignment = Alignment.Center) {
        T(label, 14, Color.White, FontWeight.Bold)
    }
}

@Composable
fun Count(n: Int, hot: Boolean) {
    Box(Modifier.background(if (hot) P.gone else P.keep, RoundedCornerShape(8.dp)).padding(horizontal = 10.dp, vertical = 2.dp)) {
        T("×$n", 18, Color.White, FontWeight.Bold, mono = true)
    }
}
