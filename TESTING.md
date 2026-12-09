# Testing changes without using up builds

Expo's free plan gives about 15 iPhone builds a month. Most changes don't need one.

| Change | How it reaches the phone | Uses a build? |
|---|---|---|
| Screens, styling, text, features in JavaScript | Over-the-air update | No |
| Server code | `[deploy]` commit | No |
| New native package, permission, widget, icon, splash, app.json plugin | TestFlight build | Yes (unless built on the Mac with `--local`) |

## 1. Over-the-air updates (TestFlight app)

Builds made after expo-updates was added (Dec 2026) check for updates when they open.

- Send one: push a commit with `[update]` in its message, or open GitHub → Actions → "Over-the-air update" → Run workflow.
- On the phone: open the app, it downloads the update quietly. Leave the app for 30 seconds and come back (or swipe it closed and reopen) and the new version is on.
- Updates only reach builds with the same native code (`runtimeVersion: fingerprint`). If native code changed, the update waits for the next build.
- Free plan: 1,000 monthly users and 100 GiB of update downloads a month, far more than we need.

## 2. Development build ("Timelines Dev") for live changes

A separate app on the iPhone, next to the TestFlight one. It loads the code straight from the Mac over Wi‑Fi, so a saved change shows on the phone in a second or two.

One-time setup, on the Mac in `client/`:

1. `npx eas-cli@latest device:create` → choose "Website", open the link on the iPhone, install the profile (Settings → General → VPN & Device Management).
2. On the iPhone: Settings → Privacy & Security → Developer Mode → on (the phone restarts).
3. Build it, either way:
   - free, on the Mac (needs Xcode from the App Store, plus `brew install fastlane cocoapods`): `npx eas-cli@latest build -p ios --profile development --local` then drag the `.ipa` onto the phone in Finder, or
   - in the cloud (uses 1 build): `npx eas-cli@latest build -p ios --profile development`, then open the link it prints on the iPhone.
   Answer yes to the Apple login and the defaults; it creates the `.dev` app id and its signing.

Every time after that, on the Mac in `client/`: `npm run phone`, then open Timelines Dev on the iPhone (same Wi‑Fi) and pick the Mac. It talks to the real server, so sign in with your normal account.

A new native package means rebuilding Timelines Dev (step 3) too.

## 3. Building on the Mac for free

Any profile can be built on the Mac with `--local` instead of Expo's servers, which doesn't count toward the monthly builds. It needs Xcode, fastlane and CocoaPods installed. For TestFlight: `npx eas-cli@latest build -p ios --profile production --local`, then `npx eas-cli@latest submit -p ios --path <the .ipa>`.
