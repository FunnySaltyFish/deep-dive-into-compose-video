package com.fish.cmpdemo

import platform.UIKit.UIDevice

class IOSPlatform: Platform {
    override val name: String = UIDevice.currentDevice.systemName() + " " + UIDevice.currentDevice.systemVersion
}

actual fun getPlatform(): Platform = IOSPlatform()
actual fun talkLog(message: String) = println("[ComposeTalk] $message")

actual object FrameStats {
    actual fun start() = Unit
    actual fun stop(): FrameSummary? = null
}
