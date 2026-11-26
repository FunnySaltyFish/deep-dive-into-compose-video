package com.fish.cmpdemo

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember

/**
 * Counts how many times the *calling composable's body* ran. Deliberately NOT a State:
 * reading it never subscribes anybody, so it can't cause recompositions by itself.
 */
class Runs {
    var n = 0
}

@Composable
fun rememberRuns(): Runs = remember { Runs() }.also { it.n++ }

/** Global, name-keyed tallies so results can also be dumped to logcat. */
object Probe {
    val counts = linkedMapOf<String, Int>()
    fun hit(name: String): Int {
        val v = (counts[name] ?: 0) + 1
        counts[name] = v
        return v
    }
    fun reset() = counts.clear()
    fun dump(prefix: String) =
        talkLog(prefix + counts.entries.joinToString("  ") { "${it.key}=${it.value}" })
}
