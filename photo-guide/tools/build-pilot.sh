#!/usr/bin/env bash
# Build with the stock Android SDK and Java, without downloading Gradle dependencies.
# Optional: set PILOT_KEYSTORE to a test-only keystore with alias "pilot" and password "android".
set -euo pipefail
cd "$(dirname "$0")/.."
A="${ANDROID_HOME:?Set ANDROID_HOME}/platforms/android-35/android.jar"
B="$ANDROID_HOME/build-tools/35.0.0"
OUT="${1:-$PWD/Georgia-Speaks-Photos-0.7.1.apk}"
case "$OUT" in /*) ;; *) OUT="$PWD/$OUT";; esac
W="$(mktemp -d)"; trap 'rm -rf "$W"' EXIT
export W
APP_ID=ge.georgiaspeaks.photos
VERSION_CODE=9
VERSION_NAME=0.7.1
modes=$((${NEW_GUIDE:-0}+${DESIGN_PREVIEW:-0}+${IN_PLACE_CANDIDATE:-0}))
if [ "$modes" -gt 1 ]; then echo 'Choose one build mode.' >&2; exit 2; fi
if [ "${NEW_GUIDE:-0}" = 1 ]; then
  APP_ID=ge.georgiaspeaks.guide
  VERSION_CODE="${GUIDE_VERSION_CODE:?Set the next guide version code}"
  VERSION_NAME="${GUIDE_VERSION_NAME:?Set the next guide version name}"
  : "${GUIDE_PREVIOUS_APK:?Set the absolute path to the current published green APK}"
  [[ "$GUIDE_PREVIOUS_APK" = /* ]] && [ -s "$GUIDE_PREVIOUS_APK" ] || { echo 'Missing published green APK' >&2; exit 2; }
  [[ "$VERSION_CODE" =~ ^[1-9][0-9]{0,9}$ ]] || { echo 'Invalid guide version code' >&2; exit 2; }
  [ ! -e "$OUT" ] || { echo 'Refusing to overwrite an existing APK' >&2; exit 2; }
  : "${GUIDE_KEYSTORE:?Set the persistent new-guide signing keystore}"
  : "${GUIDE_PASSWORD_FILE:?Set a private password file}"
  test -r "$GUIDE_KEYSTORE" && test -r "$GUIDE_PASSWORD_FILE"
  export NEW_GUIDE
elif [ "${DESIGN_PREVIEW:-0}" = 1 ]; then
  APP_ID=ge.georgiaspeaks.photos.designpreview
  VERSION_CODE=1
  VERSION_NAME=0.8-design-preview
  : "${PILOT_KEYSTORE:?Set a separate design-preview test keystore}"
elif [ "${IN_PLACE_CANDIDATE:-0}" = 1 ]; then
  VERSION_CODE=10
  VERSION_NAME=0.8.0-beta1
  : "${1:?Provide an output filename ending in .unsigned.apk}"
  case "$OUT" in *.unsigned.apk) ;; *) echo 'Use a .unsigned.apk output filename' >&2; exit 2;; esac
fi
if [ "${DESIGN_PREVIEW:-0}" = 1 ] && [ "${IN_PLACE_CANDIDATE:-0}" = 1 ]; then
  echo 'Choose either design preview or in-place candidate, not both.' >&2; exit 2
fi
export APP_ID
mkdir -p "$W/classes" "$W/dex"
python3 - <<'PY'
import os
from pathlib import Path
source=Path('app/src/main/AndroidManifest.xml').read_text()
source=source.replace('<manifest ', '<manifest package="' + os.environ['APP_ID'] + '" ',1)
if os.environ['APP_ID'] == 'ge.georgiaspeaks.guide':
    source=source.replace('android:label="GS Photos"','android:label="Georgia Speaks"')
if os.environ['APP_ID'].endswith('.designpreview'):
    source=source.replace('android:label="GS Photos"','android:label="GS Photos Preview"')
for name in ('MainActivity','DriveService'):
    source=source.replace('android:name=".'+name+'"','android:name="ge.georgiaspeaks.preview.'+name+'"')
(Path(os.environ['W'])/'AndroidManifest.xml').write_text(source)
PY
find app/src/main/java -name '*.java' -print0 | xargs -0 javac --release 8 -cp "$A" -d "$W/classes"
jar cf "$W/classes.jar" -C "$W/classes" .
"$B/d8" --min-api 23 --lib "$A" --output "$W/dex" "$W/classes.jar"
assets=preview
res=app/src/main/res
if [ "${NEW_GUIDE:-0}" = 1 ]; then
  cp -a preview "$W/guide-assets"
  cp -a app/src/main/res "$W/guide-res"
  cp app/src/main/res/drawable/guide_logo.xml "$W/guide-res/drawable/logo.xml"
  python3 tools/bundle-initial-feed.py "$W/guide-assets"
  assets="$W/guide-assets"
  res="$W/guide-res"
fi
"$B/aapt2" compile --dir "$res" -o "$W/compiled.zip"
"$B/aapt2" link -I "$A" --manifest "$W/AndroidManifest.xml" --min-sdk-version 23 --target-sdk-version 34 --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" -0 mp3 -A "$assets" -o "$W/base.apk" "$W/compiled.zip"
python3 - <<'PY'
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import os
d=Path(os.environ['W'])
with ZipFile(d/'base.apk','a',compression=ZIP_DEFLATED) as z:
    for p in sorted((d/'dex').glob('*.dex')):
        z.write(p,p.name)
PY
"$B/zipalign" -f 4 "$W/base.apk" "$W/aligned.apk"
if [ "${IN_PLACE_CANDIDATE:-0}" = 1 ]; then
  install -m 0644 "$W/aligned.apk" "$OUT"
  printf '%s\n' 'Unsigned candidate only. Sign with the original GS Photos signing key before installing.'
  exit 0
fi
if [ "${NEW_GUIDE:-0}" = 1 ]; then
  "$B/apksigner" sign --ks "$GUIDE_KEYSTORE" --ks-key-alias guide --ks-pass "file:$GUIDE_PASSWORD_FILE" --out "$W/guide-candidate.apk" "$W/aligned.apk"
  bash tools/verify-guide-update.sh "$GUIDE_PREVIOUS_APK" "$W/guide-candidate.apk"
  install -m 0644 "$W/guide-candidate.apk" "$OUT"
  exit 0
fi
KS="${PILOT_KEYSTORE:-$HOME/.android/georgia-speaks-photos-test.keystore}"
if [ ! -f "$KS" ]; then
  mkdir -p "$(dirname "$KS")"
  keytool -genkeypair -keystore "$KS" -storepass android -keypass android -alias pilot -dname 'CN=Georgia Speaks pilot only' -keyalg RSA -keysize 2048 -validity 10950
fi
"$B/apksigner" sign --ks "$KS" --ks-pass pass:android --key-pass pass:android --out "$OUT" "$W/aligned.apk"
"$B/apksigner" verify --verbose "$OUT"

