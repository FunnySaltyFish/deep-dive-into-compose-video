package com.fish.cmpdemo

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.fish.model.Message
import com.fish.model.MessageRepository
import kotlinx.coroutines.delay

/*
 * Lab 3 · 实战案例：消息列表一刷新，整屏都在重组
 *
 * The repository hands out NEW Message objects on every refresh; only one message actually changes.
 * Message lives in :model, compiled without the Compose compiler → inferred Unstable →
 * strong skipping compares it with === → every visible row re-runs.
 *
 * Fixes shown here:
 *   A. map to an @Immutable UI model    → compared with equals() → only the changed row re-runs
 *   B. (build-time) stability_config.conf lists com.fish.model.* → same effect, no mapping
 */

@Immutable
data class MessageUi(val id: Long, val author: String, val text: String, val time: String, val read: Boolean)

fun Message.toUi() = MessageUi(id, author, text, formatTime(sentAtMinutes), read)

private fun formatTime(m: Int) = "${(m / 60) % 24}".padStart(2, '0') + ":" + "${m % 60}".padStart(2, '0')

enum class CaseVariant(val label: String) { Raw("直接传 Message"), UiModel("映射成 @Immutable UI 模型") }

/** Row executions since the last refresh, written by rows during composition. */
private object RowTally { var n = 0 }

@Composable
fun CaseLab() {
    var variant by remember { mutableStateOf(CaseVariant.entries.firstOrNull { it.name == DemoArgs.variant } ?: CaseVariant.Raw) }
    var running by remember { mutableStateOf(true) }
    val version = remember { mutableIntStateOf(0) }
    var lastRows by remember { mutableIntStateOf(0) }
    var bench by remember { mutableStateOf("") }

    // "server push": a fresh list every 600 ms
    LaunchedEffect(running) {
        while (running) {
            delay(600)
            RowTally.n = 0
            version.intValue++
            withFrameNanos { }          // let that refresh compose…
            lastRows = RowTally.n       // …then publish how many rows re-ran
        }
    }

    if (DemoArgs.auto) LaunchedEffect(Unit) {
        running = false
        val lines = mutableListOf<String>()
        for (v in CaseVariant.entries) {
            variant = v
            delay(800)
            var rows = 0
            FrameStats.start()
            repeat(240) {                       // one refresh per frame
                RowTally.n = 0
                version.intValue++
                withFrameNanos { }
                rows += RowTally.n
            }
            delay(300)
            val s = FrameStats.stop()
            val line = "CASE[${DemoArgs.buildLabel}] ${v.name}: rows/refresh=${"%.1f".fmt(rows / 240.0)} " +
                (s?.let { "frame median=${"%.2f".fmt(it.medianMs)}ms p90=${"%.2f".fmt(it.p90Ms)}ms anim(median)=${"%.2f".fmt(it.animMedianMs)}ms (${it.frames} frames)" } ?: "")
            talkLog(line); lines += line
        }
        bench = lines.joinToString("\n")
    }

    Column(Modifier.padding(horizontal = 16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        LabHeader("③ 实战：列表一刷新就全量重组", "仓库每次返回新对象 · 每次只有 1 条消息真正变化")
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            CaseVariant.entries.forEach { v ->
                Pill(v.label, if (v == CaseVariant.Raw) Palette.gone else Palette.keep, { variant = v }, filled = variant == v)
            }
        }
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            T("刷新 #${version.intValue}", 14, Palette.ink2, mono = true)
            T("上次刷新重组了 $lastRows 行", 16, if (lastRows > 1) Palette.gone else Palette.keep, FontWeight.Bold)
            Pill(if (running) "暂停" else "继续", Palette.ink2, { running = !running })
        }
        if (bench.isNotEmpty()) T(bench, 11, Palette.upd, mono = true)
        MessageList(variant, version.intValue)
    }
}

@Composable
private fun MessageList(variant: CaseVariant, version: Int) {
    val messages = remember(version) { MessageRepository.load(version) }
    when (variant) {
        CaseVariant.Raw -> LazyColumn(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            items(messages, key = { it.id }) { MessageRow(it) }
        }
        CaseVariant.UiModel -> {
            val ui = remember(messages) { messages.map { it.toUi() } }   // still new objects every time!
            LazyColumn(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                items(ui, key = { it.id }) { MessageRowUi(it) }
            }
        }
    }
}

@Composable
fun MessageRow(message: Message) {
    val r = rememberRuns(); RowTally.n++
    RowContent(message.author, message.text, formatTime(message.sentAtMinutes), message.read, r.n)
}

@Composable
fun MessageRowUi(message: MessageUi) {
    val r = rememberRuns(); RowTally.n++
    RowContent(message.author, message.text, message.time, message.read, r.n)
}

@Composable
private fun RowContent(author: String, text: String, time: String, read: Boolean, runs: Int) {
    Box {
        ProbeRow("$author · $time", text, runs)
        Box(
            Modifier.align(Alignment.TopStart).padding(start = 4.dp, top = 8.dp).size(8.dp)
                .background(if (read) Palette.line else Palette.a1, CircleShape),
        )
    }
}

internal fun String.fmt(v: Double): String {
    // tiny multiplatform "%.Nf"
    val digits = this.substringAfter('.').substringBefore('f').toInt()
    var p = 1.0; repeat(digits) { p *= 10 }
    val r = kotlin.math.round(v * p) / p
    val s = r.toString()
    val dot = s.indexOf('.')
    return if (dot < 0) s + "." + "0".repeat(digits) else s.padEnd(dot + 1 + digits, '0').take(dot + 1 + digits)
}
