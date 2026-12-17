// UNTESTED on a device (compiled against the Android 16 classes only, see README-ANDROID.md section 13)
// The call's foreground service, of type microphone: while it runs Android keeps Studyboard's process and its microphone going with
// the screen off or another app in front, and shows the call's notification (CallNotification.kt). It holds nothing itself: the call
// lives in CallEngine, and this only keeps the process in the foreground. Started by StudyboardCallPlugin.open() while the app is on
// screen (Android 14+ only lets a microphone service start then) and after the mic permission is granted; stopped by close().
// Play Console needs the foreground-service declaration for it (microphone, with a short video of a call): README-ANDROID.md 13.
package com.studyboardapp.studyboard.call

import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat

class CallService : Service() {
    companion object {
        @Volatile var running = false
            private set

        /** False when Android refused to start it (the app wasn't in front, or no mic permission). */
        fun start(ctx: Context): Boolean = try {
            ContextCompat.startForegroundService(ctx, Intent(ctx, CallService::class.java))
            true
        } catch (e: Exception) { false }

        fun stop(ctx: Context) {
            try { ctx.stopService(Intent(ctx, CallService::class.java)) } catch (e: Exception) { }
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        try {
            val type = if (Build.VERSION.SDK_INT >= 30) ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE else 0
            ServiceCompat.startForeground(this, CallNotification.ID, CallNotification.build(this), type)
            running = true
        } catch (e: Exception) {
            // Android 14+: not allowed now (no mic permission, or the app was in the background). The call can't stay up with the
            // screen off, so it ends rather than going silent later
            running = false
            CallEngine.press(applicationContext, "leave")
            stopSelf()
            return START_NOT_STICKY
        }
        // a call isn't restarted after the system kills the process: the connection is gone with it
        return START_NOT_STICKY
    }

    override fun onDestroy() {
        running = false
        CallNotification.cancel(this)
        super.onDestroy()
    }

    // the app swiped away from Recents: the call ends with it, as in other calling apps
    override fun onTaskRemoved(rootIntent: Intent?) {
        CallEngine.press(applicationContext, "leave")
        super.onTaskRemoved(rootIntent)
    }
}
