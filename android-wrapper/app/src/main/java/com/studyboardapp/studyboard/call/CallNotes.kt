// UNTESTED on a device (compiled against the Android 16 and WebRTC classes only, see README-ANDROID.md section 13)
// Call notes: the student's OWN mic, in parts of about 20 to 30 seconds (cut at a pause where there is one), each a complete .m4a
// (AAC-LC, mono, 32 kbit/s) handed to the page to transcribe.
//
// Why from WebRTC's samples and not a MediaRecorder: WebRTC's AudioRecord already holds the microphone, and Android (10+) gives a
// second recorder in the same app silence, or takes the mic from the call, depending on the phone. JavaAudioDeviceModule hands every
// 10 ms of what its AudioRecord captured to a SamplesReadyCallback (CallEngine), which is exactly the student's own mic and nothing
// of the others; those samples are encoded here with MediaCodec and written with MediaMuxer, on a thread of their own.
// Nothing is kept while muted: CallEngine calls stop() on mute and start() on unmute, so each part is one stretch of unmuted talk.
package com.studyboardapp.studyboard.call

import android.media.AudioFormat
import android.media.MediaCodec
import android.media.MediaCodecInfo
import android.media.MediaFormat
import android.media.MediaMuxer
import android.os.Handler
import android.os.HandlerThread
import android.util.Base64
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder

class CallNotes(private val dir: File, private val onPart: (b64: String, at: Long, ms: Long) -> Unit) {
    companion object {
        const val MIN_MS = 20_000L
        const val MAX_MS = 30_000L
        const val QUIET_MS = 400L
        const val QUIET_RMS = 0.012      // about -38 dBFS
        const val MIN_PART_MS = 700L     // shorter is a tap of the mute button, not speech
        const val MAX_BYTES = 3_000_000L
    }

    private val thread = HandlerThread("sb-call-notes").apply { start() }
    private val h = Handler(thread.looper)
    @Volatile private var on = false

    // the part being written (only touched on the notes thread)
    private var codec: MediaCodec? = null
    private var muxer: MediaMuxer? = null
    private var file: File? = null
    private var track = -1
    private var muxing = false
    private var rate = 48000
    private var channels = 1
    private var frames = 0L          // samples per channel fed so far, for the timestamps
    private var at = 0L              // when the part began, ms since 1970
    private var quietFrames = 0L

    fun start() { on = true }

    /** Hands over the part so far, and stops until start(). */
    fun stop() { on = false; h.post { finish() } }

    /** Ends for good (the call is over): the last part is still handed over. */
    fun release() { on = false; h.post { finish(); thread.quitSafely() } }

    /** WebRTC's 10 ms of mic audio: 16-bit PCM, interleaved. Called on WebRTC's audio thread, so it only copies and hands over. */
    fun feed(format: Int, channelCount: Int, sampleRate: Int, data: ByteArray) {
        if (!on || format != AudioFormat.ENCODING_PCM_16BIT || data.isEmpty()) return
        val copy = data.copyOf()
        h.post { if (on) write(channelCount, sampleRate, copy) }
    }

    private fun write(ch: Int, sr: Int, pcm: ByteArray) {
        if (codec != null && (ch != channels || sr != rate)) finish()   // the mic changed (a headset): a new part in the new format
        if (codec == null && !begin(ch, sr)) return
        val c = codec ?: return
        var off = 0
        var waits = 0
        while (off < pcm.size) {
            val i = c.dequeueInputBuffer(10_000)
            if (i < 0) { drain(false); if (++waits > 50) { finish(); return }; continue }   // a stuck encoder: the part ends there
            val buf = c.getInputBuffer(i) ?: return
            buf.clear()
            val n = minOf(buf.remaining(), pcm.size - off) / (2 * channels) * (2 * channels)
            if (n <= 0) { c.queueInputBuffer(i, 0, 0, pts(), 0); break }
            buf.put(pcm, off, n)
            c.queueInputBuffer(i, 0, n, pts(), 0)
            frames += n / (2 * channels)
            off += n
            drain(false)
        }
        // a pause: the loudness of these 10 ms
        val s = ByteBuffer.wrap(pcm).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer()
        var sum = 0.0
        val count = s.remaining()
        while (s.hasRemaining()) { val v = s.get() / 32768.0; sum += v * v }
        val rms = if (count > 0) Math.sqrt(sum / count) else 0.0
        quietFrames = if (rms < QUIET_RMS) quietFrames + count / channels else 0
        val ms = frames * 1000 / rate
        if (ms >= MAX_MS || (ms >= MIN_MS && quietFrames * 1000 / rate >= QUIET_MS)) finish()
        else if ((file?.length() ?: 0) > MAX_BYTES) finish()
    }

