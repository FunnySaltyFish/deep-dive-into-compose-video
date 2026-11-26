package com.fish.cmpdemo

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay

/*
 * Lab 4 · SlotTable：GapBuffer vs LinkBuffer
 * 600 keyed rows in a plain Column (no lazy layout: every row really lives in the SlotTable).
 * Structural edits — move / reverse / remove — are where the two implementations differ.
 * The implementation is chosen once per process (ComposeRuntimeFlags / R8 rule), see MainActivity.
 */

private const val ROWS = 600

private val ops: List<Pair<String, (List<Int>) -> List<Int>>> = listOf(
    "末尾移到开头" to { l -> listOf(l.last()) + l.dropLast(1) },
    "反转" to { l -> l.reversed() },
    "删前 100 / 加回" to { l -> if (l.first() == 0) l.drop(100) else (0 until 100).toList() + l },
    "只改文字" to { l -> salt.intValue++; l },   // control: no structural change
)

private val salt = androidx.compose.runtime.mutableIntStateOf(0)

@Composable
fun SlotLab() {
    var ids by remember { mutableStateOf((0 until ROWS).toList()) }
    var result by remember { mutableStateOf("") }

    suspend fun bench(): String {
        val lines = mutableListOf<String>()
        for ((name, op) in ops) {
            repeat(10) { ids = op(ids); withFrameNanos { } }   // warm-up
            FrameStats.start()
            repeat(40) { ids = op(ids); withFrameNanos { } }
            delay(300)
            val s = FrameStats.stop()
            val line = "SLOT[${DemoArgs.buildLabel}|${DemoArgs.slotTable}] $name: " +
                (s?.let { "frame median=${"%.2f".fmt(it.medianMs)}ms p90=${"%.2f".fmt(it.p90Ms)}ms anim(median)=${"%.2f".fmt(it.animMedianMs)}ms" } ?: "n/a")
            talkLog(line); lines += line
        }
        return lines.joinToString("\n")
    }

    var benchRequested by remember { mutableStateOf(DemoArgs.auto) }
    if (benchRequested) LaunchedEffect(Unit) {
        delay(1000)
        result = bench()
        benchRequested = false
    }

    Column(Modifier.padding(horizontal = 16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        LabHeader("④ SlotTable：${DemoArgs.slotTable}", "$ROWS 个带 key 的行 · 结构性修改的代价")
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            ops.forEach { (name, op) -> Pill(name, Palette.a1, { ids = op(ids) }) }
            Pill("跑基准", Palette.upd, { benchRequested = true }, filled = true)
        }
        if (result.isNotEmpty()) T(result, 11, Palette.upd, mono = true)
        Column(Modifier.verticalScroll(rememberScrollState())) {
            for (id in ids) key(id) { SlotRow(id, salt.intValue) }
        }
    }
}

@Composable
private fun SlotRow(id: Int, salt: Int) {
    val label = remember { "row #$id" }
    val hash = remember(id) { (id * 2654435761L).toString(16).takeLast(6) }
    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        T(label, 12, Palette.ink2, mono = true)
        T(hash, 12, Palette.ink3, mono = true)
        T("$salt", 12, Palette.ink3, mono = true)
    }
}
