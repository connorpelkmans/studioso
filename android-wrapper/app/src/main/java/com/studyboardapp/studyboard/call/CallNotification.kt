// UNTESTED on a device or watch (compiled against the Android 16 and WebRTC classes only, see README-ANDROID.md section 13)
// The group call as an ongoing notification: the group's name, who is talking, the call's running time (the notification's own
// Chronometer, so it ticks with the app closed), and Mute / Unmute and Leave. On Android 12+ it's a CallStyle notification (the
// system's call look, with Leave as its red hang-up button), which Android allows because it belongs to the call's foreground
// service (CallService.kt); older Android gets the same content as a plain ongoing notification. On a Wear OS watch it's marked as
// an Ongoing Activity (androidx.wear:wear-ongoing), like the Focus notification (FocusNotification.kt).
package com.studyboardapp.studyboard.call

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.os.Build
import android.os.SystemClock
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.Person
import androidx.wear.ongoing.OngoingActivity
import androidx.wear.ongoing.Status
import com.studyboardapp.studyboard.R

object CallNotification {
    const val CHANNEL = "sb_call"
    const val ID = 4301
    const val ACTION = "com.studyboardapp.studyboard.call.ACTION"
    const val EXTRA_A = "a"

    /** What the notification shows; the page sets it through StudyboardNative.call.status (title, sub, muted, talking, count). */
    data class State(val title: String = "", val sub: String = "", val muted: Boolean = false, val talking: String = "", val count: Int = 1,
                     val startedAt: Long = System.currentTimeMillis())

    @Volatile var state = State()

    fun channel(ctx: Context) {
        if (Build.VERSION.SDK_INT < 26) return
        val nm = ctx.getSystemService(NotificationManager::class.java) ?: return
        if (nm.getNotificationChannel(CHANNEL) != null) return
        val ch = NotificationChannel(CHANNEL, ctx.getString(R.string.sbn_call_channel), NotificationManager.IMPORTANCE_LOW)
        ch.description = ctx.getString(R.string.sbn_call_channel_desc)
        ch.setShowBadge(false)
        nm.createNotificationChannel(ch)
    }

    private fun pending(ctx: Context, a: String): PendingIntent {
        val i = Intent(ctx, CallActionReceiver::class.java).setAction(ACTION).putExtra(EXTRA_A, a).setPackage(ctx.packageName)
        val code = when (a) { "mute" -> 4303; "unmute" -> 4304; else -> 4305 }
        return PendingIntent.getBroadcast(ctx, code, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    // a tap on the notification brings the app back as it was (the call's page is still there)
    private fun open(ctx: Context): PendingIntent? {
        val i = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName) ?: return null
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        return PendingIntent.getActivity(ctx, 4302, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    // "Sam is talking", else the page's own line, else how many are in the call
    fun line(s: State): String = when {
        s.talking.isNotEmpty() -> if (s.talking.contains(" and ") || s.talking.contains(",")) "${s.talking} are talking" else "${s.talking} is talking"
        s.sub.isNotEmpty() -> s.sub
        s.count <= 1 -> "Just you so far"
        else -> "${s.count} in the call"
    }

    fun build(ctx: Context, s: State = state): Notification {
        channel(ctx)
        val title = s.title.ifEmpty { "Group call" }
        val text = line(s) + if (s.muted) " · Muted" else ""
        val open = open(ctx)
        val leave = pending(ctx, "leave")
        val mute = NotificationCompat.Action.Builder(if (s.muted) R.drawable.ic_sbw_mic else R.drawable.ic_sbw_mic_off,
            if (s.muted) "Unmute" else "Mute", pending(ctx, if (s.muted) "unmute" else "mute")).build()
        val b = NotificationCompat.Builder(ctx, CHANNEL)
            .setSmallIcon(R.drawable.ic_sbw_notify)
            .setContentTitle(title)
            .setContentText(text)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setColor(Color.rgb(60, 199, 148))
            .setUsesChronometer(true).setWhen(s.startedAt).setShowWhen(true)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
        if (open != null) b.setContentIntent(open)
        // Android 12+: the system's call style (the person is the group, Leave is the hang-up button); NotificationCompat draws the
        // same buttons itself on older Android. Mute is an extra action next to it.
        var styled = false
        try {
            val group = Person.Builder().setName(title).setImportant(true).build()
            b.setStyle(NotificationCompat.CallStyle.forOngoingCall(group, leave))
            b.addAction(mute)
            styled = true
        } catch (e: Throwable) { /* below: a plain notification with the same buttons */ }
        if (!styled) {
            b.addAction(mute)
            b.addAction(NotificationCompat.Action.Builder(R.drawable.ic_sbw_call_end, "Leave", leave).build())
        }
        // Wear OS: an Ongoing Activity (the watch face's ongoing-activity icon and the recents list), with the call's running time
        if (Build.VERSION.SDK_INT >= 25) try {   // the library is API 25+ (overrideLibrary in the manifest); every Wear OS watch is
            val since = SystemClock.elapsedRealtime() - (System.currentTimeMillis() - s.startedAt)
            val st = Status.Builder().addTemplate("#time# · #what#").addPart("time", Status.StopwatchPart(since)).addPart("what", Status.TextPart(title)).build()
            val ob = OngoingActivity.Builder(ctx, ID, b).setStaticIcon(R.drawable.ic_sbw_notify).setStatus(st).setCategory(NotificationCompat.CATEGORY_CALL)
            if (open != null) ob.setTouchIntent(open)
            ob.build().apply(ctx)
        } catch (e: Throwable) { /* the notification still shows without it */ }
        return b.build()
    }

    /** Redraws the notification (only while the call's service runs: a CallStyle notification needs it). */
    fun update(ctx: Context, s: State) {
        state = s
        if (!CallService.running) return
        try { NotificationManagerCompat.from(ctx).notify(ID, build(ctx, s)) } catch (e: SecurityException) { /* notifications off: the call goes on */ }
    }

    fun cancel(ctx: Context) {
        NotificationManagerCompat.from(ctx).cancel(ID)
    }
}

/** Mute, Unmute and Leave pressed on the notification (or on a watch). Not exported: only this app's own PendingIntents reach it. */
class CallActionReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != CallNotification.ACTION) return
        val a = intent.getStringExtra(CallNotification.EXTRA_A) ?: return
        if (a in setOf("mute", "unmute", "leave")) CallEngine.press(context.applicationContext, a)
    }
}
