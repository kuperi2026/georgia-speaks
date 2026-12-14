# Georgia Speaks · GS Photos 0.7.1

[ჩამოტვირთე Android APK](https://raw.githubusercontent.com/kuperi2026/georgia-speaks/main/downloads/Georgia-Speaks.apk)

ეს ვერსია ტელეფონში ძველი Georgia Speaks-ის გვერდით ყენდება. აქვს ცალკე ლურჯი ხატულა GS Photos. ძველი აპის წაშლა საჭირო არ არის.

## Build

Use Android SDK 35, JDK 17 and Gradle 8.9 in the photo-guide directory. Run `gradle :app:assembleDebug` or `bash tools/build-pilot.sh` for the SDK-only test build. Use a private test keystore outside the repository. A local build with a different signing key cannot replace the distributed APK in place. No private signing keys are distributed. Package ID is ge.georgiaspeaks.photos, version code 9. Open preview/index.html for the browser interface. Android location behavior and trigger boundaries require a road test.

## მასალის ავტომატური განახლება

აპი გახსნისას და ეკრანზე ყოფნისას ყოველ 5 წუთში კითხულობს [guide.json](feed/guide.json)-ს. ახალი მასალა პირდაპირ ჩნდება შესაბამის ადგილას. ინტერნეტის გარეშე წინა ასლი რჩება. მდებარეობა GitHub-ზე არ იგზავნება. GitHub-ის ქეშმა ცვლილება შეიძლება რამდენიმე წუთით დააყოვნოს.

## Publish content without rebuilding

Edit photo-guide/feed/guide.json on main. The feed is a cumulative snapshot of additions and overrides relative to the packaged content. Keep schema 1 and increment revision for every publication, including reversions. Include all arrays even when empty. Do not change a published revision in place. The app does not run scripts from the feed. APK changes still require Android installation.

- stories supports an existing stop id and optional story, brief and question maps in ka, en and ru. A photo appears in the expanded story.
- places uses an existing zero-based index into the flattened 59-place catalog. Omit index to append a pin with ka, en, lat, lon, mode (visit, hike, branch, city or drive), descriptionKa and descriptionEn. New pins do not change the eleven GPS chapter triggers.
- regions supports zero-based index, title and en for an existing regional entry.
- For a JPEG attachment, publish feed/<lowercase sha256>.jpg first. Include that hash in photos and set photo and credit in the entry. Keep the manifest below 750000 bytes, each JPEG below 1800000 bytes and all JPEGs together below 8 MB. Use rights-cleared material.
- partners entries require enabled true, name, lat, lon, type (hotel, food, tour, shop or other), description, from and to (inclusive ISO dates in UTC). Active listings are marked as sponsored. The bundled partners.csv is only for offline builds. No billing service is connected.
- The app requests data from the public repository over HTTPS. It verifies image hashes and caches the complete snapshot atomically. The first revision adds Svetitskhoveli and Samtavro images to the Mtskheta route. No real advertisers are included.

## Coverage and license

59 reference pins including detours and hiking destinations, 11 sequential photo triggers. The blue line is a fixed northbound route including bends, from Old Tbilisi via the S1 and S3 to Gergeti. Remaining distance is measured along this route from the projected GPS position, including a continuity check between fixes. Markers for roadside chapters refer to the nearest road position, not the door of the landmark. The app hides estimates when the route cannot be matched. Time uses planned leg durations, excluding traffic, closures and stops. Nearby places still use straight-line distances. Run node tests/road.cjs from photo-guide to exercise the route. This is not navigation. Verify pins and trigger radii in the field, especially trail references. The road and river layer is an extract from OpenStreetMap contributors via Geofabrik, ODbL 1.0 https://www.openstreetmap.org/copyright and https://opendatacommons.org/licenses/odbl/1-0/. The derived map database is provided in preview/geo.js and preview/highway.js under ODbL. Wikimedia Commons image credits and license URLs are in the app. Primary route text is Georgian and English. Russian retains shorter summaries. Regional stories are English.
