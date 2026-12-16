#!/bin/bash
# Runs INSIDE reactivecircus/android-emulator-runner (emulator already booted).
# Takes 390x844 screenshots of every screen and uploads them to a release.
set -uo pipefail
APP="$(cd "$(dirname "$0")" && pwd)"
APK="$APP/out/MehrabAlilm-1.0.apk"
SHOTS="$APP/out/shots"
mkdir -p "$SHOTS"
adb root > /dev/null 2>&1 || true
adb shell settings put global auto_time_zone 0 || true
adb shell setprop persist.sys.timezone Africa/Cairo || true
adb shell "su 0 setprop persist.sys.timezone Africa/Cairo" > /dev/null 2>&1 || true
adb emu geo fix 31.2355 30.0442 > /dev/null 2>&1 || true
sleep 2
echo "device time: $(adb shell date)"
echo "device tz: $(adb shell getprop persist.sys.timezone)"
adb shell wm size 390x844 || true
adb shell wm density 160 || true
adb shell settings put global window_animation_scale 0 || true
adb shell settings put global transition_animation_scale 0 || true
adb shell settings put global animator_duration_scale 0 || true
sleep 2
adb install -r -g "$APK"
adb shell pm grant com.mehrabalilm.app android.permission.ACCESS_FINE_LOCATION || true
adb shell pm grant com.mehrabalilm.app android.permission.POST_NOTIFICATIONS || true
adb shell am start -n com.mehrabalilm.app/.MainActivity
sleep 14

shot() { adb exec-out screencap -p > "$SHOTS/$1.png"; echo "shot $1 $(stat -c%s "$SHOTS/$1.png")"; }

shot 01-home
adb shell am start -n com.mehrabalilm.app/.MainActivity --es open adhkar; sleep 3; shot 02-adhkar
adb shell input tap 280 160; sleep 3; shot 03-adhkar-list
adb shell am force-stop com.mehrabalilm.app; sleep 1
adb shell am start -n com.mehrabalilm.app/.MainActivity; sleep 4
adb shell input tap 195 812; sleep 8; shot 04-mushaf
adb shell input tap 273 812; sleep 4; shot 05-mutoon
adb shell am start -n com.mehrabalilm.app/.MainActivity --es open reciters; sleep 4; shot 06-reciters
adb shell am start -n com.mehrabalilm.app/.MainActivity --es open qibla; sleep 4; shot 07-qibla
adb shell am start -n com.mehrabalilm.app/.MainActivity --es open tuhfa; sleep 4; shot 08-tuhfa
adb shell input tap 39 812; sleep 3; shot 09-more
adb shell cmd uimode night no > /dev/null 2>&1; sleep 2
adb shell cmd statusbar expand-notifications; sleep 3; shot 10-notification-day
adb shell cmd statusbar collapse > /dev/null 2>&1; sleep 1
adb shell cmd uimode night yes > /dev/null 2>&1; sleep 35
adb shell cmd statusbar expand-notifications; sleep 3; shot 11-notification-night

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
ls -l "$SHOTS"
