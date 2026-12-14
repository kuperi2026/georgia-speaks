# Georgia Speaks · GS Photos 0.6.1

[ჩამოტვირთე Android APK](https://raw.githubusercontent.com/kuperi2026/georgia-speaks/main/downloads/Georgia-Speaks-Photos-0.6.1.apk)

ეს ვერსია ტელეფონში ძველი Georgia Speaks-ის გვერდით ყენდება. აქვს ცალკე ლურჯი ხატულა GS Photos. ძველი აპის წაშლა საჭირო არ არის.

## Build

Use Android SDK 35, JDK 17 and Gradle 8.9 in the photo-guide directory. Run `gradle :app:assembleDebug` or `bash tools/build-pilot.sh` for the SDK-only test build. Use a private test keystore outside the repository. A local build with a different signing key cannot replace the distributed APK in place. No private signing keys are distributed. Package ID is ge.georgiaspeaks.photos, version code 7. Open preview/index.html for the browser interface. Android location behavior and trigger boundaries require a road test.

## ბიზნესის დამატება

partners.csv-ში თითო პარტნიორს ერთი სტრიქონი ეკუთვნის. enabled სვეტში ჩაწერეთ yes, სახელწოდება ჩაწერეთ name-ში, type-ის შესაძლო მნიშვნელობებია hotel, food, shop, tour და other. lat და lon არის რეალური განედი და გრძედი. description არის საჯარო შეთავაზების მოკლე ტექსტი. from და to სვეტებში მიუთითეთ დაწყებისა და დასრულების თარიღები YYYY-MM-DD ფორმატით, ორივე დღის ჩათვლით (UTC). გაუშვით python3 partners.py და ხელახლა ააგეთ აპი. ჩანაწერები აისახება რუკაზე და ძიებაში წარწერით „რეკლამა“. მიმდინარე ფაილი ცარიელია. სერვერზე გამოქვეყნება, ანგარიშსწორება და დისტანციური მართვა არ არის ჩართული.

## Coverage and license

59 reference pins including detours and hiking destinations, 11 sequential photo triggers. Approximate GPS gap is straight-line. Remaining drive time and distance use estimated leg lengths scaled by radial progress, without road matching, traffic, or closures. This is not navigation. Verify pins and trigger radii in the field, especially trail references. The road and river layer is an extract from OpenStreetMap contributors via Geofabrik, ODbL 1.0 https://www.openstreetmap.org/copyright and https://opendatacommons.org/licenses/odbl/1-0/. The derived map database is provided in preview/geo.js under ODbL. Wikimedia Commons image credits and license URLs are in the app. Primary route text is Georgian and English. Russian retains shorter summaries. Regional stories are English.
