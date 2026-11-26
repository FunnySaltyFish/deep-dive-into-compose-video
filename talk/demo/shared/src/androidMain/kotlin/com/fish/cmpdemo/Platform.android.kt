package com.fish.cmpdemo

import android.app.Activity
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.view.FrameMetrics
import android.view.Window

class AndroidPlatform : Platform {
    override val name: String = "Android ${Build.VERSION.SDK_INT}"
}

actual fun getPlatform(): Platform = AndroidPlatform()

actual fun talkLog(message: String) {
    Log.i("ComposeTalk", message)
}

actual object FrameStats {
    /** Set by MainActivity. */
    var activity: Activity? = null

    private val total = ArrayList<Long>()
    private val anim = ArrayList<Long>()
    private var listener: Window.OnFrameMetricsAvailableListener? = null

    actual fun start() {
        val window = activity?.window ?: return
        synchronized(this) { total.clear(); anim.clear() }
        val l = Window.OnFrameMetricsAvailableListener { _, metrics, _ ->
            synchronized(this) {
                total += metrics.getMetric(FrameMetrics.TOTAL_DURATION)
                // Choreographer animation callbacks: this is where Compose recomposes + applies.
                anim += metrics.getMetric(FrameMetrics.ANIMATION_DURATION)
            }
        }
        listener = l
        window.addOnFrameMetricsAvailableListener(l, Handler(Looper.getMainLooper()))
    }

    actual fun stop(): FrameSummary? {
        val window = activity?.window ?: return null
        listener?.let { window.removeOnFrameMetricsAvailableListener(it) }
        listener = null
        synchronized(this) {
            if (total.isEmpty()) return null
            val t = total.sorted()
            val a = anim.sorted()
            return FrameSummary(
                frames = t.size,
                medianMs = t[t.size / 2] / 1e6,
                p90Ms = t[t.size * 9 / 10] / 1e6,
                animMedianMs = a[a.size / 2] / 1e6,
            )
        }
    }
}
