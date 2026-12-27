# Release Checklist

## Before you build

- [ ] Apple Developer Program membership is active
- [ ] Google Play Console account is active
- [ ] Bundle ID `com.echoshow.remote` is registered in App Store Connect
- [ ] Android package `com.echoshow.remote` is registered in Play Console
- [ ] Privacy policy is hosted at https://echoshow.remote/privacy
- [ ] Support URL is public at https://echoshow.remote/support
- [ ] App Store Connect and Play Console accept a live public URL; `.remote` is not a standard public ICANN TLD, so confirm the listing URL resolves before submission
- [ ] Replace EAS submit placeholders in `eas.json`
- [ ] Create an Expo/EAS project and add the real project ID if prompted
- [ ] Do not commit Amazon cookies, relay tokens, or store credentials

## Build

```bash
npm install
npx eas-cli login
eas build --profile preview --platform all
eas build --profile production --platform ios
eas build --profile production --platform android
```

## Screenshots

Capture Demo Mode on the Remote, Now Playing, Fire TV, Smart Home, Macros, and Settings screens.

### Apple

- 6.7" iPhone: 1290 × 2796
- 6.5" iPhone: 1284 × 2778
- 5.5" iPhone: 1242 × 2208
- 12.9" iPad: 2048 × 2732

### Google Play

- Phone: 1080 × 1920 or larger
- 7" tablet: 1200 × 1920
- 10" tablet: 1600 × 2560
- Feature graphic: `store/feature-graphic.png` (1024 × 500)
- High-res icon: `assets/icon.png` (512 × 512 minimum; this repo ships 1024 × 1024)

## Submit

```bash
eas submit --profile production --platform ios
eas submit --profile production --platform android
```

## App Review / Play review notes

Tell reviewers that Demo Mode is the default and needs no hardware or login.

## After approval

- Confirm the store listing uses the hosted privacy policy
- Keep relay secrets off the store listing and out of screenshots
