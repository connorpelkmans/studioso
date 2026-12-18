// UNTESTED on a device (compiled against the Android 16 and WebRTC classes only, see README-ANDROID.md section 13)
// Android's StudyboardCall: the same JS name and methods as the iPhone's plugin (ios-wrapper/native/Call/StudyboardCallPlugin.swift),
// so the page's call code (src/js/98-calls.js, through window.StudyboardNative.call, native-bridge.js section 14) is the same on both.
// The page keeps all of the Cloudflare Realtime negotiation; this stands in for the browser's RTCPeerConnection (CallEngine.kt), with
// a foreground service of type microphone (CallService.kt) and the call's notification (CallNotification.kt). Every method rejects on
// failure; the bridge turns that into false / null.
//   available()                       {value}
//   open({iceServers, title})         {value}   asks for the mic first; false when refused
//   addMic()                          {value}
//   createOffer() / createAnswer()    {type, sdp}
//   setLocal({type, sdp}) / setRemote({type, sdp})  {value}
//   micMid()                          {mid}     "" until negotiated
//   mute({on})                        {value}
//   volume({mid, v})                  {value}   v 0..1
//   levels()                          {me, mids: {mid: level}}   0..1
//   notes({on})                       {value}
//   status({title, sub, muted, talking, count})  {value}   true while the call's notification shows
//   close()                           {value}
//   event "event": {type: "state", state} | {type: "action", action} | {type: "chunk", b64, mime, at, ms} | {type: "interrupted"} | {type: "resumed"}
package com.studyboardapp.studyboard.call

import android.Manifest
import android.os.Build
import com.getcapacitor.JSObject
import com.getcapacitor.PermissionState
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import org.json.JSONArray
import org.webrtc.PeerConnection

@CapacitorPlugin(
    name = "StudyboardCall",
    permissions = [
        Permission(alias = "microphone", strings = [Manifest.permission.RECORD_AUDIO]),
        // the call's notification (Android 13+); the call works without it, the notification is then only in the task manager
        Permission(alias = "notifications", strings = [Manifest.permission.POST_NOTIFICATIONS])
    ]
)
class StudyboardCallPlugin : Plugin() {
    private val sdpTypes = setOf("offer", "answer")
    private val midRe = Regex("^[\\w-]{1,16}$")

    // the call's thread, with any failure answered as a rejection (so the page is never left waiting)
    private fun work(call: PluginCall, block: () -> Unit) = CallEngine.later { try { block() } catch (e: Throwable) { call.reject("error") } }

    override fun load() {
        CallEngine.onEvent = { o -> bridge?.executeOnMainThread { notifyListeners("event", JSObject(o.toString())) } }
    }

    override fun handleOnDestroy() {
        // the app's page is gone (the activity was destroyed): the call can't be driven any more, so it ends
        CallEngine.later { CallEngine.closeAll(context) }
        super.handleOnDestroy()
    }

    @PluginMethod
    fun available(call: PluginCall) {
        call.resolve(JSObject().put("value", true))
    }

