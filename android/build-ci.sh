#!/bin/bash
# CI build (GitHub Actions): uses the Android SDK that ships with the runner.
set -euo pipefail
SDK="${ANDROID_HOME:-$ANDROID_SDK_ROOT}"
BT="$SDK/build-tools/34.0.0"
AJAR="$SDK/platforms/android-34/android.jar"
APP="$(cd "$(dirname "$0")" && pwd)"
OUT="$APP/out"
mkdir -p "$OUT/gen" "$OUT/classes" "$OUT/dex"

echo "== adhan dependency =="
curl -sSL -o /tmp/adhan.jar https://repo1.maven.org/maven2/com/batoulapps/adhan/adhan/1.2.0/adhan-1.2.0.jar

echo "== aapt2 compile =="
"$BT/aapt2" compile --dir "$APP/res" -o "$OUT/res.zip"

echo "== aapt2 link =="
"$BT/aapt2" link -o "$OUT/base.apk" -I "$AJAR" \
  --manifest "$APP/AndroidManifest.xml" \
  -R "$OUT/res.zip" -A "$APP/assets" --java "$OUT/gen" \
  --min-sdk-version 26 --target-sdk-version 33 \
  --version-code 1 --version-name 1.0 --auto-add-overlay

echo "== javac =="
javac -encoding UTF-8 -nowarn -source 8 -target 8 -bootclasspath "$AJAR" \
  -classpath /tmp/adhan.jar -d "$OUT/classes" \
  $(find "$APP/src" "$OUT/gen" -name '*.java')

echo "== d8 =="
java -Xmx1g -cp "$BT/lib/d8.jar" com.android.tools.r8.D8 --min-api 26 --lib "$AJAR" \
  --output "$OUT/dex" $(find "$OUT/classes" -name '*.class') /tmp/adhan.jar

echo "== package =="
cp "$OUT/base.apk" "$OUT/unsigned.apk"
( cd "$OUT/dex" && zip -q -X "$OUT/unsigned.apk" classes.dex )

echo "== align + sign =="
"$BT/zipalign" -f 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"
"$BT/apksigner" sign --ks "$APP/keystore.jks" --ks-pass pass:mehrab2026 \
  --key-pass pass:mehrab2026 --out "$OUT/MehrabAlilm-1.0.apk" "$OUT/aligned.apk"
"$BT/apksigner" verify --print-certs "$OUT/MehrabAlilm-1.0.apk" | head -3
ls -l "$OUT/MehrabAlilm-1.0.apk"
