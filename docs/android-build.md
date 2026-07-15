# Android builds

Both Android applications are Gradle modules in the repository root:

- `:driver` — driver onboarding, private document upload, sessions, earnings, notifications, support, and encrypted credentials.
- `:display` — secure pairing, cached playlist playback, telemetry buffering, heartbeat, and offline synchronization.

## Prerequisites

Install JDK 17 and Android SDK Platform 35 with Build Tools 35.0.0. Set `JAVA_HOME` and `ANDROID_HOME`, or open the root project in Android Studio. Android Gradle Plugin 8.9.2 uses Gradle 8.11.1 and JDK 17.

The default API hostname is intentionally non-routable. The apps expose `staging` and `production` flavors. Pass the deployed HTTPS API URL explicitly:

```powershell
.\gradlew.bat -PRIDESADS_STAGING_API_BASE_URL=https://staging-api.example.com/ :driver:assembleStagingDebug :display:assembleStagingDebug
```

For the Android emulator against a local API, use `-PRIDESADS_STAGING_API_BASE_URL=http://10.0.2.2:4000/`. Cleartext traffic is allowed only by the debug manifests; release manifests require HTTPS.

Run all Android checks:

```powershell
.\gradlew.bat :common:test :driver:testStagingDebugUnitTest :display:testStagingDebugUnitTest :driver:assembleStagingDebug :display:assembleStagingDebug :driver:assembleProductionRelease :display:assembleProductionRelease lint
```

GitHub Actions performs the same JDK 17/SDK 35 build, including the production release variants. Production builds enable R8 code/resource shrinking. To sign outside Play App Signing, expose `RIDESADS_ANDROID_KEYSTORE_PATH`, `RIDESADS_ANDROID_KEYSTORE_PASSWORD`, `RIDESADS_ANDROID_KEY_ALIAS`, and `RIDESADS_ANDROID_KEY_PASSWORD`; no signing material is committed.

The Driver app creates a notification channel, requests Android 13+ permission, and schedules network-constrained notification synchronization. Unread server notifications are deduplicated locally and open the app when tapped. A vendor push provider can later accelerate delivery without changing the in-app notification source of truth.
