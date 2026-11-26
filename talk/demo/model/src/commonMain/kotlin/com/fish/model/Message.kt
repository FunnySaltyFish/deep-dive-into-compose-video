package com.fish.model

/**
 * An ordinary, fully immutable data class — but this module is compiled WITHOUT the Compose
 * compiler, so Compose has no stability metadata for it and infers it as Unstable.
 */
data class Message(
    val id: Long,
    val author: String,
    val text: String,
    val sentAtMinutes: Int,
    val read: Boolean,
)

/** Simulates a repository / database that hands out freshly-built objects on every refresh. */
object MessageRepository {
    private val authors = listOf("Ada", "Ben", "Chen", "Dora", "Eli", "Fang", "Gus", "Hua")
    private val lines = listOf(
        "今晚的 Kotlin 大会直播几点开始？",
        "PR 我看过了，Modifier 顺序那里再确认一下",
        "重组次数降下来了，列表滑动顺多了",
        "这个 data class 在别的模块里，Compose 认为它不稳定",
        "strong skipping 默认开启之后，lambda 也会被自动 remember",
        "Layout Inspector 里那一列数字一直在涨",
        "release 包记得开 R8，再测一次",
        "SlotTable 是 gap buffer，LinkBuffer 还在实验",
    )

    /** Every call returns NEW Message objects. Only one message's `read` flag differs per version. */
    fun load(version: Int, size: Int = 60): List<Message> = List(size) { i ->
        Message(
            id = i.toLong(),
            author = authors[i % authors.size],
            text = lines[(i * 3) % lines.size],
            sentAtMinutes = 9 * 60 + i * 7,
            read = i < (version % size),
        )
    }
}