    @PluginMethod
    fun open(call: PluginCall) {
        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            val aliases = if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED) arrayOf("microphone", "notifications") else arrayOf("microphone")
            requestPermissionForAliases(aliases, call, "afterPermission")
            return
        }
        start(call)
    }

    @PermissionCallback
    private fun afterPermission(call: PluginCall) {
        if (getPermissionState("microphone") != PermissionState.GRANTED) { call.resolve(JSObject().put("value", false)); return }
        start(call)
    }

    private fun start(call: PluginCall) {
        val servers = ArrayList<PeerConnection.IceServer>()
        val list = call.getArray("iceServers") ?: JSONArray()
        for (i in 0 until minOf(6, list.length())) {
            val o = list.optJSONObject(i) ?: continue
            val raw = o.opt("urls")
            val urls = (if (raw is JSONArray) (0 until raw.length()).map { raw.optString(it) } else listOf(raw as? String ?: ""))
                .filter { it.length < 512 && Regex("^(stun|turn|turns):\\S+$").matches(it) }.take(6)
            if (urls.isEmpty()) continue
            val b = PeerConnection.IceServer.builder(urls)
            o.optString("username", "").takeIf { it.isNotEmpty() }?.let { b.setUsername(it) }
            o.optString("credential", "").takeIf { it.isNotEmpty() }?.let { b.setPassword(it) }
            servers.add(b.createIceServer())
        }
        val title = (call.getString("title", "") ?: "").trim().take(80)
        val ctx = context
        work(call) {
            if (CallEngine.open(ctx, servers, title)) call.resolve(JSObject().put("value", true)) else call.reject("open")
        }
    }

    @PluginMethod
    fun addMic(call: PluginCall) {
        work(call) { if (CallEngine.addMic()) call.resolve(JSObject().put("value", true)) else call.reject("mic") }
    }

    @PluginMethod
    fun createOffer(call: PluginCall) = describe(call, true)

    @PluginMethod
    fun createAnswer(call: PluginCall) = describe(call, false)

    private fun describe(call: PluginCall, offer: Boolean) {
        work(call) {
            val sdp = CallEngine.describe(offer)
            if (sdp == null) call.reject(if (offer) "offer" else "answer")
            else call.resolve(JSObject().put("type", if (offer) "offer" else "answer").put("sdp", sdp))
        }
    }

    @PluginMethod
    fun setLocal(call: PluginCall) = apply(call, true)

    @PluginMethod
    fun setRemote(call: PluginCall) = apply(call, false)

    private fun apply(call: PluginCall, local: Boolean) {
        val type = call.getString("type") ?: ""
        val sdp = call.getString("sdp") ?: ""
        if (type !in sdpTypes || sdp.isEmpty() || sdp.length >= 200_000) { call.reject("invalid"); return }
        work(call) { if (CallEngine.apply(local, type, sdp)) call.resolve(JSObject().put("value", true)) else call.reject(if (local) "local" else "remote") }
    }

    @PluginMethod
    fun micMid(call: PluginCall) {
        work(call) { call.resolve(JSObject().put("mid", CallEngine.micMid())) }
    }

    @PluginMethod
    fun mute(call: PluginCall) {
        val on = call.getBoolean("on", true) ?: true
        work(call) { CallEngine.setMuted(on); call.resolve(JSObject().put("value", true)) }
    }

    @PluginMethod
    fun volume(call: PluginCall) {
        val mid = call.getString("mid") ?: ""
        val v = call.getDouble("v") ?: 1.0
        if (!midRe.matches(mid) || v.isNaN()) { call.reject("invalid"); return }
        work(call) { if (CallEngine.volume(mid, v.coerceIn(0.0, 1.0))) call.resolve(JSObject().put("value", true)) else call.reject("none") }
    }

    @PluginMethod
    fun levels(call: PluginCall) {
        work(call) {
            val r = CallEngine.levels()
            if (r == null) { call.reject("closed"); return@work }
            val mids = JSObject()
            for ((k, v) in r.second) mids.put(k, v)
            call.resolve(JSObject().put("me", r.first).put("mids", mids))
        }
    }

    @PluginMethod
    fun notes(call: PluginCall) {
        val on = call.getBoolean("on", false) ?: false
        val ctx = context
        work(call) { call.resolve(JSObject().put("value", CallEngine.notes(ctx, on))) }
    }

    @PluginMethod
    fun status(call: PluginCall) {
        fun text(k: String) = (call.getString(k, "") ?: "").trim().take(80)
        val title = text("title"); val sub = text("sub"); val talking = text("talking")
        val count = (call.getDouble("count") ?: 1.0).let { if (it.isNaN()) 1 else it.toInt().coerceIn(0, 500) }
        val muted = call.getBoolean("muted")
        val ctx = context
        work(call) {
            if (!CallEngine.isOpen) { call.resolve(JSObject().put("value", false)); return@work }
            // the page's muted is the truth: the mic follows it, so the notification never says Muted while the mic is on
            if (muted != null) CallEngine.setMuted(muted)
            val s = CallNotification.state
            CallNotification.update(ctx, s.copy(title = title, sub = sub, talking = talking, count = count, muted = muted ?: s.muted))
            call.resolve(JSObject().put("value", CallService.running))
        }
    }

    @PluginMethod
    fun close(call: PluginCall) {
        val ctx = context
        work(call) { CallEngine.closeAll(ctx); call.resolve(JSObject().put("value", true)) }
    }
}
