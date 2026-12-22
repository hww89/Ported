# Mayday Fields for iOS (16+)

The game (`MaydayFields/index.html`) is unchanged from the Android APK. Only the native wrapper is new.

## Get an IPA without a Mac
1. Put the contents of this folder at the root of a GitHub repo (including the hidden `.github` folder).
2. Open the repo's Actions tab, run "Build IPA", and download the `MaydayFields-ipa` artifact.
3. The IPA is unsigned. Sign and install it with a sideloading tool such as AltStore or Sideloadly.

## With a Mac
Open `MaydayFields.xcodeproj`, choose your team under Signing & Capabilities, and run on your iPhone.
