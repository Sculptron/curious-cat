# Android build

The Android app is the React app from this folder, packaged with Capacitor 8. The
screens and illustrations ship inside the APK. Lessons still come from the
deployed API set in `.env.android`, so the Anthropic key never reaches the phone.

## Build an APK

Needs Node 22+, JDK 21 and the Android SDK (platform 36), with `ANDROID_HOME` set.

```sh
npm install
npm run android:sync
python3 scripts/slim-art.py   # smaller pictures, for the APK only
cd android
CURIOUS_CAT_KEYSTORE_PROPERTIES=/path/to/keystore.properties ./gradlew assembleRelease
```

The APK is written to `android/app/build/outputs/apk/release/app-release.apk`.

## Signing

The signing key is not in this repository. Android only installs an update if it
is signed with the same key as the installed app, so keep the key and its
`keystore.properties` file safe and reuse them for every build.

Raise `versionCode` in `android/app/build.gradle` for each APK you hand out.

## How the app is put together

- `src/App.tsx` decides which screen shows. `src/screens/Main.tsx` holds the three tabs (Today, Cabinet, Ask) and everything that opens on top of them; its look is in `src/cabinet.css`. The other screens are the lessons for typed questions.
- `src/lib/daily.ts` picks the day's three stories, decides when the cat asks about an old one, and plans the reminders. It has no side effects, so the tests cover it directly.
- `src/lib/cat.ts` works out who the cat has become: its six sides, what it wears, and which one new thing it may show today. `src/lib/scarf.ts` draws the striped end of its scarf. `src/screens/TheCat.tsx` is the cat that answers to taps, and `src/screens/CatScenes.tsx` its page and the moments that show something new.
- `src/lib/store.ts` keeps everything on the phone through Capacitor Preferences: one entry per card, one for the rest.
- `src/lib/look.ts` works out sunset from the phone's date and time zone. `src/lib/days.ts` holds the rules for recall questions on cards.
- `src/screens/Extra.tsx` is the optional "True story" or "Look closer" sheet. `gatherExtras` in `src/lib/lesson.ts` asks for it once per lesson, in the background, and a failure only means no button.
- `src/Diagram.tsx` draws the five diagram forms from the lesson's own words and numbers.
- `public/art/` is exported from the picture library: `s-` opening scenes, `p-` card portraits, `o-` objects, `i-` idea pictures, `t-` patterns, `g-` diagram grounds, `b-` card backs, `cat-` and `L-` the cat and its moving parts.
- `public/cab/` holds the cabinet: doors, shelf, drawer, the sixty things on one sheet with their shadows on another, and a large picture of each.
- `public/cat/` holds the parts of the cat that can be tapped. They all lie on one 400 by 400 board: `h-` faces, `w-` things it wears, `i-` the same things on their own.
- `CatPhonePlugin.java` is the only native code of our own: the voice window for the mic button, and whether the phone is on silent.

Run `npm test` for the daily stories, reminders, date, sunset, diagram and screen size checks.

## Adding a story

Each story is a page of its own in `public/j/<name>/`, played in a frame. They share
one engine, `public/j/journey.js`, whose first lines explain what it and the app say
to each other.

```sh
node scripts/add-story.mjs <folder with the finished page> <words.json>
```

The script copies the page, points it at the shared engine, and writes
`src/data/stories/<name>.json` with the words the app shows outside the page. That
file is all the app needs to offer the story. The short line the cat can tell about it
goes in `src/data/catLines.json`; without one the cat uses the first sentence of `now`.
A story about illness or death belongs in `SERIOUS` in `src/lib/cat.ts`. The names of all sixty things are in
`src/data/things.json`.
