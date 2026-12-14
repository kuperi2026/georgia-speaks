# Georgia Speaks · Tbilisi–Kazbegi Android pilot

**[ჩამოტვირთე Android APK 0.2](https://raw.githubusercontent.com/kuperi2026/georgia-speaks/main/downloads/Georgia-Speaks-Android-Pilot-0.2.apk)** · **[პროექტის ცვლილებები](CHANGELOG.md)** · **[თბილისი–ყაზბეგის სრული გეგმა](routes/tbilisi-kazbegi/README.md)**

Android-ზე გადმოწერე და გახსენი APK. საცდელად აირჩიე **Try virtual drive**, შემდეგ **Next stop**. Android-ის დაყენებასა და ინგლისური აუდიოს მოსმენას ChatGPT ანგარიში არ სჭირდება.

An offline-first audio-guide pilot, separate from the old Android preview. No ads, accounts, analytics, API keys, or internet permission. This build does not navigate for the driver.

## Run
Install the pilot APK (Android 6+). It has a different package ID from v0.1, so it can coexist with that preview. Open **Try virtual drive**, then **Next stop** to hear the Mtskheta story. The English track is included; other languages have short translated text and depend on a compatible offline device voice for playback. The English audio is provisional, synthesized with Flite, not professional narration.

For a passenger-operated field test, select **Start GPS tour** before driving and allow precise location. The pilot requests GPS in a foreground service, expects northbound travel, and uses a two-fix approach rule. Road alignment, GPS trigger boundaries, performance on a locked screen, and Bluetooth still require a real-device road test. Approximate route points and distances are editorial, not turn-by-turn navigation. **End tour** stops listening for GPS and clears the trip session.

## Build from source
Android SDK 35 and JDK 17 or newer with Gradle 8.9: `gradle :app:assembleDebug`. Original premium artwork and original audio were not available in this source. This version uses a temporary original vector mark instead. There are 11 scripts, not 50 finished recordings; no admin panel, driver QR synchronization, iOS release, billing, or store submission in this pilot.

## Editorial sources
- UNESCO, [Historical Monuments of Mtskheta](https://whc.unesco.org/en/list/708)
- Georgian National Tourism Administration, [Tbilisi](https://georgia.travel/cities-towns/tbilisi), [Tbilisi Sulfur Baths](https://georgia.travel/tbilisi-sulfur-baths), [Jvari Pass Travertine](https://georgia.travel/jvari-pass-travertine-national-monument) and [Main Cities and Towns](https://georgia.travel/why-georgia-main-cities-towns).
- The reference scripts are original and the coordinates/road distances are placeholders for field verification. The route-plan.json file is an editorial outline for the remaining stories.
Alternative dependency-free SDK build: `tools/build-pilot.sh` with JDK, Python 3, and Android SDK 35/build-tools 35.0.0.

## Verification completed
The APK certificate and archive were verified with Android SDK tools. All 11 packaged MP3s decoded. A 390 px Chromium smoke test verified route rendering, Tbilisi and Mtskheta playback, pause, all three UI languages and GPS gating in browser mode. The Java GPS rule passed a Mtskheta northbound fixture plus reverse, jitter, poor accuracy and single-fix cases. No real phone or on-road validation was performed.
