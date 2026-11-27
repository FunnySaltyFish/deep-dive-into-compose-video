package com.fish.web

import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import androidx.compose.ui.window.ComposeViewport

/*
 * Slide embeds. Each page of the deck loads this app in an <iframe> with ?e=<embed>&z=<zoom>.
 * The deck drives the demos with postMessage("click" | "reset" | ...), so the presenter can
 * step through them with the keyboard; the audience-facing UI stays clickable as well.
 *
 * No CJK text here on purpose: the default web font has no CJK glyphs, so the Chinese captions
 * live in the slide around the embed.
 */

private fun param(name: String): String = js("new URLSearchParams(window.location.search).get(name) || ''")
private fun listen(cb: (String) -> Unit): Unit = js("window.addEventListener('message', function (e) { cb(String(e.data)); })")
internal fun nowMs(): Double = js("performance.now()")

/** Commands from the deck. Each embed reads the counters it cares about. */
object Bus {
    val clicks = mutableIntStateOf(0)
    val resets = mutableIntStateOf(0)
    val mode = mutableIntStateOf(0)
}

@OptIn(ExperimentalComposeUiApi::class)
fun main() {
    listen { msg ->
        when {
            msg == "click" -> Bus.clicks.intValue++
            msg == "reset" -> Bus.resets.intValue++
            msg.startsWith("mode:") -> Bus.mode.intValue = msg.removePrefix("mode:").toIntOrNull() ?: 0
        }
    }
    val zoom = param("z").toFloatOrNull() ?: 1f
    val embed = param("e")
    ComposeViewport("root") {
        val d = LocalDensity.current
        CompositionLocalProvider(LocalDensity provides Density(d.density * zoom, d.fontScale)) {
            Embed(embed)
        }
    }
}

@Composable
private fun Embed(name: String) = when (name) {
    "skip" -> SkipEmbed()
    "read" -> ReadEmbed()
    "mod" -> ModEmbed()
    else -> CounterEmbed()
}
