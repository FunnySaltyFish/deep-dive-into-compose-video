package com.fish.cmpdemo

interface Platform {
    val name: String
}

expect fun getPlatform(): Platform

/** Logcat on Android (tag "ComposeTalk"), stdout elsewhere. */
expect fun talkLog(message: String)

/** Frame timing summary for a measured window. */
data class FrameSummary(val frames: Int, val medianMs: Double, val p90Ms: Double, val animMedianMs: Double)

/** Collects per-frame durations (Android: FrameMetrics). Returns null where unsupported. */
expect object FrameStats {
    fun start()
    fun stop(): FrameSummary?
}

/** Values injected by the launcher (adb intent extras on Android). */
object DemoArgs {
    var lab: String = "skip"
    var auto: Boolean = false
    var buildLabel: String = "debug"
    var slotTable: String = "GapBuffer"
    /** Initial variant for a lab (e.g. case: Raw/UiModel, read: body/draw). */
    var variant: String? = null
}
