# Android build

The Android app is the React app from this folder, packaged with Capacitor 8. The
screens and illustrations ship inside the APK. Lessons still come from the
deployed API set in `.env.android`, so the Anthropic key never reaches the phone.

## Build an APK

Needs Node 22+, JDK 21 and the Android SDK (platform 36), with `ANDROID_HOME` set.

```sh
npm install
npm run android:sync
cd android
CURIOUS_CAT_KEYSTORE_PROPERTIES=/path/to/keystore.properties ./gradlew assembleRelease
```

The APK is written to `android/app/build/outputs/apk/release/app-release.apk`.

## Signing

The signing key is not in this repository. Android only installs an update if it
is signed with the same key as the installed app, so keep the key and its
`keystore.properties` file safe and reuse them for every build.

Raise `versionCode` in `android/app/build.gradle` for each APK you hand out.
