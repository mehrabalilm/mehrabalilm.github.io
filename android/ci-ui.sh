#!/bin/bash
# UI screenshots on an Android emulator (CI only) + upload to a release.
# Every step is time-boxed so a slow or missing emulator can never hang the job.
set -uo pipefail
SDK="${ANDROID_HOME:-$ANDROID_SDK_ROOT}"
APP="$(cd "$(dirname "$0")" && pwd)"
APK="$APP/out/MehrabAlilm-1.0.apk"
SHOTS="$APP/out/shots"
mkdir -p "$SHOTS"

echo "== kvm =="
if [ ! -e /dev/kvm ]; then echo "NO KVM on this runner — skipping emulator screenshots"; exit 0; fi
ls -l /dev/kvm
sudo chmod 666 /dev/kvm 2>/dev/null || true
ls -l /dev/kvm

echo "== emulator packages =="
yes 2>/dev/null | "$SDK/cmdline-tools/latest/bin/sdkmanager" --licenses > /dev/null 2>&1 || true
# sdkmanager (cmdline-tools latest) needs JDK 17; the build itself uses JDK 11.
J17=/tmp/jdk17
if [ ! -x "$J17/bin/java" ]; then
  echo "fetching JDK 17 for sdkmanager"
  curl -sL --max-time 240 -o /tmp/jdk17.tgz "https://api.adoptium.net/v3/binary/latest/17/ga/linux/x64/jdk/hotspot/normal/eclipse"
  mkdir -p "$J17" && tar xzf /tmp/jdk17.tgz -C "$J17" --strip-components=1
fi
SM=""
for c in "$SDK/cmdline-tools/latest/bin/sdkmanager" "$SDK"/cmdline-tools/*/bin/sdkmanager; do
  [ -x "$c" ] && SM="$c" && break
done
echo "sdkmanager: ${SM:-none} jdk17: $(ls $J17/bin/java 2>/dev/null)"
if [ -n "$SM" ] && [ -x "$J17/bin/java" ]; then
  export JAVA_HOME="$J17"
  export PATH="$J17/bin:$PATH"
  "$SM" --sdk_root="$SDK" --install "platform-tools" "emulator" "system-images;android-33;google_apis;x86_64" 2>&1 | tail -8
fi
echo "sdk tree:"; ls "$SDK" 2>/dev/null | head
ls "$SDK/emulator/emulator" 2>/dev/null || echo "NO EMULATOR BINARY"
export PATH="$SDK/platform-tools:$SDK/emulator:$PATH"
timeout 60 adb start-server > /dev/null 2>&1 || true

echo "== avd =="
AVDM=$(ls "$SDK"/cmdline-tools/*/bin/avdmanager 2>/dev/null | head -1)
export ANDROID_AVD_HOME="$HOME/.android/avd"
mkdir -p "$ANDROID_AVD_HOME"
echo "avdmanager: $AVDM home=$ANDROID_AVD_HOME"
printf 'no\n' | timeout 180 "$AVDM" create avd -n ci -k "system-images;android-33;google_apis;x86_64" \
  -p "$ANDROID_AVD_HOME/ci.avd" --force > /tmp/avd.log 2>&1
echo "avd exit=$?"
tail -6 /tmp/avd.log
ls -la "$ANDROID_AVD_HOME" 2>/dev/null | head

echo "== boot =="
nohup "$SDK/emulator/emulator" -avd ci -no-window -no-audio -no-boot-anim \
  -gpu swiftshader_indirect -no-snapshot -no-metrics -memory 2048 -timezone Africa/Cairo > /tmp/emu.log 2>&1 &
EMU=$!
if ! timeout 240 adb wait-for-device; then
  echo "emulator never appeared on adb — see /tmp/emu.log"; tail -20 /tmp/emu.log; exit 0
