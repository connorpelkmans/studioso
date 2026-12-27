// UNTESTED on a device (compiled against the Android 16 and WebRTC classes only, see README-ANDROID.md section 13)
// The call itself on Android: one WebRTC peer connection (io.github.webrtc-sdk:android, org.webrtc), the microphone and the sound,
// owned here rather than by the web view, so the call keeps going with the screen off or another app in front (CallService.kt keeps
// the process in the foreground). The page (src/js/98-calls.js) keeps all of the Cloudflare Realtime negotiation and drives this
// through StudyboardCallPlugin, as it would drive the browser's RTCPeerConnection. Remote voices play by themselves through WebRTC's
// audio device module.
//
// Sound: MODE_IN_COMMUNICATION (echo cancelling, the call volume), on the loudspeaker unless a Bluetooth or wired headset is there,
// following headsets as they come and go. Audio focus: an incoming phone call or another app's call takes it, and the page hears
// "interrupted", then "resumed" when it comes back.
// Every change happens on one thread, in order (later); events go to the page through onEvent.
package com.studyboardapp.studyboard.call

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioDeviceCallback
import android.media.AudioDeviceInfo
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import org.json.JSONObject
import org.webrtc.AudioSource
import org.webrtc.AudioTrack
import org.webrtc.DataChannel
import org.webrtc.IceCandidate
import org.webrtc.MediaConstraints
import org.webrtc.MediaStream
import org.webrtc.PeerConnection
import org.webrtc.PeerConnectionFactory
import org.webrtc.RtpReceiver
import org.webrtc.RtpTransceiver
import org.webrtc.SdpObserver
import org.webrtc.SessionDescription
import org.webrtc.audio.JavaAudioDeviceModule
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

object CallEngine {
    /** What the page hears: {type: "state"|"action"|"chunk"|"interrupted"|"resumed", ...}. Set by StudyboardCallPlugin. */
    @Volatile var onEvent: ((JSONObject) -> Unit)? = null

    private val exec = Executors.newSingleThreadExecutor { r -> Thread(r, "sb-call") }
    private val main = Handler(Looper.getMainLooper())
    private var initialized = false
    private var app: Context? = null
    private var adm: JavaAudioDeviceModule? = null
    private var factory: PeerConnectionFactory? = null
    private var pc: PeerConnection? = null
    private var micSource: AudioSource? = null
    private var micTrack: AudioTrack? = null
    private var mic: RtpTransceiver? = null
    @Volatile private var notes: CallNotes? = null
    private var notesOn = false
    private var muted = false
    private var interrupted = false
    private var lastState = ""
    private var oldMode = AudioManager.MODE_NORMAL
    private var focus: AudioFocusRequest? = null
    private var devices: AudioDeviceCallback? = null

    val isOpen: Boolean get() = pc != null

    /** Runs on the call's thread. */
    fun later(block: () -> Unit) { exec.execute { try { block() } catch (e: Throwable) { } } }

    private fun emit(o: JSONObject) { onEvent?.invoke(o) }

    // MARK: the connection

    /** A fresh call: audio set up, the connection made with these STUN/TURN servers. False when WebRTC couldn't start. */
    fun open(ctx: Context, servers: List<PeerConnection.IceServer>, title: String): Boolean {
        closeAll(ctx)
        val c = ctx.applicationContext
        app = c
        if (!initialized) {
            PeerConnectionFactory.initialize(PeerConnectionFactory.InitializationOptions.builder(c).createInitializationOptions())
            initialized = true
        }
        val module = JavaAudioDeviceModule.builder(c)
            .setUseHardwareAcousticEchoCanceler(true)
            .setUseHardwareNoiseSuppressor(true)
            // the student's own mic, as WebRTC captured it: call notes are made from this (CallNotes.kt says why)
            .setSamplesReadyCallback { s -> notes?.feed(s.audioFormat, s.channelCount, s.sampleRate, s.data) }
            .createAudioDeviceModule()
        val f = PeerConnectionFactory.builder().setAudioDeviceModule(module).createPeerConnectionFactory()
        val cfg = PeerConnection.RTCConfiguration(servers).apply {
            sdpSemantics = PeerConnection.SdpSemantics.UNIFIED_PLAN
            bundlePolicy = PeerConnection.BundlePolicy.MAXBUNDLE
            rtcpMuxPolicy = PeerConnection.RtcpMuxPolicy.REQUIRE
            continualGatheringPolicy = PeerConnection.ContinualGatheringPolicy.GATHER_CONTINUALLY
        }
        val p = f.createPeerConnection(cfg, Observer)
        if (p == null) { f.dispose(); module.release(); return false }
        adm = module; factory = f; pc = p
        muted = false; interrupted = false; lastState = ""
        startAudio(c)
        CallNotification.state = CallNotification.State(title = title, startedAt = System.currentTimeMillis())
        if (!CallService.start(c)) { closeAll(c); return false }
        return true
    }

