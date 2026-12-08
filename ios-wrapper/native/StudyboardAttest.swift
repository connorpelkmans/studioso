// UNTESTED: written without compiler access
// App check for Studyboard AI (src/js/01-attest.js, cloudflare/ai-pro/src/attest.js): Apple App Attest. The key lives in the Secure
// Enclave; its id is the only thing the page keeps. Needs the App Attest capability (App.entitlements:
// com.apple.developer.devicecheck.appattest-environment = production) and the App ID's App Attest capability (README-IOS.md).
//
//   isSupported()                    {supported}: false on the Simulator and devices without App Attest
//   generateKey()                    {keyId}: a new key (base64)
//   attestKey({keyId, challenge})    {attestation}: Apple certifies the key over SHA256(challenge); base64 CBOR. Once per key
//   assertion({keyId, challenge})    {assertion}: the key signs SHA256(challenge); base64 CBOR
// Errors (call.reject codes): unsupported, invalid_input, invalid_key (the key is gone: make a new one), server_unavailable
// (Apple's server: try later), failed
import Foundation
import Capacitor
import CryptoKit
import DeviceCheck

@objc(StudyboardAttestPlugin)
public class StudyboardAttestPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "StudyboardAttestPlugin"
    public let jsName = "StudyboardAttest"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "isSupported", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "generateKey", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "attestKey", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "assertion", returnType: CAPPluginReturnPromise)
    ]

    private var service: DCAppAttestService? {
        if #available(iOS 14.0, *) { let s = DCAppAttestService.shared; return s.isSupported ? s : nil }
        return nil
    }

    // The challenge is the server's (32 random bytes, base64url); the key id is Apple's (base64 of 32 bytes)
    private func challengeHash(_ call: CAPPluginCall) -> Data? {
        guard let c = call.getString("challenge"), c.range(of: "^[A-Za-z0-9_-]{32,128}$", options: .regularExpression) != nil else { return nil }
        return Data(SHA256.hash(data: Data(c.utf8)))
    }
    private func keyId(_ call: CAPPluginCall) -> String? {
        guard let k = call.getString("keyId"), k.count <= 128, k.range(of: "^[A-Za-z0-9+/=_-]+$", options: .regularExpression) != nil else { return nil }
        return k
    }
    private func fail(_ call: CAPPluginCall, _ error: Error?) {
        if let e = error as? DCError {
            switch e.code {
            case .invalidKey, .invalidInput: return call.reject("invalid_key", "invalid_key")
            case .serverUnavailable: return call.reject("server_unavailable", "server_unavailable")
            case .featureUnsupported: return call.reject("unsupported", "unsupported")
            default: break
            }
        }
        call.reject("failed", "failed")
    }

    @objc func isSupported(_ call: CAPPluginCall) {
        call.resolve(["supported": service != nil, "platform": "ios"])
    }

    @objc func generateKey(_ call: CAPPluginCall) {
        guard let s = service else { return call.reject("unsupported", "unsupported") }
        s.generateKey { keyId, error in
            guard let keyId = keyId, error == nil else { return self.fail(call, error) }
            call.resolve(["keyId": keyId])
        }
    }

    @objc func attestKey(_ call: CAPPluginCall) {
        guard let s = service else { return call.reject("unsupported", "unsupported") }
        guard let k = keyId(call), let hash = challengeHash(call) else { return call.reject("invalid_input", "invalid_input") }
        s.attestKey(k, clientDataHash: hash) { object, error in
            guard let object = object, error == nil else { return self.fail(call, error) }
            call.resolve(["attestation": object.base64EncodedString()])
        }
    }

    @objc func assertion(_ call: CAPPluginCall) {
        guard let s = service else { return call.reject("unsupported", "unsupported") }
        guard let k = keyId(call), let hash = challengeHash(call) else { return call.reject("invalid_input", "invalid_input") }
        s.generateAssertion(k, clientDataHash: hash) { object, error in
            guard let object = object, error == nil else { return self.fail(call, error) }
            call.resolve(["assertion": object.base64EncodedString()])
        }
    }
}
