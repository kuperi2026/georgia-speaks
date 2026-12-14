# Georgia Speaks · ახალი Android ფოტოგიდი

**[ჩამოტვირთე ახალი Georgia Speaks APK](https://raw.githubusercontent.com/kuperi2026/georgia-speaks/main/downloads/Georgia-Speaks-Guide.apk)** · [რა მუშაობს და როგორ ავაწყოთ](photo-guide/GUIDE-ANDROID.md)

მწვანე ხატულა · უხმო საცდელი ფოტოგიდი · ცალკე აპი. ძველი ლურჯი GS Photos-ის წაშლა არ გჭირდება.
ქვემოთ არის ძველი აპის დოკუმენტაცია.

---

**[ჩამოტვირთე GS Photos 0.7.1 Android-ისთვის](https://raw.githubusercontent.com/kuperi2026/georgia-speaks/main/downloads/Georgia-Speaks.apk)**

გახსენი გადმოწერილი APK და დააყენე. თუ უკვე გაქვს GS Photos 0.6.1 ან 0.7.0, აირჩიე „განახლება“. თუ მხოლოდ ძველი Georgia Speaks გაქვს, ახალი აპი ცალკე ლურჯი ხატულით გამოჩნდება. Messenger-იდან ბმული შეგიძლია Chrome-ში გახსნა. ანგარიშში შესვლა საჭირო არ არის.

ლურჯი ხაზი გიჩვენებს დარჩენილ გზას, ნაცრისფერი კი გავლილს. მანძილი ითვლება მონიშნული მარშრუტის გასწვრივ.

მასალა ავტომატურად ახლდება აპის გახსნისას და ყოველ 5 წუთში, სანამ აპი ეკრანზეა. ინტერნეტის გარეშე ბოლო შენახული ვერსია დარჩება. Android-ის პროგრამული განახლება ცალკე დაყენებას მოითხოვს. გზის დრო და მანძილი საორიენტაციოა. მძღოლმა წაიკითხოს მხოლოდ გაჩერებისას.

[საწყისი კოდი და გამოქვეყნების ინსტრუქცია](photo-guide/README.md) · [მასალის განახლებები](photo-guide/feed/guide.json)

Android 6+ · ge.georgiaspeaks.photos · version code 9 · test signature · APK SHA-256

`e3250cfd60266accf4388ad252f89a2fb9befd6a2db22db3231bab29954e6411`

---

## Previous Android audio pilot · 0.3

**[ჩამოტვირთე Android APK 0.3](https://raw.githubusercontent.com/kuperi2026/georgia-speaks/main/downloads/Georgia-Speaks-Android-Pilot-0.3.apk)** · **[პროექტის ცვლილებები](CHANGELOG.md)** · **[თბილისი–ყაზბეგის სრული გეგმა](routes/tbilisi-kazbegi/README.md)**

Android-ზე გადმოწერე და გახსენი APK. საცდელად აირჩიე **Try virtual drive**, შემდეგ **Next stop**. Android-ის დაყენებასა და ინგლისური აუდიოს მოსმენას ChatGPT ანგარიში არ სჭირდება.

An offline-first audio-guide pilot, separate from the old Android preview. No ads, accounts, analytics, API keys, or internet permission. This build does not navigate for the driver.

## Run
Install the pilot APK (Android 6+). It has a different package ID from v0.1, so it can coexist with that preview. Open **Try virtual drive**, then **Next stop** to hear the Mtskheta story. All 11 pilot stories include bundled English, Georgian and Russian offline MP3 audio. The voices are provisional: English was synthesized with Flite and Georgian/Russian with eSpeak NG. No voice service or ChatGPT sign-in is needed.

For a passenger-operated field test, select **Start GPS tour** before driving and allow precise location. The pilot requests GPS in a foreground service, expects northbound travel, and uses a two-fix approach rule. Road alignment, GPS trigger boundaries, performance on a locked screen, and Bluetooth still require a real-device road test. Approximate route points and distances are editorial, not turn-by-turn navigation. **End tour** stops listening for GPS and clears the trip session.

## Build from source
Android SDK 35 and JDK 17 or newer with Gradle 8.9: `gradle :app:assembleDebug`. Original premium artwork and original audio were not available in this source. This version uses a temporary original vector mark instead. The fuller Kazbegi catalog has 59 entries, and Explore Georgia includes 46 place cards in 12 sections; neither catalog implies new audio or geofences. Not a countrywide audio product. No admin panel, driver QR synchronization, iOS release, billing, or store submission in this pilot.

## Editorial sources
- UNESCO, [Historical Monuments of Mtskheta](https://whc.unesco.org/en/list/708)
- Georgian National Tourism Administration, [Tbilisi](https://georgia.travel/cities-towns/tbilisi), [Tbilisi Sulfur Baths](https://georgia.travel/tbilisi-sulfur-baths), [Jvari Pass Travertine](https://georgia.travel/jvari-pass-travertine-national-monument) and [Main Cities and Towns](https://georgia.travel/why-georgia-main-cities-towns).
- The reference scripts are original and the coordinates/road distances are placeholders for field verification. The route-plan.json file is an editorial outline for the remaining stories.
Alternative dependency-free SDK build: `tools/build-pilot.sh` with JDK, Python 3, and Android SDK 35/build-tools 35.0.0.

## Verification completed
The APK certificate and archive were verified with Android SDK tools. The 0.2 audio files decoded; see 0.3 changelog and beta checklist for the current build. A 390 px Chromium smoke test verified route rendering, Tbilisi and Mtskheta playback, pause, all three UI languages and GPS gating in browser mode. The Java GPS rule passed a Mtskheta northbound fixture plus reverse, jitter, poor accuracy and single-fix cases. No real phone or on-road validation was performed.

## New development tracks

- [Next.js + Capacitor architecture](next-architecture/README.md), four-language local demo, offline audio, PostGIS/RLS migration and tests. Does not replace the 0.3 APK.
- [Mtskheta English voice and photography preview](episodes/mtskheta-english/README.md), 2:40 with three real photographs.
