#!/usr/bin/env bash
# Local, test-signed build with Android SDK command line tools. No Gradle required.
set -euo pipefail
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Android/Sdk}}"
TOOLS="${BUILD_TOOLS:-$SDK/build-tools/35.0.0}"
PLATFORM="${ANDROID_JAR:-$SDK/platforms/android-35/android.jar}"
OUT="build"
STAGE=$(mktemp -d "$PWD/.apk-stage-XXXXXXXX")
trap 'rm -rf "$STAGE"' EXIT
mkdir -p "$OUT" "$STAGE/res/drawable-nodpi" "$STAGE/classes"
cp -R android/res/. "$STAGE/res/"
cp dist/small.png "$STAGE/res/drawable-nodpi/icon.png"
"$TOOLS/aapt2" compile --dir "$STAGE/res" -o "$STAGE/res.zip"
"$TOOLS/aapt2" link -I "$PLATFORM" -A dist --manifest android/AndroidManifest.xml \
  -o "$STAGE/universal.apk" "$STAGE/res.zip"
java -m jdk.compiler/com.sun.tools.javac.Main -source 8 -target 8 -Xlint:-options -encoding UTF-8 -bootclasspath "$PLATFORM:$TOOLS/core-lambda-stubs.jar" -d "$STAGE/classes" android/GameActivity.java
"$TOOLS/d8" --min-api 26 --lib "$PLATFORM" --output "$STAGE" "$STAGE/classes/ir/soltanshahr/game/"*.class
(cd "$STAGE" && zip -q universal.apk classes.dex)
"$TOOLS/zipalign" -f -p 4 "$STAGE/universal.apk" "$STAGE/aligned.apk"
KEY="${DEBUG_KEYSTORE:-$OUT/development.keystore}"
if [ ! -f "$KEY" ]; then
 keytool -genkeypair -keystore "$KEY" -alias soltan -keyalg RSA -keysize 2048 -validity 10000 \
   -storepass android -keypass android -dname "CN=Soltan Shahr Development"
fi
APK="$OUT/SoltanShahr-test.apk"
"$TOOLS/apksigner" sign --ks "$KEY" --ks-key-alias soltan --ks-pass pass:android --out "$APK" "$STAGE/aligned.apk"
"$TOOLS/apksigner" verify --verbose "$APK"
"$TOOLS/aapt" dump badging "$APK" | grep -E 'package:|sdkVersion|targetSdkVersion|application-label:|launchable-activity:|uses-permission'
echo "Created $APK"
