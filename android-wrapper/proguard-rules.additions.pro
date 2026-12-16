# UNTESTED. Merge into android/app/proguard-rules.pro (only matters when minifyEnabled is true).
# Capacitor finds plugins by annotation/reflection:
-keep @com.getcapacitor.annotation.CapacitorPlugin public class * { @com.getcapacitor.PluginMethod public <methods>; }
-keep class com.studyboardapp.studyboard.capture.StudyboardCaptureTokenPlugin { *; }
-keep class com.studyboardapp.studyboard.capture.StudyboardSharedQueuePlugin { *; }
# Entry points the system instantiates by name (manifest):
-keep class com.studyboardapp.studyboard.capture.ShareReceiverActivity { *; }
-keep class com.studyboardapp.studyboard.capture.QuickCaptureTileService { *; }
# Widgets, the Focus notification, Do Not Disturb and reminder buttons (plugins by annotation; receivers and services by manifest name):
-keep class com.studyboardapp.studyboard.widgets.StudyboardHomeWidgetsPlugin { *; }
-keep class com.studyboardapp.studyboard.focus.StudyboardFocusActivityPlugin { *; }
-keep class com.studyboardapp.studyboard.focus.StudyboardFocusGuardPlugin { *; }
-keep class com.studyboardapp.studyboard.notify.StudyboardNotifActionsPlugin { *; }
-keep class com.studyboardapp.studyboard.notify.StudyboardMessagingService { *; }
# Group calls: the plugin, its service and receiver, and WebRTC, whose native code calls back into org.webrtc by name (JNI)
-keep class com.studyboardapp.studyboard.call.StudyboardCallPlugin { *; }
-keep class com.studyboardapp.studyboard.call.CallService { *; }
-keep class com.studyboardapp.studyboard.call.CallActionReceiver { *; }
-keep class org.webrtc.** { *; }
# RevenueCat and @capacitor/push-notifications ship their own consumer rules; nothing to add for them.
# org.json and the AndroidKeyStore are platform classes: nothing to keep. Never add -keepattributes that would retain log strings with tokens.