    fun addMic(): Boolean {
        val p = pc ?: return false
        val f = factory ?: return false
        if (mic != null) return true
        val source = f.createAudioSource(MediaConstraints())
        val track = f.createAudioTrack("sb-mic", source)
        track.setEnabled(!muted)
        val t = p.addTransceiver(track, RtpTransceiver.RtpTransceiverInit(RtpTransceiver.RtpTransceiverDirection.SEND_ONLY, listOf("sb"))) ?: run {
            source.dispose(); return false
        }
        micSource = source; micTrack = track; mic = t
        return true
    }

    fun micMid(): String = mic?.mid ?: ""

    /** createOffer / createAnswer: the description's SDP, or null. Waits (on the call's thread) for WebRTC to answer. */
    fun describe(offer: Boolean): String? {
        val p = pc ?: return null
        var out: String? = null
        val done = CountDownLatch(1)
        val obs = object : SdpObserver {
            override fun onCreateSuccess(d: SessionDescription?) { out = d?.description; done.countDown() }
            override fun onCreateFailure(e: String?) { done.countDown() }
            override fun onSetSuccess() {}
            override fun onSetFailure(e: String?) {}
        }
        if (offer) p.createOffer(obs, MediaConstraints()) else p.createAnswer(obs, MediaConstraints())
        done.await(10, TimeUnit.SECONDS)
        return out
    }

    /** setLocal / setRemote: true once WebRTC has taken it. */
    fun apply(local: Boolean, type: String, sdp: String): Boolean {
        val p = pc ?: return false
        val t = if (type == "offer") SessionDescription.Type.OFFER else SessionDescription.Type.ANSWER
        var ok = false
        val done = CountDownLatch(1)
        val obs = object : SdpObserver {
            override fun onCreateSuccess(d: SessionDescription?) {}
            override fun onCreateFailure(e: String?) {}
            override fun onSetSuccess() { ok = true; done.countDown() }
            override fun onSetFailure(e: String?) { done.countDown() }
        }
        if (local) p.setLocalDescription(obs, SessionDescription(t, sdp)) else p.setRemoteDescription(obs, SessionDescription(t, sdp))
        done.await(10, TimeUnit.SECONDS)
        return ok
    }

    // MARK: sound

    /** Only the mic track: everyone else is still heard. Call notes never keep what's said while muted. */
    fun setMuted(on: Boolean) {
        muted = on
        micTrack?.setEnabled(!on)
        // an app that took the sound for good (a video, say) never hands it back by itself: unmuting asks for it, or call notes would
        // stay off for the rest of the call. (Refused during a phone call: they stay off until it's over)
        if (!on && interrupted && askFocus()) focusChanged(AudioManager.AUDIOFOCUS_GAIN)
        if (on || interrupted) notes?.stop() else if (notesOn) notes?.start()
        val s = CallNotification.state
        if (s.muted != on) app?.let { CallNotification.update(it, s.copy(muted = on)) }
    }

    /** One incoming voice's volume, 0..1 (the remote track's own gain: 1 = as sent). */
    fun volume(mid: String, v: Double): Boolean {
        val t = pc?.transceivers?.firstOrNull { it.mid == mid } ?: return false
        val track = t.receiver.track() as? AudioTrack ?: return false
        track.setVolume(v.coerceIn(0.0, 1.0))
        return true
    }

    /** How loud each voice is now, from the connection's stats: the student's own ("media-source") and each incoming track
     *  ("inbound-rtp"), by the mid of the transceiver it arrives on. Null when there's no call. */
    fun levels(): Pair<Double, Map<String, Double>>? {
        val p = pc ?: return null
        val byTrack = HashMap<String, String>()
        for (t in p.transceivers) { val id = t.receiver.track()?.id(); val m = t.mid; if (id != null && !m.isNullOrEmpty()) byTrack[id] = m }
        var me = 0.0
        val mids = HashMap<String, Double>()
        val done = CountDownLatch(1)
        p.getStats { report ->
            for (s in report.statsMap.values) {
                val m = s.members
                if (m["kind"] != "audio") continue
                val level = (m["audioLevel"] as? Number)?.toDouble() ?: continue
                if (s.type == "media-source") me = maxOf(me, level)
                else if (s.type == "inbound-rtp") {
                    val mid = (m["mid"] as? String) ?: (m["trackIdentifier"] as? String)?.let { byTrack[it] } ?: ""
                    if (mid.isNotEmpty()) mids[mid] = level.coerceIn(0.0, 1.0)
                }
            }
            done.countDown()
        }
        done.await(2, TimeUnit.SECONDS)
        return Pair(if (muted) 0.0 else me.coerceIn(0.0, 1.0), mids)
    }

