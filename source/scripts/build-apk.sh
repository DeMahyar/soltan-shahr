#!/usr/bin/env bash
# Builds the APK from the project itself (no Gradle). Needs: Node, a JDK (17+), and the Android SDK
# with build-tools and one platform:  ANDROID_HOME=/path/to/sdk npm run apk
# Signing: set KEYSTORE, KEYSTORE_PASS, KEY_ALIAS for release; otherwise a local debug key is generated.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:?set ANDROID_HOME to your Android SDK}"
BT="$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)"
JAR="$(ls -d "$ANDROID_HOME"/platforms/android-* | sort -V | tail -1)/android.jar"
VERSION="$(node -p "require('./package.json').version")"
CODE=517
B=build/apk
rm -rf "$B" && mkdir -p "$B/assets" "$B/res/mipmap-xxxhdpi" "$B/classes" "$B/dex"

npm run build:static
cp -r out "$B/assets/www"
rm -rf "$B/assets/www/sw.js" "$B/assets/www/download"
cp public/a/icon-192.png "$B/res/mipmap-xxxhdpi/ic_launcher.png"

"$BT/aapt2" compile --dir "$B/res" -o "$B/res.zip"
"$BT/aapt2" link -o "$B/base.apk" -I "$JAR" --manifest android/AndroidManifest.xml -A "$B/assets" \
  --min-sdk-version 24 --target-sdk-version 35 --version-code "$CODE" --version-name "$VERSION" "$B/res.zip"
javac -nowarn --release 11 -classpath "$JAR" -d "$B/classes" android/src/ir/soltanshahr/game/MainActivity.java
"$BT/d8" --min-api 24 --lib "$JAR" --output "$B/dex" $(find "$B/classes" -name '*.class')
(cd "$B/dex" && zip -q ../base.apk classes.dex)
"$BT/zipalign" -f 4 "$B/base.apk" "$B/aligned.apk"

KEYSTORE="${KEYSTORE:-android/debug.keystore}"
KEYSTORE_PASS="${KEYSTORE_PASS:-android}"
KEY_ALIAS="${KEY_ALIAS:-debug}"
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -keystore "$KEYSTORE" -storepass "$KEYSTORE_PASS" -keypass "$KEYSTORE_PASS" -alias "$KEY_ALIAS" \
    -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Soltan Shahr Debug"
fi
mkdir -p dist
OUT="dist/soltan-shahr-$VERSION.apk"
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass "pass:$KEYSTORE_PASS" --ks-key-alias "$KEY_ALIAS" --out "$OUT" "$B/aligned.apk"
"$BT/apksigner" verify "$OUT"
rm -f "$OUT.idsig"
echo "APK ready: $OUT"
