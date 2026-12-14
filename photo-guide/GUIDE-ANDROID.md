# Georgia Speaks · ახალი Android აპი

**[ჩამოტვირთე Georgia Speaks APK](https://raw.githubusercontent.com/kuperi2026/georgia-speaks/main/downloads/Georgia-Speaks-Guide.apk)**

ეს არის ახალი, დამოუკიდებელი აპი: მწვანე ხატულა, სახელი **Georgia Speaks**. ლურჯი **GS Photos** არ იცვლება და მისი წაშლა საჭირო არ არის. APK ანგარიშის გარეშე იტვირთება. თუ Messenger-ის შიდა ბრაუზერი ჩამოტვირთვას არ იწყებს, გახსენი ბმული Chrome-ში.

## რა მუშაობს პირველ საცდელ ვერსიაში

- სამი ცალკე ჩანართი: რუკა, გაჩერებები და აღმოაჩინე საქართველო.
- ჩართვადი GPS. თბილისი–ყაზბეგის მონიშნულ გზაზე ჩანს სავარაუდო დრო და დარჩენილი მანძილი. გზიდან გადახვევისას პროგნოზი იმალება.
- 11 ფოტოამბავი, 59 ადგილის კატალოგი, მცხეთისა და ჯვრის ამბები და ბოლო შემოწმებული მასალა პირველივე გაშვებაზე ინტერნეტის გარეშეც. GPS-ს თავად ირჩევ და ხმოვანი დაკვრა არ არის.
- ქართული, ინგლისური და რუსული ინტერფეისი. რეგიონების ზოგი ტექსტი ჯერ ინგლისურია. ოთხი დანარჩენი ენა და ქვეყნის სხვა GPS მარშრუტები ჯერ არ არის დასრულებული.
- ტექსტი და ფოტო ავტომატურად ახლდება იმავე GitHub feed-იდან, როცა აპს გახსნი ან ეკრანზე რამდენიმე წუთით დატოვებ. პროგრამული და დიზაინის ცვლილებები Android-ის ვერსიის განახლებას მოითხოვს.

ეს საცდელი ფოტოგიდია, არა ავტომობილის ნავიგაცია. დრო არ ასახავს საცობს ან დროებით დაკეტილ გზას. რეალურ გზაზე Android GPS-ის შემოწმება ჯერ საჭიროა. მძღოლმა გრძელი ტექსტი მხოლოდ გაჩერებისას წაიკითხოს.

## რუკის მონაცემები და ლიცენზია

© [OpenStreetMap-ის მონაწილეები](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). საქართველოს მონაცემები აღებულია [Geofabrik-ის ამონაწერიდან](https://download.geofabrik.de/europe/georgia/). გამოქვეყნებულ მწვანე APK-ში გამოყენებული მონაცემები: [ფონის ხაზები და ადგილები](https://raw.githubusercontent.com/kuperi2026/georgia-speaks/5ff82629e5c97d5630d2d980bbd385127fa43e09/photo-guide/preview/geo.js) და [თბილისი–ყაზბეგის გზის გეომეტრია](https://raw.githubusercontent.com/kuperi2026/georgia-speaks/5ff82629e5c97d5630d2d980bbd385127fa43e09/photo-guide/preview/highway.js). ფოტოებისა და ტექსტის წყაროები ცალკეა მითითებული.

When changing the bundled geometry, update both pinned source URLs in this document and the in-app map credits to an immutable commit with byte-identical copies of the new files. Record the input extract and generation method for future updates.

## Build

From `photo-guide`, with JDK 17 or newer and Android SDK 35/build-tools 35.0.0:

```sh
GUIDE_PREVIOUS_APK=/absolute/path/to/current-published-Georgia-Speaks-Guide.apk \
GUIDE_VERSION_CODE=2 GUIDE_VERSION_NAME=1.0-beta2 NEW_GUIDE=1 \
bash tools/build-pilot.sh /tmp/Georgia-Speaks-Guide-candidate.apk
```

Set `GUIDE_KEYSTORE` and `GUIDE_PASSWORD_FILE` to the release workspace's private files before building. The pinned signing alias is `guide`. The new application ID is `ge.georgiaspeaks.guide`. Do not publish either signing file. Future binary releases must use the same signer and a higher version code. The separate preview and old GS Photos release are not interchangeable. Use the exact current public APK for the comparison, and increment the example version if code 2 has already shipped. The build checks the package name, pinned signing certificate and higher version code before writing the output. Check the candidate on a physical Android device with the current green APK still installed: it must offer an **Update** and keep data. Do not change the public download until this test passes. The [December 15 beta checklist](nationwide/BETA-DEC-15.md) has the sharing text and device checks.

`node tests/road.cjs` exercises road matching and progress. `python tests/redesign-smoke.py` (with Python Playwright and Chromium) covers map/stop/country tabs, choosing the right pin, optional GPS and the off-route state at three screen widths. The build packages the checked feed manifest and validates the hashes of its images. See [the nationwide plan](nationwide/PLAN.md) for the seven-language roadmap.

Published APK SHA-256: `6340b76779668e6f8e1fb0c16dfbd4fa7c866c4fdaeccaaff09249939e43f7ec`.
