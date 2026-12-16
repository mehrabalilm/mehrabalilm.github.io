#!/bin/bash
# UI screenshots on an Android emulator (CI only) + upload to a release.
set -uo pipefail
SDK="${ANDROID_HOME:-$ANDROID_SDK_ROOT}"
APP="$(cd "$(dirname "$0")" && pwd)"
APK="$APP/out/MehrabAlilm-1.0.apk"
SHOTS="$APP/out/shots"
mkdir -p "$SHOTS"

echo "== emulator packages =="
yes 2>/dev/null | "$SDK/cmdline-tools/latest/bin/sdkmanager" --licenses > /dev/null 2>&1 || true
"$SDK/cmdline-tools/latest/bin/sdkmanager" --install "platform-tools" "emulator" "system-images;android-30;google_apis;x86_64" > /dev/null 2>&1 || echo "sdkmanager install issue (continuing)"
export PATH="$SDK/platform-tools:$SDK/emulator:$PATH"
adb start-server > /dev/null 2>&1

echo "== kvm =="
ls -l /dev/kvm || echo "NO KVM"
"$SDK/cmdline-tools/latest/bin/sdkmanager" --list_installed 2>/dev/null | grep -E 'system-images|emulator' | head -5

echo "== avd =="
echo no | "$SDK/cmdline-tools/latest/bin/avdmanager" create avd -n ci -k "system-images;android-30;google_apis;x86_64" --device pixel_4 --force > /dev/null 2>&1 || true

echo "== boot =="
"$SDK/emulator/emulator" -avd ci -no-window -no-audio -no-boot-anim -gpu swiftshader_indirect \
  -no-snapshot -memory 2048 -netdelay none -netspeed full > /tmp/emu.log 2>&1 &
adb wait-for-device
for i in $(seq 1 90); do
  b=$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')
  [ "$b" = "1" ] && break
  sleep 3
done
echo "boot_completed=$(adb shell getprop sys.boot_completed | tr -d '\r')"
adb shell settings put global window_animation_scale 0 > /dev/null 2>&1
adb shell settings put global transition_animation_scale 0 > /dev/null 2>&1
adb shell settings put global animator_duration_scale 0 > /dev/null 2>&1
adb shell wm size 390x844 > /dev/null 2>&1
adb shell wm density 160 > /dev/null 2>&1
sleep 3

echo "== install =="
adb install -r -g "$APK" || adb install -r "$APK"
adb shell pm grant com.mehrabalilm.app android.permission.ACCESS_FINE_LOCATION > /dev/null 2>&1
adb shell pm grant com.mehrabalilm.app android.permission.POST_NOTIFICATIONS > /dev/null 2>&1
adb shell cmd appops set com.mehrabalilm.app POST_NOTIFICATION allow > /dev/null 2>&1
adb shell am start -n com.mehrabalilm.app/.MainActivity > /dev/null 2>&1
sleep 6

shot() { adb exec-out screencap -p > "$SHOTS/$1.png"; echo "shot $1 $(stat -c%s "$SHOTS/$1.png")"; }

shot 01-home
adb shell am start -n com.mehrabalilm.app/.MainActivity --es open adhkar > /dev/null 2>&1; sleep 3; shot 02-adhkar
adb shell input tap 100 330 > /dev/null 2>&1; sleep 3; shot 03-adhkar-list
adb shell am force-stop com.mehrabalilm.app; sleep 1
adb shell am start -n com.mehrabalilm.app/.MainActivity > /dev/null 2>&1; sleep 4
adb shell input tap 195 812 > /dev/null 2>&1; sleep 6; shot 04-mushaf
adb shell input tap 117 812 > /dev/null 2>&1; sleep 4; shot 05-mutoon
adb shell am start -n com.mehrabalilm.app/.MainActivity --es open reciters > /dev/null 2>&1; sleep 4; shot 06-reciters
adb shell am start -n com.mehrabalilm.app/.MainActivity --es open qibla > /dev/null 2>&1; sleep 4; shot 07-qibla
adb shell am start -n com.mehrabalilm.app/.MainActivity --es open tuhfa > /dev/null 2>&1; sleep 4; shot 08-tuhfa
adb shell input tap 351 812 > /dev/null 2>&1; sleep 3; shot 09-more
adb shell cmd statusbar expand-notifications > /dev/null 2>&1; sleep 3; shot 10-notification

echo "== upload screenshots =="
TAG="ui-shots"
API="https://api.github.com/repos/mehrabalilm/mehrabalilm.github.io"
REL=$(curl -s -H "Authorization: Bearer $GITHUB_TOKEN" "$API/releases/tags/$TAG")
RID=$(echo "$REL" | grep -o '"id": *[0-9]*' | head -1 | grep -o '[0-9]*')
if [ -z "$RID" ]; then
  RID=$(curl -s -X POST -H "Authorization: Bearer $GITHUB_TOKEN" -H "Content-Type: application/json" \
    -d "{\"tag_name\":\"$TAG\",\"name\":\"لقطات شاشة التطبيق\",\"prerelease\":true}" \
    "$API/releases" | grep -o '"id": *[0-9]*' | head -1 | grep -o '[0-9]*')
fi
echo "release=$RID"
# احذف أي أصل قديم بنفس الاسم ثم ارفع الجديد
for f in "$SHOTS"/*.png; do
  n=$(basename "$f")
  curl -s -X POST -H "Authorization: Bearer $GITHUB_TOKEN" \
    -H "Content-Type: image/png" --data-binary "@$f" \
    "https://uploads.github.com/repos/mehrabalilm/mehrabalilm.github.io/releases/$RID/assets?name=$n" \
    | grep -o '"name": *"[^"]*"' | head -1
done
ls -l "$SHOTS"