    // MARK: call notes

    fun notes(ctx: Context, on: Boolean): Boolean {
        notesOn = on && isOpen
        if (notesOn) {
            if (notes == null) notes = CallNotes(ctx.cacheDir.resolve("call-notes")) { b64, at, ms ->
                emit(JSONObject().put("type", "chunk").put("b64", b64).put("mime", "audio/mp4").put("at", at).put("ms", ms))
            }
            if (!muted && !interrupted) notes?.start()
        } else { notes?.release(); notes = null }
        return on == notesOn
    }

    // MARK: the notification's buttons

    /** Mute, Unmute or Leave pressed on the notification or a watch: done here at once (the page may be asleep), then the page is told. */
    fun press(ctx: Context, a: String) = later {
        when (a) {
            "mute" -> setMuted(true)
            "unmute" -> setMuted(false)
            "leave" -> closeAll(ctx)
            else -> return@later
        }
        emit(JSONObject().put("type", "action").put("action", a))
    }

    // MARK: audio routing and focus

    private fun startAudio(ctx: Context) {
        val am = ctx.getSystemService(AudioManager::class.java) ?: return
        oldMode = am.mode
        am.mode = AudioManager.MODE_IN_COMMUNICATION
        route(am)
        val cb = object : AudioDeviceCallback() {
            override fun onAudioDevicesAdded(added: Array<out AudioDeviceInfo>?) { later { if (isOpen) route(am) } }
            override fun onAudioDevicesRemoved(removed: Array<out AudioDeviceInfo>?) { later { if (isOpen) route(am) } }
        }
        am.registerAudioDeviceCallback(cb, main)
        devices = cb
        val listener = AudioManager.OnAudioFocusChangeListener { change -> later { focusChanged(change) } }
        if (Build.VERSION.SDK_INT >= 26) {
            val req = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                .setOnAudioFocusChangeListener(listener, main)
                .build()
            focus = req
            am.requestAudioFocus(req)
        } else {
            @Suppress("DEPRECATION") am.requestAudioFocus(listener, AudioManager.STREAM_VOICE_CALL, AudioManager.AUDIOFOCUS_GAIN)
            legacyFocus = listener
        }
    }
    private var legacyFocus: AudioManager.OnAudioFocusChangeListener? = null

    /** Asks for the phone's sound again, the way startAudio did: true when the call has it. */
    @Suppress("DEPRECATION")
    private fun askFocus(): Boolean {
        val am = app?.getSystemService(AudioManager::class.java) ?: return false
        val req = focus
        val old = legacyFocus
        val got = if (Build.VERSION.SDK_INT >= 26 && req != null) am.requestAudioFocus(req)
            else if (old != null) am.requestAudioFocus(old, AudioManager.STREAM_VOICE_CALL, AudioManager.AUDIOFOCUS_GAIN)
            else AudioManager.AUDIOFOCUS_REQUEST_FAILED
        return got == AudioManager.AUDIOFOCUS_REQUEST_GRANTED
    }

    private fun focusChanged(change: Int) {
        if (!isOpen) return
        when (change) {
            AudioManager.AUDIOFOCUS_LOSS, AudioManager.AUDIOFOCUS_LOSS_TRANSIENT -> if (!interrupted) {
                interrupted = true
                notes?.stop()
                emit(JSONObject().put("type", "interrupted"))
            }
            AudioManager.AUDIOFOCUS_GAIN -> if (interrupted) {
                interrupted = false
                app?.getSystemService(AudioManager::class.java)?.let { it.mode = AudioManager.MODE_IN_COMMUNICATION; route(it) }
                if (notesOn && !muted) notes?.start()
                emit(JSONObject().put("type", "resumed"))
            }
        }
    }

