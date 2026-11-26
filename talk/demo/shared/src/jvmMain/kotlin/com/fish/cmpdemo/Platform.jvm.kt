package com.fish.cmpdemo

class JVMPlatform: Platform {
    override val name: String = "Java ${System.getProperty("java.version")}"
}

actual fun getPlatform(): Platform = JVMPlatform()
actual fun talkLog(message: String) = println("[ComposeTalk] $message")

actual object FrameStats {
    actual fun start() = Unit
    actual fun stop(): FrameSummary? = null
}
