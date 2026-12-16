#!/bin/bash
set -euo pipefail
JAVA=/tmp/jdk/jdk-11.0.33.1+1/bin
BT=/tmp/sdk/android-14
AJAR=/tmp/sdk/android-34/android.jar
APP=/tmp/app
OUT=/tmp/build
KS=/tmp/app/keystore.jks
KSPASS=mehrab2026

rm -rf $OUT
mkdir -p $OUT/gen $OUT/classes $OUT/dex

echo "== aapt2 compile =="
$BT/aapt2 compile --dir $APP/res -o $OUT/res.zip

echo "== aapt2 link =="
$BT/aapt2 link -o $OUT/base.apk -I $AJAR \
  --manifest $APP/AndroidManifest.xml \
  -R $OUT/res.zip \
  -A $APP/assets \
  --java $OUT/gen \
  --min-sdk-version 26 --target-sdk-version 33 \
  --version-code 1 --version-name 1.0 \
  --auto-add-overlay

echo "== javac =="
$JAVA/javac -encoding UTF-8 -nowarn -source 8 -target 8 -bootclasspath $AJAR -classpath /tmp/adhan.jar \
  -d $OUT/classes $(find $APP/src $OUT/gen -name '*.java')

echo "== d8 =="
$JAVA/java -Xmx700m -cp $BT/lib/d8.jar com.android.tools.r8.D8 \
  --min-api 26 --lib $AJAR --output $OUT/dex \
  $(find $OUT/classes -name '*.class') /tmp/adhan.jar

echo "== package =="
cp $OUT/base.apk $OUT/unsigned.apk
( cd $OUT/dex && zip -q -X $OUT/unsigned.apk classes.dex )

echo "== align =="
$BT/zipalign -f 4 $OUT/unsigned.apk $OUT/aligned.apk

if [ ! -f "$KS" ]; then
  echo "== keystore =="
  $JAVA/keytool -genkeypair -keystore "$KS" -storepass "$KSPASS" -keypass "$KSPASS" \
    -alias mehrab -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Mehrab Al-Ilm, OU=App, O=Mehrab, L=Cairo, C=EG"
fi

echo "== sign =="
$BT/apksigner sign --ks "$KS" --ks-pass pass:$KSPASS --key-pass pass:$KSPASS \
  --out /tmp/app/MehrabAlilm-1.0.apk $OUT/aligned.apk

echo "== verify =="
$BT/apksigner verify --print-certs /tmp/app/MehrabAlilm-1.0.apk | head -3
ls -l /tmp/app/MehrabAlilm-1.0.apk
unzip -l /tmp/app/MehrabAlilm-1.0.apk | grep -E 'classes.dex|assets/' | head -8