    // a Bluetooth headset, else a wired or USB one, else the loudspeaker (a group call is held at arm's length, not to the ear)
    @Suppress("DEPRECATION")
    private fun route(am: AudioManager) {
        if (Build.VERSION.SDK_INT >= 31) {
            val order = intArrayOf(AudioDeviceInfo.TYPE_BLE_HEADSET, AudioDeviceInfo.TYPE_BLUETOOTH_SCO, AudioDeviceInfo.TYPE_WIRED_HEADSET,
                AudioDeviceInfo.TYPE_WIRED_HEADPHONES, AudioDeviceInfo.TYPE_USB_HEADSET, AudioDeviceInfo.TYPE_BUILTIN_SPEAKER)
            val all = am.availableCommunicationDevices
            val pick = order.asSequence().mapNotNull { t -> all.firstOrNull { it.type == t } }.firstOrNull() ?: return
            if (am.communicationDevice?.id != pick.id) am.setCommunicationDevice(pick)
            return
        }
        val outs = am.getDevices(AudioManager.GET_DEVICES_OUTPUTS)
        val bt = outs.any { it.type == AudioDeviceInfo.TYPE_BLUETOOTH_SCO }
        val wired = outs.any { it.type == AudioDeviceInfo.TYPE_WIRED_HEADSET || it.type == AudioDeviceInfo.TYPE_WIRED_HEADPHONES || it.type == AudioDeviceInfo.TYPE_USB_HEADSET }
        if (bt) { am.isSpeakerphoneOn = false; am.startBluetoothSco(); am.isBluetoothScoOn = true }
        else { if (am.isBluetoothScoOn) { am.isBluetoothScoOn = false; am.stopBluetoothSco() }; am.isSpeakerphoneOn = !wired }
    }

    @Suppress("DEPRECATION")
    private fun stopAudio(ctx: Context) {
        val am = ctx.getSystemService(AudioManager::class.java) ?: return
        devices?.let { am.unregisterAudioDeviceCallback(it) }
        devices = null
        if (Build.VERSION.SDK_INT >= 26) focus?.let { am.abandonAudioFocusRequest(it) } else legacyFocus?.let { am.abandonAudioFocus(it) }
        focus = null; legacyFocus = null
        if (Build.VERSION.SDK_INT >= 31) am.clearCommunicationDevice()
        else { if (am.isBluetoothScoOn) { am.isBluetoothScoOn = false; am.stopBluetoothSco() }; am.isSpeakerphoneOn = false }
        am.mode = if (oldMode == AudioManager.MODE_IN_COMMUNICATION) AudioManager.MODE_NORMAL else oldMode
    }

    // MARK: the end

    /** Ends everything: notes (the last part is still handed over), the connection, the sound, the service and its notification.
     *  Safe to call twice. */
    fun closeAll(ctx: Context) {
        notesOn = false
        notes?.release(); notes = null
        val had = pc != null
        try { micTrack?.setEnabled(false) } catch (e: Throwable) { }
        try { pc?.dispose() } catch (e: Throwable) { }
        try { micSource?.dispose() } catch (e: Throwable) { }
        try { factory?.dispose() } catch (e: Throwable) { }
        try { adm?.release() } catch (e: Throwable) { }
        pc = null; mic = null; micTrack = null; micSource = null; factory = null; adm = null
        if (had) {
            stopAudio(ctx)
            emit(JSONObject().put("type", "state").put("state", "closed"))
        }
        CallService.stop(ctx)
        CallNotification.cancel(ctx)
    }

    // the connection's overall state is all the page needs; tracks play by themselves
    private object Observer : PeerConnection.Observer {
        override fun onConnectionChange(newState: PeerConnection.PeerConnectionState?) {
            val s = when (newState) {
                PeerConnection.PeerConnectionState.CONNECTED -> "connected"
                PeerConnection.PeerConnectionState.DISCONNECTED -> "disconnected"
                PeerConnection.PeerConnectionState.FAILED -> "failed"
                PeerConnection.PeerConnectionState.CLOSED -> "closed"
                else -> return
            }
            later { if (s != lastState && isOpen) { lastState = s; emit(JSONObject().put("type", "state").put("state", s)) } }
        }
        override fun onSignalingChange(state: PeerConnection.SignalingState?) {}
        override fun onIceConnectionChange(state: PeerConnection.IceConnectionState?) {}
        override fun onIceConnectionReceivingChange(receiving: Boolean) {}
        override fun onIceGatheringChange(state: PeerConnection.IceGatheringState?) {}
        override fun onIceCandidate(candidate: IceCandidate?) {}
        override fun onIceCandidatesRemoved(candidates: Array<out IceCandidate>?) {}
        override fun onAddStream(stream: MediaStream?) {}
        override fun onRemoveStream(stream: MediaStream?) {}
        override fun onDataChannel(channel: DataChannel?) {}
        override fun onRenegotiationNeeded() {}
        override fun onAddTrack(receiver: RtpReceiver?, streams: Array<out MediaStream>?) {}
    }
}