fi
booted=0
for i in $(seq 1 60); do
  b=$(timeout 20 adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')
  if [ "$b" = "1" ]; then booted=1; break; fi
  sleep 4
done
if [ "$booted" != "1" ]; then
  echo "emulator did not finish booting"; tail -20 /tmp/emu.log; kill $EMU 2>/dev/null; exit 0
fi
echo "booted"
timeout 30 adb shell settings put global window_animation_scale 0 > /dev/null 2>&1
timeout 30 adb shell settings put global transition_animation_scale 0 > /dev/null 2>&1
timeout 30 adb shell settings put global animator_duration_scale 0 > /dev/null 2>&1
timeout 30 adb shell settings put global auto_time_zone 0 > /dev/null 2>&1
timeout 30 adb shell "su 0 setprop persist.sys.timezone Africa/Cairo" > /dev/null 2>&1
timeout 30 adb emu geo fix 31.2355 30.0442 > /dev/null 2>&1
sleep 2
echo "device time: $(timeout 20 adb shell date)"
echo "device tz: $(timeout 20 adb shell getprop persist.sys.timezone)"
timeout 30 adb shell wm size 390x844 > /dev/null 2>&1
timeout 30 adb shell wm density 160 > /dev/null 2>&1
sleep 3

echo "== install =="
timeout 180 adb install -r -g "$APK" || { echo "install failed"; exit 0; }
timeout 30 adb shell pm grant com.mehrabalilm.app android.permission.ACCESS_FINE_LOCATION > /dev/null 2>&1
timeout 30 adb shell pm grant com.mehrabalilm.app android.permission.POST_NOTIFICATIONS > /dev/null 2>&1
timeout 60 adb shell am start -n com.mehrabalilm.app/.MainActivity > /dev/null 2>&1
sleep 14

shot() { timeout 60 adb exec-out screencap -p > "$SHOTS/$1.png" 2>/dev/null; echo "shot $1 $(stat -c%s "$SHOTS/$1.png" 2>/dev/null)"; }

shot 01-app-loading
sleep 2; shot 02-app-home
timeout 30 adb shell am start -n com.mehrabalilm.app/.MainActivity -e url "https://mehrabalilm.github.io/#/mutoon" > /dev/null 2>&1; sleep 6; shot 03-app-mutoon
timeout 30 adb shell am start -n com.mehrabalilm.app/.MainActivity -e url "https://mehrabalilm.github.io/#/mushaf" > /dev/null 2>&1; sleep 8; shot 04-app-mushaf
timeout 30 adb shell cmd connectivity airplane-mode enable > /dev/null 2>&1; sleep 3
timeout 30 adb shell am start -n com.mehrabalilm.app/.MainActivity -e url "https://mehrabalilm.github.io/#/adhkar" > /dev/null 2>&1; sleep 8; shot 05-app-offline
timeout 30 adb shell cmd connectivity airplane-mode disable > /dev/null 2>&1; sleep 2
timeout 30 adb shell am force-stop com.mehrabalilm.app > /dev/null 2>&1; sleep 1
timeout 60 adb shell am start -n com.mehrabalilm.app/.MainActivity > /dev/null 2>&1; sleep 10
timeout 30 adb shell cmd uimode night no > /dev/null 2>&1; sleep 2
timeout 30 adb shell cmd statusbar expand-notifications > /dev/null 2>&1; sleep 3; shot 10-notification-day
timeout 30 adb shell input tap 348 400 > /dev/null 2>&1; sleep 2
timeout 30 adb shell input tap 348 440 > /dev/null 2>&1; sleep 3; shot 10b-notification-day-open
timeout 30 adb shell cmd statusbar collapse > /dev/null 2>&1; sleep 1
timeout 30 adb shell cmd uimode night yes > /dev/null 2>&1; sleep 35
timeout 30 adb shell cmd statusbar expand-notifications > /dev/null 2>&1; sleep 3
timeout 30 adb shell input tap 348 400 > /dev/null 2>&1; sleep 2
timeout 30 adb shell input tap 348 440 > /dev/null 2>&1; sleep 3
shot 11-notification-night

echo "== upload screenshots =="
API="https://api.github.com/repos/mehrabalilm/mehrabalilm.github.io"
TAG="ui-shots"
REL=$(curl -s -H "Authorization: Bearer $GITHUB_TOKEN" "$API/releases/tags/$TAG")
RID=$(echo "$REL" | grep -o '"id": *[0-9]*' | head -1 | grep -o '[0-9]*')
if [ -z "$RID" ]; then
  RID=$(curl -s -X POST -H "Authorization: Bearer $GITHUB_TOKEN" -H "Content-Type: application/json" \
    -d "{\"tag_name\":\"$TAG\",\"name\":\"UI screenshots\",\"prerelease\":true}" \
    "$API/releases" | grep -o '"id": *[0-9]*' | head -1 | grep -o '[0-9]*')
fi
echo "release=$RID"
OLD=$(curl -s -H "Authorization: Bearer $GITHUB_TOKEN" "$API/releases/$RID/assets" | grep -o '"id": *[0-9]*' | grep -o '[0-9]*')
for aid in $OLD; do curl -s -X DELETE -H "Authorization: Bearer $GITHUB_TOKEN" "$API/releases/assets/$aid" > /dev/null; done
for f in "$SHOTS"/*.png; do
  n=$(basename "$f")
  curl -s -X POST -H "Authorization: Bearer $GITHUB_TOKEN" -H "Content-Type: image/png" \
    --data-binary "@$f" \
    "https://uploads.github.com/repos/mehrabalilm/mehrabalilm.github.io/releases/$RID/assets?name=$n" \
    -o /dev/null -w "upload $n %{http_code}\n"
done
kill $EMU 2>/dev/null
ls -l "$SHOTS"
