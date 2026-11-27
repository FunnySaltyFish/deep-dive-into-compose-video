package com.fish.cmpdemo

import android.content.pm.ApplicationInfo
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.ComposeRuntimeFlags
import androidx.compose.runtime.ExperimentalComposeApi

/**
 * adb shell am start -S -n com.fish.cmpdemo/.MainActivity --es lab skip|read|case|slot --ez auto true
 *   [--es variant Raw|UiModel (case) / body|draw (read)]
 * Debug builds only: --ez linkbuffer true  (in R8 builds use the linkRelease variant instead)
 */
class MainActivity : ComponentActivity() {
    @OptIn(ExperimentalComposeApi::class)
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        // adb-driven benchmarks: keep drawing even when the phone is locked (frames are what we measure).
        if (android.os.Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true) }
        window.addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        // Must happen before the first setContent and never change afterwards.
        if (intent.getBooleanExtra("linkbuffer", false)) {
            ComposeRuntimeFlags.isLinkBufferComposerEnabled = true   // no-op in R8 builds
        }
        val debuggable = applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0
        DemoArgs.lab = intent.getStringExtra("lab") ?: "skip"
        DemoArgs.auto = intent.getBooleanExtra("auto", false)
        DemoArgs.variant = intent.getStringExtra("variant")
        DemoArgs.buildLabel = if (debuggable) "debug" else "release+R8"
        DemoArgs.slotTable = if (ComposeRuntimeFlags.isLinkBufferComposerEnabled) "LinkBuffer" else "GapBuffer"
        FrameStats.activity = this

        setContent { App() }
    }
}
