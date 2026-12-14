#!/usr/bin/env bash
# Run on the original GS Photos release computer. Signer secrets remain there.
set -euo pipefail
if [ "$#" -ne 3 ]; then
  printf '%s\n' 'Usage: bash tools/sign-in-place.sh CANDIDATE.unsigned.apk ORIGINAL_KEYSTORE OUTPUT.apk' >&2
  exit 2
fi
candidate="$1"; key="$2"; output="$3"
case "$candidate" in *.unsigned.apk) ;; *) echo 'Expected .unsigned.apk input' >&2; exit 2 ;; esac
[ -f "$candidate" ] && [ -f "$key" ] && [ ! -e "$output" ]
bin="${ANDROID_HOME:?Set ANDROID_HOME}/build-tools/35.0.0"
badging="$("$bin/aapt" dump badging "$candidate")"
grep -q "^package: name='ge.georgiaspeaks.photos' versionCode='10'" <<<"$badging" || { echo 'Not the intended in-place candidate.' >&2; exit 2; }
dir="$(mktemp -d)"; trap 'rm -rf "$dir"' EXIT
"$bin/apksigner" sign --ks "$key" --out "$dir/signed.apk" "$candidate"
cert="$("$bin/apksigner" verify --print-certs "$dir/signed.apk" | awk '/^Signer #1 certificate SHA-256 digest:/{print $NF}')"
expected=1420a98eda31f8f19ed02367fa3271d97f90073608de44e04dcce22599f73d08
if [ "$cert" != "$expected" ]; then
  echo 'Signature does not match the existing GS Photos app. No release APK was written.' >&2
  exit 3
fi
install -m 0644 "$dir/signed.apk" "$output"
printf '%s\n' "Verified compatible signer: $output"
