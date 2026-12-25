#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
tools="${BUILD_TOOLS:-$ANDROID_HOME/build-tools/35.0.0}"
platform="$ANDROID_HOME/platforms/android-35/android.jar"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/classes"
"$tools/aapt2" compile --dir res -o "$work/res.zip"
"$tools/aapt2" link -I "$platform" --manifest AndroidManifest.xml -o "$work/app.apk" "$work/res.zip"
if [[ -n "${ECJ:-}" ]]; then
  java -jar "$ECJ" -1.8 -proc:none -classpath "$platform" -d "$work/classes" MainActivity.java
else
  javac -source 8 -target 8 -classpath "$platform" -d "$work/classes" MainActivity.java
fi
"$tools/d8" --min-api 26 --lib "$platform" --output "$work" "$work"/classes/com/anujtiwari/a3agent/*.class
(cd "$work" && zip -q app.apk classes.dex)
"$tools/zipalign" -f 4 "$work/app.apk" "$work/aligned.apk"
"$tools/apksigner" sign --ks "$KEYSTORE" --ks-pass env:KS_PASS --out A3-Agent.apk "$work/aligned.apk"
"$tools/apksigner" verify --verbose A3-Agent.apk
