#!/usr/bin/env bash
# Verify a candidate against the current published green-app APK.
set -euo pipefail
if [ "$#" -ne 2 ]; then
  echo "Usage: bash tools/verify-guide-update.sh CURRENT.apk CANDIDATE.apk" >&2
  exit 2
fi
B="${ANDROID_HOME:?Set ANDROID_HOME}/build-tools/35.0.0"
expected=3f4f045078d247dacba771975d9916f2eb1648480c5b3e29fd4cc430a197c6d9
package=ge.georgiaspeaks.guide
fail(){ printf '%s\n' "$*" >&2; exit 1; }
verify(){
  local file="$1" label="$2" info line id code certs
  [ -s "$file" ] || fail "$label APK is missing or empty."
  info="$("$B/aapt" dump badging "$file")" || fail "$label APK metadata could not be read."
  line="$(awk '/^package: / { print; exit }' <<< "$info")"
  id="$(sed -n "s/^package: name='\([^']*\)'.*/\1/p" <<< "$line")"
  code="$(sed -n "s/.* versionCode='\([0-9]*\)'.*/\1/p" <<< "$line")"
  [ "$id" = "$package" ] || fail "$label has the wrong app ID: $id"
  [[ "$code" =~ ^[1-9][0-9]{0,9}$ ]] || fail "$label has an invalid version code."
  certs="$("$B/apksigner" verify --print-certs "$file")" || fail "$label APK signature is invalid."
  certs="$(awk '/^Signer #[0-9]+ certificate SHA-256 digest:/ { print tolower($NF) }' <<< "$certs")"
  [ "$certs" = "$expected" ] || fail "$label does not have the published green app signer."
  printf '%s\n' "$code"
}
current="$(verify "$1" Published)"
candidate="$(verify "$2" Candidate)"
(( 10#$candidate > 10#$current )) || fail "Candidate code $candidate must be higher than published code $current."
printf '%s\n' "Verified $package: version code $current → $candidate and the original green app signer. An on-device Update test is still required."
