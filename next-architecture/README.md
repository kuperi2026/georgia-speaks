# Georgia Speaks · Next.js + Capacitor

A separate project from the Android 0.3 beta. The existing APK is not replaced. This project uses Next.js App Router, TypeScript, Tailwind, Capacitor, Supabase/PostGIS, HTML Audio, Cache Storage and IndexedDB.

## Run the actual desktop demo

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`, select English, Russian, French or Georgian, open the Kazbegi route, then **Start tour → Simulate next stop**. There are three recorded previews in each language; the fourth story exercises the locked upgrade dialog without taking payment. The new English Mtskheta episode is included. The demo deliberately does not request GPS. Run a production build and serve `out/` from the origin root over HTTPS (or localhost) to test an offline page reload; dev builds do not install a service worker.

```text
src/app/layout.tsx                 App Router layout and metadata
src/app/page.tsx                   Static application route
src/app/globals.css                Tailwind and global styles
src/components/App.tsx             First-launch language, route cards, sign-in, offline route metadata
src/components/TourPlayer.tsx      Download gate, tour session, audio queue, GPS and simulation, upgrade dialog
src/lib/supabase.ts                Catalog, entitlement reading, authorized Storage audio manifest
src/lib/geofencing.ts              Haversine, Capacitor/web location, Cache Storage + IndexedDB
src/lib/demo.ts                    Real, self-contained desktop tour and locked-story fixture
public/demo/                       12 MP3s and actual Mtskheta cover photo
supabase/migrations/               PostGIS, RLS, Storage policies and nearby lookup
scripts/prepare-web-export.mjs     Generates service worker for offline site shell
scripts/configure-native.mjs       Idempotent Android/iOS background configuration
tests/                             Unit tests and optional browser smoke test
capacitor.config.ts                Android/iOS native configuration
```

## Connect your Supabase project

1. Copy `.env.example` to `.env.local`. Set `NEXT_PUBLIC_SUPABASE_URL` and the publishable key. Never put a service-role key in the app. Configured environments do not fall back to fake route rows when a request fails.
2. Run the checked-in migration on a new Supabase project. It assumes PostGIS in `extensions`. If an existing project installed it elsewhere, reconcile the extension schema before applying. Compile/deploy it on a staging project and run your access matrix before production.
3. Insert route and point records with `is_published=false` while editing. `title` and `description` use keys en, ru, fr, ka. Use 1-based contiguous `sort_order`; the first three are generated as free previews. Upload only these preview files to **georgia-preview-audio**, then write its HTTPS public object URLs to the point's locale columns.
4. For each paid translation upload `<route_id>/<story_id>/<language>.mp3` to **georgia-paid-audio** and insert the matching `story_audio` metadata row. Keep paid columns on `story_points` null. The browser requests signed URLs under the authenticated user JWT just before caching. Public preview links are not payment entitlements. Validate that no other permissive Storage policy grants access to the private bucket; policies combine with OR.
5. Publish the route after verifying all intended locale recordings. Existing Supabase users can sign in with email/password. You can set `NEXT_PUBLIC_UPGRADE_URL` to your HTTPS checkout entry; the app opens it with route and language. No checkout provider was selected. **Do not grant entitlements from the client or the redirect.** Grant or revoke through a trusted server after checking the provider's signed event and matching the route, account, amount, currency and unique payment ID. An absent URL renders an informational locked dialog; this project does not take payment.

The optional `get_nearby_story` RPC is entitlement-aware. The player does not call it while driving: cached points and Haversine work offline and location stays on-device. Each story plays once per session after it has been heard. If the user explicitly ends and restarts, the session resets. The radius is proximity only, not route-direction or road-snapping; use field-verified trigger coordinates/radii and test close stops before release.

### Offline and freemium limitations

- Download only free previews for an anonymous or unentitled user; authenticated unlocked tours download the approved locale tracks. The ordered route, its points and an offline authorization lease are kept locally, without saving signed URLs in route snapshots. While online, paid signing is RLS-authorized and starts on download. Offline access is scoped to the cached signed-in account and extends no longer than its entitlement or 24 hours since a confirmed grant, whichever is sooner.
- Offline local audio is not DRM. You cannot immediately revoke a file on a disconnected device. Cache eviction may require a new download. Sign-out attempts to delete only the signed-in account's media. A shared computer should not be treated as secure storage.
- JavaScript playback may be restricted by autoplay. The player attempts to activate audio on press and supplies an explicit play control if blocked. Browser geolocation is foreground only and needs HTTPS or localhost. Keep screen interactions for passengers or while parked.

## Android and iOS

```sh
npm run build
npx cap add android
npx cap add ios
npm run cap:setup
npx cap sync
npx cap open android   # Android Studio
npx cap open ios       # Xcode on macOS
```

Capacitor hosts the exported files locally; Supabase is remote. The plugin supplies Android foreground location service declarations and the app asks for notifications permission, then location on **Start tour**. The configuration uses the plugin's recommended legacy Android bridge setting. The iOS setup adds purpose strings and background location/audio modes; user approval, WebView limits, signing and distribution still need real-device verification. An HTML audio element alone is not a guarantee of screen-locked track starts; if a target phone suspends WebView playback, use a native background playback layer (Media3 on Android, AVFoundation on iOS) before releasing there. Do not count simulator results as road tests. Configure the app bundle ID/signing accounts before a store submission.

## Verification

```sh
npm run typecheck
npm test
npm run build
```

Staging release gates: anonymous/expired/revoked accounts cannot request paid bytes, logged-in entitlement grants the correct locale and route only, all three previews load offline, no fourth file is requested without authorization, cold offline reload uses previously saved route data, denied GPS is recoverable, app background/locked screen and Bluetooth work on both physical platforms, driving in both directions is tested, and all source/cover licenses are recorded.

Primary implementation references: [Next.js static export](https://nextjs.org/docs/app/guides/static-exports), [Capacitor background geolocation plugin](https://github.com/capacitor-community/background-geolocation), [Supabase Storage access control](https://supabase.com/docs/guides/storage/security/access-control), [Supabase PostGIS](https://supabase.com/docs/guides/database/extensions/postgis). Media notes are in [MEDIA-CREDITS.md](MEDIA-CREDITS.md).

### Replacing demo recordings
Replace the MP3 under `public/demo` and rebuild the app. The build generates
`src/lib/demo-media.json` from the actual bytes; include the updated manifest
when committing the change. Each preview's revision is part of its download
URL and offline cache key, not its story ID. Returning users download only the
changed version the next time they start that tour while online. An already
downloaded older build can still play its original recordings offline; open
the updated build online and start the tour before leaving coverage.

For Supabase free previews, publish the new MP3 at a new immutable path and
include its lowercase hex content hash as the `v` URL query parameter (16–64
characters). Signed paid tracks do not yet use content revisions: signed
tokens expire and are not content identities. Release a new cache namespace
for a paid content replacement until there is a durable paid-track manifest.
