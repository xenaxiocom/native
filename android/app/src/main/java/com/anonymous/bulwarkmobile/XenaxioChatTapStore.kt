package com.anonymous.bulwarkmobile

import android.content.Intent
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableMap

// xenaxio (step 151 C): a tapped Rooms notification of the Xenaxio platform. FCM puts the
// message's data (kind "xenaxio-chat", roomId, account) into the launch intent's extras when
// the system shows the notification. MainActivity fills this; JS drains it with
// BulwarkFcm.getInitialChatTap or the live "xenaxio:chatTap" event and opens the Rooms tab.
object XenaxioChatTapStore {
    @Volatile
    private var pending: ChatTap? = null

    fun consume(): ChatTap? {
        val value = pending
        pending = null
        return value
    }

    // The activity is exported: accept only what the platform writes. A Matrix room id
    // ("!opaque:server", or "!opaque" from room version 12 on) and a platform user id (a UUID).
    private val ROOM_PATTERN = Regex("^![A-Za-z0-9._=+/-]{1,255}(:[A-Za-z0-9.-]{1,255}(:[0-9]{1,5})?)?$")
    private val ACCOUNT_PATTERN = Regex("^[0-9a-fA-F-]{36}$")

    fun captureFromIntent(intent: Intent?): ChatTap? {
        if (intent == null) return null
        val extras = intent.extras ?: return null
        if (extras.getString("kind") != "xenaxio-chat") return null
        val roomId = extras.getString("roomId")?.takeIf { ROOM_PATTERN.matches(it) } ?: return null
        val account = extras.getString("account")?.takeIf { ACCOUNT_PATTERN.matches(it) }
        val tap = ChatTap(roomId, account)
        pending = tap
        // intent.extras is a copy: clear on the intent so a later lifecycle event doesn't replay it.
        intent.removeExtra("kind")
        intent.removeExtra("roomId")
        intent.removeExtra("account")
        return tap
    }

    data class ChatTap(val roomId: String, val account: String?) {
        fun toMap(): WritableMap = Arguments.createMap().apply {
            putString("kind", "xenaxio-chat")
            putString("roomId", roomId)
            if (account != null) putString("account", account)
        }
    }
}
