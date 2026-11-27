package com.fish.cmpdemo

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

private val labs = listOf("skip" to "跳过", "read" to "读取", "case" to "实战", "slot" to "SlotTable", "mod" to "Modifier")

@Composable
fun App() {
    var lab by remember { mutableStateOf(DemoArgs.lab) }
    Column(Modifier.fillMaxSize().background(Palette.bg).safeDrawingPadding()) {
        Row(
            Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 10.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            labs.forEach { (id, name) -> Pill(name, Palette.keep, { lab = id }, filled = lab == id) }
        }
        T(
            "Kotlin 2.4.21 · Compose 1.13.0 · ${DemoArgs.buildLabel} · ${DemoArgs.slotTable}",
            11, Palette.ink3, mono = true, modifier = Modifier.padding(horizontal = 16.dp),
        )
        Box(Modifier.weight(1f).padding(top = 8.dp)) {
            when (lab) {
                "skip" -> SkipLab()
                "read" -> ReadLab()
                "case" -> CaseLab()
                "slot" -> SlotLab()
                "mod" -> ModLab()
            }
        }
    }
}
