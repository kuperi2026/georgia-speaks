# GS Photos 0.8.0-beta1 · in-place design handoff

This branch keeps the installed app's identity `ge.georgiaspeaks.photos`, with code 10 (0.7.1 uses code 9). It changes the bundled Map, Stops and Explore Georgia screens, not the live feed format. The separate design preview package and its test key **cannot** update the existing app. Keep the existing public APK unchanged until a compatible signed candidate is tested.

On the original GS Photos build machine, from the **photo-guide** directory:

```sh
IN_PLACE_CANDIDATE=1 bash tools/build-pilot.sh /tmp/GS-Photos-0.8.0-beta1.unsigned.apk
bash tools/sign-in-place.sh \
  /tmp/GS-Photos-0.8.0-beta1.unsigned.apk \
  "${ORIGINAL_GS_PHOTOS_KEYSTORE:?Set the original keystore path on the signing machine}" \
  /tmp/GS-Photos-0.8.0-beta1.apk
```

Use JDK 17+ and Android SDK 35/build-tools 35.0.0. The signing script asks for the original keystore credentials locally and checks the generated artifact against the published 0.7.1 signer before writing the output. Do not upload the keystore or credentials to GitHub or chat. Do not use a replacement test key or uninstall 0.7.1 to work around a mismatch. If the original key has multiple entries, select the GS Photos entry in the local signing tool and compare its certificate using `apksigner verify --print-certs` before distribution.

Install the verified candidate on a phone that already has 0.7.1 and confirm it says **Update**, not that it requires removal. Confirm saved language, cached guide data, all three tabs, and fresh feed sync. Keep this a test build until GPS behavior is checked on a physical Android phone. Content continues to auto-refresh; installing this UI requires a one-time Android update, not a reinstall from scratch.
