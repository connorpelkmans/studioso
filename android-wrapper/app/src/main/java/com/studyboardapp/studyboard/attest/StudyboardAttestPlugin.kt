// UNTESTED on a device: written without compiler access
// App check for Studyboard AI (src/js/01-attest.js, cloudflare/ai-pro/src/attest.js): Google Play Integrity, standard requests.
// The same JS name as the iPhone plugin (ios-wrapper/native/StudyboardAttest.swift):
//   isSupported()                                  {supported}
//   integrityToken({challenge, projectNumber})     {token}: a token over the server's one-time challenge (its requestHash); the
//                                                  Worker has Google decode it. projectNumber: the Google Cloud project's number,
//                                                  sent by the server with the challenge
// Errors (call.reject codes): invalid_input, unsupported (no Play Store / Play services), network, google_unavailable, failed
// Needs: implementation "com.google.android.play:integrity:1.4.0" (build.gradle.additions.txt; android-build.js adds it)
package com.studyboardapp.studyboard.attest

import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.google.android.play.core.integrity.IntegrityManagerFactory
import com.google.android.play.core.integrity.StandardIntegrityException
import com.google.android.play.core.integrity.StandardIntegrityManager.PrepareIntegrityTokenRequest
import com.google.android.play.core.integrity.StandardIntegrityManager.StandardIntegrityTokenProvider
import com.google.android.play.core.integrity.StandardIntegrityManager.StandardIntegrityTokenRequest
import com.google.android.play.core.integrity.model.StandardIntegrityErrorCode

@CapacitorPlugin(name = "StudyboardAttest")
class StudyboardAttestPlugin : Plugin() {
    // Preparing the provider takes a moment (Google warms up); it's kept for the app's life and made again when Google says so
    private var provider: StandardIntegrityTokenProvider? = null
    private var providerProject = 0L

    @PluginMethod
    fun isSupported(call: PluginCall) {
        call.resolve(JSObject().put("supported", true).put("platform", "android"))
    }

    @PluginMethod
    fun integrityToken(call: PluginCall) {
        val challenge = call.getString("challenge") ?: ""
        val project = call.getString("projectNumber")?.toLongOrNull() ?: 0L
        if (!Regex("^[A-Za-z0-9_-]{32,128}$").matches(challenge) || project <= 0L) { call.reject("invalid_input", "invalid_input"); return }
        val p = provider
        if (p != null && providerProject == project) { request(call, p, challenge, project, true); return }
        prepare(call, challenge, project)
    }

    private fun prepare(call: PluginCall, challenge: String, project: Long) {
        IntegrityManagerFactory.createStandard(context.applicationContext)
            .prepareIntegrityToken(PrepareIntegrityTokenRequest.builder().setCloudProjectNumber(project).build())
            .addOnSuccessListener { p -> provider = p; providerProject = project; request(call, p, challenge, project, false) }
            .addOnFailureListener { e -> provider = null; fail(call, e) }
    }

    private fun request(call: PluginCall, p: StandardIntegrityTokenProvider, challenge: String, project: Long, mayRetry: Boolean) {
        p.request(StandardIntegrityTokenRequest.builder().setRequestHash(challenge).build())
            .addOnSuccessListener { t -> call.resolve(JSObject().put("token", t.token())) }
            .addOnFailureListener { e ->
                // the provider went stale (Google says to prepare it again): once
                if (mayRetry && e is StandardIntegrityException && e.errorCode == StandardIntegrityErrorCode.INTEGRITY_TOKEN_PROVIDER_INVALID) {
                    provider = null; prepare(call, challenge, project)
                } else fail(call, e)
            }
    }

    private fun fail(call: PluginCall, e: Exception) {
        val code = if (e is StandardIntegrityException) when (e.errorCode) {
            StandardIntegrityErrorCode.API_NOT_AVAILABLE, StandardIntegrityErrorCode.PLAY_STORE_NOT_FOUND,
            StandardIntegrityErrorCode.PLAY_SERVICES_NOT_FOUND, StandardIntegrityErrorCode.PLAY_STORE_VERSION_OUTDATED,
            StandardIntegrityErrorCode.PLAY_SERVICES_VERSION_OUTDATED, StandardIntegrityErrorCode.CANNOT_BIND_TO_SERVICE -> "unsupported"
            StandardIntegrityErrorCode.NETWORK_ERROR -> "network"
            StandardIntegrityErrorCode.TOO_MANY_REQUESTS, StandardIntegrityErrorCode.GOOGLE_SERVER_UNAVAILABLE,
            StandardIntegrityErrorCode.INTERNAL_ERROR -> "google_unavailable"
            else -> "failed"
        } else "failed"
        call.reject(code, code)
    }
}
