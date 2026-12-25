# A3 Agent for Android

[Download the signed APK](https://raw.githubusercontent.com/anujtiwari1427/A3-Agent/main/android/A3-Agent.apk)

SHA-256 `ccde2f8d3d428f4a46efcaa895d95feff9f39253da0128b69edb85474dd8ec8f`

This WebView client loads the production dashboard over HTTPS. It requests internet access only. Android’s document picker grants access to the selected file. Keep original data files outside the app.

## Build

Install JDK 17 or 21, zip, Android SDK platform 35 and build tools 35.0.0. Set ANDROID_HOME, KEYSTORE (absolute path to your private signing keystore) and KS_PASS (keystore password). Run `bash android/build.sh` from the repository root. Use the same signing key and increase versionCode for updates. Never commit signing credentials.