    private fun pts(): Long = frames * 1_000_000 / rate

    private fun begin(ch: Int, sr: Int): Boolean = try {
        channels = ch.coerceIn(1, 2); rate = sr
        val f = MediaFormat.createAudioFormat(MediaFormat.MIMETYPE_AUDIO_AAC, sr, channels)
        f.setInteger(MediaFormat.KEY_AAC_PROFILE, MediaCodecInfo.CodecProfileLevel.AACObjectLC)
        f.setInteger(MediaFormat.KEY_BIT_RATE, 32_000 * channels)
        f.setInteger(MediaFormat.KEY_MAX_INPUT_SIZE, 16_384)
        val c = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_AUDIO_AAC)
        c.configure(f, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE)
        c.start()
        dir.mkdirs()
        val out = File.createTempFile("sb-call-", ".m4a", dir)
        codec = c; file = out
        muxer = try { MediaMuxer(out.path, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4) } catch (e: Exception) { out.delete(); throw e }
        track = -1; muxing = false; frames = 0; quietFrames = 0; at = System.currentTimeMillis()
        true
    } catch (e: Exception) { cleanup(); file = null; false }

    // moves what the encoder has finished into the file
    private fun drain(end: Boolean) {
        val c = codec ?: return
        val m = muxer ?: return
        val info = MediaCodec.BufferInfo()
        var waits = 0
        while (true) {
            val o = c.dequeueOutputBuffer(info, if (end) 10_000 else 0)
            when {
                o == MediaCodec.INFO_TRY_AGAIN_LATER -> if (!end || ++waits > 100) return else continue
                o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED -> { track = m.addTrack(c.outputFormat); m.start(); muxing = true }
                o >= 0 -> {
                    val b = c.getOutputBuffer(o)
                    if (b != null && info.size > 0 && muxing && info.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG == 0) {
                        b.position(info.offset); b.limit(info.offset + info.size)
                        m.writeSampleData(track, b, info)
                    }
                    c.releaseOutputBuffer(o, false)
                    if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) return
                }
            }
        }
    }

    // ends the part: the encoder is flushed, the file closed, read and handed over, then deleted
    private fun finish() {
        val c = codec ?: return
        val ms = frames * 1000 / rate
        val began = at
        try {
            val i = c.dequeueInputBuffer(50_000)
            if (i >= 0) c.queueInputBuffer(i, 0, 0, pts(), MediaCodec.BUFFER_FLAG_END_OF_STREAM)
            drain(true)
        } catch (e: Exception) { }
        val f = file
        val ok = muxing
        cleanup()
        try {
            if (ok && f != null && ms >= MIN_PART_MS && f.length() in 1..MAX_BYTES) onPart(Base64.encodeToString(f.readBytes(), Base64.NO_WRAP), began, ms)
        } catch (e: Exception) { }
        f?.delete()
        file = null
    }

    private fun cleanup() {
        try { codec?.stop() } catch (e: Exception) { }
        try { codec?.release() } catch (e: Exception) { }
        try { if (muxing) muxer?.stop() } catch (e: Exception) { }
        try { muxer?.release() } catch (e: Exception) { }
        codec = null; muxer = null; muxing = false; track = -1
        // file is read by finish() before it's deleted; a part that never began leaves nothing behind
    }
}
